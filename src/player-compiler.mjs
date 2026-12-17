/**
 * impulse/src/player-compiler.mjs — Compiles Impulse videos into (Apache-2.0):
 *   1. Standalone zero-dependency Unified Swiss Responsive HTML5+SVG+Canvas+Media Player (`player.html`)
 *   2. Drop-in CSP-safe Embed Bundle (`pharos_embed.json`) with:
 *      - Unified Swiss player shell (cover poster + 52x52 play badge, 42px quiet transport rail,
 *        floating Settings Popover Drawer for Speed/View/SFX/X-Ray/telemetry, numbered 01/02/03 chapter strip)
 *      - Auto-responsive ResizeObserver mode + manual Desktop 16:9 / Tablet 4:3 / Mobile 9:16 toggle
 *      - Vibe-aware retention chrome: Top Zeigarnik Progress Rail + Selective Kinetic Word-Pop Captions
 *        (for `punchy` & `doomscroll` vibes) + Shorts Procedural Web Audio SFX (thump, pop, whoosh, ding)
 *      - 60fps PLL audio clock starting cleanly at 0:00 with 0.75x / 1x / 1.25x / 1.5x speed control
 *      - Smooth scene crossfades & micro impact punches + X-Ray-gated HUD
 *      - Keyboard shortcuts (Space, Left/Right seek, 1-9 scenes, Escape closes settings) + Live DOM X-Ray
 */
import { MOTION_KIT_BROWSER_SOURCE, resolveSfxProfile } from "./motion-kit.mjs";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJson(obj) {
  return JSON.stringify(obj).replace(/<\/script/gi, "<\\/script");
}

function playerIconSvg(kind, cls = "imp-pl-ic") {
  const head = `<svg class="${cls}" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true">`;
  if (kind === "sliders") {
    return `${head}<line x1="2" y1="4" x2="14" y2="4"/><rect x="9" y="2.5" width="3" height="3" fill="var(--imp-pl-surface)"/><line x1="2" y1="8" x2="14" y2="8"/><rect x="4" y="6.5" width="3" height="3" fill="var(--imp-pl-surface)"/><line x1="2" y1="12" x2="14" y2="12"/><rect x="8" y="10.5" width="3" height="3" fill="var(--imp-pl-surface)"/></svg>`;
  }
  if (kind === "speed") {
    return `${head}<path d="M2.5 11.5a5.5 5.5 0 1 1 11 0"/><line x1="8" y1="10.5" x2="11.2" y2="6.8"/><circle cx="8" cy="10.5" r="1" fill="currentColor" stroke="none"/></svg>`;
  }
  if (kind === "auto") {
    return `${head}<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>`;
  }
  if (kind === "desktop") {
    return `${head}<rect x="2" y="3.5" width="12" height="7.5"/><line x1="5.5" y1="13" x2="10.5" y2="13"/></svg>`;
  }
  if (kind === "tablet") {
    return `${head}<rect x="3" y="2.5" width="10" height="11"/><line x1="7.2" y1="11.2" x2="8.8" y2="11.2"/></svg>`;
  }
  if (kind === "mobile") {
    return `${head}<rect x="4.5" y="2" width="7" height="12"/><line x1="7.2" y1="11.8" x2="8.8" y2="11.8"/></svg>`;
  }
  if (kind === "sfx-on") {
    return `${head}<polygon points="2.5,6 5.5,6 9,3 9,13 5.5,10 2.5,10" fill="currentColor" stroke="none"/><path d="M11.2 5.6a3.2 3.2 0 0 1 0 4.8"/><path d="M13.1 3.8a5.8 5.8 0 0 1 0 8.4"/></svg>`;
  }
  if (kind === "sfx-off") {
    return `${head}<polygon points="2.5,6 5.5,6 9,3 9,13 5.5,10 2.5,10" fill="currentColor" stroke="none"/><line x1="11" y1="5.5" x2="14.5" y2="10.5"/><line x1="14.5" y1="5.5" x2="11" y2="10.5"/></svg>`;
  }
  if (kind === "xray") {
    return `${head}<rect x="2.5" y="2.5" width="11" height="11"/><line x1="2.5" y1="8" x2="13.5" y2="8"/><line x1="8" y1="2.5" x2="8" y2="13.5"/></svg>`;
  }
  if (kind === "fs-enter") {
    return `${head}<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>`;
  }
  if (kind === "fs-exit") {
    return `${head}<path d="M6 2.5V6H2.5M10 2.5V6h3.5M13.5 10H10v3.5M2.5 10H6v3.5"/></svg>`;
  }
  if (kind === "replay") {
    return `${head}<path d="M3.2 8a4.8 4.8 0 1 0 1.4-3.4L2.8 6.4"/><path d="M2.8 2.8v3.6h3.6"/></svg>`;
  }
  return `${head}</svg>`;
}

function extractClosingTakeaway(timelineScenes = [], fallbackTitle = "") {
  const last = Array.isArray(timelineScenes) && timelineScenes.length ? timelineScenes[timelineScenes.length - 1] : null;
  const raw = String(last?.narration || "").replace(/\s+/g, " ").trim();
  if (raw) {
    const sentences = raw.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    const pick = sentences[sentences.length - 1] || raw;
    if (pick.length >= 12) return pick.length > 165 ? pick.slice(0, 162).trim() + "…" : pick;
  }
  return String(fallbackTitle || "").trim();
}

