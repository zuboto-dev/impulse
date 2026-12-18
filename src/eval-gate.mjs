/**
 * impulse/src/eval-gate.mjs — Blind A/B Multimodal Visual & Video Evaluation Gate (Apache-2.0)
 *
 * Replaces self-grading and misleading geometry/node-count proxies with:
 *   1. Objective pixel-craft metrics (canvas coverage %, saturated color %, strong foreground ink %)
 *      computed directly from rendered frames via ffmpeg raw RGB24 sampling.
 *   2. High-resolution multi-beat contact sheets (p20, p50, p80, p96 Desktop 16:9 + p50, p88 Mobile 9:16)
 *      plus optional 720p rendered MP4 video+audio clips for temporal/sonic inspection.
 *   3. Cryptographically randomized Blind A/B Multimodal Judging (hiding Golden vs Candidate labels)
 *      with fail-closed pass/reject logic.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { createChromeAuditPool, countDomIssues } from "./chrome-gate.mjs";
import { exportImpulseVideo } from "./exporter-video.mjs";

export const EVAL_RUBRIC_AXES = Object.freeze([
  "visualRichnessAndFullBleed",
  "heroSubjectClarity",
  "alignmentAndPolish",
  "storyAndEnding",
  "overallWatchability",
]);

/**
 * Compute objective foreground visual-craft metrics directly from rendered JPEG/PNG frames.
 * Catches empty beige worksheets, faint 20%-dimmed ghost wireframes, and low-contrast regressions
 * that geometry QA (`0/0/0`) and raw `svgNodes` counts completely miss.
 */
