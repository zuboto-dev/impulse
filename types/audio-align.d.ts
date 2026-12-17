import type { ImpulseTtsProvider } from "./index.js";

export interface PhraseChunkOptions {
  maxWords?: number;
  maxDurSec?: number;
  minChunkWords?: number;
  pauseGapSec?: number;
}

export const SUPPORTED_TTS_PROVIDERS: readonly ImpulseTtsProvider[];

export function validateTtsProvider(ttsProvider?: string): ImpulseTtsProvider;
export function normTok(w: string): string;
export function splitClosingNarration(narration: string): { body: string; setup: string; button: string };
export function ttsKokoroBatch(
  jobs: Array<{ text: string; voice?: string; speed?: number; outPath: string; trimEdges?: boolean }>,
  opts?: { model?: string; audioDaemonUrl?: string; audioDaemonToken?: string }
): Promise<void>;
export function computeAudioCacheKey(opts: Record<string, unknown>): string;
export function splitSceneIntoPhraseChunks(
  textOrWords: string | string[] | Array<{ w: string; s: number; e: number; sent?: number }>,
  optsOrMaxWords?: number | PhraseChunkOptions
): Array<{
  sentenceIdx: number;
  s?: number;
  e?: number;
  words: string[] | Array<{ w: string; s: number; e: number }>;
}>;
export function parseFfmpegSilences(
  ffmpegStderr: string
): Array<{ s: number; e: number }>;
export function clampWordsToAcousticSilences(
  words: Array<Record<string, unknown>>,
  silences: Array<{ s: number; e: number }>
): void;
export function buildSentenceLockedSubtitles(
  scenesMeta: Array<Record<string, unknown>>,
  rawWords: Array<Record<string, unknown>>,
  silences?: Array<{ s: number; e: number }>,
  optsOrMaxWords?: number | (PhraseChunkOptions & { tailHoldSec?: number })
): { chunks: Array<Record<string, unknown>>; sceneWordMaps: Array<Record<string, number>> };
export function auditSubtitlePauseGaps(
  chunks: Array<Record<string, unknown>>
): { pauseCount: number; leakCount: number; totalChunks: number };
export function alignBatchWithParakeet(
  wavPaths: string[],
  opts?: { audioDaemonUrl?: string; audioDaemonToken?: string }
): Promise<Record<string, Array<{ w: string; s: number; e: number }>>>;
export function startLocalAudioDaemon(opts?: {
  host?: string;
  port?: number;
  model?: string;
  idleSec?: number;
  preload?: boolean;
  allowedRoots?: string[];
  token?: string;
  keepAlive?: boolean;
}): Promise<{
  url: string;
  token: string;
  reused: boolean;
  pid?: number;
  closed?: Promise<number>;
  stop: () => Promise<void>;
}>;
export function synthesizeAndAlignScenes(
  opts: Record<string, unknown> & { tailHoldSec?: number }
): Promise<Array<Record<string, unknown>>>;
export function synthesizeAndAlignScene(
  opts: Record<string, unknown> & { tailHoldSec?: number }
): Promise<Record<string, unknown>>;
export function stitchMasterNarration(
  scenesAudio: Array<Record<string, unknown>>,
  outMp3: string
): Promise<string>;
