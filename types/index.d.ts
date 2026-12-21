export type ImpulseViewportId = "desktop" | "tablet" | "mobile";
export type ImpulseVibeId = "editorial" | "punchy" | "doomscroll";
export type ImpulseIntakeBudget = "strict" | "balanced" | "off";
export type ImpulseEndingArchetypeId =
  | "bookend_mirror"
  | "systems_zoomout"
  | "open_horizon"
  | "practical_button"
  | "native_film_coda"
  | "ouroboros_loop";
export type ImpulseMusicMode = "subtle" | "off";

export interface ImpulseIntakeTelemetry {
  avgActiveWords: number;
  maxActiveWords: number;
  maxActiveLabels: number;
  cognitiveOverloadScenes: number;
}

export type ImpulseNativeLayoutId =
  | "chambers"
  | "hero-chart"
  | "before-after"
  | "editorial-poster"
  | "media-spotlight"
  | "incident-diff"
  | "sankey-flow"
  | "spatial-atlas"
  | "canvas-sim"
  | "clause-redline"
  | "depth-cutaway";

export type ImpulseLayoutId = ImpulseNativeLayoutId | "open-world";

export type ImpulseSymbolDomain = "bio" | "finance" | "property" | "craft" | "music" | "general";

export type ImpulseTtsProvider =
  | "openai"
  | "kokoro"
  | "openai-compat"
  | "local-api"
  | "local"
  | "macos-say";

export type ImpulseVoiceStyle =
  | "documentary"
  | "hook"
  | "mechanism"
  | "verdict"
  | "punchy"
  | "doomscroll"
  | "pop_zine"
  | "arcade_hud"
  | "sketch_doodle"
  | "editorial_collage";

export type ImpulseCriticMode =
  | "auto"
  | "self"
  | "off"
  | "codex-cli"
  | "claude-cli"
  | "gemini-api"
  | "openai-api";

export interface ImpulsePerformanceSummary {
  agentSpec?: string;
  directorSpec?: string;
  repairSpec?: string;
  intakeBudget?: ImpulseIntakeBudget | string;
  concurrency?: number | null;
  ttsProvider?: string;
  sceneCount?: number;
  totalWallSec: number;
  timeToFirstPlayableSec: number | null;
  overlapSavedSec?: number;
  stage4aParallelWorkers?: number | null;
  stage4aRepairRounds?: number;
  intakeSummary?: ImpulseIntakeTelemetry | null;
  modelTier: string;
  billingMode: "subscription-cli" | "api" | "local-free" | "hybrid";
  stages: Record<string, { sec: number; [k: string]: unknown }>;
  llmCalls?: Array<Record<string, unknown>>;
  llmCallCount?: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  ttsChars: number;
  ttsCalls?: number;
  ttsCacheHits: number;
  ttsCacheHitRatePct?: number;
  apiEquivalentCostUsd: number;
  incrementalCashCostUsd: number;
  ttsCostUsd: number;
  totalEstimatedCostUsd: number;
  projected100VideosUsd: number;
  projected100VideosApiEquivUsd: number;
  videosPerHourSingleStream: number;
}

export type ImpulseGaugeStyle = "telemetry" | "sticker" | "arcade_hp" | "doodle" | "audit_scale";
export type ImpulseSfxProfile = "editorial" | "editorial_crisp" | "pop_zine" | "arcade_8bit" | "sketch_marker";

export type ImpulseThemeId =
  | "architectural_cutaway"
  | "optical_light_table"
  | "illustrated_field_manual"
  | "kinetic_transit_atlas"
  | "annotated_workbench"
  | "pop_zine_brutalist"
  | "arcade_hud"
  | "sketch_doodle"
  | "editorial_collage";

export interface VisualIdentitySpec {
  headerStyle?: string;
  chromeStyle?: string;
  accentPrimary?: string;
  accentSecondary?: string;
  alertColor?: string;
  recurringMotif?: string;
}

export interface ThumbnailHookSpec {
  kicker: string;
  headline: string;
  heroMetric: string;
  subline: string;
}