export function analyzeFrameCraftMetrics(imgPaths = []) {
  const valid = (Array.isArray(imgPaths) ? imgPaths : []).filter((p) => p && fsSync.existsSync(p));
  if (valid.length === 0) {
    return {
      frameCount: 0,
      canvasCoveragePct: 0,
      saturatedAccentPct: 0,
      strongInkPct: 0,
      perFrame: [],
    };
  }

  const W = 240;
  const H = 135;
  const perFrame = [];

  for (const imgPath of valid) {
    const raw = execFileSync(
      "ffmpeg",
      ["-v", "error", "-i", imgPath, "-vf", `scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
      { maxBuffer: 4 * 1024 * 1024 }
    );
    const pxCount = Math.floor(raw.length / 3);
    if (pxCount < 100) continue;

    // Estimate dominant canvas background color using median across perimeter points
    // (robust against a single tinted top header bar or single corner badge skewing bg color)
    const sampleCoords = [
      [4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5],
      [4, Math.floor(H * 0.35)], [W - 5, Math.floor(H * 0.35)],
      [4, Math.floor(H * 0.65)], [W - 5, Math.floor(H * 0.65)],
      [Math.floor(W * 0.25), H - 5], [Math.floor(W * 0.75), H - 5],
      [12, Math.floor(H * 0.5)], [W - 13, Math.floor(H * 0.5)],
    ];
    const medianOf = (arr) => {
      const s = [...arr].sort((a, b) => a - b);
      return s[Math.floor(s.length / 2)];
    };
    const rSamples = [], gSamples = [], bSamples = [];
    for (const [sx, sy] of sampleCoords) {
      const o = (sy * W + sx) * 3;
      rSamples.push(raw[o]);
      gSamples.push(raw[o + 1]);
      bSamples.push(raw[o + 2]);
    }
    const bgR = medianOf(rSamples);
    const bgG = medianOf(gSamples);
    const bgB = medianOf(bSamples);
    const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

    // Exclude bottom subtitle band (bottom 14% of frame) so caption pills don't inflate foreground metrics
    const usableH = Math.floor(H * 0.86);
    const usablePx = W * usableH;
    let covered = 0;
    let saturated = 0;
    let strongInk = 0;

    for (let y = 2; y < usableH; y++) {
      for (let x = 2; x < W - 2; x++) {
        const o = (y * W + x) * 3;
        const r = raw[o], g = raw[o + 1], b = raw[o + 2];
        const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (dist > 34) covered++;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (chroma > 36 && dist > 34) saturated++;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (Math.abs(lum - bgLum) > 48) strongInk++;
      }
    }

    perFrame.push({
      file: path.basename(imgPath),
      canvasCoveragePct: Number(((covered / usablePx) * 100).toFixed(1)),
      saturatedAccentPct: Number(((saturated / usablePx) * 100).toFixed(1)),
      strongInkPct: Number(((strongInk / usablePx) * 100).toFixed(1)),
    });
  }

  const avg = (key) =>
    perFrame.length
      ? Number((perFrame.reduce((s, f) => s + f[key], 0) / perFrame.length).toFixed(1))
      : 0;

  return {
    frameCount: perFrame.length,
    canvasCoveragePct: avg("canvasCoveragePct"),
    saturatedAccentPct: avg("saturatedAccentPct"),
    strongInkPct: avg("strongInkPct"),
    perFrame,
  };
}

function stitchGrid(imgPaths, outPath, { cols, tileW, tileH, pad = 3 }) {
  const n = imgPaths.length;
  if (n === 0) return;
  const rows = Math.ceil(n / cols);
  const fullW = tileW + pad * 2;
  const fullH = tileH + pad * 2;
  const args = ["-y", "-loglevel", "error"];
  for (const p of imgPaths) args.push("-i", p);
  const filters = imgPaths.map(
    (_, i) => `[${i}:v]scale=${tileW}:${tileH},pad=${fullW}:${fullH}:${pad}:${pad}:#1e293b[v${i}]`
  );
  const totalSlots = rows * cols;
  let needBlank = false;
  for (let k = n; k < totalSlots; k++) needBlank = true;
  if (needBlank) {
    filters.push(`color=c=#1e293b:s=${fullW}x${fullH}:d=1[blank]`);
  }
  const rowLabels = [];
  for (let r = 0; r < rows; r++) {
    const inputs = [];
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      inputs.push(idx < n ? `[v${idx}]` : "[blank]");
    }
    if (cols === 1) {
      rowLabels.push(inputs[0]);
    } else {
      filters.push(`${inputs.join("")}hstack=inputs=${cols}[row${r}]`);
      rowLabels.push(`[row${r}]`);
    }
  }
  const fc =
    rows === 1
      ? `${filters.join(";")}`
      : `${filters.join(";")};${rowLabels.join("")}vstack=inputs=${rows}`;
  args.push("-filter_complex", fc);
  if (rows === 1 && cols > 1) args.push("-map", "[row0]");
  args.push("-frames:v", "1", "-q:v", "2", outPath);
  execFileSync("ffmpeg", args);
}

/**
 * Capture full-resolution multi-beat Desktop (p20, p50, p80, p96) and Mobile (p50, p88)
 * contact sheets + pixel craft telemetry + optional 720p rendered MP4 (with real audio + SFX).
 */
export async function prepareBuildEvalBundle(buildDir, outDir, { slotLabel = "A", renderMp4 = false, pool = null } = {}) {
  const absBuild = path.resolve(buildDir);
  const absOut = path.resolve(outDir);
  await fs.mkdir(absOut, { recursive: true });

  const cachePath = path.join(absBuild, "scenes.cache.json");
  const manifestPath = path.join(absBuild, "manifest.json");
  if (!fsSync.existsSync(cachePath)) {
    throw new Error(`Missing scenes.cache.json in ${absBuild}`);
  }
  const cache = JSON.parse(await fs.readFile(cachePath, "utf8"));
  const manifest = fsSync.existsSync(manifestPath) ? JSON.parse(await fs.readFile(manifestPath, "utf8")) : {};
  const scenes = Array.isArray(cache.finalScenes) ? cache.finalScenes : [];
  const audios = Array.isArray(cache.scenesAudio) ? cache.scenesAudio : [];
  if (scenes.length === 0) throw new Error(`No scenes found in ${cachePath}`);

  const frameDir = path.join(absOut, `frames_${slotLabel}`);
  await fs.mkdir(frameDir, { recursive: true });

  const ownsPool = !pool;
  const activePool = pool || (await createChromeAuditPool());
  const allDeskFrames = [];
  const allMobFrames = [];
  let deskIssues = 0, tabIssues = 0, mobIssues = 0;

  try {
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      const aud = audios[i] || { chunks: [], wordMap: {}, durationSec: s.durationSec || 12 };
      const qa = await activePool.auditScene({
        fnName: s.fnName,
        sceneCode: s.code,
        durationSec: s.durationSec || aud.durationSec || 12,
        chunks: aud.chunks || [],
        wordMap: aud.wordMap || s.wordMap || {},
        beatStarts: s.beatStarts || aud.beatStarts || [0.2, 4, 8],
        layoutId: s.layout || "editorial-poster",
        mustShowExact: s.mustShowExact || [],
        assets: cache.assets || manifest.assets || {},
        intakeBudget: "balanced",
        isFinalScene: i === scenes.length - 1,
        endingArchetype: cache.blueprint?.endingArchetype || "bookend_mirror",
        autoUnDim: true,
        qaDir: frameDir,
        tag: `${slotLabel}_s${i + 1}`,
      });
      deskIssues += countDomIssues(qa.domDesktop);
      tabIssues += countDomIssues(qa.domTablet);
      mobIssues += countDomIssues(qa.domMobile);

      // Select 4 temporal beats across each scene: early (p30), mid (p50), climax (p86), close (p96)
      const pick = [qa.deskImgs?.[1], qa.deskImgs?.[2], qa.deskImgs?.[4], qa.deskImgs?.[5]].filter(Boolean);
      allDeskFrames.push(...pick);
      if (qa.mobileHeroImg) allMobFrames.push(qa.mobileHeroImg);
    }
  } finally {
    if (ownsPool) await activePool.close().catch(() => {});
  }

  // Build crisp high-res contact sheet: 4 columns (beats p30/p50/p86/p96) × N rows (scenes) at 480×270 per tile -> 1944×1104!
  const deskSheetPath = path.join(absOut, `sheet_${slotLabel}_desktop.jpg`);
  stitchGrid(allDeskFrames, deskSheetPath, { cols: 4, tileW: 480, tileH: 270, pad: 3 });

  const mobSheetPath = path.join(absOut, `sheet_${slotLabel}_mobile.jpg`);
  stitchGrid(allMobFrames, mobSheetPath, { cols: Math.min(4, Math.max(1, allMobFrames.length)), tileW: 360, tileH: 640, pad: 4 });

  const craftMetrics = analyzeFrameCraftMetrics(allDeskFrames);

  let mp4Path = null;
  if (renderMp4) {
    mp4Path = path.join(absOut, `preview_${slotLabel}.mp4`);
    await exportImpulseVideo({
      buildDir: absBuild,
      outPath: mp4Path,
      format: "mp4",
      viewport: "desktop",
      resolution: "720p",
      frameFormat: "jpeg",
      fps: 24,
      workers: 2,
      crf: 22,
      includeSubtitles: true,
      includeSfx: true,
    });
  }

  const scriptText = scenes
    .map((s, i) => `Scene ${i + 1} (${s.layout}, ${Number(s.durationSec || 0).toFixed(1)}s): ${s.narration || ""}`)
    .join("\n");
  const scriptPath = path.join(absOut, `script_${slotLabel}.txt`);
  await fs.writeFile(scriptPath, scriptText + "\n", "utf8");

  return {
    slotLabel,
    sceneCount: scenes.length,
    durationSec: Number(manifest.durationSec || scenes.reduce((a, s) => a + (Number(s.durationSec) || 0), 0)).toFixed(1),
    qa: { deskIssues, tabIssues, mobIssues },
    craftMetrics,
    deskSheetPath,
    mobSheetPath,
    mp4Path,
    scriptPath,
    scriptText,
  };
}

