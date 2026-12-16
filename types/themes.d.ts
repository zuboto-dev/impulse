import type { ImpulseThemeId, ImpulseVibeId } from "./index.js";

export const FORBIDDEN_REFERENCE_TERMS: readonly string[];
export const IMPULSE_THEMES: Record<ImpulseThemeId, Record<string, unknown>>;
export const PRECISION_THEME_IDS: ImpulseThemeId[];
export const CASUAL_THEME_IDS: ImpulseThemeId[];
export const ALL_THEME_IDS: ImpulseThemeId[];

export function assertReferenceFree(promptText: string, contextLabel?: string): boolean;
export function normalizeThemeId(raw: string | null | undefined): ImpulseThemeId | null;
export function getThemeSpec(themeId?: string | null): Record<string, unknown>;
export function getThemesForVibe(vibe?: ImpulseVibeId): Array<Record<string, unknown>>;
