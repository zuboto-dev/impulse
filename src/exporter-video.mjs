/**
 * impulse/src/exporter-video.mjs — Impulse Deterministic Full HD 1080p Retina Chrome CDP-to-FFmpeg Video Exporter (Apache-2.0)
 *
 * Zero npm dependencies. Exports any Impulse build directory (`scenes.cache.json` + `manifest.json` +
 * `assets/` + `narration.mp3`) into frame-accurate Full HD 1080p (or fast 720p draft) MP4 (H.264/AAC),
 * WebM (VP9/Opus), or 2-pass palettegen/paletteuse animated GIF across Desktop 16:9, Tablet 4:3,
 * Mobile 9:16, or `all` viewports.
 *
 * Architecture:
 *   1. Resolves all local `buildDir/assets/` and manifest/cache asset keys into `file://` URLs.
 *   2. Generates a 100% CSP-safe standalone deterministic render harness reusing the exact
 *      `MOTION_KIT_BROWSER_SOURCE`, `IMPULSE_VIEWPORTS`, 220ms inter-scene crossfades, and
 *      world-matched kinetic subtitle & progress-rail chrome at 1:1 logical CSS dimensions with
 *      native `deviceScaleFactor: 2` Retina rendering (zero blurry CSS upscaling, crisp 2x Canvas2D!).
 *   3. Spawns ONE Headless Chrome process (`detectChromeBinary()`) over CDP WebSocket and renders
 *      contiguous frame chunks in parallel across 1–4 CDP tabs, piping lossless PNG frames (or
 *      optional high-quality JPEG draft frames) directly into parallel FFmpeg stdin streams
 *      (`image2pipe` -> BT.709 TV-range `yuv420p` H.264 `.mp4` chunks).
 *   4. Losslessly concatenates chunk MP4s and muxes `narration.mp3` (MP4/WebM) or runs 2-pass
 *      Lanczos palettegen/paletteuse (GIF), cleaning up all temp files and Chrome in `finally {}`.
 */
import { spawn, execFile } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  IMPULSE_VIEWPORTS,
  MOTION_KIT_BROWSER_SOURCE,
  buildDeterministicSfxCues,
  renderSfxTrackWav,
  renderBackgroundMusicWav,
  resolveSceneTransition,
} from "./motion-kit.mjs";
import { detectChromeBinary, getChromeSandboxArgs } from "./chrome-gate.mjs";
import { getThemeSpec } from "./themes.mjs";
import { ENDING_ARCHETYPES, normalizeEndingArchetype } from "./story-craft.mjs";

export const VIDEO_EXPORT_PRESETS = {
  desktop: {
    width: 1920,
    height: 1080,
    logicalW: IMPULSE_VIEWPORTS.desktop.w,
    logicalH: IMPULSE_VIEWPORTS.desktop.h,
  },
  tablet: {
    width: 1536,
    height: 1152,
    logicalW: IMPULSE_VIEWPORTS.tablet.w,
    logicalH: IMPULSE_VIEWPORTS.tablet.h,
  },
  mobile: {
    width: 1080,
    height: 1920,
    logicalW: IMPULSE_VIEWPORTS.mobile.w,
    logicalH: IMPULSE_VIEWPORTS.mobile.h,
  },
};

export const VIDEO_EXPORT_PRESETS_720P = {
  desktop: {
    width: 1280,
    height: 720,
    logicalW: IMPULSE_VIEWPORTS.desktop.w,
    logicalH: IMPULSE_VIEWPORTS.desktop.h,
  },
  tablet: {
    width: 1024,
    height: 768,
    logicalW: IMPULSE_VIEWPORTS.tablet.w,
    logicalH: IMPULSE_VIEWPORTS.tablet.h,
  },
  mobile: {
    width: 720,
    height: 1280,
    logicalW: IMPULSE_VIEWPORTS.mobile.w,
    logicalH: IMPULSE_VIEWPORTS.mobile.h,
  },
};

const GIF_DEFAULT_SIZES = {
  desktop: { width: 640, height: 360 },
  tablet: { width: 640, height: 480 },
  mobile: { width: 360, height: 640 },
};

const SUPPORTED_FORMATS = new Set(["mp4", "webm", "gif"]);
const SUPPORTED_VIEWPORTS = new Set(["desktop", "tablet", "mobile", "all"]);
const SUPPORTED_RESOLUTIONS = new Set(["1080p", "720p"]);
const SUPPORTED_FRAME_FORMATS = new Set(["png", "jpeg"]);
const CROSSFADE_SEC = 0.22;

function roundEven(n, min = 2) {
  const v = Math.max(min, Math.round(Number(n) || min));
  return v % 2 === 0 ? v : v + 1;
}

function safeJson(obj) {
  return JSON.stringify(obj).replace(/<\/script/gi, "<\\/script");
}

function isRemoteUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

function resolveLocalFileUrl(rawVal, buildDir) {
  const val = String(rawVal || "").trim();
  if (!val || isRemoteUrl(val)) return null;
  if (/^data:/i.test(val)) return val;
  if (/^file:\/\//i.test(val)) {
    try {
      const p = new URL(val);
      if (fsSync.existsSync(p)) return val;
    } catch {
      return null;
    }
    return null;
  }
  const candidates = [];
  if (path.isAbsolute(val)) {
    candidates.push(val);
  } else {
    candidates.push(path.resolve(buildDir, val));
    candidates.push(path.join(buildDir, "assets", path.basename(val)));
  }
  for (const c of candidates) {
    try {
      if (fsSync.existsSync(c) && fsSync.statSync(c).isFile()) {
        return pathToFileURL(c).href;
      }
    } catch {
      // ignore invalid path
    }
  }
  return null;
}

/**
 * Resolves all local assets in `buildDir/assets/` plus any asset maps stored in
 * `manifest.json`, `scenes.cache.json`, `player.html`, or `pharos_embed.json` into
 * local `file://` URLs (zero remote HTTP/HTTPS URLs).
 */
export async function resolveBuildAssets(buildDir, { manifest = null, cache = null } = {}) {
  const resolved = {};
  const assetsDir = path.join(buildDir, "assets");
  const filesByStem = new Map();

  if (fsSync.existsSync(assetsDir) && fsSync.statSync(assetsDir).isDirectory()) {
    const entries = await fs.readdir(assetsDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile() || ent.name.startsWith(".")) continue;
      const full = path.join(assetsDir, ent.name);
      const url = pathToFileURL(full).href;
      const stem = path.basename(ent.name, path.extname(ent.name));
      filesByStem.set(stem, url);
      resolved[stem] = url;
      resolved[ent.name] = url;
      resolved[`./assets/${ent.name}`] = url;
      resolved[`assets/${ent.name}`] = url;
    }
  }

  const extraMaps = [
    manifest?.assets,
    cache?.assets,
    cache?.qaAssets,
    cache?.blueprint?.assets,
  ].filter((m) => m && typeof m === "object");

  // Also inspect player.html / pharos_embed.json asset key map for any aliased keys
  for (const fname of ["player.html", "pharos_embed.json"]) {
    const fpath = path.join(buildDir, fname);
    if (!fsSync.existsSync(fpath)) continue;
    try {
      const txt = await fs.readFile(fpath, "utf8");
      const m = txt.match(/"assets"\s*:\s*(\{[^{}]*\})/);
      if (m) {
        const parsed = JSON.parse(m[1]);
        if (parsed && typeof parsed === "object") extraMaps.push(parsed);
      }
    } catch {
      // ignore parse errors
    }
  }

  for (const mapObj of extraMaps) {
    for (const [key, rawVal] of Object.entries(mapObj)) {
      if (resolved[key]) continue;
      const direct = resolveLocalFileUrl(rawVal, buildDir);
      if (direct) {
        resolved[key] = direct;
        continue;
      }
      const safeStem = key.replace(/[^a-z0-9_-]/gi, "_");
      if (filesByStem.has(safeStem)) {
        resolved[key] = filesByStem.get(safeStem);
      }
    }
  }

  return resolved;
}

