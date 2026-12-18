import type { ImpulseSfxWorldProfile } from "./motion-kit.js";

export interface CompilePlayerOptions {
  mountId?: string;
  title?: string;
  themeId?: string;
  themeName?: string;
  themeBackdrop?: string;
  captionTheme?: string;
  sfxProfile?: string | Partial<ImpulseSfxWorldProfile> | null;
  themeAccent?: string;
  themeAlert?: string;
  themeWin?: string;
  vibe?: string;
  endingArchetype?: string;
  musicMode?: "subtle" | "off" | boolean;
  defaultViewport?: string;
  audioSrc?: string;
  posterDesktop?: string;
  posterMobile?: string;
  assets?: Record<string, string>;
  durationSec?: number;
  timelineScenes?: Array<Record<string, unknown>>;
  mergedChunks?: Array<Record<string, unknown>>;
  wordMaps?: Array<Record<string, number>>;
  sceneCodes?: string[];
  fnNames?: string[];
  telemetryLine?: string;
  [k: string]: unknown;
}

export function compilePharosEmbedBundle(opts: CompilePlayerOptions): {
  mountId: string;
  css: string;
  markup: string;
  script: string;
};
export function compileStandalonePlayerHtml(opts: CompilePlayerOptions): string;
export function compileSeriesPlayerHtml(opts?: {
  seriesTitle?: string;
  rationale?: string;
  themeAccent?: string;
  dark?: boolean;
  rebuiltContext?: Record<string, unknown> | null;
  seriesBible?: Record<string, unknown> | null;
  episodes?: Array<{
    episodeNumber?: number;
    id?: string;
    title?: string;
    subtitle?: string;
    coreQuestion?: string;
    prerequisiteFromPrev?: string;
    bridgeToNext?: string;
    durationSec?: number;
    playerSrc?: string;
    posterSrc?: string;
  }>;
}): string;
