/**
 * impulse/src/themes.mjs — Nine Original IP-Safe Cohesive Visual Worlds + Theme-Tone Congruence Lock (Apache-2.0)
 *
 * 5 Precision Material Themes:
 *   - architectural_cutaway
 *   - optical_light_table
 *   - illustrated_field_manual
 *   - kinetic_transit_atlas
 *   - annotated_workbench
 *
 * 4 Cohesive Casual & Scroll-Stopping Worlds:
 *   - pop_zine_brutalist  (Neo-Brutalist Pop-Zine)
 *   - arcade_hud          (Retro-Tech Arcade HUD)
 *   - sketch_doodle       (Napkin Sketch & Marker Doodle)
 *   - editorial_collage   (Kinetic Magazine Collage)
 *
 * Every theme binds its own visual grammar, gauge metaphor, SFX voice, caption styling,
 * and lexicon lock so mood and wording always reinforce the same cohesive world.
 */

export const FORBIDDEN_REFERENCE_TERMS = [
  "kurzgesagt",
  "3blue1brown",
  "3b1b",
  "veritasium",
  "branch education",
  "cleo abram",
  "lemmino",
  "wes anderson",
  "saul bass",
  "spider-verse",
  "persona 5",
  "monument valley",
  "mini metro",
  "pi-creature",
  "cartoon bird",
  "sacrificial duck",
];

export function assertReferenceFree(promptText, contextLabel = "prompt") {
  const lower = String(promptText || "").toLowerCase();
  const hits = FORBIDDEN_REFERENCE_TERMS.filter((term) => {
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    return re.test(lower);
  });
  if (hits.length > 0) {
    throw new Error(`Impulse IP-hygiene violation in ${contextLabel}: found [${hits.join(", ")}]`);
  }
  return true;
}

