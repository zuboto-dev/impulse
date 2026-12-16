/**
 * impulse/src/ingest.mjs — Impulse Direct Report Ingestion Engine (Apache-2.0)
 *
 * Zero-dependency converter turning Markdown (.md/.markdown), HTML / Pharos Swiss Base Kit
 * reports (.html/.htm), PDF documents (.pdf via local pdftotext/pdfinfo/pdfimages), and
 * plain text (.txt) directly into ready-to-build Impulse TopicSpec JSON with real extracted
 * images, ranked quantitative facts, domain/theme auto-classification, and grounded context.
 */
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { IMPULSE_THEMES, normalizeThemeId } from "./themes.mjs";
import { suggestSymbolsForTopic } from "./symbols.mjs";

// ── Shared Utilities ──────────────────────────────────────────────────────────

const HTML_NAMED_ENTITIES = Object.freeze({
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  thinsp: " ",
  ensp: " ",
  emsp: " ",
  ndash: "–",
  mdash: "—",
  times: "×",
  middot: "·",
  bull: "•",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
  plusmn: "±",
  micro: "µ",
  mu: "μ",
  approx: "≈",
  le: "≤",
  ge: "≥",
  ne: "≠",
  rarr: "→",
  larr: "←",
  harr: "↔",
  euro: "€",
  pound: "£",
  yen: "¥",
  cent: "¢",
  sect: "§",
  frac12: "½",
  frac14: "¼",
  frac34: "¾",
});

export function decodeHtmlEntities(input) {
  const str = String(input ?? "");
  if (!str.includes("&")) return str;
  return str.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, body) => {
    if (body[0] === "#") {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }
    const lower = body.toLowerCase();
    return Object.prototype.hasOwnProperty.call(HTML_NAMED_ENTITIES, lower)
      ? HTML_NAMED_ENTITIES[lower]
      : match;
  });
}

