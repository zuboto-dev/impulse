import type { ImpulseThemeId, ImpulseVibeId, TopicSpec } from "./index.js";

export type ImpulseSplitMode = "auto" | "single" | "series";

export const SPLIT_MODES: readonly ImpulseSplitMode[];

export interface StoryScopeAnalysis {
  splitMode: ImpulseSplitMode;
  shouldSplit: boolean;
  recommendedEpisodes: number;
  maxEpisodes: number;
  factCount: number;
  totalFactWords: number;
  labeledFactCount: number;
  distinctArcClusters: number;
  avgPairwiseOverlap: number;
  sourceWordCount: number;
  sourceSectionCount: number;
  clusters: number[][];
  reasons: string[];
}

export interface SeriesBible {
  seriesTitle: string;
  themeId: ImpulseThemeId | string;
  vibe?: ImpulseVibeId | string;
  recurringMotif: string;
  visualContinuityNote: string;
}

export interface RebuiltContext {
  assumedBackground: string;
  missingPrerequisites: string[];
  macroQuestion: string;
}

export interface SeriesPlanResult {
  mode: "single" | "series";
  rationale: string;
  analysis?: StoryScopeAnalysis;
  rebuiltContext: RebuiltContext;
  seriesBible: SeriesBible | null;
  episodes: TopicSpec[];
  plannerSec: number;
  deterministicFallback?: boolean;
}

export function normalizeSplitMode(raw?: string | boolean | null): ImpulseSplitMode;

export function analyzeStoryScope(
  topicSpec: Partial<TopicSpec> & Record<string, unknown>,
  opts?: { splitMode?: ImpulseSplitMode | string; maxEpisodes?: number }
): StoryScopeAnalysis;

export function buildContextRebuilderPrompt(
  topicSpec: TopicSpec,
  scope: StoryScopeAnalysis,
  opts?: { maxEpisodes?: number; splitMode?: ImpulseSplitMode; vibe?: ImpulseVibeId; themeId?: ImpulseThemeId | null }
): string;

export function buildDeterministicSeriesPlan(
  topicSpec: TopicSpec,
  scope: StoryScopeAnalysis,
  opts?: { themeId?: ImpulseThemeId | null; vibe?: ImpulseVibeId }
): SeriesPlanResult;

export function rebuildContextAndPlanSeries(
  topicSpec: TopicSpec,
  opts?: {
    split?: ImpulseSplitMode | string;
    splitMode?: ImpulseSplitMode | string;
    maxEpisodes?: number;
    agent?: string;
    directorAgent?: string;
    storyAgent?: string;
    vibe?: ImpulseVibeId;
    theme?: ImpulseThemeId | null;
    themeId?: ImpulseThemeId | null;
    offline?: boolean;
    perf?: { recordLlmCall: (entry: Record<string, unknown>) => void } | null;
  }
): Promise<SeriesPlanResult>;