export interface SceneVisionCriticReport {
  mode?: "vision";
  provider?: string;
  avgScore: number;
  scores: {
    hookAndHierarchy: number;
    detailDepth: number;
    antiSlopCraft: number;
    showDontTell: number;
    mobileNativeCraft: number;
    intakeClarity?: number;
  };
  polished: boolean;
  pass?: boolean;
  aiSlopFlags: string[];
  detailGaps: string[];
  criticPass1TransportError?: boolean;
  criticPass2TransportError?: boolean;
  polishTransportError?: boolean;
  error?: string;
}

export interface SceneConsensusCriticReport {
  mode: "consensus";
  provider?: string;
  avgScore: null;
  scores: null;
  polished: boolean;
  pass: boolean;
  aiSlopFlags: string[];
  detailGaps: string[];
  criticPass1TransportError?: boolean;
  criticPass2TransportError?: boolean;
  polishTransportError?: boolean;
  consensus: {
    converged: boolean;
    rounds: number;
    blockersResolved: number;
    openBlockersCount: number;
    panel: string[];
  };
  error?: string;
}

export type SceneCriticReport = SceneVisionCriticReport | SceneConsensusCriticReport;

export interface TopicSpec {
  id: string;
  title: string;
  domain?: string;
  sourceLabel?: string;
  sceneCount?: number;
  vibe?: ImpulseVibeId;
  intakeBudget?: ImpulseIntakeBudget;
  endingArchetype?: ImpulseEndingArchetypeId | "auto";
  music?: ImpulseMusicMode | boolean;
  preferredThemeId?: ImpulseThemeId;
  preferredLayouts?: ImpulseLayoutId[];
  assets?: Record<string, string>;
  learnerContext?: string;
  facts: string[];
}

export type ImpulseAuthorMode = "code" | "declarative";
export type ImpulseDirectorMode = "writers-room" | "unified" | "single-pass";

export interface BuildImpulseOptions {
  outDir?: string;
  inputDir?: string;
  agent?: string;
  directorAgent?: string;
  storyAgent?: string;
  heroAgent?: string;
  sceneAgent?: string;
  repairAgent?: string | null;
  pace?: "auto" | "short" | "story";
  scenes?: number;
  noHeroRig?: boolean;
  fast?: boolean;
  split?: "auto" | "single" | "series";
  splitMode?: "auto" | "single" | "series";
  maxEpisodes?: number;
  seriesConcurrency?: number;
  authorMode?: ImpulseAuthorMode;
  directorMode?: ImpulseDirectorMode;
  concurrency?: number;
  qaConcurrency?: number;
  vibe?: ImpulseVibeId;
  intakeBudget?: ImpulseIntakeBudget;
  ending?: ImpulseEndingArchetypeId | "auto";
  endingArchetype?: ImpulseEndingArchetypeId | "auto";
  music?: ImpulseMusicMode | boolean;
  musicMode?: ImpulseMusicMode | boolean;
  theme?: ImpulseThemeId;
  defaultViewport?: "auto" | ImpulseViewportId;
  critic?: ImpulseCriticMode;
  consensus?: boolean | string;
  reviewPanel?: string | string[] | boolean | null;
  reviewRounds?: number;
  reviewGates?: string | string[] | boolean | null;
  consensusReviewFn?: (ctx: {
    reviewer: string;
    prompt: string;
    imgPaths: string[];
    round: number;
    gate: string;
    subjectId: string;
  }) => Promise<unknown>;
  mode?: "auto" | "open-world";
  resume?: boolean;
  onlyScene?: string | null;
  assets?: Record<string, string>;
  assetUrls?: Record<string, string>;
  audioSrc?: string;
  mountId?: string;
  ttsProvider?: ImpulseTtsProvider;
  ttsFn?: (
    text: string,
    outPath: string,
    meta: { voice: string; voiceStyle?: string; scene: Record<string, unknown> }
  ) => Promise<void>;
  voice?: string;
  voiceStyle?: ImpulseVoiceStyle;
  aligner?: "auto" | "proportional";
  cacheDir?: string;
  noCache?: boolean;
  keepTmp?: boolean;
  thumbnails?: boolean;
  maxRepairRounds?: number;
  sharedChromePool?: unknown;
  audioDaemonUrl?: string;
  audioDaemonToken?: string;
}

