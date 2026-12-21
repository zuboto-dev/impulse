/**
 * impulse/test/run-tests.mjs — Deterministic Test Suite for Impulse (Apache-2.0)
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {
  IMPULSE_VIEWPORTS,
  IMPULSE_LAYOUTS,
  NATIVE_FORMAT_IDS,
  MOTION_KIT_BROWSER_SOURCE,
  computeSceneBeatStarts,
  IMPULSE_SFX_NAMES,
  SCENE_TRANSITIONS,
  SFX_WORLD_PROFILES,
  BGM_WORLD_PROFILES,
  CADENCE_SPECS,
  resolveSfxProfile,
  resolveBgmProfile,
  resolveSceneTransition,
  resolveVerbSfx,
  synthesizeSfxSamples,
  synthesizeSfxWavBuffer,
  buildDeterministicSfxCues,
  renderSfxTrackWav,
  renderBackgroundMusicWav,
} from "../src/motion-kit.mjs";
import {
  IMPULSE_THEMES,
  PRECISION_THEME_IDS,
  CASUAL_THEME_IDS,
  ALL_THEME_IDS,
  normalizeThemeId,
  assertReferenceFree,
} from "../src/themes.mjs";
import {
  IMPULSE_CRAFT_PLAYBOOK,
  LAYOUT_REFERENCE_SHOTS,
  buildImpulseSceneContract,
  validateImpulseSceneJs,
  validateImpulseHeroJs,
  sanitizeImpulseSceneJs,
} from "../src/playbook.mjs";
import {
  normTok,
  splitClosingNarration,
  ttsKokoroBatch,
  alignBatchWithParakeet,
  startLocalAudioDaemon,
  computeAudioCacheKey,
  splitSceneIntoPhraseChunks,
  parseFfmpegSilences,
  buildSentenceLockedSubtitles,
  auditSubtitlePauseGaps,
  validateTtsProvider,
  synthesizeAndAlignScenes,
} from "../src/audio-align.mjs";
import { compilePharosEmbedBundle, compileStandalonePlayerHtml } from "../src/player-compiler.mjs";
import { detectChromeBinary, getChromeSandboxArgs, checkMustShowCoverage, createChromeAuditPool, countDomIssues } from "../src/chrome-gate.mjs";
import { normalizeAgentSpec, parseAgentSpec, callImpulseModel, resolveRepairAgentSpec } from "../src/adapters.mjs";
import {
  NARRATIVE_ARCS,
  IMPULSE_VIBES,
  normalizeVibe,
  INTAKE_BUDGETS,
  normalizeIntakeBudget,
  IMPULSE_PACING_MODES,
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
  auditScriptAntiSlop,
  auditVisualCraft,
  enforceThemeToneCongruence,
  buildStoryArchitectPrompt,
  buildCinematographerPrompt,
} from "../src/story-craft.mjs";
import { parseFilmCriticJson, resolveCriticProviders, critiqueSceneFrames } from "../src/film-critic.mjs";
import { IMPULSE_SYMBOLS, SYMBOL_DOMAINS, suggestSymbolsForTopic, SYMBOLS_BROWSER_SOURCE } from "../src/symbols.mjs";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { exportImpulseVideo, buildVideoExportHarnessHtml, VIDEO_EXPORT_PRESETS, resolveVideoAudioMix } from "../src/exporter-video.mjs";
import { exportImpulsePptx, exportImpulsePdf, buildMinimalZip } from "../src/exporter-deck.mjs";
import { exportImpulseSlides, compileSlidesDeckBundle } from "../src/exporter-slides.mjs";
import { ingestReportToTopicSpec, parseMarkdownReport, parseHtmlReport } from "../src/ingest.mjs";
import { extractThumbnailHook, generateImpulseThumbnails } from "../src/thumbnails.mjs";
import {
  IMPULSE_VERSION,
  resolveResumeManifestState,
  canReuseCachedSceneQa,
  buildImpulseVideo,
  buildImpulseSeries,
  resolveFastSceneAgent,
  resolveBuildFastDefaults,
  buildHeroAssetPrompt,
  extractFunctionJs,
  applySurgicalPatches,
  normalizeSplitMode,
  analyzeStoryScope,
  buildContextRebuilderPrompt,
  rebuildContextAndPlanSeries,
  compileSeriesPlayerHtml,
  DECLARATIVE_FORMAT_IDS,
  CANVAS_SIM_PRESETS,
  normalizeSceneSpec,
  compileSceneSpecToJs,
  buildDeclarativeScenePrompt,
  buildDeclarativeRepairPrompt,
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
  buildStoryConsensusPrompt,
  buildStoryRevisionPrompt,
  buildHeroConsensusPrompt,
  buildHeroRevisionPrompt,
  buildSceneConsensusPrompt,
  runConsensusLoop,
} from "../src/engine.mjs";
import { createPerfTracker, resolveModelPricing } from "../src/perf-telemetry.mjs";
import { buildImpulseBatch } from "../src/batch-runner.mjs";
import {
  EVAL_VISUAL_AXES,
  EVAL_STORY_AXES,
  EVAL_MOTION_AUDIO_AXES,
  EVAL_RUBRIC_AXES,
  analyzeFrameCraftMetrics,
  analyzeVideoAudioMetrics,
  assignBlindAbSlots,
  buildBlindAbJudgePrompt,
  buildBlindMp4JudgePrompt,
  evaluateBlindAbVerdict,
  invokeBlindGeminiVideoJudge,
  runBlindAbEvaluation,
} from "../src/eval-gate.mjs";
import {
  startImpulseStudio,
  loadStudioProject,
  discoverStudioProjects,
  buildTopicSpecFromPrompt,
  buildStudioCatalog,
} from "../src/studio-server.mjs";
import { pathToFileURL } from "node:url";

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log(`Running Impulse v${IMPULSE_VERSION} deterministic test suite...\n`);

await test("All 11 native multi-ratio formats are registered and all 3 SVG slot layouts have zero overlaps across 16:9, 4:3, 9:16", () => {
  assert.equal(NATIVE_FORMAT_IDS.length, 11, "Expected exactly 11 native multi-ratio formats");
  for (const id of NATIVE_FORMAT_IDS) {
    assert.ok(IMPULSE_LAYOUTS[id], `Missing layout spec for ${id}`);
    assert.ok(LAYOUT_REFERENCE_SHOTS[id], `Missing Apache-2.0 reference shot for ${id}`);
  }
  for (const [layId, lay] of Object.entries(IMPULSE_LAYOUTS)) {
    if (lay.openCanvas || lay.hybrid) continue;
    for (const [vpId, vp] of Object.entries(IMPULSE_VIEWPORTS)) {
      const vpLay = lay[vpId];
      assert.ok(vpLay, `Missing ${vpId} in ${layId}`);
      const rects = vpLay.slots.map((s, idx) => {
        const b = lay.slotBounds[idx];
        const hw = b.hw * s.scale;
        const hh = b.hh * s.scale;
        return { idx, x1: s.cx - hw, y1: s.cy - hh, x2: s.cx + hw, y2: s.cy + hh };
      });
      for (const r of rects) {
        assert.ok(r.x1 >= 10 && r.x2 <= vp.w - 10, `${layId}/${vpId} slot ${r.idx} horizontal bounds [${r.x1},${r.x2}] exceed ${vp.w}`);
        assert.ok(r.y1 >= 55 && r.y2 <= vp.subFenceY - 8, `${layId}/${vpId} slot ${r.idx} vertical bounds [${r.y1},${r.y2}] exceed fence ${vp.subFenceY}`);
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          const ix = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
          const iy = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
          assert.ok(ix <= 0 || iy <= 0, `${layId}/${vpId} slots ${i} and ${j} overlap (${ix.toFixed(1)}x${iy.toFixed(1)})`);
        }
      }
    }
  }
});

await test("Reference-IP guard blocks third-party creator names and allows all themes, playbook & 12 reference shots", () => {
  for (const t of Object.values(IMPULSE_THEMES)) {
    assert.equal(assertReferenceFree(t.spec, t.id), true);
  }
  assert.equal(assertReferenceFree(IMPULSE_CRAFT_PLAYBOOK, "playbook"), true);
  for (const [k, shot] of Object.entries(LAYOUT_REFERENCE_SHOTS)) {
    assert.equal(assertReferenceFree(shot, `shot_${k}`), true);
  }
  assert.throws(() => assertReferenceFree("Make it in Kurzgesagt style"), /IP-hygiene/);
  assert.throws(() => assertReferenceFree("Add a 3Blue1Brown pi-creature"), /IP-hygiene/);
});

await test("Motion & CSP validator rejects boolean snap latches and network calls, accepts hybrid createStage & WebSocket labels", () => {
  assert.throws(
    () => validateImpulseSceneJs(`function f(root,api){return{update(S){if(S.cue("hi")){} api.placeSlot();}}}`, "f"),
    /boolean/
  );
  assert.throws(
    () => validateImpulseSceneJs(`function f(root,api){const latch={};return{update(S){latch[0]=S.beat(0);api.placeSlot();}}}`, "f"),
    /latch/
  );
  assert.throws(
    () => validateImpulseSceneJs(`function f(root,api){fetch("x");return{update(S){S.beat(0);api.placeSlot();}}}`, "f"),
    /CSP/
  );
  const okSvg = `function f(root,api){const t=api.el("text",{},"RFC 6455 WebSocket /sync");return{update(S){api.placeSlot(t,0,"chambers",S.viewport,S.beat(0));}}}`;
  validateImpulseSceneJs(okSvg, "f");
  const okHybrid = `function h(root,api){const st=api.createStage(root);return{update(S){st.update(S.viewport);S.beat(0);}}}`;
  validateImpulseSceneJs(okHybrid, "h");
});

await test("SVG namespace sanitizer strips literal http SVG namespace cleanly", () => {
  const dirty = `document.createElementNS("http://www.w3.org/2000/svg", "g")`;
  const clean = sanitizeImpulseSceneJs(dirty);
  assert.equal(clean.includes("http://"), false);
  assert.equal(clean.includes("api.NS"), true);
});

await test("All 12 Apache-2.0 reference shots (11 native formats + open-world) pass static validation cleanly", () => {
  const names = {
    chambers: "ref_chambers",
    "hero-chart": "ref_heroChart",
    "before-after": "ref_beforeAfter",
    "editorial-poster": "ref_editorialPoster",
    "media-spotlight": "ref_mediaSpotlight",
    "incident-diff": "ref_incidentDiff",
    "sankey-flow": "ref_sankeyFlow",
    "spatial-atlas": "ref_spatialAtlas",
    "canvas-sim": "ref_canvasSim",
    "clause-redline": "ref_clauseRedline",
    "depth-cutaway": "ref_depthCutaway",
    "open-world": "ref_openWorld",
  };
  for (const [lay, fn] of Object.entries(names)) {
    const raw = LAYOUT_REFERENCE_SHOTS[lay];
    assert.ok(raw, `Missing reference shot for ${lay}`);
    const code = raw.slice(raw.indexOf(`function ${fn}`));
    validateImpulseSceneJs(code, fn);
  }
});

await test("Acoustic silence clamping yields zero subtitle pause leaks and supports variable N-beat timing (2, 3, 4 beats)", () => {
  const sils = parseFfmpegSilences("silence_start: 2.10\nsilence_end: 2.65\nsilence_start: 5.20\nsilence_end: 5.75\n");
  assert.equal(sils.length, 2);
  const scenes = [{ i: 0, s: 0, e: 8.5, narration: "First beat arrives now. Second beat explains why. Third beat settles cleanly." }];
  const fakeWords = [
    { w: "First", s: 0.2, e: 0.5 }, { w: "beat", s: 0.55, e: 0.85 }, { w: "arrives", s: 0.9, e: 1.4 }, { w: "now", s: 1.45, e: 2.55 },
    { w: "Second", s: 2.2, e: 3.1 }, { w: "beat", s: 3.2, e: 3.6 }, { w: "explains", s: 3.7, e: 4.4 }, { w: "why", s: 4.5, e: 5.6 },
    { w: "Third", s: 5.3, e: 6.1 }, { w: "beat", s: 6.2, e: 6.6 }, { w: "settles", s: 6.7, e: 7.3 }, { w: "cleanly", s: 7.4, e: 7.9 },
  ];
  const { chunks, sceneWordMaps } = buildSentenceLockedSubtitles(scenes, fakeWords, sils);
  const audit = auditSubtitlePauseGaps(chunks);
  assert.equal(audit.leakCount, 0, "Expected 0 subtitle pause leaks after acoustic clamping");
  const beats3 = computeSceneBeatStarts({ scene: scenes[0], durationSec: 8.5, chunks, wordMap: sceneWordMaps[0] });
  assert.equal(beats3.length, 3);
  assert.ok(beats3[0] < beats3[1] && beats3[1] < beats3[2]);

  const beats4 = computeSceneBeatStarts({
    scene: { beats: [{ anchorWord: "one" }, { anchorWord: "two" }, { anchorWord: "three" }, { anchorWord: "four" }] },
    durationSec: 12.0,
    chunks: [],
    wordMap: { one: 0.2, two: 3.1, three: 6.3, four: 9.2 },
  });
  assert.equal(beats4.length, 4);
  assert.ok(beats4[0] < beats4[1] && beats4[1] < beats4[2] && beats4[2] < beats4[3]);

  const beats2 = computeSceneBeatStarts({
    scene: { beats: [{ anchorWord: "start" }, { anchorWord: "finish" }] },
    durationSec: 6.0,
    chunks: [],
    wordMap: { start: 0.2, finish: 3.2 },
  });
  assert.equal(beats2.length, 2);
  assert.ok(beats2[0] < beats2[1]);
});

await test("Unicode word normalization & Korean+English code-switching subtitle sync work cleanly", () => {
  assert.equal(normTok("임펄스!"), "임펄스");
  assert.equal(normTok("FlashAttention"), "flashattention");
  assert.equal(normTok("Café-2026"), "café2026");
  const scenes = [{ i: 0, s: 0, e: 6.0, narration: "임펄스 엔진은 빠릅니다. FlashAttention 성능을 높입니다." }];
  const words = [
    { w: "임펄스", s: 0.2, e: 0.8 }, { w: "엔진은", s: 0.9, e: 1.5 }, { w: "빠릅니다", s: 1.6, e: 2.3 },
    { w: "FlashAttention", s: 3.0, e: 4.0 }, { w: "성능을", s: 4.1, e: 4.7 }, { w: "높입니다", s: 4.8, e: 5.5 },
  ];
  const { sceneWordMaps } = buildSentenceLockedSubtitles(scenes, words, []);
  assert.equal(sceneWordMaps[0]["임펄스"], 0.2);
  assert.equal(sceneWordMaps[0]["flashattention"], 3.0);
  assert.equal(sceneWordMaps[0]["성능을"], 4.1);
});

await test("Audio SHA-256 cache key is deterministic, tracks local TTS model/endpoint, and unknown TTS provider fails fast", async () => {
  const k1 = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello world." });
  const k2 = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello world." });
  const k3 = computeAudioCacheKey({ ttsProvider: "local", voice: "cedar", narration: "Hello world." });
  const k4 = computeAudioCacheKey({ ttsProvider: "openai", voice: "marin", narration: "Hello world." });
  const k5 = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello world.", voiceTone: "hook", pauseAfterSec: 0.45 });
  const k6 = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello world.", voiceTone: "verdict", pauseAfterSec: 0.45 });
  const k7 = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello world.", voiceTone: "hook", pauseAfterSec: 0.25 });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
  assert.notEqual(k1, k4);
  assert.notEqual(k1, k5);
  assert.notEqual(k5, k6);
  assert.notEqual(k5, k7);
  const kKokoro = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Hello." });
  const kCompat = computeAudioCacheKey({ ttsProvider: "openai-compat", voice: "af_heart", narration: "Hello." });
  assert.notEqual(kKokoro, kCompat, "kokoro and openai-compat TTS cache keys must stay isolated");
  assert.notEqual(k1, kKokoro, "openai and kokoro TTS cache keys must stay isolated");

  // Switching ttsModel or ttsBaseUrl on openai-compat / kokoro must invalidate cached audio
  const kCompatModelA = computeAudioCacheKey({ ttsProvider: "openai-compat", voice: "af_heart", narration: "Hello.", ttsModel: "kokoro", ttsBaseUrl: "http://127.0.0.1:8880/v1" });
  const kCompatModelB = computeAudioCacheKey({ ttsProvider: "openai-compat", voice: "af_heart", narration: "Hello.", ttsModel: "orpheus-3b", ttsBaseUrl: "http://127.0.0.1:8880/v1" });
  const kCompatUrlB = computeAudioCacheKey({ ttsProvider: "openai-compat", voice: "af_heart", narration: "Hello.", ttsModel: "kokoro", ttsBaseUrl: "http://127.0.0.1:9999/v1" });
  assert.notEqual(kCompatModelA, kCompatModelB, "openai-compat cache key must change when ttsModel changes");
  assert.notEqual(kCompatModelA, kCompatUrlB, "openai-compat cache key must change when ttsBaseUrl changes");

  const kKokoroModelA = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Hello.", ttsModel: "kokoro-v1", ttsBaseUrl: "http://127.0.0.1:8880/v1" });
  const kKokoroModelB = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Hello.", ttsModel: "kokoro-v2", ttsBaseUrl: "http://127.0.0.1:8880/v1" });
  const kKokoroUrlB = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Hello.", ttsModel: "kokoro-v1", ttsBaseUrl: "http://127.0.0.1:8881/v1" });
  assert.notEqual(kKokoroModelA, kKokoroModelB, "kokoro cache key must change when ttsModel changes");
  assert.notEqual(kKokoroModelA, kKokoroUrlB, "kokoro cache key must change when ttsBaseUrl changes");

  // Custom OpenAI base URL must isolate OpenAI cache key without altering default OpenAI key
  const kOpenAiDefault = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello." });
  const kOpenAiCustom = computeAudioCacheKey({ ttsProvider: "openai", voice: "cedar", narration: "Hello.", ttsBaseUrl: "https://proxy.example.internal/v1" });
  assert.notEqual(kOpenAiDefault, kOpenAiCustom, "custom OpenAI base URL must isolate audio cache key");

  // Unknown TTS provider MUST fail fast upfront in engine, audio-align, and CLI (--tts=locla, --tts=, trailing --tts)
  assert.throws(() => validateTtsProvider("locla"), /Unsupported TTS provider/);
  await assert.rejects(
    () =>
      synthesizeAndAlignScenes({
        scenes: [{ id: "s1", narration: "Never call paid OpenAI on a typo." }],
        workDir: path.join(os.tmpdir(), "impulse-tts-invalid-test"),
        ttsProvider: "locla",
        noCache: true,
      }),
    /Unsupported TTS provider/
  );
  await assert.rejects(
    () => buildImpulseVideo({ id: "bad_tts", title: "Bad TTS" }, { outDir: path.join(os.tmpdir(), "impulse-bad-tts"), ttsProvider: "locla", critic: "off" }),
    /Unsupported TTS provider/
  );
  const cliPath = path.resolve(new URL("../bin/impulse.mjs", import.meta.url).pathname);
  const sampleTopic = path.resolve(new URL("../examples/topic_impulse_launch.json", import.meta.url).pathname);
  for (const badArgs of [
    ["build", "--input", sampleTopic, "--out", path.join(os.tmpdir(), "impulse-cli-tts1"), "--tts=locla"],
    ["build", "--input", sampleTopic, "--out", path.join(os.tmpdir(), "impulse-cli-tts2"), "--tts="],
    ["build", "--input", sampleTopic, "--out", path.join(os.tmpdir(), "impulse-cli-tts3"), "--tts"],
  ]) {
    const r = spawnSync(process.execPath, [cliPath, ...badArgs], { encoding: "utf8" });
    assert.notEqual(r.status, 0, `Expected non-zero CLI exit for ${badArgs.join(" ")}`);
    assert.match(`${r.stderr}\n${r.stdout}`, /Unsupported TTS provider|requires a.*value/i);
  }
});

await test("Story Architect anti-slop auditor rejects AI clichés, robotic intros, meta-narration & thin detail, passes high-detail documentary scripts", () => {
  const topic = { title: "KV-Cache Memory & PagedAttention", domain: "Systems", facts: ["Fact 1: 70% waste", "Fact 2: 16-token blocks", "Fact 3: 3.5x throughput"] };
  const sloppy = {
    scenes: [
      { narration: "In this video we will seamlessly delve into a robust paradigm to unlock the power of better memory.", mustShowExact: ["Memory"] },
      { narration: "Mobile 9:16 rotates ribbons cleanly to streamline every comprehensive task.", mustShowExact: ["Fast"] },
    ],
  };
  const bad = auditScriptAntiSlop(sloppy, topic);
  assert.equal(bad.passed, false);
  assert.ok(bad.stats.foundCliches.length >= 4, "Expected AI clichés to be caught");
  assert.ok(bad.issues.some((x) => /Robotic intro/i.test(x)), "Expected robotic intro to be caught");
  assert.ok(bad.issues.some((x) => /Meta-narration/i.test(x)), "Expected layout meta-narration to be caught");
  assert.ok(bad.issues.some((x) => /detail/i.test(x)), "Expected thin concrete detail density to be caught");

  const crisp = {
    scenes: [
      {
        narration: "Your GPU is sitting idle—not out of compute, out of memory. One 128K-token prompt pre-allocates huge contiguous KV slabs, stranding 70% of VRAM before a single reply finishes.",
        mustShowExact: ["128K tokens", "70% VRAM wasted", "Contiguous KV slab"],
      },
      {
        narration: "PagedAttention borrows virtual memory from operating systems. Instead of reserving one giant buffer, it splits attention keys and values into non-contiguous 16-token physical blocks tracked by a lightweight block table, cutting fragmentation below 4%.",
        mustShowExact: ["16-token blocks", "Block Table", "< 4% waste"],
      },
      {
        narration: "Freeing that trapped VRAM lets servers batch 3.5x more live requests on the exact same silicon.",
        mustShowExact: ["3.5x throughput", "Same GPU"],
      },
    ],
  };
  const good = auditScriptAntiSlop(crisp, topic);
  assert.equal(good.passed, true, `Expected crisp documentary script to pass, got issues: ${JSON.stringify(good.issues)}`);
  assert.equal(good.score, 100);
});

await test("Visual craft auditor flags rainbow clutter, placeholders & emoji spam; Writers' Room prompts pass IP-hygiene; Film Critic JSON parser works", async () => {
  const slopCode = `const c = ["#ff0000","#00ff00","#0000ff","#ff00ff","#00ffff","#ffaa00","#aa00ff","#ff3399"]; const t = "Lorem ipsum 🚀🔥✨";`;
  const badCraft = auditVisualCraft(slopCode);
  assert.equal(badCraft.passed, false);
  assert.equal(badCraft.warnings.length, 3);

  const cleanCode = `const bg = "#faf8f5", ink = "#1c1917", accent = "#0f766e", alert = "#e11d48"; const lbl = "16-token block";`;
  assert.equal(auditVisualCraft(cleanCode).passed, true);

  assert.ok(Object.keys(NARRATIVE_ARCS).length >= 5);
  const p1 = buildStoryArchitectPrompt({ title: "KV-Cache", facts: ["70% waste"] });
  const p2 = buildCinematographerPrompt({ recurringMotif: "16-token block", scenes: [{ id: "s1", narration: "Test.", beats: [] }] }, { title: "KV-Cache" });
  assert.equal(assertReferenceFree(p1, "story_prompt"), true);
  assert.equal(assertReferenceFree(p2, "cine_prompt"), true);

  const criticFail = parseFilmCriticJson('```json\n{"pass":true,"scores":{"hookAndHierarchy":8,"detailDepth":5,"antiSlopCraft":7,"showDontTell":8,"mobileNativeCraft":8},"aiSlopFlags":["Sparse center area"],"detailGaps":["Missing 16-token block indices"],"revisionNotes":"Add block table indices."}\n```');
  assert.equal(criticFail.pass, false, "Expected minScore < 7 and detailGaps to mark pass=false");
  assert.equal(criticFail.minScore, 5);
  assert.equal(criticFail.detailGaps.length, 1);

  const criticPass = parseFilmCriticJson('{"pass":true,"scores":{"hookAndHierarchy":9,"detailDepth":8,"antiSlopCraft":9,"showDontTell":8,"mobileNativeCraft":9},"aiSlopFlags":[],"detailGaps":[],"revisionNotes":""}');
  assert.equal(criticPass.pass, true);
  assert.equal(criticPass.avgScore, 8.6);

  // Fail-closed: empty or missing/non-numeric scores MUST fail closed with minScore === 0
  const criticEmpty = parseFilmCriticJson("{}");
  assert.equal(criticEmpty.pass, false, "parseFilmCriticJson('{}') must fail closed");
  assert.equal(criticEmpty.minScore, 0, "Missing score fields must default to 0");
  assert.equal(criticEmpty.avgScore, 0);
  const criticPartial = parseFilmCriticJson('{"pass":true,"scores":{"hookAndHierarchy":9,"detailDepth":"N/A","antiSlopCraft":9,"showDontTell":9,"mobileNativeCraft":9}}');
  assert.equal(criticPartial.pass, false, "Non-numeric score field must fail closed");
  assert.equal(criticPartial.minScore, 0);
  const criticArrayScore = parseFilmCriticJson('{"pass":true,"scores":{"hookAndHierarchy":[9],"detailDepth":9,"antiSlopCraft":9,"showDontTell":9,"mobileNativeCraft":9}}');
  assert.equal(criticArrayScore.pass, false, "Array-wrapped score must fail closed");
  assert.equal(criticArrayScore.minScore, 0);
  const criticStringPass = parseFilmCriticJson('{"pass":"false","scores":{"hookAndHierarchy":9,"detailDepth":9,"antiSlopCraft":9,"showDontTell":9,"mobileNativeCraft":9}}');
  assert.equal(criticStringPass.pass, false, "String-valued pass must fail closed");

  const autoProviders = resolveCriticProviders("auto");
  assert.equal(autoProviders.includes("gemini-api"), false, "auto critic must NEVER silently call paid Gemini REST API");
  assert.equal(autoProviders.includes("openai-api"), false, "auto critic must NEVER silently call paid OpenAI Vision REST API");
  assert.deepEqual(resolveCriticProviders("self"), []);
  assert.deepEqual(resolveCriticProviders("agy"), []);
  assert.deepEqual(resolveCriticProviders("off"), []);
  const selfSkip = await critiqueSceneFrames({ scene: { id: "s1" }, layoutId: "chambers", criticMode: "self" });
  assert.equal(selfSkip.skipped, true);
  await assert.rejects(
    () => critiqueSceneFrames({ scene: { id: "s1" }, layoutId: "chambers", criticMode: "unavailable-critic" }),
    /unavailable/i,
    "Explicit unavailable critic mode must fail closed instead of passing silently"
  );
  await assert.rejects(
    () => buildImpulseVideo({ id: "bad_critic", title: "Bad Critic" }, { outDir: path.join(os.tmpdir(), "impulse-bad-critic"), ttsProvider: "local", critic: "unavailable-critic" }),
    /unavailable/i,
    "Engine must fail fast before Stage 1 when an explicit critic is unavailable"
  );
});

await test("Impulse vibe modes (editorial | punchy | doomscroll), Casual Gauge, Kinetic Captions & Shorts SFX compile cleanly", () => {
  assert.equal(normalizeVibe("brainrot"), "doomscroll");
  assert.equal(normalizeVibe("punchy"), "punchy");
  assert.equal(normalizeVibe("unknown"), "editorial");
  assert.equal(IMPULSE_VIBES.editorial.useCasualGauge, false);
  assert.equal(IMPULSE_VIBES.punchy.useCasualGauge, false, "punchy vibe must keep top-right corner clean without floating gauge boxes");
  assert.equal(IMPULSE_VIBES.doomscroll.useCasualGauge, true);
  assert.equal(LAYOUT_REFERENCE_SHOTS["spatial-atlas"].includes("miniSvg"), false, "spatial-atlas must omit distracting top-right corner mini-map inset");
  assert.equal(IMPULSE_VIBES.doomscroll.captionMaxWords, 6);
  assert.equal(MOTION_KIT_BROWSER_SOURCE.includes("jitterX"), false, "casualGauge must stay rock-steady without distracting continuous jitter");

  const dp1 = buildStoryArchitectPrompt({ title: "KV-Cache", facts: ["70% waste"] }, { vibe: "doomscroll" });
  const dp2 = buildCinematographerPrompt({ recurringMotif: "amber block", scenes: [{ id: "s1", stampCallout: "80% WASTED", narration: "Wait.", beats: [] }] }, { title: "KV-Cache" }, { vibe: "doomscroll", themeId: "pop_zine_brutalist" });
  assert.equal(assertReferenceFree(dp1, "doom_story"), true);
  assert.equal(assertReferenceFree(dp2, "doom_cine"), true);
  assert.ok(dp1.includes("COHESIVE CASUAL VISUAL WORLDS"));
  assert.ok(dp2.includes("api.casualGauge"));

  for (const sym of ["casualGauge", "stampSlam", "microPunch", "liveTicker", "whoosh", "thump", "riser", "ding", "arcade_8bit", "sketch_marker", "markerSwish"]) {
    assert.ok(MOTION_KIT_BROWSER_SOURCE.includes(sym), `Missing symbol in motion-kit: ${sym}`);
  }

  const doomBundle = compilePharosEmbedBundle({
    mountId: "dm", title: "Doom Test", vibe: "doomscroll", themeId: "arcade_hud", themeName: "Retro-Tech Arcade HUD",
    captionTheme: "arcade_hud", sfxProfile: "arcade_8bit", defaultViewport: "mobile",
    audioSrc: "/api/files/f1/content", durationSec: 10,
    timelineScenes: [{ id: "s1", layout: "editorial-poster", shortLabel: "1 · Hook", beatStarts: [0.2, 4.0], s: 0, e: 10 }],
    mergedChunks: [{ scIdx: 0, s: 0, e: 2, dispEnd: 2.1, words: [["70%", 0.1, 0.5], ["WASTED", 0.6, 1.0]] }],
    wordMaps: [{}],
    sceneCodes: [`function mount_dm_s1(root, api){ const st = api.createStage(root); return { update(S){ st.update(S.viewport); S.beat(0); } }; }`],
    fnNames: ["mount_dm_s1"],
  });
  assert.equal(/https?:\/\//.test(doomBundle.script), false);
  assert.ok(doomBundle.markup.includes('id="dm_prog"'));
  assert.ok(doomBundle.markup.includes("Retro-Tech Arcade HUD · Vibe: doomscroll"));
  assert.ok(doomBundle.script.includes("classifyPowerWord"));
  assert.ok(doomBundle.script.includes("dm-kcap"));
  assert.ok(doomBundle.css.includes("ct-arcade_hud"));
  assert.ok(doomBundle.css.includes("ct-pop_zine"));
  assert.ok(doomBundle.css.includes("ct-sketch_doodle"));
  assert.ok(doomBundle.css.includes("ct-editorial_collage"));
});

await test("All 9 cohesive themes (5 precision + 4 casual worlds) & Style-Tone Congruence Lock work deterministically", () => {
  assert.equal(PRECISION_THEME_IDS.length, 5);
  assert.equal(CASUAL_THEME_IDS.length, 4);
  assert.equal(ALL_THEME_IDS.length, 9);
  assert.equal(normalizeThemeId("pop-zine"), "pop_zine_brutalist");
  assert.equal(normalizeThemeId("arcade"), "arcade_hud");
  assert.equal(normalizeThemeId("doodle"), "sketch_doodle");
  assert.equal(normalizeThemeId("collage"), "editorial_collage");
  assert.equal(normalizeThemeId("light-table"), "optical_light_table");

  for (const id of ALL_THEME_IDS) {
    const t = IMPULSE_THEMES[id];
    assert.ok(t.toneLock && t.toneLock.gaugeStyle && t.toneLock.sfxProfile && t.toneLock.captionTheme, `Missing toneLock on ${id}`);
    assert.equal(assertReferenceFree(t.spec, `theme_${id}`), true);
  }

  // Slang on optical_light_table MUST be flagged by auditor and cleaned by congruence enforcer
  const topic = { title: "KV-Cache", facts: ["80% wasted", "16-token blocks", "4x throughput"] };
  const mismatchedDraft = {
    recommendedThemeId: "optical_light_table",
    casualGaugeSpec: { label: "WASTE-O-METER", states: ["LOCKED IN", "SWEATING", "COOKED"] },
    scenes: [
      {
        narration: "Your 80 GB GPU is totally cooked because contiguous slabs waste 70% of memory.",
        mustShowExact: ["80 GB", "70% waste", "KV slab"],
        stampCallout: "COOKED",
      },
      {
        narration: "PagedAttention splits KV caches into 16-token blocks and unlocks 4x throughput on the exact same silicon.",
        mustShowExact: ["16-token blocks", "4x throughput", "PagedAttention"],
        stampCallout: "4x FASTER",
      },
    ],
  };
  const auditClash = auditScriptAntiSlop(mismatchedDraft, topic, { vibe: "punchy", themeId: "optical_light_table" });
  assert.equal(auditClash.passed, false, "Expected slang on optical_light_table to fail style-tone congruence");
  assert.ok(auditClash.stats.foundMismatchedSlang.includes("cooked"));
  assert.ok(auditClash.stats.foundMismatchedSlang.includes("waste-o-meter"));

  // Same draft on editorial_collage (journalistic, zero-slang) MUST also flag slang
  const auditCollage = auditScriptAntiSlop(mismatchedDraft, topic, { vibe: "punchy", themeId: "editorial_collage" });
  assert.equal(auditCollage.passed, false);

  // Enforce deterministic cleanup on precision theme
  const enforced = enforceThemeToneCongruence(JSON.parse(JSON.stringify(mismatchedDraft)), IMPULSE_THEMES.optical_light_table);
  assert.equal(enforced.casualGaugeSpec.style, "telemetry");
  assert.equal(enforced.casualGaugeSpec.label, "VRAM WASTE");
  assert.deepEqual(enforced.casualGaugeSpec.states, ["OPTIMAL", "ELEVATED", "CRITICAL"]);
  assert.notEqual(enforced.scenes[0].stampCallout, "COOKED");

  // On pop_zine_brutalist, casual sticker world locks style="sticker", dark=false
  const popEnforced = enforceThemeToneCongruence(
    { vibe: "punchy", casualGaugeSpec: { label: "VIBE CHECK", states: ["SOLID", "ROUGH", "WASTED"] }, scenes: [{ stampCallout: "80% WASTED" }] },
    IMPULSE_THEMES.pop_zine_brutalist
  );
  assert.equal(popEnforced.casualGaugeSpec.style, "sticker");
  assert.equal(popEnforced.casualGaugeSpec.dark, false);
  assert.equal(popEnforced.casualGaugeSpec.label, "VIBE CHECK");
});

await test("Multi-agent spec parser handles public defaults, Claude/Codex/Gemini/Anthropic/OpenAI/Ollama specs, and pricing", async () => {
  assert.equal(normalizeAgentSpec("opus-low"), "claude:opus:low");
  assert.equal(normalizeAgentSpec("claude:opus:low"), "claude:opus:low");
  assert.equal(normalizeAgentSpec("codex"), "codex:default:low");
  assert.deepEqual(parseAgentSpec("codex"), { spec: "codex:default:low", provider: "codex", model: "default", effort: "low" });
  assert.deepEqual(parseAgentSpec("codex:gpt-5.2-codex:low"), { spec: "codex:gpt-5.2-codex:low", provider: "codex", model: "gpt-5.2-codex", effort: "low" });
  assert.deepEqual(parseAgentSpec("codex::low"), { spec: "codex::low", provider: "codex", model: "", effort: "low" });
  assert.equal(normalizeAgentSpec("gemini"), "gemini:gemini-2.5-pro:low");
  assert.equal(normalizeAgentSpec("gemini-cli:gemini-2.5-pro"), "gemini-cli:gemini-2.5-pro");
  assert.equal(normalizeAgentSpec("sonnet"), "claude:sonnet:low");
  assert.equal(normalizeAgentSpec("anthropic"), "anthropic:claude-opus-4-6:low");
  assert.equal(normalizeAgentSpec("openai"), "openai:gpt-4.1");
  assert.equal(normalizeAgentSpec("gpt-4.1"), "openai:gpt-4.1");

  assert.equal(resolveModelPricing("claude:opus:low").label, "Claude Opus (CLI)");
  assert.equal(resolveModelPricing("codex:default:low").label, "Codex (CLI)");
  assert.equal(resolveModelPricing("codex:gpt-5.2-codex:low").label, "Codex GPT-5.2-Codex (CLI)");
  assert.equal(resolveModelPricing("openai:gpt-4.1").label, "OpenAI GPT-4.1 API");
  assert.equal(resolveModelPricing("openai:gpt-4.1-mini").label, "OpenAI GPT-4.1 Mini API");
  assert.equal(resolveModelPricing("anthropic:claude-opus-4-6").label, "Anthropic Claude Opus 4.6 API");
  assert.equal(resolveModelPricing("anthropic:claude-sonnet-4-5").label, "Anthropic Claude Sonnet 4.5 API");
  assert.equal(resolveModelPricing("gemini:gemini-2.5-pro").label, "Gemini 2.5 Pro API");
  assert.equal(resolveModelPricing("gemini:gemini-2.5-flash").label, "Gemini 2.5 Flash API");
  assert.equal(resolveModelPricing("ollama:gemma4:12b").billingMode, "local-free");

  const ollama = parseAgentSpec("ollama:gemma4:12b");
  assert.equal(ollama.provider, "ollama");
  assert.equal(ollama.model, "gemma4:12b");

  await assert.rejects(() => callImpulseModel("hello", "bogus-provider:foo"), /Unsupported Impulse provider/);

  const verFlag = execFileSync(process.execPath, [path.resolve("bin/impulse.mjs"), "--version"], { encoding: "utf8" }).trim();
  const verShort = execFileSync(process.execPath, [path.resolve("bin/impulse.mjs"), "-v"], { encoding: "utf8" }).trim();
  const pkgJson = JSON.parse(await fs.readFile(path.resolve("package.json"), "utf8"));
  assert.equal(verFlag, `impulse-video v${IMPULSE_VERSION}`);
  assert.equal(IMPULSE_VERSION, pkgJson.version, `IMPULSE_VERSION (${IMPULSE_VERSION}) must match package.json (${pkgJson.version})`);
  assert.equal(verShort, verFlag);
});

await test("Dual-Coding DOM coverage check catches missing metrics and passes verbatim/numeric matches", () => {
  const missing = checkMustShowCoverage(["97/100", "135 seconds", "0 letterboxing"], [
    "All three agents tied at 97/100 SHIP | Build takes 135 seconds",
  ]);
  assert.deepEqual(missing, ["0 letterboxing"]);

  const ok = checkMustShowCoverage(["97/100", "135 seconds"], [
    "Score 97/100 | 135 seconds total",
  ]);
  assert.deepEqual(ok, []);
});

await test("Player compiler produces 100% CSP-safe HTML with SFX toggle, assets, crossfades, ResizeObserver & escaped subtitles", () => {
  const opts = {
    mountId: "tst", title: "Test <1>", audioSrc: "/api/files/f1/content", posterDesktop: "./thumb_16x9.jpg", assets: { ui: "/api/files/f2/content" }, durationSec: 10,
    timelineScenes: [{ id: "s1", layout: "editorial-poster", shortLabel: "1 · Test", beatStarts: [0.2, 3.5, 7.0], s: 0, e: 10 }],
    mergedChunks: [{ scIdx: 0, s: 0, e: 2, dispEnd: 2.1, words: [["O(n < 100)", 0.1, 1.0]] }],
    wordMaps: [{}],
    sceneCodes: [`function mount_t_s1(root, api){ const st = api.createStage(root); return { update(S){ st.update(S.viewport); S.beat(0); } }; }`],
    fnNames: ["mount_t_s1"],
  };
  const bundle = compilePharosEmbedBundle(opts);
  const html = compileStandalonePlayerHtml(opts);
  assert.equal(/https?:\/\//.test(bundle.script), false);
  assert.equal(/https?:\/\//.test(html), false);
  assert.ok(bundle.markup.includes('data-imp-player="swiss"'));
  assert.ok(bundle.markup.includes('id="tst_cover"'));
  assert.ok(bundle.markup.includes('id="tst_optBtn"'));
  assert.ok(bundle.markup.includes('id="tst_drawer"'));
  assert.ok(bundle.markup.includes('data-tst-vp="auto"'));
  assert.ok(bundle.markup.includes('data-tst-vp="mobile"'));
  assert.ok(bundle.markup.includes('id="tst_rate"'));
  assert.ok(bundle.markup.includes('id="tst_sfxBtn"'));
  assert.ok(bundle.script.includes("__pharosImpulseSkinned"));
  assert.ok(bundle.script.includes("clock.seek(0)"));
  assert.ok(bundle.script.includes("createImpulseSfx"));
  assert.ok(bundle.script.includes("DATA.assets"));
  assert.ok(bundle.script.includes("clock.seek(sc.s + (sc.e - sc.s) * frac)"));
  assert.ok(bundle.script.includes("ResizeObserver"));
  assert.ok(bundle.script.includes("escHtml(w[0])"));
});

await test("motion-kit includes all hybrid primitives, Web Audio SFX, dash/transform preservation & PLL playbackRate", () => {
  for (const sym of [
    "createImpulseSfx",
    "createStage",
    "simCanvas",
    "mountMedia",
    "spotlight",
    "drawSankey",
    "drawCutawayStack",
    "renderCodeDiff",
    "fitText",
    "__impOrigDash",
    "__impBaseTf",
    "setRate",
    "audioEl.playbackRate",
  ]) {
    assert.ok(MOTION_KIT_BROWSER_SOURCE.includes(sym), `Missing symbol in MOTION_KIT_BROWSER_SOURCE: ${sym}`);
  }
});

await test("Cross-Domain Symbols (47 icons), 5 non-CS domain topics & transparent cutouts, Perf Telemetry ($0 local parity) & Batch Runner", async () => {
  assert.deepEqual(SYMBOL_DOMAINS, ["bio", "finance", "property", "craft", "music", "general"]);
  assert.ok(Object.keys(IMPULSE_SYMBOLS).length >= 42);
  assert.equal(/https?:\/\//.test(SYMBOLS_BROWSER_SOURCE), false);
  assert.ok(MOTION_KIT_BROWSER_SOURCE.includes("renderImpulseSymbol"));
  assert.ok(MOTION_KIT_BROWSER_SOURCE.includes("function cutout("));

  const domainsDir = path.resolve("examples/domains");
  const topicFiles = (await fs.readdir(domainsDir)).filter((f) => f.endsWith(".json")).sort();
  assert.ok(topicFiles.length >= 5, "Expected >=5 non-CS domain topic files");
  const cutoutTopics = new Set([
    "topic_bio_crispr.json",
    "topic_craft_knit_crochet.json",
    "topic_mba_accrual_cashflow.json",
    "topic_music_ai_transcription.json",
    "topic_realty_moveout_deposit.json",
  ]);
  for (const tf of topicFiles) {
    const spec = JSON.parse(await fs.readFile(path.join(domainsDir, tf), "utf8"));
    assert.ok(IMPULSE_THEMES[spec.preferredThemeId], `Invalid theme ${spec.preferredThemeId} in ${tf}`);
    if (cutoutTopics.has(tf) || spec.assets?.hero_cutout) {
      assert.ok(spec.assets?.hero_cutout, `Missing hero_cutout in ${tf}`);
      const cutoutAbs = path.resolve(domainsDir, spec.assets.hero_cutout);
      const pngBytes = await fs.readFile(cutoutAbs);
      assert.equal(pngBytes[25], 6, `Expected RGBA colorType=6 transparent PNG for ${tf}`);
    }
    const sug = suggestSymbolsForTopic(spec);
    assert.ok(sug.symbols.length >= 6, `Expected >=6 suggested symbols for ${tf}`);
    const hook = extractThumbnailHook({ title: spec.title, topicSpec: spec });
    assert.ok(hook.headline && hook.kicker && hook.heroMetric, `Thumbnail hook incomplete for ${tf}`);
  }

  // Perf telemetry + $0 local parity
  const localPerf = createPerfTracker({ agentSpec: "ollama:gemma4:12b", ttsProvider: "local", sceneCount: 3 });
  localPerf.recordLlmCall({ stage: "stage1a_story", agentSpec: "ollama:gemma4:12b", promptChars: 4000, responseChars: 1200, sec: 6.2 });
  localPerf.recordTts({ chars: 600, provider: "local", cacheHit: false, sec: 1.5 });
  localPerf.markFirstPlayable(12.4);
  const localOut = localPerf.finalize(24.8);
  assert.equal(localOut.billingMode, "local-free");
  assert.equal(localOut.totalEstimatedCostUsd, 0);
  assert.equal(localOut.projected100VideosUsd, 0);
  assert.equal(localOut.timeToFirstPlayableSec, 12.4);

  // Batch runner concurrency speedup check + custom ttsFn forwarding check
  const seenTtsFns = [];
  const customBatchTts = async () => {};
  const batchRes = await buildImpulseBatch(
    [{ topicSpec: { id: "b1", title: "Bio" } }, { topicSpec: { id: "b2", title: "MBA" } }, { topicSpec: { id: "b3", title: "Music" } }],
    {
      concurrency: 3,
      shareChromePool: false,
      ttsFn: customBatchTts,
      buildFn: async (spec, buildOpts) => {
        seenTtsFns.push(buildOpts.ttsFn);
        await new Promise((r) => setTimeout(r, 90));
        return {
          id: spec.id, title: spec.title, totalWallSec: 0.09, durationSec: 30,
          verification: { passed: true, desktopIssues: 0, tabletIssues: 0, mobileIssues: 0 },
          performance: { totalWallSec: 0.09, timeToFirstPlayableSec: 0.04, totalEstimatedCostUsd: 0.01, apiEquivalentCostUsd: 0.05, totalInputTokens: 1000, totalOutputTokens: 400, ttsCalls: 3, ttsCacheHits: 1 },
          outputs: {},
        };
      },
    }
  );
  assert.equal(batchRes.summary.succeeded, 3);
  assert.equal(seenTtsFns.length, 3);
  assert.ok(seenTtsFns.every((fn) => fn === customBatchTts), "buildImpulseBatch must forward custom ttsFn to every video build");
  assert.ok(batchRes.summary.speedupVsSerial >= 2.0, `Expected >=2x speedup, got ${batchRes.summary.speedupVsSerial}`);
});

await test("Persistent 3-viewport Hybrid Chrome QA catches SVG + HTML defects AND passes live non-boxed reference shots cleanly", async () => {
  assert.ok(detectChromeBinary(), "Expected local Chrome/Chromium binary to be detected");
  if (process.env.IMPULSE_CHROME_NO_SANDBOX !== "1" && process.env.CI !== "true") {
    assert.deepEqual(getChromeSandboxArgs(), [], "Chrome must run sandboxed by default unless IMPULSE_CHROME_NO_SANDBOX=1 or CI=true");
  }
  const qaDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-qa-test-"));
  const pool = await createChromeAuditPool();
  try {
    // 1. SVG defect detection (text-vs-shape, border crossing, Tablet 4:3, Dual-Coding coverage)
    const buggySvg = `function mount_bug(root, api) {
      const svg = api.el("svg", { viewBox: "0 0 960 540", style: "width:100%;height:100%;display:block" });
      root.appendChild(svg);
      const bg = api.mountBackdrop(svg, { fill: "#faf5e8" });
      const s0 = api.el("g");
      s0.appendChild(api.el("rect", { x: -120, y: -100, width: 240, height: 200, fill: "#fffdf8", stroke: "#1c1917", "stroke-width": 2 }));
      s0.appendChild(api.el("circle", { cx: 0, cy: 0, r: 8, fill: "#0f766e" }));
      s0.appendChild(api.el("text", { x: 0, y: 4, "text-anchor": "middle", "font-size": 16, fill: "#1c1917" }, "100%"));
      s0.appendChild(api.el("text", { x: 0, y: 102, "text-anchor": "middle", "font-size": 14, fill: "#dc2626" }, "0 letterboxing"));
      svg.appendChild(s0);
      return {
        update(S) {
          bg.update(S.viewport);
          api.placeSlot(s0, 0, "chambers", S.viewport, S.beat(0, 0.3));
        }
      };
    }`;
    const qaSvg = await pool.auditScene({
      fnName: "mount_bug",
      sceneCode: buggySvg,
      durationSec: 6,
      chunks: [],
      wordMap: {},
      beatStarts: [0.1, 2.0, 4.0],
      mustShowExact: ["100%", "99.9%"],
      qaDir,
      tag: "bug_svg",
    });
    assert.ok(qaSvg.domDesktop.textShapeCollisions.length >= 1, "Expected text-vs-shape collision on 100% + dot");
    assert.ok(qaSvg.domDesktop.borderCrossings.length >= 1, "Expected border crossing on 0 letterboxing");
    assert.equal(qaSvg.domTablet.viewport, "tablet", "Expected Tablet 4:3 viewport to be audited");
    assert.ok(qaSvg.domTablet.textCount >= 2, "Expected Tablet 4:3 text count to be measured");
    assert.deepEqual(qaSvg.missingFacts, ["99.9%"], "Expected Dual-Coding coverage gate to catch missing 99.9%");

    // 2. Hybrid HTML defect detection (catches 2 colliding .imp-html blocks + subtitle fence breach, reads HTML facts)
    const buggyHtml = `function mount_hbug(root, api) {
      const st = api.createStage(root, { fill: "#faf8f5" });
      const a = api.h("div", "position:absolute;left:40px;top:100px;font-size:24px;font-weight:800;", "Headline Alpha 42%");
      const b = api.h("div", "position:absolute;left:45px;top:106px;font-size:24px;font-weight:800;", "Colliding Block");
      const low = api.h("div", "position:absolute;left:40px;top:490px;font-size:18px;font-weight:700;", "Subtitle Fence Breach");
      st.htmlLayer.append(a, b, low);
      return { update(S) { st.update(S.viewport); S.beat(0); } };
    }`;
    const qaHtml = await pool.auditScene({
      fnName: "mount_hbug",
      sceneCode: buggyHtml,
      durationSec: 6,
      chunks: [],
      wordMap: {},
      beatStarts: [0.1, 2.0, 4.0],
      layoutId: "editorial-poster",
      mustShowExact: ["42%", "99.1%"],
      qaDir,
      tag: "bug_html",
    });
    assert.ok(qaHtml.domDesktop.collisions.length >= 1, "Expected hybrid HTML text collision to be detected");
    assert.ok(qaHtml.domDesktop.subZoneHits.length >= 1, "Expected hybrid HTML subtitle-zone breach to be detected");
    assert.deepEqual(qaHtml.missingFacts, ["99.1%"], "Expected hybrid HTML text to satisfy 42% and catch missing 99.1%");

    // 3. Clean non-boxed reference shots render with ZERO issues across Desktop 16:9, Tablet 4:3, and Mobile 9:16!
    const cleanShots = [
      ["editorial-poster", "ref_editorialPoster"],
      ["sankey-flow", "ref_sankeyFlow"],
      ["depth-cutaway", "ref_depthCutaway"],
      ["incident-diff", "ref_incidentDiff"],
      ["canvas-sim", "ref_canvasSim"],
      ["clause-redline", "ref_clauseRedline"],
    ];
    for (const [layId, fn] of cleanShots) {
      const raw = LAYOUT_REFERENCE_SHOTS[layId];
      const code = raw.slice(raw.indexOf(`function ${fn}`));
      const res = await pool.auditScene({
        fnName: fn,
        sceneCode: code,
        durationSec: 9,
        chunks: [],
        wordMap: {},
        beatStarts: [0.2, 3.2, 6.2],
        layoutId: layId,
        qaDir,
        tag: `clean_${layId.replace("-", "_")}`,
      });
      assert.equal(res.err, null, `${layId} had runtime error: ${res.err}`);
      assert.equal(countDomIssues(res.domDesktop), 0, `${layId} Desktop issues: ${JSON.stringify(res.domDesktop)}`);
      assert.equal(countDomIssues(res.domTablet), 0, `${layId} Tablet issues: ${JSON.stringify(res.domTablet)}`);
      assert.equal(countDomIssues(res.domMobile), 0, `${layId} Mobile issues: ${JSON.stringify(res.domMobile)}`);
      assert.ok(res.visualScore >= 24, `${layId} visualScore too low: ${res.visualScore}`);
    }
    // 4. Live 3-viewport Chrome QA across ALL 4 cohesive casual worlds (sticker, arcade_hp, doodle, audit_scale)!
    const worldSpecs = [
      { id: "pop_zine_brutalist", fill: "#fef7d6", ink: "#141413", pattern: "zine_frame", style: "sticker", dark: false, label: "VIBE CHECK", states: ["SOLID", "ROUGH", "WASTED"], stamp: "80% WASTED", color: "#fb5a6a" },
      { id: "arcade_hud", fill: "#0b1120", ink: "#f8fafc", pattern: "crt_grid", style: "arcade_hp", dark: true, label: "COMPUTE HP", states: ["COMBO 4x", "DEBUFF", "HP LOW"], stamp: "-70% DEBUFF", color: "#38bdf8" },
      { id: "sketch_doodle", fill: "#f8f9fb", ink: "#1e293b", pattern: "ruled", style: "doodle", dark: false, label: "GPU STRESS", states: ["FIXED!", "TANGLED", "HIGH"], stamp: "EMPTY AIR!", color: "#e11d48" },
      { id: "editorial_collage", fill: "#f4eee2", ink: "#1c1917", pattern: "newsprint_rules", style: "audit_scale", dark: false, label: "WASTE AUDIT", states: ["< 4% CLEAN", "ELEVATED", "60-80%"], stamp: "FIELD BRIEF", color: "#b91c1c" },
    ];
    for (const ws of worldSpecs) {
      const fnName = `mount_world_${ws.style}`;
      const worldScene = `function ${fnName}(root, api) {
        const st = api.createStage(root, { fill: "${ws.fill}", color: "${ws.ink}" });
        const bg = api.mountBackdrop(st.svg, { fill: "${ws.fill}", pattern: "${ws.pattern}" });
        const fg = api.el("g");
        st.svg.appendChild(fg);
        return {
          update(S) {
            const vp = st.update(S.viewport);
            bg.update(vp.id);
            const mob = vp.id === "mobile";
            const b0 = S.beat(0, 0.5), b1 = S.beat(1, 0.6), b2 = S.beat(2, 0.6);
            fg.innerHTML = "";
            const gx = mob ? 24 : vp.id === "tablet" ? 516 : 696;
            const gw = mob ? 492 : vp.id === "tablet" ? 228 : 240;
            api.casualGauge(fg, { x: gx, y: 20, w: gw, h: 52, label: "${ws.label}", value01: api.lerp(0.92, 0.12, b2), states: ${JSON.stringify(ws.states)}, valueText: b2 > 0.5 ? "<4%" : "80%", style: "${ws.style}", dark: ${ws.dark} });
            const tx = mob ? 24 : 36, ty = mob ? 116 : 56;
            const titleEl = api.el("text", { x: tx, y: ty, "font-size": mob ? 28 : 26, "font-weight": 900, fill: "${ws.ink}" }, "80 GB H100 VRAM Audit");
            fg.appendChild(titleEl);
            api.fitText(titleEl, mob ? 490 : 450, 16);
            api.stampSlam(fg, { text: "${ws.stamp}", x: mob ? 270 : 480, y: mob ? 420 : 270, color: "${ws.color}", rot: -5, u: b1, fontSize: 18, style: "${ws.style}", dark: ${ws.dark} });
          }
        };
      }`;
      const qaW = await pool.auditScene({
        fnName,
        sceneCode: worldScene,
        durationSec: 8,
        chunks: [],
        wordMap: {},
        beatStarts: [0.2, 2.8, 5.4],
        layoutId: "editorial-poster",
        mustShowExact: [ws.label, ws.stamp, "80 GB"],
        qaDir,
        tag: `clean_world_${ws.style}`,
      });
      assert.equal(qaW.err, null, `${ws.id} runtime error: ${qaW.err}`);
      assert.equal(countDomIssues(qaW.domDesktop), 0, `${ws.id} Desktop issues: ${JSON.stringify(qaW.domDesktop)}`);
      assert.equal(countDomIssues(qaW.domTablet), 0, `${ws.id} Tablet issues: ${JSON.stringify(qaW.domTablet)}`);
      assert.equal(countDomIssues(qaW.domMobile), 0, `${ws.id} Mobile issues: ${JSON.stringify(qaW.domMobile)}`);
      assert.deepEqual(qaW.missingFacts, [], `${ws.id} missing facts: ${JSON.stringify(qaW.missingFacts)}`);
    }

    // 5. Live Chrome QA on api.symbol() + api.cutout() (transparent PNG) + </script> chunk escaping + Auto Cover Thumbnails (16:9 & 9:16)!
    const bioCutoutUrl = pathToFileURL(path.resolve("examples/domains/cutouts/crispr_cas9_complex.png")).href;
    const bioCutoutScene = `function mount_bio_cutout(root, api) {
      const st = api.createStage(root, { fill: "#f5edd9", color: "#1f2937" });
      const bg = api.mountBackdrop(st.svg, { fill: "#f5edd9", frameStroke: "rgba(31,41,55,0.22)" });
      const fg = api.el("g");
      st.svg.appendChild(fg);
      return {
        update(S) {
          const vp = st.update(S.viewport);
          bg.update(vp.id);
          const mob = vp.id === "mobile";
          const b0 = S.beat(0, 0.5), b1 = S.beat(1, 0.6), b2 = S.beat(2, 0.6);
          fg.innerHTML = "";
          api.symbol(fg, "dna_helix", { x: mob ? 56 : 64, y: 58, size: 38, color: "#1f2937", accent: "#2b6f78", badgeBg: "#fffdf7", badgeBorder: "#2b6f78" });
          api.symbol(fg, "enzyme_scissors", { x: mob ? 484 : vp.w - 64, y: 58, size: 34, color: "#1f2937", accent: "#d65a47", badgeBg: "#fffdf7", badgeBorder: "#d65a47" });
          const title = api.el("text", { x: mob ? 104 : 108, y: 66, "font-size": mob ? 22 : 24, "font-weight": 900, fill: "#1f2937" }, "CRISPR-Cas9: 5'-NGG-3' PAM Lock");
          fg.appendChild(title);
          api.fitText(title, mob ? 336 : vp.w - 220, 14);
          const tab = vp.id === "tablet";
          api.cutout(st, "hero_cutout", {
            x: mob ? 40 : 48, y: mob ? 140 : 104, w: mob ? 460 : tab ? 400 : 520, h: mob ? 345 : 330,
            u: b0, clock: S.clock, floatPx: 4, shadow: true,
          });
          const noteX = mob ? 40 : tab ? 470 : 600;
          const note = api.el("text", { x: noteX, y: mob ? 560 : 210, "font-size": 18, "font-weight": 800, fill: "#2b6f78" }, "20-nt sgRNA -> 3 bp cut");
          fg.appendChild(note);
          api.fitText(note, vp.w - noteX - 24, 12);
        }
      };
    }`;
    const qaBio = await pool.auditScene({
      fnName: "mount_bio_cutout",
      sceneCode: bioCutoutScene,
      durationSec: 6,
      chunks: [{ sc: 0, sent: 0, s: 0.1, e: 1.5, dispEnd: 1.6, words: [["</script><safe>", 0.1, 1.5]] }],
      wordMap: { "</script>": 0.1 },
      beatStarts: [0.2, 2.0, 4.0],
      layoutId: "editorial-poster",
      mustShowExact: ["CRISPR-Cas9", "20-nt sgRNA"],
      assets: { hero_cutout: bioCutoutUrl },
      qaDir,
      tag: "clean_bio_cutout",
    });
    assert.equal(qaBio.err, null, `bio cutout error: ${qaBio.err}`);
    assert.equal(qaBio.brokenImages, 0, "Expected transparent PNG cutout to load cleanly");
    assert.equal(countDomIssues(qaBio.domDesktop), 0, `bio Desktop issues: ${JSON.stringify(qaBio.domDesktop)}`);
    assert.equal(countDomIssues(qaBio.domTablet), 0, `bio Tablet issues: ${JSON.stringify(qaBio.domTablet)}`);
    assert.equal(countDomIssues(qaBio.domMobile), 0, `bio Mobile issues: ${JSON.stringify(qaBio.domMobile)}`);

    const thumbs = await generateImpulseThumbnails({
      outDir: qaDir,
      title: "How CRISPR-Cas9 Finds 1 Exact Target in 3 Billion DNA Base Pairs",
      theme: IMPULSE_THEMES.architectural_cutaway,
      topicSpec: { domain: "Molecular Biology", facts: ["3.1 billion base pairs", "20-nt sgRNA", "3 bp upstream"] },
      heroFrameDesktop: qaBio.heroImg,
      heroFrameMobile: qaBio.mobileHeroImg,
      cutoutPath: path.resolve("examples/domains/cutouts/crispr_cas9_complex.png"),
    });
    const st16 = await fs.stat(thumbs.thumbnail16x9Path);
    const st9 = await fs.stat(thumbs.thumbnail9x16Path);
    assert.ok(st16.size > 15000 && st9.size > 15000, "Expected non-empty 16:9 & 9:16 cover thumbnails");

    // 6. Live 3-viewport Chrome QA on api.photoCard() using the bundled CC0 photograph (realty_wall_damage.jpg) in both cards!
    const sampleCc0PhotoUrl = pathToFileURL(path.resolve("examples/domains/photos/realty_wall_damage.jpg")).href;
    const photoCardScene = `function mount_photo_cards(root, api) {
      const st = api.createStage(root, { fill: "#fef7d6", color: "#141413" });
      const bg = api.mountBackdrop(st.svg, { fill: "#fef7d6", frameStroke: "#141413", pattern: "zine_frame" });
      const fg = api.el("g");
      st.svg.appendChild(fg);
      return {
        update(S) {
          const vp = st.update(S.viewport);
          bg.update(vp.id);
          const mob = vp.id === "mobile";
          const tab = vp.id === "tablet";
          const b0 = S.beat(0, 0.5), b1 = S.beat(1, 0.55), b2 = S.beat(2, 0.55);
          fg.innerHTML = "";
          const pad = mob ? 24 : tab ? 28 : 36;
          const tY = mob ? 112 : 52;
          const title = api.el("text", { x: pad, y: tY, "font-size": mob ? 22 : 24, "font-weight": 900, fill: "#141413" }, "Wear & Tear ($0) vs Damage");
          fg.appendChild(title);
          api.fitText(title, mob ? 492 : vp.w - 300, 14);
          api.casualGauge(fg, {
            x: mob ? 24 : vp.w - 256, y: mob ? 20 : 18, w: mob ? 492 : 232, h: 52,
            label: "DEPOSIT SAFE", value01: api.lerp(0.85, 0.2, b2), states: ["FULL REFUND", "CHECK RECEIPT", "DISPUTE"],
            style: "sticker", dark: false, clock: S.clock,
          });
          if (mob) {
            api.photoCard(st, "photo_clean", {
              id: "clean", x: 24, y: 146, w: 492, h: 320, u: b0, clock: S.clock,
              badge: "$0 WEAR & TEAR", badgeColor: "#0f766e",
              caption: "Broom-clean empty walkthrough", subcaption: "Timestamped move-out proof",
              style: "sticker", dark: false,
            });
            api.photoCard(st, "photo_dmg", {
              id: "dmg", x: 24, y: 492, w: 492, h: 320, u: b1, clock: S.clock,
              badge: "CHARGEABLE DAMAGE", badgeColor: "#e11d48",
              caption: "Peeling sheetrock / wall repair", subcaption: "Prorated by useful life",
              style: "sticker", dark: false,
            });
          } else {
            const cw = Math.round((vp.w - pad * 2 - 24) / 2);
            const ch = tab ? 360 : 326;
            api.photoCard(st, "photo_clean", {
              id: "clean", x: pad, y: 92, w: cw, h: ch, u: b0, clock: S.clock,
              badge: "$0 WEAR & TEAR", badgeColor: "#0f766e",
              caption: "Broom-clean empty walkthrough", subcaption: "Timestamped move-out proof",
              style: "sticker", dark: false,
            });
            api.photoCard(st, "photo_dmg", {
              id: "dmg", x: pad + cw + 24, y: 92, w: cw, h: ch, u: b1, clock: S.clock,
              badge: "CHARGEABLE DAMAGE", badgeColor: "#e11d48",
              caption: "Peeling sheetrock / wall repair", subcaption: "Prorated by useful life",
              style: "sticker", dark: false,
            });
          }
        }
      };
    }`;
    const qaPhoto = await pool.auditScene({
      fnName: "mount_photo_cards",
      sceneCode: photoCardScene,
      durationSec: 6,
      chunks: [],
      wordMap: {},
      beatStarts: [0.2, 2.0, 4.0],
      layoutId: "editorial-poster",
      mustShowExact: ["$0 WEAR & TEAR", "CHARGEABLE DAMAGE", "Broom-clean"],
      assets: { photo_clean: sampleCc0PhotoUrl, photo_dmg: sampleCc0PhotoUrl },
      qaDir,
      tag: "clean_photo_cards",
    });
    assert.equal(qaPhoto.err, null, `photoCard error: ${qaPhoto.err}`);
    assert.equal(qaPhoto.brokenImages, 0, "Expected real photoCard images to load cleanly");
    assert.equal(countDomIssues(qaPhoto.domDesktop), 0, `photoCard Desktop issues: ${JSON.stringify(qaPhoto.domDesktop)}`);
    assert.equal(countDomIssues(qaPhoto.domTablet), 0, `photoCard Tablet issues: ${JSON.stringify(qaPhoto.domTablet)}`);
    assert.equal(countDomIssues(qaPhoto.domMobile), 0, `photoCard Mobile issues: ${JSON.stringify(qaPhoto.domMobile)}`);
    assert.deepEqual(qaPhoto.missingFacts, [], `photoCard missing facts: ${JSON.stringify(qaPhoto.missingFacts)}`);
  } finally {
    await pool.close();
    await fs.rm(qaDir, { recursive: true, force: true }).catch(() => {});
  }
});

await test("Direct Report Ingestion parses Markdown, HTML (with inline base64 image & KPIs), and PDF cleanly", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-ingest-test-"));
  try {
    // 1. Markdown (README.md)
    const mdSpec = await ingestReportToTopicSpec(path.resolve("README.md"), { maxFacts: 6 });
    assert.ok(mdSpec.id && mdSpec.title, "Expected id and title from README.md");
    assert.ok(mdSpec.facts.length >= 5, `Expected >=5 facts from README.md, got ${mdSpec.facts.length}`);
    assert.ok(ALL_THEME_IDS.includes(mdSpec.preferredThemeId), `Invalid preferredThemeId: ${mdSpec.preferredThemeId}`);

    // 2. HTML report with KPIs, table & inline base64 PNG image
    const tinyPngB64 = (await fs.readFile(path.resolve("examples/domains/cutouts/lease_keys_blueprint.png"))).toString("base64");
    const htmlPath = path.join(tmpDir, "brief.html");
    await fs.writeFile(
      htmlPath,
      `<!doctype html><html><head><title>Deposit Brief</title><style>.x{color:red}</style></head><body><main class="page pharos-editorial">
        <h1>Security Deposit Proration &amp; Move-Out Audit</h1>
        <p class="lead">Renters save $600 to $1,400 by separating $0 wear and tear from prorated damage.</p>
        <div class="kpis"><div class="kpi"><div class="val">20%</div><div class="lab">Max charge on a 4-year-old 5-year carpet</div></div><div class="kpi"><div class="val">14&ndash;30d</div><div class="lab">Statutory return window with 2x&ndash;3x penalties</div></div></div>
        <section data-section="Evidence"><h2>Real Evidence</h2><p>Timestamped walkthrough photos reduce contested security deposit deductions by over 80%.</p>
        <figure><img src="data:image/png;base64,${tinyPngB64}" alt="Move-out lease keys blueprint" /></figure></section>
        <table><thead><tr><th>Item</th><th>Rule</th></tr></thead><tbody><tr><td>4-yr carpet</td><td>20% max prorated charge ($300 of $1,500)</td></tr><tr><td>Nail pinholes</td><td>$0 normal wear and tear</td></tr></tbody></table>
      </main><script>console.log("ignored script noise 999");</script></body></html>`,
      "utf8"
    );
    const htmlAssetsDir = path.join(tmpDir, "extracted");
    const htmlSpec = await ingestReportToTopicSpec(htmlPath, { assetsOutDir: htmlAssetsDir, maxFacts: 6 });
    assert.ok(htmlSpec.title.includes("Security Deposit"), `Unexpected HTML title: ${htmlSpec.title}`);
    assert.ok(htmlSpec.facts.length >= 4, `Expected >=4 facts from HTML, got ${htmlSpec.facts.length}`);
    assert.ok(!htmlSpec.facts.join(" ").includes("ignored script noise"), "Script contents must be stripped");
    const assetKeys = Object.keys(htmlSpec.assets || {});
    assert.ok(assetKeys.length >= 1, "Expected inline base64 PNG image to be extracted into assets");
    const stImg = await fs.stat(htmlSpec.assets[assetKeys[0]]);
    assert.ok(stImg.size > 1000, "Extracted base64 image should be non-empty");

    // 3. Pure helpers sanity
    const mdParsed = parseMarkdownReport("# Test Heading\n\n- Metric A: 42% faster\n- Metric B: $0.01/run\n", tmpDir);
    assert.equal(mdParsed.title, "Test Heading");
    const htmlParsed = parseHtmlReport("<h1>Alpha &amp; Beta</h1><p>Saves 50% time.</p>", tmpDir);
    assert.equal(htmlParsed.title, "Alpha & Beta");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
});

await test("Zero-Dependency PPTX/PDF Deck Export & Deterministic Chrome-to-FFmpeg MP4/GIF Export", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-export-test-"));
  try {
    // 0. Pure ZIP writer sanity check
    const zipBuf = buildMinimalZip([
      { name: "hello.txt", data: "Impulse Apache-2.0 zero-dep ZIP!" },
      { name: "media/sample.jpg", data: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46]), store: true },
    ]);
    assert.equal(zipBuf.readUInt32LE(0), 0x04034b50, "ZIP must start with PK\\x03\\x04 header");
    const testZipPath = path.join(tmpDir, "unit.zip");
    await fs.writeFile(testZipPath, zipBuf);
    execFileSync("unzip", ["-t", testZipPath], { stdio: "ignore" });

    // Build a tiny self-contained synthetic 1-scene buildDir (zero dependency on dist/)
    const buildDir = path.join(tmpDir, "build");
    const assetsDir = path.join(buildDir, "assets");
    await fs.mkdir(assetsDir, { recursive: true });
    await fs.copyFile(path.resolve("examples/domains/photos/realty_wall_damage.jpg"), path.join(assetsDir, "photo_room.jpg"));
    execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "1.2", "-c:a", "libmp3lame", "-b:a", "96k", path.join(buildDir, "narration.mp3")], { stdio: "ignore" });

    const sceneCode = `function mount_export_demo_s1(root, api) {
      const st = api.createStage(root, { fill: "#fef7d6", color: "#141413" });
      const bg = api.mountBackdrop(st.svg, { fill: "#fef7d6", frameStroke: "#141413", pattern: "zine_frame" });
      const fg = api.el("g");
      st.svg.appendChild(fg);
      return {
        update(S) {
          const vp = st.update(S.viewport);
          bg.update(vp.id);
          const mob = vp.id === "mobile";
          const b0 = S.beat(0, 0.4);
          fg.innerHTML = "";
          const t = api.el("text", { x: mob ? 24 : 36, y: mob ? 112 : 54, "font-size": mob ? 22 : 24, "font-weight": 900, fill: "#141413" }, "Impulse Export Proof");
          fg.appendChild(t);
          api.photoCard(st, "photo_room", {
            id: "demo_room", x: mob ? 24 : 36, y: mob ? 150 : 94, w: mob ? 492 : vp.w - 72, h: mob ? 380 : 320,
            u: b0, clock: S.clock, badge: "VERIFIED EXPORT", badgeColor: "#0f766e",
            caption: "CC0 sheetrock repair sample", style: "sticker", dark: false,
          });
        }
      };
    }`;

    const cache = {
      blueprint: { chosenTheme: IMPULSE_THEMES.pop_zine_brutalist, vibe: "punchy", hookStrategy: "Deterministic multi-format export proof." },
      scenesAudio: [{ durationSec: 1.2, chunks: [{ s: 0.05, e: 1.15, dispEnd: 1.18, words: [["Verified", 0.05, 0.55], ["export", 0.58, 1.15]] }] }],
      finalScenes: [{
        id: "s1", layout: "editorial-poster", fnName: "mount_export_demo_s1", shortLabel: "1 · Export Proof",
        narration: "Verified export across MP4, PowerPoint, and PDF.", mustShowExact: ["VERIFIED EXPORT"],
        beatStarts: [0.08], durationSec: 1.2, wordMap: { verified: 0.05, export: 0.58 }, code: sceneCode,
      }],
    };
    const manifest = {
      engine: "impulse-video", version: IMPULSE_VERSION, id: "v10_demo", title: "Impulse Export Proof",
      theme: "Neo-Brutalist Pop-Zine", themeId: "pop_zine_brutalist", vibe: "punchy",
      toneLock: IMPULSE_THEMES.pop_zine_brutalist.toneLock, durationSec: 1.2,
      assets: { photo_room: "./assets/photo_room.jpg" },
      scenes: [{ id: "s1", layout: "editorial-poster", shortLabel: "1 · Export Proof", durationSec: 1.2 }],
    };
    await fs.writeFile(path.join(buildDir, "scenes.cache.json"), JSON.stringify(cache, null, 2));
    await fs.writeFile(path.join(buildDir, "manifest.json"), JSON.stringify(manifest, null, 2));

    // 1. PowerPoint (.pptx) with omitted outPath (defaults to <buildDir>/exports/deck.pptx) + unzip -t & v1.0.0 metadata check
    const pptxRes = await exportImpulsePptx({ buildDir, mode: "scenes", includeNotes: true, includeCover: true });
    assert.equal(pptxRes.ok, true);
    assert.equal(pptxRes.outPath, path.join(buildDir, "exports", "deck.pptx"), "Expected omitted outPath to default to <buildDir>/exports/deck.pptx");
    assert.equal(pptxRes.slideCount, 2, "Expected cover + 1 scene slide");
    assert.ok(pptxRes.bytes > 15000, "Expected non-empty .pptx archive");
    execFileSync("unzip", ["-t", pptxRes.outPath], { stdio: "ignore" });
    const coreXml = execFileSync("unzip", ["-p", pptxRes.outPath, "docProps/core.xml"], { encoding: "utf8" });
    const appXml = execFileSync("unzip", ["-p", pptxRes.outPath, "docProps/app.xml"], { encoding: "utf8" });
    assert.ok(coreXml.includes(`Impulse v${IMPULSE_VERSION}`), `Expected core.xml to stamp Impulse v${IMPULSE_VERSION}`);
    assert.equal(coreXml.includes("1.6"), false, "core.xml must not stamp stale 1.6 version");
    assert.ok(appXml.includes(`Impulse v${IMPULSE_VERSION} Deck Exporter`), `Expected app.xml Application to stamp Impulse v${IMPULSE_VERSION}`);
    const [vMaj = "1", vMin = "0", vPat = "0"] = String(IMPULSE_VERSION).split(".");
    const expectedAppVer = `${vMaj}.${String(vMin).padStart(2, "0")}${String(vPat).padStart(2, "0")}`;
    assert.ok(appXml.includes(`<AppVersion>${expectedAppVer}</AppVersion>`), `Expected app.xml AppVersion ${expectedAppVer}, got: ${appXml}`);
    assert.equal(appXml.includes("1.6"), false, "app.xml must not stamp stale 1.6 version");

    // 2. Executive PDF (.pdf) with omitted outPath (defaults to <buildDir>/exports/deck.pdf)
    const pdfRes = await exportImpulsePdf({ buildDir, mode: "scenes", includeNotes: true, includeCover: true });
    assert.equal(pdfRes.ok, true);
    assert.equal(pdfRes.outPath, path.join(buildDir, "exports", "deck.pdf"), "Expected omitted outPath to default to <buildDir>/exports/deck.pdf");
    assert.equal(pdfRes.pageCount, 2);
    const pdfHead = (await fs.readFile(pdfRes.outPath)).subarray(0, 5).toString("utf8");
    assert.equal(pdfHead, "%PDF-", "Expected valid PDF header");

    // 3. Deterministic Full HD 1080p Chrome-to-FFmpeg MP4 (viewport: "all" -> 1920x1080 + 1080x1920) + ffprobe check
    assert.equal(VIDEO_EXPORT_PRESETS.desktop.width, 1920);
    assert.equal(VIDEO_EXPORT_PRESETS.mobile.height, 1920);
    const mp4Out = path.join(tmpDir, "video.mp4");
    const mp4Res = await exportImpulseVideo({ buildDir, outPath: mp4Out, format: "mp4", viewport: "all", resolution: "1080p", fps: 10, workers: 1, maxDurationSec: 0.6 });
    assert.equal(mp4Res.ok, true);
    assert.equal(mp4Res.includeSfx, true, "MP4 export should enable procedural SFX mixing by default");
    assert.ok(mp4Res.sfxCueCount >= 1, `Expected deterministic SFX cues in MP4 export, got ${mp4Res.sfxCueCount}`);
    assert.equal(mp4Res.outputs.length, 2, "Expected both 16:9 and 9:16 1080p MP4 outputs");
    for (const [idx, expected] of [[0, [1920, 1080]], [1, [1080, 1920]]]) {
      const o = mp4Res.outputs[idx];
      assert.equal(o.brokenImages, 0, `Expected 0 brokenImages on ${o.viewport}`);
      const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", o.outPath], { encoding: "utf8" }));
      const vStream = probe.streams.find((s) => s.codec_type === "video");
      const aStream = probe.streams.find((s) => s.codec_type === "audio");
      assert.equal(vStream.codec_name, "h264");
      assert.equal(vStream.width, expected[0]);
      assert.equal(vStream.height, expected[1]);
      assert.ok(aStream && aStream.codec_name === "aac", "Expected muxed AAC audio track");
    }

    // 4. Browser Slide Deck (Canva / Google Slides 60fps HTML5 presentation)
    const slidesOut = path.join(tmpDir, "slides.html");
    const slidesRes = await exportImpulseSlides({ buildDir, outPath: slidesOut, embedAssets: true, includeCover: true });
    assert.equal(slidesRes.ok, true);
    assert.equal(slidesRes.slideCount, 2, "Expected cover + 1 interactive slide");
    const slidesHtml = await fs.readFile(slidesOut, "utf8");
    const styleBody = slidesHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1] || "";
    const scriptBody = slidesHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1] || "";
    assert.ok(!/https?:\/\//.test(scriptBody), "slides.html script must stay 100% CSP-safe with zero literal http(s)://");
    assert.ok(slidesHtml.includes("__impulseDeck_"), "Expected deterministic browser deck controller");
    assert.ok(scriptBody.includes('mode: "beat"'), "Expected manual motion stepping (mode: beat) as default");
    assert.ok(slidesHtml.includes("<svg ") && !slidesHtml.includes("[B]") && !slidesHtml.includes("[G]"), "Expected crisp SVG icon chrome with zero keycap badge clutter");
    assert.ok(!/border-left:\s*[3-9]px/i.test(styleBody), "slides.html CSS must avoid thick border-left callout slop");
    assert.ok(!/border-radius:\s*(?:[4-9]|\d{2,})px/i.test(styleBody), "slides.html CSS must keep Swiss <=3px radii");
    assert.ok(!/text-transform:\s*uppercase/i.test(styleBody), "slides.html CSS must avoid uppercase pill chrome");
    assert.ok(!/transition:\s*all\b/i.test(styleBody), "slides.html CSS must avoid transition: all");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
});

// 21. v1.1 Cognitive Intake Overhaul: Concept Triage, Calm Clause Captions, 6-Key Film Critic & Live Chrome Focus Dimming
await test("v1.1 Cognitive Intake Overhaul enforces concept triage, calm captions, focusLayer dimming & overload detection", async () => {
  assert.equal(normalizeIntakeBudget("strict"), "strict");
  assert.equal(normalizeIntakeBudget("off"), "off");
  assert.equal(normalizeIntakeBudget("unknown"), "balanced");
  assert.equal(INTAKE_BUDGETS.balanced.maxActiveWords, 28);
  assert.equal(INTAKE_BUDGETS.strict.maxActiveWords, 20);
  assert.equal(INTAKE_BUDGETS.off, null);
  // validateImpulseSceneJs must accept clean scenes synchronized exclusively via api.focusLayer()
  validateImpulseSceneJs(
    `function mount_fl_only(root, api){ const st = api.createStage(root); const g = api.el("g"); st.svg.appendChild(g); return { update(S){ api.focusLayer(g, S, 0); } }; }`,
    "mount_fl_only"
  );

  // Concept triage audit catches fact-stuffed scripts under strict/balanced and relaxes under off
  const bloatedPlan = {
    narrativeArcId: "paradox_reveal",
    scenes: [
      {
        id: "s1",
        narration: "Forty-two megawatts drop into twelve racks while seven cooling loops push ninety-nine percent efficiency through dual manifolds.",
        mustShowExact: ["42 MW", "12 racks", "7 loops", "99%", "2 manifolds"],
        visualDetails: ["Rack cutaway", "Manifold valve"],
      },
      {
        id: "s2",
        narration: "Sixteen sensors log thirty-two readings every four seconds across eight redundant optical paths.",
        mustShowExact: ["16 sensors", "32/s", "4s", "8 paths"],
        visualDetails: ["Optical path trace", "Sensor bus"],
      },
      {
        id: "s3",
        narration: "Cut latency from eighty milliseconds to twelve milliseconds by stripping six middle layers.",
        mustShowExact: ["80 ms", "12 ms", "6 layers", "6.6x"],
        visualDetails: ["Latency bar diff", "Stripped stack"],
      },
    ],
  };
  const strictAudit = auditScriptAntiSlop(bloatedPlan, { title: "Data Center Cooling", facts: ["42 MW", "12 ms"] }, { vibe: "editorial", intakeBudget: "strict" });
  const offAudit = auditScriptAntiSlop(bloatedPlan, { title: "Data Center Cooling", facts: ["42 MW", "12 ms"] }, { vibe: "editorial", intakeBudget: "off" });
  assert.equal(strictAudit.stats.intakeBudget, "strict");
  assert.equal(strictAudit.stats.maxSceneMustShow, 5);
  assert.ok(strictAudit.issues.some((x) => /mustShowExact|triage|anchors/i.test(x)), `Expected strict triage issue, got: ${JSON.stringify(strictAudit.issues)}`);
  assert.ok(offAudit.issues.length < strictAudit.issues.length, "intakeBudget=off should disable concept triage cap issues");

  // Calm natural-clause subtitle chunking (maxWords=8, safe orphan merge, acoustic silence hard-break, 0 leaks)
  const timedWords = [
    { word: "Waves", start: 0.05, end: 0.35 },
    { word: "cancel", start: 0.38, end: 0.72 },
    { word: "wrong", start: 0.75, end: 1.02 },
    { word: "answers", start: 1.05, end: 1.42 },
    { word: "before", start: 1.45, end: 1.78 },
    { word: "you", start: 1.80, end: 1.98 },
    { word: "measure", start: 2.00, end: 2.40 },
    { word: "them.", start: 2.42, end: 2.75 },
    // 0.45s acoustic silence (>= 0.24s) MUST force a clean chunk break
    { word: "Only", start: 3.20, end: 3.52 },
    { word: "coherent", start: 3.55, end: 4.02 },
    { word: "peaks", start: 4.05, end: 4.40 },
    { word: "survive.", start: 4.43, end: 4.88 },
  ];
  const calmChunks = splitSceneIntoPhraseChunks(timedWords);
  assert.equal(calmChunks.length, 2, `Expected 2 calm clause chunks separated by acoustic silence, got ${calmChunks.length}`);
  assert.equal(calmChunks[0].words.length, 8, "First clause should hold 8 words cleanly without splintering");
  assert.equal(calmChunks[1].words.length, 4, "Second clause should stay after the silence gap");
  const pauseAudit = auditSubtitlePauseGaps(calmChunks);
  assert.equal(pauseAudit.leakCount, 0, "Calm phrase chunker must produce zero acoustic silence leaks");

  // Film Critic v1.1 6-key intakeClarity + legacy 5-key backward compatibility
  const legacyCritic = parseFilmCriticJson(JSON.stringify({
    scores: { hookAndHierarchy: 8, detailDepth: 8, antiSlopCraft: 9, showDontTell: 8, mobileNativeCraft: 8 },
    pass: true, aiSlopFlags: [], detailGaps: [], revisionNotes: "",
  }));
  assert.equal(legacyCritic.pass, true);
  assert.equal(legacyCritic.scores.intakeClarity, undefined);
  assert.equal(legacyCritic.avgScore, 8.2);

  const v11Critic = parseFilmCriticJson(JSON.stringify({
    scores: { hookAndHierarchy: 8, detailDepth: 8, antiSlopCraft: 9, showDontTell: 8, mobileNativeCraft: 8, intakeClarity: 5 },
    cognitiveOverload: true,
    overloadedRegions: ["center diagram"],
    pass: true, aiSlopFlags: [], detailGaps: [], revisionNotes: "Dim earlier beats.",
  }));
  assert.equal(v11Critic.scores.intakeClarity, 5);
  assert.equal(v11Critic.cognitiveOverload, true);
  assert.equal(v11Critic.pass, false, "cognitiveOverload=true or intakeClarity < 7 must fail-closed");

  // Live Headless Chrome QA check: api.focusLayer dimming keeps active words clean vs crowded overload flag
  if (detectChromeBinary()) {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-v11-intake-"));
    const pool = await createChromeAuditPool();
    try {
      const focusCode = `function mount_v11_focus(root, api) {
        const st = api.createStage(root, { bg: "#faf8f4" });
        const svg = st.svg;
        const g0 = api.el("g", { id: "v11_b0" }); svg.appendChild(g0);
        const g1 = api.el("g", { id: "v11_b1" }); svg.appendChild(g1);
        const r0 = api.el("rect", { x: 80, y: 120, width: 340, height: 150, rx: 3, fill: "#ffffff", stroke: "#0f766e" });
        const t0 = api.el("text", { x: 110, y: 200, "font-size": 24, fill: "#111827" }); t0.textContent = "Beat One Core Model";
        g0.appendChild(r0); g0.appendChild(t0);
        const r1 = api.el("rect", { x: 480, y: 120, width: 380, height: 150, rx: 3, fill: "#ffffff", stroke: "#d97706" });
        const t1 = api.el("text", { x: 510, y: 200, "font-size": 24, fill: "#111827" }); t1.textContent = "Beat Two Proof Result";
        g1.appendChild(r1); g1.appendChild(t1);
        return {
          update(S) {
            api.focusLayer(g0, S, 0, { dimOpacity: 0.20 });
            api.focusLayer(g1, S, 1, { dimOpacity: 0.20 });
          },
        };
      }`;
      const focusQa = await pool.auditScene({
        fnName: "mount_v11_focus", sceneCode: focusCode, durationSec: 8, chunks: [], wordMap: {},
        beatStarts: [0.2, 4.0], layoutId: "editorial-poster", mustShowExact: ["Beat Two Proof Result"],
        qaDir: tmpDir, tag: "focus_clean", intakeBudget: "strict",
      });
      assert.equal(focusQa.err, null);
      assert.ok(focusQa.maxActiveWords <= 8, `Expected focusLayer to dim Beat 0 below 0.45 so active words stay <= 8, got ${focusQa.maxActiveWords}`);
      assert.equal(focusQa.cognitiveOverload, false, "Clean focusLayer scene must pass strict cognitive load gate");

      const crowdedCode = `function mount_v11_crowd(root, api) {
        const st = api.createStage(root, { bg: "#faf8f4" });
        const svg = st.svg;
        for (let row = 0; row < 12; row++) {
          const t = api.el("text", { x: 60, y: 50 + row * 32, "font-size": 14, fill: "#111827" });
          t.textContent = "Line " + row + " dense wall of text words";
          svg.appendChild(t);
        }
        return { update() {} };
      }`;
      const crowdBalanced = await pool.auditScene({
        fnName: "mount_v11_crowd", sceneCode: crowdedCode, durationSec: 6, chunks: [], wordMap: {},
        beatStarts: [0.2], layoutId: "editorial-poster", qaDir: tmpDir, tag: "crowd_bal", intakeBudget: "balanced",
      });
      const crowdOff = await pool.auditScene({
        fnName: "mount_v11_crowd", sceneCode: crowdedCode, durationSec: 6, chunks: [], wordMap: {},
        beatStarts: [0.2], layoutId: "editorial-poster", qaDir: tmpDir, tag: "crowd_off", intakeBudget: "off",
      });
      assert.ok(crowdBalanced.maxActiveWords >= 60, `Expected crowded scene active words >= 60, got ${crowdBalanced.maxActiveWords}`);
      assert.equal(crowdBalanced.cognitiveOverload, true, "Crowded scene must trigger cognitiveOverload under balanced");
      assert.equal(crowdOff.cognitiveOverload, false, "Crowded scene must not trigger cognitiveOverload under off");
    } finally {
      await pool.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

// 22. v1.1 Procedural SFX (18 Instruments, Pure-JS WAV Mix, Calm Player CC Toggle & MP4 SFX Flag)
await test("v1.1 18-instrument Procedural SFX, pure-JS WAV track synthesis, calm CC toggle & MP4 SFX mixing work cleanly", async () => {
  assert.equal(IMPULSE_SFX_NAMES.length, 18, `Expected 18 SFX instruments, got ${IMPULSE_SFX_NAMES.length}`);
  assert.ok(SFX_WORLD_PROFILES.editorial_paper && SFX_WORLD_PROFILES.telemetry_dark);
  assert.equal(resolveSfxProfile("editorial_broadsheet").cut, "paper");
  assert.equal(resolveSfxProfile("telemetry_noir").metric, "glitch");

  for (const name of IMPULSE_SFX_NAMES) {
    const a = synthesizeSfxSamples(name, { sampleRate: 22050, gain: 0.9 });
    const b = synthesizeSfxSamples(name, { sampleRate: 22050, gain: 0.9 });
    assert.ok(a instanceof Float32Array && a.length > 100, `Expected non-empty samples for ${name}`);
    let peak = 0;
    for (let i = 0; i < a.length; i++) {
      assert.equal(a[i], b[i], `Samples for ${name} must be deterministic`);
      const v = Math.abs(a[i]);
      if (v > peak) peak = v;
      assert.ok(v <= 1.0001, `Sample out of [-1, 1] for ${name}: ${a[i]}`);
    }
    assert.ok(peak > 0.02, `Instrument ${name} was unexpectedly silent (peak=${peak})`);
    const wav = synthesizeSfxWavBuffer(name, { sampleRate: 22050 });
    assert.equal(wav.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(wav.subarray(8, 12).toString("ascii"), "WAVE");
  }

  const cues = buildDeterministicSfxCues({
    timelineScenes: [
      { id: "s1", s: 0, e: 5.0, beatStarts: [0.1, 2.2, 3.8] },
      { id: "s2", s: 5.0, e: 10.0, beatStarts: [0.15, 2.5, 4.0] },
    ],
    themeId: "editorial_broadsheet",
    vibe: "editorial",
  });
  assert.ok(cues.length >= 4, `Expected multiple deterministic SFX cues, got ${cues.length}`);
  assert.ok(cues.some((c) => c.name === "paper" && Math.abs(c.timeSec - 5.0) < 0.02), "Expected paper cut SFX at scene 2 boundary");
  assert.ok(cues.every((c) => !(c.reason === "beat" && Math.abs(c.timeSec - 5.0) < 0.35)), "Beat SFX must not double-fire within 0.35s of a cut");

  const sr = 22050;
  const dur = 2.0;
  const trackWav = renderSfxTrackWav({ durationSec: dur, cues: [{ timeSec: 0.1, name: "paper", gain: 0.7 }, { timeSec: 1.0, name: "chime", gain: 0.6 }], sampleRate: sr });
  assert.equal(trackWav.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(trackWav.length, 44 + Math.ceil(dur * sr) * 4, "Expected exact stereo 16-bit PCM WAV byte length");

  // Player compiler: 1-click CC toggle, calm editorial captions (no scale(1.13)), world SFX profile & 100% CSP safety
  const bundle = compilePharosEmbedBundle({
    mountId: "v11cc",
    title: "Calm CC & SFX Test",
    themeId: "editorial_broadsheet",
    vibe: "editorial",
    audioSrc: "/api/files/test/content",
    durationSec: 6.0,
    timelineScenes: [{ id: "s1", layout: "editorial-poster", fnName: "mount_s1", shortLabel: "1 · Core", s: 0, e: 6.0, durationSec: 6.0, beatStarts: [0.1, 3.0] }],
    mergedChunks: [{ scIdx: 0, s: 0.1, e: 2.8, dispEnd: 2.9, words: [["Calm", 0.1, 0.5], ["captions", 0.6, 1.2]] }],
    wordMaps: [{}],
    sceneCodes: ["function mount_s1(root, api){ const st = api.createStage(root); return { update(S){ api.sfxCue(S, 'chime', 3.0); } }; }"],
    fnNames: ["mount_s1"],
  });
  assert.ok(!/https?:\/\//.test(bundle.script), "v1.1 player script must stay 100% CSP-safe");
  assert.ok(bundle.markup.includes('aria-label="Toggle captions"'), "Player HTML must include 1-click CC toggle button");
  assert.ok(!bundle.markup.includes("_endCard") && !bundle.css.includes("endcard") && !bundle.markup.includes("Key Takeaway"), "Player must NEVER render a modal end-card overlay covering final video artwork");
  assert.ok(bundle.script.includes('playForWorld("settle"') && bundle.script.includes("replayFromStart"), "Player runtime must trigger closing settle SFX & Replay handler");
  assert.ok(typeof bundle.css === "string" && !bundle.css.includes("scale(1.13)"), "Editorial caption CSS must not bounce with scale(1.13)");
  assert.ok(bundle.script.includes("playForWorld"), "Player runtime must wire world-matched procedural SFX");
  new Function(bundle.script);
  // All headless Chrome launchers must pass --mute-audio so QA/exports never leak audio through host speakers
  for (const launcher of ["src/chrome-gate.mjs", "src/exporter-video.mjs", "src/exporter-deck.mjs", "src/thumbnails.mjs"]) {
    const srcTxt = await fs.readFile(launcher, "utf8");
    assert.ok(srcTxt.includes("--mute-audio"), `${launcher} must pass --mute-audio to headless Chrome`);
  }
});

// 23. v1.1 Single-Video Latency Telemetry, Repair Agent Routing & CLI Flags
await test("v1.1 Latency telemetry, repair-agent resolver & CLI flags parse and report cleanly", async () => {
  const prevEnv = process.env.IMPULSE_REPAIR_AGENT;
  try {
    delete process.env.IMPULSE_REPAIR_AGENT;
    assert.equal(resolveRepairAgentSpec(null, "claude:opus:low"), "claude:opus:low");
    assert.equal(resolveRepairAgentSpec("claude:sonnet:low", "claude:opus:low"), "claude:sonnet:low");
    process.env.IMPULSE_REPAIR_AGENT = "ollama:qwen2.5-coder:14b";
    assert.equal(resolveRepairAgentSpec(null, "claude:opus:low"), "ollama:qwen2.5-coder:14b");
    assert.equal(resolveRepairAgentSpec("claude:sonnet:low", "claude:opus:low"), "claude:sonnet:low");
  } finally {
    if (prevEnv === undefined) delete process.env.IMPULSE_REPAIR_AGENT;
    else process.env.IMPULSE_REPAIR_AGENT = prevEnv;
  }

  const tracker = createPerfTracker({
    agentSpec: "claude:opus:low",
    directorSpec: "claude:opus:low",
    repairSpec: "claude:sonnet:low",
    intakeBudget: "balanced",
    concurrency: 3,
    ttsProvider: "kokoro",
    sceneCount: 3,
  });
  tracker.recordOverlapSaved(48.5);
  tracker.recordStage("stage4a_chrome_qa", 22.1, { parallelWorkers: 3, repairRounds: 1 });
  tracker.recordIntakeSummary({ avgActiveWords: 16.4, maxActiveWords: 22, maxActiveLabels: 7, cognitiveOverloadScenes: 0 });
  const summary = tracker.finalize({ totalWallSec: 185 });
  assert.equal(summary.overlapSavedSec, 48.5);
  assert.equal(summary.repairSpec, "claude:sonnet:low");
  assert.equal(summary.intakeBudget, "balanced");
  assert.equal(summary.concurrency, 3);
  assert.equal(summary.stage4aParallelWorkers, 3);
  assert.equal(summary.stage4aRepairRounds, 1);
  assert.equal(summary.intakeSummary.maxActiveWords, 22);
  assert.equal(summary.intakeSummary.cognitiveOverloadScenes, 0);

  const helpRes = spawnSync("node", ["bin/impulse.mjs", "--help"], { encoding: "utf8" });
  assert.equal(helpRes.status, 0);
  for (const flag of ["--repair-agent", "--intake-budget", "--concurrency", "--no-sfx", "--ending", "--music", "--no-music"]) {
    assert.ok(helpRes.stdout.includes(flag), `CLI --help must document ${flag}`);
  }
});

// 24. v1.1 Finale: 6 Native Ending Archetypes, Smart Routing, Anti-Slop Ban & Prompt Cleanliness
await test("v1.1 Finale 6 ending archetypes route cleanly, ban robotic closers & stay IP-free", () => {
  assert.equal(ENDING_ARCHETYPE_IDS.length, 6, "Expected 6 researched ending archetypes");
  for (const id of ENDING_ARCHETYPE_IDS) {
    const spec = ENDING_ARCHETYPES[id];
    assert.ok(spec.cadence && CADENCE_SPECS[spec.cadence], `Archetype ${id} must map to a valid cadence`);
    assert.equal(spec.setupSpeed, 1.0, `Archetype ${id} must keep natural 1.0x voice tempo (no mechanical stretching)`);
    assert.equal(spec.buttonSpeed, 1.0, `Archetype ${id} must keep natural 1.0x voice tempo (no mechanical stretching)`);
    assert.equal(spec.pauseMidSec, 0, `Archetype ${id} must not splice synthetic silence mid-sentence`);
    assert.ok(spec.tailHoldSec >= 0.45 && spec.tailHoldSec <= 1.6);
  }
  assert.equal(normalizeEndingArchetype("bookend"), "bookend_mirror");
  assert.equal(normalizeEndingArchetype("zoom-out"), "systems_zoomout");
  assert.equal(normalizeEndingArchetype("ma"), "open_horizon");
  assert.equal(normalizeEndingArchetype("chiasmus"), "practical_button");
  assert.equal(normalizeEndingArchetype("film-coda"), "native_film_coda");
  assert.equal(normalizeEndingArchetype("loop"), "ouroboros_loop");
  assert.equal(normalizeEndingArchetype("auto"), "auto");

  assert.equal(selectEndingArchetype({ domain: "Finance", title: "Cash Flow vs Accrual" }).id, "practical_button");
  assert.equal(selectEndingArchetype({ domain: "Literature", title: "Shakespeare's Heartbeat" }).id, "open_horizon");
  assert.equal(selectEndingArchetype({ domain: "Art History", title: "The Great Wave Secret" }).id, "bookend_mirror");
  assert.equal(selectEndingArchetype({ domain: "Systems Engineering", title: "KV-Cache Bottleneck", narrativeArcId: "failure_rootcause_fix" }).id, "systems_zoomout");
  assert.equal(selectEndingArchetype({ domain: "Physics", title: "Quantum Spin", vibe: "doomscroll" }).id, "ouroboros_loop");
  assert.equal(selectEndingArchetype({ requestedEnding: "native_film_coda", domain: "Finance" }).id, "native_film_coda");

  const slopAudit = auditScriptAntiSlop(
    {
      scenes: [
        { id: "s1", narration: "In conclusion, thanks for watching this video about 42% faster queues.", mustShowExact: ["42%"] },
        { id: "s2", narration: "Don't forget to subscribe after reviewing 120ms latency.", mustShowExact: ["120ms"] },
      ],
    },
    { title: "Queues", facts: ["42% faster", "120ms latency"] },
    { vibe: "editorial", intakeBudget: "off" }
  );
  assert.ok(
    slopAudit.issues.some((x) => /in conclusion|thanks for watching|don't forget to subscribe/i.test(x)),
    "Anti-slop audit must reject robotic summary/outro phrases"
  );

  const storyPrompt = buildStoryArchitectPrompt(
    { id: "t_end", title: "The Great Wave Secret", domain: "Art History", facts: ["1831 Prussian blue", "3 boats"] },
    { targetSceneCount: 4, endingArchetype: "bookend_mirror" }
  );
  assert.ok(storyPrompt.includes("LOCKED NATIVE ENDING ARCHETYPE"), "Locked Story Architect prompt must inject locked ending archetype");
  assertReferenceFree(storyPrompt, "test_story_ending");

  const autoStoryPrompt = buildStoryArchitectPrompt(
    { id: "t_end_auto", title: "The Great Wave Secret", domain: "Art History", facts: ["1831 Prussian blue", "3 boats"] },
    { targetSceneCount: 4, endingArchetype: "auto" }
  );
  assert.ok(autoStoryPrompt.includes("NATIVE ENDING CRAFT"), "Auto Story Architect prompt must inject native ending craft menu");
  assertReferenceFree(autoStoryPrompt, "test_story_ending_auto");

  const finalContract = buildImpulseSceneContract("mount_test_s4", "t_s4_", "hero-chart", null, "editorial", null, {
    isFinalScene: true,
    endingArchetype: "bookend_mirror",
  });
  assert.ok(finalContract.includes("FINAL-SCENE NATIVE ENDING DISCIPLINE"), "Final scene contract must include ending discipline");
  assert.ok(finalContract.includes("S.endingResolve"), "Final scene contract must document S.endingResolve");
  assertReferenceFree(finalContract, "test_contract_ending");
});

// 25. v1.1 Finale: Closing Prosody Splitter, Cache Key Isolation, Natural 1.0x Final Take & Batch Kokoro Export
await test("v1.1 Finale splitClosingNarration handles decimals/pivots & final scene synthesizes naturally at 1.0x", async () => {
  assert.equal(typeof ttsKokoroBatch, "function");

  const s1 = splitClosingNarration("Version 1.5 cut latency by 42.3%. Profit is opinion, cash is reality.");
  assert.equal(s1.body, "Version 1.5 cut latency by 42.3%.");
  assert.equal(s1.setup, "Profit is opinion,");
  assert.equal(s1.button, "cash is reality.");

  const s2 = splitClosingNarration("Three waves rise — none of them ever break.");
  assert.equal(s2.body, "");
  assert.equal(s2.setup, "Three waves rise");
  assert.equal(s2.button, "none of them ever break.");

  const s3 = splitClosingNarration("Revenue climbs. Cash runs dry.");
  assert.equal(s3.body, "Revenue climbs.");
  assert.equal(s3.setup, "");
  assert.equal(s3.button, "Cash runs dry.");

  const kBase = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Profit is opinion, cash is reality." });
  const kBtn = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Profit is opinion, cash is reality.", closingArchetype: "practical_button" });
  const kHor = computeAudioCacheKey({ ttsProvider: "kokoro", voice: "af_heart", narration: "Profit is opinion, cash is reality.", closingArchetype: "open_horizon" });
  assert.notEqual(kBase, kBtn, "Closing archetype must produce isolated audio cache key");
  assert.notEqual(kBtn, kHor, "Different closing archetypes must isolate audio cache keys");

  // Regression check: synthesizeAndAlignScenes must synthesize the final scene in ONE un-stretched 1.0x take (no split/slow-mo)
  const ttsCalls = [];
  const tmpClosing = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-closing-voice-"));
  try {
    await synthesizeAndAlignScenes({
      scenes: [
        { id: "s1", narration: "First scene sets up the question clearly." },
        { id: "s2", narration: "Second scene resolves the arc. Nobody cut this film: every stage had to earn the next." },
      ],
      workDir: tmpClosing,
      ttsProvider: "kokoro",
      aligner: "proportional",
      endingArchetype: "systems_zoomout",
      noCache: true,
      ttsFn: async (text, outPath, opts) => {
        ttsCalls.push({ text, speed: opts.speed, isClosing: opts.isClosing, sceneId: opts.scene?.id });
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=1.2", "-c:a", "libmp3lame", "-b:a", "128k", outPath]);
      },
    });
    assert.equal(ttsCalls.length, 2, "Final scene must be synthesized in ONE continuous take (never split mid-sentence)");
    assert.equal(ttsCalls[0].speed, 1.0);
    assert.equal(ttsCalls[0].isClosing, false);
    assert.equal(ttsCalls[1].speed, 1.0, "Final scene voice speed must stay 1.0 (zero mechanical stretching)");
    assert.equal(ttsCalls[1].isClosing, true, "Final scene must carry isClosing=true for natural prosody cues");
  } finally {
    await fs.rm(tmpClosing, { recursive: true, force: true }).catch(() => {});
  }
});

// 26. v1.1 Finale: World-Matched Procedural BGM & All 6 Music-Theory Cadences
await test("v1.1 Finale procedural BGM & 6 harmonic cadences render clean non-clipping stereo WAVs across all 9 themes", () => {
  for (const themeId of ALL_THEME_IDS) {
    const bp = resolveBgmProfile(themeId);
    assert.ok(bp && bp.notes && bp.notes.root > 80 && bp.lpfHz >= 400, `Invalid BGM profile for ${themeId}`);
  }
  assert.ok(Object.keys(BGM_WORLD_PROFILES).length >= 5);

  for (const cadenceKind of Object.keys(CADENCE_SPECS)) {
    const wav = renderBackgroundMusicWav({
      durationSec: 4.0,
      speechEndSec: 2.7,
      speechChunks: [
        { s: 0.2, e: 1.4 },
        { s: 1.7, e: 2.7 },
      ],
      sceneCutTimes: [1.6],
      themeId: "architectural_cutaway",
      cadenceKind,
      padStyle: cadenceKind === "button" ? "none" : "warm",
      padEnabled: true,
      cadenceEnabled: true,
      sampleRate: 22050,
    });
    assert.equal(wav.subarray(0, 4).toString("ascii"), "RIFF", `Valid RIFF header for ${cadenceKind}`);
    assert.equal(wav.subarray(8, 12).toString("ascii"), "WAVE", `Valid WAVE header for ${cadenceKind}`);
    let maxAbs = 0;
    let sumSq = 0;
    const samples = (wav.length - 44) / 2;
    for (let i = 0; i < samples; i++) {
      const v = wav.readInt16LE(44 + i * 2) / 32768;
      const a = Math.abs(v);
      if (a > maxAbs) maxAbs = a;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, samples));
    assert.ok(rms > 0.002, `BGM+cadence ${cadenceKind} should have audible energy (rms=${rms})`);
    assert.ok(maxAbs < 0.99, `BGM+cadence ${cadenceKind} must not clip (peak=${maxAbs})`);
  }

  // Cadence-only mode (--no-music with SFX on) must be silent during early speech and audible at cadence tail
  const cadenceOnly = renderBackgroundMusicWav({
    durationSec: 3.0,
    speechEndSec: 1.8,
    cadenceKind: "plagal",
    padEnabled: false,
    cadenceEnabled: true,
    sampleRate: 22050,
  });
  let earlyPeak = 0;
  let tailPeak = 0;
  for (let i = 0; i < 22050; i++) {
    const v = Math.abs(cadenceOnly.readInt16LE(44 + i * 4) / 32768);
    if (v > earlyPeak) earlyPeak = v;
  }
  for (let i = Math.floor(2.0 * 22050); i < Math.floor(2.8 * 22050); i++) {
    const v = Math.abs(cadenceOnly.readInt16LE(44 + i * 4) / 32768);
    if (v > tailPeak) tailPeak = v;
  }
  assert.equal(earlyPeak, 0, "Pad-disabled WAV must be 100% silent before cadence");
  assert.ok(tailPeak > 0.02, "Pad-disabled WAV must still render closing cadence");
});

// 27. v1.1 Finale: Auto-Un-Ghosting Physics in focusLayer + Player BGM/Cadence Wiring (Zero Modal)
await test("v1.1 Finale focusLayer auto-un-dims on final scene & player wires BGM/cadence with zero modal overlay", () => {
  const harness = new Function(`
    ${MOTION_KIT_BROWSER_SOURCE}
    const api = createImpulseApi("svg");
    const makeDummy = () => ({
      namespaceURI: "svg",
      attrs: {},
      hasAttribute(k) { return k in this.attrs; },
      getAttribute(k) { return this.attrs[k] ?? ""; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      removeAttribute(k) { delete this.attrs[k]; },
    });
    const beatStarts = [0.15, 4.0, 8.0];
    // Non-final scene at end: beat 0 stays dimmed at 0.20
    const sMid = makeImpulseTimingState(api, { localT: 11.5, dur: 12.0, clock: 12.5, wordMap: {}, beatStarts, isFinalScene: false });
    const nMid = makeDummy();
    const rMid = api.focusLayer(nMid, sMid, 0, { dimOpacity: 0.20 });

    // Final scene with autoUnDim=true at p=0.96: beat 0 blooms cleanly back to 1.0!
    const sFin = makeImpulseTimingState(api, { localT: 11.5, dur: 12.0, clock: 12.5, wordMap: {}, beatStarts, isFinalScene: true, autoUnDim: true });
    const nFin = makeDummy();
    const rFin = api.focusLayer(nFin, sFin, 0, { dimOpacity: 0.20 });

    // Final scene with keepDimAtEnd=true: respects intentional dim/clear
    const nKeep = makeDummy();
    const rKeep = api.focusLayer(nKeep, sFin, 0, { dimOpacity: 0.20, keepDimAtEnd: true });

    // Final scene with autoUnDim=false (open_horizon / native_film_coda): keeps intentional clearing
    const sHor = makeImpulseTimingState(api, { localT: 11.5, dur: 12.0, clock: 12.5, wordMap: {}, beatStarts, isFinalScene: true, endingArchetype: "open_horizon", autoUnDim: false });
    const nHor = makeDummy();
    const rHor = api.focusLayer(nHor, sHor, 0, { dimOpacity: 0.20 });

    return { rMid, rFin, rKeep, rHor, endingResolve: sFin.endingResolve };
  `);
  const res = harness();
  assert.ok(res.rMid.opacity <= 0.22, `Non-final scene beat 0 should stay dimmed (got ${res.rMid.opacity})`);
  assert.ok(res.endingResolve >= 0.99, `Final scene endingResolve should reach 1.0 at p=0.96 (got ${res.endingResolve})`);
  assert.ok(res.rFin.opacity >= 0.99, `Final scene beat 0 must auto-un-dim to 1.0 (got ${res.rFin.opacity})`);
  assert.ok(res.rKeep.opacity <= 0.22, `keepDimAtEnd:true must preserve dim (got ${res.rKeep.opacity})`);
  assert.ok(res.rHor.opacity <= 0.22, `autoUnDim:false must preserve intentional Ma clearing (got ${res.rHor.opacity})`);

  const bundle = compilePharosEmbedBundle({
    mountId: "fin",
    title: "Finale Craft Check",
    themeId: "architectural_cutaway",
    endingArchetype: "bookend_mirror",
    musicMode: "subtle",
    vibe: "editorial",
    audioSrc: "./narration.mp3",
    durationSec: 20,
    timelineScenes: [
      { id: "s1", layout: "chambers", fnName: "mount_f1", shortLabel: "Hook", beatStarts: [0.2, 4, 8], s: 0, e: 10 },
      { id: "s2", layout: "hero-chart", fnName: "mount_f2", shortLabel: "Resolve", beatStarts: [0.2, 4, 8], s: 10, e: 20 },
    ],
    mergedChunks: [{ scIdx: 1, s: 10.5, e: 18.6, dispEnd: 18.7, words: [["Done", 10.5, 18.6]] }],
    wordMaps: [{}, {}],
    sceneCodes: [
      "function mount_f1(root, api){ return { update(){} }; }",
      "function mount_f2(root, api){ return { update(){} }; }",
    ],
    fnNames: ["mount_f1", "mount_f2"],
  });
  assert.ok(bundle.script.includes("playCadence"), "Player must wire harmonic playCadence");
  assert.ok(bundle.script.includes("startBgm"), "Player must wire subtle Web Audio startBgm");
  assert.ok(bundle.script.includes("stopBgm"), "Player must wire clean stopBgm");
  assert.ok(!/https?:\/\//i.test(bundle.script), "Player script must stay 100% CSP-safe (zero http/https URLs)");
  assert.ok(!bundle.markup.includes("fin_endCard"), "Zero modal end-card overlays allowed");
  new Function(bundle.script);
});

// 28. v1.1 Finale: Single-Thesis & Hook-to-Closer Thread Lock Auditor
await test("v1.1 Finale Story Architect auditor catches double-endings, disconnected closers & afterthoughts while passing unified bookends", () => {
  const waveTopic = {
    title: "The Hidden Secret Inside Hokusai's Great Wave (1831)",
    facts: ["1831 print", "1706 Prussian blue in Berlin", "30 fishermen in 3 boats", "Reshaped Paris"],
  };

  // Competing double-ending (exact real-world failure mode)
  const doubleEnding = auditScriptAntiSlop(
    {
      scenes: [
        {
          id: "s1",
          narration: "The blue in Japan's most famous wave was invented in Berlin. Hokusai printed 5,000 copies in 1831.",
          mustShowExact: ["1831", "Berlin"],
        },
        {
          id: "s2",
          narration: "Synthetic Prussian blue from 1706 replaced fading indigo via Dutch ships into Nagasaki.",
          mustShowExact: ["1706", "Prussian blue"],
        },
        {
          id: "s3",
          narration: "Three 12-meter boats hide 30 crouched fishermen rushing live fish toward Edo.",
          mustShowExact: ["30 fishermen"],
        },
        {
          id: "s4",
          narration: "The blue sailed back to Europe: the print reached Paris and reshaped Van Gogh and Monet. We remember the water; Hokusai put 30 men beneath it.",
          mustShowExact: ["Paris", "30 men"],
        },
      ],
    },
    waveTopic,
    { vibe: "editorial", intakeBudget: "balanced" }
  );
  assert.equal(doubleEnding.stats.hookCloserLinked, false, "Double-ending must fail hookCloserLinked");
  assert.ok(
    doubleEnding.issues.some((x) => /double-ending|disconnect/i.test(x)),
    `Expected double-ending/disconnect issue, got: ${JSON.stringify(doubleEnding.issues)}`
  );

  // Dangling afterthought closer
  const afterthought = auditScriptAntiSlop(
    {
      scenes: [
        { id: "s1", narration: "The blue in Japan's most famous wave was invented in Berlin in 1706.", mustShowExact: ["1706", "Berlin"] },
        { id: "s2", narration: "And that blue wave is still famous in museums today.", mustShowExact: ["Prussian blue"] },
      ],
    },
    waveTopic,
    { vibe: "editorial", intakeBudget: "balanced" }
  );
  assert.ok(
    afterthought.issues.some((x) => /Weak trailing closer/i.test(x)),
    "Dangling 'And ...' closing sentence must be flagged"
  );

  // Unified single-thesis Bookend Mirror script
  const unified = auditScriptAntiSlop(
    {
      coreThesis: "A synthetic Prussian blue invented by accident in Berlin powered Hokusai's Great Wave and sailed back to reshape European art.",
      scenes: [
        {
          id: "s1",
          narration: "The blue in Japan's most famous wave was invented in Berlin. In 1831, Hokusai stamped thousands of affordable woodblock prints.",
          mustShowExact: ["1831", "Berlin"],
        },
        {
          id: "s2",
          narration: "Traditional Japanese indigo faded fast under sunlight. In 1706, a Berlin chemist accidentally created vivid Prussian blue, which Dutch traders shipped to Nagasaki.",
          mustShowExact: ["1706", "Prussian blue"],
        },
        {
          id: "s3",
          narration: "Because the synthetic pigment held crisp tone across 5,000 impressions, Hokusai carved the entire towering sea from one resonant blue.",
          mustShowExact: ["5,000 copies"],
        },
        {
          id: "s4",
          narration: "Decades later, those blue prints reached Paris and reshaped Van Gogh, Monet, and Debussy. Born by accident in Berlin, Japan's iconic blue wave sailed home to transform Europe.",
          mustShowExact: ["Paris"],
        },
      ],
    },
    waveTopic,
    { vibe: "editorial", intakeBudget: "balanced" }
  );
  assert.equal(unified.stats.hookCloserLinked, true, `Unified bookend should link cleanly, got issues: ${JSON.stringify(unified.issues)}`);
  assert.equal(unified.passed, true, `Unified bookend script should pass cleanly, got issues: ${JSON.stringify(unified.issues)}`);

  // Plural closer ("waves") vs singular hook ("wave") + single-sentence final scene
  const pluralSingle = auditScriptAntiSlop(
    {
      scenes: [
        { id: "s1", narration: "One famous wave carried a pigment from Berlin in 1831, printed thousands of times.", mustShowExact: ["1831", "Berlin"] },
        { id: "s2", narration: "Prussian blue invented in 1706 survived sunlight where older indigo faded fast.", mustShowExact: ["1706", "Prussian blue"] },
        { id: "s3", narration: "Even today, those printed waves carry Berlin's accidental blue across the globe.", mustShowExact: ["Berlin"] },
      ],
    },
    waveTopic,
    { vibe: "editorial", intakeBudget: "balanced" }
  );
  assert.equal(pluralSingle.stats.hookCloserLinked, true, `Plural/single-sentence closer must link cleanly, got: ${JSON.stringify(pluralSingle.issues)}`);

  // Non-Latin (Korean) script with particles skips English stem check cleanly (hookCloserLinked === null)
  const koreanScript = auditScriptAntiSlop(
    {
      scenes: [
        { id: "s1", narration: "1831년 호쿠사이의 유명한 파도는 베를린에서 발명된 안료로 태어났습니다. 당시 판화는 국수 두 그릇 값이었습니다.", mustShowExact: ["1831", "베를린"] },
        { id: "s2", narration: "1706년 우연히 만들어진 프러시안 블루는 햇빛에도 바래지 않아 나가사키를 통해 일본으로 건너왔습니다.", mustShowExact: ["1706", "프러시안 블루"] },
        { id: "s3", narration: "결국 베를린이 빚어낸 푸른 파도는 파리로 돌아가 반 고흐와 모네의 시선을 바꿨습니다.", mustShowExact: ["파리"] },
      ],
    },
    waveTopic,
    { vibe: "editorial", intakeBudget: "balanced" }
  );
  assert.equal(koreanScript.stats.hookCloserLinked, null, "Korean script must skip English lexical stem check (hookCloserLinked=null)");
  assert.equal(koreanScript.issues.some((x) => /disconnect|double-ending/i.test(x)), false, "Korean script must never trigger English disconnect false positives");
});

// 29. v1.1 VFX Primitives, Cinematic Scene Transitions, Verb-Synced Foley, Phrased BGM & <2ms/frame QA Probe
await test("v1.1 VFX kit, 5 world transitions, 18-instrument verb Foley, phrased BGM & Chrome <2ms/frame timing work cleanly", async () => {
  // 1. All 5 scene transitions & theme mappings
  assert.deepEqual(Object.keys(SCENE_TRANSITIONS), ["ink-wipe", "paper-slide", "iris-push", "curtain-split", "crossfade"]);
  assert.equal(resolveSceneTransition("illustrated_field_manual", "editorial").id, "ink-wipe");
  assert.equal(resolveSceneTransition("optical_light_table", "editorial").id, "iris-push");
  assert.equal(resolveSceneTransition("architectural_cutaway", "editorial").id, "curtain-split");
  assert.equal(resolveSceneTransition("pop_zine_brutalist", "punchy").id, "paper-slide");
  assert.ok(
    resolveSceneTransition("illustrated_field_manual", "doomscroll").durSec <
      resolveSceneTransition("illustrated_field_manual", "editorial").durSec,
    "Doomscroll transition must be faster than editorial"
  );

  // 2. Verb-synced micro-Foley & pre-climax swell cues
  assert.equal(resolveVerbSfx("draw", "illustrated_field_manual"), "brush");
  assert.equal(resolveVerbSfx("draw", "architectural_cutaway"), "chalk");
  assert.equal(resolveVerbSfx("highlight", "optical_light_table"), "sparkle");
  assert.equal(resolveVerbSfx("simulate", "optical_light_table"), "click_soft");
  assert.equal(resolveVerbSfx("flow", "editorial_collage"), "slide");
  assert.equal(resolveVerbSfx("settle", "illustrated_field_manual"), "chime");

  const verbCues = buildDeterministicSfxCues({
    timelineScenes: [
      { id: "s1", s: 0, e: 5.0, beatStarts: [0.2, 2.0, 3.6], beatVerbs: ["flow", "draw", "highlight"] },
      { id: "s2", s: 5.0, e: 11.0, beatStarts: [0.2, 2.8, 4.6], beatVerbs: ["flow", "simulate", "settle"] },
    ],
    themeId: "optical_light_table",
    vibe: "editorial",
  });
  assert.ok(verbCues.some((c) => c.name === "brush" && c.reason === "verb_draw"), "Expected brush cue for draw verb");
  assert.ok(verbCues.some((c) => c.name === "sparkle" && c.reason === "verb_highlight"), "Expected sparkle cue for highlight verb");
  assert.ok(verbCues.some((c) => c.name === "click_soft" && c.reason === "verb_simulate"), "Expected click_soft cue for simulate verb");
  assert.ok(verbCues.some((c) => c.name === "swell" && c.reason === "pre_climax_swell"), "Expected pre_climax_swell cue before final beat");

  // 3. Browser harness test for all 5 VFX primitives + applyImpulseTransition + <2ms budget
  const vfxHarness = new Function(`
    function makeNode(tag) {
      return {
        tagName: tag,
        namespaceURI: "svg",
        attrs: {},
        style: {},
        children: [],
        parentNode: null,
        get firstChild() { return this.children[0] || null; },
        get nextSibling() {
          if (!this.parentNode) return null;
          const idx = this.parentNode.children.indexOf(this);
          return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
        },
        hasAttribute(k) { return k in this.attrs; },
        getAttribute(k) { return this.attrs[k] ?? ""; },
        setAttribute(k, v) { this.attrs[k] = String(v); },
        removeAttribute(k) { delete this.attrs[k]; },
        appendChild(ch) {
          if (ch.parentNode) ch.parentNode.removeChild(ch);
          ch.parentNode = this;
          this.children.push(ch);
          return ch;
        },
        append(...items) { for (const ch of items) this.appendChild(ch); },
        insertBefore(ch, ref) {
          if (ch.parentNode) ch.parentNode.removeChild(ch);
          ch.parentNode = this;
          const idx = ref ? this.children.indexOf(ref) : -1;
          if (idx >= 0) this.children.splice(idx, 0, ch);
          else this.children.push(ch);
          return ch;
        },
        removeChild(ch) {
          const idx = this.children.indexOf(ch);
          if (idx >= 0) this.children.splice(idx, 1);
          ch.parentNode = null;
          return ch;
        },
        querySelector(sel) {
          const wantTag = sel.startsWith(".") ? null : sel;
          const wantCls = sel.startsWith(".") ? sel.slice(1) : null;
          for (const ch of this.children) {
            if (wantTag && ch.tagName === wantTag) return ch;
            if (wantCls && String(ch.attrs.class || "").split(/\\s+/).includes(wantCls)) return ch;
          }
          return null;
        },
      };
    }
    const document = { createElementNS: (_ns, tag) => makeNode(tag), createElement: (tag) => makeNode(tag) };
    ${MOTION_KIT_BROWSER_SOURCE}
    const api = createImpulseApi("svg");
    const svg = makeNode("svg");
    const backdrop = makeNode("g");
    backdrop.setAttribute("class", "imp-backdrop");
    svg.appendChild(backdrop);

    // vfxAtmosphere caching, positioning after backdrop, focus pull & recovery after DOM wipe
    const a1 = api.vfxAtmosphere(svg, { themeId: "optical_light_table", vpId: "desktop", focusX: 300, focusY: 200, focusStrength: 0.6 });
    const a2 = api.vfxAtmosphere(svg, { themeId: "optical_light_table", vpId: "desktop", focusX: 600, focusY: 260, focusStrength: 0.9 });
    const sameRef = a1 === a2;
    const afterBackdrop = svg.children.indexOf(a1) > svg.children.indexOf(backdrop);
    // Without .imp-backdrop (even with a nested <defs> inside a child <g>), vfxAtmosphere must sit BEHIND foreground content
    const svgNoBg = makeNode("svg");
    const nestedG = makeNode("g");
    nestedG.appendChild(makeNode("defs"));
    const fgTitle = makeNode("text");
    svgNoBg.append(fgTitle, nestedG);
    const aNoBg = api.vfxAtmosphere(svgNoBg, { themeId: "optical_light_table", vpId: "desktop" });
    const behindForeground = svgNoBg.children.indexOf(aNoBg) < svgNoBg.children.indexOf(fgTitle);
    // Simulate a scene wiping svg children
    svg.children.length = 0;
    a1.parentNode = null;
    const a3 = api.vfxAtmosphere(svg, { themeId: "optical_light_table", vpId: "desktop" });
    const recoveredAfterWipe = a3 !== a1 && a3.parentNode === svg;

    // vfxParticles: hard-cap at 24 across all 4 modes + ZERO DOM growth across 60 frames without clearing
    const pLayer = makeNode("g");
    const pm = api.vfxParticles(pLayer, { mode: "motes", count: 99, u: 0.8, clock: 1.2 });
    const ps = api.vfxParticles(pLayer, { mode: "spray", count: 16, u: 0.7, clock: 0.9 });
    const pb = api.vfxParticles(pLayer, { mode: "burst", count: 14, u: 0.35, clock: 1.5 });
    const pt = api.vfxParticles(pLayer, { mode: "trail", x: 80, y: 120, x2: 520, y2: 240, count: 10, u: 0.9, clock: 2.1 });

    // vfxRipple & vfxSweep + two same-mode effects in ONE parent must not collide or detach each other
    const rActive = api.vfxRipple(pLayer, { cx: 480, cy: 270, u: 0.42, rings: 3 });
    const sHi = api.vfxSweep(pLayer, { x: 100, y: 120, w: 240, h: 24, u: 0.6, mode: "highlight" });
    const sInk = api.vfxSweep(pLayer, { x: 100, y: 160, w: 240, h: 20, u: 0.5, mode: "ink" });
    const sScan = api.vfxSweep(pLayer, { x: 100, y: 200, w: 240, h: 24, u: 0.5, mode: "scan" });

    // Multi-effect & viewport reflow test: two same-mode effects in ONE frame stay distinct,
    // and moving their (cx,cy)/(x,y) on the NEXT frame reuses the exact same slots (zero orphaned layers!)
    const multiLayer = makeNode("g");
    makeImpulseTimingState(api, { localT: 1.0, dur: 10, clock: 1.0, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
    const rLeft = api.vfxRipple(multiLayer, { cx: 200, cy: 240, u: 0.4, rings: 2 });
    const rRight = api.vfxRipple(multiLayer, { cx: 700, cy: 240, u: 0.5, rings: 2 });
    const sLine1 = api.vfxSweep(multiLayer, { x: 80, y: 110, w: 220, h: 20, u: 0.7, mode: "highlight" });
    const sLine2 = api.vfxSweep(multiLayer, { x: 80, y: 160, w: 220, h: 20, u: 0.8, mode: "highlight" });
    const pSeedA = api.vfxParticles(multiLayer, { mode: "motes", count: 6, u: 0.9, clock: 1.0 });
    const pSeedB = api.vfxParticles(multiLayer, { mode: "motes", count: 6, u: 0.9, clock: 1.0 });
    const multiFrame1Count = multiLayer.children.length;
    // Frame 2 (e.g., Desktop -> Mobile viewport reflow changes ALL x/y/cx/cy AND finishes second ripple!)
    makeImpulseTimingState(api, { localT: 1.5, dur: 10, clock: 1.5, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
    const rLeft2 = api.vfxRipple(multiLayer, { cx: 120, cy: 360, u: 0.45, rings: 2 });
    const rRight2 = api.vfxRipple(multiLayer, { cx: 360, cy: 520, u: 1.0, rings: 2 });
    const sLine1b = api.vfxSweep(multiLayer, { x: 24, y: 180, w: 180, h: 20, u: 0.85, mode: "highlight" });
    const sLine2b = api.vfxSweep(multiLayer, { x: 24, y: 240, w: 180, h: 20, u: 0.9, mode: "highlight" });
    const pSeedA2 = api.vfxParticles(multiLayer, { mode: "motes", x: 180, y: 300, count: 6, u: 0.9, clock: 1.5 });
    const pSeedB2 = api.vfxParticles(multiLayer, { mode: "motes", x: 180, y: 500, count: 6, u: 0.9, clock: 1.5 });
    const multiDistinctOk =
      multiFrame1Count === 6 &&
      rLeft !== rRight && sLine1 !== sLine2 && pSeedA !== pSeedB &&
      rLeft2 === rLeft && rRight2 === null && sLine1b === sLine1 && sLine2b === sLine2 && pSeedA2 === pSeedA && pSeedB2 === pSeedB &&
      rLeft.parentNode === multiLayer && multiLayer.children.length === 5;

    // 60-frame steady-state loop with MOVING coordinates (advancing frame each tick): must reuse groups & sweep children in-place!
    const loopLayer = makeNode("g");
    makeImpulseTimingState(api, { localT: 0.5, dur: 10, clock: 0.5, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
    const firstSweepG = api.vfxSweep(loopLayer, { x: 80, y: 120, w: 200, h: 20, u: 0.3, mode: "highlight" });
    const firstSweepChild = firstSweepG.children[0];
    for (let f = 0; f < 60; f++) {
      makeImpulseTimingState(api, { localT: 0.5 + f / 60, dur: 10, clock: 0.5 + f / 60, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
      api.vfxParticles(loopLayer, { mode: "motes", x: 200 + f * 3, y: 200 + f, count: 16, u: 0.9, clock: f / 60 });
      api.vfxRipple(loopLayer, { cx: 300 + f * 2, cy: 200 + f, u: 0.35, rings: 3 });
      api.vfxSweep(loopLayer, { x: 80 + f * 2, y: 120 + f, w: 200, h: 20, u: 0.3 + (f / 120), mode: "highlight" });
    }
    const sweepChildReused = firstSweepG.children[0] === firstSweepChild;
    const loopChildCount = loopLayer.children.length;
    makeImpulseTimingState(api, { localT: 2.0, dur: 10, clock: 2.0, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
    const rDone = api.vfxRipple(loopLayer, { cx: 420, cy: 260, u: 1.0, rings: 3 });
    const loopAfterInactiveRipple = loopLayer.children.length;

    // vfxParallax: tracks live dynamic base transform (viewport/slot change) and handles CSSOM normalization!
    const pxNode = makeNode("g");
    pxNode.setAttribute("transform", "translate(100,50)");
    const sMid = makeImpulseTimingState(api, { localT: 4.0, dur: 10.0, clock: 4.0, wordMap: {}, beatStarts: [0.2, 3.5, 7.0], isFinalScene: false });
    const dMid = api.vfxParallax(pxNode, sMid, { depth: 0.8, rangeX: 16 });
    const tfMid = pxNode.getAttribute("transform");
    // Simulate viewport switch / placeSlot moving the node to a new base transform!
    pxNode.setAttribute("transform", "translate(240,180) scale(0.85)");
    api.vfxParallax(pxNode, sMid, { depth: 0.8, rangeX: 16 });
    const tfMoved = pxNode.getAttribute("transform");
    const sEnd = makeImpulseTimingState(api, { localT: 9.8, dur: 10.0, clock: 9.8, wordMap: {}, beatStarts: [0.2, 3.5, 7.0], isFinalScene: true });
    const dEnd = api.vfxParallax(pxNode, sEnd, { depth: 0.8, rangeX: 16 });
    const tfEnd = pxNode.getAttribute("transform");

    // Simulate Chrome CSSOM rewriting "translate3d(1.20px,0.50px,0)" -> "translate3d(1.2px, 0.5px, 0px)" on HTML node across 12 frames
    let _cssTf = "scale(1.02)";
    const htmlNode = {
      namespaceURI: "html",
      style: {
        get transform() { return _cssTf; },
        set transform(v) {
          _cssTf = String(v || "").replace(/translate3d\\(([-\\d.]+)px,([-\\d.]+)px,0\\)/g, (_m, a, b) => "translate3d(" + parseFloat(a) + "px, " + parseFloat(b) + "px, 0px)");
        },
      },
    };
    for (let f = 0; f < 12; f++) {
      const sF = makeImpulseTimingState(api, { localT: 1 + f * 0.5, dur: 10, clock: 1 + f * 0.5, wordMap: {}, beatStarts: [0.2, 3.5, 7.0], isFinalScene: false });
      api.vfxParallax(htmlNode, sF, { depth: 0.7, rangeX: 12 });
    }
    const htmlTfMatches = (htmlNode.style.transform.match(/translate3d\\(/g) || []).length;

    // applyImpulseTransition: active mid-wipe and clean clear on settled frames
    const stageEl = { style: {} };
    const activeClips = {};
    for (const kind of ["ink-wipe", "paper-slide", "iris-push", "curtain-split", "crossfade"]) {
      applyImpulseTransition(stageEl, { kind, localT: 0.10, dur: 6.0, isFirst: false, isLast: false, fadeDur: 0.26 });
      activeClips[kind] = { clipPath: stageEl.style.clipPath || "", transform: stageEl.style.transform || "", opacity: stageEl.style.opacity || "" };
    }
    applyImpulseTransition(stageEl, { kind: "ink-wipe", localT: 2.0, dur: 6.0, isFirst: false, isLast: false, fadeDur: 0.26 });
    const settled = { clipPath: stageEl.style.clipPath, transform: stageEl.style.transform, opacity: stageEl.style.opacity };

    return {
      sameRef, afterBackdrop, behindForeground, recoveredAfterWipe, multiDistinctOk, sweepChildReused, htmlTfMatches,
      vfxAttr: a3.getAttribute("data-imp-vfx"),
      moteCount: pm.children.length, sprayCount: ps.children.length, burstCount: pb.children.length, trailCount: pt.children.length,
      rippleActiveCount: rActive.children.length, rippleDoneNull: rDone === null,
      loopChildCount, loopAfterInactiveRipple,
      sweepOk: Boolean(sHi && sInk && sScan),
      tfMid, tfMoved, tfEnd, dMid, dEnd, activeClips, settled,
    };
  `);
  const vr = vfxHarness();
  assert.equal(vr.sameRef, true, "vfxAtmosphere must cache per SVG + viewport");
  assert.equal(vr.afterBackdrop, true, "vfxAtmosphere must mount above .imp-backdrop so it is visible");
  assert.equal(vr.behindForeground, true, "vfxAtmosphere without .imp-backdrop (even with nested defs) must mount behind foreground text");
  assert.equal(vr.recoveredAfterWipe, true, "vfxAtmosphere must rebuild cleanly if scene clears svg children");
  assert.equal(vr.multiDistinctOk, true, "Multiple same-mode ripples/sweeps/particles in one parent must not overwrite or detach each other");
  assert.equal(vr.sweepChildReused, true, "vfxSweep must reuse its child SVG nodes in-place across frames");
  assert.ok(vr.htmlTfMatches <= 1, `HTML vfxParallax must never stack translate3d under CSSOM normalization (got ${vr.htmlTfMatches})`);
  assert.equal(vr.vfxAttr, "1", "VFX layers must carry data-imp-vfx=1 for Chrome QA isolation");
  assert.ok(vr.moteCount >= 1 && vr.moteCount <= 24, `vfxParticles must hard-cap <= 24 (got ${vr.moteCount})`);
  assert.ok(vr.sprayCount >= 1 && vr.burstCount >= 1 && vr.trailCount >= 1, "All 4 particle modes must emit visible particles");
  assert.ok(vr.rippleActiveCount >= 1 && vr.rippleDoneNull, "vfxRipple must draw active rings and return null at u=1");
  assert.equal(vr.loopChildCount, 3, `60-frame VFX loop without clearing must reuse its 3 groups (got ${vr.loopChildCount})`);
  assert.equal(vr.loopAfterInactiveRipple, 2, `Inactive vfxRipple must detach cleanly (got ${vr.loopAfterInactiveRipple})`);
  assert.equal(vr.sweepOk, true, "vfxSweep must support highlight, ink, and scan modes");
  assert.ok(vr.tfMid.startsWith("translate(100,50)"), `vfxParallax must preserve base transform (got ${vr.tfMid})`);
  assert.ok(vr.tfMoved.startsWith("translate(240,180) scale(0.85)"), `vfxParallax must track live viewport/slot transform updates (got ${vr.tfMoved})`);
  assert.equal(vr.tfEnd, "translate(240,180) scale(0.85)", `vfxParallax must damp cleanly back to live base transform on final hold (got ${vr.tfEnd})`);
  assert.ok(vr.activeClips["ink-wipe"].clipPath.startsWith("inset("), "ink-wipe must animate clipPath");
  assert.ok(vr.activeClips["curtain-split"].clipPath.startsWith("inset("), "curtain-split must animate clipPath");
  assert.ok(vr.activeClips["paper-slide"].transform.includes("translate3d"), "paper-slide must animate translate3d");
  assert.ok(vr.activeClips["iris-push"].transform.includes("scale("), "iris-push must animate scale");
  assert.equal(vr.settled.clipPath, "", "Settled frame must clear clipPath");
  assert.equal(vr.settled.transform, "", "Settled frame must clear transform");
  assert.equal(vr.settled.opacity, "1", "Settled frame must reach opacity 1");

  // 4. Phrased BGM WAV across ALL 9 themes (editorial & punchy) — zero NaN, audible & non-clipping
  for (const themeId of ALL_THEME_IDS) {
    const vibe = themeId === "pop_zine_brutalist" || themeId === "arcade_hud" ? "punchy" : "editorial";
    const wav = renderBackgroundMusicWav({
      durationSec: 4.5,
      speechEndSec: 3.3,
      themeId,
      cadenceKind: "authentic",
      vibe,
      sampleRate: 22050,
    });
    let maxAbs = 0;
    let sumSq = 0;
    const samples = (wav.length - 44) / 2;
    for (let i = 0; i < samples; i++) {
      const v = wav.readInt16LE(44 + i * 2) / 32768;
      assert.ok(Number.isFinite(v), `Non-finite BGM sample in ${themeId}`);
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, samples));
    assert.ok(rms > 0.004 && maxAbs < 0.99, `Phrased BGM (${themeId}/${vibe}) must be audible & non-clipping (rms=${rms}, peak=${maxAbs})`);
  }

  // 5. Player compiler wires transition + verb-synced Foley + beatVerbs payload, CSP-safe & zero modal overlay
  const bundle = compilePharosEmbedBundle({
    mountId: "vfxcheck",
    title: "VFX & Transition Check",
    themeId: "optical_light_table",
    vibe: "editorial",
    endingArchetype: "systems_zoomout",
    musicMode: "subtle",
    audioSrc: "./narration.mp3",
    durationSec: 12,
    timelineScenes: [
      { id: "s1", layout: "chambers", fnName: "mount_v1", shortLabel: "Hook", beatStarts: [0.2, 2.4, 4.4], beatVerbs: ["draw", "highlight", "flow"], s: 0, e: 6 },
      { id: "s2", layout: "hero-chart", fnName: "mount_v2", shortLabel: "Payoff", beatStarts: [0.2, 2.5, 4.5], beatVerbs: ["simulate", "explode", "settle"], s: 6, e: 12 },
    ],
    mergedChunks: [{ scIdx: 1, s: 6.4, e: 10.8, dispEnd: 10.9, words: [["Quantum", 6.4, 10.8]] }],
    wordMaps: [{}, {}],
    sceneCodes: [
      "function mount_v1(root, api){ return { update(){} }; }",
      "function mount_v2(root, api){ return { update(){} }; }",
    ],
    fnNames: ["mount_v1", "mount_v2"],
  });
  assert.ok(bundle.script.includes("applyImpulseTransition"), "Player must wire applyImpulseTransition");
  assert.ok(bundle.script.includes("playForVerb"), "Player must wire verb-synced playForVerb Foley");
  assert.ok(bundle.script.includes('"beatVerbs":["draw","highlight","flow"]'), "Player DATA.scenes must serialize beatVerbs");
  assert.ok(!/https?:\/\//i.test(bundle.script), "Player script must stay 100% CSP-safe");
  assert.ok(!bundle.markup.includes("vfxcheck_endCard"), "Zero modal end-card overlays allowed");
  new Function(bundle.script);

  // 6. Chrome QA live steady-state frame-time probe + VFX collision & svgNodes exclusion
  if (detectChromeBinary()) {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-vfx-qa-"));
    const pool = await createChromeAuditPool({ maxTabs: 1 });
    try {
      const vfxSceneCode = `function mount_vfx_perf(root, api) {
        const st = api.createStage(root, { fill: "#0b1120", color: "#f8fafc" });
        const svg = st.svg;
        const fxG = api.el("g");
        const txt = api.el("text", { x: 480, y: 260, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#f8fafc" }, "Quantum Phase Lock");
        svg.append(fxG, txt);
        const htmlBox = api.h("div", "position:absolute;left:40px;top:40px;width:24px;height:24px;background:rgba(56,189,248,0.2);transform:scale(1);pointer-events:none;");
        st.htmlLayer.appendChild(htmlBox);
        return {
          update(S) {
            const vp = st.update(S.viewport);
            const cx = vp.w / 2, cy = Math.round(vp.h * 0.45);
            txt.setAttribute("x", String(cx));
            txt.setAttribute("y", String(cy));
            api.vfxAtmosphere(st, { themeId: "optical_light_table", vpId: S.viewport, dark: true, focusX: cx, focusY: cy, focusStrength: 0.45 });
            api.vfxParticles(fxG, { x: cx, y: cy, w: Math.min(320, vp.w - 60), h: 140, count: 16, mode: "motes", color: "#38bdf8", u: 1, clock: S.clock });
            api.vfxRipple(fxG, { cx, cy, u: S.beat(0, 1.5), color: "#2dd4bf", rings: 3, maxR: 38 });
            api.vfxSweep(fxG, { x: cx - 120, y: cy - 18, w: 240, h: 26, u: S.beat(0, 0.9), color: "#38bdf8", mode: "highlight", opacity: 0.25 });
            // Verify real Chrome CSSOM readback never stacks translate3d across repeated HTML parallax updates
            for (let k = 0; k < 3; k++) api.vfxParallax(htmlBox, S, { depth: 0.6, rangeX: 10 });
            if ((htmlBox.style.transform.match(/translate3d\\(/g) || []).length > 1) {
              throw new Error("HTML parallax stacked transform: " + htmlBox.style.transform);
            }
          }
        };
      }`;
      const qa = await pool.auditScene({
        fnName: "mount_vfx_perf",
        sceneCode: vfxSceneCode,
        durationSec: 6.0,
        chunks: [],
        wordMap: {},
        beatStarts: [0.15, 2.5, 4.5],
        layoutId: "editorial-poster",
        qaDir: tmpDir,
        tag: "vfx_perf",
      });
      assert.equal(qa.err, null, `VFX scene must run error-free, got: ${qa.err}`);
      assert.equal(countDomIssues(qa.domDesktop), 0, `Desktop VFX DOM issues: ${JSON.stringify(qa.domDesktop)}`);
      assert.equal(countDomIssues(qa.domTablet), 0, `Tablet VFX DOM issues: ${JSON.stringify(qa.domTablet)}`);
      assert.equal(countDomIssues(qa.domMobile), 0, `Mobile VFX DOM issues: ${JSON.stringify(qa.domMobile)}`);
      assert.equal(qa.domDesktop.textShapeCollisions.length, 0, "data-imp-vfx layers must not trigger false textShapeCollisions");
      assert.ok(qa.svgNodes <= 10, `data-imp-vfx layers must not inflate svgNodes (got ${qa.svgNodes})`);
      assert.ok(typeof qa.avgFrameMs === "number" && qa.avgFrameMs >= 0 && qa.avgFrameMs < 8.0, `Expected steady-state VFX avgFrameMs < 8.0ms, got ${qa.avgFrameMs}ms`);
    } finally {
      await pool.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

// 30. 10x Fast Engine: All 11 Declarative Formats, Live Chrome 0/0/0 QA, Fast Agent Resolver & Warm Audio Daemon Routing
await test("10x Fast Engine: all 11 declarative formats compile CSP-safe, pass Chrome 0/0/0 QA & route warm audio daemon", async () => {
  // 1. Fast scene agent resolver
  assert.equal(resolveFastSceneAgent("claude:opus:low"), "claude:sonnet:low");
  assert.equal(resolveFastSceneAgent("claude:sonnet:low"), "claude:sonnet:low");
  assert.equal(resolveFastSceneAgent("ollama:gemma4:12b"), "ollama:gemma4:12b");
  assert.equal(DECLARATIVE_FORMAT_IDS.length, 11, "All 11 native formats must be supported declaratively");
  assert.ok(CANVAS_SIM_PRESETS.length >= 6, "Expected >= 6 Canvas2D physics presets");

  // 2. Compile ALL 11 formats + verify validateImpulseSceneJs, CSP-safety & Dual-Coding mustShowExact auto-coverage
  const darkTheme = IMPULSE_THEMES.optical_light_table;
  const lightTheme = IMPULSE_THEMES.illustrated_field_manual;
  const sampleSpecs = {
    "editorial-poster": {
      kicker: "1/4 · QUANTUM PHYSICS",
      title: "Waves Cancel Wrong Answers",
      subtitle: "Phases align on the right solution",
      heroMetric: "2^n",
      heroArt: [
        { t: "wave", amp: 32, freq: 2.5, color: "primary", beat: 0 },
        { t: "wave", amp: 32, freq: 2.5, color: "alert", cancel: true, beat: 1 },
        { t: "spike", peakFrac: 0.72, color: "win", beat: 2 },
        { t: "symbol", name: "atom", x: 330, y: 60, size: 32, color: "secondary", beat: 0 },
      ],
      beats: [
        { label: "Parallel states", metric: "2^n", detail: "Amplitudes spread together", color: "primary", beat: 0 },
        { label: "Canceled noise", metric: "0%", detail: "Opposite crests erase", color: "alert", beat: 1 },
        { label: "Amplitude spike", metric: "100x", detail: "Right answer stands tall", color: "win", beat: 2 },
      ],
      gauge: { label: "COHERENCE", states: ["DRIFT", "PHASE", "LOCKED"], from01: 0.25, to01: 0.92, valueText: "92%" },
      stamp: { text: "LOCKED", color: "win", beat: 2 },
      vfx: [{ kind: "particles", mode: "motes", color: "primary", beat: 0 }, { kind: "ripple", color: "win", beat: 2 }],
    },
    "canvas-sim": {
      kicker: "2/4 · INTERFERENCE ENGINE",
      title: "Phase Alignment in Real Time",
      sim: { preset: "wave-interference", primaryLabel: "IN PHASE", secondaryLabel: "CANCELLED", resultEquation: "+0.5 - 0.5 = 0", caption: "Opposite phases flatten noise", paramA: 0.85, paramB: 0.15 },
      beats: [
        { label: "Phase flip", metric: "180 deg", detail: "Crest meets trough", color: "alert", beat: 0 },
        { label: "Peak boost", metric: "2x", detail: "Aligned waves double", color: "win", beat: 1 },
      ],
      vfx: [{ kind: "sweep", mode: "scan", color: "primary", beat: 1 }],
    },
    "depth-cutaway": {
      kicker: "3/4 · CRYOGENIC STACK",
      title: "Inside a 15 Millikelvin Fridge",
      layers: [
        { label: "50 K Shield", metric: "50 K", note: "Blocks infrared heat", color: "primary", beat: 0 },
        { label: "4 K Stage", metric: "4 K", note: "Liquid helium loop", color: "secondary", beat: 1 },
        { label: "15 mK Core", metric: "15 mK", note: "Superconducting qubits", color: "win", beat: 2 },
      ],
    },
    "before-after": {
      kicker: "4/4 · SEARCH VERDICT",
      title: "Classical Brute Force vs Quantum Lock",
      before: {
        title: "CLASSICAL",
        metric: "1,000,000",
        note: "Sequential checks",
        color: "alert",
        bars: [{ label: "Scan", pct: 92, val: "1M steps" }, { label: "Hit", pct: 18, val: "Linear" }],
      },
      after: {
        title: "QUANTUM",
        metric: "1,000",
        note: "Amplitude lock",
        color: "win",
        bars: [{ label: "Steps", pct: 22, val: "1K steps" }, { label: "Peak", pct: 95, val: "Locked" }],
      },
      verdict: { left: "Testing paths one by one", right: "Waves cancel wrong paths first" },
    },
    "sankey-flow": {
      kicker: "PIGMENT ROUTE",
      title: "Berlin Lab to Edo Woodblock",
      sourceLabel: "Prussian Blue",
      totalValue: 100,
      unitPrefix: "",
      unitSuffix: "%",
      flows: [
        { label: "Berlin 1706", val: 45, note: "Synthetic dye born", color: "primary" },
        { label: "Nagasaki Port", val: 30, note: "Dutch trade ships", color: "secondary" },
        { label: "5,000 Prints", val: 25, note: "Edo woodblocks", color: "win" },
      ],
    },
    "spatial-atlas": {
      kicker: "BIOGEOGRAPHY",
      title: "The Invisible Wallace Line",
      nodes: [
        { x: 200, y: 240, label: "Bali", metric: "Asian Fauna", color: "primary", beat: 0 },
        { x: 480, y: 280, label: "35 km Trench", metric: "1,400 m", color: "alert", beat: 1 },
        { x: 760, y: 220, label: "Lombok", metric: "Marsupials", color: "win", beat: 2 },
      ],
      routes: [
        { from: 0, to: 1, label: "Shallow shelf", color: "primary", beat: 0 },
        { from: 1, to: 2, label: "Deep barrier", color: "alert", beat: 1 },
      ],
    },
    "clause-redline": {
      kicker: "LEASE AUDIT",
      title: "Spot Normal Wear vs Damage",
      docTitle: "STANDARD DEPOSIT CLAUSE",
      lines: [
        { text: "Light scuffing and faded paint after 2 years.", highlight: "faded paint", strike: false, note: "Normal wear", color: "win", beat: 0 },
        { text: "Automatic $300 carpet fee regardless of wear.", highlight: "$300 carpet fee", strike: true, note: "Dispute fee", color: "alert", beat: 1 },
        { text: "Itemized invoice required within 21 days.", highlight: "21 days", strike: false, note: "Legal limit", color: "primary", beat: 2 },
      ],
    },
    "hero-chart": {
      kicker: "VOLCANIC WINTER",
      title: "1816 Global Harvest Collapse",
      chartKind: "bar",
      unit: "%",
      series: [
        { label: "1814", value: 100, display: "100%", color: "primary", beat: 0 },
        { label: "1815", value: 88, display: "88%", color: "secondary", beat: 0 },
        { label: "1816", value: 32, display: "32%", color: "alert", beat: 1 },
        { label: "1817", value: 78, display: "78%", color: "win", beat: 2 },
      ],
      beats: [{ label: "Summer drop", metric: "-3 C", detail: "Tambora ash veil", color: "alert", beat: 1 }],
    },
    "incident-diff": {
      kicker: "ENGINE TELEMETRY",
      title: "Imperative Code vs Declarative Spec",
      diffTitle: "stage3-author.mjs",
      rows: [
        { num: 1, kind: "del", code: "14KB raw DOM/SVG JS per scene (190s)" },
        { num: 2, kind: "add", code: "1.1KB declarative spec -> compiler (12s)" },
        { num: 3, kind: "ctx", code: "0/0/0 Chrome QA verified across 3 ratios" },
      ],
      spans: [
        { name: "Stage 3 Author", beforeMs: 190000, afterMs: 14000, color: "win" },
        { name: "Stage 4A Repair", beforeMs: 95000, afterMs: 4000, color: "primary" },
      ],
    },
    "media-spotlight": {
      kicker: "REAL EVIDENCE",
      title: "Macro Stitch Architecture",
      photos: [],
      beats: [
        { label: "Live Loop", metric: "2 Needles", detail: "Interlocks vertically", color: "primary", beat: 0 },
        { label: "Knot Lock", metric: "1 Hook", detail: "Resists unraveling", color: "win", beat: 1 },
      ],
    },
    "chambers": {
      kicker: "SYSTEM ANATOMY",
      title: "Three Parallel Speed Levers",
      chambers: [
        { title: "Unified Director", metric: "1 Pass", detail: "Story + layout locked", symbol: "compass", color: "primary" },
        { title: "Declarative Spec", metric: "1.1 KB", detail: "Zero collision JS", symbol: "layers", color: "secondary" },
        { title: "Warm MLX Audio", metric: "2.5 s", detail: "Resident TTS + ASR", symbol: "waveform", color: "win" },
      ],
    },
  };

  const compiledByLayout = {};
  for (let idx = 0; idx < DECLARATIVE_FORMAT_IDS.length; idx++) {
    const lay = DECLARATIVE_FORMAT_IDS[idx];
    const theme = idx % 2 === 0 ? darkTheme : lightTheme;
    const fnName = `mount_decl_${lay.replace(/[^a-z0-9]/g, "_")}`;
    const injectedAnchor = `ANCHOR_${idx + 1}`;
    const norm = normalizeSceneSpec(sampleSpecs[lay], {
      layout: lay,
      sc: { id: `s${idx + 1}`, shortLabel: `${idx + 1} · Test`, narration: "Sample spoken narration.", mustShowExact: [injectedAnchor] },
      themeSpec: theme,
      vibe: idx % 2 === 0 ? "editorial" : "punchy",
      isFinalScene: lay === "before-after",
    });
    const code = compileSceneSpecToJs({
      spec: norm,
      fnName,
      prefix: `d${idx}_`,
      themeSpec: theme,
      vibe: idx % 2 === 0 ? "editorial" : "punchy",
      isFinalScene: lay === "before-after",
      endingArchetype: "bookend_mirror",
    });
    validateImpulseSceneJs(code, fnName);
    assert.ok(!/https?:\/\//i.test(code), `${lay}: compiled declarative JS must stay 100% CSP-safe`);
    assert.ok(code.includes(injectedAnchor), `${lay}: missing mustShowExact anchor must be auto-injected`);
    compiledByLayout[lay] = { fnName, code, injectedAnchor };
  }

  // Prompt builders return concise structured contracts
  const scenePrompt = buildDeclarativeScenePrompt({
    topicSpec: { title: "Quantum Waves", domain: "Physics", facts: ["2^n states"] },
    sc: { id: "s1", layout: "canvas-sim", shortLabel: "1 · Waves", narration: "Waves align.", mustShowExact: ["2^n"], beats: [{ sentence: "Waves align.", motionVerb: "simulate", action: "wave" }] },
    i: 0,
    totalScenes: 3,
    chosenTheme: darkTheme,
  });
  assert.ok(scenePrompt.includes("canvas-sim") && scenePrompt.includes("2^n"), "Declarative prompt must include layout and mustShowExact");
  const repairPrompt = buildDeclarativeRepairPrompt({ spec: { layout: "canvas-sim", title: "Test" }, issuesSummary: "- shorten title", mustShowExact: ["2^n"], layoutId: "canvas-sim" });
  assert.ok(repairPrompt.includes("shorten title") && repairPrompt.includes("2^n"), "Declarative repair prompt must include issues and mustShowExact");

  // 3. Real Headless Chrome 3-Viewport QA across ALL 11 compiled declarative formats (0/0/0 D/T/M, 0 missing facts, un-ghosted finale, <5ms/frame)
  if (detectChromeBinary()) {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-decl-qa-"));
    const pool = await createChromeAuditPool({ maxTabs: 3 });
    try {
      const checkLayouts = [...DECLARATIVE_FORMAT_IDS];
      const qaResults = await Promise.all(
        checkLayouts.map((lay) => {
          const item = compiledByLayout[lay];
          return pool.auditScene({
            fnName: item.fnName,
            sceneCode: item.code,
            durationSec: 12.0,
            chunks: [],
            wordMap: {},
            beatStarts: [0.2, 4.0, 8.0],
            layoutId: lay,
            mustShowExact: [item.injectedAnchor],
            intakeBudget: "balanced",
            isFinalScene: lay === "before-after",
            endingArchetype: "bookend_mirror",
            autoUnDim: true,
            qaDir: tmpDir,
            tag: `decl_${lay}`,
          });
        })
      );
      for (let k = 0; k < checkLayouts.length; k++) {
        const lay = checkLayouts[k];
        const qa = qaResults[k];
        assert.equal(qa.err, null, `${lay}: Chrome runtime err: ${qa.err}`);
        assert.equal(countDomIssues(qa.domDesktop), 0, `${lay}: Desktop DOM issues: ${JSON.stringify(qa.domDesktop)}`);
        assert.equal(countDomIssues(qa.domTablet), 0, `${lay}: Tablet DOM issues: ${JSON.stringify(qa.domTablet)}`);
        assert.equal(countDomIssues(qa.domMobile), 0, `${lay}: Mobile DOM issues: ${JSON.stringify(qa.domMobile)}`);
        assert.equal(qa.missingFacts.length, 0, `${lay}: missingFacts: ${JSON.stringify(qa.missingFacts)}`);
        assert.ok((qa.visualScore ?? qa.svgNodes) >= 30, `${lay}: visualScore too low (${qa.visualScore ?? qa.svgNodes})`);
        assert.ok(qa.avgFrameMs < 5.0, `${lay}: avgFrameMs too slow (${qa.avgFrameMs}ms)`);
        if (lay === "before-after") {
          assert.equal(qa.finalFrameGhosted, false, "Declarative final scene must never leave the frame ghosted");
        }
      }
      const meanFrameMs = (qaResults.reduce((s, q) => s + Number(q.avgFrameMs || 0), 0) / qaResults.length).toFixed(2);
      console.log(`  [Test 30] Live Chrome QA verified ${checkLayouts.length}/11 declarative formats at 0/0/0 D/T/M, 0 missingFacts (mean=${meanFrameMs}ms/frame)`);
    } finally {
      await pool.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  // Security & edge-case checks on scene-compiler
  assert.throws(() => compileSceneSpecToJs({ spec: { title: "Bad" }, fnName: "bad(); alert(1)" }), /Invalid Impulse scene function name/);
  const hardenedCode = compileSceneSpecToJs({
    spec: { layout: "hero-chart", title: "<!-- <script>alert(1)</script> https://evil.test", series: [{ label: "Zero", value: 0, color: "url(https://evil.test/x)" }] },
    fnName: "mount_safe_check",
    themeSpec: darkTheme,
  });
  assert.ok(!/https?:\/\//i.test(hardenedCode) && !hardenedCode.includes("</script") && !hardenedCode.includes("<!--"), "Compiled JS must strip URLs and escape HTML/script sequences");
  assert.ok(hardenedCode.includes('"value":0'), "Zero numeric data values must be preserved without invention");
  await assert.rejects(() => startLocalAudioDaemon({ host: "0.0.0.0" }), /refuses non-loopback host/);

  // 4. Warm local audio daemon HTTP routing + X-Impulse-Token auth in ttsKokoroBatch & alignBatchWithParakeet
  const daemonHits = [];
  const tmpAudioDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-daemon-test-"));
  const expectedToken = "test_secret_token_1234";
  const server = http.createServer(async (req, res) => {
    if (req.headers["x-impulse-token"] !== expectedToken) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "unauthorized" }));
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
    daemonHits.push(req.url);
    if (req.url === "/tts-batch") {
      // Write a tiny valid 44-byte PCM WAV for each job
      const wavHdr = Buffer.alloc(44 + 480);
      wavHdr.write("RIFF", 0);
      wavHdr.writeUInt32LE(36 + 480, 4);
      wavHdr.write("WAVEfmt ", 8);
      wavHdr.writeUInt32LE(16, 16);
      wavHdr.writeUInt16LE(1, 20);
      wavHdr.writeUInt16LE(1, 22);
      wavHdr.writeUInt32LE(24000, 24);
      wavHdr.writeUInt32LE(48000, 28);
      wavHdr.writeUInt16LE(2, 32);
      wavHdr.writeUInt16LE(16, 34);
      wavHdr.write("data", 36);
      wavHdr.writeUInt32LE(480, 40);
      for (const j of body.jobs || []) {
        await fs.writeFile(j.wavPath, wavHdr);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, sec: 0.01 }));
      return;
    }
    if (req.url === "/align-batch") {
      const results = {};
      for (const p of body.wavPaths || []) {
        results[p] = [{ w: "Quantum", s: 0.1, e: 0.5 }, { w: "wave", s: 0.52, e: 0.9 }];
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, sec: 0.01, results }));
      return;
    }
    res.writeHead(404);
    res.end("{}");
  });
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    const daemonOpts = { audioDaemonUrl: `http://127.0.0.1:${addr.port}`, audioDaemonToken: expectedToken };
    const wavOut = path.join(tmpAudioDir, "daemon_test.wav");
    await ttsKokoroBatch([{ text: "Quantum wave", voice: "af_heart", speed: 1.0, outPath: wavOut }], daemonOpts);
    const st = await fs.stat(wavOut);
    assert.ok(st.size >= 44, "Warm daemon ttsKokoroBatch must produce output WAV");
    const aligned = await alignBatchWithParakeet([wavOut], daemonOpts);
    assert.equal(aligned[wavOut]?.length, 2, "Warm daemon alignBatchWithParakeet must return aligned word timings");
    assert.ok(daemonHits.includes("/tts-batch") && daemonHits.includes("/align-batch"), `Expected both daemon endpoints hit, got: ${JSON.stringify(daemonHits)}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpAudioDir, { recursive: true, force: true }).catch(() => {});
  }
});

await test("Lossless Fast Bespoke Engine: composeScene chrome + HUD zero-leak reuse + surgical diff patches + fast defaults", async () => {
  // 1. --fast defaults MUST preserve bespoke code authoring AND Two-Pass Writers' Room quality!
  const fastOpus = resolveBuildFastDefaults({ fast: true, agent: "claude:opus:low" });
  assert.equal(fastOpus.authorMode, "code", "--fast must default to bespoke code authoring");
  assert.equal(fastOpus.directorMode, "writers-room", "--fast bespoke code must keep Two-Pass Writers' Room default");
  assert.equal(fastOpus.sceneAgentSpec, "claude:opus:low", "--fast must keep Opus for bespoke scene art");
  assert.equal(fastOpus.repairSpec, "claude:sonnet:low", "--fast must use Sonnet for fast surgical diff repairs");

  const fastSonnetArt = resolveBuildFastDefaults({ fast: true, agent: "claude:opus:low", sceneAgent: "claude:sonnet:low" });
  assert.equal(fastSonnetArt.authorMode, "code");
  assert.equal(fastSonnetArt.sceneAgentSpec, "claude:sonnet:low");

  const optInDecl = resolveBuildFastDefaults({ fast: true, agent: "claude:opus:low", authorMode: "declarative" });
  assert.equal(optInDecl.authorMode, "declarative");
  assert.equal(optInDecl.directorMode, "unified", "opt-in declarative --fast may use unified director");
  assert.equal(optInDecl.sceneAgentSpec, "claude:sonnet:low");

  const standard = resolveBuildFastDefaults({ agent: "claude:opus:low" });
  assert.equal(standard.authorMode, "code");
  assert.equal(standard.directorMode, "writers-room");
  assert.equal(standard.repairSpec, "claude:opus:low");
  assert.equal(standard.storySpec, "claude:opus:low");

  const splitStory = resolveBuildFastDefaults({ agent: "claude:opus:low", storyAgent: "agy:gemini-2.5-pro:low" });
  assert.equal(splitStory.storySpec, "agy:gemini-2.5-pro:low");
  assert.equal(splitStory.directorSpec, "claude:opus:low");
  assert.equal(parseAgentSpec("agy").provider, "agy");
  assert.equal(resolveModelPricing("agy:default").billingMode, "subscription-cli");

  // 2. Surgical search/replace diff patching: verbatim unique edits + fail-closed rejection on ambiguous/missing/oversized edits
  const sampleCode = `function mount_demo_s1(root, api) {
  const titleY = 18;
  const labelText = "5,000-8,000 prints";
  return { update(S) { const b0 = S.beat(0); api.composeScene(root, {}); } };
}`;
  const patched = applySurgicalPatches(sampleCode, {
    patches: [
      { find: "const titleY = 18;", replace: "const titleY = 26;" },
      { find: '"5,000-8,000 prints"', replace: '"5,000–8,000 prints"' },
    ],
  });
  assert.equal(patched.appliedCount, 2);
  assert.ok(patched.code.includes("const titleY = 26;") && patched.code.includes('"5,000–8,000 prints"'));
  assert.throws(() => applySurgicalPatches(sampleCode, []), /non-empty array/);
  assert.throws(() => applySurgicalPatches(sampleCode, [{ find: "does not exist", replace: "x" }]), /not found verbatim/);
  assert.throws(() => applySurgicalPatches("foo bar foo", [{ find: "foo", replace: "baz" }]), /multiple locations/);
  assert.throws(() => applySurgicalPatches("aaa", [{ find: "aa", replace: "bb" }]), /multiple locations/);
  assert.throws(() => applySurgicalPatches(sampleCode, [{ find: "const titleY = 18;", replace: "const titleY = 18;" }]), /no-op/);
  assert.throws(
    () => applySurgicalPatches(sampleCode, Array.from({ length: 13 }, () => ({ find: "a", replace: "b" }))),
    /exceeded safety cap/
  );

  // 2b. Balanced-brace extractFunctionJs strips leading prose, markdown fences, trailing commentary, and duplicate copies safely
  const noisyRaw = [
    "Here is the scene implementation:",
    "```javascript",
    "function mount_demo_s1(root, api) {",
    '  const a = "brace } in string and \\"quoted\\"";',
    "  const re = /[\"'{}]/g; // comment with }",
    "  /* block comment } */",
    "  const msg = `val=${({ k: '}' }).k}`;",
    "  return { update(S) { return a + re.source + msg; } };",
    "}",
    "```",
    "JavaScript",
    "function mount_demo_s1(root, api) { return { update() {} }; }",
    "Notes: duplicate copy should be stripped.",
  ].join("\n");
  const extracted = extractFunctionJs(noisyRaw, "mount_demo_s1");
  assert.ok(extracted.startsWith("function mount_demo_s1(root, api) {"), "extractFunctionJs should start at target function");
  assert.ok(extracted.endsWith("}"), "extractFunctionJs should stop at the first balanced closing brace");
  assert.equal((extracted.match(/function mount_demo_s1\(/g) || []).length, 1, "extractFunctionJs must strip duplicate function copies");
  assert.ok(!extracted.includes("JavaScript") && !extracted.includes("Notes:"), "extractFunctionJs must strip trailing prose");
  assert.doesNotThrow(() => new Function(`${extracted}; return mount_demo_s1;`)(), "Extracted function must compile cleanly");
  // Must not match prefix-similar function name mount_demo_s10 when searching for mount_demo_s1
  const prefixedRaw = "function mount_demo_s10() { return 10; }\nfunction mount_demo_s1() { return 1; }\nTrailing text";
  assert.equal(extractFunctionJs(prefixedRaw, "mount_demo_s1"), "function mount_demo_s1() { return 1; }");

  // 3. Zero-leak HUD DOM slot reuse in casualGauge, stampSlam, and liveTicker (eliminates 60fps duplicate-node Chrome QA failures!)
  const hudReuseOk = new Function(`
    function makeNode(tag) {
      return {
        tagName: tag, namespaceURI: "svg", attrs: {}, style: {}, children: [], parentNode: null,
        get firstChild() { return this.children[0] || null; },
        get nextSibling() {
          if (!this.parentNode) return null;
          const idx = this.parentNode.children.indexOf(this);
          return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
        },
        hasAttribute(k) { return k in this.attrs; },
        getAttribute(k) { return this.attrs[k] ?? ""; },
        setAttribute(k, v) { this.attrs[k] = String(v); },
        removeAttribute(k) { delete this.attrs[k]; },
        appendChild(ch) { if (ch.parentNode) ch.parentNode.removeChild(ch); ch.parentNode = this; this.children.push(ch); return ch; },
        append(...items) { for (const ch of items) this.appendChild(ch); },
        insertBefore(ch, ref) { if (ch.parentNode) ch.parentNode.removeChild(ch); ch.parentNode = this; const idx = ref ? this.children.indexOf(ref) : -1; if (idx >= 0) this.children.splice(idx, 0, ch); else this.children.push(ch); return ch; },
        removeChild(ch) { const idx = this.children.indexOf(ch); if (idx >= 0) this.children.splice(idx, 1); ch.parentNode = null; return ch; },
        querySelector() { return null; },
      };
    }
    const document = { createElementNS: (_ns, tag) => makeNode(tag), createElement: (tag) => makeNode(tag) };
    ${MOTION_KIT_BROWSER_SOURCE}
    const api = createImpulseApi("svg");
    const svg = makeNode("svg");
    for (let f = 0; f < 30; f++) {
      makeImpulseTimingState(api, { localT: f * 0.2, dur: 10, clock: f * 0.2, wordMap: {}, beatStarts: [0.2, 3.5, 7.0] });
      api.casualGauge(svg, { x: 700, y: 18, w: 236, h: 52, label: "SUMMER AUDIT", value01: 0.72, states: ["OK", "WARN", "NO SUMMER"] });
      api.stampSlam(svg, { text: "ONE TOO MANY!", x: 640, y: 320, u: f < 25 ? 0.9 : 0.0 });
      api.liveTicker(svg, { x: 24, y: 24, label: "PRINTS", valueText: String(f * 100) });
    }
    // At frame 29, stampSlam u=0.0 must detach its node, leaving ONLY 1 gauge + 1 ticker = 2 children (zero leak!)
    return svg.children.length;
  `)();
  assert.equal(hudReuseOk, 2, `Expected exactly 2 HUD children after 30 frames (1 gauge + 1 ticker, 0 leaked duplicates), got ${hudReuseOk}`);

  // 4. Live Headless Chrome 3-Viewport QA of bespoke editorial art built with api.composeScene
  const bespokeCode = `function mount_compose_test_s1(root, api) {
  const sc = api.composeScene(root, {
    fill: "#faf5e8",
    color: "#1c1917",
    dark: false,
    themeId: "illustrated_field_manual",
    accent: "#0f3d6e",
    serif: true,
    kicker: "PLATE 01 · PIGMENT BIOGRAPHY",
    title: "1 · The Foreign Blue Born in Berlin",
    gauge: { label: "BLUE DEPTH", states: ["FADED", "RICH", "VIVID"], style: "telemetry", dark: false },
    verdict: { text: "Berlin, 1706 — synthetic iron blue reached Nagasaki", accent: "#0f3d6e" },
  });
  const pWave = api.artPanel(sc.bodyG, { vbW: 360, vbH: 220, clip: true });
  const pFlask = api.artPanel(sc.bodyG, { vbW: 240, vbH: 220, clip: true });
  const linkArc = api.el("path", { fill: "none", stroke: "#0f3d6e", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
  sc.bodyG.appendChild(linkArc);
  const wavePath = api.el("path", { d: "M 18 148 Q 130 22, 248 76 T 342 138", fill: "none", stroke: "#0f3d6e", "stroke-width": 5, "stroke-linecap": "round" });
  const crestSub = api.el("path", { d: "M 18 148 Q 130 22, 248 76 T 342 138 L 342 184 L 18 184 Z", fill: "rgba(15,61,110,0.14)", stroke: "#0f3d6e", "stroke-width": 2 });
  const waveLbl = api.el("text", { x: 180, y: 206, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#1c1917" }, "Prussian Blue");
  pWave.g.append(crestSub, wavePath, waveLbl);
  const flaskBody = api.el("path", { d: "M 108 42 L 108 78 L 76 138 Q 120 156, 164 138 L 132 78 L 132 42 Z", fill: "rgba(15,61,110,0.22)", stroke: "#1c1917", "stroke-width": 2.4 });
  const flaskTag = api.el("text", { x: 120, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#0f3d6e" }, "Berlin, 1706");
  const drop = api.el("circle", { cx: 120, cy: 112, r: 7, fill: "#0f3d6e" });
  pFlask.g.append(flaskBody, drop, flaskTag);
  return {
    update(S) {
      const { mob, body, b0, b1, b2 } = sc.update(S, {
        gauge: { value01: api.lerp(0.25, 0.92, api.easeInOut(S.p)), valueText: "1706" },
      });
      sc.stamp({ text: "BY ACCIDENT", x: mob ? body.cx : body.right - 98, y: mob ? body.bottom - 26 : body.y + 34, u: b1, color: "#b23a2a" });
      pWave.place(mob
        ? { x: body.x, y: body.y + 8, w: body.w, h: body.h * 0.44, u: b0 }
        : { x: body.x, y: body.y + 12, w: body.w * 0.56, h: body.h - 24, u: b0 });
      pFlask.place(mob
        ? { x: body.x, y: body.y + body.h * 0.48, w: body.w, h: body.h * 0.42, u: b1 }
        : { x: body.x + body.w * 0.58, y: body.y + 18, w: body.w * 0.40, h: body.h - 30, u: b1 });
      const ptA = pWave.toStage(mob ? 180 : 340, mob ? 175 : 110);
      const ptB = pFlask.toStage(mob ? 120 : 88, mob ? 42 : 110);
      linkArc.setAttribute("d", "M " + ptA.x + " " + ptA.y + " Q " + ((ptA.x + ptB.x) / 2).toFixed(1) + " " + (Math.min(ptA.y, ptB.y) - 18).toFixed(1) + " " + ptB.x + " " + ptB.y);
      api.drawPath(linkArc, b1);
      api.drawPath(wavePath, b0);
      drop.setAttribute("cy", (112 + Math.sin(S.clock * 2.4) * 5).toFixed(1));
      api.focusLayer(pWave.g, S, 0, { dimOpacity: 0.22, dy: 0 });
      api.focusLayer(pFlask.g, S, 1, { dimOpacity: 0.22, dy: 0 });
      api.vfxParticles(sc.fxBackG, { id: "motes", x: body.cx, y: body.cy, w: body.w * 0.8, h: body.h * 0.7, count: 10, color: "#0f3d6e", u: b2, clock: S.clock });
    }
  };
}`;
  validateImpulseSceneJs(bespokeCode, "mount_compose_test_s1");
  if (detectChromeBinary()) {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-compose-qa-"));
    const pool = await createChromeAuditPool({ maxTabs: 1 });
    try {
      const qa = await pool.auditScene({
        fnName: "mount_compose_test_s1",
        sceneCode: bespokeCode,
        durationSec: 12.0,
        chunks: [],
        wordMap: {},
        beatStarts: [0.2, 4.0, 8.0],
        layoutId: "editorial-poster",
        mustShowExact: ["Berlin, 1706", "Prussian Blue"],
        intakeBudget: "balanced",
        isFinalScene: true,
        endingArchetype: "bookend_mirror",
        autoUnDim: true,
        qaDir: tmpDir,
        tag: "compose_test",
      });
      assert.equal(qa.err, null, `composeScene Chrome runtime err: ${qa.err}`);
      assert.equal(countDomIssues(qa.domDesktop), 0, `composeScene Desktop DOM issues: ${JSON.stringify(qa.domDesktop)}`);
      assert.equal(countDomIssues(qa.domTablet), 0, `composeScene Tablet DOM issues: ${JSON.stringify(qa.domTablet)}`);
      assert.equal(countDomIssues(qa.domMobile), 0, `composeScene Mobile DOM issues: ${JSON.stringify(qa.domMobile)}`);
      assert.equal(qa.missingFacts.length, 0, `composeScene missingFacts: ${JSON.stringify(qa.missingFacts)}`);
      assert.equal(qa.finalFrameGhosted, false, "composeScene final scene must un-dim cleanly");
      assert.ok(qa.avgFrameMs < 3.0, `composeScene avgFrameMs too slow (${qa.avgFrameMs}ms)`);
      console.log(`  [Test 31] Live Chrome QA verified api.composeScene + artPanel.toStage() bespoke scene at 0/0/0 D/T/M, 0 missingFacts (${qa.avgFrameMs}ms/frame)`);
    } finally {
      await pool.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

await test("Hardened Chrome QA catches >44px stroke-through-text, polygon badge overflow, open-pan mobile clip & rushed final scenes", async () => {
  // 1. Rushed final scene guard (<24 words on 3+ scene script)
  const rushedScript = {
    coreThesis: "Synthetic Prussian Blue made Hokusai's cheap woodblock print famous worldwide.",
    scenes: [
      { id: "s1", narration: "You know this wave, but it isn't a painting. In 1831, seventy-year-old Hokusai stamped five thousand cheap copies for two bowls of noodles. How did a bargain print conquer the world?", mustShowExact: ["1831", "5,000 prints"] },
      { id: "s2", narration: "Traditional indigo faded fast, while Prussian Blue invented accidentally in Berlin in 1706 sailed through Nagasaki on Dutch ships and stayed electric forever.", mustShowExact: ["1706", "Prussian Blue"] },
      { id: "s3", narration: "Then the print reached Paris. It changed Western art forever.", mustShowExact: ["Paris"] },
    ],
  };
  const rushedAudit = auditScriptAntiSlop(rushedScript, { facts: ["1831", "1706"] }, { vibe: "editorial", intakeBudget: "balanced" });
  assert.ok(rushedAudit.issues.some((x) => /Final scene is rushed/i.test(x)), `Expected rushed final scene issue, got: ${JSON.stringify(rushedAudit.issues)}`);

  // 2. cameraFollow mobile viewBox clamp keeps vh <= worldH (zero empty bottom void!)
  const camCheck = new Function(`
    const svg = { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } };
    ${MOTION_KIT_BROWSER_SOURCE}
    const api = createImpulseApi("svg");
    const box = api.cameraFollow(svg, { cx: 800, cy: 650, zoom: 1.0, mobileZoom: 1.0, worldW: 1600, worldH: 900, viewport: "mobile" });
    return box;
  `)();
  assert.ok(camCheck.vh <= 900.01 && camCheck.vx >= 0 && camCheck.vy >= 0 && camCheck.vy + camCheck.vh <= 900.01, `Mobile cameraFollow overflowed world bounds: ${JSON.stringify(camCheck)}`);

  // 3. Real Headless Chrome verification of the 3 newly closed QA blind spots
  if (detectChromeBinary()) {
    const defectiveCode = `function mount_qa_blindspot_s1(root, api) {
  const sc = api.composeScene(root, { fill: "#faf5e8", color: "#1c1917", dark: false, title: "QA Blind Spot Probe", kicker: "TEST" });
  // Defect A: 220px open stroke curve slashing directly across text
  const banner = api.el("rect", { x: 260, y: 310, width: 420, height: 54, rx: 3, fill: "#1c1917" });
  const bannerTxt = api.el("text", { x: 470, y: 343, "text-anchor": "middle", "font-size": 16, "font-weight": 700, fill: "#ffffff" }, "Berlin blue went east, returned west");
  const slashCurve = api.el("path", { d: "M 270 340 Q 380 326 490 342", fill: "none", stroke: "#3b82f6", "stroke-width": 3.5 });
  // Defect B: Text poking past a stroked <polygon> flag border
  const flagPoly = api.el("polygon", { points: "120,160 180,160 180,186 120,186 112,173", fill: "#faf5e8", stroke: "#1f3f8f", "stroke-width": 1.8 });
  const flagTxt = api.el("text", { x: 124, y: 178, "font-size": 14, "font-weight": 700, fill: "#1f3f8f" }, "1706 · Berlin");
  sc.bodyG.append(banner, bannerTxt, slashCurve, flagPoly, flagTxt);
  return {
    update(S) {
      sc.update(S, {});
      api.drawPath(slashCurve, S.beat(0, 0.5));
    }
  };
}`;
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-qa-blindspots-"));
    const pool = await createChromeAuditPool();
    try {
      const qa = await pool.auditScene({
        fnName: "mount_qa_blindspot_s1",
        sceneCode: defectiveCode,
        durationSec: 6.0,
        chunks: [],
        wordMap: {},
        beatStarts: [0.1, 2.0, 4.0],
        layoutId: "editorial-poster",
        mustShowExact: ["1706 · Berlin"],
        qaDir: tmpDir,
        tag: "blindspots",
      });
      assert.ok(
        qa.domDesktop.textShapeCollisions.some((x) => x.kind === "stroke-through-text"),
        `Expected stroke-through-text catch on Desktop, got: ${JSON.stringify(qa.domDesktop.textShapeCollisions)}`
      );
      assert.ok(
        qa.domDesktop.borderCrossings.some((x) => x.kind === "text-badge-border"),
        `Expected text-badge-border catch on Desktop, got: ${JSON.stringify(qa.domDesktop.borderCrossings)}`
      );
    } finally {
      await pool.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

await test("Stage 0 Context Rebuilder & Multi-Part Series Engine: auto-split calibration, parallel build & CSP-safe series.html", async () => {
  assert.equal(normalizeSplitMode("auto"), "auto");
  assert.equal(normalizeSplitMode("single"), "single");
  assert.equal(normalizeSplitMode("parts"), "series");

  // 1. Concise single-mechanism topic stays 1 complete video (zero Stage 0 split overhead)
  const mortgage = JSON.parse(await fs.readFile(path.resolve("examples/domains/topic_finance_mortgage.json"), "utf8"));
  const mortgageScope = analyzeStoryScope(mortgage, { splitMode: "auto" });
  assert.equal(mortgageScope.shouldSplit, false, "Concise mortgage amortization topic should stay 1 video");
  assert.equal(mortgageScope.recommendedEpisodes, 1);

  // 2. Cohesive 5-fact Great Wave stays 1 unified video under --split auto, and splits cleanly under --split series
  const greatWave = JSON.parse(await fs.readFile(path.resolve("examples/domains/topic_art_great_wave.json"), "utf8"));
  const gwScope = analyzeStoryScope(greatWave, { splitMode: "auto" });
  assert.equal(gwScope.shouldSplit, false, "Cohesive 5-fact Great Wave topic should stay 1 complete video under auto");
  assert.equal(gwScope.recommendedEpisodes, 1);

  const gwSeries = analyzeStoryScope(greatWave, { splitMode: "series" });
  assert.equal(gwSeries.shouldSplit, true, "--split series must divide Great Wave into 2+ episodes on demand");
  assert.equal(gwSeries.recommendedEpisodes, 2);

  const forcedSingle = analyzeStoryScope(greatWave, { splitMode: "single" });
  assert.equal(forcedSingle.shouldSplit, false, "--split single must override auto-split");

  const longReportScope = analyzeStoryScope({
    id: "long_report",
    title: "Distributed Consensus Architecture",
    facts: ["Fact 1", "Fact 2", "Fact 3", "Fact 4"],
    _ingestMeta: { rawWordCount: 1400, sectionCount: 5 },
  }, { splitMode: "auto" });
  assert.equal(longReportScope.shouldSplit, true, "Long multi-section ingested report must auto-split");

  // 3. Stage 0 prompt passes clean-room reference-IP hygiene
  const prompt = buildContextRebuilderPrompt(greatWave, gwSeries, { maxEpisodes: 3, splitMode: "series", vibe: "editorial" });
  assertReferenceFree(prompt, "test_context_rebuilder_prompt");

  // 4. Offline deterministic Context Rebuilder + buildImpulseSeries parallel orchestrator + CSP-safe series.html
  const plan = await rebuildContextAndPlanSeries(greatWave, { splitMode: "series", offline: true });
  assert.equal(plan.mode, "series");
  assert.equal(plan.episodes.length, 2);
  assert.equal(plan.episodes[0].preferredThemeId, plan.episodes[1].preferredThemeId, "All series episodes must lock the same visual world");
  assert.ok(plan.episodes[0].seriesContext.bridgeToNext.length > 0, "Episode 1 should include a bridgeToNext spark");
  assert.equal(plan.episodes[1].seriesContext.bridgeToNext, "", "Final episode must not leave a trailing bridge");
  assert.equal(
    plan.episodes.reduce((sum, e) => sum + e.facts.length, 0),
    greatWave.facts.length,
    "Deterministic series partition must preserve all verified facts without dropping any"
  );

  const tmpSeriesDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-series-test-"));
  try {
    const builtIds = [];
    const seriesManifest = await buildImpulseSeries(greatWave, {
      outDir: tmpSeriesDir,
      split: "series",
      offline: true,
      seriesConcurrency: 2,
      _episodeBuilder: async (epTopic, epOpts) => {
        builtIds.push(epTopic.id);
        await fs.mkdir(epOpts.outDir, { recursive: true });
        const pHtml = path.join(epOpts.outDir, "player.html");
        await fs.writeFile(pHtml, "<!doctype html><title>ep</title>", "utf8");
        return {
          id: epTopic.id,
          title: epTopic.title,
          durationSec: 58.4,
          totalWallSec: 1.2,
          verification: { passed: true, desktopIssues: 0, tabletIssues: 0, mobileIssues: 0, missingFacts: 0 },
          outputs: { playerHtml: pHtml, thumbnail16x9Path: null },
        };
      },
    });
    assert.equal(seriesManifest.mode, "series");
    assert.equal(seriesManifest.episodeCount, 2);
    assert.equal(seriesManifest.verification.passed, true);
    assert.equal(builtIds.length, 2);
    const seriesHtml = await fs.readFile(seriesManifest.outputs.seriesHtml, "utf8");
    assert.ok(seriesHtml.includes("./ep1/player.html") && seriesHtml.includes("./ep2/player.html"), "series.html must link both episode players");
    assert.ok(!/https?:\/\/|fetch\(|XMLHttpRequest/.test(seriesHtml), "series.html must be 100% CSP-safe with zero external URLs");
    const standaloneCheck = compileSeriesPlayerHtml({ seriesTitle: "Test Series", episodes: [{ episodeNumber: 1, title: "Part 1", durationSec: 50, playerSrc: "./ep1/player.html" }] });
    assert.ok(standaloneCheck.includes("Test Series") && standaloneCheck.includes("impulse:ended"));
  } finally {
    await fs.rm(tmpSeriesDir, { recursive: true, force: true }).catch(() => {});
  }
});

// 34. Fail-Closed 5-Gate Blind A/B Multimodal Eval Gate (Visual + Storyline + MP4 Video/Audio + Pixel/Audio Telemetry)
await test("Blind A/B Multimodal Eval Gate: independent Visual, Storyline & MP4 Video/Audio gates + pixel/audio telemetry", async () => {
  assert.equal(EVAL_VISUAL_AXES.length, 3);
  assert.equal(EVAL_STORY_AXES.length, 3);
  assert.equal(EVAL_MOTION_AUDIO_AXES.length, 2);
  assert.equal(EVAL_RUBRIC_AXES.length, 7);

  // Deterministic seeded assignment & slot symmetry
  const sA = assignBlindAbSlots({ goldenDir: "/tmp/gold", candidateDir: "/tmp/cand", seed: 101 });
  const sB = assignBlindAbSlots({ goldenDir: "/tmp/gold", candidateDir: "/tmp/cand", seed: 101 });
  assert.equal(sA.goldenSlot, sB.goldenSlot);
  assert.notEqual(sA.goldenSlot, sA.candidateSlot);
  let sawA = false, sawB = false;
  for (let i = 0; i < 30; i++) {
    const a = assignBlindAbSlots({ goldenDir: "/tmp/gold", candidateDir: "/tmp/cand", seed: `seed_${i}` });
    if (a.goldenSlot === "A") sawA = true;
    if (a.goldenSlot === "B") sawB = true;
  }
  assert.ok(sawA && sawB, "Blind A/B randomization must span both A and B slot orders");

  // Both Visual+Story AND MP4 Video+Audio judge prompts must stay 100% blind & IP-free
  const bA = { deskSheetPath: "/tmp/a_d.jpg", mobSheetPath: "/tmp/a_m.jpg", mp4Path: "/tmp/preview_A.mp4", durationSec: "77.6", sceneCount: 4, scriptText: "Scene 1: Test" };
  const bB = { deskSheetPath: "/tmp/b_d.jpg", mobSheetPath: "/tmp/b_m.jpg", mp4Path: "/tmp/preview_B.mp4", durationSec: "72.4", sceneCount: 4, scriptText: "Scene 1: Test" };
  const prompt = buildBlindAbJudgePrompt({ bundleA: bA, bundleB: bB, topicTitle: "The Great Wave" });
  const mp4Prompt = buildBlindMp4JudgePrompt({ bundleA: bA, bundleB: bB, topicTitle: "The Great Wave" });
  assert.ok(!/\bgolden\b|\bcandidate\b/i.test(prompt), "Visual+Story blind prompt must never leak golden/candidate labels");
  assert.ok(!/\bgolden\b|\bcandidate\b/i.test(mp4Prompt), "MP4 video+audio blind prompt must never leak golden/candidate labels");
  assert.ok(prompt.includes("hookAndPurpose") && prompt.includes("causalClarityAndComprehension") && prompt.includes("endingSatisfaction"));
  assert.ok(mp4Prompt.includes("motionAndVisualSync") && mp4Prompt.includes("audioPacingAndDelivery"));
  assertReferenceFree(prompt, "test_blind_ab_prompt");
  assertReferenceFree(mp4Prompt, "test_blind_mp4_prompt");

  const assign = {
    A: { role: "golden", dir: "/tmp/gold" },
    B: { role: "candidate", dir: "/tmp/cand" },
    goldenSlot: "A",
    candidateSlot: "B",
  };

  // Case 1: Pretty visuals (9.2) CANNOT hide a weak/disconnected storyline (5.8) — Story Gate fails closed!
  const weakStoryVerdict = evaluateBlindAbVerdict(
    {
      winner: "B",
      visualWinner: "B",
      storyWinner: "A",
      margin: "narrow",
      scores: {
        A: { visualRichnessAndFullBleed: 7.8, heroSubjectClarity: 8.0, alignmentAndPolish: 7.8, hookAndPurpose: 8.4, causalClarityAndComprehension: 8.2, endingSatisfaction: 8.0, overallWatchability: 8.0 },
        B: { visualRichnessAndFullBleed: 9.2, heroSubjectClarity: 9.4, alignmentAndPolish: 9.0, hookAndPurpose: 6.2, causalClarityAndComprehension: 5.8, endingSatisfaction: 6.0, overallWatchability: 8.1 },
      },
      criticalFlaws: { A: [], B: [] },
      verdictReason: "B looks gorgeous visually but its storyline feels disconnected.",
    },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(weakStoryVerdict.candidatePassed, false, "Weak story must fail closed even when visuals win");
  assert.equal(weakStoryVerdict.gates.visual, true);
  assert.equal(weakStoryVerdict.gates.story, false);

  // Case 2: Strong story (9.0) CANNOT hide washed-out visuals (4.5) — Visual Gate fails closed!
  const weakVisualVerdict = evaluateBlindAbVerdict(
    {
      winner: "A",
      visualWinner: "A",
      storyWinner: "B",
      margin: "clear",
      scores: {
        A: { visualRichnessAndFullBleed: 8.2, heroSubjectClarity: 8.4, alignmentAndPolish: 8.0, hookAndPurpose: 7.8, causalClarityAndComprehension: 7.8, endingSatisfaction: 7.6, overallWatchability: 8.0 },
        B: { visualRichnessAndFullBleed: 4.5, heroSubjectClarity: 4.8, alignmentAndPolish: 6.5, hookAndPurpose: 9.0, causalClarityAndComprehension: 8.8, endingSatisfaction: 8.8, overallWatchability: 6.2 },
      },
      criticalFlaws: { A: [], B: ["Washed-out 20%-opacity ghost wireframe"] },
      verdictReason: "B tells a great story but visuals are washed-out wireframes.",
    },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(weakVisualVerdict.candidatePassed, false);
  assert.equal(weakVisualVerdict.gates.story, true);
  assert.equal(weakVisualVerdict.gates.visual, false);

  // Case 3: Visual+Story pass, AND MP4 Video+Audio pass -> candidatePassed === true!
  const strongVisualStory = {
    winner: "B",
    visualWinner: "B",
    storyWinner: "B",
    margin: "clear",
    scores: {
      A: { visualRichnessAndFullBleed: 7.6, heroSubjectClarity: 8.0, alignmentAndPolish: 7.6, hookAndPurpose: 7.8, causalClarityAndComprehension: 7.8, endingSatisfaction: 7.4, overallWatchability: 7.7 },
      B: { visualRichnessAndFullBleed: 8.6, heroSubjectClarity: 8.8, alignmentAndPolish: 8.4, hookAndPurpose: 8.6, causalClarityAndComprehension: 8.5, endingSatisfaction: 8.4, overallWatchability: 8.6 },
    },
    criticalFlaws: { A: [], B: [] },
    polishNotes: { A: [], B: ["Minor tweak"] },
    verdictReason: "B wins clearly on both visual richness and cohesive storytelling.",
  };
  const strongMp4Verdict = {
    winner: "B",
    margin: "clear",
    scores: {
      A: { motionAndVisualSync: 7.8, audioPacingAndDelivery: 7.6, hookAndPurpose: 7.8, causalClarityAndComprehension: 7.7, endingSatisfaction: 7.5, overallWatchability: 7.7 },
      B: { motionAndVisualSync: 8.6, audioPacingAndDelivery: 8.5, hookAndPurpose: 8.7, causalClarityAndComprehension: 8.6, endingSatisfaction: 8.5, overallWatchability: 8.6 },
    },
    criticalVideoAudioFlaws: { A: [], B: [] },
    polishNotes: { A: [], B: [] },
    verdictReason: "B's 60fps animation, vocal pacing, and plagal ending land seamlessly.",
  };
  const allPass = evaluateBlindAbVerdict(strongVisualStory, assign, {
    candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 },
    rawVideoJudge: strongMp4Verdict,
  });
  assert.equal(allPass.candidatePassed, true);
  assert.equal(allPass.gates.visual, true);
  assert.equal(allPass.gates.story, true);
  assert.equal(allPass.gates.motionAudio, true);
  assert.equal(allPass.gates.qa, true);

  // Case 4: Desynced/clipping MP4 video+audio fails closed even when still+script won!
  const badMp4Verdict = {
    ...strongMp4Verdict,
    winner: "A",
    scores: {
      ...strongMp4Verdict.scores,
      B: { motionAndVisualSync: 5.5, audioPacingAndDelivery: 5.2, hookAndPurpose: 8.2, causalClarityAndComprehension: 8.0, endingSatisfaction: 7.8, overallWatchability: 6.2 },
    },
    criticalVideoAudioFlaws: { A: [], B: ["Narration clips mid-sentence at 0:42 and scene freezes for 3s"] },
  };
  const mp4Fail = evaluateBlindAbVerdict(strongVisualStory, assign, {
    candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 },
    rawVideoJudge: badMp4Verdict,
  });
  assert.equal(mp4Fail.candidatePassed, false, "MP4 audio/motion regression must fail closed even if stills passed");
  assert.equal(mp4Fail.gates.visual, true);
  assert.equal(mp4Fail.gates.story, true);
  assert.equal(mp4Fail.gates.motionAudio, false);

  // Case 5: Even winning Visual+Story+MP4 fails closed if Chrome QA > 0 OR missing (qa-null)
  const qaFailVerdict = evaluateBlindAbVerdict(strongVisualStory, assign, {
    candidateQa: { deskIssues: 1, tabIssues: 0, mobIssues: 0 },
    rawVideoJudge: strongMp4Verdict,
  });
  assert.equal(qaFailVerdict.candidatePassed, false);
  assert.equal(qaFailVerdict.gates.qa, false);

  const qaNullVerdict = evaluateBlindAbVerdict(strongVisualStory, assign, { candidateQa: null });
  assert.equal(qaNullVerdict.candidatePassed, false, "Missing Chrome QA (null) must fail closed");
  assert.equal(qaNullVerdict.gates.qa, false);

  // Case 6: Malformed / partial judge payloads MUST fail closed (zero silent pass loopholes!)
  const onlyWatch = evaluateBlindAbVerdict(
    { winner: "B", scores: { A: { overallWatchability: 7 }, B: { overallWatchability: 9 } }, criticalFlaws: { A: [], B: [] } },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(onlyWatch.candidatePassed, false, "Partial scores (only overallWatchability) must fail closed");

  const omitWeak = evaluateBlindAbVerdict(
    {
      ...strongVisualStory,
      scores: {
        A: strongVisualStory.scores.A,
        B: { ...strongVisualStory.scores.B, endingSatisfaction: "n/a" },
      },
    },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(omitWeak.candidatePassed, false, "Omitted/non-numeric weak axis must fail closed");

  const emptyVideo = evaluateBlindAbVerdict(strongVisualStory, assign, {
    candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 },
    rawVideoJudge: {},
  });
  assert.equal(emptyVideo.candidatePassed, false, "Empty rawVideoJudge ({}) must fail closed");

  const stringFlaws = evaluateBlindAbVerdict(
    { ...strongVisualStory, criticalFlaws: { A: [], B: "slashed text" } },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(stringFlaws.candidatePassed, false, "Non-array criticalFlaws string must fail closed");

  const badWinner = evaluateBlindAbVerdict(
    { ...strongVisualStory, winner: "Video B" },
    assign,
    { candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } }
  );
  assert.equal(badWinner.candidatePassed, false, "Non-canonical winner string ('Video B') must fail closed");

  const pendingVideo = evaluateBlindAbVerdict(strongVisualStory, assign, {
    candidateQa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 },
    rawVideoJudge: null,
    videoRequired: true,
  });
  assert.equal(pendingVideo.candidatePassed, false, "Pending external video verdict must fail closed");
  assert.equal(pendingVideo.pendingVideoVerdict, true);

  // Objective pixel craft & video/audio telemetry on real FFmpeg fixtures
  const tmpPx = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-eval-px-"));
  try {
    const blankImg = path.join(tmpPx, "blank.png");
    const richImg = path.join(tmpPx, "rich.png");
    const probeMp4 = path.join(tmpPx, "probe.mp4");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=#faf5e8:s=240x135:d=1", "-frames:v", "1", blankImg]);
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=#faf5e8:s=240x135:d=1",
      "-vf", "drawbox=x=30:y=15:w=180:h=85:color=#153b73:t=fill",
      "-frames:v", "1", richImg,
    ]);
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error",
      "-f", "lavfi", "-i", "color=c=#153b73:s=320x180:d=2",
      "-f", "lavfi", "-i", "sine=frequency=440:duration=2",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", probeMp4,
    ]);
    const mBlank = analyzeFrameCraftMetrics([blankImg]);
    const mRich = analyzeFrameCraftMetrics([richImg]);
    assert.ok(mBlank.canvasCoveragePct < 2 && mBlank.strongInkPct < 2, `Blank paper frame should have ~0% coverage: ${JSON.stringify(mBlank)}`);
    assert.ok(mRich.canvasCoveragePct > 45 && mRich.saturatedAccentPct > 45 && mRich.strongInkPct > 45, `Rich saturated frame should score >45%: ${JSON.stringify(mRich)}`);

    const mAud = analyzeVideoAudioMetrics({
      mp4Path: probeMp4,
      topicTitle: "Test Wave",
      cache: {
        blueprint: { title: "Test Wave", coreThesis: "Prussian blue made the wave possible.", vibe: "editorial" },
        finalScenes: [
          { id: "s1", durationSec: 1.0, narration: "Japan's famous wave began with a 1706 Berlin dye.", mustShowExact: ["1706"], visualDetails: ["Wave"] },
          { id: "s2", durationSec: 1.0, narration: "That Berlin dye turned Japan's wave Prussian blue.", mustShowExact: ["Berlin"], visualDetails: ["Drop"] },
        ],
      },
    });
    assert.equal(mAud.hasAudioStream, true);
    assert.ok(mAud.durationSec >= 1.8 && mAud.durationSec <= 2.3);
    assert.equal(mAud.videoWidth, 320);
    assert.ok(typeof mAud.meanVolumeDb === "number" && mAud.meanVolumeDb > -30);
    assert.equal(mAud.totalSpokenWords, 17);
    assert.equal(mAud.hookCloserLinked, true);

    // Case 7 (Reviewer blocker c): Gemini Files API mocked-fetch cleanup on partial failure & non-ACTIVE state
    const origFetch = globalThis.fetch;
    try {
      const deleted = [];
      let uploadCount = 0;
      globalThis.fetch = async (url, init = {}) => {
        const u = String(url);
        if (init.method === "DELETE") {
          deleted.push(u);
          return new Response("{}", { status: 200 });
        }
        if (u.includes("/upload/v1beta/files")) {
          uploadCount++;
          const idx = uploadCount;
          if (idx === 2) return new Response("boom", { status: 500 });
          return new Response("{}", { status: 200, headers: { "x-goog-upload-url": `https://mock.upload/file_${idx}` } });
        }
        if (u.startsWith("https://mock.upload/file_")) {
          return new Response(JSON.stringify({ file: { name: "files/mockA", uri: "https://mock/a", state: "ACTIVE" } }), { status: 200 });
        }
        return new Response("{}", { status: 200 });
      };
      await assert.rejects(
        () => invokeBlindGeminiVideoJudge("blind prompt", { mp4PathA: probeMp4, mp4PathB: probeMp4, apiKey: "test-key" }),
        /upload init failed/i,
        "Partial Gemini upload failure must reject"
      );
      assert.ok(deleted.some((u) => u.includes("files/mockA")), `Successful upload A must be deleted in finally even when B fails: ${JSON.stringify(deleted)}`);

      // Non-ACTIVE processing state must fail closed and delete both uploaded files
      const deleted2 = [];
      let up2 = 0;
      globalThis.fetch = async (url, init = {}) => {
        const u = String(url);
        if (init.method === "DELETE") {
          deleted2.push(u);
          return new Response("{}", { status: 200 });
        }
        if (u.includes("/upload/v1beta/files")) {
          up2++;
          return new Response("{}", { status: 200, headers: { "x-goog-upload-url": `https://mock.upload/proc_${up2}` } });
        }
        if (u.startsWith("https://mock.upload/proc_")) {
          const id = u.endsWith("1") ? "files/procA" : "files/procB";
          return new Response(JSON.stringify({ file: { name: id, uri: `https://mock/${id}`, state: "PROCESSING" } }), { status: 200 });
        }
        if (u.includes("/v1beta/files/proc")) {
          return new Response(JSON.stringify({ name: u.includes("procA") ? "files/procA" : "files/procB", state: "PROCESSING" }), { status: 200 });
        }
        return new Response("{}", { status: 200 });
      };
      await assert.rejects(
        () => invokeBlindGeminiVideoJudge("blind prompt", { mp4PathA: probeMp4, mp4PathB: probeMp4, apiKey: "test-key", timeoutMs: 1 }),
        /did not reach ACTIVE/i,
        "Gemini video stuck in PROCESSING must fail closed"
      );
      assert.ok(deleted2.some((u) => u.includes("files/procA")) && deleted2.some((u) => u.includes("files/procB")), "Both uploaded files must be deleted when non-ACTIVE");
    } finally {
      globalThis.fetch = origFetch;
    }

    // Case 8 (Reviewer blockers b & d): ab_key isolation outside blind_media/, stale report clearing & CLI exit codes (0/1/2)
    const evalWork = path.join(tmpPx, "eval_cli_probe");
    const miniSceneCode = `function mount_mini_s1(root, api){ const st = api.createStage(root, { fill: "#faf5e8", color: "#1c1917" }); const r = api.el("rect", { x: 80, y: 80, width: 320, height: 180, fill: "#153b73" }); const t = api.el("text", { x: 100, y: 180, "font-size": 24, fill: "#ffffff" }, "1831 Wave"); st.svg.append(r, t); return { update(S){ st.update(S.viewport); api.reveal(r, S.beat(0)); api.reveal(t, S.beat(0)); } }; }`;
    const makeMiniBuild = async (name) => {
      const d = path.join(evalWork, name);
      await fs.mkdir(d, { recursive: true });
      await fs.writeFile(
        path.join(d, "scenes.cache.json"),
        JSON.stringify({
          blueprint: { title: "Mini Wave", endingArchetype: "bookend_mirror" },
          scenesAudio: [{ chunks: [], wordMap: {}, beatStarts: [0.1, 1.5, 3.0], durationSec: 4.5 }],
          finalScenes: [{ id: "s1", fnName: "mount_mini_s1", layout: "editorial-poster", durationSec: 4.5, narration: "In 1831 the wave rose.", mustShowExact: ["1831 Wave"], code: miniSceneCode }],
        }),
        "utf8"
      );
      return d;
    };
    if (detectChromeBinary()) {
      const gDir = await makeMiniBuild("gold_mini");
      const cDir = await makeMiniBuild("cand_mini");
      const outEv = path.join(evalWork, "out_ev");
      await fs.mkdir(outEv, { recursive: true });
      // Seed stale blind_ab_report.json that would falsely claim candidatePassed: true if not cleared!
      await fs.writeFile(path.join(outEv, "blind_ab_report.json"), JSON.stringify({ stale: true, verdict: { candidatePassed: true } }), "utf8");

      const cliNone = spawnSync(
        process.execPath,
        ["scripts/blind-ab-eval.mjs", "--golden", gDir, "--candidate", cDir, "--out", outEv, "--judge", "none", "--seed", "77"],
        { encoding: "utf8" }
      );
      assert.equal(cliNone.status, 2, `--judge none must exit 2 (not_evaluated), got ${cliNone.status}: ${cliNone.stderr}`);
      const noneJson = JSON.parse(cliNone.stdout);
      assert.equal(noneJson.evaluationStatus, "not_evaluated");

      const abKeyExistsOutside = await fs.access(path.join(outEv, "ab_key.json")).then(() => true, () => false);
      const abKeyInsideMedia = await fs.access(path.join(outEv, "blind_media", "ab_key.json")).then(() => true, () => false);
      const sheetInsideMedia = await fs.access(path.join(outEv, "blind_media", "sheet_A_desktop.jpg")).then(() => true, () => false);
      assert.equal(abKeyExistsOutside, true, "ab_key.json must live in outDir");
      assert.equal(abKeyInsideMedia, false, "ab_key.json must NEVER live inside blind_media/ judge cwd");
      assert.equal(sheetInsideMedia, true, "Anonymized contact sheets must live inside blind_media/");
      const freshRep = JSON.parse(await fs.readFile(path.join(outEv, "blind_ab_report.json"), "utf8"));
      assert.equal(freshRep.stale, undefined, "Stale blind_ab_report.json must be cleared on re-run");
      assert.equal(freshRep.verdict, null);

      // Test --score-existing CLI exit codes: 1 on rejected video verdict, 0 on passing verdict
      const scoreDir = path.join(evalWork, "score_ev");
      await fs.mkdir(scoreDir, { recursive: true });
      await fs.writeFile(
        path.join(scoreDir, "blind_ab_report.json"),
        JSON.stringify({
          assignment: assign,
          golden: { slot: "A", qa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } },
          candidate: { slot: "B", qa: { deskIssues: 0, tabIssues: 0, mobIssues: 0 } },
          videoJudgeMode: "external",
          rawVisualStoryJudge: strongVisualStory,
          verdict: pendingVideo,
        }),
        "utf8"
      );
      const badVidPath = path.join(scoreDir, "bad_vid.json");
      const goodVidPath = path.join(scoreDir, "good_vid.json");
      await fs.writeFile(badVidPath, JSON.stringify(badMp4Verdict), "utf8");
      await fs.writeFile(goodVidPath, JSON.stringify(strongMp4Verdict), "utf8");

      const cliReject = spawnSync(process.execPath, ["scripts/blind-ab-eval.mjs", "--score-existing", scoreDir, "--video-verdict-json", badVidPath], { encoding: "utf8" });
      assert.equal(cliReject.status, 1, `Rejected video verdict must exit 1, got ${cliReject.status}`);
      const cliPass = spawnSync(process.execPath, ["scripts/blind-ab-eval.mjs", "--score-existing", scoreDir, "--video-verdict-json", goodVidPath], { encoding: "utf8" });
      assert.equal(cliPass.status, 0, `Passing 5-gate video verdict must exit 0, got ${cliPass.status}: ${cliPass.stderr}`);
    }

    // Typo in videoJudgeMode must throw fast
    await assert.rejects(
      () => runBlindAbEvaluation({ goldenDir: evalWork, candidateDir: evalWork, outDir: evalWork, videoJudgeMode: "typo-mode" }),
      /Unsupported videoJudgeMode/i
    );
  } finally {
    await fs.rm(tmpPx, { recursive: true, force: true }).catch(() => {});
  }
});

// 35. Studio-Ready Stage Pipeline: Natural Story Pacing, Asset-Locked Storyboard, Shared Hero SVG Rig (api.hero) & Max Effort
await test("Studio-Ready Pipeline: Natural Story Pacing, Asset-Locked Storyboard, Shared Hero SVG Rig (api.hero) & live Chrome proof", async () => {
  // 1. Reasoning max tier + per-stage heroAgent routing
  const maxParsed = parseAgentSpec("claude:opus:max");
  assert.equal(maxParsed.provider, "claude");
  assert.equal(maxParsed.model, "opus");
  assert.equal(maxParsed.effort, "max");
  const routed = resolveBuildFastDefaults({ agent: "claude:opus:low", heroAgent: "codex:default:medium" });
  assert.equal(routed.heroSpec, "codex:default:medium");
  assert.equal(routed.sceneAgentSpec, "claude:opus:low");

  // 2. Natural Pacing Modes (short vs story vs auto)
  assert.equal(normalizePacingMode("essay"), "story");
  assert.equal(normalizePacingMode("60s"), "short");
  assert.equal(normalizePacingMode("auto"), "auto");
  assert.equal(resolvePacingMode({ pace: "story", topicSpec: { sceneCount: 4 }, vibe: "editorial" }).id, "story");
  assert.equal(resolvePacingMode({ pace: "auto", topicSpec: { facts: ["a", "b", "c", "d", "e"] }, vibe: "editorial" }).id, "story");
  assert.equal(resolvePacingMode({ pace: "auto", topicSpec: { facts: ["a", "b", "c", "d", "e"], sceneCount: 4 }, vibe: "editorial" }).id, "short");
  assert.equal(resolvePacingMode({ pace: "auto", topicSpec: { facts: ["a", "b", "c", "d", "e"] }, vibe: "doomscroll" }).id, "short");

  // Story mode allows calm 5-scene ~230-word scripts that short mode would flag as overloaded
  const storyScript = {
    coreThesis: "One Berlin chemistry accident transformed Edo woodblock printing and traveled back to Paris.",
    closingPayoff: "Berlin invented the pigment by accident, yet Hokusai turned chemistry into a timeless wave.",
    scenes: [
      { id: "s1", narration: "Everyone calls it Japan's most iconic wave painting, yet Katsushika Hokusai never painted it with a brush on silk. At age 70 in 1831, master workshop printers pressed roughly 8,000 carved cherrywood sheets and sold each print for the price of two warm bowls of noodles.", mustShowExact: ["1831", "8,000 prints"] },
      { id: "s2", narration: "Traditional botanical indigo faded into pale washed-out grey whenever ordinary daylight hit delicate mulberry paper. Therefore Edo printmakers could never hold dramatic ocean contrast or deep shadows until a smuggled foreign blue pigment quietly arrived through Nagasaki harbor.", mustShowExact: ["Botanical indigo", "Nagasaki"] },
      { id: "s3", narration: "In 1706 a Berlin color workshop accidentally stumbled onto synthetic Prussian Blue while mixing iron salts and potash. Because Dutch merchant ships carried this lightfast chemical powder across oceans into isolated Japan, Hokusai finally gained ink that stayed razor-sharp and electric.", mustShowExact: ["Berlin, 1706", "Prussian Blue"] },
      { id: "s4", narration: "Armed with that deep blue contrast, Hokusai tucked three slender 12-meter wooden fishing boats carrying 30 crouched fishermen deep inside the curling troughs while framing tiny snow-capped Mount Fuji squarely inside the hollow arch of nested fractal foam claws. Every boat sits razor-clear against the dark Prussian wall of water.", mustShowExact: ["30 fishermen", "Mount Fuji"] },
      { id: "s5", narration: "Decades later those affordable woodblock sheets sailed back around the world to Paris, reshaping the color, brushwork, and composition of Van Gogh, Monet, and Debussy across Europe. Berlin invented the pigment by accident, yet Hokusai turned chemistry into a timeless wave.", mustShowExact: ["Paris", "2 bowls"] },
    ],
  };
  const shortAudit = auditScriptAntiSlop(storyScript, {}, { intakeBudget: "balanced", pace: "short" });
  const storyAudit = auditScriptAntiSlop(storyScript, {}, { intakeBudget: "balanced", pace: "story" });
  assert.equal(shortAudit.passed, false, "Short 60s mode should reject a 215+ word 5-scene script");
  assert.equal(storyAudit.passed, true, `Story mode should accept calm 5-scene 215w script, got issues: ${storyAudit.issues.join("; ")}`);
  assert.equal(storyAudit.stats.pace, "story");

  // 3. Asset-Locked Storyboard + Hero Rig prompts stay clean-room IP-free
  const storyPrompt = buildStoryArchitectPrompt({ title: "Demo Wave", facts: ["a", "b", "c", "d", "e"] }, { targetSceneCount: 5, pace: "story" });
  assert.ok(storyPrompt.includes('PACE = "STORY"') && storyPrompt.includes("ZERO 60-SECOND CRAMMING"));
  assertReferenceFree(storyPrompt, "test_story_pace_prompt");

  const cinePrompt = buildCinematographerPrompt(storyScript, { title: "Demo Wave" }, { vibe: "editorial" });
  assert.ok(cinePrompt.includes("heroAssets") && cinePrompt.includes("headerLock") && cinePrompt.includes("entryAnchor"));
  assertReferenceFree(cinePrompt, "test_storyboard_asset_lock");

  const heroSpec = {
    id: "demo_wave",
    fnName: "hero_demo_wave",
    name: "Master Wave Plate",
    viewBox: "0 0 960 540",
    canonicalSpecs: ["Exact 3 boats", "Snow-capped Mount Fuji centered"],
    layers: ["sky", "waveBase", "prussianBlue", "boats", "fuji"],
    usedInScenes: ["s1", "s2"],
  };
  const heroPrompt = buildHeroAssetPrompt({ assetSpec: heroSpec, topicSpec: { title: "Demo Wave" }, chosenTheme: IMPULSE_THEMES.illustrated_field_manual });
  assert.ok(heroPrompt.includes("function hero_demo_wave(api, opts = {})"));
  assertReferenceFree(heroPrompt, "test_hero_rig_prompt");

  // 4. validateImpulseHeroJs enforces syntax + CSP safety
  const validHeroCode = `function hero_demo_wave(api, opts = {}) {
    const p = (opts && opts.prefix) || "dw_";
    const root = api.el("g", {});
    const defs = api.el("defs", {});
    const lg = api.el("linearGradient", { id: p + "g1", x1: "0", y1: "0", x2: "0", y2: "1" });
    lg.appendChild(api.el("stop", { offset: "0%", "stop-color": "#0f4c81" }));
    lg.appendChild(api.el("stop", { offset: "100%", "stop-color": "#1e3a5f" }));
    defs.appendChild(lg);
    root.appendChild(defs);
    const sky = api.el("g", {});
    sky.appendChild(api.el("rect", { x: 0, y: 0, width: 960, height: 540, fill: "#f5edd9" }));
    const waveBase = api.el("g", {});
    for (let k = 0; k < 28; k++) {
      waveBase.appendChild(api.el("path", { d: "M" + (k * 30) + ",420 Q" + (k * 30 + 60) + ",220 " + (k * 30 + 120) + ",420", fill: "none", stroke: "#0f4c81", "stroke-width": 2 }));
    }
    const prussianBlue = api.el("g", {});
    prussianBlue.appendChild(api.el("path", { d: "M80,460 C180,140 420,120 520,310 C590,420 760,410 880,380 L880,500 L80,500 Z", fill: "url(#" + p + "g1)" }));
    const boats = api.el("g", {});
    for (let b = 0; b < 3; b++) {
      boats.appendChild(api.el("rect", { x: 220 + b * 170, y: 390 + b * 14, width: 90, height: 14, rx: 4, fill: "#c98a2b" }));
    }
    const fuji = api.el("g", {});
    fuji.appendChild(api.el("polygon", { points: "610,410 675,300 740,410", fill: "#1e3a5f" }));
    root.append(sky, waveBase, prussianBlue, boats, fuji);
    return {
      root,
      layers: { sky, waveBase, prussianBlue, boats, fuji },
      bounds: { w: 960, h: 540 },
      setState(st = {}) {
        if (typeof st.prussianMix === "number") prussianBlue.setAttribute("opacity", String(api.clamp(st.prussianMix, 0, 1)));
      },
    };
  }`;
  assert.doesNotThrow(() => validateImpulseHeroJs(validHeroCode, "hero_demo_wave"));
  assert.throws(() => validateImpulseHeroJs(`function hero_demo_wave(api) { fetch("x"); }`, "hero_demo_wave"), /Forbidden token/);
  assert.throws(() => validateImpulseHeroJs(`function hero_demo_wave(api) { return Math.random(); }`, "hero_demo_wave"), /Forbidden token/);
  assert.throws(() => validateImpulseHeroJs(`function wrong_name(api) { return {}; }`, "hero_demo_wave"), /Missing hero factory declaration/);

  // 4b. strict intake stays authoritative even under story pacing (rejects 255w while balanced accepts it)
  const midStoryDraft = {
    coreThesis: "Synthetic pigment traveled across oceans and reshaped printmaking.",
    scenes: Array.from({ length: 5 }, (_, idx) => ({
      id: `s${idx + 1}`,
      narration: Array(46).fill(`detail${idx}`).join(" ") + " 1831 synthetic pigment printmaking.",
      mustShowExact: ["1831", "pigment"],
    })),
  };
  const strictOverStory = auditScriptAntiSlop(
    midStoryDraft,
    { title: "Strict Story Cap Test", facts: ["1831", "pigment", "1706", "30 units", "trade"] },
    { vibe: "editorial", intakeBudget: "strict", pace: "story" }
  );
  const balancedSameStory = auditScriptAntiSlop(
    midStoryDraft,
    { title: "Strict Story Cap Test", facts: ["1831", "pigment", "1706", "30 units", "trade"] },
    { vibe: "editorial", intakeBudget: "balanced", pace: "story" }
  );
  assert.ok(
    strictOverStory.issues.some((x) => /Cognitive intake overload: script runs \d+ spoken words \(limit \d+ for "strict\/story" budget\)/.test(x)),
    `Strict intake under story pace must emit strict/story word overload issue (got: ${JSON.stringify(strictOverStory.issues)})`
  );
  assert.ok(
    !balancedSameStory.issues.some((x) => /Cognitive intake overload: script runs \d+ spoken words/.test(x)),
    `Balanced intake under story pace must allow the same ~250-word script (got: ${JSON.stringify(balancedSameStory.issues)})`
  );

  // 5. Player, Video Export & Slides compilers embed HERO_REGISTRY cleanly with zero CSP leaks
  const heroEntry = { id: "demo_wave", fnName: "hero_demo_wave", code: validHeroCode };
  const sceneUsingHero = `function mount_hr_s1(root, api) {
    const st = api.createStage(root, { fill: "#f5edd9", color: "#1c1917" });
    const rig = api.hero("demo_wave", { prefix: "s1_hr_" });
    st.svg.appendChild(rig.root);
    const title = api.el("text", { x: 48, y: 54, "font-size": 24, "font-weight": 800, fill: "#1c1917" }, "1831 · Master Plate");
    st.svg.appendChild(title);
    return {
      update(S) {
        const vp = st.update(S.viewport);
        const mob = vp.id === "mobile";
        rig.fitToBox(mob ? 20 : 40, mob ? 140 : 80, vp.w - (mob ? 40 : 80), mob ? 560 : 370, "contain");
        rig.setState({ prussianMix: 0.25 + 0.75 * S.beat(1) });
        rig.layers.boats.setAttribute("opacity", String(0.35 + 0.65 * S.beat(2)));
        title.setAttribute("x", mob ? "24" : "48");
        title.setAttribute("y", mob ? "64" : "54");
      },
    };
  }`;
  const emb = compilePharosEmbedBundle({
    mountId: "imp_hr",
    title: "Hero Rig Test",
    audioSrc: "./narration.mp3",
    durationSec: 6,
    timelineScenes: [{ id: "s1", s: 0, e: 6, dur: 6, layout: "editorial-poster", shortLabel: "1 · Plate", beatStarts: [0.2, 2.0, 4.0] }],
    mergedChunks: [],
    wordMaps: [{}],
    sceneCodes: [sceneUsingHero],
    fnNames: ["mount_hr_s1"],
    heroAssets: [heroEntry],
  });
  assert.ok(emb.script.includes("function hero_demo_wave(") && emb.script.includes('HERO_REGISTRY = {"demo_wave":hero_demo_wave}'));
  assert.ok(!/https?:\/\//.test(emb.script), "Hero rig embed must remain 100% CSP-safe");

  const slidesBundle = compileSlidesDeckBundle({
    mountId: "deck_hr",
    title: "Hero Rig Slides",
    timelineScenes: [{ id: "s1", s: 0, e: 6, durationSec: 6, layout: "editorial-poster", shortLabel: "1 · Plate", beatStarts: [0.2, 2.0, 4.0], narration: "Demo." }],
    mergedChunks: [],
    wordMaps: [{}],
    sceneCodes: [sceneUsingHero],
    fnNames: ["mount_hr_s1"],
    heroAssets: [heroEntry],
  });
  assert.ok(slidesBundle.script.includes("function hero_demo_wave(") && slidesBundle.script.includes("HERO_REGISTRY"));

  const videoHarness = buildVideoExportHarnessHtml({
    viewport: "desktop",
    renderW: 1280,
    renderH: 720,
    logicalW: 960,
    logicalH: 540,
    vibe: "editorial",
    themeBackdrop: "#f5edd9",
    captionTheme: "precision",
    themeAccent: "#0f4c81",
    themeAlert: "#c8402f",
    themeWin: "#0f766e",
    includeSubtitles: true,
    totalDurationSec: 6,
    timelineScenes: [{ id: "s1", s: 0, e: 6, durationSec: 6, layout: "editorial-poster", fnName: "mount_hr_s1", shortLabel: "1 · Plate", beatStarts: [0.2, 2.0, 4.0] }],
    mergedChunks: [],
    wordMaps: [{}],
    sceneCodes: [sceneUsingHero],
    fnNames: ["mount_hr_s1"],
    heroAssets: [heroEntry],
    assets: {},
  });
  assert.ok(videoHarness.includes("function hero_demo_wave(") && videoHarness.includes("HERO_REGISTRY"), "Video export harness must inject HERO_REGISTRY");
  assert.ok(!/https?:\/\//.test(videoHarness), "Video export harness with heroAssets must remain 100% CSP-safe");

  // 6. Live Chrome proof: auditHeroAsset + auditScene with heroAssets passes 0/0/0 D/T/M!
  if (detectChromeBinary()) {
    const qaDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-hero-qa-"));
    const pool = await createChromeAuditPool();
    try {
      const previewPath = path.join(qaDir, "demo_wave_preview.jpg");
      const hRep = await pool.auditHeroAsset({
        heroId: "demo_wave",
        fnName: "hero_demo_wave",
        code: validHeroCode,
        backdrop: "#f5edd9",
        outPath: previewPath,
      });
      assert.equal(hRep.err, null, `Hero preview failed: ${hRep.err}`);
      assert.ok(hRep.svgNodes >= 35, `Expected rich SVG nodes in hero rig, got ${hRep.svgNodes}`);
      assert.deepEqual(hRep.layerNames.sort(), ["boats", "fuji", "prussianBlue", "sky", "waveBase"]);
      const prevStat = await fs.stat(previewPath);
      assert.ok(prevStat.size > 2000, "Expected non-empty hero preview JPEG");

      const sQa = await pool.auditScene({
        fnName: "mount_hr_s1",
        sceneCode: sceneUsingHero,
        durationSec: 6,
        chunks: [],
        wordMap: {},
        beatStarts: [0.2, 2.0, 4.0],
        layoutId: "editorial-poster",
        mustShowExact: ["1831"],
        heroAssets: [heroEntry],
        qaDir,
        tag: "hero_s1",
      });
      assert.equal(sQa.err, null, `Scene using api.hero failed: ${sQa.err}`);
      assert.equal(countDomIssues(sQa.domDesktop), 0, "Expected 0 desktop issues with shared hero rig");
      assert.equal(countDomIssues(sQa.domTablet), 0, "Expected 0 tablet issues with shared hero rig");
      assert.equal(countDomIssues(sQa.domMobile), 0, "Expected 0 mobile issues with shared hero rig");
      assert.deepEqual(sQa.missingFacts, [], "Expected 0 missing facts with shared hero rig");
    } finally {
      await pool.close();
      await fs.rm(qaDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

// 36. v1.2 Opening/Ending Preset Contract (Video vs Slides) & Local Impulse Studio Server/UI
await test("v1.2 Head/Tail Preset Contract (Video vs Slides) & Local Impulse Studio UI server/API/exports", async () => {
  // 1. Preset catalogs & normalizers
  assert.equal(OPENING_HOOK_PRESET_IDS.length, 6);
  assert.equal(SLIDE_ENDING_PRESET_IDS.length, 6);
  assert.equal(normalizeOpeningPreset("chapters"), "chapter_index");
  assert.equal(normalizeOpeningPreset("cold-open"), "cold_open_paradox");
  assert.equal(normalizeSlideEndingPreset("qa"), "qa_horizon");
  assert.equal(normalizeSlideEndingPreset("bookend_mirror"), "transformed_cover");

  // 2. Independent Video vs Slides Head/Tail resolution
  const ht = resolveHeadTailConfig({
    videoHead: "cold_open_paradox",
    videoTail: "bookend_mirror",
    slidesHead: "chapter_index",
    slidesTail: "qa_horizon",
    vibe: "editorial",
  });
  assert.equal(ht.video.head, "cold_open_paradox");
  assert.equal(ht.video.tail, "bookend_mirror");
  assert.equal(ht.slides.head, "chapter_index");
  assert.equal(ht.slides.tail, "qa_horizon");
  assert.equal(ht.slides.includeCover, true);
  assert.equal(ht.slides.appendClosingSlide, true);

  // Direct cold-open slide deck omits cover and appends no closing slide on unified_map
  const htDirect = resolveHeadTailConfig({
    slidesHead: "cold_open_paradox",
    slidesTail: "unified_map",
  });
  assert.equal(htDirect.slides.includeCover, false);
  assert.equal(htDirect.slides.appendClosingSlide, false);

  // 3. Video player & Slides deck honor independent Head/Tail metadata cleanly with zero CSP leaks
  const sampleScene = `function mount_st_s1(root, api) {
    const st = api.createStage(root, { fill: "#f5edd9", color: "#141413" });
    const rig = api.hero("demo_plate");
    st.svg.appendChild(rig.root);
    return { update(S) { const vp = st.update(S.viewport); rig.fitToBox(20, 20, vp.w - 40, vp.h - 60); api.reveal(rig.root, S.beat(0)); } };
  }`;
  const sampleHero = `function hero_demo_plate(api, opts) {
    const p = (opts && opts.prefix) || "dp_";
    const root = api.el("g", {});
    const base = api.el("g", {});
    base.appendChild(api.el("rect", { id: p + "bg", x: 0, y: 0, width: 960, height: 540, fill: "#0f4c81" }));
    root.appendChild(base);
    return { root, layers: { base }, bounds: { w: 960, h: 540 }, setState() {} };
  }`;
  const heroObj = { id: "demo_plate", fnName: "hero_demo_plate", name: "Demo Plate", layers: ["base"], usedInScenes: ["s1"], svgNodes: 40, code: sampleHero };

  const slidesWithHeadTail = compileSlidesDeckBundle({
    mountId: "imp_ht",
    title: "Head Tail Proof",
    closingPayoff: "One plate drives every cut.",
    slidesHead: "chapter_index",
    slidesTail: "qa_horizon",
    timelineScenes: [{ id: "s1", s: 0, e: 8, durationSec: 8, layout: "editorial-poster", shortLabel: "1 · Hook", beatStarts: [0.2, 3.0, 6.0], narration: "Hook line." }],
    mergedChunks: [],
    wordMaps: [{}],
    sceneCodes: [sampleScene],
    fnNames: ["mount_st_s1"],
    heroAssets: [heroObj],
  });
  assert.equal(slidesWithHeadTail.slideCount, 3, "Expected cover + 1 scene + Q&A closing slide = 3");
  assert.equal(slidesWithHeadTail.slidesHead, "chapter_index");
  assert.equal(slidesWithHeadTail.slidesTail, "qa_horizon");
  assert.ok(slidesWithHeadTail.markup.includes('data-imp-slides-head="chapter_index"'));
  assert.ok(slidesWithHeadTail.markup.includes('data-imp-slides-tail="qa_horizon"'));
  assert.ok(!/https?:\/\//.test(slidesWithHeadTail.script), "Slides bundle with Head/Tail must remain 100% CSP-safe");
  // Guard against accidental stray closing-slide blocks inside captions/keydown handlers
  assert.equal(
    (slidesWithHeadTail.script.match(/notesTitleEl\.textContent = \(sl\.eyebrow/g) || []).length,
    1,
    "Closing-slide notes branch must appear exactly once (in updateNotesDrawer only)"
  );
  // Slides bridge must read real playingTimeline/ccOn fields and call toggleCaptions(Boolean(on))
  assert.ok(
    slidesWithHeadTail.script.includes("playing: Boolean(st.playingTimeline)") &&
      slidesWithHeadTail.script.includes("captions: Boolean(st.ccOn)") &&
      slidesWithHeadTail.script.includes("toggleCaptions(Boolean(on))"),
    "Slides Studio bridge must read st.playingTimeline/st.ccOn and toggle captions idempotently"
  );

  // Audio mixer gain resolver parity for MP4/WebM exports (CLI + Studio)
  const mutedMix = resolveVideoAudioMix(
    { musicMode: "subtle", audioMix: { voiceMuted: true, voiceVolume: 0.7, bgmEnabled: true, bgmVolume: 0.4, sfxEnabled: false, sfxVolume: 0.5 } },
    {}
  );
  assert.equal(mutedMix.voiceGain, 0);
  assert.equal(mutedMix.bgmEnabled, true);
  assert.equal(mutedMix.bgmGain, 0.4);
  assert.equal(mutedMix.sfxEnabled, false);
  assert.equal(mutedMix.sfxGain, 0);

  // 4. Live local Impulse Studio server: Loopback lock, CSRF/Host/Token guards, Range 206, Curation, Stage Sync, Stale Export Guard & Export
  const studioDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-studio-unit-"));
  try {
    await fs.mkdir(path.join(studioDir, "stages", "03_heroes"), { recursive: true });
    await fs.mkdir(path.join(studioDir, "stages", "05_scenes"), { recursive: true });
    await fs.writeFile(path.join(studioDir, "narration.mp3"), Buffer.alloc(4096, 0x41));
    await fs.writeFile(path.join(studioDir, "thumbnail_16x9.jpg"), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
    const customEmbedPayload = { mountId: "imp", script: 'const DATA = {"audioSrc":"/api/files/file_custom_audio/content"};' };
    await fs.writeFile(path.join(studioDir, "pharos_embed.json"), JSON.stringify(customEmbedPayload, null, 2));
    await fs.writeFile(
      path.join(studioDir, "blueprint.json"),
      JSON.stringify({
        title: "Studio Unit Film",
        vibe: "editorial",
        chosenThemeId: "illustrated_field_manual",
        endingArchetype: "bookend_mirror",
        scenes: [{ id: "s1", shortLabel: "1 · Hook", layout: "editorial-poster", narration: "Hook line.", mustShowExact: ["1831"] }],
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "stages", "01_story.json"),
      JSON.stringify({
        pace: "short",
        storyPlan: {
          recommendedThemeId: "illustrated_field_manual",
          endingArchetype: "bookend_mirror",
          closingPayoff: "Initial payoff.",
          scenes: [{ id: "s1", shortLabel: "1 · Hook", narration: "Hook line.", mustShowExact: ["1831"] }],
        },
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "stages", "02_storyboard.json"),
      JSON.stringify({
        chosenThemeId: "illustrated_field_manual",
        headerLock: "",
        scenes: [{ id: "s1", shortLabel: "1 · Hook", layout: "editorial-poster", narration: "Hook line.", mustShowExact: ["1831"] }],
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "stages", "04_audio.json"),
      JSON.stringify({
        ttsProvider: "kokoro",
        voice: "af_heart",
        endingArchetype: "bookend_mirror",
        scenesAudio: [{ sceneKey: "s1", durationSec: 8, beatStarts: [0.2, 3.0, 6.0] }],
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "stages", "workflow.json"),
      JSON.stringify({
        schemaVersion: "1.2",
        id: "studio_unit",
        title: "Studio Unit Film",
        vibe: "editorial",
        themeId: "illustrated_field_manual",
        endingArchetype: "bookend_mirror",
        verificationPassed: true,
        durationSec: 8,
        stages: {
          scenes: [{ id: "s1", layout: "editorial-poster", fnName: "mount_st_s1", durationSec: 8, qaPassed: true }],
        },
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "manifest.json"),
      JSON.stringify({
        id: "studio_unit",
        title: "Studio Unit Film",
        vibe: "editorial",
        themeId: "illustrated_field_manual",
        theme: "Illustrated Field-Manual",
        endingArchetype: "bookend_mirror",
        musicMode: "subtle",
        durationSec: 8,
        scenes: [{ id: "s1", shortLabel: "1 · Hook", layout: "editorial-poster", fnName: "mount_st_s1", durationSec: 8, beatStarts: [0.2, 3.0, 6.0] }],
      }, null, 2)
    );
    await fs.writeFile(
      path.join(studioDir, "scenes.cache.json"),
      JSON.stringify({
        blueprint: {
          title: "Studio Unit Film",
          vibe: "editorial",
          chosenThemeId: "illustrated_field_manual",
          endingArchetype: "bookend_mirror",
          scenes: [{ id: "s1", shortLabel: "1 · Hook", layout: "editorial-poster", narration: "Hook line.", mustShowExact: ["1831"] }],
        },
        scenesAudio: [{ durationSec: 8, chunks: [], wordMap: {}, beatStarts: [0.2, 3.0, 6.0], alignerUsed: "parakeet" }],
        heroAssets: [heroObj],
        finalScenes: [{ id: "s1", shortLabel: "1 · Hook", layout: "editorial-poster", fnName: "mount_st_s1", code: sampleScene, durationSec: 8, beatStarts: [0.2, 3.0, 6.0], wordMap: {}, narration: "Hook line.", mustShowExact: ["1831"], qa: { svgNodes: 40 } }],
      }, null, 2)
    );

    const catalog = buildStudioCatalog();
    assert.equal(catalog.themes.length, 9);
    assert.equal(catalog.openingPresets.length, 6);
    assert.equal(catalog.slidesEndingPresets.length, 6);

    const proj0 = await loadStudioProject(studioDir);
    assert.equal(proj0.scenes.length, 1);
    assert.equal(proj0.heroAssets.length, 1);

    // Non-loopback host must be refused
    await assert.rejects(() => startImpulseStudio({ buildDir: studioDir, host: "0.0.0.0", port: 0 }), /loopback/i);

    const studio = await startImpulseStudio({ buildDir: studioDir, port: 0, openBrowser: false });
    const authHeaders = { "Content-Type": "application/json", "X-Impulse-Studio-Token": studio.token };
    try {
      const uiHtml = await (await fetch(`${studio.url}/`)).text();
      assert.ok(uiHtml.includes("Impulse Studio") && uiHtml.includes("__impulseStudio"));
      assert.ok(uiHtml.includes("btnGuide") && uiHtml.includes("TOUR_STEPS"), "Studio UI must include interactive onboarding tour");
      assert.ok(!/https?:\/\//.test(uiHtml), "Studio UI must remain 100% self-contained without external http(s) URLs");

      // Security checks: CSRF text/plain, cross-origin, missing token must all be rejected
      const csrfTextRes = await fetch(`${studio.url}/api/curate`, {
        method: "POST",
        headers: { "Content-Type": "text/plain", "X-Impulse-Studio-Token": studio.token },
        body: JSON.stringify({ vibe: "punchy" }),
      });
      assert.equal(csrfTextRes.status, 415, "Non-JSON Content-Type POST must be rejected");

      const noTokRes = await fetch(`${studio.url}/api/curate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vibe: "punchy" }),
      });
      assert.equal(noTokRes.status, 403, "Missing X-Impulse-Studio-Token must be rejected");

      const badOriginRes = await fetch(`${studio.url}/api/curate`, {
        method: "POST",
        headers: { ...authHeaders, Origin: "https://evil.example" },
        body: JSON.stringify({ vibe: "punchy" }),
      });
      assert.equal(badOriginRes.status, 403, "Cross-origin POST must be rejected");

      const rangeRes = await fetch(`${studio.url}/media/narration.mp3`, { headers: { Range: "bytes=0-255" } });
      assert.equal(rangeRes.status, 206, "Narration stream must support HTTP 206 Partial Content");
      assert.equal((await rangeRes.arrayBuffer()).byteLength, 256);

      const travRes = await fetch(`${studio.url}/assets/..%2Fmanifest.json`);
      assert.ok(travRes.status === 400 || travRes.status === 404, "Path traversal must be rejected");

      // Curate independent Video vs Slides Head/Tail + theme
      const curRes = await fetch(`${studio.url}/api/curate`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          themeId: "architectural_cutaway",
          vibe: "punchy",
          musicMode: "off",
          audioMix: { voiceVolume: 0.85, bgmEnabled: false, bgmVolume: 0.6, sfxEnabled: true, sfxVolume: 1.2, rate: 1.25, ttsProvider: "kokoro", voice: "bm_george" },
          headTail: {
            video: { head: "visual_hook_first", tail: "practical_button" },
            slides: { head: "chapter_index", tail: "action_rule" },
          },
        }),
      });
      const curJson = await curRes.json();
      assert.equal(curJson.ok, true);
      assert.equal(curJson.project.themeId, "architectural_cutaway");
      assert.equal(curJson.project.audioMix.voiceVolume, 0.85);
      assert.equal(curJson.project.audioMix.sfxVolume, 1.2);
      assert.equal(curJson.project.audioMix.voice, "bm_george");
      assert.equal(curJson.project.headTail.video.head, "visual_hook_first");
      assert.equal(curJson.project.headTail.video.tail, "practical_button");
      assert.equal(curJson.project.headTail.slides.head, "chapter_index");
      assert.equal(curJson.project.headTail.slides.tail, "action_rule");

      // Custom hosted pharos_embed.json URLs must NOT be overwritten by Studio local saves
      const embedAfter = JSON.parse(await fs.readFile(path.join(studioDir, "pharos_embed.json"), "utf8"));
      assert.ok(embedAfter.script.includes("/api/files/file_custom_audio/content"), "Hosted pharos_embed.json URLs must be preserved");

      // Reject forbidden CSP code & mismatched scene function name on scene edit
      const badSceneRes = await fetch(`${studio.url}/api/scene/s1`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: `function mount_st_s1(r,a){ fetch("x"); }` }),
      });
      assert.equal(badSceneRes.status, 400, "Invalid CSP scene code must be rejected");

      const wrongFnRes = await fetch(`${studio.url}/api/scene/s1`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: sampleScene.replace("mount_st_s1", "mount_other_s2") }),
      });
      assert.equal(wrongFnRes.status, 400, "Mismatched scene function declaration must be rejected");

      // Save valid hero rig update
      const heroRes = await fetch(`${studio.url}/api/hero/demo_plate`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: sampleHero.replace("#0f4c81", "#1e3a5f") }),
      });
      assert.equal((await heroRes.json()).ok, true);

      // Verify both live preview surfaces render cleanly
      const videoHtml = await (await fetch(`${studio.url}/preview/video?viewport=mobile`)).text();
      assert.ok(videoHtml.includes('data-imp-head="visual_hook_first"') && videoHtml.includes("__impulseStudioBridge"));
      const slidesHtml = await (await fetch(`${studio.url}/preview/slides?viewport=tablet`)).text();
      assert.ok(slidesHtml.includes('data-imp-slides-head="chapter_index"') && slidesHtml.includes('data-imp-slides-tail="action_rule"'));

      // Verify CLI exportImpulseSlides resolves includeCover from manifest.headTail.slides when undefined
      const cliSlidesOut = path.join(studioDir, "exports", "cli_slides.html");
      const cliSlidesRes = await exportImpulseSlides({ buildDir: studioDir, outPath: cliSlidesOut });
      assert.equal(cliSlidesRes.includeCover, true);
      const cliSlidesHtml = await fs.readFile(cliSlidesOut, "utf8");
      assert.ok(cliSlidesHtml.includes("data:image/jpeg;base64,"), "CLI exportImpulseSlides must include cover thumbnail when slides.includeCover is true");

      // Trigger real Slides export job and verify artifact download + human displayName
      const expRes = await fetch(`${studio.url}/api/export`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ format: "slides", viewport: "desktop" }),
      });
      assert.equal(expRes.status, 202);
      const { job } = await expRes.json();
      let doneJob = job;
      for (let k = 0; k < 40 && doneJob.status === "running"; k++) {
        await new Promise((r) => setTimeout(r, 150));
        const jr = await (await fetch(`${studio.url}/api/jobs/${job.id}`)).json();
        doneJob = jr.job;
      }
      assert.equal(doneJob.status, "done", `Slides export job failed: ${doneJob.error}`);
      assert.equal(doneJob.result.displayName, "Browser Slides");
      const dlRes = await fetch(`${studio.url}${doneJob.result.url}`);
      assert.equal(dlRes.status, 200);
      assert.ok((await dlRes.text()).includes('data-imp-slides-head="chapter_index"'));

      // Automated live Chrome UI regression test: failed multi-autosave MUST abort both triggerExport AND triggerResynthesize, and Retry recovers all failed saves
      const chromeBin = detectChromeBinary();
      if (chromeBin) {
        const chromeDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "imp-studio-ui-test-"));
        const chromeProc = spawn(chromeBin, [
          "--headless=new", "--no-first-run", "--disable-gpu", "--remote-debugging-port=0",
          `--user-data-dir=${chromeDataDir}`, ...getChromeSandboxArgs(), "about:blank",
        ], { stdio: ["ignore", "pipe", "pipe"] });
        let browserWs = null;
        let pageWs = null;
        try {
          const wsUrl = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Studio UI Chrome launch timeout")), 10000);
            chromeProc.stderr.on("data", (d) => {
              const m = String(d).match(/DevTools listening on (ws:\/\/[^\s]+)/);
              if (m) { clearTimeout(timer); resolve(m[1]); }
            });
          });
          let cdpSeq = 0;
          const openCdp = async (url) => {
            const ws = new WebSocket(url);
            await new Promise((r) => ws.addEventListener("open", r, { once: true }));
            const pending = new Map();
            ws.addEventListener("message", (ev) => {
              const msg = JSON.parse(String(ev.data));
              if (msg.id && pending.has(msg.id)) {
                const { resolve, reject } = pending.get(msg.id);
                pending.delete(msg.id);
                if (msg.error) reject(new Error(msg.error.message));
                else resolve(msg.result);
              }
            });
            return {
              ws,
              send: (method, params = {}) => new Promise((resolve, reject) => {
                const id = ++cdpSeq;
                pending.set(id, { resolve, reject });
                ws.send(JSON.stringify({ id, method, params }));
              }),
            };
          };
          const bCdp = await openCdp(wsUrl);
          browserWs = bCdp.ws;
          const { targetId } = await bCdp.send("Target.createTarget", { url: studio.url });
          const targets = await (await fetch(wsUrl.replace("ws://", "http://").replace(/\/devtools\/browser\/.*/, "/json/list"))).json();
          const pTarget = targets.find((t) => t.id === targetId);
          const pCdp = await openCdp(pTarget.webSocketDebuggerUrl);
          pageWs = pCdp.ws;
          await pCdp.send("Runtime.enable");
          await new Promise((r) => setTimeout(r, 900));
          const evalRes = await pCdp.send("Runtime.evaluate", {
            awaitPromise: true,
            returnByValue: true,
            expression: `(async () => {
              const origFetch = window.fetch.bind(window);
              let failCurate = true;
              let failScene = true;
              let failBeats = false;
              let exportCalls = 0;
              let exportOkCalls = 0;
              let resynthCalls = 0;
              let beatSaveCalls = 0;
              let codeApplyOk = false;
              window.fetch = async (url, init) => {
                const u = String(url);
                const bodyTxt = typeof init?.body === "string" ? init.body : "";
                if (failCurate && u.includes("/api/curate")) {
                  return new Response(JSON.stringify({ ok: false, error: "Simulated curate failure" }), {
                    status: 500, headers: { "Content-Type": "application/json" }
                  });
                }
                if (u.includes("/api/scene/") && bodyTxt.includes("beatStarts")) {
                  beatSaveCalls++;
                  if (failBeats) {
                    return new Response(JSON.stringify({ ok: false, error: "Simulated beat failure" }), {
                      status: 500, headers: { "Content-Type": "application/json" }
                    });
                  }
                } else if (failScene && u.includes("/api/scene/") && !bodyTxt.includes('"code"')) {
                  return new Response(JSON.stringify({ ok: false, error: "Simulated scene failure" }), {
                    status: 500, headers: { "Content-Type": "application/json" }
                  });
                }
                if (u.includes("/api/export")) exportCalls++;
                if (u.includes("/api/audio/resynthesize")) resynthCalls++;
                const resp = await origFetch(url, init);
                if (u.includes("/api/export") && resp.status === 202) exportOkCalls++;
                if (u.includes("/api/scene/") && bodyTxt.includes('"code"') && resp.ok) codeApplyOk = true;
                return resp;
              };
              // 1. Queue TWO failing autosaves (Look + Story shortLabel)
              window.__impulseStudio.setStage("curate");
              const sel = document.getElementById("selVibe");
              sel.value = sel.value === "punchy" ? "editorial" : "punchy";
              sel.dispatchEvent(new Event("change", { bubbles: true }));
              window.__impulseStudio.setStage("story");
              const inp = document.getElementById("inpSceneLabel");
              inp.value = "1 · Edited Hook";
              inp.dispatchEvent(new Event("input", { bubbles: true }));
              // Trigger BOTH export and resynthesize before debounce finishes: both MUST abort!
              await window.__impulseStudio.triggerExport("slides");
              await window.__impulseStudio.triggerResynthesize({ ttsProvider: "kokoro", voice: "af_heart" });
              const afterFail = {
                exportCalls,
                resynthCalls,
                saveState: window.__impulseStudio.getState().saveState,
                hasCurateDraft: Boolean(window.__impulseStudio.getDrafts().curate),
                sceneDraftCount: window.__impulseStudio.getDrafts().scenes.length,
              };
              // 2. While Look + Story are still failed, apply valid Scene Code -> saveState MUST STAY "error" (never masked as "Saved"!)
              window.__impulseStudio.setStage("code");
              document.getElementById("btnApplyCode").click();
              await new Promise((r) => setTimeout(r, 250));
              const afterCodeWhileFailed = {
                codeApplyOk,
                saveState: window.__impulseStudio.getState().saveState,
                saveLabel: document.getElementById("saveStatusText")?.textContent || "",
              };
              // 3. Also fail a beat-pin drag on the timeline -> Retry must recover ALL THREE (curate, scene, beat)!
              failBeats = true;
              const pin = document.querySelector(".beat-pin");
              if (!pin) throw new Error("Missing .beat-pin on timeline");
              const r = pin.getBoundingClientRect();
              pin.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + 2, clientY: r.top + 2, pointerId: 1 }));
              pin.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: r.left + 24, clientY: r.top + 2, pointerId: 1 }));
              pin.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: r.left + 24, clientY: r.top + 2, pointerId: 1 }));
              await new Promise((r2) => setTimeout(r2, 200));
              const beatCallsBeforeRetry = beatSaveCalls;
              // 4. Restore saves, click Retry (#saveStatus) once -> must recover Look + Story + Beat drag!
              failCurate = false;
              failScene = false;
              failBeats = false;
              document.getElementById("saveStatus").click();
              for (let w = 0; w < 30; w++) {
                await new Promise((r) => setTimeout(r, 100));
                if (window.__impulseStudio.getState().saveState === "saved") break;
              }
              await window.__impulseStudio.triggerExport("slides");
              const afterRecover = {
                exportCalls,
                exportOkCalls,
                resynthCalls,
                beatRetried: beatSaveCalls > beatCallsBeforeRetry,
                saveState: window.__impulseStudio.getState().saveState,
                hasCurateDraft: Boolean(window.__impulseStudio.getDrafts().curate),
                sceneDraftCount: window.__impulseStudio.getDrafts().scenes.length,
              };
              return { afterFail, afterCodeWhileFailed, afterRecover };
            })()`,
          });
          assert.ok(!evalRes.exceptionDetails, `Chrome probe JS exception: ${JSON.stringify(evalRes.exceptionDetails)}`);
          const probe = evalRes.result.value;
          assert.equal(probe.afterFail.exportCalls, 0, "Failed autosave must abort triggerExport (0 /api/export calls)");
          assert.equal(probe.afterFail.resynthCalls, 0, "Failed autosave must abort triggerResynthesize (0 /api/audio/resynthesize calls)");
          assert.equal(probe.afterFail.saveState, "error", "Failed autosave must set saveState=error");
          assert.equal(probe.afterFail.hasCurateDraft, true, "Failed curate draft must stay preserved");
          assert.equal(probe.afterFail.sceneDraftCount, 1, "Failed scene draft must stay preserved");
          assert.equal(probe.afterCodeWhileFailed.codeApplyOk, true, "Scene-code apply fixture must genuinely succeed with HTTP 200");
          assert.equal(probe.afterCodeWhileFailed.saveState, "error", "Successful scene-code apply must NOT mask an outstanding failed autosave");
          assert.equal(probe.afterRecover.beatRetried, true, "Failed beat-pin drag must register a retry runner and recover on Retry");
          assert.equal(probe.afterRecover.saveState, "saved", "Retry must recover all failed saves");
          assert.equal(probe.afterRecover.hasCurateDraft, false, "Retry must flush curate draft");
          assert.equal(probe.afterRecover.sceneDraftCount, 0, "Retry must flush scene draft");
          assert.equal(probe.afterRecover.exportCalls, 1, "Export must fire once failed saves are recovered");
          assert.equal(probe.afterRecover.exportOkCalls, 1, "Export after Retry must succeed with HTTP 202");
        } finally {
          try { pageWs?.close(); } catch {}
          try { browserWs?.close(); } catch {}
          chromeProc.kill("SIGKILL");
          await fs.rm(chromeDataDir, { recursive: true, force: true }).catch(() => {});
        }
      }

      // Stage blueprint sync + stale scene/audio guard regression test!
      const sceneEditRes = await fetch(`${studio.url}/api/scene/s1`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          shortLabel: "1 · Updated Hook",
          layout: "hero-chart",
          narration: "Updated spoken narration line.",
          mustShowExact: ["1831", "Prussian Blue"],
          beatStarts: [0.3, 3.5, 6.2],
        }),
      });
      const sceneEditJson = await sceneEditRes.json();
      assert.equal(sceneEditJson.ok, true);
      assert.equal(sceneEditJson.project.audioOutOfDate, true);
      assert.deepEqual(sceneEditJson.project.scenesStale, ["s1"]);

      const [cacheAfter, bpAfter, storyAfter, sbAfter, audAfter, wfAfter] = await Promise.all([
        fs.readFile(path.join(studioDir, "scenes.cache.json"), "utf8").then(JSON.parse),
        fs.readFile(path.join(studioDir, "blueprint.json"), "utf8").then(JSON.parse),
        fs.readFile(path.join(studioDir, "stages", "01_story.json"), "utf8").then(JSON.parse),
        fs.readFile(path.join(studioDir, "stages", "02_storyboard.json"), "utf8").then(JSON.parse),
        fs.readFile(path.join(studioDir, "stages", "04_audio.json"), "utf8").then(JSON.parse),
        fs.readFile(path.join(studioDir, "stages", "workflow.json"), "utf8").then(JSON.parse),
      ]);
      assert.equal(cacheAfter.finalScenes[0].qa, null, "QA invalidation must clear cached scene qa payload");
      assert.equal(cacheAfter.finalScenes[0].qaInvalidated, true, "QA invalidation must mark cached scene qaInvalidated=true");
      assert.equal(canReuseCachedSceneQa(cacheAfter.finalScenes[0], () => true), false, "Engine must refuse to reuse Studio-invalidated scene QA");
      assert.equal(canReuseCachedSceneQa({ qa: { heroImg: "ok.jpg" }, qaInvalidated: true }, () => true), false, "Engine must refuse scene with qaInvalidated=true even if qa object exists");
      assert.equal(canReuseCachedSceneQa({ qa: { heroImg: "ok.jpg" } }, () => true), true, "Engine must allow valid non-invalidated cached scene QA");
      assert.equal(bpAfter.scenes[0].layout, "hero-chart");
      assert.equal(storyAfter.storyPlan.scenes[0].narration, "Updated spoken narration line.");
      assert.equal(sbAfter.scenes[0].layout, "hero-chart");
      assert.deepEqual(audAfter.scenesAudio[0].beatStarts, [0.3, 3.5, 6.2]);
      assert.equal(wfAfter.stages.scenes[0].layout, "hero-chart");
      assert.equal(wfAfter.stages.scenes[0].qaPassed, false, "Layout change must invalidate scene qaPassed");
      assert.equal(wfAfter.verificationPassed, false, "Invalidated scene QA must mark workflow verificationPassed=false");
      assert.equal(wfAfter.musicMode, "off");
      assert.equal(wfAfter.audioMix.voice, "bm_george");

      // Resume / incremental rebuild state preservation (curated title, audioMix, audioOutOfDate, scenesStale)
      const prevMan = {
        title: "Curated Studio Title",
        audioMix: { voiceVolume: 0.85, bgmEnabled: false, ttsProvider: "openai", voice: "old_voice", voiceStyle: "documentary" },
        audioOutOfDate: true,
        scenesStale: ["s1", "s2"],
        revision: 7,
      };
      const partialRes = resolveResumeManifestState({
        prevManifest: prevMan,
        topicTitle: "Original Topic Title",
        reusedCachedAudio: true,
        rebuiltSceneIds: ["s1"],
      });
      assert.equal(partialRes.title, "Curated Studio Title", "Resume must preserve curated title");
      assert.deepEqual(partialRes.audioMix, prevMan.audioMix, "Resume reusing cached audio must preserve full audioMix");
      assert.equal(partialRes.audioOutOfDate, true, "Resume reusing cached narration must preserve audioOutOfDate=true");
      assert.deepEqual(partialRes.scenesStale, ["s2"], "Partial --scene rebuild must only clear rebuilt scene from scenesStale");
      assert.equal(partialRes.revision, 8, "Resume must increment revision cleanly");

      const freshAudioRes = resolveResumeManifestState({
        prevManifest: prevMan,
        topicTitle: "Original Topic Title",
        reusedCachedAudio: false,
        rebuiltSceneIds: ["s1", "s2"],
        freshTtsProvider: "kokoro",
        freshVoice: "af_heart",
      });
      assert.equal(freshAudioRes.audioOutOfDate, false, "Fresh audio synthesis must clear audioOutOfDate");
      assert.deepEqual(freshAudioRes.scenesStale, [], "Full rebuild must clear all scenesStale");
      assert.deepEqual(
        freshAudioRes.audioMix,
        { voiceVolume: 0.85, bgmEnabled: false, ttsProvider: "kokoro", voice: "af_heart" },
        "Fresh audio synthesis must preserve mixer faders while replacing stale TTS voice/provider"
      );

      const freshOnlyStaleVoiceRes = resolveResumeManifestState({
        prevManifest: { audioMix: { voice: "old" }, audioOutOfDate: true },
        reusedCachedAudio: false,
      });
      assert.equal(freshOnlyStaleVoiceRes.audioMix, null, "Fresh audio synthesis must clear audioMix when only stale TTS keys existed");
      assert.equal(freshOnlyStaleVoiceRes.audioOutOfDate, false);

      // Guard against undeclared targetScenes regression in src/engine.mjs
      const engineSrc = await fs.readFile(new URL("../src/engine.mjs", import.meta.url), "utf8");
      assert.ok(!/\btargetScenes\b/.test(engineSrc), "src/engine.mjs must not reference undeclared targetScenes");

      // Export must reject stale narration/scenes with HTTP 409!
      const staleExpRes = await fetch(`${studio.url}/api/export`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ format: "slides", viewport: "desktop" }),
      });
      assert.equal(staleExpRes.status, 409, "Export must reject stale narration/scenes with 409 Conflict");
    } finally {
      await studio.close();
    }
  } finally {
    await fs.rm(studioDir, { recursive: true, force: true }).catch(() => {});
  }
});

// 37. v1.3 Studio Projects Home, Workspace Discovery, Multi-Project Switcher & + New Video Creator
await test("v1.3 Studio Projects Home: workspace discovery, symlink guard, multi-project isolation, + New Video (topic + doc) & live Chrome E2E", async () => {
  // 1. Prompt -> TopicSpec normalization
  assert.throws(() => buildTopicSpecFromPrompt({ title: "" }), /title is required/i);
  const spec = buildTopicSpecFromPrompt({
    title: "Why Suspension Bridges Survive Earthquakes",
    notes: "- Cables flex up to 1.8 meters laterally\n- Tuned mass dampers cancel resonance\n- Base isolators absorb ground shear",
    vibe: "punchy",
    pace: "story",
    themeId: "architectural_cutaway",
  });
  assert.equal(spec.id, "why_suspension_bridges_survive_earthquakes");
  assert.equal(spec.facts.length, 3);
  assert.equal(spec.preferredThemeId, "architectural_cutaway");
  assert.equal(spec.vibe, "punchy");
  assert.equal(spec.pace, "story");

  const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-studio-ws-"));
  const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-studio-outside-"));
  const sampleSceneA = `function mount_a_s1(root, api) {
    const st = api.createStage(root, { fill: "#f5edd9", color: "#141413" });
    const g = api.el("g", {});
    g.appendChild(api.el("text", { x: 80, y: 120, fill: "#141413", "font-size": 28 }, "Project Alpha"));
    st.svg.appendChild(g);
    return { update(S) { st.update(S.viewport); api.reveal(g, S.beat(0)); } };
  }`;
  const writeFakeBuild = async (dir, { id, title, themeId = "illustrated_field_manual", durationSec = 42, audioOutOfDate = false } = {}) => {
    await fs.mkdir(path.join(dir, "stages", "05_scenes"), { recursive: true });
    await fs.writeFile(path.join(dir, "narration.mp3"), Buffer.alloc(2048, 0x41));
    await fs.writeFile(path.join(dir, "thumbnail_16x9.jpg"), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
    await fs.writeFile(
      path.join(dir, "manifest.json"),
      JSON.stringify({
        id,
        title,
        vibe: "editorial",
        pace: "short",
        themeId,
        durationSec,
        audioOutOfDate,
        verification: { passed: true },
        scenes: [{ id: "s1", shortLabel: "1 · Intro", layout: "editorial-poster", fnName: "mount_a_s1", durationSec, beatStarts: [0.2, 12, 24] }],
      }, null, 2)
    );
    await fs.writeFile(
      path.join(dir, "scenes.cache.json"),
      JSON.stringify({
        blueprint: {
          title,
          vibe: "editorial",
          chosenThemeId: themeId,
          scenes: [{ id: "s1", shortLabel: "1 · Intro", layout: "editorial-poster", narration: `${title} narration.`, mustShowExact: [] }],
        },
        scenesAudio: [{ durationSec, chunks: [], wordMap: {}, beatStarts: [0.2, 12, 24], alignerUsed: "parakeet" }],
        heroAssets: [],
        finalScenes: [{ id: "s1", shortLabel: "1 · Intro", layout: "editorial-poster", fnName: "mount_a_s1", code: sampleSceneA, durationSec, beatStarts: [0.2, 12, 24], wordMap: {}, narration: `${title} narration.`, mustShowExact: [], qa: { svgNodes: 40 } }],
      }, null, 2)
    );
  };

  try {
    await writeFakeBuild(path.join(wsDir, "alpha_film"), { id: "alpha_film", title: "Alpha Optics Film", durationSec: 36 });
    await writeFakeBuild(path.join(wsDir, "series", "beta_film"), { id: "beta_film", title: "Beta Sound Film", themeId: "architectural_cutaway", durationSec: 54, audioOutOfDate: true });
    await writeFakeBuild(outsideDir, { id: "secret_outside", title: "Outside Escape Film" });
    // Symlink inside wsDir pointing outside wsDir MUST be ignored by discovery!
    try {
      await fs.symlink(outsideDir, path.join(wsDir, "escape_link"));
    } catch {}

    // 2. Discovery & symlink escape guard
    const disc = await discoverStudioProjects(wsDir);
    assert.equal(disc.projects.length, 2, `Expected 2 in-workspace builds, got ${disc.projects.length}`);
    assert.ok(!disc.projects.some((p) => p.id === "secret_outside"), "Symlink escaping workspaceDir must be ignored");
    const alphaMeta = disc.projects.find((p) => p.id === "alpha_film");
    const betaMeta = disc.projects.find((p) => p.id === "beta_film");
    assert.ok(alphaMeta && betaMeta && alphaMeta.projectKey && betaMeta.projectKey);
    assert.equal(betaMeta.audioOutOfDate, true);

    // 3. Multi-project Studio server with injected deterministic mock buildRunner
    let runnerCalls = 0;
    const mockBuildRunner = async (topicSpec, opts = {}) => {
      runnerCalls++;
      if (String(topicSpec.title || "").includes("FAIL_BUILD")) {
        throw new Error("Simulated build failure");
      }
      opts.onProgress?.({ stage: "story", label: "Planning story & script", pct: 20, detail: topicSpec.title });
      opts.onProgress?.({ stage: "scenes", label: "Building scenes", pct: 70, detail: "3 scenes" });
      await new Promise((r) => setTimeout(r, 80));
      await writeFakeBuild(opts.outDir, {
        id: topicSpec.id || "created_video",
        title: topicSpec.title,
        themeId: opts.theme || topicSpec.preferredThemeId || "illustrated_field_manual",
        durationSec: 48,
      });
      opts.onProgress?.({ stage: "done", label: "Video ready", pct: 100, detail: topicSpec.title });
      return {
        id: topicSpec.id,
        title: topicSpec.title,
        durationSec: 48,
        scenes: [{ id: "s1" }],
        verification: { passed: true },
      };
    };

    const studio = await startImpulseStudio({
      workspaceDir: wsDir,
      port: 0,
      openBrowser: false,
      buildRunner: mockBuildRunner,
    });
    const authHeaders = { "Content-Type": "application/json", "X-Impulse-Studio-Token": studio.token };

    try {
      assert.equal(studio.mode, "projects");
      const health = await (await fetch(`${studio.url}/api/health`)).json();
      assert.equal(health.ok, true);
      assert.equal(health.mode, "projects");
      assert.equal(health.projectCount, 2);

      // Root HTML must stay 100% self-contained (zero http/https URLs) and include Projects Home markup
      const homeHtml = await (await fetch(`${studio.url}/`)).text();
      assert.ok(homeHtml.includes("projectsHome") && homeHtml.includes("newVideoModal"));
      assert.ok(!/https?:\/\//.test(homeHtml), "Multi-project Studio UI must contain zero external http(s) URLs");

      // List projects & verify thumbnail streaming + traversal rejection
      const listData = await (await fetch(`${studio.url}/api/projects`)).json();
      assert.equal(listData.ok, true);
      assert.equal(listData.projects.length, 2);
      assert.ok(Array.isArray(listData.catalog?.agents) && listData.catalog.agents.length >= 3);

      const thumbRes = await fetch(`${studio.url}${alphaMeta.thumbUrl}`);
      assert.equal(thumbRes.status, 200);
      const badThumbRes = await fetch(`${studio.url}/api/projects/..%2F..%2Fetc/thumb`);
      assert.equal(badThumbRes.status, 404, "Unknown/traversal project key must return 404");

      // Select Alpha, then edit Beta explicitly via projectKey without mutating Alpha!
      const selRes = await (await fetch(`${studio.url}/api/projects/select`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: alphaMeta.projectKey }),
      })).json();
      assert.equal(selRes.ok, true);
      assert.equal(selRes.project.title, "Alpha Optics Film");

      const editBetaRes = await (await fetch(`${studio.url}/api/curate`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: betaMeta.projectKey, title: "Beta Sound Renamed" }),
      })).json();
      assert.equal(editBetaRes.ok, true);
      assert.equal(editBetaRes.project.title, "Beta Sound Renamed");

      // Alpha must remain untouched!
      const alphaCheck = await (await fetch(`${studio.url}/api/project?project=${encodeURIComponent(alphaMeta.projectKey)}`)).json();
      assert.equal(alphaCheck.project.title, "Alpha Optics Film", "Project-scoped writes must stay strictly isolated");

      // 1-click Scene Rebuild closes the Needs-rebuild dead end!
      const makeStaleRes = await (await fetch(`${studio.url}/api/scene/s1`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: alphaMeta.projectKey, layout: "hero-chart" }),
      })).json();
      assert.deepEqual(makeStaleRes.project.scenesStale, ["s1"]);
      const blockedExp = await fetch(`${studio.url}/api/export`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: alphaMeta.projectKey, format: "slides" }),
      });
      assert.equal(blockedExp.status, 409, "Export must block while scenesStale is non-empty");

      const rebuildRes = await fetch(`${studio.url}/api/scene/stale/rebuild`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: alphaMeta.projectKey }),
      });
      assert.equal(rebuildRes.status, 202);
      const { job: rbJob } = await rebuildRes.json();
      let doneRbJob = rbJob;
      for (let i = 0; i < 40 && doneRbJob.status === "running"; i++) {
        await new Promise((r) => setTimeout(r, 50));
        doneRbJob = (await (await fetch(`${studio.url}/api/jobs/${rbJob.id}`)).json()).job;
      }
      assert.equal(doneRbJob.status, "done", `Scene rebuild job failed: ${doneRbJob.error}`);
      const afterRbProj = await (await fetch(`${studio.url}/api/project?project=${encodeURIComponent(alphaMeta.projectKey)}`)).json();
      assert.deepEqual(afterRbProj.project.scenesStale, [], "Scene rebuild must clear scenesStale cleanly");
      const unblockedExp = await fetch(`${studio.url}/api/export`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ projectKey: alphaMeta.projectKey, format: "slides" }),
      });
      assert.equal(unblockedExp.status, 202, "Export must succeed cleanly after in-Studio scene rebuild");

      // + New Video validation: missing title & unsupported file extension must fail fast
      const noTitleRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode: "topic", title: "" }),
      });
      assert.equal(noTitleRes.status, 400);

      const badExtRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode: "file", fileName: "malware.exe", sourceText: "hi" }),
      });
      assert.equal(badExtRes.status, 400);

      const seriesSplitRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode: "topic", title: "Series Attempt", split: "series" }),
      });
      assert.equal(seriesSplitRes.status, 400, "Studio create endpoint must reject non-single split modes");

      const emptySplitRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode: "topic", title: "Empty Split Attempt", split: "   " }),
      });
      assert.equal(emptySplitRes.status, 400, "Studio create endpoint must reject empty/whitespace split values");

      // Standalone --dir mode discovery must persist newly created videos under <build>/studio_projects/ across restarts
      const standaloneChildDir = path.join(wsDir, "alpha_film", "studio_projects", "child_after_restart");
      await writeFakeBuild(standaloneChildDir, { id: "child_after_restart", title: "Child After Restart" });
      const standaloneDisc = await discoverStudioProjects(path.join(wsDir, "alpha_film"));
      assert.ok(
        standaloneDisc.projects.some((p) => p.id === "alpha_film") &&
          standaloneDisc.projects.some((p) => p.id === "child_after_restart"),
        "Standalone --dir discovery must keep both root build and studio_projects/ children across restarts"
      );
      await fs.rm(path.join(wsDir, "alpha_film", "studio_projects"), { recursive: true, force: true });

      // + New Video (Document .md upload mode)
      const docCreateRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          mode: "file",
          fileName: "bridge_notes.md",
          sourceText: "# Suspension Bridges\n\n- Cables flex 1.8m laterally during quakes.\n- Base isolators cut peak shear by 62%.\n",
          pace: "story",
          vibe: "editorial",
          ttsProvider: "kokoro",
          voice: "af_heart",
        }),
      });
      assert.equal(docCreateRes.status, 202);
      const { job: docJob } = await docCreateRes.json();
      let doneDocJob = docJob;
      for (let i = 0; i < 40 && doneDocJob.status === "running"; i++) {
        await new Promise((r) => setTimeout(r, 50));
        doneDocJob = (await (await fetch(`${studio.url}/api/jobs/${docJob.id}`)).json()).job;
      }
      assert.equal(doneDocJob.status, "done", `Document create failed: ${doneDocJob.error}`);
      assert.ok(doneDocJob.result?.projectKey, "Created document video must register a projectKey");
      assert.equal(doneDocJob.result.title, "Suspension Bridges");

      // Dismiss completed build banner
      const disRes = await fetch(`${studio.url}/api/jobs/${docJob.id}/dismiss`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      assert.equal(disRes.status, 200);

      // Failed build must clean up empty directory and record error status
      const failCreateRes = await fetch(`${studio.url}/api/projects/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode: "topic", title: "FAIL_BUILD Broken Video" }),
      });
      assert.equal(failCreateRes.status, 202);
      const { job: failJob } = await failCreateRes.json();
      let doneFailJob = failJob;
      for (let i = 0; i < 40 && doneFailJob.status === "running"; i++) {
        await new Promise((r) => setTimeout(r, 50));
        doneFailJob = (await (await fetch(`${studio.url}/api/jobs/${failJob.id}`)).json()).job;
      }
      assert.equal(doneFailJob.status, "error");
      assert.ok(/Simulated build failure/.test(doneFailJob.error || ""));
      assert.equal(
        await fs.access(path.join(wsDir, "fail_build_broken_video")).then(() => true, () => false),
        false,
        "Failed build without scenes.cache.json must remove partial directory"
      );

      // 4. Live Headless Chrome E2E: Projects Home -> Open Project -> Back to Projects Home -> + New Video -> Auto-Open!
      const chromeBin = detectChromeBinary();
      if (chromeBin) {
        const chromeDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "imp-studio-home-e2e-"));
        const chromeProc = spawn(chromeBin, [
          "--headless=new", "--no-first-run", "--disable-gpu", "--remote-debugging-port=0",
          `--user-data-dir=${chromeDataDir}`, ...getChromeSandboxArgs(), "about:blank",
        ], { stdio: ["ignore", "pipe", "pipe"] });
        let browserWs = null;
        let pageWs = null;
        try {
          const wsUrl = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Chrome launch timeout")), 10000);
            chromeProc.stderr.on("data", (d) => {
              const m = String(d).match(/DevTools listening on (ws:\/\/[^\s]+)/);
              if (m) { clearTimeout(timer); resolve(m[1]); }
            });
          });
          let cdpSeq = 0;
          const openCdp = async (url) => {
            const ws = new WebSocket(url);
            await new Promise((r) => ws.addEventListener("open", r, { once: true }));
            const pending = new Map();
            ws.addEventListener("message", (ev) => {
              const msg = JSON.parse(String(ev.data));
              if (msg.id && pending.has(msg.id)) {
                const { resolve, reject } = pending.get(msg.id);
                pending.delete(msg.id);
                if (msg.error) reject(new Error(msg.error.message));
                else resolve(msg.result);
              }
            });
            return {
              ws,
              send: (method, params = {}) => new Promise((resolve, reject) => {
                const id = ++cdpSeq;
                pending.set(id, { resolve, reject });
                ws.send(JSON.stringify({ id, method, params }));
              }),
            };
          };
          const bCdp = await openCdp(wsUrl);
          browserWs = bCdp.ws;
          // Clear activeProjectKey on server first so `/` opens directly in Projects Home
          await fetch(`${studio.url}/api/projects/select`, {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({ projectKey: null }),
          });
          const { targetId } = await bCdp.send("Target.createTarget", { url: studio.url });
          const targets = await (await fetch(wsUrl.replace("ws://", "http://").replace(/\/devtools\/browser\/.*/, "/json/list"))).json();
          const pTarget = targets.find((t) => t.id === targetId);
          const pCdp = await openCdp(pTarget.webSocketDebuggerUrl);
          pageWs = pCdp.ws;
          await pCdp.send("Runtime.enable");
          await new Promise((r) => setTimeout(r, 800));

          const e2eRes = await pCdp.send("Runtime.evaluate", {
            awaitPromise: true,
            returnByValue: true,
            expression: `(async () => {
              const initial = {
                view: window.__impulseStudio.getState().view,
                cardCount: document.querySelectorAll(".proj-card").length,
                homeVisible: !document.getElementById("projectsHome").classList.contains("view-hidden"),
              };
              // Click first project card -> opens Editor
              document.querySelector(".proj-card").click();
              for (let i = 0; i < 20; i++) {
                await new Promise((r) => setTimeout(r, 60));
                if (window.__impulseStudio.getState().view === "editor") break;
              }
              const afterOpen = {
                view: window.__impulseStudio.getState().view,
                title: window.__impulseStudio.getState().title,
                editorVisible: !document.getElementById("studioApp").classList.contains("view-hidden"),
                railExportBtns: document.querySelectorAll('[data-stage="export"]').length,
                storyDrawerW: Math.round(document.getElementById("drawer").getBoundingClientRect().width),
                storyStageLeft: Math.round(document.querySelector(".stage-col").getBoundingClientRect().left),
              };
              // Switch to Code tab -> drawer width and canvas left edge MUST NOT shift!
              window.__impulseStudio.setStage("code");
              await new Promise((r) => setTimeout(r, 50));
              const afterCodeStage = {
                codeDrawerW: Math.round(document.getElementById("drawer").getBoundingClientRect().width),
                codeStageLeft: Math.round(document.querySelector(".stage-col").getBoundingClientRect().left),
              };
              // Reselecting the ALREADY open project MUST NOT discard unsaved code drafts!
              const curKey = window.__impulseStudio.getState().activeProjectKey;
              const codeEd = document.getElementById("txtSceneCode");
              codeEd.value = codeEd.value + "\\n// unsaved draft";
              codeEd.dispatchEvent(new Event("input", { bubbles: true }));
              await window.__impulseStudio.openProject(curKey);
              const draftPreservedOnReselect = window.__impulseStudio.getDrafts().code.length === 1;
              document.getElementById("btnDiscardCode").click();
              // Top-bar Export button toggles Export open and closed cleanly
              document.getElementById("btnJumpExport").click();
              const stageAfterExpClick1 = window.__impulseStudio.getState().stage;
              document.getElementById("btnJumpExport").click();
              const stageAfterExpClick2 = window.__impulseStudio.getState().stage;
              // Click Projects Home button -> returns to gallery and stops preview
              document.getElementById("btnProjectsHome").click();
              for (let i = 0; i < 20; i++) {
                await new Promise((r) => setTimeout(r, 60));
                if (window.__impulseStudio.getState().view === "projects") break;
              }
              const afterHome = {
                view: window.__impulseStudio.getState().view,
                frameCleared: document.getElementById("previewFrame").src === "about:blank",
              };
              // Click + New Video, fill Topic form, submit -> auto-opens created video in Editor!
              document.getElementById("btnNewVideoHome").click();
              document.getElementById("nvTitle").value = "Earthquake Bridges Live";
              document.getElementById("nvNotes").value = "- Cables flex 1.8m\\n- Base isolators cut shear 62%";
              document.getElementById("btnCreateVideoSubmit").click();
              for (let i = 0; i < 40; i++) {
                await new Promise((r) => setTimeout(r, 120));
                if (window.__impulseStudio.getState().view === "editor" && window.__impulseStudio.getState().title === "Earthquake Bridges Live") break;
              }
              const afterCreate = {
                view: window.__impulseStudio.getState().view,
                title: window.__impulseStudio.getState().title,
                projectCount: window.__impulseStudio.getState().projectCount,
                modalClosed: !window.__impulseStudio.getState().newVideoOpen,
              };
              return { initial, afterOpen, afterCodeStage, draftPreservedOnReselect, stageAfterExpClick1, stageAfterExpClick2, afterHome, afterCreate };
            })()`,
          });
          assert.ok(!e2eRes.exceptionDetails, `Chrome Home E2E exception: ${JSON.stringify(e2eRes.exceptionDetails)}`);
          const e2e = e2eRes.result.value;
          assert.equal(e2e.initial.view, "projects", "Workspace mode must open on Projects Home");
          assert.equal(e2e.initial.homeVisible, true);
          assert.equal(e2e.initial.cardCount, 3, "Gallery must render Alpha + Beta + Suspension Bridges");
          assert.equal(e2e.afterOpen.view, "editor", "Clicking a project card must open the Studio Editor");
          assert.equal(e2e.afterOpen.editorVisible, true);
          assert.equal(e2e.afterOpen.railExportBtns, 0, "Left rail must not duplicate Export button");
          assert.equal(e2e.afterCodeStage.codeDrawerW, e2e.afterOpen.storyDrawerW, "Code stage must keep uniform drawer width (zero layout shift)");
          assert.equal(e2e.afterCodeStage.codeStageLeft, e2e.afterOpen.storyStageLeft, "Switching to Code stage must not relocate canvas");
          assert.equal(e2e.draftPreservedOnReselect, true, "Reselecting the already-open project must preserve unsaved code drafts");
          assert.equal(e2e.stageAfterExpClick1, "export", "Top-bar Export button must open Export drawer");
          assert.equal(e2e.stageAfterExpClick2, "code", "Clicking active top-bar Export button must toggle back to previous stage");
          assert.equal(e2e.afterHome.view, "projects", "Clicking Projects Home must return to gallery");
          assert.equal(e2e.afterHome.frameCleared, true, "Returning to Projects Home must clear preview iframe so audio stops");
          assert.equal(e2e.afterCreate.view, "editor", "Completed + New Video build must auto-open in Studio Editor");
          assert.equal(e2e.afterCreate.title, "Earthquake Bridges Live");
          assert.equal(e2e.afterCreate.projectCount, 4);
          assert.equal(e2e.afterCreate.modalClosed, true);
        } finally {
          try { pageWs?.close(); } catch {}
          try { browserWs?.close(); } catch {}
          chromeProc.kill("SIGKILL");
          await fs.rm(chromeDataDir, { recursive: true, force: true }).catch(() => {});
        }
      }
      assert.ok(runnerCalls >= 3, `Expected mock buildRunner invocations, got ${runnerCalls}`);
    } finally {
      await studio.close();
    }
  } finally {
    await fs.rm(wsDir, { recursive: true, force: true }).catch(() => {});
    await fs.rm(outsideDir, { recursive: true, force: true }).catch(() => {});
  }
});

// 38. Multi-Agent Repeated Consensus Review Engine (Gate 1 Story, Gate 2 Hero Rig, Gate 3 Scene)
await test("Multi-Agent Repeated Consensus Review: strict fail-closed parsing, subprocess safety, full 3-gate E2E, rollback & resume validation", async () => {
  assert.deepEqual([...CONSENSUS_GATE_IDS], ["story", "hero", "scene"]);
  assert.deepEqual([...DEFAULT_CONSENSUS_PANEL], ["claude-cli", "codex-cli"]);

  // 1. Panel & gate inspection: reject mixed/unknown specs instead of silently weakening
  const bothAvail = inspectConsensusPanel("auto", { hasCmd: () => true });
  assert.deepEqual(bothAvail.panel, ["claude-cli", "codex-cli"]);
  assert.equal(bothAvail.isAuto, true);
  assert.deepEqual(bothAvail.missing, []);
  assert.deepEqual(bothAvail.unknown, []);

  const oneAvail = inspectConsensusPanel("claude+codex", { hasCmd: (bin) => bin === "claude" });
  assert.deepEqual(oneAvail.panel, ["claude-cli"]);
  assert.deepEqual(oneAvail.missing, ["codex-cli"]);
  assert.equal(oneAvail.isAuto, false);

  const mixedAutoBad = inspectConsensusPanel("auto+unknown", { hasCmd: () => true });
  assert.deepEqual(mixedAutoBad.unknown, ["unknown"]);
  assert.equal(mixedAutoBad.isAuto, false);
  assert.deepEqual(resolveConsensusPanel("auto+unknown", { hasCmd: () => true }), []);

  const mixedOff = inspectConsensusPanel("claude+off", { hasCmd: () => true });
  assert.equal(mixedOff.disabled, false);
  assert.deepEqual(mixedOff.unknown, ["off"]);

  assert.deepEqual(resolveConsensusPanel("off", { hasCmd: () => true }), []);
  assert.deepEqual(resolveConsensusPanel(false, { hasCmd: () => true }), []);
  assert.deepEqual(resolveConsensusPanel(["claude", "codex"], { hasCmd: () => true }), ["claude-cli", "codex-cli"]);

  assert.deepEqual(inspectConsensusGates("all"), { gates: ["story", "hero", "scene"], unknown: [] });
  assert.deepEqual(inspectConsensusGates("storyboard,rig,frames"), { gates: ["story", "hero", "scene"], unknown: [] });
  assert.deepEqual(inspectConsensusGates("story,scnee"), { gates: ["story"], unknown: ["scnee"] });
  assert.deepEqual(inspectConsensusGates("all,bogus"), { gates: ["story", "hero", "scene"], unknown: ["bogus"] });
  assert.deepEqual(resolveConsensusGates("story+scene"), ["story", "scene"]);

  // 2. Fail-closed verdict parsing (malformed approvals, ambiguous tokens, missing blockers section)
  const vOk = parseConsensusVerdict(JSON.stringify({ verdict: "APPROVE", blockers: [], notes: "Crisp hierarchy." }), "claude-cli");
  assert.equal(vOk.approved, true);
  assert.equal(vOk.verdict, "APPROVE");
  assert.equal(vOk.blockers.length, 0);

  // Malformed approval {"verdict":"APPROVE","blockers":[{}]} MUST fail closed!
  const vMalformedObj = parseConsensusVerdict(JSON.stringify({ verdict: "APPROVE", blockers: [{}] }), "codex-cli");
  assert.equal(vMalformedObj.approved, false);
  assert.equal(vMalformedObj.verdict, "REQUEST_CHANGES");
  assert.equal(vMalformedObj.blockers.length, 1);

  // Missing explicit blockers array alongside APPROVE MUST fail closed!
  const vMissingArr = parseConsensusVerdict(JSON.stringify({ verdict: "APPROVE" }), "claude-cli");
  assert.equal(vMissingArr.approved, false);
  assert.equal(vMissingArr.verdict, "REQUEST_CHANGES");

  // Non-string verdict, pass-only without verdict, contradictory pass:false, and outer VERDICT conflict MUST fail closed!
  const vArrVerdict = parseConsensusVerdict(JSON.stringify({ verdict: ["APPROVE"], blockers: [] }), "codex-cli");
  assert.equal(vArrVerdict.approved, false, "Array verdict must never coerce to APPROVE");
  const vPassOnly = parseConsensusVerdict(JSON.stringify({ pass: true, blockers: [] }), "codex-cli");
  assert.equal(vPassOnly.approved, false, "Missing explicit string verdict must never approve via pass:true fallback");
  const vContraPass = parseConsensusVerdict(JSON.stringify({ verdict: "APPROVE", pass: false, blockers: [] }), "codex-cli");
  assert.equal(vContraPass.approved, false, "Contradictory pass:false must fail closed");
  const vOuterConflict = parseConsensusVerdict('VERDICT: REQUEST_CHANGES\n{"verdict":"APPROVE","blockers":[]}', "claude-cli");
  assert.equal(vOuterConflict.approved, false, "Conflicting outer VERDICT line must fail closed");

  const vMismatch = parseConsensusVerdict(
    JSON.stringify({ verdict: "APPROVE", blockers: [{ id: "b1", area: "hook", issue: "Weak opening", fix: "Lead with paradox" }] }),
    "codex-cli"
  );
  assert.equal(vMismatch.approved, false);
  assert.equal(vMismatch.verdict, "REQUEST_CHANGES");

  const vEmpty = parseConsensusVerdict("{}", "claude-cli");
  assert.equal(vEmpty.approved, false);

  // Plain-text strictness: VERDICT: APPROVE_PENDING throws; APPROVE without BLOCKERS fails closed!
  assert.throws(() => parseConsensusVerdict("VERDICT: APPROVE_PENDING\nBLOCKERS: None", "codex-cli"), /Ambiguous plain-text verdict/i);
  const vTextNoBlockers = parseConsensusVerdict("VERDICT: APPROVE", "claude-cli");
  assert.equal(vTextNoBlockers.approved, false);

  const vTextFail = parseConsensusVerdict("VERDICT: REQUEST_CHANGES\nBLOCKERS:\n1. Scene 2 lacks contrast on mobile\n2. Missing 1831 date", "codex-cli");
  assert.equal(vTextFail.approved, false);
  assert.equal(vTextFail.parseFallback, true);
  assert.equal(vTextFail.blockers.length, 2);

  const vTextPass = parseConsensusVerdict("VERDICT: APPROVE\nBLOCKERS: None", "claude-cli");
  assert.equal(vTextPass.approved, true);
  assert.equal(vTextPass.blockers.length, 0);

  assert.throws(() => parseConsensusVerdict("totally unstructured prose with no verdict", "claude-cli"), /Unparseable consensus verdict/i);

  // 3. Blocker merging: full Unicode NFKC key without 80-char truncation collisions
  const longPrefix = "Desktop hero frame has a severe overlapping typography collision inside the primary caption block ";
  const merged = mergePanelBlockers([
    {
      reviewer: "claude-cli",
      approved: false,
      blockers: [
        { id: "b1", area: "ending", issue: "Final scene ends abruptly!", fix: "Add closing payoff callback" },
        { id: "b2", area: "clarity", issue: `${longPrefix}on panel A`, fix: "Fix panel A" },
        { id: "b3", area: "clarity", issue: "한국어 자막 대비가 낮음", fix: "Boost contrast" },
      ],
    },
    {
      reviewer: "codex-cli",
      approved: false,
      blockers: [
        { id: "b1", area: "ending", issue: "Final scene ends abruptly", fix: "Resolve hook cleanly" },
        { id: "b2", area: "clarity", issue: `${longPrefix}on panel B`, fix: "Fix panel B" },
        { id: "b3", area: "clarity", issue: "한국어 자막 대비가 낮음!", fix: "Darken pill" },
      ],
    },
  ]);
  assert.equal(merged.length, 4, "Long >80-char distinct blockers must NOT collide; Unicode duplicates MUST merge");
  assert.deepEqual(merged[0].reviewers, ["claude-cli", "codex-cli"]);
  assert.deepEqual(merged[2].reviewers, ["claude-cli", "codex-cli"]);

  // 4. runConsensusLoop: early stop, delta convergence, reviewer area="transport" NOT misclassified, mixed transport+rejected revision stops immediately
  let revCountEarly = 0;
  const earlyRes = await runConsensusLoop({
    gate: "story",
    subjectId: "early_demo",
    panel: ["claude-cli", "codex-cli"],
    maxRounds: 3,
    buildPrompt: ({ round }) => `Round ${round} prompt`,
    revise: async () => { revCountEarly++; return { accepted: true }; },
    reviewFn: async () => ({ verdict: "APPROVE", blockers: [], notes: "Ready" }),
  });
  assert.equal(earlyRes.converged, true);
  assert.equal(earlyRes.rounds, 1);
  assert.equal(revCountEarly, 0);

  // Reviewer-controlled area="transport" MUST still trigger revise (never treated as internal transport error!)
  let domainTransportRevised = 0;
  const domainTransRes = await runConsensusLoop({
    gate: "scene",
    subjectId: "s_net",
    panel: ["claude-cli"],
    maxRounds: 2,
    buildPrompt: () => "Scene prompt",
    revise: async ({ blockers }) => {
      domainTransportRevised++;
      assert.equal(blockers[0].area, "transport");
      return { accepted: true, summary: "Fixed TCP transport arrows" };
    },
    reviewFn: async ({ round }) =>
      round === 1
        ? { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "transport", issue: "TCP transport arrow reversed", fix: "Flip arrow" }] }
        : { verdict: "APPROVE", blockers: [] },
  });
  assert.equal(domainTransportRevised, 1, 'Reviewer-controlled area="transport" must trigger revision');
  assert.equal(domainTransRes.converged, true);

  // Mixed transport failure + rejected substantive revision MUST stop immediately (NEVER re-review unchanged artifact!)
  let mixedRounds = 0;
  const mixedRejRes = await runConsensusLoop({
    gate: "scene",
    subjectId: "s_mixed",
    panel: ["claude-cli", "codex-cli"],
    maxRounds: 3,
    buildPrompt: ({ round }) => { mixedRounds = Math.max(mixedRounds, round); return `Round ${round}`; },
    revise: async () => ({ accepted: false, summary: "Chrome QA regression; kept clean candidate" }),
    reviewFn: async ({ reviewer, round }) => {
      if (round === 1 && reviewer === "claude-cli") {
        return { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "craft", issue: "Cluttered corner", fix: "Trim labels" }] };
      }
      if (round === 1 && reviewer === "codex-cli") {
        throw new Error("Transient CLI timeout");
      }
      // If round 2 mistakenly ran on unchanged artifact, approving here would be a bug!
      return { verdict: "APPROVE", blockers: [] };
    },
  });
  assert.equal(mixedRejRes.converged, false);
  assert.equal(mixedRejRes.rounds, 1, "Rejected substantive revision must stop loop even when another reviewer had a transport error");
  assert.equal(mixedRounds, 1);

  // 5. Real subprocess safety regression tests via runCliSubprocess (EPIPE, SIGTERM-ignoring timeout -> SIGKILL, large stdout ignored)
  const epipeRes = await runCliSubprocess({
    cmd: process.execPath,
    args: ["-e", "process.exit(1)"],
    stdinText: "x".repeat(512 * 1024),
    ignoreStdout: false,
    timeoutMs: 5000,
    label: "epipe-test",
  });
  assert.equal(epipeRes.code, 1, "Early-exit child EPIPE must not crash parent");

  const tKill0 = performance.now();
  await assert.rejects(
    () =>
      runCliSubprocess({
        cmd: process.execPath,
        args: ["-e", "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000);"],
        stdinText: "hi",
        timeoutMs: 120,
        killGraceMs: 120,
        label: "sigkill-test",
      }),
    /timed out/i
  );
  assert.ok(performance.now() - tKill0 < 3000, "SIGTERM-resistant child must be escalated to SIGKILL promptly");

  const bigOutRes = await runCliSubprocess({
    cmd: process.execPath,
    args: ["-e", "process.stdout.write('A'.repeat(2 * 1024 * 1024));"],
    stdinText: "",
    ignoreStdout: true,
    timeoutMs: 5000,
    label: "ignore-stdout-test",
  });
  assert.equal(bigOutRes.code, 0, "Ignoring large stdout must complete cleanly without pipe deadlock");

  // 6. Clean-room prompt checks + Engine fail-fast CLI/option validation
  const sampleTopic = { id: "demo_bridge", title: "How Suspension Bridges Absorb Wind", preferredLayouts: ["editorial-poster", "before-after"], facts: ["Deck tuned to 0.2 Hz", "Cables flex 1.8 m"] };
  const sampleBp = {
    title: sampleTopic.title,
    narrativeArcId: "paradox_reveal",
    coreThesis: "Aerodynamic decks shed vortices safely.",
    hookStrategy: "Start with wind resonance.",
    closingPayoff: "Bridges breathe with the wind.",
    endingArchetype: "systems_zoomout",
    chosenThemeId: "architectural_cutaway",
    heroAssets: [{ id: "bridge_plate", name: "Suspension Deck", layers: ["cables", "deck"], usedInScenes: ["s1", "s2"] }],
    scenes: [
      { id: "s1", shortLabel: "1 · Resonance", layout: "editorial-poster", heroAssetId: "bridge_plate", narration: "Wind hits the deck at 0.2 Hz.", mustShowExact: ["0.2 Hz"], beats: [{ sentence: "Wind hits the deck at 0.2 Hz.", anchorWord: "Wind" }] },
      { id: "s2", shortLabel: "2 · Damping", layout: "before-after", heroAssetId: "bridge_plate", narration: "Cables flex 1.8 m to shed energy.", mustShowExact: ["1.8 m"], beats: [{ sentence: "Cables flex 1.8 m to shed energy.", anchorWord: "flex" }] },
    ],
  };
  assertReferenceFree(buildStoryConsensusPrompt({ topicSpec: sampleTopic, blueprint: sampleBp, pace: "short", vibe: "editorial", round: 1 }), "test_story_cons");
  assertReferenceFree(buildStoryRevisionPrompt({ topicSpec: sampleTopic, blueprint: sampleBp, blockers: merged, pace: "short", vibe: "editorial", allowedLayouts: NATIVE_FORMAT_IDS }), "test_story_rev");
  assertReferenceFree(buildHeroConsensusPrompt({ assetSpec: sampleBp.heroAssets[0], topicSpec: sampleTopic, themeName: "Architectural Cutaway", previewImgPath: "/tmp/h.jpg", readFilesInstruction: true }), "test_hero_cons");
  assertReferenceFree(buildHeroRevisionPrompt({ assetSpec: sampleBp.heroAssets[0], topicSpec: sampleTopic, code: "function hero_bridge_plate(api){}", blockers: merged }), "test_hero_rev");
  assertReferenceFree(buildSceneConsensusPrompt({ scene: sampleBp.scenes[0], layoutId: "editorial-poster", imgPaths: ["/tmp/1.jpg"], readFilesInstruction: true }), "test_scene_cons");

  await assert.rejects(
    () => buildImpulseVideo(sampleTopic, { outDir: path.join(os.tmpdir(), "imp-cons-guard-1"), consensus: true, reviewPanel: "auto+unknown" }),
    /Unsupported consensus reviewer/i
  );
  await assert.rejects(
    () => buildImpulseVideo(sampleTopic, { outDir: path.join(os.tmpdir(), "imp-cons-guard-2"), consensus: true, reviewPanel: "claude+codex", reviewGates: "story,scnee", consensusReviewFn: async () => ({ verdict: "APPROVE", blockers: [] }) }),
    /Invalid --review-gates/i
  );
  await assert.rejects(
    () => buildImpulseVideo(sampleTopic, { outDir: path.join(os.tmpdir(), "imp-cons-guard-3"), consensus: true, reviewPanel: "claude+codex", reviewRounds: 9, consensusReviewFn: async () => ({ verdict: "APPROVE", blockers: [] }) }),
    /Invalid --review-rounds/i
  );
  const helpOut = execFileSync(process.execPath, [new URL("../bin/impulse.mjs", import.meta.url).pathname, "--help"], { encoding: "utf8" });
  assert.ok(helpOut.includes("--consensus") && helpOut.includes("--review-panel") && helpOut.includes("--review-rounds") && helpOut.includes("--review-gates"));

  // 7. Deterministic Full-Pipeline E2E Integration Tests via buildImpulseVideo (mock loopback LLM + valid MP3/JPEG + mock Chrome pool)
  const validMp3Buf = execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=24000:duration=1.2",
    "-af", "volume=-18dB", "-c:a", "libmp3lame", "-q:a", "9", "-f", "mp3", "pipe:1",
  ]);
  const validJpgBuf = execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "color=c=0x1e3a5f:s=64x36:d=0.04",
    "-frames:v", "1", "-f", "mjpeg", "pipe:1",
  ]);

  const makeHeroJs = (tag = "v1", includeDeck = true) => `function hero_bridge_plate(api, opts = {}) {
    const p = (opts && opts.prefix) ? String(opts.prefix) : "bp_";
    const root = api.el("g", { "data-ver": "${tag}" });
    const cables = api.el("g", {});
    cables.appendChild(api.el("path", { id: p + "c1", d: "M 40 200 Q 480 40 920 200", fill: "none", stroke: "#0f4c81", "stroke-width": 4 }));
    root.appendChild(cables);
    ${includeDeck ? `const deck = api.el("g", {}); deck.appendChild(api.el("rect", { id: p + "d1", x: 40, y: 260, width: 880, height: 28, fill: "#1e293b" })); root.appendChild(deck);` : ""}
    return { root, layers: { cables${includeDeck ? ", deck" : ""} }, bounds: { w: 960, h: 540 }, setState() {} };
  }`;
  const makeSceneJs = (fnName, factTxt, marker = "v1") => `function ${fnName}(root, api) {
    /* ${marker} */
    const st = api.createStage(root, { fill: "#f5edd9", color: "#141413" });
    const rig = api.hero("bridge_plate", { prefix: "${fnName}_" });
    st.svg.appendChild(rig.root);
    const lbl = api.el("text", { x: 100, y: 120, fill: "#141413", "font-size": 24 }, "${factTxt}");
    st.svg.appendChild(lbl);
    return { update(S) { const vp = st.update(S.viewport); rig.fitToBox(20, 40, vp.w - 40, vp.h - 100, "contain"); api.reveal(lbl, S.beat(0)); } };
  }`;

  let llmMode = { heroRevDropLayer: false, scenePolishBreakQa: false };
  let llmCounters = { story: 0, cine: 0, storyRev: 0, hero: 0, heroRev: 0, scene: 0, scenePolish: 0 };
  const mockLlmServer = http.createServer(async (req, res) => {
    let rawBody = "";
    for await (const chunk of req) rawBody += chunk;
    const body = JSON.parse(rawBody || "{}");
    const prompt = String(body.messages?.[0]?.content || "");
    let reply = "";
    if (prompt.includes("applying surgical peer-review revisions")) {
      llmCounters.storyRev++;
      reply = JSON.stringify({
        ...sampleBp,
        hookStrategy: "Cold-open wind shear resonance hook.",
        closingPayoff: "Aerodynamic decks turn wind force into harmless vortex shedding.",
        revisionSummary: "Sharpened hook and closing payoff per dual consensus",
        scenes: [
          { ...sampleBp.scenes[0], layout: "before-after", narration: "Crosswinds strike suspension decks at 0.2 Hz.", beats: [{ sentence: "Crosswinds strike suspension decks at 0.2 Hz.", anchorWord: "0.2", slotIdx: 0, motionVerb: "draw", action: "Show deck resonance" }] },
          { ...sampleBp.scenes[1], layout: "editorial-poster", narration: "Steel cables flex 1.8 m to shed wind energy.", beats: [{ sentence: "Steel cables flex 1.8 m to shed wind energy.", anchorWord: "1.8", slotIdx: 0, motionVerb: "settle", action: "Show damped deck" }] },
        ],
      });
    } else if (prompt.includes("Cinematographer") || prompt.includes("sceneDirection")) {
      llmCounters.cine++;
      reply = JSON.stringify({
        chosenThemeId: "architectural_cutaway",
        themeRationale: "Technical schematic clarity.",
        headerLock: "NUM · UPPERCASE",
        visualIdentity: { headerStyle: "Bold", chromeStyle: "1px hairline", accentPrimary: "#0f4c81", accentSecondary: "#c98a2b", alertColor: "#c8402f", recurringMotif: "suspension cable" },
        heroAssets: sampleBp.heroAssets,
        sceneDirection: [
          { id: "s1", layout: "editorial-poster", heroAssetId: "bridge_plate", beatChoreography: [{ slotIdx: 0, motionVerb: "draw", action: "Draw bridge" }] },
          { id: "s2", layout: "before-after", heroAssetId: "bridge_plate", beatChoreography: [{ slotIdx: 0, motionVerb: "settle", action: "Damp bridge" }] },
        ],
      });
    } else if (prompt.includes("upgrading a Shared Hero SVG Rig")) {
      llmCounters.heroRev++;
      reply = makeHeroJs("v2_upgraded", !llmMode.heroRevDropLayer);
    } else if (prompt.includes("reusable layered SVG Hero Rig")) {
      llmCounters.hero++;
      reply = makeHeroJs("v1_initial", true);
    } else if (prompt.includes("surgical Gate 3 Visual Craft")) {
      llmCounters.scenePolish++;
      const fnM = prompt.match(/function\s+(mount_[a-zA-Z0-9_]+)/);
      const fnName = fnM ? fnM[1] : "mount_demo_s1";
      const factTxt = fnName.endsWith("s2") ? "1.8 m" : "0.2 Hz";
      reply = makeSceneJs(fnName, factTxt, llmMode.scenePolishBreakQa ? "BREAK_QA" : "polished_v2");
    } else if (prompt.includes("Principal Motion-Graphics Director")) {
      llmCounters.scene++;
      const fnM = prompt.match(/function\s+(mount_[a-zA-Z0-9_]+)/);
      const fnName = fnM ? fnM[1] : "mount_demo_s1";
      const factTxt = fnName.endsWith("s2") ? "1.8 m" : "0.2 Hz";
      reply = makeSceneJs(fnName, factTxt, "initial_v1");
    } else {
      llmCounters.story++;
      reply = JSON.stringify({
        narrativeArcId: "paradox_reveal",
        coreThesis: sampleBp.coreThesis,
        hookStrategy: sampleBp.hookStrategy,
        closingPayoff: sampleBp.closingPayoff,
        endingArchetype: "systems_zoomout",
        recommendedThemeId: "architectural_cutaway",
        scenes: sampleBp.scenes,
      });
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { content: reply } }] }));
  });

  await new Promise((resolve) => mockLlmServer.listen(0, "127.0.0.1", resolve));
  const mockAddr = mockLlmServer.address();
  const prevLocalBase = process.env.IMPULSE_LOCAL_BASE_URL;
  process.env.IMPULSE_LOCAL_BASE_URL = `http://127.0.0.1:${mockAddr.port}/v1`;
  const e2eRoot = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-cons-e2e-"));

  const makeMockPool = (poolOpts = {}) => ({
    async auditHeroAsset({ code, outPath }) {
      const hasDeck = code.includes("deck");
      if (!poolOpts.omitHeroPreview && outPath) {
        await fs.mkdir(path.dirname(outPath), { recursive: true });
        await fs.writeFile(outPath, validJpgBuf);
      }
      return {
        err: null,
        svgNodes: 90,
        layerNames: hasDeck ? ["cables", "deck"] : ["cables"],
        bounds: poolOpts.badHeroBounds ? { w: 0, h: 0 } : { w: 960, h: 540 },
      };
    },
    async auditScene({ sceneCode, qaDir, tag }) {
      await fs.mkdir(qaDir, { recursive: true });
      const midPath = path.join(qaDir, `${tag}_d2.jpg`);
      const heroPath = path.join(qaDir, `${tag}_hero.jpg`);
      const mobPath = path.join(qaDir, `${tag}_mob.jpg`);
      await fs.writeFile(midPath, validJpgBuf);
      await fs.writeFile(heroPath, validJpgBuf);
      if (!poolOpts.omitSceneMobile) await fs.writeFile(mobPath, validJpgBuf);
      const isBroken = sceneCode.includes("BREAK_QA");
      const emptyDom = { collisions: [], textShapeCollisions: [], borderCrossings: [], subZoneHits: [], outOfBounds: [] };
      return {
        err: null,
        exceptions: [],
        svgNodes: 80,
        visualScore: 80,
        brokenImages: 0,
        missingFacts: [],
        pacing: { earlyPct: 25, midPct: 45, latePct: 30 },
        pauseLeaks: 0,
        pauseChecks: 2,
        maxActiveWords: 12,
        maxActiveLabels: 4,
        avgActiveWords: 8,
        cognitiveOverload: false,
        finalFrameGhosted: false,
        avgFrameMs: 1.2,
        maxFrameMs: 2.1,
        domDesktop: isBroken ? { ...emptyDom, collisions: ["overlap"] } : emptyDom,
        domTablet: emptyDom,
        domMobile: emptyDom,
        deskImgs: [midPath, midPath, midPath],
        heroImg: heroPath,
        mobileHeroImg: poolOpts.omitSceneMobile ? "" : mobPath,
      };
    },
    async close() {},
  });

  try {
    // Scenario A: Full 3-Gate Convergence (Gate 1 2 rounds -> Gate 2 2 rounds -> Gate 3 2 rounds on s1, 1 round on s2)
    let ttsCallsA = 0;
    const outA = path.join(e2eRoot, "scenario_a");
    const manA = await buildImpulseVideo(sampleTopic, {
      outDir: outA,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { ttsCallsA++; await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewRounds: 3,
      reviewGates: "all",
      consensusReviewFn: async ({ gate, subjectId, round, reviewer, imgPaths }) => {
        if (gate === "story" && round === 1 && reviewer === "claude-cli") {
          return { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "hook", issue: "Opening needs sharper tension", fix: "Lead with crosswind resonance" }] };
        }
        if (gate === "hero" && round === 1 && reviewer === "codex-cli") {
          assert.equal(imgPaths.length, 1, "Gate 2 hero review must receive readable preview JPEG");
          return { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "craft", issue: "Strengthen cable curve contrast", fix: "Bold suspension contour" }] };
        }
        if (gate === "scene" && subjectId === "s1" && round === 1 && reviewer === "claude-cli") {
          assert.equal(imgPaths.length, 3, "Gate 3 scene review must receive all 3 rendered stills");
          return { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "clarity", issue: "Boost 0.2 Hz callout hierarchy", fix: "Enlarge focal badge" }] };
        }
        return { verdict: "APPROVE", blockers: [], notes: "Clean" };
      },
    });
    assert.equal(manA.verification.passed, true, "Full 3-gate converged build must pass verification");
    assert.equal(manA.verification.consensusConverged, true);
    assert.equal(manA.verification.consensusFailures, 0);
    assert.equal(manA.consensus.allConverged, true);
    assert.equal(manA.consensus.story.rounds, 2);
    assert.equal(manA.scenes[0].layout, "before-after", "Gate 1 consensus layout swap must not be overwritten back to preferredLayouts");
    assert.equal(manA.scenes[1].layout, "editorial-poster", "Gate 1 consensus layout swap must persist into final manifest");
    assert.equal(manA.consensus.heroes[0].rounds, 2);
    assert.equal(manA.consensus.scenes.find((s) => s.subjectId === "s1").rounds, 2);
    assert.equal(manA.consensus.scenes.find((s) => s.subjectId === "s2").rounds, 1);
    assert.ok(ttsCallsA >= 2, "Audio must synthesize after Gate 1 converges");
    const auditDiskA = JSON.parse(await fs.readFile(path.join(outA, "stages", "consensus_audit.json"), "utf8"));
    assert.equal(auditDiskA.allConverged, true);
    assert.ok(auditDiskA.story.artifactHash && auditDiskA.heroes[0].artifactHash && auditDiskA.scenes[0].artifactHash);
    const s1CodeDisk = await fs.readFile(path.join(outA, "stages", "05_scenes", "s1.js"), "utf8");
    assert.ok(s1CodeDisk.includes("polished_v2"), "Accepted Gate 3 polish must be persisted to stages/05_scenes/s1.js");
    const heroCodeDisk = await fs.readFile(path.join(outA, "stages", "03_heroes", "bridge_plate.js"), "utf8");
    assert.ok(heroCodeDisk.includes("v2_upgraded"), "Accepted Gate 2 hero upgrade must be persisted");

    // Scenario B: --resume cache validation (same panel reuses Gate 1 & Gate 2 + audio; altered blueprint reruns Gate 1 & invalidates cached audio!)
    let resumeReviewGatesCalled = [];
    let ttsCallsResumeSame = 0;
    const manResumeSame = await buildImpulseVideo(sampleTopic, {
      outDir: outA,
      resume: true,
      onlyScene: "s2",
      agent: "openai-compat:mock-llm",
      split: "single",
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { ttsCallsResumeSame++; await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewGates: "all",
      consensusReviewFn: async ({ gate, subjectId }) => {
        resumeReviewGatesCalled.push(`${gate}:${subjectId}`);
        return { verdict: "APPROVE", blockers: [] };
      },
    });
    assert.equal(manResumeSame.verification.passed, true);
    assert.equal(ttsCallsResumeSame, 0, "Resuming with valid cached Gate 1 consensus must reuse audio");
    assert.ok(!resumeReviewGatesCalled.includes("story:demo_bridge"), "Valid cached Gate 1 consensus must be reused");
    assert.ok(!resumeReviewGatesCalled.includes("hero:bridge_plate"), "Valid cached Gate 2 consensus must be reused");
    assert.ok(!resumeReviewGatesCalled.includes("scene:s1"), "Unmodified cached s1 with valid consensus must be reused");
    assert.ok(resumeReviewGatesCalled.includes("scene:s2"), "Target --scene s2 must run Gate 3");

    // Changing topicSpec.facts on --resume MUST invalidate cached Gate 1 consensus hash even if blueprint JSON didn't change!
    let gate1CalledOnFactChange = 0;
    const manFactChange = await buildImpulseVideo(
      { ...sampleTopic, facts: ["Deck tuned to 0.2 Hz", "Cables flex 2.4 m (updated fact)"] },
      {
        outDir: outA,
        resume: true,
        onlyScene: "s2",
        agent: "openai-compat:mock-llm",
        split: "single",
        thumbnails: false,
        aligner: "proportional",
        ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
        sharedChromePool: makeMockPool(),
        consensus: true,
        reviewPanel: "claude+codex",
        reviewGates: "all",
        consensusReviewFn: async ({ gate }) => {
          if (gate === "story") gate1CalledOnFactChange++;
          return { verdict: "APPROVE", blockers: [] };
        },
      }
    );
    assert.equal(manFactChange.verification.passed, true);
    assert.ok(gate1CalledOnFactChange >= 2, "Changing topicSpec.facts on --resume must invalidate Gate 1 cached approval");

    // Removing mobile-hero still from cached scene s1 MUST block cached Gate 3 reuse and force fresh QA!
    const cacheForMob = JSON.parse(await fs.readFile(path.join(outA, "scenes.cache.json"), "utf8"));
    const s1MobPath = cacheForMob.finalScenes[0]?.qa?.mobileHeroImg;
    if (s1MobPath) await fs.rm(s1MobPath, { force: true });
    let s1RereviewedAfterMissingMob = 0;
    const manMissingCachedMob = await buildImpulseVideo(
      { ...sampleTopic, facts: ["Deck tuned to 0.2 Hz", "Cables flex 2.4 m (updated fact)"] },
      {
        outDir: outA,
        resume: true,
        onlyScene: "s2",
        agent: "openai-compat:mock-llm",
        split: "single",
        thumbnails: false,
        aligner: "proportional",
        ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
        sharedChromePool: makeMockPool(),
        consensus: true,
        reviewPanel: "claude+codex",
        reviewGates: "all",
        consensusReviewFn: async ({ gate, subjectId }) => {
          if (gate === "scene" && subjectId === "s1") s1RereviewedAfterMissingMob++;
          return { verdict: "APPROVE", blockers: [] };
        },
      }
    );
    assert.equal(manMissingCachedMob.verification.passed, true);
    assert.ok(s1RereviewedAfterMissingMob >= 2, "Cached scene missing mobile-hero still must rerun QA & Gate 3");

    // Mutate cached hero code (hash mismatch) while stale bridge_plate_preview.jpg exists on disk:
    // Gate 2 MUST re-render fresh preview (and fail closed if auditHeroAsset writes nothing — NEVER review stale JPEG!)
    const cacheForHero = JSON.parse(await fs.readFile(path.join(outA, "scenes.cache.json"), "utf8"));
    cacheForHero.heroAssets[0].code = cacheForHero.heroAssets[0].code.replace("v2_upgraded", "v3_mutated");
    await fs.writeFile(path.join(outA, "scenes.cache.json"), JSON.stringify(cacheForHero, null, 2));
    let heroReviewerCalledOnStale = 0;
    const manStaleHeroPreview = await buildImpulseVideo(
      { ...sampleTopic, facts: ["Deck tuned to 0.2 Hz", "Cables flex 2.4 m (updated fact)"] },
      {
        outDir: outA,
        resume: true,
        onlyScene: "s2",
        agent: "openai-compat:mock-llm",
        split: "single",
        thumbnails: false,
        aligner: "proportional",
        ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
        sharedChromePool: makeMockPool({ omitHeroPreview: true }),
        consensus: true,
        reviewPanel: "claude+codex",
        reviewGates: "hero",
        consensusReviewFn: async ({ gate }) => {
          if (gate === "hero") heroReviewerCalledOnStale++;
          return { verdict: "APPROVE", blockers: [] };
        },
      }
    );
    assert.equal(heroReviewerCalledOnStale, 0, "Hash-mismatched cached hero must NEVER be reviewed using a stale leftover preview JPEG");
    assert.equal(manStaleHeroPreview.verification.passed, false);

    // Mutate cached blueprint narration so hash no longer matches -> --resume MUST rerun Gate 1 and invalidate audio when revised!
    const cacheObj = JSON.parse(await fs.readFile(path.join(outA, "scenes.cache.json"), "utf8"));
    cacheObj.blueprint.scenes[0].narration = "Stale edited narration requiring fresh Gate 1 review.";
    await fs.writeFile(path.join(outA, "scenes.cache.json"), JSON.stringify(cacheObj, null, 2));
    let ttsCallsResumeInvalidated = 0;
    let gate1ReranOnResume = 0;
    const manResumeInv = await buildImpulseVideo(sampleTopic, {
      outDir: outA,
      resume: true,
      agent: "openai-compat:mock-llm",
      split: "single",
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { ttsCallsResumeInvalidated++; await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewGates: "all",
      consensusReviewFn: async ({ gate, round }) => {
        if (gate === "story") {
          gate1ReranOnResume++;
          if (round === 1) {
            return { verdict: "REQUEST_CHANGES", blockers: [{ id: "b1", area: "facts", issue: "Restore 0.2 Hz metric", fix: "Put 0.2 Hz in s1" }] };
          }
        }
        return { verdict: "APPROVE", blockers: [] };
      },
    });
    assert.equal(manResumeInv.verification.passed, true);
    assert.ok(gate1ReranOnResume >= 2, "Stale blueprint hash must force Gate 1 rerun on --resume");
    assert.ok(ttsCallsResumeInvalidated >= 2, "Gate 1 story revision on --resume MUST invalidate cached audio and re-synthesize");

    // Scenario C: Gate 1 non-convergence MUST stop BEFORE TTS, Hero Rigs, or Scenes!
    const outC = path.join(e2eRoot, "scenario_c");
    const preHeroCount = llmCounters.hero;
    const preSceneCount = llmCounters.scene;
    let ttsCallsC = 0;
    const manC = await buildImpulseVideo(sampleTopic, {
      outDir: outC,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { ttsCallsC++; await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewRounds: 2,
      reviewGates: "all",
      consensusReviewFn: async () => ({
        verdict: "REQUEST_CHANGES",
        blockers: [{ id: "b1", area: "pacing", issue: "Core thesis unresolved", fix: "Rewrite arc" }],
      }),
    });
    assert.equal(manC.stoppedAtGate, "story");
    assert.equal(manC.verification.passed, false);
    assert.equal(manC.verification.consensusFailures, 1);
    assert.equal(ttsCallsC, 0, "Gate 1 non-convergence must NOT launch TTS");
    assert.equal(llmCounters.hero, preHeroCount, "Gate 1 non-convergence must NOT launch Hero Rig authoring");
    assert.equal(llmCounters.scene, preSceneCount, "Gate 1 non-convergence must NOT launch Scene authoring");
    const auditDiskC = JSON.parse(await fs.readFile(path.join(outC, "stages", "consensus_audit.json"), "utf8"));
    assert.equal(auditDiskC.stoppedAtGate, "story");
    assert.equal(auditDiskC.allConverged, false);

    // Scenario D1: Gate 2 missing hero preview MUST record fail-closed failure (never silently skip!)
    const outD1 = path.join(e2eRoot, "scenario_d1");
    const manD1 = await buildImpulseVideo(sampleTopic, {
      outDir: outD1,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool({ omitHeroPreview: true }),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewGates: "hero",
      consensusReviewFn: async () => ({ verdict: "APPROVE", blockers: [] }),
    });
    assert.equal(manD1.verification.passed, false, "Missing hero preview must fail closed");
    assert.ok(manD1.verification.consensusFailures >= 1);
    assert.equal(manD1.consensus.heroes[0].converged, false);

    // Scenario D2: Gate 2 hero revision missing required layer MUST be rejected & preserve original verified plate!
    llmMode.heroRevDropLayer = true;
    const outD2 = path.join(e2eRoot, "scenario_d2");
    const manD2 = await buildImpulseVideo(sampleTopic, {
      outDir: outD2,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewRounds: 3,
      reviewGates: "hero",
      consensusReviewFn: async () => ({
        verdict: "REQUEST_CHANGES",
        blockers: [{ id: "b1", area: "craft", issue: "Refine deck truss", fix: "Add bracing" }],
      }),
    });
    llmMode.heroRevDropLayer = false;
    assert.equal(manD2.verification.passed, false);
    assert.equal(manD2.consensus.heroes[0].converged, false);
    assert.equal(manD2.consensus.heroes[0].rounds, 1);
    assert.equal(manD2.consensus.heroes[0].history[0].revisionApplied, false);
    const heroKept = await fs.readFile(path.join(outD2, "stages", "03_heroes", "bridge_plate.js"), "utf8");
    assert.ok(heroKept.includes("v1_initial"), "Rejected hero revision missing required layer must keep original verified plate");

    // Scenario E1: Gate 3 missing mobile-hero still MUST fail closed without calling reviewers
    let gate3MissingReviewerCalls = 0;
    const outE1 = path.join(e2eRoot, "scenario_e1");
    const manE1 = await buildImpulseVideo(sampleTopic, {
      outDir: outE1,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool({ omitSceneMobile: true }),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewGates: "scene",
      consensusReviewFn: async () => { gate3MissingReviewerCalls++; return { verdict: "APPROVE", blockers: [] }; },
    });
    assert.equal(gate3MissingReviewerCalls, 0, "Gate 3 must refuse to invoke reviewers on incomplete image sets");
    assert.equal(manE1.verification.passed, false);
    assert.ok(manE1.verification.consensusFailures >= 2);

    // Scenario E2: Gate 3 Chrome QA regression during polish MUST roll back and preserve clean initial_v1 code
    llmMode.scenePolishBreakQa = true;
    const outE2 = path.join(e2eRoot, "scenario_e2");
    const manE2 = await buildImpulseVideo(sampleTopic, {
      outDir: outE2,
      agent: "openai-compat:mock-llm",
      split: "single",
      scenes: 2,
      thumbnails: false,
      aligner: "proportional",
      ttsFn: async (_txt, outPath) => { await fs.writeFile(outPath, validMp3Buf); },
      sharedChromePool: makeMockPool(),
      consensus: true,
      reviewPanel: "claude+codex",
      reviewRounds: 3,
      reviewGates: "scene",
      consensusReviewFn: async () => ({
        verdict: "REQUEST_CHANGES",
        blockers: [{ id: "b1", area: "clarity", issue: "Improve badge alignment", fix: "Nudge badge" }],
      }),
    });
    llmMode.scenePolishBreakQa = false;
    assert.equal(manE2.verification.passed, false);
    assert.equal(manE2.verification.desktopIssues, 0, "Zero-regression latch must keep 0 Chrome overlaps");
    const s1Kept = await fs.readFile(path.join(outE2, "stages", "05_scenes", "s1.js"), "utf8");
    assert.ok(s1Kept.includes("initial_v1") && !s1Kept.includes("BREAK_QA"), "Rejected polish must preserve clean pre-polish code");
  } finally {
    if (prevLocalBase === undefined) delete process.env.IMPULSE_LOCAL_BASE_URL;
    else process.env.IMPULSE_LOCAL_BASE_URL = prevLocalBase;
    await new Promise((resolve) => mockLlmServer.close(resolve));
    await fs.rm(e2eRoot, { recursive: true, force: true }).catch(() => {});
  }
});

console.log(`\nALL ${passed} IMPULSE v${IMPULSE_VERSION} TESTS PASSED!`);
