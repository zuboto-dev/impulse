import type {
  ImpulseCriticMode,
  ImpulseLayoutId,
  SceneCriticReport,
  VisualIdentitySpec,
} from "./index.js";

export type FilmCriticScores = SceneCriticReport["scores"] & {
  intakeClarity?: number;
};

export function parseFilmCriticJson(raw: string): {
  pass: boolean;
  scores: FilmCriticScores;
  avgScore: number;
  minScore: number;
  cognitiveOverload: boolean;
  overloadedRegions: string[];
  aiSlopFlags: string[];
  detailGaps: string[];
  revisionNotes: string;
};
export function resolveCriticProviders(criticMode?: ImpulseCriticMode | string): string[];
export function resolveCriticProvider(criticMode?: ImpulseCriticMode | string): string | null;
export function critiqueSceneFrames(opts: {
  scene: Record<string, unknown>;
  layoutId: ImpulseLayoutId;
  visualIdentity?: VisualIdentitySpec;
  midImg?: string;
  heroImg?: string;
  mobileHeroImg?: string;
  criticMode?: ImpulseCriticMode | string;
}): Promise<Record<string, unknown>>;
