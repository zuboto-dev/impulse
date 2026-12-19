/**
 * impulse/src/motion-kit.mjs — Impulse Zero-Dependency 60fps Multi-Format Hybrid Runtime (Apache-2.0)
 *
 * 11 Native Multi-Ratio Formats (Desktop 16:9 · Tablet 4:3 · Mobile 9:16 — zero horizontal mobile cropping!):
 *   Structured SVG Slots (3):
 *     1. `chambers`         — 3 equal semantic chambers
 *     2. `hero-chart`       — 1 wide Hero Chart/Diagram + 2 Callout Metric Cards
 *     3. `before-after`     — 2 Comparison Panels + 1 Delta Verdict Bar
 *   Multi-Format Hybrid & Non-Boxed Families (8):
 *     4. `editorial-poster` — Executive Status & Bottleneck (full-bleed HTML editorial typography + hairline KPIs)
 *     5. `media-spotlight`  — Practical Product/UI/Hardware Tour (real captured <img> + SVG mask spotlight + cursor)
 *     6. `incident-diff`    — Incident Postmortem & Code/Trace Audit (latency waterfall + HTML syntax-highlighted diff)
 *     7. `sankey-flow`      — Financial / Unit Economics (proportional SVG ribbons rotating 90° natively on 9:16)
 *     8. `spatial-atlas`    — Zoomable 2D Landscape / Decision Atlas (1600x900 plane + continuous virtual camera flight)
 *     9. `canvas-sim`       — Deterministic 60fps Canvas2D Simulation + synchronized SVG curve (1:1 hero on 9:16)
 *    10. `clause-redline`   — Policy / Legal / Domain Primer (editorial paper sheet + highlighter sweeps + IF/THEN tree)
 *    11. `depth-cutaway`    — Unboxed Exploded Architecture Cutaway (2.5D isometric slabs -> tall vertical stack on 9:16)
 *   Plus opt-in experimental `open-world` (2D cameraFollow).
 */

import { SYMBOLS_BROWSER_SOURCE } from "./symbols.mjs";

export const IMPULSE_VIEWPORTS = {
  desktop: { id: "desktop", label: "Desktop 16:9", w: 960, h: 540, subFenceY: 462 },
  tablet:  { id: "tablet",  label: "Tablet 4:3",   w: 768, h: 576, subFenceY: 514 },
  mobile:  { id: "mobile",  label: "Mobile 9:16",  w: 540, h: 960, subFenceY: 874 },
};

export const IMPULSE_LAYOUTS = {
  chambers: {
    id: "chambers",
    name: "3-Zone Chambers",
    modality: "svg",
    bestFor: "Pipelines, layered architectures, security sandboxes, step-by-step causal flows",
    slotBounds: [
      { name: "Zone 0 (Input / Setup)", w: 252, h: 216, hw: 126, hh: 108 },
      { name: "Zone 1 (Engine / Mechanism)", w: 252, h: 216, hw: 126, hh: 108 },
      { name: "Zone 2 (Output / Payoff)", w: 252, h: 216, hw: 126, hh: 108 },
    ],
    desktop: {
      title: { x: 480, y: 54 }, footer: { x: 480, y: 422 },
      slots: [{ cx: 172, cy: 254, scale: 1.0 }, { cx: 480, cy: 254, scale: 1.0 }, { cx: 788, cy: 254, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 42 }, footer: { x: 384, y: 498 },
      slots: [{ cx: 204, cy: 174, scale: 0.88 }, { cx: 564, cy: 174, scale: 0.88 }, { cx: 384, cy: 386, scale: 0.88 }],
    },
    mobile: {
      title: { x: 270, y: 56 }, footer: { x: 270, y: 856 },
      slots: [{ cx: 270, cy: 202, scale: 1.02 }, { cx: 270, cy: 462, scale: 1.02 }, { cx: 270, cy: 722, scale: 1.02 }],
    },
  },

  "hero-chart": {
    id: "hero-chart",
    name: "Hero Chart + Callouts",
    modality: "svg",
    bestFor: "Curves, latency/cost distributions, benchmarks, scaling laws",
    slotBounds: [
      { name: "Slot 0 (Hero Chart / Primary Plot)", w: 480, h: 280, hw: 240, hh: 140 },
      { name: "Slot 1 (Top Metric / Insight Card)", w: 300, h: 126, hw: 150, hh: 63 },
      { name: "Slot 2 (Bottom Payoff / Verdict Card)", w: 300, h: 126, hw: 150, hh: 63 },
    ],
    desktop: {
      title: { x: 480, y: 52 }, footer: { x: 480, y: 428 },
      slots: [{ cx: 300, cy: 250, scale: 1.0 }, { cx: 746, cy: 176, scale: 1.0 }, { cx: 746, cy: 324, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 40 }, footer: { x: 384, y: 500 },
      slots: [{ cx: 384, cy: 204, scale: 0.96 }, { cx: 214, cy: 420, scale: 0.92 }, { cx: 554, cy: 420, scale: 0.92 }],
    },
    mobile: {
      title: { x: 270, y: 64 }, footer: { x: 270, y: 846 },
      slots: [{ cx: 270, cy: 268, scale: 0.98 }, { cx: 270, cy: 524, scale: 1.16 }, { cx: 270, cy: 716, scale: 1.16 }],
    },
  },

  "before-after": {
    id: "before-after",
    name: "Before vs. After Split",
    modality: "svg",
    bestFor: "A/B tests, debugging fixes, naive vs. engineered comparisons, trade-off decisions",
    slotBounds: [
      { name: "Slot 0 (Before / Baseline Panel)", w: 360, h: 240, hw: 180, hh: 120 },
      { name: "Slot 1 (After / Upgraded Panel)", w: 360, h: 240, hw: 180, hh: 120 },
      { name: "Slot 2 (Delta / Bottom Verdict Bar)", w: 440, h: 68, hw: 220, hh: 34 },
    ],
    desktop: {
      title: { x: 480, y: 50 }, footer: { x: 480, y: 444 },
      slots: [{ cx: 252, cy: 218, scale: 1.0 }, { cx: 708, cy: 218, scale: 1.0 }, { cx: 480, cy: 388, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 44 }, footer: { x: 384, y: 492 },
      slots: [{ cx: 198, cy: 218, scale: 0.9 }, { cx: 570, cy: 218, scale: 0.9 }, { cx: 384, cy: 408, scale: 0.96 }],
    },
    mobile: {
      title: { x: 270, y: 58 }, footer: { x: 270, y: 848 },
      slots: [{ cx: 270, cy: 238, scale: 1.08 }, { cx: 270, cy: 552, scale: 1.08 }, { cx: 270, cy: 772, scale: 1.02 }],
    },
  },

  "editorial-poster": {
    id: "editorial-poster",
    name: "Executive Editorial Poster",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Executive status updates, project checks, release bottlenecks, punchy headline KPI verdicts (zero boxes!)",
    reflowNote: "Asymmetric 2-col magazine spread on 16:9/4:3 -> bold vertical poster with top hero stat on 9:16",
    slotBounds: [],
  },

  "media-spotlight": {
    id: "media-spotlight",
    name: "Practical Media Spotlight Tour",
    modality: "media-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Product/UI walkthroughs, hardware photos, PDF/artifact tours using real screenshots instead of fake mockups",
    reflowNote: "Full UI frame + 2x macro spotlight on 16:9/4:3 -> ROI focus zoom + docked bottom callout band on 9:16",
    slotBounds: [],
  },

  "incident-diff": {
    id: "incident-diff",
    name: "Incident Waterfall & Code Diff",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Postmortems, debugging root-cause chains, latency waterfalls, config/code/JSON trace audits",
    reflowNote: "Split waterfall + syntax-highlighted diff on 16:9 -> sliding pan-rail above wrapped code diff on 9:16",
    slotBounds: [],
  },

  "sankey-flow": {
    id: "sankey-flow",
    name: "Proportional Value-Flow Sankey",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Unit economics, pricing/margin breakdowns, budget flows, funnel conversions, token cost allocation",
    reflowNote: "Left-to-right proportional ribbons on 16:9/4:3 -> native 90-degree top-to-bottom vertical Sankey on 9:16",
    slotBounds: [],
  },

  "spatial-atlas": {
    id: "spatial-atlas",
    name: "Zoomable 2D Spatial Atlas",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Research landscapes, competitor/market quadrants, literature surveys, cluster comparisons + white-space focus",
    reflowNote: "Continuous 1600x900 2D camera flight adapted cleanly to each viewport aspect ratio (zero corner mini-map clutter)",
    slotBounds: [],
  },

  "canvas-sim": {
    id: "canvas-sim",
    name: "Deterministic Canvas2D Simulation",
    modality: "canvas-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Algorithmic/memory/physics/queueing simulations, dense particle fields, synchronized metric curves",
    reflowNote: "60/35 simulation + live curve split on 16:9/4:3 -> 1:1 square simulation hero above live curve on 9:16",
    slotBounds: [],
  },

  "clause-redline": {
    id: "clause-redline",
    name: "Policy & Clause Redline",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Legal, licensing, regulatory, compliance, and domain primers needing verbatim text + IF/THEN consequences",
    reflowNote: "Editorial clause sheet left + consequence tree right on 16:9 -> zoomed clause above cascading tree on 9:16",
    slotBounds: [],
  },

  "depth-cutaway": {
    id: "depth-cutaway",
    name: "Unboxed Exploded Depth Cutaway",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Multi-layer technical stacks, hardware/OS/network strata, architectural explosions without card grids",
    reflowNote: "Exploded 2.5D isometric slabs + alternating leaders on 16:9 -> tall vertical orthographic cutaway on 9:16",
    slotBounds: [],
  },

  "open-world": {
    id: "open-world",
    name: "Open-World Continuous Stage (Opt-In)",
    modality: "svg",
    openCanvas: true,
    bestFor: "Opt-in continuous panoramic worlds with horizontal dolly panning (--mode open-world)",
    world: { w: 960, h: 540, safeYMin: 42, safeYMax: 454 },
    slotBounds: [],
    desktop: { title: { x: 480, y: 44 }, footer: { x: 480, y: 440 }, slots: [] },
    tablet: { title: { x: 384, y: 40 }, footer: { x: 384, y: 492 }, slots: [] },
    mobile: { title: { x: 270, y: 48 }, footer: { x: 270, y: 848 }, slots: [] },
  },
};

export const NATIVE_FORMAT_IDS = Object.keys(IMPULSE_LAYOUTS).filter((k) => k !== "open-world");

export const IMPULSE_SFX_NAMES = Object.freeze([
  "thump",
  "pop",
  "whoosh",
  "ding",
  "paper",
  "chalk",
  "shutter",
  "tick",
  "stamp",
  "riser",
  "chime",
  "glitch",
  "slide",
  "confirm",
  "brush",
  "sparkle",
  "click_soft",
  "swell",
]);

export const SCENE_TRANSITIONS = Object.freeze({
  "ink-wipe": Object.freeze({ id: "ink-wipe", label: "Ink Brush Wipe", durSec: 0.28 }),
  "paper-slide": Object.freeze({ id: "paper-slide", label: "Tactile Paper Slide", durSec: 0.26 }),
  "iris-push": Object.freeze({ id: "iris-push", label: "Optical Lens Push", durSec: 0.24 }),
  "curtain-split": Object.freeze({ id: "curtain-split", label: "Architectural Split", durSec: 0.26 }),
  crossfade: Object.freeze({ id: "crossfade", label: "Clean Crossfade", durSec: 0.22 }),
});

const THEME_TRANSITION_MAP = Object.freeze({
  illustrated_field_manual: "ink-wipe",
  editorial_collage: "ink-wipe",
  editorial_broadsheet: "ink-wipe",
  sketch_doodle: "paper-slide",
  pop_zine_brutalist: "paper-slide",
  annotated_workbench: "paper-slide",
  optical_light_table: "iris-push",
  arcade_hud: "iris-push",
  architectural_cutaway: "curtain-split",
  kinetic_transit_atlas: "curtain-split",
});

export function resolveSceneTransition(themeId, vibe = "editorial") {
  const key = String(themeId || "").trim().toLowerCase().replace(/-/g, "_");
  const id = THEME_TRANSITION_MAP[key] || (vibe === "doomscroll" ? "paper-slide" : "crossfade");
  const spec = SCENE_TRANSITIONS[id] || SCENE_TRANSITIONS.crossfade;
  const durScale = vibe === "doomscroll" ? 0.72 : vibe === "punchy" ? 0.85 : 1.0;
  return { ...spec, durSec: Number((spec.durSec * durScale).toFixed(3)) };
}

const VERB_SFX_MAP = Object.freeze({
  draw: "brush",
  morph: "brush",
  flow: "slide",
  zoom: "slide",
  explode: "sparkle",
  highlight: "sparkle",
  simulate: "click_soft",
  settle: "settle",
});

export function resolveVerbSfx(motionVerb, themeIdOrProfile = null) {
  const prof = resolveSfxProfile(themeIdOrProfile);
  const v = String(motionVerb || "").trim().toLowerCase();
  const mapped = VERB_SFX_MAP[v];
  if (mapped === "brush") return prof.id === "architectural_draft" ? "chalk" : "brush";
  if (mapped === "settle") return prof.settle || "confirm";
  return mapped || prof.beat || "tick";
}

export const SFX_WORLD_PROFILES = Object.freeze({
  editorial_paper: Object.freeze({
    id: "editorial_paper",
    cut: "paper",
    beat: "tick",
    stamp: "stamp",
    metric: "confirm",
    settle: "chime",
    gainScale: 0.85,
  }),
  telemetry_dark: Object.freeze({
    id: "telemetry_dark",
    cut: "whoosh",
    beat: "tick",
    stamp: "thump",
    metric: "glitch",
    settle: "confirm",
    gainScale: 0.9,
  }),
  architectural_draft: Object.freeze({
    id: "architectural_draft",
    cut: "slide",
    beat: "chalk",
    stamp: "stamp",
    metric: "tick",
    settle: "chime",
    gainScale: 0.85,
  }),
  field_botanical: Object.freeze({
    id: "field_botanical",
    cut: "paper",
    beat: "pop",
    stamp: "shutter",
    metric: "ding",
    settle: "chime",
    gainScale: 0.8,
  }),
  default: Object.freeze({
    id: "default",
    cut: "whoosh",
    beat: "tick",
    stamp: "thump",
    metric: "pop",
    settle: "confirm",
    gainScale: 0.85,
  }),
});

const SFX_PROFILE_ALIASES = Object.freeze({
  editorial_broadsheet: "editorial_paper",
  storybook_warm: "editorial_paper",
  civic_poster: "editorial_paper",
  editorial_collage: "editorial_paper",
  editorial_crisp: "editorial_paper",
  editorial: "editorial_paper",
  telemetry_noir: "telemetry_dark",
  dark_cinema: "telemetry_dark",
  optical_light_table: "telemetry_dark",
  arcade_hud: "telemetry_dark",
  arcade_8bit: "telemetry_dark",
  architectural_cutaway: "architectural_draft",
  chalkboard_studio: "architectural_draft",
  annotated_workbench: "architectural_draft",
  kinetic_transit_atlas: "architectural_draft",
  sketch_doodle: "architectural_draft",
  sketch_marker: "architectural_draft",
  botanical_field: "field_botanical",
  bio_microscopy: "field_botanical",
  illustrated_field_manual: "field_botanical",
  pop_zine_brutalist: "default",
  pop_zine: "default",
});

export function resolveSfxProfile(themeIdOrFamily) {
  if (themeIdOrFamily && typeof themeIdOrFamily === "object") {
    if (themeIdOrFamily.cut && themeIdOrFamily.beat) {
      return {
        id: String(themeIdOrFamily.id || "default"),
        cut: String(themeIdOrFamily.cut),
        beat: String(themeIdOrFamily.beat),
        stamp: String(themeIdOrFamily.stamp || "stamp"),
        metric: String(themeIdOrFamily.metric || "pop"),
        settle: String(themeIdOrFamily.settle || "confirm"),
        gainScale: typeof themeIdOrFamily.gainScale === "number" ? themeIdOrFamily.gainScale : 0.85,
      };
    }
    if (themeIdOrFamily.id) return resolveSfxProfile(themeIdOrFamily.id);
  }
  const key = String(themeIdOrFamily || "").trim().toLowerCase().replace(/-/g, "_");
  if (key && SFX_WORLD_PROFILES[key]) return { ...SFX_WORLD_PROFILES[key] };
  const mapped = key ? SFX_PROFILE_ALIASES[key] : null;
  if (mapped && SFX_WORLD_PROFILES[mapped]) return { ...SFX_WORLD_PROFILES[mapped] };
  return { ...SFX_WORLD_PROFILES.default };
}

export const BGM_WORLD_PROFILES = Object.freeze({
  editorial_paper: Object.freeze({
    id: "editorial_paper",
    keyName: "D Major",
    timbre: "felt",
    lpfHz: 520,
    padGain: 0.044,
    notes: Object.freeze({
      root: 146.83,   // D3
      subdom: 196.0,  // G3
      dom: 220.0,     // A3
      vi: 246.94,     // B3
      fifth: 220.0,   // A3
      third: 293.66,  // D4
      maj3: 369.99,   // F#4
      ninth: 329.63,  // E4
    }),
  }),
  telemetry_dark: Object.freeze({
    id: "telemetry_dark",
    keyName: "C Major/Minor",
    timbre: "pad",
    lpfHz: 460,
    padGain: 0.042,
    notes: Object.freeze({
      root: 130.81,   // C3
      subdom: 174.61, // F3
      dom: 196.0,     // G3
      vi: 220.0,      // A3
      fifth: 196.0,   // G3
      third: 261.63,  // C4
      maj3: 329.63,   // E4
      ninth: 293.66,  // D4
    }),
  }),
  architectural_draft: Object.freeze({
    id: "architectural_draft",
    keyName: "F Major",
    timbre: "felt",
    lpfHz: 560,
    padGain: 0.04,
    notes: Object.freeze({
      root: 174.61,   // F3
      subdom: 233.08, // Bb3
      dom: 261.63,    // C4
      vi: 293.66,     // D4
      fifth: 261.63,  // C4
      third: 349.23,  // F4
      maj3: 440.0,    // A4
      ninth: 392.0,   // G4
    }),
  }),
  field_botanical: Object.freeze({
    id: "field_botanical",
    keyName: "G Major",
    timbre: "bell",
    lpfHz: 620,
    padGain: 0.042,
    notes: Object.freeze({
      root: 196.0,    // G3
      subdom: 261.63, // C4
      dom: 293.66,    // D4
      vi: 329.63,     // E4
      fifth: 293.66,  // D4
      third: 392.0,   // G4
      maj3: 493.88,   // B4
      ninth: 440.0,   // A4
    }),
  }),
  default: Object.freeze({
    id: "default",
    keyName: "Bb Major",
    timbre: "felt",
    lpfHz: 540,
    padGain: 0.044,
    notes: Object.freeze({
      root: 116.54,   // Bb2
      subdom: 155.56, // Eb3
      dom: 174.61,    // F3
      vi: 196.0,      // G3
      fifth: 174.61,  // F3
      third: 233.08,  // Bb3
      maj3: 293.66,   // D4
      ninth: 261.63,  // C4
    }),
  }),
});

export const CADENCE_SPECS = Object.freeze({
  authentic: Object.freeze({
    id: "authentic",
    name: "Authentic (V -> I)",
    durSec: 1.15,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.28, keys: Object.freeze(["dom", "ninth"]), ratios: Object.freeze([1, 1.5]), gain: 0.42 }),
      Object.freeze({ delay: 0.22, dur: 0.92, keys: Object.freeze(["root", "fifth", "third", "maj3"]), ratios: Object.freeze([1, 1, 1, 1]), gain: 0.72 }),
    ]),
  }),
  plagal: Object.freeze({
    id: "plagal",
    name: "Plagal Warm (IV -> I)",
    durSec: 1.28,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.36, keys: Object.freeze(["subdom", "third"]), ratios: Object.freeze([1, 1]), gain: 0.44 }),
      Object.freeze({ delay: 0.28, dur: 0.98, keys: Object.freeze(["root", "fifth", "third", "maj3"]), ratios: Object.freeze([1, 1, 1, 1]), gain: 0.70 }),
    ]),
  }),
  deceptive: Object.freeze({
    id: "deceptive",
    name: "Deceptive Horizon (V -> vi add9)",
    durSec: 1.38,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.30, keys: Object.freeze(["dom", "third"]), ratios: Object.freeze([1, 1]), gain: 0.38 }),
      Object.freeze({ delay: 0.26, dur: 1.10, keys: Object.freeze(["vi", "ninth", "maj3"]), ratios: Object.freeze([1, 1, 1]), gain: 0.62 }),
    ]),
  }),
  button: Object.freeze({
    id: "button",
    name: "Practical Button (Tight V -> I + Lock)",
    durSec: 0.84,
    lockThump: true,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.16, keys: Object.freeze(["dom", "third"]), ratios: Object.freeze([1, 1]), gain: 0.44 }),
      Object.freeze({ delay: 0.13, dur: 0.68, keys: Object.freeze(["root", "third", "maj3"]), ratios: Object.freeze([1, 1, 1]), gain: 0.76 }),
    ]),
  }),
  coda: Object.freeze({
    id: "coda",
    name: "Film Coda (3-Note Sonic Logo)",
    durSec: 1.38,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.22, keys: Object.freeze(["fifth"]), ratios: Object.freeze([1]), gain: 0.46 }),
      Object.freeze({ delay: 0.14, dur: 0.24, keys: Object.freeze(["third"]), ratios: Object.freeze([1]), gain: 0.50 }),
      Object.freeze({ delay: 0.28, dur: 1.08, keys: Object.freeze(["root", "fifth", "third", "maj3"]), ratios: Object.freeze([1, 1, 1, 1]), gain: 0.72 }),
    ]),
  }),
  turnaround: Object.freeze({
    id: "turnaround",
    name: "Loop Turnaround (IV -> V)",
    durSec: 0.52,
    steps: Object.freeze([
      Object.freeze({ delay: 0.0, dur: 0.15, keys: Object.freeze(["subdom", "third"]), ratios: Object.freeze([1, 1]), gain: 0.42 }),
      Object.freeze({ delay: 0.12, dur: 0.38, keys: Object.freeze(["dom", "ninth"]), ratios: Object.freeze([1, 1.5]), gain: 0.54 }),
    ]),
  }),
});

export function resolveBgmProfile(themeIdOrFamily) {
  if (themeIdOrFamily && typeof themeIdOrFamily === "object" && themeIdOrFamily.notes && themeIdOrFamily.notes.root) {
    return {
      ...BGM_WORLD_PROFILES.default,
      ...themeIdOrFamily,
      notes: { ...BGM_WORLD_PROFILES.default.notes, ...themeIdOrFamily.notes },
    };
  }
  const sfxProf = resolveSfxProfile(themeIdOrFamily);
  const found = BGM_WORLD_PROFILES[sfxProf.id] || BGM_WORLD_PROFILES.default;
  return { ...found, notes: { ...found.notes } };
}

