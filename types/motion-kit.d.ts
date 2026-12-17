import type { ImpulseLayoutId, ImpulseNativeLayoutId, ImpulseViewportId } from "./index.js";

export type ImpulseSfxName =
  | "thump"
  | "pop"
  | "whoosh"
  | "ding"
  | "paper"
  | "chalk"
  | "shutter"
  | "tick"
  | "stamp"
  | "riser"
  | "chime"
  | "glitch"
  | "slide"
  | "confirm"
  | "brush"
  | "sparkle"
  | "click_soft"
  | "swell";

export type ImpulseTransitionId = "ink-wipe" | "paper-slide" | "iris-push" | "curtain-split" | "crossfade";

export interface ImpulseTransitionSpec {
  id: ImpulseTransitionId;
  label: string;
  durSec: number;
}

export interface ImpulseSfxWorldProfile {
  id: string;
  cut: ImpulseSfxName;
  beat: ImpulseSfxName;
  stamp: ImpulseSfxName;
  metric: ImpulseSfxName;
  settle: ImpulseSfxName;
  gainScale: number;
}

export interface ImpulseSfxCue {
  timeSec: number;
  name: ImpulseSfxName | string;
  gain: number;
  rootHz?: number;
  fifthHz?: number;
  reason: string;
}

export interface ImpulseBgmWorldProfile {
  id: string;
  keyName: string;
  timbre: "felt" | "pad" | "bell" | string;
  lpfHz: number;
  padGain: number;
  notes: {
    root: number;
    subdom: number;
    dom: number;
    vi: number;
    fifth: number;
    third: number;
    maj3: number;
    ninth: number;
  };
}

export type ImpulseCadenceKind = "authentic" | "plagal" | "deceptive" | "button" | "coda" | "turnaround";

export const IMPULSE_VIEWPORTS: Record<
  ImpulseViewportId,
  { id: ImpulseViewportId; w: number; h: number; subFenceY: number; [k: string]: unknown }
>;
export const IMPULSE_LAYOUTS: Record<ImpulseLayoutId, Record<string, unknown>>;
export const NATIVE_FORMAT_IDS: ImpulseNativeLayoutId[];
export const IMPULSE_SFX_NAMES: readonly ImpulseSfxName[];
export const SFX_WORLD_PROFILES: Readonly<Record<string, Readonly<ImpulseSfxWorldProfile>>>;
export const BGM_WORLD_PROFILES: Readonly<Record<string, Readonly<ImpulseBgmWorldProfile>>>;
export const CADENCE_SPECS: Readonly<Record<ImpulseCadenceKind, Readonly<Record<string, unknown>>>>;
export const SCENE_TRANSITIONS: Readonly<Record<ImpulseTransitionId, Readonly<ImpulseTransitionSpec>>>;
export const MOTION_KIT_BROWSER_SOURCE: string;

export function resolveSceneTransition(themeId?: string | null, vibe?: string): ImpulseTransitionSpec;
export function resolveVerbSfx(
  motionVerb?: string | null,
  themeIdOrProfile?: string | Partial<ImpulseSfxWorldProfile> | null
): ImpulseSfxName;

export function resolveSfxProfile(
  themeIdOrFamily?: string | Partial<ImpulseSfxWorldProfile> | null
): ImpulseSfxWorldProfile;

export function resolveBgmProfile(
  themeIdOrFamily?: string | Partial<ImpulseBgmWorldProfile> | null
): ImpulseBgmWorldProfile;

export function renderBackgroundMusicWav(opts: {
  durationSec: number;
  speechEndSec?: number | null;
  speechChunks?: Array<Record<string, unknown>>;
  sceneCutTimes?: number[];
  themeId?: string;
  cadenceKind?: ImpulseCadenceKind | string;
  padStyle?: string;
  vibe?: string;
  padEnabled?: boolean;
  cadenceEnabled?: boolean;
  sampleRate?: number;
  padGainScale?: number;
  cadenceGainScale?: number;
}): Buffer;

export function synthesizeSfxSamples(
  name: ImpulseSfxName | string,
  opts?: { sampleRate?: number; gain?: number; rootHz?: number; fifthHz?: number }
): Float32Array;

export function synthesizeSfxWavBuffer(
  name: ImpulseSfxName | string,
  opts?: { sampleRate?: number; gain?: number }
): Buffer;

export function buildDeterministicSfxCues(opts?: {
  timelineScenes?: Array<Record<string, unknown>>;
  themeId?: string;
  vibe?: string;
}): ImpulseSfxCue[];

export function renderSfxTrackWav(opts?: {
  durationSec: number;
  cues?: ImpulseSfxCue[];
  sampleRate?: number;
  masterGain?: number;
}): Buffer;

export function computeSceneBeatStarts(opts: {
  scene: Record<string, unknown>;
  durationSec: number;
  chunks?: Array<Record<string, unknown>>;
  wordMap?: Record<string, number>;
}): number[];
