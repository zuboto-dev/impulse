import type { ExportSlidesOptions, SlidesDeckBundle } from "./index.js";

export function compileSlidesDeckBundle(opts: Record<string, unknown>): SlidesDeckBundle;
export function compileStandaloneSlidesHtml(
  bundle: SlidesDeckBundle,
  opts?: { title?: string }
): string;
export function exportImpulseSlides(opts: ExportSlidesOptions): Promise<{
  ok: boolean;
  format: "slides";
  outPath: string;
  slideCount: number;
  bytes: number;
  embedAssets: boolean;
  renderSec: number;
}>;
