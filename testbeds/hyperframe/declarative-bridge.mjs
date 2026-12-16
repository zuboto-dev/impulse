/**
 * testbeds/hyperframe/declarative-bridge.mjs — Impulse v1.2 HyperFrames Interop & Declarative Prototype (Apache-2.0)
 *
 * Pure zero-dependency ESM module proving three HyperFrames-inspired capabilities while
 * preserving Impulse's core invariants (0 runtime npm deps, 100% CSP-safe, clean-room Apache-2.0):
 *
 *   A. `applyDeclarativeTimings(root, t, durationSec)` + `< 2 KB` `DECLARATIVE_TIMING_RUNTIME_SOURCE`:
 *      Deterministic 60fps continuous evaluator for `data-start`, `data-duration`,
 *      `data-enter` (`fade|rise|scale|wipe`), and `data-exit` (`fade|dim`) across both
 *      `.imp-html` DOM nodes and inline `<svg>` elements — 100% base-transform-safe, zero GSAP.
 *
 *   B. `renderParameterizedComposition(templateHtml, vars, { strict: true })`:
 *      Strict `{{var}}` / `{{nested.path}}` HTML-escaped template compiler (`--strict-variables`
 *      fail-fast semantics) enabling 100+ data-driven variants from 1 verified scene with 0 LLM calls.
 *
 *   C. `exportHyperframeComposition(buildDir, outHtmlPath)`:
 *      Wraps any existing Impulse build directory (`manifest.json` + `scenes.cache.json` + local
 *      `assets/`) into a portable single-file HTML composition with semantic `data-start` /
 *      `data-duration` `<section>` timeline nodes and `window.__impulseSeek(t)` interop.
 */
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { IMPULSE_VIEWPORTS, MOTION_KIT_BROWSER_SOURCE } from "../../src/motion-kit.mjs";
import { getThemeSpec } from "../../src/themes.mjs";