export function assignBlindAbSlots({ goldenDir, candidateDir, seed = null }) {
  let flip;
  if (seed !== null && seed !== undefined) {
    const h = crypto.createHash("sha256").update(String(seed)).digest();
    flip = h[0] % 2;
  } else {
    flip = crypto.randomInt(0, 2);
  }
  if (flip === 0) {
    return {
      A: { role: "golden", dir: path.resolve(goldenDir) },
      B: { role: "candidate", dir: path.resolve(candidateDir) },
      goldenSlot: "A",
      candidateSlot: "B",
    };
  }
  return {
    A: { role: "candidate", dir: path.resolve(candidateDir) },
    B: { role: "golden", dir: path.resolve(goldenDir) },
    goldenSlot: "B",
    candidateSlot: "A",
  };
}

export function buildBlindAbJudgePrompt({ bundleA, bundleB, topicTitle = "" }) {
  return `You are a ruthless, independent Blind Visual & Editorial Film Judge evaluating TWO anonymized short-form explainer videos (Video A vs Video B) for the topic: "${topicTitle || "Explainer Video"}".
You do NOT know which video is old vs new. Judge purely on what a discerning human viewer actually sees and experiences!

INSPECT THESE FOUR HIGH-RESOLUTION MULTI-BEAT CONTACT SHEETS (each desktop sheet shows 4 timebeats per scene — p30, p50, p86, p96 — across every row/scene; each mobile sheet shows native 9:16 framing):
- Video A Desktop 4-beat sheet: ${bundleA.deskSheetPath}
- Video A Mobile 9:16 sheet: ${bundleA.mobSheetPath}
- Video B Desktop 4-beat sheet: ${bundleB.deskSheetPath}
- Video B Mobile 9:16 sheet: ${bundleB.mobSheetPath}

VIDEO A NARRATION (${bundleA.durationSec}s, ${bundleA.sceneCount} scenes):
${bundleA.scriptText}

VIDEO B NARRATION (${bundleB.durationSec}s, ${bundleB.sceneCount} scenes):
${bundleB.scriptText}

STRICT JUDGING RUBRIC (score 0.0 to 10.0 on each axis for BOTH Video A and Video B):
1. visualRichnessAndFullBleed: Lush, full-bleed, recognizable editorial artwork & saturated visual storytelling vs. sparse/empty beige wireframes, boxed mini-widgets, or generic bar charts. (Penalize heavily if >60% of frame is empty paper or timid line boxes!)
2. heroSubjectClarity: Is the iconic subject itself unmistakably prominent and vivid across beats — NOT missing, shrunk into a tiny icon, or washed out into pale 20%-opacity ghost fog?
3. alignmentAndPolish: Zero slashed text, zero overflowing borders/tags, zero overlapping elements, crisp typography, and uncropped native Mobile 9:16 framing.
4. storyAndEnding: Cohesive causal story where every scene advances one clear arc and the final scene feels complete, unhurried, and genuinely earned (not abruptly cut off or dry).
5. overallWatchability: Would a smart viewer actually enjoy watching this video from start to finish?

IMPORTANT: Read all four image files listed above using your image-reading tool BEFORE scoring! Never guess without inspecting every row of both desktop and mobile sheets.

Return STRICT JSON ONLY (no markdown fences, no commentary outside JSON):
{
  "winner": "A" | "B" | "TIE",
  "margin": "clear" | "narrow" | "tie",
  "scores": {
    "A": {
      "visualRichnessAndFullBleed": 0,
      "heroSubjectClarity": 0,
      "alignmentAndPolish": 0,
      "storyAndEnding": 0,
      "overallWatchability": 0
    },
    "B": {
      "visualRichnessAndFullBleed": 0,
      "heroSubjectClarity": 0,
      "alignmentAndPolish": 0,
      "storyAndEnding": 0,
      "overallWatchability": 0
    }
  },
  "criticalFlaws": {
    "A": ["Concrete flaw if any"],
    "B": ["Concrete flaw if any"]
  },
  "verdictReason": "2-3 blunt, concrete sentences explaining why the winning video is genuinely better to watch."
}`;
}

