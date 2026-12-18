export const EVAL_RUBRIC_AXES: readonly [
  "visualRichnessAndFullBleed",
  "heroSubjectClarity",
  "alignmentAndPolish",
  "storyAndEnding",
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

export interface BlindAbAssignment {
  A: { role: "golden" | "candidate"; dir: string };
  B: { role: "golden" | "candidate"; dir: string };
  goldenSlot: "A" | "B";
  candidateSlot: "A" | "B";
}

export function analyzeFrameCraftMetrics(imgPaths?: string[]): FrameCraftMetrics;
export function assignBlindAbSlots(opts: { goldenDir: string; candidateDir: string; seed?: string | number | null }): BlindAbAssignment;
export function buildBlindAbJudgePrompt(opts: { bundleA: Record<string, unknown>; bundleB: Record<string, unknown>; topicTitle?: string }): string;
export function evaluateBlindAbVerdict(
  rawJudge: Record<string, unknown>,
  assignment: BlindAbAssignment,
  opts?: { candidateQa?: { deskIssues: number; tabIssues: number; mobIssues: number } | null }
): {
  candidatePassed: boolean;
  winnerRole: "golden" | "candidate" | "tie";
  winnerSlot: string;
  margin: string;
  golden: Record<string, unknown>;
  candidate: Record<string, unknown>;
  rejectionReasons: string[];
  verdictReason: string;
};
export function prepareBuildEvalBundle(
  buildDir: string,
  outDir: string,
  opts?: { slotLabel?: string; renderMp4?: boolean; pool?: unknown }
): Promise<Record<string, unknown>>;
export function invokeBlindClaudeVisionJudge(
  prompt: string,
  opts?: { model?: string; workDir?: string; timeoutMs?: number }
): Promise<{ judge: Record<string, unknown>; raw: string; sec: number }>;
export function runBlindAbEvaluation(opts: {
  goldenDir: string;
  candidateDir: string;
  outDir?: string;
  topicTitle?: string;
  renderMp4?: boolean;
  judgeMode?: "claude" | "none" | "off";
  judgeModel?: string;
  seed?: string | number | null;
}): Promise<Record<string, unknown>>;
