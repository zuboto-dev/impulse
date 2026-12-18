/**
 * impulse/src/context-rebuilder.mjs — Stage 0 Context Rebuilding & Multi-Part Series Splitter (Apache-2.0)
 *
 * Reconstructs learner prerequisites and narrative scope BEFORE Stage 1A Story Architect runs:
 * - Concise 1-arc topics (<= 1 mental model) stay 1 complete 60-75s film with ZERO extra LLM latency.
 * - Oversized / multi-arc topics or long reports (e.g. 5+ independent mechanisms or >=700w reports)
 *   automatically divide into 2-4 linked, self-contained 55-70s episodes sharing ONE visual world,
 *   prerequisite progression (Ep N builds cleanly on Ep N-1), and a unified Series Playlist Player.
 */
import { callImpulseModel, normalizeAgentSpec } from "./adapters.mjs";
import { IMPULSE_THEMES, normalizeThemeId, assertReferenceFree } from "./themes.mjs";
import { ENDING_ARCHETYPE_IDS, normalizeEndingArchetype, normalizeVibe } from "./story-craft.mjs";

export const SPLIT_MODES = Object.freeze(["auto", "single", "series"]);

const SCOPE_STOPWORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "was", "one", "our", "out",
  "has", "his", "how", "its", "may", "new", "now", "old", "see", "two", "way", "who", "did", "get",
  "that", "this", "with", "from", "they", "them", "been", "were", "what", "when", "where", "which",
  "while", "into", "about", "just", "more", "most", "some", "only", "very", "also", "then", "than",
  "your", "every", "each", "once", "make", "made", "over", "under", "through", "because", "before",
  "after", "still", "never", "always", "could", "would", "should", "there", "these", "those", "here",
  "same", "both", "even", "their", "other", "first", "last", "many", "much", "such", "does", "done",
  "will", "have", "onto", "upon", "back", "down", "around", "across", "between", "within", "without",
  "inside", "behind", "beside", "until", "since", "during", "being", "becomes", "became", "become",
  "roughly", "nearly", "about", "most", "viewers", "people", "later", "using", "used", "uses",
]);

export function normalizeSplitMode(raw = "auto") {
  if (raw === false || raw === null) return "single";
  const s = String(raw ?? "auto").trim().toLowerCase();
  if (!s || s === "auto" || s === "default" || s === "smart") return "auto";
  if (s === "single" || s === "one" || s === "off" || s === "none" || s === "false" || s === "no") return "single";
  if (s === "series" || s === "multi" || s === "split" || s === "parts" || s === "episodes" || s === "true") return "series";
  throw new Error(`Unsupported split mode "${raw}". Use "auto", "single", or "series".`);
}

function countWords(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

function stemToken(raw) {
  let w = String(raw || "").toLowerCase();
  if (w.length >= 6 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length >= 5 && /(?:ches|shes|xes|zes|sses)$/.test(w)) w = w.slice(0, -2);
  else if (w.length >= 4 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) w = w.slice(0, -1);
  return w;
}

function tokenizeFact(text) {
  const tokens = String(text || "")
    .normalize("NFKC")
    .replace(/['’]s\b/g, "")
    .split(/[^a-zA-Z0-9\p{L}\p{N}]+/u)
    .filter(Boolean);
  const out = new Set();
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) continue;
    const lower = tok.toLowerCase();
    if (lower.length < 3 || SCOPE_STOPWORDS.has(lower)) continue;
    const st = stemToken(lower);
    if (st.length >= 3 && !SCOPE_STOPWORDS.has(st)) out.add(st);
  }
  return out;
}

function jaccard(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function clusterFactTokens(tokenSets, linkThreshold = 0.14) {
  const n = tokenSets.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const unite = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  let pairCount = 0;
  let pairSum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sim = jaccard(tokenSets[i], tokenSets[j]);
      pairSum += sim;
      pairCount++;
      if (sim >= linkThreshold) unite(i, j);
    }
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(i);
  }
  return {
    clusters: [...groups.values()],
    distinctArcClusters: groups.size,
    avgPairwiseOverlap: pairCount > 0 ? Number((pairSum / pairCount).toFixed(3)) : 1,
  };
}

