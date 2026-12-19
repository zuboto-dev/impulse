/**
 * impulse/src/chrome-gate.mjs — Portable Persistent 3-Viewport (Desktop 16:9 · Tablet 4:3 · Mobile 9:16)
 * Hybrid HTML+SVG+Canvas+Media DOM Geometry, Shape/Border Collision, Dual-Coding Coverage & 6-Timestamp Pacing Gate
 * (Apache-2.0)
 *
 * Zero hardcoded user paths: auto-detects Chrome/Chromium across macOS, Linux, and IMPULSE_CHROME_BIN.
 * Uses --remote-debugging-port=0 and reuses 1 persistent Chrome process across scenes & repair rounds.
 */
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { IMPULSE_VIEWPORTS, IMPULSE_LAYOUTS, MOTION_KIT_BROWSER_SOURCE } from "./motion-kit.mjs";
import { INTAKE_BUDGETS, normalizeIntakeBudget } from "./story-craft.mjs";

export function getChromeSandboxArgs() {
  return process.env.IMPULSE_CHROME_NO_SANDBOX === "1" || process.env.CI === "true"
    ? ["--no-sandbox"]
    : [];
}

export function detectChromeBinary() {
  if (process.env.IMPULSE_CHROME_BIN && fsSync.existsSync(process.env.IMPULSE_CHROME_BIN)) {
    return process.env.IMPULSE_CHROME_BIN;
  }
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) {
    if (fsSync.existsSync(c)) return c;
  }
  return null;
}

export function computeFrameMotionPct(imgPathA, imgPathB) {
  const toRaw = (p) =>
    execFileSync("ffmpeg", ["-v", "error", "-i", p, "-vf", "scale=160:90", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], {
      maxBuffer: 5 * 1024 * 1024,
    });
  const a = toRaw(imgPathA);
  const b = toRaw(imgPathB);
  const n = Math.min(a.length, b.length);
  if (n === 0) return { meanDiffPct: 0, changedAreaPct: 0 };
  let sumDiff = 0;
  let changed = 0;
  for (let i = 0; i < n; i += 3) {
    const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    sumDiff += d;
    if (d > 24) changed++;
  }
  return {
    meanDiffPct: Number(((sumDiff / (n * 255)) * 100).toFixed(2)),
    changedAreaPct: Number(((changed / (n / 3)) * 100).toFixed(1)),
  };
}

