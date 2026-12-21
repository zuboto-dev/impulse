/**
 * impulse/src/studio-server.mjs — Zero-Dependency Local Impulse Studio Server & REST API (Apache-2.0)
 *
 * Serves an end-to-end local Impulse Studio workbench (`impulse studio --dir <buildDir>`)
 * directly on top of Impulse's versioned stage checkpoints (`stages/`, `scenes.cache.json`,
 * `manifest.json`, `blueprint.json`) with:
 *   - Instant (<60ms, $0) live recompilation of Video and Browser Slides previews
 *   - Independent Opening (Head) & Ending (Tail) preset curation for Video vs. Slides
 *   - Theme (all 9 visual worlds), Vibe, BGM, SFX, and Caption live controls
 *   - Editable Script, Storyboard, Shared Hero SVG Rigs (`api.hero`), Audio Beats, and Scene JS
 *   - HTTP 206 byte-range narration streaming + path-traversal-guarded asset/export serving
 *   - Real background export jobs (MP4, WebM, GIF, Browser Slides, PPTX, PDF) & single-scene rebuilds
 */
import http from "node:http";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS, BGM_WORLD_PROFILES, computeSceneBeatStarts } from "./motion-kit.mjs";
import { IMPULSE_THEMES, ALL_THEME_IDS, getThemeSpec, normalizeThemeId } from "./themes.mjs";
import {
  IMPULSE_VIBES,
  OPENING_HOOK_PRESETS,
  ENDING_ARCHETYPES,
  SLIDE_ENDING_PRESETS,
  VOICE_STYLE_INSTRUCTIONS,
  normalizeVibe,
  normalizeOpeningPreset,
  normalizeEndingArchetype,
  normalizeSlideEndingPreset,
  resolveHeadTailConfig,
} from "./story-craft.mjs";
import { synthesizeAndAlignScenes, stitchMasterNarration, validateTtsProvider } from "./audio-align.mjs";
import { validateImpulseSceneJs, validateImpulseHeroJs } from "./playbook.mjs";
import { compileStandalonePlayerHtml, compilePharosEmbedBundle } from "./player-compiler.mjs";
import { exportImpulseVideo } from "./exporter-video.mjs";
import { exportImpulsePptx, exportImpulsePdf } from "./exporter-deck.mjs";
import { exportImpulseSlides, compileSlidesDeckBundle, compileStandaloneSlidesHtml } from "./exporter-slides.mjs";
import { ingestReportToTopicSpec } from "./ingest.mjs";
import { detectEnvironmentTools, normalizeAgentSpec } from "./adapters.mjs";
import { renderStudioUiHtml } from "./studio-ui.mjs";

const STUDIO_VERSION = "1.1.0";
const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;
const MAX_CREATE_JSON_BODY_BYTES = 18 * 1024 * 1024;
const MAX_UPLOAD_FILE_BYTES = 12 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTS = new Set([".md", ".markdown", ".html", ".htm", ".pdf", ".txt"]);
const DISCOVERY_SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".tmp",
  ".tmp_studio_audio",
  "qa",
  "exports",
  "stages",
  "assets",
  "source",
  ".wrangler",
]);
const ALLOWED_LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function assertLoopbackHost(rawHost) {
  const h = String(rawHost || "127.0.0.1").trim().toLowerCase();
  if (!ALLOWED_LOOPBACK_HOSTS.has(h)) {
    throw new Error(`Impulse Studio only binds to loopback hosts (127.0.0.1, localhost, ::1); refused "${rawHost}"`);
  }
  return h;
}

const MIME_BY_EXT = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
});

async function readJsonSafe(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeFileAtomic(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.studio.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, content, "utf8");
  await fs.rename(tmp, filePath);
}