function stripFences(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) return m[1].trim();
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

function parseJsonLoose(raw) {
  const cleaned = stripFences(raw);
  try {
    return JSON.parse(cleaned);
  } catch {
    const s = cleaned.indexOf("{");
    const e = cleaned.lastIndexOf("}");
    if (s >= 0 && e > s) return JSON.parse(cleaned.slice(s, e + 1));
    throw new Error("Invalid JSON from Stage 0 Context Rebuilder");
  }
}

/**
 * Deterministic $0 Story Scope & Prerequisite Density Analyzer.
 * Decides whether a topic fits 1 complete 60-75s video or spans multiple distinct conceptual arcs
 * that would starve the ending if crammed into a single 60-second short.
 */
export function analyzeStoryScope(topicSpec = {}, { splitMode = "auto", maxEpisodes = 3 } = {}) {
  const mode = normalizeSplitMode(splitMode);
  const capEpisodes = Math.max(2, Math.min(4, Number(maxEpisodes) || 3));
  const facts = Array.isArray(topicSpec?.facts) ? topicSpec.facts.map((f) => String(f || "").trim()).filter(Boolean) : [];
  const factCount = facts.length;
  const totalFactWords = facts.reduce((sum, f) => sum + countWords(f), 0);
  const labeledFactCount = facts.filter((f) => /^[^:]{3,48}:\s+/.test(f)).length;
  const tokenSets = facts.map(tokenizeFact);
  const { clusters, distinctArcClusters, avgPairwiseOverlap } = clusterFactTokens(tokenSets, 0.14);

  const meta = topicSpec?._ingestMeta || topicSpec?.ingestMeta || topicSpec?.sourceMeta || {};
  const sourceWordCount = Number(meta.rawWordCount || meta.wordCount || meta.sourceWordCount || 0) || 0;
  const sourceSectionCount = Number(meta.sectionCount || (Array.isArray(meta.sections) ? meta.sections.length : 0) || 0) || 0;

  const reasons = [];
  let naturalEpisodes = 1;

  // Detect multi-arc stories that starve endings when forced into 135 words / 60s
  const wideMultiPillar =
    factCount >= 5 &&
    distinctArcClusters >= 4 &&
    totalFactWords >= 145 &&
    avgPairwiseOverlap < 0.045 &&
    (labeledFactCount >= 3 || avgPairwiseOverlap < 0.025);
  const highFactMass = factCount >= 6 && totalFactWords >= 180;
  const denseMultiCluster = totalFactWords >= 225 && distinctArcClusters >= 3;
  const longIngestedDoc = sourceWordCount >= 700 && sourceSectionCount >= 4;

  if (wideMultiPillar) reasons.push(`${distinctArcClusters} distinct conceptual arcs across ${factCount} facts (${totalFactWords}w, low lexical overlap=${avgPairwiseOverlap})`);
  if (highFactMass) reasons.push(`high verified fact load (${factCount} facts, ${totalFactWords}w)`);
  if (denseMultiCluster) reasons.push(`dense multi-cluster brief (${totalFactWords}w across ${distinctArcClusters} clusters)`);
  if (longIngestedDoc) reasons.push(`long multi-section source document (${sourceWordCount}w across ${sourceSectionCount} sections)`);

  if (wideMultiPillar || highFactMass || denseMultiCluster || longIngestedDoc) {
    naturalEpisodes = 2;
    if (
      (factCount >= 8 && totalFactWords >= 340 && distinctArcClusters >= 5) ||
      (sourceWordCount >= 1800 && sourceSectionCount >= 6)
    ) {
      naturalEpisodes = Math.min(capEpisodes, 3);
    }
    if (
      capEpisodes >= 4 &&
      ((factCount >= 11 && totalFactWords >= 480 && distinctArcClusters >= 7) || (sourceWordCount >= 3200 && sourceSectionCount >= 9))
    ) {
      naturalEpisodes = 4;
    }
  }

  let recommendedEpisodes = naturalEpisodes;
  let shouldSplit = false;

  if (mode === "single") {
    shouldSplit = false;
    recommendedEpisodes = 1;
    reasons.length = 0;
    reasons.push("splitMode=single forced 1 unified video");
  } else if (mode === "series") {
    shouldSplit = factCount >= 2;
    recommendedEpisodes = shouldSplit ? Math.max(2, Math.min(capEpisodes, Math.min(factCount, Math.max(2, naturalEpisodes)))) : 1;
    if (reasons.length === 0) reasons.push(`splitMode=series requested (${recommendedEpisodes} episodes)`);
  } else {
    shouldSplit = naturalEpisodes >= 2;
    recommendedEpisodes = Math.min(capEpisodes, naturalEpisodes);
    if (!shouldSplit) reasons.push(`concise single-arc scope (${factCount} facts, ${totalFactWords}w, ${distinctArcClusters} cluster${distinctArcClusters === 1 ? "" : "s"}) fits 1 complete 60-75s film`);
  }

  return {
    splitMode: mode,
    shouldSplit,
    recommendedEpisodes,
    maxEpisodes: capEpisodes,
    factCount,
    totalFactWords,
    labeledFactCount,
    distinctArcClusters,
    avgPairwiseOverlap,
    sourceWordCount,
    sourceSectionCount,
    clusters,
    reasons,
  };
}

