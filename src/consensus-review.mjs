/**
 * impulse/src/consensus-review.mjs — Multi-Agent Repeated Consensus Review Engine (Apache-2.0)
 *
 * Zero-dependency iterative multi-reviewer consensus loop (Claude CLI + Codex CLI) with
 * concise delta follow-up rounds until unanimous APPROVE (0 blockers) or maxRounds cap.
 *
 * Powers 3 high-leverage quality gates across Impulse's pipeline:
 *   - Gate 1 (story): Story & Storyboard blueprint text consensus before Audio/Art
 *   - Gate 2 (hero):  Shared Hero Artwork Rig visual consensus before Scenes mount it
 *   - Gate 3 (scene): Rendered Desktop + Mobile scene frame consensus with Chrome QA zero-regression latch
 *
 * Zero silent paid REST API billing: resolves strictly to already-authenticated local CLIs
 * (`claude-cli`, `codex-cli`) unless custom `reviewFn` is injected.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const CONSENSUS_GATE_IDS = Object.freeze(["story", "hero", "scene"]);
export const DEFAULT_CONSENSUS_PANEL = Object.freeze(["claude-cli", "codex-cli"]);

function hasCliCmd(cmd) {
  return spawnSync("which", [cmd], { encoding: "utf8" }).status === 0;
}

function stripFences(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) return m[1].trim();
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
}

/**
 * Computes a deterministic SHA-256 content hash for a consensus-reviewed artifact
 * (blueprint, hero rig, or scene) so --resume / incremental builds never reuse stale verdicts.
 */
export function hashConsensusArtifact(payload) {
  return createHash("sha256").update(stableStringify(payload)).digest("hex").slice(0, 24);
}

/**
 * Returns true ONLY when a cached consensus result converged for the exact current artifact hash
 * AND covers every reviewer in `requiredPanel`.
 */
export function isCachedConsensusValid(cachedEntry, { expectedHash, requiredPanel = [] } = {}) {
  if (!cachedEntry || typeof cachedEntry !== "object") return false;
  if (cachedEntry.skipped || cachedEntry.converged !== true) return false;
  if (!expectedHash || cachedEntry.artifactHash !== expectedHash) return false;
  const cachedPanel = Array.isArray(cachedEntry.panel) ? cachedEntry.panel : [];
  if (!Array.isArray(requiredPanel) || requiredPanel.length === 0) return false;
  return requiredPanel.every((r) => cachedPanel.includes(r));
}

/**
 * Inspects a requested reviewer panel (`"claude+codex"`, `"claude-cli,codex-cli"`, array, or `"auto"`),
 * returning available local CLIs plus any missing or unrecognized tokens.
 * Rejects mixed specifications like `"claude+off"` or `"auto+unknown"` via `unknown`.
 * Never silently selects paid REST APIs — local authenticated CLIs only.
 */
export function inspectConsensusPanel(rawPanel = "auto", { hasCmd = hasCliCmd } = {}) {
  if (rawPanel === false || rawPanel === null) {
    return { panel: [], requested: [], missing: [], unknown: [], isAuto: false, disabled: true };
  }
  const rawList = Array.isArray(rawPanel)
    ? rawPanel.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean)
    : String(rawPanel || "auto")
        .split(/[+,|]/)
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean);

  if (rawList.length === 0 || (rawList.length === 1 && ["off", "none", "false"].includes(rawList[0]))) {
    return { panel: [], requested: [], missing: [], unknown: [], isAuto: false, disabled: true };
  }

  const panel = [];
  const requested = [];
  const missing = [];
  const unknown = [];
  let hasAuto = false;
  let hasExplicit = false;
  const pushUnique = (arr, id) => {
    if (!arr.includes(id)) arr.push(id);
  };

  for (const tok of rawList) {
    if (["auto", "dual", "consensus"].includes(tok)) {
      hasAuto = true;
      for (const [bin, id] of [["claude", "claude-cli"], ["codex", "codex-cli"]]) {
        pushUnique(requested, id);
        if (hasCmd(bin)) pushUnique(panel, id);
        else pushUnique(missing, id);
      }
    } else if (tok === "claude" || tok === "claude-cli" || tok.startsWith("claude:")) {
      hasExplicit = true;
      pushUnique(requested, "claude-cli");
      if (hasCmd("claude")) pushUnique(panel, "claude-cli");
      else pushUnique(missing, "claude-cli");
    } else if (tok === "codex" || tok === "codex-cli" || tok.startsWith("codex:")) {
      hasExplicit = true;
      pushUnique(requested, "codex-cli");
      if (hasCmd("codex")) pushUnique(panel, "codex-cli");
      else pushUnique(missing, "codex-cli");
    } else {
      // Includes mixed disable tokens like "claude+off" or invalid reviewers like "openai-api"
      pushUnique(unknown, tok);
    }
  }
  return {
    panel,
    requested,
    missing,
    unknown,
    isAuto: hasAuto && !hasExplicit && unknown.length === 0,
    disabled: false,
  };
}

/**
 * Normalizes a requested reviewer panel (`"claude+codex"`, `"claude-cli,codex-cli"`, array, or `"auto"`).
 * Never silently selects paid REST APIs — local authenticated CLIs only.
 */
export function resolveConsensusPanel(rawPanel = "auto", { hasCmd = hasCliCmd } = {}) {
  const inspected = inspectConsensusPanel(rawPanel, { hasCmd });
  return inspected.unknown.length > 0 ? [] : inspected.panel;
}

