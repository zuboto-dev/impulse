/**
 * impulse/src/audio-align.mjs — Parallel Broadcast TTS, SHA-256 Disk Cache,
 * Single-Process Batched Parakeet Alignment & Unicode Silence-Clamped Subtitles (Apache-2.0)
 */
import crypto from "node:crypto";
import { spawn, spawnSync, execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";

const execFileAsync = promisify(execFile);

import {
  VOICE_STYLE_INSTRUCTIONS,
  IMPULSE_VIBES,
  normalizeVibe,
  ENDING_ARCHETYPES,
  normalizeEndingArchetype,
} from "./story-craft.mjs";
import { getThemeSpec, normalizeThemeId } from "./themes.mjs";

const DEFAULT_CACHE_DIR = path.join(os.homedir(), ".cache", "impulse", "audio");

export const SUPPORTED_TTS_PROVIDERS = [
  "openai",
  "kokoro",
  "openai-compat",
  "local-api",
  "local",
  "macos-say",
];

export function validateTtsProvider(ttsProvider = "openai") {
  const p = String(ttsProvider ?? "openai").trim().toLowerCase();
  if (!SUPPORTED_TTS_PROVIDERS.includes(p)) {
    throw new Error(
      `Unsupported TTS provider "${ttsProvider}". Supported providers: ${SUPPORTED_TTS_PROVIDERS.join(", ")}`
    );
  }
  return p;
}

export function normTok(w) {
  return String(w || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function splitClosingNarration(narration) {
  const raw = String(narration || "").replace(/\s+/g, " ").trim();
  if (!raw) return { body: "", setup: "", button: "" };

  // Split into sentences while preserving decimals (1.5, $3.2M), versions (v1.1), and common abbreviations
  const sentences = [];
  let start = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    const prev = i > 0 ? raw[i - 1] : "";
    const next = i + 1 < raw.length ? raw[i + 1] : "";
    const next2 = i + 2 < raw.length ? raw[i + 2] : "";
    if (ch === "." && /\d/.test(prev) && /\d/.test(next)) continue;
    if (ch === "." && next && !/[\s"”’)\]]/.test(next)) continue;
    const prefix = raw.slice(Math.max(0, i - 6), i + 1);
    if (ch === "." && /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K)\.$/i.test(prefix)) continue;
    let end = i + 1;
    while (end < raw.length && /["”’)\]]/.test(raw[end])) end++;
    if (end < raw.length && !/\s/.test(raw[end]) && next2) continue;
    const piece = raw.slice(start, end).trim();
    if (piece) sentences.push(piece);
    start = end;
  }
  const rem = raw.slice(start).trim();
  if (rem) sentences.push(rem);
  if (sentences.length === 0) return { body: "", setup: "", button: raw };

  const body = sentences.length >= 2 ? sentences.slice(0, -1).join(" ").trim() : "";
  const last = sentences[sentences.length - 1];
  const words = last.split(/\s+/).filter(Boolean);
  if (words.length < 6) {
    return { body, setup: "", button: last };
  }

  // Prefer natural punctuation pivot (em-dash, semicolon, colon, comma) near 35%-78% of the sentence
  const punctMatches = [];
  const punctRe = /(?:\s+—\s+|\s+--\s+|—|;\s+|:\s+|,\s+)/g;
  let m;
  while ((m = punctRe.exec(last)) !== null) {
    const splitAt = m.index + m[0].length;
    const left = last.slice(0, m.index + (m[0].trim() === "," || m[0].trim() === ";" || m[0].trim() === ":" ? 1 : 0)).trim();
    const right = last.slice(splitAt).trim();
    const lw = left.split(/\s+/).filter(Boolean).length;
    const rw = right.split(/\s+/).filter(Boolean).length;
    if (lw >= 2 && rw >= 2) {
      const ratio = lw / words.length;
      const isStrong = /[—;:]|--/.test(m[0]);
      const score = Math.abs(ratio - 0.58) - (isStrong ? 0.14 : 0);
      punctMatches.push({ left, right, score, ratio });
    }
  }
  const viablePunct = punctMatches.filter((p) => p.ratio >= 0.25 && p.ratio <= 0.82);
  if (viablePunct.length > 0) {
    viablePunct.sort((a, b) => a.score - b.score);
    return { body, setup: viablePunct[0].left, button: viablePunct[0].right };
  }

  // Fallback: split cleanly before a rhetorical pivot word in the back half, or last 3-5 words
  const pivotSet = new Set(["not", "but", "yet", "only", "never", "always", "because", "while", "when", "until", "than", "that", "where", "which"]);
  const minLeft = Math.max(2, Math.floor(words.length * 0.42));
  const maxLeft = Math.min(words.length - 2, Math.ceil(words.length * 0.78));
  let splitIdx = -1;
  for (let i = minLeft; i <= maxLeft; i++) {
    const clean = words[i].toLowerCase().replace(/[^a-z]/g, "");
    if (pivotSet.has(clean)) {
      splitIdx = i;
      break;
    }
  }
  if (splitIdx < 0) {
    const tailLen = words.length >= 10 ? 4 : 3;
    splitIdx = Math.max(2, words.length - tailLen);
  }
  return {
    body,
    setup: words.slice(0, splitIdx).join(" ").trim(),
    button: words.slice(splitIdx).join(" ").trim(),
  };
}

export function computeAudioCacheKey({
  ttsProvider = "openai",
  voice = "cedar",
  narration = "",
  aligner = "auto",
  voiceStyle = "",
  voiceTone = "",
  pauseAfterSec = null,
  tailHoldSec = null,
  vibe = "",
  ttsModel = "",
  ttsBaseUrl = "",
  closingArchetype = "",
}) {
  const normProvider = String(ttsProvider ?? "openai").trim().toLowerCase();
  const payload = { v: "1.1", ttsProvider, voice, aligner, narration: String(narration || "").trim() };
  if (
    voiceStyle ||
    voiceTone ||
    (pauseAfterSec !== null && pauseAfterSec !== undefined) ||
    (tailHoldSec !== null && tailHoldSec !== undefined) ||
    (vibe && vibe !== "editorial") ||
    closingArchetype
  ) {
    payload.v = closingArchetype ? "1.5" : "1.3";
    payload.voiceStyle = voiceStyle || "documentary";
    payload.voiceTone = voiceTone || "";
    payload.pauseAfterSec = pauseAfterSec !== null && pauseAfterSec !== undefined ? Number(Number(pauseAfterSec).toFixed(2)) : 0.55;
    if (tailHoldSec !== null && tailHoldSec !== undefined) {
      payload.tailHoldSec = Number(Number(tailHoldSec).toFixed(2));
    }
    if (vibe && vibe !== "editorial") payload.vibe = normalizeVibe(vibe);
    if (closingArchetype) payload.closingArchetype = String(closingArchetype);
  }
  if (normProvider === "kokoro" || normProvider === "openai-compat" || normProvider === "local-api") {
    const rawBaseUrl = String(
      ttsBaseUrl ||
      (normProvider === "kokoro"
        ? (process.env.IMPULSE_KOKORO_URL || process.env.IMPULSE_TTS_BASE_URL || "")
        : (process.env.IMPULSE_TTS_BASE_URL || process.env.IMPULSE_KOKORO_URL || "http://127.0.0.1:8880/v1"))
    ).trim().replace(/\/$/, "");
    const resolvedBaseUrl = rawBaseUrl
      ? (/\/v1$/i.test(rawBaseUrl) ? rawBaseUrl : `${rawBaseUrl}/v1`)
      : "";
    const resolvedModel = String(
      ttsModel ||
      process.env.IMPULSE_TTS_MODEL ||
      (normProvider === "kokoro" && !resolvedBaseUrl ? "mlx-community/Kokoro-82M-bf16" : "kokoro")
    ).trim();
    if (resolvedModel) payload.ttsModel = resolvedModel;
    if (resolvedBaseUrl) payload.ttsBaseUrl = resolvedBaseUrl;
  } else if (normProvider === "openai") {
    const customOpenAiBase = String(ttsBaseUrl || process.env.IMPULSE_OPENAI_BASE_URL || "").trim().replace(/\/$/, "");
    if (customOpenAiBase && customOpenAiBase !== "https://api.openai.com/v1") {
      payload.ttsBaseUrl = customOpenAiBase;
    }
  }
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 24);
}

function normalizeChunkOptions(optsOrMaxWords = {}) {
  const opts =
    typeof optsOrMaxWords === "number"
      ? { maxWords: optsOrMaxWords }
      : (optsOrMaxWords && typeof optsOrMaxWords === "object" ? optsOrMaxWords : {});
  const maxWords = Math.max(2, Math.min(14, Number(opts.maxWords) || 8));
  const maxDurSec = Math.max(1.2, Number(opts.maxDurSec) || 3.6);
  const minChunkWords = Math.max(1, Math.min(maxWords, Number(opts.minChunkWords) || 3));
  const pauseGapSec = Math.max(0.12, Number(opts.pauseGapSec) || 0.24);
  return { maxWords, maxDurSec, minChunkWords, pauseGapSec };
}

function splitSentenceWordsByClause(words, { maxWords = 8, minChunkWords = 3 } = {}) {
  if (!Array.isArray(words) || words.length === 0) return [];
  if (words.length <= maxWords) return [words];
  // Absorb a 1-word trailing orphan rather than fracturing into choppy 4-word pills
  if (words.length === maxWords + 1 && minChunkWords >= 2) return [words];

  // Prefer natural clause punctuation (comma, semicolon, colon, em-dash) near ideal split point
  let bestPunctIdx = -1;
  let bestPunctDist = Infinity;
  const ideal = words.length <= maxWords * 2 ? words.length / 2 : maxWords;
  const maxCut = Math.min(words.length - minChunkWords, maxWords + 1);
  for (let i = minChunkWords; i <= maxCut; i++) {
    const tok = typeof words[i - 1] === "string" ? words[i - 1] : String(words[i - 1]?.w || "");
    if (/[,;:—–]$/.test(tok)) {
      const dist = Math.abs(i - ideal);
      if (dist < bestPunctDist) {
        bestPunctDist = dist;
        bestPunctIdx = i;
      }
    }
  }
  if (bestPunctIdx > 0) {
    return [
      words.slice(0, bestPunctIdx),
      ...splitSentenceWordsByClause(words.slice(bestPunctIdx), { maxWords, minChunkWords }),
    ];
  }

  let nChunks = Math.ceil(words.length / maxWords);
  const trailingRem = words.length % maxWords;
  if (
    nChunks > 1 &&
    trailingRem > 0 &&
    trailingRem < minChunkWords &&
    Math.ceil(words.length / (nChunks - 1)) <= maxWords + 1
  ) {
    nChunks -= 1;
  }
  const base = Math.floor(words.length / nChunks);
  const extra = words.length % nChunks;
  const out = [];
  let pos = 0;
  for (let c = 0; c < nChunks; c++) {
    const len = base + (c < extra ? 1 : 0);
    out.push(words.slice(pos, pos + len));
    pos += len;
  }
  return out;
}

function hasAcousticSilenceBetween(tEnd, tStart, silences = []) {
  if (!Array.isArray(silences) || !silences.length) return false;
  for (const sil of silences) {
    if (sil.e - sil.s >= 0.20 && sil.s >= tEnd - 0.03 && sil.e <= tStart + 0.03) return true;
  }
  return false;
}

function splitChunkByDuration(slice, { maxDurSec = 3.6, minChunkWords = 3 } = {}) {
  if (!slice.length) return [];
  const dur = slice[slice.length - 1].e - slice[0].s;
  if (dur <= maxDurSec || slice.length < Math.max(4, minChunkWords * 2)) return [slice];

  const midTime = slice[0].s + dur / 2;
  let bestIdx = -1;
  let bestScore = Infinity;
  for (let i = minChunkWords; i <= slice.length - minChunkWords; i++) {
    const prev = slice[i - 1];
    const next = slice[i];
    const gap = Math.max(0, next.s - prev.e);
    const punctBonus = /[,;:—–]$/.test(String(prev.w || "")) ? -0.65 : 0;
    const gapBonus = -Math.min(0.4, gap * 2.5);
    const timeDist = Math.abs(prev.e - midTime) / Math.max(0.5, dur);
    const score = timeDist + punctBonus + gapBonus;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  if (bestIdx <= 0) return [slice];
  return [
    ...splitChunkByDuration(slice.slice(0, bestIdx), { maxDurSec, minChunkWords }),
    ...splitChunkByDuration(slice.slice(bestIdx), { maxDurSec, minChunkWords }),
  ];
}

function refineTimedSentenceChunks(alignedWords, silences = [], opts = {}) {
  const { maxWords = 8, maxDurSec = 3.6, minChunkWords = 3, pauseGapSec = 0.24 } = opts;
  if (!alignedWords || !alignedWords.length) return [];

  // 1. Hard-break on acoustic pauses >= pauseGapSec or detected silences (NEVER bridge across silences!)
  const segments = [];
  let curSeg = [alignedWords[0]];
  for (let i = 1; i < alignedWords.length; i++) {
    const prev = alignedWords[i - 1];
    const curr = alignedWords[i];
    const gap = curr.s - prev.e;
    if (gap >= pauseGapSec || hasAcousticSilenceBetween(prev.e, curr.s, silences)) {
      segments.push(curSeg);
      curSeg = [curr];
    } else {
      curSeg.push(curr);
    }
  }
  if (curSeg.length) segments.push(curSeg);

  // 2. Clause-aware word cap + calm duration cap inside each continuous speech segment
  let chunks = [];
  for (const seg of segments) {
    const wordSplits = splitSentenceWordsByClause(seg, { maxWords, minChunkWords });
    for (const ws of wordSplits) {
      chunks.push(...splitChunkByDuration(ws, { maxDurSec, minChunkWords }));
    }
  }

  // 3. Merge tiny 1-2 word orphan chunks ONLY when acoustic gap < 0.20s, combined words <= maxWords + 2, and combined duration <= maxDurSec + 0.6
  const maxMergedWords = maxWords + 2;
  const maxMergedDur = maxDurSec + 0.6;
  let merged = true;
  while (merged && chunks.length > 1) {
    merged = false;
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (c.length >= minChunkWords) continue;

      const canPrev = i > 0 ? (() => {
        const p = chunks[i - 1];
        const gap = c[0].s - p[p.length - 1].e;
        const combWords = p.length + c.length;
        const combDur = c[c.length - 1].e - p[0].s;
        return (
          gap < 0.20 &&
          !hasAcousticSilenceBetween(p[p.length - 1].e, c[0].s, silences) &&
          combWords <= maxMergedWords &&
          combDur <= maxMergedDur
        );
      })() : false;

      const canNext = i < chunks.length - 1 ? (() => {
        const n = chunks[i + 1];
        const gap = n[0].s - c[c.length - 1].e;
        const combWords = c.length + n.length;
        const combDur = n[n.length - 1].e - c[0].s;
        return (
          gap < 0.20 &&
          !hasAcousticSilenceBetween(c[c.length - 1].e, n[0].s, silences) &&
          combWords <= maxMergedWords &&
          combDur <= maxMergedDur
        );
      })() : false;

      if (!canPrev && !canNext) continue;
      let mergeLeft = canPrev;
      if (canPrev && canNext) {
        const gapPrev = c[0].s - chunks[i - 1][chunks[i - 1].length - 1].e;
        const gapNext = chunks[i + 1][0].s - c[c.length - 1].e;
        mergeLeft = gapPrev <= gapNext;
      }
      if (mergeLeft) {
        chunks[i - 1] = [...chunks[i - 1], ...c];
        chunks.splice(i, 1);
      } else {
        chunks[i] = [...c, ...chunks[i + 1]];
        chunks.splice(i + 1, 1);
      }
      merged = true;
      break;
    }
  }

  return chunks;
}

export function splitSceneIntoPhraseChunks(textOrWords, optsOrMaxWords = {}) {
  const opts = normalizeChunkOptions(optsOrMaxWords);

  // Support array of timed word objects ({ w, s, e }) or array of word strings
  if (Array.isArray(textOrWords)) {
    if (textOrWords.length === 0) return [];
    const first = textOrWords[0];
    if (typeof first === "string") {
      return splitSceneIntoPhraseChunks(textOrWords.join(" "), opts);
    }
    const normalized = textOrWords
      .map((item) => {
        if (Array.isArray(item)) return { w: String(item[0] || ""), s: Number(item[1]), e: Number(item[2]) };
        return {
          w: String(item?.w ?? item?.word ?? item?.text ?? ""),
          s: Number(item?.s ?? item?.start ?? 0),
          e: Number(item?.e ?? item?.end ?? 0),
          sent: item?.sent,
        };
      })
      .filter((x) => x.w);

    const sentences = [];
    let curSent = [];
    for (let i = 0; i < normalized.length; i++) {
      const tok = normalized[i];
      const prev = curSent.length ? curSent[curSent.length - 1] : null;
      if (prev && tok.sent !== undefined && prev.sent !== undefined && tok.sent !== prev.sent) {
        sentences.push(curSent);
        curSent = [];
      }
      curSent.push(tok);
      if (/[.!?。！？]["'”’)\]]*$/.test(tok.w)) {
        sentences.push(curSent);
        curSent = [];
      }
    }
    if (curSent.length) sentences.push(curSent);

    const out = [];
    for (let si = 0; si < sentences.length; si++) {
      const refined = refineTimedSentenceChunks(sentences[si], [], opts);
      for (const slice of refined) {
        out.push({
          sentenceIdx: si,
          s: Number(slice[0].s.toFixed(3)),
          e: Number(slice[slice.length - 1].e.toFixed(3)),
          words: slice.map(({ w, s, e }) => ({ w, s: Number(s.toFixed(3)), e: Number(e.toFixed(3)) })),
        });
      }
    }
    return out;
  }

  const sentences = String(textOrWords || "")
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?。！？])\s+|\s+—\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  for (let si = 0; si < sentences.length; si++) {
    const words = sentences[si].split(/\s+/).filter(Boolean);
    const splits = splitSentenceWordsByClause(words, opts);
    for (const sp of splits) {
      chunks.push({ sentenceIdx: si, words: sp });
    }
  }
  return chunks;
}

export function parseFfmpegSilences(ffmpegStderr) {
  const silences = [];
  let curStart = null;
  for (const line of String(ffmpegStderr || "").split(/\r?\n/)) {
    const ms = line.match(/silence_start:\s*([0-9.]+)/);
    if (ms) {
      curStart = Number(ms[1]);
      continue;
    }
    const me = line.match(/silence_end:\s*([0-9.]+)/);
    if (me && curStart !== null) {
      const end = Number(me[1]);
      if (end - curStart >= 0.22) silences.push({ s: curStart, e: end });
      curStart = null;
    }
  }
  return silences;
}

export function clampWordsToAcousticSilences(words, silences) {
  if (!silences || !silences.length) return;
  for (const w of words) {
    if (w.s === null || w.e === null) continue;
    for (const sil of silences) {
      if (w.s < sil.s - 0.02 && w.e > sil.s + 0.04) {
        w.e = Number(Math.max(w.s + 0.06, sil.s + 0.02).toFixed(3));
      }
      if (w.s >= sil.s - 0.04 && w.s < sil.e - 0.02 && w.e > sil.e + 0.01) {
        w.s = Number(Math.min(w.e - 0.05, sil.e - 0.015).toFixed(3));
      }
    }
  }
}

export function buildSentenceLockedSubtitles(scenesMeta, rawWords, silences = [], optsOrMaxWords = {}) {
  const chunkOpts = normalizeChunkOptions(optsOrMaxWords);
  const rawTailHold =
    optsOrMaxWords && typeof optsOrMaxWords === "object" && optsOrMaxWords.tailHoldSec !== undefined && optsOrMaxWords.tailHoldSec !== null
      ? (Number(optsOrMaxWords.tailHoldSec) <= 0 ? null : Math.max(0.4, Number.isFinite(Number(optsOrMaxWords.tailHoldSec)) ? Number(optsOrMaxWords.tailHoldSec) : 1.1))
      : null;
  const clampedRaw = (rawWords || []).map((w) => ({ ...w }));
  clampWordsToAcousticSilences(clampedRaw, silences);

  const allChunks = [];
  const sceneWordMaps = [];

  for (let scIdx = 0; scIdx < scenesMeta.length; scIdx++) {
    const sc = scenesMeta[scIdx];
    const pWords = clampedRaw.filter((w) => w.s >= sc.s - 0.12 && w.s <= sc.e + 0.08);
    const sentences = String(sc.narration || "")
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.!?。！？])\s+|\s+—\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const sentenceWordLists = sentences.map((s) => s.split(/\s+/).filter(Boolean)).filter((ws) => ws.length > 0);
    const flatScript = sentenceWordLists.flat();

    const aligned = [];
    let pCursor = 0;
    const speechStart = pWords.length ? pWords[0].s : sc.s + 0.16;
    const trailingSil = (silences || []).find((sil) => sil.e >= sc.e - 0.16 && sil.s > sc.s + 0.35 && sil.s < sc.e - 0.25);
    const fallbackTailReserve = rawTailHold !== null
      ? Math.min(Math.max(0.4, (sc.e - sc.s) * 0.45), rawTailHold)
      : 0.52;
    const speechEnd = pWords.length
      ? pWords[pWords.length - 1].e
      : trailingSil
        ? trailingSil.s
        : Math.max(sc.s + 0.5, sc.e - fallbackTailReserve);

    for (let i = 0; i < flatScript.length; i++) {
      const target = normTok(flatScript[i]);
      let foundIdx = -1;
      for (let k = pCursor; k < Math.min(pWords.length, pCursor + 6); k++) {
        const cand = normTok(pWords[k].w);
        if (!cand || !target) continue;
        const prefixLen = Math.min(4, target.length, cand.length);
        if (
          cand === target ||
          (prefixLen >= 2 &&
            (target.length >= 4 || /[^\x00-\x7f]/.test(target)) &&
            (cand.startsWith(target.slice(0, prefixLen)) || target.startsWith(cand.slice(0, prefixLen))))
        ) {
          foundIdx = k;
          break;
        }
      }
      if (foundIdx >= 0) {
        aligned.push({ w: flatScript[i], s: pWords[foundIdx].s, e: pWords[foundIdx].e });
        pCursor = foundIdx + 1;
      } else {
        aligned.push({ w: flatScript[i], s: null, e: null });
      }
    }

    for (let i = 0; i < aligned.length; i++) {
      if (aligned[i].s !== null) continue;
      let prevIdx = i - 1;
      while (prevIdx >= 0 && aligned[prevIdx].s === null) prevIdx--;
      let nextIdx = i + 1;
      while (nextIdx < aligned.length && aligned[nextIdx].s === null) nextIdx++;
      const tA = prevIdx >= 0 ? aligned[prevIdx].e : speechStart;
      const tB = nextIdx < aligned.length ? aligned[nextIdx].s : speechEnd;
      const spanCount = nextIdx - prevIdx;
      const posInSpan = i - prevIdx;
      const dur = Math.max(0.08, (tB - tA) / Math.max(1, spanCount));
      aligned[i].s = Number((tA + (posInSpan - 1) * dur).toFixed(3));
      aligned[i].e = Number((aligned[i].s + Math.max(0.08, dur * 0.92)).toFixed(3));
    }

    clampWordsToAcousticSilences(aligned, silences);
    for (let i = 1; i < aligned.length; i++) {
      if (aligned[i].s < aligned[i - 1].s + 0.02) aligned[i].s = Number((aligned[i - 1].s + 0.02).toFixed(3));
      if (aligned[i].e < aligned[i].s + 0.06) aligned[i].e = Number((aligned[i].s + 0.06).toFixed(3));
    }

    let offset = 0;
    const scWordsCompact = {};
    for (const aw of aligned) {
      const key = normTok(aw.w);
      if (key && scWordsCompact[key] === undefined) scWordsCompact[key] = Number((aw.s - sc.s).toFixed(3));
    }
    sceneWordMaps.push(scWordsCompact);

    for (let si = 0; si < sentenceWordLists.length; si++) {
      const sentLen = sentenceWordLists[si].length;
      const sentSlice = aligned.slice(offset, offset + sentLen);
      offset += sentLen;
      if (!sentSlice.length) continue;
      const refinedSlices = refineTimedSentenceChunks(sentSlice, silences, chunkOpts);
      for (const slice of refinedSlices) {
        if (!slice.length) continue;
        allChunks.push({
          sc: scIdx,
          sent: si,
          s: Number(slice[0].s.toFixed(3)),
          e: Number(slice[slice.length - 1].e.toFixed(3)),
          words: slice.map((x) => [x.w, Number(x.s.toFixed(3)), Number(x.e.toFixed(3))]),
        });
      }
    }
  }

  for (let i = 0; i < allChunks.length; i++) {
    const cur = allChunks[i];
    const next = allChunks[i + 1];
    const isSentenceBreak = !next || next.sc !== cur.sc || next.sent !== cur.sent;
    const gapToNext = next ? next.s - cur.e : 999;
    const isPause = gapToNext >= 0.24;
    const maxEnd = next
      ? next.s - (isSentenceBreak || isPause ? 0.06 : 0.02)
      : cur.e + 0.25;
    const hold = isPause
      ? Math.min(0.10, Math.max(0, gapToNext * 0.35))
      : (isSentenceBreak ? 0.12 : 0.08);
    cur.dispEnd = Number(Math.max(cur.e, Math.min(cur.e + hold, maxEnd)).toFixed(3));
  }

  return { chunks: allChunks, sceneWordMaps };
}

export function auditSubtitlePauseGaps(chunks) {
  let pauseCount = 0;
  let leakCount = 0;
  for (let i = 0; i < chunks.length - 1; i++) {
    const cur = chunks[i];
    const nxt = chunks[i + 1];
    if (nxt.s - cur.e >= 0.28) {
      pauseCount++;
      const mid = (cur.e + nxt.s) / 2;
      if (chunks.find((c) => mid >= c.s - 0.01 && mid <= c.dispEnd)) leakCount++;
    }
  }
  return { pauseCount, leakCount, totalChunks: chunks.length };
}

function buildTtsInstructions(voiceStyle = "documentary", voiceTone = "") {
  const base = VOICE_STYLE_INSTRUCTIONS[voiceStyle] || VOICE_STYLE_INSTRUCTIONS.documentary;
  const tone = voiceTone && VOICE_STYLE_INSTRUCTIONS[voiceTone] ? ` ${VOICE_STYLE_INSTRUCTIONS[voiceTone]}` : "";
  return `${base}${tone}`.trim();
}

async function ttsOpenAi(text, outPath, voice = "cedar", { voiceStyle = "documentary", voiceTone = "", speed = 1.0, isClosing = false } = {}) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required for OpenAI TTS (or pass --tts local / custom ttsFn)");
  const base = (process.env.IMPULSE_OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const numericSpeed = Number(speed);
  const clampedSpeed = Number.isFinite(numericSpeed) ? Math.max(0.5, Math.min(2.0, numericSpeed)) : 1.0;
  const baseInstructions = buildTtsInstructions(voiceStyle, voiceTone);
  const closingCue = isClosing
    ? " On the final sentence, keep your normal natural speaking pace and let the pitch settle calmly with natural vocal finality — never stretch or slow down words."
    : "";
  const body = {
    model: "gpt-4o-mini-tts",
    voice,
    input: text,
    instructions: `${baseInstructions}${closingCue}`.trim(),
    response_format: "mp3",
  };
  if (Math.abs(clampedSpeed - 1.0) >= 0.01) body.speed = Number(clampedSpeed.toFixed(2));
  const res = await fetch(`${base}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`TTS HTTP ${res.status}: ${await res.text()}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
}

async function ttsOpenAiCompat(text, outPath, voice = "af_heart", { voiceStyle = "documentary", voiceTone = "", baseUrl, model, speed = 1.0 } = {}) {
  const rawBase = (baseUrl || process.env.IMPULSE_TTS_BASE_URL || process.env.IMPULSE_KOKORO_URL || "http://127.0.0.1:8880/v1").replace(/\/$/, "");
  const base = /\/v1$/i.test(rawBase) ? rawBase : `${rawBase}/v1`;
  const headers = { "Content-Type": "application/json" };
  const apiKey = process.env.IMPULSE_TTS_API_KEY || process.env.IMPULSE_LOCAL_API_KEY || "";
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const numericSpeed = Number(speed);
  const clampedSpeed = Number.isFinite(numericSpeed) ? Math.max(0.5, Math.min(2.0, numericSpeed)) : 1.0;
  const body = {
    model: model || process.env.IMPULSE_TTS_MODEL || "kokoro",
    voice: voice === "cedar" ? "af_heart" : voice,
    input: text,
    response_format: "mp3",
  };
  if (Math.abs(clampedSpeed - 1.0) >= 0.01) body.speed = Number(clampedSpeed.toFixed(2));
  if (voiceStyle || voiceTone) body.instructions = buildTtsInstructions(voiceStyle, voiceTone);
  const res = await fetch(`${base}/audio/speech`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`OpenAI-compat TTS (${base}) HTTP ${res.status}: ${await res.text()}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
}

const KOKORO_MLX_UV_ARGS = [
  "run",
  "--with", "mlx-audio",
  "--with", "soundfile",
  "--with", "misaki[en]",
  "--with", "num2words",
  "--with", "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl",
];

/**
 * Single-process batched Kokoro-MLX synthesis: loads mlx-community/Kokoro-82M-bf16 ONCE
 * and synthesizes all jobs (including split closing takes at distinct speeds) in a single
 * Python invocation (~3-4x faster cold-cache Stage 2 TTS on Apple Silicon).
 */
export async function ttsKokoroBatch(jobs, { model = "", audioDaemonUrl = "", audioDaemonToken = "" } = {}) {
  if (!Array.isArray(jobs) || jobs.length === 0) return;
  const rawModel = String(model || process.env.IMPULSE_TTS_MODEL || "").trim();
  const modelName = rawModel && (rawModel.includes("/") || rawModel.startsWith("."))
    ? rawModel
    : "mlx-community/Kokoro-82M-bf16";
  const preparedJobs = jobs.map((j, idx) => {
    const outPath = path.resolve(j.outPath);
    const isWav = /\.wav$/i.test(outPath);
    const wavPath = isWav ? outPath : outPath.replace(/\.[^.]+$/, `.kokoro_${idx}.wav`);
    const spd = Number(j.speed);
    return {
      text: String(j.text || ""),
      voice: !j.voice || j.voice === "cedar" ? "af_heart" : String(j.voice),
      speed: Number.isFinite(spd) ? Math.max(0.5, Math.min(2.0, spd)) : 1.0,
      wavPath,
      outPath,
      isWav,
      trimEdges: Boolean(j.trimEdges),
    };
  });

  // Warm local audio daemon fast path (keeps Kokoro-82M resident in memory across builds -> ~1.5s vs ~10s!)
  const daemonUrl = String(audioDaemonUrl || process.env.IMPULSE_AUDIO_DAEMON_URL || "").trim().replace(/\/$/, "");
  const daemonToken = String(audioDaemonToken || process.env.IMPULSE_AUDIO_DAEMON_TOKEN || "").trim();
  let daemonTimedOut = false;
  if (daemonUrl) {
    try {
      const headers = { "Content-Type": "application/json" };
      if (daemonToken) headers["X-Impulse-Token"] = daemonToken;
      const res = await fetch(`${daemonUrl}/tts-batch`, {
        method: "POST",
        headers,
        body: JSON.stringify({ model: modelName, jobs: preparedJobs }),
        signal: AbortSignal.timeout(180000),
      });
      if (res.ok) {
        const body = await res.json();
        if (body && body.ok) {
          await Promise.all(
            preparedJobs.map(async (j) => {
              if (!fsSync.existsSync(j.wavPath)) {
                throw new Error(`Warm audio daemon missing output: ${j.wavPath}`);
              }
              if (!j.isWav) {
                await execFileAsync("ffmpeg", ["-y", "-loglevel", "error", "-i", j.wavPath, "-c:a", "libmp3lame", "-b:a", "128k", j.outPath]);
                await fs.rm(j.wavPath, { force: true }).catch(() => {});
              }
            })
          );
          return;
        }
      }
      console.warn(`[Impulse:audio-daemon] /tts-batch returned HTTP ${res.status}; falling back to cold Kokoro worker.`);
    } catch (err) {
      daemonTimedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
      console.warn(`[Impulse:audio-daemon] /tts-batch fallback (${err?.message || err}); using cold Kokoro worker.`);
    }
  }
  // If a daemon call failed/timed out, give cold fallback distinct scratch WAV paths so a late daemon write never collides
  if (daemonUrl) {
    const uniq = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    for (let idx = 0; idx < preparedJobs.length; idx++) {
      if (!preparedJobs[idx].isWav) {
        preparedJobs[idx].wavPath = preparedJobs[idx].outPath.replace(/\.[^.]+$/, `.kokoro_cold_${uniq}_${idx}.wav`);
      } else if (daemonTimedOut) {
        preparedJobs[idx].wavPath = preparedJobs[idx].outPath.replace(/\.wav$/i, `.cold_${uniq}_${idx}.wav`);
      }
    }
  }

  const hasUv = spawnSync("which", ["uv"], { encoding: "utf8" }).status === 0;
  if (!hasUv) {
    throw new Error("Kokoro TTS requires either IMPULSE_KOKORO_URL (OpenAI-compatible Kokoro server) or `uv` + Apple Silicon `mlx-audio`.");
  }
  const manifestPath = path.join(os.tmpdir(), `impulse_kokoro_batch_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.json`);
  await fs.writeFile(manifestPath, JSON.stringify({ model: modelName, jobs: preparedJobs }), "utf8");
  const py = `
import json, sys, numpy as np, soundfile as sf
from mlx_audio.tts.utils import load_model

with open(sys.argv[1], "r", encoding="utf-8") as f:
    spec = json.load(f)

model = load_model(spec["model"])
for job in spec["jobs"]:
    chunks = []
    sr = 24000
    for res in model.generate(text=job["text"], voice=job["voice"], speed=float(job.get("speed", 1.0))):
        chunks.append(res.audio)
        sr = getattr(res, "sample_rate", sr)
    audio = np.concatenate([np.asarray(c, dtype=np.float32).reshape(-1) for c in chunks]) if chunks else np.zeros(int(sr * 0.1), dtype=np.float32)
    if job.get("trimEdges") and len(audio) > int(sr * 0.12):
        amp = np.abs(audio)
        active = np.where(amp > 0.008)[0]
        if len(active) > 0:
            guard = int(sr * 0.025)
            s_idx = max(0, int(active[0]) - guard)
            e_idx = min(len(audio), int(active[-1]) + guard)
            audio = audio[s_idx:e_idx]
    sf.write(job["wavPath"], audio, sr)
`;
  try {
    await new Promise((resolve, reject) => {
      const child = spawn("uv", [...KOKORO_MLX_UV_ARGS, "python", "-c", py, manifestPath], {
        stdio: ["ignore", "ignore", "pipe"],
      });
      let stderr = "";
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new Error("Kokoro MLX batch TTS timed out after 300s"));
      }, 300000);
      child.stderr.on("data", (d) => { stderr += d.toString(); });
      child.on("error", (err) => { clearTimeout(timer); reject(err); });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          reject(new Error(`Kokoro MLX batch TTS failed (exit ${code}): ${stderr.slice(-300)}`));
          return;
        }
        resolve();
      });
    });

    for (const j of preparedJobs) {
      if (!fsSync.existsSync(j.wavPath)) {
        throw new Error(`Kokoro MLX batch TTS missing output: ${j.wavPath}`);
      }
      if (!j.isWav) {
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", j.wavPath, "-c:a", "libmp3lame", "-b:a", "128k", j.outPath]);
        await fs.rm(j.wavPath, { force: true }).catch(() => {});
      } else if (j.wavPath !== j.outPath) {
        await fs.rename(j.wavPath, j.outPath);
      }
    }
  } finally {
    await fs.rm(manifestPath, { force: true }).catch(() => {});
  }
}

async function ttsKokoro(text, outPath, voice = "af_heart", { voiceStyle = "documentary", voiceTone = "", baseUrl = "", model = "", speed = 1.0 } = {}) {
  const resolvedBase = baseUrl || process.env.IMPULSE_KOKORO_URL || process.env.IMPULSE_TTS_BASE_URL;
  if (resolvedBase) {
    return ttsOpenAiCompat(text, outPath, voice, {
      voiceStyle,
      voiceTone,
      baseUrl: resolvedBase,
      model: model || process.env.IMPULSE_TTS_MODEL || "kokoro",
      speed,
    });
  }
  await ttsKokoroBatch([{ text, voice, speed, outPath }], { model });
}

async function ttsLocalSystem(text, outPath, voice, { speed = 1.0 } = {}) {
  const numericSpeed = Number(speed);
  const clampedSpeed = Number.isFinite(numericSpeed) ? Math.max(0.6, Math.min(1.6, numericSpeed)) : 1.0;
  const hasSay = spawnSync("which", ["say"], { encoding: "utf8" }).status === 0;
  if (hasSay) {
    const aiff = outPath.replace(/\.[^.]+$/, ".aiff");
    const rate = String(Math.round(165 * clampedSpeed));
    const args = ["-r", rate, "-o", aiff];
    if (voice && voice !== "cedar") args.unshift("-v", voice);
    args.push(text);
    execFileSync("say", args);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", aiff, "-c:a", "libmp3lame", "-b:a", "128k", outPath]);
    await fs.rm(aiff, { force: true }).catch(() => {});
    return;
  }
  const hasEspeak = spawnSync("which", ["espeak-ng"], { encoding: "utf8" }).status === 0;
  if (hasEspeak) {
    const wav = outPath.replace(/\.[^.]+$/, ".espeak.wav");
    const rate = String(Math.round(150 * clampedSpeed));
    execFileSync("espeak-ng", ["-s", rate, "-w", wav, text]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "128k", outPath]);
    await fs.rm(wav, { force: true }).catch(() => {});
    return;
  }
  throw new Error("Local TTS requested but neither macOS `say` nor `espeak-ng` is installed.");
}

async function synthesizeRawAudio({ scene, text, outPath, voice, voiceStyle, ttsProvider, ttsModel = "", ttsBaseUrl = "", ttsFn, speed = 1.0, isClosing = false }) {
  const spokenText = text !== undefined ? text : scene.narration;
  if (scene.audioFile && text === undefined) {
    await fs.copyFile(path.resolve(scene.audioFile), outPath);
    return;
  }
  if (typeof ttsFn === "function") {
    await ttsFn(spokenText, outPath, { voice, voiceStyle, scene, speed, isClosing });
    return;
  }
  const p = validateTtsProvider(ttsProvider);
  if (p === "local" || p === "macos-say") {
    await ttsLocalSystem(spokenText, outPath, voice, { speed });
    return;
  }
  if (p === "kokoro") {
    await ttsKokoro(spokenText, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "", baseUrl: ttsBaseUrl, model: ttsModel, speed });
    return;
  }
  if (p === "openai-compat" || p === "local-api") {
    await ttsOpenAiCompat(spokenText, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "", baseUrl: ttsBaseUrl, model: ttsModel, speed });
    return;
  }
  if (p === "openai") {
    await ttsOpenAi(spokenText, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "", speed, isClosing });
    return;
  }
  throw new Error(`Unsupported TTS provider "${ttsProvider}". Supported providers: ${SUPPORTED_TTS_PROVIDERS.join(", ")}`);
}

async function stitchClosingSegments(segments, outMp3Path) {
  const workDir = path.dirname(outMp3Path);
  const prefix = path.basename(outMp3Path, path.extname(outMp3Path));
  const concatEntries = [];
  const tempFiles = [];
  try {
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const normWav = path.join(workDir, `${prefix}_seg${i}_norm.wav`);
      tempFiles.push(normWav);
      // Trim raw TTS edge silence + normalize per-take loudness so decelerated takes match body volume seamlessly
      execFileSync("ffmpeg", [
        "-y", "-loglevel", "error", "-i", seg.path,
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.025,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.035,areverse,loudnorm=I=-18:TP=-1.5:LRA=9",
        "-ar", "44100", "-ac", "1", normWav,
      ]);
      concatEntries.push(normWav);
      const pause = Number(seg.pauseAfterSec) || 0;
      if (pause >= 0.04 && i < segments.length - 1) {
        const silWav = path.join(workDir, `${prefix}_sil${i}.wav`);
        tempFiles.push(silWav);
        execFileSync("ffmpeg", [
          "-y", "-loglevel", "error",
          "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
          "-t", pause.toFixed(3),
          "-ar", "44100", "-ac", "1", silWav,
        ]);
        concatEntries.push(silWav);
      }
    }
    const listFile = path.join(workDir, `${prefix}_stitch.txt`);
    tempFiles.push(listFile);
    await fs.writeFile(listFile, concatEntries.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"), "utf8");
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", listFile,
      "-c:a", "libmp3lame", "-b:a", "128k", outMp3Path,
    ]);
  } finally {
    await Promise.all(tempFiles.map((f) => fs.rm(f, { force: true }).catch(() => {})));
  }
}

/**
 * Single-process batched Parakeet-MLX alignment: loads parakeet-tdt-0.6b-v2 ONCE
 * and transcribes all wavPaths in a single Python process (~3x faster for multi-scene builds).
 */
export async function alignBatchWithParakeet(wavPaths, { audioDaemonUrl = "", audioDaemonToken = "" } = {}) {
  if (!wavPaths || wavPaths.length === 0) return {};
  const daemonUrl = String(audioDaemonUrl || process.env.IMPULSE_AUDIO_DAEMON_URL || "").trim().replace(/\/$/, "");
  const daemonToken = String(audioDaemonToken || process.env.IMPULSE_AUDIO_DAEMON_TOKEN || "").trim();
  if (daemonUrl) {
    try {
      const headers = { "Content-Type": "application/json" };
      if (daemonToken) headers["X-Impulse-Token"] = daemonToken;
      const res = await fetch(`${daemonUrl}/align-batch`, {
        method: "POST",
        headers,
        body: JSON.stringify({ wavPaths: wavPaths.map((p) => path.resolve(p)) }),
        signal: AbortSignal.timeout(120000),
      });
      if (res.ok) {
        const body = await res.json();
        if (body && body.ok && body.results && typeof body.results === "object") {
          const mapped = {};
          let allMatched = true;
          for (const orig of wavPaths) {
            const abs = path.resolve(orig);
            if (Array.isArray(body.results[abs])) mapped[orig] = body.results[abs];
            else if (Array.isArray(body.results[orig])) mapped[orig] = body.results[orig];
            else allMatched = false;
          }
          if (allMatched && Object.keys(mapped).length === wavPaths.length) return mapped;
          console.warn(`[Impulse:audio-daemon] /align-batch returned incomplete results (${Object.keys(mapped).length}/${wavPaths.length}); falling back.`);
        }
      } else {
        console.warn(`[Impulse:audio-daemon] /align-batch returned HTTP ${res.status}; falling back to cold Parakeet worker.`);
      }
    } catch (err) {
      console.warn(`[Impulse:audio-daemon] /align-batch fallback (${err?.message || err}); using cold Parakeet worker.`);
    }
  }
  const py = `
import json, sys, time, parakeet_mlx
t0 = time.perf_counter()
model = parakeet_mlx.from_pretrained("mlx-community/parakeet-tdt-0.6b-v2")
out = {}
for p in sys.argv[1:]:
    res = model.transcribe(p)
    words, cur = [], None
    for sent in (res.sentences or []):
        for tok in (sent.tokens or []):
            txt = tok.text
            if txt.startswith(" ") or cur is None:
                if cur: words.append(cur)
                cur = {"w": txt.strip(), "s": round(float(tok.start), 3), "e": round(float(tok.end), 3)}
            else:
                cur["w"] += txt
                cur["e"] = round(float(tok.end), 3)
    if cur: words.append(cur)
    out[p] = [w for w in words if w["w"]]
print("__PK_BATCH__")
print(json.dumps({"elapsedSec": round(time.perf_counter()-t0, 3), "results": out}))
`;
  return new Promise((resolve, reject) => {
    const child = spawn("uv", ["run", "--with", "parakeet-mlx", "python", "-c", py, ...wavPaths], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0 || !stdout.includes("__PK_BATCH__")) {
        return reject(new Error("Parakeet unavailable: " + stderr.slice(-240)));
      }
      try {
        const parsed = JSON.parse(stdout.slice(stdout.indexOf("__PK_BATCH__") + 12).trim());
        resolve(parsed.results || {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

let alignQueue = Promise.resolve();
function alignBatchSerialized(wavPaths, opts = {}) {
  const run = alignQueue.then(() => alignBatchWithParakeet(wavPaths, opts));
  alignQueue = run.catch(() => {});
  return run;
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

/**
 * Starts a persistent loopback-only (127.0.0.1) Python MLX worker that keeps Kokoro-82M
 * and Parakeet-TDT-0.6B resident in memory across builds (~2.5s Stage 2 vs ~18s cold).
 * Secured with a per-instance random bearer token (`X-Impulse-Token`), Host/Content-Type
 * validation, bounded request size, and audio-extension path confinement.
 */
export async function startLocalAudioDaemon({
  host = "127.0.0.1",
  port = 4891,
  model = "mlx-community/Kokoro-82M-bf16",
  idleSec = 900,
  preload = true,
  allowedRoots = null,
  token = "",
  keepAlive = false,
} = {}) {
  const hasUv = spawnSync("which", ["uv"], { encoding: "utf8" }).status === 0;
  if (!hasUv) throw new Error("startLocalAudioDaemon requires `uv` on Apple Silicon with mlx-audio & parakeet-mlx.");
  const safeHost = String(host || "127.0.0.1").trim() || "127.0.0.1";
  if (!LOOPBACK_HOSTS.has(safeHost)) {
    throw new Error(`startLocalAudioDaemon refuses non-loopback host "${safeHost}"; only 127.0.0.1, localhost, or ::1 are permitted.`);
  }
  const reqPort = Number.isFinite(Number(port)) ? Math.max(0, Math.floor(Number(port))) : 4891;
  const authToken = String(token || process.env.IMPULSE_AUDIO_DAEMON_TOKEN || "").trim() || crypto.randomBytes(32).toString("hex");
  const resolvedRoots = Array.isArray(allowedRoots) && allowedRoots.length > 0
    ? allowedRoots.map((r) => path.resolve(r))
    : [path.resolve(process.cwd()), path.resolve(os.tmpdir()), path.resolve(os.homedir(), ".cache", "impulse")];

  let baseUrl = `http://${safeHost}:${reqPort}`;
  // Reuse already-running authenticated Impulse daemon if healthy on an explicit port
  if (reqPort > 0 && (token || process.env.IMPULSE_AUDIO_DAEMON_TOKEN)) {
    try {
      const h = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(1200) });
      if (h.ok) {
        const info = await h.json().catch(() => null);
        if (info && info.ok && info.service === "impulse-audio-daemon") {
          return { url: baseUrl, token: authToken, reused: true, stop: async () => {} };
        }
      }
    } catch {}
  }

  const py = `
import hmac, json, os, queue, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import numpy as np, soundfile as sf

HOST = sys.argv[1]
PORT = int(sys.argv[2])
DEFAULT_TTS = sys.argv[3]
IDLE_SEC = float(sys.argv[4])
PRELOAD = sys.argv[5] == "1"
SECRET = os.environ.get("IMPULSE_DAEMON_SECRET", "")
ALLOWED_ROOTS = [os.path.realpath(r) for r in json.loads(os.environ.get("IMPULSE_DAEMON_ROOTS", "[]")) if r]
MAX_BODY = 4 * 1024 * 1024
ALLOWED_AUDIO_EXTS = (".wav", ".mp3", ".m4a", ".flac", ".ogg")

state = {"tts": {}, "pk": None, "last": time.time(), "busy": False, "shutting_down": False}
mlx_q = queue.Queue()

def is_safe_audio_path(p):
    if not isinstance(p, str) or not p.strip():
        return False
    rp = os.path.realpath(p)
    if not rp.lower().endswith(ALLOWED_AUDIO_EXTS):
        return False
    if not ALLOWED_ROOTS:
        return False
    for root in ALLOWED_ROOTS:
        if root == os.sep or rp == root or rp.startswith(root + os.sep):
            return True
    return False

def get_tts(model_id):
    target = DEFAULT_TTS if (not model_id or model_id == DEFAULT_TTS) else DEFAULT_TTS
    if target not in state["tts"]:
        from mlx_audio.tts.utils import load_model
        state["tts"][target] = load_model(target)
    return state["tts"][target]

def get_pk():
    if state["pk"] is None:
        import parakeet_mlx
        state["pk"] = parakeet_mlx.from_pretrained("mlx-community/parakeet-tdt-0.6b-v2")
    return state["pk"]

# Single dedicated MLX worker thread so Apple MLX CPU/GPU streams stay bound to ONE thread across all requests
def mlx_worker_loop():
    if PRELOAD:
        state["busy"] = True
        try:
            get_tts(DEFAULT_TTS)
        except Exception as e:
            sys.stderr.write(f"[audio-daemon] tts preload warn: {e}\\n")
        try:
            get_pk()
        except Exception as e:
            sys.stderr.write(f"[audio-daemon] parakeet preload warn: {e}\\n")
        state["busy"] = False
        state["last"] = time.time()
    while True:
        item = mlx_q.get()
        if item is None:
            mlx_q.task_done()
            break
        fn, ev, box = item
        state["busy"] = True
        try:
            box["res"] = fn()
        except Exception as e:
            box["err"] = e
        finally:
            state["busy"] = False
            state["last"] = time.time()
            ev.set()
            mlx_q.task_done()

def run_on_mlx(fn):
    ev = threading.Event()
    box = {}
    mlx_q.put((fn, ev, box))
    ev.wait()
    if "err" in box:
        raise box["err"]
    return box["res"]

class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return
    def _send(self, code, obj):
        raw = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
    def _valid_host(self):
        raw_h = (self.headers.get("Host") or "").strip().lower()
        if not raw_h:
            return True
        if raw_h.startswith("["):
            h = raw_h[1:].split("]", 1)[0]
        else:
            h = raw_h.split(":", 1)[0]
        return h in ("127.0.0.1", "localhost", "::1")
    def _valid_token(self):
        if not SECRET:
            return False
        got = (self.headers.get("X-Impulse-Token") or "").strip()
        return bool(got) and hmac.compare_digest(got, SECRET)
    def do_GET(self):
        if not self._valid_host():
            return self._send(403, {"ok": False, "error": "forbidden host"})
        state["last"] = time.time()
        if self.path == "/health":
            return self._send(200, {"ok": True, "service": "impulse-audio-daemon", "ttsLoaded": list(state["tts"].keys()), "parakeetLoaded": state["pk"] is not None})
        return self._send(404, {"ok": False})
    def do_POST(self):
        if not self._valid_host():
            return self._send(403, {"ok": False, "error": "forbidden host"})
        if not self._valid_token():
            return self._send(401, {"ok": False, "error": "unauthorized"})
        ctype = (self.headers.get("Content-Type") or "").lower()
        if self.path != "/shutdown" and "application/json" not in ctype:
            return self._send(415, {"ok": False, "error": "expected application/json"})
        state["last"] = time.time()
        try:
            raw_len = self.headers.get("Content-Length", "0") or "0"
            n = int(raw_len)
            if n < 0 or n > MAX_BODY:
                return self._send(413, {"ok": False, "error": "invalid content-length"})
            body = json.loads(self.rfile.read(n).decode("utf-8")) if n > 0 else {}
            if self.path == "/shutdown":
                state["shutting_down"] = True
                self._send(200, {"ok": True})
                def _graceful_stop():
                    mlx_q.put(None)
                    mlx_q.join()
                    httpd.shutdown()
                threading.Thread(target=_graceful_stop, daemon=True).start()
                return
            if self.path == "/tts-batch":
                jobs = body.get("jobs", [])
                if not isinstance(jobs, list) or len(jobs) > 64:
                    return self._send(400, {"ok": False, "error": "invalid jobs list"})
                for job in jobs:
                    if not is_safe_audio_path(job.get("wavPath", "")):
                        return self._send(403, {"ok": False, "error": "disallowed wavPath"})
                model_req = body.get("model") or DEFAULT_TTS
                def _do_tts():
                    t0 = time.perf_counter()
                    mdl = get_tts(model_req)
                    for job in jobs:
                        chunks, sr = [], 24000
                        for res in mdl.generate(text=str(job.get("text", "")), voice=str(job.get("voice", "af_heart")), speed=float(job.get("speed", 1.0))):
                            chunks.append(res.audio)
                            sr = getattr(res, "sample_rate", sr)
                        audio = np.concatenate([np.asarray(c, dtype=np.float32).reshape(-1) for c in chunks]) if chunks else np.zeros(int(sr * 0.1), dtype=np.float32)
                        if job.get("trimEdges") and len(audio) > int(sr * 0.12):
                            active = np.where(np.abs(audio) > 0.008)[0]
                            if len(active) > 0:
                                g = int(sr * 0.025)
                                audio = audio[max(0, int(active[0]) - g):min(len(audio), int(active[-1]) + g)]
                        sf.write(job["wavPath"], audio, sr)
                    return {"ok": True, "sec": round(time.perf_counter() - t0, 3)}
                return self._send(200, run_on_mlx(_do_tts))
            if self.path == "/align-batch":
                paths = body.get("wavPaths", [])
                if not isinstance(paths, list) or len(paths) > 64:
                    return self._send(400, {"ok": False, "error": "invalid wavPaths list"})
                for p in paths:
                    if not is_safe_audio_path(p):
                        return self._send(403, {"ok": False, "error": "disallowed wavPath"})
                def _do_align():
                    t0 = time.perf_counter()
                    pk = get_pk()
                    out = {}
                    for p in paths:
                        res = pk.transcribe(p)
                        words, cur = [], None
                        for sent in (res.sentences or []):
                            for tok in (sent.tokens or []):
                                txt = tok.text
                                if txt.startswith(" ") or cur is None:
                                    if cur: words.append(cur)
                                    cur = {"w": txt.strip(), "s": round(float(tok.start), 3), "e": round(float(tok.end), 3)}
                                else:
                                    cur["w"] += txt
                                    cur["e"] = round(float(tok.end), 3)
                        if cur: words.append(cur)
                        out[p] = [w for w in words if w["w"]]
                    return {"ok": True, "sec": round(time.perf_counter() - t0, 3), "results": out}
                return self._send(200, run_on_mlx(_do_align))
            return self._send(404, {"ok": False})
        except Exception as e:
            state["last"] = time.time()
            return self._send(500, {"ok": False, "error": str(e)})

httpd = ThreadingHTTPServer((HOST, PORT), Handler)
def watchdog():
    while not state["shutting_down"]:
        time.sleep(10)
        if IDLE_SEC > 0 and not state["busy"] and time.time() - state["last"] > IDLE_SEC:
            state["shutting_down"] = True
            mlx_q.put(None)
            httpd.shutdown()
            break

threading.Thread(target=mlx_worker_loop, daemon=True).start()
threading.Thread(target=watchdog, daemon=True).start()
print(f"__IMP_DAEMON_READY__:{httpd.server_port}", flush=True)
httpd.serve_forever()
`;

  const child = spawn(
    "uv",
    [...KOKORO_MLX_UV_ARGS, "--with", "parakeet-mlx", "python", "-c", py, safeHost, String(reqPort), model, String(idleSec), preload ? "1" : "0"],
    {
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        IMPULSE_DAEMON_SECRET: authToken,
        IMPULSE_DAEMON_ROOTS: JSON.stringify(resolvedRoots),
      },
    }
  );
  const killGroup = (sig) => {
    try { process.kill(-child.pid, sig); } catch {
      try { child.kill(sig); } catch {}
    }
  };
  let stderrTail = "";
  let stdoutTail = "";
  const appendCap = (buf, chunk) => {
    const next = buf + chunk;
    return next.length > 4096 ? next.slice(-4096) : next;
  };
  const onStderr = (d) => { stderrTail = appendCap(stderrTail, d.toString()); };
  child.stderr.on("data", onStderr);

  const boundPort = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      killGroup("SIGKILL");
      reject(new Error(`Audio daemon startup timed out (60s): ${stderrTail.slice(-240)}`));
    }, 60000);
    const onStdout = (d) => {
      stdoutTail = appendCap(stdoutTail, d.toString());
      const m = stdoutTail.match(/__IMP_DAEMON_READY__:(\d+)/);
      if (m) {
        clearTimeout(timer);
        child.stdout.off("data", onStdout);
        child.stdout.resume();
        resolve(Number(m[1]));
      }
    };
    child.stdout.on("data", onStdout);
    child.once("error", (err) => { clearTimeout(timer); reject(err); });
    child.once("close", (code) => {
      clearTimeout(timer);
      reject(new Error(`Audio daemon exited early (${code}): ${stderrTail.slice(-240)}`));
    });
  });
  baseUrl = `http://${safeHost}:${boundPort}`;

  const closed = new Promise((resolve) => {
    child.once("close", (code) => resolve(code ?? 0));
  });
  if (!keepAlive) {
    child.stdout.unref?.();
    child.stderr.unref?.();
    child.unref();
  }
  return {
    url: baseUrl,
    token: authToken,
    reused: false,
    pid: child.pid,
    closed,
    stop: async () => {
      try {
        await fetch(`${baseUrl}/shutdown`, {
          method: "POST",
          headers: { "X-Impulse-Token": authToken },
          signal: AbortSignal.timeout(2500),
        });
      } catch {}
      await Promise.race([closed, new Promise((r) => setTimeout(r, 1500))]);
      killGroup("SIGTERM");
    },
  };
}