function loadBuildTimeline({ buildDir, manifest, cache }) {
  const finalScenes = Array.isArray(cache?.finalScenes) ? cache.finalScenes : [];
  if (finalScenes.length === 0) {
    throw new Error(`No finalScenes found in ${path.join(buildDir, "scenes.cache.json")}`);
  }
  const scenesAudio = Array.isArray(cache?.scenesAudio) ? cache.scenesAudio : [];

  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  const wordMaps = [];
  const sceneCodes = [];
  const fnNames = [];

  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const aud = scenesAudio[i] || {};
    const dur = Math.max(0.1, Number(sc.durationSec || aud.durationSec || 5));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + dur).toFixed(3));
    const beatStarts = Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
      ? sc.beatStarts
      : Array.isArray(aud.beatStarts) && aud.beatStarts.length >= 2
        ? aud.beatStarts
        : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];

    const bpScene = Array.isArray(cache?.blueprint?.scenes) ? cache.blueprint.scenes[i] : null;
    timelineScenes.push({
      id: sc.id || `s${i + 1}`,
      layout: sc.layout || "chambers",
      fnName: sc.fnName,
      shortLabel: sc.shortLabel || `Scene ${i + 1}`,
      stampCallout: sc.stampCallout || bpScene?.stampCallout || "",
      beatStarts,
      beatVerbs: Array.isArray(sc.beatVerbs)
        ? sc.beatVerbs
        : Array.isArray(bpScene?.beats)
          ? bpScene.beats.map((b) => String(b?.motionVerb || ""))
          : [],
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

  const totalDurationSec = cursor > 0 ? Number(cursor.toFixed(3)) : Number(manifest?.durationSec || 0);
  const blueprint = cache?.blueprint || {};
  const themeId = manifest?.themeId || blueprint?.chosenThemeId || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const vibe = manifest?.vibe || blueprint?.vibe || "editorial";
  const toneLock = manifest?.toneLock || themeSpec.toneLock || {};
  const rawEnding = manifest?.endingArchetype || blueprint?.endingArchetype || "systems_zoomout";
  const normEnding = normalizeEndingArchetype(rawEnding);
  const endingSpec = ENDING_ARCHETYPES[normEnding !== "auto" ? normEnding : "systems_zoomout"] || ENDING_ARCHETYPES.systems_zoomout;
  const rawMusic = manifest?.musicMode ?? blueprint?.musicMode ?? "subtle";
  const musicMode = rawMusic === false || ["off", "none", "false"].includes(String(rawMusic).toLowerCase()) ? "off" : "subtle";
  const lastChunk = mergedChunks.length > 0 ? mergedChunks[mergedChunks.length - 1] : null;
  const lastSpeechEnd = lastChunk && Number.isFinite(Number(lastChunk.e))
    ? Number(lastChunk.e)
    : Math.max(0.2, totalDurationSec - (endingSpec.tailHoldSec || 0.95));

  return {
    title: manifest?.title || blueprint?.title || "Impulse Video",
    id: manifest?.id || path.basename(buildDir),
    vibe,
    themeId: themeSpec.id,
    themeBackdrop: themeSpec.backdrop || "#f5edd9",
    captionTheme: toneLock.captionTheme || "precision",
    themeAccent: toneLock.accentPrimary || "#0f766e",
    themeAlert: toneLock.alertColor || "#fb5a6a",
    themeWin: toneLock.winColor || "#2dd4bf",
    endingArchetype: endingSpec.id,
    autoUnDim: endingSpec.autoUnDim !== false,
    cadenceKind: endingSpec.cadence,
    padStyle: endingSpec.padStyle,
    transition: resolveSceneTransition(themeSpec.id, vibe),
    musicMode,
    lastSpeechEnd,
    totalDurationSec,
    timelineScenes,
    mergedChunks,
    wordMaps,
    sceneCodes,
    fnNames,
    heroAssets: Array.isArray(cache?.heroAssets) ? cache.heroAssets : [],
  };
}

/**
 * Generates a 100% CSP-safe standalone deterministic render harness HTML mounting
 * all scenes at exact export pixel dimensions (`renderW x renderH`) with exact
 * 220ms inter-scene crossfade, world-matched kinetic subtitles, and async
 * `window.__impExportFrame(tSec)`.
 */
export function buildVideoExportHarnessHtml({
  viewport,
  renderW,
  renderH,
  logicalW,
  logicalH,
  vibe,
  themeBackdrop,
  captionTheme,
  themeAccent,
  themeAlert,
  themeWin,
  includeSubtitles,
  endingArchetype = "systems_zoomout",
  autoUnDim = true,
  transition = null,
  totalDurationSec,
  timelineScenes,
  mergedChunks,
  wordMaps,
  sceneCodes,
  fnNames,
  heroAssets = [],
  assets,
}) {
  const validHeroes = Array.isArray(heroAssets) ? heroAssets.filter((h) => h && h.id && h.fnName && h.code) : [];
  const heroDefsCode = validHeroes.map((h) => h.code).join("\n\n");
  const heroRegistryLiteral = `{ ${validHeroes.map((h) => `${JSON.stringify(h.id)}: ${h.fnName}`).join(", ")} }`;
  const isKinetic = vibe === "punchy" || vibe === "doomscroll";
  const capTheme = captionTheme || "precision";
  const capAccent =
    capTheme === "arcade_hud" ? "#2dd4bf" : capTheme === "sketch_doodle" ? "#fde047" : "#facc15";
  const capBorder =
    capTheme === "arcade_hud"
      ? "#38bdf8"
      : capTheme === "pop_zine"
        ? "#141413"
        : capTheme === "sketch_doodle"
          ? "#1e293b"
          : "rgba(250, 248, 245, 0.28)";

  const aspectMatch = Math.abs(renderW / renderH - logicalW / logicalH) < 0.01;
  const scale = aspectMatch ? renderW / logicalW : Math.min(renderW / logicalW, renderH / logicalH);
  const stageW = aspectMatch ? renderW : Math.round(logicalW * scale);
  const stageH = aspectMatch ? renderH : Math.round(logicalH * scale);
  const offsetX = Math.round((renderW - stageW) / 2);
  const offsetY = Math.round((renderH - stageH) / 2);
  const chromeTransformCss =
    Math.abs(scale - 1) > 0.0005
      ? `\n    transform: scale(${scale.toFixed(6)});\n    transform-origin: 0 0;`
      : "";

  // Enforce CSP-safe local assets only (zero literal http:// or https://)
  const cleanAssets = {};
  for (const [k, v] of Object.entries(assets || {})) {
    if (v && !isRemoteUrl(v)) cleanAssets[k] = v;
  }

  const payload = {
    viewport,
    vibe,
    captionTheme: capTheme,
    themeAccent,
    themeAlert,
    themeWin,
    includeSubtitles: Boolean(includeSubtitles),
    endingArchetype: String(endingArchetype || "systems_zoomout"),
    autoUnDim: autoUnDim !== false,
    transition: transition || { id: "crossfade", durSec: CROSSFADE_SEC },
    crossfadeSec: CROSSFADE_SEC,
    totalDurationSec,
    scenes: timelineScenes,
    chunks: mergedChunks,
    wordMaps,
    assets: cleanAssets,
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${renderW}px;
    height: ${renderH}px;
    overflow: hidden;
    background: ${themeBackdrop};
    font-size: 16px;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  #stageShell {
    position: relative;
    width: ${renderW}px;
    height: ${renderH}px;
    overflow: hidden;
    background: ${themeBackdrop};
  }
  #stageRoot {
    position: absolute;
    left: ${offsetX}px;
    top: ${offsetY}px;
    width: ${stageW}px;
    height: ${stageH}px;
    overflow: hidden;
  }
  #chromeOverlay {
    position: absolute;
    left: ${offsetX}px;
    top: ${offsetY}px;
    width: ${logicalW}px;
    height: ${logicalH}px;${chromeTransformCss}
    pointer-events: none;
    z-index: 10;
  }
  .imp-prog-track {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 4px;
    z-index: 6;
    background: rgba(15, 23, 42, 0.35);
    pointer-events: none;
  }
  .imp-prog-bar {
    height: 100%;
    width: 0%;
    background: ${themeAlert};
  }
  .imp-sub {
    position: absolute;
    left: 4%;
    right: 4%;
    bottom: 10px;
    z-index: 5;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .imp-pill {
    background: rgba(12, 16, 26, 0.92);
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.35);
    border-radius: 2px;
    padding: 6px 13px;
    font-size: 0.87rem;
    font-weight: 600;
    line-height: 1.32;
    letter-spacing: 0.005em;
    text-align: center;
  }
  .imp-kcap {
    background: rgba(9, 13, 24, 0.92);
    color: #f8fafc;
    border: 1.5px solid var(--imp-cap-border, rgba(251, 191, 36, 0.45));
    border-radius: 2px;
    padding: 6px 14px;
    font-size: 0.94rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    text-align: center;
    line-height: 1.28;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  }
  .imp-kcap.ct-pop_zine {
    background: #141413;
    color: #fef7d6;
    border-width: 2.5px;
    border-radius: 0;
    box-shadow: 3px 3px 0 #141413;
    font-weight: 900;
  }
  .imp-kcap.ct-arcade_hud {
    background: #0b1120;
    color: #e2e8f0;
    border-width: 2px;
    border-radius: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.9rem;
  }
  .imp-kcap.ct-sketch_doodle {
    background: #1e293b;
    color: #f8fafc;
    border-width: 2px;
    border-radius: 3px;
    font-weight: 700;
    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22);
  }
  .imp-kcap.ct-editorial_collage {
    background: #1c1917;
    color: #faf8f5;
    border-width: 1px;
    border-radius: 1px;
    font-weight: 700;
    box-shadow: 0 3px 12px rgba(28, 25, 23, 0.28);
  }
  .imp-w {
    opacity: 0.66;
    margin: 0 2px;
    display: inline-block;
  }
  .imp-w.past { opacity: 0.92; }
  .imp-w.now { opacity: 1; color: var(--imp-cap-hi, #fbbf24); font-weight: 700; transform: none; text-decoration: none; }
  .imp-kcap .imp-w { opacity: 0.7; margin: 0 2.5px; text-decoration: none; }
  .imp-kcap .imp-w.past { opacity: 0.94; }
  .imp-kcap .imp-w.now { opacity: 1; color: var(--imp-cap-hi, #ffffff); transform: scale(1.03); text-decoration: none; }
  .imp-kcap .imp-w.now.pwr { color: var(--imp-cap-hi, #fbbf24); transform: scale(1.03); }
  .imp-kcap .imp-w.now.alert { color: #fb7185; transform: scale(1.03); }
  .imp-kcap .imp-w.now.win { color: #2dd4bf; transform: scale(1.03); }
  #stageShell[data-imp-vibe="doomscroll"] .imp-kcap .imp-w.now { transform: scale(1.06); }
  #stageShell[data-imp-vibe="doomscroll"] .imp-kcap .imp-w.now.pwr,
  #stageShell[data-imp-vibe="doomscroll"] .imp-kcap .imp-w.now.alert,
  #stageShell[data-imp-vibe="doomscroll"] .imp-kcap .imp-w.now.win { transform: scale(1.07); }
</style>
</head>
<body>
<div id="stageShell" data-imp-vibe="${String(vibe || "editorial").replace(/"/g, "")}" style="--imp-cap-border:${capBorder};--imp-cap-hi:${capAccent};--imp-accent:${themeAccent};--imp-alert:${themeAlert};--imp-win:${themeWin};">
  <div id="stageRoot"></div>
  <div id="chromeOverlay">
    ${isKinetic ? '<div class="imp-prog-track"><div id="impProg" class="imp-prog-bar"></div></div>' : ""}
    <div id="impSub" class="imp-sub"></div>
  </div>
</div>
<svg id="impNsSeed" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
<script>
(function () {
  const DATA = ${safeJson(payload)};
  const SVG_NS = document.getElementById("impNsSeed").namespaceURI;
  const IS_KINETIC = DATA.vibe === "punchy" || DATA.vibe === "doomscroll";
  function escHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function classifyPowerWord(w) {
    const t = String(w || "").replace(/[^a-zA-Z0-9%.\\u00d7x$\\u00b5\\u00b0-]/g, "").toLowerCase();
    if (!t) return "";
    if (/^(waste|wasted|idle|cooked|dead|stalled|gone|trapped|burn|burns|burning|lost|broken|stuck|nothing|zero|never|stop|wait|panic|bankrupt|forfeit|unravel|clash|missed|off-size|cut|cleave|debuff)$/.test(t)) return " alert";
    if (/^(free|fixed|fast|faster|win|solved|trick|share|shared|locked|clean|saved|gains|boost|stretch|playable|protected|precision|combo|match|unlocked|freed)$/.test(t)) return " win";
    if (/\\d|%|\\u00d7|\\$|gb|kb|mb|ms|fps|nm|\\u00b5m|um|bp|kbp|kda|mm|ph|atp|rna|mrna|dna|crispr|cas9|pam|ebitda|dso|dio|dpo|ocf|apr|roi|bpm|hz|khz|midi|sts|ply/.test(t)) return " pwr";
    return "";
  }
  ${MOTION_KIT_BROWSER_SOURCE}
  ${heroDefsCode}
  const HERO_REGISTRY = ${heroRegistryLiteral};
  const api = createImpulseApi(SVG_NS, DATA.assets || {}, null, HERO_REGISTRY);
  ${sceneCodes.join("\n\n")}
  const MOUNTERS = [${fnNames.join(", ")}];

  const stageRoot = document.getElementById("stageRoot");
  const progEl = document.getElementById("impProg");
  const subEl = document.getElementById("impSub");

  const preloadedUrls = new Set();
  function preloadUrl(url) {
    if (!url || preloadedUrls.has(url)) return Promise.resolve();
    return new Promise((resolve) => {
      const im = new Image();
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        preloadedUrls.add(url);
        resolve();
      };
      im.onload = () => {
        if (typeof im.decode === "function") im.decode().then(done, done);
        else done();
      };
      im.onerror = done;
      im.src = url;
      setTimeout(done, 2500);
    });
  }

  window.__impExportInit = async function () {
    const urls = [...new Set(Object.values(DATA.assets || {}).filter(Boolean))];
    await Promise.all(urls.map(preloadUrl));
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]);
    }
    return { preloaded: preloadedUrls.size };
  };

  async function awaitStageImages() {
    const imgs = [...stageRoot.querySelectorAll("img")];
    const pending = [];
    for (const im of imgs) {
      if (!im.complete) {
        pending.push(new Promise((resolve) => {
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            if (typeof im.decode === "function") im.decode().then(resolve, resolve);
            else resolve();
          };
          im.addEventListener("load", done, { once: true });
          im.addEventListener("error", () => { if (!settled) { settled = true; resolve(); } }, { once: true });
          setTimeout(done, 2200);
        }));
      } else if (im.naturalWidth > 0 && typeof im.decode === "function" && !im.__impDecoded) {
        pending.push(im.decode().then(() => { im.__impDecoded = true; }).catch(() => {}));
      }
    }
    const svgImgs = [...stageRoot.querySelectorAll("svg image")];
    for (const sim of svgImgs) {
      const href = sim.getAttribute("href") || sim.getAttribute("xlink:href") || "";
      if (href && !preloadedUrls.has(href)) {
        pending.push(preloadUrl(href));
      }
    }
    const hadPending = pending.length > 0;
    if (hadPending) await Promise.all(pending);
    const brokenImages = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;
    return { brokenImages, hadPending };
  }

  let curSceneIdx = -1;
  let curCtrl = { update() {} };
  let lastErr = null;

  window.__impExportFrame = async function (tSec) {
    const c = api.clamp(Number(tSec) || 0, 0, DATA.totalDurationSec);
    let idx = 0;
    for (let i = 0; i < DATA.scenes.length; i++) {
      if (c >= DATA.scenes[i].s) idx = i;
    }
    const switched = curSceneIdx !== idx;
    if (switched) {
      curSceneIdx = idx;
      stageRoot.innerHTML = "";
      try {
        curCtrl = MOUNTERS[idx](stageRoot, api) || { update() {} };
      } catch (e) {
        lastErr = String((e && e.message) || e);
        curCtrl = { update() {} };
      }
    }
    const sc = DATA.scenes[idx];
    const dur = Math.max(0.1, sc.e - sc.s);
    const localT = api.clamp(c - sc.s, 0, dur);
    const S = makeImpulseTimingState(api, {
      localT,
      dur,
      clock: c + 1.0,
      wordMap: DATA.wordMaps[idx] || {},
      beatStarts: sc.beatStarts,
      viewport: DATA.viewport,
      t: localT,
      playing: false,
      isFinalScene: idx === DATA.scenes.length - 1,
      endingArchetype: DATA.endingArchetype || "systems_zoomout",
      autoUnDim: DATA.autoUnDim !== false,
    });
    try {
      curCtrl.update(S);
    } catch (e) {
      lastErr = String((e && e.message) || e);
    }

    const tr = DATA.transition || { id: "crossfade", durSec: DATA.crossfadeSec || 0.22 };
    applyImpulseTransition(stageRoot, {
      kind: tr.id || "crossfade",
      localT,
      dur,
      isFirst: idx === 0,
      isLast: idx === DATA.scenes.length - 1,
      fadeDur: tr.durSec || DATA.crossfadeSec || 0.22,
    });

    if (progEl) {
      const pct = api.clamp((c / Math.max(0.1, DATA.totalDurationSec)) * 100, 0, 100);
      progEl.style.width = pct.toFixed(2) + "%";
      progEl.style.backgroundColor =
        idx === DATA.scenes.length - 1
          ? (DATA.themeWin || "#2dd4bf")
          : idx === 0
            ? (DATA.themeAlert || "#fb5a6a")
            : (DATA.themeAccent || "#f59e0b");
    }

    if (subEl && DATA.includeSubtitles) {
      let sub = null;
      for (let i = 0; i < DATA.chunks.length; i++) {
        const ch = DATA.chunks[i];
        if (c >= ch.s && c <= ch.dispEnd) {
          let act = 0;
          for (let wi = 0; wi < ch.words.length; wi++) if (c >= ch.words[wi][1]) act = wi;
          sub = { chunkIdx: i, words: ch.words, active: act };
          break;
        }
      }
      if (!sub) {
        subEl.style.opacity = "0";
        subEl.innerHTML = "";
      } else {
        if (IS_KINETIC) {
          const cls = "imp-kcap ct-" + (DATA.captionTheme || "precision");
          subEl.innerHTML = '<div class="' + cls + '">' + sub.words.map((w, i) => {
            const isNow = i === sub.active;
            const pwr = isNow ? classifyPowerWord(w[0]) : "";
            return '<span class="imp-w' + (isNow ? " now" + pwr : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>";
          }).join(" ") + "</div>";
        } else {
          subEl.innerHTML = '<div class="imp-pill">' + sub.words.map((w, i) =>
            '<span class="imp-w' + (i === sub.active ? " now" : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>"
          ).join(" ") + "</div>";
        }
        subEl.style.opacity = "1";
      }
    } else if (subEl) {
      subEl.style.opacity = "0";
    }

    const imgState = await awaitStageImages();
    if (switched || imgState.hadPending) {
      await new Promise((r) => requestAnimationFrame(() => r()));
    }
    return { sceneIdx: idx, brokenImages: imgState.brokenImages, err: lastErr };
  };
})();
</script>
</body>
</html>`;
}

/**
 * Spawns ONE Headless Chrome browser over CDP WebSocket supporting concurrent tabs.
 */
async function launchChromeCdp({ tmpDir, winW = 1320, winH = 1320 }) {
  const chromeBin = detectChromeBinary();
  if (!chromeBin) {
    throw new Error("Chrome/Chromium binary not found; set IMPULSE_CHROME_BIN");
  }
  const profileDir = path.join(tmpDir, "chrome-profile");
  await fs.mkdir(profileDir, { recursive: true });

  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      ...getChromeSandboxArgs(),
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--mute-audio",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--remote-debugging-port=0",
      `--user-data-dir=${profileDir}`,
      `--window-size=${winW},${winH}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );

  const browserWsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(
      () => reject(new Error(`Chrome CDP startup timeout: ${stderr.slice(-300)}`)),
      15000
    );
    chrome.stderr.on("data", (d) => {
      stderr += d.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    chrome.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    chrome.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}): ${stderr.slice(-300)}`));
    });
  });

  const ws = new WebSocket(browserWsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = (ev) => reject(new Error(`Chrome CDP WebSocket error: ${ev?.message || "connection failed"}`));
  });

  let msgId = 1;
  const pending = new Map();
  const sessionListeners = new Map();

  function failAllPending(reason) {
    for (const { rej } of pending.values()) rej(reason);
    pending.clear();
  }

  ws.onmessage = (ev) => {
    const m = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) rej(new Error(`CDP ${m.error.code || ""}: ${m.error.message}`));
      else res(m.result);
      return;
    }
    if (m.sessionId && sessionListeners.has(m.sessionId)) {
      sessionListeners.get(m.sessionId)(m);
    }
  };
  ws.onclose = () => failAllPending(new Error("Chrome CDP WebSocket closed"));
  ws.onerror = () => failAllPending(new Error("Chrome CDP WebSocket errored"));

  function sendBrowser(method, params = {}) {
    return new Promise((res, rej) => {
      const id = msgId++;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function openTab({ url, width, height, deviceScaleFactor = 2 }) {
    const { targetId } = await sendBrowser("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await sendBrowser("Target.attachToTarget", { targetId, flatten: true });
    const exceptions = [];
    let loadResolve = null;

    const sendTab = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, sessionId, method, params }));
      });

    sessionListeners.set(sessionId, (m) => {
      if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params);
      if (m.method === "Page.loadEventFired" && loadResolve) {
        const fn = loadResolve;
        loadResolve = null;
        fn();
      }
    });

    try {
      await sendTab("Page.enable");
      await sendTab("Runtime.enable");
      await sendTab("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: Number(deviceScaleFactor) > 0 ? Number(deviceScaleFactor) : 2,
        mobile: false,
      });

      const loadDone = new Promise((resolve) => {
        loadResolve = resolve;
        setTimeout(() => {
          if (loadResolve) {
            loadResolve = null;
            resolve();
          }
        }, 12000);
      });
      await sendTab("Page.navigate", { url });
      await loadDone;

      await sendTab("Runtime.evaluate", {
        expression: "window.__impExportInit()",
        awaitPromise: true,
        returnByValue: true,
      });
    } catch (err) {
      sessionListeners.delete(sessionId);
      await sendBrowser("Target.closeTarget", { targetId }).catch(() => {});
      throw err;
    }

    return {
      send: sendTab,
      exceptions,
      async close() {
        sessionListeners.delete(sessionId);
        await sendBrowser("Target.closeTarget", { targetId }).catch(() => {});
      },
    };
  }

  async function close() {
    try { ws.close(); } catch {}
    if (chrome.exitCode === null && !chrome.killed) {
      const exited = new Promise((r) => chrome.once("exit", r));
      chrome.kill("SIGTERM");
      await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
      if (chrome.exitCode === null) {
        try { chrome.kill("SIGKILL"); } catch {}
      }
    }
  }

  return { openTab, close };
}

function writeToStream(stream, buf) {
  return new Promise((resolve, reject) => {
    if (stream.destroyed || stream.writableEnded) {
      return reject(new Error("FFmpeg stdin stream closed unexpectedly"));
    }
    const ok = stream.write(buf);
    if (ok) return resolve();
    const onDrain = () => { cleanup(); resolve(); };
    const onErr = (err) => { cleanup(); reject(err); };
    const onClose = () => { cleanup(); reject(new Error("FFmpeg stdin closed before drain")); };
    const cleanup = () => {
      stream.off("drain", onDrain);
      stream.off("error", onErr);
      stream.off("close", onClose);
    };
    stream.once("drain", onDrain);
    stream.once("error", onErr);
    stream.once("close", onClose);
  });
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    execFile("ffmpeg", args, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`ffmpeg failed (${err.code ?? err.message}): ${String(stderr || "").trim()}`));
      } else {
        resolve({ stdout, stderr });
      }
    });
  });
}

function spawnFfmpegPipe({ fps, crf, outPath, frameFormat = "png" }) {
  const inputCodec = frameFormat === "jpeg" ? "mjpeg" : "png";
  const args = [
    "-y",
    "-loglevel", "error",
    "-f", "image2pipe",
    "-vcodec", inputCodec,
    "-framerate", String(fps),
    "-i", "pipe:0",
    "-c:v", "libx264",
    "-vf", "scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-pix_fmt", "yuv420p",
    "-color_range", "tv",
    "-colorspace", "bt709",
    "-color_primaries", "bt709",
    "-color_trc", "bt709",
    "-crf", String(crf),
    "-preset", "veryfast",
    "-r", String(fps),
    "-video_track_timescale", String(Math.round(fps * 1000)),
    outPath,
  ];
  const proc = spawn("ffmpeg", args, { stdio: ["pipe", "ignore", "pipe"] });
  let stderr = "";
  proc.stderr.on("data", (d) => { stderr += d.toString(); });
  proc.stdin.on("error", () => {}); // handled via proc exit/write error

  const done = new Promise((resolve, reject) => {
    proc.on("error", (err) => reject(new Error(`ffmpeg spawn error: ${err.message}`)));
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg chunk encoder exited ${code}: ${stderr.trim()}`));
    });
  });

  function abort() {
    try { proc.stdin.destroy(); } catch {}
    if (proc.exitCode === null) {
      try { proc.kill("SIGKILL"); } catch {}
    }
  }

  return { proc, stdin: proc.stdin, done, abort };
}

