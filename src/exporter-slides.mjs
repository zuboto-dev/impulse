/**
 * impulse/src/exporter-slides.mjs — Zero-Dependency Interactive Browser Slide Deck Exporter (Apache-2.0)
 *
 * Exports any Impulse build directory (`scenes.cache.json`, `manifest.json`, `blueprint.json`,
 * `assets/`, `thumbnail_16x9.jpg`, `narration.mp3`) into a calm, minimal Swiss-editorial
 * presentation deck (`slides.html`) or drop-in Pharos report embed bundle (`compileSlidesDeckBundle`)
 * that preserves 100% real-time 60fps vector SVG + 2x Retina Canvas2D + real photographic motion.
 *
 * Key capabilities:
 *   - 100% CSP-safe generated HTML/CSS/JS (zero literal http:// or https:// in runtime script or SVG namespaces)
 *   - Strict Pharos Swiss-editorial CSS hygiene (neutral tokens + var(--accent/--bg/--ink/--mute/--rule/--tint),
 *     border-radius <= 3px, zero callout stripes, zero uppercase tracking clutter, html.dark ready)
 *   - Offline-ready base64 asset embedding with automatic pool deduplication (`embedAssets: true`) OR URL overrides (`assetUrls`)
 *   - Continuous 60fps ambient `requestAnimationFrame` clock (Canvas2D, cutouts, gauges & Ken Burns stay alive on pause)
 *   - Manual-first Keynote-style motion stepping (`mode: "beat"` default): natural-speed playback per motion beat,
 *     click anywhere on stage / Space / Right Arrow / Step button / segmented step track to advance, Play/Pause (`P`) for Auto-Play
 *   - Synchronized `narration.mp3` Voiceover toggle (`V`) + world-matched kinetic captions (`C`, auto-on with Voice)
 *   - Quiet collapsible Filmstrip Rail (`S`, collapsed by default so slide owns >90% of viewport), Slide Grid Overview (`G`),
 *     Speaker Notes Drawer (`N`) with Presenter Timer & Exact Metrics, Laser Pointer (`L`), Native 16:9 / 4:3 / 9:16 Reflow,
 *     quiet SFX toggle (`M`), Fullscreen (`F`), and deterministic test hook (`window["__impulseDeck_<mountId>"]`)
 */
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IMPULSE_VIEWPORTS, MOTION_KIT_BROWSER_SOURCE } from "./motion-kit.mjs";
import { resolveBuildAssets } from "./exporter-video.mjs";
import { getThemeSpec, normalizeThemeId } from "./themes.mjs";
import { resolveHeadTailConfig } from "./story-craft.mjs";

const MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
};

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJson(obj) {
  return JSON.stringify(obj)
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function isRemoteHttpUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

/**
 * Strips any literal http:// or https:// URLs from prose strings so generated
 * `<script>` payloads remain 100% CSP-safe under strict Pharos / browser policies.
 */
function stripUrlsForCsp(text) {
  return String(text ?? "")
    .replace(/\[([^\]]+)\]\(\s*https?:\/\/[^)\s]+\s*\)/gi, "$1")
    .replace(/https?:\/\/[^\s)>"']+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function dedupeStrings(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr || []) {
    const clean = stripUrlsForCsp(item);
    if (!clean) continue;
    const k = clean.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(clean);
  }
  return out;
}

function mimeForFile(filePath, fallback = "application/octet-stream") {
  const ext = path.extname(String(filePath || "")).toLowerCase();
  return MIME_BY_EXT[ext] || fallback;
}

function fmtClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function normalizeViewportId(raw) {
  const s = String(raw || "desktop").trim().toLowerCase();
  if (s === "mobile" || s === "9:16" || s === "portrait") return "mobile";
  if (s === "tablet" || s === "4:3") return "tablet";
  return "desktop";
}

function sanitizeMountId(raw) {
  const clean = String(raw || "imp_deck").replace(/[^A-Za-z0-9_-]/g, "_");
  return /^[A-Za-z]/.test(clean) ? clean : `imp_${clean}`;
}

async function readJsonIfExists(filePath) {
  try {
    if (!fsSync.existsSync(filePath)) return null;
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return null;
  }
}

function fileUrlToLocalPath(val, buildDir) {
  const s = String(val || "").trim();
  if (!s || isRemoteHttpUrl(s) || /^data:/i.test(s)) return null;
  if (/^file:\/\//i.test(s)) {
    try {
      const p = fileURLToPath(s);
      if (fsSync.existsSync(p) && fsSync.statSync(p).isFile()) return p;
    } catch {
      return null;
    }
    return null;
  }
  const candidates = path.isAbsolute(s)
    ? [s]
    : [path.resolve(buildDir, s), path.join(buildDir, "assets", path.basename(s))];
  for (const c of candidates) {
    try {
      if (fsSync.existsSync(c) && fsSync.statSync(c).isFile()) return c;
    } catch {
      // ignore invalid path
    }
  }
  return null;
}

async function fileToDataUri(filePath, fallbackMime) {
  const buf = await fs.readFile(filePath);
  const mime = mimeForFile(filePath, fallbackMime);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function computeBeatTargets(beatStarts, durationSec) {
  const dur = Math.max(0.5, Number(durationSec) || 10);
  const raw =
    Array.isArray(beatStarts) && beatStarts.length >= 2
      ? beatStarts.map((n) => Math.max(0, Math.min(dur, Number(n) || 0)))
      : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];
  const n = raw.length;
  const targets = [];
  for (let b = 0; b < n; b++) {
    const start = raw[b];
    if (b === n - 1) {
      targets.push(Number(Math.max(start + 0.35, dur - 0.05).toFixed(3)));
    } else {
      const nextStart = Math.max(start + 0.3, raw[b + 1]);
      const span = nextStart - start;
      const desired = Math.max(start + Math.min(1.8, span * 0.8), start + span * 0.8);
      const t = Math.min(nextStart - 0.08, Math.max(start + 0.15, desired));
      targets.push(Number(Math.min(dur, t).toFixed(3)));
    }
  }
  return targets;
}

function extractBeatCues({ beatStarts, durationSec, chunks, blueprintBeats, narration }) {
  const dur = Math.max(0.5, Number(durationSec) || 10);
  const starts =
    Array.isArray(beatStarts) && beatStarts.length >= 2
      ? beatStarts.map((n) => Number(n) || 0)
      : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];
  const n = starts.length;
  const bpBeats = Array.isArray(blueprintBeats) ? blueprintBeats : [];
  const cues = [];

  for (let b = 0; b < n; b++) {
    const startSec = starts[b];
    const isLast = b === n - 1;
    const endSec = isLast ? dur : Math.max(startSec + 0.2, starts[b + 1]);
    let spoken = "";

    if (Array.isArray(chunks) && chunks.length > 0) {
      const words = [];
      for (const ch of chunks) {
        if (!Array.isArray(ch?.words)) continue;
        for (const w of ch.words) {
          const wt = String(w?.[0] || "").trim();
          const ws = Number(w?.[1]);
          if (!wt || !Number.isFinite(ws)) continue;
          if (ws >= startSec - 0.15 && ws < (isLast ? dur + 1 : endSec - 0.06)) {
            words.push(wt);
          }
        }
      }
      if (words.length >= 2) spoken = stripUrlsForCsp(words.join(" "));
    }

    let storyBeat = "";
    if (bpBeats.length > 0) {
      if (bpBeats.length === n) {
        storyBeat = stripUrlsForCsp(bpBeats[b]?.storyBeat || "");
        if (!spoken) spoken = stripUrlsForCsp(bpBeats[b]?.sentence || "");
      } else {
        const i0 = Math.floor((b / n) * bpBeats.length);
        const i1 = Math.max(i0 + 1, Math.floor(((b + 1) / n) * bpBeats.length));
        const slice = bpBeats.slice(i0, i1);
        storyBeat = stripUrlsForCsp(slice[0]?.storyBeat || "");
        if (!spoken) {
          spoken = stripUrlsForCsp(
            slice
              .map((x) => x?.sentence || "")
              .filter(Boolean)
              .join(" ")
          );
        }
      }
    }

    if (!spoken && b === 0 && narration) {
      spoken = stripUrlsForCsp(narration);
    }

    cues.push({
      idx: b,
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(endSec.toFixed(2)),
      text: spoken || `Beat ${b + 1}`,
      storyBeat,
    });
  }
  return cues;
}

/**
 * Deduplicates large embedded data URIs so multiple asset aliases
 * (`photo_a`, `photo_a.jpg`, `./assets/photo_a.jpg`) share one pool entry.
 */
function packAssetPool(assetsObj) {
  const pool = [];
  const poolIndex = new Map();
  const map = {};

  for (const [key, rawVal] of Object.entries(assetsObj || {})) {
    const val = String(rawVal || "").trim();
    if (!key || !val || isRemoteHttpUrl(val)) continue;
    if (val.length > 200) {
      let idx = poolIndex.get(val);
      if (idx === undefined) {
        idx = pool.length;
        pool.push(val);
        poolIndex.set(val, idx);
      }
      map[key] = idx;
    } else {
      map[key] = val;
    }
  }

  return { pool, map };
}

/**
 * Crisp geometric 16x16 inline SVG icon set (zero literal http:// namespaces, 100% CSP-safe).
 */
const DECK_ICON_PATHS = {
  sidebar:
    '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><line x1="6" y1="2.5" x2="6" y2="13.5"/>',
  prev: '<polyline points="10 3.5 5.5 8 10 12.5"/>',
  next: '<polyline points="6 3.5 10.5 8 6 12.5"/>',
  nextStep:
    '<polygon points="3.5 3.5 10 8 3.5 12.5" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/><line x1="12.5" y1="3.5" x2="12.5" y2="12.5"/>',
  play:
    '<polygon points="4.5 3 12.8 8 4.5 13" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>',
  pause:
    '<rect x="4" y="3.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" stroke="none"/><rect x="9.4" y="3.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" stroke="none"/>',
  replay:
    '<path d="M3.5 8a4.5 4.5 0 1 0 1.2-3.1L3 6.5"/><polyline points="3 3.2 3 6.5 6.3 6.5"/>',
  voiceOn:
    '<polygon points="2.2 6 5.2 6 8.6 3.2 8.6 12.8 5.2 10 2.2 10"/><path d="M11 5.6a3.4 3.4 0 0 1 0 4.8"/><path d="M13 3.8a6 6 0 0 1 0 8.4"/>',
  voiceOff:
    '<polygon points="2.2 6 5.2 6 8.6 3.2 8.6 12.8 5.2 10 2.2 10"/><line x1="11" y1="6.2" x2="14.2" y2="9.8"/><line x1="14.2" y1="6.2" x2="11" y2="9.8"/>',
  captions:
    '<rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.4"/><path d="M6.8 6.5a1.6 1.6 0 1 0 0 3"/><path d="M11.3 6.5a1.6 1.6 0 1 0 0 3"/>',
  sfxOn:
    '<path d="M2.2 8h1.8l1.6-4.2 2.2 8.4 2-5.6 1.5 1.4h2.5"/>',
  sfxOff:
    '<path d="M2.2 8h1.8l1.3-3.2"/><line x1="2.8" y1="2.8" x2="13.2" y2="13.2"/><path d="M10.4 8h3.4"/>',
  laser:
    '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/>',
  grid:
    '<rect x="2.2" y="2.2" width="4.6" height="4.6" rx="0.8"/><rect x="9.2" y="2.2" width="4.6" height="4.6" rx="0.8"/><rect x="2.2" y="9.2" width="4.6" height="4.6" rx="0.8"/><rect x="9.2" y="9.2" width="4.6" height="4.6" rx="0.8"/>',
  notes:
    '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><line x1="2" y1="9.5" x2="14" y2="9.5"/><line x1="4.8" y1="11.5" x2="9.5" y2="11.5"/>',
  fullscreen:
    '<polyline points="2.5 5.5 2.5 2.5 5.5 2.5"/><polyline points="10.5 2.5 13.5 2.5 13.5 5.5"/><polyline points="13.5 10.5 13.5 13.5 10.5 13.5"/><polyline points="5.5 13.5 2.5 13.5 2.5 10.5"/>',
  close:
    '<line x1="3.8" y1="3.8" x2="12.2" y2="12.2"/><line x1="12.2" y1="3.8" x2="3.8" y2="12.2"/>',
};

