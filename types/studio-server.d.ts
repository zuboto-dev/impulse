import type http from "node:http";

export interface StudioHeadTailState {
  video: { head: string; tail: string };
  slides: { head: string; tail: string; includeCover: boolean; appendClosingSlide: boolean };
}

export interface StudioProjectSummary {
  projectKey: string;
  id: string;
  title: string;
  folder: string;
  themeId: string;
  themeName: string;
  themeBackdrop: string;
  themeAccent: string;
  vibe: string;
  pace: string;
  durationSec: number;
  sceneCount: number;
  heroCount: number;
  hasThumb16: boolean;
  thumbUrl: string | null;
  qaPassed: boolean | null;
  audioOutOfDate: boolean;
  scenesStaleCount: number;
  updatedAt: string;
}

export interface StudioProjectState {
  version: string;
  projectKey?: string;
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
  mode: "projects" | "editor";
  workspaceDir: string;
  buildDir: string | null;
  close(): Promise<void>;
}

export function loadStudioProject(buildDir: string, opts?: { projectKey?: string }): Promise<StudioProjectState>;
export function discoverStudioProjects(
  workspaceDir: string,
  opts?: { extraDirs?: string[]; maxDepth?: number }
): Promise<{ projects: StudioProjectSummary[]; registry: Map<string, string> }>;
export function buildTopicSpecFromPrompt(input: {
  title: string;
  notes?: string;
  facts?: string[];
  domain?: string;
  vibe?: string;
  themeId?: string;
  pace?: string;
  sceneCount?: number;
}): Record<string, unknown>;
export function buildStudioCatalog(): Record<string, unknown>;
export function recompileBuildPlayer(buildDir: string): Promise<{ ok: boolean; durationSec: number }>;
export function renderStudioPreviewHtml(
  buildDir: string,
  opts?: { surface?: "video" | "slides"; viewport?: "desktop" | "tablet" | "mobile"; dark?: boolean; projectKey?: string }
): Promise<string>;
export function startImpulseStudio(opts?: {
  buildDir?: string | null;
  workspaceDir?: string | null;
  host?: string;
  port?: number;
  openBrowser?: boolean;
  buildRunner?: (topicSpec: Record<string, unknown>, opts?: Record<string, unknown>) => Promise<Record<string, unknown>>;
}): Promise<StudioServerHandle>;