function resolveCaptureGeometry({ renderW, renderH, logicalW, logicalH }) {
  const scaleX = renderW / logicalW;
  const exactScaleMatch =
    Math.round(logicalW * scaleX) === renderW &&
    Math.round(logicalH * scaleX) === renderH;

  // Native 1:1 logical CSS viewport with exact Retina DPR (2.0 for 1080p, 1.3333 for 720p):
  // zero CSS transform upscaling + crisp native Canvas2D backing resolution!
  if (exactScaleMatch && scaleX > 1 && scaleX <= 2) {
    return {
      cssW: logicalW,
      cssH: logicalH,
      dpr: scaleX,
      clipScale: 1,
    };
  }

  // Exact 1x logical capture (e.g. GIF source): supersample Canvas2D at 2x Retina and capture cleanly
  if (exactScaleMatch && scaleX === 1) {
    return {
      cssW: logicalW,
      cssH: logicalH,
      dpr: 2,
      clipScale: 0.5,
    };
  }

  // Custom aspect ratio, >2x (e.g. 4K), or <1x even sizes: half CSS viewport at dpr=2
  if (renderW % 2 === 0 && renderH % 2 === 0 && renderW >= 320 && renderH >= 320) {
    return {
      cssW: renderW / 2,
      cssH: renderH / 2,
      dpr: 2,
      clipScale: 1,
    };
  }

  return {
    cssW: renderW,
    cssH: renderH,
    dpr: 2,
    clipScale: 0.5,
  };
}