function deckIcon(name) {
  const inner = DECK_ICON_PATHS[name] || "";
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

/**
 * Compiles a 100% CSP-safe, Pharos-CSS-clean, html.dark-compatible interactive Canva / Google Slides
 * deck bundle (`{ mountId, css, markup, script }`) that runs live 60fps Impulse SVG + Canvas2D + Media scenes.
 */
export function compileSlidesDeckBundle({
  mountId = "imp_deck",
  title = "Impulse Presentation",
  domain = "",
  themeId = "",
  themeName = "",
  themeBackdrop = "#f5edd9",
  captionTheme = "precision",
  sfxProfile = null,
  themeAccent = "#0f766e",
  themeAlert = "#fb5a6a",
  themeWin = "#2dd4bf",
  vibe = "editorial",
  defaultViewport = "desktop",
  audioSrc = "",
  coverDataUri = "",
  hookLine = "",
  keyMetric = "",
  assets = {},
  timelineScenes = [],
  mergedChunks = [],
  wordMaps = [],
  sceneCodes = [],
  fnNames = [],
  heroAssets = [],
  includeCover = undefined,
  slidesHead = "auto",
  slidesTail = "auto",
  closingPayoff = "",
} = {}) {
  const headTail = resolveHeadTailConfig({
    slidesHead,
    slidesTail,
    vibe,
    title,
    domain,
    includeCover,
  });
  const slidesHeadSpec = headTail.slides.headSpec;
  const slidesTailSpec = headTail.slides.tailSpec;
  const validHeroes = Array.isArray(heroAssets) ? heroAssets.filter((h) => h && h.id && h.fnName && h.code) : [];
  const heroRegistryLiteral = `{${validHeroes.map((h) => `${JSON.stringify(h.id)}:${h.fnName}`).join(",")}}`;
  const heroCodeBlock = validHeroes.map((h) => h.code).join("\n\n");
  const mid = sanitizeMountId(mountId);
  const initVp = normalizeViewportId(defaultViewport);
  const isKinetic = vibe === "punchy" || vibe === "doomscroll";
  const capTheme = captionTheme || "precision";
  const effSfxProfile = sfxProfile || (isKinetic ? "pop_zine" : "editorial");
  const cleanTitle = stripUrlsForCsp(title) || "Impulse Presentation";
  const cleanDomain = stripUrlsForCsp(domain);
  const cleanHook = stripUrlsForCsp(hookLine);
  const cleanMetric = stripUrlsForCsp(keyMetric);
  const cleanClosing = stripUrlsForCsp(closingPayoff);
  const cleanAudioSrc = audioSrc && !isRemoteHttpUrl(audioSrc) ? String(audioSrc).trim() : "";
  const cleanCoverUri = coverDataUri && !isRemoteHttpUrl(coverDataUri) ? String(coverDataUri).trim() : "";
  const showCover = headTail.slides.includeCover;
  const showClosingSlide = headTail.slides.appendClosingSlide;

  const normalizedScenes = (timelineScenes || []).map((sc, idx) => {
    const start = Number(sc.s) || 0;
    const dur = Math.max(0.5, Number(sc.durationSec || (Number(sc.e) - start) || 10));
    const end = Number.isFinite(Number(sc.e)) && Number(sc.e) > start ? Number(sc.e) : Number((start + dur).toFixed(3));
    const beatStarts =
      Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
        ? sc.beatStarts.map((n) => Number(n) || 0)
        : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];
    const beatTargets =
      Array.isArray(sc.beatTargets) && sc.beatTargets.length === beatStarts.length
        ? sc.beatTargets.map((n) => Number(n) || 0)
        : computeBeatTargets(beatStarts, dur);
    const localChunks = (mergedChunks || [])
      .filter((ch) => (ch.scIdx !== undefined ? ch.scIdx === idx : ch.s >= start - 0.05 && ch.s < end + 0.05))
      .map((ch) => ({
        s: Math.max(0, Number(((Number(ch.s) || 0) - start).toFixed(3))),
        e: Math.max(0, Number(((Number(ch.e) || 0) - start).toFixed(3))),
        words: (ch.words || []).map(([w, ws, we]) => [
          String(w ?? ""),
          Math.max(0, Number(((Number(ws) || 0) - start).toFixed(3))),
          Math.max(0, Number(((Number(we) || 0) - start).toFixed(3))),
        ]),
      }));
    const narration = stripUrlsForCsp(sc.narration || "");
    const beatCues =
      Array.isArray(sc.beatCues) && sc.beatCues.length > 0
        ? sc.beatCues.map((c, ci) => ({
            idx: ci,
            startSec: Number(c.startSec ?? beatStarts[ci] ?? 0),
            endSec: Number(c.endSec ?? (ci < beatStarts.length - 1 ? beatStarts[ci + 1] : dur)),
            text: stripUrlsForCsp(c.text || ""),
            storyBeat: stripUrlsForCsp(c.storyBeat || ""),
          }))
        : extractBeatCues({
            beatStarts,
            durationSec: dur,
            chunks: localChunks,
            blueprintBeats: sc.beats || [],
            narration,
          });

    return {
      idx,
      id: sc.id || `s${idx + 1}`,
      layout: sc.layout || "chambers",
      narrativeRole: stripUrlsForCsp(sc.narrativeRole || ""),
      shortLabel: stripUrlsForCsp(sc.shortLabel || `Scene ${idx + 1}`),
      narration,
      mustShowExact: dedupeStrings(sc.mustShowExact || []),
      beatStarts,
      beatTargets,
      beatCues,
      s: Number(start.toFixed(3)),
      e: Number(end.toFixed(3)),
      durationSec: Number(dur.toFixed(3)),
    };
  });

  const totalDurationSec = Number(
    normalizedScenes.reduce((acc, sc) => Math.max(acc, sc.e), 0).toFixed(3)
  );

  const slides = [];
  if (showCover) {
    slides.push({
      kind: "cover",
      slideIdx: 0,
      sceneIdx: -1,
      shortLabel: "Cover",
      title: cleanTitle,
      domain: cleanDomain,
      hookLine: cleanHook,
      keyMetric: cleanMetric,
      themeName: stripUrlsForCsp(themeName || themeId),
      vibe,
      durationSec: totalDurationSec,
      sceneCount: normalizedScenes.length,
    });
  }
  for (let i = 0; i < normalizedScenes.length; i++) {
    const sc = normalizedScenes[i];
    slides.push({
      kind: "scene",
      slideIdx: slides.length,
      sceneIdx: i,
      id: sc.id,
      shortLabel: sc.shortLabel,
      layout: sc.layout,
      narrativeRole: sc.narrativeRole,
      durationSec: sc.durationSec,
      beatCount: sc.beatStarts.length,
    });
  }
  if (showClosingSlide) {
    slides.push({
      kind: "closing",
      slideIdx: slides.length,
      sceneIdx: -1,
      shortLabel: slidesTailSpec.closingEyebrow || "Closing",
      presetId: slidesTailSpec.id,
      presetName: slidesTailSpec.name,
      eyebrow: slidesTailSpec.closingEyebrow || "Takeaway",
      title: cleanClosing || cleanTitle,
      subtitle: cleanHook || `${normalizedScenes.length} chapters · ${fmtClock(totalDurationSec)}`,
      durationSec: 0,
    });
  }

  const { pool: assetPool, map: assetMap } = packAssetPool(assets);
  const cleanChunks = (mergedChunks || []).map((ch) => ({
    scIdx: ch.scIdx,
    s: Number(ch.s) || 0,
    e: Number(ch.e) || 0,
    dispEnd: Number(ch.dispEnd ?? ch.e) || 0,
    words: (ch.words || []).map(([w, ws, we]) => [
      stripUrlsForCsp(w),
      Number(ws) || 0,
      Number(we) || 0,
    ]),
  }));

  // Clean wordMaps of any unexpected non-primitive values
  const cleanWordMaps = (wordMaps || []).map((wm) => (wm && typeof wm === "object" ? wm : {}));

  const payload = {
    mountId: mid,
    title: cleanTitle,
    domain: cleanDomain,
    themeId: stripUrlsForCsp(themeId),
    themeName: stripUrlsForCsp(themeName),
    themeBackdrop: themeBackdrop || "#f5edd9",
    captionTheme: capTheme,
    sfxProfile: effSfxProfile,
    themeAccent: themeAccent || "#0f766e",
    themeAlert: themeAlert || "#fb5a6a",
    themeWin: themeWin || "#2dd4bf",
    vibe,
    defaultViewport: initVp,
    audioSrc: cleanAudioSrc,
    coverDataUri: cleanCoverUri,
    hookLine: cleanHook,
    keyMetric: cleanMetric,
    closingPayoff: cleanClosing,
    slidesHead: slidesHeadSpec.id,
    slidesTail: slidesTailSpec.id,
    includeCover: showCover,
    appendClosingSlide: showClosingSlide,
    totalDurationSec,
    assetPool,
    assetMap,
    slides,
    scenes: normalizedScenes,
    chunks: cleanChunks,
    wordMaps: cleanWordMaps,
  };

  // Strict Pharos Swiss-editorial CSS hygiene:
  // - ONLY neutral white/slate/charcoal tokens + var(--accent/--bg/--ink/--mute/--rule/--tint)
  // - Every border-radius is 0, 2px, 3px, or 50% (ONLY circular laser dot)
  // - ZERO border-left >= 3px, ZERO text-transform: uppercase, ZERO transition: all
  // - Dynamic world colors are bound via CSS custom properties in JS!
  const css = `
.${mid}-deck {
  --dk-bg: var(--bg, #ffffff);
  --dk-surface: var(--tint, #f8fafc);
  --dk-mat: var(--tint, #f1f5f9);
  --dk-ink: var(--ink, #0f172a);
  --dk-mute: var(--mute, #475569);
  --dk-rule: var(--rule, #e2e8f0);
  --dk-rule-strong: var(--rule-strong, #cbd5e1);
  --dk-accent: var(--accent, #0f766e);
  --dk-stage-bg: var(--bg, #f8fafc);
  --dk-cap-border: rgba(248, 250, 252, 0.28);
  --dk-cap-hi: #ffffff;
  --dk-cap-alert: var(--accent, #0f766e);
  --dk-cap-win: var(--accent, #0f766e);
  --dk-prog-color: var(--accent, #0f766e);
  --dk-laser: var(--accent, #0f766e);
  --dk-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  margin: 14px 0 18px;
  border: 1px solid var(--dk-rule-strong);
  border-radius: 3px;
  background: var(--dk-bg);
  color: var(--dk-ink);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  overflow: hidden;
  outline: none;
  box-sizing: border-box;
}
.${mid}-deck *, .${mid}-deck *::before, .${mid}-deck *::after { box-sizing: border-box; }
html.dark .${mid}-deck {
  --dk-bg: #0f172a;
  --dk-mat: #0b1120;
  --dk-surface: #1e293b;
  --dk-ink: #f8fafc;
  --dk-mute: #94a3b8;
  --dk-rule: #1e293b;
  --dk-rule-strong: #334155;
}
.${mid}-deck:focus { outline: none; }
.${mid}-deck:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: -2px; }
.${mid}-deck.${mid}-standalone {
  margin: 0;
  border: 0;
  border-radius: 0;
  height: 100vh;
  height: 100dvh;
}
.${mid}-deck:fullscreen, .${mid}-deck:-webkit-full-screen {
  width: 100vw;
  height: 100vh;
  margin: 0;
  border: 0;
  border-radius: 0;
}

/* Quiet 42px Single-Row Top Bar */
.${mid}-topbar {
  flex: 0 0 42px;
  height: 42px;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 10px;
  border-bottom: 1px solid var(--dk-rule);
  background: var(--dk-bg);
  z-index: 8;
}
.${mid}-tb-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}
.${mid}-tb-right {
  display: flex;
  align-items: center;
  gap: 3px;
  flex: 0 0 auto;
}
.${mid}-title {
  font-size: 0.84rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dk-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.${mid}-div {
  width: 1px;
  height: 16px;
  background: var(--dk-rule);
  margin: 0 4px;
  flex: 0 0 auto;
}

/* Compact Aspect Ratio Segmented Control */
.${mid}-ratio-seg {
  display: inline-flex;
  align-items: center;
  height: 26px;
  border: 1px solid var(--dk-rule);
  border-radius: 2px;
  background: var(--dk-surface);
  padding: 2px;
  gap: 1px;
}
.${mid}-ratio-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dk-mute);
  height: 20px;
  padding: 0 6px;
  border-radius: 2px;
  font-size: 0.7rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-ratio-btn:active { transform: scale(0.96); }
.${mid}-ratio-btn:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: 1px; }
.${mid}-ratio-btn.active {
  background: var(--dk-bg);
  color: var(--dk-ink);
  border-color: var(--dk-rule-strong);
}

/* Quiet Icon-Only Toolbar & Dock Buttons (30x30) */
.${mid}-ibtn {
  appearance: none;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--dk-mute);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-ibtn:active { transform: scale(0.96); }
.${mid}-ibtn:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: 1px; }
.${mid}-ibtn.active {
  color: var(--dk-accent);
  background: var(--dk-surface);
  border-color: var(--dk-rule);
}
.${mid}-ibtn:disabled { opacity: 0.34; cursor: not-allowed; }
.${mid}-ibtn.hidden { display: none; }
.${mid}-ibtn-sm {
  width: 26px;
  height: 26px;
  opacity: 0.42;
}
.${mid}-ibtn-sm.active {
  color: var(--dk-mute);
  background: transparent;
  border-color: transparent;
  opacity: 0.76;
}

/* Primary Tactile Step Button */
.${mid}-step-btn {
  appearance: none;
  height: 30px;
  padding: 0 11px;
  border: 1px solid var(--dk-accent);
  border-radius: 2px;
  background: var(--dk-accent);
  color: #ffffff;
  font-size: 0.77rem;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: background-color 140ms ease, opacity 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-step-btn:active { transform: scale(0.97); }
.${mid}-step-btn:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: 2px; }
.${mid}-step-btn:disabled { opacity: 0.38; cursor: not-allowed; }

@media (hover: hover) and (pointer: fine) {
  .${mid}-ratio-btn:not(.active):hover { color: var(--dk-ink); background: var(--dk-bg); }
  .${mid}-ibtn:not(:disabled):hover { background: var(--dk-surface); color: var(--dk-ink); }
  .${mid}-ibtn-sm:not(:disabled):hover { opacity: 1; }
  .${mid}-step-btn:not(:disabled):hover { opacity: 0.92; }
  .${mid}-rail-item:hover { background: var(--dk-surface); border-color: var(--dk-rule-strong); }
  .${mid}-edge-nav:not(:disabled):hover { opacity: 0.96; background: var(--dk-surface); }
  .${mid}-cue-row:hover { border-color: var(--dk-rule-strong); background: var(--dk-surface); }
  .${mid}-grid-card:hover { border-color: var(--dk-ink); }
  .${mid}-step-seg:hover .${mid}-step-rail { background: var(--dk-mute); }
  .${mid}-notes-act:hover { color: var(--dk-ink); background: var(--dk-surface); }
}

/* Main Workspace (Collapsible Rail + Stage Area) */
.${mid}-body {
  flex: 1 1 auto;
  min-height: 360px;
  display: flex;
  position: relative;
  overflow: hidden;
  background: var(--dk-mat);
}
.${mid}-standalone .${mid}-body { min-height: 0; }

/* Clean Left Filmstrip Rail (184px, zero animation on toggle) */
.${mid}-rail {
  flex: 0 0 184px;
  width: 184px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--dk-rule);
  background: var(--dk-bg);
  overflow-y: auto;
  padding: 8px;
  gap: 6px;
  z-index: 6;
}
.${mid}-rail.collapsed { display: none; }
.${mid}-rail-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 4px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--dk-mute);
  font-variant-numeric: tabular-nums;
}
.${mid}-rail-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.${mid}-rail-item {
  width: 100%;
  text-align: left;
  appearance: none;
  border: 1px solid var(--dk-rule);
  background: transparent;
  color: var(--dk-ink);
  border-radius: 2px;
  padding: 7px 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: background-color 140ms ease, border-color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-rail-item:active { transform: scale(0.98); }
.${mid}-rail-item:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: 1px; }
.${mid}-rail-item.active {
  border-color: var(--dk-accent);
  background: var(--dk-surface);
}
.${mid}-rail-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.69rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
}
.${mid}-rail-num { font-weight: 700; color: var(--dk-mute); }
.${mid}-rail-item.active .${mid}-rail-num { color: var(--dk-accent); }
.${mid}-rail-thumb {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 2px;
  overflow: hidden;
  border: 1px solid var(--dk-rule);
  background: var(--dk-stage-bg);
  display: flex;
  align-items: center;
  justify-content: center;
}
.${mid}-rail-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.${mid}-rail-title {
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--dk-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Central Slide Stage Area */
.${mid}-stage-col {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  position: relative;
}
.${mid}-stage-area {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 42px;
  position: relative;
  overflow: hidden;
}
.${mid}-standalone .${mid}-stage-area { min-height: 0; }

.${mid}-edge-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 7;
  width: 28px;
  height: 44px;
  border-radius: 2px;
  border: 1px solid var(--dk-rule);
  background: var(--dk-bg);
  color: var(--dk-ink);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.45;
  transition: opacity 140ms ease, background-color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-edge-nav:active:not(:disabled) { transform: translateY(-50%) scale(0.95); }
.${mid}-edge-nav:disabled { opacity: 0.14; cursor: default; }
.${mid}-edge-prev { left: 8px; }
.${mid}-edge-next { right: 8px; }

.${mid}-frame {
  position: relative;
  margin: 0 auto;
  border: 1px solid var(--dk-rule-strong);
  border-radius: 2px;
  overflow: hidden;
  background: var(--dk-stage-bg);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
  flex: 0 0 auto;
  user-select: none;
}
.${mid}-frame.${mid}-can-advance { cursor: pointer; }
.${mid}-frame.${mid}-laser-on { cursor: none; }
.${mid}-stage-inner {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transition: opacity 160ms ease;
}
.${mid}-stage-inner.hidden { display: none; }

/* Cover Slide Layer */
.${mid}-cover {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: var(--dk-stage-bg);
  color: var(--dk-ink);
  overflow: hidden;
}
.${mid}-cover.hidden { display: none; }
.${mid}-cover-img-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0f172a;
}
.${mid}-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.${mid}-frame.tablet .${mid}-cover-img,
.${mid}-frame.mobile .${mid}-cover-img {
  object-fit: contain;
}

/* Typographic Cover Fallback (when thumbnail_16x9.jpg absent) */
.${mid}-cover-typo {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 7% 7.5%;
  background: var(--dk-stage-bg);
  color: #0f172a;
}
.${mid}-cover-kicker {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--dk-accent);
}
.${mid}-cover-h1 {
  margin: 10px 0 10px;
  font-size: clamp(1.35rem, 3.2vw, 2.5rem);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: #0f172a;
}
.${mid}-cover-hook {
  margin: 0;
  max-width: 62ch;
  font-size: clamp(0.86rem, 1.45vw, 1.06rem);
  line-height: 1.45;
  color: #334155;
}
.${mid}-cover-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid rgba(15, 23, 42, 0.14);
}
.${mid}-cover-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.78rem;
  font-weight: 500;
  color: #475569;
  font-variant-numeric: tabular-nums;
}
.${mid}-cover-metric {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.84rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 2px;
  background: rgba(15, 23, 42, 0.07);
  color: #0f172a;
}

/* Progress Rail + Captions + Laser Pointer */
.${mid}-prog-track {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 3px;
  z-index: 6;
  background: rgba(15, 23, 42, 0.18);
  pointer-events: none;
}
.${mid}-prog-bar {
  height: 100%;
  width: 100%;
  background: var(--dk-prog-color);
  transform-origin: left center;
  transform: scaleX(0);
}
.${mid}-sub {
  position: absolute;
  left: 4%;
  right: 4%;
  bottom: 10px;
  z-index: 6;
  display: flex;
  justify-content: center;
  pointer-events: none;
  transition: opacity 100ms linear;
}
.${mid}-pill {
  background: rgba(15, 23, 42, 0.92);
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 3px;
  padding: 5px 11px;
  font-size: 0.84rem;
  font-weight: 600;
  text-align: center;
}
.${mid}-kcap {
  background: rgba(15, 23, 42, 0.92);
  color: #f8fafc;
  border: 1.5px solid var(--dk-cap-border);
  border-radius: 3px;
  padding: 6px 14px;
  font-size: 0.94rem;
  font-weight: 800;
  letter-spacing: 0.01em;
  text-align: center;
  line-height: 1.24;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.34);
}
.${mid}-kcap.ct-pop_zine {
  background: #141413;
  color: #faf8f5;
  border-width: 2.5px;
  border-radius: 0;
  box-shadow: 3px 3px 0 #141413;
  font-weight: 900;
}
.${mid}-kcap.ct-arcade_hud {
  background: #0b1120;
  color: #e2e8f0;
  border-width: 2px;
  border-radius: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.88rem;
}
.${mid}-kcap.ct-sketch_doodle {
  background: #1e293b;
  color: #f8fafc;
  border-width: 2px;
  border-radius: 3px;
  font-weight: 700;
}
.${mid}-kcap.ct-editorial_collage {
  background: #1c1917;
  color: #faf8f5;
  border-width: 1px;
  border-radius: 2px;
  font-weight: 700;
}
.${mid}-w {
  opacity: 0.64;
  margin: 0 2px;
  display: inline-block;
  transition: transform 90ms ease, color 90ms ease;
}
.${mid}-w.past { opacity: 0.92; }
.${mid}-w.now { opacity: 1; color: var(--dk-cap-hi); text-decoration: underline; }
.${mid}-kcap .${mid}-w { opacity: 0.68; margin: 0 2.5px; text-decoration: none; }
.${mid}-kcap .${mid}-w.past { opacity: 0.94; }
.${mid}-kcap .${mid}-w.now { opacity: 1; color: var(--dk-cap-hi); transform: scale(1.08); text-decoration: none; }
.${mid}-kcap .${mid}-w.now.pwr { color: var(--dk-cap-hi); transform: scale(1.13); }
.${mid}-kcap .${mid}-w.now.alert { color: var(--dk-cap-alert); transform: scale(1.14); }
.${mid}-kcap .${mid}-w.now.win { color: var(--dk-cap-win); transform: scale(1.13); }

.${mid}-laser-dot {
  position: absolute;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  margin-top: -7px;
  border-radius: 50%;
  background: var(--dk-laser);
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.45), 0 0 14px 4px var(--dk-laser);
  pointer-events: none;
  z-index: 12;
  display: none;
}
.${mid}-laser-dot.visible { display: block; }

/* Speaker Notes Drawer (instant keyboard toggle, zero animation) */
.${mid}-notes {
  flex: 0 0 auto;
  border-top: 1px solid var(--dk-rule);
  background: var(--dk-bg);
  max-height: 210px;
  display: flex;
  flex-direction: column;
  z-index: 7;
}
.${mid}-notes.hidden { display: none; }
.${mid}-notes-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dk-rule);
  background: var(--dk-surface);
  font-size: 0.76rem;
}
.${mid}-notes-title {
  font-weight: 600;
  color: var(--dk-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.${mid}-notes-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
.${mid}-notes-clock {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.74rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
}
.${mid}-notes-act {
  appearance: none;
  border: 1px solid var(--dk-rule);
  border-radius: 2px;
  background: transparent;
  color: var(--dk-mute);
  padding: 2px 7px;
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-notes-act:active { transform: scale(0.96); }
.${mid}-notes-body {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(190px, 1fr);
  gap: 12px;
  padding: 10px 12px;
  overflow-y: auto;
}
.${mid}-notes-script {
  margin: 0 0 8px;
  font-size: 0.81rem;
  line-height: 1.48;
  color: var(--dk-ink);
}
.${mid}-cues {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.${mid}-cue-row {
  text-align: left;
  appearance: none;
  border: 1px solid var(--dk-rule);
  background: transparent;
  color: var(--dk-ink);
  border-radius: 2px;
  padding: 5px 8px;
  font-size: 0.74rem;
  line-height: 1.35;
  cursor: pointer;
  display: flex;
  align-items: baseline;
  gap: 8px;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.${mid}-cue-row.active {
  border-color: var(--dk-accent);
  background: var(--dk-surface);
}
.${mid}-cue-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.69rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
  flex: 0 0 auto;
}
.${mid}-notes-subhdr {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--dk-mute);
  margin: 0 0 6px;
}
.${mid}-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.${mid}-chip {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 2px;
  border: 1px solid var(--dk-rule);
  background: var(--dk-surface);
  color: var(--dk-ink);
}

/* Clean 44px 3-Zone Bottom Presenter Dock */
.${mid}-botbar {
  flex: 0 0 44px;
  height: 44px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 0 10px;
  border-top: 1px solid var(--dk-rule);
  background: var(--dk-bg);
  z-index: 8;
}
.${mid}-dock-left {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.${mid}-dock-center {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 0;
}
.${mid}-step-track {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex: 0 1 auto;
  max-width: 240px;
  min-width: 0;
}
.${mid}-step-track.hidden { display: none; }
.${mid}-step-seg {
  appearance: none;
  flex: 0 1 36px;
  width: 34px;
  max-width: 44px;
  min-width: 12px;
  height: 22px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.${mid}-step-seg:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: 1px; border-radius: 2px; }
.${mid}-step-rail {
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: var(--dk-rule-strong);
  overflow: hidden;
  display: block;
  transition: background-color 140ms ease;
}
.${mid}-step-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 2px;
  background: var(--dk-accent);
  transform-origin: left center;
  transform: scaleX(0);
}
.${mid}-status {
  font-size: 0.74rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
  white-space: nowrap;
}
.${mid}-dock-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-content: flex-end;
}
.${mid}-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
  white-space: nowrap;
}

/* Slide Grid Overview Modal (instant keyboard toggle, zero animation) */
.${mid}-grid-modal {
  position: absolute;
  inset: 0;
  z-index: 20;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}
.${mid}-grid-modal.hidden { display: none; }
.${mid}-grid-panel {
  width: 100%;
  max-width: 920px;
  max-height: 88%;
  display: flex;
  flex-direction: column;
  border-radius: 3px;
  border: 1px solid var(--dk-rule-strong);
  background: var(--dk-bg);
  color: var(--dk-ink);
  box-shadow: 0 20px 48px rgba(15, 23, 42, 0.34);
  overflow: hidden;
}
.${mid}-grid-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--dk-rule);
  background: var(--dk-surface);
}
.${mid}-grid-title {
  font-size: 0.84rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.${mid}-grid-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
  padding: 12px;
  overflow-y: auto;
}
.${mid}-grid-card {
  text-align: left;
  appearance: none;
  border: 1px solid var(--dk-rule);
  border-radius: 2px;
  background: var(--dk-bg);
  color: var(--dk-ink);
  padding: 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 140ms ease, background-color 140ms ease, transform 120ms var(--dk-ease-out);
}
.${mid}-grid-card:active { transform: scale(0.98); }
.${mid}-grid-card.active {
  border-color: var(--dk-accent);
  box-shadow: 0 0 0 1px var(--dk-accent);
  background: var(--dk-surface);
}
.${mid}-grid-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.7rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dk-mute);
}
.${mid}-grid-card-title { font-size: 0.82rem; font-weight: 600; line-height: 1.3; color: var(--dk-ink); }
.${mid}-grid-card-excerpt {
  font-size: 0.73rem;
  line-height: 1.38;
  color: var(--dk-mute);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 860px) {
  .${mid}-rail {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    box-shadow: 8px 0 24px rgba(15, 23, 42, 0.22);
  }
  .${mid}-stage-area { padding: 8px 8px; }
  .${mid}-edge-nav { display: none; }
  .${mid}-notes-body { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .${mid}-title { display: none; }
  .${mid}-status { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .${mid}-deck button, .${mid}-stage-inner, .${mid}-w { transition: none; }
}
`.trim();

  const cleanChapterLabel = (lbl) => String(lbl || "").replace(/^\s*\d+\s*[·.:-]\s*/, "").trim();
  const chapterListMarkup =
    slidesHeadSpec.id === "chapter_index"
      ? `<div style="margin-top:16px;display:grid;gap:6px;font-size:0.9rem;opacity:0.92;">${normalizedScenes
          .map((sc, i) => `<div><strong>${String(i + 1).padStart(2, "0")}</strong> &middot; ${escHtml(cleanChapterLabel(sc.shortLabel))}</div>`)
          .join("")}</div>`
      : "";
  const coverMarkup = showCover
    ? cleanCoverUri && slidesHeadSpec.id !== "chapter_index" && slidesHeadSpec.id !== "question_tension"
      ? `
      <div class="${mid}-cover-img-wrap">
        <img id="${mid}_coverImg" class="${mid}-cover-img" src="${escHtml(cleanCoverUri)}" alt="${escHtml(cleanTitle)} cover" />
      </div>`
      : `
      <div class="${mid}-cover-typo">
        <div>
          ${cleanDomain ? `<div class="${mid}-cover-kicker">${escHtml(cleanDomain)}${slidesHeadSpec.id === "chapter_index" ? " &middot; Agenda" : ""}</div>` : ""}
          <h2 class="${mid}-cover-h1">${escHtml(cleanTitle)}</h2>
          ${cleanHook ? `<p class="${mid}-cover-hook">${escHtml(cleanHook)}</p>` : ""}
          ${chapterListMarkup}
        </div>
        <div class="${mid}-cover-foot">
          <div class="${mid}-cover-meta">
            ${cleanMetric ? `<span class="${mid}-cover-metric">${escHtml(cleanMetric)}</span>` : ""}
            <span>${normalizedScenes.length} slides &middot; ${escHtml(fmtClock(totalDurationSec))}</span>
          </div>
        </div>
      </div>`
    : "";
  const closingMarkup = showClosingSlide
    ? `
      <div class="${mid}-cover-typo">
        <div>
          <div class="${mid}-cover-kicker">${escHtml(slidesTailSpec.closingEyebrow || slidesTailSpec.name)}</div>
          <h2 class="${mid}-cover-h1">${escHtml(cleanClosing || cleanTitle)}</h2>
          ${slidesTailSpec.id === "summary_loop"
            ? `<div style="margin-top:14px;display:grid;gap:6px;font-size:0.88rem;opacity:0.9;">${normalizedScenes
                .map((sc, i) => `<div><strong>${String(i + 1).padStart(2, "0")}</strong> &middot; ${escHtml(sc.shortLabel)}</div>`)
                .join("")}</div>`
            : `<p class="${mid}-cover-hook">${escHtml(slidesTailSpec.id === "qa_horizon" ? "Open for discussion and questions." : (cleanHook || cleanTitle))}</p>`}
        </div>
        <div class="${mid}-cover-foot">
          <div class="${mid}-cover-meta">
            <span>${escHtml(cleanTitle)} &middot; ${normalizedScenes.length} scenes</span>
          </div>
        </div>
      </div>`
    : "";

  const markup = `
<div class="${mid}-deck" id="${mid}_wrap" data-imp-slides-head="${escHtml(slidesHeadSpec.id)}" data-imp-slides-tail="${escHtml(slidesTailSpec.id)}" tabindex="0" role="region" aria-label="${escHtml(cleanTitle)} interactive slide deck">
  <div class="${mid}-topbar">
    <div class="${mid}-tb-left">
      <button type="button" class="${mid}-ibtn" id="${mid}_railBtn" title="Slides sidebar (S)" aria-label="Toggle slides sidebar">${deckIcon("sidebar")}</button>
      <span class="${mid}-title" title="${escHtml(cleanTitle)}">${escHtml(cleanTitle)}</span>
    </div>

    <div class="${mid}-tb-right">
      <div class="${mid}-ratio-seg" role="group" aria-label="Aspect ratio">
        <button type="button" class="${mid}-ratio-btn${initVp === "desktop" ? " active" : ""}" data-${mid}-vp="desktop" title="Desktop 16:9">16:9</button>
        <button type="button" class="${mid}-ratio-btn${initVp === "tablet" ? " active" : ""}" data-${mid}-vp="tablet" title="Tablet 4:3">4:3</button>
        <button type="button" class="${mid}-ratio-btn${initVp === "mobile" ? " active" : ""}" data-${mid}-vp="mobile" title="Mobile 9:16">9:16</button>
      </div>
      <span class="${mid}-div" aria-hidden="true"></span>
      <button type="button" class="${mid}-ibtn" id="${mid}_voiceBtn"${cleanAudioSrc ? "" : " disabled"} title="${cleanAudioSrc ? "Narration voice (V)" : "No narration audio"}" aria-label="Toggle narration voice">${deckIcon("voiceOff")}</button>
      <button type="button" class="${mid}-ibtn${cleanAudioSrc ? "" : " hidden"}" id="${mid}_ccBtn" title="Captions (C)" aria-label="Toggle captions">${deckIcon("captions")}</button>
      <button type="button" class="${mid}-ibtn" id="${mid}_laserBtn" title="Laser pointer (L)" aria-label="Toggle laser pointer">${deckIcon("laser")}</button>
      <button type="button" class="${mid}-ibtn" id="${mid}_gridBtn" title="Slide overview (G)" aria-label="Slide overview">${deckIcon("grid")}</button>
      <button type="button" class="${mid}-ibtn" id="${mid}_notesBtn" title="Speaker notes (N)" aria-label="Toggle speaker notes">${deckIcon("notes")}</button>
      <button type="button" class="${mid}-ibtn" id="${mid}_fsBtn" title="Fullscreen (F)" aria-label="Toggle fullscreen">${deckIcon("fullscreen")}</button>
    </div>
  </div>

  <div class="${mid}-body">
    <aside class="${mid}-rail collapsed" id="${mid}_rail" aria-label="Slide filmstrip">
      <div class="${mid}-rail-hdr">
        <span>Slides</span>
        <span>${slides.length} &middot; ${escHtml(fmtClock(totalDurationSec))}</span>
      </div>
      <div class="${mid}-rail-list" id="${mid}_railList"></div>
    </aside>

    <div class="${mid}-stage-col">
      <div class="${mid}-stage-area" id="${mid}_stageArea">
        <button type="button" class="${mid}-edge-nav ${mid}-edge-prev" id="${mid}_edgePrev" title="Previous motion (Left Arrow)" aria-label="Previous motion">${deckIcon("prev")}</button>
        <div class="${mid}-frame ${initVp}" id="${mid}_frame">
          <div class="${mid}-prog-track" id="${mid}_progTrack"><div class="${mid}-prog-bar" id="${mid}_progBar"></div></div>
          <div class="${mid}-cover${showCover ? "" : " hidden"}" id="${mid}_cover">${coverMarkup}</div>
          <div class="${mid}-cover hidden" id="${mid}_closing">${closingMarkup}</div>
          <div class="${mid}-stage-inner${showCover ? " hidden" : ""}" id="${mid}_stage"></div>
          <div class="${mid}-sub" id="${mid}_sub"></div>
          <div class="${mid}-laser-dot" id="${mid}_laser" aria-hidden="true"></div>
        </div>
        <button type="button" class="${mid}-edge-nav ${mid}-edge-next" id="${mid}_edgeNext" title="Next motion (Right Arrow)" aria-label="Next motion">${deckIcon("next")}</button>
      </div>

      <section class="${mid}-notes hidden" id="${mid}_notes" aria-label="Speaker notes">
        <div class="${mid}-notes-hdr">
          <div class="${mid}-notes-title" id="${mid}_notesTitle">Speaker notes</div>
          <div class="${mid}-notes-right">
            <span class="${mid}-notes-clock" id="${mid}_notesClock" title="Presenter elapsed time">00:00</span>
            <button type="button" class="${mid}-notes-act" id="${mid}_timerToggle">Pause</button>
            <button type="button" class="${mid}-notes-act" id="${mid}_timerReset">Reset</button>
            <button type="button" class="${mid}-ibtn ${mid}-ibtn-sm" id="${mid}_notesClose" title="Close notes (N)" aria-label="Close speaker notes">${deckIcon("close")}</button>
          </div>
        </div>
        <div class="${mid}-notes-body">
          <div>
            <div class="${mid}-notes-subhdr">Script &amp; motion cues</div>
            <p class="${mid}-notes-script" id="${mid}_notesScript"></p>
            <div class="${mid}-cues" id="${mid}_notesCues"></div>
          </div>
          <div>
            <div class="${mid}-notes-subhdr">Key metrics</div>
            <div class="${mid}-chips" id="${mid}_notesChips"></div>
          </div>
        </div>
      </section>
    </div>
  </div>

  <div class="${mid}-botbar">
    <div class="${mid}-dock-left">
      <button type="button" class="${mid}-ibtn" id="${mid}_prevBtn" title="Previous motion (Left Arrow)" aria-label="Previous motion">${deckIcon("prev")}</button>
      <button type="button" class="${mid}-ibtn" id="${mid}_playBtn" title="Play / Pause auto-advance (P)" aria-label="Play or pause auto-advance">${deckIcon("play")}</button>
      <button type="button" class="${mid}-step-btn" id="${mid}_nextBtn" title="Next motion (Space / Right Arrow)">${deckIcon("nextStep")}<span id="${mid}_nextLbl">Next</span></button>
      <button type="button" class="${mid}-ibtn" id="${mid}_replayBtn" title="Replay current motion (R)" aria-label="Replay current motion">${deckIcon("replay")}</button>
    </div>

    <div class="${mid}-dock-center">
      <div class="${mid}-step-track hidden" id="${mid}_stepTrack" role="group" aria-label="Motion steps"></div>
      <span class="${mid}-status" id="${mid}_status">1 / ${Math.max(1, slides.length)} &middot; Cover</span>
    </div>

    <div class="${mid}-dock-right">
      <span class="${mid}-time" id="${mid}_time">${escHtml(fmtClock(totalDurationSec))}</span>
      <button type="button" class="${mid}-ibtn ${mid}-ibtn-sm active" id="${mid}_sfxBtn" title="Sound effects: On (M)" aria-label="Toggle sound effects">${deckIcon("sfxOn")}</button>
    </div>
  </div>

  <div class="${mid}-grid-modal hidden" id="${mid}_gridModal" role="dialog" aria-modal="true" aria-label="Slide grid overview">
    <div class="${mid}-grid-panel">
      <div class="${mid}-grid-hdr">
        <div class="${mid}-grid-title">${escHtml(cleanTitle)} &middot; ${slides.length} slides (${escHtml(fmtClock(totalDurationSec))})</div>
        <button type="button" class="${mid}-ibtn" id="${mid}_gridClose" title="Close overview (Esc)" aria-label="Close slide overview">${deckIcon("close")}</button>
      </div>
      <div class="${mid}-grid-cards" id="${mid}_gridCards"></div>
    </div>
  </div>

  <audio id="${mid}_audio" preload="metadata"></audio>
</div>
<svg id="${mid}_nsSeed" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
`.trim();

  const runtimeIcons = {
    play: deckIcon("play"),
    pause: deckIcon("pause"),
    voiceOn: deckIcon("voiceOn"),
    voiceOff: deckIcon("voiceOff"),
    sfxOn: deckIcon("sfxOn"),
    sfxOff: deckIcon("sfxOff"),
  };

  const script = `
(function () {
  const DATA = ${safeJson(payload)};
  const ICONS = ${safeJson(runtimeIcons)};
  const SVG_NS = document.getElementById("${mid}_nsSeed").namespaceURI;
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

  const RESOLVED_ASSETS = {};
  for (const [k, v] of Object.entries(DATA.assetMap || {})) {
    RESOLVED_ASSETS[k] = typeof v === "number" ? DATA.assetPool[v] : v;
  }

  ${MOTION_KIT_BROWSER_SOURCE}
  ${heroCodeBlock}
  const HERO_REGISTRY = ${heroRegistryLiteral};
  const api = createImpulseApi(SVG_NS, RESOLVED_ASSETS, null, HERO_REGISTRY);
  const sfx = createImpulseSfx(DATA.vibe || "editorial", DATA.sfxProfile || null);
  ${(sceneCodes || []).join("\n\n")}
  const MOUNTERS = [${(fnNames || []).join(", ")}];

  const wrapEl = document.getElementById("${mid}_wrap");
  const railEl = document.getElementById("${mid}_rail");
  const railListEl = document.getElementById("${mid}_railList");
  const railBtn = document.getElementById("${mid}_railBtn");
  const stageAreaEl = document.getElementById("${mid}_stageArea");
  const frameEl = document.getElementById("${mid}_frame");
  const progTrackEl = document.getElementById("${mid}_progTrack");
  const progBarEl = document.getElementById("${mid}_progBar");
  const coverEl = document.getElementById("${mid}_cover");
  const closingEl = document.getElementById("${mid}_closing");
  const stageEl = document.getElementById("${mid}_stage");
  const subEl = document.getElementById("${mid}_sub");
  const laserEl = document.getElementById("${mid}_laser");
  const audioEl = document.getElementById("${mid}_audio");

  const prevBtn = document.getElementById("${mid}_prevBtn");
  const playBtn = document.getElementById("${mid}_playBtn");
  const nextBtn = document.getElementById("${mid}_nextBtn");
  const nextLblEl = document.getElementById("${mid}_nextLbl");
  const edgePrev = document.getElementById("${mid}_edgePrev");
  const edgeNext = document.getElementById("${mid}_edgeNext");
  const replayBtn = document.getElementById("${mid}_replayBtn");
  const stepTrackEl = document.getElementById("${mid}_stepTrack");
  const statusEl = document.getElementById("${mid}_status");
  const timeEl = document.getElementById("${mid}_time");

  const voiceBtn = document.getElementById("${mid}_voiceBtn");
  const sfxBtn = document.getElementById("${mid}_sfxBtn");
  const laserBtn = document.getElementById("${mid}_laserBtn");
  const gridBtn = document.getElementById("${mid}_gridBtn");
  const notesBtn = document.getElementById("${mid}_notesBtn");
  const fsBtn = document.getElementById("${mid}_fsBtn");
  const ccBtn = document.getElementById("${mid}_ccBtn");

  const notesEl = document.getElementById("${mid}_notes");
  const notesTitleEl = document.getElementById("${mid}_notesTitle");
  const notesScriptEl = document.getElementById("${mid}_notesScript");
  const notesCuesEl = document.getElementById("${mid}_notesCues");
  const notesChipsEl = document.getElementById("${mid}_notesChips");
  const notesClockEl = document.getElementById("${mid}_notesClock");
  const notesCloseBtn = document.getElementById("${mid}_notesClose");
  const timerToggleBtn = document.getElementById("${mid}_timerToggle");
  const timerResetBtn = document.getElementById("${mid}_timerReset");

  const gridModalEl = document.getElementById("${mid}_gridModal");
  const gridCardsEl = document.getElementById("${mid}_gridCards");
  const gridCloseBtn = document.getElementById("${mid}_gridClose");

  // Bind world-specific theme colors via runtime CSS custom properties (keeps static CSS CSP-clean!)
  const capAccent = DATA.captionTheme === "arcade_hud" ? "#2dd4bf" : DATA.captionTheme === "sketch_doodle" ? "#fde047" : "#facc15";
  const capBorder = DATA.captionTheme === "arcade_hud" ? "#38bdf8" : DATA.captionTheme === "pop_zine" ? "#141413" : DATA.captionTheme === "sketch_doodle" ? "#1e293b" : "rgba(250, 248, 245, 0.28)";
  wrapEl.style.setProperty("--dk-stage-bg", DATA.themeBackdrop || "#f8fafc");
  wrapEl.style.setProperty("--dk-cap-border", capBorder);
  wrapEl.style.setProperty("--dk-cap-hi", capAccent);
  wrapEl.style.setProperty("--dk-cap-alert", DATA.themeAlert || "#fb5a6a");
  wrapEl.style.setProperty("--dk-cap-win", DATA.themeWin || "#2dd4bf");
  wrapEl.style.setProperty("--dk-prog-color", DATA.themeAccent || "#0f766e");
  wrapEl.style.setProperty("--dk-laser", "#ef4444");

  if (DATA.audioSrc) {
    audioEl.src = DATA.audioSrc;
  }

  // Default mode = "beat" (Keynote-style manual motion stepping); rail starts collapsed so slide owns >90% of viewport
  const st = {
    slideIdx: 0,
    mountedSceneIdx: -1,
    ctrl: { update() {} },
    mode: "beat",
    vp: IMP_VIEWPORTS[DATA.defaultViewport] ? DATA.defaultViewport : "desktop",
    localT: 0,
    playingTimeline: false,
    playUntilT: null,
    stepRate: 1.0,
    beatStepIdx: 0,
    voiceOn: false,
    ccOn: false,
    sfxOn: true,
    railOpen: false,
    notesOpen: false,
    gridOpen: false,
    laserOn: false,
    ambientClock: 1.0,
    lastRafMs: 0,
    lastActiveBeat: -1,
    lastPwrKey: "",
    lastRenderedSec: -1,
    lastStatusTxt: "",
    lastTimeTxt: "",
    timerRunning: true,
    timerAnchorMs: Date.now(),
    timerAccumMs: 0,
    interacted: false,
  };

  function fmtMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  function fmtShort(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function activeSlide() {
    return DATA.slides[st.slideIdx] || DATA.slides[0];
  }

  function activeScene() {
    const sl = activeSlide();
    if (!sl || sl.kind !== "scene") return null;
    return DATA.scenes[sl.sceneIdx] || null;
  }

  function beatIndexForTime(sc, tSec) {
    if (!sc || !sc.beatStarts || sc.beatStarts.length === 0) return 0;
    let bIdx = 0;
    for (let i = sc.beatStarts.length - 1; i >= 0; i--) {
      if (tSec >= sc.beatStarts[i] - 0.05) { bIdx = i; break; }
    }
    return bIdx;
  }

  function fitStageFrame() {
    const vpSpec = IMP_VIEWPORTS[st.vp] || IMP_VIEWPORTS.desktop;
    const ratio = vpSpec.w / vpSpec.h;
    const isFull = wrapEl.classList.contains("${mid}-standalone") || document.fullscreenElement === wrapEl;
    if (isFull && stageAreaEl) {
      const padX = window.innerWidth < 860 ? 16 : 84;
      const padY = 18;
      const availW = Math.max(220, stageAreaEl.clientWidth - padX);
      const availH = Math.max(180, stageAreaEl.clientHeight - padY);
      let fw = availW;
      let fh = fw / ratio;
      if (fh > availH) {
        fh = availH;
        fw = fh * ratio;
      }
      frameEl.style.width = Math.floor(fw) + "px";
      frameEl.style.height = Math.floor(fh) + "px";
    } else {
      const baseW = (stageAreaEl ? stageAreaEl.clientWidth : wrapEl.clientWidth) || 880;
      const padX = window.innerWidth < 860 ? 16 : 80;
      const availW = Math.max(220, baseW - padX);
      const maxH = st.vp === "mobile" ? 580 : 560;
      const maxW = st.vp === "mobile" ? Math.min(340, availW) : st.vp === "tablet" ? Math.min(680, availW) : availW;
      let fw = maxW;
      let fh = fw / ratio;
      if (fh > maxH) {
        fh = maxH;
        fw = fh * ratio;
      }
      frameEl.style.width = Math.floor(fw) + "px";
      frameEl.style.height = Math.floor(fh) + "px";
    }
    frameEl.classList.remove("desktop", "tablet", "mobile");
    frameEl.classList.add(st.vp);
    frameEl.classList.toggle("${mid}-laser-on", st.laserOn);
  }

  function pauseAudio() {
    if (!DATA.audioSrc) return;
    try { audioEl.pause(); } catch {}
  }

  function startAudioAtScene(sc, localSec) {
    if (!DATA.audioSrc || !st.voiceOn || !sc) return;
    const targetGlobal = api.clamp(sc.s + localSec, sc.s, Math.max(sc.s, sc.e - 0.04));
    try {
      audioEl.currentTime = targetGlobal;
      const p = audioEl.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {}
  }

  function renderCaptions(sc, localT) {
    if (!sc || !st.ccOn) {
      subEl.style.opacity = "0";
      subEl.innerHTML = "";
      return;
    }
    const c = sc.s + localT;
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
      return;
    }
    if (IS_KINETIC) {
      const cls = "${mid}-kcap ct-" + (DATA.captionTheme || "precision");
      const activeWord = sub.words[sub.active]?.[0] || "";
      const pwrCls = classifyPowerWord(activeWord);
      const pwrKey = sub.chunkIdx + ":" + sub.active;
      if (pwrCls && st.lastPwrKey !== pwrKey && st.voiceOn && !audioEl.paused) {
        st.lastPwrKey = pwrKey;
        sfx.pop();
      }
      subEl.innerHTML = '<div class="' + cls + '">' + sub.words.map((w, i) => {
        const isNow = i === sub.active;
        const pwr = isNow ? classifyPowerWord(w[0]) : "";
        return '<span class="${mid}-w' + (isNow ? " now" + pwr : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>";
      }).join(" ") + "</div>";
    } else {
      subEl.innerHTML = '<div class="${mid}-pill">' + sub.words.map((w, i) =>
        '<span class="${mid}-w' + (i === sub.active ? " now" : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>"
      ).join(" ") + "</div>";
    }
    subEl.style.opacity = "1";
  }

  function notesOpenAndHasCues() {
    return st.notesOpen && notesCuesEl && notesCuesEl.children.length > 0;
  }

  function syncNotesActiveCue(activeBeatIdx) {
    if (!notesOpenAndHasCues()) return;
    notesCuesEl.querySelectorAll("button").forEach((row, bi) => {
      const isAct = bi === activeBeatIdx;
      row.classList.toggle("active", isAct);
      if (isAct && typeof row.scrollIntoView === "function") {
        try { row.scrollIntoView({ block: "nearest" }); } catch {}
      }
    });
  }

  function updateStepTrackUi(sc, localT, activeBeatIdx) {
    const total = Math.max(1, DATA.slides.length);
    if (!sc) {
      stepTrackEl.classList.add("hidden");
      stepTrackEl.innerHTML = "";
      stepTrackEl.dataset.scIdx = "";
      const curSl = activeSlide();
      const nonSceneLabel = curSl && curSl.kind === "closing" ? (curSl.eyebrow || "Closing") : "Cover";
      const covStatus = (st.slideIdx + 1) + " / " + total + " · " + nonSceneLabel;
      if (st.lastStatusTxt !== covStatus) {
        st.lastStatusTxt = covStatus;
        statusEl.textContent = covStatus;
      }
      const covTime = fmtDur(DATA.totalDurationSec);
      if (st.lastTimeTxt !== covTime) {
        st.lastTimeTxt = covTime;
        timeEl.textContent = covTime;
      }
      return;
    }

    const n = sc.beatTargets.length;
    stepTrackEl.classList.remove("hidden");
    const shownIdx = st.mode === "beat" ? st.beatStepIdx : Math.max(0, activeBeatIdx);

    if (stepTrackEl.dataset.scIdx !== String(sc.idx) || stepTrackEl.children.length !== n) {
      stepTrackEl.dataset.scIdx = String(sc.idx);
      stepTrackEl.innerHTML = "";
      for (let b = 0; b < n; b++) {
        const seg = document.createElement("button");
        seg.type = "button";
        seg.className = "${mid}-step-seg";
        seg.title = "Step " + (b + 1) + " of " + n + " (" + fmtShort(sc.beatStarts[b]) + ")";
        seg.setAttribute("aria-label", "Go to motion step " + (b + 1) + " of " + n);
        seg.innerHTML = '<span class="${mid}-step-rail"><span class="${mid}-step-fill"></span></span>';
        seg.onclick = () => {
          st.interacted = true;
          jumpToBeat(b);
        };
        stepTrackEl.appendChild(seg);
      }
    }

    const segs = stepTrackEl.children;
    for (let bi = 0; bi < segs.length; bi++) {
      const seg = segs[bi];
      const fill = seg.querySelector(".${mid}-step-fill");
      if (!fill) continue;
      let frac = 0;
      if (bi < shownIdx) {
        frac = 1;
      } else if (bi === shownIdx) {
        const segStart = bi === 0 ? 0 : sc.beatTargets[bi - 1];
        const segEnd = sc.beatTargets[bi];
        frac = api.clamp((localT - segStart) / Math.max(0.08, segEnd - segStart), 0, 1);
      }
      fill.style.transform = "scaleX(" + frac.toFixed(4) + ")";
      if (bi === shownIdx) seg.setAttribute("aria-current", "step");
      else seg.removeAttribute("aria-current");
    }

    const nextStatus = (st.slideIdx + 1) + " / " + total + " · Step " + (shownIdx + 1) + "/" + n;
    if (st.lastStatusTxt !== nextStatus) {
      st.lastStatusTxt = nextStatus;
      statusEl.textContent = nextStatus;
    }

    const nextTime = fmtShort(localT) + " / " + fmtDur(sc.durationSec);
    if (st.lastTimeTxt !== nextTime) {
      st.lastTimeTxt = nextTime;
      timeEl.textContent = nextTime;
    }
  }

  function renderSceneFrame(scIdx) {
    const sc = DATA.scenes[scIdx];
    if (!sc) return;
    if (st.mountedSceneIdx !== scIdx) {
      st.mountedSceneIdx = scIdx;
      st.lastActiveBeat = -1;
      stageEl.innerHTML = "";
      try {
        st.ctrl = MOUNTERS[scIdx](stageEl, api) || { update() {} };
      } catch {
        st.ctrl = { update() {} };
      }
    }
    const dur = Math.max(0.1, sc.durationSec);
    const localT = api.clamp(st.localT, 0, dur);
    const S = makeImpulseTimingState(api, {
      localT,
      dur,
      clock: st.ambientClock,
      wordMap: DATA.wordMaps[scIdx] || {},
      beatStarts: sc.beatStarts,
      viewport: st.vp,
    });
    try { st.ctrl.update(S); } catch {}

    // Keep slide fully visible at dur (never fade out while presenter holds the slide!)
    const fadeIn = api.clamp((localT + 0.06) / 0.14, 0, 1);
    stageEl.style.opacity = fadeIn.toFixed(3);

    // Subtle top progress hairline (GPU transform)
    const frac = api.clamp(localT / dur, 0, 1);
    progBarEl.style.transform = "scaleX(" + frac.toFixed(4) + ")";
    const barColor = scIdx === DATA.scenes.length - 1 ? (DATA.themeWin || "#2dd4bf") : scIdx === 0 ? (DATA.themeAlert || "#fb5a6a") : (DATA.themeAccent || "#0f766e");
    progBarEl.style.backgroundColor = barColor;

    if (st.lastActiveBeat !== S.activeBeat) {
      if (st.lastActiveBeat >= 0 && st.interacted && (st.playingTimeline || (st.voiceOn && !audioEl.paused))) {
        sfx.beat();
      }
      st.lastActiveBeat = S.activeBeat;
      syncNotesActiveCue(st.mode === "beat" ? st.beatStepIdx : S.activeBeat);
    }

    updateStepTrackUi(sc, localT, S.activeBeat);
    renderCaptions(sc, localT);
  }

  function updateNotesDrawer() {
    const sl = activeSlide();
    if (!sl) return;
    if (sl.kind === "cover") {
      notesTitleEl.textContent = "Cover · " + DATA.title;
      notesScriptEl.textContent = DATA.hookLine || ("Opening slide · " + DATA.scenes.length + " animated scenes (" + fmtDur(DATA.totalDurationSec) + ").");
      notesCuesEl.innerHTML = "";
      DATA.scenes.forEach((sc, i) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "${mid}-cue-row";
        const num = (i + 1 < 10 ? "0" : "") + (i + 1);
        row.innerHTML = '<span class="${mid}-cue-time">' + num + "</span><span>" + escHtml(sc.shortLabel) + " (" + Math.round(sc.durationSec) + "s)</span>";
        row.onclick = () => { st.interacted = true; goToSlide((DATA.includeCover ? 1 : 0) + i); };
        notesCuesEl.appendChild(row);
      });
      notesChipsEl.innerHTML = "";
      const coverChips = [DATA.domain, DATA.keyMetric].filter(Boolean);
      coverChips.forEach((txt) => {
        const sp = document.createElement("span");
        sp.className = "${mid}-chip";
        sp.textContent = txt;
        notesChipsEl.appendChild(sp);
      });
      return;
    }
    if (sl.kind === "closing") {
      notesTitleEl.textContent = (sl.eyebrow || "Closing") + " · " + DATA.title;
      notesScriptEl.textContent = sl.title || DATA.closingPayoff || DATA.title;
      notesCuesEl.innerHTML = "";
      notesChipsEl.innerHTML = "";
      return;
    }

    const sc = DATA.scenes[sl.sceneIdx];
    notesTitleEl.textContent = sc.shortLabel + (sc.narrativeRole ? " · " + sc.narrativeRole : "");
    notesScriptEl.textContent = sc.narration || "No narration script recorded for this slide.";
    notesCuesEl.innerHTML = "";
    const curStep = st.mode === "beat" ? st.beatStepIdx : Math.max(0, st.lastActiveBeat);
    (sc.beatCues || []).forEach((cue, bi) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "${mid}-cue-row" + (bi === curStep ? " active" : "");
      row.innerHTML =
        '<span class="${mid}-cue-time">' + (bi + 1) + " · " + fmtShort(cue.startSec) + "</span>" +
        "<span>" + escHtml(cue.text) + (cue.storyBeat ? " — <em>" + escHtml(cue.storyBeat) + "</em>" : "") + "</span>";
      row.onclick = () => { st.interacted = true; jumpToBeat(bi); };
      notesCuesEl.appendChild(row);
    });
    notesChipsEl.innerHTML = "";
    const metrics = sc.mustShowExact || [];
    metrics.forEach((m) => {
      const sp = document.createElement("span");
      sp.className = "${mid}-chip";
      sp.textContent = m;
      notesChipsEl.appendChild(sp);
    });
  }

  function buildRail() {
    railListEl.innerHTML = "";
    DATA.slides.forEach((sl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "${mid}-rail-item" + (idx === st.slideIdx ? " active" : "");
      if (sl.kind === "cover") {
        btn.innerHTML =
          '<div class="${mid}-rail-top"><span class="${mid}-rail-num">00</span><span>' + escHtml(fmtDur(DATA.totalDurationSec)) + "</span></div>" +
          (DATA.coverDataUri ? '<div class="${mid}-rail-thumb"><img src="' + escHtml(DATA.coverDataUri) + '" alt="Cover preview" /></div>' : "") +
          '<div class="${mid}-rail-title">' + escHtml(DATA.title) + "</div>";
      } else if (sl.kind === "closing") {
        btn.innerHTML =
          '<div class="${mid}-rail-top"><span class="${mid}-rail-num">END</span><span>' + escHtml(sl.eyebrow || "Close") + "</span></div>" +
          '<div class="${mid}-rail-title">' + escHtml(sl.presetName || sl.shortLabel) + "</div>";
      } else {
        const sc = DATA.scenes[sl.sceneIdx];
        const numStr = (sl.sceneIdx + 1 < 10 ? "0" : "") + (sl.sceneIdx + 1);
        btn.innerHTML =
          '<div class="${mid}-rail-top"><span class="${mid}-rail-num">' + numStr + "</span><span>" + Math.round(sc.durationSec) + "s</span></div>" +
          '<div class="${mid}-rail-title">' + escHtml(sc.shortLabel) + "</div>";
      }
      btn.onclick = () => {
        st.interacted = true;
        goToSlide(idx);
      };
      railListEl.appendChild(btn);
    });
  }

  function buildGridCards() {
    gridCardsEl.innerHTML = "";
    DATA.slides.forEach((sl, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "${mid}-grid-card" + (idx === st.slideIdx ? " active" : "");
      if (sl.kind === "cover") {
        card.innerHTML =
          '<div class="${mid}-grid-card-top"><span>00 · Cover</span><span>' + escHtml(fmtDur(DATA.totalDurationSec)) + "</span></div>" +
          (DATA.coverDataUri ? '<div class="${mid}-rail-thumb"><img src="' + escHtml(DATA.coverDataUri) + '" alt="Cover" /></div>' : "") +
          '<div class="${mid}-grid-card-title">' + escHtml(DATA.title) + "</div>" +
          (DATA.hookLine ? '<div class="${mid}-grid-card-excerpt">' + escHtml(DATA.hookLine) + "</div>" : "");
      } else if (sl.kind === "closing") {
        card.innerHTML =
          '<div class="${mid}-grid-card-top"><span>END · ' + escHtml(sl.eyebrow || "Closing") + "</span><span></span></div>" +
          '<div class="${mid}-grid-card-title">' + escHtml(sl.title || DATA.title) + "</div>";
      } else {
        const sc = DATA.scenes[sl.sceneIdx];
        const numStr = (sl.sceneIdx + 1 < 10 ? "0" : "") + (sl.sceneIdx + 1);
        card.innerHTML =
          '<div class="${mid}-grid-card-top"><span>' + numStr + " · " + sc.beatTargets.length + " steps</span><span>" + Math.round(sc.durationSec) + "s</span></div>" +
          '<div class="${mid}-grid-card-title">' + escHtml(sc.shortLabel) + "</div>" +
          '<div class="${mid}-grid-card-excerpt">' + escHtml(sc.narration || sc.narrativeRole) + "</div>";
      }
      card.onclick = () => {
        st.interacted = true;
        toggleGrid(false);
        goToSlide(idx);
      };
      gridCardsEl.appendChild(card);
    });
  }

  function updateChromeState() {
    const total = DATA.slides.length;
    const sc = activeScene();
    const atFirst = st.slideIdx === 0 && (st.mode !== "beat" || !sc || st.beatStepIdx === 0);
    const atLast = st.slideIdx >= total - 1 && (st.mode !== "beat" || !sc || st.beatStepIdx >= sc.beatTargets.length - 1);

    prevBtn.disabled = atFirst;
    edgePrev.disabled = atFirst;
    nextBtn.disabled = atLast;
    edgeNext.disabled = atLast;

    // Subtle pointer cue on stage when clicking advances motion/slide (and laser is off)
    frameEl.classList.toggle("${mid}-can-advance", !st.laserOn && !atLast);

    // Primary Next/Step label
    if (!sc) {
      nextLblEl.textContent = "Next";
      nextBtn.title = "Start presentation (Space / Right Arrow)";
    } else if (st.mode === "beat" && st.beatStepIdx < sc.beatTargets.length - 1) {
      nextLblEl.textContent = "Step";
      nextBtn.title = "Next motion step (Space / Right Arrow)";
    } else {
      nextLblEl.textContent = "Next slide";
      nextBtn.title = atLast ? "End of deck" : "Next slide (Space / Right Arrow)";
    }

    // Play / Pause auto-advance toggle
    const isAutoPlay = st.mode === "live";
    playBtn.classList.toggle("active", isAutoPlay);
    playBtn.innerHTML = isAutoPlay ? ICONS.pause : ICONS.play;
    playBtn.title = isAutoPlay ? "Pause — switch to manual step (P)" : "Auto-play slide (P)";

    railListEl.querySelectorAll("button").forEach((b, i) => {
      b.classList.toggle("active", i === st.slideIdx);
      if (i === st.slideIdx && typeof b.scrollIntoView === "function") {
        try { b.scrollIntoView({ block: "nearest" }); } catch {}
      }
    });
    gridCardsEl.querySelectorAll("button").forEach((c, i) => c.classList.toggle("active", i === st.slideIdx));
    wrapEl.querySelectorAll("[data-${mid}-vp]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-${mid}-vp") === st.vp);
    });

    if (voiceBtn && DATA.audioSrc) {
      voiceBtn.classList.toggle("active", st.voiceOn);
      voiceBtn.innerHTML = st.voiceOn ? ICONS.voiceOn : ICONS.voiceOff;
      voiceBtn.title = (st.voiceOn ? "Mute narration voice (V)" : "Play narration voice (V)");
    }
    if (ccBtn) {
      ccBtn.classList.toggle("active", st.ccOn);
      ccBtn.title = st.ccOn ? "Hide captions (C)" : "Show captions (C)";
    }
    if (sfxBtn) {
      sfxBtn.classList.toggle("active", st.sfxOn);
      sfxBtn.innerHTML = st.sfxOn ? ICONS.sfxOn : ICONS.sfxOff;
      sfxBtn.title = st.sfxOn ? "Sound effects: On (M)" : "Sound effects: Off (M)";
    }
    laserBtn.classList.toggle("active", st.laserOn);
    notesBtn.classList.toggle("active", st.notesOpen);
    gridBtn.classList.toggle("active", st.gridOpen);
    railBtn.classList.toggle("active", st.railOpen);
    replayBtn.disabled = !sc;
  }

  function stepToBeat(beatIdx, opts = {}) {
    const sc = activeScene();
    if (!sc) return getState();
    const n = sc.beatTargets.length;
    const clamped = api.clamp(Math.round(beatIdx), 0, n - 1);
    const targetT = sc.beatTargets[clamped];
    const prevStepIdx = st.beatStepIdx;
    st.beatStepIdx = clamped;

    if (opts && opts.instant) {
      st.localT = targetT;
      st.playingTimeline = false;
      st.playUntilT = null;
      pauseAudio();
      renderSceneFrame(sc.idx);
    } else if (clamped < prevStepIdx && !(opts && opts.replay)) {
      // Stepping backward jumps cleanly to the settled target of beat k-1
      st.localT = targetT;
      st.playingTimeline = false;
      st.playUntilT = null;
      pauseAudio();
      renderSceneFrame(sc.idx);
    } else {
      // Stepping forward or replaying plays smoothly at natural speed until targetT
      const stepStart = clamped === 0 ? 0.05 : sc.beatTargets[clamped - 1];
      if ((opts && opts.replay) || clamped === prevStepIdx || st.localT > targetT) {
        st.localT = stepStart;
      } else if (st.localT < stepStart) {
        // If user advances while prior step is mid-flight, finish prior step cleanly & begin next build immediately
        st.localT = stepStart;
      }
      const dist = Math.max(0, targetT - st.localT);
      st.playUntilT = targetT;
      st.stepRate = st.voiceOn ? 1.0 : (dist > 5 ? 1.35 : 1.0);
      st.playingTimeline = true;
      if (st.voiceOn && DATA.audioSrc) {
        const audioStart = clamped === 0 ? st.localT : Math.max(st.localT, sc.beatStarts[clamped]);
        startAudioAtScene(sc, audioStart);
      }
      renderSceneFrame(sc.idx);
    }

    syncNotesActiveCue(clamped);
    updateChromeState();
    return getState();
  }

  function jumpToBeat(beatIdx) {
    const sc = activeScene();
    if (!sc) return getState();
    if (st.mode === "beat") {
      return stepToBeat(beatIdx);
    }
    const clamped = api.clamp(Math.round(beatIdx), 0, sc.beatStarts.length - 1);
    st.beatStepIdx = clamped;
    st.playUntilT = null;
    st.stepRate = 1.0;
    st.localT = sc.beatStarts[clamped] + 0.05;
    st.playingTimeline = true;
    if (st.voiceOn && DATA.audioSrc) {
      startAudioAtScene(sc, st.localT);
    }
    renderSceneFrame(sc.idx);
    syncNotesActiveCue(clamped);
    updateChromeState();
    return getState();
  }

  function seekLocal(tSec) {
    const sc = activeScene();
    if (!sc) return getState();
    st.playUntilT = null;
    st.localT = api.clamp(Number(tSec) || 0, 0, sc.durationSec);
    if (st.mode === "beat") {
      st.playingTimeline = false;
    }
    if (st.voiceOn && DATA.audioSrc) {
      startAudioAtScene(sc, st.localT);
    }
    st.beatStepIdx = beatIndexForTime(sc, st.localT);
    renderSceneFrame(sc.idx);
    syncNotesActiveCue(st.beatStepIdx);
    updateChromeState();
    return getState();
  }

  function goToSlide(idx, opts = {}) {
    const clamped = api.clamp(Math.round(Number(idx) || 0), 0, DATA.slides.length - 1);
    const prevSlideIdx = st.slideIdx;
    pauseAudio();
    st.slideIdx = clamped;
    st.playUntilT = null;
    st.stepRate = 1.0;
    st.lastActiveBeat = -1;
    st.lastPwrKey = "";
    st.lastStatusTxt = "";
    st.lastTimeTxt = "";
    st.beatStepIdx = 0;

    const sl = activeSlide();
    if (sl.kind === "cover" || sl.kind === "closing") {
      stageEl.innerHTML = "";
      stageEl.classList.add("hidden");
      coverEl.classList.toggle("hidden", sl.kind !== "cover");
      if (closingEl) closingEl.classList.toggle("hidden", sl.kind !== "closing");
      progTrackEl.style.display = "none";
      subEl.style.opacity = "0";
      subEl.innerHTML = "";
      st.mountedSceneIdx = -1;
      st.playingTimeline = false;
      updateStepTrackUi(null, 0, 0);
    } else {
      coverEl.classList.add("hidden");
      if (closingEl) closingEl.classList.add("hidden");
      stageEl.classList.remove("hidden");
      progTrackEl.style.display = "block";
      const sc = DATA.scenes[sl.sceneIdx];

      if (st.interacted && prevSlideIdx !== clamped) {
        sfx.scene(sl.sceneIdx === DATA.scenes.length - 1);
      }

      if (opts && Number.isFinite(Number(opts.localT))) {
        st.localT = api.clamp(Number(opts.localT), 0, sc.durationSec);
        st.playingTimeline = false;
        st.playUntilT = null;
        st.beatStepIdx = beatIndexForTime(sc, st.localT);
      } else if (opts && Number.isFinite(Number(opts.frac))) {
        st.localT = api.clamp(Number(opts.frac) * sc.durationSec, 0, sc.durationSec);
        st.playingTimeline = false;
        st.playUntilT = null;
        st.beatStepIdx = beatIndexForTime(sc, st.localT);
      } else if (st.mode === "beat") {
        st.beatStepIdx = 0;
        const target0 = sc.beatTargets[0];
        if (opts && opts.instant) {
          st.localT = target0;
          st.playingTimeline = false;
          st.playUntilT = null;
        } else {
          st.localT = 0.05;
          st.playUntilT = target0;
          const dist = Math.max(0, target0 - st.localT);
          st.stepRate = st.voiceOn ? 1.0 : (dist > 5 ? 1.35 : 1.08);
          st.playingTimeline = true;
        }
      } else {
        st.localT = 0.05;
        st.playUntilT = null;
        st.stepRate = 1.0;
        st.playingTimeline = true;
      }

      fitStageFrame();
      renderSceneFrame(sc.idx);

      if (st.voiceOn && DATA.audioSrc && !(opts && opts.noAudio)) {
        startAudioAtScene(sc, st.localT);
      }
    }

    updateNotesDrawer();
    updateChromeState();
    return getState();
  }

  function next(opts = {}) {
    st.interacted = true;
    const sc = activeScene();
    if (st.mode === "beat" && sc && st.beatStepIdx < sc.beatTargets.length - 1) {
      return stepToBeat(st.beatStepIdx + 1, opts);
    }
    if (st.slideIdx < DATA.slides.length - 1) {
      return goToSlide(st.slideIdx + 1, opts);
    }
    return getState();
  }

  function prev(opts = {}) {
    st.interacted = true;
    const sc = activeScene();
    if (st.mode === "beat" && sc && st.beatStepIdx > 0) {
      return stepToBeat(st.beatStepIdx - 1, opts);
    }
    if (st.slideIdx > 0) {
      return goToSlide(st.slideIdx - 1, opts);
    }
    return getState();
  }

  function setMode(m) {
    const nextMode = String(m || "").toLowerCase().includes("live") ? "live" : "beat";
    st.mode = nextMode;
    st.playUntilT = null;
    st.stepRate = 1.0;
    const sc = activeScene();
    if (sc) {
      if (st.mode === "beat") {
        st.beatStepIdx = beatIndexForTime(sc, st.localT);
        st.playingTimeline = false;
        pauseAudio();
      } else {
        if (st.localT >= sc.durationSec - 0.08) st.localT = 0.05;
        st.playingTimeline = true;
        if (st.voiceOn && DATA.audioSrc) startAudioAtScene(sc, st.localT);
      }
      renderSceneFrame(sc.idx);
    }
    updateChromeState();
    return getState();
  }

  function play() {
    st.interacted = true;
    st.mode = "live";
    st.playUntilT = null;
    st.stepRate = 1.0;
    const sc = activeScene();
    if (!sc && DATA.slides.length > 1) {
      return goToSlide(1);
    }
    if (sc) {
      if (st.localT >= sc.durationSec - 0.08) st.localT = 0.05;
      st.playingTimeline = true;
      if (st.voiceOn && DATA.audioSrc) startAudioAtScene(sc, st.localT);
      renderSceneFrame(sc.idx);
    }
    updateChromeState();
    return getState();
  }

  function pause() {
    st.interacted = true;
    st.mode = "beat";
    st.playUntilT = null;
    st.playingTimeline = false;
    pauseAudio();
    const sc = activeScene();
    if (sc) {
      st.beatStepIdx = beatIndexForTime(sc, st.localT);
      renderSceneFrame(sc.idx);
    }
    updateChromeState();
    return getState();
  }

  function togglePlayPause() {
    if (st.mode === "live") return pause();
    return play();
  }

  function setViewport(vp) {
    const raw = String(vp || "desktop").toLowerCase();
    const id = raw === "mobile" || raw === "9:16" ? "mobile" : raw === "tablet" || raw === "4:3" ? "tablet" : "desktop";
    st.vp = id;
    fitStageFrame();
    const sc = activeScene();
    if (sc) renderSceneFrame(sc.idx);
    updateChromeState();
    return getState();
  }

  function toggleVoice(force) {
    if (!DATA.audioSrc) return getState();
    const nextVal = typeof force === "boolean" ? force : !st.voiceOn;
    st.voiceOn = nextVal;
    // Auto-on captions when Voice is enabled, auto-off when muted
    st.ccOn = nextVal;
    if (st.voiceOn) {
      let sc = activeScene();
      if (!sc && DATA.slides.length > 1) {
        goToSlide(1, { noAudio: true });
        sc = activeScene();
      }
      if (sc) {
        if (st.mode === "beat") {
          const b = api.clamp(st.beatStepIdx, 0, sc.beatTargets.length - 1);
          const startT = b === 0 ? 0.05 : sc.beatStarts[b];
          const targetT = sc.beatTargets[b];
          if (st.localT >= targetT - 0.15 || st.localT < startT - 0.1) {
            st.localT = startT;
          }
          st.playUntilT = targetT;
          st.stepRate = 1.0;
          st.playingTimeline = true;
          startAudioAtScene(sc, st.localT);
        } else {
          if (st.localT >= sc.durationSec - 0.15) st.localT = 0.05;
          st.playUntilT = null;
          st.stepRate = 1.0;
          st.playingTimeline = true;
          startAudioAtScene(sc, st.localT);
        }
        renderSceneFrame(sc.idx);
      }
    } else {
      pauseAudio();
      const sc = activeScene();
      if (sc) renderCaptions(sc, st.localT);
    }
    updateChromeState();
    return getState();
  }

  function toggleCaptions(force) {
    st.ccOn = typeof force === "boolean" ? force : !st.ccOn;
    const sc = activeScene();
    if (sc) renderCaptions(sc, st.localT);
    updateChromeState();
    return getState();
  }

  function toggleSfx(force) {
    st.sfxOn = typeof force === "boolean" ? force : !st.sfxOn;
    sfx.setEnabled(st.sfxOn);
    if (st.sfxOn && st.interacted) sfx.ping();
    updateChromeState();
    return getState();
  }

  function toggleNotes(force) {
    st.notesOpen = typeof force === "boolean" ? force : !st.notesOpen;
    notesEl.classList.toggle("hidden", !st.notesOpen);
    updateNotesDrawer();
    fitStageFrame();
    const sc = activeScene();
    if (sc) renderSceneFrame(sc.idx);
    updateChromeState();
    return getState();
  }

  function toggleGrid(force) {
    st.gridOpen = typeof force === "boolean" ? force : !st.gridOpen;
    gridModalEl.classList.toggle("hidden", !st.gridOpen);
    updateChromeState();
    return getState();
  }

  function toggleRail(force) {
    st.railOpen = typeof force === "boolean" ? force : !st.railOpen;
    railEl.classList.toggle("collapsed", !st.railOpen);
    fitStageFrame();
    const sc = activeScene();
    if (sc) renderSceneFrame(sc.idx);
    updateChromeState();
    return getState();
  }

  function toggleLaser(force) {
    st.laserOn = typeof force === "boolean" ? force : !st.laserOn;
    frameEl.classList.toggle("${mid}-laser-on", st.laserOn);
    if (!st.laserOn) laserEl.classList.remove("visible");
    updateChromeState();
    return getState();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement === wrapEl) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } else if (wrapEl.requestFullscreen) {
      wrapEl.requestFullscreen().catch(() => {});
    }
  }

  function replaySlide() {
    const sc = activeScene();
    if (!sc) return getState();
    st.interacted = true;
    if (st.mode === "beat") {
      return stepToBeat(st.beatStepIdx, { replay: true });
    }
    st.playUntilT = null;
    st.stepRate = 1.0;
    st.localT = 0.05;
    st.playingTimeline = true;
    if (st.voiceOn && DATA.audioSrc) startAudioAtScene(sc, 0);
    renderSceneFrame(sc.idx);
    updateChromeState();
    return getState();
  }

  function getElapsedSec() {
    const extra = st.timerRunning ? Math.max(0, Date.now() - st.timerAnchorMs) : 0;
    return Math.floor((st.timerAccumMs + extra) / 1000);
  }

  function updateElapsedTimerDisplay() {
    const sec = getElapsedSec();
    if (sec === st.lastRenderedSec) return;
    st.lastRenderedSec = sec;
    if (notesClockEl) notesClockEl.textContent = fmtMMSS(sec);
  }

  function getState() {
    const sl = activeSlide();
    const sc = activeScene();
    const imgs = [...frameEl.querySelectorAll("img")].filter((im) => {
      const hiddenParent = im.closest(".hidden");
      return !hiddenParent && Boolean(im.getAttribute("src"));
    });
    const brokenImages = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;
    return {
      mountId: DATA.mountId,
      slideIdx: st.slideIdx,
      totalSlides: DATA.slides.length,
      slideKind: sl ? sl.kind : "cover",
      sceneIdx: sc ? sc.idx : -1,
      sceneId: sc ? sc.id : null,
      sceneLabel: sc ? sc.shortLabel : "Cover",
      layout: sc ? sc.layout : "cover",
      mode: st.mode,
      viewport: st.vp,
      localT: Number(st.localT.toFixed(3)),
      durationSec: sc ? sc.durationSec : DATA.totalDurationSec,
      activeBeat: Math.max(0, st.lastActiveBeat),
      beatCount: sc ? sc.beatTargets.length : 0,
      beatStepIdx: st.beatStepIdx,
      playingTimeline: st.playingTimeline,
      playUntilT: st.playUntilT === null ? null : Number(st.playUntilT.toFixed(3)),
      voiceOn: st.voiceOn,
      hasAudio: Boolean(DATA.audioSrc),
      ccOn: st.ccOn,
      sfxOn: st.sfxOn,
      notesOpen: st.notesOpen,
      gridOpen: st.gridOpen,
      railOpen: st.railOpen,
      laserOn: st.laserOn,
      ambientClock: Number(st.ambientClock.toFixed(3)),
      svgNodes: stageEl.querySelectorAll("svg *").length,
      htmlNodes: stageEl.querySelectorAll(".imp-html *").length,
      canvases: stageEl.querySelectorAll("canvas").length,
      images: imgs.length,
      brokenImages,
    };
  }

  // Continuous 60fps requestAnimationFrame loop (keeps Canvas2D, gauges, cutouts & Ken Burns alive!)
  function rafTick(nowMs) {
    const dt = st.lastRafMs ? Math.min(0.05, Math.max(0, (nowMs - st.lastRafMs) / 1000)) : 0.016;
    st.lastRafMs = nowMs;
    st.ambientClock += dt;
    updateElapsedTimerDisplay();

    const sc = activeScene();
    if (sc) {
      if (st.voiceOn && DATA.audioSrc && !audioEl.paused && Number.isFinite(audioEl.currentTime)) {
        st.localT += dt * (audioEl.playbackRate || 1);
        const audioLocal = audioEl.currentTime - sc.s;
        const drift = audioLocal - st.localT;
        if (Math.abs(drift) > 0.14) st.localT = audioLocal;
        else st.localT += drift * 0.15;

        const stopAt = st.mode === "beat" && st.playUntilT !== null ? st.playUntilT : sc.durationSec;
        if (st.localT >= stopAt - 0.03) {
          st.localT = stopAt;
          pauseAudio();
          st.playingTimeline = false;
          if (st.mode === "beat") st.playUntilT = null;
        }
        st.localT = api.clamp(st.localT, 0, sc.durationSec);
      } else if (st.mode === "beat" && st.playingTimeline && st.playUntilT !== null) {
        st.localT += dt * (st.stepRate || 1.0);
        if (st.localT >= st.playUntilT) {
          st.localT = st.playUntilT;
          st.playingTimeline = false;
          st.playUntilT = null;
        }
      } else if (st.mode === "live" && st.playingTimeline) {
        st.localT += dt;
        if (st.localT >= sc.durationSec) {
          st.localT = sc.durationSec;
          st.playingTimeline = false;
        }
      }
      renderSceneFrame(sc.idx);
    }

    requestAnimationFrame(rafTick);
  }

  // Wire UI event handlers
  function focusDeck() {
    if (typeof wrapEl.focus === "function") {
      try { wrapEl.focus({ preventScroll: true }); } catch {}
    }
  }
  prevBtn.onclick = () => prev();
  playBtn.onclick = () => togglePlayPause();
  nextBtn.onclick = () => next();
  edgePrev.onclick = () => prev();
  edgeNext.onclick = () => next();
  replayBtn.onclick = () => replaySlide();

  // Click anywhere on slide stage advances motion (when Laser is off)
  frameEl.addEventListener("click", (ev) => {
    focusDeck();
    if (st.laserOn) return;
    if (typeof window !== "undefined" && window.getSelection && String(window.getSelection()).length > 0) return;
    next();
  });

  wrapEl.querySelectorAll("[data-${mid}-vp]").forEach((b) => {
    b.onclick = () => { st.interacted = true; setViewport(b.getAttribute("data-${mid}-vp")); };
  });
  if (voiceBtn) voiceBtn.onclick = () => { st.interacted = true; toggleVoice(); };
  if (ccBtn) ccBtn.onclick = () => { st.interacted = true; toggleCaptions(); };
  if (sfxBtn) sfxBtn.onclick = () => { st.interacted = true; toggleSfx(); };
  laserBtn.onclick = () => { st.interacted = true; toggleLaser(); };
  gridBtn.onclick = () => { st.interacted = true; toggleGrid(); };
  gridCloseBtn.onclick = () => toggleGrid(false);
  gridModalEl.addEventListener("click", (ev) => { if (ev.target === gridModalEl) toggleGrid(false); });
  notesBtn.onclick = () => { st.interacted = true; toggleNotes(); };
  if (notesCloseBtn) notesCloseBtn.onclick = () => toggleNotes(false);
  railBtn.onclick = () => { st.interacted = true; toggleRail(); };
  fsBtn.onclick = () => { st.interacted = true; toggleFullscreen(); };

  timerToggleBtn.onclick = () => {
    if (st.timerRunning) {
      st.timerAccumMs += Math.max(0, Date.now() - st.timerAnchorMs);
      st.timerRunning = false;
      timerToggleBtn.textContent = "Resume";
    } else {
      st.timerAnchorMs = Date.now();
      st.timerRunning = true;
      timerToggleBtn.textContent = "Pause";
    }
  };
  timerResetBtn.onclick = () => {
    st.timerAccumMs = 0;
    st.timerAnchorMs = Date.now();
    st.lastRenderedSec = -1;
    updateElapsedTimerDisplay();
  };

  // Laser pointer tracking
  frameEl.addEventListener("pointermove", (ev) => {
    if (!st.laserOn) return;
    const r = frameEl.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    laserEl.style.left = x.toFixed(1) + "px";
    laserEl.style.top = y.toFixed(1) + "px";
    laserEl.classList.add("visible");
  });
  frameEl.addEventListener("pointerleave", () => {
    laserEl.classList.remove("visible");
  });

  // Keyboard shortcuts (instant response, zero open/close animation on panel toggles)
  function handleKeydown(ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const tag = ev.target && ev.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const k = ev.key;
    if (k === "Escape") {
      if (st.gridOpen) { ev.preventDefault(); toggleGrid(false); }
      else if (st.laserOn) { ev.preventDefault(); toggleLaser(false); }
      return;
    }
    if (st.gridOpen) return;
    if ((ev.shiftKey && k === "ArrowRight") || k === "PageDown") {
      ev.preventDefault(); st.interacted = true;
      if (st.slideIdx < DATA.slides.length - 1) goToSlide(st.slideIdx + 1);
    } else if ((ev.shiftKey && k === "ArrowLeft") || k === "PageUp") {
      ev.preventDefault(); st.interacted = true;
      if (st.slideIdx > 0) goToSlide(st.slideIdx - 1);
    } else if (ev.code === "Space" || k === "ArrowRight") {
      ev.preventDefault(); next();
    } else if (k === "ArrowLeft") {
      ev.preventDefault(); prev();
    } else if (k === "p" || k === "P") {
      ev.preventDefault(); togglePlayPause();
    } else if (k === "b" || k === "B") {
      ev.preventDefault(); st.interacted = true; setMode(st.mode === "beat" ? "live" : "beat");
    } else if (k === "v" || k === "V") {
      ev.preventDefault(); st.interacted = true; toggleVoice();
    } else if (k === "c" || k === "C") {
      ev.preventDefault(); st.interacted = true; toggleCaptions();
    } else if (k === "m" || k === "M") {
      ev.preventDefault(); st.interacted = true; toggleSfx();
    } else if (k === "n" || k === "N") {
      ev.preventDefault(); st.interacted = true; toggleNotes();
    } else if (k === "g" || k === "G") {
      ev.preventDefault(); st.interacted = true; toggleGrid();
    } else if (k === "s" || k === "S") {
      ev.preventDefault(); st.interacted = true; toggleRail();
    } else if (k === "l" || k === "L") {
      ev.preventDefault(); st.interacted = true; toggleLaser();
    } else if (k === "f" || k === "F") {
      ev.preventDefault(); st.interacted = true; toggleFullscreen();
    } else if (k === "r" || k === "R") {
      ev.preventDefault(); replaySlide();
    } else if (/^[0-9]$/.test(k)) {
      const idx = Number(k);
      if (idx < DATA.slides.length) {
        ev.preventDefault();
        st.interacted = true;
        goToSlide(idx);
      }
    }
  }

  const isStandaloneHost = wrapEl.classList.contains("${mid}-standalone");
  if (isStandaloneHost) {
    document.addEventListener("keydown", handleKeydown);
  } else {
    wrapEl.addEventListener("keydown", handleKeydown);
  }

  document.addEventListener("fullscreenchange", () => {
    setTimeout(() => {
      fitStageFrame();
      const sc = activeScene();
      if (sc) renderSceneFrame(sc.idx);
    }, 40);
  });

  if (typeof ResizeObserver !== "undefined" && stageAreaEl) {
    const ro = new ResizeObserver(() => {
      fitStageFrame();
      const sc = activeScene();
      if (sc) renderSceneFrame(sc.idx);
    });
    ro.observe(stageAreaEl);
  }

  // Deterministic test & automation hook
  window["__impulseDeck_" + DATA.mountId] = {
    goToSlide,
    next,
    prev,
    play,
    pause,
    setMode,
    setViewport,
    toggleNotes,
    toggleGrid,
    toggleRail,
    toggleLaser,
    toggleVoice,
    toggleCaptions,
    stepToBeat,
    seekLocal,
    state: getState,
  };

  window.__impulseStudioBridge = {
    surface: "slides",
    setViewport(vpId) { setViewport(vpId); },
    goToSlide(idx, opts) { goToSlide(idx, opts); },
    next() { next(); },
    prev() { prev(); },
    togglePlay() { if (st.playingTimeline) pause(); else play(); },
    setCaptions(on) {
      toggleCaptions(Boolean(on));
    },
    setVoiceMuted(muted) {
      const wantVoiceOn = !muted;
      if (st.voiceOn !== wantVoiceOn) toggleVoice(wantVoiceOn);
    },
    seek(tSec) {
      const target = Math.max(0, Number(tSec) || 0);
      const scIdx = DATA.scenes.findIndex((s) => target >= s.s && target < s.e);
      const i = scIdx >= 0 ? scIdx : Math.max(0, DATA.scenes.length - 1);
      const slIdx = DATA.slides.findIndex((sl) => sl.kind === "scene" && sl.sceneIdx === i);
      if (slIdx >= 0) goToSlide(slIdx, { localT: Math.max(0, target - DATA.scenes[i].s) });
    },
    getState() {
      const s = getState();
      return {
        surface: "slides",
        slideIdx: s.slideIdx,
        slideCount: DATA.slides.length,
        slides: DATA.slides.map((sl, i) => ({
          idx: i,
          kind: sl.kind || "scene",
          title: sl.title || sl.shortLabel || (sl.kind === "cover" ? "Cover" : sl.kind === "closing" ? "Closing" : "Slide " + (i + 1)),
          sceneIdx: typeof sl.sceneIdx === "number" ? sl.sceneIdx : null,
        })),
        sceneIdx: s.sceneIdx,
        viewport: s.viewport,
        playing: Boolean(st.playingTimeline),
        captions: Boolean(st.ccOn),
        voiceMuted: !st.voiceOn,
        slidesHead: DATA.slidesHead,
        slidesTail: DATA.slidesTail,
        svgNodes: stageEl.querySelectorAll("svg *").length,
      };
    },
  };

  buildRail();
  buildGridCards();
  fitStageFrame();
  goToSlide(0);
  requestAnimationFrame(rafTick);
})();
`.trim();

  return {
    mountId: mid,
    css,
    markup,
    script,
    slideCount: slides.length,
    slidesHead: slidesHeadSpec.id,
    slidesTail: slidesTailSpec.id,
    includeCover: showCover,
    appendClosingSlide: showClosingSlide,
  };
}

