/**
 * impulse/src/story-craft.mjs — Impulse Storytelling, High-Detail, Anti-Slop
 * & Theme-to-Tone Congruence Engine (Apache-2.0)
 *
 * Clean-room narrative arcs, theme-locked Two-Pass Writers' Room prompts
 * (Story Architect -> Cinematographer), deterministic Anti-Slop & Style-Tone Congruence
 * auditors, and cohesive world-matched voice/pause pacing.
 */
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS } from "./motion-kit.mjs";
import {
  IMPULSE_THEMES,
  PRECISION_THEME_IDS,
  CASUAL_THEME_IDS,
  ALL_THEME_IDS,
  normalizeThemeId,
  getThemeSpec,
} from "./themes.mjs";

export const NARRATIVE_ARCS = {
  paradox_reveal: {
    id: "paradox_reveal",
    name: "Paradox -> Mechanism -> Proof -> Verdict",
    bestFor: "Surprising technical discoveries, counter-intuitive bottlenecks, research breakthroughs",
    roles: ["Cold-Open Paradox Hook", "Core Mechanism Anatomy", "Quantitative Proof & Dynamics", "Sharp Payoff Verdict"],
  },
  failure_rootcause_fix: {
    id: "failure_rootcause_fix",
    name: "Failure -> Root Cause -> Surgical Fix -> Payoff",
    bestFor: "Incident postmortems, debugging audits, performance regressions, architectural migrations",
    roles: ["Incident Stakes Hook", "Latency / Failure Anatomy", "Exact Fix & Mechanism", "Verified Before/After Payoff"],
  },
  myth_vs_reality: {
    id: "myth_vs_reality",
    name: "Common Myth -> Hidden Cost -> Real Architecture -> Rule",
    bestFor: "Pricing/unit economics, policy/legal tradeoffs, misconception busting, strategy shifts",
    roles: ["Misconception Hook", "Hidden Cost / Flow Reality", "Underlying Mechanism", "Actionable Decision Rule"],
  },
  bottleneck_unlock: {
    id: "bottleneck_unlock",
    name: "Single Bottleneck -> Impact Breakdown -> Fix Path",
    bestFor: "Executive project checks, operational status briefs, release blockers",
    roles: ["Bottleneck Hook", "Quantitative Impact Flow", "Execution Path & Unlock"],
  },
  system_anatomy: {
    id: "system_anatomy",
    name: "Human Stakes -> Layered Anatomy -> Live Dynamics -> Outcome",
    bestFor: "Deep system explainers, product/hardware tours, multi-layer architecture briefs",
    roles: ["Concrete Stakes Hook", "Exploded System Anatomy", "Live Flow & Edge Cases", "Measured Real-World Outcome"],
  },
};

export const AI_SLOP_PHRASES = [
  "seamlessly",
  "seamless",
  "delve",
  "delving",
  "unlock the power",
  "unlocking the power",
  "leverage",
  "leveraging",
  "robust",
  "paradigm",
  "cutting-edge",
  "cutting edge",
  "game-changer",
  "game changer",
  "revolutionize",
  "revolutionizing",
  "elevate",
  "elevating",
  "streamline",
  "streamlining",
  "comprehensive",
  "tapestry",
  "embark",
  "supercharge",
  "unleash",
  "empower",
  "empowering",
  "next-level",
  "holistic",
  "synergy",
  "in today's fast-paced",
  "in this video",
  "welcome back",
  "let's dive in",
  "let's explore",
  "today we'll explore",
  "at the end of the day",
];

/**
 * Casual internet slang terms that clash violently with precision/scientific or
 * investigative-print themes. Allowed ONLY inside expressly casual visual worlds
 * where the art direction, typography, gauge, and SFX share that same playful world.
 */
export const PRECISION_BANNED_SLANG = [
  "cooked",
  "waste-o-meter",
  "vibe check",
  "brainrot",
  "brain-rot",
  "no cap",
  "bruh",
  "delulu",
  "rizz",
  "sigma",
  "lowkey",
  "fr fr",
  "sweating",
];

const GENERIC_PLACEHOLDER_PATTERNS = [
  /\blorem ipsum\b/i,
  /\bplaceholder\b/i,
  /\bsample item\b/i,
  /\bbetter results\b/i,
  /\bfast engine\b/i,
  /\bmagic box\b/i,
];

const LAYOUT_META_PATTERNS = [
  /\brotates?\s+ribbons?\b/i,
  /\bmobile\s+9\s*:\s*16\b/i,
  /\bdesktop\s+16\s*:\s*9\b/i,
  /\btablet\s+4\s*:\s*3\b/i,
  /\bboxed\s+svg\b/i,
  /\bcard\s+grids?\b/i,
  /\bhorizontal\s+mobile\s+cropping\b/i,
  /\bslot\s+[012]\b/i,
];