function resolveDimensions({ vpId, format, resolution = "1080p", width, height }) {
  const presets = resolution === "720p" ? VIDEO_EXPORT_PRESETS_720P : VIDEO_EXPORT_PRESETS;
  const preset = presets[vpId];
  const hasW = width !== undefined && width !== null && Number(width) > 0;
  const hasH = height !== undefined && height !== null && Number(height) > 0;
  const ratio = preset.logicalW / preset.logicalH;

  let finalW;
  let finalH;
  if (hasW && hasH) {
    finalW = roundEven(width);
    finalH = roundEven(height);
  } else if (hasW) {
    finalW = roundEven(width);
    finalH = roundEven(finalW / ratio);
  } else if (hasH) {
    finalH = roundEven(height);
    finalW = roundEven(finalH * ratio);
  } else if (format === "gif") {
    finalW = GIF_DEFAULT_SIZES[vpId].width;
    finalH = GIF_DEFAULT_SIZES[vpId].height;
  } else {
    finalW = preset.width;
    finalH = preset.height;
  }

  // For GIF downscales, render Chrome at logical dimensions and Lanczos-scale cleanly in FFmpeg
  const renderW = roundEven(format === "gif" && finalW < preset.logicalW ? preset.logicalW : finalW);
  const renderH = roundEven(format === "gif" && finalH < preset.logicalH ? preset.logicalH : finalH);
  const geom = resolveCaptureGeometry({
    renderW,
    renderH,
    logicalW: preset.logicalW,
    logicalH: preset.logicalH,
  });

  return {
    finalW,
    finalH,
    renderW,
    renderH,
    logicalW: preset.logicalW,
    logicalH: preset.logicalH,
    cssW: geom.cssW,
    cssH: geom.cssH,
    dpr: geom.dpr,
    clipScale: geom.clipScale,
  };
}