function normalizeWhitespace(text) {
  return String(text ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/[\t\r\n]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function slugify(raw, maxLen = 32, fallback = "item") {
  let s = String(raw ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (s.length > maxLen) {
    const cut = s.slice(0, maxLen);
    const lastSep = cut.lastIndexOf("_");
    s = (lastSep >= Math.floor(maxLen * 0.55) ? cut.slice(0, lastSep) : cut).replace(/_+$/g, "");
  }
  return s || fallback;
}

function humanizeFilename(filePath) {
  const stem = path.basename(String(filePath || "report"), path.extname(String(filePath || "")));
  return stem
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase()) || "Technical Brief";
}

function normalizeVibeLocal(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === "editorial" || s === "punchy" || s === "doomscroll") return s;
  if (s === "brainrot" || s === "brain-rot" || s === "hyper" || s === "shorts") return "doomscroll";
  return null;
}

function countWords(text) {
  const s = String(text ?? "").trim();
  if (!s) return 0;
  return s.split(/\s+/).filter(Boolean).length;
}

function isRemoteUrl(src) {
  return /^(?:https?:|ftp:|\/\/)/i.test(String(src || "").trim());
}

function isApiOrServerPath(src) {
  const s = String(src || "").trim();
  return /^\/api\//i.test(s);
}

const DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,([a-z0-9+/=\s]+)$/i;

function parseDataImageUri(src) {
  const m = String(src || "").trim().match(DATA_IMAGE_RE);
  if (!m) return null;
  const rawSubtype = m[1].toLowerCase();
  const ext = rawSubtype === "jpeg" || rawSubtype === "jpg"
    ? ".jpg"
    : rawSubtype === "svg+xml"
      ? ".svg"
      : `.${rawSubtype}`;
  return {
    mime: `image/${rawSubtype}`,
    ext,
    base64Data: m[2].replace(/\s+/g, ""),
  };
}

function assetPrefixForExt(ext) {
  const e = String(ext || "").toLowerCase();
  if (e === ".jpg" || e === ".jpeg" || e === ".webp") return "photo";
  return "fig";
}

function makeSemanticAssetKey(alt, srcOrName, ext, usedKeys = new Set()) {
  const prefix = assetPrefixForExt(ext);
  const altClean = normalizeWhitespace(alt)
    .replace(/^(?:fig(?:ure)?\.?\s*\d*\s*[:·—–-]*|image\s*of\s*|photo\s*of\s*|screenshot\s*of\s*)/i, "")
    .trim();
  let stem = "";
  if (altClean && altClean.length >= 3) {
    const words = altClean
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !/^(?:the|and|for|with|from|into|that|this|across|all|image|photo|figure|img)$/.test(w));
    stem = slugify(words.slice(0, 3).join("_"), 24, "");
  }
  if (!stem && srcOrName && !String(srcOrName).startsWith("data:")) {
    const base = path.basename(String(srcOrName).split(/[?#]/)[0], path.extname(String(srcOrName).split(/[?#]/)[0]));
    stem = slugify(base.replace(/^(?:photo|fig|img|image)_*/i, ""), 24, "");
  }
  if (!stem) stem = "asset";

  let candidate = `${prefix}_${stem}`;
  if (!usedKeys.has(candidate)) {
    usedKeys.add(candidate);
    return candidate;
  }
  let n = 2;
  while (usedKeys.has(`${candidate}_${n}`)) n++;
  const finalKey = `${candidate}_${n}`;
  usedKeys.add(finalKey);
  return finalKey;
}

/**
 * Split prose into sentences while preserving decimals (2.97x, v1.5),
 * dot-identifiers (api.photoCard, manifest.json), and common abbreviations (vs., e.g., Fig. 1).
 */
function splitSentencesClean(text) {
  const cleaned = normalizeWhitespace(text);
  if (!cleaned) return [];
  const PLACEHOLDER = "\uE000";
  let safe = cleaned
    // Protect common abbreviations
    .replace(/\b(vs|v|fig|figs|no|nos|dr|mr|mrs|ms|prof|st|inc|ltd|corp|approx|etc|eg|ie|al|sec|min|hr|hrs|dept|est|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\./gi, `$1${PLACEHOLDER}`)
    .replace(/\b([A-Za-z])\.([A-Za-z])\./g, `$1${PLACEHOLDER}$2${PLACEHOLDER}`)
    // Protect e.g. / i.e.
    .replace(/\b(e|i)\.([ge])\./gi, `$1${PLACEHOLDER}$2${PLACEHOLDER}`)
    // Protect version numbers & decimals & dot-identifiers (e.g. 0.55, v1.5, api.photoCard, player.html)
    .replace(/([a-z0-9])\.(?=[a-z0-9])/gi, `$1${PLACEHOLDER}`);

  const parts = safe
    .split(/(?<=[.!?。！？])\s+(?=[A-Z0-9"'(“‘~+$€£¥<≤>≥])/)
    .map((s) => s.replaceAll(PLACEHOLDER, ".").trim())
    .filter(Boolean);

  return parts;
}

function formatTableRowStatement(headers, cells, section = "") {
  if (!Array.isArray(cells) || cells.length === 0) return "";
  const cleanHeaders = (headers || []).map((h) => normalizeWhitespace(h));
  const cleanCells = cells.map((c) => normalizeWhitespace(c));
  const nonEmpty = cleanCells.filter(Boolean);
  if (nonEmpty.length < 2) return "";

  const subject = cleanCells[0];
  const pairs = [];
  for (let i = 1; i < cleanCells.length; i++) {
    const val = cleanCells[i];
    if (!val || val === "-" || val === "—" || val === "–" || /^n\/?a$/i.test(val)) continue;
    let hdr = cleanHeaders[i] || "";
    if (hdr) {
      // Avoid duplicate currency/percent markers like "Cash $: $0.01" -> "Cash: $0.01"
      if (/\$$/.test(hdr) && /^\$|^~?\$/.test(val)) {
        hdr = hdr.replace(/\s*\$$/, "").trim();
      } else if (/%$/.test(hdr) && /%$/.test(val)) {
        hdr = hdr.replace(/\s*%$/, "").trim();
      }
      pairs.push(`${hdr} ${val}`);
    } else {
      pairs.push(val);
    }
  }
  if (pairs.length === 0) return "";
  let line = subject ? `${subject}: ${pairs.join(", ")}.` : `${pairs.join(", ")}.`;
  if (section && subject && subject.length < 18 && !line.toLowerCase().includes(section.toLowerCase())) {
    line = `${section} — ${line}`;
  }
  return line.replace(/\.\.$/, ".");
}

function trimFactToRange(text, maxLen = 240) {
  let s = normalizeWhitespace(text);
  if (!s) return "";
  // Collapse redundant leading bullet markers
  s = s.replace(/^[-*•▪◦‣–—]+\s+/, "").trim();
  if (s.length <= maxLen) return s;

  // Prefer cutting at a clean sentence end inside [maxLen * 0.55, maxLen]
  const sentences = splitSentencesClean(s);
  if (sentences.length > 1) {
    let acc = "";
    for (const sent of sentences) {
      const next = acc ? `${acc} ${sent}` : sent;
      if (next.length <= maxLen) {
        acc = next;
      } else {
        break;
      }
    }
    if (acc.length >= 60) return acc;
  }

  // Next prefer a strong clause boundary (; or — or –), or a comma late in the window
  const slice = s.slice(0, maxLen - 1);
  const strongCut = Math.max(
    slice.lastIndexOf("; "),
    slice.lastIndexOf(" — "),
    slice.lastIndexOf(" – ")
  );
  if (strongCut >= Math.floor(maxLen * 0.55)) {
    return `${slice.slice(0, strongCut).replace(/[,;:\s&—–-]+$/, "")}.`;
  }
  const commaCut = slice.lastIndexOf(", ");
  const leftOfComma = commaCut > 0 ? slice.slice(0, commaCut) : "";
  const looksSubordinateLead = /(?:^|:\s*)(?:after|when|while|because|if|although|though|once|before|unless)\b/i.test(leftOfComma) && !/[.!?]/.test(leftOfComma);
  if (commaCut >= Math.floor(maxLen * 0.68) && !looksSubordinateLead) {
    return `${leftOfComma.replace(/[,;:\s&—–-]+$/, "")}.`;
  }

  // Fall back to word boundary, stripping dangling punctuation/conjunctions
  const wordCut = slice.lastIndexOf(" ");
  let cut = (wordCut >= 40 ? slice.slice(0, wordCut) : slice)
    .replace(/[,;:\s&/+—–-]+$/, "")
    .replace(/\s+(?:and|or|with|of|in|for|to|a|an|the)$/i, "");
  return `${cut}…`;
}

// ── Markdown Parser (Pure) ────────────────────────────────────────────────────

function parseYamlFrontmatter(rawText) {
  const text = String(rawText ?? "").replace(/^\uFEFF/, "");
  const m = text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!m) return { frontmatter: {}, body: text };

  const fm = {};
  const lines = m[1].split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const kv = trimmed.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const rawKey = kv[1].trim();
    let rawVal = kv[2].trim();
    // Strip trailing inline comment when not quoted
    if (!/^["']/.test(rawVal)) {
      rawVal = rawVal.replace(/\s+#.*$/, "").trim();
    }
    // Unquote single/double quotes
    if ((rawVal.startsWith('"') && rawVal.endsWith('"')) || (rawVal.startsWith("'") && rawVal.endsWith("'"))) {
      rawVal = rawVal.slice(1, -1);
    }
    // Coerce simple numbers/booleans
    let val = rawVal;
    if (/^-?\d+(?:\.\d+)?$/.test(rawVal)) val = Number(rawVal);
    else if (/^(?:true|false)$/i.test(rawVal)) val = rawVal.toLowerCase() === "true";

    fm[rawKey] = val;
    const lowerKey = rawKey.toLowerCase();
    if (lowerKey === "scene_count" || lowerKey === "scenecount") fm.sceneCount = Number(val);
    if (lowerKey === "preferredthemeid" || lowerKey === "preferred_theme_id" || lowerKey === "theme") {
      fm.theme = String(val);
    }
    if (lowerKey === "sourcelabel" || lowerKey === "source_label") fm.sourceLabel = String(val);
  }

  return { frontmatter: fm, body: text.slice(m[0].length) };
}

function stripMarkdownInline(raw) {
  let s = String(raw ?? "");
  // Remove linked badge images [![alt](img)](link)
  s = s.replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "");
  // Remove standard markdown images ![alt](src)
  s = s.replace(/!\[([^\]]*)\]\((?:<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\)/g, "");
  // Protect inline code spans so literal angle brackets like `<text>` or `<model>` are preserved
  const codeSpans = [];
  s = s.replace(/`([^`]+)`/g, (_, inner) => {
    const idx = codeSpans.push(inner) - 1;
    return `\uE001CODE${idx}\uE002`;
  });
  // Replace links [label](url) -> label
  s = s.replace(/\[([^\]]+)\]\((?:<[^>]+>|[^)]+)\)/g, "$1");
  // Remove inline HTML formatting tags while keeping literal angle tokens inside code intact
  s = s.replace(/<\/?(?:a|b|i|em|strong|code|span|br|hr|p|div|img|sub|sup|mark|kbd|small|del|ins|u|s|abbr)\b[^>]*>/gi, " ");
  // Decode HTML entities
  s = decodeHtmlEntities(s);
  // Restore inline code text
  s = s.replace(/\uE001CODE(\d+)\uE002/g, (_, i) => codeSpans[Number(i)] || "");
  // Strip bold/italic/strikethrough without harming snake_case identifiers
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/__([^_]+)__/g, "$1");
  s = s.replace(/(^|[^\w])\*([^*\n]+)\*(?=[^\w]|$)/g, "$1$2");
  s = s.replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, "$1$2");
  s = s.replace(/~~([^~]+)~~/g, "$1");
  return normalizeWhitespace(s);
}

function parsePipeCells(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((c) => stripMarkdownInline(c));
}

function isMarkdownTableSeparator(line) {
  const s = line.trim();
  if (!s.includes("|") && !s.includes("-")) return false;
  const cells = s.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

/**
 * Pure Markdown report parser.
 * Extracts frontmatter, H1 title, H2/H3 sections, lead paragraph, bullets, numbered items,
 * bold callouts, Markdown tables, and local/remote image references without writing to disk.
 */
export function parseMarkdownReport(mdText, baseDir = "") {
  const { frontmatter, body } = parseYamlFrontmatter(mdText);
  const lines = body.split(/\r?\n/);

  let h1Title = "";
  let lead = "";
  const sections = [];
  const tables = [];
  const candidates = [];
  const images = [];
  const usedImgKeys = new Set();
  const proseChunks = [];

  let currentSection = { heading: "", level: 0, paragraphs: [], bullets: [], tables: [], callouts: [] };
  let inFence = false;
  let fenceChar = "";
  let parentBulletPrefix = "";

  const pushSectionIfPopulated = () => {
    if (
      currentSection.heading ||
      currentSection.paragraphs.length ||
      currentSection.bullets.length ||
      currentSection.tables.length ||
      currentSection.callouts.length
    ) {
      sections.push(currentSection);
    }
  };

  const extractImagesFromLine = (line) => {
    // Markdown image syntax: ![alt](target "optional title")
    const mdImgRe = /!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["']([^"']*)["'])?\s*\)/g;
    let m;
    while ((m = mdImgRe.exec(line)) !== null) {
      const alt = normalizeWhitespace(decodeHtmlEntities(m[1] || m[4] || ""));
      const rawSrc = (m[2] || m[3] || "").trim();
      if (!rawSrc) continue;
      const dataUri = parseDataImageUri(rawSrc);
      const remote = isRemoteUrl(rawSrc);
      const apiPath = isApiOrServerPath(rawSrc);
      const ext = dataUri ? dataUri.ext : (path.extname(rawSrc.split(/[?#]/)[0]).toLowerCase() || ".png");
      const resolvedPath = (!remote && !apiPath && !dataUri)
        ? (baseDir ? path.resolve(baseDir, rawSrc) : rawSrc)
        : null;
      images.push({
        alt,
        caption: "",
        src: rawSrc,
        resolvedPath,
        isRemote: remote,
        isApiPath: apiPath,
        isDataUri: Boolean(dataUri),
        mime: dataUri?.mime || null,
        base64Data: dataUri?.base64Data || null,
        ext,
        suggestedKey: makeSemanticAssetKey(alt, rawSrc, ext, usedImgKeys),
      });
    }

    // Inline HTML <img> inside Markdown
    const htmlImgRe = /<img\b([^>]+)>/gi;
    let hm;
    while ((hm = htmlImgRe.exec(line)) !== null) {
      const attrs = parseHtmlAttrs(hm[1]);
      const rawSrc = (attrs.src || "").trim();
      if (!rawSrc) continue;
      const alt = normalizeWhitespace(decodeHtmlEntities(attrs.alt || attrs.title || ""));
      const dataUri = parseDataImageUri(rawSrc);
      const remote = isRemoteUrl(rawSrc);
      const apiPath = isApiOrServerPath(rawSrc);
      const ext = dataUri ? dataUri.ext : (path.extname(rawSrc.split(/[?#]/)[0]).toLowerCase() || ".png");
      const resolvedPath = (!remote && !apiPath && !dataUri)
        ? (baseDir ? path.resolve(baseDir, rawSrc) : rawSrc)
        : null;
      images.push({
        alt,
        caption: "",
        src: rawSrc,
        resolvedPath,
        isRemote: remote,
        isApiPath: apiPath,
        isDataUri: Boolean(dataUri),
        mime: dataUri?.mime || null,
        base64Data: dataUri?.base64Data || null,
        ext,
        suggestedKey: makeSemanticAssetKey(alt, rawSrc, ext, usedImgKeys),
      });
    }
  };

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Fenced code blocks (``` or ~~~) — skip completely so shell/code comments aren't treated as headings/facts
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      i++;
      continue;
    }
    if (inFence) {
      i++;
      continue;
    }

    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) {
      parentBulletPrefix = "";
      i++;
      continue;
    }

    extractImagesFromLine(rawLine);

    // Headings (# / ## / ### / ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      parentBulletPrefix = "";
      const level = headingMatch[1].length;
      const headingText = stripMarkdownInline(headingMatch[2]);
      if (level === 1 && !h1Title) {
        h1Title = headingText;
      } else if (headingText) {
        pushSectionIfPopulated();
        currentSection = { heading: headingText, level, paragraphs: [], bullets: [], tables: [], callouts: [] };
      }
      i++;
      continue;
    }

    // Markdown pipe table (header + separator + rows)
    if (trimmed.includes("|") && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1])) {
      parentBulletPrefix = "";
      const headers = parsePipeCells(rawLine);
      const rows = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes("|")) break;
        const cells = parsePipeCells(rowLine);
        if (cells.some(Boolean)) {
          rows.push(cells);
          const stmt = formatTableRowStatement(headers, cells, currentSection.heading);
          if (stmt) {
            proseChunks.push(stmt);
            candidates.push({
              text: stmt,
              kind: "table_row",
              section: currentSection.heading,
              priority: 2,
            });
          }
        }
        i++;
      }
      const tbl = { headers, rows, section: currentSection.heading };
      tables.push(tbl);
      currentSection.tables.push(tbl);
      continue;
    }

    // Blockquote / Callout (> ...)
    if (trimmed.startsWith(">")) {
      parentBulletPrefix = "";
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        const ql = lines[i].trim().replace(/^>\s?/, "");
        if (!/^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i.test(ql)) {
          quoteLines.push(ql);
        }
        i++;
      }
      const calloutText = stripMarkdownInline(quoteLines.join(" "));
      if (calloutText) {
        currentSection.callouts.push(calloutText);
        proseChunks.push(calloutText);
        candidates.push({
          text: calloutText,
          kind: "callout",
          section: currentSection.heading,
          priority: 2,
        });
      }
      continue;
    }

    // Bullets or numbered items (-, *, +, 1., 1))
    const bulletMatch = rawLine.match(/^([ \t]*)(?:[-*+]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      const indent = bulletMatch[1].replace(/\t/g, "  ").length;
      const itemParts = [bulletMatch[2].trim()];
      i++;
      // Continuation indented prose lines (not new bullets/headings/tables/fences)
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(?:```|~~~|#{1,4}\s|>)/.test(lines[i].trim()) &&
        !/^[ \t]*(?:[-*+]|\d+[.)])\s+/.test(lines[i]) &&
        /^[ \t]{2,}/.test(lines[i])
      ) {
        extractImagesFromLine(lines[i]);
        itemParts.push(lines[i].trim());
        i++;
      }
      const rawItem = itemParts.join(" ");
      const isBoldLead = /^\*\*[^*]+\*\*/.test(rawItem);
      const cleanItem = stripMarkdownInline(rawItem);
      if (!cleanItem) continue;

      // Top-level label-only bullet ending in ":" sets context for nested child bullets
      if (indent === 0 && cleanItem.endsWith(":") && cleanItem.length <= 95) {
        parentBulletPrefix = cleanItem.replace(/:$/, "").trim();
        continue;
      }

      const sep = cleanItem.includes(" — ") ? ": " : " — ";
      const fullItem = indent > 0 && parentBulletPrefix && cleanItem.length < 150 && !cleanItem.toLowerCase().startsWith(parentBulletPrefix.toLowerCase().slice(0, 12))
        ? `${parentBulletPrefix}${sep}${cleanItem}`
        : cleanItem;
      if (indent === 0) parentBulletPrefix = "";

      currentSection.bullets.push(fullItem);
      proseChunks.push(fullItem);
      candidates.push({
        text: fullItem,
        kind: isBoldLead ? "callout" : "bullet",
        section: currentSection.heading,
        priority: isBoldLead ? 2 : 1,
      });
      continue;
    }

    // Standard paragraph (accumulate consecutive non-blank non-structural lines)
    parentBulletPrefix = "";
    const paraLines = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:```|~~~|#{1,4}\s|>|[-*_]{3,}$)/.test(lines[i].trim()) &&
      !/^[ \t]*(?:[-*+]|\d+[.)])\s+/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1]))
    ) {
      extractImagesFromLine(lines[i]);
      paraLines.push(lines[i].trim());
      i++;
    }
    const rawPara = paraLines.join(" ");
    const cleanPara = stripMarkdownInline(rawPara);
    if (!cleanPara) continue;

    currentSection.paragraphs.push(cleanPara);
    proseChunks.push(cleanPara);

    const isBoldCallout = /^\*\*[^*]{3,80}\*\*\s*[:—–-]/.test(rawPara);
    if (!lead && !currentSection.heading && cleanPara.length >= 35) {
      lead = cleanPara;
      candidates.push({
        text: cleanPara,
        kind: "lead",
        section: "",
        priority: 3,
      });
    } else if (isBoldCallout) {
      currentSection.callouts.push(cleanPara);
      candidates.push({
        text: cleanPara,
        kind: "callout",
        section: currentSection.heading,
        priority: 2,
      });
    } else {
      for (const sent of splitSentencesClean(cleanPara)) {
        candidates.push({
          text: sent,
          kind: "sentence",
          section: currentSection.heading,
          priority: 1,
        });
      }
    }
  }

  pushSectionIfPopulated();

  if (!lead) {
    for (const sec of sections) {
      const firstSubstantive = sec.paragraphs.find((p) => p.length >= 40) || sec.bullets.find((b) => b.length >= 40);
      if (firstSubstantive) {
        lead = firstSubstantive;
        break;
      }
    }
  }

  const title = String(frontmatter.title || h1Title || "").trim();
  return {
    format: "markdown",
    frontmatter,
    title,
    lead,
    sections,
    tables,
    candidates,
    images,
    rawWordCount: countWords([title, ...proseChunks].join(" ")),
  };
}