export const MOTION_KIT_BROWSER_SOURCE = `
const IMP_VIEWPORTS = ${JSON.stringify(IMPULSE_VIEWPORTS)};
const IMP_LAYOUTS = ${JSON.stringify(IMPULSE_LAYOUTS)};
const IMP_SFX_NAMES = ${JSON.stringify(IMPULSE_SFX_NAMES)};
const IMP_SFX_PROFILES = ${JSON.stringify(SFX_WORLD_PROFILES)};
const IMP_SFX_ALIASES = ${JSON.stringify(SFX_PROFILE_ALIASES)};
const IMP_BGM_PROFILES = ${JSON.stringify(BGM_WORLD_PROFILES)};
const IMP_CADENCE_SPECS = ${JSON.stringify(CADENCE_SPECS)};
const IMP_TRANSITIONS = ${JSON.stringify(SCENE_TRANSITIONS)};
const IMP_THEME_TRANSITIONS = ${JSON.stringify(THEME_TRANSITION_MAP)};
const IMP_VERB_SFX_MAP = ${JSON.stringify(VERB_SFX_MAP)};
${SYMBOLS_BROWSER_SOURCE}

function resolveImpulseTransition(themeId, vibe = "editorial") {
  const key = String(themeId || "").trim().toLowerCase().replace(/-/g, "_");
  const id = IMP_THEME_TRANSITIONS[key] || (vibe === "doomscroll" ? "paper-slide" : "crossfade");
  const spec = IMP_TRANSITIONS[id] || IMP_TRANSITIONS.crossfade;
  const durScale = vibe === "doomscroll" ? 0.72 : vibe === "punchy" ? 0.85 : 1.0;
  return { id: spec.id, label: spec.label, durSec: Number((spec.durSec * durScale).toFixed(3)) };
}

function applyImpulseTransition(el, { kind = "crossfade", localT = 0, dur = 5, isFirst = false, isLast = false, fadeDur = 0.24 } = {}) {
  if (!el || !el.style) return;
  const fd = Math.max(0.1, Number(fadeDur) || 0.24);
  const uIn = isFirst ? 1 : Math.max(0, Math.min(1, localT / fd));
  const uOut = isLast ? 1 : Math.max(0, Math.min(1, (dur - localT) / Math.min(fd, 0.2)));
  const easeIn = 1 - Math.pow(1 - uIn, 3);
  if (uIn >= 0.999 && uOut >= 0.999) {
    el.style.opacity = "1";
    el.style.clipPath = "";
    el.style.transform = "";
    return;
  }
  if (uIn < 0.999) {
    if (kind === "ink-wipe") {
      const rightPct = ((1 - easeIn) * 100).toFixed(2);
      el.style.clipPath = "inset(0 " + rightPct + "% 0 0)";
      el.style.transform = "";
      el.style.opacity = Math.min(1, 0.45 + 0.55 * easeIn).toFixed(3);
      return;
    }
    if (kind === "paper-slide") {
      const dx = ((1 - easeIn) * 26).toFixed(2);
      el.style.clipPath = "";
      el.style.transform = "translate3d(" + dx + "px,0,0)";
      el.style.opacity = easeIn.toFixed(3);
      return;
    }
    if (kind === "iris-push") {
      const sc = (1.032 - 0.032 * easeIn).toFixed(4);
      el.style.clipPath = "";
      el.style.transform = "scale(" + sc + ")";
      el.style.opacity = easeIn.toFixed(3);
      return;
    }
    if (kind === "curtain-split") {
      const vPct = ((1 - easeIn) * 44).toFixed(2);
      el.style.clipPath = "inset(" + vPct + "% 0 " + vPct + "% 0)";
      el.style.transform = "";
      el.style.opacity = Math.min(1, 0.5 + 0.5 * easeIn).toFixed(3);
      return;
    }
  }
  el.style.clipPath = "";
  el.style.transform = "";
  el.style.opacity = Math.min(uIn, uOut).toFixed(3);
}

function resolveImpulseBgmProfile(themeIdOrFamily) {
  if (themeIdOrFamily && typeof themeIdOrFamily === "object" && themeIdOrFamily.notes && themeIdOrFamily.notes.root) {
    return Object.assign({}, IMP_BGM_PROFILES.default, themeIdOrFamily, {
      notes: Object.assign({}, IMP_BGM_PROFILES.default.notes, themeIdOrFamily.notes),
    });
  }
  const p = resolveImpulseSfxProfile(themeIdOrFamily);
  const found = IMP_BGM_PROFILES[p.id] || IMP_BGM_PROFILES.default;
  return Object.assign({}, found, { notes: Object.assign({}, found.notes) });
}

function resolveImpulseSfxProfile(themeIdOrFamily) {
  if (themeIdOrFamily && typeof themeIdOrFamily === "object") {
    if (themeIdOrFamily.cut && themeIdOrFamily.beat) {
      return {
        id: String(themeIdOrFamily.id || "default"),
        cut: String(themeIdOrFamily.cut),
        beat: String(themeIdOrFamily.beat),
        stamp: String(themeIdOrFamily.stamp || "stamp"),
        metric: String(themeIdOrFamily.metric || "pop"),
        settle: String(themeIdOrFamily.settle || "confirm"),
        gainScale: typeof themeIdOrFamily.gainScale === "number" ? themeIdOrFamily.gainScale : 0.85,
      };
    }
    if (themeIdOrFamily.id) return resolveImpulseSfxProfile(themeIdOrFamily.id);
  }
  const key = String(themeIdOrFamily || "").trim().toLowerCase().replace(/-/g, "_");
  if (key && IMP_SFX_PROFILES[key]) return Object.assign({}, IMP_SFX_PROFILES[key]);
  const mapped = key ? IMP_SFX_ALIASES[key] : null;
  if (mapped && IMP_SFX_PROFILES[mapped]) return Object.assign({}, IMP_SFX_PROFILES[mapped]);
  return Object.assign({}, IMP_SFX_PROFILES.default);
}

function createImpulseSfx(vibe = "editorial", sfxProfile = null) {
  let ctx = null, enabled = true, whiteBuf = null, pinkBuf = null;
  const energetic = vibe === "punchy" || vibe === "doomscroll";
  const prof = typeof sfxProfile === "string" ? sfxProfile : (sfxProfile && sfxProfile.id ? sfxProfile.id : (energetic ? "pop_zine" : "editorial"));
  const defaultWorld = resolveImpulseSfxProfile(sfxProfile || (energetic ? "default" : "editorial_paper"));

  function clampG(v) { return Math.max(0, Math.min(1.5, Number.isFinite(Number(v)) ? Number(v) : 0.7)); }
  function getCtx() {
    if (!enabled || typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch { return null; } }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch {} }
    return ctx;
  }
  function ensureNoise(c) {
    if (!whiteBuf || !pinkBuf) {
      const len = Math.floor(c.sampleRate * 0.5);
      whiteBuf = c.createBuffer(1, len, c.sampleRate);
      pinkBuf = c.createBuffer(1, len, c.sampleRate);
      const wCh = whiteBuf.getChannelData(0);
      const pCh = pinkBuf.getChannelData(0);
      let s = 0x9e3779b9;
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        const wn = r * 2 - 1;
        wCh[i] = wn;
        b0 = 0.99765 * b0 + wn * 0.099046;
        b1 = 0.96300 * b1 + wn * 0.2965164;
        b2 = 0.57000 * b2 + wn * 1.0526913;
        pCh[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + wn * 0.1848) * 0.22));
      }
    }
  }
  function oscVoice(f0, f1, dur, gainVal, type = "sine", delay = 0, attack = 0.004, lpHz = 0) {
    const c = getCtx();
    if (!c || gainVal <= 0.0001) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f0), now);
      if (Math.abs(f1 - f0) > 0.5) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), now + dur);
      }
      const atk = Math.min(attack, dur * 0.45);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      g.gain.linearRampToValueAtTime(0, now + dur + 0.004);
      if (lpHz > 0) {
        const lp = c.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(lpHz, now);
        osc.connect(lp); lp.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {}
  }
  function noiseVoice({ dur = 0.15, gain = 0.04, filterType = "bandpass", f0 = 600, fMid = null, f1 = 1600, q = 1.8, delay = 0, attack = 0.008, pink = false }) {
    const c = getCtx();
    if (!c || gain <= 0.0001) return;
    try {
      ensureNoise(c);
      const now = c.currentTime + delay;
      const src = c.createBufferSource();
      src.buffer = pink ? pinkBuf : whiteBuf;
      const filt = c.createBiquadFilter();
      filt.type = filterType;
      filt.Q.setValueAtTime(q, now);
      filt.frequency.setValueAtTime(Math.max(40, f0), now);
      if (fMid !== null && fMid !== undefined) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(40, fMid), now + dur * 0.45);
        filt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      } else if (Math.abs(f1 - f0) > 1) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      }
      const g = c.createGain();
      const atk = Math.min(attack, dur * 0.45);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      g.gain.linearRampToValueAtTime(0, now + dur + 0.005);
      src.connect(filt); filt.connect(g); g.connect(c.destination);
      src.start(now);
      src.stop(now + dur + 0.012);
    } catch {}
  }

  function playThump(g = 0.7) {
    const k = clampG(g);
    oscVoice(115, 42, 0.16, 0.088 * k, "sine", 0, 0.004, 240);
    oscVoice(88, 38, 0.11, 0.032 * k, prof === "arcade_8bit" ? "square" : "triangle", 0, 0.004, 220);
  }
  function playPop(g = 0.7) {
    const k = clampG(g);
    oscVoice(260, 540, 0.075, 0.052 * k, prof === "arcade_8bit" ? "square" : "sine", 0, 0.003);
    oscVoice(520, 780, 0.038, 0.016 * k, "triangle", 0, 0.002);
  }
  function playWhoosh(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.21, gain: 0.058 * k, filterType: "bandpass", f0: 380, fMid: 1900, f1: 620, q: 1.6, attack: 0.068, pink: true });
  }
  function playDing(g = 0.7) {
    const k = clampG(g);
    oscVoice(880, 880, 0.26, 0.038 * k, "sine", 0, 0.004);
    oscVoice(1320, 1320, 0.24, 0.026 * k, "sine", 0.016, 0.004);
    oscVoice(2640, 2640, 0.11, 0.008 * k, "sine", 0.006, 0.003);
  }
  function playPaper(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.068, gain: 0.044 * k, filterType: "bandpass", f0: 1900, f1: 3800, q: 1.4, delay: 0, attack: 0.012, pink: false });
    noiseVoice({ dur: 0.082, gain: 0.032 * k, filterType: "highpass", f0: 2100, f1: 3600, q: 0.9, delay: 0.046, attack: 0.014, pink: true });
  }
  function playChalk(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.072, gain: 0.036 * k, filterType: "bandpass", f0: 2100, f1: 2450, q: 3.1, delay: 0, attack: 0.01, pink: false });
    noiseVoice({ dur: 0.085, gain: 0.030 * k, filterType: "bandpass", f0: 2350, f1: 1950, q: 2.8, delay: 0.058, attack: 0.012, pink: false });
  }
  function playShutter(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.026, gain: 0.056 * k, filterType: "bandpass", f0: 1600, f1: 1850, q: 2.8, delay: 0, attack: 0.002, pink: false });
    oscVoice(320, 140, 0.024, 0.026 * k, "triangle", 0, 0.002);
    noiseVoice({ dur: 0.048, gain: 0.048 * k, filterType: "bandpass", f0: 3400, f1: 2800, q: 2.4, delay: 0.028, attack: 0.002, pink: false });
  }
  function playTick(g = 0.7) {
    const k = clampG(g);
    oscVoice(2600, 1850, 0.018, 0.034 * k, "triangle", 0, 0.0015);
    noiseVoice({ dur: 0.016, gain: 0.024 * k, filterType: "bandpass", f0: 3200, f1: 2600, q: 3.2, delay: 0, attack: 0.001, pink: false });
  }
  function playStamp(g = 0.7) {
    const k = clampG(g);
    oscVoice(140, 52, 0.18, 0.092 * k, "sine", 0, 0.003, 280);
    oscVoice(96, 44, 0.12, 0.034 * k, "triangle", 0, 0.003, 260);
    noiseVoice({ dur: 0.044, gain: 0.052 * k, filterType: "bandpass", f0: 1400, f1: 2600, q: 1.5, delay: 0.002, attack: 0.002, pink: false });
  }
  function playRiser(g = 0.7) {
    const k = clampG(g);
    oscVoice(180, 520, 0.34, 0.030 * k, "triangle", 0, 0.22, 950);
    oscVoice(180, 520, 0.34, 0.014 * k, "sawtooth", 0, 0.24, 780);
    noiseVoice({ dur: 0.34, gain: 0.038 * k, filterType: "bandpass", f0: 420, f1: 2200, q: 1.8, delay: 0, attack: 0.24, pink: true });
  }
  function playChime(g = 0.7) {
    const k = clampG(g);
    oscVoice(523.25, 523.25, 0.38, 0.032 * k, "sine", 0, 0.014);
    oscVoice(659.25, 659.25, 0.35, 0.026 * k, "sine", 0.026, 0.014);
    oscVoice(783.99, 783.99, 0.32, 0.024 * k, "sine", 0.052, 0.014);
    oscVoice(1046.5, 1046.5, 0.22, 0.009 * k, "triangle", 0.026, 0.012);
  }
  function playGlitch(g = 0.7) {
    const k = clampG(g);
    oscVoice(920, 920, 0.027, 0.028 * k, "square", 0, 0.002, 2600);
    oscVoice(640, 640, 0.025, 0.024 * k, "square", 0.028, 0.002, 2400);
    oscVoice(1280, 1280, 0.030, 0.026 * k, "triangle", 0.054, 0.002, 3000);
  }
  function playSlide(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.14, gain: 0.044 * k, filterType: "bandpass", f0: 700, f1: 1450, q: 5.2, delay: 0, attack: 0.018, pink: true });
    oscVoice(700, 1450, 0.13, 0.014 * k, "sine", 0.004, 0.016);
  }
  function playConfirm(g = 0.7) {
    const k = clampG(g);
    oscVoice(587.33, 587.33, 0.12, 0.034 * k, "sine", 0, 0.005);
    oscVoice(880, 880, 0.15, 0.036 * k, "sine", 0.09, 0.005);
    oscVoice(1760, 1760, 0.09, 0.008 * k, "sine", 0.092, 0.004);
  }
  function playBrush(g = 0.7) {
    const k = clampG(g);
    noiseVoice({ dur: 0.18, gain: 0.044 * k, filterType: "bandpass", f0: 950, fMid: 1850, f1: 720, q: 2.1, delay: 0, attack: 0.036, pink: true });
    oscVoice(240, 180, 0.12, 0.016 * k, "sine", 0.01, 0.02, 420);
  }
  function playSparkle(g = 0.7) {
    const k = clampG(g);
    oscVoice(1318.5, 1318.5, 0.22, 0.020 * k, "sine", 0, 0.006);
    oscVoice(1975.5, 1975.5, 0.20, 0.016 * k, "sine", 0.024, 0.006);
    oscVoice(2637.0, 2637.0, 0.18, 0.011 * k, "sine", 0.048, 0.006);
  }
  function playClickSoft(g = 0.7) {
    const k = clampG(g);
    oscVoice(1650, 920, 0.016, 0.028 * k, "triangle", 0, 0.0015, 2200);
    oscVoice(1850, 1040, 0.014, 0.020 * k, "triangle", 0.065, 0.0015, 2200);
  }
  function playSwell(g = 0.7) {
    const k = clampG(g);
    const bp = (bgmNodes && bgmNodes.profile) || resolveImpulseBgmProfile(defaultWorld);
    const f0 = (bp && bp.notes && bp.notes.root) || 196;
    const f1 = (bp && bp.notes && bp.notes.fifth) || 293.66;
    oscVoice(f0, f0 * 1.005, 0.36, 0.024 * k, "sine", 0, 0.24, 900);
    oscVoice(f1, f1 * 1.005, 0.36, 0.018 * k, "triangle", 0.02, 0.24, 1050);
  }

  const INSTRUMENTS = {
    thump: playThump,
    pop: playPop,
    whoosh: playWhoosh,
    ding: playDing,
    paper: playPaper,
    chalk: playChalk,
    shutter: playShutter,
    tick: playTick,
    stamp: playStamp,
    riser: playRiser,
    chime: playChime,
    glitch: playGlitch,
    slide: playSlide,
    confirm: playConfirm,
    brush: playBrush,
    sparkle: playSparkle,
    click_soft: playClickSoft,
    swell: playSwell,
  };

  function playForVerb(motionVerb = "", profile = null, opts = {}) {
    if (!enabled) return;
    const p = profile ? resolveImpulseSfxProfile(profile) : defaultWorld;
    const v = String(motionVerb || "").trim().toLowerCase();
    const mapped = IMP_VERB_SFX_MAP[v];
    const inst = mapped === "brush"
      ? (p.id === "architectural_draft" ? "chalk" : "brush")
      : mapped === "settle"
        ? (p.settle || "confirm")
        : (mapped || p.beat || "tick");
    const baseG = opts && typeof opts.gain === "number" ? opts.gain : 0.56;
    play(inst, { gain: baseG * (p.gainScale ?? 0.85), profile: p });
  }

  function play(name, opts = {}) {
    if (!enabled) return;
    const key = String(name || "tick").toLowerCase();
    const fn = INSTRUMENTS[key] || INSTRUMENTS.tick;
    const g = typeof opts === "number" ? opts : (opts && typeof opts.gain === "number" ? opts.gain : 0.7);
    fn(g);
  }

  function playForWorld(eventKind = "beat", profile = null, opts = {}) {
    if (!enabled) return;
    const p = profile ? resolveImpulseSfxProfile(profile) : defaultWorld;
    const inst = p[eventKind] || p.beat || "tick";
    const baseG = opts && typeof opts.gain === "number"
      ? opts.gain
      : (eventKind === "cut" ? 0.68 : eventKind === "stamp" ? 0.72 : eventKind === "settle" ? 0.62 : 0.52);
    play(inst, { gain: baseG * (p.gainScale ?? 0.85), profile: p });
  }

  function whoosh(arg1, arg2, arg3, arg4) {
    if (typeof arg1 === "number" && typeof arg2 === "number") {
      noiseVoice({
        dur: Math.max(0.05, arg1),
        gain: Math.max(0.005, Math.min(0.12, arg2)),
        filterType: "bandpass",
        f0: arg3 || 380,
        f1: arg4 || 1800,
        q: 1.7,
        attack: arg1 * 0.35,
        pink: true,
      });
      return;
    }
    const g = arg1 && typeof arg1 === "object" ? arg1.gain : (typeof arg1 === "number" ? arg1 : 0.7);
    playWhoosh(g);
  }
  function markerSwish(g = 0.7) { playChalk(g); }

  // Warm subtle procedural background underscore (lowpass foundation pad + phrased world-matched felt pulse, zero external audio)
  let bgmNodes = null;
  function stopBgm(fadeSec = 0.18) {
    if (!bgmNodes) return;
    const old = bgmNodes;
    bgmNodes = null;
    if (old.pulseTimer) { try { clearInterval(old.pulseTimer); } catch {} }
    try {
      const c = old.ctx;
      const now = c.currentTime;
      const f = Math.max(0.03, Number(fadeSec) || 0.18);
      old.master.gain.cancelScheduledValues(now);
      old.master.gain.setValueAtTime(Math.max(0.0001, old.master.gain.value || 0.0001), now);
      old.master.gain.exponentialRampToValueAtTime(0.0001, now + f);
      old.master.gain.linearRampToValueAtTime(0, now + f + 0.015);
      for (const o of old.oscs) {
        try { o.stop(now + f + 0.025); } catch {}
      }
      setTimeout(() => {
        try {
          for (const o of old.oscs) { try { o.disconnect(); } catch {} }
          old.lp.disconnect();
          old.master.disconnect();
        } catch {}
      }, Math.ceil((f + 0.06) * 1000));
    } catch {}
  }

  function startBgm(bgmProfileOrTheme = null, opts = {}) {
    if (!enabled) return false;
    const c = getCtx();
    if (!c) return false;
    if (bgmNodes) return true;
    try {
      const bp = resolveImpulseBgmProfile(bgmProfileOrTheme || defaultWorld);
      const targetGain = Math.max(0.002, Math.min(0.12, Number(opts.gain ?? bp.padGain ?? 0.042)));
      const now = c.currentTime;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(bp.lpfHz || 520, now);
      lp.Q.setValueAtTime(0.7, now);
      const master = c.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(targetGain, now + 0.65);
      lp.connect(master);
      master.connect(c.destination);

      const n = bp.notes;
      const layers = [
        { freq: n.root, type: "sine", gain: 0.56 },
        { freq: n.root * 1.0025, type: "triangle", gain: 0.14 },
        { freq: n.fifth, type: "sine", gain: 0.24 },
        { freq: n.third, type: "sine", gain: 0.11 },
      ];
      const oscs = [];
      for (const l of layers) {
        const osc = c.createOscillator();
        const og = c.createGain();
        osc.type = l.type;
        osc.frequency.setValueAtTime(Math.max(40, l.freq), now);
        og.gain.setValueAtTime(l.gain, now);
        osc.connect(og);
        og.connect(lp);
        osc.start(now);
        oscs.push(osc);
      }
      // Subtle phrased melodic pulse (pentatonic felt plucks tucked gently below vocal presence)
      const motif = [n.third, n.fifth * 2, n.ninth, n.maj3, n.fifth * 2, n.third, n.subdom * 2, n.fifth * 2];
      const stepMs = energetic ? 580 : 780;
      let stepIdx = 0;
      const pulseTimer = setInterval(() => {
        if (!bgmNodes || !enabled || c.state !== "running") return;
        const curG = bgmNodes.currentGain ?? targetGain;
        if (curG <= 0.0025) return;
        // Rest cleanly on beat 7 of every 8-step phrase so the score breathes organically
        const pos = stepIdx % 8;
        stepIdx++;
        if (pos === 7) return;
        const f = motif[pos % motif.length];
        if (!f) return;
        const accent = pos === 0 || pos === 4 ? 1.15 : 0.85;
        oscVoice(f, f, 0.52, curG * 0.42 * accent, "sine", 0, 0.016, 1250);
        oscVoice(f * 2, f * 2, 0.28, curG * 0.09 * accent, "triangle", 0, 0.012, 1250);
      }, stepMs);
      bgmNodes = { ctx: c, oscs, lp, master, baseGain: targetGain, currentGain: targetGain, profile: bp, pulseTimer };
      return true;
    } catch {
      return false;
    }
  }

  function setBgmGain(targetGain, rampSec = 0.35) {
    if (!bgmNodes) return;
    try {
      const c = bgmNodes.ctx;
      const now = c.currentTime;
      const g = Math.max(0.0001, Math.min(0.12, Number(targetGain) || 0.0001));
      const r = Math.max(0.04, Number(rampSec) || 0.35);
      bgmNodes.currentGain = g;
      bgmNodes.master.gain.cancelScheduledValues(now);
      bgmNodes.master.gain.setValueAtTime(Math.max(0.0001, bgmNodes.master.gain.value || 0.0001), now);
      bgmNodes.master.gain.exponentialRampToValueAtTime(g, now + r);
    } catch {}
  }

  function playCadence(cadenceKind = "authentic", bgmProfileOrTheme = null, opts = {}) {
    if (!enabled) return;
    const c = getCtx();
    if (!c) return;
    const spec = IMP_CADENCE_SPECS[String(cadenceKind || "authentic").toLowerCase()] || IMP_CADENCE_SPECS.authentic;
    const bp = resolveImpulseBgmProfile(bgmProfileOrTheme || defaultWorld);
    const k = clampG(opts && typeof opts.gain === "number" ? opts.gain : 0.72);
    const lpHz = bp.timbre === "bell" ? 2600 : bp.timbre === "pad" ? 1650 : 1950;
    for (const step of spec.steps) {
      const keys = step.keys || [];
      const ratios = step.ratios || [];
      const perVoice = (0.048 * step.gain * k) / Math.max(1, Math.sqrt(keys.length));
      for (let i = 0; i < keys.length; i++) {
        const baseF = bp.notes[keys[i]] || bp.notes.root;
        const freq = baseF * (ratios[i] || 1);
        const strum = i * 0.016;
        oscVoice(freq, freq, step.dur, perVoice, "sine", step.delay + strum, 0.014, lpHz);
        oscVoice(freq * 2, freq * 2, step.dur * 0.58, perVoice * 0.24, "triangle", step.delay + strum, 0.012, lpHz);
      }
    }
    if (spec.lockThump) {
      oscVoice(112, 46, 0.13, 0.068 * k, "sine", 0.13, 0.004, 240);
    }
  }

  return {
    profile: prof,
    worldProfile: defaultWorld,
    play,
    playForWorld,
    playForVerb,
    playCadence,
    startBgm,
    setBgmGain,
    stopBgm,
    beat() {
      if (prof === "sketch_marker") { playChalk(0.55); return; }
      playForWorld("beat", defaultWorld, { gain: 0.48 });
    },
    scene(isPayoff = false) {
      playForWorld(isPayoff ? "settle" : "cut", defaultWorld, { gain: 0.68 });
    },
    ping() { playForWorld("metric", defaultWorld, { gain: 0.52 }); },
    thump: (g) => playThump(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    pop: (g) => playPop(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    whoosh,
    ding: (g) => playDing(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    paper: (g) => playPaper(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    chalk: (g) => playChalk(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    shutter: (g) => playShutter(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    tick: (g) => playTick(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    stamp: (g) => playStamp(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    riser: (g) => playRiser(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    chime: (g) => playChime(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    glitch: (g) => playGlitch(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    slide: (g) => playSlide(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    confirm: (g) => playConfirm(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    brush: (g) => playBrush(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    sparkle: (g) => playSparkle(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    click_soft: (g) => playClickSoft(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    swell: (g) => playSwell(g && typeof g === "object" ? g.gain : (typeof g === "number" ? g : 0.7)),
    markerSwish,
    setEnabled(v) {
      enabled = Boolean(v);
      if (!enabled) stopBgm(0.12);
    },
    isEnabled() { return enabled; },
  };
}

function createImpulseApi(SVG_NS, assetsMap = {}, sfxInstance = null, heroRegistry = {}) {
  const sfxRef = sfxInstance || createImpulseSfx("editorial");
  const _heroReg = (heroRegistry && typeof heroRegistry === "object") ? heroRegistry : {};
  let _heroSeq = 0;
  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function invLerp(a, b, v) { return b === a ? 0 : clamp((v - a) / (b - a), 0, 1); }
  function easeOut(u) { const c = clamp(u, 0, 1); return 1 - Math.pow(1 - c, 3); }
  function easeInOut(u) { const c = clamp(u, 0, 1); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; }
  function easeOutBack(u, s = 1.26) { const c = clamp(u, 0, 1) - 1; return 1 + (s + 1) * c * c * c + s * c * c; }
  function spring(u, damping = 6.2, freq = 10.5) {
    const c = clamp(u, 0, 1);
    if (c <= 0) return 0;
    if (c >= 1) return 1;
    return 1 - Math.exp(-damping * c) * Math.cos(freq * c);
  }
  function pulse(clock, speed = 1.4, lo = 0.86, hi = 1.0) {
    const w = 0.5 + 0.5 * Math.sin((clock || 0) * speed * Math.PI);
    return lerp(lo, hi, w);
  }
  function stagger(u, idx, total, spread = 0.45) {
    const c = clamp(u, 0, 1);
    if (total <= 1) return easeOut(c);
    const delay = (idx / Math.max(1, total - 1)) * spread;
    const span = Math.max(0.18, 1 - spread);
    return easeOut(clamp((c - delay) / span, 0, 1));
  }
  function el(tag, attrs = {}, text = null) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (text !== null && text !== undefined) n.textContent = String(text);
    return n;
  }
  function h(tag, style = "", text = null) {
    const n = document.createElement(tag);
    if (style) n.style.cssText = style;
    if (text !== null && text !== undefined) n.textContent = String(text);
    return n;
  }
  function getVp(vpId) { return IMP_VIEWPORTS[vpId] || IMP_VIEWPORTS.desktop; }
  function getLayout(layoutId) { return IMP_LAYOUTS[layoutId] || IMP_LAYOUTS.chambers; }
  function assetUrl(key) { return (assetsMap && assetsMap[key]) || ""; }

  function fitText(textEl, maxWidth, minSize = 10) {
    if (!textEl || !maxWidth || typeof textEl.getComputedTextLength !== "function") return;
    try {
      let cur = parseFloat(textEl.getAttribute("font-size") || getComputedStyle(textEl).fontSize || "14");
      let len = textEl.getComputedTextLength();
      if (len > maxWidth && cur > minSize) {
        const next = Math.max(minSize, cur * (maxWidth / len) * 0.97);
        textEl.setAttribute("font-size", next.toFixed(1));
      }
    } catch (_) {}
  }

  /**
   * Four-Layer Hybrid Stage (Canvas + Real Media + Native HTML + Inline SVG)
   * Scales cleanly inside any responsive container while giving exact vp.w x vp.h logical coords.
   */
  function createStage(root, opts = {}) {
    root.style.position = "relative";
    root.style.overflow = "hidden";
    const vpEl = h("div", "position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:" + (opts.fill || "#faf8f5") + ";color:" + (opts.color || "#0f172a") + ";");
    vpEl.className = "imp-stage-vp";
    const canvasLayer = h("div", "position:absolute;inset:0;pointer-events:none;");
    canvasLayer.className = "imp-canvas-layer";
    const mediaLayer = h("div", "position:absolute;inset:0;pointer-events:none;overflow:hidden;");
    mediaLayer.className = "imp-media-layer";
    const htmlLayer = h("div", "position:absolute;inset:0;");
    htmlLayer.className = "imp-html";
    const svg = el("svg", { class: "imp-svg", viewBox: "0 0 960 540", style: "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;" });
    vpEl.append(canvasLayer, mediaLayer, htmlLayer, svg);
    root.appendChild(vpEl);

    function update(vpId) {
      const vp = getVp(vpId);
      const r = root.getBoundingClientRect();
      const scale = r.width > 10 ? r.width / vp.w : 1;
      vpEl.style.width = vp.w + "px";
      vpEl.style.height = vp.h + "px";
      vpEl.style.transform = "scale(" + scale.toFixed(4) + ")";
      if (!opts.customViewBox) svg.setAttribute("viewBox", "0 0 " + vp.w + " " + vp.h);
      return vp;
    }
    function safeRect(vpId) {
      const vp = getVp(vpId);
      const pad = vp.id === "mobile" ? 28 : vp.id === "tablet" ? 34 : 42;
      return { x: pad, y: 44, w: vp.w - pad * 2, h: vp.subFenceY - 54, subFenceY: vp.subFenceY, vp };
    }
    return { el: vpEl, canvasLayer, mediaLayer, htmlLayer, svg, update, safeRect };
  }

  let vfxFrameId = 0;
  function _beginFrame() {
    vfxFrameId += 1;
  }
  function nextVfxSlotKey(parentSvg, prefix, explicitId) {
    if (explicitId) return "__impVfx_" + prefix + "_id_" + String(explicitId);
    if (parentSvg.__impVfxFrame !== vfxFrameId) {
      parentSvg.__impVfxFrame = vfxFrameId;
      parentSvg.__impVfxSeq = Object.create(null);
    }
    const seq = (parentSvg.__impVfxSeq[prefix] || 0) + 1;
    parentSvg.__impVfxSeq[prefix] = seq;
    return "__impVfx_" + prefix + "_seq_" + seq;
  }

  function mountHudSlot(parentSvg, kind, explicitId) {
    if (!parentSvg) return null;
    const slotKey = nextVfxSlotKey(parentSvg, kind, explicitId);
    const prev = parentSvg[slotKey];
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    return {
      attach(node) {
        parentSvg[slotKey] = node || null;
        if (node) parentSvg.appendChild(node);
        return node;
      },
      clear() {
        parentSvg[slotKey] = null;
      },
    };
  }

  /**
   * Zero-Boilerplate Bespoke Scene Shell (handles stage chrome ONLY — bodyG stays 100% open & unboxed!).
   * Manages 3-viewport scaling, subtle vfxAtmosphere, fitText-clamped header/kicker/hairline,
   * certified collision-free gauge/stamp dock, and optional closing verdict bar strictly above subFenceY.
   * Returns { st, svg, html, canvas, media, fxBackG, bodyG, fxFrontG, hudG, update(S, frameOpts?) }.
   */
  function composeScene(root, opts = {}) {
    const isDark = Boolean(opts.dark);
    const fill = opts.fill || (isDark ? "#0b1120" : "#faf8f5");
    const color = opts.color || (isDark ? "#f8fafc" : "#141413");
    const accent = opts.accent || (isDark ? "#38bdf8" : "#0f766e");
    const muted = opts.muted || (isDark ? "#94a3b8" : "#57534e");
    const ruleColor = opts.ruleColor || (isDark ? "rgba(148,163,184,0.28)" : "rgba(28,25,23,0.22)");
    const showHeader = opts.header !== false;
    const showHairline = opts.hairline !== false;
    const serifFont = opts.serif ? "Georgia,'Times New Roman',serif" : "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

    const st = createStage(root, { fill, color, customViewBox: Boolean(opts.customViewBox) });
    const fxBackG = el("g", { class: "imp-fx-back", "data-imp-vfx": "1", "pointer-events": "none" });
    const bodyG = el("g", { class: "imp-body" });
    const fxFrontG = el("g", { class: "imp-fx-front", "data-imp-vfx": "1", "pointer-events": "none" });
    const hudG = el("g", { class: "imp-hud" });
    st.svg.append(fxBackG, bodyG, fxFrontG, hudG);

    const kickerEl = el("text", {
      "font-size": 10.5, "font-weight": 800, "letter-spacing": "0.1em",
      fill: accent, "font-family": "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
    });
    const titleEl = el("text", {
      "font-size": 24, "font-weight": 900, "letter-spacing": "-0.02em",
      fill: color, "font-family": serifFont,
    });
    const ruleEl = el("path", { fill: "none", stroke: ruleColor, "stroke-width": 1.2 });
    const verdictG = el("g", { class: "imp-verdict-bar" });
    const verdictBg = el("rect", { rx: 2, stroke: "none" });
    const verdictBar = el("rect", { rx: 0, stroke: "none" });
    const verdictTxt = el("text", {
      "font-size": 13.5, "font-weight": 800,
      fill: isDark ? "#f8fafc" : "#141413",
      "font-family": serifFont,
    });
    verdictG.append(verdictBg, verdictBar, verdictTxt);
    hudG.append(kickerEl, titleEl, ruleEl, verdictG);

    let lastCtx = null;
    const activeStampKeys = new Set();
    function clearComposeStamps() {
      for (const k of activeStampKeys) {
        const prevS = hudG[k];
        if (prevS && prevS.parentNode) prevS.parentNode.removeChild(prevS);
        hudG[k] = null;
      }
      activeStampKeys.clear();
    }
    function update(S, frameOpts = {}) {
      const vp = st.update(S && S.viewport ? S.viewport : "desktop");
      const mob = vp.id === "mobile";
      const tab = vp.id === "tablet";
      const pad = mob ? 24 : tab ? 30 : 38;
      const b0 = S && typeof S.beat === "function" ? S.beat(0, 0.8) : 1;
      const b1 = S && typeof S.beat === "function" ? S.beat(1, 0.85) : 1;
      const b2 = S && typeof S.beat === "function" ? S.beat(2, 0.85) : 1;

      if (opts.atmosphere !== false) {
        vfxAtmosphere(st.svg, {
          themeId: opts.themeId || "",
          vpId: vp.id,
          dark: isDark,
          accent,
          focusX: frameOpts.focusX ?? null,
          focusY: frameOpts.focusY ?? null,
          focusStrength: frameOpts.focusStrength ?? 0,
        });
      }

      // Optional certified collision-free gauge dock
      const baseGauge = opts.gauge && typeof opts.gauge === "object" ? opts.gauge : null;
      const dynGauge = frameOpts.gauge && typeof frameOpts.gauge === "object" ? frameOpts.gauge : null;
      const gSpec = (baseGauge || dynGauge) ? Object.assign({}, baseGauge || {}, dynGauge || {}) : null;
      const hasGauge = Boolean(gSpec && gSpec.show !== false && (gSpec.opacity === undefined || gSpec.opacity > 0.02));
      if (hasGauge) {
        const gRect = mob
          ? { x: 24, y: 18, w: 492, h: 52 }
          : tab
            ? { x: 520, y: 16, w: 224, h: 52 }
            : { x: 700, y: 16, w: 236, h: 52 };
        const pNorm = S && typeof S.p === "number" ? clamp(S.p, 0, 1) : 0.5;
        const val01 = gSpec.value01 !== undefined
          ? gSpec.value01
          : lerp(gSpec.from01 ?? 0.35, gSpec.to01 ?? 0.85, easeInOut(pNorm));
        const gNode = casualGauge(hudG, {
          id: "compose_gauge",
          x: gRect.x,
          y: gRect.y,
          w: gRect.w,
          h: gRect.h,
          label: gSpec.label || "STATUS",
          value01: val01,
          states: gSpec.states || ["LOW", "MID", "HIGH"],
          valueText: gSpec.valueText || "",
          style: gSpec.style || "telemetry",
          dark: gSpec.dark !== undefined ? gSpec.dark : isDark,
        });
        if (gNode && gSpec.opacity !== undefined) {
          gNode.setAttribute("opacity", clamp(gSpec.opacity, 0, 1).toFixed(3));
        }
      } else {
        const prevG = hudG["__impVfx_gauge_id_compose_gauge"];
        if (prevG && prevG.parentNode) prevG.parentNode.removeChild(prevG);
        hudG["__impVfx_gauge_id_compose_gauge"] = null;
      }

      // Optional crisp fitText-clamped header (kicker + title + hairline)
      const kickerStr = frameOpts.kicker !== undefined ? String(frameOpts.kicker || "") : String(opts.kicker || "");
      const titleStr = frameOpts.title !== undefined ? String(frameOpts.title || "") : String(opts.title || "");
      const renderHeader = showHeader && (kickerStr.length > 0 || titleStr.length > 0);
      const headTop = mob ? (hasGauge ? 86 : 26) : 20;
      const maxHeadW = mob
        ? vp.w - pad * 2
        : (hasGauge ? ((tab ? 500 : 676) - pad) : (vp.w - pad * 2));
      let cursorY = headTop;

      if (renderHeader) {
        const headOp = clamp(frameOpts.headerOpacity ?? b0, 0, 1).toFixed(3);
        if (kickerStr) {
          kickerEl.textContent = kickerStr.toUpperCase();
          kickerEl.setAttribute("x", pad);
          kickerEl.setAttribute("y", (cursorY + 11).toFixed(1));
          kickerEl.setAttribute("font-size", mob ? "10.5" : "10.5");
          kickerEl.setAttribute("opacity", headOp);
          fitText(kickerEl, maxHeadW, 8.5);
          cursorY += 20;
        } else {
          kickerEl.textContent = "";
          kickerEl.setAttribute("opacity", "0");
        }
        if (titleStr) {
          const baseFs = mob ? 22 : tab ? 22 : 24;
          titleEl.textContent = titleStr;
          titleEl.setAttribute("x", pad);
          titleEl.setAttribute("y", (cursorY + baseFs * 0.88).toFixed(1));
          titleEl.setAttribute("font-size", String(baseFs));
          titleEl.setAttribute("opacity", headOp);
          fitText(titleEl, maxHeadW, mob ? 15 : 17);
          cursorY += baseFs + 9;
        } else {
          titleEl.textContent = "";
          titleEl.setAttribute("opacity", "0");
        }
        if (!mob && hasGauge) cursorY = Math.max(cursorY, 74);
        if (showHairline) {
          const ry = cursorY + 4;
          const rRight = vp.w - pad;
          const rd = "M " + pad + " " + ry.toFixed(1) + " L " + rRight + " " + ry.toFixed(1);
          if (ruleEl.__impLastD !== rd) {
            ruleEl.setAttribute("d", rd);
            ruleEl.__impLastD = rd;
            ruleEl.__impPathInit = false;
          }
          drawPath(ruleEl, b0);
          cursorY = ry + 12;
        } else {
          ruleEl.setAttribute("opacity", "0");
          cursorY += 10;
        }
      } else {
        kickerEl.textContent = "";
        titleEl.textContent = "";
        kickerEl.setAttribute("opacity", "0");
        titleEl.setAttribute("opacity", "0");
        ruleEl.setAttribute("opacity", "0");
        if (!mob && hasGauge) cursorY = 78;
      }

      // Optional closing verdict strip strictly above vp.subFenceY
      const baseVerdict = opts.verdict && typeof opts.verdict === "object" ? opts.verdict : (typeof opts.verdict === "string" ? { text: opts.verdict } : null);
      const dynVerdict = frameOpts.verdict && typeof frameOpts.verdict === "object" ? frameOpts.verdict : (typeof frameOpts.verdict === "string" ? { text: frameOpts.verdict } : null);
      const vSpec = (baseVerdict || dynVerdict) ? Object.assign({}, baseVerdict || {}, dynVerdict || {}) : null;
      const hasVerdict = Boolean(vSpec && String(vSpec.text || "").trim().length > 0 && vSpec.show !== false);
      const barH = mob ? 38 : 34;
      let bodyBottom = vp.subFenceY - 12;

      if (hasVerdict) {
        const vU = clamp(vSpec.u !== undefined ? vSpec.u : b2, 0, 1);
        const vy = vp.subFenceY - barH - 12;
        const vw = vp.w - pad * 2;
        const vAccent = vSpec.accent || accent;
        verdictBg.setAttribute("x", pad);
        verdictBg.setAttribute("y", vy.toFixed(1));
        verdictBg.setAttribute("width", vw);
        verdictBg.setAttribute("height", barH);
        verdictBg.setAttribute("fill", isDark ? "rgba(15,23,42,0.88)" : "rgba(255,253,248,0.92)");
        verdictBar.setAttribute("x", pad);
        verdictBar.setAttribute("y", vy.toFixed(1));
        verdictBar.setAttribute("width", 4);
        verdictBar.setAttribute("height", barH);
        verdictBar.setAttribute("fill", vAccent);
        verdictTxt.textContent = String(vSpec.text).trim();
        verdictTxt.setAttribute("x", pad + 14);
        verdictTxt.setAttribute("y", (vy + barH * 0.64).toFixed(1));
        verdictTxt.setAttribute("font-size", mob ? "14" : "13.5");
        verdictTxt.setAttribute("fill", vSpec.color || (isDark ? "#f8fafc" : "#141413"));
        fitText(verdictTxt, vw - 26, 10.5);
        verdictG.setAttribute("opacity", vU.toFixed(3));
        verdictG.setAttribute("transform", vU < 0.99 ? "translate(0," + lerp(10, 0, easeOut(vU)).toFixed(2) + ")" : "");
        bodyBottom = vy - 12;
      } else {
        verdictG.setAttribute("opacity", "0");
        verdictTxt.textContent = "";
      }

      const bodyH = Math.max(120, bodyBottom - cursorY);
      const bodyW = vp.w - pad * 2;
      const body = {
        x: pad,
        y: cursorY,
        w: bodyW,
        h: bodyH,
        cx: pad + bodyW / 2,
        cy: cursorY + bodyH / 2,
        right: pad + bodyW,
        bottom: cursorY + bodyH,
      };
      const ctx = { vp, mob, tab, pad, headTop, body, b0, b1, b2 };
      lastCtx = ctx;

      // Optional reaction / editorial stamp (supports object, anchor preset, or (ctx)=>spec callback)
      clearComposeStamps();
      const rawStamp = typeof frameOpts.stamp === "function" ? frameOpts.stamp(ctx) : frameOpts.stamp;
      const sSpec = rawStamp && typeof rawStamp === "object" ? rawStamp : null;
      if (sSpec && sSpec.text) {
        drawStamp(sSpec, ctx, gSpec);
      }

      return ctx;
    }

    function drawStamp(sSpec, ctx, gSpec) {
      if (!sSpec || !sSpec.text) return null;
      const c = ctx || lastCtx || { mob: false, pad: 38, body: { x: 38, y: 80, w: 884, h: 360, cx: 480, cy: 260, right: 922, bottom: 440 }, b2: 1 };
      const anchor = String(sSpec.anchor || "bottom-right");
      let sx = sSpec.x;
      let sy = sSpec.y;
      if (sx === undefined || sy === undefined) {
        if (anchor === "top-right") {
          sx = sx !== undefined ? sx : (c.body.right - 92);
          sy = sy !== undefined ? sy : (c.body.y + 28);
        } else if (anchor === "bottom-center") {
          sx = sx !== undefined ? sx : c.body.cx;
          sy = sy !== undefined ? sy : (c.body.bottom - 26);
        } else if (anchor === "top-left") {
          sx = sx !== undefined ? sx : (c.body.x + 92);
          sy = sy !== undefined ? sy : (c.body.y + 28);
        } else {
          sx = sx !== undefined ? sx : (c.mob ? c.body.cx : (c.body.right - 92));
          sy = sy !== undefined ? sy : (c.body.bottom - 26);
        }
      }
      const sid = sSpec.id || "compose_stamp";
      activeStampKeys.add("__impVfx_stamp_id_" + String(sid));
      return stampSlam(hudG, {
        id: sid,
        text: sSpec.text,
        x: sx,
        y: sy,
        color: sSpec.color || accent,
        rot: sSpec.rot !== undefined ? sSpec.rot : -4,
        u: sSpec.u !== undefined ? sSpec.u : c.b2,
        fontSize: sSpec.fontSize || (c.mob ? 13 : 14),
        style: sSpec.style || (gSpec && gSpec.style) || (opts.gauge && opts.gauge.style) || "telemetry",
        dark: sSpec.dark !== undefined ? sSpec.dark : isDark,
      });
    }

    return {
      st,
      svg: st.svg,
      html: st.htmlLayer,
      canvas: st.canvasLayer,
      media: st.mediaLayer,
      fxBackG,
      bodyG,
      fxFrontG,
      hudG,
      kickerEl,
      titleEl,
      ruleEl,
      verdictG,
      stamp(sSpec) { return drawStamp(sSpec, lastCtx, null); },
      update,
    };
  }

  /**
   * Local-Coordinate Responsive Art Panel:
   * Draw a rich bespoke illustration ONCE inside panel.g using fixed local coordinates (0..vbW x 0..vbH),
   * then place it across Desktop 16:9, Tablet 4:3, and Mobile 9:16 in 1 line via panel.place({ x, y, w, h, u }).
   * Use panel.toStage(lx, ly) to project any local anchor (spout, port, arrow tip) into exact stage coords
   * across all 3 viewports so cross-panel connectors NEVER misalign! Pass clip: true to prevent bleed.
   */
  let nextArtClipId = 1;
  function artPanel(parentG, { vbW = 400, vbH = 300, align = "center", clip = false, clipPrefix = "imp_ap_" } = {}) {
    const wrap = el("g", { class: "imp-art-panel" });
    const content = el("g", { class: "imp-art-content" });
    wrap.appendChild(content);
    if (parentG) parentG.appendChild(wrap);
    const w0 = Math.max(1, Number(vbW) || 400);
    const h0 = Math.max(1, Number(vbH) || 300);

    if (clip && parentG) {
      const rootSvg = parentG.ownerSVGElement || (parentG.tagName && parentG.tagName.toLowerCase() === "svg" ? parentG : null);
      if (rootSvg) {
        let defs = rootSvg.querySelector("defs");
        if (!defs) {
          defs = el("defs");
          rootSvg.insertBefore(defs, rootSvg.firstChild);
        }
        const cid = String(clipPrefix || "imp_ap_") + "clip_" + (nextArtClipId++);
        const cp = el("clipPath", { id: cid });
        cp.appendChild(el("rect", { x: 0, y: 0, width: w0, height: h0 }));
        defs.appendChild(cp);
        wrap.setAttribute("clip-path", "url(#" + cid + ")");
      }
    }

    let lastBox = { x: 0, y: 0, w: w0, h: h0, scale: 1 };

    function place({ x = 0, y = 0, w = w0, h: ch = h0, u = 1, dy = 12, scaleFrom = 0.96, back = false } = {}) {
      const scFit = Math.min(Math.max(1, w) / w0, Math.max(1, ch) / h0);
      const drawnW = w0 * scFit;
      const drawnH = h0 * scFit;
      const ox = align === "left" ? x : align === "right" ? (x + w - drawnW) : (x + (w - drawnW) * 0.5);
      const oy = align === "top" ? y : align === "bottom" ? (y + ch - drawnH) : (y + (ch - drawnH) * 0.5);
      const c = clamp(u, 0, 1);
      const e = back ? easeOutBack(c, back === true ? 1.2 : back) : easeOut(c);
      const sc = scFit * lerp(scaleFrom, 1.0, e);
      const shiftY = lerp(dy, 0, e);
      const cx = ox + drawnW * 0.5;
      const cy = oy + drawnH * 0.5;
      const tx = cx - (w0 * sc) * 0.5;
      const ty = cy - (h0 * sc) * 0.5 + shiftY;
      wrap.setAttribute("transform", "translate(" + tx.toFixed(2) + "," + ty.toFixed(2) + ") scale(" + sc.toFixed(4) + ")");
      wrap.setAttribute("opacity", clamp(c * 1.4, 0, 1).toFixed(3));
      lastBox = { x: tx, y: ty, w: w0 * sc, h: h0 * sc, scale: sc };
      return lastBox;
    }

    function toStage(lx = 0, ly = 0) {
      return {
        x: Number((lastBox.x + (Number(lx) || 0) * lastBox.scale).toFixed(2)),
        y: Number((lastBox.y + (Number(ly) || 0) * lastBox.scale).toFixed(2)),
      };
    }

    return { wrap, g: content, vbW: w0, vbH: h0, place, toStage, box: () => lastBox };
  }

  function simCanvas(stageOrParent, { x, y, w, h: ch, bg = "#0f172a", border = "1px solid #1e293b", draw }) {
    const parent = stageOrParent.canvasLayer || stageOrParent;
    let cv = parent.__impCanvas;
    if (!cv) {
      cv = document.createElement("canvas");
      cv.className = "imp-canvas";
      parent.appendChild(cv);
      parent.__impCanvas = cv;
    }
    cv.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + ch + "px;background:" + bg + ";border:" + border + ";border-radius:2px;";
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    const rw = Math.max(1, Math.round(w * dpr)), rh = Math.max(1, Math.round(ch * dpr));
    if (cv.width !== rw || cv.height !== rh) { cv.width = rw; cv.height = rh; }
    const ctx = cv.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, ch);
    if (typeof draw === "function") draw(ctx, w, ch);
    ctx.restore();
    return cv;
  }

  function mountMedia(stage, assetKey, { width = 1120, height = 760 } = {}) {
    const world = h("div", "position:absolute;left:0;top:0;transform-origin:0 0;");
    const src = assetUrl(assetKey) || assetKey;
    const img = document.createElement("img");
    img.src = src;
    img.alt = String(assetKey || "media");
    img.style.cssText = "display:block;width:" + width + "px;height:" + height + "px;pointer-events:none;user-select:none;";
    const maskSvg = el("svg", { viewBox: "0 0 " + width + " " + height, style: "position:absolute;left:0;top:0;width:" + width + "px;height:" + height + "px;pointer-events:none;" });
    world.append(img, maskSvg);
    (stage.mediaLayer || stage).appendChild(world);

    function frameROI({ cx = width / 2, cy = height / 2, zoom = 1.0, vpId = "desktop" }) {
      const vp = getVp(vpId);
      const baseFit = vp.id === "mobile" ? Math.max(vp.w / width, (vp.h * 0.56) / height) : Math.min(vp.w / width, (vp.h - 60) / height);
      const sc = zoom * baseFit;
      const viewCy = vp.id === "mobile" ? vp.h * 0.38 : vp.h * 0.48;
      let tx = vp.w / 2 - cx * sc;
      let ty = viewCy - cy * sc;
      const sw = width * sc, sh = height * sc;
      tx = sw >= vp.w ? clamp(tx, vp.w - sw, 0) : (vp.w - sw) / 2;
      ty = sh >= vp.h - 56 ? clamp(ty, vp.h - 56 - sh, 0) : (vp.h - 56 - sh) / 2;
      world.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + sc.toFixed(4) + ")";
      return { tx, ty, scale: sc };
    }
    return { world, img, maskSvg, frameROI };
  }

  /**
   * Transparent-Background Cutout Image Compositor:
   * Composites an alpha-transparent PNG/WebP/SVG cutout inside stage.mediaLayer
   * with smooth 60fps floating motion, reveal easing, and silhouette drop-shadow.
   */
  function cutout(stage, assetKey, {
    id = "imp_cutout", x = 40, y = 80, w = 360, h: ch = 270,
    u = 1, clock = 0, floatPx = 4, floatSpeed = 1.6,
    scaleFrom = 0.94, rot = 0, shadow = true, fit = "contain",
  } = {}) {
    const parent = stage.mediaLayer || stage;
    const key = "__impCut_" + id;
    let img = parent[key];
    if (!img) {
      img = document.createElement("img");
      img.className = "imp-cutout";
      img.alt = String(assetKey || id);
      parent.appendChild(img);
      parent[key] = img;
    }
    const src = assetUrl(assetKey) || assetKey;
    if (img.getAttribute("data-src") !== src) {
      img.src = src;
      img.setAttribute("data-src", src);
    }
    const c = clamp(u, 0, 1);
    const e = easeOut(c);
    const sc = lerp(scaleFrom, 1.0, e);
    const dy = lerp(16, 0, e) + (floatPx ? Math.sin((clock || 0) * floatSpeed) * floatPx * e : 0);
    const op = clamp(c * 1.4, 0, 1);
    const filterCss = shadow ? "filter:drop-shadow(0 8px 18px rgba(15,23,42,0.22));" : "";
    img.style.cssText =
      "position:absolute;left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;" +
      "width:" + w.toFixed(1) + "px;height:" + ch.toFixed(1) + "px;" +
      "object-fit:" + fit + ";background:transparent;pointer-events:none;user-select:none;" +
      "opacity:" + op.toFixed(3) + ";" +
      "transform:translateY(" + dy.toFixed(2) + "px) rotate(" + rot + "deg) scale(" + sc.toFixed(4) + ");" +
      filterCss;
    return img;
  }

  /**
   * Real-World Example Photo Card:
   * Frames a real photograph inside stage.htmlLayer with smooth 60fps Ken Burns slow-zoom,
   * theme-matched framing ("sticker" | "doodle" | "arcade_hp" | "audit_scale" | "editorial"),
   * optional top-left verdict badge, and a dedicated non-overlapping bottom caption strip
   * (automatically audited by Chrome QA for collisions, bounds, and Dual-Coding coverage).
   */
  function photoCard(stage, assetKey, {
    id = "imp_photo", x = 40, y = 80, w = 360, h: ch = 240,
    u = 1, clock = 0, zoomFrom = 1.02, zoomTo = 1.09, panX = 0, panY = 0,
    caption = "", subcaption = "", badge = "", badgeColor = "#0f766e", badgeTextColor = "#ffffff",
    style = "editorial", dark = false, rot = 0, objectPosition = "center center",
  } = {}) {
    const parent = stage.htmlLayer || stage.mediaLayer || stage;
    const key = "__impPhoto_" + id;
    let refs = parent[key];
    if (!refs) {
      const card = document.createElement("div");
      card.className = "imp-photo-card";
      const photoWrap = document.createElement("div");
      photoWrap.style.cssText = "position:relative;flex:1 1 auto;min-height:0;overflow:hidden;background:#0f172a;";
      const img = document.createElement("img");
      img.alt = String(caption || badge || assetKey || id);
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;user-select:none;transform-origin:center center;";
      const badgeEl = document.createElement("div");
      photoWrap.append(img, badgeEl);
      const capBar = document.createElement("div");
      const capTxt = document.createElement("div");
      const subTxt = document.createElement("div");
      capBar.append(capTxt, subTxt);
      card.append(photoWrap, capBar);
      parent.appendChild(card);
      refs = { card, photoWrap, img, badgeEl, capBar, capTxt, subTxt };
      parent[key] = refs;
    }

    const src = assetUrl(assetKey) || assetKey;
    if (refs.img.getAttribute("data-src") !== src) {
      refs.img.src = src;
      refs.img.setAttribute("data-src", src);
    }

    const c = clamp(u, 0, 1);
    const e = easeOut(c);
    const op = clamp(c * 1.45, 0, 1);
    const dy = lerp(14, 0, e);
    const kb = 0.5 + 0.5 * Math.sin((clock || 0) * 0.45);
    const kbScale = lerp(zoomFrom, zoomTo, clamp(e * 0.35 + kb * 0.65, 0, 1));
    const kbX = (panX || 0) * Math.sin((clock || 0) * 0.35);
    const kbY = (panY || 0) * Math.cos((clock || 0) * 0.35);

    const isSticker = style === "sticker";
    const isDoodle = style === "doodle";
    const isArcade = style === "arcade_hp";
    const isAudit = style === "audit_scale";

    const frameBorder = isSticker ? "2.5px solid #141413"
      : isDoodle ? "2px solid #1e293b"
      : isArcade ? "2px solid #38bdf8"
      : isAudit ? "1.5px solid #1c1917"
      : (dark ? "1.5px solid #334155" : "1.5px solid #cbd5e1");
    const frameRadius = isSticker || isArcade ? "0px" : isDoodle ? "10px" : isAudit ? "2px" : "4px";
    const frameShadow = isSticker ? "4px 4px 0 #141413"
      : isDoodle ? "3px 4px 0 rgba(30,41,59,0.22)"
      : isArcade ? "0 0 14px rgba(56,189,248,0.22)"
      : "0 6px 18px rgba(15,23,42,0.14)";
    const barBg = isSticker ? "#fef7d6"
      : isDoodle ? "#ffffff"
      : isArcade ? "#0b1120"
      : isAudit ? "#faf8f5"
      : (dark ? "#0f172a" : "#ffffff");
    const barInk = isArcade || (!isSticker && !isDoodle && !isAudit && dark) ? "#f8fafc" : "#141413";
    const barMute = isArcade || (!isSticker && !isDoodle && !isAudit && dark) ? "#94a3b8" : "#475569";
    const barTopBorder = isSticker ? "2px solid #141413"
      : isArcade ? "1.5px solid #38bdf8"
      : (dark ? "1px solid #1e293b" : "1px solid #d6d3d1");

    refs.card.style.cssText =
      "position:absolute;left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;" +
      "width:" + Math.max(80, w).toFixed(1) + "px;height:" + Math.max(80, ch).toFixed(1) + "px;" +
      "display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;pointer-events:none;user-select:none;" +
      "background:" + barBg + ";border:" + frameBorder + ";border-radius:" + frameRadius + ";box-shadow:" + frameShadow + ";" +
      "opacity:" + op.toFixed(3) + ";visibility:" + (c <= 0.02 ? "hidden" : "visible") + ";" +
      "transform:translateY(" + dy.toFixed(2) + "px) rotate(" + rot + "deg);";

    refs.img.style.objectPosition = objectPosition;
    refs.img.style.transform = "translate(" + kbX.toFixed(1) + "px," + kbY.toFixed(1) + "px) scale(" + kbScale.toFixed(4) + ")";

    const badgeStr = String(badge || "").trim();
    if (badgeStr) {
      const bBorder = isSticker ? "2px solid #141413" : isArcade ? "1.5px solid " + badgeColor : "none";
      const bShadow = isSticker ? "2px 2px 0 #141413" : "0 2px 8px rgba(15,23,42,0.28)";
      const bBg = isArcade ? "rgba(11,17,32,0.92)" : badgeColor;
      const bInk = isArcade ? badgeColor : (badgeColor === "#facc15" || badgeColor === "#fde047" ? "#141413" : badgeTextColor);
      refs.badgeEl.style.cssText =
        "position:absolute;left:8px;top:8px;max-width:calc(100% - 16px);padding:4px 9px;box-sizing:border-box;" +
        "font-size:11px;font-weight:900;letter-spacing:0.06em;line-height:1.15;text-transform:uppercase;" +
        "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" +
        "background:" + bBg + ";color:" + bInk + ";border:" + bBorder + ";border-radius:" + (isSticker || isArcade ? "0px" : "2px") + ";box-shadow:" + bShadow + ";";
      refs.badgeEl.textContent = badgeStr;
    } else {
      refs.badgeEl.style.display = "none";
      refs.badgeEl.textContent = "";
    }

    const capStr = String(caption || "").trim();
    const subStr = String(subcaption || "").trim();
    if (capStr || subStr) {
      const compact = ch < 175 || w < 220;
      refs.capBar.style.cssText =
        "flex:0 0 auto;padding:" + (compact ? "5px 8px" : "7px 11px") + ";background:" + barBg + ";border-top:" + barTopBorder + ";box-sizing:border-box;";
      refs.capTxt.style.cssText =
        "font-size:" + (compact ? "11.5px" : "12.5px") + ";font-weight:800;line-height:1.25;color:" + barInk + ";" +
        "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
      refs.capTxt.textContent = capStr;
      if (subStr && !compact) {
        refs.subTxt.style.cssText =
          "margin-top:2px;font-size:10.5px;font-weight:600;line-height:1.2;color:" + barMute + ";" +
          "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
        refs.subTxt.textContent = subStr;
      } else {
        refs.subTxt.style.display = "none";
        refs.subTxt.textContent = "";
      }
    } else {
      refs.capBar.style.display = "none";
      refs.capTxt.textContent = "";
      refs.subTxt.textContent = "";
    }
    return refs.card;
  }

  function spotlight(svg, { id = "imp_spot", width = 1120, height = 760, x = 0, y = 0, w = 200, h: sh = 60, rx = 6, scrimOpacity = 0.72, rimColor = "#38bdf8", u = 1 }) {
    let refs = svg.__impSpotRefs;
    if (!refs) {
      const defs = el("defs");
      const mask = el("mask", { id });
      mask.appendChild(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
      const cut = el("rect", { x, y, width: w, height: sh, rx, fill: "#000000" });
      mask.appendChild(cut);
      defs.appendChild(mask);
      const scrim = el("rect", { x: 0, y: 0, width, height, fill: "rgba(9,13,24," + scrimOpacity + ")", mask: "url(#" + id + ")" });
      const rim = el("rect", { x, y, width: w, height: sh, rx, fill: "none", stroke: rimColor, "stroke-width": 3 });
      svg.append(defs, scrim, rim);
      refs = { cut, scrim, rim };
      svg.__impSpotRefs = refs;
    }
    refs.cut.setAttribute("x", x.toFixed(1)); refs.cut.setAttribute("y", y.toFixed(1));
    refs.cut.setAttribute("width", w.toFixed(1)); refs.cut.setAttribute("height", sh.toFixed(1));
    refs.rim.setAttribute("x", x.toFixed(1)); refs.rim.setAttribute("y", y.toFixed(1));
    refs.rim.setAttribute("width", w.toFixed(1)); refs.rim.setAttribute("height", sh.toFixed(1));
    refs.scrim.setAttribute("opacity", clamp(u, 0, 1).toFixed(3));
    refs.rim.setAttribute("opacity", clamp(u, 0, 1).toFixed(3));
    return refs;
  }

  function drawSankey(svg, { title = "", subtitle = "", totalValue = 100, unitPrefix = "$", unitSuffix = "", sourceLabel = "Total", flows = [], vpId = "desktop", uSrc = 1, uRib = 1, uEnd = 1, clock = 0 }) {
    const vp = getVp(vpId);
    const W = vp.w, H = vp.h;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = "";
    const sumVal = Math.max(1, flows.reduce((a, f) => a + (Number(f.val) || 0), 0));
    const fmtVal = (v) => unitPrefix + Math.round(v) + unitSuffix;

    if (vp.id === "mobile") {
      if (title) {
        const mt = el("text", { x: 270, y: 66, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#1c1917" }, title);
        svg.appendChild(mt); fitText(mt, 480, 14);
      }
      if (subtitle) {
        const ms = el("text", { x: 270, y: 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: "#0f766e" }, subtitle);
        svg.appendChild(ms); fitText(ms, 480, 10.5);
      }
      const barX = 44, barW = 452, barY = 118, barH = 38;
      svg.appendChild(el("rect", { x: barX, y: barY, width: (barW * uSrc).toFixed(1), height: barH, rx: 2, fill: "#1c1917" }));
      svg.appendChild(el("text", { x: 270, y: barY + 25, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "#faf8f5" }, sourceLabel + " · " + fmtVal(totalValue * uSrc)));
      const cols = [
        { x: 36, w: 224, y: 452 }, { x: 36, w: 224, y: 632 },
        { x: 280, w: 224, y: 452 }, { x: 280, w: 224, y: 632 },
      ];
      const ribG = el("g"), cardG = el("g");
      let sc = barX;
      flows.slice(0, 4).forEach((f, idx) => {
        const segW = ((Number(f.val) || 0) / sumVal) * barW;
        const sx = sc + segW / 2; sc += segW;
        const dc = cols[idx], dx = dc.x + dc.w / 2, y1 = barY + barH, y2 = dc.y, ym = y1 + (y2 - y1) * 0.48;
        const d = "M " + sx.toFixed(1) + " " + y1 + " C " + sx.toFixed(1) + " " + ym.toFixed(1) + ", " + dx.toFixed(1) + " " + ym.toFixed(1) + ", " + dx.toFixed(1) + " " + y2;
        const pEl = el("path", { d, fill: "none", stroke: f.color || "#0f766e", "stroke-width": Math.max(8, segW * 0.42).toFixed(1), opacity: (0.28 + 0.54 * uRib).toFixed(3) });
        drawPath(pEl, uRib); ribG.appendChild(pEl);
        const dot = el("circle", { r: idx === 0 ? 5.5 : 4, fill: f.color || "#0f766e" });
        travel(pEl, dot, (clock * 0.5 + idx * 0.22) % 1, { opacity: uRib }); ribG.appendChild(dot);

        const g = el("g", { opacity: uEnd.toFixed(3) });
        g.appendChild(el("rect", { x: dc.x, y: dc.y, width: dc.w, height: 152, rx: 2, fill: "#ffffff", stroke: f.color || "#0f766e", "stroke-width": idx === 0 ? 2.5 : 1.5 }));
        g.appendChild(el("rect", { x: dc.x, y: dc.y, width: dc.w, height: 7, fill: f.color || "#0f766e" }));
        const mLbl = el("text", { x: dc.x + 14, y: dc.y + 38, "font-size": 15, "font-weight": 800, fill: "#1c1917" }, f.label);
        const mVal = el("text", { x: dc.x + 14, y: dc.y + 84, "font-size": 34, "font-weight": 800, fill: f.color || "#0f766e" }, fmtVal((Number(f.val) || 0) * uEnd));
        const pct = Math.round(((Number(f.val) || 0) / sumVal) * 100) + "%";
        const noteTxt = unitSuffix === "%" ? (f.note || pct) : (pct + (f.note ? " · " + f.note : ""));
        const mNote = el("text", { x: dc.x + 14, y: dc.y + 118, "font-size": 12, "font-weight": 700, fill: "#475569" }, noteTxt);
        g.append(mLbl, mVal, mNote);
        cardG.appendChild(g);
        fitText(mLbl, dc.w - 26, 10.5);
        fitText(mVal, dc.w - 26, 18);
        fitText(mNote, dc.w - 26, 9.5);
      });
      svg.append(ribG, cardG);
    } else {
      const pad = vp.id === "tablet" ? 36 : 52;
      if (title) {
        const dt = el("text", { x: pad, y: 54, "font-size": 21, "font-weight": 800, fill: "#1c1917" }, title);
        svg.appendChild(dt); fitText(dt, W - pad * 2, 15);
      }
      if (subtitle) {
        const ds = el("text", { x: pad, y: 76, "font-size": 12.5, "font-weight": 600, fill: "#64748b" }, subtitle);
        svg.appendChild(ds); fitText(ds, W - pad * 2, 10.5);
      }
      const totalH = vp.id === "tablet" ? 336 : 304;
      const srcX = pad, srcY = 104, srcW = 132;
      svg.appendChild(el("rect", { x: srcX, y: srcY, width: srcW, height: (totalH * uSrc).toFixed(1), rx: 2, fill: "#1c1917" }));
      svg.appendChild(el("text", { x: srcX + srcW / 2, y: srcY + totalH / 2 - 8, "text-anchor": "middle", "font-size": 30, "font-weight": 800, fill: "#faf8f5" }, fmtVal(totalValue * uSrc)));
      svg.appendChild(el("text", { x: srcX + srcW / 2, y: srcY + totalH / 2 + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: "#cbd5e1" }, sourceLabel));

      const destW = vp.id === "tablet" ? 290 : 356;
      const destX = W - pad - destW;
      const gap = 10;
      const usableH = totalH - gap * Math.max(0, flows.length - 1);
      const rawHeights = flows.map((f) => Math.max(48, ((Number(f.val) || 0) / sumVal) * usableH));
      const rawSum = rawHeights.reduce((a, b) => a + b, 0) || 1;
      const hScale = rawSum > usableH ? usableH / rawSum : 1;
      let syCur = srcY, dyCur = srcY;
      flows.forEach((f, idx) => {
        const frac = (Number(f.val) || 0) / sumVal;
        const srcBH = frac * totalH;
        const dstBH = rawHeights[idx] * hScale;
        const sy = syCur + srcBH / 2, dy = dyCur + dstBH / 2;
        syCur += srcBH;
        const x1 = srcX + srcW, x2 = destX, xm = (x1 + x2) / 2;
        const d = "M " + x1 + " " + sy.toFixed(1) + " C " + xm.toFixed(1) + " " + sy.toFixed(1) + ", " + xm.toFixed(1) + " " + dy.toFixed(1) + ", " + x2 + " " + dy.toFixed(1);
        const pEl = el("path", { d, fill: "none", stroke: f.color || "#0f766e", "stroke-width": Math.max(10, srcBH * 0.88).toFixed(1), opacity: (0.26 + 0.56 * uRib).toFixed(3) });
        drawPath(pEl, uRib); svg.appendChild(pEl);
        const dot = el("circle", { r: 4.5, fill: f.color || "#0f766e" });
        travel(pEl, dot, (clock * 0.45 + idx * 0.19) % 1, { opacity: uRib }); svg.appendChild(dot);

        const g = el("g", { opacity: uEnd.toFixed(3) });
        g.appendChild(el("rect", { x: destX, y: dyCur.toFixed(1), width: destW, height: dstBH.toFixed(1), rx: 2, fill: "#ffffff", stroke: f.color || "#0f766e", "stroke-width": idx === 0 ? 2.4 : 1.4 }));
        g.appendChild(el("rect", { x: destX, y: dyCur.toFixed(1), width: 7, height: dstBH.toFixed(1), fill: f.color || "#0f766e" }));
        const hasNote = Boolean(f.note && dstBH >= 44);
        const lblY = hasNote ? dy - 3 : dy + 5;
        const valText = unitSuffix === "%" ? fmtVal((Number(f.val) || 0) * uEnd) : fmtVal((Number(f.val) || 0) * uEnd) + " (" + Math.round(frac * 100) + "%)";
        const dLbl = el("text", { x: destX + 16, y: lblY.toFixed(1), "font-size": idx === 0 ? 14.5 : 13, "font-weight": 800, fill: "#1c1917" }, f.label);
        const dVal = el("text", { x: destX + destW - 12, y: (dy + 5).toFixed(1), "text-anchor": "end", "font-size": idx === 0 ? 17 : 14.5, "font-weight": 800, fill: f.color || "#0f766e" }, valText);
        g.append(dLbl, dVal);
        fitText(dLbl, destW - 126, 10.5);
        fitText(dVal, 96, 10.5);
        if (hasNote) {
          const dNote = el("text", { x: destX + 16, y: (dy + 14).toFixed(1), "font-size": 10.5, "font-weight": 600, fill: "#475569" }, f.note);
          g.appendChild(dNote);
          fitText(dNote, destW - 126, 9);
        }
        svg.appendChild(g);
        dyCur += dstBH + gap;
      });
    }
  }

  function drawCutawayStack(svg, { title = "", strata = [], vpId = "desktop", uExp = 1, uFlow = 1, clock = 0 }) {
    const vp = getVp(vpId);
    const W = vp.w, H = vp.h;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = "";
    const n = Math.max(1, strata.length);

    if (vp.id === "mobile") {
      if (title) {
        const mt = el("text", { x: 270, y: 66, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#0f172a" }, title);
        svg.appendChild(mt); fitText(mt, 484, 14);
      }
      const sep = lerp(80, Math.min(176, 620 / n), uExp);
      const spineX = 466;
      const spine = el("path", { d: "M " + spineX + " 156 L " + spineX + " " + Math.round(156 + (n - 1) * sep + 48), fill: "none", stroke: "#0284c7", "stroke-width": 4, "stroke-dasharray": "6 6" });
      drawPath(spine, uFlow); svg.appendChild(spine);
      strata.forEach((st, idx) => {
        const y = 128 + idx * sep;
        const g = el("g");
        g.appendChild(el("rect", { x: 42, y, width: 456, height: 96, rx: 3, fill: st.top || "#0f766e" }));
        g.appendChild(el("rect", { x: 42, y: y + 84, width: 456, height: 12, fill: st.side || "#115e59" }));
        g.appendChild(el("circle", { cx: spineX, cy: y + 42, r: 7, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 }));
        const t1 = el("text", { x: 60, y: y + 38, "font-size": 16.5, "font-weight": 800, fill: st.text || "#ffffff" }, st.name);
        const t2 = el("text", { x: 60, y: y + 66, "font-size": 13, "font-weight": 500, fill: st.text || "#ffffff", opacity: 0.9 }, st.detail || "");
        g.append(t1, t2);
        svg.appendChild(g);
        fitText(t1, 382, 12);
        fitText(t2, 382, 10.5);
      });
      for (let di = 0; di < 3; di++) {
        const pk = el("circle", { r: 5.5, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 1.5 });
        travel(spine, pk, (clock * 0.45 + di / 3) % 1, { opacity: uFlow }); svg.appendChild(pk);
      }
    } else {
      if (title) {
        const dt = el("text", { x: W / 2, y: 50, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#0f172a" }, title);
        svg.appendChild(dt); fitText(dt, W - 72, 15);
      }
      const cx = vp.id === "tablet" ? 235 : 480;
      const baseY = vp.id === "tablet" ? 130 : 114;
      const stepY = lerp(24, Math.min(84, (vp.id === "tablet" ? 270 : 250) / Math.max(1, n - 1)), uExp);
      const hw = vp.id === "tablet" ? 144 : 152, hh = 30, dDepth = 15;
      const shaftX = cx - hw + 22;
      const shaft = el("path", { d: "M " + shaftX + " " + (baseY + 2) + " L " + shaftX + " " + (baseY + (n - 1) * stepY + 14), fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-dasharray": "6 5" });
      drawPath(shaft, uFlow); svg.appendChild(shaft);

      for (let idx = n - 1; idx >= 0; idx--) {
        const st = strata[idx];
        const y = baseY + idx * stepY;
        const topPts = [cx + "," + (y - hh), (cx + hw) + "," + y, cx + "," + (y + hh), (cx - hw) + "," + y].join(" ");
        const leftPts = [(cx - hw) + "," + y, cx + "," + (y + hh), cx + "," + (y + hh + dDepth), (cx - hw) + "," + (y + dDepth)].join(" ");
        const rightPts = [(cx + hw) + "," + y, cx + "," + (y + hh), cx + "," + (y + hh + dDepth), (cx + hw) + "," + (y + dDepth)].join(" ");
        svg.appendChild(el("polygon", { points: leftPts, fill: st.side || "#115e59" }));
        svg.appendChild(el("polygon", { points: rightPts, fill: st.side || "#115e59", opacity: 0.78 }));
        svg.appendChild(el("polygon", { points: topPts, fill: st.top || "#0f766e", stroke: "#ffffff", "stroke-width": 1.2 }));
        const slabTxt = el("text", { x: cx + 10, y: y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: st.text || "#ffffff" }, st.name);
        svg.appendChild(slabTxt);
        fitText(slabTxt, hw * 0.96, 9.5);

        const isRight = vp.id === "tablet" ? true : idx % 2 === 0;
        const lx1 = isRight ? cx + hw + 8 : cx - hw - 8;
        const lx2 = isRight ? cx + hw + 28 : cx - hw - 28;
        const gL = el("g", { opacity: uFlow.toFixed(3) });
        gL.appendChild(el("line", { x1: lx1, y1: y + 4, x2: lx2, y2: y + 4, stroke: st.top || "#0f766e", "stroke-width": 2 }));
        gL.appendChild(el("circle", { cx: lx1, cy: y + 4, r: 3.5, fill: st.top || "#0f766e" }));
        const maxLeadW = vp.id === "tablet" ? (W - (lx2 + 16)) : 262;
        const l1 = el("text", { x: isRight ? lx2 + 8 : lx2 - 8, y: y, "text-anchor": isRight ? "start" : "end", "font-size": 12.5, "font-weight": 800, fill: "#0f172a" }, st.name);
        const l2 = el("text", { x: isRight ? lx2 + 8 : lx2 - 8, y: y + 16, "text-anchor": isRight ? "start" : "end", "font-size": 11, "font-weight": 500, fill: "#475569" }, st.detail || "");
        gL.append(l1, l2);
        svg.appendChild(gL);
        fitText(l1, maxLeadW, 10);
        fitText(l2, maxLeadW, 9.5);
      }
      for (let di = 0; di < 3; di++) {
        const pk = el("circle", { r: 5.5, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 1.5 });
        travel(shaft, pk, (clock * 0.55 + di / 3) % 1, { opacity: uFlow }); svg.appendChild(pk);
      }
    }
  }

  function renderCodeDiff(container, { filename = "config.ts", badge = "git diff", lines = [], diffU = 1, fixU = 1 }) {
    let rows = container.__impDiffRows;
    if (!rows) {
      container.innerHTML = "";
      const hdr = h("div", "font-size:11px;color:#94a3b8;border-bottom:1px solid #1e293b;padding-bottom:5px;margin-bottom:6px;display:flex;justify-content:space-between;");
      hdr.append(h("span", "", filename), h("span", "color:#2dd4bf;", badge));
      container.appendChild(hdr);
      rows = lines.map((ln) => {
        const r = h("div", "padding:1px 6px;border-radius:2px;white-space:pre-wrap;overflow-wrap:anywhere;", (ln.n ? ln.n + "  " : "") + ln.t);
        container.appendChild(r);
        return { ...ln, r };
      });
      container.__impDiffRows = rows;
    }
    rows.forEach((ln) => {
      if (ln.kind === "del") {
        ln.r.style.opacity = lerp(0.95, 0.72, fixU).toFixed(3);
        ln.r.style.background = "rgba(225,29,72," + (0.24 * diffU).toFixed(3) + ")";
        ln.r.style.color = "#fda4af";
        ln.r.style.textDecoration = fixU > 0.35 ? "line-through" : "none";
      } else if (ln.kind === "add") {
        ln.r.style.opacity = diffU.toFixed(3);
        ln.r.style.background = "rgba(16,185,129," + (0.24 * diffU).toFixed(3) + ")";
        ln.r.style.color = "#6ee7b7";
        ln.r.style.fontWeight = "700";
      } else {
        ln.r.style.opacity = lerp(0.86, 0.36, diffU).toFixed(3);
        ln.r.style.background = "transparent";
        ln.r.style.color = "#94a3b8";
      }
    });
  }

  function mountBackdrop(svg, opts = {}) {
    const bgG = el("g", { class: "imp-bg" });
    const bleed = Boolean(opts.bleed);
    const pattern = opts.pattern || "none";
    const vbParts = String(svg?.getAttribute?.("viewBox") || "").trim().split(/[\\s,]+/).map(Number);
    const initW = Number.isFinite(vbParts[2]) && vbParts[2] > 0 ? vbParts[2] : 960;
    const initH = Number.isFinite(vbParts[3]) && vbParts[3] > 0 ? vbParts[3] : 540;
    const bgRect = el("rect", {
      x: bleed ? -320 : 0, y: bleed ? -260 : 0,
      width: bleed ? 1600 : initW, height: bleed ? 1060 : initH,
      fill: opts.fill || "#f5edd9",
    });
    const patG = el("g", { class: "imp-bg-pat" });
    bgG.append(bgRect, patG);
    let frame = null;
    if (!bleed && opts.frame !== false) {
      const isZine = pattern === "zine_frame";
      const isArcade = pattern === "crt_grid";
      const pad = isZine ? 12 : 16;
      frame = el("rect", {
        x: pad, y: pad, width: Math.max(0, initW - pad * 2), height: Math.max(0, initH - pad * 2),
        rx: isZine || isArcade ? 0 : 3, fill: "none",
        stroke: opts.frameStroke || (isZine ? "#141413" : isArcade ? "rgba(56,189,248,0.35)" : "rgba(31,41,55,0.22)"),
        "stroke-width": isZine ? 2.5 : isArcade ? 1.5 : 1.2,
      });
      bgG.appendChild(frame);
    }
    svg.insertBefore(bgG, svg.firstChild);

    function drawPattern(W, H) {
      patG.innerHTML = "";
      if (pattern === "ruled") {
        for (let y = 52; y < H - 20; y += 36) {
          patG.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y, stroke: "#e2e8f0", "stroke-width": 1.2 }));
        }
        patG.appendChild(el("line", { x1: 42, y1: 0, x2: 42, y2: H, stroke: "rgba(225,29,72,0.16)", "stroke-width": 1.2 }));
      } else if (pattern === "crt_grid") {
        for (let y = 28; y < H; y += 28) {
          patG.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y, stroke: "rgba(56,189,248,0.06)", "stroke-width": 1 }));
        }
        for (let x = 32; x < W; x += 32) {
          patG.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: H, stroke: "rgba(56,189,248,0.04)", "stroke-width": 1 }));
        }
      } else if (pattern === "newsprint_rules") {
        patG.appendChild(el("line", { x1: 24, y1: 18, x2: W - 24, y2: 18, stroke: "#1c1917", "stroke-width": 2 }));
        patG.appendChild(el("line", { x1: 24, y1: 22, x2: W - 24, y2: 22, stroke: "rgba(28,25,23,0.45)", "stroke-width": 0.9 }));
      }
    }
    drawPattern(initW, initH);
    let lastVpKey = "";
    return {
      update(vpId) {
        if (bleed) return;
        const vp = getVp(vpId);
        if (lastVpKey === vp.id) return;
        lastVpKey = vp.id;
        if (svg && !svg.hasAttribute("data-fixed-viewbox")) {
          svg.setAttribute("viewBox", "0 0 " + vp.w + " " + vp.h);
        }
        bgRect.setAttribute("width", String(vp.w));
        bgRect.setAttribute("height", String(vp.h));
        if (frame) {
          const pad = pattern === "zine_frame" ? 12 : 16;
          frame.setAttribute("width", String(vp.w - pad * 2));
          frame.setAttribute("height", String(vp.h - pad * 2));
        }
        drawPattern(vp.w, vp.h);
      },
    };
  }

  function placeSlot(node, slotIdx, layoutId, vpId, u = 1, opts = {}) {
    if (!node) return;
    const lay = getLayout(layoutId);
    const vpKey = IMP_VIEWPORTS[vpId] ? vpId : "desktop";
    const vpLay = lay[vpKey] || lay.desktop;
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const s = vpLay.slots[clamp(Math.round(slotIdx), 0, vpLay.slots.length - 1)];
    const e = opts.back ? easeOutBack(u, opts.back === true ? 1.22 : opts.back) : easeOut(u);
    const dx = lerp(opts.dx ?? 0, 0, e);
    const dy = lerp(opts.dy ?? 16, 0, e);
    const sc = s.scale * lerp(opts.scaleFrom ?? 0.96, 1, e);
    const op = clamp(u * 1.4, 0, 1) * (opts.baseOpacity ?? 1);
    node.setAttribute("opacity", op.toFixed(3));
    node.setAttribute(
      "transform",
      "translate(" + (s.cx + dx).toFixed(2) + "," + (s.cy + dy).toFixed(2) + ") scale(" + sc.toFixed(4) + ")"
    );
  }

  function placeTitle(node, layoutIdOrVp, vpIdOrU, maybeU) {
    if (!node) return;
    let layoutId = "chambers", vpId = "desktop", u = 1;
    if (IMP_LAYOUTS[layoutIdOrVp]) { layoutId = layoutIdOrVp; vpId = vpIdOrU || "desktop"; u = maybeU ?? 1; }
    else { vpId = layoutIdOrVp || "desktop"; u = vpIdOrU ?? 1; }
    const vpLay = (getLayout(layoutId)[IMP_VIEWPORTS[vpId] ? vpId : "desktop"]) || IMP_LAYOUTS.chambers[IMP_VIEWPORTS[vpId] ? vpId : "desktop"];
    const e = easeOut(u);
    node.setAttribute("opacity", clamp(u * 1.4, 0, 1).toFixed(3));
    node.setAttribute("transform", "translate(" + vpLay.title.x + "," + (vpLay.title.y + lerp(-10, 0, e)).toFixed(2) + ")");
  }

  function placeFooter(node, layoutIdOrVp, vpIdOrU, maybeU) {
    if (!node) return;
    let layoutId = "chambers", vpId = "desktop", u = 1;
    if (IMP_LAYOUTS[layoutIdOrVp]) { layoutId = layoutIdOrVp; vpId = vpIdOrU || "desktop"; u = maybeU ?? 1; }
    else { vpId = layoutIdOrVp || "desktop"; u = vpIdOrU ?? 1; }
    const vpLay = (getLayout(layoutId)[IMP_VIEWPORTS[vpId] ? vpId : "desktop"]) || IMP_LAYOUTS.chambers[IMP_VIEWPORTS[vpId] ? vpId : "desktop"];
    const e = easeOut(u);
    node.setAttribute("opacity", clamp(u * 1.4, 0, 1).toFixed(3));
    node.setAttribute("transform", "translate(" + vpLay.footer.x + "," + (vpLay.footer.y + lerp(10, 0, e)).toFixed(2) + ")");
  }

  function drawPath(pathEl, u) {
    if (!pathEl) return;
    if (!pathEl.__impPathInit) {
      const origDash = pathEl.getAttribute("stroke-dasharray");
      if (origDash && origDash !== "1.02 1.02" && pathEl.__impOrigDash === undefined) {
        pathEl.__impOrigDash = origDash;
      }
      pathEl.setAttribute("pathLength", "1");
      pathEl.__impPathInit = true;
    }
    const c = clamp(u, 0, 1);
    if (c >= 0.995 && pathEl.__impOrigDash) {
      pathEl.setAttribute("stroke-dasharray", pathEl.__impOrigDash);
      pathEl.removeAttribute("stroke-dashoffset");
    } else {
      pathEl.setAttribute("stroke-dasharray", "1.02 1.02");
      pathEl.setAttribute("stroke-dashoffset", (1.02 * (1 - c)).toFixed(4));
    }
    pathEl.setAttribute("opacity", c <= 0.004 ? "0" : "1");
  }

  function connectSlots(pathEl, fromIdx, toIdx, layoutId, vpId, u = 1) {
    if (!pathEl) return;
    const lay = getLayout(layoutId);
    const vpKey = IMP_VIEWPORTS[vpId] ? vpId : "desktop";
    const vpLay = lay[vpKey];
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const a = vpLay.slots[clamp(fromIdx, 0, 2)];
    const b = vpLay.slots[clamp(toIdx, 0, 2)];
    const ba = lay.slotBounds[clamp(fromIdx, 0, 2)];
    const bb = lay.slotBounds[clamp(toIdx, 0, 2)];
    let d = "";
    if (vpKey === "mobile") {
      const y1 = a.cy + (ba.hh + 4) * a.scale;
      const y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + a.cx + " " + y1.toFixed(1) + " C " + a.cx + " " + ym.toFixed(1) + ", " + b.cx + " " + ym.toFixed(1) + ", " + b.cx + " " + y2.toFixed(1);
    } else if (layoutId === "hero-chart" && vpKey === "tablet" && fromIdx === 0) {
      const x1 = a.cx + (toIdx === 1 ? -90 : 90), y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx, y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else if (layoutId === "chambers" && vpKey === "tablet" && fromIdx === 1 && toIdx === 2) {
      const x1 = a.cx, y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx + (bb.hw + 4) * b.scale, y2 = b.cy;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + y2.toFixed(1) + ", " + (x2 + 45).toFixed(1) + " " + y2.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else if (layoutId === "before-after" && toIdx === 2) {
      const x1 = a.cx, y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx + (fromIdx === 0 ? -90 : 90), y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else {
      const x1 = a.cx + (ba.hw + 4) * a.scale;
      const x2 = b.cx - (bb.hw + 4) * b.scale;
      const xm = (x1 + x2) / 2;
      d = "M " + x1.toFixed(1) + " " + a.cy.toFixed(1) + " C " + xm.toFixed(1) + " " + a.cy.toFixed(1) + ", " + xm.toFixed(1) + " " + b.cy.toFixed(1) + ", " + x2.toFixed(1) + " " + b.cy.toFixed(1);
    }
    if (pathEl.__impLastD !== d) {
      pathEl.setAttribute("d", d);
      pathEl.__impLastD = d;
      pathEl.__impPathInit = false;
    }
    drawPath(pathEl, u);
  }

  function travel(pathEl, markerEl, phase01, opts = {}) {
    if (!pathEl || !markerEl) return;
    try {
      const len = pathEl.getTotalLength();
      if (!len || len < 1) return;
      const p = ((phase01 % 1) + 1) % 1;
      const pt = pathEl.getPointAtLength(len * p);
      if (markerEl.tagName === "circle") {
        markerEl.setAttribute("cx", pt.x.toFixed(2));
        markerEl.setAttribute("cy", pt.y.toFixed(2));
      } else if (opts.orient) {
        const pt2 = pathEl.getPointAtLength(Math.min(len, len * p + 2));
        const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * (180 / Math.PI);
        markerEl.setAttribute("transform", "translate(" + pt.x.toFixed(2) + "," + pt.y.toFixed(2) + ") rotate(" + ang.toFixed(1) + ")");
      } else {
        markerEl.setAttribute("transform", "translate(" + pt.x.toFixed(2) + "," + pt.y.toFixed(2) + ")");
      }
      if (opts.opacity !== undefined) markerEl.setAttribute("opacity", clamp(opts.opacity, 0, 1).toFixed(3));
    } catch (_) {}
  }

  function reveal(node, u, opts = {}) {
    if (!node) return;
    if (node.__impBaseTf === undefined) {
      node.__impBaseTf = (node.getAttribute("transform") || "").trim();
    }
    const e = opts.back ? easeOutBack(u, opts.back === true ? 1.25 : opts.back) : easeOut(u);
    const op = clamp(u * 1.35, 0, 1) * (opts.baseOpacity ?? 1);
    const dx = lerp(opts.dx ?? 0, 0, e);
    const dy = lerp(opts.dy ?? 14, 0, e);
    node.setAttribute("opacity", op.toFixed(3));
    const base = node.__impBaseTf;
    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      const delta = "translate(" + dx.toFixed(2) + "," + dy.toFixed(2) + ")";
      node.setAttribute("transform", base ? base + " " + delta : delta);
    } else if (base) {
      node.setAttribute("transform", base);
    } else {
      node.removeAttribute("transform");
    }
  }

  function focus(node, weight01, dim = 0.36) {
    if (!node) return;
    node.setAttribute("opacity", lerp(dim, 1.0, clamp(weight01, 0, 1)).toFixed(3));
  }

  function focusLayer(node, S, beatIdx, opts = {}) {
    const dimOpacity = opts.dimOpacity ?? 0.22;
    const enterDur = opts.enterDur ?? 0.72;
    const dimDur = opts.dimDur ?? 0.55;
    const dimAfter = opts.dimAfter !== false;
    const scaleFocus = opts.scaleFocus ?? 1.0;
    const dy = opts.dy ?? 12;
    const uEnter = (S && typeof S.beat === "function") ? clamp(S.beat(beatIdx, enterDur), 0, 1) : 1;
    const bLen = (S && S.beatStarts) ? S.beatStarts.length : 0;
    const hasNext = dimAfter && (beatIdx + 1 < bLen);
    const uNext = hasNext && S && typeof S.beat === "function" ? clamp(S.beat(beatIdx + 1, dimDur), 0, 1) : 0;
    let op = hasNext ? uEnter * (1 - (1 - dimOpacity) * uNext) : uEnter;
    // Automatic final-scene un-ghosting: earlier layers bloom smoothly back to 100% ink clarity on the closing beat
    if (hasNext && S && S.isFinalScene && S.autoUnDim !== false && opts.keepDimAtEnd !== true && S.endingResolve > 0) {
      op = lerp(op, uEnter, clamp(S.endingResolve, 0, 1));
    }
    const active = clamp(uEnter * (1 - uNext), 0, 1);
    if (!node) return { opacity: op, enter: uEnter, active };

    const isSvg = node.namespaceURI === SVG_NS || (!node.style && typeof node.setAttribute === "function");
    const shiftY = (1 - uEnter) * dy;
    const sc = lerp(1.0, scaleFocus, active);

    if (isSvg) {
      if (typeof node.hasAttribute === "function" && !node.hasAttribute("data-imp-base-tx")) {
        const orig = node.__impBaseTf !== undefined ? node.__impBaseTf : (node.getAttribute("transform") || "").trim();
        node.setAttribute("data-imp-base-tx", orig);
        if (node.__impBaseTf === undefined) node.__impBaseTf = orig;
      }
      const base = (typeof node.getAttribute === "function" ? (node.getAttribute("data-imp-base-tx") || "") : (node.__impBaseTf || "")).trim();
      node.setAttribute("opacity", clamp(op, 0, 1).toFixed(3));
      const parts = [];
      if (base) parts.push(base);
      if (Math.abs(shiftY) > 0.05) parts.push("translate(0," + shiftY.toFixed(2) + ")");
      if (Math.abs(sc - 1.0) > 0.001) parts.push("scale(" + sc.toFixed(4) + ")");
      if (parts.length > 0) node.setAttribute("transform", parts.join(" "));
      else if (typeof node.removeAttribute === "function") node.removeAttribute("transform");
    } else if (node.style) {
      if (typeof node.hasAttribute === "function" && !node.hasAttribute("data-imp-base-tx")) {
        const orig = (node.style.transform || "").trim();
        node.setAttribute("data-imp-base-tx", orig);
      }
      const base = (typeof node.getAttribute === "function" ? (node.getAttribute("data-imp-base-tx") || "") : "").trim();
      node.style.opacity = clamp(op, 0, 1).toFixed(3);
      const parts = [];
      if (base && base !== "none") parts.push(base);
      if (Math.abs(shiftY) > 0.05) parts.push("translateY(" + shiftY.toFixed(2) + "px)");
      if (Math.abs(sc - 1.0) > 0.001) parts.push("scale(" + sc.toFixed(4) + ")");
      node.style.transform = parts.length > 0 ? parts.join(" ") : "";
    }
    return { opacity: op, enter: uEnter, active };
  }

  function sfxCue(S, name, cueSec, opts = {}) {
    if (!S || !S.sfx || typeof cueSec !== "number" || !Number.isFinite(cueSec)) return false;
    const curT = typeof S.t === "number" ? S.t : (typeof S.localT === "number" ? S.localT : NaN);
    if (!Number.isFinite(curT)) return false;
    const key = String(name || "tick") + "@" + cueSec.toFixed(2);
    if (S._sfxFired && curT < cueSec - 0.2) {
      delete S._sfxFired[key];
    }
    if (!S.playing) return false;
    if (!S._sfxFired) S._sfxFired = Object.create(null);
    if (curT >= cueSec && curT - cueSec <= 0.14 && !S._sfxFired[key]) {
      S._sfxFired[key] = true;
      if (typeof S.sfx.play === "function") {
        S.sfx.play(name, { gain: opts.gain ?? 0.65, profile: S.sfxProfile });
        return true;
      }
    }
    return false;
  }

  function camera(svgEl, spec = {}) {
    if (!svgEl) return;
    const vp = getVp(spec.viewport || "desktop");
    const zoom = clamp(spec.zoom ?? 1.0, 1.0, 1.18);
    const w = vp.w / zoom;
    const hVal = vp.h / zoom;
    const cx = clamp(spec.cx ?? vp.w / 2, w / 2, vp.w - w / 2);
    const cy = clamp(spec.cy ?? vp.h / 2, hVal / 2, vp.h - hVal / 2);
    svgEl.setAttribute("viewBox", (cx - w / 2).toFixed(2) + " " + (cy - hVal / 2).toFixed(2) + " " + w.toFixed(2) + " " + hVal.toFixed(2));
  }

  function cameraSlot(svgEl, slotIdx, zoom, layoutId, vpId) {
    const vp = getVp(vpId);
    const vpLay = getLayout(layoutId)[vp.id];
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const s = vpLay.slots[clamp(Math.round(slotIdx), 0, vpLay.slots.length - 1)];
    const k = clamp((zoom - 1) / 0.14, 0, 1);
    camera(svgEl, {
      viewport: vp.id,
      cx: lerp(vp.w / 2, s.cx, k * 0.65),
      cy: lerp(vp.h / 2, s.cy, k * 0.65),
      zoom,
    });
  }

  function cameraFollow(svgEl, spec = {}) {
    if (!svgEl) return;
    const vp = getVp(spec.viewport || "desktop");
    const worldW = spec.worldW || 960;
    const worldH = spec.worldH || 540;
    const cx = clamp(spec.cx ?? worldW / 2, 0, worldW);
    const cy = clamp(spec.cy ?? worldH / 2, 0, worldH);
    const desktopZoom = clamp(spec.zoom ?? 1.0, 1.0, 2.2);
    let vw, vh, vx, vy;
    if (vp.id === "mobile") {
      const mZoom = clamp(spec.mobileZoom ?? 1.0, 0.85, 2.0);
      const maxVw = Math.min(worldW, worldH * (vp.w / vp.h));
      vw = Math.min(maxVw, (worldW * 0.375) / mZoom);
      vh = Math.min(worldH, vw * (vp.h / vp.w));
      vw = vh * (vp.w / vp.h);
      vx = clamp(cx - vw / 2, 0, Math.max(0, worldW - vw));
      vy = clamp(cy - vh * 0.46, 0, Math.max(0, worldH - vh));
    } else if (vp.id === "tablet") {
      const tZoom = clamp(spec.tabletZoom ?? Math.max(1.0, desktopZoom * 0.96), 0.95, 2.0);
      vh = Math.min(worldH, worldH / tZoom);
      vw = Math.min(worldW, vh * (vp.w / vp.h));
      vh = vw * (vp.h / vp.w);
      vx = clamp(cx - vw / 2, 0, Math.max(0, worldW - vw));
      vy = clamp(cy - vh / 2, 0, Math.max(0, worldH - vh));
    } else {
      vw = worldW / desktopZoom;
      vh = worldH / desktopZoom;
      vx = clamp(cx - vw / 2, 0, Math.max(0, worldW - vw));
      vy = clamp(cy - vh / 2, 0, Math.max(0, worldH - vh));
    }
    svgEl.setAttribute("viewBox", vx.toFixed(2) + " " + vy.toFixed(2) + " " + vw.toFixed(2) + " " + vh.toFixed(2));
    return { vx, vy, vw, vh };
  }

  function count(u, from, to, decimals = 0) {
    const val = lerp(from, to, easeOut(u));
    return decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
  }

  /**
   * Theme-Congruent Rock-Steady Indicator Gauge (ZERO distracting shuttering/jitter!):
   * Supports 5 cohesive visual world styles:
   *   - "telemetry"   : Precision engineering instrument bar (all 5 precision themes)
   *   - "sticker"     : Neo-Brutalist Pop-Zine chunky 2.5px ink badge + hard 4px black shadow
   *   - "arcade_hp"   : Retro-Tech Arcade HUD stepped pixel HP/Combo bar (low stress = full HP!)
   *   - "doodle"      : Napkin Sketch marker callout + minimal SVG reacting doodle face
   *   - "audit_scale" : Kinetic Magazine Collage crisp dark print verdict strip (zero slang)
   */
  function casualGauge(parentSvg, {
    id = "",
    x = 24, y = 24, w = 232, h: gh = 52,
    label = "STATUS",
    value01 = 0.85,
    states = ["OPTIMAL", "ELEVATED", "CRITICAL"],
    valueText = "",
    style = "telemetry",
    dark = true,
  } = {}) {
    if (!parentSvg) return null;
    const slot = mountHudSlot(parentSvg, "gauge", id);
    const v = clamp(Number(value01) || 0, 0, 1);
    const danger = v >= 0.68;
    const mid = v >= 0.34 && v < 0.68;
    const status = states[danger ? Math.min(2, states.length - 1) : mid ? Math.min(1, states.length - 1) : 0] || "";
    const vt = String(valueText || "").trim();
    const rightTxt = vt && vt.toUpperCase() !== String(status).trim().toUpperCase() ? status + " · " + vt : (status || vt);
    const g = el("g", { class: "imp-hud-gauge", transform: "translate(" + x.toFixed(2) + "," + y.toFixed(2) + ")" });

    if (style === "sticker") {
      const cardFill = danger ? "#fb5a6a" : mid ? "#facc15" : "#10b981";
      const txtInk = mid ? "#141413" : "#ffffff";
      g.appendChild(el("rect", { x: 4, y: 4, width: w, height: gh, rx: 0, fill: "#141413", stroke: "none" }));
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 0, fill: cardFill, stroke: "#141413", "stroke-width": 2.5 }));
      const lbl = el("text", { x: 10, y: 18, "font-size": 10.5, "font-weight": 900, "letter-spacing": "0.04em", fill: txtInk }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 18, "text-anchor": "end", "font-size": 11.5, "font-weight": 900, fill: txtInk }, rightTxt);
      g.append(lbl, badge);
      const barX = 10, barY = 29, barW = w - 20, barH = 12;
      g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 0, fill: "#141413", stroke: "none" }));
      const fillW = Math.max(8, (barW - 4) * v);
      g.appendChild(el("rect", { x: barX + 2, y: barY + 2, width: fillW.toFixed(1), height: barH - 4, rx: 0, fill: mid ? "#ffffff" : "#facc15", stroke: "none" }));
      slot.attach(g);
      fitText(lbl, Math.max(40, (w - 28) * 0.44), 7.5);
      fitText(badge, Math.max(40, (w - 28) * 0.50), 7.5);
      return g;
    }

    if (style === "arcade_hp") {
      const hp = clamp(1 - v, 0, 1);
      const accent = danger ? "#fb5a6a" : mid ? "#fbbf24" : "#2dd4bf";
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 0, fill: "#0b1120", stroke: accent, "stroke-width": 2 }));
      const lbl = el("text", { x: 10, y: 17, "font-size": 10, "font-weight": 800, "font-family": "ui-monospace,monospace", fill: "#94a3b8" }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 17, "text-anchor": "end", "font-size": 10.5, "font-weight": 900, "font-family": "ui-monospace,monospace", fill: accent }, rightTxt);
      g.append(lbl, badge);
      const barX = 10, barY = 26, barW = w - 20, barH = 16;
      const segs = 10, segGap = 4, segW = (barW - segGap * (segs - 1)) / segs;
      const lit = Math.max(1, Math.round(hp * segs));
      for (let i = 0; i < segs; i++) {
        g.appendChild(el("rect", {
          x: (barX + i * (segW + segGap)).toFixed(1), y: barY, width: segW.toFixed(1), height: barH, rx: 0,
          fill: i < lit ? accent : "#1e293b", stroke: "none",
        }));
      }
      slot.attach(g);
      fitText(lbl, Math.max(40, (w - 28) * 0.44), 7.5);
      fitText(badge, Math.max(40, (w - 28) * 0.50), 7.5);
      return g;
    }

    if (style === "doodle") {
      const accent = danger ? "#e11d48" : mid ? "#d97706" : "#0f766e";
      const faceR = Math.min(18, Math.max(13, (gh - 12) / 2));
      const fCx = w - faceR - 8;
      const fCy = gh / 2;
      const textMaxW = Math.max(48, fCx - faceR - 18);
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 6, fill: "#ffffff", stroke: "#1e293b", "stroke-width": 2 }));
      g.appendChild(el("rect", { x: 8, y: 24, width: Math.min(textMaxW + 4, w - 62).toFixed(1), height: 15, rx: 2, fill: danger ? "#ffe4e6" : mid ? "#fef08a" : "#bbf7d0", stroke: "none" }));
      const lbl = el("text", { x: 10, y: 18, "font-size": 10.5, "font-weight": 800, fill: "#475569" }, String(label));
      const badge = el("text", { x: 10, y: 36, "font-size": 12.5, "font-weight": 900, fill: accent }, rightTxt);
      g.append(lbl, badge);
      // Minimal vector reacting doodle face (cleanly separated from text by >=18px!)
      g.appendChild(el("circle", { cx: fCx.toFixed(1), cy: fCy.toFixed(1), r: faceR.toFixed(1), fill: "#f8f9fb", stroke: "#1e293b", "stroke-width": 2.1 }));
      g.appendChild(el("circle", { cx: (fCx - 5.5).toFixed(1), cy: (fCy - 3.5).toFixed(1), r: 1.9, fill: "#1e293b" }));
      g.appendChild(el("circle", { cx: (fCx + 5.5).toFixed(1), cy: (fCy - 3.5).toFixed(1), r: 1.9, fill: "#1e293b" }));
      if (danger) {
        g.appendChild(el("path", { d: "M " + (fCx - 6).toFixed(1) + " " + (fCy + 7).toFixed(1) + " Q " + fCx.toFixed(1) + " " + (fCy + 2).toFixed(1) + ", " + (fCx + 6).toFixed(1) + " " + (fCy + 7).toFixed(1), fill: "none", stroke: "#1e293b", "stroke-width": 2, "stroke-linecap": "round" }));
        g.appendChild(el("path", { d: "M " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 4).toFixed(1) + " Q " + (fCx + faceR + 4).toFixed(1) + " " + (fCy - faceR + 11).toFixed(1) + ", " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 13).toFixed(1) + " Q " + (fCx + faceR - 6).toFixed(1) + " " + (fCy - faceR + 11).toFixed(1) + ", " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 4).toFixed(1), fill: "#38bdf8", stroke: "none" }));
      } else if (mid) {
        g.appendChild(el("line", { x1: (fCx - 5.5).toFixed(1), y1: (fCy + 5).toFixed(1), x2: (fCx + 5.5).toFixed(1), y2: (fCy + 5).toFixed(1), stroke: "#1e293b", "stroke-width": 2, "stroke-linecap": "round" }));
      } else {
        g.appendChild(el("path", { d: "M " + (fCx - 6.5).toFixed(1) + " " + (fCy + 3).toFixed(1) + " Q " + fCx.toFixed(1) + " " + (fCy + 9.5).toFixed(1) + ", " + (fCx + 6.5).toFixed(1) + " " + (fCy + 3).toFixed(1), fill: "none", stroke: "#0f766e", "stroke-width": 2.2, "stroke-linecap": "round" }));
      }
      slot.attach(g);
      fitText(lbl, textMaxW, 8);
      fitText(badge, textMaxW, 8.5);
      return g;
    }

    if (style === "audit_scale") {
      const accent = danger ? "#f87171" : mid ? "#facc15" : "#2dd4bf";
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 1, fill: "#1c1917", stroke: "none" }));
      g.appendChild(el("rect", { x: 0, y: 0, width: 4, height: gh, fill: accent, stroke: "none" }));
      const lbl = el("text", { x: 12, y: 18, "font-size": 10, "font-weight": 800, "letter-spacing": "0.08em", fill: "#d6d3d1" }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 18, "text-anchor": "end", "font-size": 11.5, "font-weight": 900, fill: accent }, rightTxt);
      g.append(lbl, badge);
      const barX = 12, barY = 32, barW = w - 22, barH = 6;
      g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 1, fill: "#44403c", stroke: "none" }));
      g.appendChild(el("rect", { x: barX, y: barY, width: Math.max(6, barW * v).toFixed(1), height: barH, rx: 1, fill: accent, stroke: "none" }));
      slot.attach(g);
      fitText(lbl, Math.max(40, (w - 30) * 0.42), 7.5);
      fitText(badge, Math.max(40, (w - 30) * 0.52), 7.5);
      return g;
    }

    // Default: "telemetry" (precision instrument gauge)
    const accent = danger ? "#fb5a6a" : mid ? "#f59e0b" : "#2dd4bf";
    const bgFill = dark ? "rgba(15,23,42,0.92)" : "#ffffff";
    const ink = dark ? "#f8fafc" : "#141413";
    const mute = dark ? "#94a3b8" : "#64748b";
    const trackBg = dark ? "#1e293b" : "#e2e8f0";

    g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 3, fill: bgFill, stroke: accent, "stroke-width": danger ? 1.8 : 1.3 }));
    const lbl = el("text", { x: 10, y: 17, "font-size": 10.5, "font-weight": 800, "letter-spacing": "0.06em", fill: mute }, String(label).toUpperCase());
    const badge = el("text", { x: w - 10, y: 17, "text-anchor": "end", "font-size": 11, "font-weight": 900, fill: accent }, rightTxt);
    g.append(lbl, badge);

    const barX = 10, barY = 27, barW = w - 20, barH = 12;
    g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 2, fill: trackBg }));
    const segs = 12, segGap = 2, segW = (barW - segGap * (segs - 1)) / segs;
    const lit = Math.max(1, Math.round(v * segs));
    for (let i = 0; i < segs; i++) {
      const sf = (i + 1) / segs;
      const sc = sf > 0.68 ? "#fb5a6a" : sf > 0.34 ? "#f59e0b" : "#2dd4bf";
      g.appendChild(el("rect", {
        x: (barX + i * (segW + segGap)).toFixed(1), y: barY + 1.5, width: segW.toFixed(1), height: barH - 3, rx: 1,
        fill: i < lit ? sc : "transparent", opacity: i < lit ? "0.94" : "0",
      }));
    }
    const nx = barX + barW * v;
    g.appendChild(el("polygon", { points: nx.toFixed(1) + "," + (barY + barH + 1) + " " + (nx - 4).toFixed(1) + "," + (barY + barH + 7) + " " + (nx + 4).toFixed(1) + "," + (barY + barH + 7), fill: ink }));
    slot.attach(g);
    fitText(lbl, Math.max(40, (w - 32) * 0.42), 7.5);
    fitText(badge, Math.max(40, (w - 32) * 0.50), 7.5);
    return g;
  }

  /**
   * Theme-Congruent Reaction / Editorial Stamp Slam (spring overshoot scale 1.7 -> 1.0, zero-leak DOM slot reuse)
   */
  function stampSlam(parentSvg, { id = "", text = "VERIFIED", x = 480, y = 110, color = "#fb5a6a", rot = -5, u = 1, fontSize = 15, style = "telemetry", dark = true } = {}) {
    if (!parentSvg) return null;
    const slot = mountHudSlot(parentSvg, "stamp", id);
    const c = clamp(u, 0, 1);
    if (c <= 0.02) {
      slot.clear();
      return null;
    }
    const sc = lerp(1.68, 1.0, easeOutBack(c, 1.3));
    const op = clamp(c * 2.4, 0, 1);
    const padX = 14, bw = Math.max(88, String(text).length * (fontSize * 0.65) + padX * 2), bh = fontSize + 16;
    const g = el("g", {
      class: "imp-hud-stamp",
      opacity: op.toFixed(3),
      transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ") rotate(" + (style === "arcade_hp" || style === "audit_scale" ? 0 : rot) + ") scale(" + sc.toFixed(3) + ")",
    });
    if (style === "sticker") {
      g.appendChild(el("rect", { x: (-bw / 2 + 4).toFixed(1), y: (-bh / 2 + 4).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: "#141413", stroke: "none" }));
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: color === "#facc15" ? "#facc15" : color, stroke: "#141413", "stroke-width": 2.4 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "letter-spacing": "0.05em", fill: color === "#facc15" ? "#141413" : "#ffffff" }, String(text).toUpperCase()));
    } else if (style === "arcade_hp") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: "#0b1120", stroke: color, "stroke-width": 2.2 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "font-family": "ui-monospace,monospace", "letter-spacing": "0.06em", fill: color }, String(text).toUpperCase()));
    } else if (style === "doodle") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2 + 2).toFixed(1), width: bw.toFixed(1), height: (bh - 4).toFixed(1), rx: 3, fill: "#fde047", opacity: "0.9", stroke: "none" }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, fill: "#1e293b" }, String(text)));
    } else if (style === "audit_scale") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 1, fill: "#1c1917", stroke: "none" }));
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: 4, height: bh.toFixed(1), fill: color, stroke: "none" }));
      g.appendChild(el("text", { x: 2, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 800, "letter-spacing": "0.07em", fill: "#faf8f5" }, String(text).toUpperCase()));
    } else {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 3, fill: dark ? "rgba(15,23,42,0.92)" : "#ffffff", stroke: color, "stroke-width": 2.4 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "letter-spacing": "0.08em", fill: color }, String(text).toUpperCase()));
    }
    slot.attach(g);
    return g;
  }

  /**
   * Brief damped micro zoom-punch / impact tremor synced to beat onset (settles back to 1.0 cleanly!)
   */
  function microPunch(node, beatU, { cx = 0, cy = 0, punchScale = 1.05, shakePx = 2.4, clock = 0 } = {}) {
    if (!node) return;
    const c = clamp(beatU, 0, 1);
    const env = c > 0.01 && c < 0.55 ? Math.sin((c / 0.55) * Math.PI) * Math.exp(-c * 3.5) : 0;
    const sc = 1 + (punchScale - 1) * env;
    const dx = shakePx * env * Math.sin(clock * 46);
    if (node.__impPunchBase === undefined) node.__impPunchBase = (node.getAttribute("transform") || "").trim();
    const base = node.__impPunchBase;
    if (env > 0.005) {
      const tf = "translate(" + (cx + dx).toFixed(2) + "," + cy.toFixed(2) + ") scale(" + sc.toFixed(4) + ") translate(" + (-cx).toFixed(2) + "," + (-cy).toFixed(2) + ")";
      node.setAttribute("transform", base ? base + " " + tf : tf);
    } else if (base) {
      node.setAttribute("transform", base);
    } else {
      node.removeAttribute("transform");
    }
  }

  /**
   * Live Ticking Telemetry Pill (Zeigarnik progress / burn-rate anchor, zero-leak DOM slot reuse)
   */
  function liveTicker(parentSvg, { id = "", x = 24, y = 24, w = 216, h: th = 32, label = "STRANDED", valueText = "56.4 GB", color = "#fb5a6a", dark = true, clock = 0 } = {}) {
    if (!parentSvg) return null;
    const slot = mountHudSlot(parentSvg, "ticker", id);
    const g = el("g", { class: "imp-hud-ticker", transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")" });
    g.appendChild(el("rect", { x: 0, y: 0, width: w, height: th, rx: 2, fill: dark ? "rgba(15,23,42,0.9)" : "#ffffff", stroke: color, "stroke-width": 1.3 }));
    const ledOp = (0.45 + 0.55 * Math.abs(Math.sin(clock * 5.2))).toFixed(2);
    g.appendChild(el("circle", { cx: 12, cy: th / 2, r: 4, fill: color, opacity: ledOp }));
    const lEl = el("text", { x: 24, y: th / 2 + 4, "font-size": 10.5, "font-weight": 800, "letter-spacing": "0.06em", fill: dark ? "#cbd5e1" : "#475569" }, String(label).toUpperCase());
    const vEl = el("text", { x: w - 10, y: th / 2 + 4.5, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, "font-family": "ui-monospace,monospace", fill: color }, valueText);
    g.append(lEl, vEl);
    slot.attach(g);
    fitText(lEl, Math.max(40, (w - 42) * 0.44), 7.5);
    fitText(vEl, Math.max(40, (w - 42) * 0.48), 8);
    return g;
  }

  const placeZone = (node, idx, vpId, u = 1, opts = {}) => placeSlot(node, idx, "chambers", vpId, u, opts);
  const connectZones = (pathEl, a, b, vpId, u = 1) => connectSlots(pathEl, a, b, "chambers", vpId, u);
  const cameraZone = (svgEl, idx, zoom, vpId) => cameraSlot(svgEl, idx, zoom, "chambers", vpId);

  function symbol(parentSvg, name, opts = {}) {
    return renderImpulseSymbol(el, parentSvg, name, opts);
  }

  function hash01(seed) {
    let x = (Math.imul(seed | 0, 0x45d9f3b) ^ 0x9e3779b9) | 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (((x ^ (x >>> 16)) >>> 0) % 10000) / 10000;
  }

  /**
   * Stateless 60fps Deterministic Particle Emitter (<0.3ms/frame, hard-capped at 24 particles, zero-leak DOM reuse).
   * Modes: "motes" (ambient drift), "spray" (directional droplets/sparks), "burst" (radial impact), "trail" (comet stream).
   */
  function vfxParticles(parentSvg, {
    id = "", x = 480, y = 270, w = 220, h: ph = 140, x2 = null, y2 = null,
    count = 12, mode = "motes", color = "#0f766e", secondaryColor = null,
    u = 1, clock = 0, speed = 0.42, size = 3.2, seed = 17,
    angle = -42, spread = 50, gravity = 95, opacity = 0.52, settle = 0,
  } = {}) {
    if (!parentSvg) return null;
    const slotKey = nextVfxSlotKey(parentSvg, "p_" + String(mode || "motes"), id);
    let g = parentSvg[slotKey];
    const c = clamp(u, 0, 1);
    if (c <= 0.01) {
      if (g && g.parentNode) g.parentNode.removeChild(g);
      return null;
    }
    const n = clamp(Math.round(Number(count) || 10), 1, 24);
    const damp = 1 - clamp(settle, 0, 1) * 0.85;
    if (!g) {
      g = el("g", { class: "imp-vfx-particles", "data-imp-vfx": "1", "pointer-events": "none" });
      parentSvg[slotKey] = g;
    }
    if (!g.parentNode) parentSvg.appendChild(g);
    const baseRad = (angle * Math.PI) / 180;
    const spreadRad = (spread * Math.PI) / 180;
    let used = 0;

    for (let i = 0; i < n; i++) {
      const r1 = hash01(seed * 97 + i * 13 + 1);
      const r2 = hash01(seed * 97 + i * 13 + 2);
      const r3 = hash01(seed * 97 + i * 13 + 3);
      const fill = secondaryColor && i % 3 === 0 ? secondaryColor : color;
      let px = x, py = y, pr = size * (0.55 + r3 * 0.7), op = opacity;

      if (mode === "spray") {
        const life = ((clock * speed * damp + r1) % 1);
        const dir = baseRad + (r2 - 0.5) * spreadRad;
        const vel = (52 + r3 * 68) * (0.6 + 0.4 * c);
        px = x + Math.cos(dir) * vel * life;
        py = y + Math.sin(dir) * vel * life + 0.5 * gravity * life * life;
        pr = size * (1.0 - life * 0.48) * (0.65 + r3 * 0.55);
        op = opacity * Math.sin(Math.PI * life) * c * damp;
      } else if (mode === "burst") {
        const bu = easeOut(c);
        const dir = (i / n) * Math.PI * 2 + (r1 - 0.5) * 0.35;
        const dist = (18 + r2 * 48) * bu;
        px = x + Math.cos(dir) * dist;
        py = y + Math.sin(dir) * dist;
        pr = size * (1 - c * 0.6) * (0.65 + r3 * 0.6);
        op = opacity * (1 - c) * Math.min(1, c * 5);
      } else if (mode === "trail") {
        const tx = x2 !== null ? x2 : x + w;
        const ty = y2 !== null ? y2 : y;
        const life = ((clock * speed * damp + i / n) % 1);
        const curveY = Math.sin(life * Math.PI) * (-18 * (0.4 + r2 * 0.6));
        px = lerp(x, tx, life);
        py = lerp(y, ty, life) + curveY;
        pr = size * (0.45 + 0.75 * Math.sin(life * Math.PI));
        op = opacity * Math.sin(life * Math.PI) * c;
      } else {
        // "motes": serene ambient floating dust/sparkle motes
        const drift = ((clock * speed * 0.35 * damp + r1) % 1);
        px = x - w * 0.5 + r2 * w + Math.sin(clock * (0.6 + r3) + i) * 7 * damp;
        py = y + ph * 0.5 - drift * ph;
        pr = size * (0.45 + r3 * 0.65);
        op = opacity * Math.sin(Math.PI * drift) * c * (0.65 + 0.35 * damp);
      }
      if (op <= 0.015 || pr <= 0.3) continue;
      let dot = g.children[used];
      if (!dot) {
        dot = el("circle");
        g.appendChild(dot);
      }
      dot.setAttribute("cx", px.toFixed(1));
      dot.setAttribute("cy", py.toFixed(1));
      dot.setAttribute("r", pr.toFixed(2));
      dot.setAttribute("fill", fill);
      dot.setAttribute("opacity", op.toFixed(3));
      used++;
    }
    while (g.children.length > used) g.removeChild(g.children[g.children.length - 1]);
    return g;
  }

  /**
   * Concentric Ripple Pulse VFX synced to beat onset or node lock (zero-leak DOM reuse; detaches when inactive).
   */
  function vfxRipple(parentSvg, { id = "", cx = 480, cy = 270, u = 0.5, color = "#0f766e", rings = 3, maxR = 46, minR = 6, strokeWidth = 1.6, opacity = 0.62 } = {}) {
    if (!parentSvg) return null;
    const slotKey = nextVfxSlotKey(parentSvg, "r", id);
    let g = parentSvg[slotKey];
    const c = clamp(u, 0, 1);
    if (c <= 0.01 || c >= 0.995) {
      if (g && g.parentNode) g.parentNode.removeChild(g);
      return null;
    }
    const n = clamp(Math.round(Number(rings) || 3), 1, 4);
    if (!g) {
      g = el("g", { class: "imp-vfx-ripple", "data-imp-vfx": "1", "pointer-events": "none" });
      parentSvg[slotKey] = g;
    }
    if (!g.parentNode) parentSvg.appendChild(g);
    let used = 0;
    for (let i = 0; i < n; i++) {
      const lag = i * 0.16;
      const ru = clamp((c - lag) / Math.max(0.25, 1 - lag), 0, 1);
      if (ru <= 0.01 || ru >= 0.995) continue;
      const er = lerp(minR, maxR, easeOut(ru));
      const op = opacity * Math.pow(1 - ru, 1.45);
      let ring = g.children[used];
      if (!ring) {
        ring = el("circle", { fill: "none" });
        g.appendChild(ring);
      }
      ring.setAttribute("cx", cx.toFixed(1));
      ring.setAttribute("cy", cy.toFixed(1));
      ring.setAttribute("r", er.toFixed(1));
      ring.setAttribute("stroke", color);
      ring.setAttribute("stroke-width", (strokeWidth * (1 - ru * 0.45)).toFixed(2));
      ring.setAttribute("opacity", op.toFixed(3));
      used++;
    }
    while (g.children.length > used) g.removeChild(g.children[g.children.length - 1]);
    return g;
  }

  /**
   * Highlighter / Ink-Brush / Telemetry Scan Sweep VFX (zero-leak in-place DOM reuse).
   */
  function vfxSweep(parentSvg, { id = "", x = 100, y = 100, w = 240, h: sh = 24, u = 1, color = "#fde047", mode = "highlight", opacity = 0.42, rx = 2 } = {}) {
    if (!parentSvg) return null;
    const slotKey = nextVfxSlotKey(parentSvg, "s_" + String(mode || "highlight"), id);
    let g = parentSvg[slotKey];
    const c = clamp(u, 0, 1);
    if (c <= 0.01 || (mode === "scan" && c >= 0.995)) {
      if (g && g.parentNode) g.parentNode.removeChild(g);
      return null;
    }
    const eu = easeOut(c);
    if (!g) {
      g = el("g", { class: "imp-vfx-sweep", "data-imp-vfx": "1", "pointer-events": "none" });
      parentSvg[slotKey] = g;
    }
    if (!g.parentNode) parentSvg.appendChild(g);
    function ensureChild(idx, tag) {
      const existing = g.children[idx];
      if (existing && String(existing.tagName || "").toLowerCase() === tag) return existing;
      const created = el(tag);
      if (existing) {
        g.insertBefore(created, existing);
        g.removeChild(existing);
      } else {
        g.appendChild(created);
      }
      return created;
    }
    let used = 0;
    if (mode === "scan") {
      const sx = x + w * eu;
      const trailW = Math.min(w * 0.24, Math.max(8, sx - x));
      const op = opacity * Math.sin(Math.PI * c);
      const rEl = ensureChild(0, "rect");
      rEl.setAttribute("x", (sx - trailW).toFixed(1));
      rEl.setAttribute("y", y.toFixed(1));
      rEl.setAttribute("width", trailW.toFixed(1));
      rEl.setAttribute("height", sh.toFixed(1));
      rEl.setAttribute("fill", color);
      rEl.setAttribute("opacity", (op * 0.32).toFixed(3));
      const lEl = ensureChild(1, "line");
      lEl.setAttribute("x1", sx.toFixed(1));
      lEl.setAttribute("y1", y.toFixed(1));
      lEl.setAttribute("x2", sx.toFixed(1));
      lEl.setAttribute("y2", (y + sh).toFixed(1));
      lEl.setAttribute("stroke", color);
      lEl.setAttribute("stroke-width", "2.2");
      lEl.setAttribute("opacity", op.toFixed(3));
      used = 2;
    } else if (mode === "ink") {
      const sw = Math.max(1, w * eu);
      const rEl = ensureChild(0, "rect");
      rEl.setAttribute("x", x.toFixed(1));
      rEl.setAttribute("y", y.toFixed(1));
      rEl.setAttribute("width", sw.toFixed(1));
      rEl.setAttribute("height", sh.toFixed(1));
      rEl.setAttribute("rx", String(rx));
      rEl.setAttribute("fill", color);
      rEl.setAttribute("opacity", (opacity * 0.85).toFixed(3));
      used = 1;
      if (c < 0.96) {
        const nib = ensureChild(1, "rect");
        nib.setAttribute("x", (x + sw - 3).toFixed(1));
        nib.setAttribute("y", (y - 1).toFixed(1));
        nib.setAttribute("width", "4");
        nib.setAttribute("height", (sh + 2).toFixed(1));
        nib.setAttribute("rx", "1");
        nib.setAttribute("fill", color);
        nib.setAttribute("opacity", Math.min(1, opacity * 1.4).toFixed(3));
        used = 2;
      }
    } else {
      const sw = Math.max(1, w * eu);
      const rEl = ensureChild(0, "rect");
      rEl.setAttribute("x", x.toFixed(1));
      rEl.setAttribute("y", y.toFixed(1));
      rEl.setAttribute("width", sw.toFixed(1));
      rEl.setAttribute("height", sh.toFixed(1));
      rEl.setAttribute("rx", String(rx));
      rEl.setAttribute("fill", color);
      rEl.setAttribute("opacity", opacity.toFixed(3));
      used = 1;
    }
    while (g.children.length > used) g.removeChild(g.children[g.children.length - 1]);
    return g;
  }

  /**
   * World-Matched Material Surface Atmosphere + Optional Vignette Focus Pull (cached once per SVG, <0.2ms/frame).
   */
  let atmoUidSeq = 0;
  function vfxAtmosphere(stageOrSvg, { themeId = "", vpId = "desktop", dark = false, accent = "#0f766e", focusX = null, focusY = null, focusStrength = 0 } = {}) {
    const svg = stageOrSvg && stageOrSvg.svg ? stageOrSvg.svg : stageOrSvg;
    if (!svg || typeof svg.querySelector !== "function") return null;
    const vp = getVp(vpId);
    const key = String(themeId || "").toLowerCase().replace(/-/g, "_");
    const isDark = Boolean(dark || key === "optical_light_table" || key === "arcade_hud");
    let refs = svg.__impAtmo;
    if (!refs || refs.vpId !== vp.id || !refs.g || !refs.g.parentNode) {
      if (refs && refs.g && refs.g.parentNode) refs.g.parentNode.removeChild(refs.g);
      if (refs && refs.pat && refs.pat.parentNode) refs.pat.parentNode.removeChild(refs.pat);
      if (refs && refs.vig && refs.vig.parentNode) refs.vig.parentNode.removeChild(refs.vig);
      const directDefs = svg.children
        ? Array.prototype.find.call(svg.children, (ch) => ch && String(ch.tagName || "").toLowerCase() === "defs")
        : null;
      const defs = directDefs || svg.insertBefore(el("defs"), svg.firstChild);
      atmoUidSeq += 1;
      const uid = "impAtmo_" + vp.id + "_" + atmoUidSeq + "_" + Math.abs((key.length * 37 + vp.w) | 0);
      const g = el("g", { class: "imp-vfx-atmo", "data-imp-vfx": "1", "pointer-events": "none" });
      let pat = null;
      // Tactile surface texture matched to visual world
      if (isDark) {
        pat = el("pattern", { id: uid + "_scan", width: 4, height: 4, patternUnits: "userSpaceOnUse" });
        pat.appendChild(el("line", { x1: 0, y1: 0, x2: 4, y2: 0, stroke: "#ffffff", "stroke-width": 0.6, opacity: "0.045" }));
        defs.appendChild(pat);
        g.appendChild(el("rect", { x: 0, y: 0, width: vp.w, height: vp.h, fill: "url(#" + uid + "_scan)" }));
      } else if (key === "pop_zine_brutalist") {
        pat = el("pattern", { id: uid + "_dots", width: 14, height: 14, patternUnits: "userSpaceOnUse" });
        pat.appendChild(el("circle", { cx: 2, cy: 2, r: 1.1, fill: "#141413", opacity: "0.065" }));
        defs.appendChild(pat);
        g.appendChild(el("rect", { x: 0, y: 0, width: vp.w, height: vp.h, fill: "url(#" + uid + "_dots)" }));
      } else {
        pat = el("pattern", { id: uid + "_fiber", width: 24, height: 18, patternUnits: "userSpaceOnUse" });
        pat.appendChild(el("line", { x1: 0, y1: 9, x2: 24, y2: 9, stroke: "#1c1917", "stroke-width": 0.45, opacity: "0.04" }));
        defs.appendChild(pat);
        g.appendChild(el("rect", { x: 0, y: 0, width: vp.w, height: vp.h, fill: "url(#" + uid + "_fiber)" }));
      }
      // Subtle radial edge vignette / optional focus glow
      const vigId = uid + "_vig";
      const vig = el("radialGradient", { id: vigId, cx: "50%", cy: "48%", r: "70%" });
      const s0 = el("stop", { offset: "58%", "stop-color": isDark ? accent : "#1c1917", "stop-opacity": isDark ? "0.06" : "0" });
      const s1 = el("stop", { offset: "100%", "stop-color": isDark ? "#020617" : "#44403c", "stop-opacity": isDark ? "0.26" : "0.075" });
      vig.append(s0, s1);
      defs.appendChild(vig);
      const vigRect = el("rect", { x: 0, y: 0, width: vp.w, height: vp.h, fill: "url(#" + vigId + ")" });
      g.appendChild(vigRect);
      // Subtle archival corner registration ticks
      const m = 12, tl = 8, tc = isDark ? "rgba(148,163,184,0.22)" : "rgba(28,25,23,0.14)";
      const corners = [
        "M " + m + " " + (m + tl) + " L " + m + " " + m + " L " + (m + tl) + " " + m,
        "M " + (vp.w - m - tl) + " " + m + " L " + (vp.w - m) + " " + m + " L " + (vp.w - m) + " " + (m + tl),
        "M " + m + " " + (vp.h - m - tl) + " L " + m + " " + (vp.h - m) + " L " + (m + tl) + " " + (vp.h - m),
        "M " + (vp.w - m - tl) + " " + (vp.h - m) + " L " + (vp.w - m) + " " + (vp.h - m) + " L " + (vp.w - m) + " " + (vp.h - m - tl),
      ];
      g.appendChild(el("path", { d: corners.join(" "), fill: "none", stroke: tc, "stroke-width": 1 }));
      const backdrop = svg.querySelector(".imp-backdrop");
      if (backdrop && backdrop.parentNode === svg) {
        svg.insertBefore(g, backdrop.nextSibling);
      } else if (defs.nextSibling && defs.nextSibling.parentNode === svg) {
        svg.insertBefore(g, defs.nextSibling);
      } else {
        svg.appendChild(g);
      }
      refs = { vpId: vp.id, g, pat, vig, s1, isDark };
      svg.__impAtmo = refs;
    }
    if (focusX !== null && focusY !== null) {
      refs.vig.setAttribute("cx", clamp((focusX / vp.w) * 100, 12, 88).toFixed(1) + "%");
      refs.vig.setAttribute("cy", clamp((focusY / vp.h) * 100, 12, 88).toFixed(1) + "%");
    }
    const baseOp = refs.isDark ? 0.26 : 0.075;
    const pullOp = clamp(baseOp + clamp(focusStrength, 0, 1) * (refs.isDark ? 0.24 : 0.14), 0, 0.55);
    refs.s1.setAttribute("stop-opacity", pullOp.toFixed(3));
    return refs.g;
  }

  /**
   * Multi-Plane Parallax Depth Transform (tracks live base transform dynamically across CSSOM normalization; settles cleanly to 0 on final closing hold).
   */
  function vfxParallax(node, S, { depth = 0.5, rangeX = 10, rangeY = 4, driftSpeed = 0.42 } = {}) {
    if (!node) return { dx: 0, dy: 0 };
    const p = S && typeof S.p === "number" ? S.p : 0.5;
    const clk = S && typeof S.clock === "number" ? S.clock : 0;
    const damp = S && S.isFinalScene ? (1 - clamp(S.endingResolve || 0, 0, 1)) : 1;
    const dx = ((p - 0.5) * rangeX + Math.sin(clk * driftSpeed) * rangeX * 0.22) * depth * damp;
    const dy = (Math.cos(clk * driftSpeed * 0.8) * rangeY * 0.5) * depth * damp;
    const isSvg = node.namespaceURI === SVG_NS || (!node.style && typeof node.setAttribute === "function");
    if (isSvg) {
      const cur = (node.getAttribute("transform") || "").trim();
      const base = (node.__impPxWrittenSvg !== undefined && cur === node.__impPxWrittenSvg)
        ? (node.__impPxBaseSvg || "")
        : cur;
      const tf = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05 ? "translate(" + dx.toFixed(2) + "," + dy.toFixed(2) + ")" : "";
      const next = base && tf ? base + " " + tf : (base || tf);
      if (next) node.setAttribute("transform", next);
      else if (typeof node.removeAttribute === "function") node.removeAttribute("transform");
      node.__impPxBaseSvg = base;
      node.__impPxWrittenSvg = (node.getAttribute("transform") || "").trim();
    } else if (node.style) {
      const cur = (node.style.transform || "").trim();
      const base = (node.__impPxWrittenCss !== undefined && cur === node.__impPxWrittenCss)
        ? (node.__impPxBaseCss || "")
        : cur;
      const tf = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05 ? "translate3d(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px,0)" : "";
      const next = base && base !== "none" && tf ? base + " " + tf : (base && base !== "none" ? base : tf);
      node.style.transform = next;
      node.__impPxBaseCss = base;
      node.__impPxWrittenCss = (node.style.transform || "").trim();
    }
    return { dx, dy };
  }

  function listHeroes() {
    return Object.keys(_heroReg);
  }

  function hero(id, opts = {}) {
    const rawKey = String(id || "").trim();
    const normKey = rawKey.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    const factory = _heroReg[rawKey] || _heroReg[normKey];
    if (typeof factory !== "function") {
      throw new Error("Unknown Impulse hero asset \\"" + rawKey + "\\". Available: " + (Object.keys(_heroReg).join(", ") || "(none)"));
    }
    const gScope = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : null);
    const globalSeq = gScope ? (gScope.__impHeroGlobalSeq = (gScope.__impHeroGlobalSeq || 0) + 1) : (++_heroSeq);
    const prefix = (opts && opts.prefix) ? String(opts.prefix) : ("hr_" + (normKey || "a").slice(0, 10) + "_" + globalSeq + "_");
    const built = factory(apiSelf, { ...(opts || {}), prefix });
    const rootNode = built && built.root ? built.root : (built && built.nodeType === 1 ? built : el("g"));
    try { rootNode.setAttribute("data-imp-hero", rawKey || normKey); } catch (_) {}
    const layers = (built && built.layers && typeof built.layers === "object") ? built.layers : {};
    const rawW = Number(built?.bounds?.w);
    const rawH = Number(built?.bounds?.h);
    const bounds = {
      w: Number.isFinite(rawW) && rawW > 0 ? rawW : 960,
      h: Number.isFinite(rawH) && rawH > 0 ? rawH : 540,
    };
    const setState = typeof built?.setState === "function"
      ? built.setState
      : function defaultHeroSetState(st = {}) {
          if (!st || typeof st !== "object") return;
          for (const [k, v] of Object.entries(st)) {
            if (layers[k] && typeof v === "number") layers[k].setAttribute("opacity", String(clamp(v, 0, 1)));
          }
        };
    function fitToBox(x, y, w, h, mode = "contain") {
      const fx = Number.isFinite(Number(x)) ? Number(x) : 0;
      const fy = Number.isFinite(Number(y)) ? Number(y) : 0;
      const fw = Number.isFinite(Number(w)) && Number(w) > 0 ? Number(w) : bounds.w;
      const fh = Number.isFinite(Number(h)) && Number(h) > 0 ? Number(h) : bounds.h;
      const sx = fw / Math.max(1, bounds.w);
      const sy = fh / Math.max(1, bounds.h);
      const sc = mode === "cover" ? Math.max(sx, sy) : Math.min(sx, sy);
      const dx = fx + (fw - bounds.w * sc) / 2;
      const dy = fy + (fh - bounds.h * sc) / 2;
      rootNode.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ") scale(" + sc.toFixed(4) + ")");
      return { x: dx, y: dy, scale: sc };
    }
    return { id: rawKey || normKey, prefix, root: rootNode, layers, bounds, setState, fitToBox };
  }

  const apiSelf = {
    NS: SVG_NS, VIEWPORTS: IMP_VIEWPORTS, LAYOUTS: IMP_LAYOUTS, sfx: sfxRef,
    el, h, getVp, assetUrl, fitText, symbol, hero, listHeroes,
    clamp, lerp, invLerp, ease: easeInOut, easeOut, easeInOut, easeOutBack, spring, pulse, stagger,
    createStage, composeScene, artPanel, simCanvas, mountMedia, cutout, photoCard, spotlight, drawSankey, drawCutawayStack, renderCodeDiff,
    casualGauge, stampSlam, microPunch, liveTicker,
    vfxParticles, vfxRipple, vfxSweep, vfxAtmosphere, vfxParallax, _beginFrame,
    mountBackdrop, placeSlot, placeZone, placeTitle, placeFooter, connectSlots, connectZones,
    reveal, drawPath, travel, focus, focusLayer, sfxCue, camera, cameraSlot, cameraZone, cameraFollow, count,
  };
  return apiSelf;
}

function makeImpulseTimingState(api, {
  localT, dur, clock, wordMap, beatStarts, viewport = "desktop", t,
  sfx = null, sfxProfile = null, playing = false, sfxFired = null,
  isFinalScene = false, endingArchetype = "systems_zoomout", autoUnDim = true,
}) {
  if (api && typeof api._beginFrame === "function") api._beginFrame();
  const bStarts = (Array.isArray(beatStarts) && beatStarts.length >= 2) ? beatStarts : [0.15, dur * 0.35, dur * 0.68];
  const nBeats = bStarts.length;
  const bEnds = bStarts.map((_, i) => (i < nBeats - 1 ? bStarts[i + 1] : dur));
  const finalFlag = Boolean(isFinalScene);
  const resolveStart = bStarts[nBeats - 1];
  const resolveSpan = Math.max(0.55, (dur - resolveStart) * 0.72);
  const endingResolve = finalFlag
    ? api.easeInOut(api.clamp((localT - resolveStart) / resolveSpan, 0, 1))
    : 0;

  function wordTime(kw, fallbackBeatIdx = null) {
    const k = String(kw || "").normalize("NFKC").toLowerCase().replace(/[^\\p{L}\\p{N}]/gu, "");
    let ts = wordMap ? wordMap[k] : undefined;
    if (ts === undefined && wordMap && k.length >= 2) {
      const pLen = Math.min(4, k.length);
      for (const wk of Object.keys(wordMap)) {
        if ((k.length >= 4 || /[^\\x00-\\x7f]/.test(k)) && (wk.startsWith(k.slice(0, pLen)) || k.startsWith(wk.slice(0, pLen)))) {
          ts = wordMap[wk]; break;
        }
      }
    }
    if (ts !== undefined) return ts;
    if (fallbackBeatIdx !== null && fallbackBeatIdx !== undefined) {
      return bStarts[api.clamp(Math.round(fallbackBeatIdx), 0, nBeats - 1)];
    }
    return null;
  }

  function cue(kw, durSec = 0.75, fallbackBeatIdx = null) {
    const ts = wordTime(kw, fallbackBeatIdx);
    if (ts === null) return 0;
    return api.easeOut(api.clamp((localT - ts) / Math.max(0.25, durSec), 0, 1));
  }
  function beat(idx, durSec = 0.85) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    return api.easeOut(api.clamp((localT - bStarts[i]) / Math.max(0.3, durSec), 0, 1));
  }
  function beatSpan(idx) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    return api.clamp((localT - bStarts[i]) / Math.max(0.8, bEnds[i] - bStarts[i]), 0, 1);
  }
  function beatFocus(idx, fadeSec = 0.55) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    const enter = api.easeOut(api.clamp((localT - bStarts[i]) / Math.max(0.2, fadeSec), 0, 1));
    if (i === nBeats - 1) return enter;
    const leave = api.easeOut(api.clamp((localT - bEnds[i]) / Math.max(0.2, fadeSec), 0, 1));
    return api.clamp(enter * (1 - leave), 0, 1);
  }

  let activeBeat = 0;
  for (let i = nBeats - 1; i >= 0; i--) {
    if (localT >= bStarts[i]) { activeBeat = i; break; }
  }

  return {
    t: typeof t === "number" ? t : localT,
    localT, dur, p: api.clamp(localT / Math.max(0.1, dur), 0, 1), clock,
    viewport: IMP_VIEWPORTS[viewport] ? viewport : "desktop",
    beatStarts: bStarts, beatCount: nBeats, activeBeat, wordTime, cue, beat, beatSpan, beatFocus,
    sfx, sfxProfile, playing: Boolean(playing), _sfxFired: sfxFired || null,
    isFinalScene: finalFlag,
    endingArchetype: String(endingArchetype || "systems_zoomout"),
    autoUnDim: autoUnDim !== false,
    endingResolve,
  };
}

function createSmoothAudioClock(audioEl, durationSec, onTick) {
  let playing = false, smoothT = 0, lastPerf = 0, rafId = null, rate = 1;
  function step(now) {
    if (!playing) return;
    const dt = lastPerf ? Math.min(0.05, Math.max(0, (now - lastPerf) / 1000)) : 0.016;
    lastPerf = now;
    const activeRate = (audioEl && Number.isFinite(audioEl.playbackRate) && audioEl.playbackRate > 0) ? audioEl.playbackRate : rate;
    smoothT += dt * activeRate;
    if (audioEl && !audioEl.paused && Number.isFinite(audioEl.currentTime)) {
      const drift = audioEl.currentTime - smoothT;
      if (Math.abs(drift) > 0.14) smoothT = audioEl.currentTime;
      else smoothT += drift * 0.12;
    }
    if (smoothT >= durationSec) { smoothT = durationSec; onTick(smoothT); pause(); return; }
    onTick(smoothT);
    rafId = requestAnimationFrame(step);
  }
  function play() {
    if (playing) return;
    if (smoothT >= durationSec - 0.15) seek(0);
    playing = true; lastPerf = 0;
    if (audioEl) { try { audioEl.playbackRate = rate; audioEl.currentTime = smoothT; } catch (_) {} audioEl.play().catch(() => {}); }
    rafId = requestAnimationFrame(step);
  }
  function pause() {
    playing = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (audioEl) { try { audioEl.pause(); } catch (_) {} }
  }
  function seek(t) {
    smoothT = Math.max(0, Math.min(durationSec, t));
    if (audioEl) { try { audioEl.currentTime = smoothT; } catch (_) {} }
    onTick(smoothT);
  }
  function setRate(r) {
    rate = Math.max(0.5, Math.min(2.0, Number(r) || 1));
    if (audioEl) { try { audioEl.playbackRate = rate; } catch (_) {} }
  }
  return { play, pause, seek, setRate, getRate() { return rate; }, setDuration(d) { durationSec = d; }, isPlaying() { return playing; }, currentTime() { return smoothT; } };
}
`;