export const IMPULSE_THEMES = {
  architectural_cutaway: {
    id: "architectural_cutaway",
    name: "Architectural Cutaway",
    family: "precision",
    backdrop: "#f5edd9",
    frameStroke: "rgba(31,41,55,0.22)",
    backdropPattern: "none",
    tagline: "Warm sunlit cross-section compartments, uniform 2px ink outlines, physical chambers & mechanical flow",
    bestFor: "Systems architectures, hardware pipelines, security sandboxes, layered infrastructures, biological mechanisms",
    toneLock: {
      lexiconStyle: "precision",
      gaugeStyle: "telemetry",
      sfxProfile: "editorial",
      captionTheme: "precision",
      dark: false,
      accentPrimary: "#2b6f78",
      accentSecondary: "#d49a45",
      alertColor: "#d65a47",
      winColor: "#3b7a57",
      bannedSlang: true,
      exampleGaugeLabel: "SYSTEM LOAD",
      exampleGaugeStates: ["NOMINAL", "STRAINED", "CRITICAL"],
      exampleStamps: ["BOTTLENECK", "ISOLATED", "VERIFIED"],
      voiceGuidance: "Lucid, tactile documentary architect explaining physical boundaries and mechanical flow with crisp authority and zero internet slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'telemetry', dark: false }) with crisp domain telemetry labels (e.g. 'CHAMBER LOAD', 'LATENCY') and calibrated states ['NOMINAL', 'STRAINED', 'CRITICAL'] — NEVER paste TikTok slang onto a drafting cutaway.",
    },
    spec: `CURATED THEME: ARCHITECTURAL CUTAWAY (100% PHYSICAL MATERIAL SPEC):
- Backdrop: Warm sunlit ivory parchment (#f5edd9) with crisp compartment cross-section framing and uniform 2px charcoal ink outlines (#1f2937).
- Semantic Color Roles:
  * Primary Structure / Chamber = dusty slate-teal (#2b6f78) & warm cream (#fffdf7)
  * Active Input / Incoming Signal = warm ochre (#d49a45)
  * Core Mechanism / Verified Output = sage emerald (#3b7a57)
  * Bottleneck / Warning / Barrier = terracotta coral (#d65a47)
- Visual Craft: Clear cutaway cross-sections, wall boundaries, protective chambers, physical flow paths, clean architectural callout plaques, crisp 12-16px typography.
- Tone & Gauge Congruence: Precision engineering readout style (zero meme slang; use crisp telemetry labels & calm mechanical clarity).`,
  },

  optical_light_table: {
    id: "optical_light_table",
    name: "Optical Light-Table",
    family: "precision",
    backdrop: "#121720",
    frameStroke: "rgba(148,163,184,0.24)",
    backdropPattern: "none",
    tagline: "Matte dark graphite drafting glass, translucent frosted plates, calibrated edge ticks, luminous signal beams",
    bestFor: "ML math, tensors/matrices, real-time audio/signal processing, GPU compute, cryptography, benchmarks",
    toneLock: {
      lexiconStyle: "precision",
      gaugeStyle: "telemetry",
      sfxProfile: "editorial",
      captionTheme: "precision",
      dark: true,
      accentPrimary: "#38bdf8",
      accentSecondary: "#f59e0b",
      alertColor: "#fb7185",
      winColor: "#2dd4bf",
      bannedSlang: true,
      exampleGaugeLabel: "VRAM WASTE",
      exampleGaugeStates: ["OPTIMAL", "ELEVATED", "CRITICAL"],
      exampleStamps: ["80% STRANDED", "PAGED FIX", "4.0x GAIN"],
      voiceGuidance: "Incisive, precision-minded systems researcher explaining exact measurements and mathematical mechanics with calm intensity and zero meme slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'telemetry', dark: true }) with calibrated instrument labels (e.g. 'VRAM WASTE', 'COMPUTE UTIL') and clinical states ['OPTIMAL', 'ELEVATED', 'CRITICAL'] — NEVER paste casual slang onto dark scientific glass.",
    },
    spec: `CURATED THEME: OPTICAL LIGHT-TABLE (100% PHYSICAL MATERIAL SPEC):
- Backdrop: Matte warm-graphite physical drafting table (#121720) with fine millimeter calibration ticks and subtle coordinate grid lines.
- Semantic Color Roles:
  * Frosted Glass Plates = rgba(248,250,252,0.06) fill with 1.5px glowing rims & corner registration pins
  * Bottleneck / Input Energy = warm amber (#f59e0b)
  * Transform / Compute / Core = crisp ice-cyan (#38bdf8)
  * Balanced / Verified Output = seafoam emerald (#2dd4bf)
  * Error / Rejected / Blocked = bright coral (#fb7185)
- Visual Craft: Translucent plates, glowing vector beams, clean numerical gauges, razor-sharp monospace labels.
- Tone & Gauge Congruence: Scientific precision instrument readouts only (zero meme slang; use calibrated metrics like 'VRAM WASTE: 80% CRITICAL').`,
  },

  illustrated_field_manual: {
    id: "illustrated_field_manual",
    name: "Illustrated Field-Manual",
    family: "precision",
    backdrop: "#faf5e8",
    frameStroke: "rgba(28,25,23,0.22)",
    backdropPattern: "none",
    tagline: "Sun-washed archival science handbook panels, countable unit grids, bold editorial stamp badges",
    bestFor: "Unit economics, pricing models, scaling ratios, comparative benchmarks, trade-off analyses",
    toneLock: {
      lexiconStyle: "precision",
      gaugeStyle: "telemetry",
      sfxProfile: "editorial",
      captionTheme: "precision",
      dark: false,
      accentPrimary: "#0284c7",
      accentSecondary: "#d97706",
      alertColor: "#dc2626",
      winColor: "#0f766e",
      bannedSlang: true,
      exampleGaugeLabel: "EFFICIENCY",
      exampleGaugeStates: ["TARGET", "PRESSURE", "OVERHEAD"],
      exampleStamps: ["COST GAP", "BASELINE", "VERIFIED"],
      voiceGuidance: "Clear, authoritative science-handbook narrator breaking down concrete ratios, countable units, and verified trade-offs with zero fluff or slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'telemetry', dark: false }) with handbook metric labels ('UNIT COST', 'OVERHEAD') and crisp states ['TARGET', 'PRESSURE', 'OVERHEAD'].",
    },
    spec: `CURATED THEME: ILLUSTRATED FIELD-MANUAL (100% PHYSICAL MATERIAL SPEC):
- Backdrop: Warm sun-washed archival handbook paper (#faf5e8) with crisp 2px charcoal panel borders (#1c1917), corner print marks, and clean header banners.
- Semantic Color Roles:
  * Baseline / Countable Units = cobalt blue (#0284c7)
  * Value / Verified Plan / Output = deep emerald teal (#0f766e)
  * Threshold / Filter / Gate = warm ochre (#d97706)
  * Risk / Gap / Overhead = signal crimson (#dc2626)
- Visual Craft: Countable repeatable geometric unit blocks, crisp comparative panels, bold editorial stamp badges, crisp dark-on-light typography.
- Tone & Gauge Congruence: Archival handbook clarity (zero meme slang; precise numerical callouts and clean stamp badges).`,
  },

  kinetic_transit_atlas: {
    id: "kinetic_transit_atlas",
    name: "Kinetic Transit Atlas",
    family: "precision",
    backdrop: "#f4efe3",
    frameStroke: "rgba(30,41,59,0.22)",
    backdropPattern: "none",
    tagline: "Calibrated cream map board, bold rounded color-coded transit tracks, station interchange nodes, congestion rings",
    bestFor: "Agent orchestration, prerequisite DAG routing, distributed workflows, queueing networks, state machines",
    toneLock: {
      lexiconStyle: "precision",
      gaugeStyle: "telemetry",
      sfxProfile: "editorial",
      captionTheme: "precision",
      dark: false,
      accentPrimary: "#1d4ed8",
      accentSecondary: "#d97706",
      alertColor: "#e11d48",
      winColor: "#0f766e",
      bannedSlang: true,
      exampleGaugeLabel: "LINE FLOW",
      exampleGaugeStates: ["CLEAR", "DELAYED", "GRIDLOCK"],
      exampleStamps: ["CONGESTED", "REROUTED", "ON TIME"],
      voiceGuidance: "Crisp transit-control storyteller narrating flows, bottlenecks, and routing switches with rhythmic clarity and zero internet slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'telemetry', dark: false }) with transit-control labels ('LINE FLOW', 'QUEUE DEPTH') and states ['CLEAR', 'DELAYED', 'GRIDLOCK'].",
    },
    spec: `CURATED THEME: KINETIC TRANSIT ATLAS (100% PHYSICAL MATERIAL SPEC):
- Backdrop: Calibrated archival cream map board (#f4efe3) with subtle ruler ticks along the frame and faint concentric contour arcs.
- Semantic Color Roles:
  * Primary Trunk Line = deep navy blue (#1d4ed8)
  * Verified / Unified Route = emerald teal (#0f766e)
  * Missing / Stalled / Redacted = signal vermilion (#e11d48)
  * Interchange Hub / Routing Engine = bold charcoal frame (#1e293b) with warm ivory interior (#ffffff) & amber highlight (#d97706)
- Visual Craft: Thick rounded Bezier transit tracks, crisp geometric station nodes, expanding congestion halo rings, moving capsule markers.
- Tone & Gauge Congruence: Dispatch/transit clarity (zero meme slang; crisp route telemetry).`,
  },

  annotated_workbench: {
    id: "annotated_workbench",
    name: "Annotated Workbench",
    family: "precision",
    backdrop: "#efe6d5",
    frameStroke: "rgba(24,24,27,0.22)",
    backdropPattern: "none",
    tagline: "Warm drafting desk holding inspectable log/trace/JSON sheets overlaid with hand-drawn red marker rings & angled callout cards",
    bestFor: "Security protocols, HTTP traces, JSON contracts, code audits, structured document inspection",
    toneLock: {
      lexiconStyle: "precision",
      gaugeStyle: "telemetry",
      sfxProfile: "editorial",
      captionTheme: "precision",
      dark: false,
      accentPrimary: "#0284c7",
      accentSecondary: "#f59e0b",
      alertColor: "#e11d48",
      winColor: "#0f766e",
      bannedSlang: true,
      exampleGaugeLabel: "AUDIT RISK",
      exampleGaugeStates: ["CLEAN", "FLAGGED", "BREACH"],
      exampleStamps: ["REDACTED", "TRACE HIT", "VERIFIED"],
      voiceGuidance: "Sharp forensic systems auditor walking through exact logs, traces, and payloads with focused clarity and zero forced slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'telemetry', dark: false }) with forensic inspection labels ('AUDIT RISK', 'P99 SPIKE') and states ['CLEAN', 'FLAGGED', 'BREACH'].",
    },
    spec: `CURATED THEME: ANNOTATED WORKBENCH (100% PHYSICAL MATERIAL SPEC):
- Backdrop: Warm drafting desk surface (#efe6d5) with subtle ruled desk markings.
- Visual Craft: Pinned crisp paper request/JSON sheets (#fffdf8 with dark 2px border & crisp shadow) displaying real monospace fields, overlaid with animated hand-sketched red marker circles (#e11d48), curved ink arrows, and high-contrast dark callout cards (#18181b with #fbbf24 amber headline text).
- Semantic Color Roles:
  * Risk / Redacted / Blocked = vivid crimson (#e11d48)
  * Grounding / Hash / Match = cobalt blue (#0284c7)
  * Verified / Validated Output = deep emerald (#0f766e)
  * Highlight / Key Signal = warm amber (#f59e0b)
- Tone & Gauge Congruence: Forensic audit desk voice (zero meme slang; exact trace annotations).`,
  },

  pop_zine_brutalist: {
    id: "pop_zine_brutalist",
    name: "Neo-Brutalist Pop-Zine",
    family: "casual",
    backdrop: "#fef7d6",
    frameStroke: "#141413",
    backdropPattern: "zine_frame",
    tagline: "Warm acid-cream stock, thick 2.5px ink borders, hard zero-blur black shadows, electric yellow/vermilion/cobalt poster blocks",
    bestFor: "Scroll-stopping Shorts hooks, myth-busting, surprising cost/waste reveals, punchy high-energy explainers",
    toneLock: {
      lexiconStyle: "pop_zine",
      gaugeStyle: "sticker",
      sfxProfile: "pop_zine",
      captionTheme: "pop_zine",
      dark: false,
      accentPrimary: "#1d4ed8",
      accentSecondary: "#facc15",
      alertColor: "#fb5a6a",
      winColor: "#10b981",
      bannedSlang: false,
      exampleGaugeLabel: "VIBE CHECK",
      exampleGaugeStates: ["SOLID", "ROUGH", "WASTED"],
      exampleStamps: ["80% WASTED", "4x LEFT", "UNLOCKED"],
      voiceGuidance: "Blunt, punchy, witty short-form storyteller (~165 WPM) with bold contrast on shocking numbers and crisp rhythm—playful, direct, and full of concrete real data.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'sticker', dark: false }) and api.stampSlam(..., { style: 'sticker', dark: false }) for chunky 2.5px ink-bordered Pop-Zine sticker meters with hard 4px black offset shadows (zero shuttering!).",
    },
    spec: `CURATED THEME: NEO-BRUTALIST POP-ZINE (COHESIVE CASUAL SHORTS WORLD):
- Backdrop: Warm acid-cream poster stock (#fef7d6) with crisp 2.5px ink border framing (#141413) via api.mountBackdrop(svg, { fill: "#fef7d6", frameStroke: "#141413", pattern: "zine_frame" }).
- Surface & Shadow Craft: Crisp cream cards (#fffdf5) and vibrant accent blocks outlined with thick 2.5px solid #141413 borders and hard zero-blur black offset shadows (solid fill #141413 shifted +4px,+4px with stroke="none"!).
- Semantic Color Roles:
  * Primary Ink & Hard Shadows = deep jet ink (#141413)
  * Hook Banner / Energy Highlight = electric yellow (#facc15)
  * Bottleneck / Waste / Shock = pop vermilion (#fb5a6a)
  * Hero Metric Block / Mechanism = bold cobalt (#1d4ed8) with yellow/white display type
  * Verified Fix / Live Gain = vivid emerald (#10b981)
- Typography & Tone Congruence: Heavy geometric grotesk display headlines ("FULL GPU. ZERO WORK."), punchy sticker-badge gauges (api.casualGauge with style: "sticker", dark: false), and bold rubber stamps (api.stampSlam with style: "sticker"). Direct, witty casual copy feels 100% native here!`,
  },

  arcade_hud: {
    id: "arcade_hud",
    name: "Retro-Tech Arcade HUD",
    family: "casual",
    backdrop: "#0b1120",
    frameStroke: "#38bdf8",
    backdropPattern: "crt_grid",
    tagline: "Deep CRT navy stage, stepped square pixel HP/energy bars, inventory slots, crisp monospace HUD with cyan/gold/coral accents",
    bestFor: "GPU/compute bottlenecks, systems optimization, latency/throughput upgrades, performance tuning, engineering Shorts",
    toneLock: {
      lexiconStyle: "arcade_hud",
      gaugeStyle: "arcade_hp",
      sfxProfile: "arcade_8bit",
      captionTheme: "arcade_hud",
      dark: true,
      accentPrimary: "#38bdf8",
      accentSecondary: "#fbbf24",
      alertColor: "#fb5a6a",
      winColor: "#2dd4bf",
      bannedSlang: false,
      exampleGaugeLabel: "COMPUTE HP",
      exampleGaugeStates: ["COMBO 4x", "DEBUFF", "HP CRITICAL"],
      exampleStamps: ["-70% DEBUFF", "EQUIP FIX", "COMBO 4.0x"],
      voiceGuidance: "Energetic, game-literate systems explainer (~162 WPM) framing real engineering bottlenecks as HP drain, debuffs, inventory slots, and combo multipliers—smart, crisp, and authentically fun.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'arcade_hp', dark: true }) and api.stampSlam(..., { style: 'arcade_hp', dark: true }) for stepped square pixel HP/combo gauges and crisp monospace HUD callouts paired with 8-bit chiptune SFX.",
    },
    spec: `CURATED THEME: RETRO-TECH ARCADE HUD (COHESIVE GAMIFIED SHORTS WORLD):
- Backdrop: Deep CRT navy (#0b1120) with subtle pixel/scanline coordinate grid via api.mountBackdrop(svg, { fill: "#0b1120", frameStroke: "#38bdf8", pattern: "crt_grid" }).
- Surface & HUD Craft: Sharp 0px-corner (rx="0") HUD containers (#0f172a / #111827) with crisp 2px neon cyan (#38bdf8) or coral (#fb5a6a) borders, square stepped inventory/memory blocks, and crisp monospace readouts (ui-monospace, monospace).
- Semantic Color Roles:
  * HUD Frame & Stage Kicker = arcade cyan (#38bdf8)
  * Active Slot / Healthy HP / Combo Win = bright emerald mint (#2dd4bf)
  * Debuff / Locked / Wasted Slots = arcade coral (#fb5a6a) & dim maroon fill (#4c1d2e)
  * Inventory Label / Multiplier Gold = pixel gold (#fbbf24)
  * Empty / Inactive Slot = slate navy (#1e293b)
- Typography & Tone Congruence: Crisp stage headers ("STAGE 1 · H100 80GB"), stepped HP/Energy gauges (api.casualGauge with style: "arcade_hp", dark: true), game-native mechanics copy (HP, DEBUFF, INVENTORY, EQUIP, COMBO 4.0x) — authentic arcade energy with zero cringey non-gaming slang!`,
  },

  sketch_doodle: {
    id: "sketch_doodle",
    name: "Napkin Sketch & Marker Doodle",
    family: "casual",
    backdrop: "#f8f9fb",
    frameStroke: "rgba(30,41,59,0.22)",
    backdropPattern: "ruled",
    tagline: "Ruled notebook stock, round ink marker strokes, yellow highlighter sweeps, hand-drawn arrows, minimal reacting doodle face",
    bestFor: "Intuitive first-principles explanations, 'aha!' breakthroughs, friendly tutorials, approachable Shorts explainers",
    toneLock: {
      lexiconStyle: "sketch_doodle",
      gaugeStyle: "doodle",
      sfxProfile: "sketch_marker",
      captionTheme: "sketch_doodle",
      dark: false,
      accentPrimary: "#0f766e",
      accentSecondary: "#fde047",
      alertColor: "#e11d48",
      winColor: "#0f766e",
      bannedSlang: false,
      exampleGaugeLabel: "GPU STRESS",
      exampleGaugeStates: ["FIXED!", "TANGLED", "HIGH"],
      exampleStamps: ["EMPTY AIR!", "16-TOKEN CHUNKS", "< 4% WASTE"],
      voiceGuidance: "Warm, sharp friend sketching a mechanism on a notebook over coffee (~158 WPM)—curious, approachable, plain human metaphors backed by exact real numbers.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'doodle', dark: false }) to render the rock-steady minimal SVG reacting doodle face (worried/sweating -> thinking -> smiling lightbulb) beside crisp marker status text, plus api.stampSlam(..., { style: 'doodle', dark: false }) for yellow highlighter callouts.",
    },
    spec: `CURATED THEME: NAPKIN SKETCH & MARKER DOODLE (COHESIVE NOTEBOOK SHORTS WORLD):
- Backdrop: Clean ruled notebook paper (#f8f9fb) with subtle horizontal notebook lines via api.mountBackdrop(svg, { fill: "#f8f9fb", frameStroke: "rgba(30,41,59,0.18)", pattern: "ruled" }).
- Marker & Highlighter Craft: Bold rounded charcoal ink strokes (#1e293b, stroke-width 2.5-3px, stroke-linecap="round", stroke-linejoin="round"), yellow marker highlighter strips (#fde047) behind key headlines, red marker cross-out X marks (#e11d48), and curved hand-drawn ink pointer arrows.
- Semantic Color Roles:
  * Primary Marker Ink = deep slate ink (#1e293b)
  * Highlighter Sweep = bright marker yellow (#fde047)
  * Working / Real / Fix = soft mint wash (#bbf7d0) & marker teal (#0f766e)
  * Wasted / Crossed-Out = marker rose (#e11d48) & light blush wash (#ffe4e6)
  * Sweat-Drop / Helper Accent = sky blue (#38bdf8)
- Typography & Tone Congruence: Conversational napkin-sketch labels ("Wait... why is it stuck?", "reserved empty air!"), reacting doodle face gauge (api.casualGauge with style: "doodle", dark: false) — effortless, charming, and crystal-clear!`,
  },

  editorial_collage: {
    id: "editorial_collage",
    name: "Kinetic Magazine Collage",
    family: "casual",
    backdrop: "#f4eee2",
    frameStroke: "rgba(28,25,23,0.34)",
    backdropPattern: "newsprint_rules",
    tagline: "Warm newsprint stock, serif + grotesk editorial contrast, highlighter marker sweeps, paper cutouts & crisp real screenshots",
    bestFor: "Executive briefings, investigative data journalism, research syntheses, high-intrigue Shorts with zero slang",
    toneLock: {
      lexiconStyle: "editorial_collage",
      gaugeStyle: "audit_scale",
      sfxProfile: "editorial_crisp",
      captionTheme: "editorial_collage",
      dark: false,
      accentPrimary: "#0f766e",
      accentSecondary: "#facc15",
      alertColor: "#b91c1c",
      winColor: "#0f766e",
      bannedSlang: true,
      exampleGaugeLabel: "WASTE AUDIT",
      exampleGaugeStates: ["< 4% CLEAN", "ELEVATED", "60-80%"],
      exampleStamps: ["FIELD BRIEF", "AUDIT ALERT", "4.0x GAIN"],
      voiceGuidance: "Sharp, dry investigative magazine journalist (~156 WPM)—stops the scroll through stark numerical contrasts, curiosity, and authority, with zero meme slang.",
      gaugeGuidance: "Use api.casualGauge(..., { style: 'audit_scale', dark: false }) and api.stampSlam(..., { style: 'audit_scale', dark: false }) for sharp dark print verdict bars (#1c1917) and yellow highlighter strips; NEVER use TikTok slang.",
    },
    spec: `CURATED THEME: KINETIC MAGAZINE COLLAGE (HIGH-INTRIGUE PRINT DOCUMENTARY WORLD):
- Backdrop: Warm archival newsprint paper (#f4eee2) framed with crisp 1.5px editorial masthead hairline rules (#1c1917) via api.mountBackdrop(svg, { fill: "#f4eee2", frameStroke: "rgba(28,25,23,0.34)", pattern: "newsprint_rules" }).
- Editorial Print Craft: High-contrast editorial serif headlines (Georgia, 'Times New Roman', serif) paired with crisp grotesk metadata & bold tabular numbers, yellow highlighter marker bars (#facc15) behind uppercase kickers ("FIELD BRIEF · H100 AUDIT"), warm paper cutout frames (#efe7d6 with 1.5px #1c1917 hairline borders), and real captured screenshots when assets exist.
- Semantic Color Roles:
  * Print Ink & Verdict Stamp = charcoal print black (#1c1917)
  * Highlight Kicker = editorial highlighter yellow (#facc15)
  * Shocking Deficit / Cost = deep print crimson (#b91c1c)
  * Verified Improvement / Resolution = deep editorial teal (#0f766e)
  * Secondary Caption Ink = warm stone (#57534e)
- Typography & Tone Congruence: Stark journalistic contrast ("Half the GPU, spent on nothing.") + crisp dark print audit gauge (api.casualGauge with style: "audit_scale", dark: false) — holds attention powerfully with ZERO forced slang!`,
  },
};