async function normalizeAudioFiles(rawAudioPath, wav44k, wav16k, mp3Path, { pauseAfterSec = 0.55 } = {}) {
  const padDur = Math.max(0.16, Math.min(2.5, Number(pauseAfterSec) || 0.55)).toFixed(2);
  await execFileAsync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", rawAudioPath,
    "-af", `highpass=f=75,equalizer=f=2800:t=q:w=1.2:g=1.8,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=120,adelay=160|160,apad=pad_dur=${padDur}`,
    "-ar", "44100", "-ac", "2", wav44k,
  ]);
  const [, , probeRes] = await Promise.all([
    execFileAsync("ffmpeg", [
      "-y", "-loglevel", "error", "-i", wav44k,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "128k", mp3Path,
    ]),
    execFileAsync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav44k, "-ar", "16000", "-ac", "1", wav16k]),
    execFileAsync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav44k], { encoding: "utf8" }),
  ]);
  const durationSec = Number(String(probeRes.stdout || "").trim());
  const silProc = await execFileAsync("ffmpeg", ["-i", wav16k, "-af", "silencedetect=noise=-35dB:d=0.22", "-f", "null", "-"], {
    encoding: "utf8",
  }).catch((e) => ({ stderr: e?.stderr || "" }));
  const silences = parseFfmpegSilences(silProc.stderr || "");
  return { durationSec: Number(durationSec.toFixed(3)), silences };
}

