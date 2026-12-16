/**
 * impulse/src/motion-kit.mjs — Impulse Zero-Dependency 60fps Multi-Format Hybrid Runtime (Apache-2.0)
 *
 * 11 Native Multi-Ratio Formats (Desktop 16:9 · Tablet 4:3 · Mobile 9:16 — zero horizontal mobile cropping!):
 *   Structured SVG Slots (3):
 *     1. `chambers`         — 3 equal semantic chambers
 *     2. `hero-chart`       — 1 wide Hero Chart/Diagram + 2 Callout Metric Cards
 *     3. `before-after`     — 2 Comparison Panels + 1 Delta Verdict Bar
 *   Multi-Format Hybrid & Non-Boxed Families (8):
 *     4. `editorial-poster` — Executive Status & Bottleneck (full-bleed HTML editorial typography + hairline KPIs)
 *     5. `media-spotlight`  — Practical Product/UI/Hardware Tour (real captured <img> + SVG mask spotlight + cursor)
 *     6. `incident-diff`    — Incident Postmortem & Code/Trace Audit (latency waterfall + HTML syntax-highlighted diff)
 *     7. `sankey-flow`      — Financial / Unit Economics (proportional SVG ribbons rotating 90° natively on 9:16)
 *     8. `spatial-atlas`    — Zoomable 2D Landscape / Decision Atlas (1600x900 plane + virtual camera + corner mini-map)
 *     9. `canvas-sim`       — Deterministic 60fps Canvas2D Simulation + synchronized SVG curve (1:1 hero on 9:16)
 *    10. `clause-redline`   — Policy / Legal / Domain Primer (editorial paper sheet + highlighter sweeps + IF/THEN tree)
 *    11. `depth-cutaway`    — Unboxed Exploded Architecture Cutaway (2.5D isometric slabs -> tall vertical stack on 9:16)
 *   Plus opt-in experimental `open-world` (2D cameraFollow).
 */

import { SYMBOLS_BROWSER_SOURCE } from "./symbols.mjs";

export const IMPULSE_VIEWPORTS = {
  desktop: { id: "desktop", label: "Desktop 16:9", w: 960, h: 540, subFenceY: 462 },
  tablet:  { id: "tablet",  label: "Tablet 4:3",   w: 768, h: 576, subFenceY: 514 },
  mobile:  { id: "mobile",  label: "Mobile 9:16",  w: 540, h: 960, subFenceY: 874 },
};

