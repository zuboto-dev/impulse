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
        const item = { kind: "svg", blockId: 0, text: txt.slice(0, 36), fullText: txt, effOp, ...b };
        boxes.push(item);
        svgBoxes.push(item);
      }
    }

    // B. Collect visible HTML text boxes inside .imp-html (hybrid formats)
    const htmlLayer = stageRoot.querySelector(".imp-html");
    if (htmlLayer && isVisible(htmlLayer)) {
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

    // 2. SVG Text vs small foreground SVG shapes (dots, checkmarks, markers, icons — skip atmospheric/fx/ground layers & <35% background opacity)
    const primarySvg = svgs[0] || null;
    const shapes = primarySvg ? [...primarySvg.querySelectorAll("circle, ellipse, polygon, path, polyline")].map((el) => {
      if (!isVisible(el)) return null;
      if (el.closest && el.closest('[data-imp-vfx="1"], .imp-fx-back, .imp-fx-front, .imp-backdrop, .imp-bg, .imp-ground')) return null;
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

    const textShapeCollisions = [];
    for (const t of svgBoxes) {
      if (OPEN_PAN && (t.right <= 2 || t.x >= W - 2 || t.bottom <= 2 || t.y >= H - 2)) continue;
      for (const s of shapes) {
        const enclosesText = s.x <= t.x + 1.5 && s.right >= t.right - 1.5 && s.y <= t.y + 1.5 && s.bottom >= t.bottom - 1.5;
        if (enclosesText) continue;
        const ix = Math.max(0, Math.min(t.right, s.right) - Math.max(t.x, s.x));
        const iy = Math.max(0, Math.min(t.bottom, s.bottom) - Math.max(t.y, s.y));
        if (ix > 1.5 && iy > 3.0) {
          textShapeCollisions.push({ text: t.text, shape: s.tag, ix: +ix.toFixed(1), iy: +iy.toFixed(1), x: s.x, y: s.y });
          break;
        }
      }
    }

    // 3. SVG Text or small stamp crossing a stroked container <rect> border (skip atmospheric/fx/ground layers & <35% background opacity)
    const strokedRects = primarySvg ? [...primarySvg.querySelectorAll("rect")].map((el) => {
      if (!isVisible(el)) return null;
      if (el.closest && el.closest('[data-imp-vfx="1"], .imp-fx-back, .imp-fx-front, .imp-backdrop, .imp-bg, .imp-ground')) return null;
      if (effectiveOpacity(el) < 0.35) return null;
      const cs = getComputedStyle(el);
      const sw = parseFloat(cs.strokeWidth || "0");
      if (!cs.stroke || cs.stroke === "none" || sw <= 0) return null;
      const b = toBox(el);
      if (!b) return null;
      if (b.w < 12 || b.h < 12 || (b.w > W - 40 && b.h > H - 40)) return null;
      return b;
    }).filter(Boolean) : [];

    const borderCrossings = [];
    for (const t of svgBoxes) {
      if (OPEN_PAN && (t.right <= 2 || t.x >= W - 2 || t.bottom <= 2 || t.y >= H - 2)) continue;
      for (const r of strokedRects) {
        const ix = Math.max(0, Math.min(t.right, r.right) - Math.max(t.x, r.x));
        const iy = Math.max(0, Math.min(t.bottom, r.bottom) - Math.max(t.y, r.y));
        if (ix < 3 || iy < 3) continue;
        const maxOut = Math.max(0, r.x - t.x, t.right - r.right, r.y - t.y, t.bottom - r.bottom);
        if (maxOut >= 2.5 && ix >= 4 && iy >= 4) {
          borderCrossings.push({ kind: "text-rect-border", text: t.text, pokePx: +maxOut.toFixed(1), rectW: r.w, rectH: r.h });
          break;
        }
      }
    }
    const largePanels = strokedRects.filter((r) => r.w >= 180 && r.h >= 100);
    const smallStamps = strokedRects.filter((r) => r.w < 180 && r.h >= 18 && r.h <= 46);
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
      ? activeBoxes.filter((t) => t.y < 4 || t.bottom > H - 4)
          .map((t) => ({ text: t.text, x: t.x, y: t.y, right: t.right, bottom: t.bottom }))
      : boxes.filter((t) => t.x < 4 || t.right > W - 4 || t.y < 4 || t.bottom > H - 4)
          .map((t) => ({ text: t.text, x: t.x, y: t.y, right: t.right, bottom: t.bottom }));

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
  isFinalScene = false,
  endingArchetype = "systems_zoomout",
  autoUnDim = true,
}) {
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
  const api = createImpulseApi(SVG_NS, ASSETS);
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
      buildQaHarnessHtml({ fnName, sceneCode, durationSec, chunks, wordMap, beatStarts, assets, isFinalScene, endingArchetype, autoUnDim }),
      "utf8"
    );
    return auditHarnessFile({ htmlPath, chunks, layoutId, mustShowExact, intakeBudget, isFinalScene, autoUnDim, qaDir, tag });
  }

  async function auditHarnessFile({
    htmlPath,
    chunks = [],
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

      const missingFacts = checkMustShowCoverage(mustShowExact, renderedTexts);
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

  return { auditScene, auditHarnessFile, close };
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
