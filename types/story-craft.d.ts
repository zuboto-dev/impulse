import type { ImpulseThemeId, ImpulseVibeId, ImpulseVoiceStyle, TopicSpec } from "./index.js";

export type IntakeBudgetId = "strict" | "balanced" | "off";
export type PacingModeId = "short" | "story";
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

export type OpeningHookPresetId =
  | "cold_open_paradox"
  | "visual_hook_first"
  | "bold_claim_reveal"
  | "question_tension"
  | "editorial_cover"
  | "chapter_index";

export type SlideEndingPresetId =
  | "transformed_cover"
  | "unified_map"
  | "action_rule"
  | "qa_horizon"
  | "minimal_mark"
  | "summary_loop";

export interface OpeningHookPresetSpec {
  readonly id: OpeningHookPresetId;
  readonly name: string;
  readonly bestFor: string;
  readonly videoLeadInSec: number;
  readonly slidesIncludeCover: boolean;
  readonly slidesCoverStyle: string;
  readonly promptGuide: string;
}

export interface SlideEndingPresetSpec {
  readonly id: SlideEndingPresetId;
  readonly name: string;
  readonly appendClosingSlide: boolean;
  readonly videoCounterpart: EndingArchetypeId;
  readonly closingEyebrow: string;
  readonly bestFor: string;
}

export interface ResolvedHeadTailConfig {
  video: {
    head: OpeningHookPresetId;
    tail: EndingArchetypeId;
    headSpec: OpeningHookPresetSpec;
    tailSpec: EndingArchetypeSpec;
  };
  slides: {
    head: OpeningHookPresetId;
    tail: SlideEndingPresetId;
    headSpec: OpeningHookPresetSpec;
    tailSpec: SlideEndingPresetSpec;
    includeCover: boolean;
    appendClosingSlide: boolean;
  };
}

export const ENDING_ARCHETYPES: Readonly<Record<EndingArchetypeId, EndingArchetypeSpec>>;
export const ENDING_ARCHETYPE_IDS: readonly EndingArchetypeId[];
export const OPENING_HOOK_PRESETS: Readonly<Record<OpeningHookPresetId, OpeningHookPresetSpec>>;
export const OPENING_HOOK_PRESET_IDS: readonly OpeningHookPresetId[];
export const SLIDE_ENDING_PRESETS: Readonly<Record<SlideEndingPresetId, SlideEndingPresetSpec>>;
export const SLIDE_ENDING_PRESET_IDS: readonly SlideEndingPresetId[];
export function normalizeOpeningPreset(raw?: string | null): OpeningHookPresetId | "auto";
export function normalizeSlideEndingPreset(raw?: string | null): SlideEndingPresetId | "auto";
export function normalizeEndingArchetype(raw?: string | null): EndingArchetypeId | "auto";
export function selectEndingArchetype(opts?: {
  requestedEnding?: string | null;
  narrativeArcId?: string;
  domain?: string;
  title?: string;
  vibe?: string;
}): EndingArchetypeSpec;
export function resolveHeadTailConfig(opts?: {
  opening?: string | null;
  ending?: string | null;
  videoHead?: string | null;
  videoTail?: string | null;
  slidesHead?: string | null;
  slidesTail?: string | null;
  narrativeArcId?: string;
  domain?: string;
  title?: string;
  vibe?: string;
  includeCover?: boolean;
}): ResolvedHeadTailConfig;

export interface IntakeBudgetSpec {
  readonly maxActiveWords: number;
  readonly maxActiveLabels: number;
  readonly maxMustShowPerScene: number;
  readonly maxTotalMustShow: number;
  readonly targetWordsMin: number;
  readonly targetWordsMax: number;
  readonly tailHoldSec: number;
}

export interface PacingModeSpec {
  readonly id: PacingModeId;
  readonly name: string;
  readonly targetScenesMin: number;
  readonly targetScenesMax: number;
  readonly targetWordsMin: number;
  readonly targetWordsMax: number;
  readonly hardWordsMax: number;
  readonly maxTotalMustShow: number;
  readonly targetRuntimeLabel: string;
}

export const IMPULSE_PACING_MODES: Readonly<Record<PacingModeId, PacingModeSpec>>;
export function normalizePacingMode(raw?: string | null): PacingModeId | "auto";
export function resolvePacingMode(opts?: {
  pace?: string | null;
  topicSpec?: Partial<TopicSpec>;
  vibe?: string;
}): PacingModeSpec;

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
  opts?: { vibe?: ImpulseVibeId; themeId?: ImpulseThemeId | null; intakeBudget?: IntakeBudgetId | string; pace?: PacingModeId | "auto" | string }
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
    openingPreset?: OpeningHookPresetId | "auto" | string;
    endingArchetype?: EndingArchetypeId | "auto" | string;
    pace?: PacingModeId | "auto" | string;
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