/**
 * Wraps a compiled deck bundle (`{ mountId, css, markup, script }`) in a sleek
 * full-viewport Canva / Google Slides standalone HTML5 document (`slides.html`).
 */
export function compileStandaloneSlidesHtml(bundle, { title = "Impulse Presentation" } = {}) {
  const mid = sanitizeMountId(bundle?.mountId || "imp_deck");
  const cleanTitle = stripUrlsForCsp(title) || "Impulse Presentation";
  // Add standalone full-viewport class onto the deck root element
  const standaloneMarkup = String(bundle?.markup || "").replace(
    new RegExp(`class="${mid}-deck"`),
    `class="${mid}-deck ${mid}-standalone"`
  );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(cleanTitle)} — Impulse Slides</title>
  <style>
    :root {
      --bg: #ffffff;
      --tint: #f1f5f9;
      --ink: #0f172a;
      --mute: #475569;
      --rule: #e2e8f0;
      --rule-strong: #cbd5e1;
      --accent: #0f766e;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f172a;
        --tint: #111827;
        --ink: #f8fafc;
        --mute: #94a3b8;
        --rule: #1e293b;
        --rule-strong: #334155;
        --accent: #0f766e;
      }
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--tint);
      color: var(--ink);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    ${bundle?.css || ""}
  </style>