export const IMPULSE_VIBES = {
  editorial: {
    id: "editorial",
    name: "Editorial Documentary",
    maxHookWords: 20,
    captionMaxWords: 6,
    captionStyle: "pill",
    defaultPauseSec: 0.42,
    useCasualGauge: false,
    description: "Calm, incisive documentary filmmaking for formal executive & technical reports.",
  },
  punchy: {
    id: "punchy",
    name: "Punchy Shorts Edutainment",
    maxHookWords: 14,
    captionMaxWords: 6,
    captionStyle: "kinetic",
    defaultPauseSec: 0.28,
    useCasualGauge: true,
    description: "High-energy YouTube Shorts cadence: <3s loss-aversion hook, readable phrase-level kinetic captions with power-word highlights, steady theme-matched gauge, and congruent Shorts SFX while keeping 100% real technical depth.",
  },
  doomscroll: {
    id: "doomscroll",
    name: "Doomscroll Hyper-Retention",
    maxHookWords: 12,
    captionMaxWords: 6,
    captionStyle: "kinetic",
    defaultPauseSec: 0.20,
    useCasualGauge: true,
    description: "Scroll-stopping YouTube Shorts hook engine: 400ms visual hook, readable phrase-level highlighted captions, steady theme-matched reaction gauge, stamp slams, Zeigarnik progress bar, and congruent SFX — teaching real high-detail truth underneath.",
  },
};

export function normalizeVibe(raw = "editorial") {
  const s = String(raw || "editorial").trim().toLowerCase();
  if (s === "brainrot" || s === "brain-rot" || s === "hyper" || s === "shorts") return "doomscroll";
  return IMPULSE_VIBES[s] ? s : "editorial";
}

export const VOICE_STYLE_INSTRUCTIONS = {
  documentary:
    "Thoughtful, incisive documentary filmmaker explaining a fascinating mechanism to a sharp colleague. Conversational rhythm, crisp articulation on numbers and technical terms, subtle vocal contrast between tension and resolution, brief natural breaths between ideas. Never sound like a commercial announcer or robotic presenter.",
  hook:
    "Crisp, intriguing documentary cold-open delivery — lean forward slightly with genuine curiosity and quiet urgency, pausing briefly after the opening tension.",
  mechanism:
    "Lucid, unhurried documentary explanation — clear, grounded, emphasizing exact numbers, contrasts, and causal links with natural human inflection.",
  verdict:
    "Composed, resonant closing cadence — measured pace, crisp finality on the decisive metric and takeaway.",
  punchy:
    "Energetic, witty short-form tech educator speaking like a brilliant friend who just discovered something wild (~162 WPM). Snappy rhythm, expressive contrast on shocking numbers, crisp enunciation, zero corporate stiffness.",
  doomscroll:
    "High-energy, ultra-conversational YouTube Shorts storyteller (~170 WPM) stopping someone mid-scroll. Punchy, slightly incredulous on the problem, crisp clear cadence on the mechanics, genuinely hyped and decisive on the fix—like a sharp, funny engineer talking fast over coffee. Never sound like a dry lecture or radio ad.",
  pop_zine:
    "Blunt, punchy, witty short-form storyteller (~165 WPM) with bold emphasis on surprising numbers, sharp comedic contrast, and crisp diction—high-energy Pop-Zine poster voice without sounding frantic or gimmicky.",
  arcade_hud:
    "Energetic, game-literate systems explainer (~162 WPM) narrating hardware bottlenecks like an epic boss fight and loadout upgrade—crisp, smart, punchy on multipliers and stats, zero stiff corporate cadence.",
  sketch_doodle:
    "Warm, sharp friend sketching an idea on a notebook over coffee (~158 WPM)—genuinely curious, approachable, crystal-clear everyday phrasing with natural smiles in the voice when the mechanism clicks.",
  editorial_collage:
    "Sharp, dry investigative magazine journalist (~156 WPM)—commands attention through stark numerical contrasts, calm authority, and crisp journalistic intrigue with zero forced slang.",
};

function splitSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function wordCount(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

function isVideoLayoutTopic(topicSpec = {}) {
  const hay = `${topicSpec.title || ""} ${topicSpec.domain || ""} ${topicSpec.sourceLabel || ""}`.toLowerCase();
  return /\b(impulse|video engine|multi-ratio|aspect ratio|svg|responsive layout|short-form)\b/.test(hay);
}

function findPrecisionSlangHits(text) {
  const lower = String(text || "").toLowerCase();
  const hits = [];
  for (const term of PRECISION_BANNED_SLANG) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(lower)) hits.push(term);
  }
  return hits;
}

/**
 * Deterministic Theme-to-Tone Congruence Enforcer.
 * Guarantees that precision / investigative-print themes NEVER emit TikTok slang in
 * gauges or stamp callouts, and locks every gauge spec to the active theme's native style.
 */
