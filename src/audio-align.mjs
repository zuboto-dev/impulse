/**
 * impulse/src/audio-align.mjs — Parallel Broadcast TTS, SHA-256 Disk Cache,
 * Single-Process Batched Parakeet Alignment & Unicode Silence-Clamped Subtitles (Apache-2.0)
 */
import crypto from "node:crypto";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";

import { VOICE_STYLE_INSTRUCTIONS, IMPULSE_VIBES, normalizeVibe } from "./story-craft.mjs";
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
}) {
  const normProvider = String(ttsProvider ?? "openai").trim().toLowerCase();
  const payload = { v: "1.1", ttsProvider, voice, aligner, narration: String(narration || "").trim() };
  if (
    voiceStyle ||
    voiceTone ||
    (pauseAfterSec !== null && pauseAfterSec !== undefined) ||
    (tailHoldSec !== null && tailHoldSec !== undefined) ||
    (vibe && vibe !== "editorial")
  ) {
    payload.v = "1.3";
    payload.voiceStyle = voiceStyle || "documentary";
    payload.voiceTone = voiceTone || "";
    payload.pauseAfterSec = pauseAfterSec !== null && pauseAfterSec !== undefined ? Number(Number(pauseAfterSec).toFixed(2)) : 0.55;
    if (tailHoldSec !== null && tailHoldSec !== undefined) {
      payload.tailHoldSec = Number(Number(tailHoldSec).toFixed(2));
    }
    if (vibe && vibe !== "editorial") payload.vibe = normalizeVibe(vibe);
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

async function ttsOpenAi(text, outPath, voice = "cedar", { voiceStyle = "documentary", voiceTone = "" } = {}) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required for OpenAI TTS (or pass --tts local / custom ttsFn)");
  const base = (process.env.IMPULSE_OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice,
      input: text,
      instructions: buildTtsInstructions(voiceStyle, voiceTone),
      response_format: "mp3",
    }),
  });
  if (!res.ok) throw new Error(`TTS HTTP ${res.status}: ${await res.text()}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
}

async function ttsOpenAiCompat(text, outPath, voice = "af_heart", { voiceStyle = "documentary", voiceTone = "", baseUrl, model } = {}) {
  const rawBase = (baseUrl || process.env.IMPULSE_TTS_BASE_URL || process.env.IMPULSE_KOKORO_URL || "http://127.0.0.1:8880/v1").replace(/\/$/, "");
  const base = /\/v1$/i.test(rawBase) ? rawBase : `${rawBase}/v1`;
  const headers = { "Content-Type": "application/json" };
  const apiKey = process.env.IMPULSE_TTS_API_KEY || process.env.IMPULSE_LOCAL_API_KEY || "";
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const body = {
    model: model || process.env.IMPULSE_TTS_MODEL || "kokoro",
    voice: voice === "cedar" ? "af_heart" : voice,
    input: text,
    response_format: "mp3",
  };
  if (voiceStyle || voiceTone) body.instructions = buildTtsInstructions(voiceStyle, voiceTone);
  const res = await fetch(`${base}/audio/speech`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`OpenAI-compat TTS (${base}) HTTP ${res.status}: ${await res.text()}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
}

async function ttsKokoro(text, outPath, voice = "af_heart", { voiceStyle = "documentary", voiceTone = "", baseUrl = "", model = "" } = {}) {
  const resolvedBase = baseUrl || process.env.IMPULSE_KOKORO_URL || process.env.IMPULSE_TTS_BASE_URL;
  if (resolvedBase) {
    return ttsOpenAiCompat(text, outPath, voice, {
      voiceStyle,
      voiceTone,
      baseUrl: resolvedBase,
      model: model || process.env.IMPULSE_TTS_MODEL || "kokoro",
    });
  }
  const hasUv = spawnSync("which", ["uv"], { encoding: "utf8" }).status === 0;
  if (!hasUv) {
    throw new Error("Kokoro TTS requires either IMPULSE_KOKORO_URL (OpenAI-compatible Kokoro server) or `uv` + Apple Silicon `mlx-audio`.");
  }
  const wavTmp = outPath.replace(/\.[^.]+$/, ".kokoro.wav");
  const kokoroVoice = voice === "cedar" ? "af_heart" : voice;
  const py = `
import sys, soundfile as sf
from mlx_audio.tts.utils import load_model
model = load_model("mlx-community/Kokoro-82M-bf16")
chunks = []
sr = 24000
for res in model.generate(text=sys.argv[1], voice=sys.argv[2], speed=1.0):
    chunks.append(res.audio)
    sr = getattr(res, "sample_rate", sr)
import numpy as np
audio = np.concatenate([np.asarray(c).reshape(-1) for c in chunks])
sf.write(sys.argv[3], audio, sr)
`;
  const run = spawnSync(
    "uv",
    [
      "run",
      "--with", "mlx-audio",
      "--with", "soundfile",
      "--with", "misaki[en]",
      "--with", "num2words",
      "--with", "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl",
      "python", "-c", py, text, kokoroVoice, wavTmp,
    ],
    {
      encoding: "utf8",
      timeout: 180000,
    }
  );
  if (run.status !== 0 || !fsSync.existsSync(wavTmp)) {
    throw new Error(`Kokoro MLX TTS failed: ${(run.stderr || "").slice(-260)}`);
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wavTmp, "-c:a", "libmp3lame", "-b:a", "128k", outPath]);
  await fs.rm(wavTmp, { force: true }).catch(() => {});
}

