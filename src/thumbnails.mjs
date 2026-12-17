/**
 * impulse/src/thumbnails.mjs — Theme-Congruent Cover Thumbnail Generator (Apache-2.0)
 *
 * Zero external dependencies. Generates crisp, scroll-stopping, 100% offline CSP-safe
 * 16:9 (1280x720) and 9:16 (720x1280) cover thumbnails natively styled for all 9 Impulse
 * visual worlds via a single lightweight Headless Chrome CDP session.
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { IMPULSE_THEMES, normalizeThemeId, getThemeSpec } from "./themes.mjs";
import { detectChromeBinary, getChromeSandboxArgs } from "./chrome-gate.mjs";

const TRAILING_STOP_WORDS = new Set([
  "a", "an", "the", "of", "in", "on", "at", "to", "for", "with", "by", "from",
  "into", "onto", "over", "under", "about", "as", "and", "or", "but", "nor",
  "so", "yet", "that", "which", "who", "whom", "whose", "is", "are", "was",
  "were", "be", "been", "being", "its", "their", "our", "your", "my", "his",
  "her", "this", "these", "those", "via", "per", "before", "after", "while",
  "without", "making", "getting", "having", "doing", "using", "taking",
  "giving", "showing", "freezing", "cutting", "dropping", "lifting", "unlocking",
  "unlock", "cut", "cuts", "drop", "drops", "lift", "lifts", "drive", "drives",
  "can", "will", "may", "might", "could", "would", "should", "must",
]);

const FILLER_MODIFIERS = new Set([
  "still", "actually", "really", "just", "simply", "very", "basically",
  "completely", "easily", "literally", "truly", "totally", "quickly", "quietly",
]);

const DOMAIN_STOP_WORDS = new Set([
  "and", "the", "of", "for", "in", "on", "to", "with", "a", "an", "via", "by",
]);

const DOMAIN_ABBREV = {
  biology: "BIO",
  engineering: "ENG",
  architecture: "ARCH",
  infrastructure: "INFRA",
  economics: "ECON",
  optimization: "OPT",
  intelligence: "AI",
  graphics: "GFX",
  reporting: "BRIEF",
  technology: "TECH",
  management: "MGMT",
  mathematics: "MATH",
  performance: "PERF",
  distributed: "DIST",
  security: "SEC",
  analytics: "DATA",
  visual: "VISUAL",
};

const UNIT_NORM_MAP = {
  percent: "%",
  pct: "%",
  billion: "B",
  million: "M",
  thousand: "K",
  nucleotides: "nt",
  nucleotide: "nt",
  "base pairs": "bp",
  "base pair": "bp",
  letters: "nt",
  times: "x",
  seconds: "s",
  second: "s",
  sec: "s",
  milliseconds: "ms",
  millisecond: "ms",
  tokens: "tok",
  token: "tok",
  frames: "fps",
  fps: "fps",
  gb: "GB",
  mb: "MB",
  kb: "KB",
  tb: "TB",
  hz: "Hz",
  khz: "kHz",
  mhz: "MHz",
  ghz: "GHz",
  nt: "nt",
  bp: "bp",
  ms: "ms",
  s: "s",
  x: "x",
  steps: "steps",
  step: "step",
  layers: "layers",
  blocks: "blocks",
};

function cleanSpaces(s) {
  return String(s || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\u2026|\.{3,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripScenePrefix(s) {
  return cleanSpaces(s)
    .replace(/^(?:scene|s)\s*\d+\s*[·:\-\u2013\u2014.)]\s+/i, "")
    .replace(/^\d+\s*(?:[·:.)]\s+|\s+[\-\u2013\u2014]\s+)/, "")
    .trim();
}

function splitSentences(text) {
  return cleanSpaces(text)
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function countWords(text) {
  const s = cleanSpaces(text);
  return s ? s.split(/\s+/).length : 0;
}

function trimTrailingStopWords(words) {
  const out = [...words];
  while (out.length > 2) {
    const last = out[out.length - 1].toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!last || TRAILING_STOP_WORDS.has(last)) {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}

function cleanTrailingPunct(text, { keepEndMark = true } = {}) {
  let s = cleanSpaces(text).replace(/^["'“”‘’(\[]+|["'“”‘’)\]]+$/g, "");
  s = s.replace(/[,;:\-\u2013\u2014]+$/g, "").trim();
  if (!keepEndMark) {
    s = s.replace(/[.!?]+$/g, "").trim();
  } else {
    s = s.replace(/\.+$/g, "").trim();
  }
  return s;
}

function tightenHeadline(raw, maxWords = 7, maxChars = 54) {
  const cleaned = cleanTrailingPunct(stripScenePrefix(raw));
  if (!cleaned) return "";

  const rawWords = cleaned.split(/\s+/);
  if (rawWords.length <= maxWords && cleaned.length <= maxChars) {
    return cleaned;
  }

  // 1. Try dropping weak filler modifiers when only 1-2 words over budget
  if (rawWords.length <= maxWords + 2) {
    const compacted = rawWords.filter((w, idx) => {
      if (idx === 0) return true;
      const norm = w.toLowerCase().replace(/[^a-z]/g, "");
      return !FILLER_MODIFIERS.has(norm);
    });
    if (compacted.length >= 3 && compacted.length <= maxWords) {
      const joined = cleanTrailingPunct(compacted.join(" "));
      if (joined.length <= maxChars) return joined;
    }
  }

  // 2. Try splitting on strong structural delimiters (:, —, –, ;, ?, !)
  const rawParts = cleaned
    .split(/\s*(?:[:;\u2014\u2013]| - )\s*/)
    .map((p) => cleanTrailingPunct(p))
    .filter(Boolean);
  if (rawParts.length >= 2) {
    // Prefer a strong 3..maxWords segment that fits cleanly within maxChars
    const ideal = rawParts.filter((p) => {
      const wc = countWords(p);
      return wc >= 3 && wc <= maxWords && p.length <= maxChars;
    });
    if (ideal.length > 0) {
      ideal.sort((a, b) => {
        const scoreA = (/\d/.test(a) ? 3 : 0) + countWords(a);
        const scoreB = (/\d/.test(b) ? 3 : 0) + countWords(b);
        return scoreB - scoreA;
      });
      return ideal[0];
    }
    // Otherwise tighten the most informative clause (skip short 1-2 word label prefix like "CRISPR-Cas9:")
    const bestPart = rawParts.find((p) => countWords(p) >= 3) || rawParts[rawParts.length - 1];
    if (bestPart && bestPart !== cleaned) {
      return tightenHeadline(bestPart, maxWords, maxChars);
    }
  }

  // 3. Try first natural comma/conjunction clause if 3..maxWords
  const subClause = cleaned.split(/,\s+|\s+(?:while|because|before|after|where|which)\s+/i)[0];
  if (subClause && subClause !== cleaned) {
    const sw = countWords(subClause);
    if (sw >= 3 && sw <= maxWords && subClause.length <= maxChars) {
      return cleanTrailingPunct(subClause);
    }
  }

  // 4. Clean word-boundary cut (drop filler first, then trim trailing stop-words)
  let words = rawWords.filter((w, idx) => {
    if (idx === 0) return true;
    const norm = w.toLowerCase().replace(/[^a-z]/g, "");
    return !FILLER_MODIFIERS.has(norm);
  });
  if (words.length > maxWords) words = words.slice(0, maxWords);
  words = trimTrailingStopWords(words);
  while (words.length > 2 && words.join(" ").length > maxChars) {
    words.pop();
    words = trimTrailingStopWords(words);
  }
  return cleanTrailingPunct(words.join(" "));
}

function buildKicker({ title, blueprint, topicSpec, themeId }) {
  const explicit = cleanSpaces(topicSpec?.kicker || blueprint?.kicker || "");
  if (explicit) {
    const words = explicit.toUpperCase().split(/\s+/).slice(0, 4);
    return words.join(" ").slice(0, 28).trim();
  }

  const rawDomain = cleanSpaces(
    topicSpec?.domain ||
    topicSpec?.category ||
    topicSpec?.series ||
    blueprint?.casualGaugeSpec?.label ||
    topicSpec?.sourceLabel ||
    ""
  );

  let tagWords = [];
  let hasDotSep = false;

  if (rawDomain) {
    if (rawDomain.includes("·")) {
      const segs = rawDomain
        .split("·")
        .map((s) => cleanSpaces(s).toUpperCase())
        .filter(Boolean)
        .slice(0, 2);
      const combined = segs.join(" · ");
      const wc = combined.replace(/·/g, " ").trim().split(/\s+/).length;
      if (wc >= 2 && wc <= 4 && combined.length <= 26) {
        return combined;
      }
      hasDotSep = segs.length >= 2;
      tagWords = segs.flatMap((s) => s.split(/\s+/)).slice(0, 4);
    } else {
      const segments = rawDomain
        .split(/\s*(?:&|\||\/|:|\u2014|\u2013|,)\s*/)
        .map((s) => cleanSpaces(s))
        .filter(Boolean);

      const primary = (segments[0] || rawDomain)
        .replace(/-/g, " ")
        .split(/\s+/)
        .filter((w) => w && !DOMAIN_STOP_WORDS.has(w.toLowerCase()));

      const secondary = (segments[1] || "")
        .replace(/-/g, " ")
        .split(/\s+/)
        .filter((w) => w && !DOMAIN_STOP_WORDS.has(w.toLowerCase()));

      if (primary.length >= 2) {
        tagWords = primary.slice(0, 3).map((w, idx) => {
          const low = w.toLowerCase();
          if (idx > 0 && w.length >= 7 && DOMAIN_ABBREV[low]) return DOMAIN_ABBREV[low];
          if (primary.join(" ").length > 18 && DOMAIN_ABBREV[low]) return DOMAIN_ABBREV[low];
          return w.toUpperCase();
        });
      } else if (primary.length === 1 && secondary.length >= 1) {
        const left = primary[0].toUpperCase();
        const right = secondary[0].length >= 9 && DOMAIN_ABBREV[secondary[0].toLowerCase()]
          ? DOMAIN_ABBREV[secondary[0].toLowerCase()]
          : secondary[0].toUpperCase();
        if (left !== right) {
          return `${left} · ${right}`.slice(0, 26).trim();
        }
        tagWords = [left];
      } else {
        tagWords = primary.map((w) => w.toUpperCase());
      }
    }
  }

  // Fallback to concise title noun words if domain absent
  if (tagWords.length === 0) {
    const src = cleanSpaces(title || topicSpec?.title || "EXPLAINER BRIEF")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !DOMAIN_STOP_WORDS.has(w.toLowerCase()) && !TRAILING_STOP_WORDS.has(w.toLowerCase()));
    tagWords = src.slice(0, 2).map((w) => w.replace(/[^a-zA-Z0-9+.-]/g, "").toUpperCase()).filter(Boolean);
  }

  // Deduplicate adjacent identical words
  tagWords = tagWords.filter((w, i) => w && (i === 0 || w !== tagWords[i - 1]));

  // Keep 2..4 crisp words with subtle theme congruence
  if (themeId === "arcade_hud" && tagWords.length <= 2 && !tagWords[0]?.startsWith("STAGE")) {
    const candidate = `STAGE 1 · ${tagWords.join(" ")}`;
    if (candidate.length <= 26) return candidate;
  }

  if (tagWords.length === 1) {
    const suffix =
      themeId === "editorial_collage" ? "FIELD BRIEF" :
      themeId === "illustrated_field_manual" ? "FIELD NOTE" :
      themeId === "annotated_workbench" ? "AUDIT TRACE" :
      themeId === "optical_light_table" ? "SPEC BRIEF" :
      "BRIEF";
    const candidate = `${tagWords[0]} ${suffix}`;
    if (candidate.split(/\s+/).length <= 4 && candidate.length <= 26) return candidate;
    return `${tagWords[0]} BRIEF`;
  }

  // Trim to <= 26 chars and 2..4 words
  while (tagWords.length > 4 || (tagWords.length > 2 && tagWords.join(" ").length > 24)) {
    tagWords.pop();
  }
  if (hasDotSep && tagWords.length === 2) {
    return `${tagWords[0]} · ${tagWords[1]}`;
  }
  return tagWords.join(" ").slice(0, 26).trim() || "EXPLAINER BRIEF";
}

function normalizeCompactUnit(rawUnit) {
  const u = cleanSpaces(rawUnit || "").toLowerCase();
  if (!u) return "";
  return UNIT_NORM_MAP[u] || rawUnit.trim();
}

function formatMetricToken(prefix, num, unit) {
  const p = prefix ? prefix.trim() : "";
  const u = normalizeCompactUnit(unit);
  if (!u) return `${p}${num}`;
  if (u === "%" || u === "x" || u === "B" || u === "M" || u === "K" || u === "GB" || u === "MB" || u === "KB" || u === "TB" || u === "ms" || u === "s") {
    return `${p}${num}${u}`;
  }
  return `${p}${num} ${u}`;
}