export function enforceThemeToneCongruence(blueprint, chosenTheme) {
  const theme = chosenTheme && chosenTheme.toneLock ? chosenTheme : getThemeSpec(chosenTheme?.id || blueprint?.chosenThemeId);
  const tl = theme.toneLock;
  const vSpec = IMPULSE_VIBES[normalizeVibe(blueprint?.vibe || "editorial")];

  if (blueprint.casualGaugeSpec || vSpec.useCasualGauge) {
    const raw = blueprint.casualGaugeSpec || {};
    let label = String(raw.label || tl.exampleGaugeLabel).trim();
    let states = Array.isArray(raw.states) && raw.states.length >= 2
      ? raw.states.map((s) => String(s || "").trim()).filter(Boolean)
      : [...tl.exampleGaugeStates];

    if (tl.bannedSlang) {
      if (findPrecisionSlangHits(label).length > 0) label = tl.exampleGaugeLabel;
      if (states.some((st) => findPrecisionSlangHits(st).length > 0)) {
        states = [...tl.exampleGaugeStates];
      }
    }

    blueprint.casualGaugeSpec = {
      label,
      states: states.slice(0, 3),
      style: tl.gaugeStyle,
      dark: tl.dark,
    };
  }

  if (Array.isArray(blueprint.scenes)) {
    blueprint.scenes.forEach((sc, idx) => {
      if (tl.bannedSlang && sc.stampCallout && findPrecisionSlangHits(sc.stampCallout).length > 0) {
        sc.stampCallout = tl.exampleStamps[Math.min(idx, tl.exampleStamps.length - 1)] || "VERIFIED";
      }
      if (sc.gaugeArc && tl.bannedSlang && sc.gaugeArc.valueText && findPrecisionSlangHits(sc.gaugeArc.valueText).length > 0) {
        sc.gaugeArc.valueText = tl.exampleGaugeStates[sc.gaugeArc.to01 >= 0.68 ? 2 : sc.gaugeArc.to01 >= 0.34 ? 1 : 0] || "";
      }
    });
  }

  return blueprint;
}

/**
 * Deterministic $0 Anti-Slop, High-Detail & Theme-Tone Congruence Script Auditor.
 * Checks cliché hygiene, cold-open hook quality, rhythm burstiness,
 * show-don't-tell discipline, concrete factual detail density, and theme-tone congruence.
 */