// ── HTML Parser (Pure, Pharos Swiss Base Kit Aware) ───────────────────────────

function parseHtmlAttrs(attrText) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(String(attrText || ""))) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

function hasClassName(attrs, classNameRe) {
  const cls = String(attrs?.class || "");
  if (!cls) return false;
  return classNameRe.test(cls);
}

/**
 * Find balanced start/end index ranges for a given HTML tag name matching openTagPredicate.
 * Handles arbitrary nested elements of the same tagName cleanly without regex backtracking bugs.
 */
function findBalancedTagBlocks(html, tagName, openTagPredicate = null) {
  const re = new RegExp(`<(\\/)?${tagName}\\b([^>]*)>`, "gi");
  const blocks = [];
  let m;
  let depth = 0;
  let active = null;

  while ((m = re.exec(html)) !== null) {
    const isClose = Boolean(m[1]);
    const attrStr = m[2] || "";
    const selfClosing = !isClose && /\/\s*$/.test(attrStr);

    if (!isClose) {
      if (active) {
        if (!selfClosing) depth++;
      } else {
        const attrs = parseHtmlAttrs(attrStr);
        if (!openTagPredicate || openTagPredicate(attrs, attrStr)) {
          if (selfClosing) {
            blocks.push({
              start: m.index,
              end: re.lastIndex,
              innerStart: re.lastIndex,
              innerEnd: re.lastIndex,
              attrs,
              innerHtml: "",
            });
          } else {
            active = { start: m.index, innerStart: re.lastIndex, attrs };
            depth = 1;
          }
        }
      }
    } else if (active) {
      depth--;
      if (depth === 0) {
        blocks.push({
          start: active.start,
          end: re.lastIndex,
          innerStart: active.innerStart,
          innerEnd: m.index,
          attrs: active.attrs,
          innerHtml: html.slice(active.innerStart, m.index),
        });
        active = null;
      }
    }
  }
  return blocks;
}

function stripBalancedTagBlocks(html, tagName, openTagPredicate = null) {
  const blocks = findBalancedTagBlocks(html, tagName, openTagPredicate);
  if (blocks.length === 0) return html;
  let out = "";
  let cursor = 0;
  for (const b of blocks) {
    if (b.start >= cursor) {
      out += html.slice(cursor, b.start);
      cursor = b.end;
    }
  }
  out += html.slice(cursor);
  return out;
}

