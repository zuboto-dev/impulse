import type { ImpulseEndingArchetypeId, ImpulseNativeLayoutId, ImpulseVibeId, VisualIdentitySpec } from "./index.js";

export const DECLARATIVE_FORMAT_IDS: readonly ImpulseNativeLayoutId[];
export const CANVAS_SIM_PRESETS: readonly string[];

export interface DeclarativeThemePalette {
  dark: boolean;
  bg: string;
  bgAlt: string;
  surface: string;
  surface2: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  alert: string;
  win: string;
  border: string;
  grid: string;
}

export interface DeclarativeSceneSpec {
  layout: ImpulseNativeLayoutId;
  kicker: string;
  title: string;
  subtitle?: string;
  heroMetric?: string;
  heroArt?: Array<Record<string, unknown>>;
  beats?: Array<{ label: string; metric?: string; detail?: string; color?: string; beat?: number }>;
  sim?: Record<string, unknown>;
  layers?: Array<Record<string, unknown>>;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  verdict?: { left?: string; right?: string } | null;
  sourceLabel?: string;
  totalValue?: number;
  unitPrefix?: string;
  unitSuffix?: string;
  flows?: Array<Record<string, unknown>>;
  nodes?: Array<Record<string, unknown>>;
  routes?: Array<Record<string, unknown>>;
  docTitle?: string;
  lines?: Array<Record<string, unknown>>;
  chartKind?: string;
  unit?: string;
  series?: Array<Record<string, unknown>>;
  diffTitle?: string;
  rows?: Array<Record<string, unknown>>;
  spans?: Array<Record<string, unknown>>;
  photos?: Array<Record<string, unknown>>;
  cutoutKey?: string;
  chambers?: Array<Record<string, unknown>>;
  gauge?: { label: string; states?: string[]; from01?: number; to01?: number; valueText?: string } | null;
  stamp?: { text: string; color?: string; beat?: number } | null;
  vfx?: Array<{ kind: string; mode?: string; color?: string; beat?: number }>;
  sfx?: Array<{ name: string; beat?: number }>;
  [k: string]: unknown;
}

export function buildThemePalette(
  themeSpec?: Record<string, unknown> | null,
  visualIdentity?: VisualIdentitySpec | null
): DeclarativeThemePalette;

export function normalizeSceneSpec(
  raw: Record<string, unknown>,
  opts?: {
    layout?: string;
    sc?: Record<string, unknown>;
    themeSpec?: Record<string, unknown> | null;
    visualIdentity?: VisualIdentitySpec | null;
    availableAssets?: string[];
    vibe?: ImpulseVibeId | string;
    intakeBudget?: string;
    isFinalScene?: boolean;
  }
): DeclarativeSceneSpec;

export function buildDeclarativeScenePrompt(opts: {
  topicSpec: Record<string, unknown>;
  sc: Record<string, unknown>;
  i: number;
  totalScenes: number;
  aud?: Record<string, unknown> | null;
  chosenTheme?: Record<string, unknown> | null;
  visualIdentity?: VisualIdentitySpec | null;
  casualGaugeSpec?: Record<string, unknown> | null;
  coreThesis?: string;
  openingHook?: string;
  vibe?: ImpulseVibeId | string;
  intakeBudget?: string;
  endingArchetype?: ImpulseEndingArchetypeId | string;
  availableAssets?: string[];
}): string;

export function buildDeclarativeRepairPrompt(opts: {
  spec: DeclarativeSceneSpec;
  issuesSummary: string;
  mustShowExact?: string[];
  layoutId?: string;
}): string;

export function compileSceneSpecToJs(opts: {
  spec: DeclarativeSceneSpec;
  fnName: string;
  prefix?: string;
  themeSpec?: Record<string, unknown> | null;
  visualIdentity?: VisualIdentitySpec | null;
  vibe?: ImpulseVibeId | string;
  isFinalScene?: boolean;
  endingArchetype?: ImpulseEndingArchetypeId | string;
}): string;