/**
 * Inspects a requested consensus gate subset (`"all"`, `"story,scene"`, etc.),
 * separating valid gate IDs from unknown/typo tokens so callers can fail fast.
 */
export function inspectConsensusGates(rawGates = "all") {
  if (rawGates === undefined || rawGates === null || rawGates === true || String(rawGates).trim() === "") {
    return { gates: [...CONSENSUS_GATE_IDS], unknown: [] };
  }
  const items = Array.isArray(rawGates)
    ? rawGates.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean)
    : String(rawGates)
        .split(/[,+|]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
  if (items.length === 0) {
    return { gates: [], unknown: [] };
  }
  const alias = {
    storyboard: "story",
    script: "story",
    heroes: "hero",
    rig: "hero",
    artwork: "hero",
    scenes: "scene",
    frames: "scene",
    visual: "scene",
  };
  const gates = [];
  const unknown = [];
  for (const tok of items) {
    if (tok === "all") {
      for (const g of CONSENSUS_GATE_IDS) {
        if (!gates.includes(g)) gates.push(g);
      }
      continue;
    }
    const mapped = alias[tok] || tok;
    if (CONSENSUS_GATE_IDS.includes(mapped)) {
      if (!gates.includes(mapped)) gates.push(mapped);
    } else if (!unknown.includes(tok)) {
      unknown.push(tok);
    }
  }
  return { gates, unknown };
}

/**
 * Normalizes the enabled consensus gate subset (`["story", "hero", "scene"]`).
 */
export function resolveConsensusGates(rawGates = "all") {
  return inspectConsensusGates(rawGates).gates;
}

/**
 * Parses a reviewer's structured JSON verdict (or concise plain-text VERDICT / BLOCKERS fallback)
 * into a fail-closed normalized verdict object.
 * A reviewer is `approved: true` ONLY when:
 *   - JSON: `verdict` is strictly APPROVE/APPROVED/PASS AND `blockers` is an explicit empty array `[]`
 *   - Plain-text: single unambiguous `VERDICT: APPROVE|APPROVED` line AND explicit empty/`None` `BLOCKERS:` section
 */