function isDarkHexColor(hex) {
  const m = String(hex || "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return false;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
}

export function compilePharosEmbedBundle({
  mountId = "imp",
  title,
  themeId = "",
  themeName = "",
  themeBackdrop = "#f5edd9",
  captionTheme = "precision",
  sfxProfile = null,
  themeAccent = "#0f766e",
  themeAlert = "#fb5a6a",
  themeWin = "#2dd4bf",
  vibe = "editorial",
  defaultViewport = "auto",
  audioSrc,
  posterDesktop = "",
  posterMobile = "",
  assets = {},
  durationSec,
  timelineScenes,
  mergedChunks,
  wordMaps,
  sceneCodes,
  fnNames,
  telemetryLine = "",
}) {
  const isKinetic = vibe === "punchy" || vibe === "doomscroll";
  const capTheme = captionTheme || "precision";
  const resolvedSfxProfile = resolveSfxProfile(themeId || sfxProfile || (isKinetic ? "default" : "editorial_paper"));
  const effSfxLegacy = typeof sfxProfile === "string" ? sfxProfile : (isKinetic ? "pop_zine" : "editorial");
  const capAccent = capTheme === "arcade_hud" ? "#2dd4bf" : capTheme === "sketch_doodle" ? "#fde047" : "#facc15";
  const capBorder = capTheme === "arcade_hud" ? "#38bdf8" : capTheme === "pop_zine" ? "#141413" : capTheme === "sketch_doodle" ? "#1e293b" : "rgba(250, 248, 245, 0.28)";
  const closingTakeaway = extractClosingTakeaway(timelineScenes, title);
  const stageIsDark = isDarkHexColor(themeBackdrop);
  const lastChunk = Array.isArray(mergedChunks) && mergedChunks.length ? mergedChunks[mergedChunks.length - 1] : null;
  const lastSpeechEnd = lastChunk && Number.isFinite(Number(lastChunk.e))
    ? Number(lastChunk.e)
    : Math.max(0, Number(durationSec || 0) - 0.85);
  const payload = {
    audioSrc,
    posterDesktop: posterDesktop || "",
    posterMobile: posterMobile || "",
    assets: assets || {},
    title: title || "",
    closingTakeaway,
    lastSpeechEnd,
    themeId: themeId || "",
    themeName: themeName || "",
    captionTheme: capTheme,
    sfxProfile: resolvedSfxProfile,
    sfxLegacyProfile: effSfxLegacy,
    themeAccent,
    themeAlert,
    themeWin,
    vibe,
    defaultViewport,
    durationSec,
    scenes: timelineScenes,
    chunks: mergedChunks,
    wordMaps,
  };

  const css = `
.${mountId}-wrap {
  --imp-pl-bg: var(--bg, #ffffff);
  --imp-pl-surface: var(--tint, #fafafa);
  --imp-pl-subtle: #f2f2f2;
  --imp-pl-ink: var(--ink, #111111);
  --imp-pl-mute: var(--mute, #555555);
  --imp-pl-faint: #666666;
  --imp-pl-rule: var(--rule, #e5e5e5);
  --imp-pl-border: var(--rule-strong, #cccccc);
  --imp-pl-accent: var(--accent, #0f766e);
  --imp-pl-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  box-sizing: border-box;
  position: relative;
  margin: 16px 0 12px;
  border: 1px solid var(--imp-pl-border);
  border-radius: 2px;
  background: var(--imp-pl-bg);
  overflow: visible;
  outline: none;
  container-type: inline-size;
  font-family: "Helvetica Neue", Helvetica, Inter, "Segoe UI", Roboto, Arial, system-ui, sans-serif;
  color: var(--imp-pl-ink);
}
html.dark .${mountId}-wrap {
  --imp-pl-bg: #0d1117;
  --imp-pl-surface: #131924;
  --imp-pl-subtle: #1b2433;
  --imp-pl-ink: #ededed;
  --imp-pl-mute: #a3a3a3;
  --imp-pl-faint: #939393;
  --imp-pl-rule: #212b3a;
  --imp-pl-border: #334155;
  --imp-pl-accent: #2dd4bf;
  --imp-pl-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
}
.${mountId}-wrap:focus-visible { box-shadow: inset 0 0 0 2px var(--imp-pl-accent); }
.${mountId}-frame { margin: 0 auto; position: relative; border: 0; border-radius: 2px 2px 0 0; overflow: hidden; background: ${themeBackdrop}; transition: max-width 0.2s ease; }
.${mountId}-frame:not(.desktop) { border-left: 1px solid var(--imp-pl-rule); border-right: 1px solid var(--imp-pl-rule); border-radius: 0; }
.${mountId}-frame.desktop { width: 100%; aspect-ratio: 16 / 9; }
.${mountId}-frame.tablet { max-width: 660px; aspect-ratio: 4 / 3; }
.${mountId}-frame.mobile { max-width: 340px; aspect-ratio: 9 / 16; }
.${mountId}-stage-inner { width: 100%; height: 100%; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1); transform-origin: center center; }
.${mountId}-stage-inner.punch { transform: scale(1.018); }
.${mountId}-cover {
  box-sizing: border-box;
  position: absolute;
  inset: 0;
  z-index: 8;
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: #111111;
  cursor: pointer;
  overflow: hidden;
}
.${mountId}-cover[hidden] { display: none !important; }
.${mountId}-cover::after { content: ""; position: absolute; inset: 0; z-index: 1; background: rgba(17, 17, 17, 0.16); transition: background-color 0.15s ease; pointer-events: none; }
.${mountId}-cover:hover::after, .${mountId}-cover:focus-visible::after { background: rgba(17, 17, 17, 0.26); }
.${mountId}-cover-img { position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.${mountId}-cover-play {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 2px;
  background: rgba(17, 17, 17, 0.88);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.32);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
  transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.14s ease;
  pointer-events: none;
}
.${mountId}-cover-play::before { content: ""; display: block; width: 15px; height: 18px; margin-left: 3px; background: currentColor; clip-path: polygon(10% 4%, 96% 50%, 10% 96%); }
.${mountId}-cover:hover .${mountId}-cover-play, .${mountId}-cover:focus-visible .${mountId}-cover-play { background: var(--imp-pl-accent); border-color: var(--imp-pl-accent); color: #ffffff; transform: scale(1.04); }
.${mountId}-endcard {
  box-sizing: border-box;
  position: absolute;
  inset: 0;
  z-index: 7;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 28px;
  background: ${stageIsDark ? "rgba(8, 12, 20, 0.82)" : "rgba(250, 248, 244, 0.88)"};
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.${mountId}-endcard[data-open="1"] { opacity: 1; pointer-events: auto; }
.${mountId}-endcard[hidden] { display: none; }
.${mountId}-endbox {
  box-sizing: border-box;
  max-width: 560px;
  width: 100%;
  padding: 22px 24px 20px;
  border-radius: 3px;
  border: 1px solid ${stageIsDark ? "rgba(255, 255, 255, 0.14)" : "rgba(20, 20, 19, 0.14)"};
  background: ${stageIsDark ? "rgba(15, 21, 33, 0.94)" : "rgba(255, 255, 255, 0.96)"};
  color: ${stageIsDark ? "#f8fafc" : "#141413"};
  box-shadow: ${stageIsDark ? "0 18px 44px rgba(0, 0, 0, 0.55)" : "0 14px 36px rgba(20, 20, 19, 0.12)"};
  transform: translateY(8px);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}
.${mountId}-endcard[data-open="1"] .${mountId}-endbox { transform: translateY(0); }
.${mountId}-end-kicker {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${stageIsDark ? themeWin : themeAccent};
  margin-bottom: 10px;
}
.${mountId}-end-kicker::before {
  content: "";
  display: inline-block;
  width: 18px;
  height: 2px;
  background: currentColor;
}
.${mountId}-end-quote {
  margin: 0 0 10px;
  font-size: clamp(16px, 2.4cqi, 22px);
  font-weight: 700;
  line-height: 1.32;
  letter-spacing: -0.015em;
  color: ${stageIsDark ? "#f8fafc" : "#141413"};
}
.${mountId}-end-sub {
  margin: 0 0 18px;
  font-size: 12px;
  line-height: 1.4;
  color: ${stageIsDark ? "#94a3b8" : "#57534e"};
}
.${mountId}-end-actions { display: flex; align-items: center; gap: 10px; }
.${mountId}-replay {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 2px;
  border: 1px solid ${stageIsDark ? themeWin : themeAccent};
  background: ${stageIsDark ? themeWin : themeAccent};
  color: ${stageIsDark ? "#061519" : "#ffffff"};
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.${mountId}-replay:hover { opacity: 0.92; transform: translateY(-1px); }
.${mountId}-replay:focus-visible { outline: 2px solid ${stageIsDark ? "#ffffff" : "#141413"}; outline-offset: 2px; }
.${mountId}-frame.mobile .${mountId}-endcard { padding: 16px; }
.${mountId}-frame.mobile .${mountId}-endbox { padding: 18px 16px 16px; }
.${mountId}-frame.mobile .${mountId}-end-quote { font-size: 16.5px; }
.${mountId}-cover:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: -2px; }
.${mountId}-prog-track { position: absolute; left: 0; right: 0; top: 0; height: 3px; z-index: 6; background: rgba(15, 23, 42, 0.32); pointer-events: none; }
.${mountId}-prog-bar { height: 100%; width: 0%; background: #fb5a6a; transition: background-color 0.22s ease; }
.${mountId}-xray { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; display: none; z-index: 4; }
.${mountId}-xray.on { display: block; }
.${mountId}-hud { display: none; position: absolute; top: 8px; right: 10px; z-index: 5; background: rgba(15, 23, 42, 0.84); color: #f8fafc; border-radius: 2px; padding: 3px 8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.71rem; pointer-events: none; }
.${mountId}-wrap[data-imp-xray="1"] .${mountId}-hud { display: block; }
.${mountId}-sub { position: absolute; left: 4%; right: 4%; bottom: 10px; z-index: 5; display: flex; justify-content: center; pointer-events: none; transition: opacity 140ms ease; }
.${mountId}-sub.cc-off { opacity: 0 !important; pointer-events: none; }
.${mountId}-pill { background: rgba(12, 16, 26, 0.92); color: #f8fafc; border: 1px solid rgba(148, 163, 184, 0.35); border-radius: 2px; padding: 6px 13px; font-size: 0.87rem; font-weight: 600; line-height: 1.32; letter-spacing: 0.005em; text-align: center; }
.${mountId}-kcap { background: rgba(9, 13, 24, 0.92); color: #f8fafc; border: 1.5px solid var(--imp-cap-border, rgba(251, 191, 36, 0.45)); border-radius: 2px; padding: 6px 14px; font-size: 0.94rem; font-weight: 800; letter-spacing: 0.01em; text-align: center; line-height: 1.28; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35); }
.${mountId}-kcap.ct-pop_zine { background: #141413; color: #fef7d6; border-width: 2.5px; border-radius: 0; box-shadow: 3px 3px 0 #141413; font-weight: 900; }
.${mountId}-kcap.ct-arcade_hud { background: #0b1120; color: #e2e8f0; border-width: 2px; border-radius: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9rem; }
.${mountId}-kcap.ct-sketch_doodle { background: #1e293b; color: #f8fafc; border-width: 2px; border-radius: 3px; font-weight: 700; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22); }
.${mountId}-kcap.ct-editorial_collage { background: #1c1917; color: #faf8f5; border-width: 1px; border-radius: 1px; font-weight: 700; box-shadow: 0 3px 12px rgba(28, 25, 23, 0.28); }
.${mountId}-w { opacity: 0.66; margin: 0 2px; display: inline-block; transition: color 110ms ease, opacity 110ms ease, transform 110ms cubic-bezier(0.22, 1, 0.36, 1); }
.${mountId}-w.past { opacity: 0.92; }
.${mountId}-w.now { opacity: 1; color: var(--imp-cap-hi, #fbbf24); font-weight: 700; transform: none; text-decoration: none; }
.${mountId}-kcap .${mountId}-w { opacity: 0.7; margin: 0 2.5px; text-decoration: none; }
.${mountId}-kcap .${mountId}-w.past { opacity: 0.94; }
.${mountId}-kcap .${mountId}-w.now { opacity: 1; color: var(--imp-cap-hi, #ffffff); transform: scale(1.03); text-decoration: none; }
.${mountId}-kcap .${mountId}-w.now.pwr { color: var(--imp-cap-hi, #fbbf24); transform: scale(1.03); }
.${mountId}-kcap .${mountId}-w.now.alert { color: #fb7185; transform: scale(1.03); }
.${mountId}-kcap .${mountId}-w.now.win { color: #2dd4bf; transform: scale(1.03); }
.${mountId}-wrap[data-imp-vibe="doomscroll"] .${mountId}-kcap .${mountId}-w.now { transform: scale(1.06); }
.${mountId}-wrap[data-imp-vibe="doomscroll"] .${mountId}-kcap .${mountId}-w.now.pwr,
.${mountId}-wrap[data-imp-vibe="doomscroll"] .${mountId}-kcap .${mountId}-w.now.alert,
.${mountId}-wrap[data-imp-vibe="doomscroll"] .${mountId}-kcap .${mountId}-w.now.win { transform: scale(1.07); }

.${mountId}-ctrl {
  box-sizing: border-box;
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  height: 42px;
  margin: 0;
  padding: 0 12px;
  border: 0;
  border-top: 1px solid var(--imp-pl-rule);
  border-radius: 0;
  background: var(--imp-pl-surface);
}
.${mountId}-play {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  flex: 0 0 32px;
  width: 32px;
  height: 28px;
  min-width: 32px;
  padding: 0;
  font-size: 0;
  line-height: 0;
  color: var(--imp-pl-bg);
  background: var(--imp-pl-ink);
  border: 1px solid var(--imp-pl-ink);
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.12s ease, background-color 0.12s ease, color 0.12s ease;
}
.${mountId}-play::before { content: ""; display: block; width: 10px; height: 12px; background: currentColor; clip-path: polygon(12% 4%, 96% 50%, 12% 96%); }
.${mountId}-play[data-imp-playing="1"]::before, .${mountId}-play[data-imp-playing="1"]::after { content: ""; display: block; width: 3px; height: 11px; background: currentColor; clip-path: none; }
.${mountId}-play:hover { opacity: 0.88; }
.${mountId}-play[data-imp-playing="1"] { color: var(--imp-pl-ink); background: var(--imp-pl-bg); border-color: var(--imp-pl-ink); }
.${mountId}-play:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: 1px; }

.${mountId}-scrub {
  -webkit-appearance: none;
  appearance: none;
  flex: 1 1 60px;
  min-width: 60px;
  height: 20px;
  margin: 0;
  background: none;
  cursor: pointer;
  accent-color: var(--imp-pl-ink);
}
.${mountId}-scrub::-webkit-slider-runnable-track { height: 2px; background: var(--imp-pl-border); border-radius: 0; }
.${mountId}-scrub::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; margin-top: -4px; border-radius: 1px; border: 0; background: var(--imp-pl-ink); transition: background-color 0.12s ease; }
.${mountId}-scrub:hover::-webkit-slider-thumb, .${mountId}-scrub:focus-visible::-webkit-slider-thumb { background: var(--imp-pl-accent); }
.${mountId}-scrub::-moz-range-track { height: 2px; background: var(--imp-pl-border); border-radius: 0; border: 0; }
.${mountId}-scrub::-moz-range-thumb { width: 10px; height: 10px; border-radius: 1px; border: 0; background: var(--imp-pl-ink); }
.${mountId}-time { flex: 0 0 auto; min-width: 72px; text-align: right; font-family: inherit; font-size: 12px; font-weight: 400; color: var(--imp-pl-faint); font-variant-numeric: tabular-nums; white-space: nowrap; }

.${mountId}-ccbtn {
  box-sizing: border-box;
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 28px;
  height: 28px;
  padding: 0 5px;
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: var(--imp-pl-mute);
  background: none;
  border: 1px solid transparent;
  border-radius: 2px;
  cursor: pointer;
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
}
.${mountId}-ccbtn:hover { color: var(--imp-pl-ink); border-color: var(--imp-pl-border); background: var(--imp-pl-bg); }
.${mountId}-ccbtn.active, .${mountId}-ccbtn[aria-pressed="true"] { color: var(--imp-pl-ink); border-color: var(--imp-pl-border); background: var(--imp-pl-subtle); }
.${mountId}-ccbtn:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: 1px; }
.${mountId}-optbtn {
  position: relative;
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--imp-pl-mute);
  background: none;
  border: 1px solid transparent;
  border-radius: 2px;
  cursor: pointer;
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
}
.${mountId}-optbtn:hover, .${mountId}-optbtn[aria-expanded="true"], .${mountId}-fsbtn:hover { color: var(--imp-pl-ink); border-color: var(--imp-pl-border); background: var(--imp-pl-bg); }
.${mountId}-optbtn[data-imp-has-custom="1"]::after { content: ""; position: absolute; top: 4px; right: 4px; width: 4px; height: 4px; border-radius: 0; background: var(--imp-pl-accent); }
.${mountId}-optbtn:focus-visible, .${mountId}-fsbtn:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: 1px; }
.${mountId}-fsbtn {
  box-sizing: border-box;
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--imp-pl-mute);
  background: none;
  border: 1px solid transparent;
  border-radius: 2px;
  cursor: pointer;
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
}
.${mountId}-wrap .imp-pl-ic { display: block; width: 14px; height: 14px; flex: 0 0 auto; pointer-events: none; }
.${mountId}-wrap:fullscreen, .${mountId}-wrap:-webkit-full-screen {
  --imp-pl-bg: #0d1117;
  --imp-pl-surface: #131924;
  --imp-pl-subtle: #1b2433;
  --imp-pl-ink: #ededed;
  --imp-pl-mute: #a3a3a3;
  --imp-pl-faint: #939393;
  --imp-pl-rule: #212b3a;
  --imp-pl-border: #334155;
  --imp-pl-accent: #2dd4bf;
  width: 100vw;
  height: 100vh;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: #06080c;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.${mountId}-wrap:fullscreen .${mountId}-frame, .${mountId}-wrap:-webkit-full-screen .${mountId}-frame {
  margin: auto;
  max-width: none;
  border: 0;
  border-radius: 0;
}
.${mountId}-wrap:fullscreen .${mountId}-frame.desktop, .${mountId}-wrap:-webkit-full-screen .${mountId}-frame.desktop {
  width: min(100vw, calc((100vh - 42px) * 16 / 9));
  height: min(calc(100vh - 42px), calc(100vw * 9 / 16));
}
.${mountId}-wrap:fullscreen .${mountId}-frame.tablet, .${mountId}-wrap:-webkit-full-screen .${mountId}-frame.tablet {
  width: min(100vw, calc((100vh - 42px) * 4 / 3));
  height: min(calc(100vh - 42px), calc(100vw * 3 / 4));
}
.${mountId}-wrap:fullscreen .${mountId}-frame.mobile, .${mountId}-wrap:-webkit-full-screen .${mountId}-frame.mobile {
  width: min(100vw, calc((100vh - 42px) * 9 / 16));
  height: min(calc(100vh - 42px), calc(100vw * 16 / 9));
}
.${mountId}-wrap:fullscreen .${mountId}-scenes, .${mountId}-wrap:-webkit-full-screen .${mountId}-scenes { display: none; }
.${mountId}-wrap:fullscreen .${mountId}-ctrl, .${mountId}-wrap:-webkit-full-screen .${mountId}-ctrl { flex: 0 0 42px; width: 100%; }

.${mountId}-drawer {
  box-sizing: border-box;
  position: absolute;
  right: 12px;
  bottom: calc(100% + 6px);
  z-index: 25;
  width: 276px;
  max-width: calc(100% - 24px);
  max-height: 300px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 10px;
  border: 1px solid var(--imp-pl-border);
  border-radius: 2px;
  background: var(--imp-pl-bg);
  box-shadow: var(--imp-pl-shadow);
}
.${mountId}-drawer[hidden] { display: none !important; }
.${mountId}-dsec { display: flex; flex-direction: column; gap: 5px; }
.${mountId}-dhead { display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--imp-pl-mute); }
.${mountId}-dhead .imp-pl-ic { width: 13px; height: 13px; }
.${mountId}-grid4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; }
.${mountId}-tb { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 8px 0 0; border-top: 1px solid var(--imp-pl-rule); }
.${mountId}-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding-top: 6px; border-top: 1px solid var(--imp-pl-rule); }
.${mountId}-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 26px;
  padding: 0 6px;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 400;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--imp-pl-mute);
  background: none;
  border: 1px solid var(--imp-pl-rule);
  border-radius: 2px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
}
.${mountId}-grid4 .${mountId}-btn { padding: 0 4px; gap: 3px; }
.${mountId}-btn .imp-pl-ic { width: 12px; height: 12px; }
.${mountId}-btn:hover { color: var(--imp-pl-ink); border-color: var(--imp-pl-border); background: var(--imp-pl-surface); }
.${mountId}-btn.active, .${mountId}-btn[aria-pressed="true"] { color: var(--imp-pl-ink); font-weight: 600; background: var(--imp-pl-subtle); border-color: var(--imp-pl-ink); }
.${mountId}-btn:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: 1px; }
.${mountId}-vbadge { margin: 0; padding: 0; font-size: 11px; font-weight: 400; color: var(--imp-pl-faint); }
.${mountId}-meta { margin: 0; padding: 6px 0 0; border-top: 1px solid var(--imp-pl-rule); font-size: 11px; line-height: 1.4; color: var(--imp-pl-faint); }

.${mountId}-scenes { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; margin: 0; padding: 0; border: 0; border-top: 1px solid var(--imp-pl-rule); border-radius: 0 0 2px 2px; overflow: hidden; background: var(--imp-pl-bg); }
.${mountId}-scenes[data-imp-cols="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.${mountId}-sc {
  box-sizing: border-box;
  appearance: none;
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
  width: 100%;
  margin: 0;
  padding: 8px 14px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.4;
  text-align: left;
  color: var(--imp-pl-mute);
  background: none;
  border: 0;
  border-bottom: 1px solid var(--imp-pl-rule);
  border-radius: 0;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease, box-shadow 0.12s ease;
}
.${mountId}-scenes:not([data-imp-cols="2"]) .${mountId}-sc:last-child { border-bottom: 0; }
.${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(even) { border-left: 1px solid var(--imp-pl-rule); }
.${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:last-child, .${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(odd):nth-last-child(2) { border-bottom: 0; }
.${mountId}-sc:hover { color: var(--imp-pl-ink); background: var(--imp-pl-surface); }
.${mountId}-sc:focus-visible { outline: 2px solid var(--imp-pl-accent); outline-offset: -2px; }
.${mountId}-sc.active, .${mountId}-sc[aria-current="step"] { color: var(--imp-pl-ink); font-weight: 600; background: var(--imp-pl-subtle); box-shadow: inset 2px 0 0 var(--imp-pl-accent); }
.${mountId}-ch-idx { font-size: 11.5px; font-weight: 600; color: var(--imp-pl-faint); font-variant-numeric: tabular-nums; }
.${mountId}-sc.active .${mountId}-ch-idx, .${mountId}-sc[aria-current="step"] .${mountId}-ch-idx { color: var(--imp-pl-accent); }
.${mountId}-ch-lab { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.${mountId}-rate-hidden { display: none !important; }

@container (max-width: 560px) {
  .${mountId}-scenes[data-imp-cols="2"] { grid-template-columns: minmax(0, 1fr); }
  .${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(even) { border-left: 0; }
  .${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(odd):nth-last-child(2) { border-bottom: 1px solid var(--imp-pl-rule); }
}
@container (max-width: 280px) {
  .${mountId}-ctrl { gap: 4px; padding: 0 8px; }
  .${mountId}-scrub { flex: 1 1 32px; min-width: 32px; }
  .${mountId}-time { min-width: 0; font-size: 11px; }
}
@media (max-width: 640px) {
  .${mountId}-ctrl { padding: 0 10px; }
  .${mountId}-scenes[data-imp-cols="2"] { grid-template-columns: minmax(0, 1fr); }
  .${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(even) { border-left: 0; }
  .${mountId}-scenes[data-imp-cols="2"] .${mountId}-sc:nth-child(odd):nth-last-child(2) { border-bottom: 1px solid var(--imp-pl-rule); }
}
`.trim();

  const posterAttrs = [
    posterDesktop ? ` data-impulse-poster="${esc(posterDesktop)}"` : "",
    posterMobile ? ` data-impulse-poster-mobile="${esc(posterMobile)}"` : "",
  ].join("");

  const markup = `
<div class="${mountId}-wrap" id="${mountId}_wrap" data-imp-player="swiss" data-imp-vibe="${esc(vibe)}" tabindex="0" aria-label="${esc(title)} interactive player"${posterAttrs} style="--imp-cap-border:${capBorder};--imp-cap-hi:${capAccent};">
  <div id="${mountId}_frame" class="${mountId}-frame ${defaultViewport === "mobile" ? "mobile" : defaultViewport === "tablet" ? "tablet" : "desktop"}" data-pharos-player-slot="stage">
    ${isKinetic ? `<div class="${mountId}-prog-track"><div id="${mountId}_prog" class="${mountId}-prog-bar"></div></div>` : ""}
    <div id="${mountId}_stage" class="${mountId}-stage-inner"></div>
    <svg id="${mountId}_xray" class="${mountId}-xray" viewBox="0 0 960 540" aria-hidden="true"></svg>
    <div id="${mountId}_hud" class="${mountId}-hud" data-pharos-player-slot="hud">Impulse · Desktop 16:9 · Beat 1/3</div>
    <div id="${mountId}_sub" class="${mountId}-sub"></div>
    <div id="${mountId}_endCard" class="${mountId}-endcard" data-pharos-player-slot="endcard" data-open="0" hidden>
      <div class="${mountId}-endbox">
        <div class="${mountId}-end-kicker">Key Takeaway</div>
        <p class="${mountId}-end-quote">${esc(closingTakeaway)}</p>
        <p class="${mountId}-end-sub">${esc(title)}${themeName ? ` · ${esc(themeName)}` : ""}</p>
        <div class="${mountId}-end-actions">
          <button type="button" id="${mountId}_replayBtn" class="${mountId}-replay" aria-label="Replay video" title="Replay (R)">${playerIconSvg("replay")}<span>Replay</span></button>
        </div>
      </div>
    </div>
    <button type="button" id="${mountId}_cover" class="${mountId}-cover" data-pharos-player-slot="cover" aria-label="Play video" title="Play video" hidden><img id="${mountId}_coverImg" class="${mountId}-cover-img" alt="" decoding="async" /><span class="${mountId}-cover-play" aria-hidden="true"></span></button>
  </div>
  <div class="${mountId}-ctrl" id="${mountId}_ctrl" data-pharos-player-slot="controls">
    <button type="button" class="${mountId}-play" id="${mountId}_play" data-pharos-player-slot="play" data-imp-playing="0" aria-label="Play" title="Play (Space)">Play</button>
    <input type="range" id="${mountId}_scrub" class="${mountId}-scrub" data-pharos-player-slot="scrub" min="0" max="${durationSec.toFixed(2)}" step="0.05" value="0" aria-label="${esc(title)} timeline" />
    <span class="${mountId}-time" id="${mountId}_time" data-pharos-player-slot="time">0:00 / 0:00</span>
    <button type="button" class="${mountId}-ccbtn active" id="${mountId}_ccBtn" data-pharos-player-slot="captions" aria-label="Toggle captions" aria-pressed="true" title="Toggle captions (C)">CC</button>
    <button type="button" class="${mountId}-optbtn" id="${mountId}_optBtn" data-pharos-player-slot="options" aria-expanded="false" aria-controls="${mountId}_drawer" aria-label="Player settings" title="Speed &amp; display settings">${playerIconSvg("sliders")}</button>
    <button type="button" class="${mountId}-fsbtn" id="${mountId}_fsBtn" data-pharos-player-slot="fullscreen" aria-label="Fullscreen" title="Fullscreen (F)">${playerIconSvg("fs-enter")}</button>
    <div class="${mountId}-drawer" id="${mountId}_drawer" data-pharos-player-slot="drawer" role="group" aria-label="Player settings" hidden>
      <div class="${mountId}-dsec" data-pharos-player-slot="speed-row">
        <div class="${mountId}-dhead">${playerIconSvg("speed")}<span>Speed</span></div>
        <div class="${mountId}-grid4">
          <button type="button" class="${mountId}-btn" data-${mountId}-rate="0.75" aria-pressed="false">0.75&times;</button>
          <button type="button" class="${mountId}-btn active" data-${mountId}-rate="1" aria-pressed="true">1&times;</button>
          <button type="button" class="${mountId}-btn" data-${mountId}-rate="1.25" aria-pressed="false">1.25&times;</button>
          <button type="button" class="${mountId}-btn" data-${mountId}-rate="1.5" aria-pressed="false">1.5&times;</button>
        </div>
        <button type="button" class="${mountId}-rate-hidden" id="${mountId}_rate" tabindex="-1" aria-hidden="true">1x</button>
      </div>
      <div class="${mountId}-tb" data-pharos-player-slot="toolbar">
        <div class="${mountId}-dsec">
          <div class="${mountId}-dhead">${playerIconSvg("desktop")}<span>View</span></div>
          <div class="${mountId}-grid4">
            <button type="button" class="${mountId}-btn${defaultViewport === "auto" ? " active" : ""}" data-${mountId}-vp="auto" aria-pressed="${defaultViewport === "auto" ? "true" : "false"}" title="Auto viewport">${playerIconSvg("auto")}<span>Auto</span></button>
            <button type="button" class="${mountId}-btn${defaultViewport === "desktop" ? " active" : ""}" data-${mountId}-vp="desktop" aria-pressed="${defaultViewport === "desktop" ? "true" : "false"}" title="Desktop 16:9">${playerIconSvg("desktop")}<span>16:9</span></button>
            <button type="button" class="${mountId}-btn${defaultViewport === "tablet" ? " active" : ""}" data-${mountId}-vp="tablet" aria-pressed="${defaultViewport === "tablet" ? "true" : "false"}" title="Tablet 4:3">${playerIconSvg("tablet")}<span>4:3</span></button>
            <button type="button" class="${mountId}-btn${defaultViewport === "mobile" ? " active" : ""}" data-${mountId}-vp="mobile" aria-pressed="${defaultViewport === "mobile" ? "true" : "false"}" title="Mobile 9:16">${playerIconSvg("mobile")}<span>9:16</span></button>
          </div>
        </div>
        <div class="${mountId}-tools">
          <button type="button" class="${mountId}-btn active" id="${mountId}_sfxBtn" aria-pressed="true" title="Sound effects: On">${playerIconSvg("sfx-on")}<span>SFX</span></button>
          <button type="button" class="${mountId}-btn" id="${mountId}_xrayBtn" aria-pressed="false" title="Toggle Live DOM X-Ray">${playerIconSvg("xray")}<span>X-Ray</span></button>
        </div>
        ${isKinetic || themeName ? `<div class="${mountId}-vbadge">${themeName ? `${esc(themeName)} · ` : ""}Vibe: ${esc(vibe)}</div>` : ""}
      </div>
      ${telemetryLine ? `<div class="${mountId}-meta" data-pharos-player-slot="meta">${esc(telemetryLine)}</div>` : ""}
    </div>
  </div>
  <div class="${mountId}-scenes" id="${mountId}_scenes" data-pharos-player-slot="chapters"${timelineScenes.length >= 6 ? ' data-imp-cols="2"' : ""}></div>
  <audio id="${mountId}_audio" preload="metadata"></audio>
</div>
<svg id="${mountId}_nsSeed" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
`.trim();

  const script = `
(function () {
  const DATA = ${safeJson(payload)};
  const SVG_NS = document.getElementById("${mountId}_nsSeed").namespaceURI;
  const IS_KINETIC = DATA.vibe === "punchy" || DATA.vibe === "doomscroll";
  function escHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function classifyPowerWord(w) {
    const t = String(w || "").replace(/[^a-zA-Z0-9%.×x$µ°-]/g, "").toLowerCase();
    if (!t) return "";
    if (/^(waste|wasted|idle|cooked|dead|stalled|gone|trapped|burn|burns|burning|lost|broken|stuck|nothing|zero|never|stop|wait|panic|bankrupt|forfeit|unravel|clash|missed|off-size|cut|cleave|debuff)$/.test(t)) return " alert";
    if (/^(free|fixed|fast|faster|win|solved|trick|share|shared|locked|clean|saved|gains|boost|stretch|playable|protected|precision|combo|match|unlocked|freed)$/.test(t)) return " win";
    if (/\\d|%|\u00d7|\\$|gb|kb|mb|ms|fps|nm|µm|um|bp|kbp|kda|mm|ph|atp|rna|mrna|dna|crispr|cas9|pam|ebitda|dso|dio|dpo|ocf|apr|roi|bpm|hz|khz|midi|sts|ply/.test(t)) return " pwr";
    return "";
  }
  ${MOTION_KIT_BROWSER_SOURCE}
  const sfxProfile = DATA.sfxProfile || resolveImpulseSfxProfile(DATA.themeId || DATA.sfxLegacyProfile || "editorial_paper");
  const sfx = createImpulseSfx(DATA.vibe || "editorial", sfxProfile);
  const api = createImpulseApi(SVG_NS, DATA.assets || {}, sfx);
  ${sceneCodes.join("\n\n")}
  const MOUNTERS = [${fnNames.join(", ")}];

  const wrapEl = document.getElementById("${mountId}_wrap");
  const frameEl = document.getElementById("${mountId}_frame");
  const ctrlEl = document.getElementById("${mountId}_ctrl");
  const stageEl = document.getElementById("${mountId}_stage");
  const progEl = document.getElementById("${mountId}_prog");
  const xrayEl = document.getElementById("${mountId}_xray");
  const hudEl = document.getElementById("${mountId}_hud");
  const subEl = document.getElementById("${mountId}_sub");
  const endCardEl = document.getElementById("${mountId}_endCard");
  const replayBtn = document.getElementById("${mountId}_replayBtn");
  const coverBtn = document.getElementById("${mountId}_cover");
  const coverImg = document.getElementById("${mountId}_coverImg");
  const audioEl = document.getElementById("${mountId}_audio");
  const playBtn = document.getElementById("${mountId}_play");
  const rateBtn = document.getElementById("${mountId}_rate");
  const ccBtn = document.getElementById("${mountId}_ccBtn");
  const optBtn = document.getElementById("${mountId}_optBtn");
  const drawerEl = document.getElementById("${mountId}_drawer");
  const sfxBtn = document.getElementById("${mountId}_sfxBtn");
  const scrubEl = document.getElementById("${mountId}_scrub");
  const timeEl = document.getElementById("${mountId}_time");
  const scenesEl = document.getElementById("${mountId}_scenes");
  const xrayBtn = document.getElementById("${mountId}_xrayBtn");
  const fsBtn = document.getElementById("${mountId}_fsBtn");

  let captionsOn = true;
  let sfxOn = true;

  // Mark natively Swiss-skinned so external host wrappers (e.g. Pharos) never double-bind controls
  if (wrapEl) wrapEl.__pharosImpulseSkinned = true;
  if (ctrlEl) ctrlEl.__pharosImpulseCtrlSkinned = true;
  if (frameEl) frameEl.__pharosImpulseFrameSkinned = true;

  audioEl.src = DATA.audioSrc;
  const RATES = [1, 1.25, 1.5, 0.75];
  let rateIdx = 0;

  function pickAutoVp(width) {
    if (width < 520) return "mobile";
    if (width < 760) return "tablet";
    return "desktop";
  }

  const initMode = DATA.defaultViewport && DATA.defaultViewport !== "auto" ? DATA.defaultViewport : "auto";
  const initVp = initMode === "auto" ? pickAutoVp(wrapEl ? wrapEl.clientWidth || 960 : 960) : initMode;
  const st = { scIdx: -1, lastBeat: -1, lastPwrKey: "", settlePlayed: false, endCardOpen: false, sfxFired: Object.create(null), vpMode: initMode, vp: initVp, xray: false, rate: 1, ctrl: { update() {} } };
  const LAST_SPEECH_END = Number.isFinite(Number(DATA.lastSpeechEnd)) ? Number(DATA.lastSpeechEnd) : Math.max(0, DATA.durationSec - 0.85);
  const SETTLE_CUE_AT = Math.min(Math.max(0.2, DATA.durationSec - 0.14), LAST_SPEECH_END + 0.12);
  const ENDCARD_SHOW_AT = Math.min(Math.max(0.4, DATA.durationSec - 0.28), LAST_SPEECH_END + 0.48);

  function setEndCardVisible(open) {
    if (!endCardEl) return;
    const want = Boolean(open);
    if (st.endCardOpen === want && endCardEl.hidden === !want) return;
    st.endCardOpen = want;
    if (want) {
      endCardEl.hidden = false;
      requestAnimationFrame(() => { if (st.endCardOpen) endCardEl.setAttribute("data-open", "1"); });
    } else {
      endCardEl.setAttribute("data-open", "0");
      endCardEl.hidden = true;
    }
  }
  frameEl.className = "${mountId}-frame " + st.vp;

  function makeSfxIcon(on) {
    const svg = api.el("svg", { class: "imp-pl-ic", viewBox: "0 0 16 16", width: 12, height: 12, fill: "none", stroke: "currentColor", "stroke-width": "1.4", "stroke-linecap": "square", "aria-hidden": "true" });
    svg.appendChild(api.el("polygon", { points: "2.5,6 5.5,6 9,3 9,13 5.5,10 2.5,10", fill: "currentColor", stroke: "none" }));
    if (on) {
      svg.appendChild(api.el("path", { d: "M11.2 5.6a3.2 3.2 0 0 1 0 4.8" }));
      svg.appendChild(api.el("path", { d: "M13.1 3.8a5.8 5.8 0 0 1 0 8.4" }));
    } else {
      svg.appendChild(api.el("line", { x1: 11, y1: 5.5, x2: 14.5, y2: 10.5 }));
      svg.appendChild(api.el("line", { x1: 14.5, y1: 5.5, x2: 11, y2: 10.5 }));
    }
    return svg;
  }

  function syncCustomDot() {
    if (!optBtn) return;
    const hasCustom = st.xray || Math.abs(st.rate - 1) > 0.01;
    if (hasCustom) optBtn.setAttribute("data-imp-has-custom", "1");
    else optBtn.removeAttribute("data-imp-has-custom");
  }

  function resolvePosterUrls() {
    let d = String(DATA.posterDesktop || "").trim();
    let m = String(DATA.posterMobile || "").trim();
    let cur = wrapEl;
    let hops = 0;
    while (cur && cur.nodeType === 1 && hops < 6 && (!d || !m)) {
      const tag = cur.tagName ? cur.tagName.toUpperCase() : "";
      if (tag === "BODY" || tag === "HTML" || tag === "MAIN") break;
      if (!d) d = String(cur.getAttribute("data-pharos-poster") || cur.getAttribute("data-impulse-poster") || cur.getAttribute("data-poster-src") || "").trim();
      if (!m) m = String(cur.getAttribute("data-pharos-poster-mobile") || cur.getAttribute("data-impulse-poster-mobile") || "").trim();
      if (cur.hasAttribute("data-pharos-impulse") || tag === "SECTION" || tag === "ARTICLE" || tag === "FIGURE") break;
      cur = cur.parentElement;
      hops++;
    }
    const safeUrl = (u) => Boolean(u && !/[\\r\\n\\t\\x00-\\x1f]/.test(u) && !/^\\s*(?:javascript|vbscript):/i.test(u));
    return { desktop: safeUrl(d) ? d : "", mobile: safeUrl(m) ? m : "" };
  }

  const posters = resolvePosterUrls();
  const failedPosters = Object.create(null);
  let coverDismissed = !(posters.desktop || posters.mobile);
  let activePosterUrl = "";

  function dismissCover() {
    if (coverDismissed || !coverBtn) return;
    const hadFocus = Boolean(document.activeElement && (document.activeElement === coverBtn || coverBtn.contains(document.activeElement)));
    coverDismissed = true;
    coverBtn.hidden = true;
    if (hadFocus && playBtn && typeof playBtn.focus === "function") {
      try { playBtn.focus({ preventScroll: true }); } catch { try { playBtn.focus(); } catch {} }
    }
  }

  function syncCover() {
    if (coverDismissed || !coverBtn || !coverImg) return;
    const primary = st.vp === "mobile" ? (posters.mobile || posters.desktop) : (posters.desktop || posters.mobile);
    const fallback = primary === posters.mobile ? posters.desktop : posters.mobile;
    const nextUrl = (primary && !failedPosters[primary]) ? primary : (fallback && !failedPosters[fallback] ? fallback : "");
    if (!nextUrl) { dismissCover(); return; }
    if (activePosterUrl !== nextUrl) {
      activePosterUrl = nextUrl;
      coverImg.setAttribute("src", nextUrl);
    }
    coverBtn.hidden = false;
  }

  if (coverImg && coverBtn) {
    coverImg.addEventListener("error", () => {
      if (activePosterUrl) failedPosters[activePosterUrl] = true;
      activePosterUrl = "";
      syncCover();
    });
    coverBtn.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
    });
    coverBtn.addEventListener("click", () => {
      dismissCover();
      if (!clock.isPlaying()) togglePlay();
    });
    coverBtn.addEventListener("keydown", (ev) => {
      if (ev.key === " " || ev.code === "Space") {
        ev.preventDefault();
        ev.stopPropagation();
        coverBtn.click();
      }
    });
    syncCover();
  }

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function triggerStagePunch() {
    if (!IS_KINETIC) return;
    stageEl.classList.add("punch");
    setTimeout(() => stageEl.classList.remove("punch"), 150);
  }

  function drawXray() {
    xrayEl.innerHTML = "";
    if (!st.xray) { xrayEl.classList.remove("on"); return; }
    xrayEl.classList.add("on");
    const vpSpec = IMP_VIEWPORTS[st.vp] || IMP_VIEWPORTS.desktop;
    xrayEl.setAttribute("viewBox", "0 0 " + vpSpec.w + " " + vpSpec.h);
    const sr = frameEl.getBoundingClientRect();
    if (sr.width < 10 || sr.height < 10) return;
    const sx = vpSpec.w / sr.width, sy = vpSpec.h / sr.height;
    xrayEl.appendChild(api.el("line", { x1: 0, y1: vpSpec.subFenceY, x2: vpSpec.w, y2: vpSpec.subFenceY, stroke: "#f59e0b", "stroke-width": 1.8, "stroke-dasharray": "6 5" }));

    const boxes = [];
    stageEl.querySelectorAll("svg text").forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") < 0.08) return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      boxes.push({ kind: "svg", blk: null, x: (r.left - sr.left) * sx, y: (r.top - sr.top) * sy, w: r.width * sx, h: r.height * sy });
    });
    const htmlLayer = stageEl.querySelector(".imp-html");
    if (htmlLayer) {
      const w = document.createTreeWalker(htmlLayer, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (!(n.nodeValue || "").trim() || !n.parentElement) continue;
        const cs = getComputedStyle(n.parentElement);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") < 0.08) continue;
        const rng = document.createRange(); rng.selectNodeContents(n);
        const r = rng.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        boxes.push({ kind: "html", blk: n.parentElement.closest("div,p,li,h1,h2,h3,pre") || n.parentElement, x: (r.left - sr.left) * sx, y: (r.top - sr.top) * sy, w: r.width * sx, h: r.height * sy });
      }
    }

    let col = 0;
    for (let i = 0; i < boxes.length; i++) {
      let hit = false;
      for (let j = 0; j < boxes.length; j++) {
        if (i === j) continue;
        const a = boxes[i], b = boxes[j];
        if (a.kind === "html" && b.kind === "html" && a.blk && a.blk === b.blk) continue;
        if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 3 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 3) {
          hit = true; if (i < j) col++;
        }
      }
      const b = boxes[i];
      xrayEl.appendChild(api.el("rect", {
        x: b.x.toFixed(1), y: b.y.toFixed(1), width: b.w.toFixed(1), height: b.h.toFixed(1),
        fill: hit ? "rgba(225,29,72,0.25)" : "rgba(15,118,110,0.12)", stroke: hit ? "#e11d48" : "#0f766e", "stroke-width": hit ? 2 : 1,
      }));
    }
    xrayEl.appendChild(api.el("rect", { x: 10, y: 8, width: 266, height: 22, rx: 2, fill: "rgba(15,23,42,0.88)" }));
    xrayEl.appendChild(api.el("text", { x: 18, y: 23, fill: col ? "#fb7185" : "#2dd4bf", "font-size": 11.5, "font-weight": 700, "font-family": "ui-monospace,monospace" }, "DOM X-RAY (" + vpSpec.id + "): " + boxes.length + " labels | " + col + " overlaps"));
  }

  function mount(i) {
    st.scIdx = i;
    st.lastBeat = -1;
    st.sfxFired = Object.create(null);
    stageEl.innerHTML = "";
    try { st.ctrl = MOUNTERS[i](stageEl, api); } catch { st.ctrl = { update() {} }; }
    scenesEl.querySelectorAll("button").forEach((b, bi) => {
      const isAct = bi === i;
      b.classList.toggle("active", isAct);
      if (isAct) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }

  let clock = null;
  function renderAt(t) {
    const c = api.clamp(t, 0, DATA.durationSec);
    const isPlaying = Boolean(clock && clock.isPlaying());
    let idx = 0;
    for (let i = 0; i < DATA.scenes.length; i++) if (c >= DATA.scenes[i].s) idx = i;
    const switchedScene = st.scIdx !== idx;
    if (switchedScene) {
      const prevIdx = st.scIdx;
      mount(idx);
      if (prevIdx >= 0 && isPlaying && sfxOn) {
        sfx.playForWorld("cut", sfxProfile);
        triggerStagePunch();
      }
    }
    const sc = DATA.scenes[idx], dur = Math.max(0.1, sc.e - sc.s), localT = api.clamp(c - sc.s, 0, dur);
    const S = makeImpulseTimingState(api, {
      localT, dur, clock: c + 1.0, wordMap: DATA.wordMaps[idx], beatStarts: sc.beatStarts, viewport: st.vp,
      t: localT, sfx, sfxProfile, playing: isPlaying, sfxFired: st.sfxFired,
    });
    if (st.lastBeat !== S.activeBeat) {
      if (st.lastBeat >= 0 && S.activeBeat > 0 && S.activeBeat > st.lastBeat && !switchedScene && isPlaying && sfxOn) {
        sfx.playForWorld("beat", sfxProfile, { gain: 0.48 });
      }
      st.lastBeat = S.activeBeat;
    }
    try { st.ctrl.update(S); } catch {}

    // Closing sonic resolution & decisive end-card transition (eliminates vague trailing silence)
    if (c < LAST_SPEECH_END - 0.25) {
      st.settlePlayed = false;
    }
    if (isPlaying && sfxOn && !audioEl.muted && !st.settlePlayed && c >= SETTLE_CUE_AT) {
      st.settlePlayed = true;
      sfx.playForWorld("settle", sfxProfile, { gain: 0.68 });
    }
    const shouldShowEndCard = Boolean(endCardEl) && c >= ENDCARD_SHOW_AT && (c >= DATA.durationSec - 0.08 || (!isPlaying && c >= ENDCARD_SHOW_AT) || (isPlaying && c >= ENDCARD_SHOW_AT));
    setEndCardVisible(shouldShowEndCard);

    const fadeDur = IS_KINETIC ? 0.14 : 0.22;
    const fadeIn = idx === 0 ? 1 : api.clamp(localT / fadeDur, 0, 1);
    const fadeOut = idx === DATA.scenes.length - 1 ? 1 : api.clamp((dur - localT) / fadeDur, 0, 1);
    stageEl.style.opacity = Math.min(fadeIn, fadeOut).toFixed(3);

    if (progEl) {
      const pct = api.clamp((c / Math.max(0.1, DATA.durationSec)) * 100, 0, 100);
      progEl.style.width = pct.toFixed(2) + "%";
      progEl.style.backgroundColor = idx === DATA.scenes.length - 1 ? (DATA.themeWin || "#2dd4bf") : idx === 0 ? (DATA.themeAlert || "#fb5a6a") : (DATA.themeAccent || "#f59e0b");
    }

    hudEl.textContent = "Impulse · " + (sc.layout || "chambers") + " · " + IMP_VIEWPORTS[st.vp].label + " · Beat " + (S.activeBeat + 1) + "/" + S.beatCount;

    let sub = null;
    const lastIdx = DATA.chunks.length - 1;
    for (let i = 0; i < DATA.chunks.length; i++) {
      const ch = DATA.chunks[i];
      const holdEnd = i === lastIdx ? Math.max(ch.dispEnd, ENDCARD_SHOW_AT - 0.02) : ch.dispEnd;
      if (c >= ch.s && c <= holdEnd) {
        let act = 0;
        for (let wi = 0; wi < ch.words.length; wi++) if (c >= ch.words[wi][1]) act = wi;
        sub = { chunkIdx: i, words: ch.words, active: act };
        break;
      }
    }
    if (!captionsOn || shouldShowEndCard) {
      subEl.classList.toggle("cc-off", !captionsOn);
      subEl.style.opacity = "0";
    } else if (!sub) {
      subEl.classList.remove("cc-off");
      subEl.style.opacity = "0";
    } else {
      subEl.classList.remove("cc-off");
      if (IS_KINETIC) {
        const cls = "${mountId}-kcap ct-" + (DATA.captionTheme || "precision");
        const activeWord = sub.words[sub.active]?.[0] || "";
        const pwrCls = classifyPowerWord(activeWord);
        const pwrKey = sub.chunkIdx + ":" + sub.active;
        if (pwrCls && st.lastPwrKey !== pwrKey && isPlaying && sfxOn) {
          st.lastPwrKey = pwrKey;
          sfx.playForWorld("metric", sfxProfile, { gain: 0.34 });
        }
        subEl.innerHTML = '<div class="' + cls + '">' + sub.words.map((w, i) => {
          const isNow = i === sub.active;
          const pwr = isNow ? classifyPowerWord(w[0]) : "";
          return '<span class="${mountId}-w' + (isNow ? " now" + pwr : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>";
        }).join(" ") + "</div>";
      } else {
        subEl.innerHTML = '<div class="${mountId}-pill">' + sub.words.map((w, i) => '<span class="${mountId}-w' + (i === sub.active ? " now" : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>").join(" ") + "</div>";
      }
      subEl.style.opacity = "1";
    }
    scrubEl.value = c.toFixed(2);
    timeEl.textContent = fmt(c) + " / " + fmt(DATA.durationSec);
    if (st.xray) drawXray();
  }

  clock = createSmoothAudioClock(audioEl, DATA.durationSec, renderAt);

  function cleanChapterTitle(raw, idx) {
    let t = String(raw || "").replace(/\\s+/g, " ").trim();
    t = t.replace(/\\s*\\[([a-z][a-z0-9]*(?:-[a-z0-9]+)+|chambers)\\]\\s*$/i, "").trim();
    const lead = /^(0?\\d{1,2})\\s*(?:[.)\\u00b7:\\u2013\\u2014-])\\s+/.exec(t);
    if (lead && Number(lead[1]) === idx + 1) t = t.slice(lead[0].length).trim();
    return t || ("Scene " + (idx + 1));
  }

  DATA.scenes.forEach((sc, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "${mountId}-sc";
    b.setAttribute("data-pharos-player-slot", "chapter");
    const cleanTitle = cleanChapterTitle(sc.shortLabel, idx);
    b.setAttribute("title", cleanTitle);
    const idxSpan = document.createElement("span");
    idxSpan.className = "${mountId}-ch-idx";
    idxSpan.textContent = idx + 1 < 10 ? "0" + (idx + 1) : String(idx + 1);
    const labSpan = document.createElement("span");
    labSpan.className = "${mountId}-ch-lab";
    labSpan.textContent = cleanTitle;
    b.appendChild(idxSpan);
    b.appendChild(labSpan);
    b.onclick = () => { dismissCover(); clock.seek(sc.s + 0.05); };
    scenesEl.appendChild(b);
  });

  function syncPlayUi(isPlaying) {
    playBtn.textContent = isPlaying ? "Pause" : "Play";
    playBtn.setAttribute("data-imp-playing", isPlaying ? "1" : "0");
    playBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    playBtn.setAttribute("title", isPlaying ? "Pause (Space)" : "Play (Space)");
  }

  function replayFromStart() {
    dismissCover();
    st.settlePlayed = false;
    setEndCardVisible(false);
    clock.seek(0);
    if (sfxOn && !audioEl.muted) sfx.playForWorld("beat", sfxProfile, { gain: 0.45 });
    clock.play();
    syncPlayUi(true);
  }

  function togglePlay() {
    dismissCover();
    if (clock.isPlaying()) { clock.pause(); syncPlayUi(false); }
    else if (st.endCardOpen || clock.currentTime() >= Math.max(0.2, DATA.durationSec - 0.15)) {
      replayFromStart();
    } else {
      if (sfxOn && !audioEl.muted && clock.currentTime() < 0.8) sfx.playForWorld("beat", sfxProfile, { gain: 0.45 });
      clock.play();
      syncPlayUi(true);
    }
  }
  playBtn.onclick = togglePlay;
  if (replayBtn) replayBtn.onclick = replayFromStart;
  audioEl.addEventListener("ended", () => {
    if (sfxOn && !audioEl.muted && !st.settlePlayed) {
      st.settlePlayed = true;
      sfx.playForWorld("settle", sfxProfile, { gain: 0.68 });
    }
    clock.pause();
    syncPlayUi(false);
    setEndCardVisible(true);
  });
  scrubEl.oninput = () => { dismissCover(); clock.seek(Number(scrubEl.value)); };

  function toggleCaptions() {
    captionsOn = !captionsOn;
    if (ccBtn) {
      ccBtn.classList.toggle("active", captionsOn);
      ccBtn.setAttribute("aria-pressed", captionsOn ? "true" : "false");
    }
    if (subEl) {
      subEl.classList.toggle("cc-off", !captionsOn);
      if (!captionsOn) subEl.style.opacity = "0";
    }
    renderAt(clock.currentTime());
  }
  if (ccBtn) ccBtn.onclick = toggleCaptions;

  function toggleMute() {
    audioEl.muted = !audioEl.muted;
    sfx.setEnabled(sfxOn && !audioEl.muted);
  }

  function applyRate(r) {
    st.rate = r;
    clock.setRate(r);
    if (rateBtn) rateBtn.textContent = r + "x";
    const ri = RATES.indexOf(r);
    if (ri >= 0) rateIdx = ri;
    wrapEl.querySelectorAll("[data-${mountId}-rate]").forEach((b) => {
      const isCur = Math.abs(Number(b.getAttribute("data-${mountId}-rate")) - r) < 0.01;
      b.classList.toggle("active", isCur);
      b.setAttribute("aria-pressed", isCur ? "true" : "false");
    });
    syncCustomDot();
  }

  wrapEl.querySelectorAll("[data-${mountId}-rate]").forEach((b) => {
    b.onclick = () => applyRate(Number(b.getAttribute("data-${mountId}-rate")) || 1);
  });
  if (rateBtn) {
    rateBtn.onclick = () => {
      rateIdx = (rateIdx + 1) % RATES.length;
      applyRate(RATES[rateIdx]);
    };
  }

  if (sfxBtn) {
    sfxBtn.onclick = () => {
      sfxOn = !sfxOn;
      sfx.setEnabled(sfxOn && !audioEl.muted);
      sfxBtn.classList.toggle("active", sfxOn);
      sfxBtn.setAttribute("aria-pressed", sfxOn ? "true" : "false");
      sfxBtn.setAttribute("title", sfxOn ? "Sound effects: On" : "Sound effects: Off");
      while (sfxBtn.firstChild) sfxBtn.removeChild(sfxBtn.firstChild);
      sfxBtn.appendChild(makeSfxIcon(sfxOn));
      const sp = document.createElement("span");
      sp.textContent = "SFX";
      sfxBtn.appendChild(sp);
      if (sfxOn && !audioEl.muted) sfx.playForWorld("metric", sfxProfile, { gain: 0.48 });
    };
  }

  function closeDrawer(restoreFocus) {
    if (!drawerEl || drawerEl.hidden) return;
    drawerEl.hidden = true;
    if (optBtn) {
      optBtn.setAttribute("aria-expanded", "false");
      if (restoreFocus && typeof optBtn.focus === "function") {
        try { optBtn.focus({ preventScroll: true }); } catch { try { optBtn.focus(); } catch {} }
      }
    }
  }

  if (optBtn && drawerEl) {
    const onDrawerKey = (ev) => {
      const k = ev.key || "";
      if (ev.code === "Space" || k === " " || k === "ArrowLeft" || k === "ArrowRight" || /^[1-9]$/.test(k)) {
        ev.stopPropagation();
      } else if (k === "Escape" && !drawerEl.hidden) {
        ev.preventDefault();
        ev.stopPropagation();
        closeDrawer(true);
      }
    };
    drawerEl.addEventListener("keydown", onDrawerKey);
    optBtn.addEventListener("keydown", onDrawerKey);
    optBtn.onclick = () => {
      drawerEl.hidden = !drawerEl.hidden;
      optBtn.setAttribute("aria-expanded", drawerEl.hidden ? "false" : "true");
    };
    document.addEventListener("click", (ev) => {
      if (drawerEl.hidden || !ev.target) return;
      if (drawerEl.contains(ev.target) || optBtn.contains(ev.target)) return;
      closeDrawer(false);
    });
  }

  function applyViewport(vpId) {
    if (st.vp === vpId) return;
    st.vp = vpId;
    frameEl.className = "${mountId}-frame " + vpId;
    syncCover();
    renderAt(clock.currentTime());
  }

  wrapEl.querySelectorAll("[data-${mountId}-vp]").forEach((b) => {
    b.onclick = () => {
      const mode = b.getAttribute("data-${mountId}-vp");
      st.vpMode = mode;
      wrapEl.querySelectorAll("[data-${mountId}-vp]").forEach((x) => {
        const isAct = x === b;
        x.classList.toggle("active", isAct);
        x.setAttribute("aria-pressed", isAct ? "true" : "false");
      });
      const nextVp = mode === "auto" ? pickAutoVp(wrapEl ? wrapEl.clientWidth || 960 : 960) : mode;
      st.vp = nextVp;
      frameEl.className = "${mountId}-frame " + nextVp;
      syncCover();
      renderAt(clock.currentTime());
    };
  });

  if (typeof ResizeObserver !== "undefined" && wrapEl) {
    const ro = new ResizeObserver((entries) => {
      if (st.vpMode !== "auto") return;
      const w = entries[0]?.contentRect?.width || wrapEl.clientWidth || 960;
      applyViewport(pickAutoVp(w));
    });
    ro.observe(wrapEl);
  }

  function isFullscreenActive() {
    return (document.fullscreenElement || document.webkitFullscreenElement) === wrapEl;
  }
  function makeFsIcon(inFs) {
    const svg = api.el("svg", { class: "imp-pl-ic", viewBox: "0 0 16 16", width: 14, height: 14, fill: "none", stroke: "currentColor", "stroke-width": "1.4", "stroke-linecap": "square", "aria-hidden": "true" });
    svg.appendChild(api.el("path", { d: inFs ? "M6 2.5V6H2.5M10 2.5V6h3.5M13.5 10H10v3.5M2.5 10H6v3.5" : "M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" }));
    return svg;
  }
  function syncFsBtn() {
    if (!fsBtn) return;
    const inFs = isFullscreenActive();
    fsBtn.setAttribute("aria-label", inFs ? "Exit fullscreen" : "Fullscreen");
    fsBtn.setAttribute("title", inFs ? "Exit fullscreen (Esc)" : "Fullscreen (F)");
    fsBtn.replaceChildren(makeFsIcon(inFs));
  }
  function toggleFullscreen() {
    if (!wrapEl) return;
    if (isFullscreenActive()) {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) { try { Promise.resolve(ex.call(document)).catch(() => {}); } catch {} }
    } else {
      const req = wrapEl.requestFullscreen || wrapEl.webkitRequestFullscreen;
      if (req) { try { Promise.resolve(req.call(wrapEl)).catch(() => {}); } catch {} }
    }
  }
  if (wrapEl) wrapEl.__impulseToggleFullscreen = toggleFullscreen;
  if (fsBtn) {
    const canFs = Boolean(wrapEl && (wrapEl.requestFullscreen || wrapEl.webkitRequestFullscreen));
    if (!canFs) fsBtn.hidden = true;
    fsBtn.onclick = toggleFullscreen;
    document.addEventListener("fullscreenchange", syncFsBtn);
    document.addEventListener("webkitfullscreenchange", syncFsBtn);
  }

  if (wrapEl) {
    wrapEl.addEventListener("keydown", (ev) => {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      if (ev.target && ev.target.closest && ev.target.closest("[data-pharos-player-slot=\\"drawer\\"], [data-pharos-player-slot=\\"options\\"]")) return;
      if (ev.code === "Space") { ev.preventDefault(); togglePlay(); }
      else if (ev.key === "r" || ev.key === "R") { ev.preventDefault(); replayFromStart(); }
      else if (ev.key === "f" || ev.key === "F") { ev.preventDefault(); toggleFullscreen(); }
      else if (ev.key === "c" || ev.key === "C") { ev.preventDefault(); toggleCaptions(); }
      else if (ev.key === "m" || ev.key === "M") { ev.preventDefault(); toggleMute(); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); dismissCover(); clock.seek(clock.currentTime() - 3); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); dismissCover(); clock.seek(clock.currentTime() + 3); }
      else if (/^[1-9]$/.test(ev.key)) {
        const sc = DATA.scenes[Number(ev.key) - 1];
        if (sc) { ev.preventDefault(); dismissCover(); clock.seek(sc.s + 0.05); }
      }
    });
  }

  xrayBtn.onclick = () => {
    st.xray = !st.xray;
    xrayBtn.classList.toggle("active", st.xray);
    xrayBtn.setAttribute("aria-pressed", st.xray ? "true" : "false");
    if (st.xray) wrapEl.setAttribute("data-imp-xray", "1");
    else wrapEl.removeAttribute("data-imp-xray");
    syncCustomDot();
    drawXray();
  };

  window.__impulseCheck_${mountId} = function (scIdx, vpId, frac) {
    dismissCover();
    st.vpMode = vpId;
    st.vp = vpId;
    frameEl.className = "${mountId}-frame " + vpId;
    const sc = DATA.scenes[scIdx];
    clock.seek(sc.s + (sc.e - sc.s) * frac);
    return {
      scIdx, vpId, vibe: DATA.vibe, layout: sc.layout,
      svgNodes: stageEl.querySelectorAll("svg *").length,
      htmlNodes: stageEl.querySelectorAll(".imp-html *").length,
      canvases: stageEl.querySelectorAll("canvas").length,
    };
  };

  clock.seek(0);
})();
`.trim();

  return { mountId, css, markup, script };
}

export function compileStandalonePlayerHtml(opts) {
  const bundle = compilePharosEmbedBundle(opts);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(opts.title)} — Impulse Player</title>
    <style>
      :root { --bg: #ffffff; --ink: #111111; --mute: #555555; --rule: #e5e5e5; --rule-strong: #cccccc; --tint: #fafafa; --accent: #0f766e; }
      html.dark { --bg: #0d1117; --ink: #ededed; --mute: #a3a3a3; --rule: #212b3a; --rule-strong: #334155; --tint: #131924; --accent: #2dd4bf; }
      body { margin: 0; padding: 12px 16px 24px; background: var(--tint); color: var(--ink); font-family: "Helvetica Neue", Helvetica, Inter, system-ui, -apple-system, sans-serif; }
      .page { width: 100%; max-width: min(96vw, calc((100vh - 96px) * 16 / 9)); min-width: min(100%, 320px); margin: 0 auto; }
      h1 { margin: 0 0 8px; font-size: 1.15rem; font-weight: 600; letter-spacing: -0.015em; }
      ${bundle.css}
    </style>
  </head>
  <body>
    <main class="page">
      <h1>${esc(opts.title)}</h1>
      ${bundle.markup}
    </main>
    <script>${bundle.script}</script>
  </body>
</html>`;
}