async function ttsLocalSystem(text, outPath, voice) {
  const hasSay = spawnSync("which", ["say"], { encoding: "utf8" }).status === 0;
  if (hasSay) {
    const aiff = outPath.replace(/\.[^.]+$/, ".aiff");
    const args = ["-r", "165", "-o", aiff];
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
    execFileSync("espeak-ng", ["-s", "150", "-w", wav, text]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "128k", outPath]);
    await fs.rm(wav, { force: true }).catch(() => {});
    return;
  }
  throw new Error("Local TTS requested but neither macOS `say` nor `espeak-ng` is installed.");
}

async function synthesizeRawAudio({ scene, outPath, voice, voiceStyle, ttsProvider, ttsModel = "", ttsBaseUrl = "", ttsFn }) {
  if (scene.audioFile) {
    await fs.copyFile(path.resolve(scene.audioFile), outPath);
    return;
  }
  if (typeof ttsFn === "function") {
    await ttsFn(scene.narration, outPath, { voice, voiceStyle, scene });
    return;
  }
  const p = validateTtsProvider(ttsProvider);
  if (p === "local" || p === "macos-say") {
    await ttsLocalSystem(scene.narration, outPath, voice);
    return;
  }
  if (p === "kokoro") {
    await ttsKokoro(scene.narration, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "", baseUrl: ttsBaseUrl, model: ttsModel });
    return;
  }
  if (p === "openai-compat" || p === "local-api") {
    await ttsOpenAiCompat(scene.narration, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "", baseUrl: ttsBaseUrl, model: ttsModel });
    return;
  }
  if (p === "openai") {
    await ttsOpenAi(scene.narration, outPath, voice, { voiceStyle, voiceTone: scene.voiceTone || "" });
    return;
  }
  throw new Error(`Unsupported TTS provider "${ttsProvider}". Supported providers: ${SUPPORTED_TTS_PROVIDERS.join(", ")}`);
}

/**
 * Single-process batched Parakeet-MLX alignment: loads parakeet-tdt-0.6b-v2 ONCE
 * and transcribes all wavPaths in a single Python process (~3x faster for multi-scene builds).
 */
export function alignBatchWithParakeet(wavPaths) {
  if (!wavPaths || wavPaths.length === 0) return Promise.resolve({});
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
function alignBatchSerialized(wavPaths) {
  const run = alignQueue.then(() => alignBatchWithParakeet(wavPaths));
  alignQueue = run.catch(() => {});
  return run;
}

function normalizeAudioFiles(rawAudioPath, wav44k, wav16k, mp3Path, { pauseAfterSec = 0.55 } = {}) {
  const padDur = Math.max(0.16, Math.min(2.5, Number(pauseAfterSec) || 0.55)).toFixed(2);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", rawAudioPath,
    "-af", `highpass=f=75,equalizer=f=2800:t=q:w=1.2:g=1.8,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=120,adelay=160|160,apad=pad_dur=${padDur}`,
    "-ar", "44100", "-ac", "2", wav44k,
  ]);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wav44k,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "128k", mp3Path,
  ]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav44k, "-ar", "16000", "-ac", "1", wav16k]);

  const durationSec = Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav44k], {
      encoding: "utf8",
    }).trim()
  );

  const silProc = spawnSync("ffmpeg", ["-i", wav16k, "-af", "silencedetect=noise=-35dB:d=0.22", "-f", "null", "-"], {
    encoding: "utf8",
  });
  const silences = parseFfmpegSilences(silProc.stderr);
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