export interface ImpulseManifestScene {
  id: string;
  layout: ImpulseLayoutId;
  narrativeRole?: string;
  fnName: string;
  shortLabel: string;
  narration: string;
  beatStarts: number[];
  beatVerbs?: string[];
  durationSec: number;
  svgNodes: number;
  visualScore: number;
  pacing: { earlyPct: number; midPct: number; latePct: number };
  repairs: number;
  missingFacts: string[];
  maxActiveWords?: number | null;
  maxActiveLabels?: number | null;
  avgActiveWords?: number | null;
  cognitiveOverload?: boolean;
  critic?: SceneCriticReport | null;
}

export interface ImpulseManifest {
  engine: "impulse-video";
  version: string;
  license: "Apache-2.0";
  id: string;
  outDir: string;
  title: string;
  stoppedAtGate?: "story" | "hero" | "scene";
  agentSpec: string;
  directorSpec: string;
  storySpec?: string;
  sceneAgent?: string;
  repairAgent?: string;
  authorMode?: ImpulseAuthorMode;
  fastMode?: boolean;
  directorMode?: ImpulseDirectorMode;
  vibe: ImpulseVibeId;
  intakeBudget?: ImpulseIntakeBudget;
  endingArchetype?: ImpulseEndingArchetypeId;
  endingCadence?: string;
  musicMode?: ImpulseMusicMode;
  stage4aParallelWorkers?: number;
  stage4aRepairRounds?: number;
  intakeTelemetry?: ImpulseIntakeTelemetry;
  casualGaugeSpec: Record<string, unknown> | null;
  narrativeArcId: string | null;
  coreThesis?: string;
  hookStrategy: string;
  closingPayoff?: string;
  recurringMotif: string;
  storyAudit: Record<string, unknown> | null;
  theme: string;
  themeId: ImpulseThemeId;
  themeFamily?: "precision" | "casual";
  toneLock?: Record<string, unknown>;
  visualIdentity?: VisualIdentitySpec;
  thumbnailHook: ThumbnailHookSpec | null;
  durationSec: number;
  totalWallSec: number;
  performance?: ImpulsePerformanceSummary;
  verification: {
    desktopIssues: number;
    tabletIssues: number;
    mobileIssues: number;
    missingFacts: number;
    brokenImages: number;
    runtimeErrors?: number;
    pacingIssues?: number;
    lowVisualScore?: number;
    cognitiveOverloadScenes?: number;
    finalFrameGhosted?: boolean;
    avgFrameMs?: number;
    maxFrameMs?: number;
    criticFailures?: number;
    consensusFailures?: number;
    consensusConverged?: boolean | null;
    pauseLeaks: number;
    pauseChecks: number;
    repairs: number;
    avgCriticScore: number | null;
    passed: boolean;
  };
  scenes: ImpulseManifestScene[];
  consensus?: Record<string, unknown> | null;
  outputs: {
    masterMp3: string;
    playerHtml: string;
    pharosEmbedJson: string;
    desktopProofPath: string;
    mobileProofPath: string;
    thumbnail16x9Path?: string | null;
    thumbnail9x16Path?: string | null;
  };
}

export interface BatchTopicItem {
  topicSpec?: TopicSpec | string;
  topicPath?: string;
  input?: string;
  path?: string;
  outDir?: string;
  inputDir?: string;
  agent?: string;
  directorAgent?: string;
  storyAgent?: string;
  heroAgent?: string;
  sceneAgent?: string;
  repairAgent?: string | null;
  pace?: "auto" | "short" | "story";
  scenes?: number;
  noHeroRig?: boolean;
  fast?: boolean;
  split?: "auto" | "single" | "series";
  splitMode?: "auto" | "single" | "series";
  maxEpisodes?: number;
  seriesConcurrency?: number;
  authorMode?: ImpulseAuthorMode;
  directorMode?: ImpulseDirectorMode;
  sceneConcurrency?: number;
  theme?: ImpulseThemeId;
  vibe?: ImpulseVibeId;
  intakeBudget?: ImpulseIntakeBudget;
  ending?: ImpulseEndingArchetypeId | "auto";
  music?: ImpulseMusicMode | boolean;
  critic?: ImpulseCriticMode;
  consensus?: boolean | string;
  reviewPanel?: string | string[] | boolean | null;
  reviewRounds?: number;
  reviewGates?: string | string[] | boolean | null;
  consensusReviewFn?: BuildImpulseOptions["consensusReviewFn"];
  ttsProvider?: ImpulseTtsProvider;
  ttsFn?: BuildImpulseOptions["ttsFn"];
  voice?: string;
  voiceStyle?: ImpulseVoiceStyle;
  aligner?: "auto" | "proportional";
  defaultViewport?: "auto" | ImpulseViewportId;
  audioSrc?: string;
  mountId?: string;
  assets?: Record<string, string>;
  assetUrls?: Record<string, string>;
  noCache?: boolean;
  keepTmp?: boolean;
  resume?: boolean;
  maxRepairRounds?: number;
  audioDaemonUrl?: string;
  audioDaemonToken?: string;
}

