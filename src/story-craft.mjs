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

export const INTAKE_BUDGETS = Object.freeze({
  strict: Object.freeze({
    maxActiveWords: 20,
    maxActiveLabels: 8,
    maxMustShowPerScene: 2,
    maxTotalMustShow: 6,
    targetWordsMin: 95,
    targetWordsMax: 125,
    tailHoldSec: 1.3,
  }),
  balanced: Object.freeze({
    maxActiveWords: 28,
    maxActiveLabels: 11,
    maxMustShowPerScene: 2,
    maxTotalMustShow: 8,
    targetWordsMin: 105,
    targetWordsMax: 145,
    tailHoldSec: 1.1,
  }),
  off: null,
});

export function normalizeIntakeBudget(budget = "balanced") {
  if (budget === false || budget === null) return "off";
  const s = String(budget ?? "balanced").trim().toLowerCase();
  if (s === "off" || s === "none" || s === "false" || s === "disabled") return "off";
  if (s === "strict" || s === "tight" || s === "low") return "strict";
  if (s === "balanced" || s === "default" || s === "normal") return "balanced";
  return "balanced";
}

export const IMPULSE_VIBES = {
  editorial: {
    id: "editorial",
    name: "Editorial Documentary",
    maxHookWords: 20,
    captionMaxWords: 8,
    captionStyle: "pill",
    defaultPauseSec: 0.55,
    useCasualGauge: false,
    description: "Calm, incisive documentary filmmaking for formal executive & technical reports.",
  },
  punchy: {
    id: "punchy",
    name: "Punchy Shorts Edutainment",
    maxHookWords: 14,
    captionMaxWords: 8,
    captionStyle: "kinetic",
    defaultPauseSec: 0.45,
    useCasualGauge: true,
    description: "High-energy YouTube Shorts cadence: <3s loss-aversion hook, calm natural-clause kinetic captions with power-word highlights, selective climax gauge, and congruent Shorts SFX while keeping 100% real technical depth.",
  },
  doomscroll: {
    id: "doomscroll",
    name: "Doomscroll Hyper-Retention",
    maxHookWords: 12,
    captionMaxWords: 6,
    captionStyle: "kinetic",
    defaultPauseSec: 0.35,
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
    "Calm, authoritative documentary filmmaker (~130-145 WPM) explaining a fascinating mechanism to a sharp colleague. Unhurried conversational rhythm, crisp articulation on numbers and technical terms, subtle vocal contrast between tension and resolution, and deliberate half-second beats on key contrasts so listeners effortlessly absorb each insight. Never sound rushed, robotic, or like a commercial announcer.",
  hook:
    "Crisp, intriguing documentary cold-open delivery (~135-145 WPM) — lean forward slightly with genuine curiosity and quiet authority, pausing a full half-second after the opening tension so the hook lands cleanly.",
  mechanism:
    "Lucid, unhurried documentary explanation (~130-142 WPM) — calm, grounded, emphasizing exact numbers, contrasts, and causal links with deliberate half-second beats between steps so listeners actually absorb the mental model.",
  verdict:
    "Composed, resonant closing cadence (~130-140 WPM) — measured pace, deliberate breath before the decisive metric, crisp finality letting the takeaway settle.",
  punchy:
    "Energetic, witty short-form tech educator speaking like a brilliant friend (~140-155 WPM, never frantic). Expressive contrast on surprising numbers, crisp enunciation, and deliberate half-second beats on key contrasts so insights sink in cleanly with zero corporate stiffness.",
  doomscroll:
    "High-energy, conversational YouTube Shorts storyteller (~155-165 WPM) stopping someone mid-scroll. Punchy and slightly incredulous on the problem, clear and unhurried on the core mechanism, decisive on the fix with crisp half-second pauses on numbers so nothing blurs together.",
  pop_zine:
    "Blunt, punchy, witty short-form storyteller (~142-155 WPM) with bold emphasis on surprising numbers, sharp contrast, crisp diction, and deliberate half-second beats on punchlines — confident Pop-Zine poster voice without sounding frantic or rushed.",
  arcade_hud:
    "Engaging, game-literate systems explainer (~142-155 WPM) narrating hardware bottlenecks like a smart tactical upgrade — crisp, rhythmic, deliberate half-second beats on multipliers and stats, zero stiff corporate cadence.",
  sketch_doodle:
    "Warm, sharp friend sketching an idea on a notebook over coffee (~135-148 WPM) — genuinely curious, approachable, unhurried phrasing with natural breaths as each part of the mechanism clicks.",
  editorial_collage:
    "Calm, sharp investigative magazine journalist (~132-145 WPM) — commands attention through stark numerical contrasts, deliberate half-second beats on key evidence, and crisp journalistic authority with zero forced slang.",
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
export function auditScriptAntiSlop(
  storyDraft,
  topicSpec = {},
  { vibe = "editorial", themeId = null, intakeBudget = "balanced" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const cap = INTAKE_BUDGETS[budgetKey];
  const resolvedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId || storyDraft?.recommendedThemeId || storyDraft?.chosenThemeId);
  const activeTheme = resolvedThemeId ? IMPULSE_THEMES[resolvedThemeId] : null;
  const scenes = Array.isArray(storyDraft?.scenes) ? storyDraft.scenes : [];
  const issues = [];
  const warnings = [];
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

  // 5. Concrete Detail Density & Cognitive Intake Budget
  const numericMatches = allText.match(/\b\d+(?:[.,:/-]\d+)*(?:\s*(?:%|ms|s|sec|seconds|days?|months?|years?|x|times|gb|mb|kb|tb|k|m|b|tokens?|layers?|blocks?|bytes?|hz|khz|fps|bpm|db|usd|dollars?|nm|µm|um|mm|cm|in|inch(?:es)?|ft|sqft|bp|kbp|nt|kda|mol|kcal|ph|sts|stitches?|rows?|ply|keys?|notes?|measures?))?\b/gi) || [];
  const distinctNumbers = new Set(numericMatches.map((m) => m.toLowerCase().trim())).size;
  const sceneMustShowCounts = scenes.map((s) => (Array.isArray(s.mustShowExact) ? s.mustShowExact.length : 0));
  const totalMustShow = sceneMustShowCounts.reduce((a, b) => a + b, 0);
  const maxSceneMustShow = sceneMustShowCounts.length ? Math.max(...sceneMustShowCounts) : 0;
  const factCount = Array.isArray(topicSpec.facts) ? topicSpec.facts.length : 0;
  const minNumbers = Math.min(3, Math.max(1, factCount));
  if (distinctNumbers < minNumbers && factCount > 0) {
    issues.push(`Low concrete detail density (${distinctNumbers} numeric/quantitative anchors): weave exact measurements, thresholds, and mechanisms from Verified Facts directly into the script.`);
  }
  const minTotalMustShow = cap ? Math.max(3, scenes.length) : Math.max(4, scenes.length * 2);
  if (totalMustShow < minTotalMustShow) {
    issues.push(
      cap
        ? `Under-specified visual detail anchors (${totalMustShow} total mustShowExact items): include 1-${cap.maxMustShowPerScene} concrete numbers, component names, or iconic anchors per scene so every frame carries substantive detail.`
        : `Under-specified visual detail anchors (${totalMustShow} total mustShowExact items): include 3-5 concrete numbers, component names, or technical terms per scene so every frame carries substantive detail.`
    );
  }

  // 6. Scene word-count balance & Cognitive Intake Triage Guard
  const sceneWordCounts = scenes.map((s) => wordCount(s.narration || ""));
  const totalWords = sceneWordCounts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < sceneWordCounts.length; i++) {
    if (sceneWordCounts[i] < 14) issues.push(`Scene ${i + 1} is too thin (${sceneWordCounts[i]} words): add concrete detail.`);
    if (sceneWordCounts[i] > 76) issues.push(`Scene ${i + 1} is overloaded (${sceneWordCounts[i]} words): tighten or split details cleanly across scenes.`);
  }

  if (cap) {
    const sceneMustShowIssueLimit = budgetKey === "strict" ? cap.maxMustShowPerScene : cap.maxMustShowPerScene + 1;
    const totalMustShowIssueLimit = budgetKey === "strict" ? cap.maxTotalMustShow : cap.maxTotalMustShow + 2;
    const totalWordsIssueLimit = budgetKey === "strict" ? cap.targetWordsMax + 20 : cap.targetWordsMax + 30;

    if (maxSceneMustShow > sceneMustShowIssueLimit) {
      issues.push(
        `Cognitive intake overload: a scene packs ${maxSceneMustShow} mustShowExact anchors (limit ${sceneMustShowIssueLimit} for "${budgetKey}" intake budget). Triage concepts down to 1 core mental model with 1-${cap.maxMustShowPerScene} iconic anchors per scene.`
      );
    } else if (maxSceneMustShow > cap.maxMustShowPerScene) {
      warnings.push(
        `Scene anchor density (${maxSceneMustShow} mustShowExact in one scene) exceeds ideal ${cap.maxMustShowPerScene}/scene for "${budgetKey}" intake budget — consider trimming secondary labels.`
      );
    }

    if (totalMustShow > totalMustShowIssueLimit) {
      issues.push(
        `Cognitive intake overload: ${totalMustShow} total mustShowExact anchors across the video (limit ${totalMustShowIssueLimit} for "${budgetKey}" intake budget). Triage concepts down to 1 core mental model with <= ${cap.maxTotalMustShow} total iconic anchors.`
      );
    } else if (totalMustShow > cap.maxTotalMustShow) {
      warnings.push(
        `Total mustShowExact anchors (${totalMustShow}) exceed ideal ${cap.maxTotalMustShow} for "${budgetKey}" intake budget.`
      );
    }

    if (totalWords > totalWordsIssueLimit) {
      issues.push(
        `Cognitive intake overload: script runs ${totalWords} spoken words (limit ${totalWordsIssueLimit} for "${budgetKey}" intake budget). Triage concepts down to 1 core mental model targeting ${cap.targetWordsMin}-${cap.targetWordsMax} spoken words at calm documentary pace.`
      );
    } else if (totalWords > cap.targetWordsMax) {
      warnings.push(
        `Spoken word count (${totalWords}) is slightly above the calm ${cap.targetWordsMin}-${cap.targetWordsMax} word window for "${budgetKey}" intake budget.`
      );
    }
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
    warnings,
    stats: {
      sceneCount: scenes.length,
      totalWords,
      sceneWordCounts,
      hookWords,
      sentenceStdDev: Number(stdDev.toFixed(2)),
      distinctNumbers,
      totalMustShow,
      maxSceneMustShow,
      intakeBudget: budgetKey,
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

export function buildStoryArchitectPrompt(
  topicSpec,
  { targetSceneCount = 3, availableAssets = [], vibe = "editorial", themeId = null, intakeBudget = "balanced" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const cap = INTAKE_BUDGETS[budgetKey];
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

  const pauseRange =
    vSpec.id === "doomscroll" ? "0.35..0.55" : vSpec.id === "punchy" ? "0.45..0.70" : "0.55..0.85";

  const intakeTriageBlock = cap
    ? `
EFFORTLESS 60-SECOND INTAKE & CONCEPT TRIAGE (INTAKE BUDGET = "${budgetKey.toUpperCase()}"):
- TEACH 1 CORE MENTAL MODEL (with at most 2 supporting contrasts) — NEVER try to cram every source fact into 60 seconds! Leave out secondary trivia so the ONE central insight clicks effortlessly on first watch.
- CAP \`mustShowExact\` TO 1-${cap.maxMustShowPerScene} ULTRA-SHORT ICONIC ANCHORS PER SCENE (<= 3-4 words each, max ${cap.maxTotalMustShow} across the whole video) instead of 3-6 facts per scene.
- CAP \`visualDetails\` TO 2-3 HIGH-SIGNAL CONCRETE DETAILS PER SCENE (focused visual evidence & geometry, NOT text clutter).
- TARGET ${cap.targetWordsMin}-${cap.targetWordsMax} SPOKEN WORDS TOTAL (~${Math.round(cap.targetWordsMin / 3)}-${Math.round(cap.targetWordsMax / 3)} words/scene for 3 scenes, ~${Math.round(cap.targetWordsMin / 4)}-${Math.round(cap.targetWordsMax / 4)} words/scene for 4 scenes) at a calm, unhurried documentary pace (130-145 WPM), targeting a 50-65s video with generous visual breathing room.
- DELIBERATE PAUSE CADENCE: set \`pauseAfterSec\` inside ${pauseRange}s between sentences/scenes so ideas land cleanly and viewers have time to absorb the visual.`
    : "";

  const vibeRules = vSpec.id === "doomscroll"
    ? `
SCROLL-STOPPING RETENTION & "DOOMSCROLL" VIBE RULES (HOLISTIC STYLE-TONE CONGRUENCE):
- 400ms VISUAL SHOCK + LOSS-AVERSION COLD OPEN (<= ${vSpec.maxHookWords} words in Sentence 1!): Open directly mid-crisis with an impossible-to-scroll-past contrast, hidden cost, or sharp human observation.
- ZEIGARNIK OPEN LOOP: Open a sharp unresolved question in Scene 1 that ONLY closes in the final scene—and end the final sentence so it feels loopable/re-watchable!
- THEME-CONGRUENT LIVE INDICATOR ARC: Design ONE domain-grounded indicator carried across scenes whose label, states, and stampCallouts NATIVELY match your chosen visual world (e.g., "${sampleGaugeLabel}" with 3 states ${JSON.stringify(sampleGaugeStates)}). Specify each scene's \`gaugeArc: { from01, to01, valueText }\` (starting high/stressed 0.78->0.94 during the crisis, resolving low/healthy 0.08 on the payoff!) PLUS a crisp 1-3 word congruent \`stampCallout\` (e.g. "${sampleStamp}").
- ZERO DUMBING DOWN: Keep real numbers and exact mechanisms—compelling delivery makes deep technical truth *addictive*, never shallow!
- Crisp breathing pauses (\`pauseAfterSec\`: 0.35..0.55 between scenes so momentum stays sharp without rushing comprehension!).`
    : vSpec.id === "punchy"
      ? `
SCROLL-STOPPING RETENTION & "PUNCHY" VIBE RULES (HOLISTIC STYLE-TONE CONGRUENCE):
- LOSS-AVERSION COLD OPEN (<= ${vSpec.maxHookWords} words in Sentence 1!): Open immediately on a crisp paradox, hidden cost, or sharp human observation.
- ZEIGARNIK OPEN LOOP: Open a clear unresolved question in Scene 1 that closes decisively in the final scene.
- SELECTIVE CLIMAX GAUGE (NOT PERMANENTLY DOCKED ON EVERY SCENE!): Define \`casualGaugeSpec\` matched natively to your chosen visual world (e.g., "${sampleGaugeLabel}" with 3 states ${JSON.stringify(sampleGaugeStates)}), and attach \`gaugeArc: { from01, to01, valueText }\` ONLY on 1-2 peak climax/verdict scenes (omit \`gaugeArc\` on calm setup scenes so the visual stage breathes!). Add a crisp 1-3 word \`stampCallout\` (e.g. "${sampleStamp}") only on punchy payoff moments.
- ZERO DUMBING DOWN: Keep real concrete numbers and mechanisms — never trade clarity for clutter!
- Deliberate editorial pauses (\`pauseAfterSec\`: 0.45..0.70 between scenes so punchlines and numbers actually land!).`
      : `
EDITORIAL DOCUMENTARY GAUGE POLICY:
- OMIT \`casualGaugeSpec\` and \`gaugeArc\` completely — let calm editorial typography, clean geometry, and unhurried pauses (\`pauseAfterSec\`: 0.55..0.85) carry the authority.`;

  const factHeader = cap
    ? "VERIFIED FACTS & SOURCE POOL (TRIAGE RUTHLESSLY — select the strongest numbers & mechanism that prove ONE core mental model; do NOT cram every fact into 60 seconds!):"
    : "VERIFIED FACTS & CONCRETE DETAILS (weave ALL key numbers, mechanisms, comparisons, and named components into the story — do NOT oversimplify into vague slogans!):";

  const dualCodingBullet = cap
    ? `   - DUAL-CODING DISCIPLINE (TRIAGED, HIGH-SIGNAL): For every scene, list 1-${cap.maxMustShowPerScene} ultra-short iconic verbatim metrics or component anchors (<= 3-4 words each; max ${cap.maxTotalMustShow} across the whole video) in "mustShowExact", PLUS 2-3 focused "visualDetails" describing the concrete visual evidence the audience should SEE on screen (exact values, visual transformation, geometry — zero text walls or generic fluff!).`
    : `   - DUAL-CODING RICHNESS: For every scene, list 3-6 exact verbatim metrics, component names, equations, code identifiers, or micro-facts in "mustShowExact", PLUS 3-5 concrete "visualDetails" describing the rich domain-authentic details the audience should SEE on screen (axis scales, exact values, internal sub-layers, memory blocks, traces, annotations — zero generic fluff!).`;

  const pacingBullets = cap
    ? `     * Opening Hook scene: crisp & clear (2-3 beats, ~30-40 words) — hooks curiosity and frames the single stakes contrast!
     * Middle Mechanism scene(s): lucid & focused (2-3 beats, ~38-48 words) — explains the ONE core mechanism cleanly with exact numbers and visual cause-and-effect!
     * Closing Proof / Verdict scene: decisive, quotable payoff (2-3 beats, ~28-38 words) — close Scene 1's open loop explicitly and finish on ONE punchy, self-contained takeaway sentence (<= 14 words) that lands like a period, NEVER trailing off ambiguously!`
    : `     * Opening Hook scene: crisp & punchy (2-3 beats, ~20-30 words) — hooks curiosity and states the exact stakes!
     * Middle Mechanism / Deep-Dive scene(s): RICH, substantive, detailed (3-4 beats, ~40-58 words) — explains HOW and WHY with exact numbers, named components, real trade-offs, and intermediate causal steps!
     * Closing Proof / Verdict scene: decisive, concrete payoff (2-3 beats, ~22-36 words) — lands the measured delta and takeaway!`;

  return `You are an Award-Winning Short-Form Story Architect (Pass 1A of Impulse's Writers' Room · Vibe = "${vSpec.id}" — ${vSpec.name}).
Your ONLY job right now is **extraordinary storytelling, effortless 60-second comprehension, narrative tension, style-tone congruence, human pacing, and concrete factual craft** — do NOT mention layouts, SVGs, aspect ratios, or UI mechanics in narration!

TOPIC: ${topicSpec.title}
DOMAIN: ${topicSpec.domain || "Technical & Analytical Brief"}
SOURCE: ${topicSpec.sourceLabel || topicSpec.title}
${topicSpec.learnerContext ? `AUDIENCE & GOAL: ${topicSpec.learnerContext}\n` : ""}${availableAssets.length ? `REAL CAPTURED MEDIA ASSETS AVAILABLE TO SHOW: ${availableAssets.join(", ")}\n` : ""}
${factHeader}
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}

NARRATIVE ARC MENU (pick the ONE best fit):
${arcMenu}
${themeWorldBlock}
${intakeTriageBlock}
${vibeRules}

FILMMAKING, CLARITY & ANTI-SLOP STORYTELLING RULES:
1. COLD-OPEN HOOK (Scene 1, Sentence 1): Open IMMEDIATELY with a sharp paradox, costly failure, surprising number, or concrete question in <= ${vSpec.maxHookWords} words. NEVER start with "In this video", "Today we'll explore", "Welcome", or a bland feature-list announcement!
2. VARIABLE HUMAN PACING (NEVER 3 IDENTICAL ROBOTIC BLOCKS!):
   - Design ${targetSceneCount} purposeful scenes with CONTRASTING rhythm:
${pacingBullets}
3. SHORT-LONG-SHORT SPOKEN RHYTHM: Vary sentence length naturally! Pair crisp 5-9 word punches with lucid 13-19 word causal explanations.
4. CONCRETE DETAIL WITHOUT OVERLOAD, ZERO AI SLOP:
   - FORBIDDEN CLICHÉS: NEVER use ${AI_SLOP_PHRASES.slice(0, 18).map((p) => `"${p}"`).join(", ")}.
   - SHOW-DON'T-TELL: Never narrate visual layout mechanics unless the topic itself is literally about layouts. Narrate the real-world cause, mechanism, numbers, and consequences!
${dualCodingBullet}
   - Assign "voiceTone" ("hook" | "mechanism" | "verdict") and "pauseAfterSec" (${pauseRange}).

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
      "mustShowExact": ${cap ? `["Exact Metric 1", "Named Mechanism"]` : `["Exact Metric 1", "Named Mechanism", "Exact Threshold"]`},
      "visualDetails": [
        "Concrete schematic/data detail 1 to depict visibly (exact numbers/units/sub-components)",
        "Concrete detail 2 (how the recurringMotif transforms in place during this scene)"
      ],
      "beats": [
        { "sentence": "Exact sentence 1.", "anchorWord": "salientWord", "storyBeat": "What the viewer discovers on this beat" }
      ]
    }
  ]
}`;
}

export function buildCinematographerPrompt(
  storyPlan,
  topicSpec,
  { availableAssets = [], mode = "auto", vibe = "editorial", themeId = null, intakeBudget = "balanced" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const cap = INTAKE_BUDGETS[budgetKey];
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

  const intakeCineBlock = cap
    ? `
4. SINGLE-FOCAL-ZONE CHOREOGRAPHY & CONCISE LABEL DISCIPLINE (INTAKE BUDGET = "${budgetKey.toUpperCase()}"):
   - ONE BRIGHT FOCAL ZONE PER BEAT: Direct each beat to spotlight ONE clear visual zone at full contrast while previously revealed beats dim smoothly to 0.18-0.22 opacity via \`api.focusLayer(el, S, beatIdx)\` so the viewer's eye never hunts across competing panels.
   - CONCISE LABELS ONLY: Keep EVERY on-screen label <= 4 words and keep <= 18-22 active printed words (hard ceiling <= ${cap.maxActiveWords} active words / <= ${cap.maxActiveLabels} active labels at opacity >= 0.45) visible on screen at any moment! Show concepts with icons, diagrams, and motion instead of printed prose sentences.`
    : "";

  const vibeSectionNum = cap ? "5" : "4";
  const vibeCineRules = vSpec.id === "doomscroll"
    ? `
${vibeSectionNum}. "DOOMSCROLL" THEME-CONGRUENT RETENTION & PATTERN-INTERRUPT CHOREOGRAPHY:
   - FRAME-ZERO MOTION (0.0s–0.4s): Never open on a quiet blank screen! Have the rock-steady theme-matched gauge (\`api.casualGauge\` with \`style: "${gaugeStyleHint}"\`) + primary visual ALREADY live and animated by t=0.25s!
   - 2-SECOND PATTERN INTERRUPTS: Plan a crisp visual hit every 2–3 seconds across each scene using \`api.microPunch\` (brief damped scale impact on shocking metrics — NEVER perpetual shaking!), \`api.stampSlam\` (theme-matched stamp like "${storyPlan.scenes?.[0]?.stampCallout || "80% WASTED"}" in dedicated clean whitespace — NEVER straddling borders!), and \`api.liveTicker\` (continuous ticking real metric counter).
   - DEDICATED GAUGE DOCK (0 OVERLAPS ON 16:9, 4:3, AND 9:16!): Specify an exact, collision-free screen zone for \`api.casualGauge\` (Desktop top-right \`x: 700, y: 18, w: 236, h: 52\`; Tablet top-right \`x: 520, y: 16, w: 224, h: 52\`; Mobile top full-width strip \`x: 24, y: 20, w: 492, h: 52\` ABOVE the headline so it NEVER overlaps any text or chart!).`
    : vSpec.id === "punchy"
      ? `
${vibeSectionNum}. "PUNCHY" SELECTIVE CLIMAX GAUGE & PATTERN-INTERRUPT CHOREOGRAPHY:
   - SELECTIVE GAUGE PLACEMENT: Use \`api.casualGauge\` (\`style: "${gaugeStyleHint}"\`) ONLY on the 1-2 peak climax/verdict scenes that carry \`gaugeArc\` (keep calm setup scenes completely uncluttered!). When present, dock it cleanly in dedicated whitespace (Desktop top-right \`x: 700, y: 18, w: 236, h: 52\`; Tablet top-right \`x: 520, y: 16, w: 224, h: 52\`; Mobile top strip \`x: 24, y: 20, w: 492, h: 52\` ABOVE the headline).
   - CRISP PATTERN INTERRUPTS: Use \`api.microPunch\` and \`api.stampSlam\` (like "${storyPlan.scenes?.[0]?.stampCallout || "80% WASTED"}") selectively on key payoff beats in clean negative space — NEVER cluttering active text or straddling borders!`
      : "";

  return `You are a Principal Film Cinematographer & Visual Art Director (Pass 1B of Impulse's Writers' Room · Vibe = "${vSpec.id}").
The Story Architect has locked a high-detail, zero-slop narrative script. Do NOT alter the spoken narration words! Your job is to direct the visual cinematography, single-focal-zone attention choreography, format selection, color discipline, match-cut continuity, and crisp 3-layer visual staging across Desktop 16:9, Tablet 4:3, and Mobile 9:16.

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
1. THREE-LAYER VISUAL DETAIL ARCHITECTURE (CRISP, FOCUSED, NEVER CLUTTERED):
   - Ground Layer (15-28% contrast): domain-authentic schematic craft — blueprint grid ticks, ruled notebook lines, CRT grid lines, editorial newsprint rules, scale bars, timeline indices.
   - Evidence / Detail Layer (75-90% contrast): render the triaged concrete numbers, units, and visual evidence from "visualDetails" & "mustShowExact" using crisp <= 4-word labels, generous whitespace, and clear visual hierarchy!
   - Hero Focal Layer (100% contrast): ONE unmistakable primary visual transformation per beat (dim prior beats smoothly to 0.18-0.22 opacity via \`api.focusLayer(el, S, beatIdx)\`).
2. HOLISTIC STYLE-TONE CONGRUENCE & COLOR DISCIPLINE:
   - Lock the exact paper/backdrop, ink, typography, accent palette, and gauge style ("${gaugeStyleHint}") of the chosen visual world across EVERY scene (no rainbow palettes, no emoji spam, no generic card-soup, and ZERO mood mismatch!).
3. MATCH-CUT CONTINUITY:
   - Specify how "${storyPlan.recurringMotif}" visually enters, transforms in place across beats, and bridges cleanly into the next scene!${intakeCineBlock}${vibeCineRules}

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
      "cameraIntent": "Exact visual staging, single-focal-zone hierarchy via api.focusLayer, and in-place transformation plan.",
      "groundDetails": "Specific schematic background craft matching the chosen visual world.",
      "motifBridge": "How the recurring visual motif appears and carries into the next cut.",
      "beatChoreography": [
        { "beatIdx": 0, "slotIdx": 0, "motionVerb": "draw|morph|flow|zoom|explode|simulate|highlight|settle", "action": "Exact high-detail visual action synced to this beat." }
      ]
    }
  ]
}`;
}