export function evaluateBlindAbVerdict(rawJudge, assignment, { candidateQa = null } = {}) {
  const scoreBlock = (slot) => {
    const s = rawJudge?.scores?.[slot] || {};
    const vals = EVAL_RUBRIC_AXES.map((k) => Number(s[k])).filter((n) => Number.isFinite(n));
    const avg = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : 0;
    const min = vals.length ? Number(Math.min(...vals).toFixed(2)) : 0;
    return { axes: s, avg, min };
  };

  const gold = scoreBlock(assignment.goldenSlot);
  const cand = scoreBlock(assignment.candidateSlot);
  const winnerSlot = String(rawJudge?.winner || "TIE").trim().toUpperCase();
  const winnerRole =
    winnerSlot === assignment.candidateSlot
      ? "candidate"
      : winnerSlot === assignment.goldenSlot
        ? "golden"
        : "tie";

  const candFlaws = Array.isArray(rawJudge?.criticalFlaws?.[assignment.candidateSlot])
    ? rawJudge.criticalFlaws[assignment.candidateSlot].filter((x) => String(x || "").trim().length > 0)
    : [];
  const goldFlaws = Array.isArray(rawJudge?.criticalFlaws?.[assignment.goldenSlot])
    ? rawJudge.criticalFlaws[assignment.goldenSlot].filter((x) => String(x || "").trim().length > 0)
    : [];

  const qaClean = candidateQa
    ? (candidateQa.deskIssues === 0 && candidateQa.tabIssues === 0 && candidateQa.mobIssues === 0)
    : true;

  const rejectionReasons = [];
  if (winnerRole === "golden") rejectionReasons.push(`Lost blind A/B to Golden Baseline (${cand.avg} vs ${gold.avg})`);
  if (cand.min < 7.0) rejectionReasons.push(`Candidate minimum rubric axis below 7.0 (${cand.min})`);
  if (cand.avg < gold.avg - 0.25) rejectionReasons.push(`Candidate average score trailed Golden (${cand.avg} < ${gold.avg - 0.25})`);
  if (candFlaws.length > 0) rejectionReasons.push(`Candidate had ${candFlaws.length} critical visual flaw(s): ${candFlaws.join("; ")}`);
  if (!qaClean) rejectionReasons.push(`Candidate failed hardened Chrome QA (${candidateQa.deskIssues}/${candidateQa.tabIssues}/${candidateQa.mobIssues})`);

  return {
    candidatePassed: rejectionReasons.length === 0,
    winnerRole,
    winnerSlot,
    margin: String(rawJudge?.margin || "narrow"),
    golden: { slot: assignment.goldenSlot, ...gold, criticalFlaws: goldFlaws },
    candidate: { slot: assignment.candidateSlot, ...cand, criticalFlaws: candFlaws, qa: candidateQa },
    rejectionReasons,
    verdictReason: String(rawJudge?.verdictReason || "").trim(),
  };
}