function appendSilentTailPad(wav44k, mp3Path, extraPadSec) {
  const padStr = Math.max(0.05, Number(extraPadSec) || 0.4).toFixed(3);
  const paddedWav = wav44k.replace(/\.wav$/i, ".tailpad.wav");
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wav44k,
    "-af", `apad=pad_dur=${padStr}`,
    "-ar", "44100", "-ac", "2", paddedWav,
  ]);
  fsSync.renameSync(paddedWav, wav44k);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wav44k,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "128k", mp3Path,
  ]);
  const durationSec = Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav44k], {
      encoding: "utf8",
    }).trim()
  );
  return Number(durationSec.toFixed(3));
}

function trimAudioTailTo(wav44k, mp3Path, targetDurSec) {
  const clampedDur = Math.max(0.4, Number(targetDurSec)).toFixed(3);
  const fadeStart = Math.max(0, Number(targetDurSec) - 0.05).toFixed(3);
  const trimmedWav = wav44k.replace(/\.wav$/i, ".tailtrim.wav");
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wav44k,
    "-t", clampedDur,
    "-af", `afade=t=out:st=${fadeStart}:d=0.05`,
    "-ar", "44100", "-ac", "2", trimmedWav,
  ]);
  fsSync.renameSync(trimmedWav, wav44k);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wav44k,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "128k", mp3Path,
  ]);
  const durationSec = Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav44k], {
      encoding: "utf8",
    }).trim()
  );
  return Number(durationSec.toFixed(3));
}

