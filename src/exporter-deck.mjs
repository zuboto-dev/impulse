/**
 * impulse/src/exporter-deck.mjs — Zero-Dependency Full HD 1080p Retina PowerPoint (.pptx) & Executive PDF (.pdf) Deck Exporter
 * (Impulse, Apache-2.0)
 *
 * Exports any Impulse build directory (containing `scenes.cache.json`, `manifest.json`, `assets/`,
 * and `thumbnail_16x9.jpg` / `.png`) into:
 *   1. Native widescreen 16:9 OOXML PowerPoint decks (`.pptx`) with full-bleed razor-sharp 1920x1080
 *      lossless PNG slides (captured at 960x540 CSS @ 2x Retina DPR for zero CSS scaling blur and crisp
 *      2x Canvas2D) and structured Presenter Speaker Notes (scene title, timestamps, spoken narration,
 *      verbatim metrics). Uses a pure-Node built-in IEEE CRC-32 + `node:zlib` ZIP writer (`buildMinimalZip`)
 *      with zero npm deps!
 *   2. Swiss-editorial Executive Brief PDFs (`.pdf`) via Headless Chrome CDP `Page.printToPDF` with
 *      embedded lossless 1920x1080 PNG data URIs, full-bleed 16:9 cover page, and framed 74% visual +
 *      26% archival notes & metrics footer pages.
 *
 * Supports two slide-granularity modes:
 *   - `mode: "scenes"` (default) — 1 peak visual payoff keyframe per scene (`t = dur * 0.88`)
 *   - `mode: "beats"`            — 1 keyframe per narrative beat (`beatStarts[b] + min(1.6, beatDur * 0.72)`)
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { deflateRawSync } from "node:zlib";
import { MOTION_KIT_BROWSER_SOURCE } from "./motion-kit.mjs";
import { detectChromeBinary, getChromeSandboxArgs } from "./chrome-gate.mjs";
import { getThemeSpec, normalizeThemeId } from "./themes.mjs";
import { resolveHeadTailConfig } from "./story-craft.mjs";

const DECK_IMPULSE_VERSION = (() => {
  try {
    const pkgPath = new URL("../package.json", import.meta.url);
    const pkg = JSON.parse(fsSync.readFileSync(pkgPath, "utf8"));
    return String(pkg?.version || "1.0.0").trim() || "1.0.0";
  } catch {
    return "1.0.0";
  }
})();

const OOXML_APP_VERSION = (() => {
  const [maj = "1", min = "0", pat = "0"] = DECK_IMPULSE_VERSION.split(".");
  const major = String(Math.max(0, Number.parseInt(maj, 10) || 0));
  const minor = String(Math.max(0, Number.parseInt(min, 10) || 0)).padStart(2, "0").slice(0, 2);
  const patch = String(Math.max(0, Number.parseInt(pat, 10) || 0)).padStart(2, "0").slice(0, 2);
  return `${major}.${minor}${patch}`;
})();

// ---------------------------------------------------------------------------
// 1. Minimal Zero-Dependency IEEE CRC-32 + OOXML-Compliant ZIP Writer
// ---------------------------------------------------------------------------

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(dateInput) {
  const d = dateInput instanceof Date && !Number.isNaN(dateInput.getTime()) ? dateInput : new Date();
  const year = Math.max(1980, Math.min(2107, d.getFullYear()));
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours = d.getHours();
  const minutes = d.getMinutes();
  const seconds = d.getSeconds();
  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | ((seconds >> 1) & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

const ALREADY_COMPRESSED_RE = /\.(?:jpe?g|png|webp|gif|mp3|mp4|m4a|zip|woff2)$/i;

/**
 * Build a standard PKWARE ZIP archive Buffer using Node.js built-ins only (`node:zlib` deflateRawSync + IEEE CRC-32).
 *
 * @param {Array<{ name: string, data: Buffer | Uint8Array | string, store?: boolean, mtime?: Date }>} entries
 * @returns {Buffer}
 */
export function buildMinimalZip(entries = []) {
  if (!Array.isArray(entries)) {
    throw new TypeError("buildMinimalZip expects an array of { name, data } entries");
  }

  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();

  for (const entry of entries) {
    if (!entry || typeof entry.name !== "string" || !entry.name.trim()) {
      throw new Error("buildMinimalZip entry missing valid `name`");
    }
    const cleanName = entry.name.replace(/\\/g, "/").replace(/^\/+/, "");
    const nameBuf = Buffer.from(cleanName, "utf8");
    const isAscii = nameBuf.length === cleanName.length && /^[\x00-\x7f]*$/.test(cleanName);
    const flags = isAscii ? 0 : 0x0800; // UTF-8 filename flag (bit 11) when non-ASCII

    let rawBuf;
    if (Buffer.isBuffer(entry.data)) {
      rawBuf = entry.data;
    } else if (entry.data instanceof Uint8Array) {
      rawBuf = Buffer.from(entry.data.buffer, entry.data.byteOffset, entry.data.byteLength);
    } else {
      rawBuf = Buffer.from(String(entry.data ?? ""), "utf8");
    }

    const crc = computeCrc32(rawBuf);
    const preferStore = Boolean(entry.store) || rawBuf.length === 0 || ALREADY_COMPRESSED_RE.test(cleanName);
    let method = 0;
    let payloadBuf = rawBuf;

    if (!preferStore) {
      const deflated = deflateRawSync(rawBuf, { level: 6 });
      if (deflated.length < rawBuf.length) {
        method = 8; // DEFLATE
        payloadBuf = deflated;
      }
    }

    const { dosTime, dosDate } = toDosDateTime(entry.mtime || now);

    // Local File Header (30 bytes + filename)
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4); // Version needed to extract (2.0)
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payloadBuf.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28); // Extra field length

    localParts.push(lfh, nameBuf, payloadBuf);

    // Central Directory File Header (46 bytes + filename)
    const cdfh = Buffer.alloc(46);
    cdfh.writeUInt32LE(0x02014b50, 0);
    cdfh.writeUInt16LE(20, 4); // Version made by (MS-DOS, 2.0)
    cdfh.writeUInt16LE(20, 6); // Version needed to extract (2.0)
    cdfh.writeUInt16LE(flags, 8);
    cdfh.writeUInt16LE(method, 10);
    cdfh.writeUInt16LE(dosTime, 12);
    cdfh.writeUInt16LE(dosDate, 14);
    cdfh.writeUInt32LE(crc, 16);
    cdfh.writeUInt32LE(payloadBuf.length, 20);
    cdfh.writeUInt32LE(rawBuf.length, 24);
    cdfh.writeUInt16LE(nameBuf.length, 28);
    cdfh.writeUInt16LE(0, 30); // Extra field length
    cdfh.writeUInt16LE(0, 32); // File comment length
    cdfh.writeUInt16LE(0, 34); // Disk number start
    cdfh.writeUInt16LE(0, 36); // Internal file attributes
    cdfh.writeUInt32LE(0, 38); // External file attributes
    cdfh.writeUInt32LE(offset, 42); // Relative offset of local header

    centralParts.push(cdfh, nameBuf);
    offset += lfh.length + nameBuf.length + payloadBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); // Disk number
  eocd.writeUInt16LE(0, 6); // Central dir start disk
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20); // Comment length

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

// ---------------------------------------------------------------------------
// 2. Formatting, XML & HTML Utilities
// ---------------------------------------------------------------------------

function stripXmlIllegalChars(str) {
  return String(str ?? "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "");
}

function xmlEsc(str) {
  return stripXmlIllegalChars(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function htmlEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--");
}

function fmtClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function fmtRange(startSec, endSec) {
  return `${fmtClock(startSec)}–${fmtClock(endSec)}`;
}

function clampProse(text, maxChars = 360) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = (lastSpace > maxChars * 0.65 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–—\s]+$/, "");
  return `${trimmed}…`;
}

function hexNoHash(color, fallback = "0F766E") {
  const m = String(color || "").trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? m[1].toUpperCase() : fallback;
}