export function buildContextRebuilderPrompt(
  topicSpec,
  scope,
  { maxEpisodes = 3, splitMode = "auto", vibe = "editorial", themeId = null } = {}
) {
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId);
  const facts = Array.isArray(topicSpec.facts) ? topicSpec.facts : [];
  const targetEps = Math.max(2, Math.min(maxEpisodes, scope.recommendedEpisodes || 2));
  const modeRule =
    splitMode === "series"
      ? `MANDATORY SERIES DIVISION: You MUST return "mode": "series" with ${targetEps} linked episodes (2..${maxEpisodes}).`
      : `DECIDE "mode": "series" (recommended: ${targetEps} episodes, 2..${maxEpisodes}) if cramming these facts into one 60-second video would rush prerequisites or starve the closing payoff — OR "mode": "single" ONLY if all facts genuinely form one tight 135-word mechanism.`;

  return `You are Stage 0 Context Rebuilder & Series Architect for Impulse (an editorial short-form visual explainer engine).
Your job happens BEFORE any script is written:
1. RECONSTRUCT MISSING CONTEXT & PREREQUISITES: Look at the audience background ("learnerContext") and all Verified Facts. Identify what the viewer already assumes and which foundational mechanisms must be understood FIRST so no viewer ever wonders "Wait — why are you telling me this?"
2. PREVENT RUSHED / PREMATURE ENDINGS: A single 60-second short can only teach ONE deep mental model cleanly (~125-155 spoken words). When a topic contains multiple rich arcs (e.g., an origin/chemistry mystery + a hidden visual drama + a cultural impact), cramming them into 60 seconds starves the payoff to 3 seconds. Instead, divide the story along natural prerequisite boundaries into ${targetEps} self-contained 55-70s episodes!
3. LOCK SERIES CONTINUITY: Every episode shares ONE visual world (themeId), ONE recurring visual motif, and an explicit causal handoff ("prerequisiteFromPrev" + "bridgeToNext") — while EACH episode answers its own complete question with a satisfying ending (zero cliffhanger frustration!).

TOPIC TITLE: ${topicSpec.title}
DOMAIN: ${topicSpec.domain || "General Explainer"}
SOURCE LABEL: ${topicSpec.sourceLabel || topicSpec.title}
VIBE: ${normalizeVibe(vibe)}
${lockedThemeId ? `LOCKED THEME ID: ${lockedThemeId}\n` : ""}${topicSpec.learnerContext ? `AUDIENCE & CONTEXT: ${topicSpec.learnerContext}\n` : ""}
SCOPE TELEMETRY: ${scope.factCount} facts (${scope.totalFactWords} words), ${scope.distinctArcClusters} conceptual clusters, avg overlap=${scope.avgPairwiseOverlap}.
${modeRule}

VERIFIED FACTS (1-indexed — assign EVERY key fact to the exact episode where it belongs; never invent fake numbers!):
${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}

RULES FOR EACH EPISODE:
- Every episode MUST own 1 distinct, unmistakable causal question ("coreQuestion") and 2..4 verified facts ("factIndices", 1-based).
- Partition facts in natural prerequisite order: Episode 1 establishes the foundational surprise/mechanism; Episode 2+ builds directly on what Episode 1 proved ("prerequisiteFromPrev") and unpacks the deeper visual/human/cultural payoff with full 60-second breathing room!
- NEVER duplicate the same core fact across two episodes as main content — briefly reference what Ep N-1 established via "prerequisiteFromPrev" instead.
- Set "sceneCount": 3 or 4 per episode (prefer 4 for major documentary arcs, 3 for crisp focused chapters).
- Pick the best native "endingArchetype" per episode from: ${ENDING_ARCHETYPE_IDS.join(", ")} (e.g., "open_horizon" or "systems_zoomout" on Ep 1..N-1; "bookend_mirror" or "practical_button" on the final episode to close the full series cleanly!).

Return STRICT JSON ONLY (no markdown fences):
{
  "mode": "series",
  "rationale": "1-2 concise sentences explaining why this episode split prevents rushed endings and clarifies prerequisites.",
  "rebuiltContext": {
    "assumedBackground": "What the viewer already recognizes or assumes coming in.",
    "missingPrerequisites": ["Prerequisite concept 1", "Prerequisite concept 2"],
    "macroQuestion": "The overarching question answered across the complete series."
  },
  "seriesBible": {
    "seriesTitle": "Clean series title",
    "themeId": "${lockedThemeId || "illustrated_field_manual"}",
    "recurringMotif": "One concrete visual thread shared across ALL episodes for documentary continuity.",
    "visualContinuityNote": "1 concise sentence keeping typography, palette, and framing consistent across episodes."
  },
  "episodes": [
    {
      "episodeNumber": 1,
      "title": "Episode 1 crisp title (<= 58 chars)",
      "subtitle": "Part 1 of ${targetEps} · Short chapter role",
      "coreQuestion": "The ONE specific question Episode 1 answers completely.",
      "prerequisiteFromPrev": "Viewer's everyday intuition (no prior episode needed).",
      "bridgeToNext": "1 crisp sentence showing what curiosity naturally opens Episode 2 (omit or empty string on the final episode).",
      "endingArchetype": "systems_zoomout",
      "sceneCount": 4,
      "factIndices": [1, 2]
    }
  ]
}`;
}