/**
 * Parallel TTS (with single-process batched local Kokoro-MLX & split closing deceleration) +
 * SHA-256 disk cache + single batched Parakeet-MLX alignment across all scenes.
 */
export async function synthesizeAndAlignScenes({
  scenes,
  workDir,
  voice = "cedar",
  voiceStyle = "documentary",
  vibe = "editorial",
  themeId = null,
  aligner = "auto",
  ttsProvider = "openai",
  ttsModel = "",
  ttsBaseUrl = "",
  ttsFn = null,
  cacheDir = DEFAULT_CACHE_DIR,
  noCache = false,
  tailHoldSec = 1.1,
  endingArchetype = "auto",
  audioDaemonUrl = "",
  audioDaemonToken = "",
}) {
  const rawTail = tailHoldSec !== undefined && tailHoldSec !== null && Number.isFinite(Number(tailHoldSec))
    ? Number(tailHoldSec)
    : 1.1;
  const resolvedTailHoldSec = rawTail <= 0 ? 0 : Math.max(0.4, rawTail);
  const minTailHoldSec =
    resolvedTailHoldSec <= 0
      ? 0
      : resolvedTailHoldSec >= 1.0
        ? Math.max(0.85, resolvedTailHoldSec - 0.15)
        : Math.max(0.35, resolvedTailHoldSec - 0.10);
  const explicitEndingNorm = endingArchetype === false || endingArchetype === "none"
    ? null
    : normalizeEndingArchetype(endingArchetype);
  const activeEndingSpec = explicitEndingNorm === null
    ? null
    : explicitEndingNorm !== "auto"
      ? ENDING_ARCHETYPES[explicitEndingNorm]
      : (Array.isArray(scenes) && scenes.length > 1 ? ENDING_ARCHETYPES.systems_zoomout : null);

  const needsProviderValidation =
    typeof ttsFn !== "function" &&
    (!Array.isArray(scenes) || scenes.length === 0 || scenes.some((sc) => !sc?.audioFile));
  const validatedTtsProvider = needsProviderValidation
    ? validateTtsProvider(ttsProvider)
    : String(ttsProvider ?? "openai").trim().toLowerCase();
  const vSpec = IMPULSE_VIBES[normalizeVibe(vibe)];
  const resolvedThemeId = normalizeThemeId(themeId);
  const themeLexicon = resolvedThemeId ? getThemeSpec(resolvedThemeId).toneLock?.lexiconStyle : null;
  const effectiveVoiceStyle = voiceStyle && voiceStyle !== "documentary"
    ? voiceStyle
    : themeLexicon && VOICE_STYLE_INSTRUCTIONS[themeLexicon]
      ? themeLexicon
      : vSpec.id === "doomscroll"
        ? "doomscroll"
        : vSpec.id === "punchy"
          ? "punchy"
          : "documentary";
  await fs.mkdir(workDir, { recursive: true });
  if (!noCache && cacheDir) await fs.mkdir(cacheDir, { recursive: true });

  const resolvedKokoroRemoteBase = ttsBaseUrl || process.env.IMPULSE_KOKORO_URL || process.env.IMPULSE_TTS_BASE_URL || "";
  const useLocalKokoroBatch = validatedTtsProvider === "kokoro" && !resolvedKokoroRemoteBase && typeof ttsFn !== "function";

  // Step 1A: Plan per-scene paths, cache hits, and split closing deceleration takes
  const plans = await Promise.all(
    scenes.map(async (scene, idx) => {
      const isFinalScene = idx === scenes.length - 1;
      const sceneKey = scene.id || `s${idx + 1}`;
      const rawAudio = path.join(workDir, `${sceneKey}_raw.mp3`);
      const wav44k = path.join(workDir, `${sceneKey}_44k.wav`);
      const wav16k = path.join(workDir, `${sceneKey}_16k.wav`);
      const mp3Path = path.join(workDir, `${sceneKey}.mp3`);
      const closingSpec = isFinalScene && activeEndingSpec ? activeEndingSpec : null;
      const pauseAfterSec = scene.pauseAfterSec !== undefined
        ? Number(scene.pauseAfterSec)
        : (closingSpec ? closingSpec.tailHoldSec : (isFinalScene ? Math.min(0.95, Math.max(0.55, vSpec.defaultPauseSec)) : vSpec.defaultPauseSec));
      const sceneTailTargetSec = isFinalScene && resolvedTailHoldSec > 0
        ? (closingSpec ? closingSpec.tailHoldSec : Math.min(resolvedTailHoldSec, 0.95))
        : resolvedTailHoldSec;
      const effectivePadSec = isFinalScene && resolvedTailHoldSec > 0
        ? sceneTailTargetSec
        : Math.max(pauseAfterSec, sceneTailTargetSec);

      // Keep final-scene narration as ONE continuous natural-tempo take (speed=1.0).
      // Splitting mid-sentence or passing speed<1.0 causes neural TTS (e.g., Kokoro) to mechanically stretch syllables.
      const needsClosingSplit = Boolean(
        closingSpec &&
        (closingSpec.setupSpeed < 0.99 || closingSpec.buttonSpeed < 0.99 || closingSpec.pauseMidSec > 0)
      );
      const useClosingSplit = Boolean(
        needsClosingSplit &&
        !scene.audioFile &&
        typeof ttsFn !== "function" &&
        scene.narration &&
        String(scene.narration).trim().length > 0
      );
      const splitParts = useClosingSplit ? splitClosingNarration(scene.narration) : null;
      const closingSegments = [];
      if (splitParts && (splitParts.body || (splitParts.setup && splitParts.button))) {
        if (splitParts.body) {
          closingSegments.push({
            role: "body",
            text: splitParts.body,
            speed: 1.0,
            pauseAfterSec: closingSpec.breathSec,
            path: path.join(workDir, `${sceneKey}_part_body.mp3`),
          });
        }
        if (splitParts.setup) {
          closingSegments.push({
            role: "setup",
            text: splitParts.setup,
            speed: closingSpec.setupSpeed,
            pauseAfterSec: closingSpec.pauseMidSec,
            path: path.join(workDir, `${sceneKey}_part_setup.mp3`),
          });
        }
        if (splitParts.button) {
          closingSegments.push({
            role: "button",
            text: splitParts.button,
            speed: closingSpec.buttonSpeed,
            pauseAfterSec: 0,
            path: path.join(workDir, `${sceneKey}_part_button.mp3`),
          });
        }
      }

      const cacheKey =
        !noCache && !scene.audioFile && typeof ttsFn !== "function"
          ? computeAudioCacheKey({
              ttsProvider: validatedTtsProvider,
              voice,
              narration: scene.narration,
              aligner,
              voiceStyle: effectiveVoiceStyle,
              voiceTone: scene.voiceTone || "",
              pauseAfterSec,
              tailHoldSec: sceneTailTargetSec,
              vibe: vSpec.id,
              ttsModel,
              ttsBaseUrl,
              closingArchetype: closingSpec ? closingSpec.id : "",
            })
          : null;
      const cacheMetaPath = cacheKey && cacheDir ? path.join(cacheDir, `${cacheKey}.json`) : null;
      const cacheWavPath = cacheKey && cacheDir ? path.join(cacheDir, `${cacheKey}.wav`) : null;
      const cacheMp3Path = cacheKey && cacheDir ? path.join(cacheDir, `${cacheKey}.mp3`) : null;

      if (cacheMetaPath && fsSync.existsSync(cacheMetaPath) && fsSync.existsSync(cacheWavPath) && fsSync.existsSync(cacheMp3Path)) {
        try {
          const cached = JSON.parse(await fs.readFile(cacheMetaPath, "utf8"));
          await fs.copyFile(cacheWavPath, wav44k);
          await fs.copyFile(cacheMp3Path, mp3Path);
          return {
            idx, isFinalScene, closingSpec, sceneTailTargetSec, effectivePadSec,
            scene, sceneKey, rawAudio, wav44k, wav16k, mp3Path,
            closingSegments: [],
            durationSec: cached.durationSec,
            silences: cached.silences || [],
            words: cached.words || [],
            alignerUsed: `${cached.alignerUsed || "cached"}(cache)`,
            cacheHit: true,
            cacheMetaPath, cacheWavPath, cacheMp3Path,
          };
        } catch {}
      }

      return {
        idx, isFinalScene, closingSpec, sceneTailTargetSec, effectivePadSec,
        scene, sceneKey, rawAudio, wav44k, wav16k, mp3Path,
        closingSegments: closingSegments.length >= 2 ? closingSegments : [],
        durationSec: 0, silences: [], words: null,
        alignerUsed: "acoustic-proportional",
        cacheHit: false,
        cacheMetaPath, cacheWavPath, cacheMp3Path,
      };
    })
  );

  // Step 1B: Synthesize uncached audio — single-process batched Kokoro-MLX or parallel provider requests
  const uncachedPlans = plans.filter((p) => !p.cacheHit);
  if (useLocalKokoroBatch) {
    const batchJobs = [];
    for (const p of uncachedPlans) {
      if (p.scene.audioFile) {
        await fs.copyFile(path.resolve(p.scene.audioFile), p.rawAudio);
      } else if (p.closingSegments.length >= 2) {
        for (const seg of p.closingSegments) {
          batchJobs.push({ text: seg.text, voice, speed: seg.speed, outPath: seg.path, trimEdges: true });
        }
      } else {
        batchJobs.push({ text: p.scene.narration, voice, speed: 1.0, outPath: p.rawAudio, trimEdges: false });
      }
    }
    if (batchJobs.length > 0) {
      await ttsKokoroBatch(batchJobs, { model: ttsModel, audioDaemonUrl, audioDaemonToken });
    }
    for (const p of uncachedPlans) {
      if (p.closingSegments.length >= 2) {
        await stitchClosingSegments(p.closingSegments, p.rawAudio);
        await Promise.all(p.closingSegments.map((s) => fs.rm(s.path, { force: true }).catch(() => {})));
      }
    }
  } else {
    await Promise.all(
      uncachedPlans.map(async (p) => {
        if (p.closingSegments.length >= 2) {
          await Promise.all(
            p.closingSegments.map((seg) =>
              synthesizeRawAudio({
                scene: p.scene,
                text: seg.text,
                outPath: seg.path,
                voice,
                voiceStyle: effectiveVoiceStyle,
                ttsProvider: validatedTtsProvider,
                ttsModel,
                ttsBaseUrl,
                ttsFn,
                speed: seg.speed,
              })
            )
          );
          await stitchClosingSegments(p.closingSegments, p.rawAudio);
          await Promise.all(p.closingSegments.map((s) => fs.rm(s.path, { force: true }).catch(() => {})));
        } else {
          await synthesizeRawAudio({
            scene: p.scene,
            outPath: p.rawAudio,
            voice,
            voiceStyle: effectiveVoiceStyle,
            ttsProvider: validatedTtsProvider,
            ttsModel,
            ttsBaseUrl,
            ttsFn,
            isClosing: Boolean(p.closingSpec),
          });
        }
      })
    );
  }

  // Step 1C: Parallel normalize uncached audio files to 44.1k stereo WAV, 16k mono WAV, and 128k MP3
  const prepared = await Promise.all(
    plans.map(async (p) => {
      if (p.cacheHit) return p;
      const { durationSec, silences } = await normalizeAudioFiles(p.rawAudio, p.wav44k, p.wav16k, p.mp3Path, { pauseAfterSec: p.effectivePadSec });
      return { ...p, durationSec, silences };
    })
  );

  // Step 2: Single batched Parakeet-MLX alignment for all uncached scenes
  const needAlign = prepared.filter((p) => !p.cacheHit);
  let batchMap = {};
  let batchAlignerOk = false;
  if (aligner !== "proportional" && needAlign.length > 0) {
    try {
      batchMap = await alignBatchSerialized(needAlign.map((p) => p.wav16k), { audioDaemonUrl, audioDaemonToken });
      batchAlignerOk = true;
    } catch {
      batchMap = {};
    }
  }

  // Step 3: Enforce visual settle tail hold + build sentence-locked subtitles + populate cache
  const results = [];
  for (const p of prepared) {
    let words = p.words || [];
    let alignerUsed = p.alignerUsed;
    let durationSec = p.durationSec;
    const silences = Array.isArray(p.silences) ? p.silences.map((s) => ({ ...s })) : [];

    if (!p.cacheHit) {
      if (batchAlignerOk && Array.isArray(batchMap[p.wav16k])) {
        words = batchMap[p.wav16k];
        alignerUsed = "parakeet-mlx";
      } else {
        words = [];
        alignerUsed = "acoustic-proportional";
      }
    }

    // Visual settle tail hold guarantee: exact archetype cadence tail on final scene, full breathing tail between scenes
    const isFinalScene = p.isFinalScene;
    const sceneTailCap = isFinalScene && resolvedTailHoldSec > 0
      ? (p.closingSpec ? p.closingSpec.tailHoldSec : Math.min(resolvedTailHoldSec, 0.95))
      : resolvedTailHoldSec;
    const sceneMinTail = isFinalScene && minTailHoldSec > 0
      ? Math.max(0.42, sceneTailCap - 0.12)
      : minTailHoldSec;
    const lastWordEnd = words.length > 0 ? words[words.length - 1].e : null;
    if (sceneMinTail > 0 && lastWordEnd !== null) {
      const actualTail = durationSec - lastWordEnd;
      if (actualTail < sceneMinTail) {
        const extraPad = Number((sceneTailCap - Math.max(0, actualTail)).toFixed(3));
        if (extraPad > 0.04) {
          const prevDur = durationSec;
          durationSec = appendSilentTailPad(p.wav44k, p.mp3Path, extraPad);
          const tailSilStart = Number(Math.max(lastWordEnd + 0.04, prevDur - 0.02).toFixed(3));
          if (durationSec - tailSilStart >= 0.22) {
            silences.push({ s: tailSilStart, e: durationSec });
          }
        }
      } else if (isFinalScene && !p.scene.audioFile && alignerUsed === "parakeet-mlx" && actualTail > sceneTailCap + 0.18) {
        // Prevent excess dead-air silence (> target + 0.18s) on final TTS scene without cutting user audioFile or fallback alignment
        const targetDur = Number((lastWordEnd + sceneTailCap).toFixed(3));
        durationSec = trimAudioTailTo(p.wav44k, p.mp3Path, targetDur);
        for (let i = silences.length - 1; i >= 0; i--) {
          if (silences[i].s >= durationSec) silences.splice(i, 1);
          else if (silences[i].e > durationSec) silences[i].e = durationSec;
        }
      }
    }

    if (!p.cacheHit && p.cacheMetaPath) {
      try {
        await fs.copyFile(p.wav44k, p.cacheWavPath);
        await fs.copyFile(p.mp3Path, p.cacheMp3Path);
        await fs.writeFile(
          p.cacheMetaPath,
          JSON.stringify({ durationSec, silences, words, alignerUsed }, null, 2)
        );
      } catch {}
    }

    const localScene = [{ ...p.scene, i: 0, s: 0, e: durationSec }];
    const { chunks, sceneWordMaps } = buildSentenceLockedSubtitles(localScene, words, silences, {
      maxWords: vSpec.captionMaxWords,
      tailHoldSec: sceneTailCap,
    });
    const subAudit = auditSubtitlePauseGaps(chunks);

    results.push({
      sceneKey: p.sceneKey,
      mp3Path: p.mp3Path,
      wav44k: p.wav44k,
      durationSec,
      chunks,
      wordMap: sceneWordMaps[0] || {},
      pauseChecks: subAudit.pauseCount,
      pauseLeaks: subAudit.leakCount,
      alignerUsed,
      cacheHit: p.cacheHit,
      closingArchetype: p.closingSpec ? p.closingSpec.id : null,
      speechEndSec: lastWordEnd !== null ? Number(lastWordEnd.toFixed(3)) : Number(Math.max(0, durationSec - sceneTailCap).toFixed(3)),
    });
  }
  return results;
}

