#!/usr/bin/env node
/**
 * scripts/build-showcase-site.mjs — Static Zero-Dependency Interactive Showcase Site Builder (Apache-2.0)
 *
 * Generates the complete static GitHub Pages showcase in `site/` from real verified builds in `dist/`
 * plus live engine metadata (`IMPULSE_THEMES`, `IMPULSE_SYMBOLS`, `IMPULSE_LAYOUTS`):
 *   - `site/.nojekyll`
 *   - `site/index.html` (self-contained HTML, <150 KB, zero external network requests/CDNs/fonts, light + dark)
 *   - `site/icon.svg` (standalone XML SVG app icon)
 *   - `site/demos/<slug>/slides.html` (60fps Interactive Browser Slide Deck via `exportImpulseSlides`, deduplicated relative assets)
 *   - `site/demos/<slug>/player.html` (freshly recompiled Narrated Responsive Video Player with clean relative paths)
 *   - `site/demos/<slug>/narration.mp3` (crisp mono 64 kbps transcoded narration)
 *   - `site/demos/<slug>/thumb_16x9.jpg` & `thumb_tab.jpg` (160x90 tab preview)
 *   - `site/demos/<slug>/assets/` (real photographs and alpha cutouts when present)
 */
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

import { exportImpulseSlides } from "../src/exporter-slides.mjs";
import { compilePharosEmbedBundle, compileStandalonePlayerHtml } from "../src/player-compiler.mjs";
import { IMPULSE_THEMES, assertReferenceFree, getThemeSpec, normalizeThemeId } from "../src/themes.mjs";
import { IMPULSE_SYMBOLS, SYMBOL_DOMAINS } from "../src/symbols.mjs";
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS } from "../src/motion-kit.mjs";
import { buildDocsHtml } from "./build-docs-page.mjs";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT_DIR, "site");

const SHOWCASE_DEMOS = [
  {
    slug: "quantum_interference",
    sourceRel: "dist/v11_showcase/quantum_interference",
    domainLabel: "Quantum Computing",
    shortTab: "Quantum",
    shortSub: "Wave Interference",
    tagline: "Why a qubit isn't 'both 0 and 1'",
    summary: "How quantum phase interference cancels wrong answers while amplifying the right one in ~785 steps.",
    mediaNote: "Optical light table + Canvas2D wave sim",
  },
  {
    slug: "history_year_without_summer",
    sourceRel: "dist/v11_showcase/history_year_without_summer",
    domainLabel: "World History",
    shortTab: "History",
    shortSub: "1816 Volcano",
    tagline: "One volcano sparked Frankenstein and the bicycle",
    summary: "How Mount Tambora froze summer in 1816, trapped Mary Shelley indoors, and pushed Karl Drais to invent the bicycle.",
    mediaNote: "Editorial collage + cause-and-effect map",
  },
  {
    slug: "art_great_wave_secret",
    sourceRel: "dist/v11_showcase/art_great_wave_secret",
    domainLabel: "Art History",
    shortTab: "Great Wave",
    shortSub: "Hokusai · 1831",
    tagline: "The hidden chemistry inside Hokusai's Great Wave",
    summary: "How smuggled Berlin Prussian Blue, fractal arcs, and 30 hidden fishermen made an 1831 woodblock print iconic.",
    mediaNote: "Archival field manual + Edo trade route",
  },
  {
    slug: "lit_shakespeare_heartbeat",
    sourceRel: "dist/v11_showcase/lit_shakespeare_heartbeat",
    domainLabel: "Literature & Poetry",
    shortTab: "Literature",
    shortSub: "Hamlet's Meter",
    tagline: "Why Hamlet's most famous line has 11 syllables",
    summary: "How Shakespeare hid stage directions inside a 10-beat heartbeat — and broke it on purpose on syllable 11.",
    mediaNote: "Notebook sketch + pulse waveform",
  },
  {
    slug: "fantasy_dragon_hoard",
    sourceRel: "dist/v11_showcase/fantasy_dragon_hoard",
    domainLabel: "Fantasy World-Building",
    shortTab: "Fantasy",
    shortSub: "Dragon Gold",
    tagline: "The morning after you slay the dragon",
    summary: "What happens to bread prices and medieval towns when a hero dumps 20 tons of hoard gold overnight.",
    mediaNote: "Pop-zine brutalist + Mansa Musa parallel",
  },
  {
    slug: "geo_wallace_line",
    sourceRel: "dist/v11_showcase/geo_wallace_line",
    domainLabel: "Physical Geography",
    shortTab: "Geography",
    shortSub: "Wallace Line",
    tagline: "The invisible wall between Bali and Lombok",
    summary: "Why two islands just 35 km apart split Asian tigers from Australian cockatoos across a 1,200 m ocean trench.",
    mediaNote: "Transit atlas + seafloor cutaway",
  },
  {
    slug: "bio_crispr_cas9",
    sourceRel: "dist/v11_showcase/bio_crispr_cas9",
    domainLabel: "Molecular Biology",
    shortTab: "Biology",
    shortSub: "CRISPR-Cas9",
    tagline: "How CRISPR-Cas9 finds one exact target",
    summary: "How a bacterial enzyme searches 3 billion DNA base pairs to locate one exact 20-letter sequence.",
    mediaNote: "Vector cutaway + hero cutout",
  },
  {
    slug: "realty_moveout_deposit",
    sourceRel: "dist/v11_showcase/realty_moveout_deposit",
    domainLabel: "Living & Moving",
    shortTab: "Living",
    shortSub: "Deposit Math",
    tagline: "How prorated math protects a security deposit",
    summary: "Normal wear versus real damage — and why prorated carpet math protects renters at move-out.",
    mediaNote: "4 Apache-2.0 apartment photos",
  },
  {
    slug: "craft_knit_vs_crochet",
    sourceRel: "dist/v11_showcase/craft_knit_vs_crochet",
    domainLabel: "Knitting & Crochet",
    shortTab: "Knitting",
    shortSub: "Loop Physics",
    tagline: "Why knit stretches while crochet locks",
    summary: "How stitch geometry changes fabric stretch, yarn use, and sweater sizing when gauge is off by one stitch.",
    mediaNote: "2 Apache-2.0 macro wool photos",
  },
  {
    slug: "mba_accrual_vs_cashflow",
    sourceRel: "dist/v11_showcase/mba_accrual_vs_cashflow",
    domainLabel: "Accounting & MBA",
    shortTab: "MBA",
    shortSub: "Accrual vs Cash",
    tagline: "How profitable companies run out of cash",
    summary: "Why income statements show profit before money arrives — and how working capital exposes the gap.",
    mediaNote: "Editorial collage + Sankey",
  },
  {
    slug: "music_ai_transcription",
    sourceRel: "dist/v11_showcase/music_ai_transcription",
    domainLabel: "Music AI Transcription",
    shortTab: "Music AI",
    shortSub: "Audio to Score",
    tagline: "Turning polyphonic audio into sheet music",
    summary: "How pitch tracking and rhythm quantization separate overlapping piano notes into a readable score.",
    mediaNote: "Spectrogram + staff layout",
  },
  {
    slug: "ai_kv_cache",
    sourceRel: "dist/v11_showcase/ai_kv_cache",
    domainLabel: "AI Systems / ML",
    shortTab: "AI Systems",
    shortSub: "KV-Cache",
    tagline: "Why long LLM prompts waste GPU memory",
    summary: "How contiguous memory buffers fragment GPU VRAM — and how paged memory blocks recover throughput.",
    mediaNote: "80 GB VRAM Canvas2D sim",
  },
];

const SYMBOL_DOMAIN_META = {
  bio: { label: "Biology", short: "Biology" },
  finance: { label: "Finance & MBA", short: "Finance" },
  property: { label: "Real Estate", short: "Real Estate" },
  craft: { label: "Knitting & Craft", short: "Craft" },
  music: { label: "Music AI", short: "Music" },
  general: { label: "Universal", short: "Universal" },
};

const FORMAT_REFLOW_FALLBACKS = {
  chambers: "3 horizontal zones on 16:9 -> 2+1 grid on 4:3 -> 3 stacked vertical chambers on 9:16",
  "hero-chart": "Wide hero plot + 2 stacked right callouts on 16:9 -> full-width plot above 2 cards on 9:16",
  "before-after": "Side-by-side comparison + bottom verdict on 16:9 -> stacked vertical comparison + verdict on 9:16",
};

const MODALITY_LABELS = {
  svg: "SVG",
  "html-svg": "HTML + SVG",
  "media-svg": "Photo + SVG",
  "canvas-svg": "Canvas2D + SVG",
};

const PERSONAL_PATH_RE = new RegExp("/" + "Users/");

const LICENSE_URLS = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
};

function normalizeLicenseMeta(rawLicense) {
  const raw = String(rawLicense || "CC BY-SA 4.0").trim();
  const label = raw === "CC0" ? "CC0 1.0" : raw;
  const url = LICENSE_URLS[raw] || LICENSE_URLS[label] || "https://creativecommons.org/licenses/";
  return { label, url };
}

function resolveOgImageUrl(homepage, thumbRelUrl) {
  if (!thumbRelUrl) return "";
  const cleanRel = String(thumbRelUrl).replace(/^\.\//, "");
  const rawBase = String(process.env.IMPULSE_SITE_URL || homepage || "").trim();
  if (!rawBase) return thumbRelUrl;
  try {
    const u = new URL(rawBase);
    u.hash = "";
    if (u.hostname === "github.com") {
      const parts = u.pathname.replace(/^\/+|\/+$/g, "").split("/");
      if (parts.length >= 2) {
        const owner = parts[0];
        const repo = parts[1].replace(/\.git$/i, "");
        return `https://${owner}.github.io/${repo}/${cleanRel}`;
      }
    }
    const basePath = u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
    return `${u.origin}${basePath}${cleanRel}`;
  } catch {
    return thumbRelUrl;
  }
}

export function validateShowcaseSources(demos = SHOWCASE_DEMOS) {
  const missing = [];
  for (const cfg of demos) {
    const sourceDir = path.join(ROOT_DIR, cfg.sourceRel);
    if (!fsSync.existsSync(sourceDir) || !fsSync.statSync(sourceDir).isDirectory()) {
      missing.push(`${cfg.sourceRel}/ (directory missing)`);
      continue;
    }
    for (const requiredFile of ["manifest.json", "scenes.cache.json", "narration.mp3"]) {
      const reqPath = path.join(sourceDir, requiredFile);
      if (!fsSync.existsSync(reqPath) || !fsSync.statSync(reqPath).isFile()) {
        missing.push(`${cfg.sourceRel}/${requiredFile} (missing)`);
      }
    }
  }
  if (missing.length > 0) {
    const msg = [
      "",
      "Cannot rebuild site/: required local demo build artifacts under dist/ are missing.",
      "",
      "Missing inputs:",
      ...missing.map((m) => `  - ${m}`),
      "",
      "Note: `npm run site:build` rebuilds site/ from local verified builds in dist/,",
      "which is gitignored on fresh clones. Existing files in site/ were NOT modified or deleted.",
      "To regenerate local builds first, run `node bin/impulse.mjs build ...`, or serve the committed site/ directly.",
      "",
    ].join("\n");
    const err = new Error(msg);
    err.code = "MISSING_SHOWCASE_SOURCES";
    throw err;
  }
}

async function matchDemoPhotoCredits(assetsDir, allCredits) {
  if (!fsSync.existsSync(assetsDir) || !fsSync.statSync(assetsDir).isDirectory()) {
    return { matched: [], unattributed: [] };
  }

  const entries = await fs.readdir(assetsDir, { withFileTypes: true });
  const assetFiles = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) continue;
    const stat = await fs.stat(path.join(assetsDir, entry.name));
    assetFiles.push({
      name: entry.name.toLowerCase(),
      origName: entry.name,
      stripped: entry.name.toLowerCase().replace(/^photo_/, ""),
      ext,
      bytes: stat.size,
    });
  }
  if (assetFiles.length === 0) return { matched: [], unattributed: [] };

  const credits = Array.isArray(allCredits) ? allCredits : [];
  const matchedSet = new Set();
  const unattributed = [];

  for (const asset of assetFiles) {
    const isPhoto = asset.ext === ".jpg" || asset.ext === ".jpeg";
    const found = credits.find((credit) => {
      const creditFile = String(credit.file || "").toLowerCase();
      if (!creditFile) return false;
      const creditStripped = creditFile.replace(/^[a-z0-9]+_/, "");
      const creditExt = path.extname(creditFile);
      const creditBytes = Number(credit.bytes) || 0;
      return (
        asset.name === creditFile ||
        (creditStripped && asset.stripped === creditStripped) ||
        (creditBytes > 0 && asset.ext === creditExt && asset.bytes === creditBytes)
      );
    });
    if (found) {
      if (
        !String(found.title || "").trim() ||
        !String(found.artist || "").trim() ||
        !String(found.license || "").trim() ||
        !String(found.source || "").trim()
      ) {
        throw new Error(`Incomplete photo credit record for "${asset.origName}" in CREDITS.json (non-empty title, artist, license, and source are required)`);
      }
      matchedSet.add(found);
    } else if (isPhoto) {
      unattributed.push(asset.origName);
    }
  }

  return {
    matched: credits.filter((c) => matchedSet.has(c)),
    unattributed,
  };
}

function buildStandalonePhotoCreditsHtml(demoCredits, variant) {
  if (!Array.isArray(demoCredits) || demoCredits.length === 0) return "";
  const licenseSummary = [...new Set(demoCredits.map((c) => normalizeLicenseMeta(c.license).label))].join(" · ");
  const itemsHtml = demoCredits
    .map((item) => {
      const cleanTitle = String(item.title || item.file || "").replace(/^File:/i, "");
      const lic = normalizeLicenseMeta(item.license);
      const resizedPx = Number(item.width) || 960;
      return `          <li class="imp-credits-item"><a class="imp-credits-link" href="${escHtml(item.source)}" target="_blank" rel="noopener noreferrer">${escHtml(cleanTitle)}</a> <span>by <strong class="imp-credits-author">${escHtml(item.artist)}</strong></span> <span aria-hidden="true">&middot;</span> <a class="imp-credits-lic" href="${escHtml(lic.url)}" target="_blank" rel="noopener noreferrer">${escHtml(lic.label)}</a> <span class="imp-credits-mod">(resized to ${resizedPx}px)</span></li>`;
    })
    .join("\n");

  const cls = variant === "slides" ? "imp-credits-dock" : "imp-credits";
  return `
  <footer class="${cls}" aria-label="Photo credits and Creative Commons licenses">
    <details class="imp-credits-disc" id="imp_credits_details" open>
      <summary class="imp-credits-sum">
        <span class="imp-credits-chev" aria-hidden="true">&#9656;</span>
        <span class="imp-credits-label">Photo Credits (${demoCredits.length})</span>
        <span class="imp-credits-sub">&middot; Wikimedia Commons (${escHtml(licenseSummary)})</span>
      </summary>
      <ul class="imp-credits-list">
${itemsHtml}
      </ul>
    </details>
    <a class="imp-credits-all" href="../../#credits" target="_top">All credits &nearr;</a>
  </footer>`;
}

function stripUrlsForCsp(text) {
  return String(text ?? "")
    .replace(/\[([^\]]+)\]\(\s*https?:\/\/[^)\s]+\s*\)/gi, "$1")
    .replace(/https?:\/\/[^\s)>"']+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function assertHtmlHygiene(html, label) {
  if (PERSONAL_PATH_RE.test(html)) {
    throw new Error(`Hygiene violation: hardcoded personal home path found in ${label}`);
  }
  if (/file:\/\//i.test(html)) {
    throw new Error(`Hygiene violation: file:// URL found in ${label}`);
  }
  const scriptBlocks = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (const js of scriptBlocks) {
    if (/https?:\/\//i.test(js)) {
      throw new Error(`CSP hygiene violation: literal http(s):// URL found inside <script> in ${label}`);
    }
  }
}

async function transcodeAudioMono64k(srcPath, dstPath) {
  await execFileAsync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    srcPath,
    "-ac",
    "1",
    "-b:a",
    "64k",
    dstPath,
  ]);
}

async function generateTabThumb(srcThumbPath, dstTabThumbPath) {
  await execFileAsync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    srcThumbPath,
    "-vf",
    "scale=160:90",
    "-q:v",
    "4",
    dstTabThumbPath,
  ]);
}

async function collectRelativeAssetMap(assetsDir) {
  const map = {};
  if (!fsSync.existsSync(assetsDir) || !fsSync.statSync(assetsDir).isDirectory()) return map;
  const entries = await fs.readdir(assetsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const fname = entry.name;
    const stem = path.parse(fname).name;
    const relUrl = `./assets/${fname}`;
    map[stem] = relUrl;
    map[fname] = relUrl;
    map[`./assets/${fname}`] = relUrl;
    map[`assets/${fname}`] = relUrl;
  }
  return map;
}

/**
 * Freshly recompiles a standalone narrated `player.html` directly from a demo's verified
 * `scenes.cache.json` + `manifest.json`, guaranteeing clean version footers,
 * verified D/T/M QA counts from `manifest.json`, relative `./narration.mp3` + `./assets/...`
 * paths, and 100% CSP-safe `<script>` payloads.
 */
