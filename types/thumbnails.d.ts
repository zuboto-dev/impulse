import type { ImpulseThemeId, ThumbnailHookSpec, TopicSpec } from "./index.js";

export function extractThumbnailHook(opts?: {
  title?: string;
  blueprint?: Record<string, unknown>;
  topicSpec?: Partial<TopicSpec>;
}): ThumbnailHookSpec;
export function buildThumbnailHtml(opts: Record<string, unknown>): string;
export function generateImpulseThumbnails(opts: {
  outDir: string;
  title?: string;
  blueprint?: Record<string, unknown>;
  topicSpec?: Partial<TopicSpec>;
  theme?: ImpulseThemeId | Record<string, unknown>;
  heroFrameDesktop?: string | null;
  heroFrameMobile?: string | null;
  cutoutPath?: string | null;
  symbolSvgHtml?: string;
  chromeBinary?: string;
  hook?: Partial<ThumbnailHookSpec>;
}): Promise<{
  thumbnail16x9Path: string;
  thumbnail9x16Path: string;
  hook: ThumbnailHookSpec;
  wallSec: number;
}>;
