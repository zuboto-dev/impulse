import type { CaptureDeckSlidesOptions, ExportDeckOptions, ZipEntryInput } from "./index.js";

export function buildMinimalZip(entries?: ZipEntryInput[]): Uint8Array;
export function captureDeckSlides(opts: CaptureDeckSlidesOptions): Promise<{
  meta: Record<string, unknown>;
  slides: Array<Record<string, unknown>>;
  mode: "scenes" | "beats";
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  captureSec: number;
}>;
export function exportImpulsePptx(opts: ExportDeckOptions): Promise<{
  ok: boolean;
  format: "pptx";
  outPath: string;
  slideCount: number;
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  mode: string;
  includeNotes: boolean;
  bytes: number;
  renderSec: number;
}>;
export function exportImpulsePdf(opts: ExportDeckOptions): Promise<{
  ok: boolean;
  format: "pdf";
  outPath: string;
  pageCount: number;
  width: number;
  height: number;
  imageFormat: "png" | "jpeg";
  mode: string;
  includeNotes: boolean;
  bytes: number;
  renderSec: number;
}>;