function normalizeMetricPhrase(raw) {
  let s = cleanSpaces(raw);
  if (!s) return "";
  s = s
    .replace(/\u2192|\u2794|\u279C/g, "->")
    .replace(/\s*->\s*/g, " -> ")
    .replace(/\b(?:under|below|less than)\s+/gi, "<")
    .replace(/\b(?:over|above|more than)\s+/gi, ">")
    .replace(/(\d)[\s-]+percent\b/gi, "$1%")
    .replace(/(\d)[\s-]+billion\b/gi, "$1B")
    .replace(/(\d)[\s-]+million\b/gi, "$1M")
    .replace(/(\d)[\s-]+thousand\b/gi, "$1K")
    .replace(/(\d)[\s-]+times\b/gi, "$1x")
    .replace(/(\d)[\s-]+nucleotides?\b/gi, "$1 nt")
    .replace(/(\d)[\s-]+base[\s-]+pairs?\b/gi, "$1 bp")
    .replace(/(\d)[\s-]+milliseconds?\b/gi, "$1ms")
    .replace(/(\d)[\s-]+seconds?\b/gi, "$1s")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

function extractHeroMetric({ title, blueprint, topicSpec }) {
  const scenes = Array.isArray(blueprint?.scenes) ? blueprint.scenes : [];
  const mustShowItems = scenes.flatMap((sc) => (Array.isArray(sc?.mustShowExact) ? sc.mustShowExact : []));
  const stamps = scenes.map((sc) => sc?.stampCallout).filter(Boolean);
  const gaugeVals = scenes.map((sc) => sc?.gaugeArc?.valueText).filter(Boolean);
  const facts = Array.isArray(topicSpec?.facts) ? topicSpec.facts : [];
  const narrations = scenes.map((sc) => sc?.narration).filter(Boolean);

  // 1. Direct explicit arrow contrast already in mustShowExact / stamps / title
  const directPool = [...mustShowItems, ...stamps, ...gaugeVals, title || "", topicSpec?.title || ""];
  for (const item of directPool) {
    const norm = normalizeMetricPhrase(item);
    const arrowMatch = norm.match(
      /([<>~$+-]?\d+(?:[.,:/-]\d+)*(?:\s*(?:%|x|B|M|K|GB|MB|KB|TB|ms|s|nt|bp|fps|Hz|steps))?\s*->\s*[<>~$+-]?\d+(?:[.,:/-]\d+)*(?:\s*(?:%|x|B|M|K|GB|MB|KB|TB|ms|s|nt|bp|fps|Hz|steps))?)/i
    );
    if (arrowMatch && arrowMatch[1].length <= 20) {
      return arrowMatch[1].trim();
    }
  }

  // 2. Explicit "from X ... to Y" or "X to Y" contrast inside title / facts / narrations
  const prosePool = [topicSpec?.title || "", title || "", ...facts, ...narrations];
  const unitAlt = "(?:milliseconds?|ms|seconds?|sec|steps?|nucleotides?|nt|base\\s+pairs?|bp|percent|%|times|x|billion|B|million|M|thousand|K|GB|MB|KB|TB|fps|Hz|s)\\b";
  const fromToRe = new RegExp(
    `\\bfrom\\s+([<>~$+-]?\\d+(?:[.,-]\\d+)?)\\s*(${unitAlt})?(?:\\s+[a-z-]{2,14}){0,2}\\s+to\\s+(?:(under|below|less\\s+than|over|above|more\\s+than)\\s+)?([<>~$+-]?\\d+(?:[.,-]\\d+)?)\\s*(${unitAlt})?`,
    "i"
  );

  for (const text of prosePool) {
    const norm = normalizeMetricPhrase(text);
    const m = norm.match(fromToRe);
    if (m) {
      const a = formatMetricToken("", m[1], m[2] || m[5] || "");
      const cmp = m[3] ? (/over|above|more/i.test(m[3]) ? ">" : "<") : "";
      const b = formatMetricToken(cmp, m[4], m[5] || m[2] || "");
      const candidate = `${a} -> ${b}`.replace(/\s+/g, " ").trim();
      if (candidate.length <= 20 && a !== b) return candidate;
    }
  }

  // 2b. "X ... to/while/cuts/drops/matches Y" contrast in concise facts/title (e.g. "24% profit ... drops to 0%" or "3B base pairs ... 20 nt")
  for (const text of prosePool) {
    const norm = normalizeMetricPhrase(text);
    // Percentage drop/jump inside same sentence
    const pctMatches = [...norm.matchAll(/([<>]?\d+(?:[.-]\d+)?%)/g)].map((m) => m[1]);
    if (pctMatches.length >= 2 && pctMatches[0] !== pctMatches[1]) {
      const candidate = `${pctMatches[0]} -> ${pctMatches[1]}`;
      if (candidate.length <= 18) return candidate;
    }
    // Scale-narrowing contrast: big scale (B/M/K) -> small target (nt/bp/ms/steps)
    const bigM = norm.match(/\b(\d+(?:\.\d+)?[BMK])\b/);
    const smallM = norm.match(/\b(\d+(?:\.\d+)?\s*(?:nt|bp|ms|steps|layers|blocks))\b/i);
    if (bigM && smallM) {
      const candidate = `${bigM[1]} -> ${smallM[1].replace(/\s+/g, " ")}`;
      if (candidate.length <= 18) return candidate;
    }
  }

  // 3. Paired contrast across mustShowExact items (e.g., Scene 1 "60-80% waste" + final scene "<4% waste")
  if (mustShowItems.length >= 2) {
    const normItems = mustShowItems.map(normalizeMetricPhrase);
    const pctItems = normItems
      .map((s) => s.match(/([<>]?\d+(?:[.-]\d+)?%)/)?.[1])
      .filter(Boolean);
    if (pctItems.length >= 2) {
      const first = pctItems[0];
      const last = pctItems[pctItems.length - 1];
      if (first !== last && `${first} -> ${last}`.length <= 18) {
        return `${first} -> ${last}`;
      }
    }
    const bigItem = normItems.map((s) => s.match(/\b(\d+(?:\.\d+)?[BMK])\b/)?.[1]).find(Boolean);
    const smallItem = normItems
      .map((s) => s.match(/\b(\d+(?:\.\d+)?\s*(?:nt|bp|ms|steps|blocks))\b/i)?.[1])
      .find(Boolean);
    if (bigItem && smallItem && `${bigItem} -> ${smallItem}`.length <= 18) {
      return `${bigItem} -> ${smallItem}`;
    }
  }

  // 4. High-punch multiplier / gain stamp or mustShowExact (e.g., "4.0x GAIN", "2.7x MOTION", "97/100")
  const badgeCandidates = [...stamps.slice().reverse(), ...mustShowItems, ...gaugeVals];
  for (const raw of badgeCandidates) {
    const norm = normalizeMetricPhrase(raw);
    if (/\d+(?:\.\d+)?x\b/i.test(norm) && norm.length <= 16) {
      return norm.toUpperCase().replace(/(\d)X\b/g, "$1x");
    }
  }
  for (const raw of badgeCandidates) {
    const norm = normalizeMetricPhrase(raw);
    if (/\d/.test(norm) && norm.length >= 2 && norm.length <= 16) {
      return norm;
    }
  }

  // 5. Extract strongest standalone metric from prose (multiplier -> ratio -> dollar -> percentage -> unit)
  const allProse = normalizeMetricPhrase(prosePool.join(" | "));
  const multM = allProse.match(/\b(\d+(?:\.\d+)?x)\s*(faster|gain|speedup|throughput|motion|lift|boost|higher|more)?\b/i);
  if (multM) {
    const label = multM[2] ? multM[2].toUpperCase() : "GAIN";
    return `${multM[1].toLowerCase()} ${label}`.slice(0, 18);
  }
  const scoreM = allProse.match(/\b(\d{1,3}\s*\/\s*\d{2,3})\b/);
  if (scoreM) return scoreM[1].replace(/\s+/g, "");
  const dollarM = allProse.match(/(\$\d+(?:[.,]\d+)?[KMB]?)/i);
  if (dollarM) return dollarM[1].toUpperCase();
  const pctM = allProse.match(/([<>]?\d+(?:[.-]\d+)?%)/);
  if (pctM) return pctM[1];
  const unitM = allProse.match(/([<>]?\d+(?:\.\d+)?\s*(?:fps|ms|GB|MB|TB|nt|bp|Hz|kHz|steps|layers))/i);
  if (unitM) return unitM[1].replace(/\s+/g, " ");

  // 6. Clean non-numeric fallback from shortest stamp or mustShowExact
  const shortText = badgeCandidates
    .map((s) => cleanSpaces(s))
    .find((s) => s.length >= 3 && s.length <= 16);
  if (shortText) return shortText.toUpperCase();

  return "KEY INSIGHT";
}

function wordOverlapRatio(a, b) {
  const tokA = new Set(cleanSpaces(a).toLowerCase().split(/\W+/).filter((w) => w.length >= 3));
  const tokB = new Set(cleanSpaces(b).toLowerCase().split(/\W+/).filter((w) => w.length >= 3));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let shared = 0;
  for (const t of tokA) if (tokB.has(t)) shared++;
  return shared / Math.min(tokA.size, tokB.size);
}

function fitSubline(raw, maxChars = 48) {
  let s = cleanTrailingPunct(stripScenePrefix(normalizeMetricPhrase(raw)), { keepEndMark: false });
  if (!s) return "";
  if (s.length <= maxChars) return s;

  // Prefer a crisp self-contained clause (never split decimals like 4.0x or abbreviations like U.S.)
  const clauses = s
    .split(/\s*(?:(?<!\d)(?<!\b[A-Z])\.(?=\s+[A-Z0-9]|$)|[!?;:\u2014\u2013]|,\s+(?:and|while|with|before|after|so|cutting|dropping|lifting|unlocking|freezing)\b)\s*/i)
    .map((c) => cleanTrailingPunct(c, { keepEndMark: false }))
    .filter((c) => c.length >= 12);

  const fitting = clauses.filter((c) => c.length <= maxChars);
  if (fitting.length > 0) {
    // Prefer a clause with concrete numbers or mechanism
    fitting.sort((a, b) => (/\d/.test(b) ? 20 : 0) + b.length - ((/\d/.test(a) ? 20 : 0) + a.length));
    return fitting[0];
  }

  // Try crisp pre-comma clause if within budget
  const commaIdx = s.indexOf(",");
  if (commaIdx >= 14 && commaIdx <= maxChars) {
    return cleanTrailingPunct(s.slice(0, commaIdx), { keepEndMark: false });
  }

  // Word-boundary trim cleanly without ellipses, broken comma tails, or dangling stop-words
  let words = s.split(/\s+/);
  while (words.length > 2 && words.join(" ").length > maxChars) {
    words.pop();
  }
  words = trimTrailingStopWords(words);
  let joined = words.join(" ");
  // If trimming cut mid-clause right after a comma, cleanly drop the dangling tail after the last comma
  const lastComma = joined.lastIndexOf(",");
  if (lastComma >= 14 && joined.length - lastComma <= 14) {
    joined = joined.slice(0, lastComma);
  }
  return cleanTrailingPunct(joined, { keepEndMark: false }).slice(0, maxChars).trim();
}

/**
 * Derive a scroll-stopping cover thumbnail package:
 *   { kicker, headline, heroMetric, subline }
 */
export function extractThumbnailHook({ title, blueprint, topicSpec } = {}) {
  const scenes = Array.isArray(blueprint?.scenes) ? blueprint.scenes : [];
  const firstScene = scenes[0] || null;
  const lastScene = scenes.length > 1 ? scenes[scenes.length - 1] : firstScene;
  const resolvedThemeId = normalizeThemeId(
    blueprint?.chosenThemeId || blueprint?.recommendedThemeId || topicSpec?.preferredThemeId
  );

  const kicker = buildKicker({ title, blueprint, topicSpec, themeId: resolvedThemeId });

  // Headline candidates (Scene 1 cold-open hook -> explicit title -> Scene 1 label)
  const rawTitle = cleanSpaces(title || topicSpec?.title || blueprint?.title || "");
  const s1Sentence = cleanSpaces(
    firstScene?.beats?.[0]?.sentence || splitSentences(firstScene?.narration || "")[0] || ""
  );
  const s1Label = stripScenePrefix(firstScene?.shortLabel || firstScene?.title || "");

  let headline = "";
  const s1WordCount = countWords(s1Sentence);
  const titleWordCount = countWords(rawTitle);

  if (s1Sentence && s1WordCount >= 3 && s1WordCount <= 7 && s1Sentence.length <= 54) {
    headline = cleanTrailingPunct(s1Sentence);
  } else if (rawTitle && titleWordCount >= 2 && titleWordCount <= 7 && rawTitle.length <= 54) {
    headline = cleanTrailingPunct(rawTitle);
  } else if (s1Sentence && s1WordCount >= 3) {
    const tightTitle = rawTitle ? tightenHeadline(rawTitle, 7, 54) : "";
    const tightS1 = tightenHeadline(s1Sentence, 7, 54);
    // Prefer a complete tightened title over a heavily chopped long sentence (>= 9 words)
    if (tightTitle && countWords(tightTitle) >= 3 && s1WordCount >= 9) {
      headline = tightTitle;
    } else {
      headline = tightS1 || tightTitle;
    }
  } else if (rawTitle) {
    headline = tightenHeadline(rawTitle, 7, 54);
  } else if (s1Label) {
    headline = tightenHeadline(s1Label, 7, 54);
  }

  if (!headline) headline = "Inside the Real Mechanism";

  // Enforce strict <= 7 words and zero ellipses
  if (countWords(headline) > 7) {
    headline = tightenHeadline(headline, 7, 54);
  }

  const heroMetric = extractHeroMetric({ title: rawTitle, blueprint, topicSpec });

  // Subline candidates: prioritize concrete payoff from last scene / hookStrategy / facts
  const lastBeats = Array.isArray(lastScene?.beats) ? lastScene.beats : [];
  const lastStoryBeat = lastBeats[lastBeats.length - 1]?.storyBeat || lastBeats[0]?.storyBeat || "";
  const lastSentences = splitSentences(lastScene?.narration || "");
  const lastSentence = lastSentences[lastSentences.length - 1] || lastSentences[0] || "";
  const facts = Array.isArray(topicSpec?.facts) ? topicSpec.facts : [];

  const META_DIRECTOR_RE = /\b(viewer|rewatch|video|scene\s*\d|loop closes|invites|narration|curiosity gap|beat\s*\d|storyboard)\b/i;
  const subCandidates = [
    lastSentence,
    facts[facts.length - 1] || "",
    facts[0] || "",
    lastStoryBeat,
    stripScenePrefix(lastScene?.shortLabel || ""),
    topicSpec?.sourceLabel || "",
  ].filter((c) => c && !META_DIRECTOR_RE.test(c));

  let subline = "";
  for (const cand of subCandidates) {
    const fitted = fitSubline(cand, 48);
    if (fitted.length >= 10 && !META_DIRECTOR_RE.test(fitted) && wordOverlapRatio(fitted, headline) < 0.72) {
      subline = fitted;
      break;
    }
  }
  if (!subline) {
    subline = fitSubline(
      subCandidates.find((c) => cleanSpaces(c).length >= 8) || "Visual mechanism breakdown under 60s",
      48
    );
  }

  return {
    kicker,
    headline,
    heroMetric,
    subline,
  };
}

// ---------------------------------------------------------------------------
// 9 Theme-Congruent Thumbnail Design Systems (100% offline, zero external URLs)
// ---------------------------------------------------------------------------

const FONT_SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
const FONT_SERIF = `Georgia, "Times New Roman", Times, serif`;
const FONT_MONO = `ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace`;

const THUMBNAIL_THEME_PRESETS = {
  pop_zine_brutalist: {
    id: "pop_zine_brutalist",
    dark: false,
    bg: "#fef7d6",
    surface: "#fffdf5",
    ink: "#141413",
    inkMuted: "#2e2d2b",
    border: "#141413",
    borderW: 4,
    shadow: "8px 8px 0 #141413",
    shadowSm: "5px 5px 0 #141413",
    shadowLg: "10px 10px 0 #141413",
    accentPrimary: "#1d4ed8",
    accentSecondary: "#facc15",
    alertColor: "#fb5a6a",
    winColor: "#10b981",
    kickerBg: "#fb5a6a",
    kickerFg: "#ffffff",
    headlineBg: "#facc15",
    headlineFg: "#141413",
    metricBg: "#1d4ed8",
    metricFg: "#facc15",
    metricSubBg: "#fb5a6a",
    metricSubFg: "#ffffff",
    metricLabel: "IMPACT",
    displayFont: FONT_SANS,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 0,
    radiusBadge: 0,
    previewLabel: "LIVE FRAME",
  },

  arcade_hud: {
    id: "arcade_hud",
    dark: true,
    bg: "#0b1120",
    surface: "#0f172a",
    ink: "#f8fafc",
    inkMuted: "#cbd5e1",
    border: "#38bdf8",
    borderW: 3,
    shadow: "0 0 24px rgba(56,189,248,0.22)",
    shadowSm: "0 0 14px rgba(56,189,248,0.20)",
    shadowLg: "0 0 32px rgba(56,189,248,0.28)",
    accentPrimary: "#38bdf8",
    accentSecondary: "#fbbf24",
    alertColor: "#fb5a6a",
    winColor: "#2dd4bf",
    kickerBg: "rgba(15,23,42,0.95)",
    kickerFg: "#38bdf8",
    headlineBg: "transparent",
    headlineFg: "#f8fafc",
    metricBg: "#111827",
    metricFg: "#2dd4bf",
    metricSubBg: "#fb5a6a",
    metricSubFg: "#0b1120",
    metricLabel: "HUD STAT",
    displayFont: FONT_SANS,
    metricFont: FONT_MONO,
    kickerFont: FONT_MONO,
    radiusCard: 0,
    radiusBadge: 0,
    previewLabel: "CRT FEED // 60FPS",
  },

  sketch_doodle: {
    id: "sketch_doodle",
    dark: false,
    bg: "#f8f9fb",
    surface: "#ffffff",
    ink: "#1e293b",
    inkMuted: "#475569",
    border: "#1e293b",
    borderW: 3,
    shadow: "5px 5px 0 rgba(30,41,59,0.18)",
    shadowSm: "3px 3px 0 rgba(30,41,59,0.16)",
    shadowLg: "7px 7px 0 rgba(30,41,59,0.16)",
    accentPrimary: "#0f766e",
    accentSecondary: "#fde047",
    alertColor: "#e11d48",
    winColor: "#0f766e",
    kickerBg: "#ffffff",
    kickerFg: "#0f766e",
    headlineBg: "highlighter",
    headlineFg: "#1e293b",
    metricBg: "#ffffff",
    metricFg: "#0f766e",
    metricSubBg: "#bbf7d0",
    metricSubFg: "#1e293b",
    metricLabel: "KEY NUMBER",
    displayFont: FONT_SANS,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 12,
    radiusBadge: 10,
    previewLabel: "SKETCH NOTE",
  },

  editorial_collage: {
    id: "editorial_collage",
    dark: false,
    bg: "#f4eee2",
    surface: "#efe7d6",
    ink: "#1c1917",
    inkMuted: "#57534e",
    border: "#1c1917",
    borderW: 2,
    shadow: "0 10px 24px rgba(28,25,23,0.14)",
    shadowSm: "0 4px 12px rgba(28,25,23,0.12)",
    shadowLg: "0 14px 32px rgba(28,25,23,0.18)",
    accentPrimary: "#0f766e",
    accentSecondary: "#facc15",
    alertColor: "#b91c1c",
    winColor: "#0f766e",
    kickerBg: "#facc15",
    kickerFg: "#1c1917",
    headlineBg: "transparent",
    headlineFg: "#1c1917",
    metricBg: "#1c1917",
    metricFg: "#facc15",
    metricSubBg: "#b91c1c",
    metricSubFg: "#faf5e8",
    metricLabel: "VERDICT",
    displayFont: FONT_SERIF,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 2,
    radiusBadge: 1,
    previewLabel: "EXHIBIT A",
  },

  architectural_cutaway: {
    id: "architectural_cutaway",
    dark: false,
    bg: "#f5edd9",
    surface: "#fffdf7",
    ink: "#1f2937",
    inkMuted: "#4b5563",
    border: "#1f2937",
    borderW: 2,
    shadow: "0 8px 20px rgba(31,41,55,0.10)",
    shadowSm: "0 3px 10px rgba(31,41,55,0.08)",
    shadowLg: "0 12px 26px rgba(31,41,55,0.14)",
    accentPrimary: "#2b6f78",
    accentSecondary: "#d49a45",
    alertColor: "#d65a47",
    winColor: "#3b7a57",
    kickerBg: "#2b6f78",
    kickerFg: "#fffdf7",
    headlineBg: "transparent",
    headlineFg: "#1f2937",
    metricBg: "#fffdf7",
    metricFg: "#2b6f78",
    metricSubBg: "#d49a45",
    metricSubFg: "#1f2937",
    metricLabel: "SECTION DATA",
    displayFont: FONT_SANS,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 4,
    radiusBadge: 3,
    previewLabel: "CROSS-SECTION",
  },

  optical_light_table: {
    id: "optical_light_table",
    dark: true,
    bg: "#121720",
    surface: "rgba(248,250,252,0.06)",
    ink: "#f8fafc",
    inkMuted: "#94a3b8",
    border: "rgba(148,163,184,0.34)",
    borderW: 1.5,
    shadow: "0 12px 32px rgba(0,0,0,0.42)",
    shadowSm: "0 4px 16px rgba(0,0,0,0.32)",
    shadowLg: "0 16px 40px rgba(0,0,0,0.52)",
    accentPrimary: "#38bdf8",
    accentSecondary: "#f59e0b",
    alertColor: "#fb7185",
    winColor: "#2dd4bf",
    kickerBg: "rgba(56,189,248,0.12)",
    kickerFg: "#38bdf8",
    headlineBg: "transparent",
    headlineFg: "#f8fafc",
    metricBg: "rgba(248,250,252,0.07)",
    metricFg: "#2dd4bf",
    metricSubBg: "#f59e0b",
    metricSubFg: "#121720",
    metricLabel: "MEASURED",
    displayFont: FONT_SANS,
    metricFont: FONT_MONO,
    kickerFont: FONT_MONO,
    radiusCard: 6,
    radiusBadge: 4,
    previewLabel: "OPTICAL PLATE",
  },

  illustrated_field_manual: {
    id: "illustrated_field_manual",
    dark: false,
    bg: "#faf5e8",
    surface: "#ffffff",
    ink: "#1c1917",
    inkMuted: "#57534e",
    border: "#1c1917",
    borderW: 2,
    shadow: "0 8px 18px rgba(28,25,23,0.10)",
    shadowSm: "0 3px 10px rgba(28,25,23,0.08)",
    shadowLg: "0 12px 24px rgba(28,25,23,0.14)",
    accentPrimary: "#0284c7",
    accentSecondary: "#d97706",
    alertColor: "#dc2626",
    winColor: "#0f766e",
    kickerBg: "#0284c7",
    kickerFg: "#ffffff",
    headlineBg: "transparent",
    headlineFg: "#1c1917",
    metricBg: "#ffffff",
    metricFg: "#0f766e",
    metricSubBg: "#dc2626",
    metricSubFg: "#ffffff",
    metricLabel: "FIG. METRIC",
    displayFont: FONT_SANS,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 4,
    radiusBadge: 3,
    previewLabel: "PLATE 01",
  },

  kinetic_transit_atlas: {
    id: "kinetic_transit_atlas",
    dark: false,
    bg: "#f4efe3",
    surface: "#ffffff",
    ink: "#0f172a",
    inkMuted: "#475569",
    border: "#1e293b",
    borderW: 2.5,
    shadow: "0 10px 22px rgba(15,23,42,0.11)",
    shadowSm: "0 4px 12px rgba(15,23,42,0.09)",
    shadowLg: "0 14px 28px rgba(15,23,42,0.15)",
    accentPrimary: "#1d4ed8",
    accentSecondary: "#d97706",
    alertColor: "#e11d48",
    winColor: "#0f766e",
    kickerBg: "#1e293b",
    kickerFg: "#ffffff",
    headlineBg: "transparent",
    headlineFg: "#0f172a",
    metricBg: "#ffffff",
    metricFg: "#1d4ed8",
    metricSubBg: "#0f766e",
    metricSubFg: "#ffffff",
    metricLabel: "LINE DELTA",
    displayFont: FONT_SANS,
    metricFont: FONT_SANS,
    kickerFont: FONT_SANS,
    radiusCard: 10,
    radiusBadge: 999,
    previewLabel: "ROUTE MAP",
  },

  annotated_workbench: {
    id: "annotated_workbench",
    dark: false,
    bg: "#efe6d5",
    surface: "#fffdf8",
    ink: "#18181b",
    inkMuted: "#52525b",
    border: "#18181b",
    borderW: 2,
    shadow: "5px 6px 0 rgba(24,24,27,0.16)",
    shadowSm: "3px 4px 0 rgba(24,24,27,0.14)",
    shadowLg: "8px 9px 0 rgba(24,24,27,0.18)",
    accentPrimary: "#0284c7",
    accentSecondary: "#f59e0b",
    alertColor: "#e11d48",
    winColor: "#0f766e",
    kickerBg: "#18181b",
    kickerFg: "#fbbf24",
    headlineBg: "transparent",
    headlineFg: "#18181b",
    metricBg: "#18181b",
    metricFg: "#fbbf24",
    metricSubBg: "#e11d48",
    metricSubFg: "#ffffff",
    metricLabel: "TRACE FINDING",
    displayFont: FONT_SANS,
    metricFont: FONT_MONO,
    kickerFont: FONT_MONO,
    radiusCard: 3,
    radiusBadge: 2,
    previewLabel: "AUDIT SHEET",
  },
};

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitize optional inline SVG string so output stays 100% CSP-safe
 * with zero script tags, event handlers, or external URL references.
 */
function sanitizeInlineSvg(rawSvg) {
  const s = String(rawSvg || "").trim();
  if (!s || !/<svg\b/i.test(s)) return "";
  return s
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\sxmlns(?::[a-z0-9_-]+)?\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/(?:xlink:)?href\s*=\s*(?:"\s*(?:https?:|javascript:)[^"]*"|'\s*(?:https?:|javascript:)[^']*')/gi, "")
    .replace(/url\(\s*['"]?\s*https?:[^)]+\)/gi, "none");
}

function formatMetricHtml(metric) {
  const clean = cleanSpaces(metric || "KEY INSIGHT");
  const escaped = escHtml(clean);
  return escaped.replace(/\s*-&gt;\s*|\s*→\s*/g, `<span class="m-arrow">&rarr;</span>`);
}

function computeHeadlineFontPx(headline, { isPortrait, wideColumn }) {
  const s = cleanSpaces(headline);
  const len = s.length;
  const longestWord = s.split(/\s+/).reduce((mx, w) => Math.max(mx, w.length), 1);

  let px;
  if (isPortrait) {
    px = len <= 18 ? 72 : len <= 28 ? 64 : len <= 38 ? 56 : len <= 48 ? 50 : 44;
    const widthCap = Math.floor(560 / (longestWord * 0.60));
    return Math.max(38, Math.min(px, widthCap));
  }

  if (wideColumn) {
    px = len <= 18 ? 82 : len <= 28 ? 72 : len <= 38 ? 62 : len <= 48 ? 54 : 46;
    const widthCap = Math.floor(660 / (longestWord * 0.60));
    return Math.max(38, Math.min(px, widthCap));
  }

  px = len <= 18 ? 68 : len <= 28 ? 60 : len <= 38 ? 52 : len <= 48 ? 46 : 40;
  const widthCap = Math.floor(560 / (longestWord * 0.60));
  return Math.max(36, Math.min(px, widthCap));
}

function computeMetricFontPx(metric, { isPortrait, wideMetricCard }) {
  const len = cleanSpaces(metric).length;
  if (isPortrait) {
    return len <= 8 ? 78 : len <= 11 ? 68 : len <= 14 ? 58 : len <= 17 ? 48 : 42;
  }
  if (wideMetricCard) {
    return len <= 8 ? 72 : len <= 11 ? 62 : len <= 14 ? 50 : len <= 17 ? 42 : 36;
  }
  return len <= 8 ? 62 : len <= 11 ? 54 : len <= 14 ? 46 : len <= 17 ? 38 : 32;
}

function buildBackdropDecorSvg(preset, W, H) {
  const id = preset.id;
  if (id === "pop_zine_brutalist") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="#141413" stroke-width="4" />
      <rect x="28" y="28" width="18" height="18" fill="#fb5a6a" stroke="#141413" stroke-width="2.5" />
      <rect x="${W - 46}" y="28" width="18" height="18" fill="#facc15" stroke="#141413" stroke-width="2.5" />
      <rect x="28" y="${H - 46}" width="18" height="18" fill="#1d4ed8" stroke="#141413" stroke-width="2.5" />
      <rect x="${W - 46}" y="${H - 46}" width="18" height="18" fill="#10b981" stroke="#141413" stroke-width="2.5" />
    </svg>`;
  }
  if (id === "arcade_hud") {
    const m = 22;
    const L = 34;
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" fill="none" stroke="rgba(56,189,248,0.28)" stroke-width="2" />
      <path d="M ${m} ${m + L} L ${m} ${m} L ${m + L} ${m}" fill="none" stroke="#38bdf8" stroke-width="4" />
      <path d="M ${W - m - L} ${m} L ${W - m} ${m} L ${W - m} ${m + L}" fill="none" stroke="#38bdf8" stroke-width="4" />
      <path d="M ${m} ${H - m - L} L ${m} ${H - m} L ${m + L} ${H - m}" fill="none" stroke="#38bdf8" stroke-width="4" />
      <path d="M ${W - m - L} ${H - m} L ${W - m} ${H - m} L ${W - m} ${H - m - L}" fill="none" stroke="#38bdf8" stroke-width="4" />
    </svg>`;
  }
  if (id === "sketch_doodle") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <line x1="54" y1="0" x2="54" y2="${H}" stroke="rgba(225,29,72,0.28)" stroke-width="2" />
      <rect x="20" y="20" width="${W - 40}" height="${H - 40}" rx="12" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-dasharray="14 6 4 6" opacity="0.55" />
      <circle cx="${W - 44}" cy="44" r="7" fill="none" stroke="#0f766e" stroke-width="2.5" />
      <path d="M ${W - 64} 44 L ${W - 56} 44 M ${W - 32} 44 L ${W - 24} 44" stroke="#0f766e" stroke-width="2.5" stroke-linecap="round" />
    </svg>`;
  }
  if (id === "editorial_collage") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <line x1="32" y1="24" x2="${W - 32}" y2="24" stroke="#1c1917" stroke-width="3" />
      <line x1="32" y1="30" x2="${W - 32}" y2="30" stroke="#1c1917" stroke-width="1" />
      <line x1="32" y1="${H - 30}" x2="${W - 32}" y2="${H - 30}" stroke="#1c1917" stroke-width="1" />
      <line x1="32" y1="${H - 24}" x2="${W - 32}" y2="${H - 24}" stroke="#1c1917" stroke-width="3" />
    </svg>`;
  }
  if (id === "optical_light_table") {
    const ticks = [];
    for (let x = 60; x < W - 40; x += 60) {
      ticks.push(`<line x1="${x}" y1="18" x2="${x}" y2="28" stroke="rgba(148,163,184,0.38)" stroke-width="1.5" />`);
      ticks.push(`<line x1="${x}" y1="${H - 28}" x2="${x}" y2="${H - 18}" stroke="rgba(148,163,184,0.38)" stroke-width="1.5" />`);
    }
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="6" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="1.5" />
      ${ticks.join("")}
      <circle cx="38" cy="38" r="3" fill="#38bdf8" opacity="0.7" />
      <circle cx="${W - 38}" cy="38" r="3" fill="#38bdf8" opacity="0.7" />
      <circle cx="38" cy="${H - 38}" r="3" fill="#2dd4bf" opacity="0.7" />
      <circle cx="${W - 38}" cy="${H - 38}" r="3" fill="#2dd4bf" opacity="0.7" />
    </svg>`;
  }
  if (id === "kinetic_transit_atlas") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="12" fill="none" stroke="rgba(30,41,59,0.26)" stroke-width="2" />
      <path d="M 22 ${H - 64} L ${W - 180} ${H - 64} Q ${W - 140} ${H - 64} ${W - 120} ${H - 94} L ${W - 70} ${H - 160}" fill="none" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round" opacity="0.16" />
      <path d="M ${W - 22} 96 L ${W - 140} 96 Q ${W - 180} 96 ${W - 196} 130 L ${W - 220} 190" fill="none" stroke="#0f766e" stroke-width="7" stroke-linecap="round" opacity="0.18" />
      <circle cx="${W - 70}" cy="${H - 160}" r="8" fill="#ffffff" stroke="#1d4ed8" stroke-width="4" opacity="0.45" />
      <circle cx="${W - 140}" cy="96" r="8" fill="#ffffff" stroke="#0f766e" stroke-width="4" opacity="0.45" />
    </svg>`;
  }
  if (id === "annotated_workbench") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="rgba(24,24,27,0.24)" stroke-width="2" />
      <line x1="22" y1="54" x2="${W - 22}" y2="54" stroke="rgba(24,24,27,0.12)" stroke-width="1.5" />
      <path d="M ${W - 92} 34 L ${W - 34} 34 L ${W - 34} 92" fill="none" stroke="#e11d48" stroke-width="3.5" stroke-linecap="round" />
    </svg>`;
  }
  if (id === "illustrated_field_manual") {
    return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#1c1917" stroke-width="2" />
      <path d="M 14 32 L 32 32 M 32 14 L 32 32" stroke="#1c1917" stroke-width="2" />
      <path d="M ${W - 14} 32 L ${W - 32} 32 M ${W - 32} 14 L ${W - 32} 32" stroke="#1c1917" stroke-width="2" />
      <path d="M 14 ${H - 32} L 32 ${H - 32} M 32 ${H - 14} L 32 ${H - 32}" stroke="#1c1917" stroke-width="2" />
      <path d="M ${W - 14} ${H - 32} L ${W - 32} ${H - 32} M ${W - 32} ${H - 14} L ${W - 32} ${H - 32}" stroke="#1c1917" stroke-width="2" />
    </svg>`;
  }
  // architectural_cutaway default
  return `<svg class="bg-decor" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#1f2937" stroke-width="2" />
    <rect x="30" y="30" width="${W - 60}" height="${H - 60}" fill="none" stroke="rgba(43,111,120,0.25)" stroke-width="1" />
    <rect x="22" y="22" width="12" height="12" fill="#2b6f78" />
    <rect x="${W - 34}" y="${H - 34}" width="12" height="12" fill="#d49a45" />
  </svg>`;
}

/**
 * Crafted theme-native fallback graphic when no heroImageDataUri or cutoutImageDataUri
 * is provided, ensuring even pure-typographic covers feel rich and art-directed.
 */
function buildThemeCenterpieceArt(preset, { heroMetric, symbolSvg, isPortrait }) {
  const id = preset.id;
  if (symbolSvg) {
    return `<div class="centerpiece-symbol-wrap">
      <div class="centerpiece-symbol-halo"></div>
      <div class="centerpiece-symbol">${symbolSvg}</div>
      <div class="centerpiece-caption">${escHtml(preset.previewLabel)}</div>
    </div>`;
  }
  if (id === "arcade_hud") {
    const blocks = Array.from({ length: 10 }, (_, i) => {
      const fill = i < 7 ? "#2dd4bf" : i < 9 ? "#fbbf24" : "#fb5a6a";
      return `<rect x="${20 + i * 28}" y="72" width="22" height="32" fill="${fill}" />`;
    }).join("");
    return `<svg class="centerpiece-svg" viewBox="0 0 320 140" aria-hidden="true">
      <rect x="6" y="6" width="308" height="128" fill="#0b1120" stroke="#38bdf8" stroke-width="2.5" />
      <text x="20" y="38" fill="#38bdf8" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">SYSTEM TELEMETRY // ACTIVE</text>
      <text x="20" y="58" fill="#fbbf24" font-family="ui-monospace, monospace" font-size="12" font-weight="700">HP / THROUGHPUT GAUGE</text>
      ${blocks}
      <line x1="20" y1="118" x2="296" y2="118" stroke="rgba(56,189,248,0.4)" stroke-width="2" />
    </svg>`;
  }
  if (id === "pop_zine_brutalist") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="14" y="18" width="292" height="126" fill="#141413" />
      <rect x="6" y="10" width="292" height="126" fill="#fb5a6a" stroke="#141413" stroke-width="4" />
      <rect x="24" y="28" width="110" height="30" fill="#facc15" stroke="#141413" stroke-width="3" />
      <text x="36" y="48" fill="#141413" font-family="sans-serif" font-size="14" font-weight="900" letter-spacing="1">VERIFIED</text>
      <rect x="24" y="76" width="256" height="40" fill="#fffdf5" stroke="#141413" stroke-width="3" />
      <rect x="30" y="82" width="198" height="28" fill="#10b981" />
      <polygon points="262,24 270,40 288,42 274,54 278,72 262,62 246,72 250,54 236,42 254,40" fill="#facc15" stroke="#141413" stroke-width="3" />
    </svg>`;
  }
  if (id === "sketch_doodle") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="14" y="14" width="292" height="132" rx="14" fill="#ffffff" stroke="#1e293b" stroke-width="3" />
      <rect x="34" y="34" width="96" height="44" rx="8" fill="#ffe4e6" stroke="#1e293b" stroke-width="2.5" />
      <line x1="48" y1="46" x2="116" y2="66" stroke="#e11d48" stroke-width="3" stroke-linecap="round" />
      <line x1="116" y1="46" x2="48" y2="66" stroke="#e11d48" stroke-width="3" stroke-linecap="round" />
      <path d="M 140 56 Q 165 36 184 56" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round" />
      <path d="M 176 48 L 186 56 L 176 64" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="194" y="34" width="92" height="44" rx="8" fill="#bbf7d0" stroke="#1e293b" stroke-width="2.5" />
      <path d="M 224 56 L 236 66 L 258 44" fill="none" stroke="#0f766e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="34" y="98" width="252" height="24" rx="6" fill="#fde047" />
      <text x="160" y="115" text-anchor="middle" fill="#1e293b" font-family="sans-serif" font-size="13" font-weight="800" letter-spacing="1">BEFORE &rarr; AFTER</text>
    </svg>`;
  }
  if (id === "editorial_collage") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="10" y="12" width="300" height="136" fill="#efe7d6" stroke="#1c1917" stroke-width="2" />
      <rect x="10" y="12" width="300" height="10" fill="#b91c1c" />
      <line x1="28" y1="46" x2="292" y2="46" stroke="#1c1917" stroke-width="1.5" />
      <rect x="28" y="60" width="92" height="66" fill="#1c1917" />
      <rect x="134" y="60" width="158" height="24" fill="#facc15" />
      <rect x="134" y="94" width="158" height="10" fill="rgba(28,25,23,0.22)" />
      <rect x="134" y="112" width="116" height="10" fill="rgba(28,25,23,0.22)" />
      <text x="74" y="102" text-anchor="middle" fill="#faf5e8" font-family="Georgia, serif" font-size="24" font-weight="700">01</text>
      <text x="144" y="77" fill="#1c1917" font-family="sans-serif" font-size="13" font-weight="800" letter-spacing="1">AUDIT SUMMARY</text>
    </svg>`;
  }
  if (id === "optical_light_table") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="10" y="10" width="300" height="140" rx="6" fill="rgba(248,250,252,0.04)" stroke="rgba(56,189,248,0.45)" stroke-width="1.5" />
      <path d="M 32 118 Q 110 112 162 72 T 288 38" fill="none" stroke="#38bdf8" stroke-width="3.5" />
      <path d="M 32 118 Q 110 118 162 96 T 288 86" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 5" />
      <circle cx="162" cy="72" r="6" fill="#2dd4bf" />
      <circle cx="288" cy="38" r="6" fill="#38bdf8" />
      <line x1="32" y1="126" x2="288" y2="126" stroke="rgba(148,163,184,0.35)" stroke-width="1.5" />
    </svg>`;
  }
  if (id === "kinetic_transit_atlas") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="10" y="10" width="300" height="140" rx="10" fill="#ffffff" stroke="#1e293b" stroke-width="2.5" />
      <path d="M 34 110 L 120 110 Q 150 110 166 80 L 194 46 L 286 46" fill="none" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round" />
      <path d="M 34 52 L 138 52 L 166 80 L 194 114 L 286 114" fill="none" stroke="#0f766e" stroke-width="7" stroke-linecap="round" />
      <circle cx="66" cy="110" r="8" fill="#ffffff" stroke="#1e293b" stroke-width="3" />
      <circle cx="166" cy="80" r="11" fill="#ffffff" stroke="#d97706" stroke-width="4" />
      <circle cx="256" cy="46" r="8" fill="#ffffff" stroke="#1e293b" stroke-width="3" />
      <circle cx="256" cy="114" r="8" fill="#e11d48" stroke="#1e293b" stroke-width="3" />
    </svg>`;
  }
  if (id === "annotated_workbench") {
    return `<svg class="centerpiece-svg" viewBox="0 0 320 160" aria-hidden="true">
      <rect x="14" y="14" width="292" height="132" fill="#fffdf8" stroke="#18181b" stroke-width="2" />
      <rect x="30" y="32" width="128" height="10" fill="#18181b" opacity="0.18" />
      <rect x="30" y="54" width="232" height="10" fill="#0284c7" opacity="0.22" />
      <rect x="30" y="76" width="186" height="10" fill="#18181b" opacity="0.18" />
      <rect x="30" y="98" width="212" height="10" fill="#0f766e" opacity="0.28" />
      <ellipse cx="146" cy="59" rx="126" ry="18" fill="none" stroke="#e11d48" stroke-width="3.2" />
      <rect x="200" y="114" width="90" height="22" fill="#18181b" />
      <text x="245" y="129" text-anchor="middle" fill="#fbbf24" font-family="ui-monospace, monospace" font-size="11" font-weight="700">VERIFIED</text>
    </svg>`;
  }
  // architectural_cutaway & illustrated_field_manual
  const cols = isPortrait ? 6 : 6;
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const fill = idx < 11 ? preset.accentPrimary : idx < 15 ? preset.accentSecondary : preset.winColor;
      cells.push(`<rect x="${30 + c * 44}" y="${34 + r * 32}" width="34" height="22" rx="3" fill="${fill}" stroke="${preset.border}" stroke-width="1.5" />`);
    }
  }
  return `<svg class="centerpiece-svg" viewBox="0 0 320 150" aria-hidden="true">
    <rect x="10" y="10" width="300" height="130" rx="4" fill="${preset.surface}" stroke="${preset.border}" stroke-width="2" />
    ${cells.join("")}
  </svg>`;
}

function buildThemeSurfaceCss(preset) {
  switch (preset.id) {
    case "pop_zine_brutalist":
      return `background-color:${preset.bg};
        background-image:radial-gradient(rgba(20,20,19,0.10) 1.5px, transparent 1.5px);
        background-size:20px 20px;`;
    case "arcade_hud":
      return `background-color:${preset.bg};
        background-image:
          repeating-linear-gradient(0deg, rgba(255,255,255,0.028) 0px, rgba(255,255,255,0.028) 1px, transparent 1px, transparent 4px),
          linear-gradient(rgba(56,189,248,0.08) 1px, transparent 1px),
          linear-gradient(90deg, rgba(56,189,248,0.08) 1px, transparent 1px);
        background-size:100% 4px, 28px 28px, 28px 28px;`;
    case "sketch_doodle":
      return `background-color:${preset.bg};
        background-image:repeating-linear-gradient(180deg, transparent 0px, transparent 33px, rgba(59,130,246,0.14) 33px, rgba(59,130,246,0.14) 34.5px);`;
    case "editorial_collage":
      return `background-color:${preset.bg};
        background-image:radial-gradient(rgba(28,25,23,0.05) 1px, transparent 1px);
        background-size:12px 12px;`;
    case "optical_light_table":
      return `background-color:${preset.bg};
        background-image:
          radial-gradient(ellipse at 72% 18%, rgba(56,189,248,0.14), transparent 58%),
          linear-gradient(rgba(148,163,184,0.07) 1px, transparent 1px),
          linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px);
        background-size:100% 100%, 32px 32px, 32px 32px;`;
    case "annotated_workbench":
      return `background-color:${preset.bg};
        background-image:repeating-linear-gradient(180deg, transparent 0px, transparent 47px, rgba(24,24,27,0.05) 47px, rgba(24,24,27,0.05) 48px);`;
    default:
      return `background-color:${preset.bg};`;
  }
}

const THEME_DEFAULT_COMPOSITION = {
  illustrated_field_manual: "cinema_bleed",
  kinetic_transit_atlas: "cinema_bleed",
  editorial_collage: "magazine_masthead",
  optical_light_table: "dark_cinema_center",
  arcade_hud: "dark_cinema_center",
  sketch_doodle: "reversed_polaroid",
  pop_zine_brutalist: "brutalist_poster",
  architectural_cutaway: "split_plate",
  annotated_workbench: "split_plate",
};

/**
 * Render self-contained, 100% offline CSP-safe HTML for a 16:9 (1280x720) or 9:16 (720x1280)
 * cover thumbnail natively styled for any of Impulse's 9 themes across 6 distinct poster archetypes.
 */
export function buildThumbnailHtml({
  ratio = "16x9",
  theme = "architectural_cutaway",
  composition = "auto",
  kicker = "EXPLAINER BRIEF",
  headline = "Inside the Real Mechanism",
  heroMetric = "KEY INSIGHT",
  subline = "Concrete visual breakdown under 60s",
  heroImageDataUri = null,
  cutoutImageDataUri = null,
  symbolSvgHtml = null,
} = {}) {
  const normRatio = /^(?:9x16|9:16|mobile|portrait|shorts)$/i.test(String(ratio || "")) ? "9x16" : "16x9";
  const isPortrait = normRatio === "9x16";
  const W = isPortrait ? 720 : 1280;
  const H = isPortrait ? 1280 : 720;

  const themeKey = typeof theme === "object" && theme?.id
    ? normalizeThemeId(theme.id)
    : normalizeThemeId(theme);
  const spec = getThemeSpec(themeKey);
  const preset = THUMBNAIL_THEME_PRESETS[spec.id] || THUMBNAIL_THEME_PRESETS.architectural_cutaway;

  const cleanKicker = cleanSpaces(kicker || "EXPLAINER BRIEF").toUpperCase();
  const cleanHeadline = cleanSpaces(headline || "Inside the Real Mechanism");
  const cleanMetric = cleanSpaces(heroMetric || "KEY INSIGHT");
  const cleanSubline = cleanSpaces(subline || "");
  const safeSymbolSvg = sanitizeInlineSvg(symbolSvgHtml);

  const hasHeroImg = Boolean(heroImageDataUri);
  const hasCutout = Boolean(cutoutImageDataUri);
  const hasBitmap = hasHeroImg || hasCutout;
  const wideLeftCol = !isPortrait && !hasBitmap;

  const rawComp = String(composition || "auto").trim().toLowerCase();
  const resolvedComp = isPortrait
    ? "portrait"
    : !hasBitmap
      ? "split_plate"
      : rawComp && rawComp !== "auto"
        ? rawComp
        : (hasCutout && !hasHeroImg)
          ? (THEME_DEFAULT_COMPOSITION[preset.id] === "reversed_polaroid"
              ? "reversed_polaroid"
              : THEME_DEFAULT_COMPOSITION[preset.id] === "magazine_masthead"
                ? "magazine_masthead"
                : THEME_DEFAULT_COMPOSITION[preset.id] === "dark_cinema_center"
                  ? "dark_cinema_center"
                  : THEME_DEFAULT_COMPOSITION[preset.id] === "brutalist_poster"
                    ? "brutalist_poster"
                    : "split_plate")
          : (THEME_DEFAULT_COMPOSITION[preset.id] || "split_plate");

  const headlinePx = computeHeadlineFontPx(cleanHeadline, { isPortrait, wideColumn: wideLeftCol || resolvedComp === "magazine_masthead" || resolvedComp === "cinema_bleed" });
  const metricPx = computeMetricFontPx(cleanMetric, { isPortrait, wideMetricCard: wideLeftCol });
  const backdropCss = buildThemeSurfaceCss(preset);
  const bgDecorSvg = buildBackdropDecorSvg(preset, W, H);
  const metricHtml = formatMetricHtml(cleanMetric);

  const isBrutalist = preset.id === "pop_zine_brutalist";
  const isArcade = preset.id === "arcade_hud";
  const isSketch = preset.id === "sketch_doodle";
  const isEditorial = preset.id === "editorial_collage";
  const isOptical = preset.id === "optical_light_table";
  const isWorkbench = preset.id === "annotated_workbench";

  const headlineInner = isSketch
    ? `<span class="hl-marker">${escHtml(cleanHeadline)}</span>`
    : escHtml(cleanHeadline);

  const kickerPrefix = isArcade
    ? `<span class="kicker-pips" aria-hidden="true">&#9632;&#9632;</span>`
    : preset.id === "kinetic_transit_atlas"
      ? `<span class="kicker-dot" aria-hidden="true"></span>`
      : "";

  // Visual stage markup (framed preview + optional cutout + optional inline symbol)
  let visualStageHtml = "";
  if (hasHeroImg) {
    visualStageHtml = `
      <div class="preview-frame">
        ${isSketch ? `<div class="tape tape-l"></div><div class="tape tape-r"></div>` : ""}
        <div class="preview-bar">
          <span class="preview-dot"></span>
          <span class="preview-tag">${escHtml(preset.previewLabel)}</span>
        </div>
        <div class="preview-viewport">
          <img class="preview-img" src="${escHtml(heroImageDataUri)}" alt="" />
        </div>
        ${hasCutout ? `<img class="cutout-float cutout-over-preview" src="${escHtml(cutoutImageDataUri)}" alt="" />` : ""}
      </div>`;
  } else if (hasCutout) {
    visualStageHtml = `
      <div class="cutout-stage">
        ${isSketch ? `<div class="tape tape-l"></div><div class="tape tape-r"></div>` : ""}
        <div class="cutout-backdrop-ring"></div>
        <img class="cutout-float cutout-hero" src="${escHtml(cutoutImageDataUri)}" alt="" />
      </div>`;
  } else {
    visualStageHtml = `
      <div class="centerpiece-card">
        ${buildThemeCenterpieceArt(preset, { heroMetric: cleanMetric, symbolSvg: safeSymbolSvg, isPortrait })}
      </div>`;
  }

  const symbolBadgeHtml = safeSymbolSvg && hasBitmap
    ? `<div class="symbol-medallion" aria-hidden="true">${safeSymbolSvg}</div>`
    : "";

  const metricCardHtml = `
    <div class="metric-card">
      <div class="metric-head">
        <span class="metric-pill">${escHtml(preset.metricLabel)}</span>
        ${isArcade ? `<span class="arcade-hp-mini" aria-hidden="true"><i></i><i></i><i></i><i></i><i class="dim"></i></span>` : ""}
      </div>
      <div class="metric-value">${metricHtml}</div>
    </div>`;

  const sublineHtml = cleanSubline
    ? `<div class="subline-card"><div class="subline-text">${escHtml(cleanSubline)}</div></div>`
    : "";

  let bodyContent = "";
  if (isPortrait) {
    bodyContent = `
      <div class="stage portrait">
        <div class="top-row">
          <div class="kicker-badge">${kickerPrefix}<span>${escHtml(cleanKicker)}</span></div>
          ${symbolBadgeHtml || `<div class="theme-chip">${escHtml(isArcade ? "60FPS HUD" : isEditorial ? "BRIEF" : "IMPULSE")}</div>`}
        </div>
        <div class="headline-wrap">
          <h1 class="headline">${headlineInner}</h1>
        </div>
        ${metricCardHtml}
        <div class="visual-zone ${hasBitmap ? "has-bitmap" : "is-art"}">
          ${visualStageHtml}
        </div>
        ${sublineHtml}
      </div>`;
  } else if (resolvedComp === "cinema_bleed" && hasHeroImg) {
    bodyContent = `
      <div class="stage comp-cinema">
        <img class="cinema-bg-img" src="${escHtml(heroImageDataUri)}" alt="" />
        <div class="cinema-scrim"></div>
        <div class="cinema-bottom">
          <div class="cinema-title-col">
            <span class="cinema-kicker">${escHtml(cleanKicker)}</span>
            <h1 class="cinema-headline">${escHtml(cleanHeadline)}</h1>
            ${cleanSubline ? `<p class="cinema-sub">${escHtml(cleanSubline)}</p>` : ""}
          </div>
          ${cleanMetric ? `<div class="cinema-stat"><span class="cinema-stat-val">${metricHtml}</span></div>` : ""}
        </div>
      </div>`;
  } else if (resolvedComp === "magazine_masthead") {
    bodyContent = `
      <div class="stage comp-masthead">
        <div class="mast-head">
          <div class="mast-meta-row">
            <span class="mast-kicker">${escHtml(cleanKicker)}</span>
            <span class="mast-metric">${metricHtml}</span>
          </div>
          <h1 class="mast-headline">${escHtml(cleanHeadline)}</h1>
          ${cleanSubline ? `<p class="mast-sub">${escHtml(cleanSubline)}</p>` : ""}
        </div>
        <div class="mast-art">
          ${hasHeroImg
            ? `<img class="mast-img" src="${escHtml(heroImageDataUri)}" alt="" />`
            : `<div class="mast-cutout-wrap"><div class="cutout-backdrop-ring"></div><img class="cutout-float mast-cutout" src="${escHtml(cutoutImageDataUri)}" alt="" /></div>`}
        </div>
      </div>`;
  } else if (resolvedComp === "dark_cinema_center") {
    bodyContent = `
      <div class="stage comp-darkcenter">
        <div class="dc-top">
          <span class="dc-kicker">${escHtml(cleanKicker)}</span>
          <span class="dc-metric">${metricHtml}</span>
        </div>
        <div class="dc-visual">
          ${hasHeroImg
            ? `<div class="dc-frame"><img class="dc-img" src="${escHtml(heroImageDataUri)}" alt="" /></div>`
            : `<div class="dc-cutout-wrap"><div class="cutout-backdrop-ring"></div><img class="cutout-float dc-cutout" src="${escHtml(cutoutImageDataUri)}" alt="" /></div>`}
        </div>
        <div class="dc-bottom">
          <h1 class="dc-headline">${escHtml(cleanHeadline)}</h1>
          ${cleanSubline ? `<p class="dc-sub">${escHtml(cleanSubline)}</p>` : ""}
        </div>
      </div>`;
  } else if (resolvedComp === "reversed_polaroid") {
    bodyContent = `
      <div class="stage comp-polaroid">
        <div class="pol-left">
          <div class="pol-card">
            <div class="tape tape-l"></div>
            <div class="tape tape-r"></div>
            ${hasHeroImg
              ? `<img class="pol-img" src="${escHtml(heroImageDataUri)}" alt="" />`
              : `<div class="pol-cutout-wrap"><img class="cutout-float pol-cutout" src="${escHtml(cutoutImageDataUri)}" alt="" /></div>`}
            <div class="pol-caption">${escHtml(cleanKicker)}</div>
          </div>
        </div>
        <div class="pol-right">
          <h1 class="pol-headline">${headlineInner}</h1>
          <div class="pol-stat">
            <span class="pol-stat-val">${metricHtml}</span>
          </div>
          ${cleanSubline ? `<p class="pol-sub">${escHtml(cleanSubline)}</p>` : ""}
        </div>
      </div>`;
  } else if (resolvedComp === "brutalist_poster") {
    bodyContent = `
      <div class="stage comp-brutalist">
        <div class="brut-top">
          <div class="brut-title-block">
            <span class="brut-kicker">${escHtml(cleanKicker)}</span>
            <h1 class="brut-headline">${escHtml(cleanHeadline)}</h1>
          </div>
          <div class="brut-stamp">
            <span class="brut-stamp-lbl">${escHtml(preset.metricLabel)}</span>
            <span class="brut-stamp-val">${metricHtml}</span>
          </div>
        </div>
        <div class="brut-art-row">
          <div class="brut-art">
            ${hasHeroImg
              ? `<img class="brut-img" src="${escHtml(heroImageDataUri)}" alt="" />`
              : `<div class="brut-cutout-wrap"><img class="cutout-float brut-cutout" src="${escHtml(cutoutImageDataUri)}" alt="" /></div>`}
          </div>
          ${cleanSubline ? `<div class="brut-foot">${escHtml(cleanSubline)}</div>` : ""}
        </div>
      </div>`;
  } else if (wideLeftCol) {
    bodyContent = `
      <div class="stage landscape no-bitmap">
        <div class="col-left">
          <div class="top-row">
            <div class="kicker-badge">${kickerPrefix}<span>${escHtml(cleanKicker)}</span></div>
          </div>
          <div class="headline-wrap">
            <h1 class="headline">${headlineInner}</h1>
          </div>
          ${sublineHtml}
        </div>
        <div class="col-right">
          ${metricCardHtml}
          <div class="visual-zone is-art">
            ${visualStageHtml}
          </div>
        </div>
      </div>`;
  } else {
    bodyContent = `
      <div class="stage landscape with-bitmap">
        <div class="col-left">
          <div class="top-row">
            <div class="kicker-badge">${kickerPrefix}<span>${escHtml(cleanKicker)}</span></div>
          </div>
          <div class="headline-wrap">
            <h1 class="headline">${headlineInner}</h1>
          </div>
          ${metricCardHtml}
          ${sublineHtml}
        </div>
        <div class="col-right">
          <div class="visual-zone has-bitmap">
            ${visualStageHtml}
          </div>
        </div>
      </div>`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${W}px;
    height: ${H}px;
    overflow: hidden;
    font-family: ${FONT_SANS};
    -webkit-font-smoothing: antialiased;
  }
  .thumb-canvas {
    position: relative;
    width: ${W}px;
    height: ${H}px;
    overflow: hidden;
    ${backdropCss}
    color: ${preset.ink};
  }
  .bg-decor {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }
  .stage {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
  }

  /* ---- Landscape 16:9 (1280x720) ---- */
  .stage.landscape {
    display: flex;
    align-items: stretch;
    gap: 34px;
    padding: 46px 52px;
  }
  .stage.landscape.with-bitmap .col-left {
    flex: 0 0 606px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 18px;
  }
  .stage.landscape.with-bitmap .col-right {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .stage.landscape.no-bitmap .col-left {
    flex: 0 0 684px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 28px;
  }
  .stage.landscape.no-bitmap .col-right {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 24px;
  }

  /* ---- Portrait 9:16 (720x1280) ---- */
  .stage.portrait {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
    padding: 50px 44px 48px 44px;
  }

  /* ---- Top Row & Kicker ---- */
  .top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    min-height: 46px;
  }
  .kicker-badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    max-width: 100%;
    padding: ${isEditorial ? "7px 16px" : "9px 18px"};
    background: ${preset.kickerBg};
    color: ${preset.kickerFg};
    font-family: ${preset.kickerFont};
    font-size: ${isPortrait ? "19px" : "18px"};
    font-weight: 800;
    letter-spacing: ${isArcade || isOptical || isWorkbench ? "0.14em" : "0.11em"};
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border-radius: ${preset.radiusBadge}px;
    border: ${isEditorial ? "0" : `${Math.max(2, preset.borderW - 1)}px solid ${preset.border}`};
    box-shadow: ${isBrutalist ? preset.shadowSm : isArcade ? preset.shadowSm : isSketch ? preset.shadowSm : "none"};
    ${isBrutalist ? "transform: rotate(-0.8deg);" : ""}
    ${isSketch ? "transform: rotate(-0.7deg); border-radius: 12px 4px 10px 5px;" : ""}
  }
  .kicker-pips {
    color: #fbbf24;
    font-size: 13px;
    letter-spacing: 3px;
  }
  .kicker-dot {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #0f766e;
    border: 2px solid #ffffff;
    flex: 0 0 auto;
  }
  .theme-chip {
    flex: 0 0 auto;
    font-family: ${FONT_MONO};
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${isBrutalist ? "#141413" : preset.inkMuted};
    background: ${isBrutalist ? "#fffdf5" : "transparent"};
    padding: 6px 12px;
    border: ${isBrutalist ? "3px solid #141413" : `1.5px solid ${preset.dark ? "rgba(148,163,184,0.34)" : "rgba(28,25,23,0.26)"}`};
    box-shadow: ${isBrutalist ? "4px 4px 0 #141413" : "none"};
    border-radius: ${preset.radiusBadge}px;
  }
  .symbol-medallion {
    flex: 0 0 auto;
    width: ${isPortrait ? "58px" : "54px"};
    height: ${isPortrait ? "58px" : "54px"};
    padding: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${preset.surface};
    border: ${preset.borderW}px solid ${preset.border};
    border-radius: ${preset.radiusCard}px;
    box-shadow: ${preset.shadowSm};
  }
  .symbol-medallion svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  /* ---- Headline ---- */
  .headline-wrap {
    ${isBrutalist
      ? `background: ${preset.headlineBg};
         border: 4px solid #141413;
         box-shadow: 8px 8px 0 #141413;
         padding: ${isPortrait ? "22px 24px" : "20px 24px"};`
      : isWorkbench
        ? `background: #fffdf8;
           border: 2px solid #18181b;
           box-shadow: 5px 6px 0 rgba(24,24,27,0.16);
           padding: 18px 22px;
           border-left: 8px solid #e11d48;`
        : preset.id === "architectural_cutaway"
          ? `border-left: 7px solid #d49a45; padding-left: 20px;`
          : isArcade
            ? `border-left: 6px solid #38bdf8; padding-left: 20px;`
            : isEditorial
              ? `border-top: 2px solid #1c1917; padding-top: 14px;`
              : ""}
  }
  .headline {
    margin: 0;
    font-family: ${preset.displayFont};
    font-size: ${headlinePx}px;
    font-weight: ${isEditorial ? "700" : "900"};
    line-height: ${isEditorial ? "1.06" : "1.05"};
    letter-spacing: ${isEditorial ? "-0.015em" : "-0.028em"};
    color: ${preset.headlineFg};
    overflow-wrap: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    ${isArcade ? "text-shadow: 0 2px 18px rgba(56,189,248,0.22);" : ""}
  }
  .hl-marker {
    background: linear-gradient(180deg, transparent 28%, #fde047 28%, #fde047 90%, transparent 90%);
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    padding: 0 8px 2px 4px;
  }

  /* ---- Hero Metric Card ---- */
  .metric-card {
    background: ${preset.metricBg};
    border: ${preset.borderW}px solid ${isArcade ? "#38bdf8" : preset.border};
    border-radius: ${preset.radiusCard}px;
    box-shadow: ${preset.shadow};
    padding: ${isPortrait ? "20px 24px 22px" : "16px 22px 18px"};
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;
    ${isEditorial ? "border-left: 10px solid #b91c1c;" : ""}
    ${preset.id === "illustrated_field_manual" ? "border-left: 8px solid #0f766e;" : ""}
    ${preset.id === "kinetic_transit_atlas" ? "border-left: 9px solid #1d4ed8;" : ""}
    ${preset.id === "architectural_cutaway" ? "border-top: 6px solid #2b6f78;" : ""}
    ${isOptical ? "border-color: rgba(56,189,248,0.52); backdrop-filter: blur(4px);" : ""}
  }
  .metric-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .metric-pill {
    display: inline-block;
    padding: 4px 10px;
    background: ${preset.metricSubBg};
    color: ${preset.metricSubFg};
    font-family: ${preset.kickerFont};
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    border-radius: ${isBrutalist || isArcade ? "0px" : "3px"};
    ${isBrutalist ? "border: 2.5px solid #141413;" : ""}
  }
  .arcade-hp-mini {
    display: inline-flex;
    gap: 5px;
  }
  .arcade-hp-mini i {
    display: block;
    width: 14px;
    height: 12px;
    background: #2dd4bf;
  }
  .arcade-hp-mini i.dim {
    background: #1e293b;
    border: 1px solid rgba(56,189,248,0.45);
  }
  .metric-value {
    font-family: ${preset.metricFont};
    font-size: ${metricPx}px;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: ${preset.metricFg};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    ${isArcade ? "text-shadow: 0 0 22px rgba(45,212,191,0.44);" : ""}
    ${isOptical ? "text-shadow: 0 0 18px rgba(45,212,191,0.28);" : ""}
  }
  .m-arrow {
    display: inline-block;
    margin: 0 0.16em;
    color: ${isBrutalist ? "#ffffff" : isArcade ? "#fbbf24" : isEditorial ? "#fb7185" : preset.alertColor};
  }

  /* ---- Subline ---- */
  .subline-card {
    ${isBrutalist
      ? `background: #fffdf5; border: 3.5px solid #141413; box-shadow: 5px 5px 0 #141413; padding: 12px 18px;`
      : isArcade
        ? `background: #111827; border: 2px solid rgba(56,189,248,0.5); padding: 12px 16px;`
        : isEditorial
          ? `border-top: 1.5px solid rgba(28,25,23,0.34); padding-top: 12px;`
          : isSketch
            ? `border-bottom: 3px dashed rgba(30,41,59,0.34); padding-bottom: 8px;`
            : `padding: 4px 2px;`}
  }
  .subline-text {
    font-family: ${isArcade || isWorkbench ? FONT_MONO : isEditorial ? FONT_SERIF : FONT_SANS};
    font-style: ${isEditorial ? "italic" : "normal"};
    font-size: ${isPortrait ? "24px" : "22px"};
    font-weight: ${isEditorial ? "400" : "700"};
    line-height: 1.28;
    color: ${isBrutalist ? "#141413" : isArcade ? "#e2e8f0" : preset.inkMuted};
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* ---- Visual Stage (Hero Frame / Cutout / Centerpiece) ---- */
  .visual-zone {
    position: relative;
    width: 100%;
    ${isPortrait
      ? "flex: 1 1 auto; min-height: 360px; max-height: 540px; display: flex; align-items: stretch;"
      : hasBitmap
        ? "height: 580px; display: flex; align-items: center;"
        : "display: flex; align-items: stretch;"}
  }
  .preview-frame {
    position: relative;
    width: 100%;
    height: ${isPortrait ? "auto" : "auto"};
    display: flex;
    flex-direction: column;
    background: ${preset.surface};
    border: ${preset.borderW}px solid ${preset.border};
    border-radius: ${preset.radiusCard}px;
    box-shadow: ${preset.shadowLg};
    padding: ${isBrutalist ? "10px" : isEditorial ? "12px" : "10px"};
    ${isBrutalist ? "transform: rotate(0.8deg);" : ""}
    ${isSketch ? "border-radius: 14px 6px 12px 8px;" : ""}
  }
  .preview-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 4px 8px 4px;
    flex: 0 0 auto;
  }
  .preview-dot {
    width: 10px;
    height: 10px;
    border-radius: ${isBrutalist || isArcade ? "0px" : "50%"};
    background: ${preset.alertColor};
    ${isBrutalist ? "border: 2px solid #141413;" : ""}
  }
  .preview-tag {
    font-family: ${FONT_MONO};
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.12em;
    color: ${preset.inkMuted};
  }
  .preview-viewport {
    position: relative;
    flex: 0 0 auto;
    width: 100%;
    aspect-ratio: ${isPortrait ? "9 / 16" : "16 / 9"};
    max-height: ${isPortrait ? "490px" : "430px"};
    overflow: hidden;
    background: ${preset.bg};
    border: ${isBrutalist ? "3px solid #141413" : `1.5px solid ${preset.dark ? "rgba(148,163,184,0.28)" : "rgba(28,25,23,0.18)"}`};
  }
  .preview-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: center;
    display: block;
  }

  /* ---- Alpha-Transparent Cutout Compositing ---- */
  .cutout-stage {
    position: relative;
    width: 100%;
    height: ${isPortrait ? "100%" : "500px"};
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${preset.surface};
    border: ${preset.borderW}px solid ${preset.border};
    border-radius: ${preset.radiusCard}px;
    box-shadow: ${preset.shadowLg};
    overflow: hidden;
  }
  .cutout-backdrop-ring {
    position: absolute;
    width: 340px;
    height: 340px;
    border-radius: ${isBrutalist || isArcade ? "0px" : "50%"};
    background: ${preset.accentSecondary};
    opacity: ${preset.dark ? "0.14" : "0.35"};
    ${isBrutalist ? "border: 4px solid #141413; opacity: 1; transform: rotate(4deg);" : ""}
  }
  .cutout-float {
    display: block;
    object-fit: contain;
    pointer-events: none;
    filter: ${preset.dark
      ? "drop-shadow(0 16px 26px rgba(0,0,0,0.68))"
      : isBrutalist
        ? "drop-shadow(8px 8px 0 rgba(20,20,19,0.92))"
        : "drop-shadow(0 16px 24px rgba(15,23,42,0.28))"};
  }
  .cutout-hero {
    position: relative;
    z-index: 2;
    max-width: 86%;
    max-height: 86%;
  }
  .cutout-over-preview {
    position: absolute;
    z-index: 4;
    right: -14px;
    bottom: -14px;
    max-width: ${isPortrait ? "52%" : "54%"};
    max-height: ${isPortrait ? "72%" : "68%"};
  }

  /* ---- Archetype 1: Full-Bleed Cinema Poster ---- */
  .comp-cinema {
    padding: 0;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
  .cinema-bg-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    z-index: 0;
  }
  .cinema-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to top,
      rgba(9, 13, 20, 0.96) 0%,
      rgba(9, 13, 20, 0.80) 34%,
      rgba(9, 13, 20, 0.14) 64%,
      rgba(9, 13, 20, 0.0) 100%
    );
    z-index: 1;
  }
  .cinema-kicker {
    display: inline-block;
    font-family: ${FONT_MONO};
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: #00d9a3;
    margin-bottom: 10px;
  }
  .cinema-bottom {
    position: relative;
    z-index: 2;
    padding: 0 52px 44px;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 32px;
  }
  .cinema-title-col { flex: 1 1 auto; min-width: 0; }
  .cinema-headline {
    margin: 0;
    font-family: ${FONT_SANS};
    font-size: ${Math.min(58, Math.max(44, headlinePx))}px;
    font-weight: 850;
    line-height: 1.05;
    letter-spacing: -0.028em;
    color: #ffffff;
    text-shadow: 0 3px 20px rgba(0, 0, 0, 0.55);
  }
  .cinema-sub {
    margin: 12px 0 0;
    font-size: 21px;
    font-weight: 500;
    color: rgba(241, 245, 249, 0.88);
    max-width: 760px;
  }
  .cinema-stat {
    flex: 0 0 auto;
    text-align: right;
    border-left: 3px solid ${preset.accent};
    padding-left: 20px;
  }
  .cinema-stat-val {
    font-family: ${FONT_MONO};
    font-size: 40px;
    font-weight: 900;
    color: #ffffff;
    white-space: nowrap;
  }

  /* ---- Archetype 2: Magazine Front-Cover Masthead ---- */
  .comp-masthead {
    padding: 34px 56px 36px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .mast-head {
    border-bottom: 2.5px solid ${preset.border};
    padding-bottom: 16px;
    flex: 0 0 auto;
  }
  .mast-meta-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  .mast-kicker {
    font-family: ${FONT_MONO};
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: ${preset.alertColor};
  }
  .mast-metric {
    font-family: ${FONT_MONO};
    font-size: 22px;
    font-weight: 900;
    color: ${preset.ink};
    background: ${preset.accentSecondary};
    padding: 3px 12px;
  }
  .mast-headline {
    margin: 0;
    font-family: ${preset.headlineFont};
    font-size: ${Math.min(58, Math.max(44, headlinePx))}px;
    font-weight: 900;
    line-height: 1.04;
    letter-spacing: -0.025em;
    color: ${preset.ink};
  }
  .mast-sub {
    margin: 8px 0 0;
    font-size: 19px;
    font-style: italic;
    color: ${preset.inkMuted};
  }
  .mast-art {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${preset.surface};
    border: 1.5px solid ${preset.border};
    padding: 10px;
    overflow: hidden;
  }
  .mast-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .mast-cutout-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mast-cutout { max-height: 92%; max-width: 85%; position: relative; z-index: 2; }

  /* ---- Archetype 3: Dark Centered Lab / Studio Title Card ---- */
  .comp-darkcenter {
    padding: 32px 54px 36px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
  }
  .dc-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(148, 163, 184, 0.24);
    padding-bottom: 12px;
    flex: 0 0 auto;
  }
  .dc-kicker {
    font-family: ${FONT_MONO};
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.18em;
    color: ${preset.accent};
  }
  .dc-metric {
    font-family: ${FONT_MONO};
    font-size: 20px;
    font-weight: 800;
    color: ${preset.accentSecondary};
    letter-spacing: 0.04em;
  }
  .dc-visual {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dc-frame {
    height: 100%;
    aspect-ratio: 16 / 9;
    max-width: 100%;
    border: 1.5px solid rgba(148, 163, 184, 0.34);
    border-radius: 4px;
    overflow: hidden;
    background: ${preset.bg};
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  }
  .dc-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .dc-cutout-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dc-cutout { max-height: 92%; max-width: 78%; position: relative; z-index: 2; }
  .dc-bottom {
    text-align: center;
    flex: 0 0 auto;
  }
  .dc-headline {
    margin: 0;
    font-family: ${FONT_SANS};
    font-size: ${Math.min(48, Math.max(36, headlinePx - 8))}px;
    font-weight: 820;
    line-height: 1.08;
    letter-spacing: -0.028em;
    color: ${preset.ink};
  }
  .dc-sub {
    margin: 6px 0 0;
    font-size: 18px;
    color: ${preset.inkMuted};
  }

  /* ---- Archetype 4: Reversed Left-Polaroid Field Sketch ---- */
  .comp-polaroid {
    padding: 44px 54px;
    display: grid;
    grid-template-columns: 1.18fr 0.88fr;
    gap: 44px;
    align-items: center;
  }
  .pol-left { display: flex; align-items: center; justify-content: center; }
  .pol-card {
    position: relative;
    width: 100%;
    background: #ffffff;
    border: 2.5px solid #1e293b;
    border-radius: 6px;
    padding: 14px 14px 18px;
    box-shadow: 0 16px 32px rgba(15, 23, 42, 0.16);
    transform: rotate(-1.5deg);
  }
  .pol-img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    display: block;
    border: 1px solid rgba(30, 41, 59, 0.16);
  }
  .pol-cutout-wrap {
    width: 100%;
    aspect-ratio: 16 / 9;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f8fafc;
  }
  .pol-cutout { max-width: 88%; max-height: 88%; }
  .pol-caption {
    margin-top: 12px;
    font-family: ${FONT_MONO};
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.12em;
    color: #475569;
    text-align: center;
  }
  .pol-right {
    display: flex;
    flex-direction: column;
    gap: 22px;
    min-width: 0;
  }
  .pol-headline {
    margin: 0;
    font-family: ${preset.headlineFont};
    font-size: ${Math.min(52, Math.max(38, headlinePx - 2))}px;
    font-weight: 900;
    line-height: 1.14;
    letter-spacing: -0.02em;
    color: #1e293b;
  }
  .pol-stat {
    display: inline-flex;
    align-self: flex-start;
    border-bottom: 5px solid ${preset.accent};
    padding-bottom: 4px;
  }
  .pol-stat-val {
    font-family: ${FONT_MONO};
    font-size: 42px;
    font-weight: 900;
    color: ${preset.accent};
  }
  .pol-sub {
    margin: 0;
    font-size: 21px;
    font-weight: 600;
    color: #475569;
    line-height: 1.35;
  }

  /* ---- Archetype 5: Bold Neo-Brutalist Zine Poster ---- */
  .comp-brutalist {
    padding: 36px 48px 34px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .brut-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    flex: 0 0 auto;
  }
  .brut-title-block { flex: 1 1 auto; min-width: 0; }
  .brut-kicker {
    display: inline-block;
    font-family: ${FONT_MONO};
    font-size: 15px;
    font-weight: 900;
    letter-spacing: 0.12em;
    background: #141413;
    color: #fef7d6;
    padding: 5px 12px;
    margin-bottom: 10px;
  }
  .brut-headline {
    margin: 0;
    font-family: ${preset.headlineFont};
    font-size: ${Math.min(54, Math.max(40, headlinePx - 2))}px;
    font-weight: 950;
    line-height: 1.03;
    letter-spacing: -0.03em;
    color: #141413;
  }
  .brut-stamp {
    flex: 0 0 auto;
    background: #1d4ed8;
    color: #facc15;
    border: 4px solid #141413;
    box-shadow: 7px 7px 0 #141413;
    padding: 14px 22px;
    transform: rotate(2.4deg);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }
  .brut-stamp-lbl {
    font-family: ${FONT_MONO};
    font-size: 12px;
    font-weight: 900;
    letter-spacing: 0.12em;
    background: #fb5a6a;
    color: #ffffff;
    padding: 2px 7px;
    margin-bottom: 6px;
  }
  .brut-stamp-val {
    font-family: ${FONT_MONO};
    font-size: 46px;
    font-weight: 950;
    line-height: 1;
    white-space: nowrap;
  }
  .brut-art-row {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .brut-art {
    flex: 1 1 auto;
    min-height: 0;
    background: #ffffff;
    border: 4px solid #141413;
    box-shadow: 8px 8px 0 #141413;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .brut-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .brut-cutout-wrap { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .brut-cutout { max-height: 92%; max-width: 82%; }
  .brut-foot {
    font-size: 19px;
    font-weight: 800;
    color: #141413;
    background: #facc15;
    border: 3px solid #141413;
    padding: 6px 14px;
    align-self: flex-start;
  }

  /* ---- Masking Tape Accent (sketch_doodle) ---- */
  .tape {
    position: absolute;
    top: -12px;
    width: 72px;
    height: 22px;
    background: rgba(253, 224, 71, 0.85);
    border: 1.5px solid rgba(30, 41, 59, 0.35);
    z-index: 5;
  }
  .tape-l { left: 26px; transform: rotate(-7deg); }
  .tape-r { right: 26px; transform: rotate(6deg); }

  /* ---- Fallback / Symbol Centerpiece Card ---- */
  .centerpiece-card {
    position: relative;
    width: 100%;
    ${isPortrait ? "height: 100%;" : "min-height: 280px;"}
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${preset.surface};
    border: ${preset.borderW}px solid ${preset.border};
    border-radius: ${preset.radiusCard}px;
    box-shadow: ${preset.shadow};
    padding: 22px;
    overflow: hidden;
  }
  .centerpiece-svg {
    width: 100%;
    max-height: ${isPortrait ? "380px" : "240px"};
    display: block;
  }
  .centerpiece-symbol-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: ${isPortrait ? "340px" : "230px"};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 18px;
  }
  .centerpiece-symbol-halo {
    position: absolute;
    width: ${isPortrait ? "300px" : "210px"};
    height: ${isPortrait ? "300px" : "210px"};
    border-radius: ${isBrutalist || isArcade ? "0px" : "50%"};
    background: ${preset.accentSecondary};
    opacity: ${preset.dark ? "0.14" : isBrutalist ? "0.24" : "0.28"};
    ${isBrutalist ? "border: 3px solid #141413; transform: rotate(4deg);" : ""}
    ${isArcade ? "border: 2px dashed rgba(56,189,248,0.5);" : ""}
  }
  .centerpiece-symbol {
    position: relative;
    z-index: 2;
    width: ${isPortrait ? "220px" : "164px"};
    height: ${isPortrait ? "220px" : "164px"};
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .centerpiece-symbol svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .centerpiece-caption {
    position: relative;
    z-index: 2;
    font-family: ${FONT_MONO};
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${preset.inkMuted};
    padding: 5px 12px;
    border: 1.5px solid ${preset.dark ? "rgba(148,163,184,0.34)" : "rgba(28,25,23,0.28)"};
    background: ${preset.dark ? "rgba(15,23,42,0.85)" : preset.bg};
  }
</style>
</head>
<body>
  <div class="thumb-canvas">
    ${bgDecorSvg}
    ${bodyContent}
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Headless Chrome CDP Capture Pipeline (16:9 @ 1280x720 + 9:16 @ 720x1280)
// ---------------------------------------------------------------------------

async function localImageToDataUri(filePathOrUri) {
  if (!filePathOrUri) return null;
  const raw = String(filePathOrUri).trim();
  if (!raw) return null;
  if (/^data:image\//i.test(raw)) return raw;
  if (!fsSync.existsSync(raw)) return null;
  const stat = fsSync.statSync(raw);
  if (!stat.isFile()) return null;
  const ext = path.extname(raw).toLowerCase();
  const mime =
    ext === ".png" ? "image/png" :
    ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
    ext === ".webp" ? "image/webp" :
    ext === ".gif" ? "image/gif" :
    ext === ".svg" ? "image/svg+xml" :
    "image/png";
  const bytes = await fs.readFile(raw);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}

/**
 * Render `thumbnail_16x9.jpg` (1280x720) and `thumbnail_9x16.jpg` (720x1280) inside `outDir`
 * using a single lightweight Headless Chrome CDP session (JPEG quality 92).
 */
export async function generateImpulseThumbnails({
  outDir,
  title,
  blueprint,
  topicSpec,
  theme,
  composition = "auto",
  heroFrameDesktop,
  heroFrameMobile,
  cutoutPath,
  symbolSvgHtml,
  chromeBinary,
  hook: hookOverride,
} = {}) {
  if (!outDir) throw new Error("generateImpulseThumbnails requires outDir");
  const t0 = Date.now();
  const chromeBin = chromeBinary || detectChromeBinary();
  if (!chromeBin) {
    throw new Error("Chrome/Chromium binary not found; set IMPULSE_CHROME_BIN or pass chromeBinary");
  }

  await fs.mkdir(outDir, { recursive: true });

  const resolvedThemeId = normalizeThemeId(
    (typeof theme === "object" ? theme?.id : theme) ||
    blueprint?.chosenThemeId ||
    blueprint?.recommendedThemeId ||
    topicSpec?.preferredThemeId ||
    "architectural_cutaway"
  ) || "architectural_cutaway";

  const derivedHook = extractThumbnailHook({ title, blueprint, topicSpec });
  const hook = {
    kicker: hookOverride?.kicker || derivedHook.kicker,
    headline: hookOverride?.headline || derivedHook.headline,
    heroMetric: hookOverride?.heroMetric || derivedHook.heroMetric,
    subline: hookOverride?.subline || derivedHook.subline,
  };

  const [desktopUri, mobileUri, cutoutUri] = await Promise.all([
    localImageToDataUri(heroFrameDesktop),
    localImageToDataUri(heroFrameMobile !== undefined ? heroFrameMobile : heroFrameDesktop),
    localImageToDataUri(cutoutPath),
  ]);

  const useCleanCutoutHero = Boolean(cutoutUri && !desktopUri);
  const html16x9 = buildThumbnailHtml({
    ratio: "16x9",
    theme: resolvedThemeId,
    composition,
    kicker: hook.kicker,
    headline: hook.headline,
    heroMetric: hook.heroMetric,
    subline: hook.subline,
    heroImageDataUri: useCleanCutoutHero ? null : desktopUri,
    cutoutImageDataUri: cutoutUri,
    symbolSvgHtml,
  });

  const html9x16 = buildThumbnailHtml({
    ratio: "9x16",
    theme: resolvedThemeId,
    composition,
    kicker: hook.kicker,
    headline: hook.headline,
    heroMetric: hook.heroMetric,
    subline: hook.subline,
    heroImageDataUri: useCleanCutoutHero ? null : mobileUri,
    cutoutImageDataUri: cutoutUri,
    symbolSvgHtml,
  });

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-thumb-"));
  const htmlPath16x9 = path.join(tmpDir, "thumb_16x9.html");
  const htmlPath9x16 = path.join(tmpDir, "thumb_9x16.html");
  await Promise.all([
    fs.writeFile(htmlPath16x9, html16x9, "utf8"),
    fs.writeFile(htmlPath9x16, html9x16, "utf8"),
  ]);

  const thumbnail16x9Path = path.join(outDir, "thumbnail_16x9.jpg");
  const thumbnail9x16Path = path.join(outDir, "thumbnail_9x16.jpg");

  let chrome = null;
  let ws = null;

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
        `--user-data-dir=${tmpDir}`,
        "--window-size=1280,1280",
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "pipe"] }
    );

    const browserWsUrl = await new Promise((resolve, reject) => {
      let stderr = "";
      const timer = setTimeout(
        () => reject(new Error(`Chrome CDP startup timeout: ${stderr.slice(-260)}`)),
        12000
      );
      chrome.stderr.on("data", (d) => {
        stderr += d.toString();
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
        reject(new Error(`Chrome exited early (${code}): ${stderr.slice(-260)}`));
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

    const { targetId } = await sendBrowser("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await sendBrowser("Target.attachToTarget", { targetId, flatten: true });
    const sendTab = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, sessionId, method, params }));
      });

    let onLoadFired = null;
    sessionListeners.set(sessionId, (m) => {
      if (m.method === "Page.loadEventFired" && onLoadFired) {
        const fn = onLoadFired;
        onLoadFired = null;
        fn();
      }
    });

    try {
      await sendTab("Page.enable");
      await sendTab("Runtime.enable");

      const jobs = [
        { htmlPath: htmlPath16x9, outPath: thumbnail16x9Path, w: 1280, h: 720 },
        { htmlPath: htmlPath9x16, outPath: thumbnail9x16Path, w: 720, h: 1280 },
      ];

      for (const job of jobs) {
        await sendTab("Emulation.setDeviceMetricsOverride", {
          width: job.w,
          height: job.h,
          deviceScaleFactor: 1,
          mobile: false,
        });

        const loadPromise = new Promise((resolve) => {
          onLoadFired = resolve;
        });

        await sendTab("Page.navigate", { url: pathToFileURL(job.htmlPath).href });
        await Promise.race([loadPromise, new Promise((r) => setTimeout(r, 4000))]);

        // Ensure every embedded data:image has decoded and layout has painted
        await sendTab("Runtime.evaluate", {
          expression: `Promise.all([...document.images].map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 1500); }))).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`,
          awaitPromise: true,
          returnByValue: true,
        }).catch(() => {});

        const cap = await sendTab("Page.captureScreenshot", {
          format: "jpeg",
          quality: 92,
          fromSurface: true,
          clip: { x: 0, y: 0, width: job.w, height: job.h, scale: 1 },
        });
        await fs.writeFile(job.outPath, Buffer.from(cap.data, "base64"));
      }
    } finally {
      sessionListeners.delete(sessionId);
      await sendBrowser("Target.closeTarget", { targetId }).catch(() => {});
    }
  } finally {
    try { ws?.close(); } catch {}
    if (chrome && chrome.exitCode === null) {
      const exited = new Promise((r) => chrome.once("exit", r));
      chrome.kill("SIGTERM");
      const done = await Promise.race([
        exited.then(() => true),
        new Promise((r) => setTimeout(() => r(false), 1500)),
      ]);
      if (!done && chrome.exitCode === null) {
        try { chrome.kill("SIGKILL"); } catch {}
      }
    }
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  return {
    thumbnail16x9Path,
    thumbnail9x16Path,
    hook,
    wallSec: Number(((Date.now() - t0) / 1000).toFixed(2)),
  };
}