export function parseConsensusVerdict(rawText, reviewer = "reviewer") {
  const cleaned = stripFences(rawText);
  let obj = null;
  let outsideText = "";

  try {
    obj = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        obj = JSON.parse(cleaned.slice(start, end + 1));
        outsideText = `${cleaned.slice(0, start)}\n${cleaned.slice(end + 1)}`.trim();
      } catch {
        obj = null;
      }
    }
  }

  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const hasVerdictField = Object.prototype.hasOwnProperty.call(obj, "verdict") && obj.verdict !== undefined;
    const hasPassField = Object.prototype.hasOwnProperty.call(obj, "pass") && obj.pass !== undefined;
    const verdictIsString = hasVerdictField && typeof obj.verdict === "string";
    const passIsBool = hasPassField && typeof obj.pass === "boolean";
    const rawVerdict = verdictIsString ? obj.verdict.trim().toUpperCase() : "";
    const isApproveToken =
      verdictIsString &&
      (rawVerdict === "APPROVE" || rawVerdict === "APPROVED" || rawVerdict === "PASS") &&
      (!hasPassField || obj.pass === true);
    const hasExplicitBlockersArray = Array.isArray(obj.blockers);
    const blockers = [];

    if (!verdictIsString) {
      blockers.push({
        id: `${reviewer}_malformed_verdict`,
        area: "general",
        issue: hasVerdictField
          ? "Malformed non-string verdict field in reviewer JSON"
          : "Missing explicit string verdict field in reviewer JSON",
        fix: 'Return "verdict": "APPROVE" or "REQUEST_CHANGES" as a string',
        reviewer,
      });
    }
    if (hasPassField && (!passIsBool || (obj.pass === false && /^(APPROVE|APPROVED|PASS)$/.test(rawVerdict)))) {
      blockers.push({
        id: `${reviewer}_contradictory_pass`,
        area: "general",
        issue: "Contradictory or non-boolean pass field alongside verdict",
        fix: 'Ensure "pass" agrees with "verdict" or omit "pass"',
        reviewer,
      });
    }
    if (outsideText) {
      const outsideVerdicts = [...outsideText.matchAll(/^\s*VERDICT\s*:\s*([^\r\n]+?)\s*$/gim)];
      for (const m of outsideVerdicts) {
        const tok = String(m[1] || "").trim().toUpperCase();
        const outsideApproves = /^(APPROVE|APPROVED)$/.test(tok);
        if (!outsideApproves || !isApproveToken) {
          if (outsideApproves !== isApproveToken || !/^(APPROVE|APPROVED|REQUEST_CHANGES|FAIL)$/.test(tok)) {
            blockers.push({
              id: `${reviewer}_outside_verdict_conflict`,
              area: "general",
              issue: `Conflicting VERDICT line ("${tok}") outside extracted JSON payload`,
              fix: "Return strict JSON only without contradictory outer VERDICT text",
              reviewer,
            });
          }
        }
      }
    }

    if (hasExplicitBlockersArray) {
      obj.blockers.forEach((b, idx) => {
        if (typeof b === "string") {
          const txt = b.trim();
          blockers.push({
            id: `${reviewer}_b${idx + 1}`,
            area: "general",
            issue: txt || "Malformed empty string blocker entry in reviewer response",
            fix: txt || "Provide a concrete blocker or an empty blockers array []",
            reviewer,
          });
          return;
        }
        if (b && typeof b === "object" && !Array.isArray(b)) {
          const issue = String(b.issue || b.problem || b.description || "").trim();
          const fix = String(b.fix || b.action || b.suggestion || issue).trim();
          if (issue) {
            blockers.push({
              id: String(b.id || `${reviewer}_b${idx + 1}`).trim(),
              area: String(b.area || "general").trim().toLowerCase(),
              issue,
              fix: fix || issue,
              reviewer,
            });
            return;
          }
        }
        blockers.push({
          id: `${reviewer}_malformed_b${idx + 1}`,
          area: "general",
          issue: "Malformed blocker entry in reviewer response",
          fix: "Return either an empty blockers array [] or well-formed blocker objects with issue and fix",
          reviewer,
        });
      });
    } else if (isApproveToken) {
      blockers.push({
        id: `${reviewer}_missing_blockers`,
        area: "general",
        issue: "Approval verdict missing explicit empty blockers array",
        fix: 'Include "blockers": [] alongside APPROVE',
        reviewer,
      });
    }

    const notes = String(obj.notes || obj.note || "").trim();
    const approved = isApproveToken && hasExplicitBlockersArray && obj.blockers.length === 0 && blockers.length === 0;
    return {
      reviewer,
      verdict: approved ? "APPROVE" : "REQUEST_CHANGES",
      approved,
      blockers,
      notes,
      parseFallback: false,
    };
  }

  // Concise plain-text fallback: strict line-anchored VERDICT: APPROVE | REQUEST_CHANGES + explicit BLOCKERS:
  const verdictMatches = [...cleaned.matchAll(/^\s*VERDICT\s*:\s*([^\r\n]+?)\s*$/gim)];
  if (verdictMatches.length > 0) {
    const parsedTokens = [];
    for (const m of verdictMatches) {
      const tok = String(m[1] || "").trim().toUpperCase();
      if (!/^(APPROVE|APPROVED|REQUEST_CHANGES|FAIL)$/.test(tok)) {
        throw new Error(`Ambiguous plain-text verdict token "${tok}" from ${reviewer}`);
      }
      parsedTokens.push(/^APPROV/.test(tok) ? "APPROVE" : "REQUEST_CHANGES");
    }
    const uniqueVerdicts = [...new Set(parsedTokens)];
    if (uniqueVerdicts.length > 1) {
      return {
        reviewer,
        verdict: "REQUEST_CHANGES",
        approved: false,
        blockers: [
          {
            id: `${reviewer}_conflicting_verdicts`,
            area: "general",
            issue: "Conflicting VERDICT lines in plain-text reviewer output",
            fix: "Emit a single unambiguous VERDICT line",
            reviewer,
          },
        ],
        notes: "",
        parseFallback: true,
      };
    }

    const isApprove = uniqueVerdicts[0] === "APPROVE";
    const blockers = [];
    const blkMatch = cleaned.match(/^\s*BLOCKERS\s*:[ \t]*([^\r\n]*)(?:\r?\n([\s\S]*))?/im);
    let explicitNoneCount = 0;
    let blkBody = "";
    if (blkMatch) {
      const firstLine = String(blkMatch[1] || "");
      const restText = String(blkMatch[2] || "").split(/\r?\n\s*(?:NOTES|CHECKS)\s*:/i)[0];
      blkBody = [firstLine, restText].filter(Boolean).join("\n");
      const rawLines = blkBody
        .split(/\r?\n/)
        .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
        .filter(Boolean);
      for (let idx = 0; idx < rawLines.length; idx++) {
        const line = rawLines[idx];
        if (/^none\.?$/i.test(line)) {
          explicitNoneCount++;
          continue;
        }
        blockers.push({ id: `${reviewer}_b${idx + 1}`, area: "general", issue: line, fix: line, reviewer });
      }
    } else if (isApprove) {
      blockers.push({
        id: `${reviewer}_missing_blockers_section`,
        area: "general",
        issue: "Plain-text approval missing explicit BLOCKERS: None section",
        fix: "Include explicit BLOCKERS: None when approving",
        reviewer,
      });
    }

    const approved = isApprove && Boolean(blkMatch) && blockers.length === 0 && (explicitNoneCount > 0 || blkBody.trim() === "");
    return {
      reviewer,
      verdict: approved ? "APPROVE" : "REQUEST_CHANGES",
      approved,
      blockers,
      notes: "",
      parseFallback: true,
    };
  }

  throw new Error(`Unparseable consensus verdict from ${reviewer}: ${cleaned.slice(0, 160)}`);
}

/**
 * Merges and deduplicates blockers across multiple reviewers while keeping attribution.
 * Uses full Unicode-normalized (NFKC) area + issue text with zero truncation collisions.
 */