export function computeSceneBeatStarts({ scene, durationSec, chunks, wordMap }) {
  const sentStarts = new Map();
  for (const ch of chunks || []) {
    if (!sentStarts.has(ch.sent)) sentStarts.set(ch.sent, ch.s);
  }
  const nBeats = Math.max(2, Math.min(5, Array.isArray(scene?.beats) && scene.beats.length >= 2 ? scene.beats.length : Math.max(3, sentStarts.size || 3)));

  const lookupAnchor = (beatObj, defaultFrac) => {
    const raw = String(beatObj?.anchorWord || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    if (raw && wordMap?.[raw] !== undefined) return wordMap[raw];
    if (raw.length >= 2 && wordMap) {
      const pLen = Math.min(4, raw.length);
      for (const wk of Object.keys(wordMap)) {
        if ((raw.length >= 4 || /[^\x00-\x7f]/.test(raw)) && (wk.startsWith(raw.slice(0, pLen)) || raw.startsWith(wk.slice(0, pLen)))) {
          return wordMap[wk];
        }
      }
    }
    return Number((durationSec * defaultFrac).toFixed(3));
  };

  const starts = [];
  for (let i = 0; i < nBeats; i++) {
    const defaultFrac = i === 0 ? 0.02 : (i / nBeats) * 0.96;
    let t = sentStarts.has(i) ? Number(sentStarts.get(i).toFixed(3)) : lookupAnchor(scene?.beats?.[i], defaultFrac);
    if (i === 0) t = Number(Math.max(0.08, t).toFixed(3));
    else {
      const minT = starts[i - 1] + 1.1;
      const maxT = durationSec - (nBeats - i) * 0.9;
      if (t <= minT || t >= maxT) t = Number(Math.max(minT, Math.min(maxT, durationSec * defaultFrac)).toFixed(3));
    }
    starts.push(t);
  }
  return starts;
}

/* --------------------------------------------------------------------------
 * Pure-JS Zero-Dependency Node PCM WAV Micro-Foley Synthesizer (14 Instruments)
 * Deterministic Mulberry32 PRNG + RBJ Biquad Filters + RIFF/WAVE Stereo Encoder
 * -------------------------------------------------------------------------- */

function hashSfxSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRand() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeWhiteNoise(n, rand) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rand() * 2 - 1;
  return out;
}