function dedupeStrings(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr || []) {
    const s = String(item || "").trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Build Directory Metadata & Local File:// Asset Resolver
// ---------------------------------------------------------------------------

async function readJsonIfExists(filePath) {
  try {
    if (!fsSync.existsSync(filePath)) return null;
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function resolveBuildAssets(buildDir, { manifest, blueprint, topicSpec } = {}) {
  const assets = {};
  const assetsDir = path.join(buildDir, "assets");
  const localByStem = new Map();

  // 1. Highest priority: every real local file inside buildDir/assets/ -> file:// URL
  if (fsSync.existsSync(assetsDir)) {
    const entries = await fs.readdir(assetsDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile() || ent.name.startsWith(".")) continue;
      const absPath = path.join(assetsDir, ent.name);
      const fileUrl = pathToFileURL(absPath).href;
      const stem = path.parse(ent.name).name;
      localByStem.set(stem, fileUrl);
      localByStem.set(stem.toLowerCase(), fileUrl);
      assets[stem] = fileUrl;
      assets[ent.name] = fileUrl;
      assets[`./assets/${ent.name}`] = fileUrl;
      assets[`assets/${ent.name}`] = fileUrl;
    }
  }

  // Helper to resolve any additional asset key maps (from pharos_embed.json, blueprint, manifest, topicSpec)
  const mergeRawAssetMap = (rawMap) => {
    if (!rawMap || typeof rawMap !== "object") return;
    for (const [key, rawVal] of Object.entries(rawMap)) {
      if (!key) continue;
      // Prefer existing local file:// URL from buildDir/assets/ if matched by key or sanitized stem
      if (assets[key] && assets[key].startsWith("file://")) continue;
      const safeStem = key.replace(/[^a-z0-9_-]/gi, "_");
      if (localByStem.has(safeStem)) {
        assets[key] = localByStem.get(safeStem);
        continue;
      }
      if (localByStem.has(safeStem.toLowerCase())) {
        assets[key] = localByStem.get(safeStem.toLowerCase());
        continue;
      }

      const val = String(rawVal || "").trim();
      if (!val) continue;
      if (val.startsWith("file://") || val.startsWith("data:")) {
        assets[key] = val;
        continue;
      }

      // Check local file candidates (relative to buildDir, inside buildDir/assets, or absolute path)
      const baseName = path.basename(val);
      const baseStem = path.parse(baseName).name;
      if (localByStem.has(baseStem)) {
        assets[key] = localByStem.get(baseStem);
        continue;
      }
      const candidates = [
        path.isAbsolute(val) ? val : path.resolve(buildDir, val),
        path.join(assetsDir, baseName),
      ];
      for (const cand of candidates) {
        if (fsSync.existsSync(cand) && fsSync.statSync(cand).isFile()) {
          assets[key] = pathToFileURL(cand).href;
          break;
        }
      }
    }
  };

  // 2. Fallback maps from pharos_embed.json, blueprint, manifest, and topicSpec
  const embedJson = await readJsonIfExists(path.join(buildDir, "pharos_embed.json"));
  if (embedJson?.script && typeof embedJson.script === "string") {
    const m = embedJson.script.match(/const DATA = (\{[\s\S]*?\});\s*\n/);
    if (m) {
      try {
        const parsed = JSON.parse(m[1]);
        mergeRawAssetMap(parsed?.assets);
      } catch {
        // Ignore non-standard embed script layouts
      }
    }
  }
  mergeRawAssetMap(embedJson?.assets);
  mergeRawAssetMap(blueprint?.assets);
  mergeRawAssetMap(manifest?.assets);
  mergeRawAssetMap(topicSpec?.assets);

  return assets;
}

async function loadBuildContext(buildDir) {
  const absBuildDir = path.resolve(buildDir);
  const scenesCachePath = path.join(absBuildDir, "scenes.cache.json");
  if (!fsSync.existsSync(scenesCachePath)) {
    throw new Error(`scenes.cache.json not found in buildDir: ${absBuildDir}`);
  }

  const [scenesCache, manifest, blueprintFile, topicSpecFile] = await Promise.all([
    readJsonIfExists(scenesCachePath),
    readJsonIfExists(path.join(absBuildDir, "manifest.json")),
    readJsonIfExists(path.join(absBuildDir, "blueprint.json")),
    readJsonIfExists(path.join(absBuildDir, "topic.json"))
      .then((d) => d || readJsonIfExists(path.join(absBuildDir, "topicSpec.json")))
      .then((d) => d || readJsonIfExists(path.join(absBuildDir, "topic_spec.json"))),
  ]);

  if (!scenesCache) {
    throw new Error(`Failed to parse scenes.cache.json in buildDir: ${absBuildDir}`);
  }

  const blueprint = scenesCache.blueprint || blueprintFile || {};
  const scenesAudio = Array.isArray(scenesCache.scenesAudio) ? scenesCache.scenesAudio : [];
  const rawFinalScenes = Array.isArray(scenesCache)
    ? scenesCache
    : Array.isArray(scenesCache.finalScenes)
      ? scenesCache.finalScenes
      : [];

  if (rawFinalScenes.length === 0) {
    throw new Error(`No compiled scenes found in scenes.cache.json (${absBuildDir})`);
  }

  const assets = await resolveBuildAssets(absBuildDir, {
    manifest,
    blueprint,
    topicSpec: topicSpecFile,
  });

  const themeId =
    normalizeThemeId(
      manifest?.themeId ||
        blueprint?.chosenThemeId ||
        blueprint?.chosenTheme?.id ||
        topicSpecFile?.preferredThemeId
    ) || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const toneLock = manifest?.toneLock || blueprint?.chosenTheme?.toneLock || themeSpec?.toneLock || {};
  const visualIdentity = manifest?.visualIdentity || blueprint?.visualIdentity || {};

  let cursor = 0;
  const scenes = rawFinalScenes.map((sc, idx) => {
    const bpSc = (blueprint?.scenes || []).find((b) => b.id === sc.id) || blueprint?.scenes?.[idx] || {};
    const manSc = (manifest?.scenes || []).find((m) => m.id === sc.id) || manifest?.scenes?.[idx] || {};
    const aud = scenesAudio[idx] || {};
    const durationSec = Math.max(
      0.5,
      Number(sc.durationSec || aud.durationSec || manSc.durationSec || 12)
    );
    const beatStarts =
      Array.isArray(sc.beatStarts) && sc.beatStarts.length > 0
        ? sc.beatStarts.map((n) => Number(n) || 0)
        : Array.isArray(aud.beatStarts) && aud.beatStarts.length > 0
          ? aud.beatStarts.map((n) => Number(n) || 0)
          : [0.16, Number((durationSec * 0.35).toFixed(3)), Number((durationSec * 0.68).toFixed(3))];

    const startGlobalSec = cursor;
    cursor += durationSec;

    return {
      index: idx,
      id: sc.id || `s${idx + 1}`,
      fnName: sc.fnName || manSc.fnName,
      code: sc.code || sc.sceneCode || "",
      layout: sc.layout || bpSc.layout || manSc.layout || "chambers",
      shortLabel: sc.shortLabel || bpSc.shortLabel || manSc.shortLabel || `Scene ${idx + 1}`,
      narrativeRole: sc.narrativeRole || bpSc.narrativeRole || manSc.narrativeRole || "",
      narration: sc.narration || bpSc.narration || manSc.narration || "",
      mustShowExact: dedupeStrings(sc.mustShowExact || bpSc.mustShowExact || []),
      beats: Array.isArray(bpSc.beats) ? bpSc.beats : [],
      beatStarts,
      wordMap: sc.wordMap || aud.wordMap || {},
      chunks: Array.isArray(aud.chunks) ? aud.chunks : [],
      durationSec,
      startGlobalSec,
      endGlobalSec: cursor,
    };
  });

  const totalDurationSec = Number(manifest?.durationSec) || Number(cursor.toFixed(3));
  const title =
    manifest?.title ||
    topicSpecFile?.title ||
    blueprint?.title ||
    manifest?.thumbnailHook?.headline ||
    path.basename(absBuildDir).replace(/[_-]+/g, " ");

  const thumbCandidates = [
    path.join(absBuildDir, "thumbnail_16x9.png"),
    path.join(absBuildDir, "thumbnail_16x9.jpg"),
    manifest?.outputs?.thumbnail16x9Path || "",
  ].filter(Boolean);
  const thumbnail16x9Path =
    thumbCandidates.find((p) => fsSync.existsSync(p) && fsSync.statSync(p).isFile()) || null;

  const meta = {
    buildDir: absBuildDir,
    id: manifest?.id || topicSpecFile?.id || path.basename(absBuildDir),
    title: String(title).trim(),
    themeId,
    themeName: manifest?.theme || blueprint?.chosenTheme?.name || themeSpec?.name || themeId,
    vibe: manifest?.vibe || blueprint?.vibe || topicSpecFile?.vibe || "editorial",
    domain: topicSpecFile?.domain || manifest?.thumbnailHook?.kicker || "",
    durationSec: totalDurationSec,
    sceneCount: scenes.length,
    hookStrategy: manifest?.hookStrategy || blueprint?.hookStrategy || "",
    recurringMotif: manifest?.recurringMotif || blueprint?.recurringMotif || "",
    thumbnailHook: manifest?.thumbnailHook || null,
    thumbnail16x9Path,
    visualIdentity,
    toneLock,
    backdrop: themeSpec?.backdrop || (toneLock?.dark ? "#0b1120" : "#faf8f5"),
    accentPrimary: toneLock?.accentPrimary || visualIdentity?.accentSecondary || "#0f766e",
    accentSecondary: toneLock?.accentSecondary || visualIdentity?.accentPrimary || "#d97706",
    dark: Boolean(toneLock?.dark),
    slidesIncludeCover: resolveHeadTailConfig({
      slidesHead: manifest?.headTail?.slides?.head || blueprint?.headTail?.slides?.head || "auto",
      slidesTail: manifest?.headTail?.slides?.tail || blueprint?.headTail?.slides?.tail || "auto",
      vibe: manifest?.vibe || blueprint?.vibe || topicSpecFile?.vibe || "editorial",
      title: manifest?.title || blueprint?.title || "",
      domain: topicSpecFile?.domain || manifest?.thumbnailHook?.kicker || "",
      includeCover: manifest?.headTail?.slides?.includeCover,
    }).slides.includeCover,
  };

  const heroAssets = Array.isArray(scenesCache?.heroAssets) ? scenesCache.heroAssets : [];
  return { meta, scenes, assets, heroAssets };
}

function extractBeatSpokenText(scene, beatIdx) {
  const bStarts = scene.beatStarts || [];
  const bStart = Number(bStarts[beatIdx]) || 0;
  const isLast = beatIdx >= bStarts.length - 1;
  const bEnd = isLast ? scene.durationSec + 1 : Number(bStarts[beatIdx + 1]) || scene.durationSec;

  // Prefer exact spoken words from aligned audio chunks within [bStart, bEnd)
  if (Array.isArray(scene.chunks) && scene.chunks.length > 0) {
    const words = [];
    for (const ch of scene.chunks) {
      if (!Array.isArray(ch.words)) continue;
      for (const w of ch.words) {
        const wText = String(w[0] || "").trim();
        const wStart = Number(w[1]);
        if (!wText || !Number.isFinite(wStart)) continue;
        if (wStart >= bStart - 0.16 && wStart < (isLast ? bEnd : bEnd - 0.08)) {
          words.push(wText);
        }
      }
    }
    if (words.length >= 2) return words.join(" ").replace(/\s+/g, " ").trim();
  }

  // Fallback to blueprint beat sentences
  if (Array.isArray(scene.beats) && scene.beats.length > 0) {
    if (scene.beats.length === bStarts.length && scene.beats[beatIdx]?.sentence) {
      return String(scene.beats[beatIdx].sentence).trim();
    }
    const startI = Math.floor((beatIdx / Math.max(1, bStarts.length)) * scene.beats.length);
    const endI = Math.max(
      startI + 1,
      Math.floor(((beatIdx + 1) / Math.max(1, bStarts.length)) * scene.beats.length)
    );
    const joined = scene.beats
      .slice(startI, endI)
      .map((b) => b?.sentence || "")
      .filter(Boolean)
      .join(" ")
      .trim();
    if (joined) return joined;
  }

  return scene.narration || "";
}

function buildCoverSpeakerNotes(meta, scenes) {
  const lines = [
    meta.title,
    `Theme: ${meta.themeName} | Vibe: ${meta.vibe} | Total Duration: ${fmtClock(meta.durationSec)} (${meta.durationSec.toFixed(1)}s) | ${scenes.length} Scenes`,
  ];
  if (meta.thumbnailHook?.headline || meta.thumbnailHook?.subline) {
    const parts = [
      meta.thumbnailHook.kicker ? `[${meta.thumbnailHook.kicker}]` : "",
      meta.thumbnailHook.headline || "",
      meta.thumbnailHook.heroMetric ? `(${meta.thumbnailHook.heroMetric})` : "",
      meta.thumbnailHook.subline ? `— ${meta.thumbnailHook.subline}` : "",
    ].filter(Boolean);
    lines.push("", `Cover Hook: ${parts.join(" ")}`);
  }
  if (meta.hookStrategy) {
    lines.push("", "Executive Summary:", meta.hookStrategy);
  }
  lines.push("", "Deck Agenda:");
  for (const sc of scenes) {
    lines.push(
      `• ${sc.shortLabel} (${fmtRange(sc.startGlobalSec, sc.endGlobalSec)}, ${sc.durationSec.toFixed(1)}s)${sc.narrativeRole ? ` — ${sc.narrativeRole}` : ""}`
    );
  }
  return lines.join("\n");
}

function buildSceneSpeakerNotes({ scene, beatIndex = null, beatCount = null, beatText = "", startSec, endSec, captureLocalT }) {
  const headerTag = [
    scene.narrativeRole || "",
    scene.layout || "",
    beatIndex !== null ? `Beat ${beatIndex + 1}/${beatCount}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const lines = [
    `${scene.shortLabel}${headerTag ? ` [${headerTag}]` : ""}`,
    `Timestamp: ${fmtRange(startSec, endSec)} (Duration: ${(endSec - startSec).toFixed(1)}s | Keyframe: ${captureLocalT.toFixed(2)}s)`,
  ];

  if (beatIndex !== null && beatText && beatText !== scene.narration) {
    lines.push("", `Active Beat (${beatIndex + 1}/${beatCount}):`, beatText);
  }

  if (scene.narration) {
    lines.push("", "Spoken Narration:", scene.narration);
  }

  if (Array.isArray(scene.mustShowExact) && scene.mustShowExact.length > 0) {
    lines.push("", "Verified Metrics & Exact Labels:");
    for (const metric of scene.mustShowExact) {
      lines.push(`• ${metric}`);
    }
  }

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// 4. Shared Headless Chrome CDP Session (Single Browser, Single Tab)
// ---------------------------------------------------------------------------

async function withChromeSession(fn, { chromeBinary } = {}) {
  const chromeBin = chromeBinary || detectChromeBinary();
  if (!chromeBin) {
    throw new Error("Chrome/Chromium binary not found; set IMPULSE_CHROME_BIN or pass chromeBinary");
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-deck-"));
  const userDataDir = path.join(tmpDir, "chrome-profile");
  await fs.mkdir(userDataDir, { recursive: true });

  let chrome = null;
  let ws = null;
  let targetId = null;
  let sessionId = null;

  try {
    chrome = spawn(
      chromeBin,
      [
        "--headless=new",
        "--disable-gpu",
        "--mute-audio",
        ...getChromeSandboxArgs(),
        "--disable-dev-shm-usage",
        "--hide-scrollbars",
        "--remote-debugging-port=0",
        `--user-data-dir=${userDataDir}`,
        "--window-size=1920,1080",
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "pipe"] }
    );

    const browserWsUrl = await new Promise((resolve, reject) => {
      let stderr = "";
      const timer = setTimeout(
        () => reject(new Error(`Chrome CDP startup timeout: ${stderr.slice(-280)}`)),
        15000
      );
      chrome.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
        const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
      chrome.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      chrome.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (${code}): ${stderr.slice(-280)}`));
      });
    });

    ws = new WebSocket(browserWsUrl);
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });

    let msgId = 1;
    const pending = new Map();
    const sessionListeners = new Map();

    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { res, rej } = pending.get(m.id);
        pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
        return;
      }
      if (m.sessionId && sessionListeners.has(m.sessionId)) {
        sessionListeners.get(m.sessionId)(m);
      }
    };

    const sendBrowser = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      });

    const created = await sendBrowser("Target.createTarget", { url: "about:blank" });
    targetId = created.targetId;
    const attached = await sendBrowser("Target.attachToTarget", { targetId, flatten: true });
    sessionId = attached.sessionId;

    const sendTab = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, sessionId, method, params }));
      });

    let onLoadFired = null;
    sessionListeners.set(sessionId, (m) => {
      if (m.method === "Page.loadEventFired" && onLoadFired) {
        const cb = onLoadFired;
        onLoadFired = null;
        cb();
      }
    });

    await sendTab("Page.enable");
    await sendTab("Runtime.enable");

    async function navigateAndWait(fileOrUrl, timeoutMs = 6000) {
      const url = /^file:|^about:|^data:/i.test(fileOrUrl)
        ? fileOrUrl
        : pathToFileURL(fileOrUrl).href;
      const loadPromise = new Promise((resolve) => {
        onLoadFired = resolve;
      });
      await sendTab("Page.navigate", { url });
      await Promise.race([loadPromise, new Promise((r) => setTimeout(r, timeoutMs))]);
    }

    async function waitForImagesAndPaint(timeoutMs = 2500) {
      await sendTab("Runtime.evaluate", {
        expression: `(async () => {
          const imgs = [...document.querySelectorAll("img")];
          await Promise.all(imgs.map((im) => {
            if (im.complete && im.naturalWidth > 0) {
              return typeof im.decode === "function" ? im.decode().catch(() => {}) : null;
            }
            return new Promise((resolve) => {
              const t = setTimeout(resolve, ${timeoutMs});
              im.addEventListener("load", () => {
                clearTimeout(t);
                if (typeof im.decode === "function") im.decode().catch(() => {}).finally(resolve);
                else resolve();
              }, { once: true });
              im.addEventListener("error", () => { clearTimeout(t); resolve(); }, { once: true });
            });
          }));
          if (document.fonts && document.fonts.ready) {
            await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
          }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return {
            totalImages: imgs.length,
            brokenImages: imgs.filter((im) => !im.complete || im.naturalWidth === 0).length,
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      }).catch(() => ({ result: { value: { totalImages: 0, brokenImages: 0 } } }));
    }

    return await fn({ sendTab, navigateAndWait, waitForImagesAndPaint, tmpDir });
  } finally {
    if (ws && targetId) {
      try {
        ws.send(JSON.stringify({ id: 999999, method: "Target.closeTarget", params: { targetId } }));
      } catch {}
    }
    try {
      ws?.close();
    } catch {}
    if (chrome && chrome.exitCode === null) {
      const exited = new Promise((r) => chrome.once("exit", r));
      chrome.kill("SIGTERM");
      const done = await Promise.race([
        exited.then(() => true),
        new Promise((r) => setTimeout(() => r(false), 1800)),
      ]);
      if (!done && chrome.exitCode === null) {
        try {
          chrome.kill("SIGKILL");
        } catch {}
      }
    }
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// 5. Shared Keyframe Capturer (`captureDeckSlides`) — 100% CSP-Safe HTML/JS
// ---------------------------------------------------------------------------

function buildCaptureHarnessHtml({ scenes, assets, heroAssets = [], width, height, backdrop }) {
  const validHeroes = Array.isArray(heroAssets) ? heroAssets.filter((h) => h && h.id && h.fnName && h.code) : [];
  const heroDefsCode = validHeroes.map((h) => h.code).join("\n\n");
  const heroRegistryLiteral = `{ ${validHeroes.map((h) => `${JSON.stringify(h.id)}: ${h.fnName}`).join(", ")} }`;
  const sceneMeta = scenes.map((sc) => ({
    id: sc.id,
    durationSec: sc.durationSec,
    wordMap: sc.wordMap || {},
    beatStarts: sc.beatStarts || [0.16, sc.durationSec * 0.35, sc.durationSec * 0.68],
  }));
  const sceneCodeBlock = scenes.map((sc) => sc.code).join("\n\n");
  const fnNames = scenes.map((sc) => sc.fnName).join(", ");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: ${backdrop || "#faf8f5"};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  #stageShell {
    position: relative;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: ${backdrop || "#faf8f5"};
  }
  #stageRoot {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
</style>
</head>
<body>
<div id="stageShell"><div id="stageRoot"></div></div>
<svg id="nsSeed" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"></svg>
<script>
(function () {
  const SCENES = ${safeJsonForScript(sceneMeta)};
  const ASSETS = ${safeJsonForScript(assets || {})};
  const SVG_NS = document.getElementById("nsSeed").namespaceURI;
  ${MOTION_KIT_BROWSER_SOURCE}
  ${heroDefsCode}
  const HERO_REGISTRY = ${heroRegistryLiteral};
  const api = createImpulseApi(SVG_NS, ASSETS, null, HERO_REGISTRY);
  ${sceneCodeBlock}
  const MOUNTERS = [${fnNames}];
  const root = document.getElementById("stageRoot");
  let mountedIdx = -1;
  let ctrl = { update() {} };

  async function waitImgs(timeoutMs) {
    const imgs = [...root.querySelectorAll("img")];
    if (imgs.length === 0) return { totalImages: 0, brokenImages: 0 };
    await Promise.all(imgs.map((im) => {
      if (im.complete && im.naturalWidth > 0) {
        return typeof im.decode === "function" ? im.decode().catch(() => {}) : null;
      }
      return new Promise((resolve) => {
        const t = setTimeout(resolve, timeoutMs || 2500);
        im.addEventListener("load", () => {
          clearTimeout(t);
          if (typeof im.decode === "function") im.decode().catch(() => {}).finally(resolve);
          else resolve();
        }, { once: true });
        im.addEventListener("error", () => { clearTimeout(t); resolve(); }, { once: true });
      });
    }));
    const brokenImages = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;
    return { totalImages: imgs.length, brokenImages };
  }

  function scoreVisibleReadability() {
    let fullTextCount = 0;
    let partialTextCount = 0;
    let fullCharCount = 0;
    const seen = new Set();

    function effectiveOpacity(el) {
      let op = 1;
      let cur = el;
      while (cur && cur !== root && cur !== document.body) {
        const cs = getComputedStyle(cur);
        if (cs.display === "none" || cs.visibility === "hidden") return 0;
        op *= parseFloat(cs.opacity || "1");
        if (op <= 0.02) return 0;
        cur = cur.parentElement;
      }
      return op;
    }

    root.querySelectorAll("svg text").forEach((el) => {
      const txt = (el.textContent || "").trim();
      if (!txt) return;
      const op = effectiveOpacity(el);
      if (op >= 0.85) {
        fullTextCount++;
        fullCharCount += Math.min(40, txt.length);
      } else if (op > 0.04) {
        partialTextCount++;
      }
    });

    const htmlLayer = root.querySelector(".imp-html");
    if (htmlLayer && effectiveOpacity(htmlLayer) > 0.04) {
      const walker = document.createTreeWalker(htmlLayer, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const txt = (node.nodeValue || "").trim();
        if (!txt || !node.parentElement || node.parentElement.closest("svg")) continue;
        if (seen.has(node.parentElement)) continue;
        seen.add(node.parentElement);
        const op = effectiveOpacity(node.parentElement);
        if (op >= 0.85) {
          fullTextCount++;
          fullCharCount += Math.min(40, txt.length);
        } else if (op > 0.04) {
          partialTextCount++;
        }
      }
    }

    // Strongly reward fully settled text labels and penalize mid-transition ghost labels
    return fullTextCount * 14 + Math.min(300, fullCharCount * 0.25) - partialTextCount * 22;
  }

  window.__deckRender = async function (sceneIdx, localT, candidateTimes) {
    const sc = SCENES[sceneIdx];
    if (!sc) return { err: "Invalid sceneIdx " + sceneIdx, totalImages: 0, brokenImages: 0, chosenT: localT };
    let err = null;
    if (mountedIdx !== sceneIdx) {
      mountedIdx = sceneIdx;
      root.innerHTML = "";
      try {
        ctrl = MOUNTERS[sceneIdx](root, api) || { update() {} };
      } catch (e) {
        err = String(e && e.message ? e.message : e);
        ctrl = { update() {} };
      }
    }

    const candidates = Array.isArray(candidateTimes) && candidateTimes.length > 0
      ? candidateTimes
      : [localT];

    let chosenT = Math.max(0, Math.min(sc.durationSec, Number(candidates[0]) || 0));
    if (!err && candidates.length > 1) {
      let bestScore = -1e9;
      for (const rawT of candidates) {
        const t = Math.max(0, Math.min(sc.durationSec, Number(rawT) || 0));
        const Sprobe = makeImpulseTimingState(api, {
          localT: t,
          dur: sc.durationSec,
          clock: 1.0 + t,
          wordMap: sc.wordMap,
          beatStarts: sc.beatStarts,
          viewport: "desktop",
        });
        try { ctrl.update(Sprobe); } catch (_) {}
        const score = scoreVisibleReadability();
        if (score > bestScore + 1) {
          bestScore = score;
          chosenT = t;
        }
      }
    }

    const S = makeImpulseTimingState(api, {
      localT: chosenT,
      dur: sc.durationSec,
      clock: 1.0 + chosenT,
      wordMap: sc.wordMap,
      beatStarts: sc.beatStarts,
      viewport: "desktop",
    });
    try {
      ctrl.update(S);
    } catch (e) {
      err = String(e && e.message ? e.message : e);
    }
    const imgStatus = await waitImgs(2600);
    // Re-run stateless update once after images decode so any dependent layout/canvas is crisp
    if (!err && imgStatus.totalImages > 0) {
      try { ctrl.update(S); } catch (_) {}
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { err, totalImages: imgStatus.totalImages, brokenImages: imgStatus.brokenImages, chosenT };
  };
})();
</script>
</body>
</html>`;
}

function normalizeDeckImageFormat(raw = "png") {
  const fmt = String(raw || "png").toLowerCase().trim();
  if (fmt === "png") return "png";
  if (fmt === "jpg" || fmt === "jpeg") return "jpeg";
  throw new Error(`Unsupported deck imageFormat "${raw}" (expected: png, jpeg)`);
}

function detectImageMeta(buf, fallbackFormat = "png") {
  if (Buffer.isBuffer(buf) && buf.length >= 8) {
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { imageFormat: "png", imageExt: "png", mimeType: "image/png" };
    }
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { imageFormat: "jpeg", imageExt: "jpg", mimeType: "image/jpeg" };
    }
  }
  const fmt = normalizeDeckImageFormat(fallbackFormat);
  return fmt === "jpeg"
    ? { imageFormat: "jpeg", imageExt: "jpg", mimeType: "image/jpeg" }
    : { imageFormat: "png", imageExt: "png", mimeType: "image/png" };
}

