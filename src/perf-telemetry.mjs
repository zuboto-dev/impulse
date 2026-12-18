/**
 * impulse/src/perf-telemetry.mjs — Impulse Performance, Throughput & Cost Telemetry (Apache-2.0)
 *
 * Zero dependencies. Measures all three pillars of Impulse's performance contract:
 *   1. Latency    — per-stage wall timings, total wall seconds, time-to-first-playable-scene
 *   2. Throughput — single-stream & multi-video batch videos/min, videos/hour, speedup vs. serial
 *   3. Efficiency — exact token estimates, TTS cache hit rate, API-equivalent vs. incremental cash USD,
 *                   and $0 parity for local/Ollama and flat-rate CLI subscriptions.
 */
import { normalizeAgentSpec, parseAgentSpec } from "./adapters.mjs";

/**
 * Published list pricing (USD per 1M input / output tokens) and billing mode metadata.
 *
 * billingMode:
 *   - "subscription-cli" : Flat-rate local CLI subscription (claude, codex, gemini-cli).
 *                          apiEquivalentCostUsd tracks published list value; incrementalCashCostUsd = $0.
 *   - "api"              : Direct metered REST API (anthropic, openai, gemini, gemini-api).
 *                          incrementalCashCostUsd === apiEquivalentCostUsd.
 *   - "local-free"       : Local self-hosted model (ollama, local, openai-compat).
 *                          Both apiEquivalentCostUsd and incrementalCashCostUsd are $0.
 */
export const MODEL_PRICING_TABLE = Object.freeze({
  // Subscription CLI providers ($0 incremental cash; published API-equivalent list rates)
  "claude:opus": Object.freeze({
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Claude Opus (CLI)",
  }),
  "claude:sonnet": Object.freeze({
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    billingMode: "subscription-cli",
    tier: "balanced",
    label: "Claude Sonnet (CLI)",
  }),
  "claude:haiku": Object.freeze({
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    billingMode: "subscription-cli",
    tier: "fast",
    label: "Claude Haiku (CLI)",
  }),
  "claude:claude-opus-4-6": Object.freeze({
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Claude Opus 4.6 (CLI)",
  }),
  "claude:claude-sonnet-4-5": Object.freeze({
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    billingMode: "subscription-cli",
    tier: "balanced",
    label: "Claude Sonnet 4.5 (CLI)",
  }),
  "codex:gpt-5.2-codex": Object.freeze({
    inputPer1M: 1.75,
    outputPer1M: 14.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Codex GPT-5.2-Codex (CLI)",
  }),
  "codex:default": Object.freeze({
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Codex (CLI)",
  }),
  "agy:default": Object.freeze({
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Antigravity (CLI)",
  }),
  "gemini-cli:gemini-2.5-pro": Object.freeze({
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    billingMode: "subscription-cli",
    tier: "flagship",
    label: "Gemini 2.5 Pro (CLI)",
  }),
  "gemini-cli:gemini-2.5-flash": Object.freeze({
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    billingMode: "subscription-cli",
    tier: "fast",
    label: "Gemini 2.5 Flash (CLI)",
  }),

  // Direct metered API providers (incrementalCashCostUsd == apiEquivalentCostUsd)
  "anthropic:claude-opus-4-6": Object.freeze({
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    billingMode: "api",
    tier: "flagship",
    label: "Anthropic Claude Opus 4.6 API",
  }),
  "anthropic:claude-sonnet-4-6": Object.freeze({
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    billingMode: "api",
    tier: "balanced",
    label: "Anthropic Claude Sonnet 4.6 API",
  }),
  "anthropic:claude-sonnet-4-5": Object.freeze({
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    billingMode: "api",
    tier: "balanced",
    label: "Anthropic Claude Sonnet 4.5 API",
  }),
  "anthropic:claude-haiku-4-5": Object.freeze({
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    billingMode: "api",
    tier: "fast",
    label: "Anthropic Claude Haiku 4.5 API",
  }),
  "openai:gpt-5.2-codex": Object.freeze({
    inputPer1M: 1.75,
    outputPer1M: 14.0,
    billingMode: "api",
    tier: "flagship",
    label: "OpenAI GPT-5.2-Codex API",
  }),
  "openai:gpt-5": Object.freeze({
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    billingMode: "api",
    tier: "flagship",
    label: "OpenAI GPT-5 API",
  }),
  "openai:gpt-5-mini": Object.freeze({
    inputPer1M: 0.25,
    outputPer1M: 2.0,
    billingMode: "api",
    tier: "fast",
    label: "OpenAI GPT-5 Mini API",
  }),
  "openai:gpt-4.1": Object.freeze({
    inputPer1M: 2.0,
    outputPer1M: 8.0,
    billingMode: "api",
    tier: "balanced",
    label: "OpenAI GPT-4.1 API",
  }),
  "openai:gpt-4.1-mini": Object.freeze({
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    billingMode: "api",
    tier: "fast",
    label: "OpenAI GPT-4.1 Mini API",
  }),
  "openai:gpt-4o": Object.freeze({
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    billingMode: "api",
    tier: "balanced",
    label: "OpenAI GPT-4o API",
  }),
  "openai:gpt-4o-mini": Object.freeze({
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    billingMode: "api",
    tier: "fast",
    label: "OpenAI GPT-4o Mini API",
  }),
  "gemini:gemini-2.5-pro": Object.freeze({
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    billingMode: "api",
    tier: "flagship",
    label: "Gemini 2.5 Pro API",
  }),
  "gemini:gemini-2.5-flash": Object.freeze({
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    billingMode: "api",
    tier: "fast",
    label: "Gemini 2.5 Flash API",
  }),
  "gemini-api:gemini-2.5-pro": Object.freeze({
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    billingMode: "api",
    tier: "flagship",
    label: "Gemini 2.5 Pro API",
  }),
  "gemini-api:gemini-2.5-flash": Object.freeze({
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    billingMode: "api",
    tier: "fast",
    label: "Gemini 2.5 Flash API",
  }),

  // Local / Self-hosted models ($0 API-equivalent & $0 incremental cash)
  ollama: Object.freeze({
    inputPer1M: 0,
    outputPer1M: 0,
    billingMode: "local-free",
    tier: "local",
    label: "Ollama Local ($0)",
  }),
  local: Object.freeze({
    inputPer1M: 0,
    outputPer1M: 0,
    billingMode: "local-free",
    tier: "local",
    label: "Local OpenAI-Compat ($0)",
  }),
  "openai-compat": Object.freeze({
    inputPer1M: 0,
    outputPer1M: 0,
    billingMode: "local-free",
    tier: "local",
    label: "OpenAI-Compatible Local ($0)",
  }),
});