function stripHtmlTagsToText(htmlFragment) {
  let s = String(htmlFragment ?? "");
  // Remove section number badges (<span class="sec-num">1</span>) cleanly so digits don't glue onto headings
  s = s.replace(/<span\b[^>]*class=["'][^"']*\bsec-num\b[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, " ");
  // Insert spaces on line breaks & block boundaries
  s = s.replace(/<(?:br|hr)\b[^>]*\/?>/gi, " ");
  s = s.replace(/<\/(?:p|div|li|tr|td|th|h[1-6]|figcaption|blockquote|section|article|header|dt|dd)>/gi, " ");
  // Strip remaining tags
  s = s.replace(/<[^>]+>/g, "");
  return normalizeWhitespace(decodeHtmlEntities(s));
}

function parseHtmlTables(htmlChunk, sectionName) {
  const tableBlocks = findBalancedTagBlocks(htmlChunk, "table");
  const parsedTables = [];

  for (const tbl of tableBlocks) {
    const headers = [];
    const rows = [];
    const trBlocks = findBalancedTagBlocks(tbl.innerHtml, "tr");
    for (let r = 0; r < trBlocks.length; r++) {
      const trHtml = trBlocks[r].innerHtml;
      const thBlocks = findBalancedTagBlocks(trHtml, "th");
      const tdBlocks = findBalancedTagBlocks(trHtml, "td");
      if (thBlocks.length > 0 && tdBlocks.length === 0 && headers.length === 0) {
        for (const th of thBlocks) headers.push(stripHtmlTagsToText(th.innerHtml));
      } else {
        const cellBlocks = [...thBlocks, ...tdBlocks].sort((a, b) => a.start - b.start);
        const cells = cellBlocks.map((c) => stripHtmlTagsToText(c.innerHtml));
        if (cells.some(Boolean)) rows.push(cells);
      }
    }
    if (rows.length > 0) {
      parsedTables.push({ headers, rows, section: sectionName });
    }
  }
  return parsedTables;
}

/**
 * Pure HTML / Pharos Swiss Base Kit report parser.
 * Strips script/style/noscript/svg/comments/player-UI chrome, decodes HTML entities,
 * extracts h1/title, lead, .kpi cards, sections, tables, .honesty callouts, and <img>/<figure> assets.
 */
export function parseHtmlReport(htmlText, baseDir = "") {
  let raw = String(htmlText ?? "");

  // Capture <title> and <meta name="description"> before stripping <head>
  const titleTagMatch = raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const metaTitle = titleTagMatch ? stripHtmlTagsToText(titleTagMatch[1]) : "";

  let metaDesc = "";
  const metaRe = /<meta\b([^>]+)>/gi;
  let mm;
  while ((mm = metaRe.exec(raw)) !== null) {
    const attrs = parseHtmlAttrs(mm[1]);
    if (String(attrs.name || "").toLowerCase() === "description" && attrs.content) {
      metaDesc = normalizeWhitespace(attrs.content);
      break;
    }
  }

  // 1. Remove HTML comments, <script>, <style>, <noscript>, <template>, <svg>, <canvas>, <audio>, <video>
  let cleaned = raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, " ");
  cleaned = stripBalancedTagBlocks(cleaned, "svg");
  cleaned = stripBalancedTagBlocks(cleaned, "canvas");
  cleaned = stripBalancedTagBlocks(cleaned, "audio");
  cleaned = stripBalancedTagBlocks(cleaned, "video");
  cleaned = stripBalancedTagBlocks(cleaned, "nav");

  // Prefer <main> or <article> or <body> scope if present
  const mainBlocks = findBalancedTagBlocks(cleaned, "main");
  const bodyBlocks = findBalancedTagBlocks(cleaned, "body");
  let docHtml = mainBlocks.length > 0
    ? mainBlocks.map((b) => b.innerHtml).join("\n")
    : (bodyBlocks.length > 0 ? bodyBlocks[0].innerHtml : cleaned);

  // Remove interactive Impulse player containers, tab strips, and citation attachment strips
  docHtml = stripBalancedTagBlocks(docHtml, "div", (attrs) =>
    hasClassName(attrs, /\b(?:imp[_a-z0-9-]*-wrap|dom-tabs|refs)\b/i)
  );
  // Remove UI form controls & buttons (buttons in Pharos reports are interactive tab/file actions, not prose)
  docHtml = stripBalancedTagBlocks(docHtml, "button");
  docHtml = stripBalancedTagBlocks(docHtml, "form");
  docHtml = docHtml.replace(/<(?:input|select|textarea)\b[^>]*\/?>/gi, " ");

  // 2. Extract <h1> title
  const h1Blocks = findBalancedTagBlocks(docHtml, "h1");
  const h1Title = h1Blocks.length > 0 ? stripHtmlTagsToText(h1Blocks[0].innerHtml) : "";
  const title = h1Title || metaTitle;

  // 3. Extract <figure><img> and standalone <img> elements before stripping figures
  const images = [];
  const usedImgKeys = new Set();
  const seenImgSrcs = new Set();

  const registerImg = (attrs, caption = "") => {
    const rawSrc = String(attrs.src || "").trim();
    if (!rawSrc || seenImgSrcs.has(rawSrc)) return;
    seenImgSrcs.add(rawSrc);
    const alt = normalizeWhitespace(attrs.alt || attrs.title || "");
    const cleanCaption = normalizeWhitespace(caption);
    const dataUri = parseDataImageUri(rawSrc);
    const remote = isRemoteUrl(rawSrc);
    const apiPath = isApiOrServerPath(rawSrc);
    const ext = dataUri ? dataUri.ext : (path.extname(rawSrc.split(/[?#]/)[0]).toLowerCase() || ".png");
    const resolvedPath = (!remote && !apiPath && !dataUri)
      ? (baseDir ? path.resolve(baseDir, rawSrc) : rawSrc)
      : null;
    images.push({
      alt,
      caption: cleanCaption,
      src: rawSrc,
      resolvedPath,
      isRemote: remote,
      isApiPath: apiPath,
      isDataUri: Boolean(dataUri),
      mime: dataUri?.mime || null,
      base64Data: dataUri?.base64Data || null,
      ext,
      suggestedKey: makeSemanticAssetKey(alt || cleanCaption, rawSrc, ext, usedImgKeys),
    });
  };

  const figureBlocks = findBalancedTagBlocks(docHtml, "figure");
  for (const fig of figureBlocks) {
    const capBlocks = findBalancedTagBlocks(fig.innerHtml, "figcaption");
    const caption = capBlocks.length > 0 ? stripHtmlTagsToText(capBlocks[0].innerHtml) : "";
    const imgRe = /<img\b([^>]+)>/gi;
    let im;
    while ((im = imgRe.exec(fig.innerHtml)) !== null) {
      registerImg(parseHtmlAttrs(im[1]), caption);
    }
  }
  const allImgRe = /<img\b([^>]+)>/gi;
  let aim;
  while ((aim = allImgRe.exec(docHtml)) !== null) {
    registerImg(parseHtmlAttrs(aim[1]), "");
  }

  // 4. Extract lead paragraph (<p class="lead">)
  const leadBlocks = findBalancedTagBlocks(docHtml, "p", (attrs) => hasClassName(attrs, /\blead\b/i));
  let lead = leadBlocks.length > 0 ? stripHtmlTagsToText(leadBlocks[0].innerHtml) : "";

  const candidates = [];
  const proseChunks = [];

  if (lead) {
    proseChunks.push(lead);
    candidates.push({ text: lead, kind: "lead", section: "", priority: 3 });
  }

  // 5. Extract .kpi cards (Pharos Swiss Base Kit headline metric cards)
  const kpis = [];
  const kpiBlocks = findBalancedTagBlocks(docHtml, "div", (attrs) => hasClassName(attrs, /\bkpi\b/i) && !hasClassName(attrs, /\bkpis\b/i));
  for (const kpi of kpiBlocks) {
    const valBlock = findBalancedTagBlocks(kpi.innerHtml, "div", (a) => hasClassName(a, /\b(?:val|value|kpi-val|num|metric)\b/i))[0]
      || findBalancedTagBlocks(kpi.innerHtml, "span", (a) => hasClassName(a, /\b(?:val|value|kpi-val|num|metric)\b/i))[0]
      || findBalancedTagBlocks(kpi.innerHtml, "strong")[0];
    const labBlock = findBalancedTagBlocks(kpi.innerHtml, "div", (a) => hasClassName(a, /\b(?:lab|label|kpi-lab|desc)\b/i))[0]
      || findBalancedTagBlocks(kpi.innerHtml, "span", (a) => hasClassName(a, /\b(?:lab|label|kpi-lab|desc)\b/i))[0];

    const value = valBlock ? stripHtmlTagsToText(valBlock.innerHtml) : "";
    const label = labBlock ? stripHtmlTagsToText(labBlock.innerHtml) : "";
    if (!value && !label) continue;

    let combined = value && label ? `${value} — ${label}` : (value || label);
    if (!/[.!?]$/.test(combined)) combined += ".";
    // Keep KPI facts crisp and over 40 chars when super compact
    if (combined.length < 40 && title) {
      combined = `Key metric (${combined.replace(/\.$/, "")}) reported in ${trimFactToRange(title, 60).replace(/[.…]+$/, "")}.`;
    }
    kpis.push({ value, label, text: combined });
    proseChunks.push(combined);
    candidates.push({
      text: combined,
      kind: "kpi",
      section: "Key Metrics",
      priority: 4,
    });
  }

  // 6. Extract .honesty / caveat callouts
  const honestyNotes = [];
  const honestyBlocks = findBalancedTagBlocks(docHtml, "div", (attrs) => hasClassName(attrs, /\b(?:honesty|caveat|callout|warning)\b/i));
  for (const hb of honestyBlocks) {
    const txt = stripHtmlTagsToText(hb.innerHtml);
    if (txt && txt.length >= 25) {
      honestyNotes.push(txt);
      proseChunks.push(txt);
      candidates.push({
        text: txt,
        kind: "honesty",
        section: "Measured Limits",
        priority: 3,
      });
    }
  }

  // 7. Extract sections (<section> blocks, or entire body fallback if none)
  const sections = [];
  const tables = [];
  const sectionBlocks = findBalancedTagBlocks(docHtml, "section");
  const containerList = sectionBlocks.length > 0
    ? sectionBlocks.map((sb) => ({
        sectionName: sb.attrs["data-section"] || "",
        html: sb.innerHtml,
      }))
    : [{ sectionName: "", html: docHtml }];

  for (const container of containerList) {
    const h2 = findBalancedTagBlocks(container.html, "h2")[0];
    const heading = (h2 ? stripHtmlTagsToText(h2.innerHtml) : "") || container.sectionName || "";
    const secObj = {
      heading,
      sectionName: container.sectionName || heading,
      level: 2,
      paragraphs: [],
      bullets: [],
      tables: [],
      callouts: [],
    };

    // Strip already-extracted .kpis / .honesty / <figure> from section body to avoid duplicate prose
    let secBody = container.html;
    secBody = stripBalancedTagBlocks(secBody, "div", (a) => hasClassName(a, /\b(?:kpis|honesty|caveat|callout)\b/i));
    secBody = stripBalancedTagBlocks(secBody, "figure");

    // Extract tables inside this section
    const secTables = parseHtmlTables(secBody, secObj.sectionName);
    for (const tbl of secTables) {
      tables.push(tbl);
      secObj.tables.push(tbl);
      for (const row of tbl.rows) {
        const stmt = formatTableRowStatement(tbl.headers, row, secObj.sectionName);
        if (stmt) {
          proseChunks.push(stmt);
          candidates.push({
            text: stmt,
            kind: "table_row",
            section: secObj.sectionName,
            priority: 2,
          });
        }
      }
    }
    secBody = stripBalancedTagBlocks(secBody, "table");

    // Extract paired <h3> + immediate <p> (e.g. Pharos .compare columns or sub-cards)
    const pairedSubHeadRe = /<h3\b[^>]*>([\s\S]*?)<\/h3>\s*<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    const consumedParaTexts = new Set();
    let pm;
    while ((pm = pairedSubHeadRe.exec(secBody)) !== null) {
      const subH = stripHtmlTagsToText(pm[1]);
      const subP = stripHtmlTagsToText(pm[2]);
      if (subH && subP) {
        consumedParaTexts.add(subP);
        const combined = `${subH}: ${subP}`;
        secObj.paragraphs.push(combined);
        proseChunks.push(combined);
        candidates.push({
          text: combined,
          kind: "callout",
          section: secObj.sectionName || subH,
          priority: 3,
        });
      }
    }

    // Extract <blockquote> callouts
    for (const bq of findBalancedTagBlocks(secBody, "blockquote")) {
      const txt = stripHtmlTagsToText(bq.innerHtml);
      if (txt && txt.length >= 25) {
        secObj.callouts.push(txt);
        proseChunks.push(txt);
        candidates.push({
          text: txt,
          kind: "callout",
          section: secObj.sectionName,
          priority: 2,
        });
      }
    }
    secBody = stripBalancedTagBlocks(secBody, "blockquote");

    // Extract <li> items
    for (const li of findBalancedTagBlocks(secBody, "li")) {
      const txt = stripHtmlTagsToText(li.innerHtml);
      if (txt && txt.length >= 20) {
        secObj.bullets.push(txt);
        proseChunks.push(txt);
        candidates.push({
          text: txt,
          kind: "bullet",
          section: secObj.sectionName,
          priority: 1,
        });
      }
    }
    secBody = stripBalancedTagBlocks(secBody, "ul");
    secBody = stripBalancedTagBlocks(secBody, "ol");

    // Extract <p> paragraphs
    for (const p of findBalancedTagBlocks(secBody, "p")) {
      if (hasClassName(p.attrs, /\b(?:lead|dom-sub)\b/i)) continue;
      const txt = stripHtmlTagsToText(p.innerHtml);
      if (!txt || txt.length < 25 || consumedParaTexts.has(txt)) continue;
      secObj.paragraphs.push(txt);
      proseChunks.push(txt);
      for (const sent of splitSentencesClean(txt)) {
        candidates.push({
          text: sent,
          kind: "sentence",
          section: secObj.sectionName,
          priority: 1,
        });
      }
    }

    if (secObj.heading || secObj.paragraphs.length || secObj.bullets.length || secObj.tables.length || secObj.callouts.length) {
      sections.push(secObj);
    }
  }

  if (!lead) {
    lead = metaDesc || sections.flatMap((s) => s.paragraphs).find((p) => p.length >= 40) || "";
  }

  return {
    format: "html",
    title,
    lead,
    kpis,
    sections,
    honestyNotes,
    tables,
    candidates,
    images,
    rawWordCount: countWords([title, ...proseChunks].join(" ")),
  };
}

// ── Plain Text / PDF Extracted Text Parser ────────────────────────────────────

function parsePlainTextReport(rawText, { format = "text", pdfTitle = "", fallbackTitle = "" } = {}) {
  const normalized = String(rawText ?? "")
    .replace(/\uFEFF/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\f/g, "\n\n");

  const rawLines = normalized.split("\n");
  // Detect repeated running headers/footers across pages if long
  const lineFreq = new Map();
  for (const l of rawLines) {
    const t = l.trim();
    if (t && t.length <= 80) lineFreq.set(t, (lineFreq.get(t) || 0) + 1);
  }
  const pageCountEst = Math.max(1, (String(rawText ?? "").match(/\f/g) || []).length + 1);

  const lines = rawLines.filter((l) => {
    const t = l.trim();
    if (!t) return true;
    // Strip standalone page numbers like "1", "- 2 -", "Page 2 of 6", "2 / 10"
    if (/^(?:[-–—]\s*)?\d{1,3}(?:\s*[-–—])?$/.test(t)) return false;
    if (/^page\s+\d+(?:\s+of\s+\d+)?$/i.test(t)) return false;
    if (/^\d{1,3}\s*\/\s*\d{1,3}$/.test(t) && pageCountEst > 1) return false;
    // Strip browser print-to-PDF headers (e.g. "12/15/26, 2:19 PM  Report Title") and footers ("file:///.../doc.html 1/1")
    if (/^\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s*(?:AM|PM))?(?:\s{2,}.+)?$/i.test(t)) return false;
    if (/^(?:file:|https?:|about:)\S+(?:\s+\d+\s*\/\s*\d+)?$/i.test(t)) return false;
    // Strip repeated page headers/footers appearing on >= 3 pages
    if (pageCountEst >= 3 && (lineFreq.get(t) || 0) >= Math.min(pageCountEst, 3) && t.length <= 70) return false;
    return true;
  });

  // Reject generic PDF tool titles (like "sample.html", "Untitled", "Microsoft Word - ...")
  const cleanPdfTitle = (() => {
    const t = normalizeWhitespace(pdfTitle);
    if (!t) return "";
    if (/^(?:untitled|document\d*|about:blank|microsoft word|powerpoint|slide \d+)$/i.test(t)) return "";
    if (/\.(?:html?|docx?|pptx?|pdf|md|txt)$/i.test(t)) return "";
    return t;
  })();
  const cleanPdfTitleLower = cleanPdfTitle.toLowerCase();

  let detectedTitle = "";
  let lead = "";
  const sections = [];
  const tables = [];
  const candidates = [];
  const proseChunks = [];
  let currentSection = { heading: "", level: 0, paragraphs: [], bullets: [], tables: [], callouts: [] };

  const pushSec = () => {
    if (currentSection.heading || currentSection.paragraphs.length || currentSection.bullets.length || currentSection.tables.length) {
      sections.push(currentSection);
    }
  };

  const isHeadingCandidate = (line, prevBlank, nextBlank) => {
    const t = line.trim();
    if (!t || t.length < 4 || t.length > 95) return false;
    if (/[.!?,;]$/.test(t)) return false;
    if (/^(?:[-*•▪◦‣]|\d+[.)])\s+/.test(t)) return false;
    if (/\s{3,}/.test(t)) return false; // likely table row
    const words = t.split(/\s+/);
    if (words.length > 14) return false;
    if (/^(?:\d+(?:\.\d+)*\.?\s+)?[A-Z][A-Za-z0-9 &/:–—()-]+$/.test(t) && (prevBlank || nextBlank)) return true;
    if (t === t.toUpperCase() && /[A-Z]{3,}/.test(t) && words.length <= 10) return true;
    return false;
  };

  const splitLayoutColumns = (line) => line.trim().split(/\s{2,}/).map((c) => normalizeWhitespace(c)).filter(Boolean);

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed) {
      i++;
      continue;
    }

    const prevBlank = i === 0 || !lines[i - 1].trim();
    const nextBlank = i + 1 >= lines.length || !lines[i + 1].trim();

    // Skip wrapped title lines at top of document if they match cleanPdfTitle
    if (i < 8 && cleanPdfTitleLower && trimmed.length <= 120 && !/[.!?]$/.test(trimmed) && cleanPdfTitleLower.includes(trimmed.toLowerCase())) {
      if (!detectedTitle) detectedTitle = cleanPdfTitle;
      i++;
      continue;
    }

    // First clean title-like line at top of document
    if (!detectedTitle && i < 12 && !/[.!?]$/.test(trimmed) && trimmed.length >= 6 && trimmed.length <= 120 && !/\s{3,}/.test(trimmed)) {
      detectedTitle = normalizeWhitespace(trimmed);
      i++;
      continue;
    }

    // Multi-column table block detection (2+ consecutive lines with >= 2 columns separated by 2+ spaces)
    const cols0 = splitLayoutColumns(rawLine);
    if (cols0.length >= 2 && i + 1 < lines.length && splitLayoutColumns(lines[i + 1]).length >= 2) {
      const blockRows = [];
      let j = i;
      while (j < lines.length && lines[j].trim()) {
        const cols = splitLayoutColumns(lines[j]);
        if (cols.length < 2) break;
        blockRows.push(cols);
        j++;
      }
      if (blockRows.length >= 2) {
        // Distinguish header + rows vs. 2-column KPI key/value pairs (allow labels like "Q1 Actual" or "2025" in header rows)
        const firstLooksLikeData = blockRows[0].some((c) => /[$€£¥%]|^[+-]?\d[\d,.]*(?:\s*(?:ms|s|kb|mb|gb|k|m|b|x|×))?$/i.test(c));
        const headers = !firstLooksLikeData ? blockRows[0] : [];
        const dataRows = !firstLooksLikeData ? blockRows.slice(1) : blockRows;
        if (dataRows.length > 0) {
          tables.push({ headers, rows: dataRows, section: currentSection.heading });
          currentSection.tables.push({ headers, rows: dataRows, section: currentSection.heading });
          for (const r of dataRows) {
            const stmt = headers.length > 0
              ? formatTableRowStatement(headers, r, currentSection.heading)
              : (r.length === 2 ? `${r[0]}: ${r[1]}.` : formatTableRowStatement([], r, currentSection.heading));
            if (stmt) {
              proseChunks.push(stmt);
              candidates.push({ text: stmt, kind: "table_row", section: currentSection.heading, priority: 2 });
            }
          }
          i = j;
          continue;
        }
      }
    }

    // Section heading
    if (isHeadingCandidate(rawLine, prevBlank, nextBlank) && (detectedTitle || i > 2)) {
      pushSec();
      currentSection = { heading: normalizeWhitespace(trimmed), level: 2, paragraphs: [], bullets: [], tables: [], callouts: [] };
      i++;
      continue;
    }

    // Bullet item
    const bulletMatch = trimmed.match(/^(?:[-*•▪◦‣–]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      const parts = [bulletMatch[1].trim()];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(?:[-*•▪◦‣–]|\d+[.)])\s+/.test(lines[i].trim()) &&
        splitLayoutColumns(lines[i]).length < 2
      ) {
        const cont = lines[i].trim();
        if (parts[parts.length - 1].endsWith("-") && /^[a-z]/.test(cont)) {
          parts[parts.length - 1] = parts[parts.length - 1].slice(0, -1) + cont;
        } else {
          parts.push(cont);
        }
        i++;
      }
      const txt = normalizeWhitespace(parts.join(" "));
      if (txt) {
        currentSection.bullets.push(txt);
        proseChunks.push(txt);
        candidates.push({ text: txt, kind: "bullet", section: currentSection.heading, priority: 2 });
      }
      continue;
    }

    // Wrapped prose paragraph
    const paraParts = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:[-*•▪◦‣–]|\d+[.)])\s+/.test(lines[i].trim()) &&
      splitLayoutColumns(lines[i]).length < 2
    ) {
      const nextTrim = lines[i].trim();
      const nextIsBlankAfter = i + 1 >= lines.length || !lines[i + 1].trim();
      if (isHeadingCandidate(lines[i], false, nextIsBlankAfter) && /[.!?]$/.test(paraParts[paraParts.length - 1])) {
        break;
      }
      if (paraParts[paraParts.length - 1].endsWith("-") && /^[a-z]/.test(nextTrim)) {
        paraParts[paraParts.length - 1] = paraParts[paraParts.length - 1].slice(0, -1) + nextTrim;
      } else {
        paraParts.push(nextTrim);
      }
      i++;
    }
    const para = normalizeWhitespace(paraParts.join(" "));
    if (!para) continue;

    currentSection.paragraphs.push(para);
    proseChunks.push(para);

    if (!lead && para.length >= 40) {
      lead = para;
      candidates.push({ text: para, kind: "lead", section: currentSection.heading, priority: 3 });
    } else {
      for (const sent of splitSentencesClean(para)) {
        candidates.push({ text: sent, kind: "sentence", section: currentSection.heading, priority: 1 });
      }
    }
  }

  pushSec();

  const title = cleanPdfTitle || detectedTitle || fallbackTitle;
  return {
    format,
    title,
    lead,
    sections,
    tables,
    candidates,
    images: [],
    rawWordCount: countWords([title, ...proseChunks].join(" ")),
  };
}

