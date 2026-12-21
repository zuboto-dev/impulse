/**
 * impulse/src/engine.mjs — Impulse Storytelling, Multi-Format, High-Detail & Multi-Output Video Engine (Apache-2.0)
 *
 * Zero dependencies. Pipeline:
 *   Stage 1A: Story Architect (Narrative Arc, Cold-Open Hook, Variable Pacing, Concrete Detail Mapping + Anti-Slop Script Audit)
 *   Stage 1B || Stage 2: Parallel Overlap of Cinematographer (11 Native Multi-Ratio Formats, Motif Continuity)
 *                        + World-Matched TTS, Editorial Silence Clamping & Batched Parakeet Alignment
 *   Stage 3 : Parallel High-Detail Multi-Format Scene Authoring (default concurrency=4) + Visual Craft Audit
 *   Stage 4A: Parallel Single-Browser Multi-Tab 3-Viewport Hybrid Chrome QA + Fast Surgical Auto-Repair (optional --repair-agent)
 *   Stage 4B: Multimodal Vision Film Critic (Dailies Review on Rendered Frames + Safe Zero-Regression Polish)
 */
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { IMPULSE_THEMES, ALL_THEME_IDS, normalizeThemeId, getThemeSpec, assertReferenceFree } from "./themes.mjs";
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS, computeSceneBeatStarts } from "./motion-kit.mjs";
import {
  IMPULSE_CRAFT_PLAYBOOK,
  LAYOUT_REFERENCE_SHOTS,
  buildImpulseSceneContract,
  sanitizeImpulseSceneJs,
  validateImpulseSceneJs,
  validateImpulseHeroJs,
} from "./playbook.mjs";
import {
  IMPULSE_VIBES,
  INTAKE_BUDGETS,
  IMPULSE_PACING_MODES,
  ENDING_ARCHETYPES,
  ENDING_ARCHETYPE_IDS,
  OPENING_HOOK_PRESETS,
  OPENING_HOOK_PRESET_IDS,
  SLIDE_ENDING_PRESETS,
  SLIDE_ENDING_PRESET_IDS,
  normalizeVibe,
  normalizeIntakeBudget,
  normalizePacingMode,
  resolvePacingMode,
  normalizeOpeningPreset,
  normalizeSlideEndingPreset,
  normalizeEndingArchetype,
  selectEndingArchetype,
  resolveHeadTailConfig,
  auditScriptAntiSlop,
  auditVisualCraft,
  enforceThemeToneCongruence,
  buildStoryArchitectPrompt,
  buildCinematographerPrompt,
} from "./story-craft.mjs";
import { critiqueSceneFrames, resolveCriticProviders } from "./film-critic.mjs";
import {
  CONSENSUS_GATE_IDS,
  DEFAULT_CONSENSUS_PANEL,
  hashConsensusArtifact,
  isCachedConsensusValid,
  inspectConsensusPanel,
  resolveConsensusPanel,
  inspectConsensusGates,
  resolveConsensusGates,
  parseConsensusVerdict,
  mergePanelBlockers,
  runCliSubprocess,
  invokeCliReviewer,
  buildStoryConsensusPrompt,
  buildStoryRevisionPrompt,
  buildHeroConsensusPrompt,
  buildHeroRevisionPrompt,
  buildSceneConsensusPrompt,
  runConsensusLoop,
} from "./consensus-review.mjs";
import { synthesizeAndAlignScenes, stitchMasterNarration, validateTtsProvider, startLocalAudioDaemon } from "./audio-align.mjs";
import { callImpulseModel, normalizeAgentSpec, resolveRepairAgentSpec } from "./adapters.mjs";
import { createChromeAuditPool, countDomIssues } from "./chrome-gate.mjs";
import { compilePharosEmbedBundle, compileStandalonePlayerHtml, compileSeriesPlayerHtml } from "./player-compiler.mjs";
import {
  SPLIT_MODES,
  normalizeSplitMode,
  analyzeStoryScope,
  buildContextRebuilderPrompt,
  buildDeterministicSeriesPlan,
  rebuildContextAndPlanSeries,
} from "./context-rebuilder.mjs";
import { IMPULSE_SYMBOLS, suggestSymbolsForTopic } from "./symbols.mjs";
import { generateImpulseThumbnails } from "./thumbnails.mjs";
import { createPerfTracker } from "./perf-telemetry.mjs";
import {
  DECLARATIVE_FORMAT_IDS,
  CANVAS_SIM_PRESETS,
  normalizeSceneSpec,
  buildDeclarativeScenePrompt,
  buildDeclarativeRepairPrompt,
  compileSceneSpecToJs,
} from "./scene-compiler.mjs";
export {
  DECLARATIVE_FORMAT_IDS,
  CANVAS_SIM_PRESETS,
  normalizeSceneSpec,
  buildDeclarativeScenePrompt,
  buildDeclarativeRepairPrompt,
  compileSceneSpecToJs,
} from "./scene-compiler.mjs";
export { startLocalAudioDaemon } from "./audio-align.mjs";
export {
  SPLIT_MODES,
  normalizeSplitMode,
  analyzeStoryScope,
  buildContextRebuilderPrompt,
  buildDeterministicSeriesPlan,
  rebuildContextAndPlanSeries,
} from "./context-rebuilder.mjs";
export { compileSeriesPlayerHtml } from "./player-compiler.mjs";
export {
  INTAKE_BUDGETS,
  IMPULSE_PACING_MODES,
  normalizeIntakeBudget,
  normalizePacingMode,
  resolvePacingMode,
  ENDING_ARCHETYPES,
  ENDING_ARCHETYPE_IDS,
  OPENING_HOOK_PRESETS,
  OPENING_HOOK_PRESET_IDS,
  SLIDE_ENDING_PRESETS,
  SLIDE_ENDING_PRESET_IDS,
  normalizeOpeningPreset,
  normalizeSlideEndingPreset,
  normalizeEndingArchetype,
  selectEndingArchetype,
  resolveHeadTailConfig,
} from "./story-craft.mjs";
export { buildImpulseBatch } from "./batch-runner.mjs";
export { exportImpulseVideo, VIDEO_EXPORT_PRESETS, VIDEO_EXPORT_PRESETS_720P, resolveBuildAssets } from "./exporter-video.mjs";
export { exportImpulsePptx, exportImpulsePdf, captureDeckSlides, buildMinimalZip } from "./exporter-deck.mjs";
export { exportImpulseSlides, compileSlidesDeckBundle, compileStandaloneSlidesHtml } from "./exporter-slides.mjs";
export { ingestReportToTopicSpec, parseMarkdownReport, parseHtmlReport, decodeHtmlEntities } from "./ingest.mjs";
export {
  startImpulseStudio,
  loadStudioProject,
  discoverStudioProjects,
  buildTopicSpecFromPrompt,
  buildStudioCatalog,
  recompileBuildPlayer,
  renderStudioPreviewHtml,
} from "./studio-server.mjs";
export {
  CONSENSUS_GATE_IDS,
  DEFAULT_CONSENSUS_PANEL,
  hashConsensusArtifact,
  isCachedConsensusValid,
  inspectConsensusPanel,
  resolveConsensusPanel,
  inspectConsensusGates,
  resolveConsensusGates,
  parseConsensusVerdict,
  mergePanelBlockers,
  runCliSubprocess,
  invokeCliReviewer,
  buildStoryConsensusPrompt,
  buildStoryRevisionPrompt,
  buildHeroConsensusPrompt,
  buildHeroRevisionPrompt,
  buildSceneConsensusPrompt,
  runConsensusLoop,
} from "./consensus-review.mjs";

export const IMPULSE_VERSION = "1.1.0";

function renderSymbolInlineSvg(symbolId, { color = "#0f172a", accent = "#0f766e" } = {}) {
  const sym = IMPULSE_SYMBOLS[symbolId] || IMPULSE_SYMBOLS.sparkles;
  if (!sym) return "";
  const body = (sym.shapes || []).map((sh) => {
    const attrs = { ...sh.attrs };
    if (sh.role === "accent") {
      if (attrs.stroke !== "none") attrs.stroke = accent;
      if (attrs.fill && attrs.fill !== "none") attrs.fill = accent;
    } else if (sh.role === "fill") {
      attrs.fill = accent;
      if (attrs.opacity === undefined) attrs.opacity = "0.22";
      if (!attrs.stroke) attrs.stroke = "none";
    } else {
      if (attrs.stroke !== "none") attrs.stroke = color;
      if (!attrs.fill) attrs.fill = "none";
    }
    if (attrs.stroke && attrs.stroke !== "none" && !attrs["stroke-width"]) attrs["stroke-width"] = "1.9";
    if (attrs.stroke && attrs.stroke !== "none") {
      attrs["stroke-linecap"] = attrs["stroke-linecap"] || "round";
      attrs["stroke-linejoin"] = attrs["stroke-linejoin"] || "round";
    }
    const kv = Object.entries(attrs).map(([k, v]) => `${k}="${String(v).replace(/"/g, "&quot;")}"`).join(" ");
    return `<${sh.tag} ${kv} />`;
  }).join("");
  return `<svg viewBox="${sym.viewBox || "0 0 24 24"}" width="44" height="44" aria-hidden="true">${body}</svg>`;
}

function stripFences(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/```(?:javascript|json|js)?\s*([\s\S]*?)```/i);
  if (m) return m[1].trim();
  return s.replace(/^```(?:javascript|json|js)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

export function extractFunctionJs(raw, fnName) {
  const s = stripFences(raw);
  const declRe = new RegExp(`\\bfunction\\s+${fnName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\(`);
  const m = declRe.exec(s);
  if (!m) return s;
  const start = m.index;
  // Find closing ')' of parameter list before opening '{'
  let paramDepth = 0;
  let braceStart = -1;
  for (let p = s.indexOf("(", start); p >= 0 && p < s.length; p++) {
    const c = s[p];
    if (c === "(") paramDepth++;
    else if (c === ")") {
      paramDepth--;
      if (paramDepth === 0) {
        braceStart = s.indexOf("{", p + 1);
        break;
      }
    }
  }
  if (braceStart < 0) return s.slice(start).trim();
  let depth = 0;
  let quote = null;
  let esc = false;
  let lineComment = false;
  let blockComment = false;
  let regexLit = false;
  let regexClass = false;
  let prevSig = "{";
  const tplExprDepths = [];
  for (let i = braceStart; i < s.length; i++) {
    const ch = s[i];
    const nx = s[i + 1];
    if (lineComment) {
      if (ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && nx === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (regexLit) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === "[") { regexClass = true; continue; }
      if (ch === "]") { regexClass = false; continue; }
      if (ch === "/" && !regexClass) { regexLit = false; prevSig = ")"; }
      else if (ch === "\n") { regexLit = false; regexClass = false; }
      continue;
    }
    if (quote) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (quote === "`" && ch === "$" && nx === "{") {
        tplExprDepths.push(depth);
        depth++;
        quote = null;
        prevSig = "{";
        i++;
        continue;
      }
      if (ch === quote) { quote = null; prevSig = ")"; }
      continue;
    }
    if (ch === "/" && nx === "/") { lineComment = true; i++; continue; }
    if (ch === "/" && nx === "*") { blockComment = true; i++; continue; }
    if (ch === "/" && /[=([,:;!&|?{}+\-*%^~<>]/.test(prevSig)) {
      regexLit = true;
      regexClass = false;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "{") {
      depth++;
      prevSig = "{";
    } else if (ch === "}") {
      depth--;
      if (tplExprDepths.length && depth === tplExprDepths[tplExprDepths.length - 1]) {
        tplExprDepths.pop();
        quote = "`";
        continue;
      }
      if (depth === 0) return s.slice(start, i + 1).trim();
      prevSig = "}";
    } else if (!/\s/.test(ch)) {
      prevSig = ch;
    }
  }
  return s.slice(start).trim();
}

function parseJsonResilient(raw) {
  const cleaned = stripFences(raw);
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Extract balanced top-level JSON objects (handles providers that emit two JSON blocks)
        let depth = 0;
        let inStr = false;
        let esc = false;
        let objStart = -1;
        let lastValid = null;
        for (let i = 0; i < cleaned.length; i++) {
          const ch = cleaned[i];
          if (inStr) {
            if (esc) esc = false;
            else if (ch === "\\") esc = true;
            else if (ch === '"') inStr = false;
            continue;
          }
          if (ch === '"') { inStr = true; continue; }
          if (ch === "{") {
            if (depth === 0) objStart = i;
            depth++;
          } else if (ch === "}") {
            depth--;
            if (depth === 0 && objStart >= 0) {
              try { lastValid = JSON.parse(cleaned.slice(objStart, i + 1)); } catch {}
              objStart = -1;
            }
          }
        }
        if (lastValid !== null) return lastValid;
      }
    }
    throw new Error("Invalid JSON from Director");
  }
}

async function callJsonWithRepair(prompt, agentSpec, tag, perf = null, stage = "director") {
  let res = await callImpulseModel(prompt, agentSpec, tag);
  if (perf) perf.recordLlmCall({ stage, agentSpec, promptChars: prompt.length, responseChars: (res.text || "").length, sec: res.sec });
  try {
    return { data: parseJsonResilient(res.text), sec: res.sec };
  } catch {
    console.log(`  [${tag}] Non-strict JSON; retrying with JSON repair...`);
    const repPrompt = `Fix this output into STRICT valid JSON matching the requested schema (no markdown fences, no commentary):\n\n${res.text}`;
    const rep = await callImpulseModel(repPrompt, agentSpec, `${tag}_repair`);
    if (perf) perf.recordLlmCall({ stage, agentSpec, promptChars: repPrompt.length, responseChars: (rep.text || "").length, sec: rep.sec });
    return { data: parseJsonResilient(rep.text), sec: Number((res.sec + rep.sec).toFixed(2)) };
  }
}

async function prepareAssets(rawAssets, { inputDir, outDir, assetUrls = {} }) {
  const qaAssets = {};
  const standaloneAssets = {};
  const embedAssets = {};
  const localAssetPaths = {};
  const entries = Object.entries(rawAssets || {});
  if (entries.length === 0) return { qaAssets, standaloneAssets, embedAssets, localAssetPaths };

  const assetsOutDir = path.join(outDir, "assets");
  await fs.mkdir(assetsOutDir, { recursive: true });

  for (const [key, rawVal] of entries) {
    const val = String(rawVal || "").trim();
    if (!val) continue;
    const candidate = path.isAbsolute(val) ? val : path.resolve(inputDir || process.cwd(), val);
    if (fsSync.existsSync(candidate) && fsSync.statSync(candidate).isFile()) {
      const ext = path.extname(candidate) || ".png";
      const safeFile = `${key.replace(/[^a-z0-9_-]/gi, "_")}${ext}`;
      const dest = path.join(assetsOutDir, safeFile);
      await fs.copyFile(candidate, dest);
      qaAssets[key] = pathToFileURL(dest).href;
      standaloneAssets[key] = `./assets/${safeFile}`;
      embedAssets[key] = assetUrls[key] || `./assets/${safeFile}`;
      localAssetPaths[key] = dest;
    } else if (val.startsWith("/") || val.startsWith("./")) {
      if (val.startsWith("./") || /\.(png|jpe?g|webp|svg|gif|mp3|wav)$/i.test(val)) {
        console.warn(`[Impulse:assets] Warning: local asset "${key}" not found on disk at ${candidate}; passing "${val}" through as-is.`);
      }
      qaAssets[key] = val;
      standaloneAssets[key] = val;
      embedAssets[key] = assetUrls[key] || val;
    }
  }
  return { qaAssets, standaloneAssets, embedAssets, localAssetPaths };
}

function stitchProofStrip(imgPaths, outPath, { tileW, tileH, pad = 2 }) {
  const validPaths = (Array.isArray(imgPaths) ? imgPaths : []).filter((p) => isReadableNonEmptyFile(p));
  const n = validPaths.length;
  if (n === 0) return;
  const fullW = tileW + pad * 2;
  const fullH = tileH + pad * 2;
  const args = ["-y", "-loglevel", "error"];
  for (const p of validPaths) args.push("-i", p);

  if (n === 1) {
    args.push("-vf", `scale=${tileW}:${tileH},pad=${fullW}:${fullH}:${pad}:${pad}:#1e293b`, "-frames:v", "1", "-q:v", "3", outPath);
    execFileSync("ffmpeg", args);
    return;
  }

  if (n <= 4) {
    const filters = validPaths.map((_, i) => `[${i}:v]scale=${tileW}:${tileH},pad=${fullW}:${fullH}:${pad}:${pad}:#1e293b[v${i}]`);
    const inputs = validPaths.map((_, i) => `[v${i}]`).join("");
    args.push("-filter_complex", `${filters.join(";")};${inputs}hstack=inputs=${n}`, "-frames:v", "1", "-q:v", "3", outPath);
    execFileSync("ffmpeg", args);
    return;
  }

  const cols = Math.ceil(n / 2);
  const filters = validPaths.map((_, i) => `[${i}:v]scale=${tileW}:${tileH},pad=${fullW}:${fullH}:${pad}:${pad}:#1e293b[v${i}]`);
  const row1 = Array.from({ length: cols }, (_, i) => `[v${i}]`).join("");
  const row2Parts = [];
  for (let i = cols; i < n; i++) row2Parts.push(`[v${i}]`);
  if (n < cols * 2) {
    let bIdx = 0;
    for (let k = n; k < cols * 2; k++) {
      filters.push(`color=c=#1e293b:s=${fullW}x${fullH}:d=1[blank${bIdx}]`);
      row2Parts.push(`[blank${bIdx}]`);
      bIdx += 1;
    }
  }
  const fc = `${filters.join(";")};${row1}hstack=inputs=${cols}[r1];${row2Parts.join("")}hstack=inputs=${cols}[r2];[r1][r2]vstack=inputs=2`;
  args.push("-filter_complex", fc, "-frames:v", "1", "-q:v", "3", outPath);
  execFileSync("ffmpeg", args);
}

async function runStoryArchitectStage({
  topicSpec,
  directorSpec,
  targetSceneCount,
  availableAssets,
  vibe = "editorial",
  themeId = null,
  intakeBudget = "balanced",
  openingPreset = "auto",
  endingArchetype = "auto",
  pace = "short",
  slug,
  perf = null,
}) {
  // Pass 1A: Story Architect (pure storytelling, hooks, variable pacing, cohesive visual world & concrete detail mapping)
  const normRequestedOpening = normalizeOpeningPreset(openingPreset);
  const normRequestedEnding = normalizeEndingArchetype(endingArchetype);
  const storyPrompt = buildStoryArchitectPrompt(topicSpec, {
    targetSceneCount,
    availableAssets,
    vibe,
    themeId,
    intakeBudget,
    openingPreset: normRequestedOpening,
    endingArchetype: normRequestedEnding,
    pace,
  });
  assertReferenceFree(storyPrompt, `impulse_story_${slug}`);
  console.log(`[Impulse:${slug}] Stage 1A/4 — Story Architect [${vibe}${themeId ? ` · ${themeId}` : ""} · pace=${pace} · intake=${intakeBudget} · ending=${normRequestedEnding}] (${directorSpec})...`);
  let { data: storyPlan, sec: storySec } = await callJsonWithRepair(storyPrompt, directorSpec, `story_${slug}`, perf, "stage1a_story");
  if (!Array.isArray(storyPlan?.scenes) || storyPlan.scenes.length < 2) {
    throw new Error("Story Architect must return at least 2 scenes");
  }

  const effectiveStoryTheme = normalizeThemeId(themeId || topicSpec.preferredThemeId || storyPlan.recommendedThemeId);

  // Deterministic Anti-Slop, Detail Density, Intake Budget & Style-Tone Congruence Gate (+ 1 automatic Script Polish pass if flagged)
  let storyAudit = auditScriptAntiSlop(storyPlan, topicSpec, { vibe, themeId: effectiveStoryTheme, intakeBudget, pace });
  console.log(`  Story Audit Pass 1: score=${storyAudit.score}/100 | words=${storyAudit.stats.totalWords} [${storyAudit.stats.sceneWordCounts.join("/")}] | numbers=${storyAudit.stats.distinctNumbers} | mustShow=${storyAudit.stats.totalMustShow} | issues=${storyAudit.issues.length}`);
  if (!storyAudit.passed) {
    console.log(`  Polishing script to fix ${storyAudit.issues.length} anti-slop / detail / intake / tone issue(s)...`);
    const polishPrompt = `You are a Brutally Honest Short-Form Script Editor polishing a narration script (vibe="${vibe}"${effectiveStoryTheme ? `, theme="${effectiveStoryTheme}"` : ""}, pace="${pace}", intakeBudget="${intakeBudget}").
Fix EVERY single issue below while keeping the EXACT same JSON schema, strengthening concrete technical/factual details (exact numbers, mechanisms, named components), sharpening the cold-open hook, honoring style-tone congruence and intake pacing limits, and removing every trace of AI-slop language:

ISSUES TO FIX:
${storyAudit.issues.map((x, i) => `${i + 1}. ${x}`).join("\n")}

VERIFIED FACTS TO GROUND EVERY DETAIL:
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}

PREVIOUS STORY JSON:
${JSON.stringify(storyPlan, null, 2)}

Return STRICT JSON ONLY (no markdown fences).`;
    assertReferenceFree(polishPrompt, `impulse_story_polish_${slug}`);
    const polished = await callJsonWithRepair(polishPrompt, directorSpec, `story_polish_${slug}`, perf, "stage1a_story");
    if (Array.isArray(polished.data?.scenes) && polished.data.scenes.length >= 2) {
      storyPlan = polished.data;
      storySec = Number((storySec + polished.sec).toFixed(2));
      storyAudit = auditScriptAntiSlop(storyPlan, topicSpec, { vibe, themeId: effectiveStoryTheme, intakeBudget, pace });
      console.log(`  Story Audit Pass 2: score=${storyAudit.score}/100 | words=${storyAudit.stats.totalWords} [${storyAudit.stats.sceneWordCounts.join("/")}] | numbers=${storyAudit.stats.distinctNumbers} | issues=${storyAudit.issues.length}`);
    }
  }

  // Lock canonical scene IDs & narration before Stage 1B || Stage 2 overlap
  storyPlan.scenes.forEach((sc, i) => {
    sc.id = `s${i + 1}`;
    if (!sc.narration && Array.isArray(sc.beats)) {
      sc.narration = sc.beats.map((b) => b.sentence).join(" ");
    }
  });

  if (perf) perf.recordStage("stage1a_story", storySec, { score: storyAudit.score });
  return { storyPlan, storyAudit, effectiveStoryTheme, storySec };
}

