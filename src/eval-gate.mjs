/**
 * impulse/src/eval-gate.mjs — Blind A/B Multimodal Visual, Storyline & Video/Audio Evaluation Gate (Apache-2.0)
 *
 * Replaces self-grading and misleading geometry/node-count proxies with 5 independent fail-closed gates:
 *   1. Objective pixel-craft metrics (canvas coverage %, saturated color %, strong foreground ink %)
 *      + objective story/audio telemetry (WPM, trailing silence, final-scene length, dB loudness, anti-slop audit).
 *   2. High-resolution multi-beat contact sheets (p30, p50, p86, p96 Desktop 16:9 + Mobile 9:16)
 *      plus optional 720p rendered MP4 video+audio clips (with SFX + phrased BGM).
 *   3. Independent Fail-Closed VISUAL Gate (3 axes) + Independent Fail-Closed STORYLINE Gate (3 axes:
 *      Hook & Purpose, Causal Clarity & Comprehension, Ending Satisfaction) — pretty visuals can NEVER
 *      hide a confusing or abruptly cut-off storyline, and a strong script can NEVER hide washed-out frames.
 *   4. Optional True Blind MP4 VIDEO+AUDIO Judge Pass (motion/sync + vocal prosody/SFX/BGM pacing) via
 *      pluggable channels: `external` (zero-cost blind subagent/operator JSON verdict), `gemini-cli`,
 *      or explicit opt-in `gemini-api` (never auto-billed silently!).
 *   5. Hardened 3-viewport Chrome QA (0/0/0) & zero critical flaws.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createChromeAuditPool, countDomIssues } from "./chrome-gate.mjs";
import { exportImpulseVideo } from "./exporter-video.mjs";
import { auditScriptAntiSlop } from "./story-craft.mjs";

export const EVAL_VISUAL_AXES = Object.freeze([
  "visualRichnessAndFullBleed",
  "heroSubjectClarity",
  "alignmentAndPolish",
]);

export const EVAL_STORY_AXES = Object.freeze([
  "hookAndPurpose",
  "causalClarityAndComprehension",
  "endingSatisfaction",
]);

export const EVAL_MOTION_AUDIO_AXES = Object.freeze([
  "motionAndVisualSync",
  "audioPacingAndDelivery",
]);

export const EVAL_RUBRIC_AXES = Object.freeze([
  ...EVAL_VISUAL_AXES,
  ...EVAL_STORY_AXES,
  "overallWatchability",
]);

/**
 * Compute objective foreground visual-craft metrics directly from rendered JPEG/PNG frames.
 * Uses median perimeter sampling so a single header bar or corner badge never skews background detection.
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

function countWords(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Compute objective $0 storyline, audio loudness, speech pacing, and trailing-silence telemetry
 * directly from rendered MP4/MP3 media (via ffprobe + ffmpeg) and scenes.cache.json.
 */
