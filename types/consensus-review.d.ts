export type ConsensusGateId = "story" | "hero" | "scene";
export type ConsensusReviewerId = "claude-cli" | "codex-cli";

export interface ConsensusBlocker {
  id: string;
  area: string;
  issue: string;
  fix: string;
  reviewer?: string;
  reviewers?: string[];
  isTransport?: boolean;
}

export interface ConsensusVerdict {
  reviewer: string;
  provider?: string;
  verdict: "APPROVE" | "REQUEST_CHANGES";
  approved: boolean;
  blockers: ConsensusBlocker[];
  notes: string;
  parseFallback?: boolean;
  transportError?: boolean;
  error?: string;
  sec?: number;
}

export interface ConsensusRoundEntry {
  round: number;
  sec: number;
  converged: boolean;
  verdicts: Array<{
    reviewer: string;
    provider?: string;
    verdict: "APPROVE" | "REQUEST_CHANGES";
    approved: boolean;
    blockerCount: number;
    notes?: string;
    error?: string;
  }>;
  blockers: ConsensusBlocker[];
  revisionApplied: boolean;
  revisionSummary: string;
}

export interface ConsensusLoopResult {
  skipped: boolean;
  gate: ConsensusGateId | string;
  subjectId: string;
  panel: string[];
  converged: boolean;
  rounds: number;
  blockersResolved: number;
  openBlockers: ConsensusBlocker[];
  history: ConsensusRoundEntry[];
  sec: number;
  artifactHash?: string;
}

export const CONSENSUS_GATE_IDS: readonly ConsensusGateId[];
export const DEFAULT_CONSENSUS_PANEL: readonly ConsensusReviewerId[];

export function hashConsensusArtifact(payload: unknown): string;
export function isCachedConsensusValid(
  cachedEntry: ConsensusLoopResult | Record<string, unknown> | null | undefined,
  opts?: { expectedHash?: string; requiredPanel?: string[] }
): boolean;
export function inspectConsensusPanel(
  rawPanel?: string | string[] | boolean | null,
  opts?: { hasCmd?: (cmd: string) => boolean }
): {
  panel: ConsensusReviewerId[];
  requested: ConsensusReviewerId[];
  missing: ConsensusReviewerId[];
  unknown: string[];
  isAuto: boolean;
  disabled: boolean;
};
export function resolveConsensusPanel(
  rawPanel?: string | string[] | boolean | null,
  opts?: { hasCmd?: (cmd: string) => boolean }
): ConsensusReviewerId[];
export function inspectConsensusGates(rawGates?: string | string[] | boolean | null): {
  gates: ConsensusGateId[];
  unknown: string[];
};
export function resolveConsensusGates(rawGates?: string | string[] | boolean | null): ConsensusGateId[];
export function parseConsensusVerdict(rawText: string, reviewer?: string): ConsensusVerdict;
export function mergePanelBlockers(panelResults?: ConsensusVerdict[]): ConsensusBlocker[];
export function runCliSubprocess(opts: {
  cmd: string;
  args?: string[];
  stdinText?: string;
  ignoreStdout?: boolean;
  timeoutMs?: number;
  killGraceMs?: number;
  label?: string;
}): Promise<{ code: number | null; signal: string | null; stdout: string; stderr: string }>;
export function invokeCliReviewer(opts: {
  reviewer: ConsensusReviewerId | string;
  prompt: string;
  imgPaths?: string[];
  timeoutMs?: number;
  killGraceMs?: number;
}): Promise<{ reviewer: string; provider: string; text: string; sec: number }>;
export function buildStoryConsensusPrompt(opts: Record<string, unknown>): string;
export function buildStoryRevisionPrompt(opts: Record<string, unknown>): string;
export function buildHeroConsensusPrompt(opts: Record<string, unknown>): string;
export function buildHeroRevisionPrompt(opts: Record<string, unknown>): string;
export function buildSceneConsensusPrompt(opts: Record<string, unknown>): string;
export function runConsensusLoop(opts: {
  gate?: ConsensusGateId | string;
  subjectId?: string;
  panel?: string[];
  maxRounds?: number;
  buildPrompt: (ctx: {
    reviewer: string;
    round: number;
    prevBlockers: ConsensusBlocker[];
    revisionSummary: string;
    imgPaths: string[];
    readFilesInstruction: boolean;
  }) => string;
  getImages?: () => string[];
  revise?: (ctx: {
    round: number;
    blockers: ConsensusBlocker[];
    panelResults: ConsensusVerdict[];
    history: ConsensusRoundEntry[];
  }) => Promise<{ accepted?: boolean; summary?: string } | boolean | void>;
  reviewFn?: (ctx: {
    reviewer: string;
    prompt: string;
    imgPaths: string[];
    round: number;
    gate: string;
    subjectId: string;
  }) => Promise<unknown>;
  onRound?: (entry: ConsensusRoundEntry) => void;
}): Promise<ConsensusLoopResult>;