function resolveDeckCaptureGeometry(targetW, targetH) {
  const logicalW = 960;
  const logicalH = 540;
  const scaleX = targetW / logicalW;
  const exactLogicalMatch =
    Math.round(logicalW * scaleX) === targetW &&
    Math.round(logicalH * scaleX) === targetH;

  // Native 1:1 logical viewport (960x540 @ dpr=2 -> 1920x1080, 960x540 @ dpr=1.3333 -> 1280x720):
  // ZERO CSS transform upscaling in createStage + crisp 2x Retina Canvas2D!
  if (exactLogicalMatch && scaleX > 1 && scaleX <= 2) {
    return { cssW: logicalW, cssH: logicalH, dpr: scaleX, clipScale: 1 };
  }
  if (exactLogicalMatch && scaleX === 1) {
    return { cssW: logicalW, cssH: logicalH, dpr: 2, clipScale: 0.5 };
  }
  // Arbitrary even target dimensions -> half CSS viewport @ dpr=2 -> exact targetW x targetH
  if (targetW % 2 === 0 && targetH % 2 === 0 && targetW >= 320 && targetH >= 180) {
    return { cssW: targetW / 2, cssH: targetH / 2, dpr: 2, clipScale: 1 };
  }
  return { cssW: targetW, cssH: targetH, dpr: 2, clipScale: 0.5 };
}