export interface ImpulseBatchVideoOutcome {
  index: number;
  id: string;
  title: string;
  outDir: string | null;
  ok: boolean;
  status: "passed" | "qa_failed" | "error";
  wallSec: number;
  verification: ImpulseManifest["verification"] | null;
  performance: ImpulsePerformanceSummary | null;
  thumbnails: {
    thumbnail16x9Path?: string | null;
    thumbnail9x16Path?: string | null;
    desktopProofPath: string | null;
    mobileProofPath: string | null;
  };
  outputs: ImpulseManifest["outputs"] | null;
  error: string | null;
}

export interface BuildImpulseBatchOptions extends BuildImpulseOptions {
  concurrency?: number;
  sceneConcurrency?: number;
  shareChromePool?: boolean;
  warmAudio?: boolean;
  outRoot?: string;
  agents?: string[];
  buildFn?: (topicSpec: TopicSpec, buildOpts: BuildImpulseOptions) => Promise<ImpulseManifest>;
  onProgress?: (info: ImpulseBatchVideoOutcome & { total: number; completed: number }) => void;
  silent?: boolean;
}

export interface ImpulseBatchResult {
  engine: "impulse-video-batch";
  version: string;
  license: "Apache-2.0";
  createdAt: string;
  config: Record<string, unknown>;
  batchWallSec: number;
  summary: Record<string, unknown>;
  videos: ImpulseBatchVideoOutcome[];
  batchManifestPath: string | null;
  manifests: Array<ImpulseManifest | null>;
}

export interface ExportVideoOptions {
  buildDir: string;
  outPath?: string | null;
  format?: "mp4" | "webm" | "gif";
  viewport?: ImpulseViewportId | "all";
  resolution?: "1080p" | "720p";
  frameFormat?: "png" | "jpeg";
  fps?: number;
  width?: number | null;
  height?: number | null;
  workers?: number;
  quality?: number;
  crf?: number;
  maxDurationSec?: number | null;
  includeSubtitles?: boolean;
  includeSfx?: boolean;
  includeMusic?: boolean;
  musicMode?: ImpulseMusicMode;
  onProgress?: (info: { doneFrames: number; totalFrames: number; pct: number }) => void;
}

export type ExportImpulseVideoOptions = ExportVideoOptions;

export interface ExportImpulseVideoResult {
  ok?: boolean;
  includeSfx?: boolean;
  includeMusic?: boolean;
  endingArchetype?: ImpulseEndingArchetypeId | string;
  cadenceKind?: string;
  sfxCueCount?: number;
  [k: string]: unknown;
}

export interface ExportDeckOptions {
  buildDir: string;
  outPath?: string;
  mode?: "scenes" | "beats";
  includeNotes?: boolean;
  includeCover?: boolean;
  width?: number;
  height?: number;
  imageFormat?: "png" | "jpeg";
  layout?: "deck";
  chromeBinary?: string;
}

export interface CaptureDeckSlidesOptions {
  buildDir: string;
  mode?: "scenes" | "beats";
  width?: number;
  height?: number;
  imageFormat?: "png" | "jpeg";
  includeCover?: boolean;
  chromeBinary?: string;
}

export interface ZipEntryInput {
  name: string;
  data: Uint8Array | string;
  store?: boolean;
  mtime?: Date;
}

export interface ExportSlidesOptions {
  buildDir: string;
  outPath?: string;
  audioSrc?: string | null;
  assetUrls?: Record<string, string>;
  embedAssets?: boolean;
  embedAudio?: boolean;
  includeCover?: boolean;
  defaultViewport?: ImpulseViewportId;
  mountId?: string;
}