function makePinkNoise(n, rand) {
  const out = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    out[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.1848) * 0.22));
  }
  return out;
}

function applyBiquad(input, sampleRate, type, freqAt, q = 1.5) {
  const n = input.length;
  const out = new Float32Array(n);
  const nyq = sampleRate * 0.45;
  const safeQ = Math.max(0.35, q);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const twoPi = 2 * Math.PI;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0;
    const fc = Math.max(20, Math.min(nyq, typeof freqAt === "function" ? freqAt(u) : freqAt));
    const w0 = (twoPi * fc) / sampleRate;
    const cosW = Math.cos(w0);
    const sinW = Math.sin(w0);
    const alpha = sinW / (2 * safeQ);
    let b0, b1, b2;
    if (type === "lowpass") {
      b0 = (1 - cosW) * 0.5;
      b1 = 1 - cosW;
      b2 = (1 - cosW) * 0.5;
    } else if (type === "highpass") {
      b0 = (1 + cosW) * 0.5;
      b1 = -(1 + cosW);
      b2 = (1 + cosW) * 0.5;
    } else {
      // bandpass (constant skirt gain, peak gain = Q -> normalized by sinW/2)
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
    }
    const a0 = 1 + alpha;
    const a1 = -2 * cosW;
    const a2 = 1 - alpha;
    const x0 = input[i];
    const y0 = (b0 / a0) * x0 + (b1 / a0) * x1 + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    out[i] = y0;
  }
  return out;
}

