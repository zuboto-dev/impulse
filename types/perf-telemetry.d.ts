import type {
  ImpulseBatchVideoOutcome,
  ImpulseIntakeBudget,
  ImpulseIntakeTelemetry,
  ImpulseManifest,
  ImpulsePerformanceSummary,
} from "./index.js";

export const MODEL_PRICING_TABLE: Readonly<Record<string, Record<string, unknown>>>;
export const TTS_PRICING_PER_1K_CHARS: Readonly<Record<string, number>>;

export function estimateTokenCount(text: string | number | null | undefined): number;
export function resolveModelPricing(rawSpec?: string): {
  inputPer1M: number;
  outputPer1M: number;
  billingMode: "subscription-cli" | "api" | "local-free";
  tier: string;
  label: string;
  spec: string;
  provider: string;
  model: string;
  effort: string;
};
export function createPerfTracker(opts?: {
  agentSpec?: string;
  directorSpec?: string | null;
  repairSpec?: string | null;
  intakeBudget?: ImpulseIntakeBudget | string | null;
  concurrency?: number | null;
  ttsProvider?: string;
  sceneCount?: number;
}): {
  recordStage(stageName: string, sec: number, meta?: Record<string, unknown> | null): Record<string, unknown>;
  recordLlmCall(opts?: Record<string, unknown>): Record<string, unknown>;
  recordTts(opts?: Record<string, unknown>): Record<string, unknown>;
  markFirstPlayable(sec?: number | null): number;
  recordOverlapSaved(sec?: number): number;
  recordIntakeSummary(summary?: Partial<ImpulseIntakeTelemetry> | null): ImpulseIntakeTelemetry | null;
  finalize(totalWallSec?: number | null): ImpulsePerformanceSummary;
};
export function summarizeBatchPerformance(
  videoResults?: Array<ImpulseManifest | ImpulseBatchVideoOutcome | Record<string, unknown>>,
  batchWallSec?: number
): Record<string, unknown>;
