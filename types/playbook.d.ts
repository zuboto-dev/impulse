import type { ImpulseLayoutId, ImpulseVibeId, VisualIdentitySpec } from "./index.js";
import type { IntakeBudgetId } from "./story-craft.js";

export const IMPULSE_CRAFT_PLAYBOOK: string;
export const LAYOUT_REFERENCE_SHOTS: Record<ImpulseLayoutId, string>;

export function buildImpulseSceneContract(
  fnName: string,
  prefix: string,
  layoutId?: ImpulseLayoutId,
  visualIdentity?: VisualIdentitySpec | null,
  vibe?: ImpulseVibeId,
  themeSpec?: Record<string, unknown> | null,
  opts?: { intakeBudget?: IntakeBudgetId | string; isFinalScene?: boolean; endingArchetype?: string }
): string;
export function sanitizeImpulseSceneJs(code: string): string;
export function validateImpulseSceneJs(code: string, fnName: string): void;
export function validateImpulseHeroJs(code: string, fnName: string): void;