function isReadableNonEmptyFile(filePath) {
  if (typeof filePath !== "string" || !filePath.trim()) return false;
  try {
    fsSync.accessSync(filePath, fsSync.constants.R_OK);
    const st = fsSync.statSync(filePath);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

function validateSceneEvidenceImages(qa) {
  const slots = [
    ["desktop-mid", qa?.deskImgs?.[2]],
    ["desktop-hero", qa?.heroImg],
    ["mobile-hero", qa?.mobileHeroImg],
  ];
  const missingLabels = [];
  const imgPaths = [];
  for (const [label, p] of slots) {
    if (isReadableNonEmptyFile(p)) imgPaths.push(p);
    else missingLabels.push(label);
  }
  return { ok: missingLabels.length === 0 && imgPaths.length === 3, imgPaths, missingLabels };
}

function buildEvidenceFailureResult({ gate, subjectId, panel, issue, fix, artifactHash = "" }) {
  return {
    skipped: false,
    gate,
    subjectId,
    panel: [...panel],
    converged: false,
    rounds: 0,
    blockersResolved: 0,
    openBlockers: [
      {
        id: `${gate}_evidence_missing`,
        area: "evidence",
        issue,
        fix,
        reviewers: [...panel],
      },
    ],
    history: [],
    sec: 0,
    ...(artifactHash ? { artifactHash } : {}),
  };
}

function computeBlueprintConsensusHash(bp, { topicSpec = null, pace = "" } = {}) {
  return hashConsensusArtifact({
    topicTitle: String(topicSpec?.title || ""),
    topicFacts: Array.isArray(topicSpec?.facts) ? topicSpec.facts.map(String) : [],
    pace: String(pace || ""),
    title: bp?.title || "",
    vibe: bp?.vibe || "",
    narrativeArcId: bp?.narrativeArcId || "",
    coreThesis: bp?.coreThesis || "",
    hookStrategy: bp?.hookStrategy || "",
    closingPayoff: bp?.closingPayoff || "",
    endingArchetype: bp?.endingArchetype || "",
    chosenThemeId: bp?.chosenThemeId || bp?.chosenTheme?.id || "",
    headerLock: bp?.headerLock || "",
    heroAssets: (bp?.heroAssets || []).map((h) => ({
      id: h.id,
      name: h.name,
      canonicalSpecs: h.canonicalSpecs || [],
      layers: h.layers || [],
      usedInScenes: h.usedInScenes || [],
    })),
    scenes: (bp?.scenes || []).map((s) => ({
      id: s.id,
      shortLabel: s.shortLabel,
      narrativeRole: s.narrativeRole || "",
      layout: s.layout,
      heroAssetId: s.heroAssetId || null,
      heroLayerDirectives: s.heroLayerDirectives || "",
      narration: s.narration || "",
      mustShowExact: s.mustShowExact || [],
      visualDetails: s.visualDetails || [],
      beats: (s.beats || []).map((b) => ({
        sentence: b.sentence || "",
        anchorWord: b.anchorWord || "",
        slotIdx: b.slotIdx ?? 0,
        motionVerb: b.motionVerb || "",
      })),
    })),
  });
}

function computeHeroConsensusHash(hero) {
  return hashConsensusArtifact({
    id: hero?.id || "",
    fnName: hero?.fnName || "",
    code: hero?.code || "",
    layers: hero?.verifiedLayers || hero?.layers || [],
  });
}

function computeSceneConsensusHash(sc, code, beatStarts = []) {
  return hashConsensusArtifact({
    id: sc?.id || "",
    layout: sc?.layout || "",
    narration: sc?.narration || "",
    mustShowExact: sc?.mustShowExact || [],
    beatStarts: Array.isArray(beatStarts) ? beatStarts : [],
    code: String(code || ""),
  });
}

function normalizeHeroAssetId(raw, fallback = "") {
  return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || fallback;
}

function normalizeBlueprintHeroAssets(rawHeroAssets, sceneRefs = []) {
  const refHeroIds = Array.isArray(sceneRefs)
    ? sceneRefs.map((sd) => normalizeHeroAssetId(sd?.heroAssetId))
    : [];
  const dedupedHeroMap = new Map();
  for (let idx = 0; idx < (Array.isArray(rawHeroAssets) ? rawHeroAssets.length : 0); idx++) {
    const ha = rawHeroAssets[idx];
    const cleanId = normalizeHeroAssetId(ha?.id, `hero_${idx + 1}`);
    const layers = Array.isArray(ha?.layers)
      ? ha.layers.map((l) => String(l || "").replace(/[^a-zA-Z0-9_]/g, "")).filter(Boolean).slice(0, 12)
      : [];
    const usedInScenes = Array.isArray(ha?.usedInScenes)
      ? ha.usedInScenes.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const existing = dedupedHeroMap.get(cleanId);
    if (existing) {
      existing.usedInScenes = [...new Set([...existing.usedInScenes, ...usedInScenes])];
      continue;
    }
    if (dedupedHeroMap.size >= 2) continue;
    dedupedHeroMap.set(cleanId, {
      id: cleanId,
      fnName: `hero_${cleanId}`,
      name: String(ha?.name || cleanId).trim(),
      viewBox: String(ha?.viewBox || "0 0 960 540").trim(),
      canonicalSpecs: Array.isArray(ha?.canonicalSpecs) ? ha.canonicalSpecs.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 8) : [],
      layers: layers.length >= 2 ? layers : ["base", "primary", "detail", "accent"],
      usedInScenes,
    });
  }
  return [...dedupedHeroMap.values()].filter(
    (ha) => ha.usedInScenes.length >= 2 || refHeroIds.filter((sid) => sid === ha.id).length >= 2
  );
}

async function runCinematographerStage({
  storyPlan,
  storyAudit = null,
  topicSpec,
  directorSpec,
  availableAssets,
  mode,
  vibe = "editorial",
  themeId = null,
  intakeBudget = "balanced",
  endingArchetype = "systems_zoomout",
  slug,
  perf = null,
}) {
  // Pass 1B: Cinematographer (format mix, recurring visual motif, theme-matched gauge & 3-layer detail choreography)
  const cinePrompt = buildCinematographerPrompt(storyPlan, topicSpec, { availableAssets, mode, vibe, themeId, intakeBudget, endingArchetype });
  assertReferenceFree(cinePrompt, `impulse_cine_${slug}`);
  console.log(`[Impulse:${slug}] Stage 1B/4 — Cinematographer & Visual Continuity [${vibe}${themeId ? ` · ${themeId}` : ""}] (${directorSpec})...`);
  const { data: cinePlan, sec: cineSec } = await callJsonWithRepair(cinePrompt, directorSpec, `cine_${slug}`, perf, "stage1b_cine");
  if (perf) perf.recordStage("stage1b_cine", cineSec);

  const normalizedHeroAssets = normalizeBlueprintHeroAssets(cinePlan.heroAssets, cinePlan.sceneDirection);

  const dirById = new Map((cinePlan.sceneDirection || []).map((d, idx) => [d.id || `s${idx + 1}`, d]));
  const mergedScenes = storyPlan.scenes.map((sc, i) => {
    const id = `s${i + 1}`;
    const d = dirById.get(sc.id) || dirById.get(id) || (cinePlan.sceneDirection || [])[i] || {};
    const beats = (sc.beats || []).map((b, bi) => {
      const ch = (d.beatChoreography || [])[bi] || {};
      return {
        sentence: b.sentence,
        anchorWord: b.anchorWord,
        storyBeat: b.storyBeat || "",
        slotIdx: ch.slotIdx ?? bi,
        motionVerb: ch.motionVerb || "draw",
        action: ch.action || b.storyBeat || "",
      };
    });
    const normAnchor = (a) => (a && typeof a === "object" && a.motif
      ? { motif: String(a.motif), xPct: Number(a.xPct) || 50, yPct: Number(a.yPct) || 50, scale: Number(a.scale) || 1 }
      : null);
    return {
      ...sc,
      id,
      layout: d.layout || "chambers",
      heroAssetId: d.heroAssetId ? normalizeHeroAssetId(d.heroAssetId) : null,
      heroLayerDirectives: String(d.heroLayerDirectives || "").trim(),
      entryAnchor: normAnchor(d.entryAnchor),
      exitAnchor: normAnchor(d.exitAnchor),
      cameraIntent: d.cameraIntent || "",
      groundDetails: d.groundDetails || "",
      motifBridge: d.motifBridge || "",
      beats,
    };
  });

  return {
    cinePlan,
    cineSec,
    bpRaw: {
      vibe,
      narrativeArcId: storyPlan.narrativeArcId || "paradox_reveal",
      coreThesis: storyPlan.coreThesis || "",
      hookStrategy: storyPlan.hookStrategy || "",
      closingPayoff: storyPlan.closingPayoff || "",
      recurringMotif: storyPlan.recurringMotif || cinePlan.visualIdentity?.recurringMotif || "",
      headerLock: String(cinePlan.headerLock || "").trim(),
      heroAssets: normalizedHeroAssets,
      casualGaugeSpec: storyPlan.casualGaugeSpec || null,
      chosenThemeId: cinePlan.chosenThemeId || themeId,
      themeRationale: cinePlan.themeRationale,
      visualIdentity: cinePlan.visualIdentity,
      storyAudit,
      scenes: mergedScenes,
    },
  };
}

async function runWritersRoomDirector({ topicSpec, directorSpec, targetSceneCount, availableAssets, mode, vibe = "editorial", themeId = null, intakeBudget = "balanced", slug, perf = null }) {
  const { storyPlan, storyAudit, effectiveStoryTheme, storySec } = await runStoryArchitectStage({
    topicSpec, directorSpec, targetSceneCount, availableAssets, vibe, themeId, intakeBudget, slug, perf,
  });
  const { bpRaw, cineSec } = await runCinematographerStage({
    storyPlan, storyAudit, topicSpec, directorSpec, availableAssets, mode, vibe, themeId: effectiveStoryTheme, intakeBudget, slug, perf,
  });
  return {
    bpRaw,
    directorSec: Number((storySec + cineSec).toFixed(2)),
  };
}

function finalizeBlueprint({
  bpRaw,
  topicSpec,
  requestedThemeId,
  availableAssets,
  mode,
  directorMode,
  directorSec,
  directorSpec,
  intakeBudget,
  endingArchetype = "systems_zoomout",
  musicMode = "subtle",
}) {
  const themeId = requestedThemeId || normalizeThemeId(bpRaw.chosenThemeId);
  const chosenTheme = getThemeSpec(themeId);
  enforceThemeToneCongruence(bpRaw, chosenTheme);
  bpRaw.scenes.forEach((sc, i) => {
    sc.id = `s${i + 1}`;
    if (mode === "open-world") {
      sc.layout = "open-world";
    } else if (Array.isArray(topicSpec.preferredLayouts) && topicSpec.preferredLayouts[i]) {
      sc.layout = topicSpec.preferredLayouts[i];
    }
    if (!IMPULSE_LAYOUTS[sc.layout]) sc.layout = "chambers";
    if (sc.layout === "media-spotlight" && availableAssets.length === 0) {
      sc.layout = "editorial-poster";
    }
    if (!sc.narration && Array.isArray(sc.beats)) sc.narration = sc.beats.map((b) => b.sentence).join(" ");
  });
  const visualIdentity = bpRaw.visualIdentity || {
    headerStyle: "Uppercase kicker + heavy editorial display headline",
    chromeStyle: "Crisp 1px blueprint hairlines, tick-mark scales, <=3px corners",
    accentPrimary: chosenTheme.toneLock?.accentPrimary || "#0f766e",
    accentSecondary: chosenTheme.toneLock?.accentSecondary || "#d97706",
    alertColor: chosenTheme.toneLock?.alertColor || "#e11d48",
    recurringMotif: bpRaw.recurringMotif || "",
  };
  const blueprint = {
    ...bpRaw,
    chosenThemeId: chosenTheme.id,
    visualIdentity,
    chosenTheme,
    directorMode,
    directorSec,
    directorSpec,
    intakeBudget,
    endingArchetype,
    musicMode,
  };
  return { blueprint, chosenTheme };
}

async function runSinglePassDirector({ topicSpec, directorSpec, targetSceneCount, availableAssets, mode, vibe = "editorial", themeId = null, intakeBudget = "balanced", pace = "short", slug, perf = null }) {
  const paceSpec = IMPULSE_PACING_MODES[pace === "story" ? "story" : "short"];
  const themeMenu = Object.values(IMPULSE_THEMES)
    .map((t) => `- ${t.id}: ${t.name} — ${t.tagline}. Best for: ${t.bestFor}`)
    .join("\n");
  const nativeMenu = NATIVE_FORMAT_IDS
    .map((id) => {
      const l = IMPULSE_LAYOUTS[id];
      return `- "${l.id}" (${l.name} | ${l.modality}): ${l.bestFor}`;
    })
    .join("\n");

  const preferredLayoutsHint =
    mode === "open-world"
      ? `Use layout="open-world" for ALL ${targetSceneCount} scenes.`
      : Array.isArray(topicSpec.preferredLayouts) && topicSpec.preferredLayouts.length >= 2
        ? `Use these exact scene layouts in order: ${topicSpec.preferredLayouts.map((l, idx) => `s${idx + 1}="${l}"`).join(", ")}.`
        : `Pick the best native format per scene from the 11 formats above.`;

  const dirPrompt = `You are the Impulse v${IMPULSE_VERSION} single-pass Director designing a responsive ${targetSceneCount}-scene explainer (${paceSpec.targetRuntimeLabel}, pace="${paceSpec.id}") across Desktop (16:9), Tablet (4:3), and Mobile (9:16).
Domain: ${topicSpec.domain || "Technical Report"}
Source: ${topicSpec.sourceLabel || topicSpec.title}
Topic: ${topicSpec.title}
${topicSpec.learnerContext ? `Audience Context: ${topicSpec.learnerContext}\n` : ""}Verified Facts:
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}

Curated 9-Theme Library (${topicSpec.preferredThemeId ? `locked to ${topicSpec.preferredThemeId}` : "pick the SINGLE BEST fit"}):
${themeMenu}

11 Native Multi-Ratio Formats:
${nativeMenu}
${preferredLayoutsHint}

Design EXACTLY ${targetSceneCount} scenes ("s1".."s${targetSceneCount}"), each with 3 spoken sentences (32-46 words total) and exact mustShowExact labels.
Return STRICT JSON ONLY (no markdown fences):
{
  "chosenThemeId": "${ALL_THEME_IDS.join("|")}",
  "themeRationale": "1-2 sentences.",
  "visualIdentity": { "headerStyle": "...", "chromeStyle": "...", "accentPrimary": "#0f766e", "accentSecondary": "#d97706" },
  "scenes": [
    {
      "id": "s1",
      "layout": "${NATIVE_FORMAT_IDS.join("|")}",
      "shortLabel": "1 · Short Label",
      "narration": "Sentence 1. Sentence 2. Sentence 3.",
      "mustShowExact": ["..."],
      "beats": [
        { "sentence": "...", "anchorWord": "...", "slotIdx": 0, "motionVerb": "draw", "action": "..." },
        { "sentence": "...", "anchorWord": "...", "slotIdx": 1, "motionVerb": "flow", "action": "..." },
        { "sentence": "...", "anchorWord": "...", "slotIdx": 2, "motionVerb": "settle", "action": "..." }
      ]
    }
  ]
}`;
  assertReferenceFree(dirPrompt, `impulse_dir_${slug}`);
  console.log(`[Impulse:${slug}] Stage 1/4 — Single-Pass Director (${directorSpec})...`);
  const { data: bpRaw, sec: directorSec } = await callJsonWithRepair(dirPrompt, directorSpec, `dir_${slug}`, perf, "stage1_director");
  if (!Array.isArray(bpRaw?.scenes) || bpRaw.scenes.length < 2) {
    throw new Error("Director blueprint must contain at least 2 scenes");
  }
  if (perf) perf.recordStage("stage1_director", directorSec);
  bpRaw.storyAudit = auditScriptAntiSlop(bpRaw, topicSpec, { vibe, themeId, intakeBudget, pace: paceSpec.id });
  return { bpRaw, directorSec };
}

export function buildHeroAssetPrompt({
  assetSpec,
  topicSpec,
  chosenTheme,
  visualIdentity,
}) {
  const fnName = assetSpec.fnName || `hero_${assetSpec.id}`;
  const layersList = (assetSpec.layers || ["base", "primary", "detail", "accent"]).join(", ");
  const specsBlock = (assetSpec.canonicalSpecs || []).map((s, idx) => `  ${idx + 1}. ${s}`).join("\n");
  return `You are a Master Editorial Illustrator & SVG Technical Artist authoring ONE canonical, reusable layered SVG Hero Rig for Impulse v${IMPULSE_VERSION}.
Every scene in this film that shows "${assetSpec.name}" will mount THIS EXACT master SVG plate via \`api.hero("${assetSpec.id}")\` so visual details, proportions, silhouette, and item counts stay 100% IDENTICAL across every cut!

TOPIC: ${topicSpec.title} (${topicSpec.domain || "Editorial"})
HERO ASSET ID: "${assetSpec.id}" | NAME: "${assetSpec.name}"
CANONICAL COORDINATE BOX: 0..960 wide by 0..540 tall (viewBox="0 0 960 540")
CANONICAL VISUAL INVARIANTS (OBEY EVERY COUNT & PROPORTION EXACTLY):
${specsBlock || "  1. Rich museum-grade editorial illustration with crisp inked contours and layered fills."}

REQUIRED NAMED CONTROLLABLE LAYERS (return EVERY key in \`layers\` as an SVG \`<g>\` group so scenes can animate, fade, zoom, or highlight them cleanly!):
  [${layersList}]

${chosenTheme?.spec || ""}

VISUAL IDENTITY PALETTE:
  accentPrimary: "${visualIdentity?.accentPrimary || chosenTheme?.toneLock?.accentPrimary || "#0f4c81"}"
  accentSecondary: "${visualIdentity?.accentSecondary || chosenTheme?.toneLock?.accentSecondary || "#c98a2b"}"
  alertColor: "${visualIdentity?.alertColor || chosenTheme?.toneLock?.alertColor || "#c8402f"}"

STRICT HERO RIG CONTRACT:
1. Define ONE pure function: \`function ${fnName}(api, opts = {}) { ... }\`.
2. Prefix EVERY SVG \`<defs>\` \`id\` and \`url(#...)\` with \`const p = (opts && opts.prefix) ? String(opts.prefix) : "${assetSpec.id}_";\` so multiple mounts never collide!
3. Build a rich, unmistakable, museum-grade illustration (120..360 SVG nodes: sculpted cubic Beziers, fine ink contours, subtle woodblock/architectural gradients, exact landmark geometry inside \`0..960 x 0..540\`).
4. DO NOT bake prose captions or scene headers into the master plate — keep it pure artwork so each scene adds its own crisp localized callouts without collisions!
5. Group elements cleanly into named \`<g>\` layers matching [${layersList}], append them into \`root = api.el("g", {})\`, and return:
   \`return { root, layers: { ... }, bounds: { w: 960, h: 540 }, setState(st = {}) { ... } };\`
   where \`setState(st)\` smoothly adjusts layer opacities or optional semantic states (e.g., \`fadeLevel\`, \`highlightMix\`, \`explodeY\`) using numeric values 0..1.
6. CSP-SAFE: Always create SVG elements via \`api.el(...)\`. ZERO literal http://, https://, fetch(, XMLHttpRequest, new WebSocket(, data-theme=.
7. Return ONLY raw valid JavaScript defining \`function ${fnName}(api, opts = {}) { ... }\`. No markdown fences, no commentary, no duplicate function copy.`;
}

async function authorSingleHeroAsset({
  assetSpec,
  topicSpec,
  chosenTheme,
  visualIdentity,
  heroSpec,
  chromePool,
  heroesDir,
  slug,
  perf = null,
}) {
  const fnName = assetSpec.fnName || `hero_${assetSpec.id}`;
  const prompt = buildHeroAssetPrompt({ assetSpec, topicSpec, chosenTheme, visualIdentity });
  assertReferenceFree(prompt, `impulse_hero_${slug}_${assetSpec.id}`);
  const previewPath = heroesDir ? path.join(heroesDir, `${assetSpec.id}_preview.jpg`) : null;
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptPrompt = attempt === 0 || !lastErr
      ? prompt
      : `${prompt}\n\nPREVIOUS ATTEMPT FAILED (${lastErr.message}). Return ONLY raw valid JavaScript defining \`function ${fnName}(api, opts = {}) { ... }\` with >= 60 rich SVG nodes and zero runtime errors.`;
    const res = await callImpulseModel(attemptPrompt, heroSpec, `hero_${slug}_${assetSpec.id}_try${attempt}`);
    if (perf) perf.recordLlmCall({ stage: "stage2b_hero_rig", agentSpec: heroSpec, promptChars: attemptPrompt.length, responseChars: (res.text || "").length, sec: res.sec });
    const tmpPreviewPath = heroesDir ? path.join(heroesDir, `${assetSpec.id}_preview_init_${randomUUID().slice(0, 8)}.jpg`) : null;
    try {
      const code = sanitizeImpulseSceneJs(extractFunctionJs(res.text, fnName));
      validateImpulseHeroJs(code, fnName);
      let chromeCheck = { err: null, svgNodes: 0, layerNames: assetSpec.layers || [], bounds: { w: 960, h: 540 } };
      let freshPreviewRendered = false;
      if (chromePool && typeof chromePool.auditHeroAsset === "function") {
        if (heroesDir) await fs.mkdir(heroesDir, { recursive: true });
        chromeCheck = await chromePool.auditHeroAsset({
          heroId: assetSpec.id,
          fnName,
          code,
          backdrop: chosenTheme?.backdrop || "#f5edd9",
          outPath: tmpPreviewPath,
        });
        if (chromeCheck.err) throw new Error(`Hero runtime error: ${chromeCheck.err}`);
        if ((chromeCheck.svgNodes || 0) < 25) throw new Error(`Hero rig too sparse (${chromeCheck.svgNodes} SVG nodes)`);
        if (tmpPreviewPath && previewPath && isReadableNonEmptyFile(tmpPreviewPath)) {
          await fs.rename(tmpPreviewPath, previewPath);
          freshPreviewRendered = true;
        }
      }
      if (heroesDir) {
        await fs.mkdir(heroesDir, { recursive: true });
        await fs.writeFile(path.join(heroesDir, `${assetSpec.id}.js`), code, "utf8");
      }
      return {
        ...assetSpec,
        fnName,
        code,
        sec: res.sec,
        svgNodes: chromeCheck.svgNodes || 0,
        verifiedLayers: chromeCheck.layerNames?.length ? chromeCheck.layerNames : (assetSpec.layers || []),
        bounds: chromeCheck.bounds || { w: 960, h: 540 },
        previewPath: freshPreviewRendered ? `stages/03_heroes/${assetSpec.id}_preview.jpg` : null,
        _freshPreviewRendered: freshPreviewRendered,
      };
    } catch (err) {
      if (tmpPreviewPath) await fs.rm(tmpPreviewPath, { force: true }).catch(() => {});
      lastErr = err;
      if (attempt === 1) throw err;
    }
  }
}

function buildScenePrompt({
  topicSpec,
  sc,
  i,
  totalScenes,
  aud,
  chosenTheme,
  visualIdentity,
  casualGaugeSpec,
  coreThesis = "",
  openingHook = "",
  headerLock = "",
  heroAssets = [],
  vibe = "editorial",
  intakeBudget = "balanced",
  endingArchetype = "systems_zoomout",
  availableAssets,
  fnName,
  prefix,
}) {
  const layoutId = sc.layout;
  const lay = IMPULSE_LAYOUTS[layoutId] || IMPULSE_LAYOUTS.chambers;
  const hasAud = Boolean(aud && Array.isArray(aud.beatStarts) && typeof aud.durationSec === "number");
  const beatSummary = (sc.beats || [])
    .map((b, bi) => {
      const onset = hasAud ? ` (onset t=${aud.beatStarts[bi] ?? 0}s)` : "";
      const anchor = b.anchorWord ? ` | AnchorWord="${b.anchorWord}"` : "";
      return `  Beat ${bi}${onset}: "${b.sentence}"${anchor} | Slot=${b.slotIdx ?? bi} | Verb=${b.motionVerb || "draw"} | Action=${b.action || b.storyBeat || ""}`;
    })
    .join("\n");

  const photoAssets = availableAssets.filter((k) => /^photo_/i.test(k));
  const assetNote = availableAssets.length > 0
    ? `\nAVAILABLE REAL PHOTOGRAPHS & TRANSPARENT CUTOUT ASSETS: ${JSON.stringify(availableAssets)}${
        photoAssets.length > 0
          ? `\n  - REAL PHOTOGRAPHIC EXAMPLES (${photoAssets.join(", ")}): SHOW real photos on screen instead of describing physical examples only in words! Frame each real photo via \`api.photoCard(st, "photo_...", { id, x, y, w, h, u, clock: S.clock, caption, subcaption, badge, badgeColor, style: "${chosenTheme.toneLock?.gaugeStyle || "editorial"}", dark: ${Boolean(chosenTheme.toneLock?.dark)} })\` (supports smooth 60fps Ken Burns slow-zoom, theme-matched frame, crisp top-left verdict badge, and non-overlapping bottom caption strip!). On Desktop/Tablet place comparison photoCards side-by-side; on Mobile 9:16 stack photoCards cleanly vertically inside \`y < 860\`!`
          : ""
      }\n  - For transparent-background PNG cutouts (like "hero_cutout"), composite cleanly inside \`st.mediaLayer\` via \`api.cutout(st, "hero_cutout", { x, y, w, h, u: S.beat(0), clock: S.clock, floatPx: 4, shadow: true })\` — NEVER place text on top of the cutout area, keep it cleanly framed beside or above/below callouts!\n  - For full-frame UI screenshots, use \`api.mountMedia(st, key, ...)\` or \`api.assetUrl(key)\`.\n`
    : "";

  const symSuggestion = suggestSymbolsForTopic(topicSpec);
  const symbolNote = symSuggestion?.guide
    ? `BUILT-IN VECTOR SYMBOLS AVAILABLE (\`api.symbol(svg, name, { x, y, size, color, accent, badgeBg? })\`): ${symSuggestion.guide}`
    : "";

  const gaugeNote = vibe === "doomscroll" && (casualGaugeSpec || sc.gaugeArc || sc.stampCallout)
    ? `THEME-MATCHED LIVE GAUGE & STAMP SPEC (VIBE="${vibe}" | THEME="${chosenTheme.id}" | STYLE="${chosenTheme.toneLock?.gaugeStyle || "telemetry"}"): Gauge=${JSON.stringify(casualGaugeSpec || { label: chosenTheme.toneLock?.exampleGaugeLabel || "STATUS", states: chosenTheme.toneLock?.exampleGaugeStates || ["OPTIMAL", "ELEVATED", "CRITICAL"], style: chosenTheme.toneLock?.gaugeStyle || "telemetry", dark: chosenTheme.toneLock?.dark ?? true })} | Scene Arc=${JSON.stringify(sc.gaugeArc || { from01: 0.75, to01: 0.9, valueText: "" })} | Reaction Stamp="${sc.stampCallout || ""}"`
    : (vibe === "punchy" && sc.stampCallout ? `OPTIONAL PAYOFF STAMP (clean negative space only; NO top-right gauge box): "${sc.stampCallout}"` : "");

  const matchedHero = sc.heroAssetId
    ? (heroAssets || []).find((h) => h.id === sc.heroAssetId)
    : ((heroAssets || []).find((h) => Array.isArray(h.usedInScenes) && h.usedInScenes.includes(sc.id)) || null);
  const heroRigNote = (heroAssets || []).length > 0
    ? `\nSHARED MASTER HERO SVG RIG(S) REGISTERED IN \`api.hero(id, opts)\` (CRITICAL — LOCKS 100% VISUAL CONTINUITY ACROSS EVERY CUT!):\n${(heroAssets || []).map((h) => {
        const layers = (h.verifiedLayers || h.layers || []).join(", ");
        const specs = (h.canonicalSpecs || []).join(" | ");
        return `  - id="${h.id}" (${h.name}, bounds ${h.bounds?.w || 960}x${h.bounds?.h || 540}, ${h.svgNodes || 100}+ SVG nodes)\n    Controllable layers: [${layers}]\n    Canonical specs: ${specs}`;
      }).join("\n")}${
        matchedHero
          ? `\n  -> THIS SCENE USES HERO RIG "${matchedHero.id}"! Mount it with:\n     \`const rig = api.hero("${matchedHero.id}", { prefix: "${prefix}hr_" });\`\n     \`svg.appendChild(rig.root);\`\n     \`rig.fitToBox(x, y, w, h, "contain"); // or "cover" for full-bleed 16:9/4:3/9:16!\`\n     NEVER redraw "${matchedHero.name}" from scratch with different shapes or counts! Reuse \`rig.root\`, transform/zoom it cleanly, and animate its named \`rig.layers.<name>\` groups (or \`rig.setState(...)\`) across beats!${sc.heroLayerDirectives ? `\n  -> LAYER DIRECTIVES FOR THIS SCENE: ${sc.heroLayerDirectives}` : ""}`
          : ""
      }\n`
    : "";

  const anchorNote = (sc.entryAnchor || sc.exitAnchor)
    ? `MATCH-CUT ANCHORS: entry=${sc.entryAnchor ? JSON.stringify(sc.entryAnchor) : "none"} | exit=${sc.exitAnchor ? JSON.stringify(sc.exitAnchor) : "none"}`
    : "";

  const detailDirectives = [
    sc.narrativeRole ? `NARRATIVE ROLE: ${sc.narrativeRole}` : "",
    coreThesis ? `VIDEO CORE THESIS (ONE UNIFIED STORY): ${coreThesis}` : "",
    headerLock ? `UNIFORM HEADER FORMAT LOCK (USE THIS EXACT STYLE — NEVER DRIFT PREFIXES): ${headerLock}` : "",
    i === totalScenes - 1 && openingHook ? `SCENE 1 OPENING HOOK TO PAY OFF VISUALLY: "${openingHook}"` : "",
    gaugeNote,
    symbolNote,
    anchorNote,
    sc.cameraIntent ? `CAMERA & STAGING INTENT: ${sc.cameraIntent}` : "",
    sc.groundDetails ? `SCHEMATIC GROUND DETAILS (15-28% contrast tactile craft): ${sc.groundDetails}` : "",
    sc.motifBridge ? `RECURRING MOTIF CONTINUITY: ${sc.motifBridge}` : "",
    Array.isArray(sc.visualDetails) && sc.visualDetails.length
      ? `HIGH-DETAIL CONCRETE VISUALS TO RENDER:\n${sc.visualDetails.map((d, idx) => `  ${idx + 1}. ${d}`).join("\n")}`
      : "",
  ].filter(Boolean).join("\n");

  const timingBlock = hasAud
    ? `TIMED BEAT SHOT LIST (EXACT MEASURED SPOKEN ONSETS):