function triWave(phase) {
  const p = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
}

function sawWave(phase) {
  const p = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  return 2 * p - 1;
}

function sqWave(phase) {
  return Math.sin(phase) >= 0 ? 1 : -1;
}

function applyEdgeFade(buf, sampleRate, fadeOutMs = 3) {
  const n = buf.length;
  const fadeInN = Math.min(Math.floor(n * 0.15), Math.max(8, Math.round(sampleRate * 0.0012)));
  const fadeOutN = Math.min(Math.floor(n * 0.35), Math.max(16, Math.round(sampleRate * (fadeOutMs / 1000))));
  for (let i = 0; i < fadeInN; i++) buf[i] *= i / fadeInN;
  for (let i = 0; i < fadeOutN; i++) {
    const idx = n - 1 - i;
    if (idx >= 0) buf[idx] *= i / fadeOutN;
  }
}

export function synthesizeSfxSamples(name, { sampleRate = 44100, gain = 1.0, rootHz = 196, fifthHz = 293.66 } = {}) {
  const sr = Math.max(8000, Math.round(Number(sampleRate) || 44100));
  const key = IMPULSE_SFX_NAMES.includes(String(name || "").toLowerCase())
    ? String(name).toLowerCase()
    : "tick";
  const rand = mulberry32(hashSfxSeed(`impulse_v11_sfx_${key}`));
  const twoPi = 2 * Math.PI;
  let out;

  if (key === "thump") {
    const dur = 0.16;
    const n = Math.max(1, Math.round(dur * sr));
    const raw = new Float32Array(n);
    let ph1 = 0, ph2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f1 = 115 * Math.pow(42 / 115, u);
      const f2 = 88 * Math.pow(38 / 88, Math.min(1, t / 0.11));
      ph1 += (twoPi * f1) / sr;
      ph2 += (twoPi * f2) / sr;
      const env1 = Math.min(1, t / 0.004) * Math.exp(-t * 20);
      const env2 = t < 0.11 ? Math.min(1, t / 0.004) * Math.exp(-t * 28) : 0;
      raw[i] = Math.sin(ph1) * env1 * 0.85 + triWave(ph2) * env2 * 0.32;
    }
    out = applyBiquad(raw, sr, "lowpass", 250, 0.75);
  } else if (key === "pop") {
    const dur = 0.075;
    const n = Math.max(1, Math.round(dur * sr));
    out = new Float32Array(n);
    let ph1 = 0, ph2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f1 = 260 * Math.pow(540 / 260, u);
      const f2 = 520 * Math.pow(780 / 520, Math.min(1, t / 0.04));
      ph1 += (twoPi * f1) / sr;
      ph2 += (twoPi * f2) / sr;
      const env = Math.min(1, t / 0.0025) * Math.exp(-t * 46);
      const env2 = t < 0.04 ? Math.min(1, t / 0.002) * Math.exp(-t * 80) : 0;
      out[i] = Math.sin(ph1) * env * 0.72 + triWave(ph2) * env2 * 0.24;
    }
  } else if (key === "whoosh") {
    const dur = 0.21;
    const n = Math.max(1, Math.round(dur * sr));
    const pink = makePinkNoise(n, rand);
    const filtered = applyBiquad(
      pink,
      sr,
      "bandpass",
      (u) => (u < 0.45 ? 380 * Math.pow(1900 / 380, u / 0.45) : 1900 * Math.pow(620 / 1900, (u - 0.45) / 0.55)),
      1.6
    );
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1);
      const env = Math.pow(Math.sin(Math.PI * u), 1.25);
      out[i] = filtered[i] * env * 1.45;
    }
  } else if (key === "ding") {
    const dur = 0.26;
    const n = Math.max(1, Math.round(dur * sr));
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const e1 = Math.min(1, t / 0.004) * Math.exp(-t * 14);
      const t2 = Math.max(0, t - 0.016);
      const e2 = t >= 0.016 ? Math.min(1, t2 / 0.004) * Math.exp(-t2 * 15) : 0;
      const e3 = Math.min(1, t / 0.003) * Math.exp(-t * 32);
      out[i] =
        Math.sin(twoPi * 880 * t) * e1 * 0.56 +
        Math.sin(twoPi * 1320 * t2) * e2 * 0.38 +
        Math.sin(twoPi * 2640 * t) * e3 * 0.11;
    }
  } else if (key === "paper") {
    const dur = 0.13;
    const n = Math.max(1, Math.round(dur * sr));
    const wn = makeWhiteNoise(n, rand);
    const hp = applyBiquad(wn, sr, "highpass", 1800, 0.8);
    const bp = applyBiquad(hp, sr, "lowpass", (u) => 2600 + 1600 * u, 0.9);
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const eA = t < 0.068 ? Math.sin(Math.PI * (t / 0.068)) * Math.exp(-t * 18) : 0;
      const tB = t - 0.044;
      const eB = tB >= 0 && tB < 0.086 ? Math.sin(Math.PI * (tB / 0.086)) * Math.exp(-tB * 14) * 0.72 : 0;
      out[i] = bp[i] * (eA + eB) * 1.15;
    }
  } else if (key === "chalk") {
    const dur = 0.15;
    const n = Math.max(1, Math.round(dur * sr));
    const wn = makeWhiteNoise(n, rand);
    const bp = applyBiquad(wn, sr, "bandpass", (u) => 2200 + 220 * Math.sin(u * Math.PI * 2), 3.0);
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const grain = 0.62 + 0.38 * Math.sin(twoPi * 34 * t) * Math.cos(twoPi * 13 * t);
      const env = Math.min(1, t / 0.012) * Math.pow(Math.max(0, 1 - u), 0.75);
      out[i] = bp[i] * grain * env * 1.45;
    }
  } else if (key === "shutter") {
    const dur = 0.09;
    const n = Math.max(1, Math.round(dur * sr));
    const wn1 = makeWhiteNoise(n, rand);
    const wn2 = makeWhiteNoise(n, rand);
    const bp1 = applyBiquad(wn1, sr, "bandpass", 1600, 2.8);
    const bp2 = applyBiquad(wn2, sr, "bandpass", 3400, 2.6);
    out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const f = 320 * Math.pow(140 / 320, Math.min(1, t / 0.025));
      ph += (twoPi * f) / sr;
      const e1 = t < 0.03 ? Math.min(1, t / 0.0015) * Math.exp(-t * 115) : 0;
      const t2 = t - 0.028;
      const e2 = t2 >= 0 ? Math.min(1, t2 / 0.0015) * Math.exp(-t2 * 82) : 0;
      out[i] = (bp1[i] * 1.35 + triWave(ph) * 0.42) * e1 + bp2[i] * 1.25 * e2;
    }
  } else if (key === "tick") {
    const dur = 0.024;
    const n = Math.max(1, Math.round(dur * sr));
    const wn = makeWhiteNoise(n, rand);
    const bp = applyBiquad(wn, sr, "bandpass", 3200, 3.2);
    out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const f = 2600 * Math.pow(1850 / 2600, Math.min(1, t / 0.018));
      ph += (twoPi * f) / sr;
      const env = Math.min(1, t / 0.0009) * Math.exp(-t * 210);
      out[i] = (triWave(ph) * 0.65 + bp[i] * 0.95) * env;
    }
  } else if (key === "stamp") {
    const dur = 0.18;
    const n = Math.max(1, Math.round(dur * sr));
    const body = new Float32Array(n);
    let ph1 = 0, ph2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f1 = 140 * Math.pow(52 / 140, u);
      const f2 = 96 * Math.pow(44 / 96, Math.min(1, t / 0.12));
      ph1 += (twoPi * f1) / sr;
      ph2 += (twoPi * f2) / sr;
      const e1 = Math.min(1, t / 0.003) * Math.exp(-t * 19);
      const e2 = t < 0.12 ? Math.min(1, t / 0.003) * Math.exp(-t * 26) : 0;
      body[i] = Math.sin(ph1) * e1 * 0.85 + triWave(ph2) * e2 * 0.3;
    }
    const lpBody = applyBiquad(body, sr, "lowpass", 280, 0.75);
    const slapNoise = applyBiquad(makeWhiteNoise(n, rand), sr, "bandpass", (u) => 1400 + 1200 * Math.min(1, u * 4), 1.5);
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const eSlap = t < 0.048 ? Math.min(1, t / 0.0018) * Math.exp(-t * 68) : 0;
      out[i] = lpBody[i] + slapNoise[i] * eSlap * 0.95;
    }
  } else if (key === "riser") {
    const dur = 0.34;
    const n = Math.max(1, Math.round(dur * sr));
    const oscRaw = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f = 180 * Math.pow(520 / 180, u);
      ph += (twoPi * f) / sr;
      oscRaw[i] = triWave(ph) * 0.65 + sawWave(ph) * 0.35;
    }
    const lpOsc = applyBiquad(oscRaw, sr, "lowpass", (u) => 520 + 680 * u, 0.85);
    const pink = applyBiquad(makePinkNoise(n, rand), sr, "bandpass", (u) => 420 * Math.pow(2200 / 420, u), 1.8);
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1);
      const env = u < 0.8 ? Math.pow(u / 0.8, 1.65) : Math.max(0, (1 - u) / 0.2);
      out[i] = (lpOsc[i] * 0.55 + pink[i] * 0.85) * env;
    }
  } else if (key === "chime") {
    const dur = 0.38;
    const n = Math.max(1, Math.round(dur * sr));
    out = new Float32Array(n);
    const notes = [
      { f: 523.25, d: 0, a: 0.42 },
      { f: 659.25, d: 0.026, a: 0.34 },
      { f: 783.99, d: 0.052, a: 0.32 },
      { f: 1046.5, d: 0.026, a: 0.1 },
    ];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let s = 0;
      for (const nt of notes) {
        const dt = t - nt.d;
        if (dt < 0) continue;
        const env = Math.min(1, dt / 0.014) * Math.exp(-dt * 9.2);
        s += Math.sin(twoPi * nt.f * dt) * env * nt.a;
      }
      out[i] = s;
    }
  } else if (key === "glitch") {
    const dur = 0.085;
    const n = Math.max(1, Math.round(dur * sr));
    const raw = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let f, localT, stepDur;
      if (t < 0.028) { f = 920; localT = t; stepDur = 0.028; }
      else if (t < 0.054) { f = 640; localT = t - 0.028; stepDur = 0.026; }
      else { f = 1280; localT = t - 0.054; stepDur = 0.031; }
      ph += (twoPi * f) / sr;
      const stepEnv = Math.min(1, localT / 0.0018) * Math.min(1, Math.max(0, (stepDur - localT) / 0.002));
      raw[i] = (sqWave(ph) * 0.52 + triWave(ph) * 0.48) * stepEnv * 0.55;
    }
    out = applyBiquad(raw, sr, "lowpass", 2800, 0.8);
  } else if (key === "slide") {
    const dur = 0.14;
    const n = Math.max(1, Math.round(dur * sr));
    const pink = makePinkNoise(n, rand);
    const bp = applyBiquad(pink, sr, "bandpass", (u) => 700 * Math.pow(1450 / 700, u), 5.2);
    out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f = 700 * Math.pow(1450 / 700, u);
      ph += (twoPi * f) / sr;
      const env = Math.sin(Math.PI * u);
      out[i] = (bp[i] * 1.8 + Math.sin(ph) * 0.22) * env;
    }
  } else if (key === "brush") {
    const dur = 0.19;
    const n = Math.max(1, Math.round(dur * sr));
    const pink = makePinkNoise(n, rand);
    const bp = applyBiquad(pink, sr, "bandpass", (u) => (u < 0.45 ? 950 + 900 * (u / 0.45) : 1850 - 1100 * ((u - 0.45) / 0.55)), 2.1);
    out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const f = 240 - 60 * u;
      ph += (twoPi * f) / sr;
      const env = Math.min(1, t / 0.036) * Math.pow(Math.max(0, 1 - u), 0.85);
      out[i] = (bp[i] * 1.55 + Math.sin(ph) * 0.16) * env;
    }
  } else if (key === "sparkle") {
    const dur = 0.28;
    const n = Math.max(1, Math.round(dur * sr));
    out = new Float32Array(n);
    const notes = [
      { f: 1318.5, d: 0.0, a: 0.34 },
      { f: 1975.5, d: 0.024, a: 0.26 },
      { f: 2637.0, d: 0.048, a: 0.18 },
    ];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let s = 0;
      for (const nt of notes) {
        const dt = t - nt.d;
        if (dt < 0) continue;
        const env = Math.min(1, dt / 0.006) * Math.exp(-dt * 12.5);
        s += Math.sin(twoPi * nt.f * dt) * env * nt.a;
      }
      out[i] = s;
    }
  } else if (key === "click_soft") {
    const dur = 0.095;
    const n = Math.max(1, Math.round(dur * sr));
    const raw = new Float32Array(n);
    let ph1 = 0, ph2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let s = 0;
      if (t < 0.022) {
        const u = t / 0.022;
        ph1 += (twoPi * (1650 - 730 * u)) / sr;
        s += triWave(ph1) * Math.min(1, t / 0.0015) * Math.exp(-t * 140) * 0.55;
      }
      if (t >= 0.062) {
        const dt = t - 0.062;
        const u = Math.min(1, dt / 0.022);
        ph2 += (twoPi * (1850 - 810 * u)) / sr;
        s += triWave(ph2) * Math.min(1, dt / 0.0015) * Math.exp(-dt * 155) * 0.42;
      }
      raw[i] = s;
    }
    out = applyBiquad(raw, sr, "lowpass", 2200, 0.75);
  } else if (key === "swell") {
    const dur = 0.38;
    const n = Math.max(1, Math.round(dur * sr));
    const raw = new Float32Array(n);
    const f0 = Number.isFinite(rootHz) && rootHz > 40 ? rootHz : 196;
    const f1 = Number.isFinite(fifthHz) && fifthHz > 40 ? fifthHz : 293.66;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = t / dur;
      const env = u < 0.75 ? Math.pow(u / 0.75, 1.7) : Math.max(0, (1 - u) / 0.25);
      raw[i] = (Math.sin(twoPi * f0 * t) * 0.52 + triWave(twoPi * f1 * t) * 0.28) * env;
    }
    out = applyBiquad(raw, sr, "lowpass", 980, 0.7);
  } else {
    // confirm: clean two-note resolution cadence (587.33Hz -> 880Hz, 240ms)
    const dur = 0.24;
    const n = Math.max(1, Math.round(dur * sr));
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let s = 0;
      if (t < 0.13) {
        const e1 = Math.min(1, t / 0.005) * Math.exp(-t * 22);
        s += (Math.sin(twoPi * 587.33 * t) * 0.55 + Math.sin(twoPi * 1174.66 * t) * 0.1) * e1;
      }
      if (t >= 0.09) {
        const dt = t - 0.09;
        const e2 = Math.min(1, dt / 0.005) * Math.exp(-dt * 18);
        s += (Math.sin(twoPi * 880 * dt) * 0.62 + Math.sin(twoPi * 1760 * dt) * 0.1) * e2;
      }
      out[i] = s;
    }
  }

  applyEdgeFade(out, sr, key === "tick" ? 2 : 4);
  const g = Math.max(0, Number(gain ?? 1.0));
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(out[i] * g);
  }
  return out;
}