async function copyFileAtomic(srcPath, destPath) {
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  const tmp = `${destPath}.studio.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.copyFile(srcPath, tmp);
  await fs.rename(tmp, destPath);
}

/**
 * Centralized stage-blueprint persistence helper.
 * Atomically keeps `scenes.cache.json`, `manifest.json`, `blueprint.json`,
 * `stages/01_story.json`, `stages/02_storyboard.json`, `stages/04_audio.json`,
 * and `stages/workflow.json` in lockstep after EVERY Studio mutation.
 */
async function syncStageBlueprints(absBuildDir, { cache, manifest, invalidateQaSceneIds = [] } = {}) {
  const cachePath = path.join(absBuildDir, "scenes.cache.json");
  const manifestPath = path.join(absBuildDir, "manifest.json");
  const blueprintPath = path.join(absBuildDir, "blueprint.json");
  const stagesDir = path.join(absBuildDir, "stages");
  const storyPath = path.join(stagesDir, "01_story.json");
  const storyboardPath = path.join(stagesDir, "02_storyboard.json");
  const audioPath = path.join(stagesDir, "04_audio.json");
  const workflowPath = path.join(stagesDir, "workflow.json");

  const finalScenes = Array.isArray(cache?.finalScenes) ? cache.finalScenes : [];
  const scenesAudio = Array.isArray(cache?.scenesAudio) ? cache.scenesAudio : [];

  manifest.revision = Math.max(1, Number(manifest.revision || 0) + 1);
  const invalidSet = new Set(Array.isArray(invalidateQaSceneIds) ? invalidateQaSceneIds : []);
  if (invalidSet.size > 0) {
    if (manifest.verification && typeof manifest.verification === "object") {
      manifest.verification.passed = false;
    }
    for (const sc of finalScenes) {
      if (sc && invalidSet.has(sc.id)) {
        sc.qa = null;
        sc.qaInvalidated = true;
      }
    }
    if (Array.isArray(manifest.scenes)) {
      for (const ms of manifest.scenes) {
        if (ms && invalidSet.has(ms.id)) ms.qaInvalidated = true;
      }
    }
  }

  // Keep cache.blueprint scenes synced with finalScenes
  if (cache?.blueprint && Array.isArray(cache.blueprint.scenes)) {
    cache.blueprint.title = manifest.title || cache.blueprint.title;
    cache.blueprint.vibe = manifest.vibe || cache.blueprint.vibe;
    cache.blueprint.chosenThemeId = manifest.themeId || cache.blueprint.chosenThemeId;
    cache.blueprint.headerLock = manifest.headerLock ?? cache.blueprint.headerLock;
    cache.blueprint.closingPayoff = manifest.closingPayoff ?? cache.blueprint.closingPayoff;
    cache.blueprint.musicMode = manifest.musicMode ?? cache.blueprint.musicMode;
    cache.blueprint.endingArchetype = manifest.endingArchetype || cache.blueprint.endingArchetype;
    cache.blueprint.headTail = manifest.headTail || cache.blueprint.headTail;
    cache.blueprint.scenes.forEach((bpSc, i) => {
      const sc = finalScenes.find((x) => x.id === bpSc.id) || finalScenes[i];
      if (!sc) return;
      if (sc.shortLabel) bpSc.shortLabel = sc.shortLabel;
      if (typeof sc.narration === "string") bpSc.narration = sc.narration;
      if (sc.layout) bpSc.layout = sc.layout;
      if (Array.isArray(sc.mustShowExact)) bpSc.mustShowExact = sc.mustShowExact;
    });
  }

  // Primary cache + manifest
  await writeFileAtomic(cachePath, JSON.stringify(cache, null, 2));
  await writeFileAtomic(manifestPath, JSON.stringify(manifest, null, 2));

  // Root blueprint.json (if present or cache.blueprint exists)
  if (cache?.blueprint && (fsSync.existsSync(blueprintPath) || fsSync.existsSync(stagesDir))) {
    const existingBp = (await readJsonSafe(blueprintPath)) || {};
    const mergedBp = { ...existingBp, ...cache.blueprint };
    await writeFileAtomic(blueprintPath, JSON.stringify(mergedBp, null, 2));
  }

  // stages/01_story.json
  const storyStage = await readJsonSafe(storyPath);
  if (storyStage && typeof storyStage === "object") {
    const sp = storyStage.storyPlan && typeof storyStage.storyPlan === "object" ? storyStage.storyPlan : storyStage;
    if (manifest.endingArchetype) sp.endingArchetype = manifest.endingArchetype;
    if (typeof manifest.closingPayoff === "string") sp.closingPayoff = manifest.closingPayoff;
    if (manifest.themeId) sp.recommendedThemeId = manifest.themeId;
    if (Array.isArray(sp.scenes)) {
      sp.scenes.forEach((sSc, i) => {
        const sc = finalScenes.find((x) => x.id === sSc.id) || finalScenes[i];
        if (!sc) return;
        if (sc.shortLabel) sSc.shortLabel = sc.shortLabel;
        if (typeof sc.narration === "string") sSc.narration = sc.narration;
        if (Array.isArray(sc.mustShowExact)) sSc.mustShowExact = sc.mustShowExact;
      });
    }
    await writeFileAtomic(storyPath, JSON.stringify(storyStage, null, 2));
  }

  // stages/02_storyboard.json
  const sbStage = await readJsonSafe(storyboardPath);
  if (sbStage && typeof sbStage === "object") {
    if (manifest.themeId) sbStage.chosenThemeId = manifest.themeId;
    if (typeof manifest.headerLock === "string") sbStage.headerLock = manifest.headerLock;
    if (Array.isArray(sbStage.scenes)) {
      sbStage.scenes.forEach((sbSc, i) => {
        const sc = finalScenes.find((x) => x.id === sbSc.id) || finalScenes[i];
        if (!sc) return;
        if (sc.shortLabel) sbSc.shortLabel = sc.shortLabel;
        if (typeof sc.narration === "string") sbSc.narration = sc.narration;
        if (sc.layout) sbSc.layout = sc.layout;
        if (Array.isArray(sc.mustShowExact)) sbSc.mustShowExact = sc.mustShowExact;
      });
    }
    await writeFileAtomic(storyboardPath, JSON.stringify(sbStage, null, 2));
  }

  // stages/04_audio.json
  const audStage = await readJsonSafe(audioPath);
  if (audStage && typeof audStage === "object") {
    if (manifest.audioMix?.ttsProvider) audStage.ttsProvider = manifest.audioMix.ttsProvider;
    if (manifest.audioMix?.voice) audStage.voice = manifest.audioMix.voice;
    if (manifest.audioMix?.voiceStyle) audStage.voiceStyle = manifest.audioMix.voiceStyle;
    if (manifest.endingArchetype) audStage.endingArchetype = manifest.endingArchetype;
    if (Array.isArray(audStage.scenesAudio)) {
      audStage.scenesAudio.forEach((sa, i) => {
        const sc = finalScenes[i];
        const ca = scenesAudio[i];
        if (ca?.durationSec !== undefined) sa.durationSec = ca.durationSec;
        else if (sc?.durationSec !== undefined) sa.durationSec = sc.durationSec;
        if (Array.isArray(sc?.beatStarts) && sc.beatStarts.length >= 2) sa.beatStarts = sc.beatStarts;
        else if (Array.isArray(ca?.beatStarts) && ca.beatStarts.length >= 2) sa.beatStarts = ca.beatStarts;
        if (Array.isArray(ca?.chunks)) sa.chunks = ca.chunks;
        if (ca?.wordMap && typeof ca.wordMap === "object") sa.wordMap = ca.wordMap;
      });
    }
    await writeFileAtomic(audioPath, JSON.stringify(audStage, null, 2));
  }

  // stages/workflow.json
  const workflow = await readJsonSafe(workflowPath);
  if (workflow && typeof workflow === "object") {
    workflow.title = manifest.title || workflow.title;
    workflow.themeId = manifest.themeId || workflow.themeId;
    workflow.vibe = manifest.vibe || workflow.vibe;
    workflow.musicMode = manifest.musicMode ?? workflow.musicMode;
    if (manifest.audioMix) workflow.audioMix = manifest.audioMix;
    if (manifest.openingPreset) workflow.openingPreset = manifest.openingPreset;
    if (manifest.endingArchetype) workflow.endingArchetype = manifest.endingArchetype;
    if (manifest.headTail) workflow.headTail = manifest.headTail;
    if (manifest.headerLock !== undefined) workflow.headerLock = manifest.headerLock;
    if (manifest.durationSec !== undefined) workflow.durationSec = manifest.durationSec;
    workflow.audioOutOfDate = Boolean(manifest.audioOutOfDate);
    workflow.scenesStale = Array.isArray(manifest.scenesStale) ? manifest.scenesStale : [];
    workflow.revision = manifest.revision;
    if (invalidSet.size > 0) workflow.verificationPassed = false;
    if (Array.isArray(workflow.stages?.scenes)) {
      workflow.stages.scenes.forEach((ws, i) => {
        const sc = finalScenes.find((x) => x.id === ws.id) || finalScenes[i];
        if (!sc) return;
        if (sc.layout) ws.layout = sc.layout;
        if (sc.durationSec !== undefined) ws.durationSec = sc.durationSec;
        if (invalidSet.has(ws.id)) ws.qaPassed = false;
      });
    }
    await writeFileAtomic(workflowPath, JSON.stringify(workflow, null, 2));
  }
}

/**
 * Creates a lightweight immutable snapshot directory of the build's current committed revision
 * so background exports are 100% isolated from concurrent Studio edits.
 */
async function createImmutableExportSnapshot(absBuildDir) {
  const snapDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-export-snap-"));
  const rootFiles = [
    "scenes.cache.json",
    "manifest.json",
    "blueprint.json",
    "topic.json",
    "topicSpec.json",
    "topic_spec.json",
    "narration.mp3",
    "thumbnail_16x9.jpg",
    "thumbnail_16x9.png",
    "thumbnail_9x16.jpg",
    "thumbnail_9x16.png",
  ];
  for (const fname of rootFiles) {
    const src = path.join(absBuildDir, fname);
    if (!fsSync.existsSync(src)) continue;
    const dst = path.join(snapDir, fname);
    try {
      await fs.link(src, dst);
    } catch {
      await fs.copyFile(src, dst);
    }
  }
  const assetsSrc = path.join(absBuildDir, "assets");
  if (fsSync.existsSync(assetsSrc)) {
    const assetsDst = path.join(snapDir, "assets");
    await fs.mkdir(assetsDst, { recursive: true });
    for (const ent of await fs.readdir(assetsSrc, { withFileTypes: true })) {
      if (!ent.isFile()) continue;
      const s = path.join(assetsSrc, ent.name);
      const d = path.join(assetsDst, ent.name);
      try {
        await fs.link(s, d);
      } catch {
        await fs.copyFile(s, d);
      }
    }
  }
  return snapDir;
}

function safeResolveChild(rootDir, unsafeRelPath) {
  const absRoot = path.resolve(rootDir);
  const cleaned = String(unsafeRelPath || "").replace(/^[/\\]+/, "");
  if (!cleaned || cleaned.includes("\0")) return null;
  const resolved = path.resolve(absRoot, cleaned);
  if (resolved !== absRoot && !resolved.startsWith(absRoot + path.sep)) return null;
  return resolved;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function readRequestJson(req, maxBytes = MAX_JSON_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    const limitMb = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error(`Request payload exceeds ${limitMb} MB limit`);
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8").trim();
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(new Error(`Invalid JSON body: ${err.message}`));
      }
    });
    req.on("error", reject);
  });
}

async function streamFileWithRange(req, res, absPath, { downloadName = null } = {}) {
  let stat;
  try {
    stat = await fs.stat(absPath);
    if (!stat.isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
  } catch {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const ext = path.extname(absPath).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || "application/octet-stream";
  const baseHeaders = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (downloadName) {
    baseHeaders["Content-Disposition"] = `attachment; filename="${String(downloadName).replace(/[^a-zA-Z0-9._-]/g, "_")}"`;
  }

  const rangeHeader = req.headers.range;
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader.trim())) {
    const [rawStart, rawEnd] = rangeHeader.trim().slice(6).split("-");
    const size = stat.size;
    let start = rawStart === "" ? Math.max(0, size - Number(rawEnd || 0)) : Number(rawStart);
    let end = rawEnd === "" ? size - 1 : Number(rawEnd);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end >= size || start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...baseHeaders,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": end - start + 1,
    });
    await pipeline(fsSync.createReadStream(absPath, { start, end }), res).catch(() => {});
    return;
  }

  res.writeHead(200, { ...baseHeaders, "Content-Length": stat.size });
  await pipeline(fsSync.createReadStream(absPath), res).catch(() => {});
}

function buildTimelineFromCache(cache, manifest) {
  const finalScenes = Array.isArray(cache?.finalScenes) ? cache.finalScenes : [];
  const scenesAudio = Array.isArray(cache?.scenesAudio) ? cache.scenesAudio : [];
  const bpScenes = Array.isArray(cache?.blueprint?.scenes) ? cache.blueprint.scenes : [];

  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  const wordMaps = [];
  const sceneCodes = [];
  const fnNames = [];

  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const aud = scenesAudio[i] || {};
    const bp = bpScenes[i] || {};
    const dur = Math.max(0.5, Number(sc.durationSec || aud.durationSec || 12));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + dur).toFixed(3));
    const beatStarts = Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
      ? sc.beatStarts.map((n) => Number(n) || 0)
      : Array.isArray(aud.beatStarts) && aud.beatStarts.length >= 2
        ? aud.beatStarts.map((n) => Number(n) || 0)
        : [0.18, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];

    timelineScenes.push({
      id: sc.id || `s${i + 1}`,
      layout: sc.layout || bp.layout || "editorial-poster",
      narrativeRole: sc.narrativeRole || bp.narrativeRole || "",
      fnName: sc.fnName,
      shortLabel: sc.shortLabel || bp.shortLabel || `Scene ${i + 1}`,
      narration: sc.narration || bp.narration || "",
      mustShowExact: Array.isArray(sc.mustShowExact) ? sc.mustShowExact : (Array.isArray(bp.mustShowExact) ? bp.mustShowExact : []),
      stampCallout: sc.stampCallout || bp.stampCallout || "",
      beatStarts,
      beatVerbs: Array.isArray(sc.beatVerbs) ? sc.beatVerbs : [],
      s: start,
      e: end,
      durationSec: dur,
    });

    const rawChunks = Array.isArray(aud.chunks) ? aud.chunks : Array.isArray(sc.chunks) ? sc.chunks : [];
    for (const ch of rawChunks) {
      mergedChunks.push({
        scIdx: i,
        s: Number(((Number(ch.s) || 0) + start).toFixed(3)),
        e: Number(((Number(ch.e) || 0) + start).toFixed(3)),
        dispEnd: Number(((Number(ch.dispEnd ?? ch.e) || 0) + start).toFixed(3)),
        words: (ch.words || []).map(([w, ws, we]) => [
          String(w ?? ""),
          Number(((Number(ws) || 0) + start).toFixed(3)),
          Number(((Number(we) || 0) + start).toFixed(3)),
        ]),
      });
    }

    wordMaps.push(sc.wordMap || aud.wordMap || {});
    sceneCodes.push(String(sc.code || ""));
    fnNames.push(String(sc.fnName || ""));
    cursor += dur;
  }

  return {
    durationSec: Number(cursor.toFixed(3)) || Number(manifest?.durationSec || 0),
    timelineScenes,
    mergedChunks,
    wordMaps,
    sceneCodes,
    fnNames,
  };
}

async function listLocalAssetsMap(absBuildDir, urlPrefix = "/assets", querySuffix = "") {
  const map = {};
  const assetsDir = path.join(absBuildDir, "assets");
  try {
    const entries = await fs.readdir(assetsDir);
    for (const fname of entries) {
      const full = path.join(assetsDir, fname);
      const st = await fs.stat(full).catch(() => null);
      if (!st || !st.isFile()) continue;
      const stem = path.parse(fname).name;
      const url = `${urlPrefix}/${encodeURIComponent(fname)}${querySuffix}`;
      map[stem] = url;
      map[fname] = url;
      map[`./assets/${fname}`] = url;
    }
  } catch {}
  return map;
}

const PEAK_CACHE = new Map();

async function computeAudioPeaks(absBuildDir, timeline, buckets = 160) {
  const mp3Path = path.join(absBuildDir, "narration.mp3");
  let mtimeMs = 0;
  try {
    const st = await fs.stat(mp3Path);
    if (st.isFile() && st.size > 1024) mtimeMs = st.mtimeMs;
  } catch {}

  const cacheKey = `${mp3Path}:${mtimeMs}:${buckets}`;
  if (mtimeMs > 0 && PEAK_CACHE.has(cacheKey)) {
    return PEAK_CACHE.get(cacheKey);
  }

  // Try real acoustic RMS peaks via fast 2kHz mono PCM ffmpeg pipe (<40ms)
  if (mtimeMs > 0) {
    try {
      const pcm = await new Promise((resolve, reject) => {
        const proc = spawn("ffmpeg", ["-v", "error", "-i", mp3Path, "-ac", "1", "-ar", "2000", "-f", "s16le", "-"], {
          stdio: ["ignore", "pipe", "ignore"],
        });
        const chunks = [];
        const timer = setTimeout(() => { try { proc.kill("SIGKILL"); } catch {} reject(new Error("timeout")); }, 3500);
        proc.stdout.on("data", (d) => chunks.push(d));
        proc.on("error", (e) => { clearTimeout(timer); reject(e); });
        proc.on("close", (code) => {
          clearTimeout(timer);
          if (code === 0 && chunks.length) resolve(Buffer.concat(chunks));
          else reject(new Error("ffmpeg failed"));
        });
      });
      const sampleCount = Math.floor(pcm.length / 2);
      if (sampleCount >= buckets) {
        const perBucket = sampleCount / buckets;
        const raw = new Float32Array(buckets);
        let maxRms = 1e-6;
        for (let b = 0; b < buckets; b++) {
          const i0 = Math.floor(b * perBucket);
          const i1 = Math.max(i0 + 1, Math.min(sampleCount, Math.floor((b + 1) * perBucket)));
          let sumSq = 0;
          for (let i = i0; i < i1; i++) {
            const v = pcm.readInt16LE(i * 2) / 32768;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / (i1 - i0));
          raw[b] = rms;
          if (rms > maxRms) maxRms = rms;
        }
        const peaks = Array.from(raw, (v) => Number(Math.pow(Math.min(1, v / maxRms), 0.72).toFixed(3)));
        PEAK_CACHE.set(cacheKey, peaks);
        return peaks;
      }
    } catch {
      // Fall through to deterministic word-envelope fallback
    }
  }

  // Deterministic fallback from aligned word timestamps (for mock/test builds without real MP3)
  const dur = Math.max(1, Number(timeline?.durationSec || 10));
  const peaks = new Array(buckets).fill(0.08);
  const words = [];
  for (const ch of timeline?.mergedChunks || []) {
    for (const w of ch.words || []) {
      const ws = Number(w?.[1]);
      const we = Number(w?.[2]);
      if (Number.isFinite(ws) && Number.isFinite(we)) words.push([ws, we, String(w?.[0] || "").length]);
    }
  }
  for (let b = 0; b < buckets; b++) {
    const t = ((b + 0.5) / buckets) * dur;
    let level = 0.08;
    for (let k = 0; k < words.length; k++) {
      if (t >= words[k][0] - 0.06 && t <= words[k][1] + 0.06) {
        level = Math.min(0.95, 0.42 + ((words[k][2] % 5) * 0.1) + Math.abs(Math.sin(b * 1.7)) * 0.22);
        break;
      }
    }
    peaks[b] = Number(level.toFixed(3));
  }
  return peaks;
}

const PROVIDER_VOICES = Object.freeze({
  kokoro: ["af_heart", "af_bella", "am_michael", "am_fenrir", "bf_emma", "bm_george"],
  openai: ["cedar", "alloy", "ash", "coral", "sage", "onyx", "nova"],
  "macos-say": ["Samantha", "Daniel", "Karen", "Alex"],
  "openai-compat": ["af_heart", "am_michael", "cedar"],
});

function resolveValidVoiceForProvider(provider, rawVoice) {
  const list = PROVIDER_VOICES[provider] || PROVIDER_VOICES.kokoro;
  const v = String(rawVoice || "").trim();
  if (v && list.includes(v)) return v;
  return list[0];
}

function slugifyTitle(title) {
  return String(title || "impulse-project")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "impulse-project";
}

function describeExportFile(fileName, projectTitle) {
  const lower = String(fileName || "").toLowerCase();
  const ext = path.extname(lower).slice(1);
  const slug = slugifyTitle(projectTitle);
  const ratioMap = { desktop: "16:9", tablet: "4:3", mobile: "9:16" };
  const ratioSlugMap = { desktop: "16x9", tablet: "4x3", mobile: "9x16" };
  const suffixMatch = lower.match(/_(desktop|tablet|mobile)(?:_(720p|1080p|4k))?\.[a-z0-9]+$/);
  const vpMatch = suffixMatch ? [suffixMatch[0], suffixMatch[1]] : null;
  const resMatch = suffixMatch && suffixMatch[2] ? [suffixMatch[0], suffixMatch[2]] : lower.match(/_(720p|1080p|4k)\.[a-z0-9]+$/);
  const vpLabel = vpMatch ? ratioMap[vpMatch[1]] : null;
  const vpSlug = vpMatch ? ratioSlugMap[vpMatch[1]] : null;
  const resLabel = resMatch ? resMatch[1] : null;

  if (ext === "mp4") {
    const parts = ["MP4 Video", vpLabel, resLabel].filter(Boolean);
    return {
      displayName: parts.join(" · "),
      downloadName: [slug, vpSlug, resLabel].filter(Boolean).join("-") + ".mp4",
    };
  }
  if (ext === "webm") {
    const parts = ["WebM Video", vpLabel, resLabel].filter(Boolean);
    return {
      displayName: parts.join(" · "),
      downloadName: [slug, vpSlug, resLabel].filter(Boolean).join("-") + ".webm",
    };
  }
  if (ext === "gif") {
    const parts = ["Animated GIF", vpLabel].filter(Boolean);
    return {
      displayName: parts.join(" · "),
      downloadName: [slug, vpSlug].filter(Boolean).join("-") + ".gif",
    };
  }
  if (ext === "html" && lower.includes("slides")) {
    return { displayName: "Browser Slides", downloadName: `${slug}-slides.html` };
  }
  if (ext === "pptx") {
    const mode = lower.includes("beats") ? "Per Beat" : "Per Scene";
    return { displayName: `PowerPoint · ${mode}`, downloadName: `${slug}-${mode.toLowerCase().replace(/\s+/g, "-")}.pptx` };
  }
  if (ext === "pdf") {
    const mode = lower.includes("beats") ? "Per Beat" : "Per Scene";
    return { displayName: `PDF Deck · ${mode}`, downloadName: `${slug}-${mode.toLowerCase().replace(/\s+/g, "-")}.pdf` };
  }
  if (ext === "mp3" || ext === "wav") {
    return { displayName: "Narration Audio", downloadName: `${slug}-narration.${ext}` };
  }
  return {
    displayName: path.basename(fileName),
    downloadName: `${slug}-${path.basename(fileName)}`,
  };
}

async function listExportFiles(absBuildDir, projectTitle = "", querySuffix = "") {
  const exportsDir = path.join(absBuildDir, "exports");
  try {
    const entries = await fs.readdir(exportsDir);
    const out = [];
    for (const name of entries.sort()) {
      const full = path.join(exportsDir, name);
      const st = await fs.stat(full).catch(() => null);
      if (!st || !st.isFile()) continue;
      const meta = describeExportFile(name, projectTitle);
      out.push({
        name,
        displayName: meta.displayName,
        downloadName: meta.downloadName,
        ext: path.extname(name).slice(1).toLowerCase(),
        bytes: st.size,
        updatedAt: st.mtime.toISOString(),
        url: `/exports/${encodeURIComponent(name)}${querySuffix}`,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function slugifyProjectId(raw) {
  return String(raw || "video")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 44) || "video";
}

function makeProjectKey(absWorkspaceDir, absDir) {
  const rel = path.relative(absWorkspaceDir, absDir);
  if (rel === "") return "root";
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
    const posixRel = rel.split(path.sep).join("/");
    return Buffer.from(posixRel, "utf8").toString("base64url");
  }
  return `ext_${crypto.createHash("sha256").update(absDir).digest("hex").slice(0, 12)}`;
}

async function readProjectSummary(absDir, projectKey, absWorkspaceDir) {
  const cachePath = path.join(absDir, "scenes.cache.json");
  const manifestPath = path.join(absDir, "manifest.json");
  const [cacheStat, manifest] = await Promise.all([
    fs.stat(cachePath).catch(() => null),
    readJsonSafe(manifestPath),
  ]);
  if (!cacheStat || !cacheStat.isFile()) return null;

  let fallbackCache = null;
  if (!manifest || !manifest.title || !Array.isArray(manifest.scenes)) {
    fallbackCache = await readJsonSafe(cachePath);
  }
  const scenesCount = Array.isArray(manifest?.scenes)
    ? manifest.scenes.length
    : (Array.isArray(fallbackCache?.finalScenes) ? fallbackCache.finalScenes.length : 0);
  if (scenesCount === 0) return null;

  const title = String(manifest?.title || fallbackCache?.blueprint?.title || path.basename(absDir)).trim();
  const themeId =
    normalizeThemeId(manifest?.themeId || fallbackCache?.blueprint?.chosenThemeId || fallbackCache?.blueprint?.chosenTheme?.id) ||
    "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const vibe = normalizeVibe(manifest?.vibe || fallbackCache?.blueprint?.vibe || "editorial");
  const pace = manifest?.pace || (scenesCount >= 5 ? "story" : "short");
  const durationSec = Number(manifest?.durationSec) ||
    (Array.isArray(fallbackCache?.finalScenes)
      ? Number(fallbackCache.finalScenes.reduce((a, s) => a + (Number(s?.durationSec) || 0), 0).toFixed(1))
      : 0);
  const heroCount = Array.isArray(manifest?.heroAssets)
    ? manifest.heroAssets.length
    : (Array.isArray(fallbackCache?.heroAssets) ? fallbackCache.heroAssets.length : 0);
  const hasThumb16 = fsSync.existsSync(path.join(absDir, "thumbnail_16x9.jpg"));
  const manStat = await fs.stat(manifestPath).catch(() => null);
  const mtimeMs = Math.max(cacheStat.mtimeMs, manStat?.mtimeMs || 0);

  const rel = path.relative(absWorkspaceDir, absDir);
  const relParts = !rel.startsWith("..") && !path.isAbsolute(rel) && rel
    ? rel.split(path.sep)
    : [];
  const folder = relParts.length >= 2 ? relParts[0] : "Projects";

  return {
    projectKey,
    id: manifest?.id || path.basename(absDir),
    title,
    folder,
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    themeBackdrop: themeSpec.backdrop || "#f5f4f0",
    themeAccent: themeSpec.toneLock?.accentPrimary || "#0f766e",
    vibe,
    pace,
    durationSec,
    sceneCount: scenesCount,
    heroCount,
    hasThumb16,
    thumbUrl: hasThumb16 ? `/api/projects/${encodeURIComponent(projectKey)}/thumb` : null,
    qaPassed: manifest?.verification?.passed ?? null,
    audioOutOfDate: Boolean(manifest?.audioOutOfDate),
    scenesStaleCount: Array.isArray(manifest?.scenesStale) ? manifest.scenesStale.length : 0,
    updatedAt: new Date(mtimeMs).toISOString(),
    _mtimeMs: mtimeMs,
  };
}

/**
 * Safely discovers valid Impulse builds (`scenes.cache.json`) inside `workspaceDir` (bounded depth,
 * symlink-escape guarded) plus optional explicit `extraDirs`. Returns lightweight gallery cards
 * and an opaque `projectKey -> absDir` registry.
 */
export async function discoverStudioProjects(workspaceDir, { extraDirs = [], maxDepth = 3 } = {}) {
  const absWorkspace = path.resolve(workspaceDir || ".");
  const realWorkspace = await fs.realpath(absWorkspace).catch(() => absWorkspace);
  const seenRealDirs = new Set();
  const registry = new Map();
  const foundDirs = [];

  async function addCandidateDir(absDir, { allowOutside = false } = {}) {
    const resolved = path.resolve(absDir);
    const realDir = await fs.realpath(resolved).catch(() => null);
    if (!realDir) return;
    if (!allowOutside && realDir !== realWorkspace && !realDir.startsWith(realWorkspace + path.sep)) {
      return;
    }
    if (seenRealDirs.has(realDir)) return;
    if (!fsSync.existsSync(path.join(realDir, "scenes.cache.json"))) return;
    seenRealDirs.add(realDir);
    foundDirs.push({ absDir: realDir, allowOutside });
  }

  async function walk(curDir, depth) {
    if (depth > maxDepth) return;
    const realCur = await fs.realpath(curDir).catch(() => null);
    if (!realCur || (realCur !== realWorkspace && !realCur.startsWith(realWorkspace + path.sep))) {
      return;
    }
    if (fsSync.existsSync(path.join(realCur, "scenes.cache.json"))) {
      await addCandidateDir(realCur);
      // In standalone `--dir` mode, new videos created in Studio live under `<build>/studio_projects/`.
      if (depth === 0) {
        const subStudioDir = path.join(realCur, "studio_projects");
        if (fsSync.existsSync(subStudioDir)) {
          await walk(subStudioDir, depth + 1);
        }
      }
      return;
    }
    if (depth === maxDepth) return;
    let entries;
    try {
      entries = await fs.readdir(realCur, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (!ent.isDirectory() && !ent.isSymbolicLink()) continue;
      if (ent.name.startsWith(".") || DISCOVERY_SKIP_DIRS.has(ent.name)) continue;
      await walk(path.join(realCur, ent.name), depth + 1);
    }
  }

  for (const extra of Array.isArray(extraDirs) ? extraDirs : []) {
    if (extra) await addCandidateDir(extra, { allowOutside: true });
  }
  if (fsSync.existsSync(realWorkspace)) {
    await walk(realWorkspace, 0);
  }

  const summaries = [];
  for (const { absDir } of foundDirs) {
    const key = makeProjectKey(realWorkspace, absDir);
    const summary = await readProjectSummary(absDir, key, realWorkspace);
    if (!summary) continue;
    registry.set(key, absDir);
    summaries.push(summary);
  }

  summaries.sort((a, b) => (b._mtimeMs || 0) - (a._mtimeMs || 0) || a.title.localeCompare(b.title));
  const projects = summaries.map(({ _mtimeMs: _omit, ...rest }) => rest);
  return { projects, registry };
}

/**
 * Converts a browser "+ New Video" topic prompt into a clean, ready-to-build Impulse TopicSpec.
 */
export function buildTopicSpecFromPrompt({
  title,
  notes = "",
  facts = null,
  domain = "",
  vibe = "editorial",
  themeId = "",
  pace = "story",
  sceneCount = null,
} = {}) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) throw new Error("Video title is required");
  const rawNotes = String(notes || "").trim();
  let parsedFacts = [];
  if (Array.isArray(facts) && facts.length > 0) {
    parsedFacts = facts.map((f) => String(f || "").trim()).filter(Boolean).slice(0, 8);
  } else if (rawNotes) {
    const lines = rawNotes
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•+]|\d+[.)])\s+/, "").trim())
      .filter((l) => l.length >= 6);
    if (lines.length >= 2) {
      parsedFacts = lines.slice(0, 8);
    } else {
      parsedFacts = rawNotes
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 8)
        .slice(0, 8);
    }
  }
  const normTheme = themeId && themeId !== "auto" ? normalizeThemeId(themeId) : null;
  const normVibe = normalizeVibe(vibe || "editorial");
  const normPace = pace === "short" ? "short" : "story";
  const spec = {
    id: slugifyProjectId(cleanTitle),
    title: cleanTitle,
    domain: String(domain || "general").trim() || "general",
    vibe: normVibe,
    pace: normPace,
    facts: parsedFacts,
    context: rawNotes || `Create a clear, concrete visual explainer about: ${cleanTitle}`,
  };
  if (normTheme) spec.preferredThemeId = normTheme;
  if (Number(sceneCount) >= 2 && Number(sceneCount) <= 6) spec.sceneCount = Number(sceneCount);
  return spec;
}

/**
 * Loads a build directory into a clean, Studio-ready normalized project payload.
 * Works seamlessly on v1.2+ stage builds AND legacy v1.0/v1.1 build directories.
 */
export async function loadStudioProject(buildDir, { projectKey = "" } = {}) {
  const absBuildDir = path.resolve(buildDir);
  const querySuffix = projectKey ? `?project=${encodeURIComponent(projectKey)}` : "";
  const cachePath = path.join(absBuildDir, "scenes.cache.json");
  if (!fsSync.existsSync(cachePath)) {
    throw new Error(`No Impulse build found (missing scenes.cache.json in ${absBuildDir})`);
  }

  const [cache, manifest, blueprintFile, workflow, storyStage, storyboardStage, audioStage] = await Promise.all([
    readJsonSafe(cachePath),
    readJsonSafe(path.join(absBuildDir, "manifest.json")),
    readJsonSafe(path.join(absBuildDir, "blueprint.json")),
    readJsonSafe(path.join(absBuildDir, "stages", "workflow.json")),
    readJsonSafe(path.join(absBuildDir, "stages", "01_story.json")),
    readJsonSafe(path.join(absBuildDir, "stages", "02_storyboard.json")),
    readJsonSafe(path.join(absBuildDir, "stages", "04_audio.json")),
  ]);

  if (!cache || !Array.isArray(cache.finalScenes) || cache.finalScenes.length === 0) {
    throw new Error(`scenes.cache.json in ${absBuildDir} contains no compiled scenes`);
  }

  const blueprint = cache.blueprint || blueprintFile || {};
  const title = manifest?.title || blueprint?.title || path.basename(absBuildDir);
  const vibe = normalizeVibe(manifest?.vibe || blueprint?.vibe || "editorial");
  const themeId = normalizeThemeId(manifest?.themeId || blueprint?.chosenThemeId || blueprint?.chosenTheme?.id) || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const rawMusic = manifest?.musicMode ?? blueprint?.musicMode ?? "subtle";
  const musicMode = rawMusic === false || ["off", "none", "false"].includes(String(rawMusic).toLowerCase()) ? "off" : "subtle";

  const resolvedHT = resolveHeadTailConfig({
    videoHead: manifest?.headTail?.video?.head || manifest?.openingPreset || blueprint?.headTail?.video?.head || "auto",
    videoTail: manifest?.headTail?.video?.tail || manifest?.endingArchetype || blueprint?.endingArchetype || "auto",
    slidesHead: manifest?.headTail?.slides?.head || blueprint?.headTail?.slides?.head || "auto",
    slidesTail: manifest?.headTail?.slides?.tail || blueprint?.headTail?.slides?.tail || "auto",
    narrativeArcId: manifest?.narrativeArcId || blueprint?.narrativeArcId || "",
    domain: manifest?.thumbnailHook?.kicker || "",
    title,
    vibe,
  });

  const timeline = buildTimelineFromCache(cache, manifest);
  const bpScenes = Array.isArray(blueprint.scenes) ? blueprint.scenes : [];
  const manScenes = Array.isArray(manifest?.scenes) ? manifest.scenes : [];

  const scenes = cache.finalScenes.map((sc, i) => {
    const bp = bpScenes[i] || {};
    const man = manScenes[i] || {};
    const tl = timeline.timelineScenes[i] || {};
    const aud = (cache.scenesAudio || [])[i] || {};
    const heroMounts = [...String(sc.code || "").matchAll(/api\.hero\(\s*["']([^"']+)["']/g)].map((m) => m[1]);
    return {
      index: i,
      id: sc.id || `s${i + 1}`,
      shortLabel: sc.shortLabel || bp.shortLabel || man.shortLabel || `Scene ${i + 1}`,
      layout: sc.layout || bp.layout || man.layout || "editorial-poster",
      narrativeRole: sc.narrativeRole || bp.narrativeRole || "",
      narration: sc.narration || bp.narration || man.narration || "",
      wordCount: String(sc.narration || bp.narration || "").trim().split(/\s+/).filter(Boolean).length,
      mustShowExact: Array.isArray(sc.mustShowExact) ? sc.mustShowExact : (Array.isArray(bp.mustShowExact) ? bp.mustShowExact : []),
      heroAssetId: bp.heroAssetId || null,
      heroMounts: [...new Set(heroMounts)],
      fnName: sc.fnName,
      code: String(sc.code || ""),
      durationSec: tl.durationSec || Number(sc.durationSec || aud.durationSec || 12),
      startSec: tl.s || 0,
      endSec: tl.e || 0,
      beatStarts: tl.beatStarts || [0.18, 4, 8],
      aligner: aud.alignerUsed || "parakeet",
      svgNodes: sc.qa?.svgNodes ?? man.svgNodes ?? 0,
      repairs: Array.isArray(sc.repairLog) ? sc.repairLog.length : (man.repairs || 0),
    };
  });

  const heroAssets = (Array.isArray(cache.heroAssets) ? cache.heroAssets : []).map((h) => {
    const previewFile = path.join(absBuildDir, "stages", "03_heroes", `${h.id}_preview.jpg`);
    return {
      id: h.id,
      fnName: h.fnName || `hero_${h.id}`,
      name: h.name || h.id,
      viewBox: h.viewBox || "0 0 960 540",
      canonicalSpecs: Array.isArray(h.canonicalSpecs) ? h.canonicalSpecs : [],
      layers: Array.isArray(h.verifiedLayers) && h.verifiedLayers.length ? h.verifiedLayers : (Array.isArray(h.layers) ? h.layers : []),
      usedInScenes: Array.isArray(h.usedInScenes) ? h.usedInScenes : [],
      svgNodes: h.svgNodes || 0,
      code: String(h.code || ""),
      previewUrl: fsSync.existsSync(previewFile) ? `/media/hero/${encodeURIComponent(h.id)}${querySuffix}` : null,
    };
  });

  const exportsList = await listExportFiles(absBuildDir, title, querySuffix);
  const audioPeaks = await computeAudioPeaks(absBuildDir, timeline, 160);
  const hasStagesDir = fsSync.existsSync(path.join(absBuildDir, "stages"));
  const hasNarration = fsSync.existsSync(path.join(absBuildDir, "narration.mp3"));
  const hasThumb16 = fsSync.existsSync(path.join(absBuildDir, "thumbnail_16x9.jpg"));
  const activeTtsProvider = manifest?.audioMix?.ttsProvider || audioStage?.ttsProvider || manifest?.performance?.ttsProvider || "kokoro";
  const activeVoice = resolveValidVoiceForProvider(activeTtsProvider, manifest?.audioMix?.voice || audioStage?.voice || "");

  return {
    version: STUDIO_VERSION,
    ...(projectKey ? { projectKey } : {}),
    buildDir: absBuildDir,
    id: manifest?.id || path.basename(absBuildDir),
    title,
    pace: manifest?.pace || workflow?.pace || (scenes.length >= 5 ? "story" : "short"),
    vibe,
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    musicMode,
    revision: Number(manifest?.revision || 1),
    audioOutOfDate: Boolean(manifest?.audioOutOfDate),
    scenesStale: Array.isArray(manifest?.scenesStale) ? manifest.scenesStale : [],
    audioPeaks,
    audioMix: {
      voiceVolume: Number(manifest?.audioMix?.voiceVolume ?? 1),
      voiceMuted: Boolean(manifest?.audioMix?.voiceMuted ?? false),
      rate: Number(manifest?.audioMix?.rate ?? 1),
      bgmEnabled: musicMode !== "off",
      bgmVolume: Number(manifest?.audioMix?.bgmVolume ?? 1),
      sfxEnabled: manifest?.audioMix?.sfxEnabled !== false,
      sfxVolume: Number(manifest?.audioMix?.sfxVolume ?? 1),
      ttsProvider: activeTtsProvider,
      voice: activeVoice,
      voiceStyle: manifest?.audioMix?.voiceStyle || "documentary",
    },
    headerLock: manifest?.headerLock ?? blueprint?.headerLock ?? "",
    coreThesis: manifest?.coreThesis || blueprint?.coreThesis || "",
    hookStrategy: manifest?.hookStrategy || blueprint?.hookStrategy || "",
    closingPayoff: manifest?.closingPayoff || blueprint?.closingPayoff || "",
    durationSec: timeline.durationSec,
    hasStagesDir,
    hasNarration,
    thumb16Url: hasThumb16 ? `/media/thumb/16x9${querySuffix}` : null,
    headTail: {
      video: { head: resolvedHT.video.head, tail: resolvedHT.video.tail },
      slides: {
        head: resolvedHT.slides.head,
        tail: resolvedHT.slides.tail,
        includeCover: resolvedHT.slides.includeCover,
        appendClosingSlide: resolvedHT.slides.appendClosingSlide,
      },
    },
    stagesPresent: {
      story: Boolean(storyStage),
      storyboard: Boolean(storyboardStage),
      heroes: heroAssets.length > 0,
      audio: hasNarration,
      scenes: scenes.length > 0,
      workflow: Boolean(workflow),
    },
    scenes,
    heroAssets,
    exports: exportsList,
  };
}

let cachedStudioEnvTools = null;
function getStudioEnvTools() {
  if (!cachedStudioEnvTools) {
    try {
      cachedStudioEnvTools = detectEnvironmentTools();
    } catch {
      cachedStudioEnvTools = { claudeCli: false, codexCli: false, geminiCli: false, ollamaCli: false };
    }
  }
  return cachedStudioEnvTools;
}

export function buildStudioCatalog() {
  const env = getStudioEnvTools();
  const agents = [
    { id: "claude:opus:low", name: "Claude Opus", detail: "Recommended · Local CLI", available: Boolean(env.claudeCli) },
    { id: "codex", name: "Codex", detail: "Fast · Local CLI", available: Boolean(env.codexCli) },
    { id: "gemini:gemini-2.5-pro:low", name: "Gemini Pro", detail: "Local CLI", available: Boolean(env.geminiCli) },
    { id: "ollama:gemma4:12b", name: "Local Ollama", detail: "Free · Local model", available: Boolean(env.ollamaCli || process.env.IMPULSE_OLLAMA_URL) },
  ];
  const defaultAgent = (agents.find((a) => a.available) || agents[0]).id;
  return {
    themes: ALL_THEME_IDS.map((id) => {
      const t = IMPULSE_THEMES[id];
      return {
        id: t.id,
        name: t.name,
        family: t.family,
        tagline: t.tagline,
        backdrop: t.backdrop,
        dark: Boolean(t.toneLock?.dark),
        accentPrimary: t.toneLock?.accentPrimary || "#0f766e",
        accentSecondary: t.toneLock?.accentSecondary || "#d97706",
      };
    }),
    vibes: Object.values(IMPULSE_VIBES).map((v) => ({
      id: v.id,
      name: v.name,
      description: v.description,
    })),
    openingPresets: Object.values(OPENING_HOOK_PRESETS).map((p) => ({
      id: p.id,
      name: p.name,
      bestFor: p.bestFor,
      slidesIncludeCover: p.slidesIncludeCover,
    })),
    videoEndingPresets: Object.values(ENDING_ARCHETYPES).map((e) => ({
      id: e.id,
      name: e.name,
      cadence: e.cadence,
      bestFor: e.bestFor,
      slideEquivalent: e.slideEquivalent,
    })),
    slidesEndingPresets: Object.values(SLIDE_ENDING_PRESETS).map((e) => ({
      id: e.id,
      name: e.name,
      appendClosingSlide: e.appendClosingSlide,
      bestFor: e.bestFor,
    })),
    layouts: NATIVE_FORMAT_IDS.map((id) => ({
      id,
      name: IMPULSE_LAYOUTS[id]?.name || id,
      modality: IMPULSE_LAYOUTS[id]?.modality || "hybrid",
    })),
    ttsProviders: [
      { id: "kokoro", name: "Kokoro Local", costLabel: "Free · Local", voices: [...PROVIDER_VOICES.kokoro] },
      { id: "openai", name: "OpenAI Voice", costLabel: "~$0.02", voices: [...PROVIDER_VOICES.openai] },
      { id: "macos-say", name: "macOS Voice", costLabel: "Free · Local", voices: [...PROVIDER_VOICES["macos-say"]] },
      { id: "openai-compat", name: "Local Voice Server", costLabel: "Free · Local", voices: [...PROVIDER_VOICES["openai-compat"]] },
    ],
    voiceStyles: Object.keys(VOICE_STYLE_INSTRUCTIONS),
    bgmProfiles: Object.values(BGM_WORLD_PROFILES).map((b) => ({
      id: b.id,
      keyName: b.keyName,
      timbre: b.timbre,
    })),
    agents,
    defaultAgent,
    pacePresets: [
      { id: "story", name: "Story (~90–120s)", detail: "5–6 calm scenes with shared hero artwork" },
      { id: "short", name: "Short (~60s)", detail: "3–4 brisk scenes" },
    ],
  };
}

/**
 * Recompiles `player.html` and `pharos_embed.json` from current build state (<60ms, $0).
 */
export async function recompileBuildPlayer(buildDir) {
  const absBuildDir = path.resolve(buildDir);
  const cache = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
  const manifest = (await readJsonSafe(path.join(absBuildDir, "manifest.json"))) || {};
  if (!cache || !Array.isArray(cache.finalScenes) || cache.finalScenes.length === 0) {
    throw new Error("Cannot recompile: scenes.cache.json has no scenes");
  }
  const project = await loadStudioProject(absBuildDir);
  const themeSpec = getThemeSpec(project.themeId);
  const timeline = buildTimelineFromCache(cache, manifest);
  const localAssets = await listLocalAssetsMap(absBuildDir, "./assets");

  const baseOpts = {
    mountId: "imp",
    title: project.title,
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    themeBackdrop: themeSpec.backdrop,
    captionTheme: themeSpec.toneLock?.captionTheme || "precision",
    sfxProfile: themeSpec.toneLock?.sfxProfile || (project.vibe === "editorial" ? "editorial" : "pop_zine"),
    themeAccent: themeSpec.toneLock?.accentPrimary || "#0f766e",
    themeAlert: themeSpec.toneLock?.alertColor || "#fb5a6a",
    themeWin: themeSpec.toneLock?.winColor || "#2dd4bf",
    vibe: project.vibe,
    openingPreset: project.headTail.video.head,
    endingArchetype: project.headTail.video.tail,
    musicMode: project.musicMode,
    defaultViewport: "auto",
    durationSec: timeline.durationSec,
    timelineScenes: timeline.timelineScenes,
    mergedChunks: timeline.mergedChunks,
    wordMaps: timeline.wordMaps,
    sceneCodes: timeline.sceneCodes,
    fnNames: timeline.fnNames,
    heroAssets: Array.isArray(cache.heroAssets) ? cache.heroAssets : [],
  };

  const standaloneHtml = compileStandalonePlayerHtml({
    ...baseOpts,
    audioSrc: "./narration.mp3",
    assets: localAssets,
    posterDesktop: fsSync.existsSync(path.join(absBuildDir, "thumbnail_16x9.jpg")) ? "./thumbnail_16x9.jpg" : "",
    posterMobile: fsSync.existsSync(path.join(absBuildDir, "thumbnail_9x16.jpg")) ? "./thumbnail_9x16.jpg" : "",
  });
  await writeFileAtomic(path.join(absBuildDir, "player.html"), standaloneHtml);

  // Preserve custom hosted audio/asset URLs in pharos_embed.json if present; only regenerate local embeds
  const embedPath = path.join(absBuildDir, "pharos_embed.json");
  const prevEmbed = await readJsonSafe(embedPath);
  const prevScript = String(prevEmbed?.script || "");
  const hasCustomHostedUrls =
    /\/api\/files\/[^"'\s]+\/content/i.test(prevScript) ||
    /"audioSrc"\s*:\s*"(?!\.\/narration\.mp3")[^"]+"/i.test(prevScript) ||
    /"assets"\s*:\s*\{[^}]*"(?:https?:\/\/|\/(?!assets\/))/i.test(prevScript);
  if (!hasCustomHostedUrls) {
    const embedBundle = compilePharosEmbedBundle({
      ...baseOpts,
      audioSrc: "./narration.mp3",
      assets: localAssets,
    });
    await writeFileAtomic(embedPath, JSON.stringify(embedBundle, null, 2));
  }
  return { ok: true, durationSec: timeline.durationSec, preservedCustomEmbed: hasCustomHostedUrls };
}

/**
 * Compiles live preview HTML for either `"video"` or `"slides"` surface using live Studio overrides.
 */
export async function renderStudioPreviewHtml(buildDir, { surface = "video", viewport = "desktop", dark = false, projectKey = "" } = {}) {
  const absBuildDir = path.resolve(buildDir);
  const querySuffix = projectKey ? `?project=${encodeURIComponent(projectKey)}` : "";
  const cache = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
  const manifest = (await readJsonSafe(path.join(absBuildDir, "manifest.json"))) || {};
  const project = await loadStudioProject(absBuildDir, { projectKey });
  const themeSpec = getThemeSpec(project.themeId);
  const timeline = buildTimelineFromCache(cache, manifest);
  const assets = await listLocalAssetsMap(absBuildDir, "/assets", querySuffix);
  const vp = ["desktop", "tablet", "mobile"].includes(viewport) ? viewport : "desktop";

  if (surface === "slides") {
    let coverDataUri = "";
    const thumbPath = path.join(absBuildDir, "thumbnail_16x9.jpg");
    if (fsSync.existsSync(thumbPath)) {
      const buf = await fs.readFile(thumbPath);
      coverDataUri = `data:image/jpeg;base64,${buf.toString("base64")}`;
    }
    const bundle = compileSlidesDeckBundle({
      mountId: "imp_studio_deck",
      title: project.title,
      domain: manifest?.thumbnailHook?.kicker || "",
      themeId: themeSpec.id,
      themeName: themeSpec.name,
      themeBackdrop: themeSpec.backdrop,
      captionTheme: themeSpec.toneLock?.captionTheme || "precision",
      sfxProfile: themeSpec.toneLock?.sfxProfile || null,
      themeAccent: themeSpec.toneLock?.accentPrimary || "#0f766e",
      themeAlert: themeSpec.toneLock?.alertColor || "#fb5a6a",
      themeWin: themeSpec.toneLock?.winColor || "#2dd4bf",
      vibe: project.vibe,
      defaultViewport: vp,
      audioSrc: project.hasNarration ? `/media/narration.mp3${querySuffix}` : "",
      coverDataUri,
      hookLine: manifest?.thumbnailHook?.subline || project.hookStrategy || "",
      keyMetric: manifest?.thumbnailHook?.heroMetric || "",
      closingPayoff: project.closingPayoff || "",
      slidesHead: project.headTail.slides.head,
      slidesTail: project.headTail.slides.tail,
      assets,
      timelineScenes: timeline.timelineScenes,
      mergedChunks: timeline.mergedChunks,
      wordMaps: timeline.wordMaps,
      sceneCodes: timeline.sceneCodes,
      fnNames: timeline.fnNames,
      heroAssets: Array.isArray(cache.heroAssets) ? cache.heroAssets : [],
    });
    const html = compileStandaloneSlidesHtml(bundle, { title: project.title });
    const slidesStudioStyle = `<style>html,body{padding:0!important;margin:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:transparent!important;}.imp_studio_deck-topbar,.imp_studio_deck-botbar,.imp_studio_deck-rail,.imp_studio_deck-edge-nav,.imp_studio_deck-notes{display:none!important;}.imp_studio_deck-body,.imp_studio_deck-stage-col,.imp_studio_deck-stage-area{padding:0!important;margin:0!important;width:100%!important;height:100%!important;min-height:0!important;background:transparent!important;}.imp_studio_deck-frame{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;}</style></head>`;
    let out = html.replace("</head>", slidesStudioStyle);
    return dark ? out.replace("<html lang=\"en\">", "<html lang=\"en\" class=\"dark\">") : out;
  }

  const html = compileStandalonePlayerHtml({
    mountId: "imp_studio",
    title: project.title,
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    themeBackdrop: themeSpec.backdrop,
    captionTheme: themeSpec.toneLock?.captionTheme || "precision",
    sfxProfile: themeSpec.toneLock?.sfxProfile || (project.vibe === "editorial" ? "editorial" : "pop_zine"),
    themeAccent: themeSpec.toneLock?.accentPrimary || "#0f766e",
    themeAlert: themeSpec.toneLock?.alertColor || "#fb5a6a",
    themeWin: themeSpec.toneLock?.winColor || "#2dd4bf",
    vibe: project.vibe,
    openingPreset: project.headTail.video.head,
    endingArchetype: project.headTail.video.tail,
    musicMode: project.musicMode,
    defaultViewport: vp,
    audioSrc: project.hasNarration ? `/media/narration.mp3${querySuffix}` : "",
    posterDesktop: "",
    posterMobile: "",
    assets,
    durationSec: timeline.durationSec,
    timelineScenes: timeline.timelineScenes,
    mergedChunks: timeline.mergedChunks,
    wordMaps: timeline.wordMaps,
    sceneCodes: timeline.sceneCodes,
    fnNames: timeline.fnNames,
    heroAssets: Array.isArray(cache.heroAssets) ? cache.heroAssets : [],
  });
  const compactStyle = `<style>html,body{padding:0!important;margin:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:transparent!important;}.page{max-width:none!important;width:100%!important;height:100%!important;margin:0!important;}h1{display:none!important;}.imp_studio-wrap{margin:0!important;border:0!important;border-radius:0!important;width:100%!important;height:100%!important;}.imp_studio-frame{width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;aspect-ratio:auto!important;border:0!important;border-radius:0!important;}.imp_studio-ctrl,.imp_studio-scenes,.imp_studio-foot,.imp_studio-hud,[data-imp-xray-badge="1"]{display:none!important;}</style></head>`;
  let out = html.replace("</head>", compactStyle);
  if (dark) out = out.replace("<html lang=\"en\">", "<html lang=\"en\" class=\"dark\">");
  return out;
}

/**
 * Starts the zero-dependency local Impulse Studio HTTP server bound strictly to 127.0.0.1.
 * Supports both:
 *   - Multi-project Projects Home mode (`workspaceDir` -> opens Projects Home gallery + "+ New Video")
 *   - Direct-project Editor mode (`buildDir` -> opens straight in the Editor while still allowing Projects Home)
 */
export async function startImpulseStudio({
  buildDir = null,
  workspaceDir = null,
  host = "127.0.0.1",
  port = 4892,
  openBrowser = false,
  buildRunner = null,
} = {}) {
  if (!buildDir && !workspaceDir) {
    throw new Error("startImpulseStudio requires `workspaceDir` or `buildDir`");
  }
  const safeHost = assertLoopbackHost(host);
  const absBuildDirInitial = buildDir ? path.resolve(buildDir) : null;
  if (absBuildDirInitial) {
    // Validate explicit buildDir upfront so bad paths fail fast
    await loadStudioProject(absBuildDirInitial);
  }

  let absWorkspaceDir;
  if (workspaceDir) {
    absWorkspaceDir = path.resolve(workspaceDir);
  } else {
    const cwdDist = path.resolve("dist");
    const realInit = await fs.realpath(absBuildDirInitial).catch(() => absBuildDirInitial);
    const realDist = fsSync.existsSync(cwdDist) ? await fs.realpath(cwdDist).catch(() => cwdDist) : null;
    if (realDist && (realInit === realDist || realInit.startsWith(realDist + path.sep))) {
      absWorkspaceDir = cwdDist;
    } else {
      absWorkspaceDir = absBuildDirInitial;
    }
  }
  await fs.mkdir(absWorkspaceDir, { recursive: true });
  const realWorkspaceDir = await fs.realpath(absWorkspaceDir).catch(() => absWorkspaceDir);

  const initialMode = absBuildDirInitial ? "editor" : "projects";
  const extraDirs = absBuildDirInitial ? [absBuildDirInitial] : [];
  let projectRegistry = new Map();
  let cachedProjects = [];
  let activeProjectKey = null;

  async function refreshProjects() {
    const { projects, registry } = await discoverStudioProjects(realWorkspaceDir, { extraDirs });
    projectRegistry = registry;
    cachedProjects = projects;
    return projects;
  }

  await refreshProjects();
  if (absBuildDirInitial) {
    const realInit = await fs.realpath(absBuildDirInitial).catch(() => absBuildDirInitial);
    for (const [k, dir] of projectRegistry.entries()) {
      if (dir === realInit) {
        activeProjectKey = k;
        break;
      }
    }
  }

  const studioToken = crypto.randomBytes(24).toString("hex");
  let actualPort = Number(port) || 0;
  const jobs = new Map();
  const mutateChains = new Map();
  let exportChain = Promise.resolve();

  const serializeMutationFor = (targetDir, fn) => {
    const prev = mutateChains.get(targetDir) || Promise.resolve();
    const p = prev.then(fn, fn);
    mutateChains.set(targetDir, p.catch(() => {}));
    return p;
  };
  const serializeExport = (fn) => {
    const p = exportChain.then(fn, fn);
    exportChain = p.catch(() => {});
    return p;
  };

  function isAllowedHostHeader(rawHostHeader) {
    if (!rawHostHeader) return false;
    const h = String(rawHostHeader).trim().toLowerCase();
    const allowed = new Set([
      `127.0.0.1:${actualPort}`,
      `localhost:${actualPort}`,
      `[::1]:${actualPort}`,
    ]);
    return allowed.has(h);
  }

  function isAllowedOriginHeader(rawOrigin) {
    if (!rawOrigin) return true;
    const o = String(rawOrigin).trim().toLowerCase();
    return (
      o === `http://127.0.0.1:${actualPort}` ||
      o === `http://localhost:${actualPort}` ||
      o === `http://[::1]:${actualPort}`
    );
  }

  function timingSafeTokenEqual(candidate) {
    const a = Buffer.from(String(candidate || ""), "utf8");
    const b = Buffer.from(studioToken, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  function createJob(kind, meta = {}) {
    const id = `job_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
    const job = {
      id,
      kind,
      status: "running",
      startedAt: new Date().toISOString(),
      finishedAt: null,
      meta,
      progress: kind === "create"
        ? { stage: "init", label: "Preparing project…", pct: 4, detail: meta.title || "", stagesDone: [] }
        : null,
      dismissed: false,
      result: null,
      error: null,
    };
    jobs.set(id, job);
    return job;
  }

  async function resolveProjectTarget(reqUrl, body = null) {
    const requestedKey = String(reqUrl.searchParams.get("project") || body?.projectKey || "").trim();
    const key = requestedKey || activeProjectKey || "";
    if (!key) return null;
    if (!projectRegistry.has(key)) {
      await refreshProjects();
    }
    const dir = projectRegistry.get(key);
    if (!dir) return null;
    return { key, dir };
  }

  async function reserveNewProjectDir(baseSlug) {
    const clean = slugifyProjectId(baseSlug);
    const parentForNew =
      absBuildDirInitial && realWorkspaceDir === (await fs.realpath(absBuildDirInitial).catch(() => absBuildDirInitial))
        ? path.join(realWorkspaceDir, "studio_projects")
        : realWorkspaceDir;
    await fs.mkdir(parentForNew, { recursive: true });
    for (let n = 1; n <= 99; n++) {
      const folderName = n === 1 ? clean : `${clean}_${n}`;
      const candidate = safeResolveChild(parentForNew, folderName);
      if (!candidate) throw new Error("Invalid project folder name");
      try {
        await fs.mkdir(candidate, { recursive: false });
        return { outDir: candidate, slug: folderName };
      } catch (err) {
        if (err && err.code === "EEXIST") continue;
        throw err;
      }
    }
    throw new Error("Could not allocate a unique project folder");
  }

  function listActiveBuildJobs() {
    const out = [];
    for (const j of jobs.values()) {
      if (j.kind !== "create" || j.dismissed) continue;
      out.push(j);
    }
    return out.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
  }

  const server = http.createServer(async (req, res) => {
    try {
      // 1. DNS-rebinding protection: strictly validate Host header against bound loopback origin
      if (!isAllowedHostHeader(req.headers.host)) {
        return sendJson(res, 403, { ok: false, error: "Forbidden Host header (loopback only)" });
      }
      const reqHost = safeHost === "::1" ? "[::1]" : safeHost;
      const reqUrl = new URL(req.url || "/", `http://${reqHost}:${actualPort}`);
      const pathname = reqUrl.pathname;
      const method = (req.method || "GET").toUpperCase();

      // 2. CSRF protection on every mutating request: JSON Content-Type + same-origin + per-session token
      if (method !== "GET" && method !== "HEAD") {
        if (!isAllowedOriginHeader(req.headers.origin)) {
          return sendJson(res, 403, { ok: false, error: "Cross-origin write blocked" });
        }
        const ct = String(req.headers["content-type"] || "").toLowerCase();
        if (!ct.startsWith("application/json")) {
          return sendJson(res, 415, { ok: false, error: "Content-Type must be application/json" });
        }
        if (!timingSafeTokenEqual(req.headers["x-impulse-studio-token"])) {
          return sendJson(res, 403, { ok: false, error: "Missing or invalid X-Impulse-Studio-Token" });
        }
      }

      if (method === "GET" && pathname === "/api/health") {
        const activeDir = activeProjectKey ? (projectRegistry.get(activeProjectKey) || null) : null;
        return sendJson(res, 200, {
          ok: true,
          version: STUDIO_VERSION,
          mode: initialMode,
          workspaceDir: realWorkspaceDir,
          buildDir: activeDir,
          activeProjectKey,
          projectCount: cachedProjects.length,
        });
      }

      if (method === "GET" && pathname === "/") {
        let initialTitle = "Impulse Studio";
        if (activeProjectKey && projectRegistry.has(activeProjectKey)) {
          const proj = await loadStudioProject(projectRegistry.get(activeProjectKey), { projectKey: activeProjectKey }).catch(() => null);
          if (proj?.title) initialTitle = proj.title;
        }
        const html = renderStudioUiHtml({
          title: initialTitle,
          version: STUDIO_VERSION,
          studioToken,
          initialView: initialMode,
          initialProjectKey: activeProjectKey || "",
        });
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(html);
        return;
      }

      if (method === "GET" && pathname === "/api/projects") {
        const projects = await refreshProjects();
        const catalog = buildStudioCatalog();
        return sendJson(res, 200, {
          ok: true,
          workspaceDir: realWorkspaceDir,
          activeProjectKey,
          projects,
          activeBuilds: listActiveBuildJobs(),
          catalog,
        });
      }

      if (method === "GET" && pathname.startsWith("/api/projects/") && pathname.endsWith("/thumb")) {
        const key = decodeURIComponent(pathname.slice("/api/projects/".length, -"/thumb".length));
        if (!projectRegistry.has(key)) await refreshProjects();
        const targetDir = projectRegistry.get(key);
        if (!targetDir) { res.writeHead(404); res.end("Project not found"); return; }
        return streamFileWithRange(req, res, path.join(targetDir, "thumbnail_16x9.jpg"));
      }

      if (method === "POST" && pathname === "/api/projects/select") {
        const body = await readRequestJson(req);
        if (body.projectKey === null || body.projectKey === "") {
          activeProjectKey = null;
          return sendJson(res, 200, { ok: true, activeProjectKey: null, project: null });
        }
        const key = String(body.projectKey || "").trim();
        if (!projectRegistry.has(key)) await refreshProjects();
        const targetDir = projectRegistry.get(key);
        if (!targetDir) {
          return sendJson(res, 404, { ok: false, error: "Project not found in workspace" });
        }
        const project = await loadStudioProject(targetDir, { projectKey: key });
        activeProjectKey = key;
        return sendJson(res, 200, { ok: true, activeProjectKey: key, project, catalog: buildStudioCatalog() });
      }

      if (method === "POST" && pathname === "/api/projects/create") {
        const body = await readRequestJson(req, MAX_CREATE_JSON_BODY_BYTES);
        const mode = body.mode === "file" ? "file" : "topic";
        const pace = body.pace === "short" ? "short" : "story";
        const vibe = normalizeVibe(body.vibe || "editorial");
        const rawTheme = String(body.themeId || "").trim();
        const theme = rawTheme && rawTheme !== "auto" ? normalizeThemeId(rawTheme) : undefined;
        const ttsProvider = validateTtsProvider(body.ttsProvider || "kokoro");
        const voice = resolveValidVoiceForProvider(ttsProvider, body.voice || "");
        const voiceStyle = String(body.voiceStyle || "documentary").trim();
        const rawAgent = String(body.agent || "").trim();
        const agent = rawAgent ? normalizeAgentSpec(rawAgent) : "claude:opus:low";
        const fast = body.fast !== false;
        const critic = ["self", "auto", "off", "codex-cli", "claude-cli"].includes(String(body.critic || "self").toLowerCase())
          ? String(body.critic || "self").toLowerCase()
          : "self";
        const rawSplit = body.split !== undefined ? String(body.split).trim().toLowerCase() : "single";
        if (rawSplit !== "single") {
          return sendJson(res, 400, {
            ok: false,
            error: `Studio project creation supports single videos only (split="single"); received "${rawSplit}".`,
          });
        }
        const split = "single";

        let rawTitle = String(body.title || "").trim();
        let filePayload = null;
        if (mode === "file") {
          const rawFileName = path.basename(String(body.fileName || "").trim());
          const ext = path.extname(rawFileName).toLowerCase();
          if (!rawFileName || !ALLOWED_UPLOAD_EXTS.has(ext)) {
            return sendJson(res, 400, {
              ok: false,
              error: `Unsupported file type "${ext || "(none)"}". Upload .md, .html, .pdf, or .txt.`,
            });
          }
          let buf;
          if (typeof body.sourceBase64 === "string" && body.sourceBase64.length > 0) {
            buf = Buffer.from(body.sourceBase64, "base64");
          } else if (typeof body.sourceText === "string" && body.sourceText.length > 0) {
            buf = Buffer.from(body.sourceText, "utf8");
          } else {
            return sendJson(res, 400, { ok: false, error: "Uploaded file content is empty" });
          }
          if (buf.length === 0) {
            return sendJson(res, 400, { ok: false, error: "Uploaded file content is empty" });
          }
          if (buf.length > MAX_UPLOAD_FILE_BYTES) {
            return sendJson(res, 413, { ok: false, error: "Uploaded file exceeds 12 MB limit" });
          }
          const safeFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
          if (!rawTitle) {
            rawTitle = path.parse(rawFileName).name.replace(/[_-]+/g, " ").trim() || "Untitled Video";
          }
          filePayload = { safeFileName, buf };
        } else {
          if (!rawTitle) {
            return sendJson(res, 400, { ok: false, error: "Video title is required" });
          }
        }

        const { outDir, slug } = await reserveNewProjectDir(rawTitle);
        const job = createJob("create", {
          mode,
          title: rawTitle,
          slug,
          pace,
          vibe,
          ttsProvider,
          voice,
          agent,
        });

        // Launch asynchronous build cleanly isolated in its own reserved project directory
        (async () => {
          try {
            let topicSpec;
            let inputDir = outDir;
            if (mode === "file" && filePayload) {
              job.progress = {
                stage: "ingest",
                label: "Reading document & extracting facts",
                pct: 8,
                detail: filePayload.safeFileName,
                stagesDone: [],
              };
              const srcDir = path.join(outDir, "source");
              await fs.mkdir(srcDir, { recursive: true });
              const savedSrc = path.join(srcDir, filePayload.safeFileName);
              await fs.writeFile(savedSrc, filePayload.buf);
              inputDir = srcDir;
              topicSpec = await ingestReportToTopicSpec(savedSrc, {
                assetsOutDir: path.join(outDir, "assets"),
                title: String(body.title || "").trim() || null,
                vibe,
                theme: theme || null,
                sceneCount: Number(body.sceneCount) >= 2 && Number(body.sceneCount) <= 6 ? Number(body.sceneCount) : null,
              });
              topicSpec.id = slug;
              topicSpec.pace = pace;
              await writeFileAtomic(path.join(outDir, "ingested_topic.json"), JSON.stringify(topicSpec, null, 2) + "\n");
            } else {
              topicSpec = buildTopicSpecFromPrompt({
                title: rawTitle,
                notes: body.notes || "",
                facts: Array.isArray(body.facts) ? body.facts : null,
                domain: body.domain || "",
                vibe,
                themeId: theme || "",
                pace,
                sceneCount: body.sceneCount ? Number(body.sceneCount) : null,
              });
              topicSpec.id = slug;
              await writeFileAtomic(path.join(outDir, "topic.json"), JSON.stringify(topicSpec, null, 2) + "\n");
            }

            job.meta.title = topicSpec.title || rawTitle;
            const runner = typeof buildRunner === "function"
              ? buildRunner
              : (await import("./engine.mjs")).buildImpulseVideo;

            const manifest = await runner(topicSpec, {
              outDir,
              inputDir,
              split,
              agent,
              pace,
              vibe,
              theme,
              fast,
              critic,
              ttsProvider,
              voice,
              voiceStyle,
              onProgress: ({ stage, label, pct, detail }) => {
                const prevStage = job.progress?.stage;
                const doneList = Array.isArray(job.progress?.stagesDone) ? [...job.progress.stagesDone] : [];
                if (prevStage && prevStage !== stage && prevStage !== "init" && !doneList.includes(prevStage)) {
                  doneList.push(prevStage);
                }
                job.progress = {
                  stage: stage || "working",
                  label: label || "Building video…",
                  pct: Math.max(4, Math.min(100, Number(pct) || 10)),
                  detail: String(detail || ""),
                  stagesDone: doneList,
                };
              },
            });

            if (!fsSync.existsSync(path.join(outDir, "scenes.cache.json"))) {
              throw new Error("Build finished without producing scenes.cache.json");
            }
            const realOutDir = await fs.realpath(outDir).catch(() => outDir);
            if (!extraDirs.includes(realOutDir)) {
              extraDirs.push(realOutDir);
            }
            await refreshProjects();
            let createdKey = null;
            for (const [k, dir] of projectRegistry.entries()) {
              if (dir === realOutDir) {
                createdKey = k;
                break;
              }
            }
            if (!activeProjectKey && createdKey) {
              activeProjectKey = createdKey;
            }
            job.progress = {
              stage: "done",
              label: "Video ready",
              pct: 100,
              detail: manifest?.title || topicSpec.title || rawTitle,
              stagesDone: ["story", "storyboard", "heroes", "scenes", "compile"],
            };
            job.status = "done";
            job.finishedAt = new Date().toISOString();
            job.result = {
              projectKey: createdKey,
              title: manifest?.title || topicSpec.title || rawTitle,
              durationSec: Number(manifest?.durationSec || 0),
              sceneCount: Array.isArray(manifest?.scenes) ? manifest.scenes.length : 0,
              passed: manifest?.verification?.passed ?? true,
            };
          } catch (err) {
            job.status = "error";
            job.finishedAt = new Date().toISOString();
            job.error = String(err?.message || err);
            if (!fsSync.existsSync(path.join(outDir, "scenes.cache.json"))) {
              await fs.rm(outDir, { recursive: true, force: true }).catch(() => {});
            }
          }
        })();

        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "GET" && pathname === "/api/project") {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) {
          return sendJson(res, 404, { ok: false, error: "No project selected" });
        }
        const project = await loadStudioProject(target.dir, { projectKey: target.key });
        const catalog = buildStudioCatalog();
        return sendJson(res, 200, { ok: true, project, catalog });
      }

      if (method === "GET" && (pathname === "/preview/video" || pathname === "/preview/slides")) {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        const surface = pathname === "/preview/slides" ? "slides" : "video";
        const vp = reqUrl.searchParams.get("viewport") || "desktop";
        const dark = reqUrl.searchParams.get("dark") === "1";
        const html = await renderStudioPreviewHtml(target.dir, { surface, viewport: vp, dark, projectKey: target.key });
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(html);
        return;
      }

      if (method === "GET" && pathname === "/media/narration.mp3") {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        return streamFileWithRange(req, res, path.join(target.dir, "narration.mp3"));
      }

      if (method === "GET" && pathname.startsWith("/media/hero/")) {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        const heroId = decodeURIComponent(pathname.slice("/media/hero/".length)).replace(/[^a-zA-Z0-9_-]/g, "");
        const fileTarget = safeResolveChild(path.join(target.dir, "stages", "03_heroes"), `${heroId}_preview.jpg`);
        if (!fileTarget) { res.writeHead(400); res.end("Invalid hero id"); return; }
        return streamFileWithRange(req, res, fileTarget);
      }

      if (method === "GET" && pathname.startsWith("/media/thumb/")) {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        const kind = pathname.slice("/media/thumb/".length);
        const fname = kind === "9x16" ? "thumbnail_9x16.jpg" : "thumbnail_16x9.jpg";
        return streamFileWithRange(req, res, path.join(target.dir, fname));
      }

      if (method === "GET" && pathname.startsWith("/assets/")) {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        const rel = decodeURIComponent(pathname.slice("/assets/".length));
        const fileTarget = safeResolveChild(path.join(target.dir, "assets"), rel);
        if (!fileTarget) { res.writeHead(400); res.end("Invalid asset path"); return; }
        return streamFileWithRange(req, res, fileTarget);
      }

      if (method === "GET" && pathname.startsWith("/exports/")) {
        const target = await resolveProjectTarget(reqUrl);
        if (!target) { res.writeHead(404); res.end("No project selected"); return; }
        const rel = decodeURIComponent(pathname.slice("/exports/".length));
        const fileTarget = safeResolveChild(path.join(target.dir, "exports"), rel);
        if (!fileTarget) { res.writeHead(400); res.end("Invalid export path"); return; }
        let download = null;
        if (reqUrl.searchParams.get("download") === "1") {
          const proj = await loadStudioProject(target.dir, { projectKey: target.key }).catch(() => null);
          download = describeExportFile(path.basename(fileTarget), proj?.title || "").downloadName;
        }
        return streamFileWithRange(req, res, fileTarget, { downloadName: download });
      }

      if (method === "POST" && pathname === "/api/curate") {
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const updated = await serializeMutationFor(absBuildDir, async () => {
          const cachePath = path.join(absBuildDir, "scenes.cache.json");
          const manifestPath = path.join(absBuildDir, "manifest.json");

          const cache = await readJsonSafe(cachePath);
          const manifest = (await readJsonSafe(manifestPath)) || {};
          if (!cache) throw new Error("Missing scenes.cache.json");

          if (body.title && typeof body.title === "string") {
            manifest.title = body.title.trim();
            if (cache.blueprint) cache.blueprint.title = manifest.title;
          }
          if (body.themeId) {
            const normTheme = normalizeThemeId(body.themeId);
            if (!normTheme) throw new Error(`Unknown themeId: ${body.themeId}`);
            const spec = getThemeSpec(normTheme);
            manifest.themeId = spec.id;
            manifest.theme = spec.name;
            manifest.themeFamily = spec.family;
            manifest.toneLock = spec.toneLock;
            if (cache.blueprint) {
              cache.blueprint.chosenThemeId = spec.id;
              cache.blueprint.chosenTheme = spec;
            }
          }
          if (body.vibe) {
            const normVibe = normalizeVibe(body.vibe);
            manifest.vibe = normVibe;
            if (cache.blueprint) cache.blueprint.vibe = normVibe;
          }
          if (body.musicMode !== undefined) {
            const m = ["off", "none", "false"].includes(String(body.musicMode).toLowerCase()) ? "off" : "subtle";
            manifest.musicMode = m;
            if (cache.blueprint) cache.blueprint.musicMode = m;
          }
          if (body.audioMix && typeof body.audioMix === "object") {
            const prevMix = manifest.audioMix || {};
            const am = body.audioMix;
            manifest.audioMix = {
              ...prevMix,
              ...(am.voiceVolume !== undefined ? { voiceVolume: Math.max(0, Math.min(1, Number(am.voiceVolume) || 0)) } : {}),
              ...(am.voiceMuted !== undefined ? { voiceMuted: Boolean(am.voiceMuted) } : {}),
              ...(am.rate !== undefined ? { rate: Math.max(0.5, Math.min(2, Number(am.rate) || 1)) } : {}),
              ...(am.bgmEnabled !== undefined ? { bgmEnabled: Boolean(am.bgmEnabled) } : {}),
              ...(am.bgmVolume !== undefined ? { bgmVolume: Math.max(0, Math.min(2, Number(am.bgmVolume) || 0)) } : {}),
              ...(am.sfxEnabled !== undefined ? { sfxEnabled: Boolean(am.sfxEnabled) } : {}),
              ...(am.sfxVolume !== undefined ? { sfxVolume: Math.max(0, Math.min(2, Number(am.sfxVolume) || 0)) } : {}),
              ...(am.ttsProvider ? { ttsProvider: String(am.ttsProvider).trim() } : {}),
              ...(am.voice ? { voice: String(am.voice).trim() } : {}),
              ...(am.voiceStyle ? { voiceStyle: String(am.voiceStyle).trim() } : {}),
            };
            if (am.bgmEnabled !== undefined) {
              manifest.musicMode = am.bgmEnabled ? "subtle" : "off";
              if (cache.blueprint) cache.blueprint.musicMode = manifest.musicMode;
            }
          }
          if (typeof body.headerLock === "string") {
            manifest.headerLock = body.headerLock.trim();
            if (cache.blueprint) cache.blueprint.headerLock = manifest.headerLock;
          }
          if (typeof body.closingPayoff === "string") {
            manifest.closingPayoff = body.closingPayoff.trim();
            if (cache.blueprint) cache.blueprint.closingPayoff = manifest.closingPayoff;
          }

          const htIn = body.headTail || {};
          const curHT = manifest.headTail || {};
          const resolvedHT = resolveHeadTailConfig({
            videoHead: htIn.video?.head ?? body.videoHead ?? curHT.video?.head ?? manifest.openingPreset ?? "auto",
            videoTail: htIn.video?.tail ?? body.videoTail ?? curHT.video?.tail ?? manifest.endingArchetype ?? "auto",
            slidesHead: htIn.slides?.head ?? body.slidesHead ?? curHT.slides?.head ?? "auto",
            slidesTail: htIn.slides?.tail ?? body.slidesTail ?? curHT.slides?.tail ?? "auto",
            narrativeArcId: manifest.narrativeArcId || cache.blueprint?.narrativeArcId || "",
            domain: manifest.thumbnailHook?.kicker || "",
            title: manifest.title || "",
            vibe: manifest.vibe || "editorial",
          });
          const compactHT = {
            video: { head: resolvedHT.video.head, tail: resolvedHT.video.tail },
            slides: {
              head: resolvedHT.slides.head,
              tail: resolvedHT.slides.tail,
              includeCover: resolvedHT.slides.includeCover,
              appendClosingSlide: resolvedHT.slides.appendClosingSlide,
            },
          };
          manifest.openingPreset = compactHT.video.head;
          manifest.endingArchetype = compactHT.video.tail;
          manifest.endingCadence = resolvedHT.video.tailSpec.cadence;
          manifest.headTail = compactHT;
          if (cache.blueprint) {
            cache.blueprint.endingArchetype = compactHT.video.tail;
            cache.blueprint.headTail = compactHT;
          }

          await syncStageBlueprints(absBuildDir, { cache, manifest });
          await recompileBuildPlayer(absBuildDir);
          return loadStudioProject(absBuildDir, { projectKey: target.key });
        });
        return sendJson(res, 200, { ok: true, project: updated });
      }

      if (method === "POST" && pathname.startsWith("/api/scene/") && pathname.endsWith("/rebuild")) {
        const rawTarget = decodeURIComponent(pathname.slice("/api/scene/".length, -"/rebuild".length)).replace(/[^a-zA-Z0-9_-]/g, "");
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const cacheCheck = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
        const manifestCheck = (await readJsonSafe(path.join(absBuildDir, "manifest.json"))) || {};
        if (!cacheCheck || !Array.isArray(cacheCheck.finalScenes)) {
          return sendJson(res, 400, { ok: false, error: "Missing scenes.cache.json" });
        }
        const sceneIds = rawTarget === "stale"
          ? (Array.isArray(manifestCheck.scenesStale) && manifestCheck.scenesStale.length
              ? manifestCheck.scenesStale.filter((id) => cacheCheck.finalScenes.some((s) => s.id === id))
              : [])
          : cacheCheck.finalScenes.some((s) => s.id === rawTarget)
            ? [rawTarget]
            : [];
        if (sceneIds.length === 0) {
          return sendJson(res, 400, { ok: false, error: rawTarget === "stale" ? "No stale scenes need rebuilding" : `Scene "${rawTarget}" not found` });
        }

        const rawAgent = String(body.agent || manifestCheck.sceneAgent || manifestCheck.agentSpec || "").trim();
        const agent = rawAgent ? normalizeAgentSpec(rawAgent) : "claude:opus:low";
        const fast = body.fast !== false;
        const critic = ["self", "auto", "off", "codex-cli", "claude-cli"].includes(String(body.critic || "self").toLowerCase())
          ? String(body.critic || "self").toLowerCase()
          : "self";
        const job = createJob("rebuild", { projectKey: target.key, sceneIds, agent });

        serializeExport(async () => {
          try {
            const runner = typeof buildRunner === "function"
              ? buildRunner
              : (await import("./engine.mjs")).buildImpulseVideo;
            await serializeMutationFor(absBuildDir, async () => {
              const savedTopic =
                (await readJsonSafe(path.join(absBuildDir, "topic.json"))) ||
                (await readJsonSafe(path.join(absBuildDir, "ingested_topic.json"))) ||
                (await readJsonSafe(path.join(absBuildDir, "topicSpec.json"))) ||
                (await readJsonSafe(path.join(absBuildDir, "topic_spec.json")));
              const latestCache = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
              const latestManifest = (await readJsonSafe(path.join(absBuildDir, "manifest.json"))) || {};
              const fallbackTopic = {
                id: latestManifest.id || path.basename(absBuildDir),
                title: latestManifest.title || latestCache?.blueprint?.title || path.basename(absBuildDir),
                vibe: latestManifest.vibe || latestCache?.blueprint?.vibe || "editorial",
                pace: latestManifest.pace || "story",
                preferredThemeId: latestManifest.themeId || latestCache?.blueprint?.chosenThemeId || undefined,
                facts: (latestCache?.finalScenes || []).flatMap((s) => s.mustShowExact || []).slice(0, 8),
                context: latestManifest.coreThesis || latestCache?.blueprint?.coreThesis || "",
              };
              const topicSpec = savedTopic || fallbackTopic;

              for (let k = 0; k < sceneIds.length; k++) {
                const sid = sceneIds[k];
                job.progress = {
                  stage: "scenes",
                  label: `Rebuilding scene ${sid} (${k + 1}/${sceneIds.length})…`,
                  pct: Math.round(((k + 0.25) / sceneIds.length) * 90),
                  detail: sid,
                  stagesDone: [],
                };
                await runner(topicSpec, {
                  outDir: absBuildDir,
                  inputDir: absBuildDir,
                  onlyScene: sid,
                  resume: true,
                  split: "single",
                  agent,
                  fast,
                  critic,
                  onProgress: ({ stage, label, pct, detail }) => {
                    job.progress = {
                      stage: stage || "scenes",
                      label: label || `Rebuilding ${sid}…`,
                      pct: Math.min(99, Math.round(((k + (Number(pct) || 50) / 100) / sceneIds.length) * 100)),
                      detail: String(detail || sid),
                      stagesDone: [],
                    };
                  },
                });
              }

              // Ensure rebuilt scene IDs are cleared from scenesStale cleanly
              const afterCache = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
              const afterMan = (await readJsonSafe(path.join(absBuildDir, "manifest.json"))) || {};
              const rebuiltSet = new Set(sceneIds);
              afterMan.scenesStale = (Array.isArray(afterMan.scenesStale) ? afterMan.scenesStale : []).filter((id) => !rebuiltSet.has(id));
              if (afterCache) {
                await syncStageBlueprints(absBuildDir, { cache: afterCache, manifest: afterMan });
                await recompileBuildPlayer(absBuildDir);
              }
            });
            await refreshProjects();
            job.status = "done";
            job.finishedAt = new Date().toISOString();
            job.result = { projectKey: target.key, sceneIds };
          } catch (err) {
            job.status = "error";
            job.finishedAt = new Date().toISOString();
            job.error = String(err?.message || err);
          }
        });

        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "POST" && pathname.startsWith("/api/scene/")) {
        const sceneId = decodeURIComponent(pathname.slice("/api/scene/".length)).replace(/[^a-zA-Z0-9_-]/g, "");
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const updated = await serializeMutationFor(absBuildDir, async () => {
          const cachePath = path.join(absBuildDir, "scenes.cache.json");
          const manifestPath = path.join(absBuildDir, "manifest.json");
          const cache = await readJsonSafe(cachePath);
          const manifest = (await readJsonSafe(manifestPath)) || {};
          if (!cache || !Array.isArray(cache.finalScenes)) throw new Error("Missing scenes.cache.json");

          const idx = cache.finalScenes.findIndex((s) => s.id === sceneId);
          if (idx < 0) throw new Error(`Scene "${sceneId}" not found`);
          const sc = cache.finalScenes[idx];
          const bpSc = cache.blueprint?.scenes?.[idx];
          const manSc = manifest.scenes?.[idx];
          const staleSet = new Set(Array.isArray(manifest.scenesStale) ? manifest.scenesStale : []);
          const invalidateQa = [];
          const hasCodeEdit = typeof body.code === "string";

          if (hasCodeEdit) {
            validateImpulseSceneJs(body.code, sc.fnName);
            sc.code = body.code;
            staleSet.delete(sc.id);
            invalidateQa.push(sc.id);
            const stageSceneFile = path.join(absBuildDir, "stages", "05_scenes", `${sc.id}.js`);
            await writeFileAtomic(stageSceneFile, body.code);
          }
          if (typeof body.shortLabel === "string") {
            sc.shortLabel = body.shortLabel.trim();
            if (bpSc) bpSc.shortLabel = sc.shortLabel;
            if (manSc) manSc.shortLabel = sc.shortLabel;
          }
          if (typeof body.narration === "string") {
            const nextNarr = body.narration.trim();
            if (nextNarr !== String(sc.narration || "").trim()) {
              manifest.audioOutOfDate = true;
            }
            sc.narration = nextNarr;
            if (bpSc) bpSc.narration = sc.narration;
            if (manSc) manSc.narration = sc.narration;
          }
          if (typeof body.layout === "string" && IMPULSE_LAYOUTS[body.layout]) {
            if (body.layout !== sc.layout && !hasCodeEdit) {
              staleSet.add(sc.id);
              invalidateQa.push(sc.id);
            }
            sc.layout = body.layout;
            if (bpSc) bpSc.layout = body.layout;
            if (manSc) manSc.layout = body.layout;
          }
          if (Array.isArray(body.mustShowExact)) {
            const nextFacts = body.mustShowExact.map((x) => String(x || "").trim()).filter(Boolean);
            const prevFacts = Array.isArray(sc.mustShowExact) ? sc.mustShowExact : [];
            if (JSON.stringify(nextFacts) !== JSON.stringify(prevFacts) && !hasCodeEdit) {
              staleSet.add(sc.id);
              invalidateQa.push(sc.id);
            }
            sc.mustShowExact = nextFacts;
            if (bpSc) bpSc.mustShowExact = sc.mustShowExact;
          }
          if (Array.isArray(body.beatStarts) && body.beatStarts.length >= 2) {
            const cleanBeats = body.beatStarts
              .map((n) => Math.max(0, Number(n) || 0))
              .sort((a, b) => a - b)
              .map((n) => Number(n.toFixed(2)));
            sc.beatStarts = cleanBeats;
            if (cache.scenesAudio?.[idx]) cache.scenesAudio[idx].beatStarts = cleanBeats;
            if (manSc) manSc.beatStarts = cleanBeats;
          }

          manifest.scenesStale = [...staleSet];
          await syncStageBlueprints(absBuildDir, { cache, manifest, invalidateQaSceneIds: invalidateQa });
          await recompileBuildPlayer(absBuildDir);
          return loadStudioProject(absBuildDir, { projectKey: target.key });
        });
        return sendJson(res, 200, { ok: true, project: updated });
      }

      if (method === "POST" && pathname.startsWith("/api/hero/")) {
        const heroId = decodeURIComponent(pathname.slice("/api/hero/".length)).replace(/[^a-zA-Z0-9_-]/g, "");
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const updated = await serializeMutationFor(absBuildDir, async () => {
          const cachePath = path.join(absBuildDir, "scenes.cache.json");
          const manifestPath = path.join(absBuildDir, "manifest.json");
          const cache = await readJsonSafe(cachePath);
          const manifest = (await readJsonSafe(manifestPath)) || {};
          if (!cache || !Array.isArray(cache.heroAssets)) throw new Error("No heroAssets in build");
          const hero = cache.heroAssets.find((h) => h.id === heroId);
          if (!hero) throw new Error(`Hero rig "${heroId}" not found`);
          if (typeof body.code !== "string" || !body.code.trim()) {
            throw new Error("Hero rig code must be a non-empty string");
          }
          validateImpulseHeroJs(body.code, hero.fnName || `hero_${hero.id}`);
          hero.code = body.code;
          await writeFileAtomic(path.join(absBuildDir, "stages", "03_heroes", `${hero.id}.js`), body.code);
          const affectedScenes = Array.isArray(hero.usedInScenes) && hero.usedInScenes.length
            ? hero.usedInScenes
            : (cache.finalScenes || []).map((s) => s.id);
          await syncStageBlueprints(absBuildDir, { cache, manifest, invalidateQaSceneIds: affectedScenes });
          await recompileBuildPlayer(absBuildDir);
          return loadStudioProject(absBuildDir, { projectKey: target.key });
        });
        return sendJson(res, 200, { ok: true, project: updated });
      }

      if (method === "POST" && pathname === "/api/audio/resynthesize") {
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const ttsProvider = validateTtsProvider(body.ttsProvider || "kokoro");
        const voice = String(body.voice || (ttsProvider === "openai" ? "cedar" : "af_heart")).trim();
        const voiceStyle = String(body.voiceStyle || "documentary").trim();
        const job = createJob("resynthesize", { projectKey: target.key, ttsProvider, voice, voiceStyle });

        serializeExport(async () => {
          const tmpAudDir = path.join(absBuildDir, ".tmp_studio_audio");
          try {
            await fs.mkdir(tmpAudDir, { recursive: true });
            const { project, synthScenes, narrationSnapshot } = await serializeMutationFor(absBuildDir, async () => {
              const p = await loadStudioProject(absBuildDir, { projectKey: target.key });
              const c = await readJsonSafe(path.join(absBuildDir, "scenes.cache.json"));
              const bpScenes = Array.isArray(c?.blueprint?.scenes) ? c.blueprint.scenes : [];
              const scenesForSynth = (c?.finalScenes || []).map((sc, idx) => ({
                ...(bpScenes[idx] || {}),
                id: sc.id,
                narration: String(sc.narration || bpScenes[idx]?.narration || "").trim(),
                layout: sc.layout || bpScenes[idx]?.layout || "editorial-poster",
                pauseAfterSec: bpScenes[idx]?.pauseAfterSec ?? 0.55,
                voiceTone: bpScenes[idx]?.voiceTone || (idx === 0 ? "hook" : idx === c.finalScenes.length - 1 ? "verdict" : "mechanism"),
              }));
              return {
                project: p,
                synthScenes: scenesForSynth,
                narrationSnapshot: scenesForSynth.map((s) => s.narration),
              };
            });

            const rawAudio = await synthesizeAndAlignScenes({
              scenes: synthScenes,
              workDir: tmpAudDir,
              voice,
              voiceStyle,
              vibe: project.vibe,
              themeId: project.themeId,
              ttsProvider,
              endingArchetype: project.headTail.video.tail,
              noCache: Boolean(body.noCache),
            });

            const newScenesAudio = rawAudio.map((aud, idx) => {
              const sc = synthScenes[idx];
              const beatStarts = computeSceneBeatStarts({ scene: sc, durationSec: aud.durationSec, chunks: aud.chunks, wordMap: aud.wordMap });
              return { ...aud, beatStarts };
            });

            const stagedMp3 = path.join(tmpAudDir, "narration_staged.mp3");
            await stitchMasterNarration(newScenesAudio, stagedMp3);

            await serializeMutationFor(absBuildDir, async () => {
              const cachePath = path.join(absBuildDir, "scenes.cache.json");
              const manifestPath = path.join(absBuildDir, "manifest.json");
              const latestCache = await readJsonSafe(cachePath);
              const latestManifest = (await readJsonSafe(manifestPath)) || {};
              const latestNarrations = (latestCache?.finalScenes || []).map((sc) => String(sc.narration || "").trim());
              const narrationsMatch =
                latestNarrations.length === narrationSnapshot.length &&
                latestNarrations.every((n, idx) => n === narrationSnapshot[idx]);

              if (!narrationsMatch) {
                latestManifest.audioOutOfDate = true;
                await syncStageBlueprints(absBuildDir, { cache: latestCache, manifest: latestManifest });
                throw new Error("Narration script changed while audio was generating. Please regenerate again.");
              }

              await copyFileAtomic(stagedMp3, path.join(absBuildDir, "narration.mp3"));
              latestCache.scenesAudio = newScenesAudio;
              let totalDur = 0;
              latestCache.finalScenes = latestCache.finalScenes.map((sc, idx) => {
                const aud = newScenesAudio[idx];
                totalDur += Number(aud?.durationSec || sc.durationSec || 12);
                return {
                  ...sc,
                  durationSec: aud?.durationSec ?? sc.durationSec,
                  beatStarts: aud?.beatStarts ?? sc.beatStarts,
                  wordMap: aud?.wordMap ?? sc.wordMap,
                  chunks: aud?.chunks ?? sc.chunks,
                };
              });
              latestManifest.durationSec = Number(totalDur.toFixed(2));
              latestManifest.audioOutOfDate = false;
              latestManifest.audioMix = {
                ...(latestManifest.audioMix || {}),
                ttsProvider,
                voice,
                voiceStyle,
              };
              if (Array.isArray(latestManifest.scenes)) {
                latestManifest.scenes = latestManifest.scenes.map((ms, idx) => ({
                  ...ms,
                  durationSec: newScenesAudio[idx]?.durationSec ?? ms.durationSec,
                  beatStarts: newScenesAudio[idx]?.beatStarts ?? ms.beatStarts,
                }));
              }
              await writeFileAtomic(
                path.join(absBuildDir, "stages", "04_audio.json"),
                JSON.stringify({ schemaVersion: "1.2", ttsProvider, voice, voiceStyle, endingArchetype: project.headTail.video.tail, scenesAudio: newScenesAudio }, null, 2)
              );
              await syncStageBlueprints(absBuildDir, { cache: latestCache, manifest: latestManifest });
              await recompileBuildPlayer(absBuildDir);
            });

            job.status = "done";
            job.finishedAt = new Date().toISOString();
            job.result = { projectKey: target.key, ttsProvider, voice, voiceStyle, scenes: newScenesAudio.length };
          } catch (err) {
            job.status = "error";
            job.finishedAt = new Date().toISOString();
            job.error = String(err?.message || err);
          } finally {
            await fs.rm(tmpAudDir, { recursive: true, force: true }).catch(() => {});
          }
        });

        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "POST" && pathname === "/api/export") {
        const body = await readRequestJson(req);
        const target = await resolveProjectTarget(reqUrl, body);
        if (!target) return sendJson(res, 404, { ok: false, error: "No project selected" });
        const absBuildDir = target.dir;
        const format = String(body.format || "slides").toLowerCase();
        const allowed = ["mp4", "webm", "gif", "slides", "pptx", "pdf"];
        if (!allowed.includes(format)) {
          return sendJson(res, 400, { ok: false, error: `Unsupported export format: ${format}` });
        }
        // Wait for any in-flight mutation & take an immutable revision snapshot before launching export!
        const { project, snapDir, revisionError } = await serializeMutationFor(absBuildDir, async () => {
          const p = await loadStudioProject(absBuildDir, { projectKey: target.key });
          if (p.audioOutOfDate && !body.allowStaleAudio && ["mp4", "webm", "slides"].includes(format)) {
            return {
              project: p,
              snapDir: null,
              revisionError: {
                code: "STALE_AUDIO",
                error: "Narration script changed since audio was last generated. Regenerate narration in Sound before exporting.",
              },
            };
          }
          if (Array.isArray(p.scenesStale) && p.scenesStale.length > 0 && !body.allowStaleScenes) {
            return {
              project: p,
              snapDir: null,
              revisionError: {
                code: "STALE_SCENES",
                error: `Visual code is out of date for ${p.scenesStale.join(", ")} after layout or on-screen fact edits. Update scene code or rebuild before exporting.`,
              },
            };
          }
          const dir = await createImmutableExportSnapshot(absBuildDir);
          return { project: p, snapDir: dir, revisionError: null };
        });

        if (revisionError) {
          return sendJson(res, 409, { ok: false, ...revisionError });
        }

        const viewport = ["desktop", "tablet", "mobile"].includes(body.viewport) ? body.viewport : "desktop";
        const resolution = body.resolution === "720p" ? "720p" : "1080p";
        const mode = body.mode === "beats" ? "beats" : "scenes";
        const includeSubtitles = body.includeSubtitles !== false;
        const effectiveAudioMix = {
          ...(project.audioMix || {}),
          ...(body.audioMix && typeof body.audioMix === "object" ? body.audioMix : {}),
        };
        const includeSfx = body.includeSfx !== undefined ? Boolean(body.includeSfx) : effectiveAudioMix.sfxEnabled !== false;
        const includeMusic =
          body.includeMusic !== undefined
            ? Boolean(body.includeMusic)
            : project.musicMode !== "off" && effectiveAudioMix.bgmEnabled !== false;
        const job = createJob("export", { projectKey: target.key, format, viewport, resolution, mode, revision: project.revision });
        const exportQuerySuffix = `?project=${encodeURIComponent(target.key)}`;

        serializeExport(async () => {
          try {
            const exportsDir = path.join(absBuildDir, "exports");
            await fs.mkdir(exportsDir, { recursive: true });
            let result;
            if (format === "slides") {
              const outFile = path.join(exportsDir, "slides.html");
              result = await exportImpulseSlides({
                buildDir: snapDir,
                outPath: outFile,
                defaultViewport: viewport,
                slidesHead: project.headTail.slides.head,
                slidesTail: project.headTail.slides.tail,
                includeCover: project.headTail.slides.includeCover,
              });
            } else if (format === "pptx") {
              const outFile = path.join(exportsDir, `deck_${mode}.pptx`);
              result = await exportImpulsePptx({
                buildDir: snapDir,
                outPath: outFile,
                mode,
                includeCover: project.headTail.slides.includeCover,
              });
            } else if (format === "pdf") {
              const outFile = path.join(exportsDir, `deck_${mode}.pdf`);
              result = await exportImpulsePdf({
                buildDir: snapDir,
                outPath: outFile,
                mode,
                includeCover: project.headTail.slides.includeCover,
              });
            } else {
              const ext = format;
              const outFile = path.join(exportsDir, `${project.id}_${viewport}_${resolution}.${ext}`);
              result = await exportImpulseVideo({
                buildDir: snapDir,
                outPath: outFile,
                format,
                viewport,
                resolution,
                fps: format === "gif" ? 15 : Number(body.fps || (resolution === "720p" ? 24 : 30)),
                frameFormat: resolution === "720p" ? "jpeg" : "png",
                workers: Number(body.workers || 2),
                maxDurationSec: body.maxDurationSec ? Number(body.maxDurationSec) : null,
                includeSubtitles,
                includeSfx,
                includeMusic,
                musicMode: includeMusic ? "subtle" : "off",
                audioMix: effectiveAudioMix,
              });
            }
            const outPath = result?.outPath || result?.outputs?.[0]?.outPath || null;
            const outBase = outPath ? path.basename(outPath) : null;
            const outMeta = outBase ? describeExportFile(outBase, project.title) : null;
            job.status = "done";
            job.finishedAt = new Date().toISOString();
            job.result = {
              projectKey: target.key,
              format,
              revision: project.revision,
              fileName: outBase,
              displayName: outMeta?.displayName || outBase,
              downloadName: outMeta?.downloadName || outBase,
              url: outBase ? `/exports/${encodeURIComponent(outBase)}${exportQuerySuffix}` : null,
              bytes: result?.bytes || result?.outputs?.[0]?.bytes || null,
              renderSec: result?.renderSec || result?.totalSec || null,
            };
          } catch (err) {
            job.status = "error";
            job.finishedAt = new Date().toISOString();
            job.error = String(err?.message || err);
          } finally {
            await fs.rm(snapDir, { recursive: true, force: true }).catch(() => {});
          }
        });

        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "POST" && pathname.startsWith("/api/jobs/") && pathname.endsWith("/dismiss")) {
        const jobId = pathname.slice("/api/jobs/".length, -"/dismiss".length);
        const job = jobs.get(jobId);
        if (!job) return sendJson(res, 404, { ok: false, error: "Job not found" });
        if (job.status === "running") {
          return sendJson(res, 409, { ok: false, error: "Cannot dismiss a running job" });
        }
        job.dismissed = true;
        return sendJson(res, 200, { ok: true, job });
      }

      if (method === "GET" && pathname.startsWith("/api/jobs/")) {
        const jobId = pathname.slice("/api/jobs/".length);
        const job = jobs.get(jobId);
        if (!job) return sendJson(res, 404, { ok: false, error: "Job not found" });
        return sendJson(res, 200, { ok: true, job });
      }

      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    } catch (err) {
      if (!res.headersSent) {
        const status = Number(err?.statusCode) >= 400 && Number(err?.statusCode) < 600 ? Number(err.statusCode) : 400;
        sendJson(res, status, { ok: false, error: String(err?.message || err) });
      } else {
        try { res.end(); } catch {}
      }
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(Number(port) || 0, safeHost, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  const addr = server.address();
  actualPort = typeof addr === "object" && addr ? addr.port : Number(port);
  const urlHost = safeHost === "::1" ? "[::1]" : safeHost;
  const url = `http://${urlHost}:${actualPort}`;

  if (openBrowser) {
    try {
      const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
      const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
      const child = spawn(opener, args, { detached: true, stdio: "ignore" });
      child.on("error", () => {});
      child.unref();
    } catch {}
  }

  return {
    server,
    host: safeHost,
    port: actualPort,
    url,
    token: studioToken,
    mode: initialMode,
    workspaceDir: realWorkspaceDir,
    buildDir: absBuildDirInitial,
    close() {
      return new Promise((resolve) => {
        if (typeof server.closeAllConnections === "function") server.closeAllConnections();
        server.close(() => resolve());
      });
    },
  };
}