function buildFallbackCoverHtml({ meta, scenes, width, height }) {
  const bg = meta.dark ? "#0b1120" : "#faf8f5";
  const surface = meta.dark ? "#111827" : "#ffffff";
  const ink = meta.dark ? "#f8fafc" : "#141413";
  const mute = meta.dark ? "#94a3b8" : "#57534e";
  const rule = meta.dark ? "#1e293b" : "#d6d3cd";
  const accent = meta.accentPrimary || "#0f766e";
  const kicker = (meta.domain || meta.themeName || "IMPULSE DECK").toUpperCase();
  const summary = clampProse(meta.hookStrategy || scenes[0]?.narration || "", 210);
  const heroMetric = meta.thumbnailHook?.heroMetric || `${scenes.length} SCENES`;
  const sc = width / 1280;
  const px = (n) => `${(n * sc).toFixed(2)}px`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: ${width}px; height: ${height}px; overflow: hidden;
    background: ${bg}; color: ${ink};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .wrap {
    width: 100%; height: 100%; padding: ${px(64)} ${px(76)};
    display: flex; flex-direction: column; justify-content: space-between;
    border-top: ${px(8)} solid ${accent};
  }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .kicker {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: ${px(16)}; font-weight: 800; letter-spacing: 0.12em;
    color: ${accent};
  }
  .pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: ${px(14)}; font-weight: 700; padding: ${px(6)} ${px(14)};
    border: ${px(1.5)} solid ${rule}; background: ${surface}; color: ${mute};
  }
  .mid { max-width: ${px(980)}; }
  h1 {
    margin: 0 0 ${px(22)}; font-size: ${px(54)}; line-height: 1.08; font-weight: 900; letter-spacing: -0.025em;
  }
  .sub { margin: 0; font-size: ${px(22)}; line-height: 1.45; color: ${mute}; font-weight: 500; }
  .foot {
    display: flex; justify-content: space-between; align-items: flex-end;
    padding-top: ${px(24)}; border-top: ${px(1.5)} solid ${rule};
  }
  .metric {
    font-size: ${px(32)}; font-weight: 900; color: ${accent}; letter-spacing: -0.02em;
  }
  .agenda {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: ${px(14)}; color: ${mute}; text-align: right;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div class="kicker">${htmlEsc(kicker)}</div>
    <div class="pill">${htmlEsc(meta.themeName)} · ${fmtClock(meta.durationSec)}</div>
  </div>
  <div class="mid">
    <h1>${htmlEsc(meta.title)}</h1>
    <p class="sub">${htmlEsc(summary)}</p>
  </div>
  <div class="foot">
    <div class="metric">${htmlEsc(heroMetric)}</div>
    <div class="agenda">${scenes.length} Scenes · Impulse v${DECK_IMPULSE_VERSION} Deck</div>
  </div>
</div>
</body>
</html>`;
}

/**
 * Capture razor-sharp 16:9 keyframes (default: Full HD 1920x1080 lossless PNG at 960x540 CSS @ 2x Retina DPR)
 * and structured Presenter Speaker Notes for every slide in an Impulse build directory using ONE shared Headless Chrome tab.
 *
 * @param {object} opts
 * @param {string} opts.buildDir
 * @param {"scenes"|"beats"} [opts.mode="scenes"]
 * @param {number} [opts.width=1920]
 * @param {number} [opts.height=1080]
 * @param {"png"|"jpeg"} [opts.imageFormat="png"]
 * @param {boolean} [opts.includeCover=true]
 * @param {string} [opts.chromeBinary]
 */
export async function captureDeckSlides({
  buildDir,
  mode = "scenes",
  width = 1920,
  height = 1080,
  imageFormat = "png",
  includeCover = undefined,
  chromeBinary,
  _session = null,
} = {}) {
  if (!buildDir) throw new Error("captureDeckSlides requires `buildDir`");
  const t0 = performance.now();
  const normMode = String(mode || "scenes").toLowerCase() === "beats" ? "beats" : "scenes";
  const normImageFormat = normalizeDeckImageFormat(imageFormat);
  const w = Math.max(320, Math.round(Number(width) || 1920));
  const h = Math.max(180, Math.round(Number(height) || 1080));
  const geom = resolveDeckCaptureGeometry(w, h);
  const screenshotParams =
    normImageFormat === "jpeg"
      ? {
          format: "jpeg",
          quality: 96,
          fromSurface: true,
          clip: { x: 0, y: 0, width: geom.cssW, height: geom.cssH, scale: geom.clipScale },
        }
      : {
          format: "png",
          fromSurface: true,
          optimizeForSpeed: false,
          clip: { x: 0, y: 0, width: geom.cssW, height: geom.cssH, scale: geom.clipScale },
        };

  const { meta, scenes, assets, heroAssets } = await loadBuildContext(buildDir);
  const effectiveIncludeCover = typeof includeCover === "boolean" ? includeCover : Boolean(meta.slidesIncludeCover ?? true);

  const runCapture = async (session) => {
    const { sendTab, navigateAndWait, waitForImagesAndPaint, tmpDir } = session;
    const slides = [];

    // 1. Slide 0: Cover slide (uses existing thumbnail_16x9.png/.jpg when present; else renders clean Retina fallback cover)
    if (effectiveIncludeCover) {
      let coverBuf = null;
      let coverImgMeta = null;
      if (meta.thumbnail16x9Path) {
        coverBuf = await fs.readFile(meta.thumbnail16x9Path);
        const fallbackExt = /\.png$/i.test(meta.thumbnail16x9Path) ? "png" : "jpeg";
        coverImgMeta = detectImageMeta(coverBuf, fallbackExt);
      } else {
        const fallbackHtmlPath = path.join(tmpDir, "cover_fallback.html");
        await fs.writeFile(
          fallbackHtmlPath,
          buildFallbackCoverHtml({ meta, scenes, width: geom.cssW, height: geom.cssH }),
          "utf8"
        );
        await sendTab("Emulation.setDeviceMetricsOverride", {
          width: geom.cssW,
          height: geom.cssH,
          deviceScaleFactor: geom.dpr,
          mobile: false,
        });
        await navigateAndWait(fallbackHtmlPath);
        await waitForImagesAndPaint();
        const cap = await sendTab("Page.captureScreenshot", screenshotParams);
        coverBuf = Buffer.from(cap.data, "base64");
        coverImgMeta = detectImageMeta(coverBuf, normImageFormat);
      }

      const coverMetrics = dedupeStrings([
        meta.thumbnailHook?.heroMetric || "",
        ...scenes.flatMap((sc) => sc.mustShowExact.slice(0, 2)),
      ]).slice(0, 6);

      slides.push({
        index: 0,
        slideNumber: 1,
        isCover: true,
        sceneId: "cover",
        sceneIndex: -1,
        beatIndex: null,
        beatCount: null,
        title: meta.title,
        shortLabel: meta.title,
        narrativeRole: "Cover",
        layout: "cover",
        startSec: 0,
        endSec: meta.durationSec,
        durationSec: meta.durationSec,
        captureLocalT: 0,
        timestampLabel: `0:00–${fmtClock(meta.durationSec)}`,
        narration: meta.hookStrategy || meta.thumbnailHook?.subline || scenes[0]?.narration || "",
        beatText: "",
        mustShowExact: coverMetrics,
        notes: buildCoverSpeakerNotes(meta, scenes),
        imageBuffer: coverBuf,
        jpegBuffer: coverBuf,
        imageFormat: coverImgMeta.imageFormat,
        imageExt: coverImgMeta.imageExt,
        mimeType: coverImgMeta.mimeType,
        width: w,
        height: h,
        brokenImages: 0,
      });
    }

    // 2. Render all scene / beat keyframes via ONE shared Headless Chrome tab
    const harnessPath = path.join(tmpDir, "deck_capture_harness.html");
    await fs.writeFile(
      harnessPath,
      buildCaptureHarnessHtml({
        scenes,
        assets,
        heroAssets,
        width: geom.cssW,
        height: geom.cssH,
        backdrop: meta.backdrop,
      }),
      "utf8"
    );

    // Native Retina viewport (e.g. 960x540 @ deviceScaleFactor=2 -> exact 1920x1080 PNG):
    // zero blurry CSS scaling in createStage + crisp 2x Retina Canvas2D backing resolution!
    await sendTab("Emulation.setDeviceMetricsOverride", {
      width: geom.cssW,
      height: geom.cssH,
      deviceScaleFactor: geom.dpr,
      mobile: false,
    });
    await navigateAndWait(harnessPath);

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const shots = [];

      if (normMode === "beats") {
        const bStarts = sc.beatStarts;
        for (let b = 0; b < bStarts.length; b++) {
          const bStart = Number(bStarts[b]) || 0;
          const bEnd = b + 1 < bStarts.length ? Number(bStarts[b + 1]) : sc.durationSec;
          const beatDuration = Math.max(0.35, bEnd - bStart);
          const rawCaptureT = bStart + Math.min(1.6, beatDuration * 0.72);
          const captureLocalT = Number(
            Math.max(0, Math.min(Math.max(0, sc.durationSec - 0.08), rawCaptureT)).toFixed(3)
          );
          const settleT = Number(
            Math.max(captureLocalT, Math.min(Math.min(sc.durationSec - 0.08, bEnd - 0.1), captureLocalT + 0.35)).toFixed(3)
          );
          const candidateTimes = settleT > captureLocalT + 0.05 ? [captureLocalT, settleT] : [captureLocalT];
          const beatText = extractBeatSpokenText(sc, b);
          shots.push({
            beatIndex: b,
            beatCount: bStarts.length,
            beatText,
            captureLocalT,
            candidateTimes,
            startSec: sc.startGlobalSec + bStart,
            endSec: sc.startGlobalSec + Math.min(sc.durationSec, bEnd),
            durationSec: beatDuration,
          });
        }
      } else {
        const captureLocalT = Number((sc.durationSec * 0.88).toFixed(3));
        const candidateTimes = [
          captureLocalT,
          Number((sc.durationSec * 0.92).toFixed(3)),
          Number((sc.durationSec * 0.95).toFixed(3)),
        ];
        shots.push({
          beatIndex: null,
          beatCount: null,
          beatText: "",
          captureLocalT,
          candidateTimes,
          startSec: sc.startGlobalSec,
          endSec: sc.endGlobalSec,
          durationSec: sc.durationSec,
        });
      }

      for (const shot of shots) {
        const evalRes = await sendTab("Runtime.evaluate", {
          expression: `window.__deckRender(${i}, ${shot.captureLocalT}, ${JSON.stringify(shot.candidateTimes)})`,
          awaitPromise: true,
          returnByValue: true,
        });
        const renderInfo = evalRes?.result?.value || {};
        if (renderInfo.err) {
          throw new Error(`Scene ${sc.id} render error at t=${shot.captureLocalT}s: ${renderInfo.err}`);
        }
        const settledLocalT = Number.isFinite(Number(renderInfo.chosenT))
          ? Number(Number(renderInfo.chosenT).toFixed(3))
          : shot.captureLocalT;

        const cap = await sendTab("Page.captureScreenshot", screenshotParams);
        const imageBuffer = Buffer.from(cap.data, "base64");
        const imgMeta = detectImageMeta(imageBuffer, normImageFormat);

        const slideIdx = slides.length;
        const slideTitle =
          shot.beatIndex !== null
            ? `${sc.shortLabel} · Beat ${shot.beatIndex + 1}/${shot.beatCount}`
            : sc.shortLabel;

        slides.push({
          index: slideIdx,
          slideNumber: slideIdx + 1,
          isCover: false,
          sceneId: sc.id,
          sceneIndex: i,
          beatIndex: shot.beatIndex,
          beatCount: shot.beatCount,
          title: slideTitle,
          shortLabel: sc.shortLabel,
          narrativeRole: sc.narrativeRole,
          layout: sc.layout,
          startSec: shot.startSec,
          endSec: shot.endSec,
          durationSec: shot.durationSec,
          captureLocalT: settledLocalT,
          timestampLabel: fmtRange(shot.startSec, shot.endSec),
          narration: sc.narration,
          beatText: shot.beatText,
          mustShowExact: sc.mustShowExact,
          notes: buildSceneSpeakerNotes({
            scene: sc,
            beatIndex: shot.beatIndex,
            beatCount: shot.beatCount,
            beatText: shot.beatText,
            startSec: shot.startSec,
            endSec: shot.endSec,
            captureLocalT: settledLocalT,
          }),
          imageBuffer,
          jpegBuffer: imageBuffer,
          imageFormat: imgMeta.imageFormat,
          imageExt: imgMeta.imageExt,
          mimeType: imgMeta.mimeType,
          width: w,
          height: h,
          brokenImages: Number(renderInfo.brokenImages) || 0,
        });
      }
    }

    return slides;
  };

  const slides = _session
    ? await runCapture(_session)
    : await withChromeSession(runCapture, { chromeBinary });

  return {
    meta,
    slides,
    mode: normMode,
    width: w,
    height: h,
    imageFormat: normImageFormat,
    captureSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
  };
}

// ---------------------------------------------------------------------------
// 6. OOXML Widescreen 16:9 PowerPoint (.pptx) Generator
// ---------------------------------------------------------------------------

const SLIDE_CX = 9144000; // 10.000 in (Widescreen 16:9)
const SLIDE_CY = 5143500; //  5.625 in
const NOTES_CX = 6858000; //  7.500 in (Letter portrait notes page)
const NOTES_CY = 9144000; // 10.000 in

function buildContentTypesXml(slideCount, includeNotes) {
  const overrides = [
    `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>`,
    `<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>`,
    `<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>`,
    `<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>`,
    `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>`,
    `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>`,
    `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>`,
  ];

  if (includeNotes) {
    overrides.push(
      `<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml"/>`
    );
  }

  for (let n = 1; n <= slideCount; n++) {
    overrides.push(
      `<Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    );
    if (includeNotes) {
      overrides.push(
        `<Override PartName="/ppt/notesSlides/notesSlide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`
      );
    }
  }

  overrides.push(
    `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`,
    `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
  );

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  ${overrides.join("\n  ")}
</Types>`;
}

function buildRootRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;
}

function buildCorePropsXml(meta) {
  const isoNow = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const subject = [meta.themeName, meta.domain].filter(Boolean).join(" · ");
  const desc = meta.hookStrategy || `Impulse v${DECK_IMPULSE_VERSION} presentation deck (${meta.sceneCount} scenes, ${fmtClock(meta.durationSec)})`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${xmlEsc(meta.title)}</dc:title>
  <dc:subject>${xmlEsc(subject)}</dc:subject>
  <dc:creator>Impulse v${DECK_IMPULSE_VERSION}</dc:creator>
  <dc:description>${xmlEsc(desc)}</dc:description>
  <cp:lastModifiedBy>Impulse v${DECK_IMPULSE_VERSION}</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${isoNow}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${isoNow}</dcterms:modified>
</cp:coreProperties>`;
}

function buildAppPropsXml(meta, slideCount, includeNotes) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Impulse v${DECK_IMPULSE_VERSION} Deck Exporter</Application>
  <PresentationFormat>Widescreen</PresentationFormat>
  <Slides>${slideCount}</Slides>
  <Notes>${includeNotes ? slideCount : 0}</Notes>
  <HiddenSlides>0</HiddenSlides>
  <MMClips>0</MMClips>
  <ScaleCrop>false</ScaleCrop>
  <Company>${xmlEsc(meta.themeName || "Impulse")}</Company>
  <LinksUpToDate>false</LinksUpToDate>
  <SharedDoc>false</SharedDoc>
  <HyperlinksChanged>false</HyperlinksChanged>
  <AppVersion>${OOXML_APP_VERSION}</AppVersion>
</Properties>`;
}