export function mergePanelBlockers(panelResults = []) {
  const merged = [];
  const byKey = new Map();
  for (const res of panelResults) {
    if (!res || res.approved) continue;
    const list = Array.isArray(res.blockers) ? res.blockers : [];
    if (list.length === 0) {
      const isTransport = Boolean(res.transportError || res.error);
      const reason = res.error ? `Reviewer transport/parse failure (${res.error})` : "Requested changes without itemized blocker";
      const key = `err:${res.reviewer}:${reason.normalize("NFKC").toLowerCase()}`;
      if (!byKey.has(key)) {
        const item = {
          id: `${res.reviewer}_err`,
          area: "general",
          issue: reason,
          fix: res.notes || reason,
          reviewers: [res.reviewer],
          ...(isTransport ? { isTransport: true } : {}),
        };
        byKey.set(key, item);
        merged.push(item);
      }
      continue;
    }
    for (const b of list) {
      const isTransport = b.isTransport === true;
      const normArea = String(b.area || "general").normalize("NFKC").toLowerCase().trim();
      const normIssue = String(b.issue || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
      const normKey = `${isTransport ? "transport:" : "sub:"}${normArea}:${normIssue}`;
      const existing = byKey.get(normKey);
      if (existing) {
        if (!existing.reviewers.includes(res.reviewer)) existing.reviewers.push(res.reviewer);
      } else {
        const item = {
          id: `b${merged.length + 1}`,
          area: b.area || "general",
          issue: b.issue,
          fix: b.fix || b.issue,
          reviewers: [res.reviewer],
          ...(isTransport ? { isTransport: true } : {}),
        };
        byKey.set(normKey, item);
        merged.push(item);
      }
    }
  }
  return merged;
}

/**
 * Runs a read-only CLI subprocess safely: drains or ignores stdout to prevent pipe deadlock,
 * handles stdin EPIPE cleanly, and escalates SIGTERM -> SIGKILL cleanly on timeout.
 */
export function runCliSubprocess({
  cmd,
  args = [],
  stdinText = "",
  ignoreStdout = false,
  timeoutMs = 120000,
  killGraceMs = 2000,
  label = cmd,
} = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", ignoreStdout ? "ignore" : "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;
    let killTimer = null;
    let hardEscapeTimer = null;

    const cleanupTimers = () => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      if (hardEscapeTimer) clearTimeout(hardEscapeTimer);
    };

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      if (err) reject(err);
      else resolve(val);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill("SIGTERM");
      } catch {}
      killTimer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {}
      }, Math.max(50, Number(killGraceMs) || 2000));
      if (typeof killTimer.unref === "function") killTimer.unref();
      hardEscapeTimer = setTimeout(() => {
        finish(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`));
      }, Math.max(100, (Number(killGraceMs) || 2000) + 500));
      if (typeof hardEscapeTimer.unref === "function") hardEscapeTimer.unref();
    }, Math.max(50, Number(timeoutMs) || 120000));

    if (!ignoreStdout && child.stdout) {
      child.stdout.on("data", (d) => (stdout += d.toString()));
    }
    if (child.stderr) {
      child.stderr.on("data", (d) => (stderr += d.toString()));
    }
    if (child.stdin) {
      child.stdin.on("error", () => {});
    }
    child.on("error", (err) => finish(err));
    child.on("close", (code, signal) => {
      if (timedOut) {
        return finish(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s (signal=${signal || "timeout"})`));
      }
      finish(null, { code, signal, stdout, stderr });
    });

    if (child.stdin) {
      try {
        child.stdin.write(String(stdinText || ""));
        child.stdin.end();
      } catch {}
    }
  });
}

/**
 * Runs one local CLI reviewer (Claude CLI or Codex CLI) in strictly read-only mode
 * with optional image attachments for visual gates.
 */