function slugifyId(raw, fallback = "video") {
  const s = String(raw || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return s || fallback;
}

function buildEpisodeTopicSpec(baseTopic, epRaw, { epIdx, totalEps, seriesBible, rebuiltContext, fallbackFacts, allowRawFacts = false }) {
  const baseSlug = slugifyId(baseTopic.id || baseTopic.title, "video");
  const allFacts = Array.isArray(baseTopic.facts) ? baseTopic.facts : [];
  let epFacts = [];
  if (Array.isArray(epRaw.factIndices) && epRaw.factIndices.length > 0) {
    const seen = new Set();
    for (const rawIdx of epRaw.factIndices) {
      const idx = Number(rawIdx) - 1;
      if (Number.isInteger(idx) && idx >= 0 && idx < allFacts.length && !seen.has(idx)) {
        seen.add(idx);
        epFacts.push(allFacts[idx]);
      }
    }
  }
  // Only deterministic fallback may supply raw facts; LLM plans MUST reference verified factIndices only!
  if (epFacts.length === 0 && allowRawFacts && Array.isArray(epRaw.facts) && epRaw.facts.length > 0) {
    epFacts = epRaw.facts.map((f) => String(f || "").trim()).filter(Boolean);
  }
  if (epFacts.length === 0) epFacts = fallbackFacts;

  const isFinalEp = epIdx === totalEps - 1;
  const lockedThemeId = normalizeThemeId(baseTopic.preferredThemeId || seriesBible?.themeId) || baseTopic.preferredThemeId || undefined;
  const endingArchetype = normalizeEndingArchetype(epRaw.endingArchetype);
  const sceneCount = Math.max(3, Math.min(4, Number(epRaw.sceneCount) || (epFacts.length >= 3 ? 4 : 3)));

  // Preserve preferredLayouts only if episode sceneCount matches or slice cleanly
  let preferredLayouts;
  if (Array.isArray(epRaw.preferredLayouts) && epRaw.preferredLayouts.length >= sceneCount) {
    preferredLayouts = epRaw.preferredLayouts.slice(0, sceneCount);
  } else if (Array.isArray(baseTopic.preferredLayouts) && baseTopic.preferredLayouts.length >= sceneCount) {
    // Rotate starting format slightly between episodes so Ep 1 and Ep 2 feel visually fresh within the same world
    const rot = epIdx % baseTopic.preferredLayouts.length;
    const rotated = [...baseTopic.preferredLayouts.slice(rot), ...baseTopic.preferredLayouts.slice(0, rot)];
    preferredLayouts = rotated.slice(0, sceneCount);
  }

  const seriesContext = {
    seriesTitle: seriesBible?.seriesTitle || baseTopic.title,
    episodeNumber: epIdx + 1,
    episodeCount: totalEps,
    isFinalEpisode: isFinalEp,
    subtitle: String(epRaw.subtitle || `Part ${epIdx + 1} of ${totalEps}`).trim(),
    coreQuestion: String(epRaw.coreQuestion || epRaw.title || baseTopic.title).trim(),
    prerequisiteFromPrev: String(
      epRaw.prerequisiteFromPrev ||
      (epIdx === 0 ? (rebuiltContext?.assumedBackground || "Viewer's everyday intuition.") : `Builds directly on Part ${epIdx}.`)
    ).trim(),
    bridgeToNext: isFinalEp ? "" : String(epRaw.bridgeToNext || "").trim(),
    seriesMotif: String(seriesBible?.recurringMotif || "").trim(),
    visualContinuityNote: String(seriesBible?.visualContinuityNote || "").trim(),
    assumedBackground: String(rebuiltContext?.assumedBackground || "").trim(),
    missingPrerequisites: Array.isArray(rebuiltContext?.missingPrerequisites) ? rebuiltContext.missingPrerequisites : [],
  };

  const epLearnerCtx = [
    baseTopic.learnerContext || "",
    `Series Episode ${epIdx + 1}/${totalEps} (${seriesContext.seriesTitle}).`,
    `Viewer already knows: ${seriesContext.prerequisiteFromPrev}`,
    `This episode's sole question: ${seriesContext.coreQuestion}`,
    seriesContext.bridgeToNext ? `After fully resolving this episode's arc, close with a natural curiosity bridge to Part ${epIdx + 2}: ${seriesContext.bridgeToNext}` : "Final episode of the series: deliver a deeply earned, complete resolution paying off the full arc.",
  ].filter(Boolean).join(" ");

  return {
    ...baseTopic,
    id: `${baseSlug}_ep${epIdx + 1}`,
    title: String(epRaw.title || `${baseTopic.title} — Part ${epIdx + 1}`).trim(),
    sceneCount,
    preferredThemeId: lockedThemeId,
    preferredLayouts,
    endingArchetype: endingArchetype !== "auto" ? endingArchetype : (isFinalEp ? "bookend_mirror" : "open_horizon"),
    learnerContext: epLearnerCtx,
    facts: epFacts,
    seriesContext,
  };
}

/**
 * Deterministic zero-LLM episode splitter (used for offline tests and resilient fallback).
 * Preserves chronological/prerequisite order across balanced episodes with zero dropped facts.
 */
export function buildDeterministicSeriesPlan(topicSpec, scope, { themeId = null, vibe = "editorial" } = {}) {
  const facts = Array.isArray(topicSpec.facts) ? topicSpec.facts.map((f) => String(f || "").trim()).filter(Boolean) : [];
  const epCount = Math.max(2, Math.min(scope.maxEpisodes || 3, scope.recommendedEpisodes || 2, Math.max(2, facts.length)));
  const lockedThemeId = normalizeThemeId(themeId || topicSpec.preferredThemeId) || "illustrated_field_manual";

  // Partition facts contiguously so chronological/prerequisite flow stays intact
  const partitions = [];
  let cursor = 0;
  for (let i = 0; i < epCount; i++) {
    const remainingFacts = facts.length - cursor;
    const remainingEps = epCount - i;
    const take = Math.max(1, Math.ceil(remainingFacts / remainingEps));
    partitions.push(facts.slice(cursor, cursor + take));
    cursor += take;
  }

  const labelOf = (fact, idx) => {
    const m = String(fact || "").match(/^([^:]{3,42}):/);
    return m ? m[1].trim() : `Chapter ${idx + 1}`;
  };

  const seriesBible = {
    seriesTitle: topicSpec.title,
    themeId: lockedThemeId,
    vibe: normalizeVibe(vibe || topicSpec.vibe || "editorial"),
    recurringMotif: `A continuous domain visual anchor carried from Part 1 through Part ${epCount} of ${topicSpec.title}.`,
    visualContinuityNote: `Lock ${lockedThemeId} palette, typography, and hairline geometry across all ${epCount} episodes.`,
  };

  const rebuiltContext = {
    assumedBackground: topicSpec.learnerContext || `General reader familiar with the surface idea of ${topicSpec.title}.`,
    missingPrerequisites: partitions.map((grp, i) => labelOf(grp[0], i)),
    macroQuestion: `How do the linked mechanisms behind ${topicSpec.title} work together?`,
  };

  const episodes = partitions.map((grp, idx) => {
    const headLabel = labelOf(grp[0], idx);
    const nextLabel = idx + 1 < partitions.length ? labelOf(partitions[idx + 1][0], idx + 1) : "";
    const isFinal = idx === partitions.length - 1;
    const epRaw = {
      episodeNumber: idx + 1,
      title: `${topicSpec.title} · Part ${idx + 1}: ${headLabel}`,
      subtitle: `Part ${idx + 1} of ${epCount} · ${headLabel}`,
      coreQuestion: `How does ${headLabel.toLowerCase()} drive ${topicSpec.title}?`,
      prerequisiteFromPrev: idx === 0
        ? rebuiltContext.assumedBackground
        : `Part ${idx} already established ${labelOf(partitions[idx - 1][0], idx - 1)}.`,
      bridgeToNext: isFinal ? "" : `Next in Part ${idx + 2}: how this unlocks ${nextLabel.toLowerCase()}.`,
      endingArchetype: isFinal ? "bookend_mirror" : "open_horizon",
      sceneCount: grp.length >= 3 ? 4 : 3,
      facts: grp,
    };
    return buildEpisodeTopicSpec(topicSpec, epRaw, {
      epIdx: idx,
      totalEps: epCount,
      seriesBible,
      rebuiltContext,
      fallbackFacts: grp,
      allowRawFacts: true,
    });
  });

  return {
    mode: "series",
    rationale: `Divided ${facts.length} verified facts (${scope.totalFactWords}w) into ${epCount} balanced prerequisite-ordered episodes so every chapter earns its full payoff.`,
    rebuiltContext,
    seriesBible,
    episodes,
    plannerSec: 0,
    deterministicFallback: true,
  };
}

/**
 * Stage 0 Context Rebuilder & Multi-Part Series Planner.
 * - Zero latency overhead on single-arc topics (returns immediately when shouldSplit is false).
 * - Uses the configured story/director model (or deterministic offline fallback) to divide dense
 *   topics/reports into 2-4 prerequisite-ordered episodes sharing one locked visual world.
 */
export async function rebuildContextAndPlanSeries(topicSpec, opts = {}) {
  const splitMode = normalizeSplitMode(opts.split ?? opts.splitMode ?? topicSpec?.splitMode ?? "auto");
  const maxEpisodes = Math.max(2, Math.min(4, Number(opts.maxEpisodes ?? topicSpec?.maxEpisodes) || 3));
  const vibe = normalizeVibe(opts.vibe || topicSpec?.vibe || "editorial");
  const themeId = normalizeThemeId(opts.theme || opts.themeId || topicSpec?.preferredThemeId);

  const analysis = opts._preScope || analyzeStoryScope(topicSpec, { splitMode, maxEpisodes });

  if (!analysis.shouldSplit) {
    return {
      mode: "single",
      rationale: analysis.reasons.join("; "),
      analysis,
      rebuiltContext: {
        assumedBackground: topicSpec?.learnerContext || "",
        missingPrerequisites: [],
        macroQuestion: topicSpec?.title || "",
      },
      seriesBible: null,
      episodes: [topicSpec],
      plannerSec: 0,
    };
  }

  if (opts.offline === true) {
    const det = buildDeterministicSeriesPlan(topicSpec, analysis, { themeId, vibe });
    return { ...det, analysis };
  }

  const plannerSpec = normalizeAgentSpec(opts.storyAgent || opts.directorAgent || opts.agent || "claude:opus:low");
  const prompt = buildContextRebuilderPrompt(topicSpec, analysis, { maxEpisodes, splitMode, vibe, themeId });
  assertReferenceFree(prompt, `impulse_ctx_rebuild_${slugifyId(topicSpec.id || topicSpec.title)}`);

  try {
    const res = await callImpulseModel(prompt, plannerSpec, `ctx_rebuild_${slugifyId(topicSpec.id || topicSpec.title)}`);
    if (opts.perf) {
      opts.perf.recordLlmCall({
        stage: "stage0_context_rebuild",
        agentSpec: plannerSpec,
        promptChars: prompt.length,
        responseChars: (res.text || "").length,
        sec: res.sec,
      });
    }
    const parsed = parseJsonLoose(res.text);
    const chosenMode = splitMode === "series" ? "series" : (String(parsed?.mode || "series").toLowerCase() === "single" ? "single" : "series");

    if (chosenMode === "single" || !Array.isArray(parsed?.episodes) || parsed.episodes.length < 2) {
      if (splitMode === "series") {
        const det = buildDeterministicSeriesPlan(topicSpec, analysis, { themeId, vibe });
        return { ...det, analysis, plannerSec: res.sec };
      }
      const enriched = {
        ...topicSpec,
        learnerContext: [
          topicSpec.learnerContext || "",
          parsed?.rebuiltContext?.assumedBackground ? `Viewer context: ${parsed.rebuiltContext.assumedBackground}` : "",
        ].filter(Boolean).join(" "),
      };
      return {
        mode: "single",
        rationale: String(parsed?.rationale || "Stage 0 Context Rebuilder confirmed topic fits one complete unified episode.").trim(),
        analysis,
        rebuiltContext: parsed?.rebuiltContext || { assumedBackground: topicSpec.learnerContext || "", missingPrerequisites: [], macroQuestion: topicSpec.title },
        seriesBible: null,
        episodes: [enriched],
        plannerSec: res.sec,
      };
    }

    const rawEps = parsed.episodes.slice(0, maxEpisodes);
    const totalFacts = Array.isArray(topicSpec.facts) ? topicSpec.facts.length : 0;
    // Strict verified-fact partition invariant: every original fact must be assigned via valid 1-based factIndices
    // exactly once across episodes, with zero empty episodes and zero dropped/invented facts!
    const assigned = new Set();
    let validPartition = rawEps.length >= 2;
    const cleanedIndicesPerEp = [];
    for (const epRaw of rawEps) {
      if (!Array.isArray(epRaw?.factIndices) || epRaw.factIndices.length === 0) {
        validPartition = false;
        break;
      }
      const epSet = [];
      for (const rawIdx of epRaw.factIndices) {
        const idx = Number(rawIdx);
        if (!Number.isInteger(idx) || idx < 1 || idx > totalFacts || assigned.has(idx)) {
          validPartition = false;
          break;
        }
        assigned.add(idx);
        epSet.push(idx);
      }
      if (!validPartition || epSet.length === 0) {
        validPartition = false;
        break;
      }
      cleanedIndicesPerEp.push(epSet);
    }
    if (totalFacts > 0 && assigned.size !== totalFacts) {
      validPartition = false;
    }

    const detBackup = buildDeterministicSeriesPlan(topicSpec, { ...analysis, recommendedEpisodes: rawEps.length }, { themeId, vibe });
    if (!validPartition) {
      console.warn(`[Impulse:stage0] LLM episode partition failed exact fact-coverage check (${assigned.size}/${totalFacts} facts); using deterministic prerequisite split.`);
      return { ...detBackup, analysis, plannerSec: res.sec };
    }

    const seriesBible = {
      seriesTitle: String(parsed.seriesBible?.seriesTitle || topicSpec.title).trim(),
      themeId: normalizeThemeId(themeId || topicSpec.preferredThemeId || parsed.seriesBible?.themeId) || detBackup.seriesBible.themeId,
      vibe,
      recurringMotif: String(parsed.seriesBible?.recurringMotif || detBackup.seriesBible.recurringMotif).trim(),
      visualContinuityNote: String(parsed.seriesBible?.visualContinuityNote || detBackup.seriesBible.visualContinuityNote).trim(),
    };
    const rebuiltContext = {
      assumedBackground: String(parsed.rebuiltContext?.assumedBackground || detBackup.rebuiltContext.assumedBackground).trim(),
      missingPrerequisites: Array.isArray(parsed.rebuiltContext?.missingPrerequisites) ? parsed.rebuiltContext.missingPrerequisites : [],
      macroQuestion: String(parsed.rebuiltContext?.macroQuestion || detBackup.rebuiltContext.macroQuestion).trim(),
    };

    const episodes = rawEps.map((epRaw, idx) =>
      buildEpisodeTopicSpec(topicSpec, { ...epRaw, factIndices: cleanedIndicesPerEp[idx] }, {
        epIdx: idx,
        totalEps: rawEps.length,
        seriesBible,
        rebuiltContext,
        fallbackFacts: detBackup.episodes[Math.min(idx, detBackup.episodes.length - 1)].facts,
        allowRawFacts: false,
      })
    );

    return {
      mode: "series",
      rationale: String(parsed.rationale || detBackup.rationale).trim(),
      analysis,
      rebuiltContext,
      seriesBible,
      episodes,
      plannerSec: res.sec,
    };
  } catch (err) {
    console.warn(`[Impulse:stage0] Context Rebuilder LLM fallback (${err.message}); using deterministic prerequisite split.`);
    const det = buildDeterministicSeriesPlan(topicSpec, analysis, { themeId, vibe });
    return { ...det, analysis };
  }
}