export function analyzeVideoAudioMetrics({ mp4Path = null, audioPath = null, cache = null, topicTitle = "" } = {}) {
  const scenes = Array.isArray(cache?.finalScenes) ? cache.finalScenes : [];
  const totalSpokenWords = scenes.reduce((sum, s) => sum + countWords(s.narration), 0);
  const sceneDurSum = scenes.reduce((sum, s) => sum + (Number(s.durationSec) || 0), 0);
  const lastScene = scenes[scenes.length - 1] || null;
  const finalSceneDurationSec = lastScene ? Number((Number(lastScene.durationSec) || 0).toFixed(2)) : 0;
  const finalSceneWordCount = lastScene ? countWords(lastScene.narration) : 0;

  let mediaDurationSec = sceneDurSum;
  let hasAudioStream = false;
  let meanVolumeDb = null;
  let maxVolumeDb = null;
  let trailingSilenceSec = null;
  let videoWidth = null;
  let videoHeight = null;

  const mediaTarget = (mp4Path && fsSync.existsSync(mp4Path))
    ? mp4Path
    : (audioPath && fsSync.existsSync(audioPath) ? audioPath : null);

  if (mediaTarget) {
    try {
      const probeRaw = execFileSync(
        "ffprobe",
        ["-v", "error", "-show_streams", "-show_format", "-of", "json", mediaTarget],
        { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 }
      );
      const probe = JSON.parse(probeRaw);
      const dur = Number(probe?.format?.duration);
      if (Number.isFinite(dur) && dur > 0) mediaDurationSec = dur;
      const streams = Array.isArray(probe?.streams) ? probe.streams : [];
      const vStream = streams.find((s) => s.codec_type === "video");
      const aStream = streams.find((s) => s.codec_type === "audio");
      if (vStream) {
        videoWidth = Number(vStream.width) || null;
        videoHeight = Number(vStream.height) || null;
      }
      hasAudioStream = Boolean(aStream);
    } catch {}

    if (hasAudioStream) {
      try {
        const probeRes = spawnSync(
          "ffmpeg",
          ["-hide_banner", "-i", mediaTarget, "-af", "volumedetect,silencedetect=n=-38dB:d=0.35", "-f", "null", "-"],
          { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 }
        );
        const filterOut = String(probeRes.stderr || "");
        const meanM = filterOut.match(/mean_volume:\s*(-?[0-9.]+)\s*dB/i);
        const maxM = filterOut.match(/max_volume:\s*(-?[0-9.]+)\s*dB/i);
        if (meanM) meanVolumeDb = Number(Number(meanM[1]).toFixed(1));
        if (maxM) maxVolumeDb = Number(Number(maxM[1]).toFixed(1));
        const silStarts = [...filterOut.matchAll(/silence_start:\s*([0-9.]+)/g)].map((m) => Number(m[1]));
        const silEnds = [...filterOut.matchAll(/silence_end:\s*([0-9.]+)/g)].map((m) => Number(m[1]));
        if (silStarts.length > silEnds.length && mediaDurationSec > 0) {
          const lastStart = silStarts[silStarts.length - 1];
          trailingSilenceSec = Number(Math.max(0, mediaDurationSec - lastStart).toFixed(2));
        } else {
          trailingSilenceSec = 0;
        }
      } catch {}
    }
  }

  let storyAuditScore = null;
  let hookCloserLinked = null;
  let storyAuditIssues = [];
  if (scenes.length > 0) {
    try {
      const audit = auditScriptAntiSlop(
        {
          coreThesis: cache?.blueprint?.coreThesis || topicTitle || "",
          scenes: scenes.map((s) => ({
            id: s.id,
            narration: s.narration || "",
            mustShowExact: s.mustShowExact || [],
            visualDetails: s.visualDetails || [],
          })),
        },
        { title: topicTitle || cache?.blueprint?.title || "Video", facts: [] },
        { vibe: cache?.blueprint?.vibe || "editorial", intakeBudget: "off" }
      );
      storyAuditScore = audit.score;
      hookCloserLinked = audit.stats?.hookCloserLinked ?? null;
      storyAuditIssues = audit.issues || [];
    } catch {}
  }

  const effectiveDur = mediaDurationSec > 0 ? mediaDurationSec : sceneDurSum;
  const wordsPerMin = effectiveDur > 1 && totalSpokenWords > 0
    ? Number(((totalSpokenWords / effectiveDur) * 60).toFixed(1))
    : 0;

  return {
    durationSec: Number(effectiveDur.toFixed(2)),
    sceneCount: scenes.length,
    totalSpokenWords,
    wordsPerMin,
    finalSceneDurationSec,
    finalSceneWordCount,
    hasAudioStream,
    meanVolumeDb,
    maxVolumeDb,
    trailingSilenceSec,
    videoWidth,
    videoHeight,
    storyAuditScore,
    hookCloserLinked,
    storyAuditIssues,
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
  const blanksNeeded = Math.max(0, totalSlots - n);
  for (let b = 0; b < blanksNeeded; b++) {
    filters.push(`color=c=#1e293b:s=${fullW}x${fullH}:d=1[blank${b}]`);
  }
  const rowLabels = [];
  let blankCursor = 0;
  for (let r = 0; r < rows; r++) {
    const inputs = [];
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      inputs.push(idx < n ? `[v${idx}]` : `[blank${blankCursor++}]`);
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
  if (rows === 1) args.push("-map", cols > 1 ? "[row0]" : "[v0]");
  args.push("-frames:v", "1", "-q:v", "2", outPath);
  execFileSync("ffmpeg", args);
}

/**
 * Capture full-resolution multi-beat Desktop (p30, p50, p86, p96) and Mobile (9:16)
 * contact sheets + pixel craft telemetry + story/audio telemetry + optional 720p rendered MP4.
 */
export async function prepareBuildEvalBundle(
  buildDir,
  outDir,
  { slotLabel = "A", renderMp4 = false, reuseMp4Path = null, topicTitle = "", pool = null } = {}
) {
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
        heroAssets: Array.isArray(cache.heroAssets) ? cache.heroAssets : [],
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

      const pick = [qa.deskImgs?.[1], qa.deskImgs?.[2], qa.deskImgs?.[4], qa.deskImgs?.[5]].filter(Boolean);
      allDeskFrames.push(...pick);
      if (qa.mobileHeroImg) allMobFrames.push(qa.mobileHeroImg);
    }
  } finally {
    if (ownsPool) await activePool.close().catch(() => {});
  }

  const deskSheetPath = path.join(absOut, `sheet_${slotLabel}_desktop.jpg`);
  stitchGrid(allDeskFrames, deskSheetPath, { cols: 4, tileW: 480, tileH: 270, pad: 3 });

  const mobSheetPath = path.join(absOut, `sheet_${slotLabel}_mobile.jpg`);
  stitchGrid(allMobFrames, mobSheetPath, { cols: Math.min(4, Math.max(1, allMobFrames.length)), tileW: 360, tileH: 640, pad: 4 });

  const craftMetrics = analyzeFrameCraftMetrics(allDeskFrames);

  let mp4Path = null;
  if (reuseMp4Path && fsSync.existsSync(reuseMp4Path)) {
    mp4Path = path.join(absOut, `preview_${slotLabel}.mp4`);
    if (path.resolve(reuseMp4Path) !== path.resolve(mp4Path)) {
      await fs.copyFile(reuseMp4Path, mp4Path);
    }
  } else if (renderMp4) {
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

  const audioMp3 = path.join(absBuild, "narration.mp3");
  const audioStoryMetrics = analyzeVideoAudioMetrics({
    mp4Path,
    audioPath: fsSync.existsSync(audioMp3) ? audioMp3 : null,
    cache,
    topicTitle: topicTitle || manifest.title || cache.blueprint?.title || "",
  });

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
    audioStoryMetrics,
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

/**
 * Build a 100% blind 7-axis Visual + Storyline judge prompt (equal 3-axis weight on Visuals AND 3-axis weight on Storyline!).
 */
export function buildBlindAbJudgePrompt({ bundleA, bundleB, topicTitle = "" }) {
  return `You are a ruthless, independent Blind Visual & Storytelling Film Judge evaluating TWO anonymized short-form explainer videos (Video A vs Video B) for the topic: "${topicTitle || "Explainer Video"}".
You do NOT know which video is old vs new. Judge BOTH visual craft AND narrative storytelling with equal rigor — NEVER let pretty visuals excuse a confusing or abruptly cut-off story, and NEVER let a good script excuse washed-out wireframe visuals!

INSPECT THESE FOUR HIGH-RESOLUTION MULTI-BEAT CONTACT SHEETS (each desktop sheet shows 4 timebeats per scene — p30, p50, p86, p96 — across every row/scene; each mobile sheet shows native 9:16 framing):
- Video A Desktop 4-beat sheet: ${bundleA.deskSheetPath}
- Video A Mobile 9:16 sheet: ${bundleA.mobSheetPath}
- Video B Desktop 4-beat sheet: ${bundleB.deskSheetPath}
- Video B Mobile 9:16 sheet: ${bundleB.mobSheetPath}

VIDEO A NARRATION (${bundleA.durationSec}s, ${bundleA.sceneCount} scenes):
${bundleA.scriptText}

VIDEO B NARRATION (${bundleB.durationSec}s, ${bundleB.sceneCount} scenes):
${bundleB.scriptText}

STRICT 7-AXIS JUDGING RUBRIC (score 0.0 to 10.0 on EVERY axis for BOTH Video A and Video B):
VISUAL CRAFT PILLAR (3 axes):
1. visualRichnessAndFullBleed: Lush, full-bleed, recognizable editorial artwork & saturated visual storytelling vs. sparse/empty beige wireframes, boxed mini-widgets, or generic bar charts. (Penalize heavily if >60% of frame is empty paper or timid line boxes!)
2. heroSubjectClarity: Is the iconic subject itself unmistakably prominent and vivid across beats — NOT missing, shrunk into a tiny icon, or washed out into pale 20%-opacity ghost fog?
3. alignmentAndPolish: Zero slashed text, zero overflowing borders/tags, zero overlapping elements, crisp typography, and uncropped native Mobile 9:16 framing.

STORYLINE PILLAR (3 axes — EQUAL WEIGHT TO VISUALS!):
4. hookAndPurpose: Does Scene 1 immediately open a compelling paradox, stakes contrast, or mystery so the viewer NEVER thinks "Wait — why are you telling me this?"
5. causalClarityAndComprehension: Does every scene advance ONE unified causal story (BUT / THEREFORE transitions) rather than a disconnected trivia list, staying effortless to grasp on first watch?
6. endingSatisfaction: Does the final scene feel complete, unhurried, and genuinely earned — resolving Scene 1's opening premise cleanly rather than cutting off abruptly, piling on unrelated trivia, or trailing off vaguely?

HOLISTIC AXIS (1 axis):
7. overallWatchability: Combining visuals AND story together, would a smart viewer actually enjoy watching this video from start to finish?

IMPORTANT: Read all four image files listed above using your image-reading tool AND carefully read both complete narration scripts BEFORE scoring!

Return STRICT JSON ONLY (no markdown fences, no commentary outside JSON):
{
  "winner": "A" | "B" | "TIE",
  "visualWinner": "A" | "B" | "TIE",
  "storyWinner": "A" | "B" | "TIE",
  "margin": "clear" | "narrow" | "tie",
  "scores": {
    "A": {
      "visualRichnessAndFullBleed": 0,
      "heroSubjectClarity": 0,
      "alignmentAndPolish": 0,
      "hookAndPurpose": 0,
      "causalClarityAndComprehension": 0,
      "endingSatisfaction": 0,
      "overallWatchability": 0
    },
    "B": {
      "visualRichnessAndFullBleed": 0,
      "heroSubjectClarity": 0,
      "alignmentAndPolish": 0,
      "hookAndPurpose": 0,
      "causalClarityAndComprehension": 0,
      "endingSatisfaction": 0,
      "overallWatchability": 0
    }
  },
  "criticalFlaws": {
    "A": [],
    "B": []
  },
  "polishNotes": {
    "A": ["Optional minor visual or story polish suggestion (NOT a dealbreaker)"],
    "B": ["Optional minor visual or story polish suggestion (NOT a dealbreaker)"]
  },
  "visualVerdictReason": "1-2 concrete sentences comparing visual craft between A and B.",
  "storyVerdictReason": "1-2 concrete sentences comparing hook, causal flow, comprehension, and ending between A and B.",
  "verdictReason": "2-3 blunt, concrete sentences explaining why the winning video is genuinely better to watch as a whole."
}

CRITICAL FLAWS RULE: Put an item in "criticalFlaws" ONLY for true watchability dealbreakers — unreadable/slashed/overlapping text, clipped captions, missing/invisible hero subject, washed-out 20%-opacity ghost wireframe (>60% empty paper across a scene), broken/cropped mobile framing, confusing disconnected storyline ("why are you telling me this?"), or an abruptly severed/broken ending. Return [] for "criticalFlaws" when a video is cleanly watchable and put minor aesthetic or copy suggestions in "polishNotes" instead!`;
}

/**
 * Build a 100% blind MP4 Video+Audio multimodal judge prompt.
 * Evaluates real-time 60fps motion choreography, spoken vocal prosody, SFX/BGM balance,
 * live storytelling comprehension, and ending cadence directly from anonymized preview_A.mp4 & preview_B.mp4!
 */
export function buildBlindMp4JudgePrompt({ bundleA, bundleB, topicTitle = "" }) {
  return `You are an independent Blind Video & Audio Film Judge watching and listening to TWO anonymized rendered MP4 explainer videos (Video A vs Video B) for the topic: "${topicTitle || "Explainer Video"}".
You do NOT know which video is old vs new. Watch AND listen to BOTH full MP4 videos from 0:00 to the very last second before scoring!

MEDIA FILES TO WATCH & LISTEN TO (anonymized):
- Video A MP4 (${bundleA.durationSec}s, ${bundleA.sceneCount} scenes): ${bundleA.mp4Path || "preview_A.mp4"}
- Video B MP4 (${bundleB.durationSec}s, ${bundleB.sceneCount} scenes): ${bundleB.mp4Path || "preview_B.mp4"}

STRICT REAL-TIME VIDEO + AUDIO + STORY RUBRIC (score 0.0 to 10.0 on EVERY axis for BOTH Video A and Video B):
MOTION & AUDIO PILLAR (2 axes — only judgeable by watching & hearing the live video!):
1. motionAndVisualSync: Smooth, fluid animation choreographed tightly to spoken words & visual reveals — zero frozen dead holds, jarring snaps, awkward cut timings, or visuals lagging behind narration.
2. audioPacingAndDelivery: Natural vocal prosody and breathing pauses (never rushed, clipped, or trailing into awkward dead silence), clean subtitle sync, balanced SFX/BGM mix, and satisfying sonic resolution at the close.

LIVE STORYTELLING PILLAR (3 axes — judged as experienced in real time!):
3. hookAndPurpose: Within the first 8 seconds, do you immediately feel hooked and understand WHY this story matters (never wondering "why are you telling me this?")?
4. causalClarityAndComprehension: On a single uninterrupted watch at normal speed, does the explanation click effortlessly scene to scene via clear cause-and-effect without feeling crammed or disjointed?
5. endingSatisfaction: Does the final scene + natural vocal finality (never mechanically stretched or cut off mid-sentence) + closing musical/visual hold land like a complete, earned film rather than cutting off abruptly or feeling vague?

HOLISTIC AXIS (1 axis):
6. overallWatchability: As a real viewer pressing Play, which video is genuinely better to watch and listen to from first frame to final chord?

Return STRICT JSON ONLY (no markdown fences, no commentary outside JSON):
{
  "winner": "A" | "B" | "TIE",
  "margin": "clear" | "narrow" | "tie",
  "scores": {
    "A": {
      "motionAndVisualSync": 0,
      "audioPacingAndDelivery": 0,
      "hookAndPurpose": 0,
      "causalClarityAndComprehension": 0,
      "endingSatisfaction": 0,
      "overallWatchability": 0
    },
    "B": {
      "motionAndVisualSync": 0,
      "audioPacingAndDelivery": 0,
      "hookAndPurpose": 0,
      "causalClarityAndComprehension": 0,
      "endingSatisfaction": 0,
      "overallWatchability": 0
    }
  },
  "criticalVideoAudioFlaws": {
    "A": [],
    "B": []
  },
  "polishNotes": {
    "A": [],
    "B": []
  },
  "verdictReason": "2-3 concrete sentences comparing motion fluidity, audio/voice delivery, pacing, story flow, and ending feel between Video A and Video B."
}

CRITICAL FLAWS RULE: Put an item in "criticalVideoAudioFlaws" ONLY for real playback dealbreakers (broken/missing/clipping audio, severe visual-audio desync, frozen scenes, unreadable flashing text, abrupt mid-thought ending cutoff, or incoherent narration). Return [] if playback is cleanly watchable and put minor polish ideas in "polishNotes".`;
}

function summarizeAxesStrict(scoreObj, axesList, slotLabel) {
  const s = scoreObj && typeof scoreObj === "object" && !Array.isArray(scoreObj) ? scoreObj : null;
  const vals = [];
  const picked = {};
  const invalidAxes = [];
  for (const k of axesList) {
    const raw = s ? s[k] : undefined;
    const isNum = typeof raw === "number" && Number.isFinite(raw) && raw >= 0 && raw <= 10;
    if (isNum) {
      vals.push(raw);
      picked[k] = raw;
    } else {
      invalidAxes.push(`${slotLabel}.${k}`);
    }
  }
  const complete = invalidAxes.length === 0 && vals.length === axesList.length;
  const avg = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : 0;
  const min = vals.length ? Number(Math.min(...vals).toFixed(2)) : 0;
  return { axes: picked, avg, min, count: vals.length, complete, invalidAxes };
}

function parseStrictWinner(slotRaw, assignment, fieldName) {
  const slot = typeof slotRaw === "string" ? slotRaw.trim().toUpperCase() : "";
  if (slot === assignment.candidateSlot) return { valid: true, slot, role: "candidate" };
  if (slot === assignment.goldenSlot) return { valid: true, slot, role: "golden" };
  if (slot === "TIE") return { valid: true, slot: "TIE", role: "tie" };
  return { valid: false, slot, role: "invalid", error: `Invalid ${fieldName} value "${String(slotRaw ?? "")}" (expected "A", "B", or "TIE")` };
}

function parseStrictFlawArray(container, slot, fieldName) {
  const raw = container && typeof container === "object" ? container[slot] : undefined;
  if (!Array.isArray(raw)) {
    return { valid: false, flaws: [], error: `Missing or non-array ${fieldName}.${slot}` };
  }
  const flaws = raw.map((x) => String(x || "").trim()).filter(Boolean);
  return { valid: true, flaws, error: null };
}

function isValidCleanQa(candidateQa) {
  if (!candidateQa || typeof candidateQa !== "object") {
    return { valid: false, clean: false, reason: "Candidate Chrome QA metrics missing (fail-closed)" };
  }
  const d = candidateQa.deskIssues;
  const t = candidateQa.tabIssues;
  const m = candidateQa.mobIssues;
  const validNums = [d, t, m].every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0);
  if (!validNums) {
    return { valid: false, clean: false, reason: `Malformed candidate Chrome QA counts (${d}/${t}/${m})` };
  }
  if (d !== 0 || t !== 0 || m !== 0) {
    return { valid: true, clean: false, reason: `Candidate failed hardened Chrome QA (${d}/${t}/${m})` };
  }
  return { valid: true, clean: true, reason: null };
}

/**
 * Unseal and enforce 5 INDEPENDENT fail-closed quality gates:
 *   1. Overall Blind Winner Gate (requires ALL 7 axes finite in [0,10] for BOTH A and B + strict winner)
 *   2. Independent Visual Craft Gate (all 3 visual axes complete, >= 7.0, within 0.25 of Golden)
 *   3. Independent Storyline Gate (all 3 story axes complete, >= 7.0, within 0.25 of Golden)
 *   4. Independent MP4 Video+Audio Gate (required when videoRequired or rawVideoJudge is provided)
 *   5. Hardened 3-Viewport Chrome QA (must be present & 0/0/0) + explicit criticalFlaws arrays empty
 */
export function evaluateBlindAbVerdict(
  rawJudge,
  assignment,
  { candidateQa = null, rawVideoJudge = null, videoRequired = false } = {}
) {
  const schemaErrors = [];
  const buildRoleBlock = (slot) => {
    const s = rawJudge?.scores?.[slot];
    const visual = summarizeAxesStrict(s, EVAL_VISUAL_AXES, slot);
    const story = summarizeAxesStrict(s, EVAL_STORY_AXES, slot);
    const watchSummary = summarizeAxesStrict(s, ["overallWatchability"], slot);
    const watch = watchSummary.complete ? watchSummary.axes.overallWatchability : null;
    const missing = [...visual.invalidAxes, ...story.invalidAxes, ...watchSummary.invalidAxes];
    if (missing.length > 0) schemaErrors.push(`Missing/invalid score axes: ${missing.join(", ")}`);
    const allVals = [
      ...Object.values(visual.axes),
      ...Object.values(story.axes),
      ...(watch !== null ? [watch] : []),
    ];
    const avg = allVals.length ? Number((allVals.reduce((a, b) => a + b, 0) / allVals.length).toFixed(2)) : 0;
    const min = allVals.length ? Number(Math.min(...allVals).toFixed(2)) : 0;
    const flawCheck = parseStrictFlawArray(rawJudge?.criticalFlaws, slot, "criticalFlaws");
    if (!flawCheck.valid) schemaErrors.push(flawCheck.error);
    const polishNotes = Array.isArray(rawJudge?.polishNotes?.[slot])
      ? rawJudge.polishNotes[slot].filter((x) => String(x || "").trim().length > 0)
      : [];
    return {
      slot,
      axes: s || {},
      visual,
      story,
      overallWatchability: watch,
      avg,
      min,
      complete: missing.length === 0,
      flawsValid: flawCheck.valid,
      criticalFlaws: flawCheck.flaws,
      polishNotes,
    };
  };

  const gold = buildRoleBlock(assignment.goldenSlot);
  const cand = buildRoleBlock(assignment.candidateSlot);
  const winParsed = parseStrictWinner(rawJudge?.winner, assignment, "winner");
  if (!winParsed.valid) schemaErrors.push(winParsed.error);
  const winnerSlot = winParsed.slot;
  const winnerRole = winParsed.role;

  let visualWinnerRole;
  if (rawJudge?.visualWinner !== undefined) {
    const vw = parseStrictWinner(rawJudge.visualWinner, assignment, "visualWinner");
    if (!vw.valid) schemaErrors.push(vw.error);
    visualWinnerRole = vw.role;
  } else {
    visualWinnerRole = cand.visual.avg > gold.visual.avg + 0.1 ? "candidate" : gold.visual.avg > cand.visual.avg + 0.1 ? "golden" : "tie";
  }

  let storyWinnerRole;
  if (rawJudge?.storyWinner !== undefined) {
    const sw = parseStrictWinner(rawJudge.storyWinner, assignment, "storyWinner");
    if (!sw.valid) schemaErrors.push(sw.error);
    storyWinnerRole = sw.role;
  } else {
    storyWinnerRole = cand.story.avg > gold.story.avg + 0.1 ? "candidate" : gold.story.avg > cand.story.avg + 0.1 ? "golden" : "tie";
  }

  const qaCheck = isValidCleanQa(candidateQa);
  const rejectionReasons = [...schemaErrors];

  // Gate 1: Overall Blind Winner & Score Floor
  const overallPass =
    winParsed.valid &&
    gold.complete &&
    cand.complete &&
    winnerRole !== "golden" &&
    cand.min >= 7.0 &&
    cand.avg >= gold.avg - 0.25;
  if (winParsed.valid && winnerRole === "golden") rejectionReasons.push(`Lost overall blind A/B to Golden Baseline (${cand.avg} vs ${gold.avg})`);
  if (cand.complete && cand.min < 7.0) rejectionReasons.push(`Candidate minimum rubric axis below 7.0 (${cand.min})`);
  if (gold.complete && cand.complete && cand.avg < gold.avg - 0.25) {
    rejectionReasons.push(`Candidate overall average trailed Golden (${cand.avg} < ${(gold.avg - 0.25).toFixed(2)})`);
  }

  // Gate 2: Independent Visual Craft Gate
  const visualPass =
    gold.visual.complete &&
    cand.visual.complete &&
    visualWinnerRole !== "invalid" &&
    cand.visual.min >= 7.0 &&
    cand.visual.avg >= gold.visual.avg - 0.25;
  if (cand.visual.complete && cand.visual.min < 7.0) {
    rejectionReasons.push(`Visual gate failed: minimum visual axis below 7.0 (${cand.visual.min})`);
  }
  if (gold.visual.complete && cand.visual.complete && cand.visual.avg < gold.visual.avg - 0.25) {
    rejectionReasons.push(`Visual gate failed: visual avg trailed Golden (${cand.visual.avg} vs ${gold.visual.avg})`);
  }

  // Gate 3: Independent Storyline Gate (cannot hide weak story behind great visuals!)
  const storyPass =
    gold.story.complete &&
    cand.story.complete &&
    storyWinnerRole !== "invalid" &&
    cand.story.min >= 7.0 &&
    cand.story.avg >= gold.story.avg - 0.25;
  if (cand.story.complete && cand.story.min < 7.0) {
    rejectionReasons.push(`Storyline gate failed: minimum story axis below 7.0 (${cand.story.min})`);
  }
  if (gold.story.complete && cand.story.complete && cand.story.avg < gold.story.avg - 0.25) {
    rejectionReasons.push(`Storyline gate failed: story avg trailed Golden (${cand.story.avg} vs ${gold.story.avg})`);
  }

  // Gate 4: Hardened Chrome QA (mandatory!) + Zero Critical Flaws (explicit arrays required!)
  const flawsPass = gold.flawsValid && cand.flawsValid && cand.criticalFlaws.length === 0;
  if (cand.flawsValid && cand.criticalFlaws.length > 0) {
    rejectionReasons.push(`Candidate had ${cand.criticalFlaws.length} critical visual/story flaw(s): ${cand.criticalFlaws.join("; ")}`);
  }
  if (!qaCheck.clean) {
    rejectionReasons.push(qaCheck.reason);
  }

  // Gate 5: Independent MP4 Video+Audio Blind Pass (fail-closed when requested OR provided!)
  let videoAudio = null;
  let motionAudioPass = null;
  let pendingVideoVerdict = false;
  const hasVideoPayload = rawVideoJudge !== null && rawVideoJudge !== undefined;
  if (hasVideoPayload) {
    const vReasons = [];
    const buildVideoBlock = (slot) => {
      const s = rawVideoJudge && typeof rawVideoJudge === "object" ? rawVideoJudge?.scores?.[slot] : null;
      const motionAudio = summarizeAxesStrict(s, EVAL_MOTION_AUDIO_AXES, `video.${slot}`);
      const story = summarizeAxesStrict(s, EVAL_STORY_AXES, `video.${slot}`);
      const watchSummary = summarizeAxesStrict(s, ["overallWatchability"], `video.${slot}`);
      const watch = watchSummary.complete ? watchSummary.axes.overallWatchability : null;
      const missing = [...motionAudio.invalidAxes, ...story.invalidAxes, ...watchSummary.invalidAxes];
      if (missing.length > 0) vReasons.push(`Missing/invalid MP4 judge axes: ${missing.join(", ")}`);
      const allVals = [...Object.values(motionAudio.axes), ...Object.values(story.axes), ...(watch !== null ? [watch] : [])];
      const avg = allVals.length ? Number((allVals.reduce((a, b) => a + b, 0) / allVals.length).toFixed(2)) : 0;
      const min = allVals.length ? Number(Math.min(...allVals).toFixed(2)) : 0;
      const flawCheck = parseStrictFlawArray(rawVideoJudge?.criticalVideoAudioFlaws, slot, "criticalVideoAudioFlaws");
      if (!flawCheck.valid) vReasons.push(flawCheck.error);
      const polishNotes = Array.isArray(rawVideoJudge?.polishNotes?.[slot])
        ? rawVideoJudge.polishNotes[slot].filter((x) => String(x || "").trim().length > 0)
        : [];
      return {
        slot,
        axes: s || {},
        motionAudio,
        story,
        overallWatchability: watch,
        avg,
        min,
        complete: missing.length === 0,
        flawsValid: flawCheck.valid,
        criticalFlaws: flawCheck.flaws,
        polishNotes,
      };
    };
    const vGold = buildVideoBlock(assignment.goldenSlot);
    const vCand = buildVideoBlock(assignment.candidateSlot);
    const vWin = parseStrictWinner(rawVideoJudge?.winner, assignment, "video.winner");
    if (!vWin.valid) vReasons.push(vWin.error);
    if (vWin.valid && vWin.role === "golden") {
      vReasons.push(`Lost blind MP4 video+audio A/B to Golden (${vCand.avg} vs ${vGold.avg})`);
    }
    if (vCand.motionAudio.complete && vCand.motionAudio.min < 7.0) {
      vReasons.push(`MP4 video+audio gate failed: motion/audio axis below 7.0 (${vCand.motionAudio.min})`);
    }
    if (vGold.motionAudio.complete && vCand.motionAudio.complete && vCand.motionAudio.avg < vGold.motionAudio.avg - 0.35) {
      vReasons.push(`MP4 video+audio gate failed: motion/audio avg trailed Golden (${vCand.motionAudio.avg} vs ${vGold.motionAudio.avg})`);
    }
    if (vCand.story.complete && vCand.story.min < 7.0) {
      vReasons.push(`MP4 live-story gate failed: real-time story axis below 7.0 (${vCand.story.min})`);
    }
    if (vGold.story.complete && vCand.story.complete && vCand.story.avg < vGold.story.avg - 0.35) {
      vReasons.push(`MP4 live-story gate failed: real-time story avg trailed Golden (${vCand.story.avg} vs ${vGold.story.avg})`);
    }
    if (vCand.complete && vCand.overallWatchability !== null && vCand.overallWatchability < 7.0) {
      vReasons.push(`MP4 overallWatchability below 7.0 (${vCand.overallWatchability})`);
    }
    if (vCand.flawsValid && vCand.criticalFlaws.length > 0) {
      vReasons.push(`MP4 video+audio gate had ${vCand.criticalFlaws.length} critical playback flaw(s): ${vCand.criticalFlaws.join("; ")}`);
    }
    motionAudioPass = vReasons.length === 0;
    rejectionReasons.push(...vReasons);
    videoAudio = {
      passed: motionAudioPass,
      winnerRole: vWin.role,
      winnerSlot: vWin.slot,
      margin: String(rawVideoJudge?.margin || "narrow"),
      golden: vGold,
      candidate: vCand,
      verdictReason: String(rawVideoJudge?.verdictReason || "").trim(),
    };
  } else if (videoRequired) {
    pendingVideoVerdict = true;
    motionAudioPass = false;
    rejectionReasons.push("Pending required external MP4 video+audio blind verdict (run --score-existing --video-verdict-json)");
  }

  return {
    candidatePassed: rejectionReasons.length === 0,
    pendingVideoVerdict,
    gates: {
      overall: overallPass,
      visual: visualPass,
      story: storyPass,
      motionAudio: motionAudioPass,
      qa: qaCheck.clean && flawsPass,
    },
    winnerRole,
    winnerSlot,
    visualWinnerRole,
    storyWinnerRole,
    margin: String(rawJudge?.margin || "narrow"),
    golden: gold,
    candidate: { ...cand, qa: candidateQa },
    videoAudio,
    rejectionReasons,
    visualVerdictReason: String(rawJudge?.visualVerdictReason || "").trim(),
    storyVerdictReason: String(rawJudge?.storyVerdictReason || "").trim(),
    verdictReason: String(rawJudge?.verdictReason || "").trim(),
  };
}

export function parseJudgeJson(raw) {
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
 * Explicit opt-in zero-dependency Gemini Files API + GenerateContent blind MP4 Video+Audio judge.
 * NEVER invoked automatically — requires explicit `--video-judge gemini-api` and GEMINI_API_KEY.
 * Automatically deletes uploaded temporary MP4 files in `finally`.
 */
export async function invokeBlindGeminiVideoJudge(
  prompt,
  { mp4PathA, mp4PathB, model = null, apiKey = null, timeoutMs = 240000 } = {}
) {
  const key = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY for explicit --video-judge gemini-api");
  if (!mp4PathA || !fsSync.existsSync(mp4PathA)) throw new Error(`Missing Video A MP4: ${mp4PathA}`);
  if (!mp4PathB || !fsSync.existsSync(mp4PathB)) throw new Error(`Missing Video B MP4: ${mp4PathB}`);

  const targetModel = model || process.env.IMPULSE_VIDEO_JUDGE_MODEL || "gemini-2.5-pro";
  const baseUrl = "https://generativelanguage.googleapis.com";
  const t0 = performance.now();
  const uploadedNames = [];

  async function uploadMp4(filePath, displayName) {
    const bytes = await fs.readFile(filePath);
    const startRes = await fetch(`${baseUrl}/upload/v1beta/files?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(bytes.length),
        "X-Goog-Upload-Header-Content-Type": "video/mp4",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    });
    if (!startRes.ok) throw new Error(`Gemini file upload init failed (${startRes.status}): ${await startRes.text()}`);
    const uploadUrl = startRes.headers.get("x-goog-upload-url");
    if (!uploadUrl) throw new Error("Gemini upload response missing x-goog-upload-url");

    const upRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Length": String(bytes.length),
        "X-Goog-Upload-Offset": "0",
        "X-Goog-Upload-Command": "upload, finalize",
        "Content-Type": "video/mp4",
      },
      body: bytes,
    });
    if (!upRes.ok) throw new Error(`Gemini MP4 upload failed (${upRes.status}): ${await upRes.text()}`);
    const data = await upRes.json();
    const fileObj = data.file || data;
    if (!fileObj?.name || !fileObj?.uri) throw new Error("Unexpected Gemini upload response");
    uploadedNames.push(fileObj.name);

    // Poll until file state is ACTIVE (fail closed if FAILED or timed out still PROCESSING)
    const deadline = Date.now() + Math.min(timeoutMs, 120000);
    let current = fileObj;
    while (current.state === "PROCESSING" && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const pollRes = await fetch(`${baseUrl}/v1beta/${current.name}?key=${encodeURIComponent(key)}`);
      if (pollRes.ok) current = await pollRes.json();
    }
    if (current.state !== "ACTIVE") {
      throw new Error(`Gemini video processing did not reach ACTIVE for ${displayName} (state=${current.state || "unknown"})`);
    }
    return current;
  }

  try {
    // Use Promise.allSettled so both uploads finish before finally deletes every remote file (zero leaks!)
    const settled = await Promise.allSettled([
      uploadMp4(mp4PathA, "blind_video_A.mp4"),
      uploadMp4(mp4PathB, "blind_video_B.mp4"),
    ]);
    const rejected = settled.find((r) => r.status === "rejected");
    if (rejected) throw rejected.reason;
    const [fileA, fileB] = settled.map((r) => r.value);

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const genRes = await fetch(
        `${baseUrl}/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          signal: ac.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  { text: "VIDEO A (anonymized):" },
                  { file_data: { mime_type: "video/mp4", file_uri: fileA.uri } },
                  { text: "VIDEO B (anonymized):" },
                  { file_data: { mime_type: "video/mp4", file_uri: fileB.uri } },
                  { text: prompt },
                ],
              },
            ],
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
        }
      );
      if (!genRes.ok) throw new Error(`Gemini video judge failed (${genRes.status}): ${(await genRes.text()).slice(0, 300)}`);
      const body = await genRes.json();
      const rawText = (body?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n").trim();
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      return { judge: parseJudgeJson(rawText), raw: rawText, sec, model: targetModel };
    } finally {
      clearTimeout(timer);
    }
  } finally {
    await Promise.allSettled(
      uploadedNames.map((name) =>
        fetch(`${baseUrl}/v1beta/${name}?key=${encodeURIComponent(key)}`, { method: "DELETE" }).catch(() => {})
      )
    );
  }
}