export const PRECISION_THEME_IDS = Object.values(IMPULSE_THEMES)
  .filter((t) => t.family === "precision")
  .map((t) => t.id);

export const CASUAL_THEME_IDS = Object.values(IMPULSE_THEMES)
  .filter((t) => t.family === "casual")
  .map((t) => t.id);

export const ALL_THEME_IDS = Object.keys(IMPULSE_THEMES);

const THEME_ALIASES = {
  "pop-zine": "pop_zine_brutalist",
  popzine: "pop_zine_brutalist",
  pop_zine: "pop_zine_brutalist",
  brutalist: "pop_zine_brutalist",
  zine: "pop_zine_brutalist",
  arcade: "arcade_hud",
  "arcade-hud": "arcade_hud",
  retro: "arcade_hud",
  pixel: "arcade_hud",
  sketch: "sketch_doodle",
  doodle: "sketch_doodle",
  "sketch-doodle": "sketch_doodle",
  napkin: "sketch_doodle",
  whiteboard: "sketch_doodle",
  collage: "editorial_collage",
  "editorial-collage": "editorial_collage",
  magazine: "editorial_collage",
  newsprint: "editorial_collage",
  cutaway: "architectural_cutaway",
  "light-table": "optical_light_table",
  lighttable: "optical_light_table",
  "field-manual": "illustrated_field_manual",
  transit: "kinetic_transit_atlas",
  workbench: "annotated_workbench",
};

export function normalizeThemeId(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (IMPULSE_THEMES[s]) return s;
  const underscored = s.replace(/-/g, "_");
  if (IMPULSE_THEMES[underscored]) return underscored;
  return THEME_ALIASES[s] || THEME_ALIASES[underscored] || null;
}

export function getThemeSpec(themeId) {
  const id = normalizeThemeId(themeId);
  return (id && IMPULSE_THEMES[id]) || IMPULSE_THEMES.architectural_cutaway;
}

export function getThemesForVibe(vibe = "editorial") {
  const v = String(vibe || "editorial").toLowerCase();
  if (v === "punchy" || v === "doomscroll" || v === "brainrot") {
    return CASUAL_THEME_IDS.map((id) => IMPULSE_THEMES[id]);
  }
  return [...PRECISION_THEME_IDS, "editorial_collage"].map((id) => IMPULSE_THEMES[id]);
}
