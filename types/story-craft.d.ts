import type { ImpulseThemeId, ImpulseVibeId, ImpulseVoiceStyle, TopicSpec } from "./index.js";

export type IntakeBudgetId = "strict" | "balanced" | "off";
export type EndingArchetypeId =
  | "bookend_mirror"
  | "systems_zoomout"
  | "open_horizon"
  | "practical_button"
  | "native_film_coda"
  | "ouroboros_loop";

export interface EndingArchetypeSpec {
  readonly id: EndingArchetypeId;
  readonly name: string;
  readonly cadence: "plagal" | "authentic" | "deceptive" | "button" | "coda" | "turnaround";
  readonly breathSec: number;
  readonly setupSpeed: number;
  readonly pauseMidSec: number;
  readonly buttonSpeed: number;
  readonly tailHoldSec: number;
  readonly autoUnDim: boolean;
  readonly padStyle: "warm" | "clean" | "intimate" | "none";
  readonly bestFor: string;
  readonly promptGuide: string;
  readonly slideEquivalent: string;
}

export const ENDING_ARCHETYPES: Readonly<Record<EndingArchetypeId, EndingArchetypeSpec>>;
export const ENDING_ARCHETYPE_IDS: readonly EndingArchetypeId[];
export function normalizeEndingArchetype(raw?: string | null): EndingArchetypeId | "auto";
export function selectEndingArchetype(opts?: {
  requestedEnding?: string | null;
  narrativeArcId?: string;
  domain?: string;
  title?: string;
  vibe?: string;
}): EndingArchetypeSpec;

export interface IntakeBudgetSpec {
  readonly maxActiveWords: number;
  readonly maxActiveLabels: number;
  readonly maxMustShowPerScene: number;
  readonly maxTotalMustShow: number;
  readonly targetWordsMin: number;
  readonly targetWordsMax: number;
  readonly tailHoldSec: number;
}

export const INTAKE_BUDGETS: Readonly<{
  strict: IntakeBudgetSpec;
  balanced: IntakeBudgetSpec;
  off: null;
}>;
export const NARRATIVE_ARCS: Record<string, Record<string, unknown>>;
export const AI_SLOP_PHRASES: readonly string[];
export const PRECISION_BANNED_SLANG: readonly string[];
export const IMPULSE_VIBES: Record<ImpulseVibeId, Record<string, unknown>>;
export const VOICE_STYLE_INSTRUCTIONS: Record<ImpulseVoiceStyle, string>;

export function normalizeIntakeBudget(budget?: string | boolean | null): IntakeBudgetId;
export function normalizeVibe(raw?: string): ImpulseVibeId;
export function enforceThemeToneCongruence(
  blueprint: Record<string, unknown>,
  chosenTheme: Record<string, unknown>
): Record<string, unknown>;
export function auditScriptAntiSlop(
  storyDraft: Record<string, unknown>,
  topicSpec?: Partial<TopicSpec>,
  opts?: { vibe?: ImpulseVibeId; themeId?: ImpulseThemeId | null; intakeBudget?: IntakeBudgetId | string }
): { passed: boolean; score: number; issues: string[]; warnings: string[]; stats: Record<string, unknown> };
export function auditVisualCraft(code: string): { passed: boolean; warnings: string[]; stats?: Record<string, unknown> };
export function buildStoryArchitectPrompt(
  topicSpec: Partial<TopicSpec>,
  opts?: {
    targetSceneCount?: number;
    availableAssets?: string[];
    vibe?: ImpulseVibeId;
    themeId?: ImpulseThemeId | null;
    intakeBudget?: IntakeBudgetId | string;
    endingArchetype?: EndingArchetypeId | "auto" | string;
  }
): string;
export function buildCinematographerPrompt(
  storyPlan: Record<string, unknown>,
  topicSpec: Partial<TopicSpec>,
  opts?: {
    availableAssets?: string[];
    mode?: string;
    vibe?: ImpulseVibeId;
    themeId?: ImpulseThemeId | null;
    intakeBudget?: IntakeBudgetId | string;
    endingArchetype?: EndingArchetypeId | "auto" | string;
  }
): string;