export async function invokeCliReviewer({
  reviewer,
  prompt,
  imgPaths = [],
  timeoutMs = 120000,
  killGraceMs = 2000,
} = {}) {
  const validImgs = (Array.isArray(imgPaths) ? imgPaths : []).filter(Boolean);
  const t0 = performance.now();

  if (reviewer === "codex-cli") {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-cons-codex-"));
    const outFile = path.join(tmpDir, "verdict.txt");
    const explicitModel = String(process.env.IMPULSE_CONSENSUS_CODEX_MODEL || process.env.IMPULSE_CRITIC_CODEX_MODEL || "").trim();
    const args = ["exec", "--ephemeral"];
    if (explicitModel && explicitModel.toLowerCase() !== "default") {
      args.push("-m", explicitModel);
    }
    args.push(
      "-c", 'model_reasoning_effort="low"',
      "--skip-git-repo-check",
      "--sandbox", "read-only",
      "-o", outFile
    );
    for (const img of validImgs) args.push("-i", img);
    args.push("-");

    try {
      const res = await runCliSubprocess({
        cmd: "codex",
        args,
        stdinText: prompt,
        ignoreStdout: true,
        timeoutMs,
        killGraceMs,
        label: "Codex CLI reviewer",
      });
      const text = (await fs.readFile(outFile, "utf8").catch(() => "")).trim();
      if (res.code !== 0 || !text) {
        throw new Error(`Codex CLI reviewer exit=${res.code}: ${res.stderr.slice(-220)}`);
      }
      return {
        reviewer,
        provider: explicitModel ? `codex-cli:${explicitModel}` : "codex-cli:default",
        text,
        sec: Number(((performance.now() - t0) / 1000).toFixed(2)),
      };
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  if (reviewer === "claude-cli") {
    const model = String(process.env.IMPULSE_CONSENSUS_CLAUDE_MODEL || process.env.IMPULSE_CRITIC_CLAUDE_MODEL || "opus").trim();
    const args = [
      "-p",
      "--model", model,
      "--effort", "low",
      "--no-session-persistence",
      "--strict-mcp-config",
      "--mcp-config", '{"mcpServers":{}}',
      "--settings", '{"disableAllHooks":true}',
    ];
    if (validImgs.length > 0) {
      const dirs = [...new Set(validImgs.map((p) => path.dirname(path.resolve(p))))];
      args.push("--tools", "Read", "--allowedTools", "Read");
      for (const d of dirs) args.push("--add-dir", d);
    } else {
      args.push("--tools", "");
    }
    const res = await runCliSubprocess({
      cmd: "claude",
      args,
      stdinText: prompt,
      ignoreStdout: false,
      timeoutMs,
      killGraceMs,
      label: "Claude CLI reviewer",
    });
    const text = res.stdout.trim();
    if (res.code !== 0 || !text) {
      throw new Error(`Claude CLI reviewer exit=${res.code}: ${res.stderr.slice(-220)}`);
    }
    return {
      reviewer,
      provider: `claude-cli:${model}`,
      text,
      sec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    };
  }

  throw new Error(`Unsupported consensus reviewer: ${reviewer}`);
}

// ── Gate Prompt Builders (Round 1 Full + Round 2+ Concise Delta) ─────────────

const VERDICT_SCHEMA_BLOCK = `Return STRICT JSON ONLY (no markdown fences):
{
  "verdict": "APPROVE" | "REQUEST_CHANGES",
  "blockers": [
    { "id": "b1", "area": "hook|pacing|continuity|ending|clarity|craft|mobile|facts", "issue": "Concrete 1-sentence defect", "fix": "Exact surgical fix" }
  ],
  "notes": "At most 1 brief non-blocking line"
}
Rules:
- Set "verdict": "APPROVE" ONLY when "blockers" is [] (empty).
- List ONLY genuine quality blockers (max 4, concise & actionable). Never invent cosmetic nitpicks just to reject.`;

export function buildStoryConsensusPrompt({
  topicSpec,
  blueprint,
  pace,
  vibe,
  round = 1,
  prevBlockers = [],
  revisionSummary = "",
} = {}) {
  const compactBp = {
    title: blueprint.title || topicSpec.title,
    narrativeArcId: blueprint.narrativeArcId,
    coreThesis: blueprint.coreThesis,
    hookStrategy: blueprint.hookStrategy,
    closingPayoff: blueprint.closingPayoff,
    endingArchetype: blueprint.endingArchetype,
    chosenThemeId: blueprint.chosenThemeId || blueprint.chosenTheme?.id,
    headerLock: blueprint.headerLock,
    heroAssets: (blueprint.heroAssets || []).map((h) => ({ id: h.id, name: h.name, layers: h.layers, usedInScenes: h.usedInScenes })),
    scenes: (blueprint.scenes || []).map((s) => ({
      id: s.id,
      shortLabel: s.shortLabel,
      narrativeRole: s.narrativeRole,
      layout: s.layout,
      heroAssetId: s.heroAssetId || null,
      narration: s.narration,
      mustShowExact: s.mustShowExact || [],
      visualDetails: (s.visualDetails || []).slice(0, 4),
    })),
  };

  const deltaHeader = round > 1
    ? `THIS IS CONCISE DELTA ROUND ${round}.
Previous round open blockers to verify:
${JSON.stringify(prevBlockers, null, 2)}
Revision applied: ${revisionSummary || "Updated story & storyboard blueprint."}
Focus primarily on confirming whether every previous blocker is genuinely fixed AND catch any concrete regression introduced by the edit.`
    : `THIS IS ROUND 1 (FULL STORY & STORYBOARD BLUEPRINT REVIEW).
Audit ruthlessly BEFORE audio, artwork, or scenes are generated:
1. Hook & Purpose: Does Scene 1 immediately make a viewer care WHY this topic matters (zero throat-clearing)?
2. Causal Flow & Pacing (${pace} / ${vibe}): Does every scene advance ONE clear step without rushing or padding?
3. Visual Continuity: Do layouts vary cleanly, and does any recurring hero subject stay visually consistent across scenes (via heroAssets)?
4. Facts & Ending: Are the topic's key facts accurately anchored in mustShowExact + narration, and does the final scene deliver a clear, earned closing payoff (zero abrupt cut-offs or double-endings)?`;

  return `You are a Principal Documentary Story Editor & Visual Director reviewing an Impulse explainer blueprint.
${deltaHeader}

TOPIC: "${topicSpec.title}"
KEY FACTS: ${JSON.stringify(topicSpec.facts || [])}
CURRENT BLUEPRINT:
${JSON.stringify(compactBp, null, 2)}

${VERDICT_SCHEMA_BLOCK}`;
}

export function buildHeroConsensusPrompt({
  assetSpec,
  topicSpec,
  themeName,
  visualIdentity,
  previewImgPath,
  readFilesInstruction = false,
  round = 1,
  prevBlockers = [],
  revisionSummary = "",
} = {}) {
  const fileLine = readFilesInstruction && previewImgPath
    ? `\nFirst use your Read tool to inspect the rendered Shared Hero Artwork preview image on disk:\n  - Hero Preview JPEG: ${previewImgPath}\n`
    : "";

  const deltaHeader = round > 1
    ? `THIS IS CONCISE DELTA ROUND ${round}.
Previous open blockers to verify on the updated Hero Rig preview:
${JSON.stringify(prevBlockers, null, 2)}
Revision applied: ${revisionSummary || "Updated shared hero SVG artwork."}
Verify every previous blocker is fixed and check for any visual regression.`
    : `THIS IS ROUND 1 (SHARED HERO ARTWORK RIG VISUAL REVIEW).
This single master SVG plate will be mounted across multiple scenes (${JSON.stringify(assetSpec.usedInScenes || [])}) so every cut shares consistent visual craft.
Audit the rendered image ruthlessly:
1. Iconic Silhouette & Domain Authenticity: Does it immediately read as "${assetSpec.name}" with real craft (zero blobby primitives, awkward proportions, or generic AI shapes)?
2. Theme & Contrast Harmony: Does the palette match "${themeName}" cleanly with crisp foreground figure-ground separation?
3. Visual Clarity & Clean Composition: No clipped edges, garbled strokes, or stray unaligned floating fragments.`;

  return `You are a Principal Editorial Illustrator reviewing a rendered Shared Hero SVG Rig for an Impulse video.${fileLine}
${deltaHeader}

TOPIC: "${topicSpec.title}"
HERO RIG: "${assetSpec.name}" (id="${assetSpec.id}")
REQUIRED SPECS: ${JSON.stringify(assetSpec.canonicalSpecs || [])}
LAYERS: ${JSON.stringify(assetSpec.layers || [])}
VISUAL IDENTITY: ${JSON.stringify(visualIdentity || {})}

${VERDICT_SCHEMA_BLOCK}`;
}

export function buildStoryRevisionPrompt({
  topicSpec,
  blueprint,
  blockers = [],
  pace = "short",
  vibe = "editorial",
  mode = "auto",
  allowedLayouts = [],
} = {}) {
  const editableBp = {
    title: blueprint.title || topicSpec.title,
    vibe: blueprint.vibe || vibe,
    narrativeArcId: blueprint.narrativeArcId || "paradox_reveal",
    coreThesis: blueprint.coreThesis || "",
    hookStrategy: blueprint.hookStrategy || "",
    closingPayoff: blueprint.closingPayoff || "",
    endingArchetype: blueprint.endingArchetype || "systems_zoomout",
    recurringMotif: blueprint.recurringMotif || "",
    headerLock: blueprint.headerLock || "",
    chosenThemeId: blueprint.chosenThemeId || blueprint.chosenTheme?.id || "illustrated_field_manual",
    themeRationale: blueprint.themeRationale || "",
    visualIdentity: blueprint.visualIdentity || {},
    casualGaugeSpec: blueprint.casualGaugeSpec || null,
    heroAssets: (blueprint.heroAssets || []).map((h) => ({
      id: h.id,
      name: h.name,
      viewBox: h.viewBox || "0 0 960 540",
      canonicalSpecs: h.canonicalSpecs || [],
      layers: h.layers || ["base", "primary", "detail", "accent"],
      usedInScenes: h.usedInScenes || [],
    })),
    scenes: (blueprint.scenes || []).map((s) => ({
      id: s.id,
      shortLabel: s.shortLabel,
      narrativeRole: s.narrativeRole || "",
      voiceTone: s.voiceTone || "documentary",
      layout: s.layout,
      heroAssetId: s.heroAssetId || null,
      heroLayerDirectives: s.heroLayerDirectives || "",
      entryAnchor: s.entryAnchor || null,
      exitAnchor: s.exitAnchor || null,
      cameraIntent: s.cameraIntent || "",
      groundDetails: s.groundDetails || "",
      motifBridge: s.motifBridge || "",
      narration: s.narration,
      mustShowExact: s.mustShowExact || [],
      visualDetails: s.visualDetails || [],
      beats: (s.beats || []).map((b) => ({
        sentence: b.sentence,
        anchorWord: b.anchorWord || "",
        storyBeat: b.storyBeat || "",
        slotIdx: b.slotIdx ?? 0,
        motionVerb: b.motionVerb || "draw",
        action: b.action || b.storyBeat || "",
      })),
    })),
  };

  const blockerLines = blockers
    .map((b, idx) => `${idx + 1}. [${b.area}] (${(b.reviewers || []).join("+")}): ${b.issue} -> FIX: ${b.fix}`)
    .join("\n");

  return `You are the Lead Impulse Story Architect & Cinematographer applying surgical peer-review revisions to a Story & Storyboard Blueprint BEFORE narration audio or artwork are produced.

TOPIC: "${topicSpec.title}" (Pace="${pace}" | Vibe="${vibe}")
VERIFIED KEY FACTS: ${JSON.stringify(topicSpec.facts || [])}
${allowedLayouts.length ? `ALLOWED LAYOUTS: ${allowedLayouts.join(" | ")}${mode === "open-world" ? ' (locked to "open-world")' : ""}` : ""}

CONSENSUS REVIEWER BLOCKERS TO FIX (ADDRESS EVERY ONE COMPLETELY):
${blockerLines}

STRICT PRESERVATION RULES:
1. Preserve EXACT scene count (${editableBp.scenes.length}) and scene IDs (${editableBp.scenes.map((s) => s.id).join(", ")}).
2. Keep every scene's \`beats\` array populated (each beat has \`sentence\`, \`anchorWord\`, \`slotIdx\`, \`motionVerb\`, \`action\`) AND set \`narration\` to the exact space-joined beat sentences.
3. Preserve all verified quantitative facts cleanly inside both spoken narration and \`mustShowExact\`.
4. Keep \`heroAssets\` strictly for recurring subjects appearing in 2+ scenes, matching scene \`heroAssetId\` references.
5. Make surgical improvements that resolve every blocker without introducing bloat, clichés, or double endings.

CURRENT BLUEPRINT JSON:
${JSON.stringify(editableBp, null, 2)}

Return STRICT JSON ONLY (no markdown fences) matching the full blueprint object above, plus a concise 1-sentence \`"revisionSummary"\` field summarizing what you changed.`;
}

export function buildHeroRevisionPrompt({
  assetSpec,
  topicSpec,
  chosenTheme,
  visualIdentity,
  code,
  blockers = [],
} = {}) {
  const fnName = assetSpec.fnName || `hero_${assetSpec.id}`;
  const layersList = (assetSpec.layers || ["base", "primary", "detail", "accent"]).join(", ");
  const blockerLines = blockers
    .map((b, idx) => `${idx + 1}. [${b.area}] (${(b.reviewers || []).join("+")}): ${b.issue} -> FIX: ${b.fix}`)
    .join("\n");

  return `You are a Master Editorial Illustrator upgrading a Shared Hero SVG Rig \`${fnName}(api, opts = {})\` based on visual peer-review blockers.
This single plate mounts across scenes ${JSON.stringify(assetSpec.usedInScenes || [])} so fixing it here elevates the entire film.

TOPIC: "${topicSpec.title}"
HERO RIG: "${assetSpec.name}" (id="${assetSpec.id}", viewBox="0 0 960 540")
CANONICAL SPECS: ${JSON.stringify(assetSpec.canonicalSpecs || [])}
REQUIRED NAMED LAYERS: [${layersList}]
THEME: "${chosenTheme?.name || "Editorial"}" | PALETTE: accentPrimary="${visualIdentity?.accentPrimary || chosenTheme?.toneLock?.accentPrimary || "#0f4c81"}", accentSecondary="${visualIdentity?.accentSecondary || chosenTheme?.toneLock?.accentSecondary || "#c98a2b"}", alertColor="${visualIdentity?.alertColor || chosenTheme?.toneLock?.alertColor || "#c8402f"}"

CONSENSUS VISUAL BLOCKERS TO FIX:
${blockerLines}

STRICT CONTRACT (ZERO REGRESSION):
1. Define ONE pure function \`function ${fnName}(api, opts = {}) { ... }\` returning \`{ root, layers: { ... }, bounds: { w: 960, h: 540 }, setState(st = {}) { ... } }\`.
2. Prefix EVERY SVG \`<defs>\` id and \`url(#...)\` with \`const p = (opts && opts.prefix) ? String(opts.prefix) : "${assetSpec.id}_";\`.
3. Keep all required named layers [${layersList}] as \`<g>\` groups, >= 60 rich SVG nodes, zero baked prose captions, and 100% CSP safety (use \`api.el(...)\`; zero http://, https://, fetch(, XMLHttpRequest, new WebSocket().
4. Return ONLY raw valid JavaScript defining \`function ${fnName}(api, opts = {}) { ... }\`. No markdown fences or commentary.

PREVIOUS VERIFIED HERO CODE:
${code}`;
}

export function buildSceneConsensusPrompt({
  scene,
  layoutId,
  visualIdentity,
  imgPaths = [],
  readFilesInstruction = false,
  round = 1,
  prevBlockers = [],
  revisionSummary = "",
} = {}) {
  const filesBlock = readFilesInstruction && imgPaths.length
    ? `\nFirst use your Read tool to inspect these rendered scene stills on disk:\n${imgPaths.map((p, i) => `  - Image ${i + 1}: ${p}`).join("\n")}\n`
    : "";

  const deltaHeader = round > 1
    ? `THIS IS CONCISE DELTA ROUND ${round}.
Previous open blockers to verify on the freshly rendered stills:
${JSON.stringify(prevBlockers, null, 2)}
Revision applied: ${revisionSummary || "Applied surgical scene polish (Chrome QA 0/0/0 preserved)."}
Verify every previous blocker is fixed and flag ONLY remaining genuine defects or regressions.`
    : `THIS IS ROUND 1 (SCENE VISUAL CRAFT & COGNITIVE CLARITY REVIEW).
You are inspecting 3 rendered stills (1: Desktop 16:9 mid-scene, 2: Desktop 16:9 hero, 3: Mobile 9:16 hero) that already passed geometric Chrome QA.
Audit ruthlessly:
1. Immediate Visual Focal Point & 5-Second Glance Clarity (fail cluttered frames with competing bright panels or text walls).
2. Show-Don't-Tell & Concrete Detail Depth (authentic visual metaphor explaining the spoken narration, exact required numbers visible).
3. Anti-Slop Editorial Craft (restrained cohesive palette, crisp typography, deliberate negative space — zero generic template cards).
4. Mobile 9:16 Native Framing (intentional vertical composition, zero cramped stacks or awkward voids).`;

  return `You are a Principal Film Creative Director reviewing rendered frames from an Impulse explainer scene.${filesBlock}
${deltaHeader}

SCENE: "${scene.shortLabel}" (Format: "${layoutId}", Role: "${scene.narrativeRole || "Scene"}")
SPOKEN NARRATION: "${scene.narration}"
REQUIRED VERBATIM FACTS: ${JSON.stringify(scene.mustShowExact || [])}
VISUAL IDENTITY: ${JSON.stringify(visualIdentity || {})}

${VERDICT_SCHEMA_BLOCK}`;
}

/**
 * Runs a bounded multi-agent repeated consensus review loop until ALL reviewers in `panel`
 * return `APPROVE` with zero blockers, or until `maxRounds` is reached.
 *
 * - Parallel panel execution inside every round (`Promise.all`)
 * - Round 1 runs full review; Rounds 2..maxRounds run concise delta checks on open blockers
 * - Fail-closed on reviewer transport/parse errors (never silently counts a broken reviewer as APPROVE)
 * - Supports deterministic `reviewFn` injection for zero-cost unit testing
 */
export async function runConsensusLoop({
  gate = "scene",
  subjectId = "artifact",
  panel = [],
  maxRounds = 3,
  buildPrompt,
  getImages = () => [],
  revise,
  reviewFn = null,
  onRound = null,
} = {}) {
  const activePanel = Array.isArray(panel) ? panel.filter(Boolean) : [];
  const capRounds = Math.max(1, Math.min(5, Number(maxRounds) || 3));
  const t0 = performance.now();

  if (activePanel.length === 0) {
    return {
      skipped: true,
      gate,
      subjectId,
      panel: [],
      converged: true,
      rounds: 0,
      blockersResolved: 0,
      openBlockers: [],
      history: [],
      sec: 0,
    };
  }

  const history = [];
  let prevBlockers = [];
  let revisionSummary = "";
  let blockersResolved = 0;
  let converged = false;
  let openBlockers = [];

  for (let round = 1; round <= capRounds; round++) {
    const r0 = performance.now();
    const imgPaths = (typeof getImages === "function" ? getImages() : []).filter(Boolean);

    const panelResults = await Promise.all(
      activePanel.map(async (reviewer) => {
        const prompt = buildPrompt({
          reviewer,
          round,
          prevBlockers,
          revisionSummary,
          imgPaths,
          readFilesInstruction: reviewer === "claude-cli" && imgPaths.length > 0,
        });
        try {
          if (typeof reviewFn === "function") {
            const raw = await reviewFn({ reviewer, prompt, imgPaths, round, gate, subjectId });
            if (raw && typeof raw === "object" && typeof raw.verdict === "string") {
              const norm = parseConsensusVerdict(JSON.stringify(raw), reviewer);
              return { ...norm, provider: raw.provider || reviewer, sec: Number(raw.sec || 0) };
            }
            const parsed = parseConsensusVerdict(String(raw?.text ?? raw ?? ""), reviewer);
            return { ...parsed, provider: raw?.provider || reviewer, sec: Number(raw?.sec || 0) };
          }
          const invoked = await invokeCliReviewer({ reviewer, prompt, imgPaths });
          const parsed = parseConsensusVerdict(invoked.text, reviewer);
          return { ...parsed, provider: invoked.provider, sec: invoked.sec };
        } catch (err) {
          return {
            reviewer,
            provider: reviewer,
            verdict: "REQUEST_CHANGES",
            approved: false,
            transportError: true,
            blockers: [
              {
                id: `${reviewer}_transport`,
                area: "transport",
                issue: String(err?.message || err),
                fix: "Retry reviewer invocation",
                reviewer,
                isTransport: true,
              },
            ],
            notes: "",
            error: String(err?.message || err),
            sec: 0,
          };
        }
      })
    );

    const roundSec = Number(((performance.now() - r0) / 1000).toFixed(2));
    const merged = mergePanelBlockers(panelResults);
    const allApproved = panelResults.length > 0 && panelResults.every((r) => r.approved === true);
    const substantiveBlockers = merged.filter((b) => b.isTransport !== true);

    const entry = {
      round,
      sec: roundSec,
      converged: allApproved,
      verdicts: panelResults.map((r) => ({
        reviewer: r.reviewer,
        provider: r.provider,
        verdict: r.verdict,
        approved: r.approved,
        blockerCount: r.blockers.length,
        ...(r.notes ? { notes: r.notes } : {}),
        ...(r.error ? { error: r.error } : {}),
      })),
      blockers: merged,
      revisionApplied: false,
      revisionSummary: "",
    };

    if (prevBlockers.length > 0) {
      const resolvedDelta = Math.max(0, prevBlockers.length - merged.length);
      blockersResolved += resolvedDelta;
    }

    if (allApproved) {
      converged = true;
      openBlockers = [];
      history.push(entry);
      onRound?.(entry);
      break;
    }

    openBlockers = merged;
    const canRevise = round < capRounds && typeof revise === "function" && substantiveBlockers.length > 0;
    let stopAfterRejectedRevision = false;
    if (canRevise) {
      try {
        const rev = await revise({
          round,
          blockers: substantiveBlockers,
          panelResults,
          history,
        });
        const accepted = rev !== false && rev?.accepted !== false;
        entry.revisionApplied = Boolean(accepted);
        entry.revisionSummary = String(rev?.summary || (accepted ? `Addressed ${substantiveBlockers.length} blocker(s)` : "Revision rejected (kept clean candidate)"));
        revisionSummary = entry.revisionSummary;
        if (!accepted) {
          stopAfterRejectedRevision = true;
        }
      } catch (revErr) {
        entry.revisionApplied = false;
        entry.revisionSummary = `Revision failed: ${revErr?.message || revErr}`;
        revisionSummary = entry.revisionSummary;
        stopAfterRejectedRevision = true;
      }
    }

    prevBlockers = merged;
    history.push(entry);
    onRound?.(entry);
    if (stopAfterRejectedRevision) break;
  }

  return {
    skipped: false,
    gate,
    subjectId,
    panel: activePanel,
    converged,
    rounds: history.length,
    blockersResolved,
    openBlockers,
    history,
    sec: Number(((performance.now() - t0) / 1000).toFixed(2)),
  };
}