/**
 * Explicit opt-in local Gemini CLI blind MP4 judge (`--video-judge gemini-cli`).
 */
export async function invokeBlindGeminiCliVideoJudge(prompt, { model = null, workDir = process.cwd(), timeoutMs = 180000 } = {}) {
  const t0 = performance.now();
  const args = [];
  if (model) args.push("-m", model);
  args.push("--approval-mode", "yolo", "-p", prompt);
  return new Promise((resolve, reject) => {
    const child = spawn("gemini", args, { cwd: workDir, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch {}
      reject(new Error(`Gemini CLI video judge timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
    child.on("close", (code) => {
      clearTimeout(timer);
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      if (code !== 0) return reject(new Error(`Gemini CLI video judge exited ${code}: ${(stderr || stdout).slice(-300)}`));
      try {
        resolve({ judge: parseJudgeJson(stdout), raw: stdout, sec });
      } catch (err) {
        reject(err);
      }
    });
  });
}

/**
 * Merge an external blind MP4 video+audio JSON verdict (e.g. from an isolated read-only multimodal subagent)
 * into an existing Blind A/B eval directory, unsealing ab_key.json and recomputing all 5 fail-closed gates!
 */
export async function finalizeBlindAbWithVideoVerdict(evalDir, rawVideoJudge) {
  const absDir = path.resolve(evalDir);
  const reportPath = path.join(absDir, "blind_ab_report.json");
  if (!fsSync.existsSync(reportPath)) {
    throw new Error(`Missing blind_ab_report.json in ${absDir}`);
  }
  const report = JSON.parse(await fs.readFile(reportPath, "utf8"));
  const rawJudge = report.rawVisualStoryJudge;
  if (!rawJudge) {
    throw new Error(`blind_ab_report.json in ${absDir} is missing rawVisualStoryJudge needed to merge video verdict`);
  }
  const parsedVideo = typeof rawVideoJudge === "string" ? parseJudgeJson(rawVideoJudge) : rawVideoJudge;
  const mergedVerdict = evaluateBlindAbVerdict(rawJudge, report.assignment, {
    candidateQa: report.candidate?.qa ?? null,
    rawVideoJudge: parsedVideo,
    videoRequired: true,
  });
  report.rawVideoJudge = parsedVideo;
  report.videoJudgeMode = report.videoJudgeMode === "none" ? "external" : report.videoJudgeMode;
  report.verdict = mergedVerdict;
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), "utf8");
  return report;
}

const VALID_JUDGE_MODES = new Set(["claude", "none", "off"]);
const VALID_VIDEO_JUDGE_MODES = new Set(["none", "off", "external", "gemini-api", "gemini-cli"]);

/**
 * Full Blind A/B Multimodal Evaluation Pipeline (Visual + Storyline + Optional MP4 Video/Audio):
 *   1. Randomizes A vs B slot assignment and writes sealed ab_key.json OUTSIDE the isolated blind_media/ judge cwd
 *   2. Captures high-res 4-beat Desktop + Mobile contact sheets, objective pixel craft & audio/story metrics, & optional 720p MP4s
 *   3. Runs independent blind Visual+Storyline judge (`claude`) AND optional MP4 Video+Audio judge (`external` | `gemini-api` | `gemini-cli`)
 *   4. Unseals result and returns 5-gate fail-closed candidatePassed verdict!
 */
export async function runBlindAbEvaluation({
  goldenDir,
  candidateDir,
  outDir,
  topicTitle = "",
  renderMp4 = false,
  reuseGoldenMp4 = null,
  reuseCandidateMp4 = null,
  judgeMode = "claude",
  judgeModel = "sonnet",
  videoJudgeMode = "none",
  videoJudgeModel = null,
  seed = null,
} = {}) {
  const jMode = String(judgeMode || "claude").trim().toLowerCase();
  if (!VALID_JUDGE_MODES.has(jMode)) {
    throw new Error(`Unsupported judgeMode "${judgeMode}". Expected one of: claude, none, off`);
  }
  const vMode = String(videoJudgeMode || "none").trim().toLowerCase();
  if (!VALID_VIDEO_JUDGE_MODES.has(vMode)) {
    throw new Error(`Unsupported videoJudgeMode "${videoJudgeMode}". Expected one of: none, off, external, gemini-api, gemini-cli`);
  }

  const absOut = path.resolve(outDir || "./dist/blind_ab_eval");
  const blindMediaDir = path.join(absOut, "blind_media");
  await fs.mkdir(absOut, { recursive: true });
  // Clear any stale previous report/key so a reused --out dir can never pass on stale state
  await fs.rm(path.join(absOut, "blind_ab_report.json"), { force: true }).catch(() => {});
  await fs.rm(blindMediaDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(blindMediaDir, { recursive: true });

  const assignment = assignBlindAbSlots({ goldenDir, candidateDir, seed });
  // Keep ab_key.json strictly OUTSIDE blind_media/ (the judges' isolated working directory!)
  await fs.writeFile(path.join(absOut, "ab_key.json"), JSON.stringify(assignment, null, 2), "utf8");

  const needMp4 = Boolean(renderMp4 || (vMode !== "none" && vMode !== "off"));
  const reuseA = assignment.A.role === "golden" ? reuseGoldenMp4 : reuseCandidateMp4;
  const reuseB = assignment.B.role === "golden" ? reuseGoldenMp4 : reuseCandidateMp4;

  const pool = await createChromeAuditPool();
  let bundleA, bundleB;
  try {
    bundleA = await prepareBuildEvalBundle(assignment.A.dir, blindMediaDir, {
      slotLabel: "A",
      renderMp4: needMp4,
      reuseMp4Path: reuseA,
      topicTitle,
      pool,
    });
    bundleB = await prepareBuildEvalBundle(assignment.B.dir, blindMediaDir, {
      slotLabel: "B",
      renderMp4: needMp4,
      reuseMp4Path: reuseB,
      topicTitle,
      pool,
    });
  } finally {
    await pool.close().catch(() => {});
  }

  const candidateBundle = assignment.candidateSlot === "A" ? bundleA : bundleB;
  const goldenBundle = assignment.goldenSlot === "A" ? bundleA : bundleB;

  let mp4JudgePromptPath = null;
  if (bundleA.mp4Path && bundleB.mp4Path) {
    mp4JudgePromptPath = path.join(blindMediaDir, "blind_mp4_judge_prompt.txt");
    await fs.writeFile(mp4JudgePromptPath, buildBlindMp4JudgePrompt({ bundleA, bundleB, topicTitle }), "utf8");
  }

  let rawVisualStoryJudge = null;
  let rawVideoJudge = null;
  let verdict = null;
  let judgeSec = 0;
  let videoJudgeSec = 0;

  if (jMode !== "none" && jMode !== "off") {
    const prompt = buildBlindAbJudgePrompt({ bundleA, bundleB, topicTitle });
    const res = await invokeBlindClaudeVisionJudge(prompt, { model: judgeModel, workDir: blindMediaDir });
    rawVisualStoryJudge = res.judge;
    judgeSec = res.sec;
  }

  if (vMode === "gemini-api" && bundleA.mp4Path && bundleB.mp4Path) {
    const vPrompt = buildBlindMp4JudgePrompt({ bundleA, bundleB, topicTitle });
    const vRes = await invokeBlindGeminiVideoJudge(vPrompt, {
      mp4PathA: bundleA.mp4Path,
      mp4PathB: bundleB.mp4Path,
      model: videoJudgeModel,
    });
    rawVideoJudge = vRes.judge;
    videoJudgeSec = vRes.sec;
  } else if (vMode === "gemini-cli" && bundleA.mp4Path && bundleB.mp4Path) {
    const vPrompt = buildBlindMp4JudgePrompt({ bundleA, bundleB, topicTitle });
    const vRes = await invokeBlindGeminiCliVideoJudge(vPrompt, {
      model: videoJudgeModel,
      workDir: blindMediaDir,
    });
    rawVideoJudge = vRes.judge;
    videoJudgeSec = vRes.sec;
  }

  if (rawVisualStoryJudge) {
    verdict = evaluateBlindAbVerdict(rawVisualStoryJudge, assignment, {
      candidateQa: candidateBundle.qa,
      rawVideoJudge,
      videoRequired: vMode === "external" || vMode === "gemini-api" || vMode === "gemini-cli",
    });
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
      audioStoryMetrics: goldenBundle.audioStoryMetrics,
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
      audioStoryMetrics: candidateBundle.audioStoryMetrics,
      deskSheetPath: candidateBundle.deskSheetPath,
      mobSheetPath: candidateBundle.mobSheetPath,
      mp4Path: candidateBundle.mp4Path,
    },
    judgeMode,
    judgeSec,
    videoJudgeMode: vMode,
    videoJudgeSec,
    mp4JudgePromptPath,
    rawVisualStoryJudge,
    rawVideoJudge,
    verdict,
  };
  await fs.writeFile(path.join(absOut, "blind_ab_report.json"), JSON.stringify(report, null, 2), "utf8");
  return report;
}
