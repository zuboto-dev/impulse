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

export const ENDING_ARCHETYPES = Object.freeze({
  bookend_mirror: Object.freeze({
    id: "bookend_mirror",
    name: "Bookend Mirror",
    cadence: "plagal",
    breathSec: 0.42,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 1.15,
    autoUnDim: true,
    padStyle: "warm",
    bestFor: "Art, history, origins, myth-busting, surprising cultural or scientific reveals",
    promptGuide: "Invert or mirror Scene 1 Sentence 1's exact opening image, subject, and paradox so the opening frame means something completely new now. End with ONE warm two-part callback sentence — NEVER switch to a secondary sub-topic or stack two competing endings in the final scene.",
    slideEquivalent: "Transformed Cover Callback",
  }),
  systems_zoomout: Object.freeze({
    id: "systems_zoomout",
    name: "Systems Zoom-Out (Ketsu Synthesis)",
    cadence: "authentic",
    breathSec: 0.40,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 1.15,
    autoUnDim: true,
    padStyle: "clean",
    bestFor: "Engineering, science, AI architecture, system anatomy, how-it-works explainers",
    promptGuide: "Pull back from micro-mechanics to the whole unified system (Ketsu reconciliation). Unify all visual panels back to 100% clarity and ease smoothly to stillness.",
    slideEquivalent: "Unified Architecture Map",
  }),
  open_horizon: Object.freeze({
    id: "open_horizon",
    name: "Open Horizon (Zeigarnik & Negative Space Ma)",
    cadence: "deceptive",
    breathSec: 0.46,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 1.35,
    autoUnDim: false,
    padStyle: "intimate",
    bestFor: "Literature, philosophy, geography, speculative worldbuilding, open human curiosity",
    promptGuide: "Close the immediate puzzle, then widen into one quiet, lingering perspective shift or question. Clear secondary clutter into calm negative space (Ma) around the core motif.",
    slideEquivalent: "Discussion & Q&A Horizon",
  }),
  practical_button: Object.freeze({
    id: "practical_button",
    name: "Practical Button (Peroratio Rule)",
    cadence: "button",
    breathSec: 0.36,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 0.95,
    autoUnDim: true,
    padStyle: "none",
    bestFor: "Finance, accounting, legal, real estate, crafts, how-to playbooks, executive checks",
    promptGuide: "Distill the lesson into one crisp, unforgettable 6-12 word rule or rhetorical chiasmus the viewer can apply tomorrow. Snap all key figures to 100% ink clarity with a tight decisive finish.",
    slideEquivalent: "Action Rule & Next Step",
  }),
  native_film_coda: Object.freeze({
    id: "native_film_coda",
    name: "Native Film Coda",
    cadence: "coda",
    breathSec: 0.42,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 1.45,
    autoUnDim: false,
    padStyle: "warm",
    bestFor: "Flagship essays, standalone showcase explainers, brand documentaries",
    promptGuide: "Land the final thesis cleanly, then sweep the working diagram clear via a native world-matched SVG wipe into a minimal centered motif + 3-5 word closing mark inside the final 1.8s.",
    slideEquivalent: "Minimal Closing Mark",
  }),
  ouroboros_loop: Object.freeze({
    id: "ouroboros_loop",
    name: "Ouroboros Loop",
    cadence: "turnaround",
    breathSec: 0.18,
    setupSpeed: 1.0,
    pauseMidSec: 0,
    buttonSpeed: 1.0,
    tailHoldSec: 0.55,
    autoUnDim: true,
    padStyle: "clean",
    bestFor: "High-retention short-form social feeds, doomscroll clips, cyclical mechanisms",
    promptGuide: "Write the closing line so its final phrase connects cleanly back into Scene 1's opening hook with tight rhythmic momentum and zero trailing dead air.",
    slideEquivalent: "Summary Loop Anchor",
  }),
});

export const ENDING_ARCHETYPE_IDS = Object.freeze(Object.keys(ENDING_ARCHETYPES));

export function normalizeEndingArchetype(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!s || s === "auto" || s === "default") return "auto";
  if (ENDING_ARCHETYPES[s]) return s;
  if (s === "bookend" || s === "mirror" || s === "callback") return "bookend_mirror";
  if (s === "zoom_out" || s === "zoomout" || s === "resolve" || s === "ketsu") return "systems_zoomout";
  if (s === "horizon" || s === "open" || s === "ma" || s === "wonder") return "open_horizon";
  if (s === "button" || s === "rule" || s === "practical" || s === "chiasmus") return "practical_button";
  if (s === "coda" || s === "slate" || s === "film_coda" || s === "outro") return "native_film_coda";
  if (s === "loop" || s === "ouroboros" || s === "seamless_loop") return "ouroboros_loop";
  return "auto";
}

export function selectEndingArchetype({
  requestedEnding = "auto",
  narrativeArcId = "",
  domain = "",
  title = "",
  vibe = "editorial",
} = {}) {
  const norm = normalizeEndingArchetype(requestedEnding);
  if (norm !== "auto") return ENDING_ARCHETYPES[norm];
  const v = String(vibe || "editorial").toLowerCase();
  if (v === "doomscroll") return ENDING_ARCHETYPES.ouroboros_loop;
  const hay = `${domain || ""} ${title || ""}`.toLowerCase();
  const arc = String(narrativeArcId || "").toLowerCase();
  if (/\b(finance|accounting|mba|payroll|cash\s*flow|deposit|legal|lease|rent|real\s*estate|living|craft|knit|crochet|how[\s-]to|guide|checklist|policy|pricing)\b/.test(hay) || arc === "bottleneck_unlock" || arc === "myth_vs_reality") {
    return ENDING_ARCHETYPES.practical_button;
  }
  if (/\b(literature|shakespeare|poetry|poem|fantasy|novel|fiction|philosophy|geography|wallace|music|wonder|mystery)\b/.test(hay)) {
    return ENDING_ARCHETYPES.open_horizon;
  }
  if (/\b(art|paint|hokusai|wave|history|volcano|1816|origin|secret|cultural|film|cinema|story)\b/.test(hay)) {
    return ENDING_ARCHETYPES.bookend_mirror;
  }
  if (arc === "failure_rootcause_fix" || arc === "system_anatomy" || arc === "paradox_reveal") {
    return ENDING_ARCHETYPES.systems_zoomout;
  }
  return ENDING_ARCHETYPES.systems_zoomout;
}

/**
 * Independent Opening Hook ("Head") preset catalog shared across Video and Browser Slides,
 * allowing creators to pick distinct opening treatments for each output surface.
 */