${beatSummary}

EXACT MEASURED WORD TIMESTAMPS (local seconds):
${JSON.stringify(aud.wordMap)}`
    : `TIMED BEAT SHOT LIST (LIVE RUNTIME-SYNCED VIA S.beat(0|1|2), S.beatSpan(i), S.beatStarts[i], AND S.cue("word", 0.75, i)):
${beatSummary}

RUNTIME TIMING SYNC RULE: Audio alignment binds automatically at runtime — drive ALL beat transitions and SFX cues from \`S.beat(0|1|2)\`, \`S.beatSpan(i)\`, \`S.cue("anchorWord", 0.75, i)\`, and \`S.beatStarts[i]\` (NEVER hardcode timestamps!).`;

  return `You are a Principal Motion-Graphics Director & Responsive Visual Engineer authoring Scene ${i + 1} of ${totalScenes} for Impulse v${IMPULSE_VERSION} (Vibe = "${vibe}" | Intake Budget = "${intakeBudget}").

TOPIC: ${topicSpec.title} (Domain: ${topicSpec.domain || "Technical"})
SCENE ${i + 1}: "${sc.shortLabel}" | LAYOUT: "${layoutId}" (${lay.name}) | Duration: ${hasAud ? `${aud.durationSec.toFixed(2)}s` : "~15s (runtime-synced)"}
NARRATION: "${sc.narration}"
EXACT VERBATIM LABELS & NUMBERS (MUST RENDER VISIBLY ON SCREEN IN SVG <text> OR .imp-html): ${JSON.stringify(sc.mustShowExact || [])}${assetNote}${heroRigNote}
${detailDirectives ? `\nFILM DIRECTION & CONCRETE DETAIL BRIEF:\n${detailDirectives}\n` : ""}
${timingBlock}

${chosenTheme.spec}

${IMPULSE_CRAFT_PLAYBOOK}

${LAYOUT_REFERENCE_SHOTS[layoutId] || LAYOUT_REFERENCE_SHOTS.chambers}

${buildImpulseSceneContract(fnName, prefix, layoutId, visualIdentity, vibe, chosenTheme, { intakeBudget, isFinalScene: i === totalScenes - 1, endingArchetype })}`;
}

export function resolveFastSceneAgent(agentSpec) {
  const norm = normalizeAgentSpec(agentSpec || "claude:opus:low");
  if (/^claude:opus\b/i.test(norm)) return "claude:sonnet:low";
  return norm;
}

export function resolveBuildFastDefaults(opts = {}) {
  const fastMode = Boolean(opts.fast);
  const agentSpec = normalizeAgentSpec(opts.agent || "claude:opus:low");
  const directorSpec = normalizeAgentSpec(opts.directorAgent || agentSpec);
  const storySpec = normalizeAgentSpec(opts.storyAgent || directorSpec);
  const rawAuthorMode = opts.authorMode === undefined || opts.authorMode === null || opts.authorMode === ""
    ? "code"
    : String(opts.authorMode).trim().toLowerCase();
  if (rawAuthorMode !== "code" && rawAuthorMode !== "declarative") {
    throw new Error(`Unsupported authorMode "${opts.authorMode}". Use "code" or "declarative".`);
  }
  const authorMode = rawAuthorMode;
  const sceneAgentSpec = normalizeAgentSpec(
    opts.sceneAgent || (authorMode === "declarative" && fastMode ? resolveFastSceneAgent(agentSpec) : agentSpec)
  );
  const heroSpec = normalizeAgentSpec(opts.heroAgent || sceneAgentSpec);
  const repairSpec = resolveRepairAgentSpec(
    opts.repairAgent || (fastMode ? resolveFastSceneAgent(agentSpec) : undefined),
    agentSpec
  );
  // Two-Pass Writers' Room (Story Architect -> Cinematographer || Audio) delivers far higher spatial craft
  // for only ~30s over unified single-pass; keep writers-room as default for bespoke code even under --fast!
  const rawDirectorMode = opts.directorMode === undefined || opts.directorMode === null || opts.directorMode === ""
    ? (fastMode && authorMode === "declarative" ? "unified" : "writers-room")
    : String(opts.directorMode).trim().toLowerCase();
  if (!["writers-room", "unified", "single-pass"].includes(rawDirectorMode)) {
    throw new Error(`Unsupported directorMode "${opts.directorMode}". Use "writers-room", "unified", or "single-pass".`);
  }
  return { fastMode, agentSpec, directorSpec, storySpec, heroSpec, authorMode, sceneAgentSpec, repairSpec, directorMode: rawDirectorMode };
}

export function applySurgicalPatches(code, patches) {
  if (typeof code !== "string" || !code.trim()) {
    throw new Error("Cannot apply surgical patches to empty scene code");
  }
  const list = Array.isArray(patches) ? patches : (Array.isArray(patches?.patches) ? patches.patches : null);
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("Surgical patch response must contain a non-empty array of { find, replace } edits");
  }
  if (list.length > 12) {
    throw new Error(`Surgical patch exceeded safety cap (${list.length} > 12 edits)`);
  }
  let next = code;
  const applied = [];
  for (let idx = 0; idx < list.length; idx++) {
    const p = list[idx];
    const find = typeof p?.find === "string" ? p.find : "";
    const replace = typeof p?.replace === "string" ? p.replace : null;
    if (!find || replace === null) {
      throw new Error(`Surgical patch #${idx + 1} missing valid "find"/"replace" strings`);
    }
    if (find === replace) {
      throw new Error(`Surgical patch #${idx + 1} is a no-op (find === replace)`);
    }
    if (replace.length > Math.max(4000, find.length * 4 + 600)) {
      throw new Error(`Surgical patch #${idx + 1} replacement too large (${replace.length} chars)`);
    }
    const first = next.indexOf(find);
    if (first === -1) {
      throw new Error(`Surgical patch #${idx + 1} target snippet not found verbatim`);
    }
    const second = next.indexOf(find, first + 1);
    if (second !== -1) {
      throw new Error(`Surgical patch #${idx + 1} target matched multiple locations (ambiguous)`);
    }
    next = next.slice(0, first) + replace + next.slice(first + find.length);
    applied.push({ idx, deltaChars: replace.length - find.length });
  }
  return { code: next, appliedCount: applied.length, applied };
}

function buildSurgicalPatchPrompt({ fnName, layoutId, issues, code, mustShowExact = [] }) {
  return `Apply the MINIMAL surgical search/replace edits to fix these exact Headless Chrome QA defects in \`${fnName}(root, api)\` (layout="${layoutId}").
CRITICAL RULES:
- PRESERVE 99% of the bespoke editorial SVG/Canvas2D illustration untouched! Only modify the exact coordinates, font-size, spacing, label string, or opacity lines needed to eliminate every listed defect.
- Every "find" string MUST match a SINGLE verbatim substring in CURRENT CODE (include 1-2 surrounding lines if needed for uniqueness).
- Keep all mustShowExact labels verbatim on screen: ${JSON.stringify(mustShowExact)}.
- Never introduce http://, https://, if (S.cue(...)), or latch[.

CHROME QA DEFECTS TO FIX:
${issues}

CURRENT CODE:
${code}

Return STRICT JSON ONLY (no markdown fences, <= 12 minimal edits):
{
  "patches": [
    { "find": "exact verbatim unique snippet from CURRENT CODE", "replace": "minimal fixed replacement" }
  ]
}`;
}

async function runUnifiedFastDirector({
  topicSpec,
  directorSpec,
  targetSceneCount,
  availableAssets,
  mode,
  vibe = "editorial",
  themeId = null,
  intakeBudget = "balanced",
  endingArchetype = "auto",
  pace = "short",
  slug,
  perf = null,
}) {
  const paceSpec = IMPULSE_PACING_MODES[pace === "story" ? "story" : "short"];
  const effectiveTheme = themeId ? getThemeSpec(themeId) : null;
  const preferredLayoutsHint =
    mode === "open-world"
      ? `Use layout="open-world" for ALL ${targetSceneCount} scenes.`
      : Array.isArray(topicSpec.preferredLayouts) && topicSpec.preferredLayouts.length >= 2
        ? `Use these exact scene layouts in order: ${topicSpec.preferredLayouts.map((l, idx) => `s${idx + 1}="${l}"`).join(", ")}.`
        : `Pick the best native format per scene from: ${NATIVE_FORMAT_IDS.join(", ")}.`;

  const endingHint = endingArchetype !== "auto"
    ? `Lock endingArchetype="${endingArchetype}".`
    : `Choose the best endingArchetype from: ${ENDING_ARCHETYPE_IDS.join(" | ")} (bookend_mirror for stories/mysteries/history/art; systems_zoomout for engineering/science; practical_button for how-to/finance/living/craft; open_horizon for literature/geography/wonder).`;

  const themeHint = effectiveTheme
    ? `Lock chosenThemeId="${effectiveTheme.id}" (${effectiveTheme.name}, ${effectiveTheme.toneLock?.dark ? "dark" : "light"}).`
    : `Choose the single best theme from: ${ALL_THEME_IDS.join(", ")}.`;

  const isGaugeVibe = vibe === "doomscroll";
  const isStrictIntake = String(intakeBudget || "balanced").toLowerCase() === "strict";
  const effUnifiedMin = paceSpec.id === "story" ? (isStrictIntake ? 145 : paceSpec.targetWordsMin) : 110;
  const effUnifiedMax = paceSpec.id === "story" ? (isStrictIntake ? 200 : paceSpec.targetWordsMax) : (isStrictIntake ? 135 : 145);
  const effUnifiedMustMax = paceSpec.id === "story" ? (isStrictIntake ? 12 : paceSpec.maxTotalMustShow) : 8;
  const unifiedWordRange = `${effUnifiedMin}-${effUnifiedMax} words (~${Math.round(effUnifiedMin / Math.max(1, targetSceneCount))}-${Math.round(effUnifiedMax / Math.max(1, targetSceneCount))} words per scene)`;
  const prompt = `You are the Impulse v${IMPULSE_VERSION} Unified Fast Director producing a single-pass documentary storyboard + bespoke editorial art-direction blueprint for a ${targetSceneCount}-scene explainer (${paceSpec.targetRuntimeLabel}, pace="${paceSpec.id}", vibe="${vibe}", intakeBudget="${intakeBudget}").

TOPIC: ${topicSpec.title}
DOMAIN: ${topicSpec.domain || "Technical"}
${topicSpec.learnerContext ? `AUDIENCE: ${topicSpec.learnerContext}\n` : ""}VERIFIED FACTS:
${(topicSpec.facts || []).map((f, i) => `${i + 1}. ${f}`).join("\n")}
${availableAssets.length > 0 ? `AVAILABLE REAL MEDIA ASSETS: ${JSON.stringify(availableAssets)}\n` : ""}
CRAFT, CAUSAL STORYTELLING & ANTI-SLOP LAWS (STRICT!):
1. THE "BUT / THEREFORE" CAUSAL SPINE (ZERO "AND ALSO..." TRIVIA LISTS!): Never make the viewer ask "why are you telling me this?" Scene 1 MUST open ONE sharp burning question/paradox; EVERY next scene MUST connect via **BUT** (reversal/obstacle) or **THEREFORE** (direct consequence) — drop unrelated source bullets that break the causal chain! Define one crisp \`coreThesis\` and one resonant \`closingPayoff\` that answers Scene 1's opening hook — NEVER introduce a disconnected side-fact in the final sentence or write robotic wrap-ups ("In conclusion", "So remember", "Ultimately", "Thanks for watching").
2. CALM COGNITIVE INTAKE: Keep total spoken script within ${unifiedWordRange} with concrete numbers, vivid spoken cadence, and 1-2 \`mustShowExact\` anchors per scene (<= ${effUnifiedMustMax} total).
3. PAINTERLY BESPOKE EDITORIAL ART DIRECTION (ZERO CLIPART BOXES OR CORPORATE FLOWCHARTS!): For EVERY scene, specify 2-3 vivid, painterly, physical editorial illustrations in \`visualDetails\` (authentic instruments, architectural cross-sections, tactile maps, mechanical cutaways, or hand-inked objects matched to the domain) plus crisp \`cameraIntent\`, subtle 15-22% \`groundDetails\`, and \`motifBridge\` continuity! NEVER ask for plain white boxes with tiny icons or generic before/after flowchart cards.${!isGaugeVibe ? " Keep the top-right corner completely clean — never add floating corner gauges or mini-map inset boxes." : ""}
4. ${endingHint}
5. ${themeHint}
6. ${preferredLayoutsHint}
7. Assign 3 beats per scene, each with an exact spoken \`anchorWord\`, concise \`motionVerb\` ("draw"|"morph"|"flow"|"zoom"|"explode"|"highlight"|"simulate"|"settle"), and concrete visual \`action\`.

Return ONLY raw valid JSON (no markdown fences):
{
  "coreThesis": "1 crisp sentence",
  "hookStrategy": "how scene 1 opens",
  "closingPayoff": "exact final closing sentence echoing scene 1's hook",
  "endingArchetype": "bookend_mirror|systems_zoomout|practical_button|open_horizon|native_film_coda|ouroboros_loop",
  "narrativeArcId": "myth_vs_reality|paradox_reveal|bottleneck_unlock|system_anatomy|failure_rootcause_fix",
  "chosenThemeId": "...",
  "recurringMotif": "1 concrete physical visual motif evolving across all scenes",
  "casualGaugeSpec": ${isGaugeVibe ? `{ "label": "SHORT METRIC", "states": ["LOW", "MID", "HIGH"] }` : "null"},
  "visualIdentity": { "headerStyle": "...", "chromeStyle": "...", "accentPrimary": "#...", "accentSecondary": "#...", "alertColor": "#...", "recurringMotif": "..." },
  "scenes": [
    {
      "id": "s1",
      "layout": "...",
      "narrativeRole": "Cold-Open Hook | Mechanism | Proof | Verdict",
      "causalFromPrev": "OPEN_LOOP | BUT: ... | THEREFORE: ...",
      "shortLabel": "1 · Short Title",
      "voiceTone": "hook|mechanism|verdict",${isGaugeVibe ? `
      "gaugeArc": { "from01": 0.4, "to01": 0.85, "valueText": "SHORT STAT" },
      "stampCallout": "SHORT STAMP",` : ""}
      "narration": "2-3 crisp spoken sentences",
      "mustShowExact": ["exact number or term 1", "exact term 2"],
      "visualDetails": ["bespoke editorial illustration 1 to draw", "bespoke illustration 2 showing motif transformation"],
      "cameraIntent": "1 crisp sentence on spatial composition across 16:9 / 4:3 / 9:16 and api.focusLayer progression",
      "groundDetails": "subtle 15-22% contrast tactile background craft",
      "motifBridge": "how the recurringMotif carries into the next cut",
      "beats": [
        { "sentence": "...", "anchorWord": "keyWord", "motionVerb": "draw", "action": "concrete visual action" },
        { "sentence": "...", "anchorWord": "keyWord", "motionVerb": "highlight", "action": "concrete visual action" },
        { "sentence": "...", "anchorWord": "keyWord", "motionVerb": "settle", "action": "concrete visual action" }
      ]
    }
  ]
}`;

  console.log(`[Impulse:${slug}] Stage 1/3 — Unified Fast Director [${vibe} · ${themeId || "auto"} · intake=${intakeBudget} · ending=${endingArchetype}] (${directorSpec})...`);
  const t0 = performance.now();
  const res = await callImpulseModel(prompt, directorSpec, `unified_dir_${slug}`);
  if (perf) perf.recordLlmCall({ stage: "stage1a_story", agentSpec: directorSpec, promptChars: prompt.length, responseChars: (res.text || "").length, sec: res.sec });
  let bpRaw = parseJsonResilient(res.text);
  if (!Array.isArray(bpRaw?.scenes) || bpRaw.scenes.length < 2) {
    throw new Error("Unified Fast Director returned invalid scenes array");
  }
  const effThemeId = themeId || normalizeThemeId(bpRaw.chosenThemeId) || "architectural_cutaway";
  let storyAudit = auditScriptAntiSlop(bpRaw, topicSpec, { vibe, themeId: effThemeId, intakeBudget, pace: paceSpec.id });
  console.log(`  Unified Story Audit: score=${storyAudit.score}/100 | words=${storyAudit.stats.totalWords} [${storyAudit.stats.sceneWordCounts.join("/")}] | mustShow=${storyAudit.stats.totalMustShow} | issues=${storyAudit.issues.length} (${res.sec}s)`);

  // Only run a fast patch pass if score < 85 or hook-closer thread is broken
  if (storyAudit.score < 85 || storyAudit.stats.hookCloserLinked === false) {
    const fixPrompt = `Fix ONLY these script issues in the JSON below while preserving exact structure, theme, layouts, and beatVerbs:
${storyAudit.issues.map((x, idx) => `${idx + 1}. ${x}`).join("\n")}
Keep ${effUnifiedMin}-${effUnifiedMax} total words, <= ${effUnifiedMustMax} mustShowExact, and make the final sentence echo Scene 1's opening hook cleanly.
Return ONLY the fixed JSON object.
CURRENT JSON:
${JSON.stringify(bpRaw)}`;
    try {
      const polishSpec = resolveFastSceneAgent(directorSpec);
      const fixRes = await callImpulseModel(fixPrompt, polishSpec, `unified_fix_${slug}`);
      if (perf) perf.recordLlmCall({ stage: "stage1a_story", agentSpec: polishSpec, promptChars: fixPrompt.length, responseChars: (fixRes.text || "").length, sec: fixRes.sec });
      const patched = parseJsonResilient(fixRes.text);
      if (Array.isArray(patched?.scenes) && patched.scenes.length === bpRaw.scenes.length) {
        bpRaw = patched;
        storyAudit = auditScriptAntiSlop(bpRaw, topicSpec, { vibe, themeId: effThemeId, intakeBudget, pace: paceSpec.id });
        console.log(`  Unified Story Polish: score=${storyAudit.score}/100 | words=${storyAudit.stats.totalWords} | issues=${storyAudit.issues.length} (${fixRes.sec}s)`);
      }
    } catch (fixErr) {
      console.warn(`  Unified Story Polish skipped (${fixErr?.message || fixErr}); keeping initial draft.`);
    }
  }

  bpRaw.storyAudit = storyAudit;
  const directorSec = Number(((performance.now() - t0) / 1000).toFixed(2));
  if (perf) perf.recordStage("stage1a_story", directorSec);
  return { bpRaw, storyAudit, directorSec };
}

async function authorDeclarativeScene({
  topicSpec,
  sc,
  i,
  totalScenes,
  aud,
  chosenTheme,
  visualIdentity,
  casualGaugeSpec,
  coreThesis = "",
  openingHook = "",
  vibe = "editorial",
  intakeBudget = "balanced",
  endingArchetype = "systems_zoomout",
  availableAssets = [],
  slug,
  sceneAgentSpec,
  perf = null,
}) {
  const fnName = `mount_${slug}_s${i + 1}`;
  const prefix = `${slug.slice(0, 4)}_s${i + 1}_`;
  const layoutId = sc.layout || "editorial-poster";
  const isFinalScene = i === totalScenes - 1;
  const prompt = buildDeclarativeScenePrompt({
    topicSpec,
    sc,
    i,
    totalScenes,
    aud: aud || { durationSec: 15, beatStarts: [0.2, 5.0, 10.0] },
    chosenTheme,
    visualIdentity,
    casualGaugeSpec,
    coreThesis,
    openingHook,
    vibe,
    intakeBudget,
    endingArchetype,
    availableAssets,
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await callImpulseModel(prompt, sceneAgentSpec, `spec_${slug}_${sc.id}_try${attempt}`);
    if (perf) perf.recordLlmCall({ stage: "stage3_author", agentSpec: sceneAgentSpec, promptChars: prompt.length, responseChars: (res.text || "").length, sec: res.sec });
    try {
      const rawSpec = parseJsonResilient(res.text);
      const spec = normalizeSceneSpec(rawSpec, {
        layout: layoutId,
        sc,
        themeSpec: chosenTheme,
        visualIdentity,
        availableAssets,
        vibe,
        intakeBudget,
        isFinalScene,
      });
      const code = compileSceneSpecToJs({
        spec,
        fnName,
        prefix,
        themeSpec: chosenTheme,
        visualIdentity,
        vibe,
        isFinalScene,
        endingArchetype,
      });
      validateImpulseSceneJs(code, fnName);
      const craftAudit = auditVisualCraft(code);
      return { fnName, prefix, layoutId: spec.layout, code, sceneSpec: spec, craftAudit, sec: res.sec, authorMode: "declarative" };
    } catch (err) {
      if (attempt === 1) throw err;
    }
  }
}

async function authorSingleScene({ topicSpec, sc, i, totalScenes, aud, chosenTheme, visualIdentity, casualGaugeSpec, coreThesis = "", openingHook = "", headerLock = "", heroAssets = [], vibe, intakeBudget = "balanced", endingArchetype = "systems_zoomout", availableAssets, slug, agentSpec, perf = null }) {
  const fnName = `mount_${slug}_s${i + 1}`;
  const prefix = `${slug.slice(0, 4)}_s${i + 1}_`;
  const layoutId = sc.layout;
  const prompt = buildScenePrompt({ topicSpec, sc, i, totalScenes, aud, chosenTheme, visualIdentity, casualGaugeSpec, coreThesis, openingHook, headerLock, heroAssets, vibe, intakeBudget, endingArchetype, availableAssets, fnName, prefix });

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptPrompt = attempt === 0 || !lastErr
      ? prompt
      : `${prompt}\n\nPREVIOUS ATTEMPT REJECTED BY VALIDATOR (${lastErr.message}). Return ONLY raw valid JavaScript defining \`function ${fnName}(root, api) { ... }\` with zero prose, zero markdown fences, and zero syntax errors.`;
    const res = await callImpulseModel(attemptPrompt, agentSpec, `svg_${slug}_${sc.id}_try${attempt}`);
    if (perf) perf.recordLlmCall({ stage: "stage3_author", agentSpec, promptChars: attemptPrompt.length, responseChars: (res.text || "").length, sec: res.sec });
    const code = sanitizeImpulseSceneJs(extractFunctionJs(res.text, fnName));
    try {
      validateImpulseSceneJs(code, fnName);
      const craftAudit = auditVisualCraft(code);
      return { fnName, prefix, layoutId, code, craftAudit, sec: res.sec };
    } catch (err) {
      lastErr = err;
      if (attempt === 1) throw err;
    }
  }
}

function isQaClean(qa, intakeBudget = "balanced") {
  const dBad = countDomIssues(qa.domDesktop);
  const tBad = countDomIssues(qa.domTablet);
  const mBad = countDomIssues(qa.domMobile);
  const fBad = qa.missingFacts?.length || 0;
  const vScore = qa.visualScore ?? qa.svgNodes;
  const brokenImgs = qa.brokenImages || 0;
  const pBad = qa.pacing.earlyPct < 1.0 || qa.pacing.midPct < 1.8 || qa.pacing.latePct < 0.8;
  const cogBad = intakeBudget !== "off" && Boolean(qa.cognitiveOverload);
  const ghostBad = Boolean(qa.finalFrameGhosted);
  return {
    dBad, tBad, mBad, fBad, vScore, brokenImgs, pBad, cogBad, ghostBad,
    failing: Boolean(qa.err || qa.exceptions.length > 0 || vScore < 30 || brokenImgs > 0 || dBad > 0 || tBad > 0 || mBad > 0 || fBad > 0 || pBad || cogBad || ghostBad),
  };
}

/**
 * Preserves Studio-curated metadata and stale flags across `--resume` / `--scene` builds.
 * - Preserves curated `title` from `prevManifest`.
 * - Preserves full `audioMix` and `audioOutOfDate` when cached narration was reused (`reusedCachedAudio === true`).
 * - When fresh narration was synthesized (`reusedCachedAudio === false`), clears `audioOutOfDate`,
 *   strips stale TTS voice/provider/style keys from `audioMix` (preserving user mixer faders and
 *   applying fresh synthesis metadata when provided, or returning `null` if nothing remains).
 * - Clears only the scene IDs actually rebuilt in this run from `scenesStale`.
 */
export function resolveResumeManifestState({
  prevManifest = null,
  topicTitle = "",
  reusedCachedAudio = false,
  rebuiltSceneIds = [],
  freshTtsProvider = "",
  freshVoice = "",
  freshVoiceStyle = "",
} = {}) {
  const rebuiltSet = new Set(Array.isArray(rebuiltSceneIds) ? rebuiltSceneIds : []);
  const prevTitle = prevManifest?.title && String(prevManifest.title).trim();
  const title = prevTitle || topicTitle;
  let audioMix = null;
  if (prevManifest?.audioMix && typeof prevManifest.audioMix === "object") {
    if (reusedCachedAudio) {
      audioMix = { ...prevManifest.audioMix };
    } else {
      const { ttsProvider: _tp, voice: _v, voiceStyle: _vs, ...faders } = prevManifest.audioMix;
      const nextMix = { ...faders };
      if (freshTtsProvider) nextMix.ttsProvider = freshTtsProvider;
      if (freshVoice) nextMix.voice = freshVoice;
      if (freshVoiceStyle) nextMix.voiceStyle = freshVoiceStyle;
      audioMix = Object.keys(nextMix).length > 0 ? nextMix : null;
    }
  }
  const audioOutOfDate = Boolean(reusedCachedAudio && prevManifest?.audioOutOfDate);
  const scenesStale = Array.isArray(prevManifest?.scenesStale)
    ? prevManifest.scenesStale.filter((id) => !rebuiltSet.has(id))
    : [];
  const prevRevision = Number(prevManifest?.revision);
  const revision = Number.isFinite(prevRevision) && prevRevision > 0 ? prevRevision + 1 : undefined;
  return { title, audioMix, audioOutOfDate, scenesStale, revision };
}

/**
 * Returns true only when a cached scene has a non-invalidated QA record whose proof image still exists on disk.
 */
export function canReuseCachedSceneQa(prevScene, fileExists = fsSync.existsSync) {
  return Boolean(
    prevScene &&
    prevScene.qa &&
    !prevScene.qaInvalidated &&
    typeof prevScene.qa.heroImg === "string" &&
    fileExists(prevScene.qa.heroImg)
  );
}

