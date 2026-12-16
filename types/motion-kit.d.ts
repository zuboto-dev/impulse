import type { ImpulseLayoutId, ImpulseNativeLayoutId, ImpulseViewportId } from "./index.js";

export const IMPULSE_VIEWPORTS: Record<
  ImpulseViewportId,
  { id: ImpulseViewportId; w: number; h: number; subFenceY: number; [k: string]: unknown }
>;
export const IMPULSE_LAYOUTS: Record<ImpulseLayoutId, Record<string, unknown>>;
export const NATIVE_FORMAT_IDS: ImpulseNativeLayoutId[];
export const MOTION_KIT_BROWSER_SOURCE: string;

export function computeSceneBeatStarts(opts: {
  scene: Record<string, unknown>;
  durationSec: number;
  chunks?: Array<Record<string, unknown>>;
  wordMap?: Record<string, number>;
}): number[];