async function recompileDemoPlayerHtml({
  sourceDir,
  manifest,
  version,
  themeSpec,
  toneLock,
  relativeAssets,
  posterDesktop = "",
  demoSlug,
  demoCredits = [],
}) {
  const cachePath = path.join(sourceDir, "scenes.cache.json");
  if (!fsSync.existsSync(cachePath)) {
    throw new Error(`scenes.cache.json missing in ${sourceDir}`);
  }
  const cache = await readJson(cachePath);
  const finalScenes = Array.isArray(cache)
    ? cache
    : Array.isArray(cache.finalScenes)
      ? cache.finalScenes
      : [];
  if (finalScenes.length === 0) {
    throw new Error(`No finalScenes found in ${cachePath}`);
  }
  const blueprint = cache.blueprint || {};
  const scenesAudio = Array.isArray(cache.scenesAudio) ? cache.scenesAudio : [];

  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  const wordMaps = [];
  const sceneCodes = [];
  const fnNames = [];

  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const manSc = manifest.scenes?.[i] || {};
    const aud = scenesAudio[i] || {};
    const dur = Math.max(0.5, Number(sc.durationSec || aud.durationSec || manSc.durationSec || 10));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + dur).toFixed(3));
    const beatStarts =
      Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
        ? sc.beatStarts.map((n) => Number(n) || 0)
        : Array.isArray(aud.beatStarts) && aud.beatStarts.length >= 2
          ? aud.beatStarts.map((n) => Number(n) || 0)
          : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];

    timelineScenes.push({
      id: sc.id || `s${i + 1}`,
      layout: sc.layout || manSc.layout || "chambers",
      fnName: sc.fnName || manSc.fnName,
      shortLabel: stripUrlsForCsp(sc.shortLabel || manSc.shortLabel || `Scene ${i + 1}`),
      narration: stripUrlsForCsp(sc.narration || manSc.narration || ""),
      mustShowExact: (sc.mustShowExact || []).map((x) => stripUrlsForCsp(x)).filter(Boolean),
      beatStarts,
      beatVerbs: Array.isArray(sc.beatVerbs)
        ? sc.beatVerbs
        : Array.isArray(manSc.beatVerbs)
          ? manSc.beatVerbs
          : Array.isArray(blueprint.scenes?.[i]?.beats)
            ? blueprint.scenes[i].beats.map((b) => String(b?.motionVerb || ""))
            : [],
      s: start,
      e: end,
      durationSec: Number(dur.toFixed(3)),
    });

    const rawChunks = Array.isArray(aud.chunks) ? aud.chunks : Array.isArray(sc.chunks) ? sc.chunks : [];
    for (const ch of rawChunks) {
      mergedChunks.push({
        scIdx: i,
        s: Number(((Number(ch.s) || 0) + start).toFixed(3)),
        e: Number(((Number(ch.e) || 0) + start).toFixed(3)),
        dispEnd: Number(((Number(ch.dispEnd ?? ch.e) || 0) + start).toFixed(3)),
        words: (ch.words || []).map(([w, ws, we]) => [
          stripUrlsForCsp(w),
          Number(((Number(ws) || 0) + start).toFixed(3)),
          Number(((Number(we) || 0) + start).toFixed(3)),
        ]),
      });
    }

    wordMaps.push(sc.wordMap || aud.wordMap || {});
    sceneCodes.push(String(sc.code || sc.sceneCode || ""));
    fnNames.push(String(sc.fnName || manSc.fnName || ""));
    cursor += dur;
  }

  const durationSec = Number(cursor.toFixed(3));
  const qa = manifest.verification || {};
  const totalDeskBad = Number(qa.desktopIssues ?? 0);
  const totalTabBad = Number(qa.tabletIssues ?? 0);
  const totalMobBad = Number(qa.mobileIssues ?? 0);
  const totalLeaks = Number(qa.pauseLeaks ?? 0);
  const totalChecks = Number(qa.pauseChecks ?? 0);
  const avgCriticScore = qa.avgCriticScore ? Number(qa.avgCriticScore) : null;
  const activeVibe = manifest.vibe || blueprint.vibe || "punchy";
  const resolvedTone = manifest.toneLock || blueprint.chosenTheme?.toneLock || toneLock || {};

  const telemetryLine = `Impulse v${version} · Vibe: ${activeVibe} · ${themeSpec.name} · Formats: ${finalScenes.map((s) => s.layout).join(" / ")} · D/T/M: ${totalDeskBad}/${totalTabBad}/${totalMobBad}${avgCriticScore ? ` · Critic: ${avgCriticScore}/10` : ""}${totalChecks > 0 ? ` · Leaks: ${totalLeaks}/${totalChecks}` : ""}`;

  const compileOpts = {
    mountId: "imp",
    title: stripUrlsForCsp(manifest.title || blueprint.title || demoSlug),
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    themeBackdrop: themeSpec.backdrop,
    captionTheme: resolvedTone.captionTheme || "precision",
    sfxProfile: resolvedTone.sfxProfile || (activeVibe === "editorial" ? "editorial" : "pop_zine"),
    themeAccent: resolvedTone.accentPrimary || "#0f766e",
    themeAlert: resolvedTone.alertColor || "#fb5a6a",
    themeWin: resolvedTone.winColor || "#2dd4bf",
    endingArchetype: manifest.endingArchetype || blueprint.endingArchetype || "systems_zoomout",
    musicMode: manifest.musicMode ?? blueprint.musicMode ?? "subtle",
    vibe: activeVibe,
    defaultViewport: "auto",
    audioSrc: "./narration.mp3",
    posterDesktop,
    assets: relativeAssets,
    durationSec,
    timelineScenes,
    mergedChunks,
    wordMaps,
    sceneCodes,
    fnNames,
    telemetryLine,
  };

  // Validate compiled embed bundle script for strict CSP safety before writing standalone HTML
  const embedBundle = compilePharosEmbedBundle(compileOpts);
  if (/https?:\/\//i.test(embedBundle.script)) {
    throw new Error(`CSP hygiene violation in recompiled embed bundle script for ${demoSlug}`);
  }

  const standaloneHtml = compileStandalonePlayerHtml(compileOpts);
  return patchPlayerHtmlForShowcase(standaloneHtml, demoCredits);
}

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJson(obj) {
  return JSON.stringify(obj)
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function fmtKb(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function copyDirRecursive(srcDir, dstDir) {
  await fs.mkdir(dstDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  let count = 0;
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += await copyDirRecursive(srcPath, dstPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, dstPath);
      count += 1;
    }
  }
  return count;
}

function stripPreReleaseCommentTags(html) {
  return html
    .replace("   * Real-World Example Photo Card (v1.5.1):", "   * Real-World Example Photo Card:")
    .replace(
      "   * Theme-Congruent Rock-Steady Indicator Gauge (v1.4.1 — ZERO distracting shuttering/jitter!):",
      "   * Theme-Congruent Rock-Steady Indicator Gauge (ZERO distracting shuttering/jitter!):"
    );
}

/**
 * Enhances a standalone Impulse `player.html` with `html.dark` token support,
 * clean embedded framing (`html.in-frame`) when loaded inside the showcase iframe,
 * and mandatory standalone CC BY-SA photo attribution when the demo includes Wikimedia photos.
 */
function patchPlayerHtmlForShowcase(rawHtml, demoCredits = []) {
  const hasCredits = Array.isArray(demoCredits) && demoCredits.length > 0;
  const creditsCss = hasCredits
    ? `
      .imp-credits {
        position: relative;
        margin-top: 10px;
        border: 1px solid var(--rule, #cbd5e1);
        border-radius: 2px;
        background: var(--bg, #ffffff);
        color: var(--mute, #475569);
        font-size: 0.75rem;
        line-height: 1.45;
      }
      .imp-credits-disc { margin: 0; }
      .imp-credits-sum {
        list-style: none;
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 30px;
        padding: 5px 104px 5px 10px;
        cursor: pointer;
        user-select: none;
        background: var(--tint, #f8fafc);
        border-bottom: 1px solid transparent;
      }
      .imp-credits-sum::-webkit-details-marker { display: none; }
      .imp-credits-disc[open] .imp-credits-sum { border-bottom-color: var(--rule, #cbd5e1); }
      .imp-credits-chev {
        display: inline-block;
        font-size: 0.68rem;
        color: var(--mute, #475569);
        transition: transform 140ms ease;
      }
      .imp-credits-disc[open] .imp-credits-chev { transform: rotate(90deg); }
      .imp-credits-label { font-weight: 600; color: var(--ink, #0f172a); white-space: nowrap; }
      .imp-credits-sub { color: var(--mute, #475569); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .imp-credits-all {
        position: absolute;
        top: 0;
        right: 10px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        color: var(--accent, #0f766e);
        font-size: 0.74rem;
        font-weight: 600;
        text-decoration: underline;
        text-underline-offset: 2px;
        white-space: nowrap;
      }
      .imp-credits-list {
        list-style: none;
        margin: 0;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .imp-credits-item {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 5px;
      }
      .imp-credits-link, .imp-credits-lic {
        color: var(--ink, #0f172a);
        text-decoration: underline;
        text-decoration-color: var(--rule-strong, #94a3b8);
        text-underline-offset: 2px;
      }
      .imp-credits-link:hover, .imp-credits-lic:hover {
        color: var(--accent, #0f766e);
        text-decoration-color: var(--accent, #0f766e);
      }
      .imp-credits-author { color: var(--ink, #0f172a); font-weight: 600; }
      .imp-credits-lic { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.71rem; }
      .imp-credits-mod { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.7rem; color: var(--mute, #475569); }
      html.in-frame .imp-credits { margin-top: 6px; font-size: 0.71rem; }
      html.in-frame .imp-credits-sum { min-height: 26px; padding: 4px 96px 4px 8px; }
      html.in-frame .imp-credits-all { height: 26px; right: 8px; font-size: 0.7rem; }
      @media (max-width: 560px) {
        .imp-credits-sub { display: none; }
      }`
    : "";

  const darkAndFramePatch = `
      html.dark {
        --bg: #0f141d;
        --ink: #f1f5f9;
        --mute: #94a3b8;
        --rule: rgba(255, 255, 255, 0.05);
        --rule-strong: rgba(255, 255, 255, 0.095);
        --tint: #151c28;
        --accent: #00d9a3;
      }
      html.in-frame {
        background: #ffffff;
      }
      html.in-frame.dark {
        background: #0f141d;
        color-scheme: dark;
      }
      html.in-frame body {
        padding: 0;
        background: transparent;
      }
      html.in-frame .page {
        max-width: 100%;
      }
      html.in-frame h1 {
        display: none;
      }
      html.in-frame [class$="-wrap"] {
        margin: 0;
        border: 0;
        border-radius: 0;
        --imp-pl-bg: #ffffff;
        --imp-pl-surface: #ffffff;
        --imp-pl-subtle: #efede8;
        --imp-pl-rule: rgba(18, 21, 24, 0.055);
        --imp-pl-border: rgba(18, 21, 24, 0.10);
      }
      html.in-frame.dark [class$="-wrap"] {
        --imp-pl-bg: #0f141d;
        --imp-pl-surface: #0f141d;
        --imp-pl-subtle: #151c28;
        --imp-pl-ink: #f1f5f9;
        --imp-pl-mute: #9ca8ba;
        --imp-pl-faint: #7c899d;
        --imp-pl-rule: rgba(255, 255, 255, 0.05);
        --imp-pl-border: rgba(255, 255, 255, 0.095);
        --imp-pl-accent: #00d9a3;
      }
      html.in-frame [class*="-frame"] {
        border-radius: 0;
      }
      html.in-frame .imp-credits {
        margin-top: 0;
        border-left: 0;
        border-right: 0;
        border-bottom: 0;
        border-radius: 0;
      }${creditsCss}
    </style>
    <script>if (window.self !== window.top) { document.documentElement.classList.add("in-frame"); try { if (window.parent && window.parent.document && window.parent.document.documentElement.classList.contains("dark")) document.documentElement.classList.add("dark"); } catch (e) {} document.addEventListener("DOMContentLoaded", function () { var d = document.getElementById("imp_credits_details"); if (d) d.removeAttribute("open"); }); }</script>`;

  let patchedHtml = stripPreReleaseCommentTags(rawHtml);

  if (!/<link[^>]+rel="icon"/i.test(patchedHtml) && patchedHtml.includes("</title>")) {
    patchedHtml = patchedHtml.replace("</title>", '</title>\n    <link rel="icon" type="image/svg+xml" href="../../icon.svg" />');
  }
  if (patchedHtml.includes("</style>")) {
    patchedHtml = patchedHtml.replace("</style>", darkAndFramePatch);
  }
  if (hasCredits) {
    const creditsHtml = buildStandalonePhotoCreditsHtml(demoCredits, "player");
    if (!patchedHtml.includes("</main>")) {
      throw new Error("Could not find </main> anchor to inject standalone photo credits into player.html");
    }
    patchedHtml = patchedHtml.replace("</main>", `${creditsHtml}\n    </main>`);
  }
  return patchedHtml;
}

/**
 * Enhances a standalone Impulse `slides.html` with embedded `html.in-frame` detection
 * and a hairline Photo Credits disclosure bar when the demo includes Wikimedia photos.
 */
function patchSlidesHtmlForShowcase(rawHtml, demoCredits = []) {
  const hasCredits = Array.isArray(demoCredits) && demoCredits.length > 0;
  let patchedHtml = stripPreReleaseCommentTags(rawHtml);

  const creditsCss = hasCredits
    ? `
    .imp-credits-dock {
      position: relative;
      flex: 0 0 auto;
      border-top: 1px solid var(--dk-rule, var(--rule, #e2e8f0));
      background: var(--dk-surface, var(--tint, #f8fafc));
      color: var(--dk-mute, var(--mute, #475569));
      font-size: 0.7rem;
      line-height: 1.38;
      z-index: 8;
    }
    .imp-credits-disc { margin: 0; }
    .imp-credits-sum {
      list-style: none;
      display: flex;
      align-items: center;
      gap: 5px;
      height: 26px;
      padding: 0 96px 0 10px;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .imp-credits-sum::-webkit-details-marker { display: none; }
    .imp-credits-chev {
      display: inline-block;
      font-size: 0.65rem;
      color: var(--dk-mute, var(--mute, #475569));
      transition: transform 140ms ease;
      flex: 0 0 auto;
    }
    .imp-credits-disc[open] .imp-credits-chev { transform: rotate(90deg); }
    .imp-credits-label { font-weight: 600; color: var(--dk-ink, var(--ink, #0f172a)); flex: 0 0 auto; }
    .imp-credits-sub { color: var(--dk-mute, var(--mute, #475569)); overflow: hidden; text-overflow: ellipsis; }
    .imp-credits-all {
      position: absolute;
      top: 0;
      right: 10px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      color: var(--dk-accent, var(--accent, #0f766e));
      font-size: 0.7rem;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 2px;
      white-space: nowrap;
    }
    html.dark .imp-credits-all { color: #2dd4bf; }
    @media (prefers-color-scheme: dark) {
      .imp-credits-all { color: #2dd4bf; }
    }
    .imp-credits-list {
      list-style: none;
      margin: 0;
      padding: 5px 10px 6px;
      border-top: 1px solid var(--dk-rule, var(--rule, #e2e8f0));
      background: var(--dk-bg, var(--bg, #ffffff));
      display: flex;
      flex-wrap: wrap;
      gap: 3px 16px;
      max-height: 110px;
      overflow-y: auto;
    }
    .imp-credits-item {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 4px;
    }
    .imp-credits-link, .imp-credits-lic {
      color: var(--dk-ink, var(--ink, #0f172a));
      text-decoration: underline;
      text-decoration-color: var(--dk-rule-strong, var(--rule-strong, #cbd5e1));
      text-underline-offset: 2px;
    }
    .imp-credits-link:hover, .imp-credits-lic:hover {
      color: var(--dk-accent, var(--accent, #0f766e));
      text-decoration-color: var(--dk-accent, var(--accent, #0f766e));
    }
    html.dark .imp-credits-link:hover, html.dark .imp-credits-lic:hover {
      color: #2dd4bf;
      text-decoration-color: #2dd4bf;
    }
    .imp-credits-author { color: var(--dk-ink, var(--ink, #0f172a)); font-weight: 600; }
    .imp-credits-lic { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.67rem; }
    .imp-credits-mod { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.66rem; color: var(--dk-mute, var(--mute, #475569)); }
    html.in-frame .imp-credits-sum { height: 24px; padding: 0 88px 0 8px; }
    html.in-frame .imp-credits-all { height: 24px; right: 8px; font-size: 0.68rem; }
    @media (max-width: 600px) {
      .imp-credits-sub { display: none; }
      .imp-credits-list {
        flex-direction: column;
        flex-wrap: nowrap;
        gap: 5px;
        max-height: 168px;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 6px 8px;
      }
      .imp-credits-item { display: block; }
    }`
    : "";

  const framePatch = `
    html.in-frame [class*="-deck"] {
      --dk-bg: #ffffff;
      --dk-mat: #f4f3ef;
      --dk-surface: #f7f6f2;
      --dk-ink: #121518;
      --dk-mute: #525963;
      --dk-rule: rgba(18, 21, 24, 0.055);
      --dk-rule-strong: rgba(18, 21, 24, 0.10);
      --dk-accent: #0f766e;
    }
    html.in-frame.dark [class*="-deck"],
    html.in-frame.dark .imp_deck-deck {
      --dk-bg: #0f141d;
      --dk-mat: #090d14;
      --dk-surface: #151c28;
      --dk-ink: #f1f5f9;
      --dk-mute: #9ca8ba;
      --dk-rule: rgba(255, 255, 255, 0.05);
      --dk-rule-strong: rgba(255, 255, 255, 0.095);
      --dk-accent: #00d9a3;
    }
    html.in-frame.dark { color-scheme: dark; background: #0f141d; }${creditsCss}
  </style>
  <script>if (window.self !== window.top) { document.documentElement.classList.add("in-frame"); try { if (window.parent && window.parent.document && window.parent.document.documentElement.classList.contains("dark")) document.documentElement.classList.add("dark"); } catch (e) {} document.addEventListener("DOMContentLoaded", function () { var d = document.getElementById("imp_credits_details"); if (d) d.removeAttribute("open"); }); }</script>`;

  if (!/<link[^>]+rel="icon"/i.test(patchedHtml) && patchedHtml.includes("</title>")) {
    patchedHtml = patchedHtml.replace("</title>", '</title>\n  <link rel="icon" type="image/svg+xml" href="../../icon.svg" />');
  }
  if (patchedHtml.includes("</style>")) {
    patchedHtml = patchedHtml.replace("</style>", framePatch);
  }
  if (hasCredits) {
    const creditsHtml = buildStandalonePhotoCreditsHtml(demoCredits, "slides");
    const modalAnchorRe = /(\n  <div class="[a-z0-9_]+-grid-modal\b)/;
    if (!modalAnchorRe.test(patchedHtml)) {
      throw new Error("Could not find slide grid modal anchor to inject standalone photo credits into slides.html");
    }
    patchedHtml = patchedHtml.replace(modalAnchorRe, `${creditsHtml}\n$1`);
  }
  return patchedHtml;
}

/**
 * Renders a 24x24 inline SVG directly from an `IMPULSE_SYMBOLS` descriptor
 * using CSS custom properties so symbols recolor automatically in light and dark mode.
 */
function renderSymbolSvg(symbolDef) {
  const parts = [];
  for (const shape of symbolDef.shapes || []) {
    const tag = shape.tag;
    const role = shape.role || "stroke";
    const src = shape.attrs || {};
    const attrs = {};
    for (const [k, v] of Object.entries(src)) {
      if (k === "fill" || k === "stroke") continue;
      attrs[k] = v;
    }

    if (role === "fill") {
      attrs.class = "f";
    } else if (role === "accent") {
      if (src.stroke === "none" && src.fill === "currentColor") {
        attrs.class = "af";
      } else {
        attrs.class = "a";
        if (src.stroke === "none") attrs.stroke = "none";
        if (src.fill === "currentColor") attrs.fill = "var(--accent)";
      }
    } else {
      if (src.stroke === "none" && src.fill === "currentColor") {
        attrs.class = "sf";
      } else {
        attrs.class = "s";
        if (src.stroke === "none") attrs.stroke = "none";
        if (src.fill === "currentColor") attrs.fill = "var(--ink)";
      }
    }

    const attrStr = Object.entries(attrs)
      .map(([k, v]) => `${k}="${escHtml(v)}"`)
      .join(" ");
    parts.push(`<${tag} ${attrStr}/>`);
  }
  return `<svg class="sym-svg" width="28" height="28" viewBox="${escHtml(symbolDef.viewBox || "0 0 24 24")}" aria-hidden="true">${parts.join("")}</svg>`;
}

/**
 * Generates crisp minimal UI icons (16x16 inline SVG, zero external namespaces).
 */
function uiIcon(name) {
  if (name === "brand") {
    return `<svg class="ui-ico brand-mark" width="21" height="21" viewBox="0 0 32 32" fill="none" aria-hidden="true"><polygon points="5.2,6 7.8,6 4.4,26 1.8,26" fill="currentColor" opacity="0.32"/><polygon points="10.4,5 15.0,5 11.4,27 6.8,27" fill="currentColor" opacity="0.72"/><polygon points="17.8,4 27.6,4 22.6,28 12.8,28" fill="var(--accent)"/><polygon points="22.2,4 27.6,4 25.0,16 19.6,16" fill="currentColor"/></svg>`;
  }
  const paths = {
    sun:
      '<circle cx="8" cy="8" r="3"/><line x1="8" y1="1.8" x2="8" y2="3.3"/><line x1="8" y1="12.7" x2="8" y2="14.2"/><line x1="1.8" y1="8" x2="3.3" y2="8"/><line x1="12.7" y1="8" x2="14.2" y2="8"/><line x1="3.6" y1="3.6" x2="4.7" y2="4.7"/><line x1="11.3" y1="11.3" x2="12.4" y2="12.4"/><line x1="12.4" y1="3.6" x2="11.3" y2="4.7"/><line x1="4.7" y1="11.3" x2="3.6" y2="12.4"/>',
    moon:
      '<path d="M12.8 9.9A5.2 5.2 0 1 1 6.1 3.2a4.1 4.1 0 0 0 6.7 6.7Z"/>',
    copy:
      '<rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',
    check:
      '<polyline points="3.2 8.4 6.5 11.7 13 4.8"/>',
    external:
      '<path d="M9.5 2.5h4v4"/><line x1="7.2" y1="8.8" x2="13.4" y2="2.6"/><path d="M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3"/>',
    slides:
      '<rect x="2" y="3" width="12" height="8.5" rx="1"/><line x1="5.2" y1="13.5" x2="10.8" y2="13.5"/><line x1="8" y1="11.5" x2="8" y2="13.5"/>',
    video:
      '<rect x="2" y="3" width="12" height="10" rx="1"/><polygon points="6.6 5.6 10.8 8 6.6 10.4" fill="currentColor" stroke="none"/>',
    fullscreen:
      '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
    search:
      '<circle cx="7.2" cy="7.2" r="4.6"/><line x1="10.6" y1="10.6" x2="13.8" y2="13.8"/>',
    chevLeft:
      '<polyline points="10 3.5 5.5 8 10 12.5"/>',
    chevRight:
      '<polyline points="6 3.5 10.5 8 6 12.5"/>',
  };
  return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
}

/**
 * Resolves the best 16:9 cover image in a demo build directory.
 */
function findDemoThumbnail(sourceDir) {
  const candidates = [
    "thumbnail_16x9.jpg",
    path.join("qa", "s1_r1_desk_p96.jpg"),
    path.join("qa", "s1_r0_desk_p96.jpg"),
    "desktop_3up_poster.jpg",
  ];
  for (const rel of candidates) {
    const abs = path.join(sourceDir, rel);
    if (fsSync.existsSync(abs) && fsSync.statSync(abs).isFile()) {
      return { absPath: abs, isNativeThumb: rel === "thumbnail_16x9.jpg" };
    }
  }
  return null;
}

async function prepareDemo(demoCfg, version, allPhotoCredits = [], targetSiteDir = SITE_DIR) {
  const sourceDir = path.join(ROOT_DIR, demoCfg.sourceRel);
  if (!fsSync.existsSync(sourceDir)) {
    throw new Error(`Demo source directory missing: ${demoCfg.sourceRel}`);
  }

  const demoOutDir = path.join(targetSiteDir, "demos", demoCfg.slug);
  await fs.mkdir(demoOutDir, { recursive: true });

  const manifest = await readJson(path.join(sourceDir, "manifest.json"));
  const themeId = normalizeThemeId(manifest?.themeId || manifest?.theme) || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const toneLock = themeSpec.toneLock || {};

  // 1. Transcode narration.mp3 to crisp Mono 64 kbps (cuts speech size ~50% with clean voice clarity)
  const srcAudio = path.join(sourceDir, "narration.mp3");
  const dstAudio = path.join(demoOutDir, "narration.mp3");
  if (!fsSync.existsSync(srcAudio)) {
    throw new Error(`narration.mp3 missing in ${demoCfg.sourceRel}`);
  }
  await transcodeAudioMono64k(srcAudio, dstAudio);

  // 2. Copy assets/ once (real apartment/wool photos, transparent hero cutouts) and match CREDITS.json
  const srcAssets = path.join(sourceDir, "assets");
  const dstAssets = path.join(demoOutDir, "assets");
  let copiedAssetsCount = 0;
  if (fsSync.existsSync(srcAssets) && fsSync.statSync(srcAssets).isDirectory()) {
    copiedAssetsCount = await copyDirRecursive(srcAssets, dstAssets);
  }
  const relativeAssets = await collectRelativeAssetMap(dstAssets);
  const creditMatch = await matchDemoPhotoCredits(dstAssets, allPhotoCredits);
  if (creditMatch.unattributed.length > 0) {
    throw new Error(
      `Unattributed photo asset(s) detected in demos/${demoCfg.slug}/assets (${creditMatch.unattributed.join(", ")}); add matching complete records to examples/domains/photos/CREDITS.json`
    );
  }
  const demoCredits = creditMatch.matched.filter((c) => !/^apache-2\.0$/i.test(String(c.license || "").trim()));

  // 3. Copy thumbnail_16x9.jpg -> thumb_16x9.jpg and generate tiny 160x90 thumb_tab.jpg for tab buttons
  const thumbInfo = findDemoThumbnail(sourceDir);
  let hasThumb = false;
  let hasTabThumb = false;
  if (thumbInfo) {
    const dstThumb = path.join(demoOutDir, "thumb_16x9.jpg");
    const dstTabThumb = path.join(demoOutDir, "thumb_tab.jpg");
    await fs.copyFile(thumbInfo.absPath, dstThumb);
    hasThumb = true;
    await generateTabThumb(dstThumb, dstTabThumb);
    hasTabThumb = true;
  }

  // 4. Generate 60fps Interactive Browser Slide Deck via `exportImpulseSlides` with deduplicated relative assets
  const slidesOutPath = path.join(demoOutDir, "slides.html");
  const slidesAssetUrls = { ...relativeAssets };
  if (hasThumb) slidesAssetUrls.cover = "./thumb_16x9.jpg";
  const slidesResult = await exportImpulseSlides({
    buildDir: sourceDir,
    outPath: slidesOutPath,
    audioSrc: "./narration.mp3",
    embedAssets: false,
    includeCover: true,
    defaultViewport: "desktop",
    assetUrls: slidesAssetUrls,
  });

  // 5. Freshly recompile standalone narrated player.html at release version with verified manifest QA counts & photo credits
  const patchedPlayerHtml = await recompileDemoPlayerHtml({
    sourceDir,
    manifest,
    version,
    themeSpec,
    toneLock,
    relativeAssets,
    posterDesktop: hasThumb ? "./thumb_16x9.jpg" : "",
    demoSlug: demoCfg.slug,
    demoCredits,
  });
  const playerOutPath = path.join(demoOutDir, "player.html");
  await fs.writeFile(playerOutPath, patchedPlayerHtml, "utf8");

  // Patch slides.html with in-frame detection + standalone photo credits and guard both pages
  const rawSlidesContent = await fs.readFile(slidesOutPath, "utf8");
  const slidesContent = patchSlidesHtmlForShowcase(rawSlidesContent, demoCredits);
  if (slidesContent !== rawSlidesContent) {
    await fs.writeFile(slidesOutPath, slidesContent, "utf8");
  }
  assertHtmlHygiene(slidesContent, `demos/${demoCfg.slug}/slides.html`);
  assertHtmlHygiene(patchedPlayerHtml, `demos/${demoCfg.slug}/player.html`);
  if (/12\/10\/10|v1\.4\.1|v1\.5\.0|v1\.5\.1/.test(patchedPlayerHtml)) {
    throw new Error(`Stale pre-release footer or QA count detected in demos/${demoCfg.slug}/player.html`);
  }

  const slidesStat = await fs.stat(slidesOutPath);

  const scenes = (manifest.scenes || []).map((sc) => ({
    id: sc.id,
    layout: sc.layout || "chambers",
    shortLabel: sc.shortLabel || sc.id,
  }));
  const layouts = [...new Set(scenes.map((s) => s.layout))];
  const qa = manifest.verification || {};
  const audioStat = await fs.stat(dstAudio);
  const playerStat = await fs.stat(playerOutPath);

  return {
    slug: demoCfg.slug,
    domainLabel: demoCfg.domainLabel,
    shortTab: demoCfg.shortTab,
    shortSub: demoCfg.shortSub,
    tagline: demoCfg.tagline,
    summary: demoCfg.summary || demoCfg.tagline,
    mediaNote: demoCfg.mediaNote,
    title: manifest.title || demoCfg.tagline,
    themeId: themeSpec.id,
    themeName: themeSpec.name,
    themeBackdrop: themeSpec.backdrop,
    themeAccent: toneLock.accentPrimary || "#0f766e",
    themeDark: Boolean(toneLock.dark),
    vibe: manifest.vibe || "punchy",
    durationSec: Number(manifest.durationSec || 0),
    durationLabel: fmtDuration(manifest.durationSec || 0),
    sceneCount: scenes.length,
    slideCount: slidesResult.slideCount,
    scenes,
    layouts,
    hasThumb,
    hasTabThumb,
    copiedAssetsCount,
    qa: {
      desktop: Number(qa.desktopIssues ?? 0),
      tablet: Number(qa.tabletIssues ?? 0),
      mobile: Number(qa.mobileIssues ?? 0),
      brokenImages: Number(qa.brokenImages ?? 0),
      passed: qa.passed !== false,
    },
    sizes: {
      slidesBytes: slidesStat.size,
      playerBytes: playerStat.size,
      audioBytes: audioStat.size,
    },
    photoCreditsCount: demoCredits.length,
    slidesUrl: `./demos/${demoCfg.slug}/slides.html`,
    playerUrl: `./demos/${demoCfg.slug}/player.html`,
    thumbUrl: hasThumb ? `./demos/${demoCfg.slug}/thumb_16x9.jpg` : "",
    thumbTabUrl: hasTabThumb ? `./demos/${demoCfg.slug}/thumb_tab.jpg` : "",
  };
}

function buildWorldsMarkup() {
  const themes = Object.values(IMPULSE_THEMES);
  return themes
    .map((t) => {
      const tl = t.toneLock || {};
      const familyLabel = t.family === "precision" ? "Precision" : "Casual";
      const polarity = tl.dark ? "Dark" : "Light";
      const previewInk = tl.dark ? "#f8fafc" : "#14171a";
      const previewSub = tl.dark ? "rgba(248,250,252,0.72)" : "rgba(20,23,26,0.68)";
      const sampleStamp = (tl.exampleStamps && tl.exampleStamps[0]) || "VERIFIED";
      const patternClass = t.backdropPattern && t.backdropPattern !== "none" ? ` pat-${t.backdropPattern}` : "";

      return `
      <article class="world-card" data-family="${escHtml(t.family)}">
        <div class="world-specimen${patternClass}" style="background:${escHtml(t.backdrop)};color:${previewInk};border-bottom-color:${escHtml(t.frameStroke || "var(--rule)")}">
          <div class="world-specimen-top">
            <span class="world-specimen-id" style="color:${previewSub}">${escHtml(t.id)}</span>
            <span class="world-stamp" style="color:${tl.dark ? "#0b1120" : "#ffffff"};background:${escHtml(tl.accentPrimary || "#0f766e")}">${escHtml(sampleStamp)}</span>
          </div>
          <div class="world-swatches" aria-label="${escHtml(t.name)} semantic palette">
            <span class="swatch" title="Backdrop ${escHtml(t.backdrop)}" style="background:${escHtml(t.backdrop)};border-color:${previewSub}"></span>
            <span class="swatch" title="Primary ${escHtml(tl.accentPrimary)}" style="background:${escHtml(tl.accentPrimary)}"></span>
            <span class="swatch" title="Secondary ${escHtml(tl.accentSecondary)}" style="background:${escHtml(tl.accentSecondary)}"></span>
            <span class="swatch" title="Alert ${escHtml(tl.alertColor)}" style="background:${escHtml(tl.alertColor)}"></span>
            <span class="swatch" title="Win ${escHtml(tl.winColor)}" style="background:${escHtml(tl.winColor)}"></span>
          </div>
        </div>
        <div class="world-body">
          <div class="world-head">
            <h3 class="world-name">${escHtml(t.name)}</h3>
            <span class="world-meta">${familyLabel} · ${polarity}</span>
          </div>
          <p class="world-tagline">${escHtml(t.tagline)}</p>
          <p class="world-best"><strong>Best for:</strong> ${escHtml(t.bestFor)}</p>
          <dl class="world-specs">
            <div><dt>Gauge</dt><dd>${escHtml(tl.gaugeStyle || "telemetry")}</dd></div>
            <div><dt>Captions</dt><dd>${escHtml(tl.captionTheme || "precision")}</dd></div>
            <div><dt>SFX</dt><dd>${escHtml(tl.sfxProfile || "editorial")}</dd></div>
          </dl>
        </div>
      </article>`;
    })
    .join("\n");
}

function buildFormatsMarkup() {
  return NATIVE_FORMAT_IDS.map((id) => {
    const f = IMPULSE_LAYOUTS[id];
    const modality = MODALITY_LABELS[f.modality] || f.modality || "SVG";
    const reflow = f.reflowNote || FORMAT_REFLOW_FALLBACKS[id] || "Native 16:9, 4:3, and 9:16 coordinate presets";
    return `
      <tr>
        <td data-label="Format">
          <code class="fmt-id">${escHtml(f.id)}</code>
          <span class="fmt-name">${escHtml(f.name)}</span>
        </td>
        <td data-label="Modality"><span class="fmt-mod">${escHtml(modality)}</span></td>
        <td data-label="Native 16:9 to 9:16 Reflow" class="fmt-reflow">${escHtml(reflow)}</td>
        <td data-label="Best For" class="fmt-best">${escHtml(f.bestFor)}</td>
      </tr>`;
  }).join("\n");
}

function buildSymbolsMarkup() {
  const allSymbols = Object.values(IMPULSE_SYMBOLS);
  const domainCounts = {};
  for (const d of SYMBOL_DOMAINS) domainCounts[d] = 0;
  for (const s of allSymbols) {
    if (domainCounts[s.domain] !== undefined) domainCounts[s.domain] += 1;
  }

  const filterButtons = [
    `<button type="button" class="seg-btn active" data-sym-domain="all" aria-pressed="true">All <span class="cnt">${allSymbols.length}</span></button>`,
    ...SYMBOL_DOMAINS.map((d) => {
      const meta = SYMBOL_DOMAIN_META[d] || { short: d };
      return `<button type="button" class="seg-btn" data-sym-domain="${escHtml(d)}" aria-pressed="false">${escHtml(meta.short)} <span class="cnt">${domainCounts[d] || 0}</span></button>`;
    }),
  ].join("");

  const tiles = allSymbols
    .map((sym) => {
      const domainName = (SYMBOL_DOMAIN_META[sym.domain] && SYMBOL_DOMAIN_META[sym.domain].short) || sym.domain;
      const searchText = `${sym.id} ${sym.label} ${sym.domain} ${domainName}`.toLowerCase();
      return `
      <button type="button" class="sym-tile" data-domain="${escHtml(sym.domain)}" data-search="${escHtml(searchText)}" data-sym-id="${escHtml(sym.id)}" title="Click to copy api.symbol(svg, '${escHtml(sym.id)}')">
        <span class="sym-icon-wrap">${renderSymbolSvg(sym)}</span>
        <span class="sym-label">${escHtml(sym.label)}</span>
        <code class="sym-id">${escHtml(sym.id)}</code>
      </button>`;
    })
    .join("\n");

  return { filterButtons, tiles, totalCount: allSymbols.length };
}

function buildDemoVerificationRows(demos) {
  return demos
    .map((d) => {
      const qaStr = `${d.qa.desktop}/${d.qa.tablet}/${d.qa.mobile}`;
      return `
      <tr>
        <td data-label="Showcased Build"><strong>${escHtml(d.domainLabel)}</strong><span class="tbl-sub">${escHtml(d.tagline)}</span></td>
        <td data-label="Visual World">${escHtml(d.themeName)}</td>
        <td data-label="Scenes & Formats" class="mono-cell">${d.sceneCount} scenes · ${escHtml(d.layouts.join(", "))}</td>
        <td data-label="Duration" class="num-cell">${escHtml(d.durationLabel)}</td>
        <td data-label="3-Viewport QA" class="num-cell"><span class="qa-ok">${escHtml(qaStr)} · ${d.qa.brokenImages} broken</span></td>
      </tr>`;
    })
    .join("\n");
}

function buildPhotoCreditsRows(credits) {
  return (credits || [])
    .map((item) => {
      const demoName = String(item.file || "").startsWith("craft_")
        ? "Knitting & Crochet"
        : String(item.file || "").startsWith("realty_")
          ? "Real Estate"
          : "Showcase Demo";
      const cleanTitle = String(item.title || item.file || "").replace(/^File:/i, "");
      const lic = normalizeLicenseMeta(item.license);
      const resizedNote = `(resized to ${Number(item.width) || 960}px)`;
      return `
      <tr>
        <td data-label="Demo" class="cred-demo">${escHtml(demoName)}</td>
        <td data-label="Photo & Source">
          <a class="cred-link" href="${escHtml(item.source)}" target="_blank" rel="noopener noreferrer">${escHtml(cleanTitle)}</a>
          <span class="cred-mod">${escHtml(resizedNote)}</span>
        </td>
        <td data-label="Author" class="cred-author">${escHtml(item.artist)}</td>
        <td data-label="License" class="cred-lic">
          <a class="cred-link" href="${escHtml(lic.url)}" target="_blank" rel="noopener noreferrer">${escHtml(lic.label)}</a>
        </td>
      </tr>`;
    })
    .join("\n");
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

/**
 * Generates a crisp 16x16 zero-dependency Impulse app icon PNG data URI (Obsidian tile
 * with B2 60fps Strobe I mark in white + Hyper Mint) so tabs look sharp in light and dark themes.
 */
function buildFaviconDataUri() {
  const w = 16;
  const h = 16;
  const raw = Buffer.alloc(h * (1 + w * 4));
  const setPx = (x, y, r, g, b, a = 255) => {
    const off = y * (1 + w * 4) + 1 + x * 4;
    raw[off] = r;
    raw[off + 1] = g;
    raw[off + 2] = b;
    raw[off + 3] = a;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      if (corner) {
        setPx(x, y, 0, 0, 0, 0);
        continue;
      }
      const skew = (y - 3) * 0.16;
      const sx = x + skew;
      const inY = y >= 3 && y <= 12;
      if (inY && sx >= 2.7 && sx <= 3.9) {
        setPx(x, y, 110, 118, 130, 255);
      } else if (inY && sx >= 5.2 && sx <= 7.2) {
        setPx(x, y, 200, 206, 214, 255);
      } else if (inY && sx >= 8.7 && sx <= 13.4) {
        if (y <= 7 && sx >= 10.9) setPx(x, y, 255, 255, 255, 255);
        else setPx(x, y, 0, 217, 163, 255);
      } else {
        setPx(x, y, 13, 15, 18, 255);
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

const STANDALONE_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" role="img" aria-label="Impulse"><title>Impulse</title><rect width="32" height="32" rx="6" fill="#0d0f12"/><polygon points="7.4,8.2 9.4,8.2 6.8,23.8 4.8,23.8" fill="#ffffff" opacity="0.35"/><polygon points="11.5,7.4 15.1,7.4 12.2,24.6 8.6,24.6" fill="#ffffff" opacity="0.72"/><polygon points="17.2,6.6 25.0,6.6 21.0,25.4 13.2,25.4" fill="#00d9a3"/><polygon points="20.7,6.6 25.0,6.6 23.0,16.0 18.7,16.0" fill="#ffffff"/></svg>\n`;

async function generateExportPreviews(targetSiteDir) {
  const v11Src16 = path.join(ROOT_DIR, "dist", "v11_showcase", "bio_crispr_cas9", "exports", "bio_crispr_v11_16x9.mp4");
  const v11Src9 = path.join(ROOT_DIR, "dist", "v11_showcase", "bio_crispr_cas9", "exports", "bio_crispr_v11_9x16.mp4");
  const src16 = fsSync.existsSync(v11Src16)
    ? v11Src16
    : path.join(ROOT_DIR, "dist", "v16_exports", "bio_1080p", "bio_crispr_cas9_1080p_16x9.mp4");
  const src9 = fsSync.existsSync(v11Src9)
    ? v11Src9
    : path.join(ROOT_DIR, "dist", "v16_exports", "bio_1080p", "bio_crispr_cas9_1080p_9x16.mp4");
  const out = { mp4DesktopUrl: "", mp4MobileUrl: "", gifUrl: "", bytes: {} };
  if (!fsSync.existsSync(src16)) return out;

  const exportsDir = path.join(targetSiteDir, "exports");
  await fs.mkdir(exportsDir, { recursive: true });

  const dst16 = path.join(exportsDir, "crispr_preview_16x9.mp4");
  await execFileAsync("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", "1.2", "-t", "8", "-i", src16,
    "-vf", "scale=960:540:flags=lanczos",
    "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-pix_fmt", "yuv420p",
    "-movflags", "+faststart", "-c:a", "aac", "-ac", "1", "-b:a", "64k",
    dst16,
  ]);
  out.mp4DesktopUrl = "./exports/crispr_preview_16x9.mp4";
  out.bytes.mp4Desktop = (await fs.stat(dst16)).size;

  if (fsSync.existsSync(src9)) {
    const dst9 = path.join(exportsDir, "crispr_preview_9x16.mp4");
    await execFileAsync("ffmpeg", [
      "-y", "-loglevel", "error", "-ss", "1.2", "-t", "8", "-i", src9,
      "-vf", "scale=450:800:flags=lanczos",
      "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", "-c:a", "aac", "-ac", "1", "-b:a", "64k",
      dst9,
    ]);
    out.mp4MobileUrl = "./exports/crispr_preview_9x16.mp4";
    out.bytes.mp4Mobile = (await fs.stat(dst9)).size;
  }

  const dstGif = path.join(exportsDir, "crispr_preview.gif");
  await execFileAsync("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", "1.5", "-t", "4", "-i", src16,
    "-vf", "fps=10,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
    dstGif,
  ]);
  out.gifUrl = "./exports/crispr_preview.gif";
  out.bytes.gif = (await fs.stat(dstGif)).size;
  return out;
}

function buildIndexHtml({ version, homepage, repoUrl, demos, photoCredits, exportPreviews = {} }) {
  const faviconUri = buildFaviconDataUri();
  const thirdPartyCredits = (photoCredits || []).filter((c) => !/^apache-2\.0$/i.test(String(c.license || "").trim()));
  const photoCreditsRows = buildPhotoCreditsRows(thirdPartyCredits);
  const siteUrl = (process.env.IMPULSE_SITE_URL || homepage || "https://impulse.zuboto.com").replace(/\/$/, "");
  const githubUrl = repoUrl || "https://github.com/zuboto-dev/impulse";
  const initialDemo = demos[0];
  const ogImageUrl = resolveOgImageUrl(siteUrl, initialDemo.thumbUrl);

  const clientDemos = demos.map((d) => ({
    slug: d.slug,
    domainLabel: d.domainLabel,
    shortTab: d.shortTab,
    tagline: d.tagline,
    summary: d.summary || d.tagline,
    durationLabel: d.durationLabel,
    sceneCount: d.sceneCount,
    slidesUrl: d.slidesUrl,
    playerUrl: d.playerUrl,
  }));

  const renderDemoTab = (d, idx, isClone) => {
    const isActive = idx === 0;
    const tabThumbSrc = d.thumbTabUrl || d.thumbUrl;
    const thumbEl = tabThumbSrc
      ? `<img class="dtab-thumb" src="${escHtml(tabThumbSrc)}" alt="" width="38" height="22" loading="eager" decoding="async" />`
      : `<span class="dtab-swatch" style="background:${escHtml(d.themeBackdrop)};border-color:${escHtml(d.themeAccent)}"></span>`;
    const a11yAttrs = isClone
      ? `data-demo-clone="1" tabindex="-1" aria-hidden="true"`
      : `id="tab-${escHtml(d.slug)}" role="tab" aria-selected="${isActive ? "true" : "false"}" aria-controls="stagePanel" tabindex="${isActive ? "0" : "-1"}"`;
    return `
        <button type="button" class="dtab${isActive ? " active" : ""}" data-demo-slug="${escHtml(d.slug)}" ${a11yAttrs}>
          ${thumbEl}
          <span class="dtab-text">
            <span class="dtab-domain">${escHtml(d.shortTab)}</span>
            <span class="dtab-sub">${escHtml(d.shortSub)}</span>
          </span>
        </button>`;
  };
  const demoTabsHtml = demos.map((d, idx) => renderDemoTab(d, idx, false)).join("");
  const demoTabsCloneHtml = demos.map((d, idx) => renderDemoTab(d, idx, true)).join("");

  const heroPrompt = `Install the Impulse skill from github.com/zuboto-dev/impulse and turn ./report.pdf into a 60-second video.`;
  const installPrompt = `Install the Impulse skill from github.com/zuboto-dev/impulse.`;
  const agentPromptExample = `Turn ./report.pdf into a 60-second Impulse video.`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Impulse — Too long; didn't read? Watch it short.</title>
  <link rel="icon" type="image/svg+xml" href="./icon.svg" />
  <link rel="icon" type="image/png" href="${faviconUri}" />
  <meta name="description" content="Too long; didn't read? Watch it short. Give your AI agent the Impulse skill to turn PDFs, Markdown notes, and reports into 60-second interactive explainer videos — plus slides, MP4, GIF, PowerPoint, and PDF." />
  <link rel="canonical" href="${escHtml(siteUrl)}/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escHtml(siteUrl)}/" />
  <meta property="og:title" content="Impulse — Too long; didn't read? Watch it short." />
  <meta property="og:description" content="Nobody finishes a 20-page PDF anymore. Give your AI agent Impulse — drop in a report, paper, or doc and get a 60-second animated explainer you'll actually watch." />
  ${ogImageUrl ? `<meta property="og:image" content="${escHtml(ogImageUrl)}" />` : ""}
  <meta name="twitter:card" content="summary_large_image" />
  ${ogImageUrl ? `<meta name="twitter:image" content="${escHtml(ogImageUrl)}" />` : ""}
  <script>
    (function () {
      try {
        var saved = localStorage.getItem("impulse_site_theme");
        if (saved === "dark" || (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
          document.documentElement.classList.add("dark");
        }
      } catch (e) {}
    })();
  </script>
  <style>
    :root {
      --bg: #f6f5f1;
      --surface: #ffffff;
      --tint: #efede8;
      --ink: #121518;
      --mute: #525963;
      --faint: #6c737f;
      --rule: rgba(18, 21, 24, 0.055);
      --rule-strong: rgba(18, 21, 24, 0.10);
      --accent: #0f766e;
      --accent-hover: #0d645d;
      --accent-ink: #ffffff;
      --accent-soft: rgba(15, 118, 110, 0.08);
      --elev: 0 12px 34px rgba(18, 21, 24, 0.055), 0 1px 2px rgba(18, 21, 24, 0.03);
      --sans: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", "Segoe UI", system-ui, sans-serif;
      --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    }
    html.dark {
      --bg: #080b10;
      --surface: #0f141d;
      --tint: #151c28;
      --ink: #f1f5f9;
      --mute: #9ca8ba;
      --faint: #7c899d;
      --rule: rgba(255, 255, 255, 0.05);
      --rule-strong: rgba(255, 255, 255, 0.095);
      --accent: #00d9a3;
      --accent-hover: #34ebbc;
      --accent-ink: #071312;
      --accent-soft: rgba(0, 217, 163, 0.12);
      --elev: 0 22px 54px rgba(0, 0, 0, 0.45), 0 1px 0 rgba(255, 255, 255, 0.045) inset;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; color-scheme: light; }
    html.dark { color-scheme: dark; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      font-size: 16px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
      overflow-x: clip;
    }
    ::selection { background: var(--accent-soft); color: var(--ink); }
    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .ui-ico { display: block; flex: 0 0 auto; }

    /* ── Header ─────────────────────────────────────────────────────── */
    .topnav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: color-mix(in srgb, var(--bg) 90%, transparent);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--rule);
    }
    .topnav-inner {
      max-width: 1080px;
      margin: 0 auto;
      padding: 0 24px;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      font-weight: 650;
      font-size: 0.98rem;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .nav-links a {
      padding: 6px 10px;
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--mute);
      border-radius: 6px;
      white-space: nowrap;
      transition: color 140ms ease, background-color 140ms ease;
    }
    .nav-links a:hover { color: var(--ink); background: var(--tint); }
    .theme-btn {
      width: 34px;
      height: 34px;
      margin-left: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--mute);
      cursor: pointer;
      transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease, transform 120ms var(--ease-out);
    }
    .theme-btn:hover { color: var(--ink); background: var(--tint); border-color: var(--rule); }
    .theme-btn:active { transform: scale(0.96); }
    .ico-sun { display: none; }
    html.dark .ico-sun { display: inline-flex; }
    html.dark .ico-moon { display: none; }

    /* ── Page Container & Rhythm ────────────────────────────────────── */
    .shell {
      max-width: 1080px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* ── Hero ───────────────────────────────────────────────────────── */
    .hero {
      padding: 52px 0 36px;
    }
    .hero-top {
      max-width: 920px;
      margin-bottom: 34px;
    }
    .hero h1 {
      margin: 0 0 18px;
      font-size: clamp(2.6rem, 5.8vw, 4.45rem);
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 0.99;
      text-wrap: balance;
      color: var(--ink);
    }
    .hero-lead {
      margin: 0 0 26px;
      max-width: 54ch;
      font-size: 1.12rem;
      line-height: 1.56;
      color: var(--mute);
    }
    .hero-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 38px;
      padding: 0 16px;
      border: 1px solid var(--accent);
      border-radius: 2px;
      background: var(--accent);
      color: var(--accent-ink);
      font-size: 0.875rem;
      font-weight: 600;
      transition: background-color 140ms ease, border-color 140ms ease, transform 120ms var(--ease-out);
    }
    .btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
    .btn-primary:active { transform: scale(0.98); }
    .btn-ghost {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 14px;
      border: 1px solid var(--rule);
      border-radius: 8px;
      background: var(--surface);
      color: var(--ink);
      font-size: 0.875rem;
      font-weight: 550;
      transition: background-color 140ms ease, border-color 140ms ease, transform 120ms var(--ease-out);
    }
    .btn-ghost:hover { background: var(--tint); border-color: var(--rule-strong); }
    .btn-ghost:active { transform: scale(0.98); }
    .hero-cmd {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      height: 44px;
      padding: 0 6px 0 15px;
      border: 1px solid var(--rule);
      border-radius: 8px;
      background: var(--surface);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
      font-size: 0.85rem;
      color: var(--ink);
      max-width: 100%;
    }
    .hero-cmd .hero-prompt-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    .hero-cmd .copy-btn-primary {
      height: 32px;
      padding: 0 14px;
      border-radius: 6px;
      border-color: var(--accent);
      background: var(--accent);
      color: var(--accent-ink);
      font-size: 0.8rem;
      font-weight: 620;
    }
    .hero-cmd .copy-btn-primary:hover {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
      color: var(--accent-ink);
    }
    .hero-cmd .copy-btn-primary.copied {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
    }
    .btn-ghost {
      height: 44px;
    }
    .cmd-prompt { color: var(--accent); font-weight: 700; margin-right: 5px; user-select: none; }

    /* Shared copy button */
    .copy-btn {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 27px;
      padding: 0 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ink) 6%, transparent);
      color: var(--mute);
      font-size: 0.74rem;
      font-weight: 550;
      cursor: pointer;
      white-space: nowrap;
      flex: 0 0 auto;
      transition: color 140ms ease, border-color 140ms ease, background-color 140ms ease, transform 120ms var(--ease-out);
    }
    .copy-btn:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 11%, transparent); }
    .copy-btn:active { transform: scale(0.97); }
    .copy-btn.copied { color: var(--accent); background: var(--accent-soft); }
    .copy-ico-ok { display: none; }
    .copy-btn.copied .copy-ico-def { display: none; }
    .copy-btn.copied .copy-ico-ok { display: inline-flex; }

    /* ── Main Live Video Showcase ───────────────────────────────────── */
    .stage-shell {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      overflow: hidden;
      box-shadow: var(--elev);
    }
    .demo-rail {
      position: relative;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 0;
      margin-bottom: 12px;
      background: transparent;
      border: 0;
    }
    .demo-rail-viewport {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      padding: 4px 0;
      cursor: grab;
      touch-action: pan-y;
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 22px, #000 calc(100% - 22px), transparent);
      mask-image: linear-gradient(90deg, transparent, #000 22px, #000 calc(100% - 22px), transparent);
    }
    .demo-rail-viewport.is-dragging {
      cursor: grabbing;
      user-select: none;
    }
    .demo-tabs {
      display: flex;
      align-items: center;
      width: max-content;
      will-change: transform;
    }
    .demo-tabs-set {
      display: flex;
      align-items: center;
      gap: 6px;
      padding-right: 6px;
      flex: 0 0 auto;
    }
    .rail-btn {
      flex: 0 0 26px;
      appearance: none;
      width: 26px;
      height: 26px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--faint);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: color 140ms ease, background-color 140ms ease, transform 120ms var(--ease-out);
    }
    .rail-btn:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 7%, transparent); }
    .rail-btn:active { transform: scale(0.93); }
    .dtab {
      appearance: none;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: var(--mute);
      padding: 7px 11px 7px 8px;
      display: flex;
      align-items: center;
      gap: 8px;
      text-align: left;
      cursor: pointer;
      flex: 0 0 auto;
      white-space: nowrap;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .dtab:hover { background: color-mix(in srgb, var(--ink) 5%, transparent); color: var(--ink); }
    .dtab.active {
      background: var(--accent-soft);
      color: var(--ink);
    }
    .dtab-thumb {
      width: 36px;
      height: 21px;
      object-fit: cover;
      border-radius: 3px;
      border: 0;
      flex: 0 0 36px;
      display: block;
      pointer-events: none;
    }
    .dtab-swatch {
      width: 14px;
      height: 14px;
      border-radius: 2px;
      border: 1.5px solid var(--accent);
      flex: 0 0 14px;
    }
    .dtab-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.22; }
    .dtab-domain { font-size: 0.79rem; font-weight: 600; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dtab-sub { font-size: 0.71rem; color: var(--faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dtab.active .dtab-domain { color: var(--accent); }

    .stage-viewport {
      position: relative;
      width: 100%;
      background: var(--surface);
    }
    .stage-iframe {
      display: block;
      width: 100%;
      height: 760px;
      border: 0;
      background: var(--surface);
      opacity: 1;
      transition: opacity 150ms var(--ease-out);
    }
    .stage-viewport.is-loading .stage-iframe { opacity: 0.72; }

    .stage-caption {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 16px;
      border-top: 1px solid var(--rule);
      background: transparent;
      font-size: 0.82rem;
      color: var(--mute);
      flex-wrap: wrap;
    }
    .stage-caption-copy {
      margin: 0;
      min-width: 0;
      flex: 1 1 320px;
    }
    .stage-caption-copy strong { color: var(--ink); font-weight: 600; }
    .stage-caption-links {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      flex: 0 0 auto;
    }
    .text-link {
      appearance: none;
      border: 0;
      background: transparent;
      padding: 0;
      font-family: inherit;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.8rem;
      font-weight: 550;
      color: var(--ink);
      white-space: nowrap;
      transition: color 140ms ease;
    }
    .text-link:hover { color: var(--accent); }

    /* ── Editorial Sections ─────────────────────────────────────────── */
    #examples, #story, #exports, #start {
      scroll-margin-top: 72px;
    }
    .sec {
      padding: 72px 0 0;
    }
    .sec-rule {
      position: relative;
      border-top: 0;
      padding-top: 64px;
    }
    .sec-rule::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--rule) 14%, var(--rule) 86%, transparent);
    }
    .sec-head {
      max-width: 640px;
      margin-bottom: 32px;
    }
    .sec-head h2 {
      margin: 0 0 10px;
      font-size: clamp(1.7rem, 3.2vw, 2.35rem);
      font-weight: 760;
      letter-spacing: -0.032em;
      line-height: 1.1;
      text-wrap: balance;
      color: var(--ink);
    }
    .sec-head p {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.6;
      color: var(--mute);
    }

    /* ── Scroll-Driven HTML5 + SVG Steady Sticky Theater ────────────── */
    .story-track {
      position: relative;
      height: 270vh;
      min-height: 1850px;
    }
    .story-theater {
      position: sticky;
      top: clamp(76px, calc(50vh - 255px), 144px);
      display: grid;
      grid-template-columns: minmax(260px, 330px) minmax(0, 1fr);
      gap: 40px;
      align-items: center;
    }
    .story-copy-col {
      display: flex;
      flex-direction: column;
      gap: 24px;
      min-width: 0;
    }
    .story-copy-stack {
      position: relative;
      min-height: 158px;
    }
    .story-slide-copy {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      opacity: 0;
      pointer-events: none;
      will-change: opacity, transform;
    }
    .story-slide-copy.active {
      pointer-events: auto;
    }
    .story-step-idx {
      font-family: var(--mono);
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.05em;
    }
    .story-slide-copy h3 {
      margin: 0;
      font-size: clamp(1.45rem, 2.4vw, 1.85rem);
      font-weight: 760;
      letter-spacing: -0.03em;
      line-height: 1.12;
      color: var(--ink);
    }
    .story-slide-copy p {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.55;
      color: var(--mute);
    }
    .story-rail {
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-top: 1px solid var(--rule);
      padding-top: 14px;
    }
    .story-rail-btn {
      appearance: none;
      border: 0;
      border-left: 2px solid var(--rule);
      background: transparent;
      padding: 6px 0 6px 12px;
      display: flex;
      align-items: baseline;
      gap: 10px;
      text-align: left;
      cursor: pointer;
      color: var(--faint);
      font-size: 0.82rem;
      font-weight: 500;
      transition: color 160ms ease, border-color 160ms ease;
    }
    .story-rail-btn:hover { color: var(--ink); }
    .story-rail-btn.active {
      color: var(--ink);
      font-weight: 650;
      border-left-color: var(--accent);
    }
    .story-rail-num {
      font-family: var(--mono);
      font-size: 0.72rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--faint);
    }
    .story-rail-btn.active .story-rail-num { color: var(--accent); }
    .story-stage-col {
      min-width: 0;
    }
    .story-frame {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow: hidden;
    }
    .story-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: transparent;
      font-family: var(--mono);
      font-size: 0.72rem;
      color: var(--mute);
    }
    .story-bar-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .story-live-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent);
      flex: 0 0 auto;
    }
    .story-act-label {
      color: var(--ink);
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .story-nav {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 0 0 auto;
    }
    .story-pill {
      appearance: none;
      border: 1px solid transparent;
      border-radius: 6px;
      background: var(--tint);
      color: var(--mute);
      height: 22px;
      padding: 0 8px;
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
    }
    .story-pill:hover { color: var(--ink); border-color: var(--rule); }
    .story-pill.active {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
    }
    .story-prog-track {
      height: 2px;
      width: 100%;
      background: var(--rule);
    }
    .story-prog-fill {
      height: 100%;
      width: 0%;
      background: var(--accent);
      will-change: width;
    }
    .story-canvas-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      background: var(--surface);
      overflow: hidden;
    }
    .story-svg {
      display: block;
      width: 100%;
      height: 100%;
      user-select: none;
    }
    .story-svg text { font-family: var(--sans); }
    .story-svg .st-mono { font-family: var(--mono); }
    .story-svg .st-ink { fill: var(--ink); }
    .story-svg .st-mute { fill: var(--mute); }
    .story-svg .st-faint { fill: var(--faint); }
    .story-svg .st-acc { fill: var(--accent); }
    .story-svg .st-acc-ink { fill: var(--accent-ink); }
    .story-svg .st-surf { fill: var(--surface); }
    .story-svg .st-tint { fill: var(--tint); }
    .story-svg .st-rule-s { stroke: var(--rule); }
    .story-svg .st-strong-s { stroke: var(--rule-strong); }
    .story-svg .st-acc-s { stroke: var(--accent); }
    .story-svg .st-ink-s { stroke: var(--ink); }
    .story-svg .st-cap-word { fill: #94a3b8; transition: fill 120ms ease; }
    .story-svg .st-cap-word.on { fill: #00d9a3; font-weight: 700; }
    .story-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 14px;
      border-top: 1px solid var(--rule);
      background: transparent;
      font-size: 0.74rem;
      color: var(--mute);
    }
    .story-foot strong { color: var(--ink); font-weight: 600; }

    /* ── Exports Section (Slide Deck + MP4 + GIF + PowerPoint/PDF) ──── */
    .export-deck-shell {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow: hidden;
      margin-bottom: 22px;
    }
    .export-deck-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 11px 16px;
      border-top: 1px solid var(--rule);
      background: transparent;
      font-size: 0.82rem;
      color: var(--mute);
      flex-wrap: wrap;
    }
    .export-deck-foot-copy {
      margin: 0;
      min-width: 0;
      flex: 1 1 280px;
    }
    .export-deck-foot-copy strong { color: var(--ink); font-weight: 600; }
    .export-deck-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 0 0 auto;
    }
    .export-slides-iframe {
      display: block;
      width: 100%;
      height: clamp(430px, 45vw, 510px);
      border: 0;
      background: var(--surface);
    }

    .export-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
      border: 0;
      background: transparent;
    }
    .export-item {
      display: flex;
      flex-direction: column;
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow: hidden;
      min-width: 0;
    }
    .export-item-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 13px 16px 10px;
      border-bottom: 0;
      background: transparent;
    }
    .export-item-head h3 {
      margin: 0;
      font-size: 0.9rem;
      font-weight: 650;
      color: var(--ink);
    }
    .export-ratio-seg {
      display: inline-flex;
      border: 0;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ink) 6%, transparent);
      padding: 2px;
      gap: 2px;
      overflow: hidden;
    }
    .export-ratio-btn {
      appearance: none;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: var(--mute);
      height: 20px;
      padding: 0 7px;
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 600;
      cursor: pointer;
    }
    .export-ratio-btn.active { background: var(--accent); color: var(--accent-ink); }
    .export-media {
      background: #0b0e14;
      aspect-ratio: 16 / 9;
      margin: 0 12px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .export-media video, .export-media img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .export-doc-preview {
      aspect-ratio: 16 / 9;
      margin: 0 12px;
      border-radius: 6px;
      padding: 16px 14px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      background: var(--tint);
      font-size: 0.82rem;
    }
    .export-doc-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--rule);
    }
    .export-doc-row:last-child { padding-bottom: 0; border-bottom: 0; }
    .export-doc-row strong { color: var(--ink); font-weight: 600; }
    .export-doc-row span { color: var(--mute); font-size: 0.78rem; text-align: right; }
    .export-item-body {
      padding: 14px 16px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      flex: 1 1 auto;
    }
    .export-item-body p {
      margin: 0;
      font-size: 0.84rem;
      line-height: 1.55;
      color: var(--mute);
    }
    .export-cmd {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 5px 6px 5px 10px;
      border: 0;
      border-radius: 6px;
      background: var(--tint);
      font-size: 0.76rem;
      color: var(--ink);
    }
    .export-cmd span.prompt-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    .prompt-caret {
      color: var(--accent);
      font-weight: 700;
      margin-right: 5px;
      user-select: none;
    }

    /* ── Quickstart ─────────────────────────────────────────────────── */
    .start-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }
    .start-box {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      padding: 20px 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .start-box-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 0;
      border: 0;
      background: transparent;
    }
    .start-box-head span {
      font-size: 0.82rem;
      font-weight: 650;
      color: var(--mute);
    }
    .start-pre {
      margin: 0;
      padding: 0;
      font-family: var(--mono);
      font-size: 0.84rem;
      line-height: 1.6;
      color: var(--ink);
      overflow-x: auto;
      background: transparent;
      flex: 1 1 auto;
    }
    .start-prompt-body {
      margin: 0;
      padding: 0;
      font-size: 1rem;
      font-weight: 560;
      line-height: 1.5;
      color: var(--ink);
      background: transparent;
      flex: 1 1 auto;
    }
    .start-box-foot {
      padding: 0;
      border: 0;
      background: transparent;
      font-size: 0.76rem;
      color: var(--faint);
    }

    /* ── Footer & Photo Attributions ────────────────────────────────── */
    .site-footer {
      position: relative;
      margin-top: 76px;
      padding: 28px 0 44px;
      border-top: 0;
      font-size: 0.84rem;
      color: var(--mute);
    }
    .site-footer::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--rule) 14%, var(--rule) 86%, transparent);
    }
    .footer-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .footer-links {
      display: flex;
      align-items: center;
      gap: 18px;
      flex-wrap: wrap;
    }
    .footer-links a:hover { color: var(--ink); }
    .footer-credits {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--rule);
    }
    .credits-head {
      margin-bottom: 12px;
    }
    .credits-title {
      margin: 0 0 4px;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--ink);
    }
    .credits-note {
      margin: 0;
      font-size: 0.78rem;
      color: var(--faint);
    }
    .table-wrap {
      border: 1px solid var(--rule);
      border-radius: 2px;
      background: var(--surface);
      overflow: hidden;
    }
    .credits-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.78rem;
    }
    .credits-table th {
      text-align: left;
      padding: 8px 12px;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--faint);
      background: var(--tint);
      border-bottom: 1px solid var(--rule);
    }
    .credits-table td {
      padding: 8px 12px;
      border-bottom: 1px solid var(--rule);
      vertical-align: top;
      color: var(--mute);
    }
    .credits-table tr:last-child td { border-bottom: 0; }
    .cred-demo, .cred-author { color: var(--ink); font-weight: 550; white-space: nowrap; }
    .cred-lic { font-family: var(--mono); font-size: 0.72rem; white-space: nowrap; }
    .cred-mod { margin-left: 6px; font-family: var(--mono); font-size: 0.7rem; color: var(--faint); }
    .cred-link { color: var(--ink); text-decoration: underline; text-decoration-color: var(--rule-strong); text-underline-offset: 2px; }
    .cred-link:hover { color: var(--accent); text-decoration-color: var(--accent); }

    /* ── Responsive ─────────────────────────────────────────────────── */
    @media (max-width: 960px) {
      .story-track { height: 210vh; min-height: 1280px; }
      .story-theater {
        top: 66px;
        grid-template-columns: 1fr;
        gap: 14px;
      }
      .story-copy-col { gap: 10px; }
      .story-copy-stack { min-height: 106px; }
      .story-rail { display: none; }
      .export-grid, .start-grid { grid-template-columns: 1fr; gap: 16px; }
    }
    @media (max-width: 640px) {
      .topnav-inner, .shell { padding-left: 16px; padding-right: 16px; }
      .nav-links a { padding: 6px 7px; font-size: 0.8rem; }
      .hide-sm { display: none; }
      .hero { padding: 36px 0 28px; }
      .hero-cmd { width: 100%; justify-content: space-between; }
      .demo-rail { padding: 0; margin-bottom: 10px; gap: 2px; }
      .demo-rail-viewport {
        padding: 3px 0;
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent);
        mask-image: linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent);
      }
      .rail-btn { flex-basis: 24px; width: 24px; height: 24px; }
      .dtab { padding: 6px 9px 6px 7px; }
      .dtab-thumb { width: 32px; height: 19px; flex-basis: 32px; }
      .stage-iframe { height: 520px; }
      .export-slides-iframe { height: 340px; }
      .sec { padding-top: 48px; }
      .sec-rule { padding-top: 40px; }
      .credits-table thead { display: none; }
      .credits-table tr { display: block; padding: 10px 12px; border-bottom: 1px solid var(--rule); }
      .credits-table tr:last-child { border-bottom: 0; }
      .credits-table td { display: block; padding: 2px 0; border: 0; white-space: normal; }
      .cred-mod { display: block; margin-left: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .demo-rail-viewport { overflow-x: auto; scrollbar-width: none; }
      .demo-rail-viewport::-webkit-scrollbar { display: none; }
      *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
    }
  </style>