function normFactText(s) {
  return String(s || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Deterministic $0 Dual-Coding DOM Coverage check:
 * Verifies that every verbatim metric / short label promised in `mustShowExact`
 * actually appeared in visible rendered SVG `<text>` or hybrid HTML text during the scene.
 */
export function checkMustShowCoverage(mustShowExact = [], renderedTexts = []) {
  if (!Array.isArray(mustShowExact) || mustShowExact.length === 0) return [];
  const corpus = normFactText(renderedTexts.join(" | "));
  const corpusCompact = corpus.replace(/[^\p{L}\p{N}%.:/$+-]/gu, "");
  const missing = [];

  for (const raw of mustShowExact) {
    const item = normFactText(raw);
    if (!item) continue;
    if (corpus.includes(item)) continue;
    const compactItem = item.replace(/[^\p{L}\p{N}%.:/$+-]/gu, "");
    if (compactItem.length >= 2 && corpusCompact.includes(compactItem)) continue;

    const tokens = item.split(/\s+/).filter((t) => /\d/.test(t) || t.length >= 4);
    if (tokens.length > 0 && tokens.every((t) => corpus.includes(t) || corpusCompact.includes(t.replace(/[^\p{L}\p{N}%.:/$+-]/gu, "")))) {
      continue;
    }
    missing.push(String(raw));
  }
  return missing;
}

export function buildDomProbeExpression(vpId = "desktop", { openCanvas = false, spatialPan = false } = {}) {
  const vp = IMPULSE_VIEWPORTS[vpId] || IMPULSE_VIEWPORTS.desktop;
  const openPanFlag = Boolean(spatialPan || (openCanvas && vp.id !== "desktop"));
  return `(() => {
    const stageRoot = document.getElementById("stageRoot");
    const shell = document.getElementById("stageShell");
    const empty = {
      viewport: "${vp.id}", textCount: 0, activeTextCount: 0, activeWordCount: 0,
      collisions: [], textShapeCollisions: [],
      borderCrossings: [], subZoneHits: [], outOfBounds: [], renderedText: "",
    };
    if (!stageRoot || !shell) return empty;
    const sr = shell.getBoundingClientRect();
    if (sr.width < 10 || sr.height < 10) return empty;
    const W = ${vp.w}, H = ${vp.h}, FENCE = ${vp.subFenceY}, OPEN_PAN = ${openPanFlag};
    const scaleX = W / sr.width, scaleY = H / sr.height;

    function effectiveOpacity(el) {
      let op = 1;
      let cur = el;
      while (cur && cur !== stageRoot && cur !== document.body) {
        if (cur.classList && cur.classList.contains("imp-bg")) return 0;
        const cs = getComputedStyle(cur);
        if (cs.display === "none" || cs.visibility === "hidden") return 0;
        const o = parseFloat(cs.opacity || "1");
        if (!Number.isFinite(o) || o <= 0) return 0;
        op *= o;
        cur = cur.parentElement;
      }
      return op;
    }

    function isVisible(el) {
      let cur = el;
      while (cur && cur !== stageRoot && cur !== document.body) {
        if (cur.classList && cur.classList.contains("imp-bg")) return false;
        const cs = getComputedStyle(cur);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") < 0.08) return false;
        cur = cur.parentElement;
      }
      return true;
    }

    function rectToBox(r) {
      if (!r || r.width < 1 || r.height < 1) return null;
      const x = +((r.left - sr.left) * scaleX).toFixed(1);
      const y = +((r.top - sr.top) * scaleY).toFixed(1);
      const w = +(r.width * scaleX).toFixed(1);
      const h = +(r.height * scaleY).toFixed(1);
      return { x, y, w, h, right: +(x + w).toFixed(1), bottom: +(y + h).toFixed(1) };
    }

    function toBox(el) { return rectToBox(el.getBoundingClientRect()); }

    const boxes = [];
    const blockIds = new WeakMap();
    let nextBlockId = 1;
    function getBlockId(el) {
      const blk = (el && el.closest) ? (el.closest("div, p, li, h1, h2, h3, h4, h5, h6, pre, blockquote, td, th") || el) : el;
      if (!blk) return 0;
      if (!blockIds.has(blk)) blockIds.set(blk, nextBlockId++);
      return blockIds.get(blk);
    }

    // A. Collect visible SVG <text> boxes across all SVGs inside #stageRoot
    const svgs = [...stageRoot.querySelectorAll("svg")];
    const svgBoxes = [];
    for (const svg of svgs) {
      for (const el of svg.querySelectorAll("text")) {
        if (!isVisible(el)) continue;
        const txt = (el.textContent || "").trim();
        if (!txt) continue;
        const b = toBox(el);
        if (!b) continue;
        const effOp = +effectiveOpacity(el).toFixed(3);
        const item = { kind: "svg", el, blockId: 0, text: txt.slice(0, 36), fullText: txt, effOp, ...b };
        boxes.push(item);
        svgBoxes.push(item);
      }
    }

    // B. Collect visible HTML text boxes across ALL top-level .imp-html layers (hybrid formats + detached HUDs)
    const htmlLayers = [...stageRoot.querySelectorAll(".imp-html")].filter((el) => {
      const p = el.parentElement;
      return !(p && p.closest && p.closest(".imp-html"));
    });
    for (const htmlLayer of htmlLayers) {
      if (!isVisible(htmlLayer)) continue;
      const walker = document.createTreeWalker(htmlLayer, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const txt = (node.nodeValue || "").trim();
        if (!txt) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest("svg") || !isVisible(parent)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const b = rectToBox(range.getBoundingClientRect());
        if (!b) continue;
        const effOp = +effectiveOpacity(parent).toFixed(3);
        boxes.push({ kind: "html", blockId: getBlockId(parent), text: txt.slice(0, 36), fullText: txt, effOp, ...b });
      }
    }

    const activeBoxes = OPEN_PAN ? boxes.filter((t) => t.right > 2 && t.x < W - 2 && t.bottom > 2 && t.y < H - 2) : boxes;
    const brightBoxes = activeBoxes.filter((t) => (t.effOp ?? 1) >= 0.45);
    const ghostedBoxes = activeBoxes.filter((t) => (t.effOp ?? 1) >= 0.08 && (t.effOp ?? 1) <= 0.42);
    const ghostedRatio = activeBoxes.length > 0 ? +(ghostedBoxes.length / activeBoxes.length).toFixed(3) : 0;
    const activeTextCount = brightBoxes.length;
    const activeWordCount = brightBoxes.reduce((sum, t) => {
      const w = String(t.fullText || "").trim().split(/\\s+/).filter(Boolean).length;
      return sum + w;
    }, 0);

    // 1. Text vs Text collisions (ignore wrapped/inline spans inside the SAME HTML block container)
    const collisions = [];
    for (let i = 0; i < activeBoxes.length; i++) {
      for (let j = i + 1; j < activeBoxes.length; j++) {
        const a = activeBoxes[i], b = activeBoxes[j];
        if (a.kind === "html" && b.kind === "html" && a.blockId && a.blockId === b.blockId) continue;
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y));
        if (ix > 3 && iy > 3) {
          collisions.push({ a: a.text, b: b.text, ix: +ix.toFixed(1), iy: +iy.toFixed(1), x: +Math.max(a.x, b.x).toFixed(1), y: +Math.max(a.y, b.y).toFixed(1) });
        }
      }
    }

    // 2. SVG Text vs foreground SVG shapes (small icons/markers <=44px + ANY foreground open stroke/curve slashing through text!)
    const primarySvg = svgs[0] || null;
    const isIgnoredLayer = (el) =>
      Boolean(el.closest && el.closest('[data-imp-vfx="1"], .imp-fx-back, .imp-fx-front, .imp-backdrop, .imp-bg, .imp-ground'));

    const shapes = primarySvg ? [...primarySvg.querySelectorAll("circle, ellipse, polygon, path, polyline")].map((el) => {
      if (!isVisible(el) || isIgnoredLayer(el)) return null;
      if (effectiveOpacity(el) < 0.35) return null;
      const b = toBox(el);
      if (!b) return null;
      if (b.w < 4 || b.h < 4 || b.w > 44 || b.h > 44 || b.w * b.h > 2200) return null;
      const cs = getComputedStyle(el);
      const hasFill = cs.fill && cs.fill !== "none" && cs.fill !== "transparent" && cs.fill !== "rgba(0, 0, 0, 0)";
      const hasStroke = cs.stroke && cs.stroke !== "none" && parseFloat(cs.strokeWidth || "0") > 0;
      if (!hasFill && !hasStroke) return null;
      return { tag: el.tagName.toLowerCase(), ...b };
    }).filter(Boolean) : [];

    // 2B. Open foreground strokes/curves/lines of ANY size (>44px voyage paths, connectors, dividers) sampled along visible geometry
    // Restrict opaque occluders to <rect> whose bounding box equals its exact painted area (no curved-shape false occlusions).
    // Include rects with solid fillOpacity >= 0.85 even during a parent <g> crossfade (effectiveOpacity >= 0.35),
    // verifying occ.op >= textOp - 0.05 in isStrokeOccludedFromText so a shared fading callout card accurately occludes strokes behind it.
    const opaqueOccluders = primarySvg ? [...primarySvg.querySelectorAll("rect")].map((el) => {
      if (!isVisible(el) || isIgnoredLayer(el)) return null;
      const op = effectiveOpacity(el);
      if (op < 0.55) return null;
      const cs = getComputedStyle(el);
      if (parseFloat(cs.opacity || "1") < 0.85) return null;
      if (!cs.fill || cs.fill === "none" || cs.fill === "transparent" || cs.fill === "rgba(0, 0, 0, 0)" || cs.fill.startsWith("url(")) return null;
      if (parseFloat(cs.fillOpacity || "1") < 0.85) return null;
      const alphaMatch = cs.fill.match(/rgba\([^)]*,\s*([0-9.]+)\s*\)/);
      if (alphaMatch && parseFloat(alphaMatch[1]) < 0.85) return null;
      const b = toBox(el);
      if (!b || b.w < 20 || b.h < 14) return null;
      return { el, op, ...b };
    }).filter(Boolean) : [];

    function isStrokeOccludedFromText(strokeEl, textItem) {
      if (!textItem.el || !strokeEl) return false;
      // Bit 4 = DOCUMENT_POSITION_FOLLOWING: if stroke comes AFTER text, it paints ON TOP of text (never occluded!)
      if (textItem.el.compareDocumentPosition(strokeEl) & 4) return false;
      const textOp = effectiveOpacity(textItem.el);
      for (const occ of opaqueOccluders) {
        if (occ.el === strokeEl || occ.el === textItem.el) continue;
        if (occ.op < Math.min(0.85, textOp - 0.05)) continue;
        if (occ.x <= textItem.x + 1 && occ.right >= textItem.right - 1 && occ.y <= textItem.y + 1 && occ.bottom >= textItem.bottom - 1) {
          const afterStroke = Boolean(strokeEl.compareDocumentPosition(occ.el) & 4);
          const beforeText = Boolean(occ.el.compareDocumentPosition(textItem.el) & 4);
          if (afterStroke && beforeText) return true;
        }
      }
      return false;
    }

    const strokeEls = primarySvg ? [...primarySvg.querySelectorAll("path, line, polyline")].map((el) => {
      if (!isVisible(el) || isIgnoredLayer(el)) return null;
      if (el.getAttribute("data-imp-strike") === "1" || (el.classList && el.classList.contains("imp-strike"))) return null;
      if (effectiveOpacity(el) < 0.35) return null;
      const cs = getComputedStyle(el);
      const sw = parseFloat(cs.strokeWidth || "0");
      if (!cs.stroke || cs.stroke === "none" || sw < 1.1) return null;
      const tag = el.tagName.toLowerCase();
      const hasFill = cs.fill && cs.fill !== "none" && cs.fill !== "transparent" && cs.fill !== "rgba(0, 0, 0, 0)";
      if (tag === "path" && hasFill) return null;
      const b = toBox(el);
      if (!b || (b.w < 10 && b.h < 10)) return null;
      return { el, tag, b, cs };
    }).filter(Boolean) : [];

    function sampleStrokeHitsText(entry, t) {
      const { el, tag, b, cs } = entry;
      if (b.right <= t.x + 2 || b.x >= t.right - 2 || b.bottom <= t.y + 2.5 || b.y >= t.bottom - 2.5) return null;
      // Exempt intentional horizontal strikethrough <line> spanning a single text label (e.g. clause-redline)
      if (tag === "line" && b.h <= 3.5 && b.x >= t.x - 6 && b.right <= t.right + 6 && b.w >= t.w * 0.72) return null;
      const ctm = typeof el.getScreenCTM === "function" ? el.getScreenCTM() : null;
      if (!ctm) return null;
      let totalLen = 0;
      try { totalLen = typeof el.getTotalLength === "function" ? el.getTotalLength() : 0; } catch { totalLen = 0; }
      if (!(totalLen > 1) || typeof el.getPointAtLength !== "function") return null;

      // Respect drawPath(el, u) reveal progress: do not sample undrawn invisible tail beyond visible dash span
      let visibleLen = totalLen;
      const dashRaw = String(cs.strokeDasharray || "").trim();
      const dashOff = parseFloat(cs.strokeDashoffset || "0");
      if (dashRaw && dashRaw !== "none" && Number.isFinite(dashOff) && dashOff > 0) {
        const dashNums = dashRaw.split(/[\s,]+/).map(parseFloat).filter(Number.isFinite);
        if (dashNums.length >= 1 && dashNums[0] >= totalLen * 0.85) {
          visibleLen = Math.max(0, totalLen - dashOff);
        }
      }
      if (visibleLen < 2) return null;

      const steps = Math.max(12, Math.min(128, Math.ceil(visibleLen / 6)));
      let interiorHits = 0;
      let midBandHits = 0;
      let hitX = 0, hitY = 0;
      const midTop = t.y + t.h * 0.22;
      const midBot = t.bottom - t.h * 0.22;
      for (let k = 0; k <= steps; k++) {
        let pt;
        try { pt = el.getPointAtLength((visibleLen * k) / steps); } catch { continue; }
        const sx = (pt.x * ctm.a + pt.y * ctm.c + ctm.e - sr.left) * scaleX;
        const sy = (pt.x * ctm.b + pt.y * ctm.d + ctm.f - sr.top) * scaleY;
        if (sx > t.x + 2 && sx < t.right - 2 && sy > t.y + 2.5 && sy < t.bottom - 2.5) {
          interiorHits++;
          if (sy >= midTop && sy <= midBot) midBandHits++;
          if (interiorHits === 1) { hitX = sx; hitY = sy; }
        }
      }
      if (interiorHits >= 2 || midBandHits >= 1) {
        return { hits: interiorHits, x: +hitX.toFixed(1), y: +hitY.toFixed(1) };
      }
      return null;
    }

    const textShapeCollisions = [];
    for (const t of svgBoxes) {
      if (OPEN_PAN && (t.right <= 2 || t.x >= W - 2 || t.bottom <= 2 || t.y >= H - 2)) continue;
      let matched = false;
      for (const s of shapes) {
        const enclosesText = s.x <= t.x + 1.5 && s.right >= t.right - 1.5 && s.y <= t.y + 1.5 && s.bottom >= t.bottom - 1.5;
        if (enclosesText) continue;
        const ix = Math.max(0, Math.min(t.right, s.right) - Math.max(t.x, s.x));
        const iy = Math.max(0, Math.min(t.bottom, s.bottom) - Math.max(t.y, s.y));
        if (ix > 1.5 && iy > 3.0) {
          textShapeCollisions.push({ text: t.text, shape: s.tag, ix: +ix.toFixed(1), iy: +iy.toFixed(1), x: s.x, y: s.y });
          matched = true;
          break;
        }
      }
      if (matched) continue;
      for (const se of strokeEls) {
        if (isStrokeOccludedFromText(se.el, t)) continue;
        const hit = sampleStrokeHitsText(se, t);
        if (hit) {
          textShapeCollisions.push({ kind: "stroke-through-text", text: t.text, shape: se.tag, hits: hit.hits, x: hit.x, y: hit.y });
          break;
        }
      }
    }

    // 3. SVG Text or small stamp crossing a stroked container <rect>, <polygon>, or closed badge <path> border
    const strokedRects = primarySvg ? [...primarySvg.querySelectorAll("rect, polygon, path")].map((el) => {
      if (!isVisible(el) || isIgnoredLayer(el)) return null;
      if (effectiveOpacity(el) < 0.35) return null;
      const tag = el.tagName.toLowerCase();
      if (tag === "path") {
        const dAttr = String(el.getAttribute("d") || "").trim();
        if (!/[zZ]\s*$/.test(dAttr)) return null;
      }
      const cs = getComputedStyle(el);
      const sw = parseFloat(cs.strokeWidth || "0");
      if (!cs.stroke || cs.stroke === "none" || sw <= 0) return null;
      const b = toBox(el);
      if (!b) return null;
      if (tag === "rect") {
        if (b.w < 12 || b.h < 12 || (b.w > W - 40 && b.h > H - 40)) return null;
      } else {
        // Closed polygon/path tags, flags, pills, badges (exclude tiny icons & large isometric slabs/illustrations)
        if (b.w < 24 || b.h < 14 || b.w > 240 || b.h > 56) return null;
      }
      return { tag, ...b };
    }).filter(Boolean) : [];

    const borderCrossings = [];
    for (const t of svgBoxes) {
      if (OPEN_PAN && (t.right <= 2 || t.x >= W - 2 || t.bottom <= 2 || t.y >= H - 2)) continue;
      for (const r of strokedRects) {
        const ix = Math.max(0, Math.min(t.right, r.right) - Math.max(t.x, r.x));
        const iy = Math.max(0, Math.min(t.bottom, r.bottom) - Math.max(t.y, r.y));
        if (ix < 3 || iy < 3) continue;
        if (r.tag !== "rect" && (ix < 6 || iy < Math.max(5, t.h * 0.45) || r.h < t.h * 0.85)) continue;
        const maxOut = Math.max(0, r.x - t.x, t.right - r.right, r.y - t.y, t.bottom - r.bottom);
        const minPoke = r.tag === "rect" ? 2.5 : 3.0;
        if (maxOut >= minPoke && ix >= 4 && iy >= 4) {
          borderCrossings.push({ kind: r.tag === "rect" ? "text-rect-border" : "text-badge-border", text: t.text, tag: r.tag, pokePx: +maxOut.toFixed(1), rectW: r.w, rectH: r.h });
          break;
        }
      }
    }
    const rectOnlyContainers = strokedRects.filter((r) => r.tag === "rect");
    const largePanels = rectOnlyContainers.filter((r) => r.w >= 180 && r.h >= 100);
    const smallStamps = rectOnlyContainers.filter((r) => r.w < 180 && r.h >= 18 && r.h <= 46);
    for (const st of smallStamps) {
      for (const p of largePanels) {
        const ix = Math.max(0, Math.min(st.right, p.right) - Math.max(st.x, p.x));
        const iy = Math.max(0, Math.min(st.bottom, p.bottom) - Math.max(st.y, p.y));
        if (ix < 8 || iy < 4) continue;
        const maxOut = Math.max(0, p.x - st.x, st.right - p.right, p.y - st.y, st.bottom - p.bottom);
        if (maxOut >= 0.5) {
          borderCrossings.push({ kind: "stamp-panel-border", x: st.x, y: st.y, pokePx: +maxOut.toFixed(1), panelW: p.w, panelH: p.h });
          break;
        }
      }
    }

    const subZoneHits = activeBoxes.filter((t) => t.bottom > FENCE).map((t) => ({ text: t.text, bottom: t.bottom, fence: FENCE }));
    const outOfBounds = OPEN_PAN
      ? activeBoxes
          .filter((t) => (t.effOp ?? 1) >= 0.45 && (t.x < 4 || t.right > W - 4 || t.y < 4 || t.bottom > H - 4))
          .map((t) => ({ kind: "pan-text-clip", text: t.text, x: t.x, y: t.y, right: t.right, bottom: t.bottom }))
      : boxes
          .filter((t) => t.x < 4 || t.right > W - 4 || t.y < 4 || t.bottom > H - 4)
          .map((t) => ({ text: t.text, x: t.x, y: t.y, right: t.right, bottom: t.bottom }));

    // 4B. Open-pan / custom-viewBox camera void check (catches panning into blank space outside world bounds!)
    if (OPEN_PAN && primarySvg) {
      const vbStr = String(primarySvg.getAttribute("viewBox") || "").trim();
      const vb = vbStr.split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 10 && vb[3] > 10) {
        const [vx, vy, vw, vh] = vb;
        if (vx < -4 || vy < -4) {
          outOfBounds.push({ kind: "camera-world-void", text: "viewBox panned past origin", x: +vx.toFixed(1), y: +vy.toFixed(1), right: +(vx + vw).toFixed(1), bottom: +(vy + vh).toFixed(1) });
        }
        const artEls = [...primarySvg.querySelectorAll("path, rect, circle, ellipse, polygon, polyline")].filter((el) => isVisible(el) && !isIgnoredLayer(el));
        let maxArtBot = -Infinity;
        let minArtTop = Infinity;
        for (const el of artEls) {
          const b = toBox(el);
          if (!b || b.w < 12 || b.h < 12) continue;
          if (b.bottom > maxArtBot) maxArtBot = b.bottom;
          if (b.y < minArtTop) minArtTop = b.y;
        }
        if (Number.isFinite(maxArtBot) && maxArtBot > 40 && maxArtBot < H * 0.91 && minArtTop < H * 0.25 && vh > 600) {
          outOfBounds.push({ kind: "camera-bottom-void", text: "world bottom cropped early (blank void below)", x: 0, y: +maxArtBot.toFixed(1), right: W, bottom: H });
        }
      }
    }

    return {
      viewport: "${vp.id}",
      textCount: boxes.length,
      activeTextCount,
      activeWordCount,
      ghostedTextCount: ghostedBoxes.length,
      ghostedRatio,
      collisions,
      textShapeCollisions,
      borderCrossings,
      subZoneHits,
      outOfBounds,
      renderedText: boxes.map((b) => b.fullText).join(" | "),
    };
  })()`;
}

export function countDomIssues(dom) {
  if (!dom) return 0;
  return (
    (dom.collisions?.length || 0) +
    (dom.textShapeCollisions?.length || 0) +
    (dom.borderCrossings?.length || 0) +
    (dom.subZoneHits?.length || 0) +
    (dom.outOfBounds?.length || 0)
  );
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/<\/script/gi, "<\\/script");
}

function buildQaHarnessHtml({
  fnName,
  sceneCode,
  durationSec,
  chunks,
  wordMap,
  beatStarts,
  assets = {},
  heroAssets = [],
  isFinalScene = false,
  endingArchetype = "systems_zoomout",
  autoUnDim = true,
}) {
  const validHeroes = Array.isArray(heroAssets) ? heroAssets.filter((h) => h && h.id && h.fnName && h.code) : [];
  const heroRegistryLiteral = `{${validHeroes.map((h) => `${JSON.stringify(h.id)}:${h.fnName}`).join(",")}}`;
  const heroCodeBlock = validHeroes.map((h) => h.code).join("\n\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><style>
body{margin:0;background:#0f172a;font-family:system-ui,-apple-system,sans-serif;}
#stageShell{position:relative;width:960px;height:540px;overflow:hidden;}
.sub{position:absolute;left:24px;right:24px;bottom:14px;display:flex;justify-content:center;pointer-events:none;}
.pill{background:rgba(12,16,26,0.92);color:#f8fafc;border:1px solid rgba(148,163,184,0.35);border-radius:2px;padding:6px 14px;font-size:14px;font-weight:600;text-align:center;}
.w{opacity:.56;margin:0 2px}.w.p{opacity:.9}.w.n{opacity:1;color:#fbbf24;text-decoration:underline}
</style></head><body>
<div id="stageShell"><div id="stageRoot" style="width:100%;height:100%;"></div><div class="sub" id="subBox"></div></div>
<svg id="nsSeed" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
<script>
(function(){
  const DUR = ${durationSec.toFixed(3)};
  const CHUNKS = ${safeJsonForScript(chunks)};
  const WMAP = ${safeJsonForScript(wordMap)};
  const BEAT_STARTS = ${safeJsonForScript(beatStarts || [0.16, durationSec * 0.35, durationSec * 0.68])};
  const ASSETS = ${safeJsonForScript(assets || {})};
  const IS_FINAL_SCENE = ${Boolean(isFinalScene)};
  const ENDING_ARCHETYPE = ${safeJsonForScript(String(endingArchetype || "systems_zoomout"))};
  const AUTO_UN_DIM = ${autoUnDim !== false};
  const SVG_NS = document.getElementById("nsSeed").namespaceURI;
  function escH(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  ${MOTION_KIT_BROWSER_SOURCE}
  ${heroCodeBlock}
  const HERO_REGISTRY = ${heroRegistryLiteral};
  const api = createImpulseApi(SVG_NS, ASSETS, null, HERO_REGISTRY);
  ${sceneCode}
  const shell = document.getElementById("stageShell");
  const root = document.getElementById("stageRoot");
  const subBox = document.getElementById("subBox");
  let ctrl = { update(){} }, err = null;
  try { ctrl = ${fnName}(root, api); } catch (e) { err = String(e.message || e); }
  function getSub(t) {
    for (let i = 0; i < CHUNKS.length; i++) {
      const ch = CHUNKS[i];
      if (t >= ch.s && t <= ch.dispEnd) {
        let a = 0; for (let wi = 0; wi < ch.words.length; wi++) if (t >= ch.words[wi][1]) a = wi;
        return { words: ch.words, a };
      }
    }
    return null;
  }
  window.__qaStep = function(frac, vpId) {
    const vp = IMP_VIEWPORTS[vpId] || IMP_VIEWPORTS.desktop;
    shell.style.width = vp.w + "px";
    shell.style.height = vp.h + "px";
    const localT = DUR * frac;
    const S = makeImpulseTimingState(api, {
      localT, dur: DUR, clock: 1.0 + localT, wordMap: WMAP, beatStarts: BEAT_STARTS, viewport: vp.id,
      isFinalScene: IS_FINAL_SCENE, endingArchetype: ENDING_ARCHETYPE, autoUnDim: AUTO_UN_DIM,
    });
    const tUp0 = performance.now();
    try { ctrl.update(S); } catch (e) { err = String(e.message || e); }
    const frameMs = Number((performance.now() - tUp0).toFixed(3));
    const sub = getSub(localT);
    if (!sub) subBox.style.opacity = "0";
    else {
      subBox.innerHTML = '<div class="pill">' + sub.words.map((w,i)=>'<span class="w'+(i===sub.a?' n':i<sub.a?' p':'')+'">'+escH(w[0])+'</span>').join(' ') + '</div>';
      subBox.style.opacity = "1";
    }
    const r = root.getBoundingClientRect();
    const svgNodes = [...root.querySelectorAll("svg *")].filter((el) => !(el.closest && el.closest('[data-imp-vfx="1"]'))).length;
    const htmlVisualNodes = root.querySelectorAll(".imp-html *").length;
    const canvases = root.querySelectorAll("canvas").length;
    const imgs = [...root.querySelectorAll("img")];
    const brokenImages = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;
    const loadedImages = imgs.length - brokenImages;
    const visualScore = svgNodes + htmlVisualNodes * 4 + canvases * 45 + loadedImages * 45;
    return { err, frameMs, svgNodes, htmlVisualNodes, canvases, brokenImages, visualScore, clip: { x: r.x, y: r.y, width: r.width, height: r.height } };
  };
  window.__qaCheckPause = function(t) { const s = getSub(t); return s ? s.words.map(x=>x[0]).join(" ") : null; };
})();
</script></body></html>`;
}

/**
 * Persistent Headless Chrome CDP pool (uses --remote-debugging-port=0, zero port collisions,
 * reuses 1 browser across all scenes & repair rounds using isolated tabs).
 */
export async function createChromeAuditPool() {
  const chromeBin = detectChromeBinary();
  if (!chromeBin) throw new Error("Chrome/Chromium binary not found; set IMPULSE_CHROME_BIN");
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-qa-pool-"));

  const chrome = spawn(
    chromeBin,
    [
      "--headless=new", "--disable-gpu", "--mute-audio", ...getChromeSandboxArgs(), "--disable-dev-shm-usage",
      "--remote-debugging-port=0", `--user-data-dir=${tmpDir}`,
      "--window-size=1080,1120", "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );

  const browserWsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error("Chrome CDP startup timeout: " + stderr.slice(-260))), 12000);
    chrome.stderr.on("data", (d) => {
      stderr += d.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    chrome.on("error", (err) => { clearTimeout(timer); reject(err); });
    chrome.on("exit", (code) => { clearTimeout(timer); reject(new Error(`Chrome exited early (${code}): ${stderr.slice(-260)}`)); });
  });

  const ws = new WebSocket(browserWsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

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

  async function withTab(url, fn) {
    const { targetId } = await sendBrowser("Target.createTarget", { url });
    const { sessionId } = await sendBrowser("Target.attachToTarget", { targetId, flatten: true });
    const exceptions = [];
    const sendTab = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, sessionId, method, params }));
      });
    sessionListeners.set(sessionId, (m) => {
      if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params);
    });
    try {
      await sendTab("Page.enable");
      await sendTab("Runtime.enable");
      await sendTab("Emulation.setDeviceMetricsOverride", {
        width: 1080, height: 1120, deviceScaleFactor: 1, mobile: false,
      });
      await new Promise((r) => setTimeout(r, 260));
      return await fn({ send: sendTab, exceptions });
    } finally {
      sessionListeners.delete(sessionId);
      await sendBrowser("Target.closeTarget", { targetId }).catch(() => {});
    }
  }

  async function auditScene({
    fnName,
    sceneCode,
    durationSec,
    chunks,
    wordMap,
    beatStarts,
    layoutId = "chambers",
    mustShowExact = [],
    assets = {},
    heroAssets = [],
    intakeBudget = "balanced",
    isFinalScene = false,
    endingArchetype = "systems_zoomout",
    autoUnDim = true,
    qaDir,
    tag,
  }) {
    const htmlPath = path.join(qaDir, `${tag}.html`);
    await fs.writeFile(
      htmlPath,
      buildQaHarnessHtml({ fnName, sceneCode, durationSec, chunks, wordMap, beatStarts, assets, heroAssets, isFinalScene, endingArchetype, autoUnDim }),
      "utf8"
    );
    return auditHarnessFile({ htmlPath, chunks, durationSec, beatStarts, layoutId, mustShowExact, intakeBudget, isFinalScene, autoUnDim, qaDir, tag });
  }

  async function auditHarnessFile({
    htmlPath,
    chunks = [],
    durationSec = 0,
    beatStarts = [],
    layoutId = "chambers",
    mustShowExact = [],
    intakeBudget = "balanced",
    isFinalScene = false,
    autoUnDim = true,
    qaDir,
    tag,
  }) {
    const lay = IMPULSE_LAYOUTS[layoutId] || IMPULSE_LAYOUTS.chambers;
    const openCanvas = Boolean(lay.openCanvas);
    const spatialPan = layoutId === "spatial-atlas";
    const normalizedIntakeBudget = normalizeIntakeBudget(intakeBudget);
    const intakeCap = INTAKE_BUDGETS[normalizedIntakeBudget];
    return withTab(pathToFileURL(htmlPath).href, async ({ send, exceptions }) => {
      // Wait for any real <img> assets to decode cleanly
      await send("Runtime.evaluate", {
        expression: `Promise.all([...document.querySelectorAll("#stageRoot img")].map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 1800); })))`,
        awaitPromise: true,
        returnByValue: true,
      }).catch(() => {});

      let pauseChecks = 0, pauseLeaks = 0;
      for (let i = 0; i < chunks.length - 1; i++) {
        if (chunks[i + 1].s - chunks[i].e >= 0.28) {
          pauseChecks++;
          const mid = Number(((chunks[i].e + chunks[i + 1].s) / 2).toFixed(3));
          const r = await send("Runtime.evaluate", { expression: `window.__qaCheckPause(${mid})`, returnByValue: true });
          if (r.result.value !== null) pauseLeaks++;
        }
      }

      const renderedTexts = [];
      let err = null;
      let minNodes = 9999;
      let minVisualScore = 9999;
      let maxBrokenImages = 0;
      let maxActiveWords = 0;
      let maxActiveLabels = 0;
      let finalFrameGhosted = false;
      let finalFrameGhostedRatio = 0;
      const activeWordSamples = [];
      const frameMsSamples = [];

      // 1. Desktop 16:9 across ALL 6 timestamps (captures + full hybrid DOM probe)
      const deskDomExpr = buildDomProbeExpression("desktop", { openCanvas, spatialPan });
      const fracs = [0.12, 0.30, 0.50, 0.70, 0.86, 0.96];
      const deskImgs = [];
      let domDesktop = {
        viewport: "desktop", textCount: 0, activeTextCount: 0, activeWordCount: 0,
        collisions: [], textShapeCollisions: [],
        borderCrossings: [], subZoneHits: [], outOfBounds: [], renderedText: "",
      };

      for (let fi = 0; fi < fracs.length; fi++) {
        const frac = fracs[fi];
        const ev = await send("Runtime.evaluate", {
          expression: `(async () => {
            window.scrollTo(0, 0);
            const info = window.__qaStep(${frac}, "desktop");
            const imgs = [...document.querySelectorAll("#stageRoot img")];
            if (imgs.some((im) => !im.complete)) {
              await Promise.all(imgs.map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 1800); })));
              info.brokenImages = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;
            }
            return info;
          })()`,
          awaitPromise: true,
          returnByValue: true,
        });
        const info = ev.result.value;
        if (info.err) err = info.err;
        // Measure steady-state 60fps render latency (skip cold frame 0 one-time JIT & <defs> allocation)
        if (fi > 0 && typeof info.frameMs === "number" && Number.isFinite(info.frameMs)) frameMsSamples.push(info.frameMs);
        minNodes = Math.min(minNodes, info.svgNodes);
        minVisualScore = Math.min(minVisualScore, info.visualScore ?? info.svgNodes);
        maxBrokenImages = Math.max(maxBrokenImages, info.brokenImages || 0);
        await new Promise((r) => setTimeout(r, 40));

        const dr = await send("Runtime.evaluate", { expression: deskDomExpr, returnByValue: true });
        const d = dr.result.value;
        if (d.renderedText) renderedTexts.push(d.renderedText);
        const aw = Number(d.activeWordCount) || 0;
        const al = Number(d.activeTextCount) || 0;
        const isFinalUnDimFrame = Boolean(isFinalScene && autoUnDim !== false && frac >= 0.85);
        if (!isFinalUnDimFrame) {
          activeWordSamples.push(aw);
          if (aw > maxActiveWords) maxActiveWords = aw;
          if (al > maxActiveLabels) maxActiveLabels = al;
        }
        if (frac === 0.96 && isFinalScene && autoUnDim !== false) {
          finalFrameGhostedRatio = Number(d.ghostedRatio) || 0;
          if ((d.textCount || 0) >= 4 && finalFrameGhostedRatio >= 0.45) {
            finalFrameGhosted = true;
          }
        }
        if (countDomIssues(d) >= countDomIssues(domDesktop)) domDesktop = d;

        const cap = await send("Page.captureScreenshot", {
          format: "jpeg", quality: 90, fromSurface: true,
          clip: { x: info.clip.x, y: info.clip.y, width: info.clip.width, height: info.clip.height, scale: 1 },
        });
        const imgPath = path.join(qaDir, `${tag}_desk_p${Math.round(frac * 100)}.jpg`);
        await fs.writeFile(imgPath, Buffer.from(cap.data, "base64"));
        deskImgs.push(imgPath);
      }

      // 2. Tablet 4:3 across Beat 1 & Beat 2 (0.50, 0.88)
      const tabDomExpr = buildDomProbeExpression("tablet", { openCanvas, spatialPan });
      let domTablet = {
        viewport: "tablet", textCount: 0, activeTextCount: 0, activeWordCount: 0,
        collisions: [], textShapeCollisions: [],
        borderCrossings: [], subZoneHits: [], outOfBounds: [], renderedText: "",
      };
      for (const frac of [0.50, 0.88]) {
        const tv = await send("Runtime.evaluate", {
          expression: `(async () => {
            window.scrollTo(0, 0);
            const info = window.__qaStep(${frac}, "tablet");
            const imgs = [...document.querySelectorAll("#stageRoot img")];
            if (imgs.some((im) => !im.complete)) {
              await Promise.all(imgs.map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 1500); })));
            }
            return info;
          })()`,
          awaitPromise: true,
          returnByValue: true,
        });
        if (tv.result.value?.err) err = tv.result.value.err;
        await new Promise((r) => setTimeout(r, 35));
        const tr = await send("Runtime.evaluate", { expression: tabDomExpr, returnByValue: true });
        const d = tr.result.value;
        if (countDomIssues(d) >= countDomIssues(domTablet)) domTablet = d;
      }

      // 3. Mobile 9:16 across 3 beats (0.30, 0.65, 0.88) + 540x960 hero capture
      const mobDomExpr = buildDomProbeExpression("mobile", { openCanvas, spatialPan });
      let domMobile = {
        viewport: "mobile", textCount: 0, activeTextCount: 0, activeWordCount: 0,
        collisions: [], textShapeCollisions: [],
        borderCrossings: [], subZoneHits: [], outOfBounds: [], renderedText: "",
      };
      let mobileHeroImg = path.join(qaDir, `${tag}_mobile_p88.jpg`);
      for (const frac of [0.30, 0.65, 0.88]) {
        const mv = await send("Runtime.evaluate", {
          expression: `(async () => {
            window.scrollTo(0, 0);
            const info = window.__qaStep(${frac}, "mobile");
            const imgs = [...document.querySelectorAll("#stageRoot img")];
            if (imgs.some((im) => !im.complete)) {
              await Promise.all(imgs.map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 1500); })));
            }
            return info;
          })()`,
          awaitPromise: true,
          returnByValue: true,
        });
        const mobInfo = mv.result.value;
        if (mobInfo.err) err = mobInfo.err;
        await new Promise((r) => setTimeout(r, 40));
        const mr = await send("Runtime.evaluate", { expression: mobDomExpr, returnByValue: true });
        const d = mr.result.value;
        const aw = Number(d.activeWordCount) || 0;
        const al = Number(d.activeTextCount) || 0;
        const isFinalUnDimMobFrame = Boolean(isFinalScene && autoUnDim !== false && frac >= 0.85);
        if (!isFinalUnDimMobFrame) {
          activeWordSamples.push(aw);
          if (aw > maxActiveWords) maxActiveWords = aw;
          if (al > maxActiveLabels) maxActiveLabels = al;
        }
        if (countDomIssues(d) >= countDomIssues(domMobile)) domMobile = d;
        if (frac === 0.88) {
          const mobCap = await send("Page.captureScreenshot", {
            format: "jpeg", quality: 90, fromSurface: true,
            clip: { x: mobInfo.clip.x, y: mobInfo.clip.y, width: mobInfo.clip.width, height: mobInfo.clip.height, scale: 1 },
          });
          await fs.writeFile(mobileHeroImg, Buffer.from(mobCap.data, "base64"));
        }
      }

      const earlyPct = computeFrameMotionPct(deskImgs[0], deskImgs[1]).changedAreaPct;
      const midPct = Math.max(
        computeFrameMotionPct(deskImgs[1], deskImgs[2]).changedAreaPct,
        computeFrameMotionPct(deskImgs[2], deskImgs[3]).changedAreaPct,
        computeFrameMotionPct(deskImgs[1], deskImgs[3]).changedAreaPct
      );
      const latePct = Math.max(
        computeFrameMotionPct(deskImgs[3], deskImgs[4]).changedAreaPct,
        computeFrameMotionPct(deskImgs[4], deskImgs[5]).changedAreaPct,
        computeFrameMotionPct(deskImgs[3], deskImgs[5]).changedAreaPct
      );

      let missingFacts = checkMustShowCoverage(mustShowExact, renderedTexts);
      // If a fact landed briefly mid-beat between the 6 standard probe fracs (e.g. Beat 0 second half),
      // do a lightweight DOM-only check at each beat midpoint (zero screenshots, <10ms) before flagging it missing.
      if (missingFacts.length > 0 && durationSec > 0 && Array.isArray(beatStarts) && beatStarts.length > 0) {
        for (let bi = 0; bi < beatStarts.length && missingFacts.length > 0; bi++) {
          const b0 = Number(beatStarts[bi]) || 0;
          const b1 = bi + 1 < beatStarts.length ? Number(beatStarts[bi + 1]) || durationSec : durationSec;
          const span = Math.max(0.05, b1 - b0);
          const midSec = b0 + span * 0.55;
          const midFrac = Math.max(0.05, Math.min(0.95, midSec / durationSec));
          await send("Runtime.evaluate", { expression: `window.__qaStep(${midFrac.toFixed(4)}, "desktop")`, returnByValue: true });
          const dr = await send("Runtime.evaluate", { expression: deskDomExpr, returnByValue: true });
          if (dr.result?.value?.renderedText) renderedTexts.push(dr.result.value.renderedText);
          missingFacts = checkMustShowCoverage(mustShowExact, renderedTexts);
        }
      }
      const avgActiveWords = activeWordSamples.length
        ? Number((activeWordSamples.reduce((a, b) => a + b, 0) / activeWordSamples.length).toFixed(1))
        : 0;
      const avgFrameMs = frameMsSamples.length
        ? Number((frameMsSamples.reduce((a, b) => a + b, 0) / frameMsSamples.length).toFixed(2))
        : 0;
      const maxFrameMs = frameMsSamples.length
        ? Number(Math.max(...frameMsSamples).toFixed(2))
        : 0;
      const cognitiveOverload = intakeCap
        ? Boolean(maxActiveWords > intakeCap.maxActiveWords || maxActiveLabels > intakeCap.maxActiveLabels)
        : false;

      return {
        err, exceptions, svgNodes: minNodes, visualScore: minVisualScore, brokenImages: maxBrokenImages,
        domDesktop, domTablet, domMobile, missingFacts,
        maxActiveWords, maxActiveLabels, avgActiveWords, cognitiveOverload, intakeBudget: normalizedIntakeBudget,
        finalFrameGhosted, finalFrameGhostedRatio,
        avgFrameMs, maxFrameMs,
        deskImgs, threeColImgs: [deskImgs[1], deskImgs[3], deskImgs[5]],
        heroImg: deskImgs[4], mobileHeroImg,
        pacing: { earlyPct, midPct, latePct },
        pauseChecks, pauseLeaks,
      };
    });
  }

  async function close() {
    try { ws.close(); } catch {}
    const p = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM");
    await Promise.race([p, new Promise((r) => setTimeout(r, 1500))]);
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  async function auditHeroAsset({ heroId, fnName, code, backdrop = "#f5edd9", outPath = null }) {
    const htmlPath = path.join(tmpDir, `hero_preview_${String(heroId || "asset").replace(/[^a-z0-9_]+/gi, "_")}_${Date.now()}.html`);
    const previewHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><style>
body{margin:0;background:${String(backdrop || "#f5edd9")};overflow:hidden;}
#root{width:960px;height:540px;}
</style></head><body>
<div id="root"></div>
<svg id="nsSeed" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
<script>
(function(){
  const SVG_NS = document.getElementById("nsSeed").namespaceURI;
  ${MOTION_KIT_BROWSER_SOURCE}
  ${code}
  const HERO_REGISTRY = { ${JSON.stringify(heroId)}: ${fnName} };
  const api = createImpulseApi(SVG_NS, {}, null, HERO_REGISTRY);
  const svg = api.el("svg", { viewBox: "0 0 960 540", width: "960", height: "540", style: "display:block;width:960px;height:540px;background:${String(backdrop || "#f5edd9")}" });
  document.getElementById("root").appendChild(svg);
  let err = null;
  let layerNames = [];
  let bounds = { w: 960, h: 540 };
  try {
    const h = api.hero(${JSON.stringify(heroId)}, { prefix: "hp_" });
    svg.appendChild(h.root);
    layerNames = Object.keys(h.layers || {});
    bounds = h.bounds || bounds;
  } catch (e) {
    err = String(e && e.message ? e.message : e);
  }
  const svgNodes = svg.querySelectorAll("*").length;
  window.__heroReport = { err, svgNodes, layerNames, bounds };
})();
</script></body></html>`;
    await fs.writeFile(htmlPath, previewHtml, "utf8");
    try {
      return await withTab(pathToFileURL(htmlPath).href, async ({ send, exceptions }) => {
        await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 540, deviceScaleFactor: 1, mobile: false });
        await new Promise((r) => setTimeout(r, 120));
        const ev = await send("Runtime.evaluate", { expression: "window.__heroReport", returnByValue: true });
        const rep = ev?.result?.value || { err: "Hero preview failed to evaluate", svgNodes: 0, layerNames: [], bounds: { w: 960, h: 540 } };
        if (!rep.err && exceptions && exceptions.length > 0) rep.err = exceptions[0];
        if (outPath) {
          await fs.mkdir(path.dirname(outPath), { recursive: true });
          const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 960, height: 540, scale: 1 } });
          await fs.writeFile(outPath, Buffer.from(shot.data, "base64"));
        }
        return rep;
      });
    } finally {
      await fs.rm(htmlPath, { force: true }).catch(() => {});
    }
  }

  return { auditScene, auditHeroAsset, auditHarnessFile, close };
}

export async function auditSceneDualViewport(opts) {
  if (opts.pool) return opts.pool.auditScene(opts);
  const pool = await createChromeAuditPool();
  try {
    return await pool.auditScene(opts);
  } finally {
    await pool.close();
  }
}