/**
 * Parallel TTS + SHA-256 disk cache + single batched Parakeet-MLX alignment across all scenes.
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

  // Step 1: Parallel TTS & normalization (or instant cache restore)
  const prepared = await Promise.all(
    scenes.map(async (scene, idx) => {
      const sceneKey = scene.id || `s${idx + 1}`;
      const rawAudio = path.join(workDir, `${sceneKey}_raw.mp3`);
      const wav44k = path.join(workDir, `${sceneKey}_44k.wav`);
      const wav16k = path.join(workDir, `${sceneKey}_16k.wav`);
      const mp3Path = path.join(workDir, `${sceneKey}.mp3`);
      const pauseAfterSec = scene.pauseAfterSec !== undefined
        ? Number(scene.pauseAfterSec)
        : (idx === scenes.length - 1 ? Math.min(0.85, Math.max(0.55, vSpec.defaultPauseSec)) : vSpec.defaultPauseSec);
      const sceneTailTargetSec = idx === scenes.length - 1 && resolvedTailHoldSec > 0
        ? Math.min(resolvedTailHoldSec, 0.85)
        : resolvedTailHoldSec;
      const effectivePadSec = idx === scenes.length - 1 && resolvedTailHoldSec > 0
        ? Math.min(0.85, Math.max(pauseAfterSec, sceneTailTargetSec))
        : Math.max(pauseAfterSec, sceneTailTargetSec);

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
              tailHoldSec: resolvedTailHoldSec,
              vibe: vSpec.id,
              ttsModel,
              ttsBaseUrl,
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
            scene, sceneKey, wav44k, wav16k, mp3Path,
            durationSec: cached.durationSec,
            silences: cached.silences || [],
            words: cached.words || [],
            alignerUsed: `${cached.alignerUsed || "cached"}(cache)`,
            cacheHit: true,
            cacheMetaPath, cacheWavPath, cacheMp3Path,
          };
        } catch {}
      }

      await synthesizeRawAudio({ scene, outPath: rawAudio, voice, voiceStyle: effectiveVoiceStyle, ttsProvider: validatedTtsProvider, ttsModel, ttsBaseUrl, ttsFn });
      const { durationSec, silences } = normalizeAudioFiles(rawAudio, wav44k, wav16k, mp3Path, { pauseAfterSec: effectivePadSec });
      return {
        scene, sceneKey, wav44k, wav16k, mp3Path,
        durationSec, silences,
        words: null,
        alignerUsed: "acoustic-proportional",
        cacheHit: false,
        cacheMetaPath, cacheWavPath, cacheMp3Path,
      };
    })
  );

  // Step 2: Single batched Parakeet-MLX alignment for all uncached scenes
  const needAlign = prepared.filter((p) => !p.cacheHit);
  let batchMap = {};
  let batchAlignerOk = false;
  if (aligner !== "proportional" && needAlign.length > 0) {
    try {
      batchMap = await alignBatchSerialized(needAlign.map((p) => p.wav16k));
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

    // Visual settle tail hold guarantee: crisp 0.85s cap on final scene, full breathing tail between scenes
    const isFinalScene = p.idx === prepared.length - 1;
    const sceneTailCap = isFinalScene && resolvedTailHoldSec > 0 ? Math.min(resolvedTailHoldSec, 0.85) : resolvedTailHoldSec;
    const sceneMinTail = isFinalScene && minTailHoldSec > 0 ? Math.min(minTailHoldSec, 0.70) : minTailHoldSec;
    const lastWordEnd = words.length > 0 ? words[words.length - 1].e : null;
    if (sceneMinTail > 0 && lastWordEnd !== null && durationSec - lastWordEnd < sceneMinTail) {
      const extraPad = Number((sceneTailCap - Math.max(0, durationSec - lastWordEnd)).toFixed(3));
      if (extraPad > 0.04) {
        const prevDur = durationSec;
        durationSec = appendSilentTailPad(p.wav44k, p.mp3Path, extraPad);
        const tailSilStart = Number(Math.max(lastWordEnd + 0.04, prevDur - 0.02).toFixed(3));
        if (durationSec - tailSilStart >= 0.22) {
          silences.push({ s: tailSilStart, e: durationSec });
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
      tailHoldSec: resolvedTailHoldSec,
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