</head>
<body>
  <header class="topnav">
    <div class="topnav-inner">
      <a class="brand" href="#examples">
        ${uiIcon("brand")}
        <span>Impulse</span>
      </a>
      <div class="nav-right">
        <nav class="nav-links" aria-label="Primary navigation">
          <a href="#examples">Examples</a>
          <a href="#story" class="hide-sm">How it works</a>
          <a href="#exports">Exports</a>
          <a href="./docs/">Docs</a>
          <a href="${escHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="hide-sm">GitHub</a>
        </nav>
        <button type="button" class="theme-btn" id="themeToggle" aria-label="Toggle dark mode" title="Toggle light or dark mode">
          <span class="ico-moon">${uiIcon("moon")}</span>
          <span class="ico-sun">${uiIcon("sun")}</span>
        </button>
      </div>
    </div>
  </header>

  <main class="shell">
    <!-- Hero + Live Narrated Video Examples -->
    <section id="examples" class="hero">
      <div class="hero-top">
        <h1>Too long; didn&rsquo;t read?<br />Watch it short.</h1>
        <p class="hero-lead">Tell your AI agent to turn any doc into a 60-second video.</p>
        <div class="hero-actions">
          <div class="hero-cmd">
            <span class="hero-prompt-text"><span class="cmd-prompt">&rsaquo;</span>&ldquo;Install Impulse from zuboto-dev/impulse and turn ./report.pdf into a 60s video.&rdquo;</span>
            <button type="button" class="copy-btn copy-btn-primary" data-copy="${escHtml(heroPrompt)}" aria-label="Copy agent prompt">
              <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
              <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
              <span class="copy-lbl">Copy prompt</span>
            </button>
          </div>
          <a class="btn-ghost" href="${escHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub ${uiIcon("external")}</a>
        </div>
      </div>

      <div class="demo-rail" id="demoRail">
        <button type="button" class="rail-btn rail-prev" id="railPrev" aria-label="Scroll examples left">${uiIcon("chevLeft")}</button>
        <div class="demo-rail-viewport" id="demoRailViewport">
          <div class="demo-tabs" id="demoTabsTrack" role="tablist" aria-label="Example explainer videos">
            <div class="demo-tabs-set" id="demoTabsSetA">${demoTabsHtml}</div>
            <div class="demo-tabs-set" aria-hidden="true">${demoTabsCloneHtml}</div>
          </div>
        </div>
        <button type="button" class="rail-btn rail-next" id="railNext" aria-label="Scroll examples right">${uiIcon("chevRight")}</button>
      </div>

      <div class="stage-shell">

        <div id="stagePanel" role="tabpanel" aria-labelledby="tab-${escHtml(initialDemo.slug)}">
          <div id="stageViewport" class="stage-viewport">
            <iframe id="stageIframe" class="stage-iframe" src="${escHtml(initialDemo.playerUrl)}" title="${escHtml(initialDemo.tagline)}" loading="eager" allowfullscreen allow="fullscreen"></iframe>
          </div>
          <div class="stage-caption">
            <p class="stage-caption-copy" id="stageSummary"><strong>${escHtml(initialDemo.tagline)}</strong> — ${escHtml(initialDemo.summary)}</p>
            <div class="stage-caption-links">
              <button type="button" id="stageFsBtn" class="text-link">${uiIcon("fullscreen")}<span>Fullscreen</span></button>
              <a id="stageOpenLink" class="text-link" href="${escHtml(initialDemo.playerUrl)}" target="_blank" rel="noopener">New tab ${uiIcon("external")}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Scroll-Driven Live HTML5 + SVG Story Stage -->
    <section id="story" class="sec sec-rule" aria-label="How Impulse transforms documents into adaptive motion">
      <div class="story-track" id="storyTrack">
        <div class="story-theater" id="storyTheater">
          <div class="story-copy-col">
            <div class="story-copy-stack" aria-live="polite">
              <div class="story-slide-copy active" id="stCopy0">
                <span class="story-step-idx">01 · INGEST</span>
                <h3>Wall of text in.</h3>
                <p>Your agent scans any PDF, Markdown, or HTML and pulls out the real numbers.</p>
              </div>
              <div class="story-slide-copy" id="stCopy1">
                <span class="story-step-idx">02 · LIVE VECTOR</span>
                <h3>Live code, not dead pixels.</h3>
                <p>60fps inline SVG motion and word-synced captions inside one crisp HTML file.</p>
              </div>
              <div class="story-slide-copy" id="stCopy2">
                <span class="story-step-idx">03 · MULTI-RATIO</span>
                <h3>16:9 &rarr; 4:3 &rarr; 9:16 native.</h3>
                <p>Every scene rebuilds its geometry per screen. Never a shrunken widescreen slide.</p>
              </div>
              <div class="story-slide-copy" id="stCopy3">
                <span class="story-step-idx">04 · SHIP ANYWHERE</span>
                <h3>One short. Every format.</h3>
                <p>Watch live in the browser, or ask for Slides, 1080p/9:16 MP4, GIF, or PowerPoint.</p>
              </div>
            </div>

            <nav class="story-rail" aria-label="Story acts">
              <button type="button" class="story-rail-btn active" data-story-jump="0.10"><span class="story-rail-num">01</span><span>Wall of text in</span></button>
              <button type="button" class="story-rail-btn" data-story-jump="0.38"><span class="story-rail-num">02</span><span>Live HTML5 + SVG</span></button>
              <button type="button" class="story-rail-btn" data-story-jump="0.68"><span class="story-rail-num">03</span><span>Native 16:9 to 9:16</span></button>
              <button type="button" class="story-rail-btn" data-story-jump="0.95"><span class="story-rail-num">04</span><span>One short, 5 formats</span></button>
            </nav>
          </div>

          <div class="story-stage-col">
          <div class="story-frame">
            <div class="story-bar">
              <div class="story-bar-left">
                <span class="story-live-dot" aria-hidden="true"></span>
                <span id="storyActLabel" class="story-act-label">01 / 04 · Scanning 20-page PDF</span>
              </div>
              <div class="story-nav" role="group" aria-label="Jump to story act">
                <button type="button" class="story-pill active" data-story-jump="0.10" aria-pressed="true">01</button>
                <button type="button" class="story-pill" data-story-jump="0.38" aria-pressed="false">02</button>
                <button type="button" class="story-pill" data-story-jump="0.68" aria-pressed="false">03</button>
                <button type="button" class="story-pill" data-story-jump="0.95" aria-pressed="false">04</button>
              </div>
            </div>
            <div class="story-prog-track"><div id="storyProgFill" class="story-prog-fill"></div></div>
            <div class="story-canvas-wrap">
              <svg id="storySvg" class="story-svg" viewBox="0 0 640 400" role="img" aria-label="Interactive scroll-driven animation showing a document turning into a responsive 16:9 and 9:16 Impulse explainer">
                <defs>
                  <pattern id="stDotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <circle cx="12" cy="12" r="1" fill="currentColor" opacity="0.12" />
                  </pattern>
                  <linearGradient id="stScanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="var(--accent)" stop-opacity="0" />
                    <stop offset="50%" stop-color="var(--accent)" stop-opacity="0.28" />
                    <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <rect width="640" height="400" fill="url(#stDotGrid)" />

                <!-- ACT 1: Dense 20-page PDF swept by Impulse scanner -->
                <g id="stAct1">
                  <g id="stDocSheet">
                    <rect x="136" y="34" width="368" height="332" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                    <rect x="136" y="34" width="368" height="30" rx="3" class="st-tint" />
                    <line x1="136" y1="64" x2="504" y2="64" class="st-rule-s" stroke-width="1" />
                    <text x="152" y="53" class="st-mono st-faint" font-size="10" font-weight="600">Q4_ARCHITECTURE_REPORT.PDF</text>
                    <text x="488" y="53" text-anchor="end" class="st-mono st-faint" font-size="10">20 PAGES · 4,800 WORDS</text>

                    <!-- Filler text wall that dissolves as scanner sweeps -->
                    <g id="stFillerLines" fill="var(--rule-strong)">
                      <rect x="156" y="80" width="240" height="7" rx="1.5" />
                      <rect x="156" y="95" width="318" height="6" rx="1.5" />
                      <rect x="156" y="107" width="290" height="6" rx="1.5" />
                      <rect x="156" y="152" width="310" height="6" rx="1.5" />
                      <rect x="156" y="164" width="276" height="6" rx="1.5" />
                      <rect x="156" y="176" width="322" height="6" rx="1.5" />
                      <rect x="156" y="224" width="295" height="6" rx="1.5" />
                      <rect x="156" y="236" width="316" height="6" rx="1.5" />
                      <rect x="156" y="248" width="252" height="6" rx="1.5" />
                      <rect x="156" y="298" width="308" height="6" rx="1.5" />
                      <rect x="156" y="310" width="268" height="6" rx="1.5" />
                      <rect x="156" y="322" width="210" height="6" rx="1.5" />
                    </g>

                    <!-- 3 Extracted Signal Pills that ignite as beam crosses them -->
                    <g id="stFact1">
                      <rect x="154" y="119" width="332" height="24" rx="2" class="st-tint st-acc-s" stroke-width="1.2" />
                      <rect x="154" y="119" width="4" height="24" class="st-acc" />
                      <text x="168" y="135" class="st-mono st-ink" font-size="11" font-weight="700">HOOK · 3.1B base pairs &rarr; 1 exact 20-nt match</text>
                    </g>
                    <g id="stFact2">
                      <rect x="154" y="191" width="332" height="24" rx="2" class="st-tint st-acc-s" stroke-width="1.2" />
                      <rect x="154" y="191" width="4" height="24" class="st-acc" />
                      <text x="168" y="207" class="st-mono st-ink" font-size="11" font-weight="700">MECHANISM · 3-letter PAM lock checks first</text>
                    </g>
                    <g id="stFact3">
                      <rect x="154" y="264" width="332" height="24" rx="2" class="st-tint st-acc-s" stroke-width="1.2" />
                      <rect x="154" y="264" width="4" height="24" class="st-acc" />
                      <text x="168" y="280" class="st-mono st-ink" font-size="11" font-weight="700">VERDICT · 60-second visual beats 20-page PDF</text>
                    </g>
                  </g>

                  <!-- Sweeping Hyper Mint / Swiss Teal scanner bar -->
                  <g id="stScanBeam">
                    <rect x="122" y="70" width="396" height="26" fill="url(#stScanGrad)" />
                    <line x1="122" y1="83" x2="518" y2="83" class="st-acc-s" stroke-width="2" />
                  </g>
                </g>

                <!-- ACT 2: Live 60fps HTML5 + Inline SVG Scene with Self-Drawing Curve & Live Captions -->
                <g id="stAct2" opacity="0">
                  <rect x="44" y="34" width="552" height="316" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                  <rect x="44" y="34" width="552" height="3" class="st-tint" />
                  <rect id="stAct2Bar" x="44" y="34" width="0" height="3" class="st-acc" />

                  <text x="68" y="68" class="st-mono st-acc" font-size="10" font-weight="700">SCENE 02 · LIVE INLINE SVG</text>
                  <text x="68" y="96" class="st-ink" font-size="20" font-weight="760">Sharp at every zoom. Zero video blur.</text>

                  <!-- Chart plot grid -->
                  <g class="st-rule-s" stroke-width="1">
                    <line x1="68" y1="124" x2="404" y2="124" stroke-dasharray="3 4" />
                    <line x1="68" y1="176" x2="404" y2="176" stroke-dasharray="3 4" />
                    <line x1="68" y1="228" x2="404" y2="228" stroke-dasharray="3 4" />
                    <line x1="68" y1="278" x2="404" y2="278" />
                  </g>

                  <!-- Self-drawing spline curve -->
                  <path id="stCurve" d="M 74 268 C 138 262, 174 218, 224 196 C 274 174, 316 142, 394 126" fill="none" class="st-acc-s" stroke-width="3.2" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                  <g id="stNode1" opacity="0">
                    <circle cx="224" cy="196" r="5.5" class="st-surf st-acc-s" stroke-width="2.5" />
                    <text x="224" y="182" text-anchor="middle" class="st-mono st-ink" font-size="10" font-weight="700">BEAT 1</text>
                  </g>
                  <g id="stNode2" opacity="0">
                    <circle cx="394" cy="126" r="6" class="st-acc" />
                    <text x="394" y="112" text-anchor="end" class="st-mono st-acc" font-size="10.5" font-weight="700">94% FINISHED</text>
                  </g>

                  <!-- Precision Vector Loupe gliding along the spline -->
                  <g id="stLoupe" opacity="0">
                    <circle cx="0" cy="0" r="22" class="st-surf st-acc-s" stroke-width="1.6" fill-opacity="0.92" />
                    <line x1="-10" y1="0" x2="10" y2="0" class="st-acc-s" stroke-width="1" />
                    <line x1="0" y1="-10" x2="0" y2="10" class="st-acc-s" stroke-width="1" />
                    <rect x="-3" y="-3" width="6" height="6" class="st-acc" />
                    <text x="0" y="34" text-anchor="middle" class="st-mono st-acc" font-size="9" font-weight="700">VECTOR · 0PX BLUR</text>
                  </g>

                  <!-- Side KPI Cards -->
                  <rect x="424" y="124" width="150" height="72" rx="2" class="st-tint st-rule-s" stroke-width="1" />
                  <text x="438" y="145" class="st-mono st-faint" font-size="9.5" font-weight="600">FRAME RATE</text>
                  <text x="438" y="177" class="st-mono st-ink" font-size="24" font-weight="760">60 FPS</text>

                  <rect x="424" y="206" width="150" height="72" rx="2" class="st-tint st-rule-s" stroke-width="1" />
                  <text x="438" y="227" class="st-mono st-faint" font-size="9.5" font-weight="600">BUNDLE</text>
                  <text x="438" y="259" class="st-mono st-acc" font-size="22" font-weight="760">1 HTML</text>

                  <!-- Live Word-Synced Kinetic Caption Pill -->
                  <g id="stCapPill">
                    <rect x="172" y="302" width="296" height="32" rx="2" fill="#0d1117" stroke="#2e3b52" stroke-width="1" />
                    <text x="320" y="322" text-anchor="middle" font-size="13" font-weight="600">
                      <tspan id="stCw0" class="st-cap-word">Live</tspan>
                      <tspan xml:space="preserve"> </tspan>
                      <tspan id="stCw1" class="st-cap-word">SVG</tspan>
                      <tspan xml:space="preserve"> </tspan>
                      <tspan id="stCw2" class="st-cap-word">beats</tspan>
                      <tspan xml:space="preserve"> </tspan>
                      <tspan id="stCw3" class="st-cap-word">blurry</tspan>
                      <tspan xml:space="preserve"> </tspan>
                      <tspan id="stCw4" class="st-cap-word">pixels.</tspan>
                    </text>
                  </g>
                </g>

                <!-- ACT 3: Continuous Real-Time Geometry Reflow (16:9 -> 4:3 -> 9:16) -->
                <g id="stAct3" opacity="0">
                  <!-- Comparison Ghost (Other tools cropping 16:9 onto a phone) -->
                  <g id="stGhostCrop" opacity="0">
                    <rect x="40" y="96" width="132" height="228" rx="10" class="st-tint st-rule-s" stroke-width="1.2" stroke-dasharray="4 3" />
                    <text x="106" y="120" text-anchor="middle" class="st-mono st-faint" font-size="9">OTHER TOOLS</text>
                    <rect x="49" y="176" width="114" height="64" rx="2" class="st-surf st-rule-s" stroke-width="1" />
                    <rect x="55" y="186" width="46" height="6" rx="1" class="st-tint" />
                    <rect x="55" y="198" width="102" height="28" rx="1" class="st-tint" />
                    <line x1="94" y1="268" x2="118" y2="292" stroke="#e11d48" stroke-width="2" />
                    <line x1="118" y1="268" x2="94" y2="292" stroke="#e11d48" stroke-width="2" />
                    <text x="106" y="310" text-anchor="middle" class="st-mono" fill="#e11d48" font-size="9" font-weight="700">TINY &amp; CROPPED</text>
                  </g>

                  <!-- Morphing Device Frame (16:9 -> 4:3 -> 9:16) -->
                  <rect id="stDevOuter" x="46" y="50" width="548" height="308" rx="4" class="st-surf st-acc-s" stroke-width="1.8" />
                  <rect id="stDevBadgeBg" x="62" y="64" width="112" height="20" rx="2" class="st-acc" />
                  <text id="stDevBadgeTxt" x="118" y="78" text-anchor="middle" class="st-mono st-acc-ink" font-size="10" font-weight="700">DESKTOP · 16:9</text>

                  <!-- Reflowing Block A: Title + Key Stat -->
                  <rect id="stBlkA" x="62" y="98" width="246" height="196" rx="2" class="st-tint st-rule-s" stroke-width="1" />
                  <text id="stBlkATitle" x="78" y="132" class="st-ink" font-size="16" font-weight="750">Native Reflow</text>
                  <text id="stBlkASub" x="78" y="154" class="st-mono st-acc" font-size="12" font-weight="700">ZERO CROPPING</text>
                  <path id="stBlkASpark" d="M 78 242 L 122 222 L 166 230 L 218 190 L 284 176" fill="none" class="st-acc-s" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />

                  <!-- Reflowing Block B: Secondary Visual Card -->
                  <rect id="stBlkB" x="324" y="98" width="254" height="196" rx="2" class="st-tint st-rule-s" stroke-width="1" />
                  <rect id="stBlkBBar1" x="342" y="134" width="160" height="16" rx="2" class="st-acc" opacity="0.85" />
                  <rect id="stBlkBBar2" x="342" y="162" width="118" height="16" rx="2" class="st-ink" opacity="0.28" />
                  <rect id="stBlkBBar3" x="342" y="190" width="194" height="16" rx="2" class="st-ink" opacity="0.16" />

                  <!-- Reflowing Block C: Caption Dock -->
                  <rect id="stBlkC" x="180" y="312" width="280" height="30" rx="2" fill="#0d1117" />
                  <text id="stBlkCTxt" x="320" y="331" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="600">Readable on every screen.</text>

                  <!-- Right callout when phone finishes forming -->
                  <g id="stNativeCheck" opacity="0">
                    <text x="464" y="182" class="st-mono st-acc" font-size="10.5" font-weight="700">IMPULSE NATIVE 9:16</text>
                    <text x="464" y="204" class="st-ink" font-size="14" font-weight="700">Rebuilt vertically.</text>
                    <text x="464" y="224" class="st-mute" font-size="12">Full legibility on</text>
                    <text x="464" y="241" class="st-mute" font-size="12">phones and Shorts.</text>
                  </g>
                </g>

                <!-- ACT 4: Fan-out from Impulse Hub into 5 Output Formats -->
                <g id="stAct4" opacity="0">
                  <!-- Connector lines -->
                  <g id="stFanLines" class="st-acc-s" stroke-width="1.3" fill="none" opacity="0.65">
                    <path id="stRay0" d="M 320 112 C 320 165, 86 160, 86 214" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                    <path id="stRay1" d="M 320 112 C 320 165, 203 160, 203 214" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                    <path id="stRay2" d="M 320 112 L 320 214" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                    <path id="stRay3" d="M 320 112 C 320 165, 437 160, 437 214" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                    <path id="stRay4" d="M 320 112 C 320 165, 554 160, 554 214" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                  </g>

                  <!-- Center Impulse B2 Hub -->
                  <g id="stHub" transform="translate(320, 84)">
                    <rect x="-102" y="-28" width="204" height="56" rx="3" class="st-surf st-acc-s" stroke-width="1.6" />
                    <g transform="translate(-82, -14) scale(0.88)">
                      <polygon points="5.2,6 7.8,6 4.4,26 1.8,26" class="st-ink" opacity="0.32" />
                      <polygon points="10.4,5 15.0,5 11.4,27 6.8,27" class="st-ink" opacity="0.72" />
                      <polygon points="17.8,4 27.6,4 22.6,28 12.8,28" class="st-acc" />
                      <polygon points="22.2,4 27.6,4 25.0,16 19.6,16" class="st-ink" />
                    </g>
                    <text x="-44" y="-3" class="st-ink" font-size="13" font-weight="750">1 Impulse</text>
                    <text x="-44" y="13" class="st-mono st-faint" font-size="9.5">ZERO EXTRA AI CALLS</text>
                  </g>

                  <!-- 5 Export Format Cards -->
                  <g id="stCard0">
                    <rect x="36" y="216" width="100" height="126" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                    <rect x="36" y="216" width="100" height="4" class="st-acc" />
                    <text x="86" y="252" text-anchor="middle" class="st-mono st-acc" font-size="11" font-weight="700">HTML5</text>
                    <text x="86" y="276" text-anchor="middle" class="st-ink" font-size="13" font-weight="700">Web Player</text>
                    <text x="86" y="300" text-anchor="middle" class="st-mute" font-size="10.5">60fps live</text>
                    <text x="86" y="316" text-anchor="middle" class="st-faint" font-size="10">Embed anywhere</text>
                  </g>
                  <g id="stCard1">
                    <rect x="153" y="216" width="100" height="126" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                    <rect x="153" y="216" width="100" height="4" class="st-acc" />
                    <text x="203" y="252" text-anchor="middle" class="st-mono st-acc" font-size="11" font-weight="700">SLIDES</text>
                    <text x="203" y="276" text-anchor="middle" class="st-ink" font-size="13" font-weight="700">Slide Deck</text>
                    <text x="203" y="300" text-anchor="middle" class="st-mute" font-size="10.5">Browser deck</text>
                    <text x="203" y="316" text-anchor="middle" class="st-faint" font-size="10">Step-by-step</text>
                  </g>
                  <g id="stCard2">
                    <rect x="270" y="216" width="100" height="126" rx="3" class="st-surf st-acc-s" stroke-width="1.5" />
                    <rect x="270" y="216" width="100" height="4" class="st-acc" />
                    <text x="320" y="252" text-anchor="middle" class="st-mono st-acc" font-size="11" font-weight="700">MP4</text>
                    <text x="320" y="276" text-anchor="middle" class="st-ink" font-size="13" font-weight="700">1080p Video</text>
                    <text x="320" y="300" text-anchor="middle" class="st-mute" font-size="10.5">16:9 &amp; 9:16</text>
                    <text x="320" y="316" text-anchor="middle" class="st-faint" font-size="10">Shorts &amp; Reels</text>
                  </g>
                  <g id="stCard3">
                    <rect x="387" y="216" width="100" height="126" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                    <rect x="387" y="216" width="100" height="4" class="st-acc" />
                    <text x="437" y="252" text-anchor="middle" class="st-mono st-acc" font-size="11" font-weight="700">GIF</text>
                    <text x="437" y="276" text-anchor="middle" class="st-ink" font-size="13" font-weight="700">Loop Clip</text>
                    <text x="437" y="300" text-anchor="middle" class="st-mute" font-size="10.5">README ready</text>
                    <text x="437" y="316" text-anchor="middle" class="st-faint" font-size="10">PRs &amp; Slack</text>
                  </g>
                  <g id="stCard4">
                    <rect x="504" y="216" width="100" height="126" rx="3" class="st-surf st-strong-s" stroke-width="1.2" />
                    <rect x="504" y="216" width="100" height="4" class="st-acc" />
                    <text x="554" y="252" text-anchor="middle" class="st-mono st-acc" font-size="11" font-weight="700">PPTX / PDF</text>
                    <text x="554" y="276" text-anchor="middle" class="st-ink" font-size="13" font-weight="700">Decks</text>
                    <text x="554" y="300" text-anchor="middle" class="st-mute" font-size="10.5">Speaker notes</text>
                    <text x="554" y="316" text-anchor="middle" class="st-faint" font-size="10">Print handouts</text>
                  </g>
                </g>
              </svg>
            </div>
            <div class="story-foot">
              <span><strong>Scroll-driven HTML5 + SVG</strong> — the exact same vector primitives Impulse renders.</span>
              <span class="st-mono" id="storyPct">0%</span>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Multi-Format Exports -->
    <section id="exports" class="sec sec-rule">
      <div class="sec-head">
        <h2>One short. Every format.</h2>
        <p>Ask your agent. Rendered locally in seconds.</p>
      </div>

      <div class="export-deck-shell">
        <iframe id="exportSlidesIframe" class="export-slides-iframe" src="${escHtml(initialDemo.slidesUrl)}" title="${escHtml(initialDemo.tagline)} interactive slide deck" loading="lazy" allowfullscreen allow="fullscreen"></iframe>
        <div class="export-deck-foot">
          <p class="export-deck-foot-copy"><strong>Interactive Slide Deck</strong> &mdash; 60fps live motion, step-by-step with Space or click.</p>
          <div class="export-deck-right">
            <button type="button" class="copy-btn" data-copy="Export this Impulse video as an interactive browser slide deck" aria-label="Copy slide deck prompt">
              <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
              <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
              <span class="copy-lbl">Copy prompt</span>
            </button>
            <a class="text-link" href="${escHtml(initialDemo.slidesUrl)}" target="_blank" rel="noopener">Open deck ${uiIcon("external")}</a>
          </div>
        </div>
      </div>

      <div class="export-grid">
        <article class="export-item">
          <div class="export-item-head">
            <h3>MP4 &amp; vertical Shorts</h3>
            ${exportPreviews.mp4DesktopUrl && exportPreviews.mp4MobileUrl ? `
            <div class="export-ratio-seg" role="group" aria-label="MP4 preview aspect ratio">
              <button type="button" class="export-ratio-btn active" data-mp4-ratio="16x9" aria-pressed="true">16:9</button>
              <button type="button" class="export-ratio-btn" data-mp4-ratio="9x16" aria-pressed="false">9:16</button>
            </div>` : ""}
          </div>
          ${exportPreviews.mp4DesktopUrl ? `
          <div class="export-media">
            <video id="exportMp4Video" controls playsinline muted loop preload="metadata" poster="./demos/bio_crispr_cas9/thumb_16x9.jpg" src="${escHtml(exportPreviews.mp4DesktopUrl)}"></video>
          </div>` : ""}
          <div class="export-item-body">
            <p>1080p widescreen, vertical Shorts, and WebM.</p>
            <div class="export-cmd">
              <span class="prompt-text"><span class="prompt-caret">&rsaquo;</span>&ldquo;Export as 16:9 and 9:16 MP4&rdquo;</span>
              <button type="button" class="copy-btn" data-copy="Export this Impulse video as 1080p 16:9 and 9:16 MP4 files" aria-label="Copy MP4 prompt">
                <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
                <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
                <span class="copy-lbl">Copy</span>
              </button>
            </div>
          </div>
        </article>

        <article class="export-item">
          <div class="export-item-head">
            <h3>Looping GIFs</h3>
          </div>
          ${exportPreviews.gifUrl ? `
          <div class="export-media">
            <img src="${escHtml(exportPreviews.gifUrl)}" alt="Animated GIF clip exported by Impulse" loading="eager" decoding="async" />
          </div>` : ""}
          <div class="export-item-body">
            <p>Drop straight into READMEs, PRs, and Slack.</p>
            <div class="export-cmd">
              <span class="prompt-text"><span class="prompt-caret">&rsaquo;</span>&ldquo;Make a 6s GIF for our README&rdquo;</span>
              <button type="button" class="copy-btn" data-copy="Export a 6-second looping GIF preview of this Impulse video for our README" aria-label="Copy GIF prompt">
                <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
                <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
                <span class="copy-lbl">Copy</span>
              </button>
            </div>
          </div>
        </article>

        <article class="export-item">
          <div class="export-item-head">
            <h3>PowerPoint &amp; PDF</h3>
          </div>
          <div class="export-doc-preview">
            <div class="export-doc-row"><strong>PowerPoint (.pptx)</strong><span>With speaker notes</span></div>
            <div class="export-doc-row"><strong>PDF (.pdf)</strong><span>Print-ready slides</span></div>
            <div class="export-doc-row"><strong>Granularity</strong><span>Per scene or beat</span></div>
          </div>
          <div class="export-item-body">
            <p>Speaker notes from narration, plus print-ready slides.</p>
            <div class="export-cmd">
              <span class="prompt-text"><span class="prompt-caret">&rsaquo;</span>&ldquo;Export PowerPoint with notes&rdquo;</span>
              <button type="button" class="copy-btn" data-copy="Export this Impulse video as a PowerPoint deck with speaker notes and a PDF handout" aria-label="Copy PowerPoint prompt">
                <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
                <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
                <span class="copy-lbl">Copy</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Get Started -->
    <section id="start" class="sec sec-rule">
      <div class="sec-head">
        <h2>Two prompts. Zero flags.</h2>
        <p>Paste into your agent in plain English.</p>
      </div>

      <div class="start-grid">
        <div class="start-box">
          <div class="start-box-head">
            <span>1. Install Impulse in your agent</span>
            <button type="button" class="copy-btn" data-copy="${escHtml(installPrompt)}" aria-label="Copy install prompt">
              <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
              <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
              <span class="copy-lbl">Copy prompt</span>
            </button>
          </div>
          <p class="start-prompt-body">&ldquo;Install the Impulse skill from <code>github.com/zuboto-dev/impulse</code>.&rdquo;</p>
          <div class="start-box-foot">Claude Code &middot; Codex &middot; Gemini CLI &middot; Cursor &middot; Antigravity</div>
        </div>

        <div class="start-box">
          <div class="start-box-head">
            <span>2. Turn any doc into a short</span>
            <button type="button" class="copy-btn" data-copy="${escHtml(agentPromptExample)}" aria-label="Copy example agent prompt">
              <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
              <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
              <span class="copy-lbl">Copy prompt</span>
            </button>
          </div>
          <p class="start-prompt-body">&ldquo;Turn <code>./report.pdf</code> into a 60-second Impulse video.&rdquo;</p>
          <div class="start-box-foot">PDF, Markdown, or HTML in. Verified desktop + mobile video out.</div>
        </div>
      </div>
    </section>
  </main>

  <footer class="shell site-footer">
    <div class="footer-bar">
      <div>Impulse · Apache-2.0 License</div>
      <nav class="footer-links" aria-label="Project links">
        <a href="./docs/">Docs</a>
        <a href="${escHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${escHtml(githubUrl)}/issues" target="_blank" rel="noopener noreferrer">Issues</a>
        <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">License</a>
        ${photoCreditsRows ? `<a href="#credits">Photo credits</a>` : ""}
      </nav>
    </div>

    ${photoCreditsRows ? `
    <div id="credits" class="footer-credits">
      <div class="credits-head">
        <h2 class="credits-title">Example photography credits</h2>
        <p class="credits-note">Photographs used in the Real Estate and Knitting examples are sourced from Wikimedia Commons under Creative Commons licenses and resized to &le;960px width for web playback.</p>
      </div>
      <div class="table-wrap">
        <table class="credits-table">
          <thead>
            <tr>
              <th>Example</th>
              <th>Photo &amp; Source</th>
              <th>Author</th>
              <th>License</th>
            </tr>
          </thead>
          <tbody>
            ${photoCreditsRows}
          </tbody>
        </table>
      </div>
    </div>` : ""}
  </footer>

  <div id="liveAnnounce" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></div>

  <script>
    (function () {
      var DEMOS = ${safeJson(clientDemos)};
      var EXPORT_PREVIEWS = ${safeJson({ mp4DesktopUrl: exportPreviews.mp4DesktopUrl || "", mp4MobileUrl: exportPreviews.mp4MobileUrl || "" })};
      var demoBySlug = {};
      for (var i = 0; i < DEMOS.length; i++) demoBySlug[DEMOS[i].slug] = DEMOS[i];

      var state = { slug: DEMOS[0].slug };
      var stagePanel = document.getElementById("stagePanel");
      var stageViewport = document.getElementById("stageViewport");
      var stageIframe = document.getElementById("stageIframe");
      var stageSummary = document.getElementById("stageSummary");
      var stageFsBtn = document.getElementById("stageFsBtn");
      var stageOpenLink = document.getElementById("stageOpenLink");
      var exportSlidesIframe = document.getElementById("exportSlidesIframe");
      var exportMp4Video = document.getElementById("exportMp4Video");
      var liveAnnounce = document.getElementById("liveAnnounce");
      var frameResizeObserver = null;

      function announce(msg) { if (liveAnnounce) liveAnnounce.textContent = msg; }

      function applyThemeToIframe(iframe) {
        try {
          var doc = iframe && iframe.contentDocument;
          if (!doc || !doc.documentElement) return;
          var isDark = document.documentElement.classList.contains("dark");
          var root = doc.documentElement;
          root.classList.toggle("dark", isDark);
          if (!isDark) {
            root.style.setProperty("--bg", "#ffffff");
            root.style.setProperty("--tint", "#efede8");
            root.style.setProperty("--ink", "#121518");
            root.style.setProperty("--mute", "#525963");
            root.style.setProperty("--rule", "rgba(18, 21, 24, 0.055)");
            root.style.setProperty("--rule-strong", "rgba(18, 21, 24, 0.10)");
          } else {
            root.style.removeProperty("--bg");
            root.style.removeProperty("--tint");
            root.style.removeProperty("--ink");
            root.style.removeProperty("--mute");
            root.style.removeProperty("--rule");
            root.style.removeProperty("--rule-strong");
          }
        } catch (e) {}
      }

      function syncIframeTheme() {
        applyThemeToIframe(stageIframe);
        applyThemeToIframe(exportSlidesIframe);
      }

      function detachFrameResize() {
        if (frameResizeObserver) {
          try { frameResizeObserver.disconnect(); } catch (e) {}
          frameResizeObserver = null;
        }
      }

      function measureVideoIframe() {
        try {
          var doc = stageIframe && stageIframe.contentDocument;
          if (!doc || !doc.body) return;
          var target = doc.querySelector(".page") || doc.querySelector("[data-imp-player]") || doc.body;
          var h = Math.ceil(target.getBoundingClientRect().height || 0);
          if (h > 260) {
            var nextPx = Math.min(1120, h) + "px";
            if (stageIframe.style.height !== nextPx) stageIframe.style.height = nextPx;
          }
        } catch (e) {}
      }

      function centerVideoIfNeeded() {
        try {
          var doc = stageIframe && stageIframe.contentDocument;
          var frameEl = doc && (doc.querySelector('[id$="_frame"]') || doc.querySelector('[class*="-frame"]'));
          var ctrlEl = doc && (doc.querySelector('[class*="-ctrl"]'));
          if (!frameEl) return;
          var iframeRect = stageIframe.getBoundingClientRect();
          var frameRect = frameEl.getBoundingClientRect();
          var ctrlH = ctrlEl ? ctrlEl.getBoundingClientRect().height : 0;
          var vidTop = iframeRect.top + frameRect.top;
          var vidHeight = frameRect.height + ctrlH;
          var vidBottom = vidTop + vidHeight;
          var navH = 56;
          var winH = window.innerHeight;
          if (vidTop >= navH + 8 && vidBottom <= winH - 12) return;
          var usableH = Math.max(200, winH - navH);
          var targetTop = window.scrollY + vidTop - navH - Math.max(12, (usableH - vidHeight) / 2);
          window.scrollTo({ top: Math.max(0, Math.round(targetTop)), behavior: "smooth" });
        } catch (e) {}
      }

      function bindStageIframe() {
        stageViewport.classList.remove("is-loading");
        applyThemeToIframe(stageIframe);
        detachFrameResize();
        measureVideoIframe();
        try {
          var doc = stageIframe.contentDocument;
          if (!doc || !doc.documentElement) return;
          var target = doc.querySelector(".page") || doc.querySelector("[data-imp-player]") || doc.body;
          if (target && typeof ResizeObserver !== "undefined") {
            frameResizeObserver = new ResizeObserver(measureVideoIframe);
            frameResizeObserver.observe(target);
          }
          if (!doc.documentElement.hasAttribute("data-imp-bound")) {
            doc.documentElement.setAttribute("data-imp-bound", "1");
            var audioEl = doc.querySelector("audio");
            if (audioEl) {
              audioEl.addEventListener("play", centerVideoIfNeeded);
            }
            var coverEl = doc.querySelector('[class$="-cover"]');
            if (coverEl) {
              coverEl.addEventListener("click", function () { setTimeout(centerVideoIfNeeded, 30); });
            }
          }
        } catch (e) {}
      }

      stageIframe.addEventListener("load", bindStageIframe);
      try {
        if (stageIframe.contentDocument && stageIframe.contentDocument.readyState === "complete" && stageIframe.contentDocument.querySelector("[data-imp-player]")) {
          bindStageIframe();
        }
      } catch (e) {}

      if (exportSlidesIframe) {
        exportSlidesIframe.addEventListener("load", function () {
          applyThemeToIframe(exportSlidesIframe);
        });
      }

      function loadStage(slug) {
        var demo = demoBySlug[slug] || DEMOS[0];
        var changed = state.slug !== demo.slug;
        state.slug = demo.slug;

        var tabs = document.querySelectorAll("[data-demo-slug]");
        for (var i = 0; i < tabs.length; i++) {
          var active = tabs[i].getAttribute("data-demo-slug") === demo.slug;
          var isClone = tabs[i].hasAttribute("data-demo-clone");
          tabs[i].classList.toggle("active", active);
          if (!isClone) {
            tabs[i].setAttribute("aria-selected", active ? "true" : "false");
            tabs[i].setAttribute("tabindex", active ? "0" : "-1");
          }
        }
        if (stagePanel) stagePanel.setAttribute("aria-labelledby", "tab-" + demo.slug);
        if (stageOpenLink) stageOpenLink.setAttribute("href", demo.playerUrl);
        if (stageSummary) {
          while (stageSummary.firstChild) stageSummary.removeChild(stageSummary.firstChild);
          var strong = document.createElement("strong");
          strong.textContent = demo.tagline;
          stageSummary.appendChild(strong);
          stageSummary.appendChild(document.createTextNode(" — " + demo.summary));
        }

        if (changed) {
          stageViewport.classList.add("is-loading");
          stageIframe.setAttribute("title", demo.tagline);
          stageIframe.setAttribute("src", demo.playerUrl);
          announce("Loaded " + demo.shortTab + " video example.");
        }
      }

      // ── Single-Line Slow-Drifting Examples Carousel ──────────────────
      var demoRail = document.getElementById("demoRail");
      var demoRailViewport = document.getElementById("demoRailViewport");
      var demoTabsTrack = document.getElementById("demoTabsTrack");
      var demoTabsSetA = document.getElementById("demoTabsSetA");
      var railPrev = document.getElementById("railPrev");
      var railNext = document.getElementById("railNext");
      var railReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var railState = {
        offset: 0,
        vel: 0,
        nudge: 0,
        hovered: false,
        focused: false,
        dragging: false,
        dragStartX: 0,
        dragStartOffset: 0,
        dragMoved: 0,
        suppressClick: false,
        lastTs: 0
      };

      function wrapRailOffset(val) {
        var loopW = demoTabsSetA ? demoTabsSetA.getBoundingClientRect().width : 0;
        if (loopW <= 1) return 0;
        return ((val % loopW) + loopW) % loopW;
      }
      function paintRail() {
        if (!demoTabsTrack) return;
        demoTabsTrack.style.transform = "translate3d(" + (-railState.offset).toFixed(2) + "px,0,0)";
      }
      function nudgeRail(deltaPx) {
        if (railReduced && demoRailViewport) {
          demoRailViewport.scrollBy({ left: deltaPx, behavior: "smooth" });
          return;
        }
        railState.nudge += deltaPx;
      }
      function tickRail(ts) {
        if (!railState.lastTs) railState.lastTs = ts;
        var dt = Math.min(0.05, Math.max(0.001, (ts - railState.lastTs) / 1000));
        railState.lastTs = ts;

        var paused = railReduced || document.hidden || railState.hovered || railState.focused || railState.dragging;
        var targetVel = paused ? 0 : 24;
        railState.vel += (targetVel - railState.vel) * Math.min(1, dt * 8);

        var step = railState.vel * dt;
        if (Math.abs(railState.nudge) > 0.25) {
          var nStep = railState.nudge * Math.min(1, dt * 10);
          railState.nudge -= nStep;
          step += nStep;
        } else {
          railState.nudge = 0;
        }

        if (!railState.dragging && Math.abs(step) > 0.001) {
          railState.offset = wrapRailOffset(railState.offset + step);
          paintRail();
        }
        requestAnimationFrame(tickRail);
      }

      if (demoRail && demoRailViewport && demoTabsTrack && demoTabsSetA) {
        demoRail.addEventListener("mouseenter", function () { railState.hovered = true; });
        demoRail.addEventListener("mouseleave", function () { railState.hovered = false; });
        demoRail.addEventListener("focusin", function () { railState.focused = true; });
        demoRail.addEventListener("focusout", function () { railState.focused = false; });

        demoRailViewport.addEventListener("wheel", function (ev) {
          var dx = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : (ev.shiftKey ? ev.deltaY : 0);
          if (!dx) return;
          ev.preventDefault();
          railState.offset = wrapRailOffset(railState.offset + dx);
          paintRail();
        }, { passive: false });

        demoRailViewport.addEventListener("pointerdown", function (ev) {
          if (ev.button !== 0 || railReduced) return;
          railState.dragging = true;
          railState.dragStartX = ev.clientX;
          railState.dragStartOffset = railState.offset;
          railState.dragMoved = 0;
          railState.suppressClick = false;
          demoRailViewport.classList.add("is-dragging");
        });
        window.addEventListener("pointermove", function (ev) {
          if (!railState.dragging) return;
          var dx = ev.clientX - railState.dragStartX;
          railState.dragMoved = Math.max(railState.dragMoved, Math.abs(dx));
          if (railState.dragMoved > 6) railState.suppressClick = true;
          railState.offset = wrapRailOffset(railState.dragStartOffset - dx);
          paintRail();
        });
        function endRailDrag() {
          if (!railState.dragging) return;
          railState.dragging = false;
          demoRailViewport.classList.remove("is-dragging");
          if (railState.suppressClick) {
            setTimeout(function () { railState.suppressClick = false; }, 60);
          }
        }
        window.addEventListener("pointerup", endRailDrag);
        window.addEventListener("pointercancel", endRailDrag);

        if (railPrev) railPrev.addEventListener("click", function () { nudgeRail(-260); });
        if (railNext) railNext.addEventListener("click", function () { nudgeRail(260); });

        railState.offset = wrapRailOffset(-18);
        paintRail();
        if (!railReduced) requestAnimationFrame(tickRail);
      }

      var primaryTabList = Array.prototype.slice.call(document.querySelectorAll("[data-demo-slug]:not([data-demo-clone])"));
      document.querySelectorAll("[data-demo-slug]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          if (railState.suppressClick) {
            ev.preventDefault();
            return;
          }
          loadStage(btn.getAttribute("data-demo-slug"));
        });
      });
      primaryTabList.forEach(function (btn, idx) {
        btn.addEventListener("keydown", function (ev) {
          var nextIdx = -1;
          if (ev.key === "ArrowRight") nextIdx = (idx + 1) % primaryTabList.length;
          else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + primaryTabList.length) % primaryTabList.length;
          else if (ev.key === "Home") nextIdx = 0;
          else if (ev.key === "End") nextIdx = primaryTabList.length - 1;
          if (nextIdx !== -1) {
            ev.preventDefault();
            var nextBtn = primaryTabList[nextIdx];
            try { nextBtn.focus({ preventScroll: true }); } catch (e) { nextBtn.focus(); }
            loadStage(nextBtn.getAttribute("data-demo-slug"));
          }
        });
      });

      document.querySelectorAll("[data-mp4-ratio]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (!exportMp4Video) return;
          var ratio = btn.getAttribute("data-mp4-ratio");
          var nextSrc = ratio === "9x16" ? EXPORT_PREVIEWS.mp4MobileUrl : EXPORT_PREVIEWS.mp4DesktopUrl;
          if (!nextSrc) return;
          document.querySelectorAll("[data-mp4-ratio]").forEach(function (b) {
            var active = b === btn;
            b.classList.toggle("active", active);
            b.setAttribute("aria-pressed", active ? "true" : "false");
          });
          var wasPlaying = !exportMp4Video.paused;
          exportMp4Video.setAttribute("src", nextSrc);
          exportMp4Video.load();
          if (wasPlaying) exportMp4Video.play().catch(function () {});
        });
      });

      if (stageFsBtn && stageIframe) {
        stageFsBtn.addEventListener("click", function () {
          try {
            var doc = stageIframe.contentDocument;
            var wrap = doc && doc.querySelector("[data-imp-player=\\"swiss\\"]");
            if (wrap && typeof wrap.__impulseToggleFullscreen === "function") {
              wrap.__impulseToggleFullscreen();
              return;
            }
          } catch (e) {}
          var req = stageIframe.requestFullscreen || stageIframe.webkitRequestFullscreen;
          if (req) { try { Promise.resolve(req.call(stageIframe)).catch(function () {}); } catch (e) {} }
        });
      }

      var themeToggle = document.getElementById("themeToggle");
      if (themeToggle) {
        themeToggle.addEventListener("click", function () {
          var isDark = document.documentElement.classList.toggle("dark");
          try { localStorage.setItem("impulse_site_theme", isDark ? "dark" : "light"); } catch (e) {}
          syncIframeTheme();
          announce(isDark ? "Dark mode enabled." : "Light mode enabled.");
        });
      }

      function copyText(text, onDone) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text).then(onDone, function () { fallbackCopy(text, onDone); });
        } else {
          fallbackCopy(text, onDone);
        }
      }
      function fallbackCopy(text, onDone) {
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          onDone();
        } catch (e) {}
      }

      document.querySelectorAll("[data-copy]").forEach(function (btn) {
        var timer = null;
        btn.addEventListener("click", function () {
          var payload = btn.getAttribute("data-copy") || "";
          var lbl = btn.querySelector(".copy-lbl");
          var orig = lbl ? lbl.textContent : "";
          copyText(payload, function () {
            btn.classList.add("copied");
            if (lbl) lbl.textContent = "Copied";
            announce("Copied command.");
            clearTimeout(timer);
            timer = setTimeout(function () {
              btn.classList.remove("copied");
              if (lbl) lbl.textContent = orig || "Copy";
            }, 1600);
          });
        });
      });

      // ── Scroll-Driven Live HTML5 + SVG Story Engine ──────────────────
      var storySec = document.getElementById("story");
      var storyTrackEl = document.getElementById("storyTrack");
      var storyTheaterEl = document.getElementById("storyTheater");
      var storyActLabel = document.getElementById("storyActLabel");
      var storyProgFill = document.getElementById("storyProgFill");
      var storyPct = document.getElementById("storyPct");
      var storyRailBtns = Array.prototype.slice.call(document.querySelectorAll(".story-rail-btn"));
      var storyPillBtns = Array.prototype.slice.call(document.querySelectorAll(".story-pill"));
      var storyCopies = [0, 1, 2, 3].map(function (i) { return document.getElementById("stCopy" + i); });
      var elAct1 = document.getElementById("stAct1");
      var elAct2 = document.getElementById("stAct2");
      var elAct3 = document.getElementById("stAct3");
      var elAct4 = document.getElementById("stAct4");

      function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
      function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
      function easeOut(x) { var t = clamp01(x); return 1 - Math.pow(1 - t, 3); }
      function lerp(a, b, t) { return a + (b - a) * t; }
      function setAttr(el, k, v) { if (el) el.setAttribute(k, String(v)); }

      var ACT_LABELS = [
        "01 / 04 · Scanning 20-page PDF",
        "02 / 04 · 60fps Live Inline SVG",
        "03 / 04 · Native 16:9 -> 4:3 -> 9:16",
        "04 / 04 · Export to 5 formats"
      ];

      var storyState = { target: 0.08, current: 0.08, raf: 0, manualOverride: false };
      var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      function renderStory(p) {
        p = clamp01(p);
        if (storyProgFill) storyProgFill.style.width = (p * 100).toFixed(1) + "%";
        if (storyPct) storyPct.textContent = Math.round(p * 100) + "%";

        var actIdx = p < 0.25 ? 0 : p < 0.50 ? 1 : p < 0.75 ? 2 : 3;
        if (storyActLabel) storyActLabel.textContent = ACT_LABELS[actIdx];
        storyRailBtns.forEach(function (b, i) { b.classList.toggle("active", i === actIdx); });
        storyPillBtns.forEach(function (b, i) {
          var on = i === actIdx;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });

        // Smooth crossfade envelopes across the 4 acts (shared by steady left copy AND right SVG!)
        var o1 = p < 0.22 ? 1 : 1 - easeOut(seg(p, 0.22, 0.29));
        var o2 = easeOut(seg(p, 0.21, 0.28)) * (1 - easeOut(seg(p, 0.48, 0.55)));
        var o3 = easeOut(seg(p, 0.47, 0.54)) * (1 - easeOut(seg(p, 0.74, 0.81)));
        var o4 = easeOut(seg(p, 0.73, 0.80));
        var opacities = [o1, o2, o3, o4];
        var yShifts = [
          lerp(0, -10, easeOut(seg(p, 0.22, 0.29))),
          lerp(10, 0, easeOut(seg(p, 0.21, 0.28))) + lerp(0, -10, easeOut(seg(p, 0.48, 0.55))),
          lerp(10, 0, easeOut(seg(p, 0.47, 0.54))) + lerp(0, -10, easeOut(seg(p, 0.74, 0.81))),
          lerp(10, 0, easeOut(seg(p, 0.73, 0.80)))
        ];
        for (var ci = 0; ci < storyCopies.length; ci++) {
          var cEl = storyCopies[ci];
          if (!cEl) continue;
          cEl.style.opacity = opacities[ci].toFixed(3);
          cEl.style.transform = "translate3d(0," + yShifts[ci].toFixed(1) + "px,0)";
          cEl.classList.toggle("active", ci === actIdx);
        }
        if (elAct1) elAct1.setAttribute("opacity", o1.toFixed(3));
        if (elAct2) elAct2.setAttribute("opacity", o2.toFixed(3));
        if (elAct3) elAct3.setAttribute("opacity", o3.toFixed(3));
        if (elAct4) elAct4.setAttribute("opacity", o4.toFixed(3));

        // ACT 1: Scanner sweep + filler dissolve + 3 extracted facts lifting
        if (o1 > 0.01) {
          var u1 = seg(p, 0.0, 0.24);
          var beamY = lerp(58, 318, easeOut(u1));
          setAttr(document.getElementById("stScanBeam"), "transform", "translate(0," + (beamY - 83).toFixed(1) + ")");
          setAttr(document.getElementById("stFillerLines"), "opacity", lerp(1, 0.22, easeOut(u1)).toFixed(3));
          var f1 = easeOut(seg(u1, 0.16, 0.38));
          var f2 = easeOut(seg(u1, 0.40, 0.64));
          var f3 = easeOut(seg(u1, 0.65, 0.90));
          setAttr(document.getElementById("stFact1"), "opacity", lerp(0.28, 1, f1).toFixed(3));
          setAttr(document.getElementById("stFact1"), "transform", "translate(" + (f1 * 6).toFixed(1) + ",0)");
          setAttr(document.getElementById("stFact2"), "opacity", lerp(0.28, 1, f2).toFixed(3));
          setAttr(document.getElementById("stFact2"), "transform", "translate(" + (f2 * 6).toFixed(1) + ",0)");
          setAttr(document.getElementById("stFact3"), "opacity", lerp(0.28, 1, f3).toFixed(3));
          setAttr(document.getElementById("stFact3"), "transform", "translate(" + (f3 * 6).toFixed(1) + ",0)");
        }

        // ACT 2: Live self-drawing curve + gliding vector loupe + word-synced captions
        if (o2 > 0.01) {
          var u2 = seg(p, 0.25, 0.49);
          var draw = easeOut(seg(u2, 0.0, 0.78));
          setAttr(document.getElementById("stAct2Bar"), "width", (draw * 552).toFixed(1));
          setAttr(document.getElementById("stCurve"), "stroke-dashoffset", ((1 - draw) * 100).toFixed(2));
          setAttr(document.getElementById("stNode1"), "opacity", easeOut(seg(u2, 0.34, 0.50)).toFixed(3));
          setAttr(document.getElementById("stNode2"), "opacity", easeOut(seg(u2, 0.66, 0.84)).toFixed(3));
          var loupeOn = easeOut(seg(u2, 0.12, 0.28));
          var lx = lerp(110, 344, draw);
          var ly = lerp(258, 146, draw);
          setAttr(document.getElementById("stLoupe"), "opacity", loupeOn.toFixed(3));
          setAttr(document.getElementById("stLoupe"), "transform", "translate(" + lx.toFixed(1) + "," + ly.toFixed(1) + ")");
          var activeWord = Math.min(4, Math.floor(u2 * 5.2));
          for (var wi = 0; wi < 5; wi++) {
            var cw = document.getElementById("stCw" + wi);
            if (cw) cw.classList.toggle("on", wi === activeWord);
          }
        }

        // ACT 3: Real-time geometry reflow 16:9 -> 4:3 -> 9:16 (zero cropping!)
        if (o3 > 0.01) {
          var u3 = seg(p, 0.51, 0.75);
          // Piece-wise smooth morph: 0..0.42 (16:9 -> 4:3), 0.42..0.90 (4:3 -> 9:16)
          var m1 = easeOut(seg(u3, 0.04, 0.42));
          var m2 = easeOut(seg(u3, 0.45, 0.88));
          var fx = lerp(lerp(46, 130, m1), 226, m2);
          var fy = lerp(lerp(50, 42, m1), 22, m2);
          var fw = lerp(lerp(548, 380, m1), 188, m2);
          var fh = lerp(lerp(308, 288, m1), 350, m2);
          var fr = lerp(4, 14, m2);
          setAttr(document.getElementById("stDevOuter"), "x", fx.toFixed(1));
          setAttr(document.getElementById("stDevOuter"), "y", fy.toFixed(1));
          setAttr(document.getElementById("stDevOuter"), "width", fw.toFixed(1));
          setAttr(document.getElementById("stDevOuter"), "height", fh.toFixed(1));
          setAttr(document.getElementById("stDevOuter"), "rx", fr.toFixed(1));

          var badgeTxt = m2 > 0.45 ? "MOBILE · 9:16" : m1 > 0.45 ? "TABLET · 4:3" : "DESKTOP · 16:9";
          var bx = fx + 14;
          var by = fy + 14;
          setAttr(document.getElementById("stDevBadgeBg"), "x", bx.toFixed(1));
          setAttr(document.getElementById("stDevBadgeBg"), "y", by.toFixed(1));
          setAttr(document.getElementById("stDevBadgeTxt"), "x", (bx + 56).toFixed(1));
          setAttr(document.getElementById("stDevBadgeTxt"), "y", (by + 14).toFixed(1));
          var badgeEl = document.getElementById("stDevBadgeTxt");
          if (badgeEl) badgeEl.textContent = badgeTxt;

          // Block A & B transition smoothly from 2-column horizontal to stacked vertical
          var ax = fx + 14;
          var ay = by + 30;
          var aw = lerp(lerp(246, 168, m1), fw - 28, m2);
          var ah = lerp(lerp(196, 180, m1), 112, m2);
          setAttr(document.getElementById("stBlkA"), "x", ax.toFixed(1));
          setAttr(document.getElementById("stBlkA"), "y", ay.toFixed(1));
          setAttr(document.getElementById("stBlkA"), "width", aw.toFixed(1));
          setAttr(document.getElementById("stBlkA"), "height", ah.toFixed(1));
          setAttr(document.getElementById("stBlkATitle"), "x", (ax + 12).toFixed(1));
          setAttr(document.getElementById("stBlkATitle"), "y", (ay + 28).toFixed(1));
          setAttr(document.getElementById("stBlkASub"), "x", (ax + 12).toFixed(1));
          setAttr(document.getElementById("stBlkASub"), "y", (ay + 46).toFixed(1));
          var spY = ay + ah - 18;
          var spW = Math.max(80, aw - 26);
          setAttr(
            document.getElementById("stBlkASpark"),
            "d",
            "M " + (ax + 12).toFixed(1) + " " + spY.toFixed(1) +
            " L " + (ax + 12 + spW * 0.28).toFixed(1) + " " + (spY - 14).toFixed(1) +
            " L " + (ax + 12 + spW * 0.54).toFixed(1) + " " + (spY - 8).toFixed(1) +
            " L " + (ax + 12 + spW * 0.80).toFixed(1) + " " + (spY - 26).toFixed(1) +
            " L " + (ax + 12 + spW).toFixed(1) + " " + (spY - 34).toFixed(1)
          );

          var bX = lerp(lerp(fx + 276, fx + 194, m1), fx + 14, m2);
          var bY = lerp(ay, ay + ah + 12, m2);
          var bW = lerp(lerp(256, 172, m1), fw - 28, m2);
          var bH = lerp(lerp(196, 180, m1), 118, m2);
          setAttr(document.getElementById("stBlkB"), "x", bX.toFixed(1));
          setAttr(document.getElementById("stBlkB"), "y", bY.toFixed(1));
          setAttr(document.getElementById("stBlkB"), "width", bW.toFixed(1));
          setAttr(document.getElementById("stBlkB"), "height", bH.toFixed(1));
          var barMax = Math.max(60, bW - 28);
          setAttr(document.getElementById("stBlkBBar1"), "x", (bX + 14).toFixed(1));
          setAttr(document.getElementById("stBlkBBar1"), "y", (bY + 22).toFixed(1));
          setAttr(document.getElementById("stBlkBBar1"), "width", (barMax * 0.78).toFixed(1));
          setAttr(document.getElementById("stBlkBBar2"), "x", (bX + 14).toFixed(1));
          setAttr(document.getElementById("stBlkBBar2"), "y", (bY + 48).toFixed(1));
          setAttr(document.getElementById("stBlkBBar2"), "width", (barMax * 0.56).toFixed(1));
          setAttr(document.getElementById("stBlkBBar3"), "x", (bX + 14).toFixed(1));
          setAttr(document.getElementById("stBlkBBar3"), "y", (bY + 74).toFixed(1));
          setAttr(document.getElementById("stBlkBBar3"), "width", (barMax * 0.92).toFixed(1));

          var cW = Math.min(280, fw - 24);
          var cX = fx + (fw - cW) / 2;
          var cY = fy + fh - 40;
          setAttr(document.getElementById("stBlkC"), "x", cX.toFixed(1));
          setAttr(document.getElementById("stBlkC"), "y", cY.toFixed(1));
          setAttr(document.getElementById("stBlkC"), "width", cW.toFixed(1));
          setAttr(document.getElementById("stBlkCTxt"), "x", (fx + fw / 2).toFixed(1));
          setAttr(document.getElementById("stBlkCTxt"), "y", (cY + 19).toFixed(1));

          var sideReveal = easeOut(seg(u3, 0.58, 0.88));
          setAttr(document.getElementById("stGhostCrop"), "opacity", sideReveal.toFixed(3));
          setAttr(document.getElementById("stNativeCheck"), "opacity", sideReveal.toFixed(3));
        }

        // ACT 4: Radial fan-out into 5 crisp export cards
        if (o4 > 0.01) {
          var u4 = seg(p, 0.76, 0.98);
          var rayDraw = easeOut(seg(u4, 0.0, 0.65));
          for (var ri = 0; ri < 5; ri++) {
            setAttr(document.getElementById("stRay" + ri), "stroke-dashoffset", ((1 - rayDraw) * 100).toFixed(2));
            var cProg = easeOut(seg(u4, 0.14 + ri * 0.09, 0.48 + ri * 0.10));
            var cardEl = document.getElementById("stCard" + ri);
            setAttr(cardEl, "opacity", cProg.toFixed(3));
            setAttr(cardEl, "transform", "translate(0," + ((1 - cProg) * 26).toFixed(1) + ")");
          }
        }
      }

      function storyMetrics() {
        var host = storyTrackEl || storySec;
        if (!host) return { top: 0, startOffset: 80, span: 1 };
        var r = host.getBoundingClientRect();
        var theaterH = storyTheaterEl ? storyTheaterEl.getBoundingClientRect().height : 500;
        var startOffset = storyTheaterEl ? parseFloat(getComputedStyle(storyTheaterEl).top) || 88 : 88;
        var span = Math.max(1, r.height - theaterH - 40);
        return { top: r.top, startOffset: startOffset, span: span };
      }

      function computeStoryScrollProgress() {
        if (!storySec) return 0;
        var m = storyMetrics();
        return clamp01((m.startOffset - m.top) / m.span);
      }

      function tickStory() {
        storyState.raf = 0;
        var diff = storyState.target - storyState.current;
        if (reduceMotion || Math.abs(diff) < 0.0015) {
          storyState.current = storyState.target;
          renderStory(storyState.current);
          return;
        }
        storyState.current += diff * 0.14;
        renderStory(storyState.current);
        storyState.raf = requestAnimationFrame(tickStory);
      }

      function scheduleStory(nextTarget, instant) {
        storyState.target = clamp01(nextTarget);
        if (instant || reduceMotion) {
          storyState.current = storyState.target;
          renderStory(storyState.current);
        } else if (!storyState.raf) {
          storyState.raf = requestAnimationFrame(tickStory);
        }
      }

      if (storySec) {
        window.addEventListener("scroll", function () {
          if (storyState.manualOverride) return;
          scheduleStory(computeStoryScrollProgress(), false);
        }, { passive: true });
        window.addEventListener("resize", function () {
          if (storyState.manualOverride) return;
          scheduleStory(computeStoryScrollProgress(), true);
        }, { passive: true });

        document.querySelectorAll("[data-story-jump]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var p = Number(btn.getAttribute("data-story-jump") || 0);
            if (!reduceMotion && storySec) {
              var m = storyMetrics();
              var targetScrollY = window.scrollY + m.top - m.startOffset + p * m.span;
              window.scrollTo({ top: Math.max(0, targetScrollY), behavior: "smooth" });
            }
            scheduleStory(p, reduceMotion);
          });
        });
        renderStory(0.02);
      }

      window.__impulseShowcase = {
        loadStage: loadStage,
        setDark: function (flag) {
          document.documentElement.classList.toggle("dark", Boolean(flag));
          syncIframeTheme();
        },
        setStoryProgress: function (p) {
          storyState.manualOverride = true;
          scheduleStory(Number(p) || 0, true);
        },
        state: state
      };
    })();
  </script>