const CROSSFADE_SEC = 0.22;
const FORBIDDEN_PATH_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutCubic(u) {
  const c = clamp(u, 0, 1);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function easeInOutQuad(u) {
  const c = clamp(u, 0, 1);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJson(obj) {
  return JSON.stringify(obj).replace(/<\/script/gi, "<\\/script");
}

function isRemoteUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

function parseAttrNum(raw, fallback) {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Compact, zero-dependency, CSP-safe browser runtime (< 2 KB UTF-8) exposing
 * `applyDeclarativeTimings(root, t, durationSec)` with zero GSAP and 100%
 * base-transform preservation on both HTML and SVG elements.
 */
export const DECLARATIVE_TIMING_RUNTIME_SOURCE = `function applyDeclarativeTimings(r,t,d){const o=+t||0,M=Math,X=M.max,C=(v,a=0,b=1)=>v<a?a:v>b?b:v,A=(e,k)=>e.getAttribute(k),W=(e,k,v)=>e.setAttribute(k,v),G=(e,k)=>A(e,"data-"+k),E=(e,k,f)=>(G(e,k)||f).toLowerCase(),N=(e,k,f)=>{const v=G(e,k);return v!=null&&v!==""&&isFinite(+v)?+v:f},F=(v,n=2)=>v.toFixed(n),T="transform",O="opacity",Q="[data-start],[data-duration],[data-enter],[data-exit]",els=r?.querySelectorAll?[...(r.matches?.(Q)?[r]:[]),...r.querySelectorAll(Q)]:[];let v=0,en=0,ac=0,ex=0;for(const e of els){const a=N(e,"start",0),u=X(.001,N(e,"duration",(+d>0?+d:a+1)-a)),b=a+u,i=E(e,"enter","fade"),x=E(e,"exit","none"),iD=X(.05,N(e,"enter-dur",M.min(.45,u*.35))),xD=X(.05,N(e,"exit-dur",M.min(.35,u*.25))),uE=C((o-a)/iD),eE=1-(1-uE)**3,xS=X(a+iD*.5,b-xD),uX=x==="fade"||x==="dim"?C((o-xS)/X(.001,b-xS)):0,eX=uX<.5?2*uX*uX:1-(-2*uX+2)**2/2,S=e.style,svg=!!(e.ownerSVGElement||!S||e.tagName==="svg");if(!e.__ib){const tx=((svg?A(e,T):S[T])||"").trim(),bo=((svg?A(e,O):S[O])||"").trim();e.__ib={tx:tx==="none"?"":tx,op:bo&&isFinite(+bo)?C(+bo):1,cp:S?(S.clipPath||"").trim():""}}const B=e.__ib;let p=o<=a?0:i==="wipe"?C(uE*3):eE;if(x==="fade")p*=1-eX;else if(x==="dim")p*=1-(1-C(N(e,"dim-opacity",.24)))*eX;p=C(p*B.op);let dT="";if(i==="rise"){const y=(1-eE)*N(e,"rise-px",18);if(M.abs(y)>.05)dT=(svg?"translate(0,":"translate3d(0,")+F(y)+(svg?")":"px,0)")}else if(i==="scale"){const k=C(N(e,"scale-from",.88),.1,2),sc=k+(1-k)*eE;if(M.abs(1-sc)>.0008)dT="scale("+F(sc,4)+")"}if(i==="wipe"&&S)S.clipPath=eE<.999?"inset(0 "+F((1-eE)*100)+"% 0 0)":B.cp;const nT=B.tx&&dT?B.tx+" "+dT:dT||B.tx,pS=F(p,3);if(svg){nT?W(e,T,nT):e.removeAttribute(T);W(e,O,pS)}else{S[T]=nT;S[O]=pS}const z=o<=a?"before":uE<1?"entering":x==="fade"&&uX>=1?"exited":x==="dim"&&uX>=1?"dimmed":uX>0?"exiting":"active";W(e,"data-imp-state",z);if(p>.02)v++;z==="entering"?en++:z==="active"?ac++:z==="exited"&&ex++}return{count:els.length,visibleCount:v,enteringCount:en,activeCount:ac,exitedCount:ex,t:o}}`;

export const DECLARATIVE_TIMING_RUNTIME_BYTES = Buffer.byteLength(
  DECLARATIVE_TIMING_RUNTIME_SOURCE,
  "utf8"
);

/**
 * A. Zero-Dep Declarative HTML+SVG Timing Runtime.
 * Evaluates `data-start`, `data-duration`, `data-enter` (`fade|rise|scale|wipe`), and
 * `data-exit` (`fade|dim`) continuously and deterministically at timestamp `t`.
 * Safe for both browser DOM and Node-side mock DOM elements.
 */
export function applyDeclarativeTimings(root, t, durationSec) {
  if (!root || typeof root.querySelectorAll !== "function") {
    return {
      count: 0,
      visibleCount: 0,
      enteringCount: 0,
      activeCount: 0,
      exitedCount: 0,
      t: Number(t) || 0,
    };
  }
  const now = Number(t) || 0;
  const selector = "[data-start],[data-duration],[data-enter],[data-exit]";
  const nodes = [];
  if (typeof root.matches === "function" && root.matches(selector)) {
    nodes.push(root);
  }
  for (const el of root.querySelectorAll(selector)) {
    nodes.push(el);
  }

  let visibleCount = 0;
  let enteringCount = 0;
  let activeCount = 0;
  let exitedCount = 0;

  for (const el of nodes) {
    const start = parseAttrNum(el.getAttribute("data-start"), 0);
    const totalDur = Number(durationSec) > 0 ? Number(durationSec) : Math.max(1, start + 1);
    const dur = Math.max(0.001, parseAttrNum(el.getAttribute("data-duration"), totalDur - start));
    const end = start + dur;

    const enterMode = (el.getAttribute("data-enter") || "fade").toLowerCase();
    const exitMode = (el.getAttribute("data-exit") || "none").toLowerCase();
    const enterDur = Math.max(
      0.05,
      parseAttrNum(el.getAttribute("data-enter-dur"), Math.min(0.45, dur * 0.35))
    );
    const exitDur = Math.max(
      0.05,
      parseAttrNum(el.getAttribute("data-exit-dur"), Math.min(0.35, dur * 0.25))
    );
    const dimOp = clamp(parseAttrNum(el.getAttribute("data-dim-opacity"), 0.24), 0, 1);
    const risePx = parseAttrNum(el.getAttribute("data-rise-px"), 18);
    const scaleFrom = clamp(parseAttrNum(el.getAttribute("data-scale-from"), 0.88), 0.1, 2);

    const uEnter = clamp((now - start) / enterDur, 0, 1);
    const eEnter = easeOutCubic(uEnter);
    const hasExit = exitMode === "fade" || exitMode === "dim";
    const exitStart = Math.max(start + enterDur * 0.5, end - exitDur);
    const uExit = hasExit
      ? clamp((now - exitStart) / Math.max(0.001, end - exitStart), 0, 1)
      : 0;
    const eExit = easeInOutQuad(uExit);

    const isSvg = Boolean(
      el.ownerSVGElement ||
        (el.tagName && String(el.tagName).toLowerCase() === "svg") ||
        !el.style
    );

    if (!el.hasAttribute("data-imp-base-tx")) {
      const origTx = isSvg
        ? (el.getAttribute("transform") || "").trim()
        : (el.style.transform || "").trim();
      el.setAttribute("data-imp-base-tx", origTx === "none" ? "" : origTx);
    }
    if (!el.hasAttribute("data-imp-base-op")) {
      const origOp = isSvg
        ? (el.getAttribute("opacity") || "").trim()
        : (el.style.opacity || "").trim();
      el.setAttribute("data-imp-base-op", origOp && Number.isFinite(Number(origOp)) ? origOp : "1");
    }
    if (el.style && !el.hasAttribute("data-imp-base-clip")) {
      el.setAttribute("data-imp-base-clip", (el.style.clipPath || "").trim());
    }

    const baseTx = (el.getAttribute("data-imp-base-tx") || "").trim();
    const rawBaseOp = el.getAttribute("data-imp-base-op");
    const baseOp = clamp(rawBaseOp !== null && rawBaseOp !== "" && Number.isFinite(Number(rawBaseOp)) ? Number(rawBaseOp) : 1, 0, 1);

    let op = now <= start ? 0 : enterMode === "wipe" ? clamp(uEnter * 3, 0, 1) : eEnter;
    if (exitMode === "fade") op *= 1 - eExit;
    else if (exitMode === "dim") op *= 1 - (1 - dimOp) * eExit;
    op = clamp(op * baseOp, 0, 1);

    let deltaTx = "";
    if (enterMode === "rise") {
      const dy = (1 - eEnter) * risePx;
      if (Math.abs(dy) > 0.05) {
        deltaTx = isSvg
          ? `translate(0,${dy.toFixed(2)})`
          : `translate3d(0,${dy.toFixed(2)}px,0)`;
      }
    } else if (enterMode === "scale") {
      const sc = scaleFrom + (1 - scaleFrom) * eEnter;
      if (Math.abs(1 - sc) > 0.0008) {
        deltaTx = `scale(${sc.toFixed(4)})`;
      }
    }

    if (enterMode === "wipe" && el.style) {
      el.style.clipPath =
        eEnter < 0.999
          ? `inset(0 ${((1 - eEnter) * 100).toFixed(2)}% 0 0)`
          : el.getAttribute("data-imp-base-clip") || "";
    }

    const nextTx = baseTx && deltaTx ? `${baseTx} ${deltaTx}` : deltaTx || baseTx;
    if (isSvg) {
      if (nextTx) el.setAttribute("transform", nextTx);
      else el.removeAttribute("transform");
      el.setAttribute("opacity", op.toFixed(3));
    } else {
      el.style.transform = nextTx;
      el.style.opacity = op.toFixed(3);
    }

    const state =
      now <= start
        ? "before"
        : uEnter < 1
          ? "entering"
          : exitMode === "fade" && uExit >= 1
            ? "exited"
            : exitMode === "dim" && uExit >= 1
              ? "dimmed"
              : uExit > 0
                ? "exiting"
                : "active";
    el.setAttribute("data-imp-state", state);

    if (op > 0.02) visibleCount++;
    if (state === "entering") enteringCount++;
    else if (state === "active") activeCount++;
    else if (state === "exited") exitedCount++;
  }

  return {
    count: nodes.length,
    visibleCount,
    enteringCount,
    activeCount,
    exitedCount,
    t: now,
  };
}

/**
 * Resolves a flat or dot-separated variable path safely without prototype traversal.
 */
function resolveTemplateVar(vars, rawKey) {
  if (!vars || typeof vars !== "object") return undefined;
  const key = String(rawKey || "").trim();
  if (!key) return undefined;
  if (Object.prototype.hasOwnProperty.call(vars, key) && !FORBIDDEN_PATH_KEYS.has(key)) {
    return vars[key];
  }
  const parts = key.split(".");
  let cur = vars;
  for (const part of parts) {
    if (!part || FORBIDDEN_PATH_KEYS.has(part)) return undefined;
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    if (!Object.prototype.hasOwnProperty.call(cur, part)) return undefined;
    cur = cur[part];
  }
  return cur;
}

const TEMPLATE_TOKEN_RE = /\{\{\s*([a-zA-Z_$][a-zA-Z0-9_$.-]*)\s*\}\}/g;
const EMPTY_TEMPLATE_TOKEN_RE = /\{\{\s*\}\}/;

/**
 * Extracts sorted unique `{{var}}` identifiers from a template string.
 */
export function extractTemplateVariables(templateHtml) {
  const found = new Set();
  const src = String(templateHtml ?? "");
  let m;
  TEMPLATE_TOKEN_RE.lastIndex = 0;
  while ((m = TEMPLATE_TOKEN_RE.exec(src)) !== null) {
    found.add(m[1]);
  }
  return [...found].sort();
}

/**
 * B. Parameterized Data-Template Compiler (`--strict-variables` semantics).
 *
 * Replaces `{{var}}` and `{{nested.path}}` placeholders with HTML-escaped values.
 * When `strict: true` (default), fails fast on any missing/null/undefined variable
 * (collecting every missing key into one deterministic error) so broken data feeds
 * never silently render blank cards or literal `{{var}}` tokens.
 */
export function renderParameterizedComposition(
  templateHtml,
  vars = {},
  { strict = true, rawKeys = [] } = {}
) {
  const src = String(templateHtml ?? "");
  if (strict && EMPTY_TEMPLATE_TOKEN_RE.test(src)) {
    const err = new Error("Malformed empty template token '{{}}' in composition template.");
    err.code = "ERR_MALFORMED_TEMPLATE_TOKEN";
    throw err;
  }

  const rawSet = new Set(Array.isArray(rawKeys) ? rawKeys : []);
  const missing = new Set();

  const rendered = src.replace(TEMPLATE_TOKEN_RE, (_match, key) => {
    const val = resolveTemplateVar(vars, key);
    if (val === undefined || val === null) {
      missing.add(key);
      return "";
    }
    const strVal = typeof val === "object" ? JSON.stringify(val) : String(val);
    return rawSet.has(key) ? strVal : escapeHtml(strVal);
  });

  if (strict && missing.size > 0) {
    const list = [...missing].sort();
    const err = new Error(
      `Missing required template variable(s) under --strict-variables: ${list.join(", ")}`
    );
    err.code = "ERR_MISSING_TEMPLATE_VARS";
    err.missingVars = list;
    throw err;
  }

  return rendered;
}

/**
 * Convenience batch renderer: compiles `N` data variants from one verified template
 * with zero LLM calls and collects validation errors cleanly.
 */
export function batchRenderCompositions(templateHtml, variants = [], options = {}) {
  const outputs = [];
  for (let i = 0; i < variants.length; i++) {
    outputs.push(renderParameterizedComposition(templateHtml, variants[i], options));
  }
  return outputs;
}

/**
 * Inlines local build assets as data URIs (skipping remote URLs) so the exported
 * single-file Hyperframe composition has 0 external dependencies and 0 http(s) URLs.
 */
async function inlineBuildAssetsAsDataUris(buildDir, { manifest = null, cache = null } = {}) {
  const inlined = {};
  const assetsDir = path.join(buildDir, "assets");
  const filesByStem = new Map();

  if (fsSync.existsSync(assetsDir) && fsSync.statSync(assetsDir).isDirectory()) {
    const entries = await fs.readdir(assetsDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile() || ent.name.startsWith(".")) continue;
      const ext = path.extname(ent.name).toLowerCase();
      const mime = MIME_BY_EXT[ext];
      if (!mime) continue;
      const full = path.join(assetsDir, ent.name);
      const stat = fsSync.statSync(full);
      if (stat.size > 5 * 1024 * 1024) continue;
      const b64 = (await fs.readFile(full)).toString("base64");
      const dataUri = `data:${mime};base64,${b64}`;
      const stem = path.basename(ent.name, ext);
      filesByStem.set(stem, dataUri);
      inlined[stem] = dataUri;
      inlined[ent.name] = dataUri;
      inlined[`./assets/${ent.name}`] = dataUri;
      inlined[`assets/${ent.name}`] = dataUri;
    }
  }

  const maps = [manifest?.assets, cache?.assets, cache?.blueprint?.assets].filter(
    (m) => m && typeof m === "object"
  );
  for (const m of maps) {
    for (const [k, raw] of Object.entries(m)) {
      if (inlined[k]) continue;
      const v = String(raw || "").trim();
      if (!v || isRemoteUrl(v)) continue;
      if (/^data:/i.test(v)) {
        inlined[k] = v;
        continue;
      }
      const safeStem = k.replace(/[^a-z0-9_-]/gi, "_");
      if (filesByStem.has(safeStem)) {
        inlined[k] = filesByStem.get(safeStem);
      }
    }
  }

  return inlined;
}

function loadImpulseBuildTimeline({ buildDir, manifest, cache }) {
  const finalScenes = Array.isArray(cache?.finalScenes) ? cache.finalScenes : [];
  if (finalScenes.length === 0) {
    throw new Error(`No finalScenes found in ${path.join(buildDir, "scenes.cache.json")}`);
  }
  const scenesAudio = Array.isArray(cache?.scenesAudio) ? cache.scenesAudio : [];

  let cursor = 0;
  const timelineScenes = [];
  const mergedChunks = [];
  const wordMaps = [];
  const sceneCodes = [];
  const fnNames = [];

  for (let i = 0; i < finalScenes.length; i++) {
    const sc = finalScenes[i];
    const aud = scenesAudio[i] || {};
    const dur = Math.max(0.1, Number(sc.durationSec || aud.durationSec || 5));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + dur).toFixed(3));
    const beatStarts =
      Array.isArray(sc.beatStarts) && sc.beatStarts.length >= 2
        ? sc.beatStarts
        : Array.isArray(aud.beatStarts) && aud.beatStarts.length >= 2
          ? aud.beatStarts
          : [0.15, Number((dur * 0.35).toFixed(3)), Number((dur * 0.68).toFixed(3))];

    const bpScene = Array.isArray(cache?.blueprint?.scenes) ? cache.blueprint.scenes[i] : null;
    timelineScenes.push({
      id: sc.id || `s${i + 1}`,
      layout: sc.layout || "chambers",
      fnName: sc.fnName,
      shortLabel: sc.shortLabel || `Scene ${i + 1}`,
      stampCallout: sc.stampCallout || bpScene?.stampCallout || "",
      beatStarts,
      s: start,
      e: end,
      durationSec: dur,
    });

    const rawChunks = Array.isArray(aud.chunks)
      ? aud.chunks
      : Array.isArray(sc.chunks)
        ? sc.chunks
        : [];
    for (const ch of rawChunks) {
      mergedChunks.push({
        scIdx: i,
        s: Number(((Number(ch.s) || 0) + start).toFixed(3)),
        e: Number(((Number(ch.e) || 0) + start).toFixed(3)),
        dispEnd: Number(((Number(ch.dispEnd ?? ch.e) || 0) + start).toFixed(3)),
        words: (ch.words || []).map(([w, ws, we]) => [
          String(w ?? ""),
          Number(((Number(ws) || 0) + start).toFixed(3)),
          Number(((Number(we) || 0) + start).toFixed(3)),
        ]),
      });
    }

    wordMaps.push(sc.wordMap || aud.wordMap || {});
    sceneCodes.push(String(sc.code || ""));
    fnNames.push(String(sc.fnName || ""));
    cursor += dur;
  }

  const totalDurationSec =
    cursor > 0 ? Number(cursor.toFixed(3)) : Number(manifest?.durationSec || 0);
  const blueprint = cache?.blueprint || {};
  const themeId = manifest?.themeId || blueprint?.chosenThemeId || "architectural_cutaway";
  const themeSpec = getThemeSpec(themeId);
  const vibe = manifest?.vibe || blueprint?.vibe || "editorial";
  const toneLock = manifest?.toneLock || themeSpec.toneLock || {};

  return {
    id: manifest?.id || path.basename(buildDir),
    title: manifest?.title || blueprint?.title || "Impulse Composition",
    vibe,
    themeId: themeSpec.id,
    themeBackdrop: themeSpec.backdrop || "#f5edd9",
    captionTheme: toneLock.captionTheme || "precision",
    themeAccent: toneLock.accentPrimary || "#0f766e",
    themeAlert: toneLock.alertColor || "#fb5a6a",
    themeWin: toneLock.winColor || "#2dd4bf",
    totalDurationSec,
    timelineScenes,
    mergedChunks,
    wordMaps,
    sceneCodes,
    fnNames,
  };
}