function buildPresentationXml(slideCount, includeNotes) {
  const slideStartRid = includeNotes ? 7 : 6;
  const sldIds = [];
  for (let i = 0; i < slideCount; i++) {
    sldIds.push(`<p:sldId id="${256 + i}" r:id="rId${slideStartRid + i}"/>`);
  }
  const notesMasterBlock = includeNotes
    ? `\n  <p:notesMasterIdLst>\n    <p:notesMasterId r:id="rId6"/>\n  </p:notesMasterIdLst>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>${notesMasterBlock}
  <p:sldIdLst>
    ${sldIds.join("\n    ")}
  </p:sldIdLst>
  <p:sldSz cx="${SLIDE_CX}" cy="${SLIDE_CY}"/>
  <p:notesSz cx="${NOTES_CX}" cy="${NOTES_CY}"/>
  <p:defaultTextStyle>
    <a:defPPr>
      <a:defRPr lang="en-US"/>
    </a:defPPr>
  </p:defaultTextStyle>
</p:presentation>`;
}

function buildPresentationRelsXml(slideCount, includeNotes) {
  const rels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/>`,
    `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/>`,
    `<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/>`,
    `<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>`,
  ];
  let nextRid = 6;
  if (includeNotes) {
    rels.push(
      `<Relationship Id="rId${nextRid++}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="notesMasters/notesMaster1.xml"/>`
    );
  }
  for (let n = 1; n <= slideCount; n++) {
    rels.push(
      `<Relationship Id="rId${nextRid++}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"/>`
    );
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join("\n  ")}
</Relationships>`;
}

function buildPresPropsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentationPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>`;
}

function buildViewPropsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:viewPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:normalViewPr>
    <p:restoredLeft sz="15620"/>
    <p:restoredTop sz="80000"/>
  </p:normalViewPr>
  <p:slideViewPr>
    <p:cSldViewPr>
      <p:cViewPr varScale="1">
        <p:scale>
          <a:sx n="100" d="100"/>
          <a:sy n="100" d="100"/>
        </p:scale>
        <p:origin x="0" y="0"/>
      </p:cViewPr>
      <p:guideLst/>
    </p:cSldViewPr>
  </p:slideViewPr>
  <p:notesTextViewPr>
    <p:cViewPr>
      <p:scale>
        <a:sx n="100" d="100"/>
        <a:sy n="100" d="100"/>
      </p:scale>
      <p:origin x="0" y="0"/>
    </p:cViewPr>
  </p:notesTextViewPr>
</p:viewPr>`;
}

function buildTableStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`;
}

function buildThemeXml(meta) {
  const accent1 = hexNoHash(meta?.accentPrimary, "0F766E");
  const accent2 = hexNoHash(meta?.accentSecondary, "D97706");
  const accent3 = hexNoHash(meta?.toneLock?.alertColor, "E11D48");
  const accent4 = hexNoHash(meta?.toneLock?.winColor, "10B981");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Impulse Theme">
  <a:themeElements>
    <a:clrScheme name="Impulse">
      <a:dk1><a:srgbClr val="141413"/></a:dk1>
      <a:lt1><a:srgbClr val="FAF8F5"/></a:lt1>
      <a:dk2><a:srgbClr val="1E293B"/></a:dk2>
      <a:lt2><a:srgbClr val="EFECE6"/></a:lt2>
      <a:accent1><a:srgbClr val="${accent1}"/></a:accent1>
      <a:accent2><a:srgbClr val="${accent2}"/></a:accent2>
      <a:accent3><a:srgbClr val="${accent3}"/></a:accent3>
      <a:accent4><a:srgbClr val="${accent4}"/></a:accent4>
      <a:accent5><a:srgbClr val="2563EB"/></a:accent5>
      <a:accent6><a:srgbClr val="64748B"/></a:accent6>
      <a:hlink><a:srgbClr val="0F766E"/></a:hlink>
      <a:folHlink><a:srgbClr val="64748B"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Impulse Sans">
      <a:majorFont>
        <a:latin typeface="Helvetica Neue"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Helvetica Neue"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Impulse Format">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="28575"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
  <a:objectDefaults/>
  <a:extraClrSchemeLst/>
</a:theme>`;
}

function buildSlideMasterXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgRef idx="1001">
        <a:schemeClr val="bg1"/>
      </p:bgRef>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
  <p:txStyles>
    <p:titleStyle>
      <a:lvl1pPr algn="l"><a:defRPr sz="3600" b="1"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr>
    </p:titleStyle>
    <p:bodyStyle>
      <a:lvl1pPr algn="l"><a:defRPr sz="1600"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr>
    </p:bodyStyle>
    <p:otherStyle>
      <a:lvl1pPr algn="l"><a:defRPr sz="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr>
    </p:otherStyle>
  </p:txStyles>
</p:sldMaster>`;
}

function buildSlideMasterRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;
}

function buildSlideLayoutXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sldLayout>`;
}

function buildSlideLayoutRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;
}

function buildNotesMasterXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notesMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgRef idx="1001">
        <a:schemeClr val="bg1"/>
      </p:bgRef>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Slide Image Placeholder 1"/>
          <p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="sldImg"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="685800" y="685800"/>
            <a:ext cx="5486400" cy="3086100"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Notes Placeholder 2"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="685800" y="4114800"/>
            <a:ext cx="5486400" cy="4343400"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          <a:p><a:endParaRPr lang="en-US"/></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:notesStyle>
    <a:lvl1pPr algn="l"><a:defRPr sz="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr>
  </p:notesStyle>
</p:notesMaster>`;
}

function buildNotesMasterRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;
}

function buildSlideXml(slide, slideNum, totalSlides) {
  const altDesc = `${slide.title}${slide.timestampLabel ? ` (${slide.timestampLabel})` : ""}`;

  // Optional clean, editable native PowerPoint footer badge tucked inside the guaranteed-clear
  // bottom-right subtitle safe zone (y > 462 in 540p space) on non-cover content slides.
  const footerShape = slide.isCover
    ? ""
    : `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Slide Footer ${slideNum}"/>
          <p:cNvSpPr txBox="1"/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="6150000" y="4855000"/>
            <a:ext cx="2830000" cy="220000"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="141413"><a:alpha val="78000"/></a:srgbClr>
          </a:solidFill>
        </p:spPr>
        <p:txBody>
          <a:bodyPr lIns="72000" tIns="24000" rIns="72000" bIns="24000" anchor="ctr" wrap="none"/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="r"/>
            <a:r>
              <a:rPr lang="en-US" sz="850" b="1" dirty="0">
                <a:solidFill><a:srgbClr val="F8FAFC"/></a:solidFill>
                <a:latin typeface="Helvetica Neue"/>
              </a:rPr>
              <a:t>${xmlEsc(`${slide.title}  ·  ${slideNum} / ${totalSlides}`)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      <p:pic>
        <p:nvPicPr>
          <p:cNvPr id="2" name="Slide Visual ${slideNum}" descr="${xmlEsc(altDesc)}"/>
          <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
          <p:nvPr/>
        </p:nvPicPr>
        <p:blipFill>
          <a:blip r:embed="rId2"/>
          <a:stretch><a:fillRect/></a:stretch>
        </p:blipFill>
        <p:spPr>
          <a:xfrm>
            <a:off x="0" y="0"/>
            <a:ext cx="${SLIDE_CX}" cy="${SLIDE_CY}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
      </p:pic>${footerShape}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sld>`;
}

function buildSlideRelsXml(slideNum, includeNotes, imageExt = "png") {
  const rels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide${slideNum}.${imageExt}"/>`,
  ];
  if (includeNotes) {
    rels.push(
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${slideNum}.xml"/>`
    );
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join("\n  ")}
</Relationships>`;
}

function buildNotesParagraphsXml(notesText) {
  const rawLines = stripXmlIllegalChars(notesText || "").split(/\r?\n/);
  if (rawLines.length === 0) {
    return `<a:p><a:endParaRPr lang="en-US" dirty="0"/></a:p>`;
  }
  return rawLines
    .map((line) => {
      if (!line.trim()) {
        return `<a:p><a:endParaRPr lang="en-US" sz="1100" dirty="0"/></a:p>`;
      }
      return `<a:p><a:r><a:rPr lang="en-US" sz="1100" dirty="0"/><a:t>${xmlEsc(line)}</a:t></a:r><a:endParaRPr lang="en-US" sz="1100" dirty="0"/></a:p>`;
    })
    .join("\n          ");
}

function buildNotesSlideXml(slide, slideNum) {
  const paragraphs = buildNotesParagraphsXml(slide.notes);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Slide Image Placeholder 1"/>
          <p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="sldImg"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="685800" y="685800"/>
            <a:ext cx="5486400" cy="3086100"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Notes Placeholder 2"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="685800" y="4114800"/>
            <a:ext cx="5486400" cy="4343400"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          ${paragraphs}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:notes>`;
}

function buildNotesSlideRelsXml(slideNum) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="../notesMasters/notesMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide${slideNum}.xml"/>
</Relationships>`;
}

/**
 * Export an Impulse build directory into a valid widescreen 16:9 OOXML PowerPoint (`.pptx`) deck
 * with full-bleed Full HD 1920x1080 lossless PNG slides and Presenter Speaker Notes.
 *
 * @param {object} opts
 * @param {string} opts.buildDir
 * @param {string} [opts.outPath] - Defaults to `<buildDir>/exports/deck.pptx` when omitted.
 * @param {"scenes"|"beats"} [opts.mode="scenes"]
 * @param {boolean} [opts.includeNotes=true]
 * @param {boolean} [opts.includeCover=true]
 * @param {number} [opts.width=1920]
 * @param {number} [opts.height=1080]
 * @param {"png"|"jpeg"} [opts.imageFormat="png"]
 * @param {string} [opts.chromeBinary]
 */
export async function exportImpulsePptx({
  buildDir,
  outPath,
  mode = "scenes",
  includeNotes = true,
  includeCover = undefined,
  width = 1920,
  height = 1080,
  imageFormat = "png",
  chromeBinary,
} = {}) {
  if (!buildDir) throw new Error("exportImpulsePptx requires `buildDir`");
  const t0 = performance.now();

  const absBuildDir = path.resolve(buildDir);
  const resolvedOut = path.resolve(outPath || path.join(absBuildDir, "exports", "deck.pptx"));
  const { meta, slides, mode: normMode, width: capW, height: capH, imageFormat: normFmt } = await captureDeckSlides({
    buildDir,
    mode,
    width,
    height,
    imageFormat,
    includeCover,
    chromeBinary,
  });

  const slideCount = slides.length;
  const wantNotes = Boolean(includeNotes);

  const zipEntries = [
    { name: "[Content_Types].xml", data: buildContentTypesXml(slideCount, wantNotes) },
    { name: "_rels/.rels", data: buildRootRelsXml() },
    { name: "docProps/core.xml", data: buildCorePropsXml(meta) },
    { name: "docProps/app.xml", data: buildAppPropsXml(meta, slideCount, wantNotes) },
    { name: "ppt/presentation.xml", data: buildPresentationXml(slideCount, wantNotes) },
    { name: "ppt/_rels/presentation.xml.rels", data: buildPresentationRelsXml(slideCount, wantNotes) },
    { name: "ppt/presProps.xml", data: buildPresPropsXml() },
    { name: "ppt/viewProps.xml", data: buildViewPropsXml() },
    { name: "ppt/tableStyles.xml", data: buildTableStylesXml() },
    { name: "ppt/theme/theme1.xml", data: buildThemeXml(meta) },
    { name: "ppt/slideMasters/slideMaster1.xml", data: buildSlideMasterXml() },
    { name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", data: buildSlideMasterRelsXml() },
    { name: "ppt/slideLayouts/slideLayout1.xml", data: buildSlideLayoutXml() },
    { name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", data: buildSlideLayoutRelsXml() },
  ];

  if (wantNotes) {
    zipEntries.push(
      { name: "ppt/notesMasters/notesMaster1.xml", data: buildNotesMasterXml() },
      { name: "ppt/notesMasters/_rels/notesMaster1.xml.rels", data: buildNotesMasterRelsXml() }
    );
  }

  for (let i = 0; i < slideCount; i++) {
    const n = i + 1;
    const slide = slides[i];
    const ext = slide.imageExt || (slide.imageFormat === "jpeg" ? "jpg" : "png");
    const imgBuf = slide.imageBuffer || slide.jpegBuffer;
    zipEntries.push(
      { name: `ppt/media/slide${n}.${ext}`, data: imgBuf, store: true },
      { name: `ppt/slides/slide${n}.xml`, data: buildSlideXml(slide, n, slideCount) },
      { name: `ppt/slides/_rels/slide${n}.xml.rels`, data: buildSlideRelsXml(n, wantNotes, ext) }
    );
    if (wantNotes) {
      zipEntries.push(
        { name: `ppt/notesSlides/notesSlide${n}.xml`, data: buildNotesSlideXml(slide, n) },
        { name: `ppt/notesSlides/_rels/notesSlide${n}.xml.rels`, data: buildNotesSlideRelsXml(n) }
      );
    }
  }

  const pptxBuffer = buildMinimalZip(zipEntries);
  await fs.mkdir(path.dirname(resolvedOut), { recursive: true });
  await fs.writeFile(resolvedOut, pptxBuffer);

  return {
    ok: true,
    format: "pptx",
    outPath: resolvedOut,
    slideCount,
    width: capW,
    height: capH,
    imageFormat: normFmt,
    mode: normMode,
    includeNotes: wantNotes,
    bytes: pptxBuffer.length,
    renderSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
  };
}

// ---------------------------------------------------------------------------
// 7. Swiss-Editorial Executive Brief PDF Exporter (`exportImpulsePdf`)
// ---------------------------------------------------------------------------

function buildPdfPrintHtml({ meta, slides, slideSources, slideFileNames, includeNotes, layout = "deck" }) {
  const accent = meta.accentPrimary && meta.accentPrimary !== "#facc15" && meta.accentPrimary !== "#FFE600"
    ? meta.accentPrimary
    : "#0f766e";
  const totalPages = slides.length;
  const pageLayout = String(layout || "deck").toLowerCase();

  const pagesHtml = slides
    .map((slide, idx) => {
      const imgSrc = Array.isArray(slideSources) && slideSources[idx]
        ? slideSources[idx]
        : `./${slideFileNames[idx]}`;
      const pageNum = idx + 1;

      // Page 1 (Cover) OR full-bleed mode (includeNotes === false)
      if (slide.isCover || !includeNotes) {
        return `
