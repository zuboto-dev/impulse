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
export function exportImpulseVideo(
  opts: ExportVideoOptions & { includeSfx?: boolean; includeMusic?: boolean; musicMode?: "subtle" | "off" }
): Promise<Record<string, unknown>>;