export const OPENING_HOOK_PRESETS = Object.freeze({
  cold_open_paradox: Object.freeze({
    id: "cold_open_paradox",
    name: "Cold-Open Paradox",
    bestFor: "Documentaries, mysteries, origin stories, surprising reversals",
    videoLeadInSec: 0,
    slidesIncludeCover: false,
    slidesCoverStyle: "none",
    promptGuide: "Open at frame 0 with one sharp concrete paradox or tension question — zero preamble, no title throat-clearing, immediately drop the viewer inside the mystery.",
  }),
  visual_hook_first: Object.freeze({
    id: "visual_hook_first",
    name: "Visual Hook First",
    bestFor: "High-retention shorts, physical mechanisms, visual before/after reveals",
    videoLeadInSec: 0.45,
    slidesIncludeCover: false,
    slidesCoverStyle: "none",
    promptGuide: "Lead with unmistakable visual motion in the first 0.5 seconds before a punchy <= 12-word opening line lands the stakes.",
  }),
  bold_claim_reveal: Object.freeze({
    id: "bold_claim_reveal",
    name: "Bold Metric / Claim",
    bestFor: "Executive briefs, benchmarks, audits, finance & engineering tradeoffs",
    videoLeadInSec: 0,
    slidesIncludeCover: true,
    slidesCoverStyle: "metric_cover",
    promptGuide: "Lead Sentence 1 with one concrete decisive number, cost, or measurable claim, then immediately show the visual proof behind it.",
  }),
  question_tension: Object.freeze({
    id: "question_tension",
    name: "Open Question Loop",
    bestFor: "Curiosity essays, science explainers, Socratic teaching",
    videoLeadInSec: 0,
    slidesIncludeCover: true,
    slidesCoverStyle: "question_cover",
    promptGuide: "Open with a crisp, genuine 'why' or 'how' question that creates an immediate curiosity gap paid off verbatim in the final scene.",
  }),
  editorial_cover: Object.freeze({
    id: "editorial_cover",
    name: "Editorial Title Cover",
    bestFor: "Executive decks, standalone reports, formal briefings",
    videoLeadInSec: 0.35,
    slidesIncludeCover: true,
    slidesCoverStyle: "editorial_cover",
    promptGuide: "Establish the subject's crisp archival framing and core thesis cleanly in Sentence 1 with poised documentary authority.",
  }),
  chapter_index: Object.freeze({
    id: "chapter_index",
    name: "Chapter Roadmap Cover",
    bestFor: "Multi-part walkthroughs, workshops, structured slide presentations",
    videoLeadInSec: 0.35,
    slidesIncludeCover: true,
    slidesCoverStyle: "chapter_index",
    promptGuide: "Frame the overarching question clearly in Sentence 1 while establishing clean chapter progression across all scenes.",
  }),
});

export const OPENING_HOOK_PRESET_IDS = Object.freeze(Object.keys(OPENING_HOOK_PRESETS));

/**
 * Independent Closing ("Tail") preset catalog specifically shaped for Browser Slide Decks
 * (separate from Video's ENDING_ARCHETYPES so videos and slide decks can end differently).
 */
export const SLIDE_ENDING_PRESETS = Object.freeze({
  transformed_cover: Object.freeze({
    id: "transformed_cover",
    name: "Transformed Cover Callback",
    appendClosingSlide: false,
    videoCounterpart: "bookend_mirror",
    closingEyebrow: "Full Circle",
    bestFor: "Narrative decks where the final animated scene itself mirrors and resolves the opening image",
  }),
  unified_map: Object.freeze({
    id: "unified_map",
    name: "Unified Architecture Map",
    appendClosingSlide: false,
    videoCounterpart: "systems_zoomout",
    closingEyebrow: "System Synthesis",
    bestFor: "Technical & scientific decks ending on the complete unified visual diagram",
  }),
  action_rule: Object.freeze({
    id: "action_rule",
    name: "Action Rule & Next Steps",
    appendClosingSlide: true,
    videoCounterpart: "practical_button",
    closingEyebrow: "Key Takeaway",
    bestFor: "Decision briefs, playbooks, finance & ops decks needing a crisp takeaway slide",
  }),
  qa_horizon: Object.freeze({
    id: "qa_horizon",
    name: "Discussion & Q&A Horizon",
    appendClosingSlide: true,
    videoCounterpart: "open_horizon",
    closingEyebrow: "Discussion & Q&A",
    bestFor: "Live talks, team reviews, and seminars ending with open room discussion",
  }),
  minimal_mark: Object.freeze({
    id: "minimal_mark",
    name: "Minimal Closing Mark",
    appendClosingSlide: true,
    videoCounterpart: "native_film_coda",
    closingEyebrow: "End of Deck",
    bestFor: "Clean editorial decks closing on a quiet title mark and key thesis",
  }),
  summary_loop: Object.freeze({
    id: "summary_loop",
    name: "Summary & Chapter Recap",
    appendClosingSlide: true,
    videoCounterpart: "ouroboros_loop",
    closingEyebrow: "Recap",
    bestFor: "Self-paced decks providing a clean clickable recap of all scene takeaways",
  }),
});

export const SLIDE_ENDING_PRESET_IDS = Object.freeze(Object.keys(SLIDE_ENDING_PRESETS));

export function normalizeOpeningPreset(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!s || s === "auto" || s === "default") return "auto";
  if (OPENING_HOOK_PRESETS[s]) return s;
  if (s === "cold_open" || s === "paradox") return "cold_open_paradox";
  if (s === "visual" || s === "visual_first" || s === "motion_first") return "visual_hook_first";
  if (s === "bold" || s === "claim" || s === "metric" || s === "stat") return "bold_claim_reveal";
  if (s === "question" || s === "curiosity" || s === "why") return "question_tension";
  if (s === "cover" || s === "title" || s === "slate" || s === "editorial") return "editorial_cover";
  if (s === "chapters" || s === "agenda" || s === "index" || s === "roadmap") return "chapter_index";
  return "auto";
}

export function normalizeSlideEndingPreset(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!s || s === "auto" || s === "default") return "auto";
  if (SLIDE_ENDING_PRESETS[s]) return s;
  if (s === "bookend_mirror" || s === "bookend" || s === "callback") return "transformed_cover";
  if (s === "systems_zoomout" || s === "zoomout" || s === "map") return "unified_map";
  if (s === "practical_button" || s === "action" || s === "rule" || s === "next_steps") return "action_rule";
  if (s === "open_horizon" || s === "qa" || s === "discussion" || s === "horizon") return "qa_horizon";
  if (s === "native_film_coda" || s === "coda" || s === "mark" || s === "minimal") return "minimal_mark";
  if (s === "ouroboros_loop" || s === "loop" || s === "summary" || s === "recap") return "summary_loop";
  return "auto";
}

