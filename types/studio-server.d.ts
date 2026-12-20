import type http from "node:http";

export interface StudioHeadTailState {
  video: { head: string; tail: string };
  slides: { head: string; tail: string; includeCover: boolean; appendClosingSlide: boolean };
}

export interface StudioProjectState {
  version: string;
  buildDir: string;
  id: string;
  title: string;
  pace: string;
  vibe: string;
  themeId: string;
  themeName: string;
  musicMode: string;
  headerLock: string;
  coreThesis: string;
  hookStrategy: string;
  closingPayoff: string;
  durationSec: number;
  hasStagesDir: boolean;
  hasNarration: boolean;
  thumb16Url: string | null;
  headTail: StudioHeadTailState;
  stagesPresent: Record<string, boolean>;
  scenes: Array<Record<string, unknown>>;
  heroAssets: Array<Record<string, unknown>>;
  exports: Array<{ name: string; ext: string; bytes: number; updatedAt: string; url: string }>;
}

export interface StudioServerHandle {
  server: http.Server;
  host: string;
  port: number;
  url: string;
  token: string;
  buildDir: string;
  close(): Promise<void>;
}

export function loadStudioProject(buildDir: string): Promise<StudioProjectState>;
export function buildStudioCatalog(): Record<string, unknown>;
export function recompileBuildPlayer(buildDir: string): Promise<{ ok: boolean; durationSec: number }>;
export function renderStudioPreviewHtml(
  buildDir: string,
  opts?: { surface?: "video" | "slides"; viewport?: "desktop" | "tablet" | "mobile"; dark?: boolean }
): Promise<string>;
export function startImpulseStudio(opts: {
  buildDir: string;
  host?: string;
  port?: number;
  openBrowser?: boolean;
}): Promise<StudioServerHandle>;
