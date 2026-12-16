import type {
  ImpulseCriticMode,
  ImpulseLayoutId,
  SceneCriticReport,
  VisualIdentitySpec,
} from "./index.js";

export function parseFilmCriticJson(raw: string): {
  pass: boolean;
  scores: SceneCriticReport["scores"];
  avgScore: number;
  minScore: number;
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