export function auditScriptAntiSlop(storyDraft, topicSpec = {}, { vibe = "editorial", themeId = null } = {}) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const resolvedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId || storyDraft?.recommendedThemeId || storyDraft?.chosenThemeId);
  const activeTheme = resolvedThemeId ? IMPULSE_THEMES[resolvedThemeId] : null;
  const scenes = Array.isArray(storyDraft?.scenes) ? storyDraft.scenes : [];
  const issues = [];
  const allText = scenes.map((s) => s.narration || "").join(" ");
  const lowerAll = allText.toLowerCase();

  // 1. Banned AI-slop clichés
  const foundCliches = [];
  for (const phrase of AI_SLOP_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(lowerAll)) foundCliches.push(phrase);
  }
  if (foundCliches.length > 0) {
    issues.push(`AI-slop clichés detected (${foundCliches.join(", ")}): replace with plain, concrete, domain-specific language.`);
  }

  // 2. Weak / robotic cold-open hook on Scene 1 Sentence 1
  const s1Sentences = splitSentences(scenes[0]?.narration || "");
  const hookSentence = s1Sentences[0] || "";
  const hookWords = wordCount(hookSentence);
  if (/^(in this|today we|welcome|this video|here is an overview|let'?s (explore|look at|dive))/i.test(hookSentence)) {
    issues.push(`Robotic intro on Scene 1 ("${hookSentence.slice(0, 60)}"): start with a concrete tension, paradox, cost, or surprise hook instead.`);
  }
  const hookLimit = vSpec.id === "doomscroll" ? 16 : vSpec.id === "punchy" ? 18 : 24;
  if (hookWords > hookLimit) {
    issues.push(`Cold-open hook is too long (${hookWords} words for "${vSpec.id}" vibe): tighten Sentence 1 to <= ${vSpec.maxHookWords} words so it stops the scroll within 2-3 seconds.`);
  }

  // 3. Layout meta-narration (unless the topic itself is about Impulse / video layouts)
  if (!isVideoLayoutTopic(topicSpec)) {
    const metaHits = LAYOUT_META_PATTERNS.filter((re) => re.test(allText)).map((re) => re.source);
    if (metaHits.length > 0) {
      issues.push("Meta-narration detected: do not describe screen layouts, aspect ratios, or UI mechanics aloud — narrate the domain story while the visual shows it.");
    }
  }

  // 4. Rhythm burstiness (avoid monotone uniform sentence lengths)
  const allSentences = scenes.flatMap((s) => splitSentences(s.narration || ""));
  const lens = allSentences.map(wordCount).filter((n) => n > 0);
  const meanLen = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : 0;
  const variance = lens.length > 1 ? lens.reduce((a, n) => a + (n - meanLen) ** 2, 0) / lens.length : 0;
  const stdDev = Math.sqrt(variance);
  if (lens.length >= 5 && stdDev < 2.1) {
    issues.push(`Monotone sentence rhythm (stddev=${stdDev.toFixed(1)} words): mix crisp 5-9 word punches with detailed 15-22 word causal explanations.`);
  }

  // 5. Concrete Detail Density (domain-general quantitative units across sciences, finance, property, crafts, music & tech)
  const numericMatches = allText.match(/\b\d+(?:[.,:/-]\d+)*(?:\s*(?:%|ms|s|sec|seconds|days?|months?|years?|x|times|gb|mb|kb|tb|k|m|b|tokens?|layers?|blocks?|bytes?|hz|khz|fps|bpm|db|usd|dollars?|nm|µm|um|mm|cm|in|inch(?:es)?|ft|sqft|bp|kbp|nt|kda|mol|kcal|ph|sts|stitches?|rows?|ply|keys?|notes?|measures?))?\b/gi) || [];
  const distinctNumbers = new Set(numericMatches.map((m) => m.toLowerCase().trim())).size;
  const totalMustShow = scenes.reduce((a, s) => a + (Array.isArray(s.mustShowExact) ? s.mustShowExact.length : 0), 0);
  const factCount = Array.isArray(topicSpec.facts) ? topicSpec.facts.length : 0;
  const minNumbers = Math.min(3, Math.max(1, factCount));
  if (distinctNumbers < minNumbers && factCount > 0) {
    issues.push(`Low concrete detail density (${distinctNumbers} numeric/quantitative anchors): weave exact measurements, thresholds, and mechanisms from Verified Facts directly into the script.`);
  }
  if (totalMustShow < Math.max(4, scenes.length * 2)) {
    issues.push(`Under-specified visual detail anchors (${totalMustShow} total mustShowExact items): include 3-5 concrete numbers, component names, or technical terms per scene so every frame carries substantive detail.`);
  }

  // 6. Scene word-count balance (avoid empty 5-word stubs or bloated 95-word walls)
  const sceneWordCounts = scenes.map((s) => wordCount(s.narration || ""));
  for (let i = 0; i < sceneWordCounts.length; i++) {
    if (sceneWordCounts[i] < 14) issues.push(`Scene ${i + 1} is too thin (${sceneWordCounts[i]} words): add concrete detail.`);
    if (sceneWordCounts[i] > 76) issues.push(`Scene ${i + 1} is overloaded (${sceneWordCounts[i]} words): tighten or split details cleanly across scenes.`);
  }

  // 7. Theme-to-Tone Congruence Guard (ban meme slang on precision/print themes!)
  let foundMismatchedSlang = [];
  if (activeTheme?.toneLock?.bannedSlang) {
    const surfaceCopy = [
      allText,
      storyDraft?.casualGaugeSpec?.label || "",
      ...(storyDraft?.casualGaugeSpec?.states || []),
      ...scenes.map((s) => s.stampCallout || ""),
    ].join(" ");
    foundMismatchedSlang = findPrecisionSlangHits(surfaceCopy);
    if (foundMismatchedSlang.length > 0) {
      issues.push(
        `Style-tone mismatch for "${activeTheme.name}": found casual slang (${foundMismatchedSlang.join(", ")}) on a ${activeTheme.toneLock.lexiconStyle} visual world. Use domain-congruent readouts like "${activeTheme.toneLock.exampleGaugeLabel}" (${activeTheme.toneLock.exampleGaugeStates.join(" / ")}) instead.`
      );
    }
  }

  const score = Math.max(0, 100 - issues.length * 16);
  return {
    passed: issues.length === 0,
    score,
    issues,
    stats: {
      sceneCount: scenes.length,
      totalWords: sceneWordCounts.reduce((a, b) => a + b, 0),
      sceneWordCounts,
      hookWords,
      sentenceStdDev: Number(stdDev.toFixed(2)),
      distinctNumbers,
      totalMustShow,
      foundCliches,
      foundMismatchedSlang,
      themeId: resolvedThemeId || null,
    },
  };
}

function hexSaturation(hex) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (full.length !== 6) return 0;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

/**
 * Deterministic $0 Visual Anti-Slop & Detail Craft Code Auditor.
 * Checks palette discipline (bans rainbow clutter), rejects vague placeholders,
 * and checks for schematic detail richness.
 */