function deriveViewportOutPath(outPath, vpId, format, buildDir, buildId, isAll) {
  const ext = `.${format}`;
  const suffix = vpId === "desktop" ? "16x9" : vpId === "mobile" ? "9x16" : "4x3";
  if (!outPath) {
    return path.join(buildDir, `${buildId}_${suffix}${ext}`);
  }
  const abs = path.resolve(outPath);
  if (!isAll) return abs;
  const parsed = path.parse(abs);
  const useExt = parsed.ext || ext;
  return path.join(parsed.dir, `${parsed.name}_${suffix}${useExt}`);
}

export function resolveVideoAudioMix(manifest, opts = {}) {
  const persisted = manifest?.audioMix && typeof manifest.audioMix === "object" ? manifest.audioMix : {};
  const override = opts.audioMix && typeof opts.audioMix === "object" ? opts.audioMix : {};
  const mix = { ...persisted, ...override };

  const clampGain = (v, fallback = 1) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : fallback;
  };
  const voiceMuted = Boolean(mix.voiceMuted);
  const voiceGain = voiceMuted ? 0 : clampGain(mix.voiceVolume, 1);

  const sfxEnabled =
    opts.includeSfx !== undefined
      ? Boolean(opts.includeSfx)
      : mix.sfxEnabled !== undefined
        ? Boolean(mix.sfxEnabled)
        : true;
  const sfxGain = sfxEnabled ? clampGain(mix.sfxVolume, 1) : 0;

  const rawMusic = opts.musicMode ?? manifest?.musicMode ?? opts.timelineMusicMode ?? "subtle";
  const musicOffByMode = ["off", "none", "false"].includes(String(rawMusic).toLowerCase());
  const bgmEnabled =
    opts.includeMusic !== undefined
      ? Boolean(opts.includeMusic) && !musicOffByMode
      : mix.bgmEnabled !== undefined
        ? Boolean(mix.bgmEnabled) && !musicOffByMode
        : !musicOffByMode;
  const bgmGain = bgmEnabled ? clampGain(mix.bgmVolume, 1) : 0;

  return {
    voiceMuted,
    voiceGain: Number(voiceGain.toFixed(3)),
    sfxEnabled: sfxEnabled && sfxGain > 0,
    sfxGain: Number(sfxGain.toFixed(3)),
    bgmEnabled: bgmEnabled && bgmGain > 0,
    bgmGain: Number(bgmGain.toFixed(3)),
  };
}