function encodeStereoPcmWav(left, right, sampleRate = 44100) {
  const sr = Math.max(8000, Math.round(Number(sampleRate) || 44100));
  const frames = Math.min(left.length, right.length);
  const dataBytes = frames * 4;
  const buf = Buffer.allocUnsafe(44 + dataBytes);
  buf.write("RIFF", 0, 4, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, 4, "ascii");
  buf.write("fmt ", 12, 4, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, 4, "ascii");
  buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  return buf;
}

export function synthesizeSfxWavBuffer(name, { sampleRate = 44100, gain = 1.0 } = {}) {
  const mono = synthesizeSfxSamples(name, { sampleRate, gain });
  return encodeStereoPcmWav(mono, mono, sampleRate);
}

export function buildDeterministicSfxCues({
  timelineScenes = [],
  themeId = "editorial_broadsheet",
  vibe = "editorial",
} = {}) {
  if (!Array.isArray(timelineScenes) || timelineScenes.length === 0) return [];
  const profile = resolveSfxProfile(themeId);
  const bgmKey = resolveBgmProfile(themeId);
  const normVibe = String(vibe || "editorial").toLowerCase();
  const isEnergetic = normVibe === "punchy" || normVibe === "doomscroll" || normVibe === "brainrot";
  const gainMult = (profile.gainScale ?? 0.85) * (isEnergetic ? 1.15 : 1.0);
  const r3 = (v) => Number(Number(v).toFixed(3));

  const cutTimes = [];
  for (let i = 1; i < timelineScenes.length; i++) {
    cutTimes.push(Number(timelineScenes[i]?.s) || 0);
  }

  const cues = [
    {
      timeSec: 0.08,
      name: profile.beat,
      gain: r3(0.45 * gainMult),
      reason: "opening_beat",
    },
  ];

  let addedStamp = false;
  for (let i = 0; i < timelineScenes.length; i++) {
    const sc = timelineScenes[i] || {};
    const scStart = Number(sc.s) || 0;
    const scEnd = Number(sc.e) || scStart + Math.max(0.1, Number(sc.durationSec) || 5);
    const scDur = Math.max(0.1, scEnd - scStart);
    const isLastScene = i === timelineScenes.length - 1;

    if (i > 0) {
      cues.push({
        timeSec: r3(scStart),
        name: profile.cut,
        gain: r3(0.68 * gainMult),
        reason: "scene_cut",
      });
    }

    const beats = Array.isArray(sc.beatStarts) ? sc.beatStarts : [];
    const beatVerbs = Array.isArray(sc.beatVerbs) ? sc.beatVerbs : [];
    for (let bi = 1; bi < beats.length; bi++) {
      const beatAbs = r3(scStart + (Number(beats[bi]) || 0));
      if (cutTimes.some((ct) => Math.abs(beatAbs - ct) < 0.35)) continue;
      if (Math.abs(beatAbs - 0.08) < 0.2) continue;

      if (isLastScene && bi === beats.length - 1) {
        const swellT = r3(beatAbs - 0.36);
        if (swellT > scStart + 0.3 && cues.every((c) => Math.abs(c.timeSec - swellT) >= 0.24)) {
          cues.push({
            timeSec: swellT,
            name: "swell",
            gain: r3(0.46 * gainMult),
            rootHz: bgmKey.notes.root,
            fifthHz: bgmKey.notes.fifth,
            reason: "pre_climax_swell",
          });
        }
        cues.push({
          timeSec: beatAbs,
          name: profile.settle,
          gain: r3(0.62 * gainMult),
          reason: "closing_settle",
        });
      } else if (isEnergetic && sc.stampCallout && bi === beats.length - 1) {
        cues.push({
          timeSec: beatAbs,
          name: profile.stamp,
          gain: r3(0.64 * gainMult),
          reason: "climax_stamp",
        });
        addedStamp = true;
      } else if (isEnergetic && isLastScene && bi === beats.length - 2 && !addedStamp) {
        cues.push({
          timeSec: beatAbs,
          name: profile.stamp,
          gain: r3(0.64 * gainMult),
          reason: "climax_stamp",
        });
        addedStamp = true;
      } else {
        const verb = beatVerbs[bi] || "";
        const isMetric = bi % 2 === 0;
        const instName = verb ? resolveVerbSfx(verb, profile) : (isMetric ? profile.metric : profile.beat);
        cues.push({
          timeSec: beatAbs,
          name: instName,
          gain: r3((verb ? 0.56 : isMetric ? 0.55 : 0.45) * gainMult),
          reason: verb ? `verb_${verb}` : (isMetric ? "metric_beat" : "beat_advance"),
        });
      }
    }

    if (isLastScene && beats.length < 2 && scDur >= 0.6) {
      const settleT = r3(scStart + scDur * 0.78);
      if (!cutTimes.some((ct) => Math.abs(settleT - ct) < 0.35) && Math.abs(settleT - 0.08) >= 0.35) {
        cues.push({
          timeSec: settleT,
          name: profile.settle,
          gain: r3(0.62 * gainMult),
          reason: "closing_settle",
        });
      }
    }
  }

  if (isEnergetic && !addedStamp) {
    const lastSc = timelineScenes[timelineScenes.length - 1] || {};
    const lStart = Number(lastSc.s) || 0;
    const lEnd = Number(lastSc.e) || lStart + Math.max(0.1, Number(lastSc.durationSec) || 5);
    const lDur = Math.max(0.1, lEnd - lStart);
    const stampT = r3(lStart + lDur * 0.52);
    if (stampT >= 0.35 && cues.every((c) => Math.abs(c.timeSec - stampT) >= 0.25)) {
      cues.push({
        timeSec: stampT,
        name: profile.stamp,
        gain: r3(0.64 * gainMult),
        reason: "climax_stamp",
      });
    }
  }

  cues.sort((a, b) => a.timeSec - b.timeSec);
  return cues;
}