export async function buildImpulseVideo(topicSpec, opts = {}) {
  const outDir = path.resolve(opts.outDir || "./impulse_out");
  const {
    fastMode,
    agentSpec,
    directorSpec,
    storySpec,
    heroSpec,
    authorMode,
    sceneAgentSpec,
    repairSpec,
    directorMode,
  } = resolveBuildFastDefaults(opts);
  const audioDaemonUrl = opts.audioDaemonUrl || "";
  const audioDaemonToken = opts.audioDaemonToken || "";
  const vibe = normalizeVibe(opts.vibe || topicSpec.vibe || "editorial");
  const intakeBudget = normalizeIntakeBudget(opts.intakeBudget ?? topicSpec.intakeBudget ?? "balanced");
  const requestedPace = normalizePacingMode(opts.pace ?? topicSpec.pace ?? "auto");
  const activePaceSpec = resolvePacingMode({ pace: requestedPace, topicSpec, vibe });
  const activePace = activePaceSpec.id;
  const noHeroRig = Boolean(opts.noHeroRig);
  const requestedOpening = normalizeOpeningPreset(opts.videoHead ?? opts.opening ?? topicSpec.openingPreset ?? "auto");
  const requestedEnding = normalizeEndingArchetype(opts.videoTail ?? opts.ending ?? opts.endingArchetype ?? topicSpec.endingArchetype ?? "auto");
  const requestedSlidesHead = normalizeOpeningPreset(opts.slidesHead ?? topicSpec.slidesHead ?? "auto");
  const requestedSlidesTail = normalizeSlideEndingPreset(opts.slidesTail ?? topicSpec.slidesTail ?? "auto");
  const hasExplicitEnding = requestedEnding !== "auto";
  const hasExplicitMusic = opts.music !== undefined || opts.musicMode !== undefined;
  const rawMusic = opts.music ?? opts.musicMode ?? topicSpec.music ?? "subtle";
  const musicMode = rawMusic === false || ["off", "none", "false"].includes(String(rawMusic).trim().toLowerCase()) ? "off" : "subtle";
  const tailHoldSec = intakeBudget === "off" ? 0 : (INTAKE_BUDGETS[intakeBudget]?.tailHoldSec ?? 1.1);
  const concurrency = Math.max(1, Number(opts.concurrency) || 4);
  const qaConcurrency = Math.max(1, Number(opts.qaConcurrency) || concurrency);
  const requestedThemeId = normalizeThemeId(opts.theme || topicSpec.preferredThemeId);
  const defaultViewport = opts.defaultViewport || "auto";
  const criticMode = opts.critic ?? (directorMode === "single-pass" ? "off" : (fastMode ? "self" : "auto"));
  const normalizedCriticMode = String(criticMode || "auto").toLowerCase();
  const isExplicitCritic = !["auto", "off", "none", "false", "self", "agy"].includes(normalizedCriticMode);
  const consensusReviewFn = typeof opts.consensusReviewFn === "function" ? opts.consensusReviewFn : null;
  const rawConsensusOpt = opts.consensus;
  const explicitPanelProvided =
    opts.reviewPanel !== undefined &&
    opts.reviewPanel !== null &&
    opts.reviewPanel !== false &&
    !["", "off", "none", "false"].includes(String(opts.reviewPanel).trim().toLowerCase());
  const consensusExplicitOff =
    rawConsensusOpt === false ||
    ["off", "none", "false"].includes(String(rawConsensusOpt ?? "").trim().toLowerCase());
  const consensusRequested = !consensusExplicitOff && (Boolean(rawConsensusOpt) || explicitPanelProvided);
  const rawReviewPanel =
    opts.reviewPanel !== undefined && opts.reviewPanel !== null
      ? opts.reviewPanel
      : (typeof rawConsensusOpt === "string" && !["true", "on", "1", "yes"].includes(rawConsensusOpt.trim().toLowerCase())
          ? rawConsensusOpt
          : "auto");
  const panelInspection = consensusRequested
    ? inspectConsensusPanel(rawReviewPanel, consensusReviewFn ? { hasCmd: () => true } : undefined)
    : { panel: [], requested: [], missing: [], unknown: [], isAuto: false, disabled: true };
  if (consensusRequested) {
    if (panelInspection.unknown.length > 0) {
      throw new Error(
        `Unsupported consensus reviewer(s): ${panelInspection.unknown.join(", ")}. Supported local CLIs: claude-cli, codex-cli (or "auto", "claude+codex").`
      );
    }
    if (!panelInspection.isAuto && panelInspection.missing.length > 0 && !consensusReviewFn) {
      throw new Error(
        `Requested consensus reviewer(s) unavailable: ${panelInspection.missing.join(", ")}. Install & authenticate the CLI or select an available --review-panel.`
      );
    }
    if (!panelInspection.disabled && panelInspection.panel.length === 0) {
      throw new Error(
        `Consensus review requested (--consensus) but no local reviewer CLIs (claude / codex) are installed.`
      );
    }
  }
  const consensusPanel = panelInspection.panel;
  const consensusActive = consensusRequested && consensusPanel.length > 0;
  const consensusMaxRoundsRaw = Number(opts.reviewRounds ?? 3);
  if (consensusActive && (!Number.isInteger(consensusMaxRoundsRaw) || consensusMaxRoundsRaw < 1 || consensusMaxRoundsRaw > 5)) {
    throw new Error(`Invalid --review-rounds "${opts.reviewRounds}". Expected an integer between 1 and 5.`);
  }
  const consensusMaxRounds = Math.max(1, Math.min(5, consensusMaxRoundsRaw || 3));
  const gateInspection = consensusActive
    ? inspectConsensusGates(opts.reviewGates ?? "all")
    : { gates: [], unknown: [] };
  if (consensusActive && (gateInspection.unknown.length > 0 || gateInspection.gates.length === 0)) {
    throw new Error(
      `Invalid --review-gates "${opts.reviewGates}"${gateInspection.unknown.length ? ` (unknown: ${gateInspection.unknown.join(", ")})` : ""}. Valid gates: ${CONSENSUS_GATE_IDS.join(", ")}, all.`
    );
  }
  const consensusGates = gateInspection.gates;
  const consensusAudit = {
    enabled: consensusActive,
    panel: consensusPanel,
    maxRounds: consensusMaxRounds,
    gates: consensusGates,
    story: null,
    heroes: [],
    scenes: [],
  };
  const audioSrc = opts.audioSrc || "./narration.mp3";
  const maxRepairRounds = opts.maxRepairRounds ?? 2;
  const voice = opts.voice || "cedar";
  const voiceStyle = opts.voiceStyle || "documentary";
  const aligner = opts.aligner || "auto";
  const ttsFn = opts.ttsFn || null;
  const ttsProvider = ttsFn ? (opts.ttsProvider || "openai") : validateTtsProvider(opts.ttsProvider || "openai");
  if (isExplicitCritic && resolveCriticProviders(normalizedCriticMode).length === 0) {
    throw new Error(
      `Requested Vision Film Critic "${criticMode}" is unavailable (CLI not installed or required API key unset). Use --critic self or --critic off to skip.`
    );
  }
  const noCache = Boolean(opts.noCache);
  const keepTmp = Boolean(opts.keepTmp);
  const resume = Boolean(opts.resume);
  const onlyScene = opts.onlyScene ? String(opts.onlyScene).toLowerCase() : null;
  const mountId = opts.mountId || "imp";
  const slug = String(topicSpec.id || "video").replace(/[^a-z0-9_]/gi, "_").toLowerCase();
  const emitProgress = (stage, label, pct, detail = "") => {
    if (typeof opts.onProgress === "function") {
      try { opts.onProgress({ stage, label, pct, detail }); } catch {}
    }
  };
  emitProgress("story", "Planning story & script", 10, topicSpec.title || slug);

  // Stage 0: Context Rebuilding & Multi-Part Series Auto-Splitter (runs before Director unless forced single / resuming / already inside a series)
  const splitMode = normalizeSplitMode(opts.split ?? opts.splitMode ?? topicSpec?.splitMode ?? "auto");
  if (!opts._insideSeries && !onlyScene && !resume && splitMode !== "single") {
    const scope = analyzeStoryScope(topicSpec, {
      splitMode,
      maxEpisodes: opts.maxEpisodes ?? topicSpec?.maxEpisodes ?? 3,
    });
    if (scope.shouldSplit) {
      return buildImpulseSeries(topicSpec, { ...opts, split: splitMode, _preScope: scope });
    }
  }

  const qaDir = path.join(outDir, "qa");
  const tmpDir = path.join(outDir, ".tmp");
  const stagesDir = path.join(outDir, "stages");
  const heroesDir = path.join(stagesDir, "03_heroes");
  const stageScenesDir = path.join(stagesDir, "05_scenes");
  await fs.mkdir(qaDir, { recursive: true });
  await fs.mkdir(tmpDir, { recursive: true });
  await fs.mkdir(stagesDir, { recursive: true });
  const t0 = performance.now();
  const perf = createPerfTracker({
    agentSpec,
    directorSpec,
    repairSpec,
    intakeBudget,
    concurrency,
    ttsProvider,
    sceneCount: Number(topicSpec.sceneCount) || (Array.isArray(topicSpec.preferredLayouts) ? topicSpec.preferredLayouts.length : 3),
  });

  const mergedRawAssets = { ...(topicSpec.assets || {}), ...(opts.assets || {}) };
  const { qaAssets, standaloneAssets, embedAssets, localAssetPaths } = await prepareAssets(mergedRawAssets, {
    inputDir: opts.inputDir || process.cwd(),
    outDir,
    assetUrls: opts.assetUrls || {},
  });
  const availableAssets = Object.keys(qaAssets);

  const cacheStatePath = path.join(outDir, "scenes.cache.json");
  const blueprintPath = path.join(outDir, "blueprint.json");
  let prevState = null;
  let prevManifestForPreserve = null;
  let prevConsensusAudit = null;
  if ((onlyScene || resume) && fsSync.existsSync(cacheStatePath)) {
    prevState = JSON.parse(await fs.readFile(cacheStatePath, "utf8"));
  }
  if (onlyScene || resume) {
    try {
      prevManifestForPreserve = JSON.parse(await fs.readFile(path.join(outDir, "manifest.json"), "utf8"));
    } catch {}
    try {
      const prevAuditPath = path.join(stagesDir, "consensus_audit.json");
      if (fsSync.existsSync(prevAuditPath)) {
        prevConsensusAudit = JSON.parse(await fs.readFile(prevAuditPath, "utf8"));
      }
    } catch {}
  }

  let blueprint;
  let chosenTheme;
  let scenesAudio;
  let authoredHeroes = Array.isArray(prevState?.heroAssets) ? prevState.heroAssets : [];
  let reusedCachedAudio = false;
  let effectiveTopicSpecForGate1 = topicSpec;

  if ((onlyScene || resume) && prevState?.blueprint && prevState?.scenesAudio) {
    blueprint = prevState.blueprint;
    chosenTheme = IMPULSE_THEMES[blueprint.chosenTheme?.id] || IMPULSE_THEMES.architectural_cutaway;
    scenesAudio = prevState.scenesAudio;
    reusedCachedAudio = true;
    console.log(`[Impulse:${slug}] ${onlyScene ? `Incremental rebuild (--scene ${onlyScene})` : "Resuming build (--resume)"}: reusing blueprint & cached narration...`);
  } else {
    let rawAudioList = null;
    let audSec = 0;

    if (resume && fsSync.existsSync(blueprintPath)) {
      blueprint = JSON.parse(await fs.readFile(blueprintPath, "utf8"));
      chosenTheme = IMPULSE_THEMES[blueprint.chosenTheme?.id] || IMPULSE_THEMES.architectural_cutaway;
      console.log(`[Impulse:${slug}] Resuming build (--resume): reusing existing blueprint.json (${blueprint.scenes.length} scenes)...`);
    } else {
      const factsCount = Array.isArray(topicSpec.facts) ? topicSpec.facts.length : 0;
      const defaultCount = activePace === "story"
        ? Math.max(5, Math.min(6, factsCount >= 5 ? factsCount : 5))
        : (factsCount >= 4 && directorMode !== "single-pass" ? 4 : 3);
      const explicitSceneOverride = Number(opts.scenes) > 0 ? Number(opts.scenes) : 0;
      const useTopicPreferredLayouts =
        Array.isArray(topicSpec.preferredLayouts) &&
        topicSpec.preferredLayouts.length >= 2 &&
        !(requestedPace === "story" && topicSpec.preferredLayouts.length < 5) &&
        !(explicitSceneOverride > 0 && explicitSceneOverride !== topicSpec.preferredLayouts.length);
      const targetSceneCount = explicitSceneOverride > 0
        ? Math.max(2, Math.min(6, explicitSceneOverride))
        : useTopicPreferredLayouts
          ? topicSpec.preferredLayouts.length
          : activePace === "story"
            ? defaultCount
            : Math.max(2, Math.min(6, Number(topicSpec.sceneCount) || defaultCount));
      const effectiveTopicSpec = useTopicPreferredLayouts
        ? topicSpec
        : { ...topicSpec, preferredLayouts: undefined, sceneCount: targetSceneCount };
      effectiveTopicSpecForGate1 = effectiveTopicSpec;

      if (directorMode === "unified") {
        const { bpRaw, directorSec } = await runUnifiedFastDirector({
          topicSpec,
          directorSpec: opts.storyAgent ? storySpec : directorSpec,
          targetSceneCount,
          availableAssets,
          mode: opts.mode,
          vibe,
          themeId: requestedThemeId,
          intakeBudget,
          openingPreset: requestedOpening,
          endingArchetype: requestedEnding,
          pace: activePace,
          slug,
          perf,
        });
        const storyChosenEnding = normalizeEndingArchetype(bpRaw.endingArchetype);
        const unifiedEndingSpec = selectEndingArchetype({
          requestedEnding: hasExplicitEnding ? requestedEnding : storyChosenEnding,
          narrativeArcId: bpRaw.narrativeArcId,
          domain: topicSpec.domain,
          title: topicSpec.title,
          vibe,
        });
        ({ blueprint, chosenTheme } = finalizeBlueprint({
          bpRaw,
          topicSpec,
          requestedThemeId,
          availableAssets,
          mode: opts.mode,
          directorMode,
          directorSec,
          directorSpec,
          intakeBudget,
          endingArchetype: unifiedEndingSpec.id,
          musicMode,
        }));
        await fs.writeFile(blueprintPath, JSON.stringify(blueprint, null, 2));
        console.log(`  Arc="${blueprint.narrativeArcId || "standard"}" | Ending="${unifiedEndingSpec.id}" (${unifiedEndingSpec.cadence}) | Theme="${chosenTheme.name}" (${chosenTheme.family}/${chosenTheme.toneLock?.gaugeStyle}) | Layouts=[${blueprint.scenes.map((s) => s.layout).join(", ")}] (${directorSec}s)`);
      } else if (directorMode === "single-pass") {
        const { bpRaw, directorSec } = await runSinglePassDirector({
          topicSpec,
          directorSpec,
          targetSceneCount,
          availableAssets,
          mode: opts.mode,
          vibe,
          themeId: requestedThemeId,
          intakeBudget,
          pace: activePace,
          slug,
          perf,
        });
        const singleEndingSpec = selectEndingArchetype({
          requestedEnding,
          narrativeArcId: bpRaw.narrativeArcId,
          domain: topicSpec.domain,
          title: topicSpec.title,
          vibe,
        });
        ({ blueprint, chosenTheme } = finalizeBlueprint({
          bpRaw,
          topicSpec,
          requestedThemeId,
          availableAssets,
          mode: opts.mode,
          directorMode,
          directorSec,
          directorSpec,
          intakeBudget,
          endingArchetype: singleEndingSpec.id,
          musicMode,
        }));
        await fs.writeFile(blueprintPath, JSON.stringify(blueprint, null, 2));
        console.log(`  Arc="${blueprint.narrativeArcId || "standard"}" | Ending="${singleEndingSpec.id}" (${singleEndingSpec.cadence}) | Theme="${chosenTheme.name}" (${chosenTheme.family}/${chosenTheme.toneLock?.gaugeStyle}) | Layouts=[${blueprint.scenes.map((s) => s.layout).join(", ")}] (${directorSec}s)`);
      } else {
        // Stage 1A (Story Architect) locks narration first, then Stage 1B (Cinematographer) || Stage 2 (TTS + Alignment) run in parallel!
        const { storyPlan, storyAudit, effectiveStoryTheme, storySec } = await runStoryArchitectStage({
          topicSpec: effectiveTopicSpec,
          directorSpec: storySpec,
          targetSceneCount,
          availableAssets,
          vibe,
          themeId: requestedThemeId,
          intakeBudget,
          openingPreset: requestedOpening,
          endingArchetype: requestedEnding,
          pace: activePace,
          slug,
          perf,
        });
        await fs.writeFile(
          path.join(stagesDir, "01_story.json"),
          JSON.stringify({ schemaVersion: "1.2", pace: activePace, storySpec, targetSceneCount, storyAudit, storyPlan }, null, 2),
          "utf8"
        );

        const storyChosenEnding = normalizeEndingArchetype(storyPlan.endingArchetype);
        const resolvedEndingSpec = selectEndingArchetype({
          requestedEnding: requestedEnding !== "auto" ? requestedEnding : storyChosenEnding,
          narrativeArcId: storyPlan.narrativeArcId,
          domain: topicSpec.domain,
          title: topicSpec.title,
          vibe,
        });

        const storyGateActive = consensusActive && consensusGates.includes("story");
        if (storyGateActive) {
          emitProgress("storyboard", "Storyboarding before consensus review", 24, `${storyPlan.scenes.length} scenes`);
          console.log(`[Impulse:${slug}] Stage 1B — Running Cinematographer before Gate 1 Story Consensus (Stage 2 Audio waits until consensus approves)...`);
          const cineResult = await runCinematographerStage({
            storyPlan,
            storyAudit,
            topicSpec: effectiveTopicSpec,
            directorSpec,
            availableAssets,
            mode: opts.mode,
            vibe,
            themeId: effectiveStoryTheme,
            intakeBudget,
            endingArchetype: resolvedEndingSpec.id,
            slug,
            perf,
          });
          const directorSec = Number((storySec + cineResult.cineSec).toFixed(2));
          ({ blueprint, chosenTheme } = finalizeBlueprint({
            bpRaw: cineResult.bpRaw,
            topicSpec: effectiveTopicSpec,
            requestedThemeId: requestedThemeId || effectiveStoryTheme,
            availableAssets,
            mode: opts.mode,
            directorMode,
            directorSec,
            directorSpec,
            intakeBudget,
            endingArchetype: resolvedEndingSpec.id,
            musicMode,
          }));
          await fs.writeFile(blueprintPath, JSON.stringify(blueprint, null, 2));
          await fs.writeFile(
            path.join(stagesDir, "02_storyboard.json"),
            JSON.stringify({
              schemaVersion: "1.2",
              pace: activePace,
              directorSpec,
              chosenThemeId: chosenTheme.id,
              headerLock: blueprint.headerLock || "",
              visualIdentity: blueprint.visualIdentity,
              heroAssets: blueprint.heroAssets || [],
              scenes: blueprint.scenes,
            }, null, 2),
            "utf8"
          );
          console.log(`  Arc="${blueprint.narrativeArcId || "standard"}" | Ending="${resolvedEndingSpec.id}" (${resolvedEndingSpec.cadence}) | Theme="${chosenTheme.name}" (${chosenTheme.family}/${chosenTheme.toneLock?.gaugeStyle}) | Layouts=[${blueprint.scenes.map((s) => s.layout).join(", ")}] (${blueprint.directorSec}s)`);
        } else {
          emitProgress("storyboard", "Storyboarding & recording narration", 28, `${storyPlan.scenes.length} scenes`);
          console.log(`[Impulse:${slug}] Stage 1B || Stage 2 — Running Cinematographer in parallel with World-Matched TTS & Alignment (ending=${resolvedEndingSpec.id}, tailHold=${resolvedEndingSpec.tailHoldSec}s)...`);
          const tOverlap0 = performance.now();
          let cineResult = null;
          let cineErr = null;
          let audioResult = null;
          let audioErr = null;
          const [cineSettled, audioSettled] = await Promise.allSettled([
            runCinematographerStage({
              storyPlan,
              storyAudit,
              topicSpec: effectiveTopicSpec,
              directorSpec,
              availableAssets,
              mode: opts.mode,
              vibe,
              themeId: effectiveStoryTheme,
              intakeBudget,
              endingArchetype: resolvedEndingSpec.id,
              slug,
              perf,
            }),
            (async () => {
              const tAud0 = performance.now();
              const audioList = await synthesizeAndAlignScenes({
                scenes: storyPlan.scenes,
                workDir: tmpDir,
                voice,
                voiceStyle,
                vibe,
                themeId: effectiveStoryTheme,
                aligner,
                ttsProvider,
                ttsFn,
                cacheDir: opts.cacheDir,
                noCache,
                tailHoldSec,
                endingArchetype: resolvedEndingSpec.id,
                audioDaemonUrl,
                audioDaemonToken,
              });
              audSec = Number(((performance.now() - tAud0) / 1000).toFixed(2));
              perf.recordStage("stage2_audio", audSec);
              return audioList;
            })(),
          ]);
          const overlapWallSec = Number(((performance.now() - tOverlap0) / 1000).toFixed(2));
          if (cineSettled.status === "fulfilled") {
            cineResult = cineSettled.value;
            // Persist blueprint.json immediately so a Stage 2 TTS error never discards completed Stage 1A+1B director work
            const directorSec = Number((storySec + cineResult.cineSec).toFixed(2));
            ({ blueprint, chosenTheme } = finalizeBlueprint({
              bpRaw: cineResult.bpRaw,
              topicSpec: effectiveTopicSpec,
              requestedThemeId: requestedThemeId || effectiveStoryTheme,
              availableAssets,
              mode: opts.mode,
              directorMode,
              directorSec,
              directorSpec,
              intakeBudget,
              endingArchetype: resolvedEndingSpec.id,
              musicMode,
            }));
            await fs.writeFile(blueprintPath, JSON.stringify(blueprint, null, 2));
            await fs.writeFile(
              path.join(stagesDir, "02_storyboard.json"),
              JSON.stringify({
                schemaVersion: "1.2",
                pace: activePace,
                directorSpec,
                chosenThemeId: chosenTheme.id,
                headerLock: blueprint.headerLock || "",
                visualIdentity: blueprint.visualIdentity,
                heroAssets: blueprint.heroAssets || [],
                scenes: blueprint.scenes,
              }, null, 2),
              "utf8"
            );
          } else {
            cineErr = cineSettled.reason;
          }
          if (audioSettled.status === "fulfilled") {
            audioResult = audioSettled.value;
          } else {
            audioErr = audioSettled.reason;
          }
          if (cineErr) throw cineErr;
          if (audioErr) throw audioErr;

          const cineSec = cineResult.cineSec;
          const overlapSavedSec = Number(Math.max(0, (cineSec + audSec) - overlapWallSec).toFixed(2));
          perf.recordOverlapSaved(overlapSavedSec);
          console.log(`  Stage 1B || Stage 2 parallel overlap saved ${overlapSavedSec}s (cine=${cineSec}s, audio=${audSec}s, wall=${overlapWallSec}s)`);

          rawAudioList = audioResult;
          console.log(`  Arc="${blueprint.narrativeArcId || "standard"}" | Ending="${resolvedEndingSpec.id}" (${resolvedEndingSpec.cadence}) | Theme="${chosenTheme.name}" (${chosenTheme.family}/${chosenTheme.toneLock?.gaugeStyle}) | Layouts=[${blueprint.scenes.map((s) => s.layout).join(", ")}] (${blueprint.directorSec}s)`);
        }
      }
    }

    if (rawAudioList) {
      scenesAudio = rawAudioList.map((aud, i) => {
        const sc = blueprint.scenes[i];
        perf.recordTts({ chars: (sc.narration || "").length, provider: ttsProvider, cacheHit: Boolean(aud.cacheHit), sec: audSec / Math.max(1, rawAudioList.length) });
        const beatStarts = computeSceneBeatStarts({ scene: sc, durationSec: aud.durationSec, chunks: aud.chunks, wordMap: aud.wordMap });
        console.log(`  ${sc.id} [${sc.layout}]: dur=${aud.durationSec}s | tone=${sc.voiceTone || "default"} | aligner=${aud.alignerUsed} | beats=[${beatStarts.join("s, ")}s] | leaks=${aud.pauseLeaks}/${aud.pauseChecks}`);
        return { ...aud, beatStarts };
      });
      await stitchMasterNarration(scenesAudio, path.join(outDir, "narration.mp3"));
      await fs.writeFile(
        path.join(stagesDir, "04_audio.json"),
        JSON.stringify({ schemaVersion: "1.2", ttsProvider, voice, endingArchetype: blueprint.endingArchetype || requestedEnding, scenesAudio }, null, 2),
        "utf8"
      );
      await fs.writeFile(cacheStatePath, JSON.stringify({ blueprint, scenesAudio, heroAssets: authoredHeroes, finalScenes: prevState?.finalScenes || [] }, null, 2), "utf8");
    }
  }

  // Gate 1: Multi-Agent Repeated Consensus Review on Story & Storyboard Blueprint (BEFORE Audio, Hero Rigs, or Scenes!)
  // Validates cached consensus on --resume / --scene against current blueprint hash + requested panel; reruns & invalidates stale audio if revised; stops before downstream generation on non-convergence!
  if (consensusActive && consensusGates.includes("story")) {
    const initialBpHash = computeBlueprintConsensusHash(blueprint, { topicSpec, pace: activePace });
    if ((resume || onlyScene) && isCachedConsensusValid(prevConsensusAudit?.story, { expectedHash: initialBpHash, requiredPanel: consensusPanel })) {
      consensusAudit.story = prevConsensusAudit.story;
      console.log(`[Impulse:${slug}] Gate 1 (Story & Storyboard Consensus) — reused valid cached consensus (hash=${initialBpHash})`);
    } else {
      emitProgress("story", "Consensus review on Story & Storyboard", 26, consensusPanel.join(" + "));
      console.log(`[Impulse:${slug}] Gate 1 (Story & Storyboard Consensus) — Panel=[${consensusPanel.join("+")}], maxRounds=${consensusMaxRounds}...`);
      const storyCons = await runConsensusLoop({
        gate: "story",
        subjectId: slug,
        panel: consensusPanel,
        maxRounds: consensusMaxRounds,
        reviewFn: consensusReviewFn,
        buildPrompt: ({ round, prevBlockers, revisionSummary }) => {
          const p = buildStoryConsensusPrompt({
            topicSpec,
            blueprint,
            pace: activePace,
            vibe: blueprint.vibe || vibe,
            round,
            prevBlockers,
            revisionSummary,
          });
          assertReferenceFree(p, `impulse_story_cons_${slug}_r${round}`);
          return p;
        },
        onRound: (entry) => {
          const vStr = entry.verdicts.map((v) => `${v.reviewer}=${v.verdict}(${v.blockerCount})`).join(" | ");
          console.log(`  [Gate 1 story r${entry.round}] ${vStr} -> ${entry.converged ? "CONSENSUS APPROVE" : `${entry.blockers.length} blocker(s)`} (${entry.sec}s)`);
        },
        revise: async ({ round, blockers }) => {
          const revPrompt = buildStoryRevisionPrompt({
            topicSpec,
            blueprint,
            blockers,
            pace: activePace,
            vibe: blueprint.vibe || vibe,
            mode: opts.mode,
            allowedLayouts: NATIVE_FORMAT_IDS,
          });
          assertReferenceFree(revPrompt, `impulse_story_cons_rev_${slug}_r${round}`);
          try {
            const { data: revisedRaw } = await callJsonWithRepair(
              revPrompt,
              storySpec,
              `story_cons_rev_${slug}_r${round}`,
              perf,
              "gate1_story_consensus_rev"
            );
            if (!Array.isArray(revisedRaw?.scenes) || revisedRaw.scenes.length !== blueprint.scenes.length) {
              throw new Error(`Expected ${blueprint.scenes.length} scenes, got ${Array.isArray(revisedRaw?.scenes) ? revisedRaw.scenes.length : "invalid"}`);
            }
            const normScenes = revisedRaw.scenes.map((sc, idx) => {
              const prevSc = blueprint.scenes[idx] || {};
              const rawBeats = Array.isArray(sc?.beats) ? sc.beats : [];
              let beats = rawBeats
                .map((b, bi) => {
                  const sentence = String(b?.sentence || "").trim();
                  if (!sentence) return null;
                  return {
                    sentence,
                    anchorWord: String(b?.anchorWord || "").trim(),
                    storyBeat: String(b?.storyBeat || "").trim(),
                    slotIdx: b?.slotIdx ?? bi,
                    motionVerb: String(b?.motionVerb || "draw").trim(),
                    action: String(b?.action || b?.storyBeat || "").trim(),
                  };
                })
                .filter(Boolean);
              let narration = beats.length > 0
                ? beats.map((b) => b.sentence).join(" ")
                : String(sc?.narration || "").trim();
              if (!narration) {
                throw new Error(`Scene s${idx + 1} missing narration/beats after story consensus revision`);
              }
              if (beats.length === 0) {
                const sents = narration.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
                beats = (sents.length ? sents : [narration]).map((sentence, bi) => ({
                  sentence,
                  anchorWord: "",
                  storyBeat: "",
                  slotIdx: bi,
                  motionVerb: "draw",
                  action: "",
                }));
              }
              return {
                ...prevSc,
                ...sc,
                id: `s${idx + 1}`,
                shortLabel: String(sc?.shortLabel || prevSc.shortLabel || `${idx + 1} · Scene`).trim(),
                layout: String(sc?.layout || prevSc.layout || "chambers").trim(),
                heroAssetId: sc?.heroAssetId ? normalizeHeroAssetId(sc.heroAssetId) : null,
                heroLayerDirectives: String(sc?.heroLayerDirectives || "").trim(),
                narration,
                mustShowExact: Array.isArray(sc?.mustShowExact) ? sc.mustShowExact.map((x) => String(x || "").trim()).filter(Boolean) : (prevSc.mustShowExact || []),
                visualDetails: Array.isArray(sc?.visualDetails) ? sc.visualDetails.map((x) => String(x || "").trim()).filter(Boolean) : (prevSc.visualDetails || []),
                beats,
              };
            });
            const normalizedHeroAssets = normalizeBlueprintHeroAssets(revisedRaw.heroAssets, normScenes);
            const validHeroIds = new Set(normalizedHeroAssets.map((h) => h.id));
            for (const sc of normScenes) {
              if (sc.heroAssetId && !validHeroIds.has(sc.heroAssetId)) sc.heroAssetId = null;
            }
            const revVibe = normalizeVibe(revisedRaw.vibe || blueprint.vibe || vibe);
            const revThemeCandidate = requestedThemeId || normalizeThemeId(revisedRaw.chosenThemeId) || blueprint.chosenThemeId;
            const revEnding = selectEndingArchetype({
              requestedEnding: hasExplicitEnding ? requestedEnding : normalizeEndingArchetype(revisedRaw.endingArchetype || blueprint.endingArchetype),
              narrativeArcId: revisedRaw.narrativeArcId || blueprint.narrativeArcId,
              domain: topicSpec.domain,
              title: topicSpec.title,
              vibe: revVibe,
            });
            const bpCandidate = {
              ...blueprint,
              ...revisedRaw,
              vibe: revVibe,
              chosenThemeId: revThemeCandidate,
              heroAssets: normalizedHeroAssets,
              scenes: normScenes,
            };
            delete bpCandidate.revisionSummary;
            bpCandidate.storyAudit = auditScriptAntiSlop(bpCandidate, topicSpec, {
              vibe: revVibe,
              themeId: revThemeCandidate,
              intakeBudget,
              pace: activePace,
            });
            const { blueprint: nextBp, chosenTheme: nextTheme } = finalizeBlueprint({
              bpRaw: bpCandidate,
              // Honor consensus-revised valid scene layouts instead of clobbering them back to initial preferredLayouts
              topicSpec: { ...effectiveTopicSpecForGate1, preferredLayouts: undefined },
              requestedThemeId,
              availableAssets,
              mode: opts.mode,
              directorMode,
              directorSec: blueprint.directorSec,
              directorSpec,
              intakeBudget,
              endingArchetype: revEnding.id,
              musicMode,
            });
            blueprint = nextBp;
            chosenTheme = nextTheme;
            await fs.writeFile(blueprintPath, JSON.stringify(blueprint, null, 2));
            await fs.writeFile(
              path.join(stagesDir, "02_storyboard.json"),
              JSON.stringify({
                schemaVersion: "1.2",
                pace: activePace,
                directorSpec,
                chosenThemeId: chosenTheme.id,
                headerLock: blueprint.headerLock || "",
                visualIdentity: blueprint.visualIdentity,
                heroAssets: blueprint.heroAssets || [],
                scenes: blueprint.scenes,
              }, null, 2),
              "utf8"
            );
            const storyFilePath = path.join(stagesDir, "01_story.json");
            if (fsSync.existsSync(storyFilePath)) {
              try {
                const prevStoryJson = JSON.parse(await fs.readFile(storyFilePath, "utf8"));
                prevStoryJson.storyAudit = blueprint.storyAudit;
                prevStoryJson.storyPlan = {
                  ...(prevStoryJson.storyPlan || {}),
                  narrativeArcId: blueprint.narrativeArcId,
                  coreThesis: blueprint.coreThesis,
                  hookStrategy: blueprint.hookStrategy,
                  closingPayoff: blueprint.closingPayoff,
                  endingArchetype: blueprint.endingArchetype,
                  recommendedThemeId: chosenTheme.id,
                  scenes: blueprint.scenes,
                };
                await fs.writeFile(storyFilePath, JSON.stringify(prevStoryJson, null, 2), "utf8");
              } catch {}
            }
            return {
              accepted: true,
              summary: String(revisedRaw.revisionSummary || `Revised story & storyboard blueprint for ${blockers.length} blocker(s)`).trim(),
            };
          } catch (revErr) {
            return {
              accepted: false,
              summary: `Rejected invalid blueprint revision (${revErr?.message || revErr}); kept previous valid blueprint`,
            };
          }
        },
      });
      storyCons.artifactHash = computeBlueprintConsensusHash(blueprint, { topicSpec, pace: activePace });
      consensusAudit.story = storyCons;
      perf.recordStage("gate1_story_consensus", storyCons.sec, {
        rounds: storyCons.rounds,
        converged: storyCons.converged,
        blockersResolved: storyCons.blockersResolved,
      });
      console.log(
        `  [Gate 1 story] ${storyCons.converged ? "CONVERGED" : `OPEN(${storyCons.openBlockers.length})`} in ${storyCons.rounds} round(s), resolved=${storyCons.blockersResolved} (${storyCons.sec}s)`
      );

      // If Gate 1 revised the blueprint during --resume / --scene, invalidate stale cached audio, heroes & scenes!
      if (storyCons.history.some((h) => h.revisionApplied)) {
        scenesAudio = null;
        reusedCachedAudio = false;
        authoredHeroes = [];
        if (prevState) {
          prevState = { ...prevState, blueprint, scenesAudio: null, heroAssets: [], finalScenes: [] };
        }
      }

      // Fail-closed Gate 1 stop: NEVER spend TTS, Hero Rig, or Scene generation on an unapproved blueprint!
      if (!storyCons.converged) {
        const totalWallSec = Number(((performance.now() - t0) / 1000).toFixed(1));
        const perfSummary = perf.finalize(totalWallSec);
        const stoppedSummary = {
          enabled: true,
          panel: consensusPanel,
          maxRounds: consensusMaxRounds,
          gates: consensusGates,
          gatesRun: 1,
          allConverged: false,
          failures: 1,
          stoppedAtGate: "story",
          totalRounds: storyCons.rounds,
          totalBlockersResolved: storyCons.blockersResolved,
          openBlockersCount: storyCons.openBlockers.length,
          totalSec: storyCons.sec,
          auditPath: "stages/consensus_audit.json",
          story: storyCons,
          heroes: [],
          scenes: [],
        };
        const auditAbsPath = path.join(stagesDir, "consensus_audit.json");
        await fs.writeFile(auditAbsPath, JSON.stringify(stoppedSummary, null, 2), "utf8");
        const stoppedManifest = {
          engine: "impulse-video",
          version: IMPULSE_VERSION,
          license: "Apache-2.0",
          id: slug,
          outDir: path.resolve(outDir),
          title: blueprint.title || topicSpec.title,
          stoppedAtGate: "story",
          agentSpec,
          directorSpec,
          storySpec,
          heroAgent: heroSpec,
          sceneAgent: sceneAgentSpec,
          repairAgent: repairSpec,
          authorMode,
          fastMode,
          directorMode,
          vibe: blueprint.vibe || vibe,
          pace: activePace,
          intakeBudget,
          theme: chosenTheme.name,
          themeId: chosenTheme.id,
          durationSec: 0,
          totalWallSec,
          performance: perfSummary,
          verification: {
            desktopIssues: 0,
            tabletIssues: 0,
            mobileIssues: 0,
            missingFacts: 0,
            brokenImages: 0,
            runtimeErrors: 0,
            pacingIssues: 0,
            lowVisualScore: 0,
            cognitiveOverloadScenes: 0,
            finalFrameGhosted: false,
            avgFrameMs: 0,
            maxFrameMs: 0,
            criticFailures: 0,
            consensusFailures: 1,
            consensusConverged: false,
            pauseLeaks: 0,
            pauseChecks: 0,
            repairs: 0,
            avgCriticScore: null,
            passed: false,
          },
          scenes: [],
          consensus: stoppedSummary,
          outputs: {
            blueprintPath,
            consensusAuditPath: auditAbsPath,
            manifestPath: path.join(outDir, "manifest.json"),
          },
        };
        await fs.writeFile(path.join(outDir, "manifest.json"), JSON.stringify(stoppedManifest, null, 2), "utf8");
        await fs.writeFile(
          path.join(stagesDir, "workflow.json"),
          JSON.stringify({
            schemaVersion: "1.2",
            engineVersion: IMPULSE_VERSION,
            id: slug,
            title: stoppedManifest.title,
            stoppedAtGate: "story",
            verificationPassed: false,
            stages: {
              story: fsSync.existsSync(path.join(stagesDir, "01_story.json")) ? "stages/01_story.json" : null,
              storyboard: fsSync.existsSync(path.join(stagesDir, "02_storyboard.json")) ? "stages/02_storyboard.json" : null,
              consensusAudit: "stages/consensus_audit.json",
              heroes: [],
              audio: null,
              scenes: [],
            },
            consensus: {
              enabled: true,
              panel: stoppedSummary.panel,
              maxRounds: stoppedSummary.maxRounds,
              gates: stoppedSummary.gates,
              allConverged: false,
              stoppedAtGate: "story",
              totalRounds: stoppedSummary.totalRounds,
              totalBlockersResolved: stoppedSummary.totalBlockersResolved,
              openBlockersCount: stoppedSummary.openBlockersCount,
              auditPath: stoppedSummary.auditPath,
            },
          }, null, 2),
          "utf8"
        );
        if (!keepTmp) {
          await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
        }
        console.log(`[Impulse:${slug}] STOPPED AT GATE 1 (story) — consensus did not converge (${storyCons.openBlockers.length} open blocker(s)); skipped audio, artwork & scenes.`);
        return stoppedManifest;
      }
    }
  }

  const masterMp3 = path.join(outDir, "narration.mp3");
  const totalScenes = blueprint.scenes.length;
  const activeEndingSpec = selectEndingArchetype({
    requestedEnding: hasExplicitEnding ? requestedEnding : (blueprint.endingArchetype || requestedEnding),
    narrativeArcId: blueprint.narrativeArcId,
    domain: topicSpec.domain,
    title: topicSpec.title,
    vibe: blueprint.vibe || vibe,
  });
  const activeEndingId = activeEndingSpec.id;
  const activeMusicMode = hasExplicitMusic ? musicMode : (blueprint.musicMode || musicMode);
  blueprint.endingArchetype = activeEndingId;
  blueprint.musicMode = activeMusicMode;

  const targetIndices = onlyScene
    ? blueprint.scenes.map((sc, i) => (sc.id === onlyScene ? i : -1)).filter((i) => i >= 0)
    : blueprint.scenes.map((_, i) => i);
  if (onlyScene && targetIndices.length === 0) {
    throw new Error(`Unknown --scene "${onlyScene}". Available: ${blueprint.scenes.map((s) => s.id).join(", ")}`);
  }

  const authorWorkers = Math.min(concurrency, blueprint.scenes.length);
  const stage4aParallelWorkers = Math.min(qaConcurrency, blueprint.scenes.length);
  const ownsChromePool = !opts.sharedChromePool;
  let chromePool = opts.sharedChromePool || null;
  const authored = new Array(blueprint.scenes.length);
  const finalScenes = new Array(blueprint.scenes.length);

  async function verifyAndPolishScene(i, poolRef) {
    const sc = blueprint.scenes[i];
    const aud = scenesAudio[i];
    const { fnName, prefix, layoutId, reused } = authored[i];
    const sceneConsensusActive = consensusActive && consensusGates.includes("scene");

    if (reused && canReuseCachedSceneQa(prevState?.finalScenes?.[i])) {
      const prevSc = prevState.finalScenes[i];
      if (!sceneConsensusActive) {
        console.log(`  [${sc.id} ${layoutId}] reused verified scene`);
        return prevSc;
      }
      const expectedSceneHash = computeSceneConsensusHash(sc, prevSc.code, aud?.beatStarts || prevSc.beatStarts);
      const cachedSceneCons =
        prevSc.critic?.consensus ||
        (prevConsensusAudit?.scenes || []).find((entry) => entry?.subjectId === sc.id);
      if (
        isCachedConsensusValid(cachedSceneCons, { expectedHash: expectedSceneHash, requiredPanel: consensusPanel }) &&
        validateSceneEvidenceImages(prevSc.qa).ok
      ) {
        console.log(`  [${sc.id} ${layoutId}] reused verified scene + valid cached consensus`);
        return {
          ...prevSc,
          critic: {
            ...(prevSc.critic || {}),
            skipped: false,
            mode: "consensus",
            provider: cachedSceneCons.panel.join("+"),
            pass: true,
            avgScore: null,
            minScore: null,
            scores: null,
            aiSlopFlags: [],
            detailGaps: [],
            consensus: cachedSceneCons,
          },
        };
      }
      console.log(`  [${sc.id} ${layoutId}] cached scene consensus missing or incompatible with panel [${consensusPanel.join("+")}]; re-auditing for Gate 3...`);
    }

    let code = authored[i].code;
    let sceneSpec = authored[i].sceneSpec || null;
    const isDecl = authored[i].authorMode === "declarative" && Boolean(sceneSpec);
    let qa = null;
    const repairLog = [];

    // Stage 4A: Geometric, Dual-Coding, Cognitive Intake & Pacing Auto-Repair (with zero-regression best-candidate latch)
    let bestCandidate = null;
    const rankQa = (q, s) => {
      if (!q) return 1e9;
      const excCount = Array.isArray(q.exceptions) ? q.exceptions.length : 0;
      return (
        (q.err ? 10000 : 0) +
        (excCount * 5000) +
        (s.brokenImgs * 500) +
        (s.fBad * 200) +
        (s.dBad + s.tBad + s.mBad) * 40 +
        (s.cogBad ? 30 : 0) +
        (s.ghostBad ? 30 : 0) +
        (s.pBad ? 20 : 0) +
        (s.vScore < 30 ? 50 : 0)
      );
    };
    let lastRank = 1e9;
    for (let round = 0; round <= maxRepairRounds; round++) {
      qa = await poolRef.auditScene({
        fnName,
        sceneCode: code,
        durationSec: aud.durationSec,
        chunks: aud.chunks,
        wordMap: aud.wordMap,
        beatStarts: aud.beatStarts,
        layoutId,
        mustShowExact: sc.mustShowExact || [],
        intakeBudget,
        isFinalScene: i === totalScenes - 1,
        endingArchetype: activeEndingId,
        autoUnDim: activeEndingSpec.autoUnDim !== false,
        assets: qaAssets,
        heroAssets: authoredHeroes,
        qaDir,
        tag: `${sc.id}_r${round}`,
      });
      const st = isQaClean(qa, intakeBudget);
      lastRank = rankQa(qa, st);
      if (!bestCandidate || lastRank <= bestCandidate.rank) {
        bestCandidate = { code, sceneSpec, qa, rank: lastRank };
      }
      const intakeLog = qa.maxActiveWords !== undefined
        ? ` | words=${qa.maxActiveWords} (lbl=${qa.maxActiveLabels ?? "-"}${st.cogBad ? " OVERLOAD" : ""})`
        : "";
      const ghostLog = st.ghostBad ? ` | GHOSTED(${Math.round((qa.finalFrameGhostedRatio || 0) * 100)}%)` : "";
      const fpsLog = qa.avgFrameMs !== undefined ? ` | frame=${qa.avgFrameMs}ms` : "";
      console.log(
        `  [${sc.id} ${layoutId} r${round}] score=${st.vScore} (svg=${qa.svgNodes}) | pacing=${qa.pacing.earlyPct}%/${qa.pacing.midPct}%/${qa.pacing.latePct}% | D/T/M=${st.dBad}/${st.tBad}/${st.mBad} | missingFacts=${st.fBad}${intakeLog}${ghostLog}${fpsLog} | err=${qa.err || "none"}`
      );
      if (!st.failing || round === maxRepairRounds) break;

      const fmtDom = (label, dom) => [
        dom.collisions.length ? `- ${label} text overlaps: ${JSON.stringify(dom.collisions)}` : "",
        dom.textShapeCollisions.length ? `- ${label} text touching vector dot/checkmark/icon: ${JSON.stringify(dom.textShapeCollisions)}` : "",
        dom.borderCrossings.length ? `- ${label} text/stamp crossing box border: ${JSON.stringify(dom.borderCrossings)}` : "",
        dom.subZoneHits.length ? `- ${label} subtitle-zone intrusion: ${JSON.stringify(dom.subZoneHits)}` : "",
        dom.outOfBounds.length ? `- ${label} edge clip: ${JSON.stringify(dom.outOfBounds)}` : "",
      ];
      const coreIssuesList = [
        qa.err ? `- Runtime JS error: ${qa.err}` : "",
        qa.exceptions?.length ? `- Runtime JS exceptions: ${JSON.stringify(qa.exceptions.slice(0, 4))}` : "",
        st.vScore < 30 ? `- Sparse visual stage (visualScore=${st.vScore}): add rich domain-authentic schematic details, scale ticks, and concrete visual evidence.` : "",
        st.brokenImgs > 0 ? `- Broken image(s) detected (${st.brokenImgs}): use available asset key (${availableAssets.join(", ")})` : "",
        ...fmtDom("Desktop 16:9", qa.domDesktop),
        ...fmtDom("Tablet 4:3", qa.domTablet),
        ...fmtDom("Mobile 9:16", qa.domMobile),
        st.fBad ? `- Missing Dual-Coding labels (must render visibly in SVG <text> or .imp-html): ${JSON.stringify(qa.missingFacts)}` : "",
        st.pBad ? `- Weak temporal pacing (${qa.pacing.earlyPct}%/${qa.pacing.midPct}%/${qa.pacing.latePct}%): animate continuously across all beats.` : "",
        st.cogBad ? `- Cognitive overload (maxActiveWords=${qa.maxActiveWords}, maxActiveLabels=${qa.maxActiveLabels}): trim surplus non-required labels to keep active text clean and scannable while preserving every mustShowExact label.` : "",
        st.ghostBad ? `- Final scene frame is ghosted at p=0.96 (${Math.round((qa.finalFrameGhostedRatio || 0) * 100)}% of labels stuck below 0.42 opacity): resolve cleanly to 100% clarity.` : "",
      ].filter(Boolean);
      const surgicalIssues = coreIssuesList.join("\n");
      const craftWarnings = isDecl ? [] : auditVisualCraft(code).warnings;
      const fullIssues = [...coreIssuesList, ...craftWarnings.map((w) => `- Visual anti-slop note: ${w}`)].join("\n");

      const canSurgicalPatch = !isDecl && !qa.err && !(qa.exceptions?.length > 0) && st.vScore >= 30 && st.brokenImgs === 0 && surgicalIssues.length > 0;
      let repaired = false;
      if (canSurgicalPatch) {
        const patchPrompt = buildSurgicalPatchPrompt({
          fnName,
          layoutId,
          issues: surgicalIssues,
          code,
          mustShowExact: sc.mustShowExact || [],
        });
        try {
          const patchRes = await callImpulseModel(patchPrompt, repairSpec, `patch_${slug}_${sc.id}_r${round}`);
          perf.recordLlmCall({ stage: "stage4a_chrome_qa", agentSpec: repairSpec, promptChars: patchPrompt.length, responseChars: (patchRes.text || "").length, sec: patchRes.sec });
          const parsedPatch = parseJsonResilient(patchRes.text);
          const { code: patchedCode, appliedCount } = applySurgicalPatches(code, parsedPatch);
          const fixed = sanitizeImpulseSceneJs(patchedCode);
          validateImpulseSceneJs(fixed, fnName);
          code = fixed;
          repaired = true;
          repairLog.push({ round, kind: "surgical-patch", repairSpec, patchesApplied: appliedCount, issues: surgicalIssues, sec: patchRes.sec });
          console.log(`  [${sc.id} ${layoutId} r${round}] Surgical patch applied (${appliedCount} edit${appliedCount === 1 ? "" : "s"}, ${patchRes.sec}s)`);
        } catch (patchErr) {
          console.warn(`  [${sc.id} r${round}] Surgical patch fallback (${patchErr.message}); retrying full scene repair...`);
        }
      }

      if (!repaired) {
        const repPrompt = isDecl
          ? buildDeclarativeRepairPrompt({ spec: sceneSpec, issuesSummary: surgicalIssues, mustShowExact: sc.mustShowExact || [], layoutId })
          : `Perform a surgical Coordinate, Clearance & High-Detail Auto-Repair on \`${fnName}(root, api)\` (layout="${layoutId}").
Headless Chrome detected these EXACT defects across Desktop (960x540), Tablet (768x576), and Mobile (540x960):
${fullIssues}

Fix EVERY defect cleanly while preserving verified details, bespoke editorial illustration craft, theme, and 60fps flow.
PREVIOUS CODE:
${code}

${buildImpulseSceneContract(fnName, prefix, layoutId, blueprint.visualIdentity, blueprint.vibe || vibe, chosenTheme, { intakeBudget, isFinalScene: i === totalScenes - 1, endingArchetype: activeEndingId })}`;

        try {
          const rep = await callImpulseModel(repPrompt, repairSpec, `rep_${slug}_${sc.id}_r${round}`);
          perf.recordLlmCall({ stage: "stage4a_chrome_qa", agentSpec: repairSpec, promptChars: repPrompt.length, responseChars: (rep.text || "").length, sec: rep.sec });
          if (isDecl) {
            const patchedRaw = parseJsonResilient(rep.text);
            const nextSpec = normalizeSceneSpec(patchedRaw, {
              layout: layoutId,
              sc,
              themeSpec: chosenTheme,
              visualIdentity: blueprint.visualIdentity,
              availableAssets,
              vibe: blueprint.vibe || vibe,
              intakeBudget,
              isFinalScene: i === totalScenes - 1,
            });
            const fixed = compileSceneSpecToJs({
              spec: nextSpec,
              fnName,
              prefix,
              themeSpec: chosenTheme,
              visualIdentity: blueprint.visualIdentity,
              vibe: blueprint.vibe || vibe,
              isFinalScene: i === totalScenes - 1,
              endingArchetype: activeEndingId,
            });
            validateImpulseSceneJs(fixed, fnName);
            sceneSpec = nextSpec;
            code = fixed;
          } else {
            let fixed = sanitizeImpulseSceneJs(stripFences(rep.text));
            const f0 = fixed.indexOf(`function ${fnName}`);
            if (f0 > 0) fixed = fixed.slice(f0);
            validateImpulseSceneJs(fixed, fnName);
            code = fixed;
          }
          repairLog.push({ round, kind: isDecl ? "declarative-json" : "chrome-qa", repairSpec, issues: isDecl ? surgicalIssues : fullIssues, sec: rep.sec });
        } catch (repErr) {
          console.warn(`  [${sc.id} r${round}] Repair failed validation (${repErr.message}); keeping previous valid code.`);
          repairLog.push({ round, kind: isDecl ? "declarative-json" : "chrome-qa", repairSpec, issues: isDecl ? surgicalIssues : fullIssues, error: repErr.message });
          break;
        }
      }
    }

    // Always restore best-scoring audited candidate on ANY exit path (including repair validation failure)
    if (bestCandidate && lastRank > bestCandidate.rank) {
      console.log(`  [${sc.id} ${layoutId}] Restoring cleaner earlier candidate (rank ${bestCandidate.rank} < ${lastRank}).`);
      code = bestCandidate.code;
      sceneSpec = bestCandidate.sceneSpec;
      qa = bestCandidate.qa;
    }

    // Stage 4B: Multimodal Vision Film Critic OR Gate 3 Multi-Agent Repeated Consensus Review (Zero-Regression Latch)
    let critic = { skipped: true, pass: true };
    let criticPass1TransportError = false;
    let criticPass2TransportError = false;
    let polishTransportError = false;
    const preCriticState = isQaClean(qa, intakeBudget);
    if (sceneConsensusActive && preCriticState.failing) {
      const qaFailCons = buildEvidenceFailureResult({
        gate: "scene",
        subjectId: sc.id,
        panel: consensusPanel,
        issue: `Scene ${sc.id} failed Stage 4A Chrome QA before Gate 3 consensus review (D/T/M=${preCriticState.dBad}/${preCriticState.tBad}/${preCriticState.mBad}, missingFacts=${preCriticState.fBad})`,
        fix: "Resolve Stage 4A Chrome QA defects so clean frames can be consensus-reviewed",
        artifactHash: computeSceneConsensusHash(sc, code, aud.beatStarts),
      });
      critic = {
        skipped: false,
        mode: "consensus",
        provider: consensusPanel.join("+"),
        pass: false,
        avgScore: null,
        minScore: null,
        scores: null,
        polished: false,
        aiSlopFlags: qaFailCons.openBlockers.map((b) => `[${b.area}] ${b.issue}`),
        detailGaps: [],
        revisionNotes: qaFailCons.openBlockers.map((b) => b.fix).join(" | "),
        consensus: qaFailCons,
        criticPass1TransportError: false,
        criticPass2TransportError: false,
        polishTransportError: false,
      };
    } else if (!preCriticState.failing && sceneConsensusActive) {
      const initialEvidence = validateSceneEvidenceImages(qa);
      let consRes;
      if (!initialEvidence.ok) {
        consRes = buildEvidenceFailureResult({
          gate: "scene",
          subjectId: sc.id,
          panel: consensusPanel,
          issue: `Missing or unreadable scene evidence screenshot(s): ${initialEvidence.missingLabels.join(", ")}`,
          fix: "Ensure Chrome QA produces readable non-empty desktop-mid, desktop-hero, and mobile-hero screenshots",
          artifactHash: computeSceneConsensusHash(sc, code, aud.beatStarts),
        });
        console.warn(`  [Gate 3 scene:${sc.id}] FAILED — missing evidence screenshot(s): ${initialEvidence.missingLabels.join(", ")}`);
      } else {
        consRes = await runConsensusLoop({
          gate: "scene",
          subjectId: sc.id,
          panel: consensusPanel,
          maxRounds: consensusMaxRounds,
          reviewFn: consensusReviewFn,
          getImages: () => validateSceneEvidenceImages(qa).imgPaths,
          buildPrompt: ({ round, prevBlockers, revisionSummary, imgPaths, readFilesInstruction }) => {
            const p = buildSceneConsensusPrompt({
              scene: sc,
              layoutId,
              visualIdentity: blueprint.visualIdentity,
              imgPaths,
              readFilesInstruction,
              round,
              prevBlockers,
              revisionSummary,
            });
            assertReferenceFree(p, `impulse_scene_cons_${slug}_${sc.id}_r${round}`);
            return p;
          },
          onRound: (entry) => {
            const vStr = entry.verdicts.map((v) => `${v.reviewer}=${v.verdict}(${v.blockerCount})`).join(" | ");
            console.log(`  [Gate 3 scene:${sc.id} r${entry.round}] ${vStr} -> ${entry.converged ? "CONSENSUS APPROVE" : `${entry.blockers.length} blocker(s)`} (${entry.sec}s)`);
          },
          revise: async ({ round, blockers }) => {
            const artNotes = blockers
              .map((b, idx) => `${idx + 1}. [${b.area}] (${(b.reviewers || []).join("+")}): ${b.issue} -> FIX: ${b.fix}`)
              .join("\n");
            const polishPrompt = isDecl
              ? buildDeclarativeRepairPrompt({ spec: sceneSpec, issuesSummary: `Gate 3 Consensus Visual Blockers:\n${artNotes}`, mustShowExact: sc.mustShowExact || [], layoutId })
              : `You are doing a surgical Gate 3 Visual Craft & Clarity Polish on \`${fnName}(root, api)\` (layout="${layoutId}").
Your scene ALREADY passed Headless Chrome geometric QA (0 overlaps, 0 clips, 0 missing facts).
A multi-agent reviewer panel inspected the rendered Desktop 16:9 and Mobile 9:16 stills and flagged these EXACT blockers:
${artNotes}

CRITICAL CONSTRAINT: Fix EVERY listed blocker cleanly WITHOUT introducing ANY text overlaps, border crossings, edge clips, cognitive overload, or subtitle-zone intrusions across Desktop (960x540), Tablet (768x576), and Mobile (540x960)!

PREVIOUS VERIFIED CODE:
${code}

${buildImpulseSceneContract(fnName, prefix, layoutId, blueprint.visualIdentity, blueprint.vibe || vibe, chosenTheme, { intakeBudget, isFinalScene: i === totalScenes - 1, endingArchetype: activeEndingId })}`;
            const polAgent = isDecl ? sceneAgentSpec : agentSpec;
            let pol;
            try {
              pol = await callImpulseModel(polishPrompt, polAgent, `cons_polish_${slug}_${sc.id}_r${round}`);
            } catch (polCallErr) {
              if (polCallErr?.isProviderTransportError === true) polishTransportError = true;
              return { accepted: false, summary: `Polish call failed (${polCallErr?.message || polCallErr}); kept clean pre-polish frame` };
            }
            perf.recordLlmCall({ stage: "gate3_scene_consensus_polish", agentSpec: polAgent, promptChars: polishPrompt.length, responseChars: (pol.text || "").length, sec: pol.sec });
            let candidate;
            let candidateSpec = sceneSpec;
            try {
              if (isDecl) {
                const patchedRaw = parseJsonResilient(pol.text);
                candidateSpec = normalizeSceneSpec(patchedRaw, {
                  layout: layoutId,
                  sc,
                  themeSpec: chosenTheme,
                  visualIdentity: blueprint.visualIdentity,
                  availableAssets,
                  vibe: blueprint.vibe || vibe,
                  intakeBudget,
                  isFinalScene: i === totalScenes - 1,
                });
                candidate = compileSceneSpecToJs({
                  spec: candidateSpec,
                  fnName,
                  prefix,
                  themeSpec: chosenTheme,
                  visualIdentity: blueprint.visualIdentity,
                  vibe: blueprint.vibe || vibe,
                  isFinalScene: i === totalScenes - 1,
                  endingArchetype: activeEndingId,
                });
              } else {
                candidate = sanitizeImpulseSceneJs(stripFences(pol.text));
                const f0 = candidate.indexOf(`function ${fnName}`);
                if (f0 > 0) candidate = candidate.slice(f0);
              }
              validateImpulseSceneJs(candidate, fnName);
            } catch (valErr) {
              repairLog.push({ round: `consensus-r${round}`, kind: "consensus-polish", accepted: false, notes: artNotes, error: valErr?.message || String(valErr), sec: pol.sec });
              return { accepted: false, summary: `Polish validation failed (${valErr?.message || valErr}); kept clean pre-polish frame` };
            }
            const polQa = await poolRef.auditScene({
              fnName,
              sceneCode: candidate,
              durationSec: aud.durationSec,
              chunks: aud.chunks,
              wordMap: aud.wordMap,
              beatStarts: aud.beatStarts,
              layoutId,
              mustShowExact: sc.mustShowExact || [],
              intakeBudget,
              isFinalScene: i === totalScenes - 1,
              endingArchetype: activeEndingId,
              autoUnDim: activeEndingSpec.autoUnDim !== false,
              assets: qaAssets,
              heroAssets: authoredHeroes,
              qaDir,
              tag: `${sc.id}_cons_r${round}`,
            });
            const polState = isQaClean(polQa, intakeBudget);
            const polEvidence = validateSceneEvidenceImages(polQa);
            if (!polState.failing && polEvidence.ok) {
              code = candidate;
              sceneSpec = candidateSpec;
              qa = polQa;
              repairLog.push({ round: `consensus-r${round}`, kind: "consensus-polish", accepted: true, notes: artNotes, sec: pol.sec });
              console.log(`  [${sc.id} ${layoutId} consensus-polish r${round}] ACCEPTED (Chrome QA 0/0/0 preserved, ${pol.sec}s)`);
              return { accepted: true, summary: `Polished ${sc.id} for ${blockers.length} blocker(s) (Chrome QA 0/0/0 preserved)` };
            }
            repairLog.push({ round: `consensus-r${round}`, kind: "consensus-polish", accepted: false, notes: artNotes, sec: pol.sec });
            const rejectDetail = !polEvidence.ok
              ? `missing evidence screenshot(s): ${polEvidence.missingLabels.join(", ")}`
              : `regressed Chrome D/T/M=${polState.dBad}/${polState.tBad}/${polState.mBad}, missing=${polState.fBad}, cog=${polState.cogBad}`;
            console.log(
              `  [${sc.id} ${layoutId} consensus-polish r${round}] REJECTED (${rejectDetail}); keeping clean pre-polish version.`
            );
            return {
              accepted: false,
              summary: `Rejected polish (${rejectDetail}); kept clean pre-polish frame`,
            };
          },
        });
        consRes.artifactHash = computeSceneConsensusHash(sc, code, aud.beatStarts);
      }
      const anyTransportErr = consRes.history.some((h) =>
        h.verdicts.some((v) => v.isTransportError === true || v.isProviderTransportError === true)
      );
      if (anyTransportErr) criticPass1TransportError = true;
      critic = {
        skipped: false,
        mode: "consensus",
        provider: consRes.panel.join("+"),
        pass: consRes.converged,
        avgScore: null,
        minScore: null,
        scores: null,
        polished: consRes.history.some((h) => h.revisionApplied),
        aiSlopFlags: consRes.openBlockers.map((b) => `[${b.area}] ${b.issue}`),
        detailGaps: [],
        revisionNotes: consRes.openBlockers.map((b) => b.fix).join(" | "),
        consensus: consRes,
        criticPass1TransportError,
        criticPass2TransportError,
        polishTransportError,
      };
    } else if (!preCriticState.failing && criticMode !== "off") {
      try {
        critic = await critiqueSceneFrames({
          scene: sc,
          layoutId,
          visualIdentity: blueprint.visualIdentity,
          midImg: qa.deskImgs?.[2],
          heroImg: qa.heroImg,
          mobileHeroImg: qa.mobileHeroImg,
          criticMode,
        });
        if (!critic.skipped) {
          console.log(
            `  [${sc.id} ${layoutId} critic:${critic.provider}] avg=${critic.avgScore}/10 (min=${critic.minScore}) | pass=${critic.pass} | slop=${critic.aiSlopFlags.length} | detailGaps=${critic.detailGaps.length} (${critic.sec}s)`
          );
        }
        if (!critic.skipped && !critic.pass && (critic.revisionNotes || critic.aiSlopFlags.length || critic.detailGaps.length)) {
          const artNotes = [
            critic.aiSlopFlags.length ? `- Anti-Slop Flags: ${critic.aiSlopFlags.join(" | ")}` : "",
            critic.detailGaps.length ? `- Missing Visual Details to Add: ${critic.detailGaps.join(" | ")}` : "",
            critic.revisionNotes ? `- Creative Director Notes: ${critic.revisionNotes}` : "",
          ].filter(Boolean).join("\n");

          const polishPrompt = isDecl
            ? buildDeclarativeRepairPrompt({ spec: sceneSpec, issuesSummary: `Stage 4B Film Critic Art-Direction Notes:\n${artNotes}`, mustShowExact: sc.mustShowExact || [], layoutId })
            : `You are doing a targeted Stage 4B Art-Direction & High-Detail Film Polish on \`${fnName}(root, api)\` (layout="${layoutId}").
Your scene ALREADY passed Headless Chrome geometric QA (0 overlaps, 0 clips, 0 missing facts).
Our Multimodal Film Critic inspected the rendered Desktop 16:9 and Mobile 9:16 stills and gave these EXACT dailies notes to elevate storytelling craft, concrete visual detail richness, and anti-slop polish:
${artNotes}

CRITICAL CONSTRAINT: Apply these visual craft & detail upgrades WITHOUT introducing ANY text overlaps, border crossings, edge clips, cognitive overload, or subtitle-zone intrusions across Desktop (960x540), Tablet (768x576), and Mobile (540x960)!

PREVIOUS VERIFIED CODE:
${code}

${buildImpulseSceneContract(fnName, prefix, layoutId, blueprint.visualIdentity, blueprint.vibe || vibe, chosenTheme, { intakeBudget, isFinalScene: i === totalScenes - 1, endingArchetype: activeEndingId })}`;

          try {
            const polAgent = isDecl ? sceneAgentSpec : agentSpec;
            let pol;
            try {
              pol = await callImpulseModel(polishPrompt, polAgent, `critic_polish_${slug}_${sc.id}`);
            } catch (polCallErr) {
              if (polCallErr?.isProviderTransportError === true) {
                polishTransportError = true;
                critic = { ...critic, polishTransportError: true };
              }
              throw polCallErr;
            }
            perf.recordLlmCall({ stage: "stage4b_critic_polish", agentSpec: polAgent, promptChars: polishPrompt.length, responseChars: (pol.text || "").length, sec: pol.sec });
            let candidate;
            let candidateSpec = sceneSpec;
            if (isDecl) {
              const patchedRaw = parseJsonResilient(pol.text);
              candidateSpec = normalizeSceneSpec(patchedRaw, {
                layout: layoutId,
                sc,
                themeSpec: chosenTheme,
                visualIdentity: blueprint.visualIdentity,
                availableAssets,
                vibe: blueprint.vibe || vibe,
                intakeBudget,
                isFinalScene: i === totalScenes - 1,
              });
              candidate = compileSceneSpecToJs({
                spec: candidateSpec,
                fnName,
                prefix,
                themeSpec: chosenTheme,
                visualIdentity: blueprint.visualIdentity,
                vibe: blueprint.vibe || vibe,
                isFinalScene: i === totalScenes - 1,
                endingArchetype: activeEndingId,
              });
            } else {
              candidate = sanitizeImpulseSceneJs(stripFences(pol.text));
              const f0 = candidate.indexOf(`function ${fnName}`);
              if (f0 > 0) candidate = candidate.slice(f0);
            }
            validateImpulseSceneJs(candidate, fnName);

            const polQa = await poolRef.auditScene({
              fnName,
              sceneCode: candidate,
              durationSec: aud.durationSec,
              chunks: aud.chunks,
              wordMap: aud.wordMap,
              beatStarts: aud.beatStarts,
              layoutId,
              mustShowExact: sc.mustShowExact || [],
              intakeBudget,
              isFinalScene: i === totalScenes - 1,
              endingArchetype: activeEndingId,
              autoUnDim: activeEndingSpec.autoUnDim !== false,
              assets: qaAssets,
              heroAssets: authoredHeroes,
              qaDir,
              tag: `${sc.id}_polished`,
            });
            const polState = isQaClean(polQa, intakeBudget);
            if (!polState.failing) {
              code = candidate;
              sceneSpec = candidateSpec;
              qa = polQa;
              let postCritic;
              try {
                postCritic = await critiqueSceneFrames({
                  scene: sc,
                  layoutId,
                  visualIdentity: blueprint.visualIdentity,
                  midImg: qa.deskImgs?.[2],
                  heroImg: qa.heroImg,
                  mobileHeroImg: qa.mobileHeroImg,
                  criticMode,
                });
              } catch (c2Err) {
                if (c2Err?.isProviderTransportError === true) {
                  criticPass2TransportError = true;
                }
                console.warn(`  [${sc.id} ${layoutId} post-critic] failed (${c2Err?.message || c2Err})`);
                postCritic = {
                  ...critic,
                  pass: false,
                  error: c2Err?.message || String(c2Err),
                  criticPass2TransportError,
                };
              }
              console.log(
                `  [${sc.id} ${layoutId} polished] ACCEPTED (0/0/0 Chrome preserved) | critic avg ${critic.avgScore} -> ${postCritic.avgScore}/10`
              );
              critic = {
                ...postCritic,
                polished: true,
                initialAvgScore: critic.avgScore,
                criticPass1TransportError,
                criticPass2TransportError,
                polishTransportError,
              };
              repairLog.push({ round: "critic", kind: "vision-polish", accepted: true, notes: artNotes, sec: pol.sec });
            } else {
              console.log(
                `  [${sc.id} ${layoutId} polished] REJECTED (regressed Chrome D/T/M=${polState.dBad}/${polState.tBad}/${polState.mBad}, missing=${polState.fBad}, cog=${polState.cogBad}); keeping clean pre-polish version.`
              );
              repairLog.push({ round: "critic", kind: "vision-polish", accepted: false, notes: artNotes, sec: pol.sec });
            }
          } catch (polErr) {
            console.warn(`  [${sc.id} critic polish] skipped (${polErr.message})`);
          }
        }
      } catch (cErr) {
        if (cErr?.isProviderTransportError === true) {
          criticPass1TransportError = true;
        }
        if (isExplicitCritic) {
          console.warn(`  [${sc.id} critic] FAILED (${cErr.message})`);
          critic = {
            skipped: false,
            pass: false,
            avgScore: 0,
            minScore: 0,
            scores: {
              hookAndHierarchy: 0,
              detailDepth: 0,
              antiSlopCraft: 0,
              showDontTell: 0,
              mobileNativeCraft: 0,
            },
            aiSlopFlags: [],
            detailGaps: [],
            revisionNotes: "",
            error: cErr?.message || String(cErr),
            criticPass1TransportError,
            criticPass2TransportError,
            polishTransportError,
          };
        } else {
          console.warn(`  [${sc.id} critic] skipped (${cErr.message})`);
        }
      }
    }
    if (!critic.skipped) {
      critic = {
        ...critic,
        criticPass1TransportError: Boolean(critic.criticPass1TransportError || criticPass1TransportError),
        criticPass2TransportError: Boolean(critic.criticPass2TransportError || criticPass2TransportError),
        polishTransportError: Boolean(critic.polishTransportError || polishTransportError),
      };
    }

    return {
      id: sc.id,
      layout: layoutId,
      narrativeRole: sc.narrativeRole || "",
      fnName,
      shortLabel: sc.shortLabel,
      narration: sc.narration,
      mustShowExact: sc.mustShowExact || [],
      visualDetails: sc.visualDetails || [],
      beatStarts: aud.beatStarts,
      beatVerbs: Array.isArray(sc.beats) ? sc.beats.map((b) => String(b?.motionVerb || "")) : [],
      durationSec: aud.durationSec,
      wordMap: aud.wordMap,
      code,
      sceneSpec,
      authorMode: authored[i].authorMode || authorMode,
      qa,
      repairLog,
      critic,
    };
  }

  let poolPromise = null;
  try {
    // UNIFIED LOSSLESS STREAMING PIPELINE (works for BOTH Bespoke Code and Opt-In Declarative modes!):
    // Stage 2 (Audio, if pending) || Stage 3 (Parallel Scene Authoring) || Chrome Pool boot -> Stream each finished scene straight into Stage 4A Chrome QA!
    const needAudio = !scenesAudio;
    const modeLabel = authorMode === "declarative" ? "Declarative Specs" : "Bespoke High-Detail Scenes";
    console.log(
      `[Impulse:${slug}] Stage ${needAudio ? "2 || 3 -> 4A" : "3 -> 4A"} — Streaming ${modeLabel} (${sceneAgentSpec}, workers=${authorWorkers}${repairSpec !== sceneAgentSpec ? `, repair=${repairSpec}` : ""}) + Hybrid Chrome QA (${stage4aParallelWorkers} workers, intake=${intakeBudget})...`
    );
    const tStream0 = performance.now();
    let streamAbort = false;
    poolPromise = chromePool
      ? Promise.resolve(chromePool)
      : createChromeAuditPool().then((pool) => {
          chromePool = pool;
          return pool;
        });
    poolPromise.catch(() => { streamAbort = true; });

    // Serialized atomic cache writer so parallel audio + hero rig checkpoints never race
    let cacheWriteChain = Promise.resolve();
    let cacheWriteSeq = 0;
    const writeCacheAtomic = (payloadObj) => {
      const seq = ++cacheWriteSeq;
      const serialized = JSON.stringify(payloadObj, null, 2);
      cacheWriteChain = cacheWriteChain.then(async () => {
        const tmpCachePath = `${cacheStatePath}.tmp.${process.pid}.${seq}`;
        await fs.writeFile(tmpCachePath, serialized, "utf8");
        await fs.rename(tmpCachePath, cacheStatePath);
      });
      return cacheWriteChain;
    };

    // Launch Stage 2 audio immediately (in parallel with Stage 2.5 Hero Rig authoring!) when needed
    const audioPromise = needAudio
      ? (async () => {
          const tAud0 = performance.now();
          const rawList = await synthesizeAndAlignScenes({
            scenes: blueprint.scenes,
            workDir: tmpDir,
            voice,
            voiceStyle,
            vibe: blueprint.vibe || vibe,
            themeId: chosenTheme.id,
            aligner,
            ttsProvider,
            ttsFn,
            cacheDir: opts.cacheDir,
            noCache,
            tailHoldSec,
            endingArchetype: activeEndingId,
            audioDaemonUrl,
            audioDaemonToken,
          });
          const aSec = Number(((performance.now() - tAud0) / 1000).toFixed(2));
          perf.recordStage("stage2_audio", aSec);
          scenesAudio = rawList.map((aud, idx) => {
            const sc = blueprint.scenes[idx];
            perf.recordTts({ chars: (sc.narration || "").length, provider: ttsProvider, cacheHit: Boolean(aud.cacheHit), sec: aSec / Math.max(1, rawList.length) });
            const beatStarts = computeSceneBeatStarts({ scene: sc, durationSec: aud.durationSec, chunks: aud.chunks, wordMap: aud.wordMap });
            console.log(`  ${sc.id} [${sc.layout}]: dur=${aud.durationSec}s | tone=${sc.voiceTone || "default"} | aligner=${aud.alignerUsed} | beats=[${beatStarts.join("s, ")}s] | leaks=${aud.pauseLeaks}/${aud.pauseChecks}`);
            return { ...aud, beatStarts };
          });
          await stitchMasterNarration(scenesAudio, masterMp3);
          await fs.writeFile(
            path.join(stagesDir, "04_audio.json"),
            JSON.stringify({ schemaVersion: "1.2", ttsProvider, voice, endingArchetype: activeEndingId, scenesAudio }, null, 2),
            "utf8"
          );
          await writeCacheAtomic({ blueprint, scenesAudio, heroAssets: authoredHeroes, finalScenes: prevState?.finalScenes || [] });
          return aSec;
        })()
      : Promise.resolve(0);
    // Prevent unhandled rejection if a sibling branch fails before awaiting audio/pool
    audioPromise.catch(() => {});
    poolPromise.catch(() => {});

    // Stage 2.5: Author & Chrome-verify Shared Hero SVG Rigs (reusable master plates mounted identically across scenes via api.hero())
    const plannedHeroSpecs = !noHeroRig && authorMode !== "declarative" && Array.isArray(blueprint.heroAssets)
      ? blueprint.heroAssets
      : [];
    const heroGateActive = consensusActive && consensusGates.includes("hero");

    async function runHeroGateForBuilt(built, assetSpec, poolForHeroes, { fromCache = false } = {}) {
      const expectedHeroHash = computeHeroConsensusHash(built);
      const cachedHeroCons = (resume || onlyScene)
        ? (prevConsensusAudit?.heroes || []).find((entry) => entry?.subjectId === built.id)
        : null;
      if (isCachedConsensusValid(cachedHeroCons, { expectedHash: expectedHeroHash, requiredPanel: consensusPanel })) {
        console.log(`  [Gate 2 hero:${built.id}] reused valid cached consensus (hash=${expectedHeroHash})`);
        return cachedHeroCons;
      }

      const requiredLayers = (Array.isArray(assetSpec?.layers) && assetSpec.layers.length > 0
        ? assetSpec.layers
        : (Array.isArray(built.layers) ? built.layers : [])).filter(Boolean);
      const absPreviewPath = path.join(heroesDir, `${built.id}_preview.jpg`);

      // When reviewing a cached/hash-mismatched hero OR if no fresh preview was rendered in this run,
      // ALWAYS render into a unique temp file and verify audit + required layers + bounds before promoting!
      // Never review a stale leftover JPEG on disk!
      if (fromCache || !built._freshPreviewRendered || !isReadableNonEmptyFile(absPreviewPath)) {
        const freshTmpPath = path.join(heroesDir, `${built.id}_preview_fresh_${randomUUID().slice(0, 8)}.jpg`);
        try {
          if (!poolForHeroes || typeof poolForHeroes.auditHeroAsset !== "function") {
            throw new Error("Chrome hero audit unavailable to render fresh preview");
          }
          if (!built.code) {
            throw new Error("Hero rig source code missing");
          }
          await fs.mkdir(heroesDir, { recursive: true });
          const rerender = await poolForHeroes.auditHeroAsset({
            heroId: built.id,
            fnName: built.fnName,
            code: built.code,
            backdrop: chosenTheme?.backdrop || "#f5edd9",
            outPath: freshTmpPath,
          });
          if (!rerender || rerender.err) {
            throw new Error(`Hero preview audit error: ${rerender?.err || "empty audit result"}`);
          }
          if ((rerender.svgNodes || 0) < 25) {
            throw new Error(`Hero rig too sparse (${rerender.svgNodes} SVG nodes)`);
          }
          const rw = Number(rerender.bounds?.w);
          const rh = Number(rerender.bounds?.h);
          if (!Number.isFinite(rw) || rw <= 0 || !Number.isFinite(rh) || rh <= 0) {
            throw new Error(`Hero rig returned invalid bounds (${JSON.stringify(rerender.bounds)})`);
          }
          const rLayers = Array.isArray(rerender.layerNames) ? rerender.layerNames : [];
          const rMissing = requiredLayers.filter((l) => !rLayers.includes(l));
          if (rMissing.length > 0) {
            throw new Error(`Hero rig missing required layer(s): ${rMissing.join(", ")}`);
          }
          if (!isReadableNonEmptyFile(freshTmpPath)) {
            throw new Error("Fresh hero preview screenshot was not generated or is empty");
          }
          await fs.rename(freshTmpPath, absPreviewPath);
          built.svgNodes = rerender.svgNodes;
          built.verifiedLayers = rLayers;
          built.bounds = { w: rw, h: rh };
          built.previewPath = `stages/03_heroes/${built.id}_preview.jpg`;
          built._freshPreviewRendered = true;
        } catch (freshErr) {
          await fs.rm(freshTmpPath, { force: true }).catch(() => {});
          const missingRes = buildEvidenceFailureResult({
            gate: "hero",
            subjectId: built.id,
            panel: consensusPanel,
            issue: `Hero rig "${built.id}" fresh preview verification failed: ${freshErr?.message || freshErr}`,
            fix: "Ensure Chrome hero audit renders a fresh verified non-empty preview JPEG before Gate 2 consensus review",
            artifactHash: expectedHeroHash,
          });
          console.warn(`  [Gate 2 hero:${built.id}] FAILED — ${freshErr?.message || freshErr}`);
          return missingRes;
        }
      }

      console.log(`[Impulse:${slug}] Gate 2 (Hero Rig Consensus: ${built.id}) — Panel=[${consensusPanel.join("+")}], maxRounds=${consensusMaxRounds}...`);
      const heroCons = await runConsensusLoop({
        gate: "hero",
        subjectId: built.id,
        panel: consensusPanel,
        maxRounds: consensusMaxRounds,
        reviewFn: consensusReviewFn,
        getImages: () => (isReadableNonEmptyFile(absPreviewPath) ? [absPreviewPath] : []),
        buildPrompt: ({ round, prevBlockers, revisionSummary, readFilesInstruction }) => {
          const p = buildHeroConsensusPrompt({
            assetSpec: built,
            topicSpec,
            themeName: chosenTheme.name,
            visualIdentity: blueprint.visualIdentity,
            previewImgPath: absPreviewPath,
            readFilesInstruction,
            round,
            prevBlockers,
            revisionSummary,
          });
          assertReferenceFree(p, `impulse_hero_cons_${slug}_${built.id}_r${round}`);
          return p;
        },
        onRound: (entry) => {
          const vStr = entry.verdicts.map((v) => `${v.reviewer}=${v.verdict}(${v.blockerCount})`).join(" | ");
          console.log(`  [Gate 2 hero:${built.id} r${entry.round}] ${vStr} -> ${entry.converged ? "CONSENSUS APPROVE" : `${entry.blockers.length} blocker(s)`} (${entry.sec}s)`);
        },
        revise: async ({ round, blockers }) => {
          const revPrompt = buildHeroRevisionPrompt({
            assetSpec: built,
            topicSpec,
            chosenTheme,
            visualIdentity: blueprint.visualIdentity,
            code: built.code,
            blockers,
          });
          assertReferenceFree(revPrompt, `impulse_hero_cons_rev_${slug}_${built.id}_r${round}`);
          const tmpPreviewPath = path.join(heroesDir, `${built.id}_preview_cons_r${round}_${randomUUID().slice(0, 8)}.jpg`);
          try {
            if (!poolForHeroes || typeof poolForHeroes.auditHeroAsset !== "function") {
              throw new Error("Chrome hero audit unavailable");
            }
            const revRes = await callImpulseModel(revPrompt, heroSpec, `hero_cons_rev_${slug}_${built.id}_r${round}`);
            perf.recordLlmCall({ stage: "gate2_hero_consensus_rev", agentSpec: heroSpec, promptChars: revPrompt.length, responseChars: (revRes.text || "").length, sec: revRes.sec });
            const nextCode = sanitizeImpulseSceneJs(extractFunctionJs(revRes.text, built.fnName));
            validateImpulseHeroJs(nextCode, built.fnName);
            await fs.mkdir(heroesDir, { recursive: true });
            const chromeCheck = await poolForHeroes.auditHeroAsset({
              heroId: built.id,
              fnName: built.fnName,
              code: nextCode,
              backdrop: chosenTheme?.backdrop || "#f5edd9",
              outPath: tmpPreviewPath,
            });
            if (!chromeCheck || chromeCheck.err) {
              throw new Error(`Hero runtime error: ${chromeCheck?.err || "empty audit result"}`);
            }
            if ((chromeCheck.svgNodes || 0) < 25) {
              throw new Error(`Hero rig too sparse (${chromeCheck.svgNodes} SVG nodes)`);
            }
            const boundsW = Number(chromeCheck.bounds?.w);
            const boundsH = Number(chromeCheck.bounds?.h);
            if (!Number.isFinite(boundsW) || boundsW <= 0 || !Number.isFinite(boundsH) || boundsH <= 0) {
              throw new Error(`Hero rig returned invalid bounds (${JSON.stringify(chromeCheck.bounds)})`);
            }
            const verifiedLayers = Array.isArray(chromeCheck.layerNames) ? chromeCheck.layerNames : [];
            const missingLayers = requiredLayers.filter((l) => !verifiedLayers.includes(l));
            if (missingLayers.length > 0) {
              throw new Error(`Hero rig missing required layer(s): ${missingLayers.join(", ")}`);
            }
            if (!isReadableNonEmptyFile(tmpPreviewPath)) {
              throw new Error("Fresh hero preview screenshot was not generated or is empty");
            }
            await fs.rename(tmpPreviewPath, absPreviewPath);
            await fs.writeFile(path.join(heroesDir, `${built.id}.js`), nextCode, "utf8");
            built.code = nextCode;
            built.svgNodes = chromeCheck.svgNodes;
            built.verifiedLayers = verifiedLayers;
            built.bounds = { w: boundsW, h: boundsH };
            built.previewPath = `stages/03_heroes/${built.id}_preview.jpg`;
            return {
              accepted: true,
              summary: `Upgraded hero plate "${built.id}" (${built.svgNodes} SVG nodes) for ${blockers.length} blocker(s)`,
            };
          } catch (heroRevErr) {
            await fs.rm(tmpPreviewPath, { force: true }).catch(() => {});
            return {
              accepted: false,
              summary: `Rejected hero revision (${heroRevErr?.message || heroRevErr}); kept previous verified plate`,
            };
          }
        },
      });
      heroCons.artifactHash = computeHeroConsensusHash(built);
      console.log(
        `  [Gate 2 hero:${built.id}] ${heroCons.converged ? "CONVERGED" : `OPEN(${heroCons.openBlockers.length})`} in ${heroCons.rounds} round(s), resolved=${heroCons.blockersResolved} (${heroCons.sec}s)`
      );
      return heroCons;
    }

    if (plannedHeroSpecs.length > 0 && authoredHeroes.length === 0) {
      const tHero0 = performance.now();
      emitProgress("heroes", "Drawing shared artwork", 48, `${plannedHeroSpecs.length} hero rig(s)`);
      console.log(
        `[Impulse:${slug}] Stage 2.5 — Authoring ${plannedHeroSpecs.length} Shared Hero SVG Rig(s) [${plannedHeroSpecs.map((h) => h.id).join(", ")}] (${heroSpec})...`
      );
      const poolForHeroes = await poolPromise;
      const failedHeroConsensus = [];
      const heroResults = await Promise.all(
        plannedHeroSpecs.map(async (assetSpec) => {
          try {
            const built = await authorSingleHeroAsset({
              assetSpec,
              topicSpec,
              chosenTheme,
              visualIdentity: blueprint.visualIdentity,
              heroSpec,
              chromePool: poolForHeroes,
              heroesDir,
              slug,
              perf,
            });
            console.log(`  Hero rig "${built.id}" verified (${built.svgNodes} SVG nodes, layers=[${(built.verifiedLayers || []).join(", ")}], ${built.sec}s)`);
            if (heroGateActive) {
              try {
                const heroCons = await runHeroGateForBuilt(built, assetSpec, poolForHeroes);
                built._fullConsensus = heroCons;
                built.consensus = {
                  converged: heroCons.converged,
                  rounds: heroCons.rounds,
                  blockersResolved: heroCons.blockersResolved,
                  openBlockersCount: heroCons.openBlockers.length,
                  panel: heroCons.panel,
                };
              } catch (gateErr) {
                const failCons = buildEvidenceFailureResult({
                  gate: "hero",
                  subjectId: built.id,
                  panel: consensusPanel,
                  issue: `Hero consensus review failed unexpectedly: ${gateErr?.message || gateErr}`,
                  fix: "Inspect hero consensus reviewer execution and retry",
                  artifactHash: computeHeroConsensusHash(built),
                });
                built._fullConsensus = failCons;
                built.consensus = {
                  converged: false,
                  rounds: 0,
                  blockersResolved: 0,
                  openBlockersCount: failCons.openBlockers.length,
                  panel: consensusPanel,
                };
              }
            }
            return built;
          } catch (heroErr) {
            console.warn(`  [Stage 2.5] Hero rig "${assetSpec.id}" skipped (${heroErr.message}); scenes will draw inline.`);
            if (heroGateActive) {
              failedHeroConsensus.push(
                buildEvidenceFailureResult({
                  gate: "hero",
                  subjectId: assetSpec.id,
                  panel: consensusPanel,
                  issue: `Hero rig "${assetSpec.id}" authoring/verification failed before Gate 2 consensus (${heroErr.message})`,
                  fix: "Fix Hero Rig authoring or Chrome verification so Gate 2 can review the rendered master plate",
                })
              );
            }
            return null;
          }
        })
      );
      authoredHeroes = heroResults.filter(Boolean);
      consensusAudit.heroes = [
        ...authoredHeroes.map((h) => h._fullConsensus).filter(Boolean),
        ...failedHeroConsensus,
      ];
      for (const h of authoredHeroes) {
        delete h._fullConsensus;
        delete h._freshPreviewRendered;
      }
      if (consensusAudit.heroes.length > 0) {
        perf.recordStage(
          "gate2_hero_consensus",
          Number(consensusAudit.heroes.reduce((a, r) => a + (r.sec || 0), 0).toFixed(2)),
          {
            count: consensusAudit.heroes.length,
            converged: consensusAudit.heroes.every((r) => r.converged),
            rounds: consensusAudit.heroes.reduce((a, r) => a + (r.rounds || 0), 0),
          }
        );
      }
      const heroWallSec = Number(((performance.now() - tHero0) / 1000).toFixed(2));
      perf.recordStage("stage2b_hero_rig", heroWallSec, { count: authoredHeroes.length });
      if (authoredHeroes.length > 0) {
        await fs.mkdir(heroesDir, { recursive: true });
        await fs.writeFile(
          path.join(heroesDir, "manifest.json"),
          JSON.stringify(
            {
              schemaVersion: "1.2",
              heroes: authoredHeroes.map(({ code: _omit, ...meta }) => meta),
            },
            null,
            2
          ),
          "utf8"
        );
        // Checkpoint verified heroes atomically (never pair stale prevState.scenesAudio when fresh audio is still rendering)
        await writeCacheAtomic({
          blueprint,
          scenesAudio: scenesAudio || (needAudio ? null : (prevState?.scenesAudio || null)),
          heroAssets: authoredHeroes,
          finalScenes: prevState?.finalScenes || [],
        });
      }
    } else if (heroGateActive && authoredHeroes.length > 0) {
      // Cached heroes on --resume / --scene: validate cached Gate 2 verdicts against current hero code & panel, re-running if missing/stale!
      const poolForHeroes = await poolPromise;
      const specById = new Map(plannedHeroSpecs.map((s) => [s.id, s]));
      let anyHeroRevised = false;
      const heroConsList = await Promise.all(
        authoredHeroes.map(async (built) => {
          const prevCode = built.code;
          const heroCons = await runHeroGateForBuilt(built, specById.get(built.id) || built, poolForHeroes, { fromCache: true });
          delete built._freshPreviewRendered;
          if (built.code !== prevCode) anyHeroRevised = true;
          built.consensus = {
            converged: heroCons.converged,
            rounds: heroCons.rounds,
            blockersResolved: heroCons.blockersResolved,
            openBlockersCount: heroCons.openBlockers.length,
            panel: heroCons.panel,
          };
          return heroCons;
        })
      );
      consensusAudit.heroes = heroConsList;
      if (anyHeroRevised) {
        if (prevState && Array.isArray(prevState.finalScenes)) {
          prevState = {
            ...prevState,
            finalScenes: prevState.finalScenes.map((fsItem) =>
              fsItem ? { ...fsItem, qaInvalidated: true } : fsItem
            ),
          };
        }
        await writeCacheAtomic({
          blueprint,
          scenesAudio: scenesAudio || (needAudio ? null : (prevState?.scenesAudio || null)),
          heroAssets: authoredHeroes,
          finalScenes: prevState?.finalScenes || [],
        });
      }
    }

    // Bounded QA semaphore so streamed scenes never exceed stage4aParallelWorkers simultaneous Chrome tabs
    let activeQa = 0;
    const qaWaiters = [];
    const acquireQaSlot = () =>
      activeQa < stage4aParallelWorkers
        ? ((activeQa += 1), Promise.resolve())
        : new Promise((resolve) => qaWaiters.push(() => { activeQa += 1; resolve(); }));
    const releaseQaSlot = () => {
      activeQa = Math.max(0, activeQa - 1);
      const next = qaWaiters.shift();
      if (next) next();
    };

    let nextIdx = 0;
    let markedFirstPlayable = false;
    let firstQaStartMs = null;
    const openingHook = String(blueprint.scenes?.[0]?.beats?.[0]?.sentence || blueprint.scenes?.[0]?.narration || "").trim();
    const qaTasks = [];
    let authorEndMs = tStream0;
    emitProgress("scenes", "Building animated scenes & running Chrome QA", 64, `${blueprint.scenes.length} scenes`);

    async function streamWorker() {
      while (!streamAbort && nextIdx < blueprint.scenes.length) {
        const i = nextIdx++;
        const sc = blueprint.scenes[i];
        try {
          if (onlyScene && !targetIndices.includes(i) && prevState?.finalScenes?.[i]) {
            const prev = prevState.finalScenes[i];
            authored[i] = { fnName: prev.fnName, prefix: `${slug.slice(0, 4)}_s${i + 1}_`, layoutId: prev.layout, code: prev.code, sceneSpec: prev.sceneSpec || null, craftAudit: { passed: true, warnings: [] }, sec: 0, reused: true, authorMode: prev.authorMode || (prev.sceneSpec ? "declarative" : "code") };
          } else if (authorMode === "declarative") {
            authored[i] = await authorDeclarativeScene({
              topicSpec,
              sc,
              i,
              totalScenes,
              aud: needAudio ? null : scenesAudio[i],
              chosenTheme,
              visualIdentity: blueprint.visualIdentity,
              casualGaugeSpec: blueprint.casualGaugeSpec || null,
              coreThesis: blueprint.coreThesis || "",
              openingHook,
              vibe: blueprint.vibe || vibe,
              intakeBudget,
              endingArchetype: activeEndingId,
              availableAssets,
              slug,
              sceneAgentSpec,
              perf,
            });
            authorEndMs = Math.max(authorEndMs, performance.now());
          } else {
            authored[i] = await authorSingleScene({
              topicSpec,
              sc,
              i,
              totalScenes,
              aud: needAudio ? null : scenesAudio[i],
              chosenTheme,
              visualIdentity: blueprint.visualIdentity,
              casualGaugeSpec: blueprint.casualGaugeSpec || null,
              coreThesis: blueprint.coreThesis || "",
              openingHook,
              headerLock: blueprint.headerLock || "",
              heroAssets: authoredHeroes,
              vibe: blueprint.vibe || vibe,
              intakeBudget,
              endingArchetype: activeEndingId,
              availableAssets,
              slug,
              agentSpec: sceneAgentSpec,
              perf,
            });
            authored[i].authorMode = "code";
            authorEndMs = Math.max(authorEndMs, performance.now());
          }
        } catch (err) {
          streamAbort = true;
          throw err;
        }
        if (streamAbort) break;
        // Stream straight into Chrome QA as soon as audio & Chrome pool are ready (zero waiting for slower sibling scenes!)
        const qaTask = Promise.all([audioPromise, poolPromise]).then(async ([, pool]) => {
          if (streamAbort) return;
          await acquireQaSlot();
          try {
            if (streamAbort) return;
            if (firstQaStartMs === null) firstQaStartMs = performance.now();
            finalScenes[i] = await verifyAndPolishScene(i, pool);
            if (!markedFirstPlayable) {
              markedFirstPlayable = true;
              perf.markFirstPlayable(Number(((performance.now() - t0) / 1000).toFixed(2)));
            }
          } catch (err) {
            streamAbort = true;
            throw err;
          } finally {
            releaseQaSlot();
          }
        });
        qaTask.catch(() => {});
        qaTasks.push(qaTask);
      }
    }

    // Wait for ALL author workers to settle before awaiting qaTasks so zero orphaned QA tasks can spawn after cleanup!
    const [workerSettled, audioSettled] = await Promise.all([
      Promise.allSettled(Array.from({ length: authorWorkers }, () => streamWorker())),
      audioPromise.then((value) => ({ status: "fulfilled", value }), (reason) => { streamAbort = true; return { status: "rejected", reason }; }),
    ]);
    const qaSettled = await Promise.allSettled(qaTasks);
    const firstAuthorRejected = workerSettled.find((r) => r.status === "rejected");
    if (firstAuthorRejected) throw firstAuthorRejected.reason;
    if (audioSettled.status === "rejected") throw audioSettled.reason;
    await poolPromise;
    const firstQaRejected = qaSettled.find((r) => r.status === "rejected");
    if (firstQaRejected) throw firstQaRejected.reason;

    const aSec = audioSettled.value || 0;
    const authorElapsedSec = Number(Math.max(0, (authorEndMs - tStream0) / 1000).toFixed(2));
    const qaElapsedSec = firstQaStartMs !== null ? Number(Math.max(0, (performance.now() - firstQaStartMs) / 1000).toFixed(2)) : 0;
    const streamWallSec = Number(((performance.now() - tStream0) / 1000).toFixed(2));
    if (needAudio && aSec > 0 && authorElapsedSec > 0) {
      perf.recordOverlapSaved(Number(Math.min(aSec, authorElapsedSec).toFixed(2)));
    }
    perf.recordStage("stage3_author", authorElapsedSec);
    const streamRepairRounds = finalScenes.reduce(
      (sum, s) => sum + (Array.isArray(s?.repairLog) ? s.repairLog : []).filter((r) => r.kind !== "vision-polish" && r.kind !== "consensus-polish").length,
      0
    );
    perf.recordStage("stage4a_chrome_qa", qaElapsedSec, { parallelWorkers: stage4aParallelWorkers, repairRounds: streamRepairRounds, streamWallSec });
    console.log(`  Streamed ${modeLabel} + QA (${streamWallSec}s | author=${authorElapsedSec}s, qa=${qaElapsedSec}s): ${authored.map((a, i) => `s${i + 1}[${a.layoutId}]=${a.reused ? "reused" : `${a.sec}s`}`).join(", ")}`);
  } finally {
    if (poolPromise) {
      await poolPromise.catch(() => {});
    }
    if (ownsChromePool && chromePool) {
      await chromePool.close().catch(() => {});
    }
  }
  const stage4aRepairRounds = finalScenes.reduce(
    (a, s) => a + (Array.isArray(s?.repairLog) ? s.repairLog : []).filter((r) => r.kind !== "vision-polish" && r.kind !== "consensus-polish").length,
    0
  );

  // Merge timeline + compile dynamic N-scene proof strips + standalone player + embed bundle
  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + sc.durationSec).toFixed(3));
    timelineScenes.push({
      id: sc.id, layout: sc.layout, fnName: sc.fnName, shortLabel: sc.shortLabel,
      narration: sc.narration, mustShowExact: sc.mustShowExact, beatStarts: sc.beatStarts,
      beatVerbs: sc.beatVerbs || [],
      s: start, e: end, durationSec: sc.durationSec,
    });
    for (const ch of scenesAudio[i].chunks) {
      mergedChunks.push({
        scIdx: i, s: Number((ch.s + start).toFixed(3)), e: Number((ch.e + start).toFixed(3)),
        dispEnd: Number((ch.dispEnd + start).toFixed(3)),
        words: ch.words.map(([w, ws, we]) => [w, Number((ws + start).toFixed(3)), Number((we + start).toFixed(3))]),
      });
    }
    cursor += sc.durationSec;
  }
  const durationSec = Number(cursor.toFixed(3));

  const desktopProofPath = path.join(outDir, "desktop_3up.jpg");
  stitchProofStrip(finalScenes.map((s) => s.qa.heroImg), desktopProofPath, { tileW: 480, tileH: 270, pad: 2 });

  const mobileProofPath = path.join(outDir, "mobile_3up.jpg");
  stitchProofStrip(finalScenes.map((s) => s.qa.mobileHeroImg), mobileProofPath, { tileW: 340, tileH: 604, pad: 4 });

  // Stage 5: Automatic Cover Thumbnails (16:9 1280x720 + 9:16 720x1280) matched to active visual world
  let thumbnails = { thumbnail16x9Path: null, thumbnail9x16Path: null, hook: null, wallSec: 0 };
  if (opts.thumbnails !== false) {
    try {
      const symPick = suggestSymbolsForTopic(topicSpec);
      const topSym = symPick?.symbols?.[0] || "sparkles";
      const symSvg = renderSymbolInlineSvg(topSym, {
        color: chosenTheme.toneLock?.dark ? "#f8fafc" : "#141413",
        accent: chosenTheme.toneLock?.accentPrimary || "#0f766e",
      });
      const cutoutPath = localAssetPaths.hero_cutout || Object.values(localAssetPaths).find((p) => /\.png$/i.test(p)) || null;
      thumbnails = await generateImpulseThumbnails({
        outDir,
        title: topicSpec.title,
        blueprint,
        topicSpec,
        theme: chosenTheme,
        heroFrameDesktop: finalScenes[0]?.qa?.heroImg || null,
        heroFrameMobile: finalScenes[0]?.qa?.mobileHeroImg || null,
        cutoutPath,
        symbolSvgHtml: symSvg,
      });
      perf.recordStage("stage5_thumbnails", thumbnails.wallSec || 0);
    } catch (tErr) {
      console.warn(`  [thumbnails] skipped (${tErr.message})`);
    }
  }

  const totalDeskBad = finalScenes.reduce((a, s) => a + countDomIssues(s.qa.domDesktop), 0);
  const totalTabBad = finalScenes.reduce((a, s) => a + countDomIssues(s.qa.domTablet), 0);
  const totalMobBad = finalScenes.reduce((a, s) => a + countDomIssues(s.qa.domMobile), 0);
  const totalMissingFacts = finalScenes.reduce((a, s) => a + (s.qa.missingFacts?.length || 0), 0);
  const totalBrokenImages = finalScenes.reduce((a, s) => a + (s.qa.brokenImages || 0), 0);
  const totalLeaks = finalScenes.reduce((a, s) => a + s.qa.pauseLeaks, 0);
  const totalChecks = finalScenes.reduce((a, s) => a + s.qa.pauseChecks, 0);
  const totalRepairs = finalScenes.reduce((a, s) => a + s.repairLog.length, 0);
  const totalRuntimeErrors = finalScenes.reduce((a, s) => a + (s.qa.err ? 1 : 0) + (s.qa.exceptions?.length || 0), 0);
  const totalPacingIssues = finalScenes.reduce((a, s) => a + (isQaClean(s.qa, intakeBudget).pBad ? 1 : 0), 0);
  const totalLowVisualScore = finalScenes.reduce((a, s) => a + ((s.qa.visualScore ?? s.qa.svgNodes ?? 0) < 30 ? 1 : 0), 0);
  const totalCriticFailures = finalScenes.reduce((a, s) => a + (s.critic && !s.critic.skipped && s.critic.pass === false ? 1 : 0), 0);
  const finalFrameGhosted = Boolean(finalScenes[finalScenes.length - 1]?.qa?.finalFrameGhosted);
  const frameMsVals = finalScenes.map((s) => Number(s.qa?.avgFrameMs)).filter((n) => Number.isFinite(n) && n >= 0);
  const avgFrameMs = frameMsVals.length ? Number((frameMsVals.reduce((a, b) => a + b, 0) / frameMsVals.length).toFixed(2)) : 0;
  const maxFrameMs = finalScenes.reduce((m, s) => Math.max(m, Number(s.qa?.maxFrameMs) || 0), 0);
  const activeWordsAvgs = finalScenes
    .map((s) => Number(s.qa?.avgActiveWords))
    .filter((n) => Number.isFinite(n) && n >= 0);
  const avgActiveWords = activeWordsAvgs.length
    ? Number((activeWordsAvgs.reduce((a, b) => a + b, 0) / activeWordsAvgs.length).toFixed(1))
    : 0;
  const maxActiveWords = finalScenes.reduce((m, s) => Math.max(m, Number(s.qa?.maxActiveWords) || 0), 0);
  const maxActiveLabels = finalScenes.reduce((m, s) => Math.max(m, Number(s.qa?.maxActiveLabels) || 0), 0);
  const cognitiveOverloadScenes = finalScenes.reduce(
    (a, s) => a + (intakeBudget !== "off" && Boolean(s.qa?.cognitiveOverload) ? 1 : 0),
    0
  );
  const intakeTelemetry = {
    avgActiveWords,
    maxActiveWords,
    maxActiveLabels,
    cognitiveOverloadScenes,
  };
  perf.recordIntakeSummary(intakeTelemetry);
  const criticScores = finalScenes
    .filter((s) => !s.critic?.skipped && typeof s.critic?.avgScore === "number" && Number.isFinite(s.critic.avgScore))
    .map((s) => s.critic.avgScore);
  const avgCriticScore = criticScores.length ? Number((criticScores.reduce((a, b) => a + b, 0) / criticScores.length).toFixed(1)) : null;

  consensusAudit.scenes = finalScenes.map((s) => s.critic?.consensus).filter(Boolean);
  if (consensusActive) {
    // Fail closed if ANY required gate or subject produced no recorded consensus result!
    if (consensusGates.includes("story") && !consensusAudit.story) {
      consensusAudit.story = buildEvidenceFailureResult({
        gate: "story",
        subjectId: slug,
        panel: consensusPanel,
        issue: "Story & Storyboard consensus result missing for requested story gate",
        fix: "Ensure Gate 1 runs or has valid cached approval",
      });
    }
    const expectedHeroes = !noHeroRig && authorMode !== "declarative" && Array.isArray(blueprint.heroAssets)
      ? blueprint.heroAssets
      : [];
    if (consensusGates.includes("hero") && expectedHeroes.length > 0) {
      const seenHeroIds = new Set(consensusAudit.heroes.map((h) => h?.subjectId));
      for (const spec of expectedHeroes) {
        if (!seenHeroIds.has(spec.id)) {
          consensusAudit.heroes.push(
            buildEvidenceFailureResult({
              gate: "hero",
              subjectId: spec.id,
              panel: consensusPanel,
              issue: `Missing Gate 2 consensus result for planned hero rig "${spec.id}"`,
              fix: "Ensure every planned hero rig is verified and reviewed by Gate 2",
            })
          );
        }
      }
    }
    if (consensusGates.includes("scene")) {
      const seenSceneIds = new Set(consensusAudit.scenes.map((s) => s?.subjectId));
      for (const sc of blueprint.scenes) {
        if (!seenSceneIds.has(sc.id)) {
          consensusAudit.scenes.push(
            buildEvidenceFailureResult({
              gate: "scene",
              subjectId: sc.id,
              panel: consensusPanel,
              issue: `Missing Gate 3 consensus result for scene "${sc.id}"`,
              fix: "Ensure every scene completes Gate 3 consensus review",
            })
          );
        }
      }
    }
  }
  const allConsensusResults = [
    ...(consensusAudit.story && !consensusAudit.story.skipped ? [consensusAudit.story] : []),
    ...consensusAudit.heroes.filter((h) => h && !h.skipped),
    ...consensusAudit.scenes.filter((s) => s && !s.skipped),
  ];
  const consensusFailures = consensusActive
    ? allConsensusResults.filter((r) => !r.converged).length
    : 0;
  const consensusSummary = consensusActive
    ? {
        enabled: true,
        panel: consensusPanel,
        maxRounds: consensusMaxRounds,
        gates: consensusGates,
        gatesRun: allConsensusResults.length,
        allConverged: consensusFailures === 0,
        failures: consensusFailures,
        totalRounds: allConsensusResults.reduce((a, r) => a + (r.rounds || 0), 0),
        totalBlockersResolved: allConsensusResults.reduce((a, r) => a + (r.blockersResolved || 0), 0),
        openBlockersCount: allConsensusResults.reduce((a, r) => a + (r.openBlockers?.length || 0), 0),
        totalSec: Number(allConsensusResults.reduce((a, r) => a + (r.sec || 0), 0).toFixed(2)),
        auditPath: "stages/consensus_audit.json",
        story: consensusAudit.story,
        heroes: consensusAudit.heroes,
        scenes: consensusAudit.scenes,
      }
    : null;
  if (consensusSummary) {
    await fs.writeFile(path.join(stagesDir, "consensus_audit.json"), JSON.stringify(consensusSummary, null, 2), "utf8");
  }

  const rebuiltSceneIds = targetIndices.map((idx) => blueprint.scenes[idx]?.id).filter(Boolean);
  const resumeState = (onlyScene || resume)
    ? resolveResumeManifestState({
        prevManifest: prevManifestForPreserve,
        topicTitle: topicSpec.title,
        reusedCachedAudio,
        rebuiltSceneIds,
        freshTtsProvider: reusedCachedAudio ? "" : ttsProvider,
        freshVoice: reusedCachedAudio ? "" : voice,
        freshVoiceStyle: reusedCachedAudio ? "" : voiceStyle,
      })
    : { title: topicSpec.title, audioMix: null, audioOutOfDate: false, scenesStale: [], revision: undefined };
  const effectiveTitle = resumeState.title;
  if (blueprint && typeof blueprint === "object") blueprint.title = effectiveTitle;

  const activeVibe = blueprint.vibe || vibe;
  const resolvedHeadTail = resolveHeadTailConfig({
    videoHead: requestedOpening !== "auto" ? requestedOpening : (blueprint.headTail?.video?.head || "auto"),
    videoTail: activeEndingId,
    slidesHead: requestedSlidesHead !== "auto" ? requestedSlidesHead : (blueprint.headTail?.slides?.head || "auto"),
    slidesTail: requestedSlidesTail !== "auto" ? requestedSlidesTail : (blueprint.headTail?.slides?.tail || "auto"),
    narrativeArcId: blueprint.narrativeArcId,
    domain: topicSpec.domain,
    title: effectiveTitle,
    vibe: activeVibe,
  });
  const compactHeadTail = {
    video: { head: resolvedHeadTail.video.head, tail: resolvedHeadTail.video.tail },
    slides: {
      head: resolvedHeadTail.slides.head,
      tail: resolvedHeadTail.slides.tail,
      includeCover: resolvedHeadTail.slides.includeCover,
      appendClosingSlide: resolvedHeadTail.slides.appendClosingSlide,
    },
  };
  const telemetryLine = `Impulse v${IMPULSE_VERSION} · Vibe: ${activeVibe} · ${chosenTheme.name} · Formats: ${finalScenes.map((s) => s.layout).join(" / ")} · D/T/M: ${totalDeskBad}/${totalTabBad}/${totalMobBad}${avgCriticScore !== null ? ` · Critic: ${avgCriticScore}/10` : ""} · Leaks: ${totalLeaks}/${totalChecks}`;

  const baseCompileOpts = {
    mountId,
    title: effectiveTitle,
    themeId: chosenTheme.id,
    themeName: chosenTheme.name,
    themeBackdrop: chosenTheme.backdrop,
    captionTheme: chosenTheme.toneLock?.captionTheme || "precision",
    sfxProfile: chosenTheme.toneLock?.sfxProfile || (activeVibe === "editorial" ? "editorial" : "pop_zine"),
    themeAccent: chosenTheme.toneLock?.accentPrimary || "#0f766e",
    themeAlert: chosenTheme.toneLock?.alertColor || "#fb5a6a",
    themeWin: chosenTheme.toneLock?.winColor || "#2dd4bf",
    vibe: activeVibe,
    openingPreset: compactHeadTail.video.head,
    endingArchetype: activeEndingId,
    musicMode: activeMusicMode,
    defaultViewport,
    durationSec,
    timelineScenes,
    mergedChunks,
    wordMaps: finalScenes.map((s) => s.wordMap),
    sceneCodes: finalScenes.map((s) => s.code),
    fnNames: finalScenes.map((s) => s.fnName),
    heroAssets: authoredHeroes,
    telemetryLine,
  };

  emitProgress("compile", "Compiling player, slides & cover art", 92, effectiveTitle);
  const pharosEmbed = compilePharosEmbedBundle({ ...baseCompileOpts, audioSrc, assets: embedAssets });
  const standaloneHtml = compileStandalonePlayerHtml({
    ...baseCompileOpts,
    audioSrc: "./narration.mp3",
    assets: standaloneAssets,
    posterDesktop: thumbnails.thumbnail16x9Path ? "./thumbnail_16x9.jpg" : "",
    posterMobile: thumbnails.thumbnail9x16Path ? "./thumbnail_9x16.jpg" : "",
  });

  await fs.writeFile(path.join(outDir, "player.html"), standaloneHtml, "utf8");
  await fs.writeFile(path.join(outDir, "pharos_embed.json"), JSON.stringify(pharosEmbed, null, 2), "utf8");
  await fs.writeFile(cacheStatePath, JSON.stringify({ blueprint, scenesAudio, heroAssets: authoredHeroes, finalScenes }, null, 2), "utf8");
  await fs.mkdir(stageScenesDir, { recursive: true });
  await Promise.all(
    finalScenes.map((s) => fs.writeFile(path.join(stageScenesDir, `${s.id}.js`), String(s.code || ""), "utf8"))
  );

  if (!keepTmp) {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  const totalWallSec = Number(((performance.now() - t0) / 1000).toFixed(1));
  const perfSummary = perf.finalize(totalWallSec);

  const manifest = {
    engine: "impulse-video",
    version: IMPULSE_VERSION,
    license: "Apache-2.0",
    id: slug,
    outDir: path.resolve(outDir),
    title: effectiveTitle,
    ...(resumeState.audioMix ? { audioMix: resumeState.audioMix } : {}),
    ...(resumeState.audioOutOfDate ? { audioOutOfDate: true } : {}),
    ...(resumeState.scenesStale.length ? { scenesStale: resumeState.scenesStale } : {}),
    ...(resumeState.revision ? { revision: resumeState.revision } : {}),
    agentSpec,
    directorSpec,
    storySpec,
    heroAgent: heroSpec,
    sceneAgent: sceneAgentSpec,
    repairAgent: repairSpec,
    authorMode,
    fastMode,
    directorMode,
    vibe: activeVibe,
    pace: activePace,
    intakeBudget,
    headerLock: blueprint.headerLock || "",
    heroAssets: authoredHeroes.map(({ code: _omit, ...meta }) => meta),
    stagesDir: "stages",
    openingPreset: compactHeadTail.video.head,
    endingArchetype: activeEndingId,
    endingCadence: activeEndingSpec.cadence,
    headTail: compactHeadTail,
    musicMode: activeMusicMode,
    stage4aParallelWorkers,
    stage4aRepairRounds,
    intakeTelemetry,
    casualGaugeSpec: blueprint.casualGaugeSpec || null,
    narrativeArcId: blueprint.narrativeArcId || null,
    coreThesis: blueprint.coreThesis || "",
    hookStrategy: blueprint.hookStrategy || "",
    closingPayoff: blueprint.closingPayoff || "",
    recurringMotif: blueprint.recurringMotif || "",
    storyAudit: blueprint.storyAudit || null,
    theme: chosenTheme.name,
    themeId: chosenTheme.id,
    themeFamily: chosenTheme.family,
    toneLock: chosenTheme.toneLock,
    visualIdentity: blueprint.visualIdentity,
    thumbnailHook: thumbnails.hook || null,
    durationSec,
    totalWallSec,
    performance: perfSummary,
    verification: {
      desktopIssues: totalDeskBad,
      tabletIssues: totalTabBad,
      mobileIssues: totalMobBad,
      missingFacts: totalMissingFacts,
      brokenImages: totalBrokenImages,
      runtimeErrors: totalRuntimeErrors,
      pacingIssues: totalPacingIssues,
      lowVisualScore: totalLowVisualScore,
      cognitiveOverloadScenes,
      finalFrameGhosted,
      avgFrameMs,
      maxFrameMs,
      criticFailures: totalCriticFailures,
      consensusFailures,
      consensusConverged: consensusActive ? consensusFailures === 0 : null,
      criticPass1TransportError: finalScenes.some((s) => Boolean(s.critic?.criticPass1TransportError)),
      criticPass2TransportError: finalScenes.some((s) => Boolean(s.critic?.criticPass2TransportError)),
      polishTransportError: finalScenes.some((s) => Boolean(s.critic?.polishTransportError)),
      pauseLeaks: totalLeaks,
      pauseChecks: totalChecks,
      repairs: totalRepairs,
      avgCriticScore,
      passed:
        totalDeskBad === 0 &&
        totalTabBad === 0 &&
        totalMobBad === 0 &&
        totalMissingFacts === 0 &&
        totalBrokenImages === 0 &&
        totalRuntimeErrors === 0 &&
        totalPacingIssues === 0 &&
        totalLowVisualScore === 0 &&
        cognitiveOverloadScenes === 0 &&
        !finalFrameGhosted &&
        totalCriticFailures === 0 &&
        consensusFailures === 0 &&
        totalLeaks === 0,
    },
    scenes: finalScenes.map((s) => ({
      id: s.id, layout: s.layout, narrativeRole: s.narrativeRole, fnName: s.fnName, shortLabel: s.shortLabel,
      narration: s.narration, beatStarts: s.beatStarts, durationSec: s.durationSec,
      svgNodes: s.qa.svgNodes, visualScore: s.qa.visualScore ?? s.qa.svgNodes,
      pacing: s.qa.pacing, repairs: s.repairLog.length,
      missingFacts: s.qa.missingFacts || [],
      maxActiveWords: s.qa.maxActiveWords ?? null,
      maxActiveLabels: s.qa.maxActiveLabels ?? null,
      avgActiveWords: s.qa.avgActiveWords ?? null,
      cognitiveOverload: Boolean(s.qa.cognitiveOverload),
      critic: s.critic?.skipped
        ? null
        : {
            pass: Boolean(s.critic.pass),
            avgScore: s.critic.avgScore,
            scores: s.critic.scores,
            polished: Boolean(s.critic.polished),
            aiSlopFlags: s.critic.aiSlopFlags,
            detailGaps: s.critic.detailGaps,
            criticPass1TransportError: Boolean(s.critic.criticPass1TransportError),
            criticPass2TransportError: Boolean(s.critic.criticPass2TransportError),
            polishTransportError: Boolean(s.critic.polishTransportError),
            ...(s.critic.mode ? { mode: s.critic.mode } : {}),
            ...(s.critic.consensus
              ? {
                  consensus: {
                    converged: s.critic.consensus.converged,
                    rounds: s.critic.consensus.rounds,
                    blockersResolved: s.critic.consensus.blockersResolved,
                    openBlockersCount: s.critic.consensus.openBlockers?.length || 0,
                    panel: s.critic.consensus.panel,
                  },
                }
              : {}),
            ...(s.critic.error ? { error: s.critic.error } : {}),
          },
    })),
    ...(consensusSummary ? { consensus: consensusSummary } : {}),
    outputs: {
      masterMp3,
      playerHtml: path.join(outDir, "player.html"),
      pharosEmbedJson: path.join(outDir, "pharos_embed.json"),
      desktopProofPath,
      mobileProofPath,
      thumbnail16x9Path: thumbnails.thumbnail16x9Path,
      thumbnail9x16Path: thumbnails.thumbnail9x16Path,
    },
  };
  await fs.writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  const workflowManifest = {
    schemaVersion: "1.2",
    engineVersion: IMPULSE_VERSION,
    id: slug,
    title: effectiveTitle,
    pace: activePace,
    vibe: activeVibe,
    musicMode: activeMusicMode,
    ...(resumeState.audioMix ? { audioMix: resumeState.audioMix } : {}),
    audioOutOfDate: resumeState.audioOutOfDate,
    scenesStale: resumeState.scenesStale,
    ...(resumeState.revision ? { revision: resumeState.revision } : {}),
    intakeBudget,
    openingPreset: compactHeadTail.video.head,
    endingArchetype: activeEndingId,
    headTail: compactHeadTail,
    themeId: chosenTheme.id,
    headerLock: blueprint.headerLock || "",
    agents: {
      default: agentSpec,
      story: storySpec,
      director: directorSpec,
      hero: heroSpec,
      scene: sceneAgentSpec,
      repair: repairSpec,
    },
    stages: {
      story: fsSync.existsSync(path.join(stagesDir, "01_story.json")) ? "stages/01_story.json" : null,
      storyboard: fsSync.existsSync(path.join(stagesDir, "02_storyboard.json")) ? "stages/02_storyboard.json" : null,
      heroes: authoredHeroes.map((h) => ({
        id: h.id,
        name: h.name,
        fnName: h.fnName,
        svgNodes: h.svgNodes || 0,
        layers: h.verifiedLayers || h.layers || [],
        codePath: `stages/03_heroes/${h.id}.js`,
        previewPath: h.previewPath ? `stages/03_heroes/${h.id}_preview.jpg` : null,
      })),
      audio: fsSync.existsSync(path.join(stagesDir, "04_audio.json")) ? "stages/04_audio.json" : null,
      ...(consensusSummary ? { consensusAudit: "stages/consensus_audit.json" } : {}),
      scenes: finalScenes.map((s) => ({
        id: s.id,
        layout: s.layout,
        fnName: s.fnName,
        durationSec: s.durationSec,
        heroAssetId: (blueprint.scenes.find((b) => b.id === s.id)?.heroAssetId) || null,
        codePath: `stages/05_scenes/${s.id}.js`,
        repairs: s.repairLog.length,
        qaPassed: countDomIssues(s.qa.domDesktop) === 0 && countDomIssues(s.qa.domTablet) === 0 && countDomIssues(s.qa.domMobile) === 0,
      })),
    },
    durationSec,
    totalWallSec,
    verificationPassed: manifest.verification.passed,
    ...(consensusSummary
      ? {
          consensus: {
            enabled: true,
            panel: consensusSummary.panel,
            maxRounds: consensusSummary.maxRounds,
            gates: consensusSummary.gates,
            allConverged: consensusSummary.allConverged,
            totalRounds: consensusSummary.totalRounds,
            totalBlockersResolved: consensusSummary.totalBlockersResolved,
            openBlockersCount: consensusSummary.openBlockersCount,
            auditPath: consensusSummary.auditPath,
          },
        }
      : {}),
    outputs: {
      playerHtml: "player.html",
      pharosEmbedJson: "pharos_embed.json",
      masterMp3: "narration.mp3",
      desktopProof: "desktop_3up.jpg",
      mobileProof: "mobile_3up.jpg",
    },
  };
  await fs.writeFile(path.join(stagesDir, "workflow.json"), JSON.stringify(workflowManifest, null, 2), "utf8");
  emitProgress("done", "Video ready", 100, effectiveTitle);
  console.log(`[Impulse:${slug}] COMPLETE (${manifest.totalWallSec}s${perfSummary.overlapSavedSec > 0 ? ` | overlapSaved=${perfSummary.overlapSavedSec}s` : ""} | est=$${perfSummary.totalEstimatedCostUsd} | apiEquiv=$${perfSummary.apiEquivalentCostUsd}) -> passed=${manifest.verification.passed} | D/T/M=${totalDeskBad}/${totalTabBad}/${totalMobBad} | missingFacts=${totalMissingFacts} | intake=${intakeBudget} (maxW=${maxActiveWords}, over=${cognitiveOverloadScenes}) | critic=${avgCriticScore ?? "off"} | leaks=${totalLeaks}/${totalChecks} | repairs=${totalRepairs}`);
  return manifest;
}

