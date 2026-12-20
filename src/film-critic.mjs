/**
 * impulse/src/film-critic.mjs — Impulse Stage 4B Multimodal Vision Film Critic (Apache-2.0)
 *
 * Zero dependencies, ZERO silent paid API billing!
 * After Headless Chrome guarantees geometric perfection (0 overlaps, 0 clips), inspects rendered
 * Desktop (mid-scene + hero) and Mobile (9:16 hero) JPEG stills for focal clarity, concrete detail
 * depth, and anti-slop craft.
 *
 * Modes (--critic):
 *   - "auto" (default): Uses already-authenticated local CLI vision agents (codex-cli via `-i` or
 *                       claude-cli via read-only Read tool) — NEVER silently calls paid REST APIs!
 *   - "self" | "off": Skips internal critic so the host agent or operator inspects proof strips directly.
 *   - "codex-cli" | "claude-cli": Explicit local CLI vision review (zero API keys).
 *   - "gemini-api" | "openai-api": Explicit opt-in REST API vision review (never auto-selected).
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export class CriticTransportError extends Error {
  constructor(message, opts = {}) {
    super(message, opts?.cause ? { cause: opts.cause } : undefined);
    this.name = "CriticTransportError";
    this.isProviderTransportError = true;
    this.httpStatus = opts?.status ?? null;
  }
}

export function isProviderTransportError(err) {
  return Boolean(err && err.isProviderTransportError === true);
}

function stripFences(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) return m[1].trim();
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

export function parseFilmCriticJson(raw) {
  const cleaned = stripFences(raw);
  let obj;
  try {
    obj = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) obj = JSON.parse(cleaned.slice(start, end + 1));
    else throw new Error("Invalid JSON from Vision Film Critic");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new Error("Invalid JSON from Vision Film Critic");
  }
  const hasScoresObj = Boolean(obj.scores && typeof obj.scores === "object" && !Array.isArray(obj.scores));
  const sc = hasScoresObj ? obj.scores : {};
  const clamp10 = (v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) return 0;
    return Math.max(0, Math.min(10, v));
  };
  const scores = {
    hookAndHierarchy: clamp10(sc.hookAndHierarchy),
    detailDepth: clamp10(sc.detailDepth),
    antiSlopCraft: clamp10(sc.antiSlopCraft),
    showDontTell: clamp10(sc.showDontTell),
    mobileNativeCraft: clamp10(sc.mobileNativeCraft),
  };
  if (Object.prototype.hasOwnProperty.call(sc, "intakeClarity") && sc.intakeClarity !== undefined) {
    scores.intakeClarity = clamp10(sc.intakeClarity);
  }
  const vals = Object.values(scores);
  const avgScore = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  const minScore = Math.min(...vals);
  const aiSlopFlags = Array.isArray(obj.aiSlopFlags) ? obj.aiSlopFlags.filter(Boolean).map(String) : [];
  const detailGaps = Array.isArray(obj.detailGaps) ? obj.detailGaps.filter(Boolean).map(String) : [];
  const cognitiveOverload = Boolean(obj.cognitiveOverload);
  const overloadedRegions = Array.isArray(obj.overloadedRegions)
    ? obj.overloadedRegions.filter(Boolean).map(String)
    : [];
  const revisionNotes = String(obj.revisionNotes || "").trim();
  const explicitPass = obj.pass === undefined ? true : obj.pass === true;
  const pass = Boolean(
    hasScoresObj &&
    explicitPass &&
    !cognitiveOverload &&
    minScore >= 7 &&
    aiSlopFlags.length === 0 &&
    detailGaps.length === 0
  );
  return {
    pass,
    scores,
    avgScore,
    minScore,
    cognitiveOverload,
    overloadedRegions,
    aiSlopFlags,
    detailGaps,
    revisionNotes,
  };
}

function buildCriticPrompt({ scene, layoutId, visualIdentity, imgPaths = [], readFilesInstruction = false }) {
  const filesBlock = readFilesInstruction && imgPaths.length
    ? `\nFirst use your Read tool to inspect these 3 rendered JPEG stills on disk:\n${imgPaths.map((p, i) => `  - Image ${i + 1}: ${p}`).join("\n")}\n`
    : "";

  return `You are a Brutally Honest Principal Film Creative Director & Cognitive-Clarity Visual Critic reviewing rendered stills from an Impulse short-form explainer scene.${filesBlock}
You are reviewing 3 rendered stills of Scene "${scene.shortLabel}" (Format: "${layoutId}", Role: "${scene.narrativeRole || "Scene"}"):
- Image 1: Desktop 16:9 mid-scene frame
- Image 2: Desktop 16:9 settled hero frame
- Image 3: Mobile 9:16 vertical hero frame

SPOKEN NARRATION: "${scene.narration}"
PROMISED VERBATIM DETAILS: ${JSON.stringify(scene.mustShowExact || [])}
PROMISED VISUAL DETAILS: ${JSON.stringify(scene.visualDetails || [])}
SHARED VISUAL IDENTITY: ${JSON.stringify(visualIdentity || {})}

Evaluate ruthlessly on 6 dimensions (1-10 each):
1. "hookAndHierarchy": Does the eye lock onto ONE unmistakable visual focal point immediately, with crisp visual hierarchy and quiet dimming of non-active zones?
2. "intakeClarity": 5-Second Glance Comprehension — can a tired first-time viewer grasp the ONE core point of this frame within 5 seconds without reading a paragraph? FAIL ("intakeClarity" <= 6, "cognitiveOverload": true) ANY still that looks like a crowded slide with >25 simultaneously active printed words, verbose multi-line captions, or competing panels fighting at equal full brightness!
3. "detailDepth": Does the frame show domain-authentic visual craft & concrete schematic evidence (accurate diagrams, scale ticks, crisp visual metaphors, authentic icons/cutouts/photos, exact key numbers) WITHOUT cluttering the canvas? Generous clean whitespace is a STRENGTH, never penalize calm breathing room or ask for text walls!
4. "antiSlopCraft": Does it look like a hand-crafted editorial documentary film (restrained palette, crisp typography, deliberate negative space, authentic diagrams) — ZERO generic AI-template card soup, rainbow clutter, or cartoon clip-art?
5. "showDontTell": Does the visual genuinely EXPLAIN the spoken mechanism visually rather than repeating a bulleted text wall?
6. "mobileNativeCraft": Does the Mobile 9:16 still feel intentionally composed for vertical viewing with zero cramped edges, crowded stacks, or awkward empty voids?

If ANY score is below 7, OR if you detect cognitive overload (>25 active printed words or competing bright panels), set "pass": false, set "cognitiveOverload": true with exact "overloadedRegions" to trim or dim via api.focusLayer, list exact "aiSlopFlags" / "detailGaps", and provide surgical "revisionNotes" the SVG/HTML engineer can implement immediately without breaking layout clearance!

Return STRICT JSON ONLY (no markdown fences):
{
  "pass": true,
  "scores": {
    "hookAndHierarchy": 8,
    "intakeClarity": 8,
    "detailDepth": 8,
    "antiSlopCraft": 8,
    "showDontTell": 8,
    "mobileNativeCraft": 8
  },
  "cognitiveOverload": false,
  "overloadedRegions": [],
  "aiSlopFlags": [],
  "detailGaps": [],
  "revisionNotes": ""
}`;
}

async function callCodexCliVisionCritic(prompt, imgPaths) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-critic-codex-"));
  const outFile = path.join(tmpDir, "critic.txt");
  const explicitModel = String(process.env.IMPULSE_CRITIC_CODEX_MODEL || "").trim();
  const args = ["exec"];
  if (explicitModel && explicitModel.toLowerCase() !== "default") {
    args.push("-m", explicitModel);
  }
  args.push(
    "-c", 'model_reasoning_effort="low"',
    "--skip-git-repo-check",
    "--sandbox", "read-only",
    "-o", outFile
  );
  for (const img of imgPaths) args.push("-i", img);
  args.push("-");

  try {
    const res = await new Promise((resolve, reject) => {
      const child = spawn("codex", args, { stdio: ["pipe", "pipe", "pipe"] });
      let stderr = "";
      const timer = setTimeout(() => {
        child.kill("SIGTERM");
        reject(new CriticTransportError("Codex CLI Vision Critic timeout 120s"));
      }, 120000);
      child.stderr.on("data", (d) => (stderr += d.toString()));
      child.on("error", (err) => { clearTimeout(timer); reject(new CriticTransportError(err.message || String(err), { cause: err })); });
      child.on("close", (code) => { clearTimeout(timer); resolve({ code, stderr }); });
      child.stdin.write(prompt);
      child.stdin.end();
    });
    const text = (await fs.readFile(outFile, "utf8").catch(() => "")).trim();
    if (res.code !== 0 || !text) {
      throw new CriticTransportError(`Codex CLI Vision exit=${res.code}: ${res.stderr.slice(-220)}`);
    }
    return { provider: explicitModel ? `codex-cli:${explicitModel}` : "codex-cli:default", text };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function callClaudeCliVisionCritic(prompt, imgPaths) {
  const dirs = [...new Set(imgPaths.map((p) => path.dirname(path.resolve(p))))];
  const model = process.env.IMPULSE_CRITIC_CLAUDE_MODEL || "sonnet";
  const args = ["-p", "--model", model, "--effort", "low", "--tools", "Read", "--allowedTools", "Read", "--no-session-persistence"];
  for (const d of dirs) args.push("--add-dir", d);
  return new Promise((resolve, reject) => {
    const child = spawn("claude", args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new CriticTransportError("Claude CLI Vision Critic timeout 120s"));
    }, 120000);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (err) => { clearTimeout(timer); reject(new CriticTransportError(err.message || String(err), { cause: err })); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0 || !stdout.trim()) {
        return reject(new CriticTransportError(`Claude CLI Vision exit=${code}: ${stderr.slice(-220)}`));
      }
      resolve({ provider: `claude-cli:${model}`, text: stdout.trim() });
    });
    child.stdin.write(prompt);
    child.stdin.end();
  });
}

async function callGeminiApiVisionCritic(prompt, imgPaths) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new CriticTransportError("GEMINI_API_KEY missing");
  const model = process.env.IMPULSE_CRITIC_GEMINI_MODEL || "gemini-2.5-flash";
  const base = (process.env.IMPULSE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
  const url = `${base}/models/${encodeURIComponent(model)}:generateContent`;
  const parts = [{ text: prompt }];
  for (const p of imgPaths) {
    parts.push({ inline_data: { mime_type: "image/jpeg", data: (await fs.readFile(p)).toString("base64") } });
  }
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(120000),
    });
  } catch (err) {
    throw new CriticTransportError(`Gemini API Vision network error: ${err?.message || err}`, { cause: err });
  }
  if (!res.ok) {
    throw new CriticTransportError(`Gemini API Vision HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 220)}`, { status: res.status });
  }
  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new CriticTransportError(`Gemini API Vision invalid HTTP JSON envelope: ${err?.message || err}`, { cause: err });
  }
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  return { provider: `gemini-api:${model}`, text };
}

async function callOpenAiApiVisionCritic(prompt, imgPaths) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new CriticTransportError("OPENAI_API_KEY missing");
  const model = process.env.IMPULSE_CRITIC_OPENAI_MODEL || "gpt-4o-mini";
  const base = (process.env.IMPULSE_OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const content = [{ type: "text", text: prompt }];
  for (const p of imgPaths) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${(await fs.readFile(p)).toString("base64")}`, detail: "high" } });
  }
  let res;
  try {
    res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content }],
      }),
      signal: AbortSignal.timeout(120000),
    });
  } catch (err) {
    throw new CriticTransportError(`OpenAI API Vision network error: ${err?.message || err}`, { cause: err });
  }
  if (!res.ok) {
    throw new CriticTransportError(`OpenAI API Vision HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 220)}`, { status: res.status });
  }
  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new CriticTransportError(`OpenAI API Vision invalid HTTP JSON envelope: ${err?.message || err}`, { cause: err });
  }
  return { provider: `openai-api:${model}`, text: String(data.choices?.[0]?.message?.content || "").trim() };
}

function hasCmd(cmd) {
  return spawnSync("which", [cmd], { encoding: "utf8" }).status === 0;
}

/**
 * Resolves Stage 4B Vision Critic providers.
 * CRITICAL POLICY: "auto" NEVER calls paid Gemini/OpenAI REST API keys silently!
 * It uses ONLY already-authenticated local CLI agents (codex-cli / claude-cli).
 * External REST APIs require explicit opt-in ("gemini-api" or "openai-api").
 */