const HAAS_WIDE_SFX = new Set(["whoosh", "paper", "chime", "riser", "slide", "brush", "sparkle", "swell"]);
const MONO_CENTER_SFX = new Set(["thump", "stamp"]);

export function renderSfxTrackWav({
  durationSec,
  cues = [],
  sampleRate = 44100,
  masterGain = 0.9,
} = {}) {
  const sr = Math.max(8000, Math.round(Number(sampleRate) || 44100));
  const frames = Math.max(1, Math.ceil((Number(durationSec) || 0) * sr));
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const haasSamples = Math.max(1, Math.round(0.0015 * sr));
  const sampleCache = new Map();

  for (let idx = 0; idx < cues.length; idx++) {
    const cue = cues[idx];
    if (!cue || typeof cue.timeSec !== "number" || !Number.isFinite(cue.timeSec)) continue;
    const offset = Math.round(cue.timeSec * sr);
    if (offset >= frames) continue;
    const key = String(cue.name || "tick").toLowerCase();
    const cacheKey = cue.rootHz ? `${key}_${Math.round(cue.rootHz)}_${Math.round(cue.fifthHz || 0)}` : key;
    let mono = sampleCache.get(cacheKey);
    if (!mono) {
      mono = synthesizeSfxSamples(key, { sampleRate: sr, gain: 1.0, rootHz: cue.rootHz, fifthHz: cue.fifthHz });
      sampleCache.set(cacheKey, mono);
    }
    const g = Math.max(0, Number(cue.gain ?? 0.7)) * Math.max(0, Number(masterGain ?? 0.9));
    if (g <= 0) continue;

    let lGain = g;
    let rGain = g;
    let lDelay = 0;
    let rDelay = 0;
    if (HAAS_WIDE_SFX.has(key)) {
      if (idx % 2 === 0) {
        lGain = g * 0.96;
        rGain = g * 1.04;
        rDelay = haasSamples;
      } else {
        lGain = g * 1.04;
        rGain = g * 0.96;
        lDelay = haasSamples;
      }
    } else if (!MONO_CENTER_SFX.has(key)) {
      const pan = ((idx % 3) - 1) * 0.08;
      lGain = g * (1 - pan);
      rGain = g * (1 + pan);
    }

    for (let i = 0; i < mono.length; i++) {
      const s = mono[i];
      const li = offset + i + lDelay;
      if (li >= 0 && li < frames) left[li] += s * lGain;
      const ri = offset + i + rDelay;
      if (ri >= 0 && ri < frames) right[ri] += s * rGain;
    }
  }

  for (let i = 0; i < frames; i++) {
    left[i] = Math.tanh(left[i]);
    right[i] = Math.tanh(right[i]);
  }
  return encodeStereoPcmWav(left, right, sr);
}