/**
 * C. HyperFrames-Compatible Seek Bridge Exporter.
 *
 * Wraps an existing Impulse build directory (`manifest.json` + `scenes.cache.json`)
 * into a portable, 100% CSP-safe single-file HTML composition with:
 *   - Semantic `<section class="hf-scene" data-start="..." data-duration="...">` timeline markers
 *   - Nested `<div class="hf-beat" data-start="..." data-duration="...">` beat markers
 *   - Deterministic `window.__impulseSeek(t, opts)` + `window.__hyperframeSeek(t, opts)` bridge
 *   - Multi-ratio `window.__impulseSetViewport("desktop" | "tablet" | "mobile")` reflow support
 *   - Zero external URLs (`http://` / `https://` count === 0)
 */
export async function exportHyperframeComposition(
  buildDir,
  outHtmlPath,
  { defaultViewport = "desktop", includeSubtitles = true } = {}
) {
  const absBuildDir = path.resolve(buildDir);
  const manifestPath = path.join(absBuildDir, "manifest.json");
  const cachePath = path.join(absBuildDir, "scenes.cache.json");

  const manifest = fsSync.existsSync(manifestPath)
    ? JSON.parse(await fs.readFile(manifestPath, "utf8"))
    : {};
  const cache = JSON.parse(await fs.readFile(cachePath, "utf8"));
  const tl = loadImpulseBuildTimeline({ buildDir: absBuildDir, manifest, cache });
  const assets = await inlineBuildAssetsAsDataUris(absBuildDir, { manifest, cache });

  const vp = IMPULSE_VIEWPORTS[defaultViewport] || IMPULSE_VIEWPORTS.desktop;
  const isKinetic = tl.vibe === "punchy" || tl.vibe === "doomscroll";
  const capTheme = tl.captionTheme || "precision";
  const capAccent =
    capTheme === "arcade_hud" ? "#2dd4bf" : capTheme === "sketch_doodle" ? "#fde047" : "#facc15";
  const capBorder =
    capTheme === "arcade_hud"
      ? "#38bdf8"
      : capTheme === "pop_zine"
        ? "#141413"
        : capTheme === "sketch_doodle"
          ? "#1e293b"
          : "rgba(250, 248, 245, 0.28)";

  const sectionsHtml = tl.timelineScenes
    .map((sc, idx) => {
      const beats = Array.isArray(sc.beatStarts) ? sc.beatStarts : [0];
      const beatsHtml = beats
        .map((bStart, bIdx) => {
          const absStart = sc.s + (Number(bStart) || 0);
          const nextLocal =
            bIdx + 1 < beats.length ? Number(beats[bIdx + 1]) || sc.durationSec : sc.durationSec;
          const bDur = Math.max(0.1, nextLocal - (Number(bStart) || 0));
          return `      <div class="hf-beat" data-beat-idx="${bIdx}" data-start="${absStart.toFixed(3)}" data-duration="${bDur.toFixed(3)}"></div>`;
        })
        .join("\n");
      return `    <section class="hf-scene" data-scene-idx="${idx}" data-scene-id="${escapeHtml(sc.id)}" data-layout="${escapeHtml(sc.layout)}" data-start="${sc.s.toFixed(3)}" data-duration="${sc.durationSec.toFixed(3)}" data-label="${escapeHtml(sc.shortLabel)}">\n${beatsHtml}\n    </section>`;
    })
    .join("\n");

  const payload = {
    id: tl.id,
    title: tl.title,
    defaultViewport: vp.id,
    viewports: {
      desktop: { id: "desktop", w: IMPULSE_VIEWPORTS.desktop.w, h: IMPULSE_VIEWPORTS.desktop.h },
      tablet: { id: "tablet", w: IMPULSE_VIEWPORTS.tablet.w, h: IMPULSE_VIEWPORTS.tablet.h },
      mobile: { id: "mobile", w: IMPULSE_VIEWPORTS.mobile.w, h: IMPULSE_VIEWPORTS.mobile.h },
    },
    vibe: tl.vibe,
    themeId: tl.themeId,
    captionTheme: capTheme,
    themeAccent: tl.themeAccent,
    themeAlert: tl.themeAlert,
    themeWin: tl.themeWin,
    includeSubtitles: Boolean(includeSubtitles),
    crossfadeSec: CROSSFADE_SEC,
    totalDurationSec: tl.totalDurationSec,
    scenes: tl.timelineScenes,
    chunks: tl.mergedChunks,
    wordMaps: tl.wordMaps,
    assets,
  };

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(tl.title)} — Impulse Hyperframe Bridge</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: ${tl.themeBackdrop};
    font-size: 16px;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  #hfComposition {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${tl.themeBackdrop};
  }
  #stageShell {
    position: relative;
    width: ${vp.w}px;
    height: ${vp.h}px;
    overflow: hidden;
    background: ${tl.themeBackdrop};
  }
  #stageRoot {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
  #chromeOverlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 10;
  }
  .imp-prog-track {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 4px;
    z-index: 6;
    background: rgba(15, 23, 42, 0.35);
    pointer-events: none;
  }
  .imp-prog-bar {
    height: 100%;
    width: 0%;
    background: ${tl.themeAlert};
  }
  .imp-sub {
    position: absolute;
    left: 4%;
    right: 4%;
    bottom: 10px;
    z-index: 5;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .imp-pill {
    background: rgba(12, 16, 26, 0.92);
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.35);
    border-radius: 2px;
    padding: 6px 13px;
    font-size: 0.87rem;
    font-weight: 600;
    line-height: 1.32;
    letter-spacing: 0.005em;
    text-align: center;
  }
  .imp-kcap {
    background: rgba(9, 13, 24, 0.92);
    color: #f8fafc;
    border: 1.5px solid var(--imp-cap-border, rgba(251, 191, 36, 0.45));
    border-radius: 2px;
    padding: 6px 14px;
    font-size: 0.94rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    text-align: center;
    line-height: 1.28;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  }
  .imp-w { opacity: 0.66; margin: 0 2px; display: inline-block; }
  .imp-w.past { opacity: 0.92; }
  .imp-w.now { opacity: 1; color: var(--imp-cap-hi, #fbbf24); font-weight: 700; }
  .imp-kcap .imp-w.now.pwr { color: var(--imp-cap-hi, #fbbf24); transform: scale(1.03); }
  .imp-kcap .imp-w.now.alert { color: #fb7185; transform: scale(1.03); }
  .imp-kcap .imp-w.now.win { color: #2dd4bf; transform: scale(1.03); }
  #hfTimeline {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
  }
</style>
</head>
<body>
<main id="hfComposition" data-composition-id="${escapeHtml(tl.id)}" data-duration="${tl.totalDurationSec.toFixed(3)}" data-fps="30" data-viewport="${vp.id}">
  <div id="stageShell" data-imp-vibe="${escapeHtml(tl.vibe)}" style="--imp-cap-border:${capBorder};--imp-cap-hi:${capAccent};--imp-accent:${tl.themeAccent};--imp-alert:${tl.themeAlert};--imp-win:${tl.themeWin};">
    <div id="stageRoot"></div>
    <div id="chromeOverlay">
      ${isKinetic ? '<div class="imp-prog-track"><div id="impProg" class="imp-prog-bar"></div></div>' : ""}
      <div id="impSub" class="imp-sub"></div>
    </div>
  </div>
  <div id="hfTimeline" aria-label="Hyperframe Scene Composition Timeline">
${sectionsHtml}
  </div>
</main>
<svg id="impNsSeed" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"></svg>
<script>
(function () {
  const DATA = ${safeJson(payload)};
  const SVG_NS = document.getElementById("impNsSeed").namespaceURI;
  const IS_KINETIC = DATA.vibe === "punchy" || DATA.vibe === "doomscroll";
  function escHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function classifyPowerWord(w) {
    const t = String(w || "").replace(/[^a-zA-Z0-9%.\\u00d7x$\\u00b5\\u00b0-]/g, "").toLowerCase();
    if (!t) return "";
    if (/^(waste|wasted|idle|cooked|dead|stalled|gone|trapped|burn|burns|burning|lost|broken|stuck|nothing|zero|never|stop|wait|panic|bankrupt|forfeit|unravel|clash|missed|useless|random|noise|scrambles|catch)$/.test(t)) return " alert";
    if (/^(free|fixed|fast|faster|win|solved|trick|share|shared|locked|clean|saved|gains|boost|stretch|playable|protected|precision|combo|match|unlocked|freed|cancels|grows|step|steer)$/.test(t)) return " win";
    if (/\\d|%|\\u00d7|\\$|gb|kb|mb|ms|fps|nm|\\u00b5m|um|bp|kbp|kda|mm|ph|atp|rna|mrna|dna|crispr|cas9|pam|ebitda|dso|dio|dpo|ocf|apr|roi|bpm|hz|khz|midi|sts|ply/.test(t)) return " pwr";
    return "";
  }
  ${DECLARATIVE_TIMING_RUNTIME_SOURCE}
  ${MOTION_KIT_BROWSER_SOURCE}
  const api = createImpulseApi(SVG_NS, DATA.assets || {});
  ${tl.sceneCodes.join("\n\n").replace(/<\/script/gi, "<\\/script")}
  const MOUNTERS = [${tl.fnNames.join(", ")}];

  const compEl = document.getElementById("hfComposition");
  const shellEl = document.getElementById("stageShell");
  const stageRoot = document.getElementById("stageRoot");
  const progEl = document.getElementById("impProg");
  const subEl = document.getElementById("impSub");
  const sectionEls = [...document.querySelectorAll("#hfTimeline > section.hf-scene")];

  let curViewport = DATA.defaultViewport || "desktop";
  let curSceneIdx = -1;
  let curCtrl = { update() {} };
  let curT = 0;

  function applyViewportGeometry(vpId) {
    const next = DATA.viewports[vpId] || DATA.viewports.desktop;
    curViewport = next.id;
    shellEl.style.width = next.w + "px";
    shellEl.style.height = next.h + "px";
    compEl.setAttribute("data-viewport", next.id);
    return next;
  }

  function syncTimelineSections(tSec, activeIdx) {
    for (let i = 0; i < sectionEls.length; i++) {
      const sec = sectionEls[i];
      const isAct = i === activeIdx;
      sec.setAttribute("data-active", isAct ? "true" : "false");
      const beats = sec.querySelectorAll(".hf-beat");
      for (const b of beats) {
        const bs = Number(b.getAttribute("data-start")) || 0;
        const bd = Number(b.getAttribute("data-duration")) || 0.1;
        b.setAttribute("data-active", isAct && tSec >= bs && tSec < bs + bd ? "true" : "false");
      }
    }
  }

  function impulseSeek(tSec, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    if (options.viewport && DATA.viewports[options.viewport] && options.viewport !== curViewport) {
      applyViewportGeometry(options.viewport);
    }
    const c = api.clamp(Number(tSec) || 0, 0, DATA.totalDurationSec);
    curT = c;
    let idx = 0;
    for (let i = 0; i < DATA.scenes.length; i++) {
      if (c >= DATA.scenes[i].s) idx = i;
    }

    let err = null;
    if (curSceneIdx !== idx) {
      curSceneIdx = idx;
      stageRoot.innerHTML = "";
      try {
        curCtrl = MOUNTERS[idx](stageRoot, api) || { update() {} };
      } catch (e) {
        err = String((e && e.message) || e);
        curCtrl = { update() {} };
      }
    }

    const sc = DATA.scenes[idx];
    const dur = Math.max(0.1, sc.e - sc.s);
    const localT = api.clamp(c - sc.s, 0, dur);
    const S = makeImpulseTimingState(api, {
      localT,
      dur,
      clock: c + 1.0,
      wordMap: DATA.wordMaps[idx] || {},
      beatStarts: sc.beatStarts,
      viewport: curViewport,
      t: localT,
      playing: false,
    });

    try {
      curCtrl.update(S);
    } catch (e) {
      err = String((e && e.message) || e);
    }

    const declStats = applyDeclarativeTimings(stageRoot, localT, dur);
    syncTimelineSections(c, idx);

    const fadeDur = DATA.crossfadeSec || 0.22;
    const fadeIn = idx === 0 ? 1 : api.clamp(localT / fadeDur, 0, 1);
    const fadeOut = idx === DATA.scenes.length - 1 ? 1 : api.clamp((dur - localT) / fadeDur, 0, 1);
    stageRoot.style.opacity = Math.min(fadeIn, fadeOut).toFixed(3);

    if (progEl) {
      const pct = api.clamp((c / Math.max(0.1, DATA.totalDurationSec)) * 100, 0, 100);
      progEl.style.width = pct.toFixed(2) + "%";
      progEl.style.backgroundColor =
        idx === DATA.scenes.length - 1
          ? (DATA.themeWin || "#2dd4bf")
          : idx === 0
            ? (DATA.themeAlert || "#fb5a6a")
            : (DATA.themeAccent || "#f59e0b");
    }

    if (subEl && DATA.includeSubtitles) {
      let sub = null;
      for (let i = 0; i < DATA.chunks.length; i++) {
        const ch = DATA.chunks[i];
        if (c >= ch.s && c <= ch.dispEnd) {
          let act = 0;
          for (let wi = 0; wi < ch.words.length; wi++) if (c >= ch.words[wi][1]) act = wi;
          sub = { words: ch.words, active: act };
          break;
        }
      }
      if (!sub) {
        subEl.style.opacity = "0";
        subEl.innerHTML = "";
      } else {
        if (IS_KINETIC) {
          const cls = "imp-kcap ct-" + (DATA.captionTheme || "precision");
          subEl.innerHTML = '<div class="' + cls + '">' + sub.words.map((w, i) => {
            const isNow = i === sub.active;
            const pwr = isNow ? classifyPowerWord(w[0]) : "";
            return '<span class="imp-w' + (isNow ? " now" + pwr : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>";
          }).join(" ") + "</div>";
        } else {
          subEl.innerHTML = '<div class="imp-pill">' + sub.words.map((w, i) =>
            '<span class="imp-w' + (i === sub.active ? " now" : i < sub.active ? " past" : "") + '">' + escHtml(w[0]) + "</span>"
          ).join(" ") + "</div>";
        }
        subEl.style.opacity = "1";
      }
    }

    return {
      t: Number(c.toFixed(3)),
      localT: Number(localT.toFixed(3)),
      durationSec: DATA.totalDurationSec,
      sceneIndex: idx,
      sceneId: sc.id,
      layout: sc.layout,
      shortLabel: sc.shortLabel,
      sectionStart: sc.s,
      sectionDuration: dur,
      viewport: curViewport,
      svgNodes: stageRoot.querySelectorAll("svg *").length,
      htmlNodes: stageRoot.querySelectorAll(".imp-html *").length,
      canvases: stageRoot.querySelectorAll("canvas").length,
      declarativeCount: declStats.count,
      err,
    };
  }

  window.__impulseSeek = impulseSeek;
  window.__hyperframeSeek = impulseSeek;
  window.__impulseSetViewport = function (vpId) {
    applyViewportGeometry(vpId);
    return impulseSeek(curT);
  };
  window.__impulseDuration = DATA.totalDurationSec;
  window.__impulseApplyDeclarativeTimings = applyDeclarativeTimings;
  window.__impulseCompositionMeta = {
    id: DATA.id,
    title: DATA.title,
    durationSec: DATA.totalDurationSec,
    themeId: DATA.themeId,
    vibe: DATA.vibe,
    viewports: DATA.viewports,
    scenes: DATA.scenes.map((s) => ({
      id: s.id,
      layout: s.layout,
      shortLabel: s.shortLabel,
      start: s.s,
      duration: s.durationSec,
    })),
  };

  applyViewportGeometry(curViewport);
  impulseSeek(0);
})();
</script>
</body>
</html>
`;

  const externalUrls = html.match(/https?:\/\//gi) || [];
  if (externalUrls.length > 0) {
    throw new Error(
      `CSP-safety violation in exportHyperframeComposition: found ${externalUrls.length} external URL(s).`
    );
  }

  const absOutPath = path.resolve(outHtmlPath);
  await fs.mkdir(path.dirname(absOutPath), { recursive: true });
  await fs.writeFile(absOutPath, html, "utf8");

  return {
    outHtmlPath: absOutPath,
    bytes: Buffer.byteLength(html, "utf8"),
    durationSec: tl.totalDurationSec,
    sceneCount: tl.timelineScenes.length,
    beatCount: tl.timelineScenes.reduce((acc, s) => acc + (s.beatStarts?.length || 0), 0),
    externalUrlCount: externalUrls.length,
    cspSafe: externalUrls.length === 0,
  };
}