async function renderSingleViewport({
  browser,
  tmpDir,
  timeline,
  assets,
  audioPath,
  sfxWavPath = null,
  bgmWavPath = null,
  includeSfx = true,
  includeMusic = true,
  audioMixGains = { voiceGain: 1, sfxGain: 1, bgmGain: 1 },
  sfxCueCount = 0,
  vpId,
  outPath,
  format,
  resolution,
  frameFormat,
  fps,
  width,
  height,
  workers,
  quality,
  crf,
  maxDurationSec,
  includeSubtitles,
  onProgress,
}) {
  const t0 = performance.now();
  const dims = resolveDimensions({ vpId, format, resolution, width, height });
  const exportDur =
    maxDurationSec !== undefined && maxDurationSec !== null && Number(maxDurationSec) > 0
      ? Math.min(timeline.totalDurationSec, Math.max(0.1, Number(maxDurationSec)))
      : timeline.totalDurationSec;

  const totalFrames = Math.max(1, Math.round(exportDur * fps));
  const actualVideoDur = totalFrames / fps;
  const clampedWorkers = Math.max(1, Math.min(4, Math.floor(Number(workers) || 1)));
  const workerCount = totalFrames < 10 ? 1 : Math.min(clampedWorkers, totalFrames);

  const vpTmpDir = path.join(tmpDir, `vp_${vpId}`);
  await fs.mkdir(vpTmpDir, { recursive: true });
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const harnessPath = path.join(vpTmpDir, `harness_${vpId}.html`);
  const harnessHtml = buildVideoExportHarnessHtml({
    viewport: vpId,
    renderW: dims.cssW,
    renderH: dims.cssH,
    logicalW: dims.logicalW,
    logicalH: dims.logicalH,
    vibe: timeline.vibe,
    themeBackdrop: timeline.themeBackdrop,
    captionTheme: timeline.captionTheme,
    themeAccent: timeline.themeAccent,
    themeAlert: timeline.themeAlert,
    themeWin: timeline.themeWin,
    includeSubtitles,
    endingArchetype: timeline.endingArchetype,
    autoUnDim: timeline.autoUnDim,
    transition: timeline.transition,
    totalDurationSec: timeline.totalDurationSec,
    timelineScenes: timeline.timelineScenes,
    mergedChunks: timeline.mergedChunks,
    wordMaps: timeline.wordMaps,
    sceneCodes: timeline.sceneCodes,
    fnNames: timeline.fnNames,
    heroAssets: timeline.heroAssets || [],
    assets,
  });
  await fs.writeFile(harnessPath, harnessHtml, "utf8");
  const harnessUrl = pathToFileURL(harnessPath).href;

  // Partition contiguous frame ranges [startFrame..endFrame) across workers
  const ranges = [];
  for (let w = 0; w < workerCount; w++) {
    const startFrame = Math.floor((w * totalFrames) / workerCount);
    const endFrame = Math.floor(((w + 1) * totalFrames) / workerCount);
    if (endFrame > startFrame) {
      ranges.push({
        workerIdx: w,
        startFrame,
        endFrame,
        chunkPath: path.join(vpTmpDir, `chunk_${String(w).padStart(2, "0")}.mp4`),
      });
    }
  }

  let renderedFrames = 0;
  let maxBrokenImages = 0;
  let lastSceneErr = null;
  const activePipes = new Set();
  const progressStep = Math.max(1, Math.floor(fps / 4));
  const screenshotParams =
    frameFormat === "jpeg"
      ? {
          format: "jpeg",
          quality: Math.max(50, Math.min(100, Math.round(Number(quality) || 96))),
          fromSurface: true,
          clip: { x: 0, y: 0, width: dims.cssW, height: dims.cssH, scale: dims.clipScale },
        }
      : {
          format: "png",
          fromSurface: true,
          optimizeForSpeed: true,
          clip: { x: 0, y: 0, width: dims.cssW, height: dims.cssH, scale: dims.clipScale },
        };

  async function runWorker(range) {
    const tab = await browser.openTab({
      url: harnessUrl,
      width: dims.cssW,
      height: dims.cssH,
      deviceScaleFactor: dims.dpr,
    });
    const pipe = spawnFfmpegPipe({ fps, crf, outPath: range.chunkPath, frameFormat });
    activePipes.add(pipe);
    try {
      for (let f = range.startFrame; f < range.endFrame; f++) {
        const tSec = f / fps;
        const evalRes = await tab.send("Runtime.evaluate", {
          expression: `window.__impExportFrame(${tSec.toFixed(6)})`,
          awaitPromise: true,
          returnByValue: true,
        });
        const info = evalRes?.result?.value || {};
        if (info.brokenImages > maxBrokenImages) maxBrokenImages = info.brokenImages;
        if (info.err && !lastSceneErr) lastSceneErr = info.err;

        const shot = await tab.send("Page.captureScreenshot", screenshotParams);
        const buf = Buffer.from(shot.data, "base64");
        await writeToStream(pipe.stdin, buf);

        renderedFrames++;
        if (
          typeof onProgress === "function" &&
          (renderedFrames === totalFrames || renderedFrames % progressStep === 0)
        ) {
          try {
            onProgress({
              viewport: vpId,
              renderedFrames,
              totalFrames,
              pct: Number(((renderedFrames / totalFrames) * 100).toFixed(1)),
              elapsedSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
            });
          } catch {
            // ignore user progress callback errors
          }
        }
      }
      pipe.stdin.end();
      await pipe.done;
    } catch (err) {
      pipe.abort();
      throw err;
    } finally {
      activePipes.delete(pipe);
      await tab.close();
    }
  }

  try {
    await Promise.all(ranges.map((r) => runWorker(r)));
  } catch (err) {
    for (const p of activePipes) p.abort();
    throw err;
  }

  // Write FFmpeg concat manifest for lossless chunk stitching
  const concatTxtPath = path.join(vpTmpDir, "concat.txt");
  const concatBody =
    ranges.map((r) => `file '${r.chunkPath.replace(/'/g, "'\\''")}'`).join("\n") + "\n";
  await fs.writeFile(concatTxtPath, concatBody, "utf8");

  const hasAudio = Boolean(audioPath && fsSync.existsSync(audioPath) && format !== "gif");
  const vGain = Math.max(0, Math.min(2, Number(audioMixGains?.voiceGain ?? 1)));
  const sGain = Math.max(0, Math.min(2, Number(audioMixGains?.sfxGain ?? 1)));
  const bGain = Math.max(0, Math.min(2, Number(audioMixGains?.bgmGain ?? 1)));
  const hasSfxTrack = Boolean(hasAudio && includeSfx && sGain > 0 && sfxWavPath && fsSync.existsSync(sfxWavPath));
  const hasBgmTrack = Boolean(hasAudio && bGain > 0 && bgmWavPath && fsSync.existsSync(bgmWavPath));
  const vVol = vGain.toFixed(3);
  const sVol = (0.22 * sGain).toFixed(3);
  const bVol = (0.92 * bGain).toFixed(3);
  const buildAudioMixArgs = () => {
    if (hasAudio && hasSfxTrack && hasBgmTrack) {
      return [
        "-i", audioPath,
        "-i", sfxWavPath,
        "-i", bgmWavPath,
        "-filter_complex",
        `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${vVol}[nar];[2:a]aresample=44100,volume=${sVol}[sfx];[3:a]aresample=44100,volume=${bVol}[bgm];[nar][sfx][bgm]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`,
        "-map", "0:v:0",
        "-map", "[aout]",
      ];
    }
    if (hasAudio && hasSfxTrack) {
      return [
        "-i", audioPath,
        "-i", sfxWavPath,
        "-filter_complex",
        `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${vVol}[nar];[2:a]aresample=44100,volume=${sVol}[sfx];[nar][sfx]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`,
        "-map", "0:v:0",
        "-map", "[aout]",
      ];
    }
    if (hasAudio && hasBgmTrack) {
      return [
        "-i", audioPath,
        "-i", bgmWavPath,
        "-filter_complex",
        `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${vVol}[nar];[2:a]aresample=44100,volume=${bVol}[bgm];[nar][bgm]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`,
        "-map", "0:v:0",
        "-map", "[aout]",
      ];
    }
    if (hasAudio) {
      if (Math.abs(vGain - 1) > 0.001) {
        return [
          "-i", audioPath,
          "-filter_complex",
          `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${vVol}[aout]`,
          "-map", "0:v:0",
          "-map", "[aout]",
        ];
      }
      return ["-i", audioPath, "-map", "0:v:0", "-map", "1:a:0"];
    }
    return null;
  };
  const audioMixArgs = buildAudioMixArgs();

  if (format === "mp4") {
    const args = ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxtPath];
    if (audioMixArgs) {
      args.push(
        ...audioMixArgs,
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-t", actualVideoDur.toFixed(3),
        "-movflags", "+faststart",
        outPath
      );
    } else {
      args.push("-c:v", "copy", "-movflags", "+faststart", outPath);
    }
    await runFfmpeg(args);
  } else if (format === "webm") {
    const args = ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxtPath];
    if (audioMixArgs) {
      args.push(...audioMixArgs);
    }
    args.push(
      "-c:v", "libvpx-vp9",
      "-crf", "28",
      "-b:v", "0",
      "-pix_fmt", "yuv420p",
      "-row-mt", "1",
      "-deadline", "good",
      "-cpu-used", "4"
    );
    if (hasAudio) {
      args.push("-c:a", "libopus", "-b:a", "128k", "-t", actualVideoDur.toFixed(3));
    }
    args.push(outPath);
    await runFfmpeg(args);
  } else if (format === "gif") {
    const palettePath = path.join(vpTmpDir, "palette.png");
    const scaleFilter = `fps=${fps},scale=${dims.finalW}:${dims.finalH}:flags=lanczos`;
    await runFfmpeg([
      "-y", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", concatTxtPath,
      "-vf", `${scaleFilter},palettegen=stats_mode=diff`,
      palettePath,
    ]);
    await runFfmpeg([
      "-y", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", concatTxtPath,
      "-i", palettePath,
      "-lavfi", `${scaleFilter} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
      "-loop", "0",
      outPath,
    ]);
  }

  const stat = await fs.stat(outPath);
  const renderSec = Number(((performance.now() - t0) / 1000).toFixed(2));

  return {
    ok: true,
    outPath,
    format,
    viewport: vpId,
    resolution,
    frameFormat,
    deviceScaleFactor: Number(dims.dpr.toFixed(3)),
    width: dims.finalW,
    height: dims.finalH,
    fps,
    crf,
    frames: totalFrames,
    durationSec: Number(actualVideoDur.toFixed(3)),
    hasAudio,
    includeSfx: Boolean(includeSfx),
    includeMusic: Boolean(includeMusic),
    endingArchetype: timeline.endingArchetype,
    cadenceKind: timeline.cadenceKind,
    sfxCueCount: hasSfxTrack ? sfxCueCount : 0,
    bytes: stat.size,
    renderSec,
    framesPerSec: Number((totalFrames / Math.max(0.01, renderSec)).toFixed(1)),
    workers: workerCount,
    brokenImages: maxBrokenImages,
    sceneError: lastSceneErr,
  };
}

/**
 * Deterministically exports an Impulse build directory to Full HD 1080p (or 720p draft)
 * MP4, WebM, or GIF via Chrome CDP Retina rendering + FFmpeg streaming pipes.
 */
export async function exportImpulseVideo(opts = {}) {
  const {
    buildDir,
    outPath = null,
    format: rawFormat = "mp4",
    viewport: rawViewport = "desktop",
    resolution: rawResolution = "1080p",
    frameFormat: rawFrameFormat = "png",
    fps: rawFps,
    width = null,
    height = null,
    workers = 2,
    quality = 96,
    crf = 16,
    maxDurationSec = null,
    includeSubtitles = true,
    includeSfx = undefined,
    includeMusic = undefined,
    musicMode = undefined,
    audioMix = null,
    onProgress = null,
  } = opts;

  if (!buildDir) throw new Error("exportImpulseVideo requires opts.buildDir");
  const absBuildDir = path.resolve(buildDir);

  const format = String(rawFormat || "mp4").toLowerCase().trim();
  if (!SUPPORTED_FORMATS.has(format)) {
    throw new Error(`Unsupported export format "${rawFormat}" (expected: mp4, webm, gif)`);
  }

  const viewport = String(rawViewport || "desktop").toLowerCase().trim();
  if (!SUPPORTED_VIEWPORTS.has(viewport)) {
    throw new Error(`Unsupported viewport "${rawViewport}" (expected: desktop, tablet, mobile, all)`);
  }

  const resolution = String(rawResolution || "1080p").toLowerCase().trim();
  if (!SUPPORTED_RESOLUTIONS.has(resolution)) {
    throw new Error(`Unsupported resolution "${rawResolution}" (expected: 1080p, 720p)`);
  }

  const normFrameFmt = String(rawFrameFormat || "png").toLowerCase().trim();
  const frameFormat = normFrameFmt === "jpg" ? "jpeg" : normFrameFmt;
  if (!SUPPORTED_FRAME_FORMATS.has(frameFormat)) {
    throw new Error(`Unsupported frameFormat "${rawFrameFormat}" (expected: png, jpeg)`);
  }

  const hasExplicitFps = rawFps !== undefined && rawFps !== null;
  const parsedFps = hasExplicitFps ? Number(rawFps) : 30;
  const effectiveFps =
    format === "gif" && !hasExplicitFps
      ? Math.min(parsedFps, 15)
      : Math.max(1, Math.min(60, Math.round(parsedFps || 30)));

  const cachePath = path.join(absBuildDir, "scenes.cache.json");
  if (!fsSync.existsSync(cachePath)) {
    throw new Error(`Missing scenes.cache.json in buildDir: ${absBuildDir}`);
  }
  const cache = JSON.parse(await fs.readFile(cachePath, "utf8"));

  const manifestPath = path.join(absBuildDir, "manifest.json");
  const manifest = fsSync.existsSync(manifestPath)
    ? JSON.parse(await fs.readFile(manifestPath, "utf8"))
    : null;

  const timeline = loadBuildTimeline({ buildDir: absBuildDir, manifest, cache });
  const assets = await resolveBuildAssets(absBuildDir, { manifest, cache });

  let audioPath = path.join(absBuildDir, "narration.mp3");
  if (!fsSync.existsSync(audioPath)) {
    const manifestAudio = manifest?.outputs?.masterMp3;
    audioPath = manifestAudio && fsSync.existsSync(manifestAudio) ? manifestAudio : null;
  }

  const tTotal0 = performance.now();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-video-export-"));
  let browser = null;

  try {
    const isAll = viewport === "all";
    const targetViewports = isAll ? ["desktop", "mobile"] : [viewport];

    let sfxWavPath = null;
    let bgmWavPath = null;
    let sfxCueCount = 0;
    const mixResolved = resolveVideoAudioMix(manifest, {
      includeSfx,
      includeMusic,
      musicMode,
      audioMix,
      timelineMusicMode: timeline.musicMode,
    });
    const wantMusicPad = mixResolved.bgmEnabled;
    const hasAudioSource = Boolean(audioPath && fsSync.existsSync(audioPath)) && (format === "mp4" || format === "webm");
    const wantSfxMix = mixResolved.sfxEnabled && hasAudioSource;
    const wantCadence = (mixResolved.sfxEnabled || wantMusicPad) && hasAudioSource;
    const audioDurSec =
      maxDurationSec !== undefined && maxDurationSec !== null && Number(maxDurationSec) > 0
        ? Math.min(timeline.totalDurationSec, Math.max(0.2, Number(maxDurationSec)))
        : Math.max(0.2, timeline.totalDurationSec);

    if (wantSfxMix) {
      const rawCues = buildDeterministicSfxCues({
        timelineScenes: timeline.timelineScenes,
        themeId: timeline.themeId,
        vibe: timeline.vibe,
      });
      // Avoid clashing generic settle chime when the exact music-theory cadence track is rendered
      const sfxCues = wantCadence ? rawCues.filter((c) => c.reason !== "closing_settle") : rawCues;
      sfxCueCount = sfxCues.length;
      const sfxBuf = renderSfxTrackWav({
        durationSec: audioDurSec,
        cues: sfxCues,
        sampleRate: 44100,
      });
      sfxWavPath = path.join(tmpDir, "sfx_track.wav");
      await fs.writeFile(sfxWavPath, sfxBuf);
    }

    if (hasAudioSource && (wantMusicPad || wantCadence)) {
      const bgmBuf = renderBackgroundMusicWav({
        durationSec: audioDurSec,
        speechEndSec: timeline.lastSpeechEnd,
        speechChunks: timeline.mergedChunks,
        sceneCutTimes: timeline.timelineScenes.slice(1).map((s) => s.s),
        themeId: timeline.themeId,
        cadenceKind: timeline.cadenceKind,
        padStyle: timeline.padStyle,
        vibe: timeline.vibe,
        padEnabled: wantMusicPad,
        cadenceEnabled: wantCadence,
        sampleRate: 44100,
      });
      bgmWavPath = path.join(tmpDir, "bgm_track.wav");
      await fs.writeFile(bgmWavPath, bgmBuf);
    }

    let maxWinW = 1280;
    let maxWinH = 1080;
    for (const vpId of targetViewports) {
      const d = resolveDimensions({
        vpId,
        format,
        resolution,
        width: isAll ? null : width,
        height: isAll ? null : height,
      });
      maxWinW = Math.max(maxWinW, Math.ceil(d.cssW) + 64);
      maxWinH = Math.max(maxWinH, Math.ceil(d.cssH) + 64);
    }

    browser = await launchChromeCdp({ tmpDir, winW: maxWinW, winH: maxWinH });

    const outputs = [];
    for (const vpId of targetViewports) {
      const vpOutPath = deriveViewportOutPath(outPath, vpId, format, absBuildDir, timeline.id, isAll);
      const res = await renderSingleViewport({
        browser,
        tmpDir,
        timeline,
        assets,
        audioPath,
        sfxWavPath,
        bgmWavPath,
        includeSfx: mixResolved.sfxEnabled,
        includeMusic: wantMusicPad,
        audioMixGains: {
          voiceGain: mixResolved.voiceGain,
          sfxGain: mixResolved.sfxGain,
          bgmGain: wantMusicPad ? mixResolved.bgmGain : (wantCadence ? mixResolved.sfxGain : 0),
        },
        sfxCueCount,
        vpId,
        outPath: vpOutPath,
        format,
        resolution,
        frameFormat,
        fps: effectiveFps,
        width: isAll ? null : width,
        height: isAll ? null : height,
        workers,
        quality,
        crf,
        maxDurationSec,
        includeSubtitles,
        onProgress,
      });
      outputs.push(res);
    }

    const totalRenderSec = Number(((performance.now() - tTotal0) / 1000).toFixed(2));
    if (isAll) {
      return {
        ok: true,
        format,
        viewport: "all",
        resolution,
        frameFormat,
        includeSfx: mixResolved.sfxEnabled,
        includeMusic: wantMusicPad,
        audioMix: mixResolved,
        endingArchetype: timeline.endingArchetype,
        cadenceKind: timeline.cadenceKind,
        sfxCueCount,
        outputs,
        totalRenderSec,
      };
    }
    return outputs[0];
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
