import type { ExportVideoOptions, ImpulseManifest, ImpulseViewportId } from "./index.js";

export const VIDEO_EXPORT_PRESETS: Record<
  ImpulseViewportId,
  { width: number; height: number; logicalW: number; logicalH: number }
>;
export const VIDEO_EXPORT_PRESETS_720P: Record<
  ImpulseViewportId,
  { width: number; height: number; logicalW: number; logicalH: number }
>;

export function resolveBuildAssets(
  buildDir: string,
  opts?: { manifest?: ImpulseManifest | Record<string, unknown> | null; cache?: Record<string, unknown> | null }
): Promise<Record<string, string>>;
export function buildVideoExportHarnessHtml(opts: Record<string, unknown>): string;
export function resolveVideoAudioMix(
  manifest: ImpulseManifest | Record<string, unknown> | null | undefined,
  opts?: {
    includeSfx?: boolean;
    includeMusic?: boolean;
    musicMode?: "subtle" | "off";
    audioMix?: Record<string, unknown> | null;
    timelineMusicMode?: string;
  }
): {
  voiceMuted: boolean;
  voiceGain: number;
  sfxEnabled: boolean;
  sfxGain: number;
  bgmEnabled: boolean;
  bgmGain: number;
};
export function exportImpulseVideo(
  opts: ExportVideoOptions & {
    includeSfx?: boolean;
    includeMusic?: boolean;
    musicMode?: "subtle" | "off";
    audioMix?: Record<string, unknown> | null;
  }
): Promise<Record<string, unknown>>;