/**
 * TTS published list rates in USD per 1,000 narration characters.
 */
export const TTS_PRICING_PER_1K_CHARS = Object.freeze({
  openai: 0.015,
  local: 0,
});

function roundTo(val, digits) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(digits));
}

function safeNonNeg(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function firstFinite(...vals) {
  for (const v of vals) {
    if (v === null || v === undefined || v === "") continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

/**
 * Deterministic ~chars/4 token estimator.
 * Accepts either a string or a precomputed character count.
 */
export function estimateTokenCount(text) {
  if (text === null || text === undefined) return 0;
  if (typeof text === "number") {
    return Number.isFinite(text) && text > 0 ? Math.ceil(text / 4) : 0;
  }
  const str = String(text);
  return str.length === 0 ? 0 : Math.ceil(str.length / 4);
}

function safeNormalizeAgentSpec(raw = "claude:opus:low") {
  const s = String(raw || "claude:opus:low").trim();
  if (s.startsWith("gemini-cli:") || s.startsWith("gemini-api:")) return s;
  return normalizeAgentSpec(s);
}

function safeParseAgentSpec(rawSpec = "claude:opus:low") {
  const s = String(rawSpec || "claude:opus:low").trim();
  if (s.startsWith("gemini-cli:") || s.startsWith("gemini-api:")) {
    const firstColon = s.indexOf(":");
    const provider = s.slice(0, firstColon).toLowerCase();
    const rest = s.slice(firstColon + 1);
    const lastColon = rest.lastIndexOf(":");
    if (lastColon > 0) {
      const tail = rest.slice(lastColon + 1).toLowerCase();
      if (["low", "medium", "high", "xhigh", "minimal", "default", "none"].includes(tail)) {
        return { spec: s, provider, model: rest.slice(0, lastColon), effort: tail };
      }
    }
    return { spec: s, provider, model: rest, effort: "low" };
  }
  return parseAgentSpec(s);
}

/**
 * Resolve pricing rates, billingMode, and model tier for any Impulse agent spec.
 */
export function resolveModelPricing(rawSpec = "claude:opus:low") {
  const parsed = safeParseAgentSpec(rawSpec);
  const { spec, provider, effort } = parsed;
  const model = String(parsed.model || "").trim();
  const modelLower = model.toLowerCase();

  // 1. Local / Ollama / OpenAI-compatible self-hosted models ($0)
  if (provider === "ollama" || provider === "local" || provider === "openai-compat") {
    return { ...MODEL_PRICING_TABLE[provider], spec, provider, model, effort };
  }

  // 2. Exact provider:model match
  const exactKey = `${provider}:${modelLower}`;
  if (MODEL_PRICING_TABLE[exactKey]) {
    return { ...MODEL_PRICING_TABLE[exactKey], spec, provider, model, effort };
  }

  // 3. Family prefix/substring fallbacks per provider
  if (provider === "claude" || provider === "anthropic") {
    const isCli = provider === "claude";
    const key = modelLower.includes("haiku")
      ? isCli ? "claude:haiku" : "anthropic:claude-haiku-4-5"
      : modelLower.includes("sonnet")
        ? isCli ? "claude:sonnet" : "anthropic:claude-sonnet-4-6"
        : isCli ? "claude:opus" : "anthropic:claude-opus-4-6";
    return { ...MODEL_PRICING_TABLE[key], spec, provider, model, effort };
  }

  if (provider === "codex") {
    return { ...MODEL_PRICING_TABLE["codex:default"], spec, provider, model, effort };
  }

  if (provider === "agy") {
    return { ...MODEL_PRICING_TABLE["agy:default"], spec, provider, model, effort };
  }

  if (provider === "gemini-cli" || provider === "gemini" || provider === "gemini-api") {
    const prefix = provider === "gemini-cli" ? "gemini-cli" : provider === "gemini-api" ? "gemini-api" : "gemini";
    const family = modelLower.includes("flash") ? "gemini-2.5-flash" : "gemini-2.5-pro";
    return { ...MODEL_PRICING_TABLE[`${prefix}:${family}`], spec, provider, model, effort };
  }

  if (provider === "openai") {
    let key = "openai:gpt-4.1";
    if (modelLower.includes("4o-mini")) key = "openai:gpt-4o-mini";
    else if (modelLower.includes("4.1-mini")) key = "openai:gpt-4.1-mini";
    else if (modelLower.includes("5.2-codex") || modelLower.includes("codex")) key = "openai:gpt-5.2-codex";
    else if (modelLower.includes("mini")) key = "openai:gpt-5-mini";
    else if (modelLower.includes("4.1")) key = "openai:gpt-4.1";
    else if (modelLower.includes("4o")) key = "openai:gpt-4o";
    else if (modelLower.startsWith("gpt-5")) key = "openai:gpt-5";
    return { ...MODEL_PRICING_TABLE[key], spec, provider, model, effort };
  }

  // 4. Conservative unknown-provider fallback
  return {
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    billingMode: "api",
    tier: "unknown",
    label: `${provider}:${model || "default"}`,
    spec,
    provider,
    model,
    effort,
  };
}

function resolveTtsRatePer1k(provider = "openai") {
  const norm = String(provider || "openai").toLowerCase().trim();
  if (Object.prototype.hasOwnProperty.call(TTS_PRICING_PER_1K_CHARS, norm)) {
    return TTS_PRICING_PER_1K_CHARS[norm];
  }
  if (
    norm.includes("local") ||
    norm === "say" ||
    norm === "macos-say" ||
    norm === "espeak" ||
    norm === "kokoro" ||
    norm === "openai-compat"
  ) {
    return TTS_PRICING_PER_1K_CHARS.local;
  }
  return TTS_PRICING_PER_1K_CHARS.openai;
}

/**
 * Create a single-video performance, token, TTS, and cost telemetry tracker.
 */
export function createPerfTracker({
  agentSpec = "claude:opus:low",
  directorSpec = null,
  repairSpec = null,
  intakeBudget = null,
  concurrency = null,
  ttsProvider = "openai",
  sceneCount = 0,
} = {}) {
  const normAgentSpec = safeNormalizeAgentSpec(agentSpec || "claude:opus:low");
  const normDirectorSpec = safeNormalizeAgentSpec(directorSpec || normAgentSpec);
  const normRepairSpec = repairSpec ? safeNormalizeAgentSpec(repairSpec) : normAgentSpec;
  const normIntakeBudget = intakeBudget ? String(intakeBudget).trim().toLowerCase() : "balanced";
  const normConcurrency =
    concurrency !== null && concurrency !== undefined && Number.isFinite(Number(concurrency)) && Number(concurrency) >= 1
      ? Math.floor(Number(concurrency))
      : null;
  const normTtsProvider = String(ttsProvider || "openai").toLowerCase().trim();
  const primaryPricing = resolveModelPricing(normAgentSpec);
  const tStart = performance.now();

  const stages = {};
  const llmCalls = [];
  const observedBillingModes = new Set();

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let rawApiEquivUsd = 0;
  let rawIncrementalLlmUsd = 0;

  let ttsChars = 0;
  let ttsCalls = 0;
  let ttsCacheHits = 0;
  let rawTtsCostUsd = 0;

  let timeToFirstPlayableSec = null;
  let overlapSavedSec = 0;
  let intakeSummary = null;
  let stage4aParallelWorkers = null;
  let stage4aRepairRounds = 0;

  /**
   * Record per-stage wall latency. Repeated calls for the same stage accumulate `sec`
   * and shallow-merge optional metadata.
   */
  function recordStage(stageName, sec, meta = null) {
    const name = String(stageName || "unknown").trim();
    const prev = stages[name];
    const nextSec = roundTo((prev?.sec || 0) + safeNonNeg(sec), 2);
    const merged = {
      ...(prev || {}),
      ...(meta && typeof meta === "object" ? meta : {}),
      sec: nextSec,
    };
    stages[name] = merged;
    if (name === "stage4a_chrome_qa" && meta && typeof meta === "object") {
      const pw = firstFinite(meta.stage4aParallelWorkers, meta.parallelWorkers);
      if (pw !== null && pw >= 1) stage4aParallelWorkers = Math.floor(pw);
      const rr = firstFinite(meta.stage4aRepairRounds, meta.repairRounds);
      if (rr !== null && rr >= 0) stage4aRepairRounds = Math.floor(rr);
    }
    return merged;
  }

  /**
   * Record a single LLM call (Director, Cinematographer, Scene Author, Repair, Critic).
   */
  function recordLlmCall({
    stage = "unknown",
    agentSpec: callAgentSpec = null,
    promptChars = 0,
    responseChars = 0,
    inputTokens: explicitIn = null,
    outputTokens: explicitOut = null,
    sec = 0,
    cached = false,
  } = {}) {
    const stageStr = String(stage || "");
    const defaultSpec = stageStr.startsWith("stage1")
      ? normDirectorSpec
      : stageStr.startsWith("stage4a")
        ? normRepairSpec
        : normAgentSpec;
    const pricing = resolveModelPricing(callAgentSpec || defaultSpec);
    const isCached = Boolean(cached);

    const inTok = Number.isFinite(Number(explicitIn)) && explicitIn !== null
      ? Math.max(0, Math.round(Number(explicitIn)))
      : estimateTokenCount(promptChars);
    const outTok = Number.isFinite(Number(explicitOut)) && explicitOut !== null
      ? Math.max(0, Math.round(Number(explicitOut)))
      : estimateTokenCount(responseChars);

    const apiEquiv = isCached
      ? 0
      : (inTok / 1_000_000) * pricing.inputPer1M + (outTok / 1_000_000) * pricing.outputPer1M;
    const incremental = pricing.billingMode === "api" ? apiEquiv : 0;

    if (!isCached) {
      totalInputTokens += inTok;
      totalOutputTokens += outTok;
    }
    rawApiEquivUsd += apiEquiv;
    rawIncrementalLlmUsd += incremental;
    observedBillingModes.add(pricing.billingMode);

    const entry = {
      stage: String(stage || "unknown"),
      agentSpec: pricing.spec,
      billingMode: pricing.billingMode,
      modelTier: pricing.tier,
      inputTokens: isCached ? 0 : inTok,
      outputTokens: isCached ? 0 : outTok,
      sec: roundTo(safeNonNeg(sec), 2),
      cached: isCached,
      apiEquivalentCostUsd: roundTo(apiEquiv, 6),
      incrementalCashCostUsd: roundTo(incremental, 6),
    };
    llmCalls.push(entry);
    return entry;
  }

  /**
   * Record a single TTS synthesis (or SHA-256 disk cache hit).
   */
  function recordTts({
    chars = 0,
    provider = normTtsProvider,
    cacheHit = false,
    sec = 0,
  } = {}) {
    const charCount = Math.max(0, Math.round(safeNonNeg(chars)));
    const prov = String(provider || normTtsProvider).toLowerCase().trim();
    const isHit = Boolean(cacheHit);
    const ratePer1k = resolveTtsRatePer1k(prov);
    const costUsd = isHit ? 0 : (charCount / 1000) * ratePer1k;

    ttsCalls += 1;
    ttsChars += charCount;
    if (isHit) ttsCacheHits += 1;
    rawTtsCostUsd += costUsd;

    return {
      chars: charCount,
      provider: prov,
      cacheHit: isHit,
      sec: roundTo(safeNonNeg(sec), 2),
      costUsd: roundTo(costUsd, 6),
    };
  }

  /**
   * Mark time-to-first-playable-scene (Stage 1 + Stage 2 + first authored scene).
   */
  function markFirstPlayable(sec = null) {
    const elapsed = sec !== null && sec !== undefined && Number.isFinite(Number(sec))
      ? safeNonNeg(sec)
      : (performance.now() - tStart) / 1000;
    const rounded = roundTo(elapsed, 2);
    if (timeToFirstPlayableSec === null || rounded < timeToFirstPlayableSec) {
      timeToFirstPlayableSec = rounded;
    }
    return timeToFirstPlayableSec;
  }

  /**
   * Record wall seconds saved via parallel stage overlap (e.g., Stage 1B || Stage 2).
   */
  function recordOverlapSaved(sec = 0) {
    overlapSavedSec = roundTo(overlapSavedSec + safeNonNeg(sec), 2);
    return overlapSavedSec;
  }

  /**
   * Record aggregate cognitive intake telemetry measured across final scenes.
   */
  function recordIntakeSummary(summary = null) {
    if (!summary || typeof summary !== "object") return intakeSummary;
    intakeSummary = {
      avgActiveWords: roundTo(safeNonNeg(summary.avgActiveWords), 1),
      maxActiveWords: Math.max(0, Math.round(safeNonNeg(summary.maxActiveWords))),
      maxActiveLabels: Math.max(0, Math.round(safeNonNeg(summary.maxActiveLabels))),
      cognitiveOverloadScenes: Math.max(0, Math.round(safeNonNeg(summary.cognitiveOverloadScenes))),
    };
    return { ...intakeSummary };
  }

  /**
   * Produce the final `performance` telemetry object for `manifest.json`.
   */
  function finalize(totalWallSec = null) {
    const wallSec = totalWallSec !== null && totalWallSec !== undefined && Number.isFinite(Number(totalWallSec))
      ? safeNonNeg(totalWallSec)
      : (performance.now() - tStart) / 1000;

    let billingMode = primaryPricing.billingMode;
    if (observedBillingModes.size === 1) {
      billingMode = [...observedBillingModes][0];
    } else if (observedBillingModes.size > 1) {
      billingMode = "hybrid";
    }

    const rawTotalCashUsd = rawIncrementalLlmUsd + rawTtsCostUsd;
    const rawTotalApiEquivUsd = rawApiEquivUsd + rawTtsCostUsd;

    const stagesCopy = {};
    for (const [k, v] of Object.entries(stages)) {
      stagesCopy[k] = { ...v };
    }

    return {
      agentSpec: normAgentSpec,
      directorSpec: normDirectorSpec,
      repairSpec: normRepairSpec,
      intakeBudget: normIntakeBudget,
      concurrency: normConcurrency,
      ttsProvider: normTtsProvider,
      sceneCount: Math.max(0, Number(sceneCount) || 0),
      totalWallSec: roundTo(wallSec, 2),
      timeToFirstPlayableSec: timeToFirstPlayableSec !== null ? roundTo(timeToFirstPlayableSec, 2) : null,
      overlapSavedSec: roundTo(overlapSavedSec, 2),
      stage4aParallelWorkers,
      stage4aRepairRounds,
      intakeSummary: intakeSummary ? { ...intakeSummary } : null,
      modelTier: primaryPricing.tier,
      billingMode,
      stages: stagesCopy,
      llmCalls: llmCalls.map((c) => ({ ...c })),
      llmCallCount: llmCalls.length,
      totalInputTokens,
      totalOutputTokens,
      ttsChars,
      ttsCalls,
      ttsCacheHits,
      ttsCacheHitRatePct: ttsCalls > 0 ? roundTo((ttsCacheHits / ttsCalls) * 100, 1) : 0,
      apiEquivalentCostUsd: roundTo(rawApiEquivUsd, 6),
      incrementalCashCostUsd: roundTo(rawIncrementalLlmUsd, 6),
      ttsCostUsd: roundTo(rawTtsCostUsd, 6),
      totalEstimatedCostUsd: roundTo(rawTotalCashUsd, 6),
      projected100VideosUsd: roundTo(rawTotalCashUsd * 100, 4),
      projected100VideosApiEquivUsd: roundTo(rawTotalApiEquivUsd * 100, 4),
      videosPerHourSingleStream: wallSec > 0 ? roundTo(3600 / wallSec, 2) : 0,
    };
  }

  return {
    recordStage,
    recordLlmCall,
    recordTts,
    markFirstPlayable,
    recordOverlapSaved,
    recordIntakeSummary,
    finalize,
  };
}

function computeMedian(sortedNums) {
  if (!sortedNums.length) return 0;
  const mid = Math.floor(sortedNums.length / 2);
  return sortedNums.length % 2 === 1
    ? sortedNums[mid]
    : (sortedNums[mid - 1] + sortedNums[mid]) / 2;
}

/**
 * Compute aggregate Throughput, Latency, and Efficiency across a multi-video batch.
 * Accepts either raw manifest objects or batch-runner outcome records (`{ ok, wallSec, manifest, performance, error }`).
 */
export function summarizeBatchPerformance(videoResults = [], batchWallSec = 0) {
  const list = Array.isArray(videoResults) ? videoResults : [];

  let succeeded = 0;
  let failed = 0;
  let passedQa = 0;

  const wallSecs = [];
  const ttfps = [];

  let sumCostUsd = 0;
  let sumApiEquivUsd = 0;
  let totalLlmTokens = 0;
  let totalTtsCalls = 0;
  let totalTtsCacheHits = 0;

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const manifest = item.manifest && typeof item.manifest === "object" ? item.manifest : item;
    const perf = item.performance || manifest.performance || null;
    const isOk = typeof item.ok === "boolean" ? item.ok : !item.error;

    if (isOk) {
      succeeded += 1;
      const ver = item.verification || manifest.verification;
      if (!ver || ver.passed !== false) passedQa += 1;
    } else {
      failed += 1;
    }

    const wall = firstFinite(item.wallSec, perf?.totalWallSec, manifest.totalWallSec);
    if (wall !== null && wall >= 0) wallSecs.push(wall);

    const ttfp = firstFinite(perf?.timeToFirstPlayableSec, item.timeToFirstPlayableSec);
    if (ttfp !== null && ttfp >= 0) ttfps.push(ttfp);

    const cashCost = firstFinite(perf?.totalEstimatedCostUsd, item.totalEstimatedCostUsd, 0) || 0;
    const apiEquiv = firstFinite(
      perf ? safeNonNeg(perf.apiEquivalentCostUsd) + safeNonNeg(perf.ttsCostUsd) : null,
      item.apiEquivalentCostUsd,
      cashCost
    ) || 0;
    sumCostUsd += cashCost;
    sumApiEquivUsd += apiEquiv;

    if (perf) {
      totalLlmTokens += safeNonNeg(perf.totalInputTokens) + safeNonNeg(perf.totalOutputTokens);
      const hits = safeNonNeg(perf.ttsCacheHits);
      const calls = firstFinite(
        perf.ttsCalls,
        perf.sceneCount > 0 && (perf.ttsChars > 0 || hits > 0) ? Math.max(perf.sceneCount, hits) : null,
        perf.ttsChars > 0 || hits > 0 ? Math.max(1, hits) : 0
      ) || 0;
      totalTtsCalls += calls;
      totalTtsCacheHits += Math.min(hits, calls);
    }
  }

  const totalVideos = list.length;
  const serialWallSec = wallSecs.reduce((acc, v) => acc + v, 0);
  const measuredBatchWall = safeNonNeg(batchWallSec) > 0 ? safeNonNeg(batchWallSec) : serialWallSec;

  const sortedWalls = [...wallSecs].sort((a, b) => a - b);
  const avgWallSec = wallSecs.length ? roundTo(serialWallSec / wallSecs.length, 2) : 0;
  const p50WallSec = sortedWalls.length ? roundTo(computeMedian(sortedWalls), 2) : 0;
  const maxWallSec = sortedWalls.length ? roundTo(sortedWalls[sortedWalls.length - 1], 2) : 0;
  const avgTimeToFirstPlayableSec = ttfps.length
    ? roundTo(ttfps.reduce((a, b) => a + b, 0) / ttfps.length, 2)
    : null;

  const videosPerMin = measuredBatchWall > 0 ? roundTo((succeeded / measuredBatchWall) * 60, 2) : 0;
  const videosPerHour = measuredBatchWall > 0 ? roundTo((succeeded / measuredBatchWall) * 3600, 2) : 0;
  const speedupVsSerial = measuredBatchWall > 0 && serialWallSec > 0
    ? roundTo(serialWallSec / measuredBatchWall, 2)
    : 0;

  const costDenom = succeeded > 0 ? succeeded : totalVideos;
  const rawAvgCost = costDenom > 0 ? sumCostUsd / costDenom : 0;
  const rawAvgApiEquiv = costDenom > 0 ? sumApiEquivUsd / costDenom : 0;

  const totalCostUsd = roundTo(sumCostUsd, 6);
  const avgCostPerVideoUsd = roundTo(rawAvgCost, 6);
  const projected100VideosUsd = roundTo(rawAvgCost * 100, 4);
  const totalApiEquivCostUsd = roundTo(sumApiEquivUsd, 6);
  const projected100VideosApiEquivUsd = roundTo(rawAvgApiEquiv * 100, 4);
  const ttsCacheHitRatePct = totalTtsCalls > 0 ? roundTo((totalTtsCacheHits / totalTtsCalls) * 100, 1) : 0;

  return {
    totalVideos,
    succeeded,
    failed,
    passedQa,
    batchWallSec: roundTo(measuredBatchWall, 2),
    serialWallSec: roundTo(serialWallSec, 2),

    // Throughput
    videosPerMin,
    videosPerHour,
    speedupVsSerial,

    // Latency
    avgWallSec,
    p50WallSec,
    maxWallSec,
    avgTimeToFirstPlayableSec,

    // Efficiency
    totalCostUsd,
    avgCostPerVideoUsd,
    projected100VideosUsd,
    totalApiEquivCostUsd,
    projected100VideosApiEquivUsd,
    totalLlmTokens: Math.round(totalLlmTokens),
    ttsCacheHitRatePct,

    // Structured pillar views
    throughput: {
      videosPerMin,
      videosPerHour,
      speedupVsSerial,
    },
    latency: {
      avgWallSec,
      p50WallSec,
      maxWallSec,
      avgTimeToFirstPlayableSec,
    },
    efficiency: {
      totalCostUsd,
      avgCostPerVideoUsd,
      projected100VideosUsd,
      totalApiEquivCostUsd,
      projected100VideosApiEquivUsd,
      totalLlmTokens: Math.round(totalLlmTokens),
      ttsCacheHitRatePct,
    },
  };
}