/**
 * Resolves independent Opening (Head) and Ending (Tail) presets for Video vs. Browser Slides.
 * Creators can customize each surface separately (e.g., cold_open_paradox + bookend_mirror for
 * Video while using chapter_index + qa_horizon for Browser Slides).
 */
export function resolveHeadTailConfig({
  opening = "auto",
  ending = "auto",
  videoHead = null,
  videoTail = null,
  slidesHead = null,
  slidesTail = null,
  narrativeArcId = "",
  domain = "",
  title = "",
  vibe = "editorial",
  includeCover = undefined,
} = {}) {
  const v = String(vibe || "editorial").toLowerCase();
  const reqVHead = normalizeOpeningPreset(videoHead ?? opening ?? "auto");
  const reqVTail = normalizeEndingArchetype(videoTail ?? ending ?? "auto");
  const reqSHead = normalizeOpeningPreset(slidesHead ?? "auto");
  const reqSTail = normalizeSlideEndingPreset(slidesTail ?? "auto");

  const videoTailSpec = selectEndingArchetype({
    requestedEnding: reqVTail,
    narrativeArcId,
    domain,
    title,
    vibe: v,
  });

  let videoHeadId = reqVHead;
  if (videoHeadId === "auto") {
    if (v === "doomscroll" || v === "punchy") videoHeadId = "visual_hook_first";
    else if (narrativeArcId === "bottleneck_unlock" || narrativeArcId === "myth_vs_reality") videoHeadId = "bold_claim_reveal";
    else videoHeadId = "cold_open_paradox";
  }
  const videoHeadSpec = OPENING_HOOK_PRESETS[videoHeadId] || OPENING_HOOK_PRESETS.cold_open_paradox;

  let slidesHeadId = reqSHead;
  if (slidesHeadId === "auto") {
    slidesHeadId = includeCover === false ? "cold_open_paradox" : "editorial_cover";
  }
  const slidesHeadSpec = OPENING_HOOK_PRESETS[slidesHeadId] || OPENING_HOOK_PRESETS.editorial_cover;

  let slidesTailId = reqSTail;
  if (slidesTailId === "auto") {
    // Default Slides Tail mirrors the video ending's slide counterpart cleanly without adding an unexpected extra slide unless requested
    const matched = Object.values(SLIDE_ENDING_PRESETS).find((p) => p.videoCounterpart === videoTailSpec.id);
    slidesTailId = matched && !matched.appendClosingSlide ? matched.id : "unified_map";
  }
  const slidesTailSpec = SLIDE_ENDING_PRESETS[slidesTailId] || SLIDE_ENDING_PRESETS.unified_map;
  const resolvedIncludeCover =
    includeCover !== undefined ? Boolean(includeCover) : Boolean(slidesHeadSpec.slidesIncludeCover);

  return {
    video: {
      head: videoHeadSpec.id,
      tail: videoTailSpec.id,
      headSpec: videoHeadSpec,
      tailSpec: videoTailSpec,
    },
    slides: {
      head: slidesHeadSpec.id,
      tail: slidesTailSpec.id,
      headSpec: slidesHeadSpec,
      tailSpec: slidesTailSpec,
      includeCover: resolvedIncludeCover,
      appendClosingSlide: Boolean(slidesTailSpec.appendClosingSlide),
    },
  };
}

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
  "in conclusion",
  "to summarize",
  "in summary",
  "thanks for watching",
  "don't forget to subscribe",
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
    maxMustShowPerScene: 3,
    maxTotalMustShow: 10,
    targetWordsMin: 120,
    targetWordsMax: 175,
    tailHoldSec: 1.1,
  }),
  off: null,
});

export const IMPULSE_PACING_MODES = Object.freeze({
  short: Object.freeze({
    id: "short",
    name: "Short Form (~55-70s)",
    targetScenesMin: 3,
    targetScenesMax: 4,
    targetWordsMin: 110,
    targetWordsMax: 175,
    hardWordsMax: 205,
    maxTotalMustShow: 10,
    targetRuntimeLabel: "55-70s",
  }),
  story: Object.freeze({
    id: "story",
    name: "Documentary Story (~90-135s)",
    targetScenesMin: 5,
    targetScenesMax: 6,
    targetWordsMin: 190,
    targetWordsMax: 300,
    hardWordsMax: 345,
    maxTotalMustShow: 14,
    targetRuntimeLabel: "90-135s",
  }),
});

export function normalizePacingMode(raw = "auto") {
  const s = String(raw ?? "auto").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!s || s === "auto" || s === "default" || s === "smart") return "auto";
  if (s === "short" || s === "compact" || s === "60s" || s === "fast") return "short";
  if (s === "story" || s === "essay" || s === "documentary" || s === "natural" || s === "unhurried" || s === "long") return "story";
  return "auto";
}

export function resolvePacingMode({ pace = "auto", topicSpec = {}, vibe = "editorial" } = {}) {
  const norm = normalizePacingMode(pace);
  if (norm !== "auto") return IMPULSE_PACING_MODES[norm];
  const v = normalizeVibe(vibe);
  if (v === "doomscroll") return IMPULSE_PACING_MODES.short;
  const factsCount = Array.isArray(topicSpec?.facts) ? topicSpec.facts.length : 0;
  const pinnedShortScenes = Number(topicSpec?.sceneCount) > 0 && Number(topicSpec.sceneCount) <= 4;
  const pinnedShortLayouts = Array.isArray(topicSpec?.preferredLayouts) && topicSpec.preferredLayouts.length > 0 && topicSpec.preferredLayouts.length <= 4;
  if (factsCount >= 5 && !pinnedShortScenes && !pinnedShortLayouts) {
    return IMPULSE_PACING_MODES.story;
  }
  return IMPULSE_PACING_MODES.short;
}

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
    useCasualGauge: false,
    description: "High-energy YouTube Shorts cadence: <3s loss-aversion hook, calm natural-clause kinetic captions with power-word highlights, clean distraction-free frames (zero corner meter boxes), and congruent Shorts SFX while keeping 100% real technical depth.",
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

const THREAD_STOPWORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her", "was", "one", "our", "out",
  "has", "his", "how", "its", "may", "new", "now", "old", "see", "two", "way", "who", "did", "get", "let",
  "put", "say", "she", "too", "use", "that", "this", "with", "from", "they", "them", "been", "were", "what",
  "when", "where", "which", "while", "into", "about", "just", "more", "most", "some", "only", "very", "also",
  "then", "than", "your", "every", "each", "once", "look", "make", "made", "over", "under", "through", "because",
  "before", "after", "still", "never", "always", "could", "would", "should", "there", "these", "those", "here",
  "same", "both", "even", "their", "other", "first", "last", "many", "much", "such", "does", "done", "will",
  "have", "onto", "upon", "back", "down", "around", "across", "between", "within", "without", "beneath",
  "above", "below", "behind", "beside", "until", "since", "during", "being", "becomes", "became", "become",
  "remember", "know", "think", "feel", "seem", "seems", "really", "actually", "almost", "enough", "rather",
]);