<section class="page page-fullbleed">
  <img class="fullbleed-img" src="${htmlEsc(imgSrc)}" alt="${htmlEsc(slide.title)}" />
</section>`;
      }

      const eyebrowParts = [
        `SLIDE ${String(pageNum).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`,
        slide.narrativeRole ? slide.narrativeRole.toUpperCase() : "",
        slide.beatIndex !== null ? `BEAT ${slide.beatIndex + 1}/${slide.beatCount}` : "",
        slide.timestampLabel || "",
      ].filter(Boolean);

      const spokenSource =
        slide.beatIndex !== null && slide.beatText
          ? slide.beatText
          : slide.narration;
      const excerpt = clampProse(spokenSource, 500);
      const chips = (slide.mustShowExact || []).slice(0, 9);
      const chipsHtml =
        chips.length > 0
          ? chips.map((m) => `<span class="chip">${htmlEsc(m)}</span>`).join("")
          : `<span class="chip chip-muted">${htmlEsc(slide.layout || "visual")} · ${slide.durationSec.toFixed(1)}s</span>`;

      return `
<section class="page page-deck layout-${htmlEsc(pageLayout)}">
  <div class="visual-band">
    <div class="rail-meta rail-left">${htmlEsc(clampProse(meta.title, 54))}</div>
    <div class="stage-frame">
      <img class="stage-img" src="${htmlEsc(imgSrc)}" alt="${htmlEsc(slide.title)}" />
    </div>
    <div class="rail-meta rail-right">${htmlEsc(meta.themeName)} · ${htmlEsc(slide.layout || "16:9")}</div>
  </div>
  <footer class="notes-band">
    <div class="notes-left">
      <div class="eyebrow">${htmlEsc(eyebrowParts.join("  ·  "))}</div>
      <h2 class="slide-title">${htmlEsc(slide.title)}</h2>
      <p class="narration">${htmlEsc(excerpt)}</p>
    </div>
    <div class="notes-right">
      <div class="metrics-heading">VERIFIED METRICS &amp; EXACT LABELS</div>
      <div class="chips">${chipsHtml}</div>
    </div>
  </footer>
</section>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${htmlEsc(meta.title)}</title>
<style>
  @page {
    size: 13.3333in 7.5in;
    margin: 0;
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 13.3333in;
    background: #faf8f5;
    color: #141413;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 13.3333in;
    height: 7.5in;
    position: relative;
    overflow: hidden;
    break-after: page;
    page-break-after: always;
    background: #faf8f5;
  }
  .page:last-child {
    break-after: auto;
    page-break-after: auto;
  }
  .page-fullbleed {
    background: #0f172a;
  }
  .fullbleed-img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .page-deck {
    display: flex;
    flex-direction: column;
  }
  .visual-band {
    height: 74%;
    width: 100%;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px 44px;
    background: #f1ede4;
  }
  .rail-meta {
    position: absolute;
    top: 10px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #78716c;
    max-width: 150px;
    line-height: 1.35;
  }
  .rail-left {
    left: 16px;
    text-align: left;
  }
  .rail-right {
    right: 16px;
    text-align: right;
  }
  .stage-frame {
    height: 100%;
    aspect-ratio: 16 / 9;
    max-width: 100%;
    background: #141413;
    border: 1px solid #d6d0c4;
    box-shadow: 0 4px 18px rgba(20, 20, 19, 0.10);
    overflow: hidden;
  }
  .stage-img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .notes-band {
    height: 26%;
    width: 100%;
    background: #faf8f5;
    border-top: 2px solid #1c1917;
    padding: 14px 36px 12px;
    display: grid;
    grid-template-columns: 1.48fr 1fr;
    gap: 28px;
    align-items: start;
    overflow: hidden;
  }
  .notes-left {
    min-width: 0;
    overflow: hidden;
  }
  .eyebrow {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.09em;
    color: ${accent};
    margin-bottom: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .slide-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 800;
    line-height: 1.18;
    letter-spacing: -0.015em;
    color: #141413;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .narration {
    margin: 0;
    font-size: 11px;
    line-height: 1.44;
    color: #292524;
    font-weight: 400;
    display: -webkit-box;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .notes-right {
    min-width: 0;
    border-left: 1px solid #d6d0c4;
    padding-left: 20px;
    height: 100%;
    overflow: hidden;
  }
  .metrics-heading {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.1em;
    color: #57534e;
    margin-bottom: 8px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px 6px;
    align-content: flex-start;
  }
  .chip {
    display: inline-block;
    padding: 3px 8px;
    font-size: 9.8px;
    font-weight: 700;
    line-height: 1.25;
    color: #141413;
    background: #ffffff;
    border: 1px solid #d6d0c4;
    border-left: 3px solid ${accent};
    border-radius: 2px;
    font-variant-numeric: tabular-nums;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chip-muted {
    color: #57534e;
    border-left-color: #94a3b8;
  }
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}

/**
 * Export an Impulse build directory into a Swiss-editorial Executive Brief PDF (`.pdf`)
 * with embedded lossless 1920x1080 PNG data URIs via Headless Chrome CDP `Page.printToPDF`.
 *
 * @param {object} opts
 * @param {string} opts.buildDir
 * @param {string} [opts.outPath] - Defaults to `<buildDir>/exports/deck.pdf` when omitted.
 * @param {"scenes"|"beats"} [opts.mode="scenes"]
 * @param {boolean} [opts.includeNotes=true]
 * @param {boolean} [opts.includeCover=true]
 * @param {string} [opts.layout="deck"]
 * @param {number} [opts.width=1920]
 * @param {number} [opts.height=1080]
 * @param {"png"|"jpeg"} [opts.imageFormat="png"]
 * @param {string} [opts.chromeBinary]
 */
export async function exportImpulsePdf({
  buildDir,
  outPath,
  mode = "scenes",
  includeNotes = true,
  includeCover = undefined,
  layout = "deck",
  width = 1920,
  height = 1080,
  imageFormat = "png",
  chromeBinary,
} = {}) {
  if (!buildDir) throw new Error("exportImpulsePdf requires `buildDir`");
  const t0 = performance.now();

  const absBuildDir = path.resolve(buildDir);
  const resolvedOut = path.resolve(outPath || path.join(absBuildDir, "exports", "deck.pdf"));
  const wantNotes = Boolean(includeNotes);

  const result = await withChromeSession(async (session) => {
    const { sendTab, navigateAndWait, waitForImagesAndPaint, tmpDir } = session;

    // 1. Capture all slide keyframes using the same shared Chrome session
    const captured = await captureDeckSlides({
      buildDir,
      mode,
      width,
      height,
      imageFormat,
      includeCover,
      chromeBinary,
      _session: session,
    });

    // 2. Embed lossless PNG (and cover JPEG if thumbnail_16x9.jpg) directly as CSP-safe data URIs
    const slideSources = captured.slides.map((slide) => {
      const buf = slide.imageBuffer || slide.jpegBuffer;
      const mime = slide.mimeType || (slide.imageFormat === "jpeg" ? "image/jpeg" : "image/png");
      return `data:${mime};base64,${buf.toString("base64")}`;
    });

    const printHtml = buildPdfPrintHtml({
      meta: captured.meta,
      slides: captured.slides,
      slideSources,
      includeNotes: wantNotes,
      layout,
    });
    const printHtmlPath = path.join(tmpDir, "deck_print.html");
    await fs.writeFile(printHtmlPath, printHtml, "utf8");

    // 3. Print at 1920x1080 landscape Retina scale via CDP Page.printToPDF
    await sendTab("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await navigateAndWait(printHtmlPath);
    await waitForImagesAndPaint();

    const pdfRes = await sendTab("Page.printToPDF", {
      landscape: false,
      printBackground: true,
      preferCSSPageSize: true,
      paperWidth: 13.3333,
      paperHeight: 7.5,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      scale: 1,
    });

    const pdfBuffer = Buffer.from(pdfRes.data, "base64");
    return {
      pdfBuffer,
      pageCount: captured.slides.length,
      mode: captured.mode,
      width: captured.width,
      height: captured.height,
      imageFormat: captured.imageFormat,
    };
  }, { chromeBinary });

  await fs.mkdir(path.dirname(resolvedOut), { recursive: true });
  await fs.writeFile(resolvedOut, result.pdfBuffer);

  return {
    ok: true,
    format: "pdf",
    outPath: resolvedOut,
    pageCount: result.pageCount,
    width: result.width,
    height: result.height,
    imageFormat: result.imageFormat,
    mode: result.mode,
    includeNotes: wantNotes,
    bytes: result.pdfBuffer.length,
    renderSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
  };
}