function parseJudgeJson(raw) {
  const s = String(raw || "").trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cleaned = fenced ? fenced[1].trim() : s;
  try {
    return JSON.parse(cleaned);
  } catch {
    const i0 = cleaned.indexOf("{");
    const i1 = cleaned.lastIndexOf("}");
    if (i0 >= 0 && i1 > i0) return JSON.parse(cleaned.slice(i0, i1 + 1));
    throw new Error(`Invalid JSON from Blind A/B Judge: ${cleaned.slice(0, 220)}`);
  }
}

/**
 * Invoke an independent local CLI multimodal judge (Claude CLI with Read-only image access)
 * so the authoring agent NEVER grades its own homework!
 */
export async function invokeBlindClaudeVisionJudge(prompt, { model = "sonnet", workDir = process.cwd(), timeoutMs = 180000 } = {}) {
  const t0 = performance.now();
  return new Promise((resolve, reject) => {
    const child = spawn(
      "claude",
      [
        "-p",
        "--model",
        model,
        "--tools",
        "Read",
        "--permission-mode",
        "bypassPermissions",
        "--settings",
        '{"disableAllHooks":true}',
        "--strict-mcp-config",
        "--mcp-config",
        '{"mcpServers":{}}',
        "--",
        prompt,
      ],
      { cwd: workDir, stdio: ["ignore", "pipe", "pipe"] }
    );
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch {}
      reject(new Error(`Blind A/B judge timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);

    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
    child.on("close", (code) => {
      clearTimeout(timer);
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      if (code !== 0) {
        return reject(new Error(`Blind A/B judge exited ${code}: ${(stderr || stdout).slice(-300)}`));
      }
      try {
        resolve({ judge: parseJudgeJson(stdout), raw: stdout, sec });
      } catch (parseErr) {
        reject(parseErr);
      }
    });
  });
}

/**
 * Full Blind A/B Multimodal Evaluation Pipeline:
 *   1. Randomizes A vs B slot assignment and writes sealed ab_key.json
 *   2. Captures high-res 4-beat Desktop + Mobile contact sheets, objective pixel craft metrics, & optional 720p MP4s
 *   3. Runs independent blind multimodal judge (unless judgeMode === "none")
 *   4. Unseals result and returns fail-closed candidatePassed verdict!
 */
export async function runBlindAbEvaluation({
  goldenDir,
  candidateDir,
  outDir,
  topicTitle = "",
  renderMp4 = false,
  judgeMode = "claude",
  judgeModel = "sonnet",
  seed = null,
} = {}) {
  const absOut = path.resolve(outDir || "./dist/blind_ab_eval");
  await fs.mkdir(absOut, { recursive: true });
  const assignment = assignBlindAbSlots({ goldenDir, candidateDir, seed });
  await fs.writeFile(path.join(absOut, "ab_key.json"), JSON.stringify(assignment, null, 2), "utf8");

  const pool = await createChromeAuditPool();
  let bundleA, bundleB;
  try {
    bundleA = await prepareBuildEvalBundle(assignment.A.dir, absOut, { slotLabel: "A", renderMp4, pool });
    bundleB = await prepareBuildEvalBundle(assignment.B.dir, absOut, { slotLabel: "B", renderMp4, pool });
  } finally {
    await pool.close().catch(() => {});
  }

  const candidateBundle = assignment.candidateSlot === "A" ? bundleA : bundleB;
  const goldenBundle = assignment.goldenSlot === "A" ? bundleA : bundleB;

  let verdict = null;
  let judgeSec = 0;
  if (judgeMode !== "none" && judgeMode !== "off") {
    const prompt = buildBlindAbJudgePrompt({ bundleA, bundleB, topicTitle });
    const res = await invokeBlindClaudeVisionJudge(prompt, { model: judgeModel, workDir: absOut });
    judgeSec = res.sec;
    verdict = evaluateBlindAbVerdict(res.judge, assignment, { candidateQa: candidateBundle.qa });
  }

  const report = {
    topicTitle,
    assignment,
    golden: {
      slot: assignment.goldenSlot,
      dir: assignment.A.role === "golden" ? assignment.A.dir : assignment.B.dir,
      durationSec: goldenBundle.durationSec,
      qa: goldenBundle.qa,
      craftMetrics: goldenBundle.craftMetrics,
      deskSheetPath: goldenBundle.deskSheetPath,
      mobSheetPath: goldenBundle.mobSheetPath,
      mp4Path: goldenBundle.mp4Path,
    },
    candidate: {
      slot: assignment.candidateSlot,
      dir: assignment.A.role === "candidate" ? assignment.A.dir : assignment.B.dir,
      durationSec: candidateBundle.durationSec,
      qa: candidateBundle.qa,
      craftMetrics: candidateBundle.craftMetrics,
      deskSheetPath: candidateBundle.deskSheetPath,
      mobSheetPath: candidateBundle.mobSheetPath,
      mp4Path: candidateBundle.mp4Path,
    },
    judgeMode,
    judgeSec,
    verdict,
  };
  await fs.writeFile(path.join(absOut, "blind_ab_report.json"), JSON.stringify(report, null, 2), "utf8");
  return report;
}