// ── PDF Extraction Helpers (pdftotext / pdfinfo / pdfimages) ──────────────────

function extractPdfTextAndTitle(absPath, inputPath) {
  let text = "";
  try {
    text = execFileSync("pdftotext", ["-layout", absPath, "-"], {
      encoding: "utf8",
      maxBuffer: 24 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    if (err?.code === "ENOENT") {
      throw new Error(
        `Cannot ingest PDF "${inputPath}": "pdftotext" is not installed or not on PATH. Install poppler (macOS: "brew install poppler"; Debian/Ubuntu: "sudo apt-get install poppler-utils") and retry.`
      );
    }
    // Fallback without -layout flag
    try {
      text = execFileSync("pdftotext", [absPath, "-"], {
        encoding: "utf8",
        maxBuffer: 24 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (fallbackErr) {
      if (fallbackErr?.code === "ENOENT") {
        throw new Error(
          `Cannot ingest PDF "${inputPath}": "pdftotext" is not installed or not on PATH. Install poppler (macOS: "brew install poppler"; Debian/Ubuntu: "sudo apt-get install poppler-utils") and retry.`
        );
      }
      throw new Error(`Failed to extract text from PDF "${inputPath}" via pdftotext: ${fallbackErr.message}`);
    }
  }

  let pdfTitle = "";
  let pdfPages = null;
  try {
    const infoOut = execFileSync("pdfinfo", [absPath], {
      encoding: "utf8",
      timeout: 8000,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const titleMatch = infoOut.match(/^Title:\s*(.+)$/m);
    if (titleMatch) pdfTitle = titleMatch[1].trim();
    const pagesMatch = infoOut.match(/^Pages:\s*(\d+)$/m);
    if (pagesMatch) pdfPages = Number(pagesMatch[1]);
  } catch {
    // pdfinfo is optional; fall back gracefully
  }

  return { text, pdfTitle, pdfPages };
}

function readPngDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 24) return null;
  // PNG magic signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47 ||
    buf[4] !== 0x0d || buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a
  ) {
    return null;
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

async function extractEmbeddedPdfImages(absPath, assetsOutDir, maxAssets, notes) {
  const extracted = {};
  if (!assetsOutDir || maxAssets <= 0) return extracted;

  await fs.mkdir(assetsOutDir, { recursive: true });
  const stageDir = path.join(assetsOutDir, `.pdfimages_tmp_${process.pid}_${Date.now()}`);
  await fs.mkdir(stageDir, { recursive: true });
  const prefix = path.join(stageDir, "img");

  try {
    execFileSync("pdfimages", ["-png", absPath, prefix], {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000,
    });
  } catch (err) {
    await fs.rm(stageDir, { recursive: true, force: true });
    if (err?.code === "ENOENT") {
      notes.push("pdfimages not installed; skipped embedded PDF image extraction.");
    } else {
      notes.push(`pdfimages failed (${err.message}); skipped embedded PDF image extraction.`);
    }
    return extracted;
  }

  try {
    const entries = await fs.readdir(stageDir);
    const candidates = [];
    const seenHashes = new Set();

    for (const file of entries) {
      const ext = path.extname(file).toLowerCase();
      if (![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) continue;
      const fullPath = path.join(stageDir, file);
      const stat = await fs.stat(fullPath);
      // Filter tiny artifacts (< 4 KB)
      if (!stat.isFile() || stat.size < 4096) continue;

      const buf = await fs.readFile(fullPath);
      if (ext === ".png") {
        const dims = readPngDimensions(buf);
        if (dims) {
          // Skip tiny icons/tiles and thin 1px rule slivers
          if (dims.width < 80 || dims.height < 80) continue;
          const aspect = dims.width / Math.max(1, dims.height);
          if (aspect > 12 || aspect < 1 / 12) continue;
        }
      }

      const hash = crypto.createHash("sha256").update(buf).digest("hex");
      if (seenHashes.has(hash)) continue;
      seenHashes.add(hash);

      candidates.push({ fullPath, ext, size: stat.size });
    }

    // Keep up to maxAssets largest distinct images
    candidates.sort((a, b) => b.size - a.size);
    const kept = candidates.slice(0, maxAssets);

    for (let idx = 0; idx < kept.length; idx++) {
      const item = kept[idx];
      const key = `fig_pdf_${idx + 1}`;
      const destPath = path.join(assetsOutDir, `${key}${item.ext}`);
      await fs.copyFile(item.fullPath, destPath);
      extracted[key] = destPath;
    }

    if (entries.length > 0 && kept.length === 0) {
      notes.push(`Filtered out ${entries.length} tiny/duplicate PDF image artifact(s) (<4 KB or <80px).`);
    }
  } finally {
    await fs.rm(stageDir, { recursive: true, force: true });
  }

  return extracted;
}

// ── Fact Scoring, Filtering & De-Duplication ──────────────────────────────────

const NOISE_FACT_PATTERNS = [
  /^(?:table of contents|contents|skip to (?:main )?content|navigation|menu|home\s*\|)/i,
  /^(?:copyright|©|all rights reserved|apache-2\.0\s*[—–-]\s*see\s+license|mit license)/i,
  /\b(?:toggle live dom x-ray|sfx:\s*on|0:00\s*\/\s*0:00|desktop 16:9\s+tablet 4:3\s+mobile 9:16)\b/i,
  /^(?:npm\s+(?:test|run|install)|node\s+bin\/|npx\s+|brew\s+install|pip\s+install)/i,
  /^(?:file:|https?:|about:)\S+/i,
  /^\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}\s*(?:AM|PM)\b/i,
  /(?:function\s*\(|const\s+\w+\s*=\s*\{|document\.getElementById|display:\s*flex|aspect-ratio:\s*\d)/i,
  /^(?:supported\s+--\w+\s+specs|outputs\s+in\s+\.?\/|quickstart|license|references|appendix)\s*:?$/i,
];

function isNoisyCandidate(text) {
  const s = normalizeWhitespace(text);
  if (!s) return true;
  if (NOISE_FACT_PATTERNS.some((re) => re.test(s))) return true;
  // Reject bare CLI flag listings or path-only strings
  const flagCount = (s.match(/(?:^|\s)--[a-z][a-z0-9-]*/g) || []).length;
  if (flagCount >= 4 && s.length < 180) return true;
  // Reject lines that are mostly punctuation/symbols
  const alphaCount = (s.match(/[a-zA-Z]/g) || []).length;
  if (alphaCount < 16) return true;
  return false;
}

function scoreFactCandidate(cand) {
  const s = cand.text;
  let score = 0;

  // Source structural priority
  if (cand.kind === "kpi") score += 34;
  else if (cand.kind === "lead") score += 20;
  else if (cand.kind === "honesty") score += 22;
  else if (cand.kind === "callout") score += 16;
  else if (cand.kind === "table_row") score += 15;
  else if (cand.kind === "bullet") score += 10;
  else score += 6;

  // Concrete quantitative anchors
  if (/\b\d+(?:\.\d+)?\s*%/.test(s)) score += 16;
  if (/[$€£¥]\s*\d[\d,.]*(?:\s*[KMBkmb])?/.test(s)) score += 16;
  if (/\b\d+(?:\.\d+)?\s*[×x]\b/i.test(s)) score += 15;
  if (/\b\d+(?:\.\d+)?\s*(?:ms|s|sec|secs|seconds?|min|mins|minutes?|hr|hrs|hours?|days?|weeks?|months?|years?|gb|mb|kb|tb|hz|khz|mhz|ghz|fps|px|bp|kbp|nt|µm|um|nm|mm|cm|m|km|in|ft|sqft|bpm|wpm|lufs|tokens?|scenes?|videos?)\b/i.test(s)) {
    score += 14;
  }
  if (/\b\d+\s*\/\s*\d+/.test(s)) score += 11;
  if (/\b\d+(?:\.\d+)?\s*(?:to|–|-|—)\s*\d+(?:\.\d+)?\b/.test(s)) score += 9;
  if (/\b\d[\d,.]*\b/.test(s)) score += 6;

  // Explicit causal / contrast / trade-off language
  if (/\b(?:because|versus|vs\.?|whereas|while|instead of|rather than|unlike|reduces?|cuts?|slashes?|lifts?|boosts?|doubles?|triples?|speedup|prevents?|causes?|triggers?|dominated by|capped at|still|never|zero|bottleneck|trade-?off|limit|eliminates?|unlocks?|protects?|shrinks?)\b/i.test(s)) {
    score += 11;
  }

  // Reward crisp ideal length (75–210 chars)
  if (s.length >= 75 && s.length <= 210) score += 7;
  else if (s.length >= 45 && s.length <= 240) score += 3;

  // Mild penalty for dense CLI/code syntax inside narrative facts
  const codeFlags = (s.match(/--[a-z][a-z0-9-]*/g) || []).length;
  if (codeFlags >= 2) score -= 8;

  // Penalty for terse fragment endings like ":" (introductory lead-in lines like "Every video below runs live...:")
  if (s.endsWith(":")) score -= 12;

  return score;
}

function tokenizeForDedup(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9%$]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 || /\d/.test(w));
}

function isNearDuplicate(a, b) {
  const tokA = tokenizeForDedup(a);
  const tokB = tokenizeForDedup(b);
  if (tokA.length === 0 || tokB.length === 0) return false;

  // Identical opening 6 tokens
  const leadLen = Math.min(6, tokA.length, tokB.length);
  if (leadLen >= 5 && tokA.slice(0, leadLen).join(" ") === tokB.slice(0, leadLen).join(" ")) {
    return true;
  }

  const setA = new Set(tokA);
  const setB = new Set(tokB);
  let overlap = 0;
  for (const t of setA) {
    if (setB.has(t)) overlap++;
  }
  const union = setA.size + setB.size - overlap;
  const jaccard = union > 0 ? overlap / union : 0;
  if (jaccard >= 0.55) return true;

  const containment = overlap / Math.min(setA.size, setB.size);
  if (containment >= 0.72) return true;

  return false;
}

function selectRankedFacts(rawCandidates, maxFacts = 8) {
  const limit = Math.max(1, Math.min(20, Number(maxFacts) || 8));

  // Normalize, trim to 40..240 chars, filter noise
  const prepared = [];
  for (const raw of rawCandidates || []) {
    let text = trimFactToRange(raw.text, 240);
    if (!text) continue;
    // Drop trailing colons on intro sentences if followed by nothing
    text = text.replace(/:\s*$/, ".").trim();
    if (text.length < 40) continue;
    if (isNoisyCandidate(text)) continue;

    const cand = {
      ...raw,
      text,
      score: scoreFactCandidate({ ...raw, text }),
    };
    prepared.push(cand);
  }

  // Sort by score descending, preserving original document order on ties
  prepared.sort((a, b) => b.score - a.score);

  const selected = [];
  const tableRowCounts = new Map();
  const deferred = [];

  // Pass 1: select diverse high-scoring facts (cap single-section table rows at 2 initially so narrative/KPI/honesty facts shine)
  for (const cand of prepared) {
    if (selected.length >= limit) break;
    if (selected.some((s) => isNearDuplicate(s.text, cand.text))) continue;

    if (cand.kind === "table_row") {
      const secKey = cand.section || "__root_table";
      const used = tableRowCounts.get(secKey) || 0;
      if (used >= 2) {
        deferred.push(cand);
        continue;
      }
      tableRowCounts.set(secKey, used + 1);
    }
    selected.push(cand);
  }

  // Pass 2: top up from deferred table rows if we still have room below limit (or minimum target 5)
  for (const cand of deferred) {
    if (selected.length >= limit) break;
    if (selected.some((s) => isNearDuplicate(s.text, cand.text))) continue;
    selected.push(cand);
  }

  return {
    facts: selected.map((s) => s.text),
    candidateCount: prepared.length,
  };
}

// ── Domain & Theme Auto-Classification ────────────────────────────────────────

const DOMAIN_PROFILES = [
  {
    key: "bio",
    label: "Molecular Biology & Bioengineering",
    defaultTheme: "architectural_cutaway",
    punchyTheme: "architectural_cutaway",
    keywords: [
      "crispr", "cas9", "dna", "rna", "mrna", "genome", "genomics", "ribosome", "protein",
      "enzyme", "antibody", "chromatin", "nucleotide", "base pair", "lipid", "nanoparticle",
      "vaccine", "molecular biology", "bioengineering", "biotech", "pharma", "clinical trial",
      "mutation", "cell nucleus", "assay", "gene editing", "polypeptide", "membrane",
    ],
  },
  {
    key: "finance",
    label: "Financial Accounting & MBA",
    defaultTheme: "illustrated_field_manual",
    punchyTheme: "editorial_collage",
    keywords: [
      "accounting", "gaap", "ifrs", "ebitda", "cash flow", "operating cash", "net income",
      "balance sheet", "working capital", "dso", "dio", "dpo", "accrual", "revenue", "margin",
      "profit", "valuation", "dcf", "irr", "npv", "roi", "unit economics", "ledger", "cpa",
      "mba", "invoice", "payroll", "bankrupt", "liquidity", "capex", "opex", "quarterly",
      "earnings", "fiscal", "liabilities", "burn rate",
    ],
  },
  {
    key: "property",
    label: "Residential Real Estate & Property",
    defaultTheme: "illustrated_field_manual",
    punchyTheme: "pop_zine_brutalist",
    keywords: [
      "real estate", "security deposit", "landlord", "tenant", "lease", "move-out", "move out",
      "mortgage", "escrow", "closing cost", "renter", "apartment", "housing", "floorplan",
      "home inspection", "appraisal", "deed", "zoning", "homeowner", "relocation", "property rights",
    ],
  },
  {
    key: "craft",
    label: "Fiber Arts & Yarn Craft",
    defaultTheme: "sketch_doodle",
    punchyTheme: "sketch_doodle",
    keywords: [
      "knitting", "crochet", "yarn", "wool", "stitch", "purl", "stockinette", "garter",
      "gauge swatch", "swatch", "skein", "amigurumi", "textile", "fiber arts", "crochet hook",
      "blocking", "superwash", "merino", "weaving", "knit fabric",
    ],
  },
  {
    key: "music",
    label: "Music & Audio AI",
    defaultTheme: "optical_light_table",
    punchyTheme: "arcade_hud",
    keywords: [
      "music", "musical", "piano", "sheet music", "musicxml", "midi", "transcription",
      "chord", "triad", "harmony", "melody", "tempo", "bpm", "waveform", "constant-q", "cqt",
      "overtone", "harmonic", "polyphonic", "treble clef", "bass clef", "daw", "synthesizer",
      "acoustic", "metronome", "arrangement",
    ],
  },
  {
    key: "legal",
    label: "Policy, Legal & Compliance",
    defaultTheme: "annotated_workbench",
    punchyTheme: "editorial_collage",
    keywords: [
      "statute", "statutory", "clause", "compliance", "regulation", "regulatory", "gdpr",
      "hipaa", "sox", "contract", "indemnity", "patent", "trademark", "governance",
      "jurisdiction", "arbitration", "redline", "legal framework", "policy audit",
    ],
  },
  {
    key: "ml_compute",
    label: "AI Systems & GPU Compute",
    defaultTheme: "optical_light_table",
    punchyTheme: "arcade_hud",
    keywords: [
      "gpu", "vram", "cuda", "h100", "llm", "transformer", "kv-cache", "pagedattention",
      "attention", "tensor", "inference", "quantization", "neural network", "embedding",
      "fine-tuning", "diffusion", "parakeet", "ollama", "token throughput", "model weights",
    ],
  },
  {
    key: "systems",
    label: "Software & Systems Architecture",
    defaultTheme: "architectural_cutaway",
    punchyTheme: "illustrated_field_manual",
    keywords: [
      "architecture", "pipeline", "engine", "cli", "api", "svg", "html5", "canvas2d",
      "headless chrome", "chrome", "latency", "throughput", "concurrency", "batch",
      "telemetry", "scorecard", "distributed", "microservice", "kubernetes", "docker",
      "workflow", "agent", "postmortem", "incident", "sandbox", "compiler", "runtime",
      "video engine", "impulse", "pharos", "manifest", "viewport", "thumbnail",
    ],
  },
];

function keywordMatches(haystack, kw) {
  if (!haystack || !kw) return false;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (kw.length <= 4 && !kw.includes(" ")) {
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(haystack);
  }
  return new RegExp(`(?:^|[^a-z0-9])${escaped}`, "i").test(haystack);
}

function classifyDomainAndTheme({ title = "", headings = [], lead = "", facts = [], vibe = "editorial", explicitDomain = null, explicitTheme = null }) {
  const titleHay = String(title || "").toLowerCase();
  const leadHeadHay = `${lead} ${headings.join(" ")}`.toLowerCase();
  const factsHay = facts.join(" ").toLowerCase();

  const scores = DOMAIN_PROFILES.map((profile) => {
    let score = 0;
    for (const kw of profile.keywords) {
      if (keywordMatches(titleHay, kw)) score += 6;
      if (keywordMatches(leadHeadHay, kw)) score += 3;
      if (keywordMatches(factsHay, kw)) score += 1.5;
    }
    return { profile, score };
  });

  // If multiple specialist non-CS domains appear alongside strong systems signals (e.g. a cross-domain platform report),
  // favor Software & Systems Architecture over a single incidental sub-example domain.
  const nonCsHits = scores.filter((s) => ["bio", "finance", "property", "craft", "music"].includes(s.profile.key) && s.score >= 3);
  const sysEntry = scores.find((s) => s.profile.key === "systems");
  if (nonCsHits.length >= 3 && sysEntry && sysEntry.score >= 6) {
    sysEntry.score += 18;
  }

  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0] && scores[0].score >= 3 ? scores[0].profile : null;

  const domain = explicitDomain
    ? String(explicitDomain).trim()
    : (winner ? winner.label : "General Technical Brief");

  // Resolve theme: explicit -> domain-matched (with systems sub-specialization) -> fallback
  const normalizedExplicit = normalizeThemeId(explicitTheme);
  let themeId = normalizedExplicit;
  if (!themeId) {
    const isCasualVibe = vibe === "punchy" || vibe === "doomscroll";
    if (!winner) {
      themeId = isCasualVibe ? "editorial_collage" : "illustrated_field_manual";
    } else if (winner.key === "systems") {
      const combined = `${titleHay} ${leadHeadHay} ${factsHay}`;
      const forensicHits = ["postmortem", "incident", "security", "vulnerability", "http trace", "forensic", "breach", "redacted", "code audit"]
        .filter((kw) => keywordMatches(combined, kw)).length;
      const scorecardHits = ["scorecard", "benchmark", "cost efficiency", "unit economics", "speedup", "pricing"]
        .filter((kw) => keywordMatches(combined, kw)).length;
      const routingHits = ["queueing", "routing", "dag", "orchestration", "state machine", "transit"]
        .filter((kw) => keywordMatches(combined, kw)).length;
      if (forensicHits >= 2) {
        themeId = "annotated_workbench";
      } else if (scorecardHits >= 2) {
        themeId = isCasualVibe ? "editorial_collage" : "illustrated_field_manual";
      } else if (routingHits >= 2) {
        themeId = "kinetic_transit_atlas";
      } else {
        themeId = isCasualVibe ? winner.punchyTheme : winner.defaultTheme;
      }
    } else {
      themeId = isCasualVibe ? winner.punchyTheme : winner.defaultTheme;
    }
  }

  if (!IMPULSE_THEMES[themeId]) {
    themeId = "illustrated_field_manual";
  }

  return {
    domain,
    domainKey: winner ? winner.key : "general",
    preferredThemeId: themeId,
  };
}

// ── Asset Materialization ─────────────────────────────────────────────────────

async function materializeParsedImages(parsedImages, { absInputPath, assetsOutDir, maxAssets, skippedImages, notes }) {
  const assets = {};
  const assetDetails = [];
  const limit = Math.max(0, Number(maxAssets) || 0);
  if (limit === 0 || !Array.isArray(parsedImages) || parsedImages.length === 0) {
    return { assets, assetDetails };
  }

  const usedKeys = new Set();
  const seenSources = new Set();
  const seenHashes = new Set();

  for (const img of parsedImages) {
    if (Object.keys(assets).length >= limit) break;

    if (img.isRemote) {
      skippedImages.push({ src: img.src, alt: img.alt || "", reason: "remote_url" });
      continue;
    }
    if (img.isApiPath) {
      skippedImages.push({ src: img.src, alt: img.alt || "", reason: "api_path" });
      continue;
    }

    // Handle embedded data:image/(png|jpeg|jpg|webp);base64,...
    if (img.isDataUri) {
      try {
        const buf = Buffer.from(img.base64Data || "", "base64");
        if (buf.length < 64) {
          skippedImages.push({ src: `data:${img.mime}`, alt: img.alt || "", reason: "tiny_or_invalid_data_uri" });
          continue;
        }
        const hash = crypto.createHash("sha256").update(buf).digest("hex");
        if (seenHashes.has(hash)) continue;
        seenHashes.add(hash);

        const targetDir = assetsOutDir
          ? path.resolve(assetsOutDir)
          : path.join(path.dirname(absInputPath), ".impulse_assets");
        await fs.mkdir(targetDir, { recursive: true });

        const key = makeSemanticAssetKey(img.alt || img.caption, "embedded", img.ext || ".png", usedKeys);
        const destPath = path.join(targetDir, `${key}${img.ext || ".png"}`);
        await fs.writeFile(destPath, buf);
        assets[key] = destPath;
        assetDetails.push({ key, label: img.alt || img.caption || key, path: destPath });
      } catch (err) {
        skippedImages.push({ src: `data:${img.mime}`, alt: img.alt || "", reason: `decode_error: ${err.message}` });
      }
      continue;
    }

    // Handle local disk paths
    if (!img.resolvedPath) {
      skippedImages.push({ src: img.src, alt: img.alt || "", reason: "unresolved_path" });
      continue;
    }
    const cleanResolved = path.resolve(img.resolvedPath.split(/[?#]/)[0]);
    if (seenSources.has(cleanResolved)) continue;

    let stat = null;
    try {
      stat = fsSync.existsSync(cleanResolved) ? fsSync.statSync(cleanResolved) : null;
    } catch {
      stat = null;
    }
    if (!stat || !stat.isFile()) {
      skippedImages.push({ src: img.src, alt: img.alt || "", reason: "file_not_found" });
      continue;
    }

    try {
      const buf = await fs.readFile(cleanResolved);
      const hash = crypto.createHash("sha256").update(buf).digest("hex");
      if (seenHashes.has(hash)) continue;
      seenHashes.add(hash);
      seenSources.add(cleanResolved);

      const ext = path.extname(cleanResolved).toLowerCase() || img.ext || ".png";
      const key = makeSemanticAssetKey(img.alt || img.caption, cleanResolved, ext, usedKeys);

      let finalPath = cleanResolved;
      if (assetsOutDir) {
        const outDirAbs = path.resolve(assetsOutDir);
        await fs.mkdir(outDirAbs, { recursive: true });
        finalPath = path.join(outDirAbs, `${key}${ext}`);
        if (finalPath !== cleanResolved) {
          await fs.copyFile(cleanResolved, finalPath);
        }
      }
      assets[key] = finalPath;
      assetDetails.push({ key, label: img.alt || img.caption || path.basename(cleanResolved), path: finalPath });
    } catch (err) {
      notes.push(`Skipped unreadable local image "${img.src}": ${err.message}`);
      skippedImages.push({ src: img.src, alt: img.alt || "", reason: `read_error: ${err.message}` });
    }
  }

  return { assets, assetDetails };
}

// ── Context Builder & Main Entrypoint ─────────────────────────────────────────

function buildLearnerContext({ title, lead, sections, facts, assetDetails, symbolSuggestion }) {
  const parts = [];
  const cleanLead = lead ? trimFactToRange(lead, 240) : "";
  if (cleanLead) {
    parts.push(`Core thesis from "${title}": ${cleanLead}`);
  } else if (facts.length > 0) {
    parts.push(`Explain "${title}" concretely, grounded in its key verified findings: ${facts[0]}`);
  } else {
    parts.push(`Explain "${title}" concisely with concrete numbers, causal contrasts, and clear visual grounding.`);
  }

  const secHeadings = (sections || [])
    .map((s) => normalizeWhitespace(s.heading || s.sectionName))
    .filter((h) => h && h.length >= 3 && !/^(?:license|references|quickstart)$/i.test(h))
    .slice(0, 5);
  if (secHeadings.length > 0) {
    parts.push(`Section flow: ${secHeadings.join(" -> ")}.`);
  }

  if (assetDetails.length > 0) {
    const assetList = assetDetails
      .map((a) => `${a.key}${a.label && a.label !== a.key ? ` (${trimFactToRange(a.label, 52).replace(/[.…]+$/, "")})` : ""}`)
      .join(", ");
    parts.push(
      `Real visual assets extracted from the source report are wired into TopicSpec.assets [${assetList}]—anchor key scenes with real imagery via api.photoCard / api.image or media-spotlight instead of generic placeholders.`
    );
  } else if (symbolSuggestion?.symbols?.length > 0) {
    parts.push(
      `No embedded local raster images were available; pair quantitative metrics and structural diagrams with domain vector symbols (${symbolSuggestion.symbols.slice(0, 5).join(", ")}) via api.symbol.`
    );
  }

  return parts.join(" ");
}

function detectFormat(absPath, explicitFormat = null, headBytes = null) {
  const norm = (f) => String(f || "").trim().toLowerCase().replace(/^\./, "");
  const chosen = norm(explicitFormat) || norm(path.extname(absPath));
  if (chosen === "md" || chosen === "markdown") return "markdown";
  if (chosen === "html" || chosen === "htm") return "html";
  if (chosen === "pdf") return "pdf";
  if (chosen === "txt" || chosen === "text") return "text";

  if (headBytes && headBytes.length > 0) {
    const str = headBytes.toString("utf8");
    if (str.startsWith("%PDF-")) return "pdf";
    if (/^\s*(?:<!doctype\s+html|<html\b|<main\b|<head\b)/i.test(str)) return "html";
  }
  return "markdown";
}

/**
 * Ingest a Markdown (.md/.markdown), HTML/Pharos (.html/.htm), PDF (.pdf), or plain-text (.txt)
 * report directly into an Impulse TopicSpec JSON object ready for `buildImpulseVideo`.
 */
export async function ingestReportToTopicSpec(inputPath, opts = {}) {
  const {
    assetsOutDir = null,
    maxFacts = 8,
    maxAssets = 6,
    title: optTitle = null,
    domain: optDomain = null,
    vibe: optVibe = null,
    theme: optTheme = null,
    sceneCount: optSceneCount = null,
    extractPdfImages = true,
    format: optFormat = null,
  } = opts || {};

  if (!inputPath || typeof inputPath !== "string") {
    throw new Error("ingestReportToTopicSpec requires a valid inputPath string.");
  }
  const absPath = path.resolve(inputPath);
  if (!fsSync.existsSync(absPath) || !fsSync.statSync(absPath).isFile()) {
    throw new Error(`Input report file not found: "${absPath}"`);
  }

  const baseDir = path.dirname(absPath);
  const fileName = path.basename(absPath);
  const fallbackTitle = humanizeFilename(absPath);

  // Peek first 256 bytes only when format isn't explicit/known from extension
  let headBuf = null;
  if (!optFormat && !/\.(?:md|markdown|html|htm|pdf|txt)$/i.test(absPath)) {
    const fd = await fs.open(absPath, "r");
    try {
      const b = Buffer.alloc(256);
      const { bytesRead } = await fd.read(b, 0, 256, 0);
      headBuf = b.subarray(0, bytesRead);
    } finally {
      await fd.close();
    }
  }
  const format = detectFormat(absPath, optFormat, headBuf);

  const skippedImages = [];
  const notes = [];
  let parsed;
  let pdfPages = null;

  if (format === "markdown") {
    const mdText = await fs.readFile(absPath, "utf8");
    parsed = parseMarkdownReport(mdText, baseDir);
  } else if (format === "html") {
    const htmlText = await fs.readFile(absPath, "utf8");
    parsed = parseHtmlReport(htmlText, baseDir);
  } else if (format === "pdf") {
    const { text, pdfTitle, pdfPages: pages } = extractPdfTextAndTitle(absPath, inputPath);
    pdfPages = pages;
    parsed = parsePlainTextReport(text, { format: "pdf", pdfTitle, fallbackTitle });
  } else {
    const txt = await fs.readFile(absPath, "utf8");
    parsed = parsePlainTextReport(txt, { format: "text", fallbackTitle });
  }

  const fm = parsed.frontmatter || {};
  const finalTitle = normalizeWhitespace(optTitle || parsed.title || fallbackTitle);

  // Rank & deduplicate facts
  const { facts, candidateCount } = selectRankedFacts(parsed.candidates, maxFacts);

  // Fallback if an ultra-short document yielded zero 40+ char facts
  if (facts.length === 0 && parsed.lead) {
    facts.push(trimFactToRange(parsed.lead, 240));
  }

  // Resolve vibe
  const rawVibe = optVibe || fm.vibe || "editorial";
  const vibe = normalizeVibeLocal(rawVibe) || "editorial";

  // Domain & Theme Auto-Classification
  const explicitThemeRaw = optTheme || fm.theme || null;
  if (explicitThemeRaw && !normalizeThemeId(explicitThemeRaw)) {
    notes.push(`Unrecognized theme "${explicitThemeRaw}"; auto-selected matching Impulse theme.`);
  }
  const sectionHeadings = (parsed.sections || []).map((s) => s.heading || s.sectionName || "").filter(Boolean);
  const { domain, domainKey, preferredThemeId } = classifyDomainAndTheme({
    title: finalTitle,
    headings: sectionHeadings,
    lead: parsed.lead || "",
    facts,
    vibe,
    explicitDomain: optDomain || fm.domain || null,
    explicitTheme: explicitThemeRaw,
  });

  // Materialize parsed images (Markdown / HTML local + data URIs)
  const { assets, assetDetails } = await materializeParsedImages(parsed.images || [], {
    absInputPath: absPath,
    assetsOutDir,
    maxAssets,
    skippedImages,
    notes,
  });

  // Extract embedded PDF images when enabled and assetsOutDir is provided
  if (format === "pdf" && extractPdfImages && assetsOutDir) {
    const remaining = Math.max(0, (Number(maxAssets) || 0) - Object.keys(assets).length);
    if (remaining > 0) {
      const pdfImgs = await extractEmbeddedPdfImages(absPath, path.resolve(assetsOutDir), remaining, notes);
      for (const [k, p] of Object.entries(pdfImgs)) {
        assets[k] = p;
        assetDetails.push({ key: k, label: `Extracted PDF figure ${k.replace("fig_pdf_", "#")}`, path: p });
      }
    }
  }

  // Suggest domain symbols for learnerContext & _ingestMeta
  const symbolSuggestion = suggestSymbolsForTopic({
    title: finalTitle,
    domain,
    facts,
    learnerContext: parsed.lead || "",
  });

  // Determine sceneCount (explicit -> frontmatter -> smart default 3 or 4)
  const rawSceneCount = optSceneCount ?? fm.sceneCount ?? null;
  const sceneCount = rawSceneCount !== null && Number.isFinite(Number(rawSceneCount))
    ? Math.max(2, Math.min(6, Math.round(Number(rawSceneCount))))
    : (facts.length >= 6 && sectionHeadings.length >= 3 ? 4 : 3);

  const id = slugify(fm.id || finalTitle || path.basename(absPath, path.extname(absPath)), 48, "ingested_report");
  const formatLabel = format === "markdown"
    ? "Markdown"
    : format === "html"
      ? "HTML"
      : format === "pdf"
        ? "PDF"
        : "Text";
  const sourceLabel = normalizeWhitespace(fm.sourceLabel || `Ingested ${formatLabel} Report (${fileName})`);

  const learnerContext = buildLearnerContext({
    title: finalTitle,
    lead: parsed.lead || "",
    sections: parsed.sections || [],
    facts,
    assetDetails,
    symbolSuggestion,
  });

  return {
    id,
    title: finalTitle,
    domain,
    sourceLabel,
    preferredThemeId,
    sceneCount,
    vibe,
    assets,
    learnerContext,
    facts,
    _ingestMeta: {
      sourcePath: absPath,
      format,
      rawWordCount: parsed.rawWordCount || 0,
      sectionCount: (parsed.sections || []).length,
      tableCount: (parsed.tables || []).length,
      kpiCount: Array.isArray(parsed.kpis) ? parsed.kpis.length : 0,
      pdfPages,
      candidateFactCount: candidateCount,
      selectedFactCount: facts.length,
      extractedAssetCount: Object.keys(assets).length,
      skippedImages,
      inferredDomainKey: domainKey,
      suggestedSymbols: symbolSuggestion.symbols,
      notes,
    },
  };
}