export function resolveCriticProviders(criticMode = "auto") {
  const mode = String(criticMode || "auto").toLowerCase();
  if (mode === "off" || mode === "none" || mode === "false" || mode === "agy" || mode === "self") return [];
  if (mode === "codex" || mode === "codex-cli") return hasCmd("codex") ? ["codex-cli"] : [];
  if (mode === "claude" || mode === "claude-cli") return hasCmd("claude") ? ["claude-cli"] : [];
  if (mode === "gemini-api" || mode === "gemini") return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) ? ["gemini-api"] : [];
  if (mode === "openai-api" || mode === "openai") return process.env.OPENAI_API_KEY ? ["openai-api"] : [];
  if (mode !== "auto") return [];
  // Default "auto": zero-API-key local CLI agents only!
  const list = [];
  if (hasCmd("codex")) list.push("codex-cli");
  if (hasCmd("claude")) list.push("claude-cli");
  return list;
}

export function resolveCriticProvider(criticMode = "auto") {
  return resolveCriticProviders(criticMode)[0] || null;
}

export async function critiqueSceneFrames({ scene, layoutId, visualIdentity, midImg, heroImg, mobileHeroImg, criticMode = "auto" }) {
  const mode = String(criticMode || "auto").toLowerCase();
  const providers = resolveCriticProviders(mode);
  if (providers.length === 0) {
    if (["off", "none", "false", "self", "agy", "auto"].includes(mode)) {
      return { skipped: true, pass: true, reason: "critic handled by host agent or disabled" };
    }
    throw new CriticTransportError(`Requested Vision Film Critic "${criticMode}" is unavailable (CLI not installed or required API key unset). Use --critic self or --critic off to skip.`);
  }

  const t0 = performance.now();
  const imgPaths = [midImg, heroImg, mobileHeroImg].filter(Boolean);
  let raw = null;
  let lastErr = null;

  for (const p of providers) {
    try {
      const prompt = buildCriticPrompt({ scene, layoutId, visualIdentity, imgPaths, readFilesInstruction: p === "claude-cli" });
      if (p === "codex-cli") raw = await callCodexCliVisionCritic(prompt, imgPaths);
      else if (p === "claude-cli") raw = await callClaudeCliVisionCritic(prompt, imgPaths);
      else if (p === "gemini-api") raw = await callGeminiApiVisionCritic(prompt, imgPaths);
      else if (p === "openai-api") raw = await callOpenAiApiVisionCritic(prompt, imgPaths);
      if (raw) break;
    } catch (err) {
      lastErr = err;
    }
  }
  if (!raw) throw lastErr || new Error("Vision Film Critic failed");
  const parsed = parseFilmCriticJson(raw.text);
  return {
    skipped: false,
    provider: raw.provider,
    sec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    ...parsed,
  };
}