</body>
</html>
`;
}

export async function buildShowcaseSite() {
  const t0 = Date.now();

  // Non-destructive fail-fast check BEFORE touching or deleting existing site/
  validateShowcaseSources(SHOWCASE_DEMOS);

  const pkg = await readJson(path.join(ROOT_DIR, "package.json"));
  const version = pkg.version || "1.0.0";
  const homepage = pkg.homepage || "https://impulse.zuboto.com";
  const rawRepo = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url || "";
  const repoUrl = rawRepo.replace(/^git\+/, "").replace(/\.git$/i, "") || "https://github.com/zuboto-dev/impulse";
  const creditsPath = path.join(ROOT_DIR, "examples", "domains", "photos", "CREDITS.json");
  const photoCredits = fsSync.existsSync(creditsPath) ? await readJson(creditsPath) : [];

  // Build atomically into a sibling staging directory so any error leaves existing site/ untouched
  const stagingDir = path.join(ROOT_DIR, `.site_staging_${process.pid}_${Date.now()}`);
  await fs.mkdir(path.join(stagingDir, "demos"), { recursive: true });
  await fs.writeFile(path.join(stagingDir, ".nojekyll"), "", "utf8");

  let builtDemos = [];
  let indexBytes = 0;
  let docsBytes = 0;
  try {
    for (const cfg of SHOWCASE_DEMOS) {
      const info = await prepareDemo(cfg, version, photoCredits, stagingDir);
      builtDemos.push(info);
    }

    const exportPreviews = await generateExportPreviews(stagingDir);
    const indexHtml = buildIndexHtml({ version, homepage, repoUrl, demos: builtDemos, photoCredits, exportPreviews });
    const docsHtml = buildDocsHtml({ version, homepage, repoUrl, faviconUri: buildFaviconDataUri() });

    // Strict OSS & script-URL hygiene assertions before touching existing site/
    assertReferenceFree(indexHtml, "site/index.html");
    assertHtmlHygiene(indexHtml, "site/index.html");
    assertReferenceFree(docsHtml, "site/docs/index.html");
    assertHtmlHygiene(docsHtml, "site/docs/index.html");

    await fs.writeFile(path.join(stagingDir, "index.html"), indexHtml, "utf8");
    await fs.mkdir(path.join(stagingDir, "docs"), { recursive: true });
    await fs.writeFile(path.join(stagingDir, "docs", "index.html"), docsHtml, "utf8");
    await fs.writeFile(path.join(stagingDir, "icon.svg"), STANDALONE_ICON_SVG, "utf8");
    indexBytes = Buffer.byteLength(indexHtml, "utf8");
    docsBytes = Buffer.byteLength(docsHtml, "utf8");

    // Atomic replacement of site/ ONLY after all demos, credits, and hygiene checks succeed
    const backupDir = `${SITE_DIR}.backup_${process.pid}_${Date.now()}`;
    const hadExisting = fsSync.existsSync(SITE_DIR);
    if (hadExisting) await fs.rename(SITE_DIR, backupDir);
    try {
      await fs.rename(stagingDir, SITE_DIR);
    } catch (swapErr) {
      if (hadExisting && fsSync.existsSync(backupDir) && !fsSync.existsSync(SITE_DIR)) {
        await fs.rename(backupDir, SITE_DIR).catch(() => {});
      }
      throw swapErr;
    }
    if (hadExisting && fsSync.existsSync(backupDir)) {
      await fs.rm(backupDir, { recursive: true, force: true }).catch(() => {});
    }
  } catch (err) {
    await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
  const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);

  console.log(`\nImpulse Showcase Site built in ${elapsedSec}s -> site/`);
  console.log(`  site/index.html: ${fmtKb(indexBytes)} (${builtDemos.length} live demos, ${Object.keys(IMPULSE_THEMES).length} worlds, ${NATIVE_FORMAT_IDS.length} formats, ${Object.keys(IMPULSE_SYMBOLS).length} symbols)`);
  console.log(`  site/docs/index.html: ${fmtKb(docsBytes)} (impulse.zuboto.com/docs)`);
  console.log(`  site/.nojekyll: created`);
  for (const d of builtDemos) {
    console.log(
      `  demos/${d.slug}: slides.html ${fmtKb(d.sizes.slidesBytes)} (${d.slideCount} slides) | player.html ${fmtKb(d.sizes.playerBytes)} | narration.mp3 ${fmtKb(d.sizes.audioBytes)} | thumb: ${d.hasThumb ? "yes" : "no"} | assets: ${d.copiedAssetsCount}${d.photoCreditsCount ? ` | credits: ${d.photoCreditsCount}` : ""}`
    );
  }

  return { indexBytes, demos: builtDemos, elapsedSec: Number(elapsedSec) };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  buildShowcaseSite().catch((err) => {
    if (err && err.code === "MISSING_SHOWCASE_SOURCES") {
      console.error(err.message);
    } else {
      console.error("Failed to build showcase site:", err);
    }
    process.exit(1);
  });
}