export interface SlidesDeckBundle {
  mountId: string;
  css: string;
  markup: string;
  script: string;
}

export interface IngestReportOptions {
  assetsOutDir?: string | null;
  maxFacts?: number;
  maxAssets?: number;
  title?: string | null;
  domain?: string | null;
  vibe?: ImpulseVibeId | null;
  theme?: ImpulseThemeId | null;
  sceneCount?: number | null;
  extractPdfImages?: boolean;
  format?: "md" | "html" | "pdf" | "txt" | null;
}

export interface ParsedReportDocument {
  title: string;
  lead?: string;
  domain?: string;
  sections?: Array<Record<string, unknown>>;
  facts?: string[];
  images?: Array<Record<string, unknown>>;
  [k: string]: unknown;
}

export const IMPULSE_VERSION: string;
export const INTAKE_BUDGETS: Readonly<{
  strict: Readonly<{
    maxActiveWords: number;
    maxActiveLabels: number;
    maxMustShowPerScene: number;
    maxTotalMustShow: number;
    targetWordsMin: number;
    targetWordsMax: number;
    tailHoldSec: number;
  }>;
  balanced: Readonly<{
    maxActiveWords: number;
    maxActiveLabels: number;
    maxMustShowPerScene: number;
    maxTotalMustShow: number;
    targetWordsMin: number;
    targetWordsMax: number;
    tailHoldSec: number;
  }>;
  off: null;
}>;
export function normalizeIntakeBudget(raw?: string | boolean | null): ImpulseIntakeBudget;
export const ENDING_ARCHETYPES: Readonly<Record<ImpulseEndingArchetypeId, Readonly<Record<string, unknown>>>>;
export const ENDING_ARCHETYPE_IDS: readonly ImpulseEndingArchetypeId[];
export function normalizeEndingArchetype(raw?: string | null): ImpulseEndingArchetypeId | "auto";
export function selectEndingArchetype(opts?: {
  requestedEnding?: string | null;
  narrativeArcId?: string | null;
  domain?: string | null;
  title?: string | null;
  vibe?: string | null;
}): Readonly<Record<string, unknown>> & { id: ImpulseEndingArchetypeId };
export const VIDEO_EXPORT_PRESETS: Record<
  ImpulseViewportId,
  { width: number; height: number; logicalW: number; logicalH: number }
>;
export const VIDEO_EXPORT_PRESETS_720P: Record<
  ImpulseViewportId,
  { width: number; height: number; logicalW: number; logicalH: number }
>;

export function resolveFastSceneAgent(agentSpec?: string): string;
export {
  DECLARATIVE_FORMAT_IDS,
  CANVAS_SIM_PRESETS,
  normalizeSceneSpec,
  buildDeclarativeScenePrompt,
  buildDeclarativeRepairPrompt,
  compileSceneSpecToJs,
} from "./scene-compiler.js";
export { startLocalAudioDaemon } from "./audio-align.js";
export {
  SPLIT_MODES,
  normalizeSplitMode,
  analyzeStoryScope,
  buildContextRebuilderPrompt,
  buildDeterministicSeriesPlan,
  rebuildContextAndPlanSeries,
} from "./context-rebuilder.js";
export { compileSeriesPlayerHtml } from "./player-compiler.js";
export {
  IMPULSE_PACING_MODES,
  normalizePacingMode,
  resolvePacingMode,
} from "./story-craft.js";