/**
 * Deterministic zero-dependency procedural background music & music-theory ending cadence WAV renderer.
 * Produces a broadcast-safe speech-ducked ambient underscore (-26 dB under narration) matched to the
 * video's visual world + the exact harmonic closing cadence right after the 0.18s vocal pocket.
 */
export function renderBackgroundMusicWav({
  durationSec,
  speechEndSec = null,
  speechChunks = [],
  sceneCutTimes = [],
  themeId = "editorial_broadsheet",
  cadenceKind = "authentic",
  padStyle = "warm",
  vibe = "editorial",
  padEnabled = true,
  cadenceEnabled = true,
  sampleRate = 44100,
  padGainScale = 1.0,
  cadenceGainScale = 1.0,
} = {}) {
  const sr = Math.max(8000, Math.round(Number(sampleRate) || 44100));
  const dur = Math.max(0.5, Number(durationSec) || 1);
  const frames = Math.max(1, Math.ceil(dur * sr));
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const bp = resolveBgmProfile(themeId);
  const twoPi = Math.PI * 2;
  const resolvedSpeechEnd =
    typeof speechEndSec === "number" && Number.isFinite(speechEndSec) && speechEndSec > 0
      ? Math.min(dur - 0.15, speechEndSec)
      : Math.max(0.2, dur - 0.95);

  // Build coarse 20ms speech-activity envelope so underscore ducks subtly during active narration
  // and breathes softly during inter-scene pauses and the pre-closing breath.
  const binDur = 0.02;
  const nBins = Math.max(1, Math.ceil(dur / binDur) + 2);
  const rawDuck = new Float32Array(nBins);
  rawDuck.fill(1.24);
  if (Array.isArray(speechChunks) && speechChunks.length > 0) {
    for (const ch of speechChunks) {
      const s = Number(ch?.s);
      const e = Number(ch?.e ?? ch?.dispEnd);
      if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue;
      const b0 = Math.max(0, Math.floor(s / binDur));
      const b1 = Math.min(nBins - 1, Math.ceil(e / binDur));
      for (let b = b0; b <= b1; b++) rawDuck[b] = 0.92;
    }
  } else {
    rawDuck.fill(1.0);
  }
  // Smooth envelope with 240ms attack/release so gain changes are completely inaudible
  const duckEnv = new Float32Array(nBins);
  let curEnv = rawDuck[0];
  for (let b = 0; b < nBins; b++) {
    const alpha = rawDuck[b] < curEnv ? 0.18 : 0.08;
    curEnv += (rawDuck[b] - curEnv) * alpha;
    duckEnv[b] = curEnv;
  }

  // Layer 1: World-matched lowpass-filtered ambient underscore bed
  const usePad = Boolean(padEnabled) && padStyle !== "off";
  if (usePad) {
    const baseGain = (bp.padGain || 0.042) * Math.max(0, Number(padGainScale ?? 1.0)) * (padStyle === "none" ? 0.62 : padStyle === "intimate" ? 0.85 : 1.0);
    const padStopAt = padStyle === "none"
      ? Math.max(0.3, resolvedSpeechEnd - 0.35)
      : Math.min(dur - 0.08, resolvedSpeechEnd + 0.55);
    const fadeOutDur = padStyle === "none" ? 0.55 : 0.65;
    const cuts = Array.isArray(sceneCutTimes) ? sceneCutTimes.filter((t) => Number.isFinite(t) && t > 0.5).sort((a, b) => a - b) : [];

    // Gentle chord progression across scenes: I -> IV -> I -> V/I breath so underscore feels alive
    const chords = [
      [bp.notes.root, bp.notes.fifth, bp.notes.third],
      [bp.notes.subdom, bp.notes.root * 2, bp.notes.third],
      [bp.notes.root, bp.notes.fifth, bp.notes.maj3],
      [bp.notes.root, bp.notes.fifth, bp.notes.third],
    ];
    let ph0 = 0, ph1 = 0, ph2 = 0, ph0R = 0, ph1R = 0;
    let f0Cur = chords[0][0], f1Cur = chords[0][1], f2Cur = chords[0][2];

    const padL = new Float32Array(frames);
    const padR = new Float32Array(frames);
    let cutIdx = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / sr;
      if (t > padStopAt + 0.05) break;
      while (cutIdx < cuts.length && t >= cuts[cutIdx]) cutIdx++;
      const ch = chords[cutIdx % chords.length];
      // Smooth 400ms portamento glide on scene changes
      const glide = 1 / (sr * 0.35);
      f0Cur += (ch[0] - f0Cur) * glide;
      f1Cur += (ch[1] - f1Cur) * glide;
      f2Cur += (ch[2] - f2Cur) * glide;

      ph0 += (twoPi * f0Cur) / sr;
      ph0R += (twoPi * f0Cur * 1.0022) / sr;
      ph1 += (twoPi * f1Cur) / sr;
      ph1R += (twoPi * f1Cur * 0.9982) / sr;
      ph2 += (twoPi * f2Cur) / sr;

      const fadeIn = Math.min(1, t / 0.6);
      const fadeOut = t >= padStopAt - fadeOutDur
        ? Math.max(0, (padStopAt - t) / fadeOutDur)
        : 1;
      const bin = Math.min(nBins - 1, Math.floor(t / binDur));
      const breath = 0.88 + 0.12 * Math.sin(twoPi * 0.16 * t);
      const env = fadeIn * fadeOut * fadeOut * duckEnv[bin] * breath * baseGain;

      const sL = (Math.sin(ph0) * 0.56 + Math.sin(ph1) * 0.28 + Math.sin(ph2) * 0.14) * env;
      const sR = (Math.sin(ph0R) * 0.56 + Math.sin(ph1R) * 0.28 + Math.sin(ph2) * 0.14) * env;
      padL[i] = sL;
      padR[i] = sR;
    }
    const filtL = applyBiquad(padL, sr, "lowpass", bp.lpfHz || 520, 0.7);
    const filtR = applyBiquad(padR, sr, "lowpass", bp.lpfHz || 520, 0.7);
    for (let i = 0; i < frames; i++) {
      left[i] += filtL[i];
      right[i] += filtR[i];
    }

    // Layer 1B: Gentle phrased melodic felt-piano/harp pulse (tucked below voice presence, blooms softly in pauses!)
    const pulseStopAt = Math.max(0.3, resolvedSpeechEnd - 0.45);
    const stepSec = vibe === "doomscroll" || vibe === "punchy" ? 0.58 : 0.78;
    const pulseL = new Float32Array(frames);
    const pulseR = new Float32Array(frames);
    const sceneMotifs = [
      [bp.notes.third, bp.notes.fifth * 2, bp.notes.ninth, bp.notes.maj3, bp.notes.fifth * 2, bp.notes.third, bp.notes.ninth],
      [bp.notes.subdom * 2, bp.notes.third, bp.notes.ninth, bp.notes.third, bp.notes.subdom * 2, bp.notes.fifth * 2, bp.notes.third],
      [bp.notes.vi * 2, bp.notes.ninth, bp.notes.maj3, bp.notes.third, bp.notes.fifth * 2, bp.notes.ninth, bp.notes.third],
      [bp.notes.third, bp.notes.fifth * 2, bp.notes.maj3, bp.notes.ninth, bp.notes.third, bp.notes.fifth * 2, bp.notes.third],
    ];
    let stepIdx = 0;
    for (let t0 = 0.45; t0 < pulseStopAt; t0 += stepSec) {
      const pos = stepIdx % 8;
      stepIdx++;
      if (pos === 7) continue; // organic 1-beat breath at the end of each 8-beat phrase
      let sIdx = 0;
      for (const ct of cuts) if (t0 >= ct) sIdx++;
      const phrase = sceneMotifs[sIdx % sceneMotifs.length];
      const freq = phrase[pos % phrase.length];
      if (!Number.isFinite(freq) || freq <= 0) continue;
      const bin = Math.min(nBins - 1, Math.floor(t0 / binDur));
      const fadeIn = Math.min(1, t0 / 0.9);
      const fadeOut = t0 >= pulseStopAt - 0.85 ? Math.max(0, (pulseStopAt - t0) / 0.85) : 1;
      const accent = pos === 0 || pos === 4 ? 1.15 : 0.82;
      const noteGain = baseGain * 0.52 * duckEnv[bin] * fadeIn * fadeOut * accent;
      const startIdx = Math.round(t0 * sr);
      const noteDur = Math.min(0.62, stepSec * 0.85);
      const len = Math.round(noteDur * sr);
      const pan = (pos % 2 === 0 ? -1 : 1) * 0.16;
      const lg = noteGain * (1 - pan);
      const rg = noteGain * (1 + pan);
      const decay = bp.timbre === "bell" ? 4.4 : 5.4;
      for (let k = 0; k < len; k++) {
        const idx = startIdx + k;
        if (idx < 0 || idx >= frames) continue;
        const lt = k / sr;
        const env = Math.min(1, lt / 0.015) * Math.exp(-lt * decay);
        const s = Math.sin(twoPi * freq * lt) * 0.82 + Math.sin(twoPi * freq * 2 * lt) * 0.14 * Math.exp(-lt * 6.5);
        pulseL[idx] += s * env * lg;
        pulseR[idx] += s * env * rg;
      }
    }
    const fPulseL = applyBiquad(pulseL, sr, "lowpass", 1250, 0.7);
    const fPulseR = applyBiquad(pulseR, sr, "lowpass", 1250, 0.7);
    for (let i = 0; i < frames; i++) {
      left[i] += fPulseL[i];
      right[i] += fPulseR[i];
    }
  }

  // Layer 2: Exact Music-Theory Harmonic Ending Cadence right after the 0.18s vocal pocket
  if (cadenceEnabled) {
    const spec = CADENCE_SPECS[String(cadenceKind || "authentic").toLowerCase()] || CADENCE_SPECS.authentic;
    const cadenceStart = Math.max(0.05, Math.min(Math.max(0.05, dur - Math.min(spec.durSec, 0.75)), resolvedSpeechEnd + 0.16));
    const cg = 0.24 * Math.max(0, Number(cadenceGainScale ?? 1.0));
    const cadL = new Float32Array(frames);
    const cadR = new Float32Array(frames);

    for (const step of spec.steps) {
      const keys = step.keys || [];
      const ratios = step.ratios || [];
      const voiceGain = (cg * step.gain) / Math.max(1, Math.sqrt(keys.length));
      for (let vi = 0; vi < keys.length; vi++) {
        const baseF = bp.notes[keys[vi]] || bp.notes.root;
        const freq = baseF * (ratios[vi] || 1);
        const startT = cadenceStart + step.delay + vi * 0.016;
        const startIdx = Math.round(startT * sr);
        const len = Math.round(step.dur * sr);
        const pan = keys.length > 1 ? ((vi / (keys.length - 1)) * 2 - 1) * 0.16 : 0;
        const lg = voiceGain * (1 - pan);
        const rg = voiceGain * (1 + pan);
        const decayRate = bp.timbre === "bell" ? 3.2 : bp.timbre === "pad" ? 2.8 : 3.8;
        for (let k = 0; k < len; k++) {
          const idx = startIdx + k;
          if (idx < 0 || idx >= frames) continue;
          const lt = k / sr;
          const atk = Math.min(1, lt / 0.014);
          const rel = k > len - Math.round(0.04 * sr) ? Math.max(0, (len - k) / Math.round(0.04 * sr)) : 1;
          const env = atk * rel * Math.exp(-lt * decayRate);
          const tone =
            Math.sin(twoPi * freq * lt) * 0.76 +
            Math.sin(twoPi * freq * 2 * lt) * 0.18 * Math.exp(-lt * 4.5) +
            Math.sin(twoPi * freq * 3 * lt) * 0.06 * Math.exp(-lt * 8.0);
          cadL[idx] += tone * env * lg;
          cadR[idx] += tone * env * rg;
        }
      }
    }
    if (spec.lockThump) {
      const startIdx = Math.round((cadenceStart + 0.13) * sr);
      const len = Math.round(0.13 * sr);
      let ph = 0;
      for (let k = 0; k < len; k++) {
        const idx = startIdx + k;
        if (idx < 0 || idx >= frames) continue;
        const lt = k / sr;
        const u = lt / 0.13;
        const f = 112 * Math.pow(46 / 112, u);
        ph += (twoPi * f) / sr;
        const env = Math.min(1, lt / 0.004) * Math.exp(-lt * 24);
        const s = Math.sin(ph) * env * 0.18 * Math.max(0, Number(cadenceGainScale ?? 1.0));
        cadL[idx] += s;
        cadR[idx] += s;
      }
    }
    const cadLpHz = bp.timbre === "bell" ? 2600 : bp.timbre === "pad" ? 1650 : 1950;
    const fCadL = applyBiquad(cadL, sr, "lowpass", cadLpHz, 0.7);
    const fCadR = applyBiquad(cadR, sr, "lowpass", cadLpHz, 0.7);
    for (let i = 0; i < frames; i++) {
      left[i] += fCadL[i];
      right[i] += fCadR[i];
    }
  }

  // Soft tail fade-out on final 35ms + soft tanh limiter so output never clips
  const tailFade = Math.min(frames, Math.round(0.035 * sr));
  for (let i = 0; i < frames; i++) {
    const tf = i >= frames - tailFade ? (frames - i) / Math.max(1, tailFade) : 1;
    left[i] = Math.tanh(left[i] * tf);
    right[i] = Math.tanh(right[i] * tf);
  }
  return encodeStereoPcmWav(left, right, sr);
}