/**
 * Build a linked Multi-Part Impulse Series via Stage 0 Context Rebuilding.
 * Runs episodes concurrently with 1 shared Headless Chrome QA pool and 1 optional warm local audio daemon,
 * then writes series_manifest.json, series.html, and root player.html for seamless multi-episode playback.
 */
export async function buildImpulseSeries(topicSpec, opts = {}) {
  const outDir = path.resolve(opts.outDir || "./impulse_series_out");
  await fs.mkdir(outDir, { recursive: true });
  const tSeries0 = performance.now();
  const slug = String(topicSpec?.id || "series").replace(/[^a-z0-9_]/gi, "_").toLowerCase();
  const splitMode = normalizeSplitMode(opts.split ?? opts.splitMode ?? topicSpec?.splitMode ?? "series");
  const maxEpisodes = Math.max(2, Math.min(4, Number(opts.maxEpisodes ?? topicSpec?.maxEpisodes) || 3));
  const { agentSpec, directorSpec, storySpec } = resolveBuildFastDefaults(opts);
  const ttsProvider = opts.ttsFn ? (opts.ttsProvider || "openai") : validateTtsProvider(opts.ttsProvider || "openai");

  console.log(`[Impulse:${slug}] Stage 0 — Context Rebuilder & Series Planner (split=${splitMode}, maxEpisodes=${maxEpisodes})...`);
  const plan = opts._seriesPlan || await rebuildContextAndPlanSeries(topicSpec, {
    splitMode,
    maxEpisodes,
    agent: agentSpec,
    directorAgent: directorSpec,
    storyAgent: storySpec,
    vibe: opts.vibe || topicSpec?.vibe || "editorial",
    themeId: opts.theme || topicSpec?.preferredThemeId,
    offline: Boolean(opts.offline),
    _preScope: opts._preScope || null,
  });

  if (plan.mode !== "series" || !Array.isArray(plan.episodes) || plan.episodes.length < 2) {
    console.log(`[Impulse:${slug}] Stage 0 confirmed single unified film (${plan.rationale})`);
    return buildImpulseVideo(plan.episodes?.[0] || topicSpec, { ...opts, outDir, split: "single", _insideSeries: true });
  }

  const seriesPlanPath = path.join(outDir, "series_plan.json");
  await fs.writeFile(seriesPlanPath, JSON.stringify(plan, null, 2), "utf8");
  console.log(
    `[Impulse:${slug}] Stage 0 split into ${plan.episodes.length} episodes (${plan.plannerSec}s) | world="${plan.seriesBible?.themeId}" | ${plan.episodes.map((e, i) => `Ep${i + 1}: "${e.title}" (${e.facts.length} facts)`).join(" · ")}`
  );

  const seriesConcurrency = Math.max(1, Math.min(plan.episodes.length, Number(opts.seriesConcurrency) || 2));
  const ownsChromePool = !opts.sharedChromePool && !opts._episodeBuilder;
  let sharedChromePool = opts.sharedChromePool || null;
  let ownedAudioDaemon = null;
  let audioDaemonUrl = opts.audioDaemonUrl || "";
  let audioDaemonToken = opts.audioDaemonToken || "";

  try {
    if (ownsChromePool) {
      sharedChromePool = await createChromeAuditPool();
    }
    if (!audioDaemonUrl && ttsProvider === "kokoro" && !opts._episodeBuilder && opts.warmAudio !== false) {
      try {
        const daemonRoots = [process.cwd(), outDir, os.tmpdir(), path.join(os.homedir(), ".cache", "impulse")].filter(Boolean);
        ownedAudioDaemon = await startLocalAudioDaemon({ port: 0, idleSec: 600, preload: true, allowedRoots: daemonRoots });
        audioDaemonUrl = ownedAudioDaemon.url;
        audioDaemonToken = ownedAudioDaemon.token || "";
        console.log(`[Impulse:${slug}] Warm local audio daemon active for parallel episodes (${audioDaemonUrl})`);
      } catch (dErr) {
        console.warn(`[Impulse:${slug}] Warm audio daemon unavailable (${dErr.message}); continuing without daemon.`);
      }
    }

    const episodeManifests = new Array(plan.episodes.length);
    let nextEp = 0;
    let seriesAbort = false;
    const epBuilder = typeof opts._episodeBuilder === "function" ? opts._episodeBuilder : buildImpulseVideo;
    const perEpConcurrency = seriesConcurrency >= 2
      ? Math.max(1, Math.min(4, Math.ceil((Number(opts.concurrency) || 4) / seriesConcurrency)))
      : (opts.concurrency || 4);

    async function epWorker() {
      while (!seriesAbort && nextEp < plan.episodes.length) {
        const idx = nextEp++;
        const epTopic = plan.episodes[idx];
        const epDir = path.join(outDir, `ep${idx + 1}`);
        try {
          episodeManifests[idx] = await epBuilder(epTopic, {
            ...opts,
            outDir: epDir,
            concurrency: perEpConcurrency,
            split: "single",
            _insideSeries: true,
            sharedChromePool: sharedChromePool || undefined,
            audioDaemonUrl: audioDaemonUrl || undefined,
            audioDaemonToken: audioDaemonToken || undefined,
            mountId: `${opts.mountId || "imp"}_ep${idx + 1}`,
          });
        } catch (err) {
          seriesAbort = true;
          throw err;
        }
      }
    }

    // Wait for ALL running workers to settle BEFORE finally tears down shared Chrome pool & audio daemon!
    const workerResults = await Promise.allSettled(Array.from({ length: seriesConcurrency }, () => epWorker()));
    const failures = workerResults.filter((r) => r.status === "rejected").map((r) => r.reason);
    if (failures.length > 0) {
      if (failures.length === 1) throw failures[0];
      throw new AggregateError(failures, `${failures.length} episode workers failed during series build`);
    }

    const themeSpec = IMPULSE_THEMES[plan.seriesBible?.themeId] || IMPULSE_THEMES.illustrated_field_manual;
    const seriesHtml = compileSeriesPlayerHtml({
      seriesTitle: plan.seriesBible?.seriesTitle || topicSpec.title,
      rationale: plan.rationale,
      themeAccent: themeSpec?.toneLock?.accentPrimary || "#0f766e",
      dark: Boolean(themeSpec?.toneLock?.dark),
      rebuiltContext: plan.rebuiltContext,
      seriesBible: plan.seriesBible,
      episodes: episodeManifests.map((m, idx) => ({
        episodeNumber: idx + 1,
        id: m.id,
        title: m.title,
        subtitle: plan.episodes[idx]?.seriesContext?.subtitle || `Part ${idx + 1} of ${plan.episodes.length}`,
        coreQuestion: plan.episodes[idx]?.seriesContext?.coreQuestion || "",
        prerequisiteFromPrev: plan.episodes[idx]?.seriesContext?.prerequisiteFromPrev || "",
        bridgeToNext: plan.episodes[idx]?.seriesContext?.bridgeToNext || "",
        durationSec: m.durationSec || 0,
        playerSrc: `./ep${idx + 1}/player.html`,
        posterSrc: m.outputs?.thumbnail16x9Path ? `./ep${idx + 1}/thumbnail_16x9.jpg` : "",
      })),
    });

    const seriesHtmlPath = path.join(outDir, "series.html");
    const rootPlayerPath = path.join(outDir, "player.html");
    await fs.writeFile(seriesHtmlPath, seriesHtml, "utf8");
    await fs.writeFile(rootPlayerPath, seriesHtml, "utf8");

    const totalWallSec = Number(((performance.now() - tSeries0) / 1000).toFixed(1));
    const totalDurationSec = Number(episodeManifests.reduce((s, m) => s + (Number(m?.durationSec) || 0), 0).toFixed(2));
    const episodesPassed = episodeManifests.filter((m) => m?.verification?.passed === true).length;
    const episodesFailed = episodeManifests.length - episodesPassed;
    const desktopIssues = episodeManifests.reduce((s, m) => s + (m?.verification?.desktopIssues || 0), 0);
    const tabletIssues = episodeManifests.reduce((s, m) => s + (m?.verification?.tabletIssues || 0), 0);
    const mobileIssues = episodeManifests.reduce((s, m) => s + (m?.verification?.mobileIssues || 0), 0);
    const missingFacts = episodeManifests.reduce((s, m) => s + (m?.verification?.missingFacts || 0), 0);

    const seriesManifest = {
      engine: "impulse-video",
      version: IMPULSE_VERSION,
      license: "Apache-2.0",
      mode: "series",
      id: slug,
      outDir,
      title: plan.seriesBible?.seriesTitle || topicSpec.title,
      rationale: plan.rationale,
      rebuiltContext: plan.rebuiltContext,
      seriesBible: plan.seriesBible,
      plannerSec: plan.plannerSec || 0,
      episodeCount: episodeManifests.length,
      durationSec: totalDurationSec,
      totalWallSec,
      verification: {
        episodesPassed,
        episodesFailed,
        desktopIssues,
        tabletIssues,
        mobileIssues,
        missingFacts,
        passed: episodesFailed === 0,
      },
      episodes: episodeManifests.map((m, idx) => ({
        episodeNumber: idx + 1,
        id: m.id,
        title: m.title,
        dir: `ep${idx + 1}`,
        durationSec: m.durationSec,
        totalWallSec: m.totalWallSec,
        coreQuestion: plan.episodes[idx]?.seriesContext?.coreQuestion || "",
        prerequisiteFromPrev: plan.episodes[idx]?.seriesContext?.prerequisiteFromPrev || "",
        bridgeToNext: plan.episodes[idx]?.seriesContext?.bridgeToNext || "",
        verification: m.verification,
        outputs: m.outputs,
      })),
      outputs: {
        seriesHtml: seriesHtmlPath,
        playerHtml: rootPlayerPath,
        seriesManifestPath: path.join(outDir, "series_manifest.json"),
        seriesPlanPath,
        episodeDirs: episodeManifests.map((_, idx) => path.join(outDir, `ep${idx + 1}`)),
      },
    };
    await fs.writeFile(seriesManifest.outputs.seriesManifestPath, JSON.stringify(seriesManifest, null, 2), "utf8");
    console.log(
      `[Impulse:${slug}] SERIES COMPLETE (${totalWallSec}s | ${episodeManifests.length} eps | ${totalDurationSec}s total runtime) -> passed=${seriesManifest.verification.passed} (${episodesPassed}/${episodeManifests.length}) | D/T/M=${desktopIssues}/${tabletIssues}/${mobileIssues}`
    );
    return seriesManifest;
  } finally {
    if (ownsChromePool && sharedChromePool) {
      await sharedChromePool.close().catch(() => {});
    }
    if (ownedAudioDaemon && typeof ownedAudioDaemon.stop === "function") {
      await ownedAudioDaemon.stop().catch(() => {});
    }
  }
}