export function auditVisualCraft(code) {
  const s = String(code || "");
  const warnings = [];

  // 1. Vibrant hue count (neutral papers/inks have saturation < 0.24)
  const hexes = [...new Set((s.match(/#[0-9a-fA-F]{3,6}\b/g) || []).map((x) => x.toLowerCase()))];
  const vibrant = hexes.filter((h) => hexSaturation(h) >= 0.28);
  if (vibrant.length > 7) {
    warnings.push(`Rainbow palette risk (${vibrant.length} vibrant hex colors: ${vibrant.slice(0, 8).join(", ")}): tighten to 1 primary accent, 1 secondary/alert accent, and neutral paper/ink tones.`);
  }

  // 2. Placeholder / generic fluff text inside visual code
  const fluffHits = GENERIC_PLACEHOLDER_PATTERNS.filter((re) => re.test(s)).map((re) => re.source);
  if (fluffHits.length > 0) {
    warnings.push(`Generic placeholder copy found in scene code (${fluffHits.join(", ")}): replace with authentic domain details.`);
  }

  // 3. Emoji spam check (allow crisp geometric markers, flag emoji clutter)
  const emojiMatches = s.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [];
  if (emojiMatches.length > 2) {
    warnings.push(`Emoji clutter detected (${emojiMatches.length} emojis): use crafted SVG geometry, hairline rules, or clean typography instead.`);
  }

  return {
    passed: warnings.length === 0,
    warnings,
    stats: { hexCount: hexes.length, vibrantCount: vibrant.length, emojiCount: emojiMatches.length },
  };
}

function formatThemeMenuForPrompt(ids) {
  return ids
    .map((id) => {
      const t = IMPULSE_THEMES[id];
      const tl = t.toneLock;
      return `- "${t.id}" (${t.name} | family=${t.family} | gauge=${tl.gaugeStyle} | sfx=${tl.sfxProfile}): ${t.tagline}. Voice: ${tl.voiceGuidance} Example gauge: "${tl.exampleGaugeLabel}" [${tl.exampleGaugeStates.join(" | ")}].`;
    })
    .join("\n");
}

export function buildStoryArchitectPrompt(topicSpec, { targetSceneCount = 4, availableAssets = [], vibe = "editorial", themeId = null } = {}) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId);
  const lockedTheme = lockedThemeId ? IMPULSE_THEMES[lockedThemeId] : null;
  const arcMenu = Object.values(NARRATIVE_ARCS)
    .map((a) => `- "${a.id}" (${a.name}): ${a.bestFor} | Scene roles: ${a.roles.join(" -> ")}`)
    .join("\n");

  const themeWorldBlock = lockedTheme
    ? `
LOCKED VISUAL WORLD & TONE CONGRUENCE ("${lockedTheme.id}" — ${lockedTheme.name}):
- Voice & Tone: ${lockedTheme.toneLock.voiceGuidance}
- Native Indicator Style: "${lockedTheme.toneLock.gaugeStyle}" (example label: "${lockedTheme.toneLock.exampleGaugeLabel}", example states: ${JSON.stringify(lockedTheme.toneLock.exampleGaugeStates)}, example stamps: ${JSON.stringify(lockedTheme.toneLock.exampleStamps)})
- HARD CONGRUENCE RULE: ${lockedTheme.toneLock.bannedSlang
      ? "ZERO meme/TikTok slang ('COOKED', 'WASTE-O-METER', 'VIBE CHECK', 'SWEATING', 'NO CAP')! Match this theme's crisp, authoritative visual world."
      : "Write gauge labels, stamps, and narration natively inside THIS visual world's exact vocabulary so words and visuals feel 100% unified!"}`
    : vSpec.useCasualGauge
      ? `
COHESIVE CASUAL VISUAL WORLDS (PICK ONE UPFRONT IN "recommendedThemeId" SO VISUAL MOOD & WORDS MATCH 100%!):
${formatThemeMenuForPrompt(CASUAL_THEME_IDS)}
- NEVER paste TikTok slang onto dark scientific dashboards! Pick the SINGLE BEST cohesive casual world above and write the narration, gauge label, gauge states, and stampCallouts natively inside THAT world's voice & metaphor.`
      : `
COHESIVE EDITORIAL & PRECISION VISUAL WORLDS (PICK ONE IN "recommendedThemeId"):
${formatThemeMenuForPrompt([...PRECISION_THEME_IDS, "editorial_collage"])}
- Keep tone crisp, incisive, and zero-slang to match the chosen visual world.`;

  const sampleGaugeLabel = lockedTheme ? lockedTheme.toneLock.exampleGaugeLabel : "COMPUTE HP";
  const sampleGaugeStates = lockedTheme ? lockedTheme.toneLock.exampleGaugeStates : ["COMBO 4x", "DEBUFF", "HP CRITICAL"];
  const sampleStamp = lockedTheme ? (lockedTheme.toneLock.exampleStamps[0] || "80% WASTED") : "-70% DEBUFF";

  const vibeRules = vSpec.useCasualGauge
    ? `
SCROLL-STOPPING RETENTION & "${vSpec.id.toUpperCase()}" VIBE RULES (HOLISTIC STYLE-TONE CONGRUENCE):
- 400ms VISUAL SHOCK + LOSS-AVERSION COLD OPEN (<= ${vSpec.maxHookWords} words in Sentence 1!): Open directly mid-crisis with an impossible-to-scroll-past contrast, hidden cost, or sharp human observation.
- ZEIGARNIK OPEN LOOP: Open a sharp unresolved question in Scene 1 that ONLY closes in the final scene—and end the final sentence so it feels loopable/re-watchable!
- THEME-CONGRUENT LIVE INDICATOR ARC: Design ONE domain-grounded indicator carried across ALL scenes whose label, states, and stampCallouts NATIVELY match your chosen visual world (e.g., "${sampleGaugeLabel}" with 3 states ${JSON.stringify(sampleGaugeStates)}). Specify each scene's \`gaugeArc: { from01, to01, valueText }\` (starting high/stressed 0.78->0.94 during the crisis, fighting downward during the mechanism, and resolving low/healthy 0.08 on the payoff!) PLUS a crisp 1-3 word congruent \`stampCallout\` (e.g. "${sampleStamp}").
- ZERO DUMBING DOWN: Keep EVERY concrete real number, technical mechanism, layer count, address, or equation—compelling delivery makes deep technical truth *addictive*, never shallow!
- Tight editorial pauses (\`pauseAfterSec\`: 0.18..0.32 between scenes so momentum never stalls!).`
    : "";

  return `You are an Award-Winning Short-Form Story Architect (Pass 1A of Impulse's Writers' Room · Vibe = "${vSpec.id}" — ${vSpec.name}).
Your ONLY job right now is **extraordinary storytelling, narrative tension, style-tone congruence, human pacing, and deep factual detail** — do NOT mention layouts, SVGs, aspect ratios, or UI mechanics in narration!

TOPIC: ${topicSpec.title}
DOMAIN: ${topicSpec.domain || "Technical & Analytical Brief"}
SOURCE: ${topicSpec.sourceLabel || topicSpec.title}
${topicSpec.learnerContext ? `AUDIENCE & GOAL: ${topicSpec.learnerContext}\n` : ""}${availableAssets.length ? `REAL CAPTURED MEDIA ASSETS AVAILABLE TO SHOW: ${availableAssets.join(", ")}\n` : ""}
VERIFIED FACTS & CONCRETE DETAILS (weave ALL key numbers, mechanisms, comparisons, and named components into the story — do NOT oversimplify into vague slogans!):
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}

NARRATIVE ARC MENU (pick the ONE best fit):
${arcMenu}
${themeWorldBlock}
${vibeRules}

FILMMAKING, HIGH-DETAIL & ANTI-SLOP STORYTELLING RULES:
1. COLD-OPEN HOOK (Scene 1, Sentence 1): Open IMMEDIATELY with a sharp paradox, costly failure, surprising number, or concrete question in <= ${vSpec.maxHookWords} words. NEVER start with "In this video", "Today we'll explore", "Welcome", or a bland feature-list announcement!
2. VARIABLE HUMAN PACING (NEVER 3 IDENTICAL ROBOTIC BLOCKS!):
   - Design ${targetSceneCount} purposeful scenes with CONTRASTING rhythm:
     * Opening Hook scene: crisp & punchy (2-3 beats, ~20-30 words) — hooks curiosity and states the exact stakes!
     * Middle Mechanism / Deep-Dive scene(s): RICH, substantive, detailed (3-4 beats, ~40-58 words) — explains HOW and WHY with exact numbers, named components, real trade-offs, and intermediate causal steps!
     * Closing Proof / Verdict scene: decisive, concrete payoff (2-3 beats, ~22-36 words) — lands the measured delta and takeaway!
3. SHORT-LONG-SHORT SPOKEN RHYTHM: Vary sentence length naturally! Pair crisp 4-8 word punches with lucid 14-20 word explanations of the exact mechanism.
4. HIGH CONCRETE DETAIL, ZERO AI SLOP:
   - FORBIDDEN CLICHÉS: NEVER use ${AI_SLOP_PHRASES.slice(0, 18).map((p) => `"${p}"`).join(", ")}.
   - SHOW-DON'T-TELL: Never narrate visual layout mechanics unless the topic itself is literally about layouts. Narrate the real-world cause, mechanism, numbers, and consequences!
   - DUAL-CODING RICHNESS: For every scene, list 3-6 exact verbatim metrics, component names, equations, code identifiers, or micro-facts in "mustShowExact", PLUS 3-5 concrete "visualDetails" describing the rich domain-authentic details the audience should SEE on screen (axis scales, exact values, internal sub-layers, memory blocks, traces, annotations — zero generic fluff!).
   - Assign "voiceTone" ("hook" | "mechanism" | "verdict") and "pauseAfterSec" (${vSpec.useCasualGauge ? "0.18..0.34" : "0.22..0.55"}).

Return STRICT JSON ONLY (no markdown fences):
{
  "recommendedThemeId": "${lockedTheme ? lockedTheme.id : (vSpec.useCasualGauge ? CASUAL_THEME_IDS.join("|") : [...PRECISION_THEME_IDS, "editorial_collage"].join("|"))}",
  "narrativeArcId": "paradox_reveal|failure_rootcause_fix|myth_vs_reality|bottleneck_unlock|system_anatomy",
  "hookStrategy": "1 sentence explaining the tension/curiosity gap.",
  "recurringMotif": "1 concrete physical/visual thread that evolves across ALL scenes so cuts feel like one continuous film.",${vSpec.useCasualGauge ? `
  "casualGaugeSpec": {
    "label": "${sampleGaugeLabel}",
    "states": ${JSON.stringify(sampleGaugeStates)}
  },` : ""}
  "scenes": [
    {
      "id": "s1",
      "narrativeRole": "Cold-Open Hook|Mechanism Deep-Dive|Quantitative Proof|Decisive Verdict",
      "shortLabel": "1 · Crisp Title",
      "voiceTone": "hook|mechanism|verdict",
      "pauseAfterSec": ${vSpec.defaultPauseSec},${vSpec.useCasualGauge ? `
      "gaugeArc": { "from01": 0.78, "to01": 0.94, "valueText": "80% FULL" },
      "stampCallout": "${sampleStamp}",` : ""}
      "narration": "Sentence 1. Sentence 2. Sentence 3.",
      "mustShowExact": ["Exact Metric 1", "Named Mechanism", "Exact Threshold"],
      "visualDetails": [
        "Concrete schematic/data detail 1 to depict visibly (exact numbers/units/sub-components)",
        "Concrete detail 2 (real before/after comparison, axis ticks, micro-labels)",
        "Concrete detail 3 (how the recurringMotif transforms in place during this scene)"
      ],
      "beats": [
        { "sentence": "Exact sentence 1.", "anchorWord": "salientWord", "storyBeat": "What the viewer discovers on this beat" }
      ]
    }
  ]
}`;
}

export function buildCinematographerPrompt(storyPlan, topicSpec, { availableAssets = [], mode = "auto", vibe = "editorial", themeId = null } = {}) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId || storyPlan?.recommendedThemeId);
  const lockedTheme = lockedThemeId ? IMPULSE_THEMES[lockedThemeId] : null;

  const precisionMenu = formatThemeMenuForPrompt(PRECISION_THEME_IDS);
  const casualMenu = formatThemeMenuForPrompt(CASUAL_THEME_IDS);

  const nativeMenu = NATIVE_FORMAT_IDS
    .map((id) => {
      const l = IMPULSE_LAYOUTS[id];
      return `- "${l.id}" (${l.name} | ${l.modality}): ${l.bestFor}${l.reflowNote ? ` | Reflow: ${l.reflowNote}` : ""}`;
    })
    .join("\n");

  const photoAssets = availableAssets.filter((k) => /^photo_/i.test(k));
  const preferredLayoutsHint =
    mode === "open-world"
      ? `Use layout="open-world" for ALL ${storyPlan.scenes.length} scenes.`
      : Array.isArray(topicSpec.preferredLayouts) && topicSpec.preferredLayouts.length >= storyPlan.scenes.length
        ? `Use these EXACT scene layouts in order: ${storyPlan.scenes.map((s, idx) => `${s.id}="${topicSpec.preferredLayouts[idx]}"`).join(", ")}.`
        : `Assign the SINGLE BEST native multi-ratio format from the 11 formats to each scene so the visual form authentically expresses that scene's mechanism and detail depth! Vary across at least ${Math.min(3, storyPlan.scenes.length)} distinct formats, favor high-craft non-boxed hybrid formats ("editorial-poster", "sankey-flow", "depth-cutaway", "canvas-sim", "incident-diff", "spatial-atlas", "clause-redline", "media-spotlight"), and NEVER repeat a 3-box grid back-to-back!${photoAssets.length ? ` Real photographic examples are available (${photoAssets.join(", ")}): choose HYBRID formats ("editorial-poster", "clause-redline", "canvas-sim", "media-spotlight") so scenes showcase real photos via api.photoCard(...) instead of text-only cards!` : availableAssets.length ? ` Real assets available (${availableAssets.join(", ")}): use "media-spotlight" or hybrid formats where appropriate.` : ""}`;

  const gaugeStyleHint = lockedTheme ? lockedTheme.toneLock.gaugeStyle : (vSpec.useCasualGauge ? "sticker|arcade_hp|doodle|audit_scale" : "telemetry");

  const vibeCineRules = vSpec.useCasualGauge
    ? `
4. "${vSpec.id.toUpperCase()}" THEME-CONGRUENT RETENTION & PATTERN-INTERRUPT CHOREOGRAPHY:
   - FRAME-ZERO MOTION (0.0s–0.4s): Never open on a quiet blank screen! Have the rock-steady theme-matched gauge (\`api.casualGauge\` with \`style: "${gaugeStyleHint}"\`) + primary visual ALREADY live and animated by t=0.25s!
   - 2-SECOND PATTERN INTERRUPTS: Plan a crisp visual hit every 2–3 seconds across each scene using \`api.microPunch\` (brief damped scale impact on shocking metrics — NEVER perpetual shaking!), \`api.stampSlam\` (theme-matched stamp like "${storyPlan.scenes?.[0]?.stampCallout || "80% WASTED"}" in dedicated clean whitespace — NEVER straddling borders!), and \`api.liveTicker\` (continuous ticking real metric counter).
   - DEDICATED GAUGE DOCK (0 OVERLAPS ON 16:9, 4:3, AND 9:16!): Specify an exact, collision-free screen zone for \`api.casualGauge\` in every scene (Desktop top-right \`x: 700, y: 18, w: 236, h: 52\`; Tablet top-right \`x: 520, y: 16, w: 224, h: 52\`; Mobile top full-width strip \`x: 24, y: 20, w: 492, h: 52\` ABOVE the headline so it NEVER overlaps any text or chart!).`
    : "";

  return `You are a Principal Film Cinematographer & Visual Art Director (Pass 1B of Impulse's Writers' Room · Vibe = "${vSpec.id}").
The Story Architect has locked a high-detail, zero-slop narrative script. Do NOT alter the spoken narration words! Your job is to direct the visual cinematography, format selection, color discipline, match-cut continuity, and rich 3-layer visual staging across Desktop 16:9, Tablet 4:3, and Mobile 9:16.

LOCKED STORY PLAN:
${JSON.stringify(storyPlan, null, 2)}

CURATED 9-THEME LIBRARY (${lockedTheme ? `LOCKED TO "${lockedTheme.id}" (${lockedTheme.name}) — keep chosenThemeId="${lockedTheme.id}"!` : vSpec.useCasualGauge ? "pick the SINGLE BEST cohesive casual world below so art, gauge, SFX, and voice stay 100% aligned" : "pick the SINGLE BEST fit"}):
Precision Material Worlds (zero meme slang; crisp domain telemetry):
${precisionMenu}

Cohesive Casual & Scroll-Stopping Worlds (native casual gauge metaphors & congruent SFX):
${casualMenu}

11 NATIVE MULTI-RATIO FORMATS (ZERO HORIZONTAL MOBILE CROPPING):
${nativeMenu}
${preferredLayoutsHint}

CINEMATOGRAPHY & HIGH-DETAIL VISUAL DIRECTING RULES:
1. THREE-LAYER VISUAL DETAIL ARCHITECTURE (RICH, NEVER SPARSE, NEVER CLUTTERED):
   - Ground Layer (15-28% contrast): domain-authentic schematic craft — blueprint grid ticks, ruled notebook lines, CRT grid lines, editorial newsprint rules, scale bars, timeline indices.
   - Evidence / Detail Layer (75-90% contrast): EVERY concrete number, unit, sub-component, code/trace line, block address, or intermediate causal link from "visualDetails" & "mustShowExact" — rendered with crisp visual hierarchy and generous padding!
   - Hero Focal Layer (100% contrast): ONE unmistakable primary visual transformation per beat.
2. HOLISTIC STYLE-TONE CONGRUENCE & COLOR DISCIPLINE:
   - Lock the exact paper/backdrop, ink, typography, accent palette, and gauge style ("${gaugeStyleHint}") of the chosen visual world across EVERY scene (no rainbow palettes, no emoji spam, no generic card-soup, and ZERO mood mismatch!).
3. MATCH-CUT CONTINUITY:
   - Specify how "${storyPlan.recurringMotif}" visually enters, transforms in place across beats, and bridges cleanly into the next scene!${vibeCineRules}

Return STRICT JSON ONLY (no markdown fences):
{
  "chosenThemeId": "${lockedTheme ? lockedTheme.id : ALL_THEME_IDS.join("|")}",
  "themeRationale": "1-2 sentences.",
  "visualIdentity": {
    "headerStyle": "e.g. Heavy Pop-Zine yellow title banner / CRT monospace stage kicker / Serif newsprint masthead",
    "chromeStyle": "e.g. 2.5px #141413 borders + 4px hard black offset shadow / 0px cyan CRT frames / round marker strokes",
    "accentPrimary": "${lockedTheme ? lockedTheme.toneLock.accentPrimary : "#0f766e"}",
    "accentSecondary": "${lockedTheme ? lockedTheme.toneLock.accentSecondary : "#d97706"}",
    "alertColor": "${lockedTheme ? lockedTheme.toneLock.alertColor : "#e11d48"}",
    "recurringMotif": "${String(storyPlan.recurringMotif || "").replace(/"/g, "'")}"
  },
  "sceneDirection": [
    {
      "id": "s1",
      "layout": "${NATIVE_FORMAT_IDS.join("|")}",
      "cameraIntent": "Exact visual staging, focal hierarchy, and in-place transformation plan.",
      "groundDetails": "Specific schematic background craft matching the chosen visual world.",
      "motifBridge": "How the recurring visual motif appears and carries into the next cut.",
      "beatChoreography": [
        { "beatIdx": 0, "slotIdx": 0, "motionVerb": "draw|morph|flow|zoom|explode|simulate|highlight|settle", "action": "Exact high-detail visual action synced to this beat." }
      ]
    }
  ]
}`;
}
