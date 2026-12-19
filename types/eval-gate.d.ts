export const EVAL_VISUAL_AXES: readonly [
  "visualRichnessAndFullBleed",
  "heroSubjectClarity",
  "alignmentAndPolish",
];

export const EVAL_STORY_AXES: readonly [
  "hookAndPurpose",
  "causalClarityAndComprehension",
  "endingSatisfaction",
];

export const EVAL_MOTION_AUDIO_AXES: readonly [
  "motionAndVisualSync",
  "audioPacingAndDelivery",
];

export const EVAL_RUBRIC_AXES: readonly [
  "visualRichnessAndFullBleed",
  "heroSubjectClarity",
  "alignmentAndPolish",
  "hookAndPurpose",
  "causalClarityAndComprehension",
  "endingSatisfaction",
  "overallWatchability",
];

export interface FrameCraftMetrics {
  frameCount: number;
  canvasCoveragePct: number;
  saturatedAccentPct: number;
  strongInkPct: number;
  perFrame: Array<{
    file: string;
    canvasCoveragePct: number;
    saturatedAccentPct: number;
    strongInkPct: number;
  }>;
}

export interface VideoAudioMetrics {
  durationSec: number;
  sceneCount: number;
  totalSpokenWords: number;
  wordsPerMin: number;
  finalSceneDurationSec: number;
  finalSceneWordCount: number;
  hasAudioStream: boolean;
  meanVolumeDb: number | null;
  maxVolumeDb: number | null;
  trailingSilenceSec: number | null;
  videoWidth: number | null;
  videoHeight: number | null;
  storyAuditScore: number | null;
  hookCloserLinked: boolean | null;
  storyAuditIssues: string[];
}

export interface BlindAbAssignment {
  A: { role: "golden" | "candidate"; dir: string };
  B: { role: "golden" | "candidate"; dir: string };
  goldenSlot: "A" | "B";
  candidateSlot: "A" | "B";
}

export function analyzeFrameCraftMetrics(imgPaths?: string[]): FrameCraftMetrics;
export function analyzeVideoAudioMetrics(opts?: {
  mp4Path?: string | null;
  audioPath?: string | null;
  cache?: Record<string, unknown> | null;
  topicTitle?: string;
}): VideoAudioMetrics;
export function assignBlindAbSlots(opts: { goldenDir: string; candidateDir: string; seed?: string | number | null }): BlindAbAssignment;
export function buildBlindAbJudgePrompt(opts: { bundleA: Record<string, unknown>; bundleB: Record<string, unknown>; topicTitle?: string }): string;
export function buildBlindMp4JudgePrompt(opts: { bundleA: Record<string, unknown>; bundleB: Record<string, unknown>; topicTitle?: string }): string;
export function parseJudgeJson(raw: string): Record<string, unknown>;
export function evaluateBlindAbVerdict(
  rawJudge: Record<string, unknown>,
  assignment: BlindAbAssignment,
  opts?: {
    candidateQa?: { deskIssues: number; tabIssues: number; mobIssues: number } | null;
    rawVideoJudge?: Record<string, unknown> | null;
    videoRequired?: boolean;
  }
): {
  candidatePassed: boolean;
  pendingVideoVerdict: boolean;
  gates: {
    overall: boolean;
    visual: boolean;
    story: boolean;
    motionAudio: boolean | null;
    qa: boolean;
  };
  winnerRole: "golden" | "candidate" | "tie";
  winnerSlot: string;
  visualWinnerRole: "golden" | "candidate" | "tie";
  storyWinnerRole: "golden" | "candidate" | "tie";
  margin: string;
  golden: Record<string, unknown>;
  candidate: Record<string, unknown>;
  videoAudio: Record<string, unknown> | null;
  rejectionReasons: string[];
  visualVerdictReason: string;
  storyVerdictReason: string;
  verdictReason: string;
};
export function prepareBuildEvalBundle(
  buildDir: string,
  outDir: string,
  opts?: { slotLabel?: string; renderMp4?: boolean; reuseMp4Path?: string | null; topicTitle?: string; pool?: unknown }
): Promise<Record<string, unknown>>;
export function invokeBlindClaudeVisionJudge(
  prompt: string,
  opts?: { model?: string; workDir?: string; timeoutMs?: number }
): Promise<{ judge: Record<string, unknown>; raw: string; sec: number }>;
export function invokeBlindGeminiVideoJudge(
  prompt: string,
  opts: { mp4PathA: string; mp4PathB: string; model?: string | null; apiKey?: string | null; timeoutMs?: number }
): Promise<{ judge: Record<string, unknown>; raw: string; sec: number; model: string }>;
export function invokeBlindGeminiCliVideoJudge(
  prompt: string,
  opts?: { model?: string | null; workDir?: string; timeoutMs?: number }
): Promise<{ judge: Record<string, unknown>; raw: string; sec: number }>;
export function finalizeBlindAbWithVideoVerdict(
  evalDir: string,
  rawVideoJudge: string | Record<string, unknown>
): Promise<Record<string, unknown>>;
export function runBlindAbEvaluation(opts: {
  goldenDir: string;
  candidateDir: string;
  outDir?: string;
  topicTitle?: string;
  renderMp4?: boolean;
  reuseGoldenMp4?: string | null;
  reuseCandidateMp4?: string | null;
  judgeMode?: "claude" | "none" | "off";
  judgeModel?: string;
  videoJudgeMode?: "none" | "off" | "external" | "gemini-api" | "gemini-cli";
  videoJudgeModel?: string | null;
  seed?: string | number | null;
}): Promise<Record<string, unknown>>;