function normalizeThreadWord(raw) {
  let w = raw;
  if (w.length >= 5 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length >= 5 && /(?:ches|shes|xes|zes|sses)$/.test(w)) w = w.slice(0, -2);
  else if (w.length >= 4 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) w = w.slice(0, -1);
  return w;
}

function extractThreadTokens(text) {
  const rawTokens = String(text || "")
    .normalize("NFKC")
    .replace(/['’]s\b/g, "")
    .split(/[^a-zA-Z0-9\p{L}\p{N}]+/u)
    .filter(Boolean);
  const out = new Set();
  for (const tok of rawTokens) {
    if (/^\d+$/.test(tok)) continue;
    // Preserve high-signal uppercase acronyms (AI, KV, UI, OS, DB, ML)
    if (/^[A-Z]{2}$/.test(tok)) {
      out.add(tok.toLowerCase());
      continue;
    }
    const lower = tok.toLowerCase();
    if (lower.length < 3 || THREAD_STOPWORDS.has(lower)) continue;
    const norm = normalizeThreadWord(lower);
    if (norm.length >= 3 && !THREAD_STOPWORDS.has(norm)) out.add(norm);
  }
  return out;
}

function tokenSetsOverlap(setA, setB) {
  for (const a of setA) {
    if (setB.has(a)) return true;
    for (const b of setB) {
      const minLen = Math.min(a.length, b.length);
      if (minLen >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
      if (a.length >= 6 && b.length >= 6 && a.slice(0, 5) === b.slice(0, 5)) return true;
    }
  }
  return false;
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
  { vibe = "editorial", themeId = null, intakeBudget = "balanced", pace = "short" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const paceSpec = IMPULSE_PACING_MODES[normalizePacingMode(pace) === "story" ? "story" : "short"];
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
  const minNumbers = cap ? Math.min(2, Math.max(1, factCount)) : Math.min(3, Math.max(1, factCount));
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
  const minFinalWords = scenes.length >= 4 ? 24 : 15;
  if (scenes.length >= 3 && sceneWordCounts[scenes.length - 1] < minFinalWords) {
    issues.push(
      `Final scene is rushed (${sceneWordCounts[scenes.length - 1]} words): give the closing scene >= ${minFinalWords} words across 2-3 unhurried beats (evidence -> realization -> closing payoff) so the story never cuts off abruptly.`
    );
  }

  if (cap) {
    const isStoryPace = paceSpec.id === "story";
    const isStrict = budgetKey === "strict";
    const effWordsMin = isStoryPace
      ? (isStrict ? Math.min(paceSpec.targetWordsMin, Math.round(cap.targetWordsMin * 1.45)) : paceSpec.targetWordsMin)
      : cap.targetWordsMin;
    const effWordsMax = isStoryPace
      ? (isStrict ? Math.min(paceSpec.targetWordsMax, Math.round(cap.targetWordsMax * 1.45)) : paceSpec.targetWordsMax)
      : cap.targetWordsMax;
    const effTotalMustShowMax = isStoryPace
      ? (isStrict ? Math.min(paceSpec.maxTotalMustShow, Math.round(cap.maxTotalMustShow * 1.5)) : paceSpec.maxTotalMustShow)
      : cap.maxTotalMustShow;
    const sceneMustShowIssueLimit = isStrict ? cap.maxMustShowPerScene : cap.maxMustShowPerScene + 1;
    const totalMustShowIssueLimit = isStrict ? effTotalMustShowMax : effTotalMustShowMax + 2;
    const totalWordsIssueLimit = isStoryPace
      ? (isStrict ? Math.min(paceSpec.hardWordsMax, effWordsMax + 25) : paceSpec.hardWordsMax)
      : (isStrict ? cap.targetWordsMax + 20 : cap.targetWordsMax + 30);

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
        `Cognitive intake overload: ${totalMustShow} total mustShowExact anchors across the video (limit ${totalMustShowIssueLimit} for "${budgetKey}/${paceSpec.id}" budget). Keep <= ${effTotalMustShowMax} total iconic anchors.`
      );
    } else if (totalMustShow > effTotalMustShowMax) {
      warnings.push(
        `Total mustShowExact anchors (${totalMustShow}) exceed ideal ${effTotalMustShowMax} for "${budgetKey}/${paceSpec.id}" budget.`
      );
    }

    if (totalWords > totalWordsIssueLimit) {
      issues.push(
        `Cognitive intake overload: script runs ${totalWords} spoken words (limit ${totalWordsIssueLimit} for "${budgetKey}/${paceSpec.id}" budget). Keep ${effWordsMin}-${effWordsMax} spoken words at calm documentary pace.`
      );
    } else if (totalWords > effWordsMax) {
      warnings.push(
        `Spoken word count (${totalWords}) is slightly above the calm ${effWordsMin}-${effWordsMax} word window for "${budgetKey}/${paceSpec.id}" budget.`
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

  // 8. Narrative Unity & Hook-to-Closer Thread Lock (prevent topic drift & double-endings!)
  const lastScene = scenes[scenes.length - 1] || {};
  const lastSentences = splitSentences(lastScene.narration || "");
  const closingSentence = lastSentences[lastSentences.length - 1] || "";
  const closingWords = wordCount(closingSentence);
  const hookTokens = extractThreadTokens(hookSentence);
  const s1Tokens = extractThreadTokens(`${scenes[0]?.narration || ""} ${storyDraft?.coreThesis || ""}`);
  const closingTokens = extractThreadTokens(closingSentence);
  const lastFirstTokens = lastSentences.length >= 2 ? extractThreadTokens(lastSentences[0]) : new Set();

  const hasNonLatin = /[^\p{Script=Latin}\P{L}]/u.test(`${hookSentence} ${closingSentence}`);
  let hookCloserLinked = hasNonLatin ? null : true;
  if (closingSentence) {
    if (!hasNonLatin && /^(?:and|also|plus|meanwhile|additionally|furthermore|moreover)\b/i.test(closingSentence)) {
      issues.push(
        `Weak trailing closer ("${closingSentence.slice(0, 70)}"): do not start the final sentence like an afterthought; rewrite it as a decisive standalone payoff.`
      );
      hookCloserLinked = false;
    }
    if (!hasNonLatin && closingWords > 26) {
      issues.push(
        `Run-on closing sentence (${closingWords} words): tighten the final sentence to 8-16 words with a clear two-part rhythm so the narrator can decelerate and land it cleanly.`
      );
    }
    if (!hasNonLatin && scenes.length >= 2 && s1Tokens.size >= 3 && closingTokens.size >= 2) {
      const linksS1 = tokenSetsOverlap(closingTokens, s1Tokens);
      const linksHook = hookTokens.size >= 2 ? tokenSetsOverlap(closingTokens, hookTokens) : linksS1;
      const linksLastLead = lastFirstTokens.size >= 2 ? tokenSetsOverlap(closingTokens, lastFirstTokens) : true;
      if (!linksS1) {
        hookCloserLinked = false;
        issues.push(
          `Hook-to-closer disconnect: final sentence ("${closingSentence}") shares zero core subject terms with Scene 1 ("${hookSentence}"). Keep ONE unified thesis across all scenes and rewrite the closing sentence so it explicitly resolves Scene 1's opening premise.`
        );
      } else if (scenes.length >= 3 && lastSentences.length >= 2 && !linksHook && !linksLastLead) {
        hookCloserLinked = false;
        issues.push(
          `Competing double-ending in final scene: Beat 1 ("${lastSentences[0]}") and the final sentence ("${closingSentence}") close two different sub-topics without paying off Scene 1's hook ("${hookSentence}"). Unify the final scene around ONE single payoff tied directly to Scene 1's opening hook.`
        );
      }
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
      closingWords,
      hookCloserLinked,
      sentenceStdDev: Number(stdDev.toFixed(2)),
      distinctNumbers,
      totalMustShow,
      maxSceneMustShow,
      intakeBudget: budgetKey,
      pace: paceSpec.id,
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
  { targetSceneCount = 3, availableAssets = [], vibe = "editorial", themeId = null, intakeBudget = "balanced", openingPreset = "auto", endingArchetype = "auto", pace = "short" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const cap = INTAKE_BUDGETS[budgetKey];
  const paceSpec = IMPULSE_PACING_MODES[normalizePacingMode(pace) === "story" ? "story" : "short"];
  const isStoryPace = paceSpec.id === "story";
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId);
  const lockedTheme = lockedThemeId ? IMPULSE_THEMES[lockedThemeId] : null;
  const normOpening = normalizeOpeningPreset(openingPreset || topicSpec.openingPreset || "auto");
  const openingDirectiveLine = normOpening !== "auto" && OPENING_HOOK_PRESETS[normOpening]
    ? `\n- LOCKED OPENING HOOK PRESET ("${normOpening}" — ${OPENING_HOOK_PRESETS[normOpening].name}): ${OPENING_HOOK_PRESETS[normOpening].promptGuide}`
    : "";
  const normEnding = normalizeEndingArchetype(endingArchetype || topicSpec.endingArchetype || "auto");
  const endingMenu = Object.values(ENDING_ARCHETYPES)
    .map((e) => `- "${e.id}" (${e.name} | cadence=${e.cadence}): ${e.bestFor}. Craft: ${e.promptGuide}`)
    .join("\n");
  const singleThesisBlock = `
SINGLE-THESIS & HOOK-TO-CLOSER THREAD LOCK (RULE #1 OF SHORT-FORM STORYTELLING):${openingDirectiveLine}
- ONE STORY, NEVER A TRIVIA LIST: Pick ONE clear central thesis ("coreThesis") that gives the whole ${paceSpec.targetRuntimeLabel} film a single unmistakable purpose. Every scene (s1 -> s${targetSceneCount}) must advance the EXACT SAME central question via clear BUT / THEREFORE turns — never tack on disconnected trivia!
- STRICT HOOK <-> CLOSING-LINE CALLBACK: Scene ${targetSceneCount}'s final sentence ("closingPayoff") MUST directly echo, invert, or answer Scene 1 Sentence 1's exact opening premise — NEVER switch to a different sub-topic in the middle and tack on an unrelated second ending in Scene ${targetSceneCount}!
- NO DOUBLE-ENDINGS IN THE FINAL SCENE: Do NOT wrap up Story Thread A in Beat 1 of Scene ${targetSceneCount} and then jump to Story Thread B in the final sentence. Every beat in Scene ${targetSceneCount} must build toward ONE unified closing punchline (8-16 words, two-part rhythm separated by comma, colon, or em-dash).`;
  const endingDirectiveBlock = normEnding !== "auto"
    ? `${singleThesisBlock}\n\nLOCKED NATIVE ENDING ARCHETYPE ("${normEnding}" — ${ENDING_ARCHETYPES[normEnding].name}):\n- ${ENDING_ARCHETYPES[normEnding].promptGuide}\n- ZERO NEW TECHNICAL DATA OR NEW SIDE-TOPICS IN THE FINAL SCENE'S CLOSER: shift cleanly from mechanism (logos) to synthesized meaning/rule/callback before the final line.\n- NEVER end with "In conclusion", "To summarize", "Thanks for watching", a dangling "And..." afterthought, or a flat bullet recap! Write the final sentence with a natural two-part cadence (setup clause + definitive closing punch separated by a comma, colon, or em-dash) so the narrator can breathe and land it cleanly.`
    : `${singleThesisBlock}\n\nNATIVE ENDING CRAFT (PICK THE SINGLE BEST FIT IN "endingArchetype" — NEVER END VAGUELY!):\n${endingMenu}\n- ZERO NEW TECHNICAL DATA OR NEW SIDE-TOPICS IN THE FINAL SCENE'S CLOSER: close the main explanation before the final sentence so the viewer's brain has a clean consolidation beat.\n- NEVER end with "In conclusion", "To summarize", "Thanks for watching", a dangling "And..." afterthought, or a flat bullet recap! Write the final sentence with a clean two-part rhythm (setup clause + definitive anchor phrase separated by comma, colon, or em-dash) so the narrator can decelerate and land it cleanly.`;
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
    ? (isStoryPace
      ? `
NATURAL DOCUMENTARY STORY PACING (PACE = "STORY" · ${paceSpec.targetRuntimeLabel} · ${targetSceneCount} SCENES — ZERO 60-SECOND CRAMMING!):
- ONE CLEAR IDEA PER SCENE (BREATHING ROOM OVER COMPRESSION): Never rush or pack two separate mechanisms into one 15-second scene just to fit under 60 seconds! Give every causal step its OWN unhurried scene (~38-54 words per scene, ${paceSpec.targetWordsMin}-${paceSpec.targetWordsMax} spoken words total at calm 130-140 WPM documentary cadence).
- CAP \`mustShowExact\` TO 1-${cap.maxMustShowPerScene} ULTRA-SHORT ICONIC ANCHORS PER SCENE (<= 3-4 words each, max ${paceSpec.maxTotalMustShow} across the whole film) so every frame stays clean and readable.
- CAP \`visualDetails\` TO 2-3 HIGH-SIGNAL CONCRETE DETAILS PER SCENE (focused visual evidence & geometry, NOT text clutter).
- DELIBERATE PAUSE CADENCE: set \`pauseAfterSec\` inside ${pauseRange}s between scenes so each insight lands cleanly before the next cut.`
      : `
EFFORTLESS 60-SECOND INTAKE & CONCEPT TRIAGE (INTAKE BUDGET = "${budgetKey.toUpperCase()}"):
- TEACH 1 CORE MENTAL MODEL (with at most 2 supporting contrasts) — NEVER try to cram every source fact into 60 seconds! Leave out secondary trivia so the ONE central insight clicks effortlessly on first watch.
- CAP \`mustShowExact\` TO 1-${cap.maxMustShowPerScene} ULTRA-SHORT ICONIC ANCHORS PER SCENE (<= 3-4 words each, max ${cap.maxTotalMustShow} across the whole video) instead of 3-6 facts per scene.
- CAP \`visualDetails\` TO 2-3 HIGH-SIGNAL CONCRETE DETAILS PER SCENE (focused visual evidence & geometry, NOT text clutter).
- TARGET ${cap.targetWordsMin}-${cap.targetWordsMax} SPOKEN WORDS TOTAL (~${Math.round(cap.targetWordsMin / 3)}-${Math.round(cap.targetWordsMax / 3)} words/scene for 3 scenes, ~${Math.round(cap.targetWordsMin / 4)}-${Math.round(cap.targetWordsMax / 4)} words/scene for 4 scenes) at a calm, unhurried documentary pace (130-145 WPM), targeting a 50-65s video with generous visual breathing room.
- DELIBERATE PAUSE CADENCE: set \`pauseAfterSec\` inside ${pauseRange}s between sentences/scenes so ideas land cleanly and viewers have time to absorb the visual.`)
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
- CLEAN CORNERS (ZERO FLOATING METER BOXES!): OMIT \`casualGaugeSpec\` and \`gaugeArc\` completely so the artwork owns the frame cleanly; add a crisp 1-3 word \`stampCallout\` only on peak payoff moments.
- ZERO DUMBING DOWN: Keep real concrete numbers and mechanisms — never trade clarity for clutter!
- Deliberate editorial pauses (\`pauseAfterSec\`: 0.45..0.70 between scenes so punchlines and numbers actually land!).`
      : `
EDITORIAL DOCUMENTARY GAUGE POLICY:
- OMIT \`casualGaugeSpec\` and \`gaugeArc\` completely — let calm editorial typography, clean geometry, and unhurried pauses (\`pauseAfterSec\`: 0.55..0.85) carry the authority.`;

  const factHeader = cap
    ? (isStoryPace
      ? "VERIFIED FACTS & SOURCE POOL (GIVE EVERY MAJOR BEAT ITS OWN CALM SCENE — weave all core causal steps naturally across the 5-6 scenes without rushing or cramming multiple big revelations into one scene!):"
      : "VERIFIED FACTS & SOURCE POOL (TRIAGE RUTHLESSLY — select the strongest numbers & mechanism that prove ONE core mental model; do NOT cram every fact into 60 seconds!):")
    : "VERIFIED FACTS & CONCRETE DETAILS (weave ALL key numbers, mechanisms, comparisons, and named components into the story — do NOT oversimplify into vague slogans!):";

  const dualCodingBullet = cap
    ? `   - DUAL-CODING DISCIPLINE (TRIAGED, HIGH-SIGNAL): For every scene, list 1-${cap.maxMustShowPerScene} ultra-short iconic verbatim metrics or component anchors (<= 3-4 words each; max ${isStoryPace ? paceSpec.maxTotalMustShow : cap.maxTotalMustShow} across the whole video) in "mustShowExact", PLUS 2-3 focused "visualDetails" describing the concrete visual evidence the audience should SEE on screen (exact values, visual transformation, geometry — zero text walls or generic fluff!).`
    : `   - DUAL-CODING RICHNESS: For every scene, list 3-6 exact verbatim metrics, component names, equations, code identifiers, or micro-facts in "mustShowExact", PLUS 3-5 concrete "visualDetails" describing the rich domain-authentic details the audience should SEE on screen (axis scales, exact values, internal sub-layers, memory blocks, traces, annotations — zero generic fluff!).`;

  const pacingBullets = cap
    ? `     * Opening Hook scene: crisp & clear (2-3 beats, ~30-40 words) — hooks curiosity and frames the single stakes contrast!
     * Middle Mechanism scene(s): lucid & focused (2-3 beats, ~38-48 words) — explains the ONE core mechanism cleanly with exact numbers and visual cause-and-effect!
     * Closing Proof / Verdict scene: earned, unhurried payoff (2-3 beats, ~30-42 words, NEVER cut off in 1 rushed line!) — synthesize the real-world consequence first, close Scene 1's open loop explicitly, and finish on ONE punchy, self-contained takeaway sentence (8-16 words) that lands like a period, NEVER trailing off ambiguously!`
    : `     * Opening Hook scene: crisp & punchy (2-3 beats, ~20-30 words) — hooks curiosity and states the exact stakes!
     * Middle Mechanism / Deep-Dive scene(s): RICH, substantive, detailed (3-4 beats, ~40-58 words) — explains HOW and WHY with exact numbers, named components, real trade-offs, and intermediate causal steps!
     * Closing Proof / Verdict scene: decisive, concrete payoff (2-3 beats, ~24-38 words) — lands the measured delta and takeaway!`;

  const sc = topicSpec.seriesContext || null;
  const seriesBlock = sc
    ? `\nSERIES CONTINUITY & CONTEXT REBUILDING (EPISODE ${sc.episodeNumber} OF ${sc.episodeCount} — "${sc.seriesTitle}"):
- VIEWER PREREQUISITE (ALREADY KNOWN — DO NOT RE-EXPLAIN FROM SCRATCH!): ${sc.prerequisiteFromPrev}
- THIS EPISODE'S SOLE QUESTION: ${sc.coreQuestion}
- SHARED RECURRING VISUAL MOTIF: ${sc.seriesMotif || "Carry the series visual motif visibly across every scene."}
- ENDING COMPLETENESS RULE: Deliver a 100% satisfying, unhurried resolution to THIS episode's own question (NEVER leave the viewer feeling cut off abruptly!).${sc.bridgeToNext ? ` In the final beat, after landing this episode's complete takeaway, leave ONE natural forward spark toward Episode ${sc.episodeNumber + 1}: ${sc.bridgeToNext}` : " This is the FINAL episode of the series — close both this episode AND the overarching series arc cleanly!"}\n`
    : "";

  return `You are an Award-Winning Short-Form Story Architect (Pass 1A of Impulse's Writers' Room · Vibe = "${vSpec.id}" — ${vSpec.name}).
Your ONLY job right now is **extraordinary storytelling, effortless 60-second comprehension, narrative tension, style-tone congruence, human pacing, and concrete factual craft** — do NOT mention layouts, SVGs, aspect ratios, or UI mechanics in narration!

TOPIC: ${topicSpec.title}
DOMAIN: ${topicSpec.domain || "Technical & Analytical Brief"}
SOURCE: ${topicSpec.sourceLabel || topicSpec.title}
${topicSpec.learnerContext ? `AUDIENCE & GOAL: ${topicSpec.learnerContext}\n` : ""}${availableAssets.length ? `REAL CAPTURED MEDIA ASSETS AVAILABLE TO SHOW: ${availableAssets.join(", ")}\n` : ""}${seriesBlock}
${factHeader}
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}

NARRATIVE ARC MENU (pick the ONE best fit):
${arcMenu}
${endingDirectiveBlock}
${themeWorldBlock}
${intakeTriageBlock}
${vibeRules}

FILMMAKING, CAUSAL STORYTELLING & ANTI-SLOP RULES:
1. THE "BUT / THEREFORE" CAUSAL SPINE (ZERO "AND ALSO..." TRIVIA LISTS!):
   - A viewer must NEVER wonder "Wait — why are you telling me this?"
   - Scene 1 MUST open ONE sharp unresolved mystery, paradox, or stakes contrast in <= ${vSpec.maxHookWords} words (NEVER start with "In this video", "Today we'll explore", "Welcome", or a bland fun-fact!).
   - EVERY scene transition (s1->s2->s3->s4) MUST be driven by **BUT** (an obstacle, contradiction, or reversal) or **THEREFORE** (a direct causal consequence of the previous scene) — NEVER "Also...", "Now look at...", or a disconnected museum-placard side-fact!
   - RUTHLESS FACT TRIAGE: You are NOT required to include every bullet from the source facts! If a fact breaks the causal chain or distracts from answering Scene 1's opening mystery, **DROP IT** (or weave it ONLY as direct proof of the active cause-and-effect link).
2. VARIABLE HUMAN PACING (NEVER 3 IDENTICAL ROBOTIC BLOCKS!):
   - Design ${targetSceneCount} purposeful scenes with CONTRASTING rhythm:
${pacingBullets}
3. SHORT-LONG-SHORT SPOKEN RHYTHM: Vary sentence length naturally! Pair crisp 5-9 word punches with lucid 13-19 word causal explanations so every beat feels spoken by a sharp human storyteller, never a Wikipedia summary.
4. CONCRETE DETAIL WITHOUT OVERLOAD, ZERO AI SLOP:
   - FORBIDDEN CLICHÉS: NEVER use ${AI_SLOP_PHRASES.slice(0, 18).map((p) => `"${p}"`).join(", ")}.
   - SHOW-DON'T-TELL: Never narrate visual layout mechanics unless the topic itself is literally about layouts. Narrate the real-world cause, mechanism, numbers, and consequences!
${dualCodingBullet}
   - Assign "voiceTone" ("hook" | "mechanism" | "verdict") and "pauseAfterSec" (${pauseRange}).

Return STRICT JSON ONLY (no markdown fences):
{
  "recommendedThemeId": "${lockedTheme ? lockedTheme.id : (vSpec.useCasualGauge ? CASUAL_THEME_IDS.join("|") : [...PRECISION_THEME_IDS, "editorial_collage"].join("|"))}",
  "narrativeArcId": "paradox_reveal|failure_rootcause_fix|myth_vs_reality|bottleneck_unlock|system_anatomy",
  "endingArchetype": "${normEnding !== "auto" ? normEnding : ENDING_ARCHETYPE_IDS.join("|")}",
  "coreThesis": "1 plain sentence stating the ONE single insight the entire video proves (every scene serves this thesis; drop unrelated trivia).",
  "hookStrategy": "1 sentence explaining the exact opening question/paradox in Scene 1 Sentence 1.",
  "closingPayoff": "Exact final closing sentence of Scene ${targetSceneCount} (8-16 words, two-part rhythm) explicitly resolving Scene 1 Sentence 1 and coreThesis.",
  "recurringMotif": "1 concrete physical/visual thread that evolves across ALL scenes so cuts feel like one continuous film.",${vSpec.useCasualGauge ? `
  "casualGaugeSpec": {
    "label": "${sampleGaugeLabel}",
    "states": ${JSON.stringify(sampleGaugeStates)}
  },` : ""}
  "scenes": [
    {
      "id": "s1",
      "narrativeRole": "Cold-Open Hook|Mechanism Deep-Dive|Quantitative Proof|Decisive Verdict",
      "causalFromPrev": "OPEN_LOOP (for s1) | BUT: <why this complicates prev scene> | THEREFORE: <direct consequence of prev scene>",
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
  { availableAssets = [], mode = "auto", vibe = "editorial", themeId = null, intakeBudget = "balanced", endingArchetype = "auto" } = {}
) {
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const budgetKey = normalizeIntakeBudget(intakeBudget);
  const cap = INTAKE_BUDGETS[budgetKey];
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId || storyPlan?.recommendedThemeId);
  const lockedTheme = lockedThemeId ? IMPULSE_THEMES[lockedThemeId] : null;
  const resolvedEnding = selectEndingArchetype({
    requestedEnding: endingArchetype !== "auto" ? endingArchetype : (storyPlan?.endingArchetype || topicSpec?.endingArchetype || "auto"),
    narrativeArcId: storyPlan?.narrativeArcId,
    domain: topicSpec?.domain,
    title: topicSpec?.title,
    vibe: vSpec.id,
  });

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
4. FULL-BLEED EDITORIAL CHOREOGRAPHY & CONCISE LABEL DISCIPLINE (INTAKE BUDGET = "${budgetKey.toUpperCase()}"):
   - FULL-BLEED VIVID SUBJECTS (NO 20% GHOST WASHING!): Let the primary illustration, diagram, map, or physical mechanism fill the stage at rich 100% color & ink saturation across beats — build progressively via \`S.beat(i)\` reveals and in-place transformations instead of dimming hero artwork down to faint 20% ghost outlines!
   - CONCISE LABELS ONLY: Keep EVERY on-screen label <= 4 words and keep <= ${cap.maxActiveWords} active printed words / <= ${cap.maxActiveLabels} active labels on screen at any moment! Show concepts with lush illustrations, diagrams, and live motion instead of printed prose sentences.`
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
${vibeSectionNum}. "PUNCHY" CLEAN-FRAME PATTERN-INTERRUPT CHOREOGRAPHY (ZERO TOP-RIGHT GAUGE BOXES!):
   - CLEAN DISTRACTION-FREE CORNERS: Keep the top-right corner completely clear — do NOT add a floating \`api.casualGauge\` status meter box or corner mini-map inset! Let the bespoke editorial artwork own the frame cleanly.
   - CRISP PATTERN INTERRUPTS: Use \`api.microPunch\` and selective \`api.stampSlam\` selectively on key payoff beats in clean negative space — NEVER cluttering active text or straddling borders!`
      : "";

  return `You are a Principal Film Cinematographer & Visual Art Director (Pass 1B of Impulse's Writers' Room · Vibe = "${vSpec.id}").
The Story Architect has locked a high-detail, zero-slop narrative script. Do NOT alter the spoken narration words! Your job is to direct full-bleed visual cinematography, format selection, color discipline, match-cut continuity, and crisp 3-layer visual staging across Desktop 16:9, Tablet 4:3, and Mobile 9:16.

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
   - Hero Focal Layer (100% contrast & vivid color): ONE unmistakable dominant full-bleed visual illustration or transformation per scene — keep hero subjects rich, saturated, and legible across beats (never boxed into timid mini-widgets or washed down to 20% ghost wireframes).
2. HOLISTIC STYLE-TONE CONGRUENCE & COLOR DISCIPLINE:
   - Lock the exact paper/backdrop, ink, typography, accent palette, and gauge style ("${gaugeStyleHint}") of the chosen visual world across EVERY scene (no rainbow palettes, no emoji spam, no generic card-soup, and ZERO mood mismatch!).
3. ASSET-LOCKED STORYBOARD & MATCH-CUT CONTINUITY ("${resolvedEnding.id}" — ${resolvedEnding.name}):
   - CORE THESIS LOCK: "${storyPlan.coreThesis || topicSpec.title}" — keep EVERY scene visually unified around this ONE thesis!
   - SHARED HERO ASSET BIBLE (CRITICAL — ZERO VISUAL DRIFT ACROSS CUTS!): Whenever a primary visual subject (artwork, machine, molecule, building, map, or physical object) appears in 2 or more scenes, define it ONCE inside \`heroAssets\` with exact \`canonicalSpecs\` (exact item counts, proportions, silhouette, key landmarks — e.g. "exact 3 concentric rotor stages with 8 blades each, never 2 or 4") and named controllable \`layers\` (e.g., \`["backdrop", "chassis", "fluidPath", "primaryAccent", "fineDetails", "annotations"]\`). Impulse authors that canonical master SVG plate ONCE in Stage 2.5 and injects it via \`api.hero(id)\` so every scene mounts the EXACT SAME illustration instead of redrawing conflicting versions!
   - UNIFORM HEADER LOCK: Choose ONE consistent \`headerLock\` format across ALL scenes (e.g. "PLATE 01 · TITLE" or "01 · TITLE" or "NONE") so prefixes never shift between scenes!
   - ANCHORED MATCH-CUTS: Give each scene explicit \`entryAnchor\` and \`exitAnchor\` (\`{ motif, xPct, yPct, scale }\` in 0..100 stage coordinates) so cuts hand off smoothly across scenes!
   - FINAL SCENE ENDING RULE (ZERO HALF-GHOSTED ENDINGS, ZERO 2-BOX FALLBACKS & ZERO VISUAL TOPIC DRIFT!): Visually close Scene 1's exact opening subject & "${storyPlan.closingPayoff || "closing payoff"}" — ${resolvedEnding.autoUnDim ? "on the final scene's closing beat, dissolve any split comparison boxes into ONE unified, full-bleed composed closing illustration at 100% clarity (never leave earlier panels stranded at 20% opacity or trapped inside two stiff boxes!) and ease ambient motion smoothly into a calm, composed hold frame." : resolvedEnding.id === "open_horizon" ? "on the final scene's closing beat, clear analytical clutter cleanly to 0% opacity into calm negative space around the single central visual motif rather than leaving half-dimmed 20% ghost leftovers." : "on the final scene's closing beat, transition cleanly via a native world-matched SVG wipe into a centered closing motif + short 3-5 word mark with calm stillness."}${intakeCineBlock}${vibeCineRules}

Return STRICT JSON ONLY (no markdown fences):
{
  "chosenThemeId": "${lockedTheme ? lockedTheme.id : ALL_THEME_IDS.join("|")}",
  "themeRationale": "1-2 sentences.",
  "headerLock": "PLATE 01 · TITLE | 01 · TITLE | NONE (ONE uniform format used verbatim in every scene)",
  "visualIdentity": {
    "headerStyle": "e.g. Archival small-caps kicker over hairline rule — identical across every scene",
    "chromeStyle": "e.g. Full-bleed carved contours on warm cream stock, zero card soup",
    "accentPrimary": "${lockedTheme ? lockedTheme.toneLock.accentPrimary : "#0f766e"}",
    "accentSecondary": "${lockedTheme ? lockedTheme.toneLock.accentSecondary : "#d97706"}",
    "alertColor": "${lockedTheme ? lockedTheme.toneLock.alertColor : "#e11d48"}",
    "recurringMotif": "${String(storyPlan.recurringMotif || "").replace(/"/g, "'")}"
  },
  "heroAssets": [
    {
      "id": "lowercase_snake_id",
      "name": "Human-readable name of the shared master SVG artwork/subject",
      "viewBox": "0 0 960 540",
      "canonicalSpecs": [
        "Exact visual invariant 1 (exact counts, proportions, silhouette)",
        "Exact visual invariant 2 (key landmarks & signature details)"
      ],
      "layers": ["bgLayer", "baseArtwork", "highlightOverlay", "detailLayer"],
      "usedInScenes": ["s1", "s2", "s3"]
    }
  ],
  "sceneDirection": [
    {
      "id": "s1",
      "layout": "${NATIVE_FORMAT_IDS.join("|")}",
      "heroAssetId": "lowercase_snake_id or null if this scene needs no shared hero rig",
      "heroLayerDirectives": "Which layers of the shared hero rig start visible, fade, shift, or zoom on each beat (so every cut preserves identical geometry)",
      "entryAnchor": { "motif": "recurring subject or motif", "xPct": 50, "yPct": 50, "scale": 1.0 },
      "exitAnchor": { "motif": "recurring subject or motif", "xPct": 50, "yPct": 50, "scale": 1.0 },
      "cameraIntent": "Exact visual staging, single-focal-zone hierarchy, and in-place transformation plan.",
      "groundDetails": "Specific schematic background craft matching the chosen visual world.",
      "motifBridge": "How the recurring visual motif carries cleanly from exitAnchor into the next scene's entryAnchor.",
      "beatChoreography": [
        { "beatIdx": 0, "slotIdx": 0, "motionVerb": "draw|morph|flow|zoom|explode|simulate|highlight|settle", "action": "Exact high-detail visual action synced to this beat." }
      ]
    }
  ]
}`;
}