export function resolveFastSceneAgent(agentSpec?: string): string;
export function resolveBuildFastDefaults(opts?: BuildImpulseOptions): {
  fastMode: boolean;
  agentSpec: string;
  directorSpec: string;
  storySpec: string;
  heroSpec: string;
  authorMode: ImpulseAuthorMode;
  sceneAgentSpec: string;
  repairSpec: string;
  directorMode: ImpulseDirectorMode;
};
export function buildHeroAssetPrompt(opts: {
  assetSpec: Record<string, unknown>;
  topicSpec: Partial<TopicSpec>;
  chosenTheme?: Record<string, unknown> | null;
  visualIdentity?: VisualIdentitySpec | null;
}): string;
export function extractFunctionJs(raw: string, fnName: string): string;
export function applySurgicalPatches(
  code: string,
  patches: Array<{ find: string; replace: string }> | { patches: Array<{ find: string; replace: string }> }
): { code: string; appliedCount: number; applied: Array<{ idx: number; deltaChars: number }> };
export function buildImpulseVideo(
  topicSpec: TopicSpec,
  opts?: BuildImpulseOptions
): Promise<ImpulseManifest>;
export function buildImpulseSeries(
  topicSpec: TopicSpec,
  opts?: BuildImpulseOptions & { offline?: boolean }
): Promise<Record<string, unknown>>;
export function buildImpulseBatch(
  items: Array<string | BatchTopicItem>,
  opts?: BuildImpulseBatchOptions
): Promise<ImpulseBatchResult>;
export function exportImpulseVideo(opts: ExportImpulseVideoOptions): Promise<ExportImpulseVideoResult>;
export function resolveBuildAssets(
  buildDir: string,
  opts?: { manifest?: ImpulseManifest | Record<string, unknown> | null; cache?: Record<string, unknown> | null }
): Promise<Record<string, string>>;
export function exportImpulsePptx(opts: ExportDeckOptions): Promise<{
  ok: boolean;
  format: "pptx";
  outPath: string;
  slideCount: number;
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  mode: string;
  includeNotes: boolean;
  bytes: number;
  renderSec: number;
}>;
export function exportImpulsePdf(opts: ExportDeckOptions): Promise<{
  ok: boolean;
  format: "pdf";
  outPath: string;
  pageCount: number;
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  mode: string;
  includeNotes: boolean;
  bytes: number;
  renderSec: number;
}>;
export function captureDeckSlides(opts: CaptureDeckSlidesOptions): Promise<{
  meta: Record<string, unknown>;
  slides: Array<Record<string, unknown>>;
  mode: "scenes" | "beats";
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  captureSec: number;
}>;
export function buildMinimalZip(entries?: ZipEntryInput[]): Uint8Array;
export function exportImpulseSlides(opts: ExportSlidesOptions): Promise<{
  ok: boolean;
  format: "slides";
  outPath: string;
  slideCount: number;
  bytes: number;
  embedAssets: boolean;
  renderSec: number;
}>;
export function compileSlidesDeckBundle(opts: Record<string, unknown>): SlidesDeckBundle;
export function compileStandaloneSlidesHtml(
  bundle: SlidesDeckBundle,
  opts?: { title?: string }
): string;
export function ingestReportToTopicSpec(
  inputPath: string,
  opts?: IngestReportOptions
): Promise<TopicSpec & { _ingestMeta: Record<string, unknown> }>;
export function parseMarkdownReport(mdText: string, baseDir?: string): ParsedReportDocument;
export function parseHtmlReport(htmlText: string, baseDir?: string): ParsedReportDocument;
export function decodeHtmlEntities(input: string): string;
export function resolveResumeManifestState(opts?: {
  prevManifest?: Record<string, unknown> | null;
  topicTitle?: string;
  reusedCachedAudio?: boolean;
  rebuiltSceneIds?: string[];
  freshTtsProvider?: string;
  freshVoice?: string;
  freshVoiceStyle?: string;
}): {
  title: string;
  audioMix: Record<string, unknown> | null;
  audioOutOfDate: boolean;
  scenesStale: string[];
  revision?: number;
};
export function canReuseCachedSceneQa(
  prevScene: Record<string, unknown> | null | undefined,
  fileExists?: (p: string) => boolean
): boolean;
export {
  OPENING_HOOK_PRESETS,
  OPENING_HOOK_PRESET_IDS,
  SLIDE_ENDING_PRESETS,
  SLIDE_ENDING_PRESET_IDS,
  normalizeOpeningPreset,
  normalizeSlideEndingPreset,
  resolveHeadTailConfig,
} from "./story-craft.js";
export {
  startImpulseStudio,
  loadStudioProject,
  discoverStudioProjects,
  buildTopicSpecFromPrompt,
  buildStudioCatalog,
  recompileBuildPlayer,
  renderStudioPreviewHtml,
} from "./studio-server.js";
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
} from "./consensus-review.js";