export async function synthesizeAndAlignScene(opts) {
  const [res] = await synthesizeAndAlignScenes({
    scenes: [{ ...opts.scene, id: opts.sceneKey || opts.scene?.id || "s1" }],
    workDir: opts.workDir,
    voice: opts.voice,
    voiceStyle: opts.voiceStyle,
    vibe: opts.vibe,
    themeId: opts.themeId,
    aligner: opts.aligner,
    ttsProvider: opts.ttsProvider,
    ttsModel: opts.ttsModel,
    ttsBaseUrl: opts.ttsBaseUrl,
    ttsFn: opts.ttsFn,
    cacheDir: opts.cacheDir,
    noCache: opts.noCache,
    tailHoldSec: opts.tailHoldSec,
    endingArchetype: opts.endingArchetype ?? "none",
  });
  return res;
}

export async function stitchMasterNarration(scenesAudio, outMp3) {
  const workDir = path.dirname(scenesAudio[0].wav44k);
  const concatTxt = path.join(workDir, "impulse_concat.txt");
  await fs.writeFile(concatTxt, scenesAudio.map((a) => `file '${a.wav44k.replace(/'/g, "'\\''")}'`).join("\n"));
  const fullWav = path.join(workDir, "impulse_full.wav");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxt, "-c", "copy", fullWav]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", fullWav, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "128k", outMp3]);
  return outMp3;
}
