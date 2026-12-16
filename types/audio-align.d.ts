import type { ImpulseTtsProvider } from "./index.js";

export const SUPPORTED_TTS_PROVIDERS: readonly ImpulseTtsProvider[];

export function validateTtsProvider(ttsProvider?: string): ImpulseTtsProvider;
export function normTok(w: string): string;
export function computeAudioCacheKey(opts: Record<string, unknown>): string;
export function splitSceneIntoPhraseChunks(
  text: string,
  opts?: { maxWords?: number }
): Array<{ sentenceIdx: number; words: string[] }>;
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
  opts?: { maxWords?: number }
): { chunks: Array<Record<string, unknown>>; sceneWordMaps: Array<Record<string, number>> };
export function auditSubtitlePauseGaps(
  chunks: Array<Record<string, unknown>>
): { pauseCount: number; leakCount: number; totalChunks: number };
export function alignBatchWithParakeet(
  wavPaths: string[]
): Promise<Record<string, Array<{ w: string; s: number; e: number }>>>;
export function synthesizeAndAlignScenes(
  opts: Record<string, unknown>
): Promise<Array<Record<string, unknown>>>;
export function synthesizeAndAlignScene(
  opts: Record<string, unknown>
): Promise<Record<string, unknown>>;
export function stitchMasterNarration(
  scenesAudio: Array<Record<string, unknown>>,
  outMp3: string
): Promise<string>;