</head>
<body>
${standaloneMarkup}
<script>${bundle?.script || ""}</script>
</body>
</html>`;
}

/**
 * Exports any Impulse build directory into a self-contained Canva / Google Slides-style
 * interactive 60fps HTML5 vector+Canvas2D+Media slide deck (`exports/slides.html`).
 */
export async function exportImpulseSlides({
  buildDir,
  outPath,
  audioSrc = null,
  assetUrls = {},
  embedAssets = true,
  embedAudio = false,
  includeCover = undefined,
  slidesHead = null,
  slidesTail = null,
  defaultViewport = "desktop",
  mountId = "imp_deck",
} = {}) {
  const t0 = Date.now();
  if (!buildDir) {
    throw new Error("exportImpulseSlides requires `buildDir`");
  }
  const absBuildDir = path.resolve(buildDir);
  const absOutPath = path.resolve(outPath || path.join(absBuildDir, "exports", "slides.html"));
  const outDir = path.dirname(absOutPath);

  const cachePath = path.join(absBuildDir, "scenes.cache.json");
  if (!fsSync.existsSync(cachePath)) {
    throw new Error(`scenes.cache.json not found in buildDir: ${absBuildDir}`);
  }

  const [cache, manifest, blueprintFile] = await Promise.all([
    readJsonIfExists(cachePath),
    readJsonIfExists(path.join(absBuildDir, "manifest.json")),
    readJsonIfExists(path.join(absBuildDir, "blueprint.json")),
  ]);

  if (!cache) {
    throw new Error(`Failed to parse scenes.cache.json in buildDir: ${absBuildDir}`);
  }

  const finalScenes = Array.isArray(cache)
    ? cache
    : Array.isArray(cache.finalScenes)
      ? cache.finalScenes
      : [];
  if (finalScenes.length === 0) {
    throw new Error(`No finalScenes found in ${cachePath}`);
  }

  const blueprint = cache.blueprint || blueprintFile || {};
  const scenesAudio = Array.isArray(cache.scenesAudio) ? cache.scenesAudio : [];

  // Resolve theme + toneLock
  const themeId =
    normalizeThemeId(
      manifest?.themeId || blueprint?.chosenThemeId || blueprint?.chosenTheme?.id
    ) || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const toneLock = manifest?.toneLock || blueprint?.chosenTheme?.toneLock || themeSpec?.toneLock || {};
  const vibe = manifest?.vibe || blueprint?.vibe || "editorial";

  // Resolve build assets (file:// URLs) using shared resolver from exporter-video.mjs
  const rawBuildAssets = await resolveBuildAssets(absBuildDir, { manifest, cache });

  // Index explicit `assetUrls` overrides by key, filename, and stem so any alias matches cleanly
  const overrideByKey = new Map();
  const overrideByStem = new Map();
  for (const [k, v] of Object.entries(assetUrls || {})) {
    const cleanVal = String(v || "").trim();
    if (!k || !cleanVal || isRemoteHttpUrl(cleanVal)) continue;
    overrideByKey.set(k, cleanVal);
    const base = path.basename(k);
    const stem = path.parse(base).name;
    overrideByKey.set(base, cleanVal);
    overrideByKey.set(`./assets/${base}`, cleanVal);
    overrideByKey.set(`assets/${base}`, cleanVal);
    overrideByStem.set(stem, cleanVal);
    overrideByStem.set(stem.toLowerCase(), cleanVal);
  }

  await fs.mkdir(outDir, { recursive: true });

  // Build final assets map:
  //   1. Prefer explicit `assetUrls` override
  //   2. Else if `embedAssets: true`, inline local files as compact data URIs (cached per file path!)
  //   3. Else copy local files to `<outDir>/assets/` (when outDir !== buildDir) and link `./assets/<name>`
  const finalAssets = {};
  const dataUriCache = new Map();
  const copiedFiles = new Set();

  for (const [key, rawVal] of Object.entries(rawBuildAssets)) {
    const keyBase = path.basename(key);
    const keyStem = path.parse(keyBase).name;
    const override =
      overrideByKey.get(key) ||
      overrideByKey.get(keyBase) ||
      overrideByStem.get(keyStem) ||
      overrideByStem.get(keyStem.toLowerCase());

    if (override) {
      finalAssets[key] = override;
      continue;
    }

    if (/^data:/i.test(String(rawVal || ""))) {
      finalAssets[key] = rawVal;
      continue;
    }

    const localPath = fileUrlToLocalPath(rawVal, absBuildDir);
    if (!localPath) continue;

    if (embedAssets) {
      let uri = dataUriCache.get(localPath);
      if (!uri) {
        uri = await fileToDataUri(localPath, "image/png");
        dataUriCache.set(localPath, uri);
      }
      finalAssets[key] = uri;
    } else {
      const fname = path.basename(localPath);
      if (path.resolve(outDir) !== absBuildDir && !copiedFiles.has(localPath)) {
        const destAssetsDir = path.join(outDir, "assets");
        await fs.mkdir(destAssetsDir, { recursive: true });
        await fs.copyFile(localPath, path.join(destAssetsDir, fname));
        copiedFiles.add(localPath);
      }
      finalAssets[key] = `./assets/${fname}`;
    }
  }

  // Also pass through any explicit `assetUrls` keys that weren't in `buildDir/assets/`
  for (const [k, v] of Object.entries(assetUrls || {})) {
    const cleanVal = String(v || "").trim();
    if (!k || !cleanVal || isRemoteHttpUrl(cleanVal)) continue;
    if (!finalAssets[k]) finalAssets[k] = cleanVal;
  }

  // Resolve cover thumbnail (`thumbnail_16x9.jpg`) using resolved Head/Tail contract so CLI & Studio match
  const resolvedSlidesHT = resolveHeadTailConfig({
    slidesHead: slidesHead || manifest?.headTail?.slides?.head || blueprint?.headTail?.slides?.head || "auto",
    slidesTail: slidesTail || manifest?.headTail?.slides?.tail || blueprint?.headTail?.slides?.tail || "auto",
    vibe,
    title: manifest?.title || blueprint?.title || "",
    domain: manifest?.thumbnailHook?.kicker || "",
    includeCover,
  });
  const effectiveIncludeCover = resolvedSlidesHT.slides.includeCover;

  let coverDataUri = "";
  const coverOverride =
    overrideByKey.get("cover") ||
    overrideByKey.get("thumbnail_16x9") ||
    overrideByKey.get("thumbnail_16x9.jpg") ||
    overrideByStem.get("thumbnail_16x9");
  const thumbPath = path.join(absBuildDir, "thumbnail_16x9.jpg");

  if (coverOverride) {
    coverDataUri = coverOverride;
  } else if (effectiveIncludeCover && fsSync.existsSync(thumbPath) && fsSync.statSync(thumbPath).isFile()) {
    if (embedAssets) {
      coverDataUri = await fileToDataUri(thumbPath, "image/jpeg");
    } else {
      if (path.resolve(outDir) !== absBuildDir) {
        await fs.copyFile(thumbPath, path.join(outDir, "thumbnail_16x9.jpg"));
      }
      coverDataUri = "./thumbnail_16x9.jpg";
    }
  }

  // Resolve `audioSrc`: explicit -> embedAudio base64 -> copy & link `./narration.mp3`
  let resolvedAudioSrc = "";
  const narrationPath = path.join(absBuildDir, "narration.mp3");
  if (audioSrc && String(audioSrc).trim()) {
    const explicit = String(audioSrc).trim();
    if (!isRemoteHttpUrl(explicit)) resolvedAudioSrc = explicit;
  } else if (fsSync.existsSync(narrationPath) && fsSync.statSync(narrationPath).isFile()) {
    if (embedAudio) {
      resolvedAudioSrc = await fileToDataUri(narrationPath, "audio/mpeg");
    } else {
      if (path.resolve(outDir) !== absBuildDir) {
        await fs.copyFile(narrationPath, path.join(outDir, "narration.mp3"));
      }
      resolvedAudioSrc = "./narration.mp3";
    }
  }

  // Assemble timeline scenes, chunks, wordMaps, sceneCodes, fnNames
  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  const wordMaps = [];
  const sceneCodes = [];
  const fnNames = [];

  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const bpSc = (blueprint?.scenes || []).find((b) => b.id === sc.id) || blueprint?.scenes?.[i] || {};
    const manSc = (manifest?.scenes || []).find((m) => m.id === sc.id) || manifest?.scenes?.[i] || {};
    const aud = scenesAudio[i] || {};
    const dur = Math.max(0.5, Number(sc.durationSec || aud.durationSec || manSc.durationSec || 10));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + dur).toFixed(3));
    const beatStarts =
      Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
        ? sc.beatStarts.map((n) => Number(n) || 0)
        : Array.isArray(aud.beatStarts) && aud.beatStarts.length >= 2
          ? aud.beatStarts.map((n) => Number(n) || 0)
          : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];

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

    const narration = stripUrlsForCsp(sc.narration || bpSc.narration || manSc.narration || "");
    const beatCues = extractBeatCues({
      beatStarts,
      durationSec: dur,
      chunks: rawChunks,
      blueprintBeats: bpSc.beats || [],
      narration,
    });

    timelineScenes.push({
      id: sc.id || `s${i + 1}`,
      layout: sc.layout || bpSc.layout || manSc.layout || "chambers",
      narrativeRole: stripUrlsForCsp(sc.narrativeRole || bpSc.narrativeRole || manSc.narrativeRole || ""),
      fnName: sc.fnName || manSc.fnName,
      shortLabel: stripUrlsForCsp(sc.shortLabel || bpSc.shortLabel || manSc.shortLabel || `Scene ${i + 1}`),
      narration,
      mustShowExact: dedupeStrings(sc.mustShowExact || bpSc.mustShowExact || []),
      beatStarts,
      beatTargets: computeBeatTargets(beatStarts, dur),
      beatCues,
      s: start,
      e: end,
      durationSec: Number(dur.toFixed(3)),
    });

    wordMaps.push(sc.wordMap || aud.wordMap || {});
    sceneCodes.push(String(sc.code || sc.sceneCode || ""));
    fnNames.push(String(sc.fnName || manSc.fnName || ""));
    cursor += dur;
  }

  const title = stripUrlsForCsp(
    manifest?.title ||
      blueprint?.title ||
      manifest?.thumbnailHook?.headline ||
      path.basename(absBuildDir).replace(/[_-]+/g, " ")
  );
  const domain = stripUrlsForCsp(manifest?.thumbnailHook?.kicker || "");
  const hookLine = stripUrlsForCsp(
    manifest?.thumbnailHook?.subline || manifest?.hookStrategy || blueprint?.hookStrategy || ""
  );
  const keyMetric = stripUrlsForCsp(manifest?.thumbnailHook?.heroMetric || "");

  const bundle = compileSlidesDeckBundle({
    mountId,
    title,
    domain,
    themeId: themeSpec.id,
    themeName: manifest?.theme || blueprint?.chosenTheme?.name || themeSpec.name,
    themeBackdrop: themeSpec.backdrop || "#f5edd9",
    captionTheme: toneLock.captionTheme || "precision",
    sfxProfile: toneLock.sfxProfile || null,
    themeAccent: toneLock.accentPrimary || "#0f766e",
    themeAlert: toneLock.alertColor || "#fb5a6a",
    themeWin: toneLock.winColor || "#2dd4bf",
    vibe,
    defaultViewport,
    audioSrc: resolvedAudioSrc,
    coverDataUri,
    hookLine,
    keyMetric,
    assets: finalAssets,
    timelineScenes,
    mergedChunks,
    wordMaps,
    sceneCodes,
    fnNames,
    heroAssets: Array.isArray(cache?.heroAssets) ? cache.heroAssets : [],
    includeCover,
    slidesHead: slidesHead || manifest?.headTail?.slides?.head || blueprint?.headTail?.slides?.head || "auto",
    slidesTail: slidesTail || manifest?.headTail?.slides?.tail || blueprint?.headTail?.slides?.tail || "auto",
    closingPayoff: manifest?.closingPayoff || blueprint?.closingPayoff || "",
  });

  const html = compileStandaloneSlidesHtml(bundle, { title });
  await fs.writeFile(absOutPath, html, "utf8");

  const slideCount = Number(bundle.slideCount || timelineScenes.length);
  const bytes = Buffer.byteLength(html, "utf8");
  const renderSec = Number(((Date.now() - t0) / 1000).toFixed(2));

  return {
    ok: true,
    format: "slides",
    outPath: absOutPath,
    slideCount,
    includeCover: bundle.includeCover,
    slidesHead: bundle.slidesHead,
    slidesTail: bundle.slidesTail,
    bytes,
    embedAssets: Boolean(embedAssets),
    renderSec,
  };
}