export const IMPULSE_LAYOUTS = {
  chambers: {
    id: "chambers",
    name: "3-Zone Chambers",
    modality: "svg",
    bestFor: "Pipelines, layered architectures, security sandboxes, step-by-step causal flows",
    slotBounds: [
      { name: "Zone 0 (Input / Setup)", w: 252, h: 216, hw: 126, hh: 108 },
      { name: "Zone 1 (Engine / Mechanism)", w: 252, h: 216, hw: 126, hh: 108 },
      { name: "Zone 2 (Output / Payoff)", w: 252, h: 216, hw: 126, hh: 108 },
    ],
    desktop: {
      title: { x: 480, y: 54 }, footer: { x: 480, y: 422 },
      slots: [{ cx: 172, cy: 254, scale: 1.0 }, { cx: 480, cy: 254, scale: 1.0 }, { cx: 788, cy: 254, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 42 }, footer: { x: 384, y: 498 },
      slots: [{ cx: 204, cy: 174, scale: 0.88 }, { cx: 564, cy: 174, scale: 0.88 }, { cx: 384, cy: 386, scale: 0.88 }],
    },
    mobile: {
      title: { x: 270, y: 56 }, footer: { x: 270, y: 856 },
      slots: [{ cx: 270, cy: 202, scale: 1.02 }, { cx: 270, cy: 462, scale: 1.02 }, { cx: 270, cy: 722, scale: 1.02 }],
    },
  },

  "hero-chart": {
    id: "hero-chart",
    name: "Hero Chart + Callouts",
    modality: "svg",
    bestFor: "Curves, latency/cost distributions, benchmarks, scaling laws",
    slotBounds: [
      { name: "Slot 0 (Hero Chart / Primary Plot)", w: 480, h: 280, hw: 240, hh: 140 },
      { name: "Slot 1 (Top Metric / Insight Card)", w: 300, h: 126, hw: 150, hh: 63 },
      { name: "Slot 2 (Bottom Payoff / Verdict Card)", w: 300, h: 126, hw: 150, hh: 63 },
    ],
    desktop: {
      title: { x: 480, y: 52 }, footer: { x: 480, y: 428 },
      slots: [{ cx: 300, cy: 250, scale: 1.0 }, { cx: 746, cy: 176, scale: 1.0 }, { cx: 746, cy: 324, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 40 }, footer: { x: 384, y: 500 },
      slots: [{ cx: 384, cy: 204, scale: 0.96 }, { cx: 214, cy: 420, scale: 0.92 }, { cx: 554, cy: 420, scale: 0.92 }],
    },
    mobile: {
      title: { x: 270, y: 64 }, footer: { x: 270, y: 846 },
      slots: [{ cx: 270, cy: 268, scale: 0.98 }, { cx: 270, cy: 524, scale: 1.16 }, { cx: 270, cy: 716, scale: 1.16 }],
    },
  },

  "before-after": {
    id: "before-after",
    name: "Before vs. After Split",
    modality: "svg",
    bestFor: "A/B tests, debugging fixes, naive vs. engineered comparisons, trade-off decisions",
    slotBounds: [
      { name: "Slot 0 (Before / Baseline Panel)", w: 360, h: 240, hw: 180, hh: 120 },
      { name: "Slot 1 (After / Upgraded Panel)", w: 360, h: 240, hw: 180, hh: 120 },
      { name: "Slot 2 (Delta / Bottom Verdict Bar)", w: 440, h: 68, hw: 220, hh: 34 },
    ],
    desktop: {
      title: { x: 480, y: 50 }, footer: { x: 480, y: 444 },
      slots: [{ cx: 252, cy: 218, scale: 1.0 }, { cx: 708, cy: 218, scale: 1.0 }, { cx: 480, cy: 388, scale: 1.0 }],
    },
    tablet: {
      title: { x: 384, y: 44 }, footer: { x: 384, y: 492 },
      slots: [{ cx: 198, cy: 218, scale: 0.9 }, { cx: 570, cy: 218, scale: 0.9 }, { cx: 384, cy: 408, scale: 0.96 }],
    },
    mobile: {
      title: { x: 270, y: 58 }, footer: { x: 270, y: 848 },
      slots: [{ cx: 270, cy: 238, scale: 1.08 }, { cx: 270, cy: 552, scale: 1.08 }, { cx: 270, cy: 772, scale: 1.02 }],
    },
  },

  "editorial-poster": {
    id: "editorial-poster",
    name: "Executive Editorial Poster",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Executive status updates, project checks, release bottlenecks, punchy headline KPI verdicts (zero boxes!)",
    reflowNote: "Asymmetric 2-col magazine spread on 16:9/4:3 -> bold vertical poster with top hero stat on 9:16",
    slotBounds: [],
  },

  "media-spotlight": {
    id: "media-spotlight",
    name: "Practical Media Spotlight Tour",
    modality: "media-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Product/UI walkthroughs, hardware photos, PDF/artifact tours using real screenshots instead of fake mockups",
    reflowNote: "Full UI frame + 2x macro spotlight on 16:9/4:3 -> ROI focus zoom + docked bottom callout band on 9:16",
    slotBounds: [],
  },

  "incident-diff": {
    id: "incident-diff",
    name: "Incident Waterfall & Code Diff",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Postmortems, debugging root-cause chains, latency waterfalls, config/code/JSON trace audits",
    reflowNote: "Split waterfall + syntax-highlighted diff on 16:9 -> sliding pan-rail above wrapped code diff on 9:16",
    slotBounds: [],
  },

  "sankey-flow": {
    id: "sankey-flow",
    name: "Proportional Value-Flow Sankey",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Unit economics, pricing/margin breakdowns, budget flows, funnel conversions, token cost allocation",
    reflowNote: "Left-to-right proportional ribbons on 16:9/4:3 -> native 90-degree top-to-bottom vertical Sankey on 9:16",
    slotBounds: [],
  },

  "spatial-atlas": {
    id: "spatial-atlas",
    name: "Zoomable 2D Spatial Atlas",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Research landscapes, competitor/market quadrants, literature surveys, cluster comparisons + white-space focus",
    reflowNote: "Continuous 1600x900 2D camera flight with unzoomed corner mini-map adapted to each viewport aspect ratio",
    slotBounds: [],
  },

  "canvas-sim": {
    id: "canvas-sim",
    name: "Deterministic Canvas2D Simulation",
    modality: "canvas-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Algorithmic/memory/physics/queueing simulations, dense particle fields, synchronized metric curves",
    reflowNote: "60/35 simulation + live curve split on 16:9/4:3 -> 1:1 square simulation hero above live curve on 9:16",
    slotBounds: [],
  },

  "clause-redline": {
    id: "clause-redline",
    name: "Policy & Clause Redline",
    modality: "html-svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Legal, licensing, regulatory, compliance, and domain primers needing verbatim text + IF/THEN consequences",
    reflowNote: "Editorial clause sheet left + consequence tree right on 16:9 -> zoomed clause above cascading tree on 9:16",
    slotBounds: [],
  },

  "depth-cutaway": {
    id: "depth-cutaway",
    name: "Unboxed Exploded Depth Cutaway",
    modality: "svg",
    hybrid: true,
    nativeMultiRatio: true,
    bestFor: "Multi-layer technical stacks, hardware/OS/network strata, architectural explosions without card grids",
    reflowNote: "Exploded 2.5D isometric slabs + alternating leaders on 16:9 -> tall vertical orthographic cutaway on 9:16",
    slotBounds: [],
  },

  "open-world": {
    id: "open-world",
    name: "Open-World Continuous Stage (Opt-In)",
    modality: "svg",
    openCanvas: true,
    bestFor: "Opt-in continuous panoramic worlds with horizontal dolly panning (--mode open-world)",
    world: { w: 960, h: 540, safeYMin: 42, safeYMax: 454 },
    slotBounds: [],
    desktop: { title: { x: 480, y: 44 }, footer: { x: 480, y: 440 }, slots: [] },
    tablet: { title: { x: 384, y: 40 }, footer: { x: 384, y: 492 }, slots: [] },
    mobile: { title: { x: 270, y: 48 }, footer: { x: 270, y: 848 }, slots: [] },
  },
};

export const NATIVE_FORMAT_IDS = Object.keys(IMPULSE_LAYOUTS).filter((k) => k !== "open-world");

export const MOTION_KIT_BROWSER_SOURCE = `
const IMP_VIEWPORTS = ${JSON.stringify(IMPULSE_VIEWPORTS)};
const IMP_LAYOUTS = ${JSON.stringify(IMPULSE_LAYOUTS)};
${SYMBOLS_BROWSER_SOURCE}

function createImpulseSfx(vibe = "editorial", sfxProfile = null) {
  let ctx = null, enabled = true, noiseBuf = null;
  const energetic = vibe === "punchy" || vibe === "doomscroll";
  const prof = sfxProfile || (energetic ? "pop_zine" : "editorial");
  function getCtx() {
    if (!enabled || typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch { return null; } }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch {} }
    return ctx;
  }
  function tone(f0, f1, dur, gainVal, type = "sine", delay = 0) {
    const c = getCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, f1), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.01, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(now); osc.stop(now + dur + 0.015);
    } catch {}
  }
  function whoosh(dur = 0.16, gainVal = 0.036, loHz = 240, hiHz = 1750) {
    const c = getCtx();
    if (!c) return;
    try {
      if (!noiseBuf) {
        const len = Math.floor(c.sampleRate * 0.35);
        noiseBuf = c.createBuffer(1, len, c.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filt = c.createBiquadFilter();
      filt.type = "bandpass";
      filt.Q.setValueAtTime(1.8, now);
      filt.frequency.setValueAtTime(loHz, now);
      filt.frequency.exponentialRampToValueAtTime(hiHz, now + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filt); filt.connect(g); g.connect(c.destination);
      src.start(now); src.stop(now + dur + 0.02);
    } catch {}
  }
  function thump() {
    if (prof === "arcade_8bit") { tone(160, 52, 0.11, 0.038, "square"); return; }
    tone(128, 42, 0.14, 0.064, "sine"); tone(92, 38, 0.10, 0.030, "triangle");
  }
  function pop() {
    if (prof === "arcade_8bit") { tone(587.3, 880, 0.045, 0.024, "square"); return; }
    if (prof === "sketch_marker") { tone(360, 520, 0.045, 0.028, "sine"); return; }
    if (prof === "editorial_crisp" || prof === "editorial") { tone(520, 380, 0.04, 0.022, "triangle"); return; }
    tone(420, 860, 0.042, 0.036, "triangle");
  }
  function ding() {
    if (prof === "arcade_8bit") {
      tone(987.77, 987.77, 0.075, 0.024, "square", 0);
      tone(1318.5, 1318.5, 0.16, 0.024, "square", 0.065);
      return;
    }
    if (prof === "sketch_marker") {
      tone(659.25, 659.25, 0.14, 0.026, "sine", 0);
      tone(987.77, 987.77, 0.18, 0.022, "sine", 0.045);
      return;
    }
    tone(880, 880, 0.16, 0.030, "sine"); tone(1318.5, 1318.5, 0.20, 0.024, "sine", 0.035);
  }
  function tick() {
    if (prof === "arcade_8bit") { tone(1046, 523, 0.025, 0.018, "square"); return; }
    tone(1180, 620, 0.022, 0.018, "square");
  }
  function riser() {
    if (prof === "arcade_8bit") {
      tone(261.6, 523.25, 0.14, 0.020, "square", 0);
      tone(523.25, 1046.5, 0.16, 0.020, "square", 0.12);
      return;
    }
    whoosh(0.30, 0.032); tone(220, 560, 0.28, 0.020, "sine");
  }
  function markerSwish() { whoosh(0.14, 0.026, 620, 2100); }
  return {
    profile: prof,
    beat() {
      if (prof === "arcade_8bit") { tone(440, 660, 0.04, 0.020, "square"); }
      else if (prof === "sketch_marker") { pop(); }
      else if (prof === "pop_zine") { pop(); }
      else if (prof === "editorial_crisp") { tone(540, 360, 0.045, 0.022, "triangle"); }
      else if (energetic) { pop(); }
      else { tone(540, 340, 0.05, 0.026, "triangle"); }
    },
    scene(isPayoff = false) {
      if (prof === "arcade_8bit") {
        tone(330, 660, 0.09, 0.024, "square", 0);
        if (isPayoff) setTimeout(ding, 85);
      } else if (prof === "sketch_marker") {
        markerSwish();
        if (isPayoff) setTimeout(ding, 95);
      } else if (prof === "editorial_crisp") {
        whoosh(0.13, 0.022, 420, 1450);
        if (isPayoff) setTimeout(ding, 90);
      } else if (prof === "pop_zine" || energetic) {
        whoosh(0.15, 0.034); thump();
        if (isPayoff) setTimeout(ding, 95);
      } else {
        tone(392, 523.25, 0.11, 0.030, "sine");
      }
    },
    ping() { if (energetic || prof !== "editorial") ding(); else tone(784, 1046.5, 0.075, 0.024, "sine"); },
    thump, pop, whoosh, riser, ding, tick, markerSwish,
    setEnabled(v) { enabled = Boolean(v); },
    isEnabled() { return enabled; },
  };
}

function createImpulseApi(SVG_NS, assetsMap = {}) {
  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function invLerp(a, b, v) { return b === a ? 0 : clamp((v - a) / (b - a), 0, 1); }
  function easeOut(u) { const c = clamp(u, 0, 1); return 1 - Math.pow(1 - c, 3); }
  function easeInOut(u) { const c = clamp(u, 0, 1); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; }
  function easeOutBack(u, s = 1.26) { const c = clamp(u, 0, 1) - 1; return 1 + (s + 1) * c * c * c + s * c * c; }
  function spring(u, damping = 6.2, freq = 10.5) {
    const c = clamp(u, 0, 1);
    if (c <= 0) return 0;
    if (c >= 1) return 1;
    return 1 - Math.exp(-damping * c) * Math.cos(freq * c);
  }
  function pulse(clock, speed = 1.4, lo = 0.86, hi = 1.0) {
    const w = 0.5 + 0.5 * Math.sin((clock || 0) * speed * Math.PI);
    return lerp(lo, hi, w);
  }
  function stagger(u, idx, total, spread = 0.45) {
    const c = clamp(u, 0, 1);
    if (total <= 1) return easeOut(c);
    const delay = (idx / Math.max(1, total - 1)) * spread;
    const span = Math.max(0.18, 1 - spread);
    return easeOut(clamp((c - delay) / span, 0, 1));
  }
  function el(tag, attrs = {}, text = null) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (text !== null && text !== undefined) n.textContent = String(text);
    return n;
  }
  function h(tag, style = "", text = null) {
    const n = document.createElement(tag);
    if (style) n.style.cssText = style;
    if (text !== null && text !== undefined) n.textContent = String(text);
    return n;
  }
  function getVp(vpId) { return IMP_VIEWPORTS[vpId] || IMP_VIEWPORTS.desktop; }
  function getLayout(layoutId) { return IMP_LAYOUTS[layoutId] || IMP_LAYOUTS.chambers; }
  function assetUrl(key) { return (assetsMap && assetsMap[key]) || ""; }

  function fitText(textEl, maxWidth, minSize = 10) {
    if (!textEl || !maxWidth || typeof textEl.getComputedTextLength !== "function") return;
    try {
      let cur = parseFloat(textEl.getAttribute("font-size") || getComputedStyle(textEl).fontSize || "14");
      let len = textEl.getComputedTextLength();
      if (len > maxWidth && cur > minSize) {
        const next = Math.max(minSize, cur * (maxWidth / len) * 0.97);
        textEl.setAttribute("font-size", next.toFixed(1));
      }
    } catch (_) {}
  }

  /**
   * Four-Layer Hybrid Stage (Canvas + Real Media + Native HTML + Inline SVG)
   * Scales cleanly inside any responsive container while giving exact vp.w x vp.h logical coords.
   */
  function createStage(root, opts = {}) {
    root.style.position = "relative";
    root.style.overflow = "hidden";
    const vpEl = h("div", "position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:" + (opts.fill || "#faf8f5") + ";color:" + (opts.color || "#0f172a") + ";");
    vpEl.className = "imp-stage-vp";
    const canvasLayer = h("div", "position:absolute;inset:0;pointer-events:none;");
    canvasLayer.className = "imp-canvas-layer";
    const mediaLayer = h("div", "position:absolute;inset:0;pointer-events:none;overflow:hidden;");
    mediaLayer.className = "imp-media-layer";
    const htmlLayer = h("div", "position:absolute;inset:0;");
    htmlLayer.className = "imp-html";
    const svg = el("svg", { class: "imp-svg", viewBox: "0 0 960 540", style: "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;" });
    vpEl.append(canvasLayer, mediaLayer, htmlLayer, svg);
    root.appendChild(vpEl);

    function update(vpId) {
      const vp = getVp(vpId);
      const r = root.getBoundingClientRect();
      const scale = r.width > 10 ? r.width / vp.w : 1;
      vpEl.style.width = vp.w + "px";
      vpEl.style.height = vp.h + "px";
      vpEl.style.transform = "scale(" + scale.toFixed(4) + ")";
      if (!opts.customViewBox) svg.setAttribute("viewBox", "0 0 " + vp.w + " " + vp.h);
      return vp;
    }
    function safeRect(vpId) {
      const vp = getVp(vpId);
      const pad = vp.id === "mobile" ? 28 : vp.id === "tablet" ? 34 : 42;
      return { x: pad, y: 44, w: vp.w - pad * 2, h: vp.subFenceY - 54, subFenceY: vp.subFenceY, vp };
    }
    return { el: vpEl, canvasLayer, mediaLayer, htmlLayer, svg, update, safeRect };
  }

  function simCanvas(stageOrParent, { x, y, w, h: ch, bg = "#0f172a", border = "1px solid #1e293b", draw }) {
    const parent = stageOrParent.canvasLayer || stageOrParent;
    let cv = parent.__impCanvas;
    if (!cv) {
      cv = document.createElement("canvas");
      cv.className = "imp-canvas";
      parent.appendChild(cv);
      parent.__impCanvas = cv;
    }
    cv.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + ch + "px;background:" + bg + ";border:" + border + ";border-radius:2px;";
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    const rw = Math.max(1, Math.round(w * dpr)), rh = Math.max(1, Math.round(ch * dpr));
    if (cv.width !== rw || cv.height !== rh) { cv.width = rw; cv.height = rh; }
    const ctx = cv.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, ch);
    if (typeof draw === "function") draw(ctx, w, ch);
    ctx.restore();
    return cv;
  }

  function mountMedia(stage, assetKey, { width = 1120, height = 760 } = {}) {
    const world = h("div", "position:absolute;left:0;top:0;transform-origin:0 0;");
    const src = assetUrl(assetKey) || assetKey;
    const img = document.createElement("img");
    img.src = src;
    img.alt = String(assetKey || "media");
    img.style.cssText = "display:block;width:" + width + "px;height:" + height + "px;pointer-events:none;user-select:none;";
    const maskSvg = el("svg", { viewBox: "0 0 " + width + " " + height, style: "position:absolute;left:0;top:0;width:" + width + "px;height:" + height + "px;pointer-events:none;" });
    world.append(img, maskSvg);
    (stage.mediaLayer || stage).appendChild(world);

    function frameROI({ cx = width / 2, cy = height / 2, zoom = 1.0, vpId = "desktop" }) {
      const vp = getVp(vpId);
      const baseFit = vp.id === "mobile" ? Math.max(vp.w / width, (vp.h * 0.56) / height) : Math.min(vp.w / width, (vp.h - 60) / height);
      const sc = zoom * baseFit;
      const viewCy = vp.id === "mobile" ? vp.h * 0.38 : vp.h * 0.48;
      let tx = vp.w / 2 - cx * sc;
      let ty = viewCy - cy * sc;
      const sw = width * sc, sh = height * sc;
      tx = sw >= vp.w ? clamp(tx, vp.w - sw, 0) : (vp.w - sw) / 2;
      ty = sh >= vp.h - 56 ? clamp(ty, vp.h - 56 - sh, 0) : (vp.h - 56 - sh) / 2;
      world.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + sc.toFixed(4) + ")";
      return { tx, ty, scale: sc };
    }
    return { world, img, maskSvg, frameROI };
  }

  /**
   * Transparent-Background Cutout Image Compositor:
   * Composites an alpha-transparent PNG/WebP/SVG cutout inside stage.mediaLayer
   * with smooth 60fps floating motion, reveal easing, and silhouette drop-shadow.
   */
  function cutout(stage, assetKey, {
    id = "imp_cutout", x = 40, y = 80, w = 360, h: ch = 270,
    u = 1, clock = 0, floatPx = 4, floatSpeed = 1.6,
    scaleFrom = 0.94, rot = 0, shadow = true, fit = "contain",
  } = {}) {
    const parent = stage.mediaLayer || stage;
    const key = "__impCut_" + id;
    let img = parent[key];
    if (!img) {
      img = document.createElement("img");
      img.className = "imp-cutout";
      img.alt = String(assetKey || id);
      parent.appendChild(img);
      parent[key] = img;
    }
    const src = assetUrl(assetKey) || assetKey;
    if (img.getAttribute("data-src") !== src) {
      img.src = src;
      img.setAttribute("data-src", src);
    }
    const c = clamp(u, 0, 1);
    const e = easeOut(c);
    const sc = lerp(scaleFrom, 1.0, e);
    const dy = lerp(16, 0, e) + (floatPx ? Math.sin((clock || 0) * floatSpeed) * floatPx * e : 0);
    const op = clamp(c * 1.4, 0, 1);
    const filterCss = shadow ? "filter:drop-shadow(0 8px 18px rgba(15,23,42,0.22));" : "";
    img.style.cssText =
      "position:absolute;left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;" +
      "width:" + w.toFixed(1) + "px;height:" + ch.toFixed(1) + "px;" +
      "object-fit:" + fit + ";background:transparent;pointer-events:none;user-select:none;" +
      "opacity:" + op.toFixed(3) + ";" +
      "transform:translateY(" + dy.toFixed(2) + "px) rotate(" + rot + "deg) scale(" + sc.toFixed(4) + ");" +
      filterCss;
    return img;
  }

  /**
   * Real-World Example Photo Card:
   * Frames a real photograph inside stage.htmlLayer with smooth 60fps Ken Burns slow-zoom,
   * theme-matched framing ("sticker" | "doodle" | "arcade_hp" | "audit_scale" | "editorial"),
   * optional top-left verdict badge, and a dedicated non-overlapping bottom caption strip
   * (automatically audited by Chrome QA for collisions, bounds, and Dual-Coding coverage).
   */
  function photoCard(stage, assetKey, {
    id = "imp_photo", x = 40, y = 80, w = 360, h: ch = 240,
    u = 1, clock = 0, zoomFrom = 1.02, zoomTo = 1.09, panX = 0, panY = 0,
    caption = "", subcaption = "", badge = "", badgeColor = "#0f766e", badgeTextColor = "#ffffff",
    style = "editorial", dark = false, rot = 0, objectPosition = "center center",
  } = {}) {
    const parent = stage.htmlLayer || stage.mediaLayer || stage;
    const key = "__impPhoto_" + id;
    let refs = parent[key];
    if (!refs) {
      const card = document.createElement("div");
      card.className = "imp-photo-card";
      const photoWrap = document.createElement("div");
      photoWrap.style.cssText = "position:relative;flex:1 1 auto;min-height:0;overflow:hidden;background:#0f172a;";
      const img = document.createElement("img");
      img.alt = String(caption || badge || assetKey || id);
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;user-select:none;transform-origin:center center;";
      const badgeEl = document.createElement("div");
      photoWrap.append(img, badgeEl);
      const capBar = document.createElement("div");
      const capTxt = document.createElement("div");
      const subTxt = document.createElement("div");
      capBar.append(capTxt, subTxt);
      card.append(photoWrap, capBar);
      parent.appendChild(card);
      refs = { card, photoWrap, img, badgeEl, capBar, capTxt, subTxt };
      parent[key] = refs;
    }

    const src = assetUrl(assetKey) || assetKey;
    if (refs.img.getAttribute("data-src") !== src) {
      refs.img.src = src;
      refs.img.setAttribute("data-src", src);
    }

    const c = clamp(u, 0, 1);
    const e = easeOut(c);
    const op = clamp(c * 1.45, 0, 1);
    const dy = lerp(14, 0, e);
    const kb = 0.5 + 0.5 * Math.sin((clock || 0) * 0.45);
    const kbScale = lerp(zoomFrom, zoomTo, clamp(e * 0.35 + kb * 0.65, 0, 1));
    const kbX = (panX || 0) * Math.sin((clock || 0) * 0.35);
    const kbY = (panY || 0) * Math.cos((clock || 0) * 0.35);

    const isSticker = style === "sticker";
    const isDoodle = style === "doodle";
    const isArcade = style === "arcade_hp";
    const isAudit = style === "audit_scale";

    const frameBorder = isSticker ? "2.5px solid #141413"
      : isDoodle ? "2px solid #1e293b"
      : isArcade ? "2px solid #38bdf8"
      : isAudit ? "1.5px solid #1c1917"
      : (dark ? "1.5px solid #334155" : "1.5px solid #cbd5e1");
    const frameRadius = isSticker || isArcade ? "0px" : isDoodle ? "10px" : isAudit ? "2px" : "4px";
    const frameShadow = isSticker ? "4px 4px 0 #141413"
      : isDoodle ? "3px 4px 0 rgba(30,41,59,0.22)"
      : isArcade ? "0 0 14px rgba(56,189,248,0.22)"
      : "0 6px 18px rgba(15,23,42,0.14)";
    const barBg = isSticker ? "#fef7d6"
      : isDoodle ? "#ffffff"
      : isArcade ? "#0b1120"
      : isAudit ? "#faf8f5"
      : (dark ? "#0f172a" : "#ffffff");
    const barInk = isArcade || (!isSticker && !isDoodle && !isAudit && dark) ? "#f8fafc" : "#141413";
    const barMute = isArcade || (!isSticker && !isDoodle && !isAudit && dark) ? "#94a3b8" : "#475569";
    const barTopBorder = isSticker ? "2px solid #141413"
      : isArcade ? "1.5px solid #38bdf8"
      : (dark ? "1px solid #1e293b" : "1px solid #d6d3d1");

    refs.card.style.cssText =
      "position:absolute;left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;" +
      "width:" + Math.max(80, w).toFixed(1) + "px;height:" + Math.max(80, ch).toFixed(1) + "px;" +
      "display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;pointer-events:none;user-select:none;" +
      "background:" + barBg + ";border:" + frameBorder + ";border-radius:" + frameRadius + ";box-shadow:" + frameShadow + ";" +
      "opacity:" + op.toFixed(3) + ";visibility:" + (c <= 0.02 ? "hidden" : "visible") + ";" +
      "transform:translateY(" + dy.toFixed(2) + "px) rotate(" + rot + "deg);";

    refs.img.style.objectPosition = objectPosition;
    refs.img.style.transform = "translate(" + kbX.toFixed(1) + "px," + kbY.toFixed(1) + "px) scale(" + kbScale.toFixed(4) + ")";

    const badgeStr = String(badge || "").trim();
    if (badgeStr) {
      const bBorder = isSticker ? "2px solid #141413" : isArcade ? "1.5px solid " + badgeColor : "none";
      const bShadow = isSticker ? "2px 2px 0 #141413" : "0 2px 8px rgba(15,23,42,0.28)";
      const bBg = isArcade ? "rgba(11,17,32,0.92)" : badgeColor;
      const bInk = isArcade ? badgeColor : (badgeColor === "#facc15" || badgeColor === "#fde047" ? "#141413" : badgeTextColor);
      refs.badgeEl.style.cssText =
        "position:absolute;left:8px;top:8px;max-width:calc(100% - 16px);padding:4px 9px;box-sizing:border-box;" +
        "font-size:11px;font-weight:900;letter-spacing:0.06em;line-height:1.15;text-transform:uppercase;" +
        "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" +
        "background:" + bBg + ";color:" + bInk + ";border:" + bBorder + ";border-radius:" + (isSticker || isArcade ? "0px" : "2px") + ";box-shadow:" + bShadow + ";";
      refs.badgeEl.textContent = badgeStr;
    } else {
      refs.badgeEl.style.display = "none";
      refs.badgeEl.textContent = "";
    }

    const capStr = String(caption || "").trim();
    const subStr = String(subcaption || "").trim();
    if (capStr || subStr) {
      const compact = ch < 175 || w < 220;
      refs.capBar.style.cssText =
        "flex:0 0 auto;padding:" + (compact ? "5px 8px" : "7px 11px") + ";background:" + barBg + ";border-top:" + barTopBorder + ";box-sizing:border-box;";
      refs.capTxt.style.cssText =
        "font-size:" + (compact ? "11.5px" : "12.5px") + ";font-weight:800;line-height:1.25;color:" + barInk + ";" +
        "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
      refs.capTxt.textContent = capStr;
      if (subStr && !compact) {
        refs.subTxt.style.cssText =
          "margin-top:2px;font-size:10.5px;font-weight:600;line-height:1.2;color:" + barMute + ";" +
          "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
        refs.subTxt.textContent = subStr;
      } else {
        refs.subTxt.style.display = "none";
        refs.subTxt.textContent = "";
      }
    } else {
      refs.capBar.style.display = "none";
      refs.capTxt.textContent = "";
      refs.subTxt.textContent = "";
    }
    return refs.card;
  }

  function spotlight(svg, { id = "imp_spot", width = 1120, height = 760, x = 0, y = 0, w = 200, h: sh = 60, rx = 6, scrimOpacity = 0.72, rimColor = "#38bdf8", u = 1 }) {
    let refs = svg.__impSpotRefs;
    if (!refs) {
      const defs = el("defs");
      const mask = el("mask", { id });
      mask.appendChild(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
      const cut = el("rect", { x, y, width: w, height: sh, rx, fill: "#000000" });
      mask.appendChild(cut);
      defs.appendChild(mask);
      const scrim = el("rect", { x: 0, y: 0, width, height, fill: "rgba(9,13,24," + scrimOpacity + ")", mask: "url(#" + id + ")" });
      const rim = el("rect", { x, y, width: w, height: sh, rx, fill: "none", stroke: rimColor, "stroke-width": 3 });
      svg.append(defs, scrim, rim);
      refs = { cut, scrim, rim };
      svg.__impSpotRefs = refs;
    }
    refs.cut.setAttribute("x", x.toFixed(1)); refs.cut.setAttribute("y", y.toFixed(1));
    refs.cut.setAttribute("width", w.toFixed(1)); refs.cut.setAttribute("height", sh.toFixed(1));
    refs.rim.setAttribute("x", x.toFixed(1)); refs.rim.setAttribute("y", y.toFixed(1));
    refs.rim.setAttribute("width", w.toFixed(1)); refs.rim.setAttribute("height", sh.toFixed(1));
    refs.scrim.setAttribute("opacity", clamp(u, 0, 1).toFixed(3));
    refs.rim.setAttribute("opacity", clamp(u, 0, 1).toFixed(3));
    return refs;
  }

  function drawSankey(svg, { title = "", subtitle = "", totalValue = 100, unitPrefix = "$", unitSuffix = "", sourceLabel = "Total", flows = [], vpId = "desktop", uSrc = 1, uRib = 1, uEnd = 1, clock = 0 }) {
    const vp = getVp(vpId);
    const W = vp.w, H = vp.h;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = "";
    const sumVal = Math.max(1, flows.reduce((a, f) => a + (Number(f.val) || 0), 0));
    const fmtVal = (v) => unitPrefix + Math.round(v) + unitSuffix;

    if (vp.id === "mobile") {
      if (title) {
        const mt = el("text", { x: 270, y: 66, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#1c1917" }, title);
        svg.appendChild(mt); fitText(mt, 480, 14);
      }
      if (subtitle) {
        const ms = el("text", { x: 270, y: 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: "#0f766e" }, subtitle);
        svg.appendChild(ms); fitText(ms, 480, 10.5);
      }
      const barX = 44, barW = 452, barY = 118, barH = 38;
      svg.appendChild(el("rect", { x: barX, y: barY, width: (barW * uSrc).toFixed(1), height: barH, rx: 2, fill: "#1c1917" }));
      svg.appendChild(el("text", { x: 270, y: barY + 25, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "#faf8f5" }, sourceLabel + " · " + fmtVal(totalValue * uSrc)));
      const cols = [
        { x: 36, w: 224, y: 452 }, { x: 36, w: 224, y: 632 },
        { x: 280, w: 224, y: 452 }, { x: 280, w: 224, y: 632 },
      ];
      const ribG = el("g"), cardG = el("g");
      let sc = barX;
      flows.slice(0, 4).forEach((f, idx) => {
        const segW = ((Number(f.val) || 0) / sumVal) * barW;
        const sx = sc + segW / 2; sc += segW;
        const dc = cols[idx], dx = dc.x + dc.w / 2, y1 = barY + barH, y2 = dc.y, ym = y1 + (y2 - y1) * 0.48;
        const d = "M " + sx.toFixed(1) + " " + y1 + " C " + sx.toFixed(1) + " " + ym.toFixed(1) + ", " + dx.toFixed(1) + " " + ym.toFixed(1) + ", " + dx.toFixed(1) + " " + y2;
        const pEl = el("path", { d, fill: "none", stroke: f.color || "#0f766e", "stroke-width": Math.max(8, segW * 0.42).toFixed(1), opacity: (0.28 + 0.54 * uRib).toFixed(3) });
        drawPath(pEl, uRib); ribG.appendChild(pEl);
        const dot = el("circle", { r: idx === 0 ? 5.5 : 4, fill: f.color || "#0f766e" });
        travel(pEl, dot, (clock * 0.5 + idx * 0.22) % 1, { opacity: uRib }); ribG.appendChild(dot);

        const g = el("g", { opacity: uEnd.toFixed(3) });
        g.appendChild(el("rect", { x: dc.x, y: dc.y, width: dc.w, height: 152, rx: 2, fill: "#ffffff", stroke: f.color || "#0f766e", "stroke-width": idx === 0 ? 2.5 : 1.5 }));
        g.appendChild(el("rect", { x: dc.x, y: dc.y, width: dc.w, height: 7, fill: f.color || "#0f766e" }));
        const mLbl = el("text", { x: dc.x + 14, y: dc.y + 38, "font-size": 15, "font-weight": 800, fill: "#1c1917" }, f.label);
        const mVal = el("text", { x: dc.x + 14, y: dc.y + 84, "font-size": 34, "font-weight": 800, fill: f.color || "#0f766e" }, fmtVal((Number(f.val) || 0) * uEnd));
        const pct = Math.round(((Number(f.val) || 0) / sumVal) * 100) + "%";
        const noteTxt = unitSuffix === "%" ? (f.note || pct) : (pct + (f.note ? " · " + f.note : ""));
        const mNote = el("text", { x: dc.x + 14, y: dc.y + 118, "font-size": 12, "font-weight": 700, fill: "#475569" }, noteTxt);
        g.append(mLbl, mVal, mNote);
        cardG.appendChild(g);
        fitText(mLbl, dc.w - 26, 10.5);
        fitText(mVal, dc.w - 26, 18);
        fitText(mNote, dc.w - 26, 9.5);
      });
      svg.append(ribG, cardG);
    } else {
      const pad = vp.id === "tablet" ? 36 : 52;
      if (title) {
        const dt = el("text", { x: pad, y: 54, "font-size": 21, "font-weight": 800, fill: "#1c1917" }, title);
        svg.appendChild(dt); fitText(dt, W - pad * 2, 15);
      }
      if (subtitle) {
        const ds = el("text", { x: pad, y: 76, "font-size": 12.5, "font-weight": 600, fill: "#64748b" }, subtitle);
        svg.appendChild(ds); fitText(ds, W - pad * 2, 10.5);
      }
      const totalH = vp.id === "tablet" ? 336 : 304;
      const srcX = pad, srcY = 104, srcW = 132;
      svg.appendChild(el("rect", { x: srcX, y: srcY, width: srcW, height: (totalH * uSrc).toFixed(1), rx: 2, fill: "#1c1917" }));
      svg.appendChild(el("text", { x: srcX + srcW / 2, y: srcY + totalH / 2 - 8, "text-anchor": "middle", "font-size": 30, "font-weight": 800, fill: "#faf8f5" }, fmtVal(totalValue * uSrc)));
      svg.appendChild(el("text", { x: srcX + srcW / 2, y: srcY + totalH / 2 + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: "#cbd5e1" }, sourceLabel));

      const destW = vp.id === "tablet" ? 290 : 356;
      const destX = W - pad - destW;
      const gap = 10;
      const usableH = totalH - gap * Math.max(0, flows.length - 1);
      const rawHeights = flows.map((f) => Math.max(48, ((Number(f.val) || 0) / sumVal) * usableH));
      const rawSum = rawHeights.reduce((a, b) => a + b, 0) || 1;
      const hScale = rawSum > usableH ? usableH / rawSum : 1;
      let syCur = srcY, dyCur = srcY;
      flows.forEach((f, idx) => {
        const frac = (Number(f.val) || 0) / sumVal;
        const srcBH = frac * totalH;
        const dstBH = rawHeights[idx] * hScale;
        const sy = syCur + srcBH / 2, dy = dyCur + dstBH / 2;
        syCur += srcBH;
        const x1 = srcX + srcW, x2 = destX, xm = (x1 + x2) / 2;
        const d = "M " + x1 + " " + sy.toFixed(1) + " C " + xm.toFixed(1) + " " + sy.toFixed(1) + ", " + xm.toFixed(1) + " " + dy.toFixed(1) + ", " + x2 + " " + dy.toFixed(1);
        const pEl = el("path", { d, fill: "none", stroke: f.color || "#0f766e", "stroke-width": Math.max(10, srcBH * 0.88).toFixed(1), opacity: (0.26 + 0.56 * uRib).toFixed(3) });
        drawPath(pEl, uRib); svg.appendChild(pEl);
        const dot = el("circle", { r: 4.5, fill: f.color || "#0f766e" });
        travel(pEl, dot, (clock * 0.45 + idx * 0.19) % 1, { opacity: uRib }); svg.appendChild(dot);

        const g = el("g", { opacity: uEnd.toFixed(3) });
        g.appendChild(el("rect", { x: destX, y: dyCur.toFixed(1), width: destW, height: dstBH.toFixed(1), rx: 2, fill: "#ffffff", stroke: f.color || "#0f766e", "stroke-width": idx === 0 ? 2.4 : 1.4 }));
        g.appendChild(el("rect", { x: destX, y: dyCur.toFixed(1), width: 7, height: dstBH.toFixed(1), fill: f.color || "#0f766e" }));
        const hasNote = Boolean(f.note && dstBH >= 44);
        const lblY = hasNote ? dy - 3 : dy + 5;
        const valText = unitSuffix === "%" ? fmtVal((Number(f.val) || 0) * uEnd) : fmtVal((Number(f.val) || 0) * uEnd) + " (" + Math.round(frac * 100) + "%)";
        const dLbl = el("text", { x: destX + 16, y: lblY.toFixed(1), "font-size": idx === 0 ? 14.5 : 13, "font-weight": 800, fill: "#1c1917" }, f.label);
        const dVal = el("text", { x: destX + destW - 12, y: (dy + 5).toFixed(1), "text-anchor": "end", "font-size": idx === 0 ? 17 : 14.5, "font-weight": 800, fill: f.color || "#0f766e" }, valText);
        g.append(dLbl, dVal);
        fitText(dLbl, destW - 126, 10.5);
        fitText(dVal, 96, 10.5);
        if (hasNote) {
          const dNote = el("text", { x: destX + 16, y: (dy + 14).toFixed(1), "font-size": 10.5, "font-weight": 600, fill: "#475569" }, f.note);
          g.appendChild(dNote);
          fitText(dNote, destW - 126, 9);
        }
        svg.appendChild(g);
        dyCur += dstBH + gap;
      });
    }
  }

  function drawCutawayStack(svg, { title = "", strata = [], vpId = "desktop", uExp = 1, uFlow = 1, clock = 0 }) {
    const vp = getVp(vpId);
    const W = vp.w, H = vp.h;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = "";
    const n = Math.max(1, strata.length);

    if (vp.id === "mobile") {
      if (title) {
        const mt = el("text", { x: 270, y: 66, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#0f172a" }, title);
        svg.appendChild(mt); fitText(mt, 484, 14);
      }
      const sep = lerp(80, Math.min(176, 620 / n), uExp);
      const spineX = 466;
      const spine = el("path", { d: "M " + spineX + " 156 L " + spineX + " " + Math.round(156 + (n - 1) * sep + 48), fill: "none", stroke: "#0284c7", "stroke-width": 4, "stroke-dasharray": "6 6" });
      drawPath(spine, uFlow); svg.appendChild(spine);
      strata.forEach((st, idx) => {
        const y = 128 + idx * sep;
        const g = el("g");
        g.appendChild(el("rect", { x: 42, y, width: 456, height: 96, rx: 3, fill: st.top || "#0f766e" }));
        g.appendChild(el("rect", { x: 42, y: y + 84, width: 456, height: 12, fill: st.side || "#115e59" }));
        g.appendChild(el("circle", { cx: spineX, cy: y + 42, r: 7, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 }));
        const t1 = el("text", { x: 60, y: y + 38, "font-size": 16.5, "font-weight": 800, fill: st.text || "#ffffff" }, st.name);
        const t2 = el("text", { x: 60, y: y + 66, "font-size": 13, "font-weight": 500, fill: st.text || "#ffffff", opacity: 0.9 }, st.detail || "");
        g.append(t1, t2);
        svg.appendChild(g);
        fitText(t1, 382, 12);
        fitText(t2, 382, 10.5);
      });
      for (let di = 0; di < 3; di++) {
        const pk = el("circle", { r: 5.5, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 1.5 });
        travel(spine, pk, (clock * 0.45 + di / 3) % 1, { opacity: uFlow }); svg.appendChild(pk);
      }
    } else {
      if (title) {
        const dt = el("text", { x: W / 2, y: 50, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#0f172a" }, title);
        svg.appendChild(dt); fitText(dt, W - 72, 15);
      }
      const cx = vp.id === "tablet" ? 235 : 480;
      const baseY = vp.id === "tablet" ? 130 : 114;
      const stepY = lerp(24, Math.min(84, (vp.id === "tablet" ? 270 : 250) / Math.max(1, n - 1)), uExp);
      const hw = vp.id === "tablet" ? 144 : 152, hh = 30, dDepth = 15;
      const shaftX = cx - hw + 22;
      const shaft = el("path", { d: "M " + shaftX + " " + (baseY + 2) + " L " + shaftX + " " + (baseY + (n - 1) * stepY + 14), fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-dasharray": "6 5" });
      drawPath(shaft, uFlow); svg.appendChild(shaft);

      for (let idx = n - 1; idx >= 0; idx--) {
        const st = strata[idx];
        const y = baseY + idx * stepY;
        const topPts = [cx + "," + (y - hh), (cx + hw) + "," + y, cx + "," + (y + hh), (cx - hw) + "," + y].join(" ");
        const leftPts = [(cx - hw) + "," + y, cx + "," + (y + hh), cx + "," + (y + hh + dDepth), (cx - hw) + "," + (y + dDepth)].join(" ");
        const rightPts = [(cx + hw) + "," + y, cx + "," + (y + hh), cx + "," + (y + hh + dDepth), (cx + hw) + "," + (y + dDepth)].join(" ");
        svg.appendChild(el("polygon", { points: leftPts, fill: st.side || "#115e59" }));
        svg.appendChild(el("polygon", { points: rightPts, fill: st.side || "#115e59", opacity: 0.78 }));
        svg.appendChild(el("polygon", { points: topPts, fill: st.top || "#0f766e", stroke: "#ffffff", "stroke-width": 1.2 }));
        const slabTxt = el("text", { x: cx + 10, y: y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: st.text || "#ffffff" }, st.name);
        svg.appendChild(slabTxt);
        fitText(slabTxt, hw * 0.96, 9.5);

        const isRight = vp.id === "tablet" ? true : idx % 2 === 0;
        const lx1 = isRight ? cx + hw + 8 : cx - hw - 8;
        const lx2 = isRight ? cx + hw + 28 : cx - hw - 28;
        const gL = el("g", { opacity: uFlow.toFixed(3) });
        gL.appendChild(el("line", { x1: lx1, y1: y + 4, x2: lx2, y2: y + 4, stroke: st.top || "#0f766e", "stroke-width": 2 }));
        gL.appendChild(el("circle", { cx: lx1, cy: y + 4, r: 3.5, fill: st.top || "#0f766e" }));
        const maxLeadW = vp.id === "tablet" ? (W - (lx2 + 16)) : 262;
        const l1 = el("text", { x: isRight ? lx2 + 8 : lx2 - 8, y: y, "text-anchor": isRight ? "start" : "end", "font-size": 12.5, "font-weight": 800, fill: "#0f172a" }, st.name);
        const l2 = el("text", { x: isRight ? lx2 + 8 : lx2 - 8, y: y + 16, "text-anchor": isRight ? "start" : "end", "font-size": 11, "font-weight": 500, fill: "#475569" }, st.detail || "");
        gL.append(l1, l2);
        svg.appendChild(gL);
        fitText(l1, maxLeadW, 10);
        fitText(l2, maxLeadW, 9.5);
      }
      for (let di = 0; di < 3; di++) {
        const pk = el("circle", { r: 5.5, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 1.5 });
        travel(shaft, pk, (clock * 0.55 + di / 3) % 1, { opacity: uFlow }); svg.appendChild(pk);
      }
    }
  }

  function renderCodeDiff(container, { filename = "config.ts", badge = "git diff", lines = [], diffU = 1, fixU = 1 }) {
    let rows = container.__impDiffRows;
    if (!rows) {
      container.innerHTML = "";
      const hdr = h("div", "font-size:11px;color:#94a3b8;border-bottom:1px solid #1e293b;padding-bottom:5px;margin-bottom:6px;display:flex;justify-content:space-between;");
      hdr.append(h("span", "", filename), h("span", "color:#2dd4bf;", badge));
      container.appendChild(hdr);
      rows = lines.map((ln) => {
        const r = h("div", "padding:1px 6px;border-radius:2px;white-space:pre-wrap;overflow-wrap:anywhere;", (ln.n ? ln.n + "  " : "") + ln.t);
        container.appendChild(r);
        return { ...ln, r };
      });
      container.__impDiffRows = rows;
    }
    rows.forEach((ln) => {
      if (ln.kind === "del") {
        ln.r.style.opacity = lerp(0.95, 0.72, fixU).toFixed(3);
        ln.r.style.background = "rgba(225,29,72," + (0.24 * diffU).toFixed(3) + ")";
        ln.r.style.color = "#fda4af";
        ln.r.style.textDecoration = fixU > 0.35 ? "line-through" : "none";
      } else if (ln.kind === "add") {
        ln.r.style.opacity = diffU.toFixed(3);
        ln.r.style.background = "rgba(16,185,129," + (0.24 * diffU).toFixed(3) + ")";
        ln.r.style.color = "#6ee7b7";
        ln.r.style.fontWeight = "700";
      } else {
        ln.r.style.opacity = lerp(0.86, 0.36, diffU).toFixed(3);
        ln.r.style.background = "transparent";
        ln.r.style.color = "#94a3b8";
      }
    });
  }

  function mountBackdrop(svg, opts = {}) {
    const bgG = el("g", { class: "imp-bg" });
    const bleed = Boolean(opts.bleed);
    const pattern = opts.pattern || "none";
    const vbParts = String(svg?.getAttribute?.("viewBox") || "").trim().split(/[\\s,]+/).map(Number);
    const initW = Number.isFinite(vbParts[2]) && vbParts[2] > 0 ? vbParts[2] : 960;
    const initH = Number.isFinite(vbParts[3]) && vbParts[3] > 0 ? vbParts[3] : 540;
    const bgRect = el("rect", {
      x: bleed ? -320 : 0, y: bleed ? -260 : 0,
      width: bleed ? 1600 : initW, height: bleed ? 1060 : initH,
      fill: opts.fill || "#f5edd9",
    });
    const patG = el("g", { class: "imp-bg-pat" });
    bgG.append(bgRect, patG);
    let frame = null;
    if (!bleed && opts.frame !== false) {
      const isZine = pattern === "zine_frame";
      const isArcade = pattern === "crt_grid";
      const pad = isZine ? 12 : 16;
      frame = el("rect", {
        x: pad, y: pad, width: Math.max(0, initW - pad * 2), height: Math.max(0, initH - pad * 2),
        rx: isZine || isArcade ? 0 : 3, fill: "none",
        stroke: opts.frameStroke || (isZine ? "#141413" : isArcade ? "rgba(56,189,248,0.35)" : "rgba(31,41,55,0.22)"),
        "stroke-width": isZine ? 2.5 : isArcade ? 1.5 : 1.2,
      });
      bgG.appendChild(frame);
    }
    svg.insertBefore(bgG, svg.firstChild);

    function drawPattern(W, H) {
      patG.innerHTML = "";
      if (pattern === "ruled") {
        for (let y = 52; y < H - 20; y += 36) {
          patG.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y, stroke: "#e2e8f0", "stroke-width": 1.2 }));
        }
        patG.appendChild(el("line", { x1: 42, y1: 0, x2: 42, y2: H, stroke: "rgba(225,29,72,0.16)", "stroke-width": 1.2 }));
      } else if (pattern === "crt_grid") {
        for (let y = 28; y < H; y += 28) {
          patG.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y, stroke: "rgba(56,189,248,0.06)", "stroke-width": 1 }));
        }
        for (let x = 32; x < W; x += 32) {
          patG.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: H, stroke: "rgba(56,189,248,0.04)", "stroke-width": 1 }));
        }
      } else if (pattern === "newsprint_rules") {
        patG.appendChild(el("line", { x1: 24, y1: 18, x2: W - 24, y2: 18, stroke: "#1c1917", "stroke-width": 2 }));
        patG.appendChild(el("line", { x1: 24, y1: 22, x2: W - 24, y2: 22, stroke: "rgba(28,25,23,0.45)", "stroke-width": 0.9 }));
      }
    }
    drawPattern(initW, initH);
    let lastVpKey = "";
    return {
      update(vpId) {
        if (bleed) return;
        const vp = getVp(vpId);
        if (lastVpKey === vp.id) return;
        lastVpKey = vp.id;
        if (svg && !svg.hasAttribute("data-fixed-viewbox")) {
          svg.setAttribute("viewBox", "0 0 " + vp.w + " " + vp.h);
        }
        bgRect.setAttribute("width", String(vp.w));
        bgRect.setAttribute("height", String(vp.h));
        if (frame) {
          const pad = pattern === "zine_frame" ? 12 : 16;
          frame.setAttribute("width", String(vp.w - pad * 2));
          frame.setAttribute("height", String(vp.h - pad * 2));
        }
        drawPattern(vp.w, vp.h);
      },
    };
  }

  function placeSlot(node, slotIdx, layoutId, vpId, u = 1, opts = {}) {
    if (!node) return;
    const lay = getLayout(layoutId);
    const vpKey = IMP_VIEWPORTS[vpId] ? vpId : "desktop";
    const vpLay = lay[vpKey] || lay.desktop;
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const s = vpLay.slots[clamp(Math.round(slotIdx), 0, vpLay.slots.length - 1)];
    const e = opts.back ? easeOutBack(u, opts.back === true ? 1.22 : opts.back) : easeOut(u);
    const dx = lerp(opts.dx ?? 0, 0, e);
    const dy = lerp(opts.dy ?? 16, 0, e);
    const sc = s.scale * lerp(opts.scaleFrom ?? 0.96, 1, e);
    const op = clamp(u * 1.4, 0, 1) * (opts.baseOpacity ?? 1);
    node.setAttribute("opacity", op.toFixed(3));
    node.setAttribute(
      "transform",
      "translate(" + (s.cx + dx).toFixed(2) + "," + (s.cy + dy).toFixed(2) + ") scale(" + sc.toFixed(4) + ")"
    );
  }

  function placeTitle(node, layoutIdOrVp, vpIdOrU, maybeU) {
    if (!node) return;
    let layoutId = "chambers", vpId = "desktop", u = 1;
    if (IMP_LAYOUTS[layoutIdOrVp]) { layoutId = layoutIdOrVp; vpId = vpIdOrU || "desktop"; u = maybeU ?? 1; }
    else { vpId = layoutIdOrVp || "desktop"; u = vpIdOrU ?? 1; }
    const vpLay = (getLayout(layoutId)[IMP_VIEWPORTS[vpId] ? vpId : "desktop"]) || IMP_LAYOUTS.chambers[IMP_VIEWPORTS[vpId] ? vpId : "desktop"];
    const e = easeOut(u);
    node.setAttribute("opacity", clamp(u * 1.4, 0, 1).toFixed(3));
    node.setAttribute("transform", "translate(" + vpLay.title.x + "," + (vpLay.title.y + lerp(-10, 0, e)).toFixed(2) + ")");
  }

  function placeFooter(node, layoutIdOrVp, vpIdOrU, maybeU) {
    if (!node) return;
    let layoutId = "chambers", vpId = "desktop", u = 1;
    if (IMP_LAYOUTS[layoutIdOrVp]) { layoutId = layoutIdOrVp; vpId = vpIdOrU || "desktop"; u = maybeU ?? 1; }
    else { vpId = layoutIdOrVp || "desktop"; u = vpIdOrU ?? 1; }
    const vpLay = (getLayout(layoutId)[IMP_VIEWPORTS[vpId] ? vpId : "desktop"]) || IMP_LAYOUTS.chambers[IMP_VIEWPORTS[vpId] ? vpId : "desktop"];
    const e = easeOut(u);
    node.setAttribute("opacity", clamp(u * 1.4, 0, 1).toFixed(3));
    node.setAttribute("transform", "translate(" + vpLay.footer.x + "," + (vpLay.footer.y + lerp(10, 0, e)).toFixed(2) + ")");
  }

  function drawPath(pathEl, u) {
    if (!pathEl) return;
    if (!pathEl.__impPathInit) {
      const origDash = pathEl.getAttribute("stroke-dasharray");
      if (origDash && origDash !== "1.02 1.02" && pathEl.__impOrigDash === undefined) {
        pathEl.__impOrigDash = origDash;
      }
      pathEl.setAttribute("pathLength", "1");
      pathEl.__impPathInit = true;
    }
    const c = clamp(u, 0, 1);
    if (c >= 0.995 && pathEl.__impOrigDash) {
      pathEl.setAttribute("stroke-dasharray", pathEl.__impOrigDash);
      pathEl.removeAttribute("stroke-dashoffset");
    } else {
      pathEl.setAttribute("stroke-dasharray", "1.02 1.02");
      pathEl.setAttribute("stroke-dashoffset", (1.02 * (1 - c)).toFixed(4));
    }
    pathEl.setAttribute("opacity", c <= 0.004 ? "0" : "1");
  }

  function connectSlots(pathEl, fromIdx, toIdx, layoutId, vpId, u = 1) {
    if (!pathEl) return;
    const lay = getLayout(layoutId);
    const vpKey = IMP_VIEWPORTS[vpId] ? vpId : "desktop";
    const vpLay = lay[vpKey];
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const a = vpLay.slots[clamp(fromIdx, 0, 2)];
    const b = vpLay.slots[clamp(toIdx, 0, 2)];
    const ba = lay.slotBounds[clamp(fromIdx, 0, 2)];
    const bb = lay.slotBounds[clamp(toIdx, 0, 2)];
    let d = "";
    if (vpKey === "mobile") {
      const y1 = a.cy + (ba.hh + 4) * a.scale;
      const y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + a.cx + " " + y1.toFixed(1) + " C " + a.cx + " " + ym.toFixed(1) + ", " + b.cx + " " + ym.toFixed(1) + ", " + b.cx + " " + y2.toFixed(1);
    } else if (layoutId === "hero-chart" && vpKey === "tablet" && fromIdx === 0) {
      const x1 = a.cx + (toIdx === 1 ? -90 : 90), y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx, y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else if (layoutId === "chambers" && vpKey === "tablet" && fromIdx === 1 && toIdx === 2) {
      const x1 = a.cx, y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx + (bb.hw + 4) * b.scale, y2 = b.cy;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + y2.toFixed(1) + ", " + (x2 + 45).toFixed(1) + " " + y2.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else if (layoutId === "before-after" && toIdx === 2) {
      const x1 = a.cx, y1 = a.cy + (ba.hh + 4) * a.scale;
      const x2 = b.cx + (fromIdx === 0 ? -90 : 90), y2 = b.cy - (bb.hh + 4) * b.scale;
      const ym = (y1 + y2) / 2;
      d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + x1.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + ym.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1);
    } else {
      const x1 = a.cx + (ba.hw + 4) * a.scale;
      const x2 = b.cx - (bb.hw + 4) * b.scale;
      const xm = (x1 + x2) / 2;
      d = "M " + x1.toFixed(1) + " " + a.cy.toFixed(1) + " C " + xm.toFixed(1) + " " + a.cy.toFixed(1) + ", " + xm.toFixed(1) + " " + b.cy.toFixed(1) + ", " + x2.toFixed(1) + " " + b.cy.toFixed(1);
    }
    if (pathEl.__impLastD !== d) {
      pathEl.setAttribute("d", d);
      pathEl.__impLastD = d;
      pathEl.__impPathInit = false;
    }
    drawPath(pathEl, u);
  }

  function travel(pathEl, markerEl, phase01, opts = {}) {
    if (!pathEl || !markerEl) return;
    try {
      const len = pathEl.getTotalLength();
      if (!len || len < 1) return;
      const p = ((phase01 % 1) + 1) % 1;
      const pt = pathEl.getPointAtLength(len * p);
      if (markerEl.tagName === "circle") {
        markerEl.setAttribute("cx", pt.x.toFixed(2));
        markerEl.setAttribute("cy", pt.y.toFixed(2));
      } else if (opts.orient) {
        const pt2 = pathEl.getPointAtLength(Math.min(len, len * p + 2));
        const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * (180 / Math.PI);
        markerEl.setAttribute("transform", "translate(" + pt.x.toFixed(2) + "," + pt.y.toFixed(2) + ") rotate(" + ang.toFixed(1) + ")");
      } else {
        markerEl.setAttribute("transform", "translate(" + pt.x.toFixed(2) + "," + pt.y.toFixed(2) + ")");
      }
      if (opts.opacity !== undefined) markerEl.setAttribute("opacity", clamp(opts.opacity, 0, 1).toFixed(3));
    } catch (_) {}
  }

  function reveal(node, u, opts = {}) {
    if (!node) return;
    if (node.__impBaseTf === undefined) {
      node.__impBaseTf = (node.getAttribute("transform") || "").trim();
    }
    const e = opts.back ? easeOutBack(u, opts.back === true ? 1.25 : opts.back) : easeOut(u);
    const op = clamp(u * 1.35, 0, 1) * (opts.baseOpacity ?? 1);
    const dx = lerp(opts.dx ?? 0, 0, e);
    const dy = lerp(opts.dy ?? 14, 0, e);
    node.setAttribute("opacity", op.toFixed(3));
    const base = node.__impBaseTf;
    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      const delta = "translate(" + dx.toFixed(2) + "," + dy.toFixed(2) + ")";
      node.setAttribute("transform", base ? base + " " + delta : delta);
    } else if (base) {
      node.setAttribute("transform", base);
    } else {
      node.removeAttribute("transform");
    }
  }

  function focus(node, weight01, dim = 0.36) {
    if (!node) return;
    node.setAttribute("opacity", lerp(dim, 1.0, clamp(weight01, 0, 1)).toFixed(3));
  }

  function camera(svgEl, spec = {}) {
    if (!svgEl) return;
    const vp = getVp(spec.viewport || "desktop");
    const zoom = clamp(spec.zoom ?? 1.0, 1.0, 1.18);
    const w = vp.w / zoom;
    const hVal = vp.h / zoom;
    const cx = clamp(spec.cx ?? vp.w / 2, w / 2, vp.w - w / 2);
    const cy = clamp(spec.cy ?? vp.h / 2, hVal / 2, vp.h - hVal / 2);
    svgEl.setAttribute("viewBox", (cx - w / 2).toFixed(2) + " " + (cy - hVal / 2).toFixed(2) + " " + w.toFixed(2) + " " + hVal.toFixed(2));
  }

  function cameraSlot(svgEl, slotIdx, zoom, layoutId, vpId) {
    const vp = getVp(vpId);
    const vpLay = getLayout(layoutId)[vp.id];
    if (!vpLay || !vpLay.slots || !vpLay.slots.length) return;
    const s = vpLay.slots[clamp(Math.round(slotIdx), 0, vpLay.slots.length - 1)];
    const k = clamp((zoom - 1) / 0.14, 0, 1);
    camera(svgEl, {
      viewport: vp.id,
      cx: lerp(vp.w / 2, s.cx, k * 0.65),
      cy: lerp(vp.h / 2, s.cy, k * 0.65),
      zoom,
    });
  }

  function cameraFollow(svgEl, spec = {}) {
    if (!svgEl) return;
    const vp = getVp(spec.viewport || "desktop");
    const worldW = spec.worldW || 960;
    const worldH = spec.worldH || 540;
    const cx = clamp(spec.cx ?? worldW / 2, 0, worldW);
    const cy = clamp(spec.cy ?? worldH / 2, 0, worldH);
    const desktopZoom = clamp(spec.zoom ?? 1.0, 0.95, 2.2);
    let vw, vh, vx, vy;
    if (vp.id === "mobile") {
      const mZoom = clamp(spec.mobileZoom ?? 1.0, 0.85, 2.0);
      vw = (worldW * 0.375) / mZoom;
      vh = vw * (vp.h / vp.w);
      vx = clamp(cx - vw / 2, -24, Math.max(-24, worldW - vw + 24));
      vy = clamp(cy - vh * 0.44, -64, Math.max(-64, worldH - vh + 120));
    } else if (vp.id === "tablet") {
      const tZoom = clamp(spec.tabletZoom ?? Math.max(1.0, desktopZoom * 0.96), 0.95, 2.0);
      vh = worldH / tZoom;
      vw = vh * (vp.w / vp.h);
      vx = clamp(cx - vw / 2, -12, Math.max(-12, worldW - vw + 12));
      vy = clamp(cy - vh / 2, -12, Math.max(-12, worldH - vh + 12));
    } else {
      vw = worldW / desktopZoom;
      vh = worldH / desktopZoom;
      vx = clamp(cx - vw / 2, 0, Math.max(0, worldW - vw));
      vy = clamp(cy - vh / 2, 0, Math.max(0, worldH - vh));
    }
    svgEl.setAttribute("viewBox", vx.toFixed(2) + " " + vy.toFixed(2) + " " + vw.toFixed(2) + " " + vh.toFixed(2));
    return { vx, vy, vw, vh };
  }

  function count(u, from, to, decimals = 0) {
    const val = lerp(from, to, easeOut(u));
    return decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
  }

  /**
   * Theme-Congruent Rock-Steady Indicator Gauge (ZERO distracting shuttering/jitter!):
   * Supports 5 cohesive visual world styles:
   *   - "telemetry"   : Precision engineering instrument bar (all 5 precision themes)
   *   - "sticker"     : Neo-Brutalist Pop-Zine chunky 2.5px ink badge + hard 4px black shadow
   *   - "arcade_hp"   : Retro-Tech Arcade HUD stepped pixel HP/Combo bar (low stress = full HP!)
   *   - "doodle"      : Napkin Sketch marker callout + minimal SVG reacting doodle face
   *   - "audit_scale" : Kinetic Magazine Collage crisp dark print verdict strip (zero slang)
   */
  function casualGauge(parentSvg, {
    x = 24, y = 24, w = 232, h: gh = 52,
    label = "STATUS",
    value01 = 0.85,
    states = ["OPTIMAL", "ELEVATED", "CRITICAL"],
    valueText = "",
    style = "telemetry",
    dark = true,
  } = {}) {
    const v = clamp(Number(value01) || 0, 0, 1);
    const danger = v >= 0.68;
    const mid = v >= 0.34 && v < 0.68;
    const status = states[danger ? Math.min(2, states.length - 1) : mid ? Math.min(1, states.length - 1) : 0] || "";
    const vt = String(valueText || "").trim();
    const rightTxt = vt && vt.toUpperCase() !== String(status).trim().toUpperCase() ? status + " · " + vt : (status || vt);
    const g = el("g", { transform: "translate(" + x.toFixed(2) + "," + y.toFixed(2) + ")" });

    if (style === "sticker") {
      const cardFill = danger ? "#fb5a6a" : mid ? "#facc15" : "#10b981";
      const txtInk = mid ? "#141413" : "#ffffff";
      g.appendChild(el("rect", { x: 4, y: 4, width: w, height: gh, rx: 0, fill: "#141413", stroke: "none" }));
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 0, fill: cardFill, stroke: "#141413", "stroke-width": 2.5 }));
      const lbl = el("text", { x: 10, y: 18, "font-size": 10.5, "font-weight": 900, "letter-spacing": "0.04em", fill: txtInk }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 18, "text-anchor": "end", "font-size": 11.5, "font-weight": 900, fill: txtInk }, rightTxt);
      g.append(lbl, badge);
      const barX = 10, barY = 29, barW = w - 20, barH = 12;
      g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 0, fill: "#141413", stroke: "none" }));
      const fillW = Math.max(8, (barW - 4) * v);
      g.appendChild(el("rect", { x: barX + 2, y: barY + 2, width: fillW.toFixed(1), height: barH - 4, rx: 0, fill: mid ? "#ffffff" : "#facc15", stroke: "none" }));
      parentSvg.appendChild(g);
      fitText(lbl, Math.max(40, (w - 28) * 0.44), 7.5);
      fitText(badge, Math.max(40, (w - 28) * 0.50), 7.5);
      return g;
    }

    if (style === "arcade_hp") {
      const hp = clamp(1 - v, 0, 1);
      const accent = danger ? "#fb5a6a" : mid ? "#fbbf24" : "#2dd4bf";
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 0, fill: "#0b1120", stroke: accent, "stroke-width": 2 }));
      const lbl = el("text", { x: 10, y: 17, "font-size": 10, "font-weight": 800, "font-family": "ui-monospace,monospace", fill: "#94a3b8" }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 17, "text-anchor": "end", "font-size": 10.5, "font-weight": 900, "font-family": "ui-monospace,monospace", fill: accent }, rightTxt);
      g.append(lbl, badge);
      const barX = 10, barY = 26, barW = w - 20, barH = 16;
      const segs = 10, segGap = 4, segW = (barW - segGap * (segs - 1)) / segs;
      const lit = Math.max(1, Math.round(hp * segs));
      for (let i = 0; i < segs; i++) {
        g.appendChild(el("rect", {
          x: (barX + i * (segW + segGap)).toFixed(1), y: barY, width: segW.toFixed(1), height: barH, rx: 0,
          fill: i < lit ? accent : "#1e293b", stroke: "none",
        }));
      }
      parentSvg.appendChild(g);
      fitText(lbl, Math.max(40, (w - 28) * 0.44), 7.5);
      fitText(badge, Math.max(40, (w - 28) * 0.50), 7.5);
      return g;
    }

    if (style === "doodle") {
      const accent = danger ? "#e11d48" : mid ? "#d97706" : "#0f766e";
      const faceR = Math.min(18, Math.max(13, (gh - 12) / 2));
      const fCx = w - faceR - 8;
      const fCy = gh / 2;
      const textMaxW = Math.max(48, fCx - faceR - 18);
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 6, fill: "#ffffff", stroke: "#1e293b", "stroke-width": 2 }));
      g.appendChild(el("rect", { x: 8, y: 24, width: Math.min(textMaxW + 4, w - 62).toFixed(1), height: 15, rx: 2, fill: danger ? "#ffe4e6" : mid ? "#fef08a" : "#bbf7d0", stroke: "none" }));
      const lbl = el("text", { x: 10, y: 18, "font-size": 10.5, "font-weight": 800, fill: "#475569" }, String(label));
      const badge = el("text", { x: 10, y: 36, "font-size": 12.5, "font-weight": 900, fill: accent }, rightTxt);
      g.append(lbl, badge);
      // Minimal vector reacting doodle face (cleanly separated from text by >=18px!)
      g.appendChild(el("circle", { cx: fCx.toFixed(1), cy: fCy.toFixed(1), r: faceR.toFixed(1), fill: "#f8f9fb", stroke: "#1e293b", "stroke-width": 2.1 }));
      g.appendChild(el("circle", { cx: (fCx - 5.5).toFixed(1), cy: (fCy - 3.5).toFixed(1), r: 1.9, fill: "#1e293b" }));
      g.appendChild(el("circle", { cx: (fCx + 5.5).toFixed(1), cy: (fCy - 3.5).toFixed(1), r: 1.9, fill: "#1e293b" }));
      if (danger) {
        g.appendChild(el("path", { d: "M " + (fCx - 6).toFixed(1) + " " + (fCy + 7).toFixed(1) + " Q " + fCx.toFixed(1) + " " + (fCy + 2).toFixed(1) + ", " + (fCx + 6).toFixed(1) + " " + (fCy + 7).toFixed(1), fill: "none", stroke: "#1e293b", "stroke-width": 2, "stroke-linecap": "round" }));
        g.appendChild(el("path", { d: "M " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 4).toFixed(1) + " Q " + (fCx + faceR + 4).toFixed(1) + " " + (fCy - faceR + 11).toFixed(1) + ", " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 13).toFixed(1) + " Q " + (fCx + faceR - 6).toFixed(1) + " " + (fCy - faceR + 11).toFixed(1) + ", " + (fCx + faceR - 2).toFixed(1) + " " + (fCy - faceR + 4).toFixed(1), fill: "#38bdf8", stroke: "none" }));
      } else if (mid) {
        g.appendChild(el("line", { x1: (fCx - 5.5).toFixed(1), y1: (fCy + 5).toFixed(1), x2: (fCx + 5.5).toFixed(1), y2: (fCy + 5).toFixed(1), stroke: "#1e293b", "stroke-width": 2, "stroke-linecap": "round" }));
      } else {
        g.appendChild(el("path", { d: "M " + (fCx - 6.5).toFixed(1) + " " + (fCy + 3).toFixed(1) + " Q " + fCx.toFixed(1) + " " + (fCy + 9.5).toFixed(1) + ", " + (fCx + 6.5).toFixed(1) + " " + (fCy + 3).toFixed(1), fill: "none", stroke: "#0f766e", "stroke-width": 2.2, "stroke-linecap": "round" }));
      }
      parentSvg.appendChild(g);
      fitText(lbl, textMaxW, 8);
      fitText(badge, textMaxW, 8.5);
      return g;
    }

    if (style === "audit_scale") {
      const accent = danger ? "#f87171" : mid ? "#facc15" : "#2dd4bf";
      g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 1, fill: "#1c1917", stroke: "none" }));
      g.appendChild(el("rect", { x: 0, y: 0, width: 4, height: gh, fill: accent, stroke: "none" }));
      const lbl = el("text", { x: 12, y: 18, "font-size": 10, "font-weight": 800, "letter-spacing": "0.08em", fill: "#d6d3d1" }, String(label).toUpperCase());
      const badge = el("text", { x: w - 10, y: 18, "text-anchor": "end", "font-size": 11.5, "font-weight": 900, fill: accent }, rightTxt);
      g.append(lbl, badge);
      const barX = 12, barY = 32, barW = w - 22, barH = 6;
      g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 1, fill: "#44403c", stroke: "none" }));
      g.appendChild(el("rect", { x: barX, y: barY, width: Math.max(6, barW * v).toFixed(1), height: barH, rx: 1, fill: accent, stroke: "none" }));
      parentSvg.appendChild(g);
      fitText(lbl, Math.max(40, (w - 30) * 0.42), 7.5);
      fitText(badge, Math.max(40, (w - 30) * 0.52), 7.5);
      return g;
    }

    // Default: "telemetry" (precision instrument gauge)
    const accent = danger ? "#fb5a6a" : mid ? "#f59e0b" : "#2dd4bf";
    const bgFill = dark ? "rgba(15,23,42,0.92)" : "#ffffff";
    const ink = dark ? "#f8fafc" : "#141413";
    const mute = dark ? "#94a3b8" : "#64748b";
    const trackBg = dark ? "#1e293b" : "#e2e8f0";

    g.appendChild(el("rect", { x: 0, y: 0, width: w, height: gh, rx: 3, fill: bgFill, stroke: accent, "stroke-width": danger ? 1.8 : 1.3 }));
    const lbl = el("text", { x: 10, y: 17, "font-size": 10.5, "font-weight": 800, "letter-spacing": "0.06em", fill: mute }, String(label).toUpperCase());
    const badge = el("text", { x: w - 10, y: 17, "text-anchor": "end", "font-size": 11, "font-weight": 900, fill: accent }, rightTxt);
    g.append(lbl, badge);

    const barX = 10, barY = 27, barW = w - 20, barH = 12;
    g.appendChild(el("rect", { x: barX, y: barY, width: barW, height: barH, rx: 2, fill: trackBg }));
    const segs = 12, segGap = 2, segW = (barW - segGap * (segs - 1)) / segs;
    const lit = Math.max(1, Math.round(v * segs));
    for (let i = 0; i < segs; i++) {
      const sf = (i + 1) / segs;
      const sc = sf > 0.68 ? "#fb5a6a" : sf > 0.34 ? "#f59e0b" : "#2dd4bf";
      g.appendChild(el("rect", {
        x: (barX + i * (segW + segGap)).toFixed(1), y: barY + 1.5, width: segW.toFixed(1), height: barH - 3, rx: 1,
        fill: i < lit ? sc : "transparent", opacity: i < lit ? "0.94" : "0",
      }));
    }
    const nx = barX + barW * v;
    g.appendChild(el("polygon", { points: nx.toFixed(1) + "," + (barY + barH + 1) + " " + (nx - 4).toFixed(1) + "," + (barY + barH + 7) + " " + (nx + 4).toFixed(1) + "," + (barY + barH + 7), fill: ink }));
    parentSvg.appendChild(g);
    fitText(lbl, Math.max(40, (w - 32) * 0.42), 7.5);
    fitText(badge, Math.max(40, (w - 32) * 0.50), 7.5);
    return g;
  }

  /**
   * Theme-Congruent Reaction / Editorial Stamp Slam (spring overshoot scale 1.7 -> 1.0)
   */
  function stampSlam(parentSvg, { text = "VERIFIED", x = 480, y = 110, color = "#fb5a6a", rot = -5, u = 1, fontSize = 15, style = "telemetry", dark = true } = {}) {
    const c = clamp(u, 0, 1);
    if (c <= 0.02) return null;
    const sc = lerp(1.68, 1.0, easeOutBack(c, 1.3));
    const op = clamp(c * 2.4, 0, 1);
    const padX = 14, bw = Math.max(88, String(text).length * (fontSize * 0.65) + padX * 2), bh = fontSize + 16;
    const g = el("g", {
      opacity: op.toFixed(3),
      transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ") rotate(" + (style === "arcade_hp" || style === "audit_scale" ? 0 : rot) + ") scale(" + sc.toFixed(3) + ")",
    });
    if (style === "sticker") {
      g.appendChild(el("rect", { x: (-bw / 2 + 4).toFixed(1), y: (-bh / 2 + 4).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: "#141413", stroke: "none" }));
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: color === "#facc15" ? "#facc15" : color, stroke: "#141413", "stroke-width": 2.4 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "letter-spacing": "0.05em", fill: color === "#facc15" ? "#141413" : "#ffffff" }, String(text).toUpperCase()));
    } else if (style === "arcade_hp") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 0, fill: "#0b1120", stroke: color, "stroke-width": 2.2 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "font-family": "ui-monospace,monospace", "letter-spacing": "0.06em", fill: color }, String(text).toUpperCase()));
    } else if (style === "doodle") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2 + 2).toFixed(1), width: bw.toFixed(1), height: (bh - 4).toFixed(1), rx: 3, fill: "#fde047", opacity: "0.9", stroke: "none" }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, fill: "#1e293b" }, String(text)));
    } else if (style === "audit_scale") {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 1, fill: "#1c1917", stroke: "none" }));
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: 4, height: bh.toFixed(1), fill: color, stroke: "none" }));
      g.appendChild(el("text", { x: 2, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 800, "letter-spacing": "0.07em", fill: "#faf8f5" }, String(text).toUpperCase()));
    } else {
      g.appendChild(el("rect", { x: (-bw / 2).toFixed(1), y: (-bh / 2).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 3, fill: dark ? "rgba(15,23,42,0.92)" : "#ffffff", stroke: color, "stroke-width": 2.4 }));
      g.appendChild(el("text", { x: 0, y: (fontSize * 0.34).toFixed(1), "text-anchor": "middle", "font-size": fontSize, "font-weight": 900, "letter-spacing": "0.08em", fill: color }, String(text).toUpperCase()));
    }
    parentSvg.appendChild(g);
    return g;
  }

  /**
   * Brief damped micro zoom-punch / impact tremor synced to beat onset (settles back to 1.0 cleanly!)
   */
  function microPunch(node, beatU, { cx = 0, cy = 0, punchScale = 1.05, shakePx = 2.4, clock = 0 } = {}) {
    if (!node) return;
    const c = clamp(beatU, 0, 1);
    const env = c > 0.01 && c < 0.55 ? Math.sin((c / 0.55) * Math.PI) * Math.exp(-c * 3.5) : 0;
    const sc = 1 + (punchScale - 1) * env;
    const dx = shakePx * env * Math.sin(clock * 46);
    if (node.__impPunchBase === undefined) node.__impPunchBase = (node.getAttribute("transform") || "").trim();
    const base = node.__impPunchBase;
    if (env > 0.005) {
      const tf = "translate(" + (cx + dx).toFixed(2) + "," + cy.toFixed(2) + ") scale(" + sc.toFixed(4) + ") translate(" + (-cx).toFixed(2) + "," + (-cy).toFixed(2) + ")";
      node.setAttribute("transform", base ? base + " " + tf : tf);
    } else if (base) {
      node.setAttribute("transform", base);
    } else {
      node.removeAttribute("transform");
    }
  }

  /**
   * Live Ticking Telemetry Pill (Zeigarnik progress / burn-rate anchor)
   */
  function liveTicker(parentSvg, { x = 24, y = 24, w = 216, h: th = 32, label = "STRANDED", valueText = "56.4 GB", color = "#fb5a6a", dark = true, clock = 0 } = {}) {
    const g = el("g", { transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")" });
    g.appendChild(el("rect", { x: 0, y: 0, width: w, height: th, rx: 2, fill: dark ? "rgba(15,23,42,0.9)" : "#ffffff", stroke: color, "stroke-width": 1.3 }));
    const ledOp = (0.45 + 0.55 * Math.abs(Math.sin(clock * 5.2))).toFixed(2);
    g.appendChild(el("circle", { cx: 12, cy: th / 2, r: 4, fill: color, opacity: ledOp }));
    const lEl = el("text", { x: 24, y: th / 2 + 4, "font-size": 10.5, "font-weight": 800, "letter-spacing": "0.06em", fill: dark ? "#cbd5e1" : "#475569" }, String(label).toUpperCase());
    const vEl = el("text", { x: w - 10, y: th / 2 + 4.5, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, "font-family": "ui-monospace,monospace", fill: color }, valueText);
    g.append(lEl, vEl);
    parentSvg.appendChild(g);
    fitText(lEl, Math.max(40, (w - 42) * 0.44), 7.5);
    fitText(vEl, Math.max(40, (w - 42) * 0.48), 8);
    return g;
  }

  const placeZone = (node, idx, vpId, u = 1, opts = {}) => placeSlot(node, idx, "chambers", vpId, u, opts);
  const connectZones = (pathEl, a, b, vpId, u = 1) => connectSlots(pathEl, a, b, "chambers", vpId, u);
  const cameraZone = (svgEl, idx, zoom, vpId) => cameraSlot(svgEl, idx, zoom, "chambers", vpId);

  function symbol(parentSvg, name, opts = {}) {
    return renderImpulseSymbol(el, parentSvg, name, opts);
  }

  return {
    NS: SVG_NS, VIEWPORTS: IMP_VIEWPORTS, LAYOUTS: IMP_LAYOUTS,
    el, h, getVp, assetUrl, fitText, symbol,
    clamp, lerp, invLerp, ease: easeInOut, easeOut, easeInOut, easeOutBack, spring, pulse, stagger,
    createStage, simCanvas, mountMedia, cutout, photoCard, spotlight, drawSankey, drawCutawayStack, renderCodeDiff,
    casualGauge, stampSlam, microPunch, liveTicker,
    mountBackdrop, placeSlot, placeZone, placeTitle, placeFooter, connectSlots, connectZones,
    reveal, drawPath, travel, focus, camera, cameraSlot, cameraZone, cameraFollow, count,
  };
}

function makeImpulseTimingState(api, { localT, dur, clock, wordMap, beatStarts, viewport = "desktop" }) {
  const bStarts = (Array.isArray(beatStarts) && beatStarts.length >= 2) ? beatStarts : [0.15, dur * 0.35, dur * 0.68];
  const nBeats = bStarts.length;
  const bEnds = bStarts.map((_, i) => (i < nBeats - 1 ? bStarts[i + 1] : dur));

  function wordTime(kw, fallbackBeatIdx = null) {
    const k = String(kw || "").normalize("NFKC").toLowerCase().replace(/[^\\p{L}\\p{N}]/gu, "");
    let ts = wordMap ? wordMap[k] : undefined;
    if (ts === undefined && wordMap && k.length >= 2) {
      const pLen = Math.min(4, k.length);
      for (const wk of Object.keys(wordMap)) {
        if ((k.length >= 4 || /[^\\x00-\\x7f]/.test(k)) && (wk.startsWith(k.slice(0, pLen)) || k.startsWith(wk.slice(0, pLen)))) {
          ts = wordMap[wk]; break;
        }
      }
    }
    if (ts !== undefined) return ts;
    if (fallbackBeatIdx !== null && fallbackBeatIdx !== undefined) {
      return bStarts[api.clamp(Math.round(fallbackBeatIdx), 0, nBeats - 1)];
    }
    return null;
  }

  function cue(kw, durSec = 0.75, fallbackBeatIdx = null) {
    const ts = wordTime(kw, fallbackBeatIdx);
    if (ts === null) return 0;
    return api.easeOut(api.clamp((localT - ts) / Math.max(0.25, durSec), 0, 1));
  }
  function beat(idx, durSec = 0.85) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    return api.easeOut(api.clamp((localT - bStarts[i]) / Math.max(0.3, durSec), 0, 1));
  }
  function beatSpan(idx) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    return api.clamp((localT - bStarts[i]) / Math.max(0.8, bEnds[i] - bStarts[i]), 0, 1);
  }
  function beatFocus(idx, fadeSec = 0.55) {
    const i = api.clamp(Math.round(idx), 0, nBeats - 1);
    const enter = api.easeOut(api.clamp((localT - bStarts[i]) / Math.max(0.2, fadeSec), 0, 1));
    if (i === nBeats - 1) return enter;
    const leave = api.easeOut(api.clamp((localT - bEnds[i]) / Math.max(0.2, fadeSec), 0, 1));
    return api.clamp(enter * (1 - leave), 0, 1);
  }

  let activeBeat = 0;
  for (let i = nBeats - 1; i >= 0; i--) {
    if (localT >= bStarts[i]) { activeBeat = i; break; }
  }

  return {
    localT, dur, p: api.clamp(localT / Math.max(0.1, dur), 0, 1), clock,
    viewport: IMP_VIEWPORTS[viewport] ? viewport : "desktop",
    beatStarts: bStarts, beatCount: nBeats, activeBeat, wordTime, cue, beat, beatSpan, beatFocus,
  };
}

function createSmoothAudioClock(audioEl, durationSec, onTick) {
  let playing = false, smoothT = 0, lastPerf = 0, rafId = null, rate = 1;
  function step(now) {
    if (!playing) return;
    const dt = lastPerf ? Math.min(0.05, Math.max(0, (now - lastPerf) / 1000)) : 0.016;
    lastPerf = now;
    const activeRate = (audioEl && Number.isFinite(audioEl.playbackRate) && audioEl.playbackRate > 0) ? audioEl.playbackRate : rate;
    smoothT += dt * activeRate;
    if (audioEl && !audioEl.paused && Number.isFinite(audioEl.currentTime)) {
      const drift = audioEl.currentTime - smoothT;
      if (Math.abs(drift) > 0.14) smoothT = audioEl.currentTime;
      else smoothT += drift * 0.12;
    }
    if (smoothT >= durationSec) { smoothT = durationSec; onTick(smoothT); pause(); return; }
    onTick(smoothT);
    rafId = requestAnimationFrame(step);
  }
  function play() {
    if (playing) return;
    if (smoothT >= durationSec - 0.15) seek(0);
    playing = true; lastPerf = 0;
    if (audioEl) { try { audioEl.playbackRate = rate; audioEl.currentTime = smoothT; } catch (_) {} audioEl.play().catch(() => {}); }
    rafId = requestAnimationFrame(step);
  }
  function pause() {
    playing = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (audioEl) { try { audioEl.pause(); } catch (_) {} }
  }
  function seek(t) {
    smoothT = Math.max(0, Math.min(durationSec, t));
    if (audioEl) { try { audioEl.currentTime = smoothT; } catch (_) {} }
    onTick(smoothT);
  }
  function setRate(r) {
    rate = Math.max(0.5, Math.min(2.0, Number(r) || 1));
    if (audioEl) { try { audioEl.playbackRate = rate; } catch (_) {} }
  }
  return { play, pause, seek, setRate, getRate() { return rate; }, setDuration(d) { durationSec = d; }, isPlaying() { return playing; }, currentTime() { return smoothT; } };
}
`;

export function computeSceneBeatStarts({ scene, durationSec, chunks, wordMap }) {
  const sentStarts = new Map();
  for (const ch of chunks || []) {
    if (!sentStarts.has(ch.sent)) sentStarts.set(ch.sent, ch.s);
  }
  const nBeats = Math.max(2, Math.min(5, Array.isArray(scene?.beats) && scene.beats.length >= 2 ? scene.beats.length : Math.max(3, sentStarts.size || 3)));

  const lookupAnchor = (beatObj, defaultFrac) => {
    const raw = String(beatObj?.anchorWord || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    if (raw && wordMap?.[raw] !== undefined) return wordMap[raw];
    if (raw.length >= 2 && wordMap) {
      const pLen = Math.min(4, raw.length);
      for (const wk of Object.keys(wordMap)) {
        if ((raw.length >= 4 || /[^\x00-\x7f]/.test(raw)) && (wk.startsWith(raw.slice(0, pLen)) || raw.startsWith(wk.slice(0, pLen)))) {
          return wordMap[wk];
        }
      }
    }
    return Number((durationSec * defaultFrac).toFixed(3));
  };

  const starts = [];
  for (let i = 0; i < nBeats; i++) {
    const defaultFrac = i === 0 ? 0.02 : (i / nBeats) * 0.96;
    let t = sentStarts.has(i) ? Number(sentStarts.get(i).toFixed(3)) : lookupAnchor(scene?.beats?.[i], defaultFrac);
    if (i === 0) t = Number(Math.max(0.08, t).toFixed(3));
    else {
      const minT = starts[i - 1] + 1.1;
      const maxT = durationSec - (nBeats - i) * 0.9;
      if (t <= minT || t >= maxT) t = Number(Math.max(minT, Math.min(maxT, durationSec * defaultFrac)).toFixed(3));
    }
    starts.push(t);
  }
  return starts;
}
