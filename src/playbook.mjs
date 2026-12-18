/**
 * impulse/src/playbook.mjs — Impulse Clean-Room Directing, Multi-Dimension Quality Laws
 * & 11 Native Multi-Ratio Apache-2.0 Reference Shots (plus opt-in open-world)
 *
 * Zero third-party creator IP. Every native format adapts intentionally across
 * Desktop 16:9 (960x540), Tablet 4:3 (768x576), and Mobile 9:16 (540x960)
 * with zero awkward horizontal mobile cropping.
 */
import { IMPULSE_LAYOUTS } from "./motion-kit.mjs";
import { INTAKE_BUDGETS, normalizeIntakeBudget } from "./story-craft.mjs";

export const IMPULSE_CRAFT_PLAYBOOK = `IMPULSE FILMMAKING, HIGH-DETAIL & ANTI-SLOP CRAFT LAWS:
1. BEAT-LOCKED CINEMATOGRAPHY & IN-PLACE TRANSFORMATION (SHOW, DON'T LIST):
   - Beat 0 (Setup / Hook): Land the central focal anchor cleanly with immediate visual tension or contrast.
   - Beat 1..N-1 (Mechanism Deep-Dive): Transform the scene IN PLACE in sync with spoken narration — draw exact curves with axis scales, step latency waterfalls into code diffs, split proportional flows, simulate real memory/queue dynamics in Canvas2D, sweep clause highlighters, or explode 2.5D strata with internal detail!
   - Final Beat (Payoff / Verdict): Land the decisive verified outcome with spring settle while keeping continuous 60fps physical motion alive through t=96%! On the final scene's last beat, deliver an unmistakable unified payoff (centered verdict lockup or \`dimAfter: false\` synthesis — NEVER leave 70% of the final frame ghosted with only a tiny floating fragment).
2. HIGH CONCRETE DETAIL, ZERO AI SLOP (3-LAYER EDITORIAL DEPTH):
   - NEVER render sparse, empty, generic diagrams OR buzzword-stuffed bullet walls! Build EVERY scene with 3 deliberate visual layers:
     * Schematic Ground Layer (15-28% contrast): domain-authentic grid ticks, scale bars, axis indices, subtle cross-section hairlines, coordinate registers.
     * Concrete Evidence & Annotation Layer (75-90% contrast): exact numbers, units, named sub-components, real parameters/thresholds, concise 2-4 word callouts — EVERY critical fact spoken aloud is visibly anchored in the active beat (Mayer Dual-Coding)!
     * Primary Hero Focal Layer (100% contrast): ONE unmistakable dominant focal subject per beat, threaded by the film's recurring visual motif.
   - ANTI-SLOP RESTRAINT: Stick to disciplined paper + ink + max 2 semantic accents (no rainbow palettes, no emoji clutter, no vague placeholder text, no cartoon UI mockups when real \`assets\` exist).
3. NATIVE MULTI-RATIO CRAFT (11 NATIVE FORMATS — ZERO HORIZONTAL MOBILE CROPPING):
   - Non-Boxed & Hybrid (8): "editorial-poster", "media-spotlight", "incident-diff", "sankey-flow", "spatial-atlas", "canvas-sim", "clause-redline", "depth-cutaway"
   - Structured SVG Slots (3): "chambers", "hero-chart", "before-after"
   - ALWAYS design native uncropped geometry for Desktop 16:9 (960x540), Tablet 4:3 (768x576), AND Mobile 9:16 (540x960) cleanly above the subtitle fence (Desktop y<462, Tablet y<514, Mobile y<874)!
4. NATURAL 60FPS PHYSICS:
   - FORBIDDEN: NEVER write \`if (S.cue(...))\` or \`latch[\`. Drive every transform, clip, opacity, and path from continuous 0..1 floats!
5. EFFORTLESS 60-SECOND INTAKE & ATTENTION DISCIPLINE:
   - SINGLE-FOCAL-ZONE DISCIPLINE: Only ONE focal zone may be at \`opacity = 1.0\` per beat. Use \`api.focusLayer(groupEl, S, beatIdx, { dimOpacity: 0.20 })\` so earlier beats recede cleanly into calm visual context while the active beat takes center stage (for slot-placed SVG groups, wrap inner art in a child \`<g>\` and pass that child to \`api.focusLayer(..., { dimOpacity: 0.20, dy: 0 })\`).
   - ACTIVE WORD CEILING: Keep <= 18-22 active printed words (\`opacity >= 0.45\`) and <= 7-9 active labels on screen during any beat. Prefer crisp icons (\`api.symbol\`), geometry, live motion, and 2-4 word callouts over prose sentences!
   - MUSEUM-GRADE BESPOKE ART WITH ZERO REFLOW BOILERPLATE: For hybrid scenes (\`editorial-poster\`, \`depth-cutaway\`, \`canvas-sim\`, \`incident-diff\`, \`clause-redline\`, \`sankey-flow\`), use \`api.composeScene(root, ...)\` for stage chrome and \`api.artPanel(sc.bodyG, { vbW, vbH })\` to draw each custom editorial illustration ONCE in fixed local coordinates (positioning it across 16:9 / 4:3 / 9:16 in 1 line via \`panel.place({ x, y, w, h, u })\`, with \`api.focusLayer(panel.g, S, beatIdx, { dy: 0 })\`). NEVER waste 300 lines recalculating per-element \`setAttribute("x/y/w/h")\` across viewports, and NEVER shrink artwork into stick figures, clipart boxes, or corporate flowcharts — invest 100% of your craft in rich, tactile, layered physical illustrations (150–320+ SVG paths/shapes)!
   - MICRO-FOLEY ACCENT CUES: Optionally call \`api.sfxCue(S, "stamp" | "chime" | "tick" | "pop" | "paper" | "chalk" | "shutter", beatStartSec)\` on 1-2 key reveal moments (never spam every frame).`;

export const LAYOUT_REFERENCE_SHOTS = {
  chambers: `APACHE-2.0 REFERENCE SHOT ("chambers" — 3 equal chambers, x:-126..126, y:-108..108, with Single-Focal-Zone api.focusLayer):
function ref_chambers(root, api) {
  const L = "chambers";
  const svg = api.el("svg", { viewBox: "0 0 960 540", style: "width:100%;height:100%;display:block" });
  root.appendChild(svg);
  const bg = api.mountBackdrop(svg, { fill: "#f5edd9" });
  const link01 = api.el("path", { fill: "none", stroke: "#d49a45", "stroke-width": 4, "stroke-linecap": "round" });
  const link12 = api.el("path", { fill: "none", stroke: "#3b7a57", "stroke-width": 4, "stroke-linecap": "round" });
  const p01 = api.el("circle", { r: 5.5, fill: "#d49a45" }), p12 = api.el("circle", { r: 5.5, fill: "#3b7a57" });
  const zTitle = api.el("g"), zFooter = api.el("g");
  zTitle.appendChild(api.el("text", { x: 0, y: 0, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#1f2937" }, "1 · Cutaway Flow"));
  zFooter.appendChild(api.el("text", { x: 0, y: 0, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "#2b6f78" }, "Key verified summary"));
  const s0 = api.el("g"), s1 = api.el("g"), s2 = api.el("g");
  const g0 = api.el("g"), g1 = api.el("g"), g2 = api.el("g");
  g0.append(api.el("rect", { x: -120, y: -102, width: 240, height: 204, rx: 4, fill: "#fffdf8", stroke: "#d49a45", "stroke-width": 2 }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#1f2937" }, "Input Stage"));
  g1.append(api.el("rect", { x: -120, y: -102, width: 240, height: 204, rx: 4, fill: "#fffdf8", stroke: "#2b6f78", "stroke-width": 2 }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#1f2937" }, "Core Engine"));
  g2.append(api.el("rect", { x: -120, y: -102, width: 240, height: 204, rx: 4, fill: "#fffdf8", stroke: "#3b7a57", "stroke-width": 2 }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#1f2937" }, "Verified Output"));
  s0.appendChild(g0); s1.appendChild(g1); s2.appendChild(g2);
  svg.append(link01, link12, s0, s1, s2, p01, p12, zTitle, zFooter);
  return {
    update(S) {
      const vp = S.viewport || "desktop";
      bg.update(vp);
      const b0 = S.beat(0, 0.85), sp0 = S.beatSpan(0), b1 = S.beat(1, 0.9), f1 = S.beatFocus(1, 0.6), b2 = S.beat(2, 0.9), sp2 = S.beatSpan(2);
      api.placeTitle(zTitle, L, vp, b0);
      api.placeSlot(s0, 0, L, vp, b0);
      api.placeSlot(s1, 1, L, vp, b1, { scaleFrom: 0.94 });
      api.placeSlot(s2, 2, L, vp, b2, { back: 1.2 });
      api.focusLayer(g0, S, 0, { dimOpacity: 0.20, dy: 0 });
      api.focusLayer(g1, S, 1, { dimOpacity: 0.20, dy: 0 });
      api.focusLayer(g2, S, 2, { dimOpacity: 0.20, dy: 0 });
      api.placeFooter(zFooter, L, vp, b2);
      api.connectSlots(link01, 0, 1, L, vp, api.easeOut(api.clamp(sp0 * 1.4, 0, 1)));
      api.connectSlots(link12, 1, 2, L, vp, api.easeOut(api.clamp(sp2 * 1.4, 0, 1)));
      api.travel(link01, p01, S.clock * 0.55, { opacity: b1 });
      api.travel(link12, p12, S.clock * 0.62 + 0.2, { opacity: b2 });
      api.cameraSlot(svg, 1, 1 + (vp === "mobile" ? 0.04 : 0.1) * f1, L, vp);
    }
  };
}`,

  "hero-chart": `APACHE-2.0 REFERENCE SHOT ("hero-chart" — Slot 0 wide plot x:-240..240, y:-140..140 + Slot 1 & 2 callout cards x:-150..150, y:-63..63):
function ref_heroChart(root, api) {
  const L = "hero-chart";
  const svg = api.el("svg", { viewBox: "0 0 960 540", style: "width:100%;height:100%;display:block" });
  root.appendChild(svg);
  const bg = api.mountBackdrop(svg, { fill: "#121720", frameStroke: "rgba(148,163,184,0.24)" });
  const link01 = api.el("path", { fill: "none", stroke: "#38bdf8", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
  const link02 = api.el("path", { fill: "none", stroke: "#2dd4bf", "stroke-width": 2.5 });
  const dot = api.el("circle", { r: 5, fill: "#2dd4bf" });
  const zTitle = api.el("g"), zFooter = api.el("g");
  const s0 = api.el("g"), s1 = api.el("g"), s2 = api.el("g");
  const curve = api.el("path", { d: "M -190 90 Q -40 80, 190 -85", fill: "none", stroke: "#f59e0b", "stroke-width": 4, "stroke-linecap": "round" });
  const cursor = api.el("circle", { r: 6.5, fill: "#fbbf24" });
  s0.append(api.el("rect", { x: -236, y: -136, width: 472, height: 272, rx: 4, fill: "rgba(248,250,252,0.05)", stroke: "#38bdf8", "stroke-width": 1.6 }), curve, cursor);
  const kpiTxt = api.el("text", { x: 0, y: 12, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "#2dd4bf" }, "0%");
  s2.append(api.el("rect", { x: -146, y: -59, width: 292, height: 118, rx: 4, fill: "rgba(248,250,252,0.06)", stroke: "#2dd4bf", "stroke-width": 1.8 }), kpiTxt);
  svg.append(link01, link02, s0, s1, s2, dot, zTitle, zFooter);
  return {
    update(S) {
      const vp = S.viewport || "desktop";
      bg.update(vp);
      const b0 = S.beat(0, 0.85), b1 = S.beat(1, 0.9), sp1 = S.beatSpan(1), f1 = S.beatFocus(1, 0.6), b2 = S.beat(2, 0.9), sp2 = S.beatSpan(2);
      api.placeTitle(zTitle, L, vp, b0);
      api.placeSlot(s0, 0, L, vp, b0);
      api.placeSlot(s1, 1, L, vp, b1, { dx: 18, dy: 0 });
      api.placeSlot(s2, 2, L, vp, b2, { back: 1.25 });
      api.placeFooter(zFooter, L, vp, b2);
      api.connectSlots(link01, 0, 1, L, vp, b1);
      api.connectSlots(link02, 0, 2, L, vp, b2);
      api.travel(link02, dot, S.clock * 0.55, { opacity: b2 });
      const cProg = api.easeInOut(api.clamp(sp1 * 1.15, 0, 1));
      api.drawPath(curve, cProg);
      api.travel(curve, cursor, Math.max(0.01, cProg), { opacity: b1 });
      kpiTxt.textContent = api.count(api.clamp(sp2 * 1.3, 0, 1), 0, 97, 0) + "/100";
      api.cameraSlot(svg, 0, 1 + 0.09 * f1, L, vp);
    }
  };
}`,

  "before-after": `APACHE-2.0 REFERENCE SHOT ("before-after" — Slot 0 Before x:-180..180, y:-120..120 | Slot 1 After x:-180..180, y:-120..120 | Slot 2 Delta Bar x:-220..220, y:-34..34, with Single-Focal-Zone api.focusLayer):
function ref_beforeAfter(root, api) {
  const L = "before-after";
  const svg = api.el("svg", { viewBox: "0 0 960 540", style: "width:100%;height:100%;display:block" });
  root.appendChild(svg);
  const bg = api.mountBackdrop(svg, { fill: "#faf5e8" });
  const link01 = api.el("path", { fill: "none", stroke: "#0f766e", "stroke-width": 4, "stroke-linecap": "round" });
  const tok = api.el("circle", { r: 6, fill: "#0f766e" });
  const zTitle = api.el("g"), zFooter = api.el("g");
  const s0 = api.el("g"), s1 = api.el("g"), s2 = api.el("g");
  const g0 = api.el("g"), g1 = api.el("g"), g2 = api.el("g");
  g0.append(api.el("rect", { x: -176, y: -116, width: 352, height: 232, rx: 4, fill: "#fffdf8", stroke: "#dc2626", "stroke-width": 2 }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "#dc2626" }, "Before · 70% Wasted"));
  g1.append(api.el("rect", { x: -176, y: -116, width: 352, height: 232, rx: 4, fill: "#fffdf8", stroke: "#0f766e", "stroke-width": 2 }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "#0f766e" }, "After · <4% Waste"));
  g2.append(api.el("rect", { x: -216, y: -32, width: 432, height: 64, rx: 4, fill: "#1c1917" }), api.el("text", { x: 0, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#ffffff" }, "3.5x Live Throughput"));
  s0.appendChild(g0); s1.appendChild(g1); s2.appendChild(g2);
  svg.append(link01, s0, s1, s2, tok, zTitle, zFooter);
  return {
    update(S) {
      const vp = S.viewport || "desktop";
      bg.update(vp);
      const b0 = S.beat(0, 0.85), b1 = S.beat(1, 0.9), sp1 = S.beatSpan(1), f1 = S.beatFocus(1, 0.6), b2 = S.beat(2, 0.9);
      api.placeTitle(zTitle, L, vp, b0);
      api.placeSlot(s0, 0, L, vp, b0, { dx: -16, dy: 0 });
      api.placeSlot(s1, 1, L, vp, b1, { dx: 16, dy: 0, scaleFrom: 0.95 });
      api.placeSlot(s2, 2, L, vp, b2, { dy: 14, back: 1.25 });
      api.focusLayer(g0, S, 0, { dimOpacity: 0.20, dy: 0 });
      api.focusLayer(g1, S, 1, { dimOpacity: 0.20, dy: 0 });
      api.focusLayer(g2, S, 2, { dimOpacity: 0.20, dy: 0 });
      api.placeFooter(zFooter, L, vp, b2);
      api.connectSlots(link01, 0, 1, L, vp, api.easeOut(api.clamp(sp1 * 1.4, 0, 1)));
      api.travel(link01, tok, S.clock * 0.58, { opacity: b1 });
      api.cameraSlot(svg, 1, 1 + 0.09 * f1, L, vp);
    }
  };
}`,

  "editorial-poster": `APACHE-2.0 REFERENCE SHOT ("editorial-poster" — ZERO BOXES! Full-bleed Swiss magazine typography + hairline rules + oversized KPI + Single-Focal-Zone api.focusLayer):
function ref_editorialPoster(root, api) {
  const st = api.createStage(root, { fill: "#faf8f5", color: "#141413" });
  const kicker = api.h("div", "position:absolute;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0f766e;", "WEEKLY STATUS · ZERO CARD GRIDS");
  const head = api.h("div", "position:absolute;font-weight:900;letter-spacing:-0.03em;line-height:1.03;color:#141413;", "One bottleneck owns the whole ship date.");
  const kpiWrap = api.h("div", "position:absolute;");
  const kpiNum = api.h("div", "font-weight:900;line-height:1.06;letter-spacing:-0.04em;color:#e11d48;", "0%");
  const kpiCap = api.h("div", "font-size:13px;font-weight:700;color:#475569;margin-top:16px;", "Latency variance locked by single stage");
  kpiWrap.append(kpiNum, kpiCap);
  const verdict = api.h("div", "position:absolute;border-left:4px solid #0f766e;padding-left:14px;font-size:16px;font-weight:700;line-height:1.35;color:#1c1917;", "Unblock that stage and release velocity doubles.");
  st.htmlLayer.append(kicker, head, kpiWrap, verdict);
  const rule = api.el("path", { fill: "none", stroke: "#1c1917", "stroke-width": 2 });
  const spark = api.el("path", { fill: "none", stroke: "#0f766e", "stroke-width": 3, "stroke-linecap": "round" });
  const dot = api.el("circle", { r: 5.5, fill: "#0f766e" });
  st.svg.append(rule, spark, dot);
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const mob = vp.id === "mobile", tab = vp.id === "tablet";
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.85), sp1 = S.beatSpan(1), b2 = S.beat(2, 0.85);
      const pad = mob ? 32 : tab ? 40 : 54;
      kicker.style.cssText = "position:absolute;left:" + pad + "px;top:" + (mob ? 62 : 44) + "px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0f766e;opacity:" + b0.toFixed(3);
      head.style.cssText = "position:absolute;left:" + pad + "px;top:" + (mob ? 92 : 76) + "px;width:" + (mob ? vp.w - pad * 2 : tab ? 400 : 520) + "px;font-size:" + (mob ? 40 : tab ? 38 : 48) + "px;font-weight:900;letter-spacing:-0.03em;line-height:1.04;color:#141413;";
      kpiWrap.style.cssText = "position:absolute;left:" + (mob ? pad : tab ? 470 : 620) + "px;top:" + (mob ? 316 : 96) + "px;width:" + (mob ? vp.w - pad * 2 : 280) + "px;";
      kpiNum.style.fontSize = (mob ? 88 : tab ? 74 : 96) + "px";
      kpiNum.textContent = api.count(api.clamp(sp1 * 1.4, 0, 1), 0, 74, 0) + "%";
      verdict.style.cssText = "position:absolute;left:" + pad + "px;top:" + (mob ? 590 : tab ? 390 : 352) + "px;width:" + (mob ? vp.w - pad * 2 : 520) + "px;border-left:4px solid #0f766e;padding-left:14px;font-size:" + (mob ? 18 : 16) + "px;font-weight:700;line-height:1.35;color:#1c1917;";
      api.focusLayer(head, S, 0, { dimOpacity: 0.20, dy: 16 });
      api.focusLayer(kpiWrap, S, 1, { dimOpacity: 0.20, dy: 14 });
      api.focusLayer(verdict, S, 2, { dimOpacity: 0.20, dy: 14 });
      const rY = mob ? 286 : tab ? 344 : 316;
      rule.setAttribute("d", "M " + pad + " " + rY + " L " + (vp.w - pad) + " " + rY);
      api.drawPath(rule, b0);
      const sx1 = mob ? pad : tab ? 470 : 620, sx2 = vp.w - pad, sy = mob ? 516 : 292;
      spark.setAttribute("d", "M " + sx1 + " " + (sy + 24) + " L " + (sx1 + (sx2 - sx1) * 0.35).toFixed(0) + " " + (sy + 18) + " L " + (sx1 + (sx2 - sx1) * 0.68).toFixed(0) + " " + (sy - 6) + " L " + sx2 + " " + (sy - 26));
      api.drawPath(spark, api.clamp(b1 * 0.6 + b2 * 0.4, 0, 1));
      api.travel(spark, dot, (S.clock * 0.48) % 1, { opacity: b1 });
    }
  };
}`,

  "media-spotlight": `APACHE-2.0 REFERENCE SHOT ("media-spotlight" — Real captured <img> asset + SVG mask spotlight + native Mobile ROI zoom + bottom dock):
function ref_mediaSpotlight(root, api) {
  const st = api.createStage(root, { fill: "#090d18", color: "#f8fafc" });
  const media = api.mountMedia(st, "hero_ui", { width: 1120, height: 760 });
  const badge = api.h("div", "position:absolute;background:rgba(9,13,24,0.92);border-left:3px solid #38bdf8;padding:10px 14px;color:#f8fafc;", "");
  const bTitle = api.h("div", "font-size:15px;font-weight:800;", "Real Captured Surface");
  const bSub = api.h("div", "font-size:12px;color:#cbd5e1;margin-top:3px;", "Zooming directly onto the live control.");
  badge.append(bTitle, bSub);
  st.htmlLayer.appendChild(badge);
  const pulseRing = api.el("circle", { r: 10, fill: "none", stroke: "#38bdf8", "stroke-width": 2.5 });
  media.maskSvg.appendChild(pulseRing);
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const mob = vp.id === "mobile";
      const b0 = S.beat(0, 0.75), b1 = S.beat(1, 0.85), b2 = S.beat(2, 0.85);
      const roiX = api.lerp(180, 620, api.easeInOut(b2)), roiY = api.lerp(190, 390, api.easeInOut(b2));
      const roiW = api.lerp(360, 320, b2), roiH = api.lerp(120, 150, b2);
      const zoom = api.lerp(1.0, mob ? 1.55 : 1.38, api.easeInOut(api.clamp(b1 * 0.65 + b2 * 0.35, 0, 1)));
      media.frameROI({ cx: roiX + roiW / 2, cy: roiY + roiH / 2, zoom, vpId: vp.id });
      api.spotlight(media.maskSvg, { id: "ref_ms_mask", width: 1120, height: 760, x: roiX, y: roiY, w: roiW, h: roiH, u: b1 });
      pulseRing.setAttribute("cx", (roiX + roiW - 22).toFixed(1));
      pulseRing.setAttribute("cy", (roiY + roiH / 2).toFixed(1));
      pulseRing.setAttribute("r", (8 + 6 * api.pulse(S.clock, 1.8, 0, 1)).toFixed(1));
      pulseRing.setAttribute("opacity", (b1 * 0.9).toFixed(3));
      bTitle.textContent = b2 > 0.45 ? "Verified Outcome in Context" : b1 > 0.35 ? "Spotlight Focus on Active Region" : "Full Real Screenshot Overview";
      badge.style.cssText = mob
        ? "position:absolute;left:24px;right:24px;top:736px;background:rgba(9,13,24,0.94);border-left:3px solid #38bdf8;padding:12px 14px;color:#f8fafc;opacity:" + b0.toFixed(3)
        : "position:absolute;left:28px;top:24px;max-width:340px;background:rgba(9,13,24,0.92);border-left:3px solid #38bdf8;padding:10px 14px;color:#f8fafc;opacity:" + b0.toFixed(3);
    }
  };
}`,

  "incident-diff": `APACHE-2.0 REFERENCE SHOT ("incident-diff" — Split latency waterfall + syntax-highlighted code diff; pan-rail above wrapped diff on Mobile 9:16):
function ref_incidentDiff(root, api) {
  const st = api.createStage(root, { fill: "#0b1120", color: "#e2e8f0" });
  const hdr = api.h("div", "position:absolute;font-family:ui-monospace,monospace;font-size:12px;font-weight:700;color:#38bdf8;", "POSTMORTEM TRACE · P99 REGRESSION");
  const diffBox = api.h("div", "position:absolute;background:#0f172a;border:1px solid #1e293b;border-radius:3px;padding:10px 12px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.5;");
  st.htmlLayer.append(hdr, diffBox);
  const diffLines = [
    { n: "41", t: "async function fetchPool(req) {", kind: "ctx" },
    { n: "42", t: "-  const conn = await pool.acquire({ timeout: 0 });", kind: "del" },
    { n: "42", t: "+  const conn = await pool.acquire({ timeout: 250 });", kind: "add" },
    { n: "43", t: "   return conn.query(req.sql);", kind: "ctx" },
  ];
  const spans = [
    { name: "Ingress", ms: 22, c: "#38bdf8" },
    { name: "Pool Wait", ms: 480, c: "#e11d48" },
    { name: "SQL Exec", ms: 34, c: "#2dd4bf" },
  ];
  const scanLine = api.el("line", { stroke: "#fbbf24", "stroke-width": 2, "stroke-dasharray": "4 4" });
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const mob = vp.id === "mobile";
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.85), b2 = S.beat(2, 0.85);
      const pad = mob ? 24 : 36;
      hdr.style.cssText = "position:absolute;left:" + pad + "px;top:" + (mob ? 52 : 34) + "px;font-family:ui-monospace,monospace;font-size:12px;font-weight:700;color:#38bdf8;opacity:" + b0.toFixed(3);
      diffBox.style.cssText = mob
        ? "position:absolute;left:24px;right:24px;top:418px;background:#0f172a;border:1px solid #1e293b;border-radius:3px;padding:12px;font-family:ui-monospace,monospace;font-size:11.5px;line-height:1.55;opacity:" + b1.toFixed(3)
        : "position:absolute;left:" + Math.round(vp.w * 0.46) + "px;right:" + pad + "px;top:92px;background:#0f172a;border:1px solid #1e293b;border-radius:3px;padding:12px 14px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.6;opacity:" + b1.toFixed(3);
      api.renderCodeDiff(diffBox, { filename: "db/pool.ts", badge: b2 > 0.4 ? "FIXED -88% P99" : "ROOT CAUSE", lines: diffLines, diffU: b1, fixU: b2 });
      st.svg.innerHTML = "";
      const wfX = pad, wfY = mob ? 104 : 96, wfW = mob ? vp.w - pad * 2 : Math.round(vp.w * 0.39);
      spans.forEach((sp, idx) => {
        const y = wfY + idx * 72;
        const barW = Math.max(24, (sp.ms / 520) * (wfW - 20)) * (idx === 1 ? api.lerp(1, 0.14, b2) : 1) * api.stagger(b0, idx, spans.length);
        st.svg.appendChild(api.el("text", { x: wfX, y: y + 14, "font-size": 12.5, "font-weight": 700, fill: "#cbd5e1" }, sp.name));
        st.svg.appendChild(api.el("rect", { x: wfX, y: y + 22, width: barW.toFixed(1), height: 22, rx: 2, fill: idx === 1 && b2 > 0.5 ? "#10b981" : sp.c }));
        const msNow = idx === 1 ? Math.round(api.lerp(sp.ms, 52, b2)) : sp.ms;
        st.svg.appendChild(api.el("text", { x: wfX + barW + 8, y: y + 38, "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, msNow + "ms"));
      });
      const sx = wfX + ((S.clock * 90) % wfW);
      scanLine.setAttribute("x1", sx.toFixed(1)); scanLine.setAttribute("x2", sx.toFixed(1));
      scanLine.setAttribute("y1", wfY); scanLine.setAttribute("y2", wfY + 210);
      st.svg.appendChild(scanLine);
    }
  };
}`,

  "sankey-flow": `APACHE-2.0 REFERENCE SHOT ("sankey-flow" — Proportional SVG ribbons rotating natively 90 degrees top-to-bottom on Mobile 9:16):
function ref_sankeyFlow(root, api) {
  const st = api.createStage(root, { fill: "#faf7f2", color: "#1c1917" });
  const flows = [
    { label: "Gross Margin", val: 58, color: "#0f766e", note: "Net retained" },
    { label: "GPU Compute", val: 24, color: "#d97706", note: "Inference" },
    { label: "Storage & Edge", val: 11, color: "#0284c7", note: "CDN + R2" },
    { label: "Payment Fees", val: 7, color: "#e11d48", note: "Billing" },
  ];
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const b0 = S.beat(0, 0.85), b1 = S.beat(1, 0.9), b2 = S.beat(2, 0.9);
      api.drawSankey(st.svg, {
        title: "Unit Economics per $100 Seat",
        subtitle: "Proportional flow adapts natively across 16:9, 4:3, and 9:16",
        totalValue: 100, unitPrefix: "$", sourceLabel: "Revenue",
        flows, vpId: vp.id, uSrc: b0, uRib: b1, uEnd: b2, clock: S.clock,
      });
    }
  };
}`,

  "spatial-atlas": `APACHE-2.0 REFERENCE SHOT ("spatial-atlas" — Zoomable 2D 1600x900 quadrant plane + continuous camera glide, clean corners with zero mini-map clutter):
function ref_spatialAtlas(root, api) {
  const st = api.createStage(root, { fill: "#f8fafc", color: "#0f172a", customViewBox: true });
  const worldSvg = st.svg;
  const pts = [
    { x: 340, y: 650, r: 22, c: "#94a3b8", n: "Static Slides" },
    { x: 640, y: 520, r: 24, c: "#64748b", n: "Fixed MP4" },
    { x: 1180, y: 240, r: 34, c: "#0f766e", n: "Impulse Native" },
  ];
  worldSvg.appendChild(api.el("line", { x1: 120, y1: 450, x2: 1480, y2: 450, stroke: "#cbd5e1", "stroke-width": 2, "stroke-dasharray": "8 6" }));
  worldSvg.appendChild(api.el("line", { x1: 800, y1: 90, x2: 800, y2: 810, stroke: "#cbd5e1", "stroke-width": 2, "stroke-dasharray": "8 6" }));
  const route = api.el("path", { d: "M 340 650 Q 740 580, 1180 240", fill: "none", stroke: "#0f766e", "stroke-width": 5, "stroke-linecap": "round" });
  const mover = api.el("circle", { r: 8, fill: "#f59e0b" });
  worldSvg.append(route, mover);
  pts.forEach((p) => {
    worldSvg.appendChild(api.el("circle", { cx: p.x, cy: p.y, r: p.r, fill: p.c, opacity: 0.9 }));
    worldSvg.appendChild(api.el("text", { x: p.x, y: p.y + p.r + 24, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "#0f172a" }, p.n));
  });
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.9), b2 = S.beat(2, 0.9);
      api.drawPath(route, api.clamp(b1 * 0.7 + b2 * 0.3, 0, 1));
      api.travel(route, mover, (S.clock * 0.42) % 1, { opacity: b1 });
      const cx = api.lerp(api.lerp(800, 520, b1), 1160, api.easeInOut(b2));
      const cy = api.lerp(api.lerp(450, 560, b1), 270, api.easeInOut(b2));
      const zoom = api.lerp(1.0, 1.85, api.easeInOut(api.clamp(b1 * 0.45 + b2 * 0.55, 0, 1)));
      api.cameraFollow(worldSvg, { cx, cy, zoom, mobileZoom: zoom * 0.9, worldW: 1600, worldH: 900, viewport: vp.id });
    }
  };
}`,

  "canvas-sim": `APACHE-2.0 REFERENCE SHOT ("canvas-sim" — Deterministic 60fps Canvas2D simulation + live SVG metric curve; 1:1 square sim on Mobile 9:16):
function ref_canvasSim(root, api) {
  const st = api.createStage(root, { fill: "#0b1120", color: "#f8fafc" });
  const title = api.h("div", "position:absolute;font-size:19px;font-weight:800;color:#f8fafc;", "Deterministic Queue Simulation");
  const kpi = api.h("div", "position:absolute;font-family:ui-monospace,monospace;font-size:14px;font-weight:700;color:#2dd4bf;", "Throughput: 0 req/s");
  st.htmlLayer.append(title, kpi);
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const mob = vp.id === "mobile";
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.85), b2 = S.beat(2, 0.85);
      const pad = mob ? 28 : 40;
      const simX = pad, simY = mob ? 104 : 84, simW = mob ? vp.w - pad * 2 : Math.round(vp.w * 0.54), simH = mob ? 420 : 326;
      title.style.cssText = "position:absolute;left:" + pad + "px;right:" + pad + "px;top:" + (mob ? 52 : 34) + "px;font-size:19px;font-weight:800;color:#f8fafc;opacity:" + b0.toFixed(3);
      kpi.style.cssText = "position:absolute;left:" + (mob ? pad : simX + simW + 24) + "px;right:" + pad + "px;top:" + (mob ? 548 : 88) + "px;font-family:ui-monospace,monospace;font-size:13px;font-weight:700;line-height:1.35;color:#2dd4bf;opacity:" + b1.toFixed(3);
      const rps = Math.round(api.lerp(120, 840, b2));
      kpi.textContent = "Throughput: " + rps + " req/s · Drop: " + (b2 > 0.5 ? "0.0%" : "14.2%");
      api.simCanvas(st, {
        x: simX, y: simY, w: simW, h: simH, bg: "#0f172a", border: "1px solid #1e293b",
        draw(ctx, cw, ch) {
          const n = 48;
          for (let i = 0; i < n; i++) {
            const lane = i % 6;
            const speed = api.lerp(0.22, 0.62, b2);
            const px = ((i * 0.13 + S.clock * speed) % 1) * (cw - 24) + 12;
            const py = (lane + 0.5) * (ch / 6) + Math.sin(S.clock * 3 + i) * api.lerp(14, 3, b2);
            ctx.fillStyle = b2 > 0.45 ? "#2dd4bf" : (i % 4 === 0 ? "#fb7185" : "#38bdf8");
            ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
      st.svg.innerHTML = "";
      const cx = mob ? pad : simX + simW + 24, cy = mob ? 592 : 140, cw = mob ? vp.w - pad * 2 : vp.w - cx - pad, ch = mob ? 220 : 268;
      st.svg.appendChild(api.el("rect", { x: cx, y: cy, width: cw, height: ch, rx: 3, fill: "rgba(15,23,42,0.85)", stroke: "#334155" }));
      const curve = api.el("path", { d: "M " + (cx + 16) + " " + (cy + ch - 26) + " Q " + (cx + cw * 0.45).toFixed(0) + " " + (cy + ch - 36) + ", " + (cx + cw - 16) + " " + (cy + 28), fill: "none", stroke: "#2dd4bf", "stroke-width": 3.5 });
      api.drawPath(curve, api.clamp(b1 * 0.5 + b2 * 0.5, 0.05, 1));
      st.svg.appendChild(curve);
    }
  };
}`,

  "clause-redline": `APACHE-2.0 REFERENCE SHOT ("clause-redline" — Editorial paper clause + amber highlighter sweeps + cascading IF/THEN decision tree):
function ref_clauseRedline(root, api) {
  const st = api.createStage(root, { fill: "#f7f3ea", color: "#1c1917" });
  const sheet = api.h("div", "position:absolute;background:#ffffff;border:1px solid #d6d3d1;border-radius:2px;padding:18px 20px;box-shadow:0 4px 16px rgba(28,25,23,0.06);");
  const secTag = api.h("div", "font-size:11px;font-weight:800;letter-spacing:0.1em;color:#0f766e;text-transform:uppercase;", "APACHE-2.0 · SECTION 3");
  const quote = api.h("p", "margin:10px 0 0;font-family:Georgia,serif;font-size:15px;line-height:1.55;color:#1c1917;");
  const hl = api.h("span", "padding:1px 4px;border-radius:2px;", "explicit patent grant + commercial redistribution");
  quote.append("Each contributor grants ", hl, " without copyleft contagion.");
  sheet.append(secTag, quote);
  const tree = api.h("div", "position:absolute;display:flex;flex-direction:column;gap:12px;");
  const bIf = api.h("div", "border-left:4px solid #d97706;padding:8px 12px;background:#fffbeb;font-size:13.5px;font-weight:700;color:#78350f;", "IF you embed Impulse inside a commercial product");
  const bThen = api.h("div", "border-left:4px solid #0f766e;padding:8px 12px;background:#f0fdfa;font-size:13.5px;font-weight:700;color:#115e59;", "THEN keep NOTICE + ship closed-source extensions freely");
  tree.append(bIf, bThen);
  st.htmlLayer.append(sheet, tree);
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const mob = vp.id === "mobile";
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.85), b2 = S.beat(2, 0.85);
      const pad = mob ? 28 : 44;
      sheet.style.cssText = mob
        ? "position:absolute;left:28px;right:28px;top:92px;background:#ffffff;border:1px solid #d6d3d1;border-radius:2px;padding:20px;opacity:" + b0.toFixed(3)
        : "position:absolute;left:" + pad + "px;top:88px;width:" + Math.round(vp.w * 0.44) + "px;background:#ffffff;border:1px solid #d6d3d1;border-radius:2px;padding:20px;opacity:" + b0.toFixed(3);
      hl.style.background = "linear-gradient(90deg, rgba(251,191,36,0.55) " + Math.round(b1 * 100) + "%, transparent " + Math.round(b1 * 100) + "%)";
      tree.style.cssText = mob
        ? "position:absolute;left:28px;right:28px;top:404px;display:flex;flex-direction:column;gap:14px;"
        : "position:absolute;left:" + Math.round(vp.w * 0.53) + "px;right:" + pad + "px;top:112px;display:flex;flex-direction:column;gap:16px;";
      bIf.style.opacity = b1.toFixed(3);
      bThen.style.opacity = b2.toFixed(3);
      bThen.style.transform = "translateY(" + api.lerp(12, 0, b2).toFixed(1) + "px)";
    }
  };
}`,

  "depth-cutaway": `APACHE-2.0 REFERENCE SHOT ("depth-cutaway" — Unboxed 2.5D exploded stack -> tall vertical orthographic cutaway on Mobile 9:16):
function ref_depthCutaway(root, api) {
  const st = api.createStage(root, { fill: "#f4f6f8", color: "#0f172a" });
  const strata = [
    { name: "Genre Director", detail: "11 native formats + shared identity", top: "#0f766e", side: "#115e59" },
    { name: "Hybrid 4-Layer Stage", detail: "Canvas + Media + HTML + SVG", top: "#0284c7", side: "#0369a1" },
    { name: "Acoustic Sync", detail: "Parallel TTS + Parakeet-MLX", top: "#d97706", side: "#b45309" },
    { name: "3-Viewport Chrome QA", detail: "16:9 + 4:3 + 9:16 auto-repair", top: "#1e293b", side: "#0f172a" },
  ];
  return {
    update(S) {
      const vp = st.update(S.viewport);
      const b0 = S.beat(0, 0.8), b1 = S.beat(1, 0.9), b2 = S.beat(2, 0.9);
      api.drawCutawayStack(st.svg, {
        title: "Impulse Exploded Architecture",
        strata, vpId: vp.id, uExp: api.easeOut(api.clamp(b0 * 0.35 + b1 * 0.65, 0, 1)), uFlow: b2, clock: S.clock,
      });
    }
  };
}`,

  "open-world": `APACHE-2.0 OPEN-WORLD REFERENCE SHOT ("open-world" — OPT-IN FREE FULL-BLEED 960x540 STAGE WITH 2D CAMERA-FOLLOW):
function ref_openWorld(root, api) {
  const svg = api.el("svg", { viewBox: "0 0 960 540", style: "width:100%;height:100%;display:block" });
  root.appendChild(svg);
  api.mountBackdrop(svg, { fill: "#f4efe3", bleed: true });
  const trunk = api.el("path", { d: "M 70 280 C 260 280, 320 150, 490 240 C 660 330, 740 190, 890 220", fill: "none", stroke: "#0f766e", "stroke-width": 7, "stroke-linecap": "round" });
  const branchErr = api.el("path", { d: "M 230 250 C 310 340, 390 360, 440 340", fill: "none", stroke: "#e11d48", "stroke-width": 4, "stroke-dasharray": "7 5" });
  const hub = api.el("g", { transform: "translate(490,240)" });
  hub.append(api.el("circle", { r: 42, fill: "#1e293b", stroke: "#d97706", "stroke-width": 3.5 }), api.el("text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "Core Hub"));
  const pkt1 = api.el("circle", { r: 7, fill: "#d97706" }), pkt2 = api.el("circle", { r: 7, fill: "#0f766e" });
  const lblL = api.el("text", { x: 165, y: 120, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#1e293b" }, "1 · Friction Source");
  const lblR = api.el("text", { x: 800, y: 120, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#0f766e" }, "3 · Verified Outcome");
  svg.append(trunk, branchErr, hub, pkt1, pkt2, lblL, lblR);
  return {
    update(S) {
      const vp = S.viewport || "desktop";
      const b0 = S.beat(0, 0.85), sp0 = S.beatSpan(0), b1 = S.beat(1, 0.9), sp1 = S.beatSpan(1), b2 = S.beat(2, 0.9), sp2 = S.beatSpan(2);
      api.reveal(lblL, b0);
      api.drawPath(branchErr, api.clamp(sp0 * 1.4, 0, 1));
      api.drawPath(trunk, api.clamp(0.28 * sp0 + 0.42 * sp1 + 0.30 * sp2, 0, 1));
      api.reveal(hub, b1, { back: 1.2 });
      api.reveal(lblR, b2);
      api.travel(trunk, pkt1, (S.clock * 0.45) % 1, { opacity: b1 });
      api.travel(trunk, pkt2, (S.clock * 0.45 + 0.5) % 1, { opacity: b2 });
      const cx = api.lerp(api.lerp(185, 485, api.easeInOut(b1)), 785, api.easeInOut(b2));
      const cy = api.lerp(api.lerp(255, 245, api.easeInOut(b1)), 235, api.easeInOut(b2));
      api.cameraFollow(svg, { cx, cy, zoom: 1 + 0.16 * S.beatFocus(1, 0.65), viewport: vp });
    }
  };
}`,
};

export function buildImpulseSceneContract(
  fnName,
  prefix,
  layoutId = "chambers",
  visualIdentity = null,
  vibe = "editorial",
  themeSpec = null,
  opts = {}
) {
  const lay = IMPULSE_LAYOUTS[layoutId] || IMPULSE_LAYOUTS.chambers;
  const isGaugeVibe = vibe === "doomscroll";
  const budgetKey = normalizeIntakeBudget(opts?.intakeBudget ?? "balanced");
  const cap = INTAKE_BUDGETS[budgetKey];
  const tl = themeSpec?.toneLock || null;
  const gaugeStyle = tl?.gaugeStyle || "telemetry";
  const gaugeDark = tl ? tl.dark : true;
  const patternNote = themeSpec?.backdropPattern && themeSpec.backdropPattern !== "none"
    ? `\n- Backdrop Material Pattern: pass \`pattern: "${themeSpec.backdropPattern}"\` to \`api.mountBackdrop(svg, { fill: "${themeSpec.backdrop}", frameStroke: "${themeSpec.frameStroke}", pattern: "${themeSpec.backdropPattern}" })\` (or render matching background craft inside \`.imp-bg\`) so this visual world feels 100% tactile and native!`
    : "";
  const intakeBlock = cap
    ? `\nCOGNITIVE INTAKE & CONCISE AUTHORING CONTRACT (INTAKE BUDGET = "${budgetKey.toUpperCase()}"):
- SINGLE-FOCAL-ZONE ATTENTION: Call \`api.focusLayer(el, S, beatIdx, { dimOpacity: 0.20, enterDur: 0.72, dimDur: 0.55, dy: 12 })\` on each beat's group so ONLY ONE zone is at full brightness per beat while earlier beats recede cleanly to ~0.20 opacity (for slot-placed SVG groups, wrap inner content in a child \`<g>\` and pass \`dy: 0\` so \`api.placeSlot\` owns responsive slot transforms).
- ACTIVE WORD & LABEL CEILING (AUDITED BY HEADLESS CHROME!): Keep <= ${cap.maxActiveWords} active printed words and <= ${cap.maxActiveLabels} active text labels (\`opacity >= 0.45\`) on screen during any beat. Prefer crisp 2-4 word labels, icons (\`api.symbol\`), and live geometry over prose sentences!
- TACTILE VFX & ACTION-SYNCED FOLEY (<2ms/frame): Call \`api.vfxAtmosphere(st.svg, { themeId: "${themeSpec?.id || ""}", vpId: vp.id, dark: ${gaugeDark}, accent: "${tl?.accentPrimary || "#0f766e"}" })\` for subtle world surface grain/vignette, layer 1-2 tasteful VFX (\`api.vfxParticles(fxG, { id, x, y, mode: "motes"|"spray"|"burst"|"trail", count: 14, color, u, clock })\`, \`api.vfxRipple(fxG, { id, cx, cy, u, color })\`, \`api.vfxSweep(fxG, { id, x, y, w, h, u, mode: "highlight"|"ink"|"scan", color })\`, or \`api.vfxParallax(layerG, S, { depth: 0.45 })\` — never covering text!), and sync 1-2 hero beats with \`api.sfxCue(S, "brush"|"sparkle"|"click_soft"|"swell"|"stamp"|"chime"|"paper"|"chalk"|"shutter", beatStartSec, { gain: 0.65 })\`.
- ZERO BOILERPLATE, LUSH BESPOKE EDITORIAL ILLUSTRATION: Use \`const sc = api.composeScene(root, { fill, color, dark, themeId: "${themeSpec?.id || ""}", accent: "${tl?.accentPrimary || "#0f766e"}", kicker, title, verdict? })\` + \`const p = api.artPanel(sc.bodyG, { vbW, vbH, clip: true })\` (optional \`clip: true\`) so you draw each bespoke illustration ONCE in fixed local coordinates (no 300-line per-element \`setAttribute\` reflow loops!) and place it cleanly across Desktop/Tablet/Mobile with 1 \`p.place({ x, y, w, h, u })\` call (pass \`p.g\` to \`api.focusLayer(p.g, S, beatIdx, { dy: 0 })\`). When drawing arrows or connectors BETWEEN two artPanels, ALWAYS call \`panelA.place(...)\` and \`panelB.place(...)\` FIRST in \`update(S)\`, then compute exact endpoints via \`const a = panelA.toStage(lx, ly); const b = panelB.toStage(lx, ly);\` so connectors lock onto exact anchors across Desktop/Tablet/Mobile and NEVER slash across any text label! Invest 100% of your craft in rich, painterly, tactile illustrations (layered curves, shading, realistic vessels/props/landscapes, 150–320+ SVG shapes/paths) — NEVER draw sparse stick figures, clipart icons inside rectangles, or corporate flowchart boxes!
- ZERO SLASHED TEXT OR OVERFLOWING TAGS (AUDITED BY HEADLESS CHROME!): Route every arrow, voyage curve, and divider strictly AROUND text boxes (never crossing through text!), give polygon/path badge flags >= 14px horizontal padding beyond their text width, and on \`spatial-atlas\` keep every visible header/label at \`y >= 16\` and well inside the active camera window on Mobile 9:16!\n`
    : `\nATTENTION, VFX & MICRO-FOLEY PRIMITIVES:
- \`api.focusLayer(el, S, beatIdx, { dimOpacity: 0.20, enterDur: 0.72, dimDur: 0.55, dy: 12 })\` smoothly spotlights the active beat and dims prior beats.
- Layer 1-2 tactile 60fps VFX in a dedicated \`fxG\` group (\`api.vfxAtmosphere(st, { themeId, vpId, dark })\`, \`api.vfxParticles(fxG, { id, x, y, mode: "motes"|"spray"|"burst"|"trail", count: 14, color, u, clock })\`, \`api.vfxRipple(fxG, { id, cx, cy, u: S.beat(1, 0.9), color })\`, \`api.vfxSweep(fxG, { id, x, y, w, h, u: S.beat(0, 0.7), mode: "highlight"|"ink"|"scan", color })\`, \`api.vfxParallax(layerG, S, { depth: 0.45 })\`) + \`api.sfxCue(S, "brush"|"sparkle"|"click_soft"|"swell"|"stamp"|"chime"|"paper"|"chalk"|"shutter", beatStartSec, { gain: 0.65 })\` — zero text collisions.
- Keep scene code concise and idiomatic (140-240 lines).\n`;
  const vibeBlock = isGaugeVibe
    ? `\nSCROLL-STOPPING "DOOMSCROLL" VIBE & THEME-LOCKED GAUGE CONTRACT (ZERO OVERLAPS ON ALL 3 VIEWPORTS!):\n- Render the rock-steady, theme-matched gauge via \`api.casualGauge(svg, { x, y, w, h: 52, label, value01, states, valueText, style: "${gaugeStyle}", dark: ${gaugeDark}, clock: S.clock })\` in a DEDICATED clear header dock so it NEVER touches titles, charts, or borders (ZERO continuous vibration/shuttering!):\n  * Desktop 16:9 (960x540): top-right dock \`x: 700, y: 18, w: 236, h: 52\` (keep scene title left-aligned x<=670!)\n  * Tablet 4:3  (768x576): top-right dock \`x: 520, y: 16, w: 224, h: 52\` (keep scene title left-aligned x<=495!)\n  * Mobile 9:16 (540x960): dedicated top full-width strip \`x: 24, y: 20, w: 492, h: 52\` ABOVE the headline (start headline at y>=96!)\n- Add a theme-matched reaction stamp via \`api.stampSlam(svg, { text, x, y, color, rot: -5, u, fontSize: 14, style: "${gaugeStyle}", dark: ${gaugeDark} })\` in dedicated clean negative space (NEVER overlapping any text or panel border!), plus subtle \`api.microPunch(group, beatU, { cx, cy, punchScale: 1.045, shakePx: 1.8, clock: S.clock })\` or \`api.liveTicker(...)\` selectively on payoff beats while preserving crisp cognitive clarity!${tl?.gaugeGuidance ? `\n- World Congruence Rule: ${tl.gaugeGuidance}` : ""}${patternNote}\n`
    : `\nCLEAN FRAME & DISTRACTION-FREE CORNER DISCIPLINE:\n- Do NOT render a floating top-right \`api.casualGauge\` status meter box or a corner mini-map inset box — keep corners clean so the bespoke editorial illustration owns the stage!${vibe === "punchy" ? "\n- For punchy payoff beats, you may use subtle \`api.microPunch\` or one crisp inline \`api.stampSlam\` in dedicated negative space (never overlapping text or panel borders)." : ""}${patternNote}\n`;
  const isFinalScene = Boolean(opts?.isFinalScene);
  const endingArchetype = String(opts?.endingArchetype || "systems_zoomout");
  const finalSceneEndingBlock = isFinalScene
    ? `\nFINAL-SCENE NATIVE ENDING DISCIPLINE (ARCHETYPE = "${endingArchetype}" — ZERO VAGUE OR HALF-GHOSTED FINAL FRAMES!):\n- \`S.isFinalScene\` is true and \`S.endingResolve\` eases smoothly 0->1 across the closing beat of this final scene.\n- NEVER leave half the canvas stranded at 20% ghost opacity at t=96%! Either let \`api.focusLayer(el, S, beatIdx)\` automatically un-dim earlier layers back to 100% balanced clarity on the closing beat, OR intentionally clear secondary clutter completely to 0% opacity into calm negative space around one unified closing payoff.\n- Apply smooth ease-out deceleration so secondary animations settle into a composed, unmistakable visual hold ~0.5s before EOF (while keeping alive through p=96%).\n`
    : "";
  const idBlock = visualIdentity
    ? `\nSHARED FILM VISUAL IDENTITY (keep consistent across ALL scenes for unified documentary craft):\n- Header Style: ${visualIdentity.headerStyle || "Editorial uppercase kicker + bold display title"}\n- Chrome / Hairline Style: ${visualIdentity.chromeStyle || "Crisp 1-2px hairline dividers, <=3px corners, schematic ticks"}\n- Accent Primary: ${visualIdentity.accentPrimary || "#0f766e"} | Accent Secondary: ${visualIdentity.accentSecondary || "#d97706"}${visualIdentity.alertColor ? ` | Alert: ${visualIdentity.alertColor}` : ""}${visualIdentity.recurringMotif ? `\n- Recurring Visual Motif (carry this thread visibly in this scene!): ${visualIdentity.recurringMotif}` : ""}\n${intakeBlock}${vibeBlock}${finalSceneEndingBlock}`
    : `${intakeBlock}${vibeBlock}${finalSceneEndingBlock}`;

  if (lay.openCanvas) {
    return `STRICT IMPULSE OPEN-WORLD CONTRACT (LAYOUT = "open-world"):
1. Define ONE function: function ${fnName}(root, api) { ... return { update(S) { ... } }; }
   Available \`S\`: \`localT\`, \`dur\`, \`p\`, \`clock\`, \`viewport\` ("desktop" | "tablet" | "mobile"), \`S.beatStarts\`, \`S.beat(idx)\`, \`S.beatSpan(idx)\`, \`S.beatFocus(idx)\`, \`S.cue(kw, dur, fallbackBeat)\`.
   Available \`api\`: \`api.mountBackdrop\`, \`api.cameraFollow\`, \`api.focusLayer(el, S, beatIdx, opts)\`, \`api.sfxCue(S, name, cueSec, opts)\`, \`api.reveal\`, \`api.drawPath\`, \`api.travel\`, \`api.symbol\`, \`api.fitText\`.
2. Compose ONE full-bleed illustrated world inside \`x: 36..924, y: 44..448\` using \`api.mountBackdrop(svg, { fill, bleed: true })\` and \`api.cameraFollow(svg, { cx, cy, zoom, viewport: S.viewport })\`.
3. FORBIDDEN: NEVER write \`if (S.cue(...))\` or \`latch[\`. Prefix every id/url(#...) with "${prefix}". ZERO literal http://, https://, fetch(, new WebSocket(, XMLHttpRequest, data-theme=.${idBlock}
4. Return ONLY raw valid JavaScript defining \`function ${fnName}(root, api) { ... }\`. No markdown fences.`;
  }

  if (lay.hybrid) {
    return `STRICT IMPULSE NATIVE MULTI-RATIO HYBRID CONTRACT (LAYOUT = "${lay.id}" — ${lay.name}):
1. Define ONE function: function ${fnName}(root, api) { ... return { update(S) { ... } }; }
   Available \`S\`: \`localT\`, \`dur\`, \`p\`, \`clock\` (60fps), \`viewport\` ("desktop" | "tablet" | "mobile"), \`S.beatStarts\`, \`S.beatCount\`, \`S.activeBeat\`,
   \`S.beat(idx, dur=0.85)\`, \`S.beatSpan(idx)\`, \`S.beatFocus(idx)\`, \`S.cue(kw, dur=0.75, fallbackBeat)\`.
   Available \`api\`:
   - Zero-Boilerplate Hybrid Stage Shell + Local Art Panels (RECOMMENDED for lush, fast bespoke art!):
     * \`const sc = api.composeScene(root, { fill, color, dark, themeId, accent, kicker, title, serif?, header?, hairline?, verdict? })\` -> \`const { vp, mob, tab, body, b0, b1, b2 } = sc.update(S, { stamp?, verdict? })\` gives \`sc.st\`, \`sc.svg\`, \`sc.html\`, \`sc.canvas\`, \`sc.media\`, \`sc.fxBackG\`, \`sc.bodyG\` (100% open unboxed artboard!), \`sc.fxFrontG\`, \`sc.hudG\`, and certified safe \`body = { x, y, w, h, cx, cy, right, bottom }\`.
     * \`const panel = api.artPanel(sc.bodyG, { vbW: 400, vbH: 280 })\` (optional \`clip: true\`) lets you build a lush, multi-layered custom SVG illustration ONCE inside \`panel.g\` using fixed local coordinates \`0..vbW x 0..vbH\`, frame it across Desktop 16:9, Tablet 4:3, and Mobile 9:16 in 1 line via \`panel.place({ x, y, w, h, u: b0 })\`, and then project exact cross-panel anchor points via \`panel.toStage(lx, ly)\` (call \`place()\` before \`toStage()\` in \`update(S)\`, and dim/spotlight via \`api.focusLayer(panel.g, S, beatIdx, { dimOpacity: 0.20, dy: 0 })\`) — ZERO repetitive per-element \`setAttribute\` reflow loops!
     * Low-level \`api.createStage(root, opts)\` is also available when you need custom full-bleed \`customViewBox: true\` like \`spatial-atlas\`.
   - Composable Format Primitives: \`api.h(tag, css, text?)\`, \`api.el(tag, attrs, text?)\`, \`api.assetUrl(key)\`, \`api.fitText(textEl, maxW, minSize)\`, \`api.symbol(svg, name, { x, y, size, color, accent, badgeBg })\`, \`api.cutout(st, assetKey, { x, y, w, h, u, clock, floatPx, shadow })\`, \`api.photoCard(st, assetKey, { id, x, y, w, h, u, clock, caption, subcaption, badge, badgeColor, style, dark })\`, \`api.simCanvas(st, opts)\`, \`api.mountMedia(st, assetKey, opts)\`, \`api.spotlight(svg, opts)\`, \`api.drawSankey(svg, opts)\`, \`api.drawCutawayStack(svg, opts)\`, \`api.renderCodeDiff(div, opts)\`.
   - Motion, VFX, Attention & Micro-Foley: \`api.focusLayer(el, S, beatIdx, { dimOpacity: 0.20 })\`, \`api.sfxCue(S, name, cueSec, opts)\`, \`api.vfxAtmosphere\`, \`api.vfxParticles\`, \`api.vfxRipple\`, \`api.vfxSweep\`, \`api.vfxParallax\`, \`api.reveal\`, \`api.drawPath\`, \`api.travel\`, \`api.stagger\`, \`api.count\`, \`api.easeOut\`, \`api.easeInOut\`, \`api.easeOutBack\`, \`api.spring\`, \`api.pulse\`, \`api.cameraFollow\`.
2. MANDATORY NATIVE MULTI-RATIO REFLOW FOR "${lay.id}" (ZERO HORIZONTAL MOBILE CROPPING!):
   - Reflow Rule: ${lay.reflowNote || "Adapt natively across Desktop 960x540, Tablet 768x576, and Mobile 540x960."}
   - Hard Subtitle Fence (AUDITED BY HEADLESS CHROME ON ALL 3 VIEWPORTS!):
     * Desktop 16:9 (960x540): keep ALL text & critical visuals strictly inside \`x: 16..944, y: 18..456\` (above subFenceY=462)!
     * Tablet 4:3  (768x576): keep ALL text & critical visuals strictly inside \`x: 16..752, y: 18..508\` (above subFenceY=514)!
     * Mobile 9:16 (540x960): keep ALL text & critical visuals strictly inside \`x: 16..524, y: 24..868\` (above subFenceY=874)!
   - Keep >= 16px vertical clearance between EVERY pair of visible text lines/labels (both SVG <text> and HTML text!).
   - NEVER build generic 3-box slide grids inside "${lay.id}" — honor this format's authentic visual language!
3. NATURAL 60FPS MOTION LAWS (HARD GATE!):
   - FORBIDDEN: NEVER write \`if (S.cue(...))\` or \`latch[\`.
   - Stage progressively across ALL beats (\`S.beat(0)\` -> \`S.beat(1)\` -> \`S.beat(2)\`) with rich continuous motion alive through t=96%!
4. PREFIX EVERY SVG id="..." and url(#...) with "${prefix}"!
5. CSP-SAFE: ZERO literal http://, https://, fetch(, new WebSocket(, XMLHttpRequest, data-theme=.${idBlock}
6. Return ONLY raw valid JavaScript defining \`function ${fnName}(root, api) { ... }\`. No markdown fences, no commentary.`;
  }

  const boundsDesc = lay.slotBounds
    .map((sb, i) => `  - Slot ${i} (${sb.name}): draw strictly inside x: -${sb.hw}..+${sb.hw}, y: -${sb.hh}..+${sb.hh} (keep text padded inside x: -${sb.hw - 12}..+${sb.hw - 12}, y: -${sb.hh - 14}..+${sb.hh - 12})`)
    .join("\n");

  return `STRICT IMPULSE RESPONSIVE HTML5 + INLINE SVG CONTRACT (LAYOUT = "${lay.id}", AUDITED ON DESKTOP 16:9, TABLET 4:3, AND MOBILE 9:16!):
1. Define ONE function: function ${fnName}(root, api) { ... return { update(S) { ... } }; }
   Available \`S\`: \`localT\`, \`dur\`, \`p\`, \`clock\` (60fps), \`viewport\` ("desktop" | "tablet" | "mobile"), \`S.beatStarts\`,
   \`S.beat(0|1|2, dur=0.85)\`, \`S.beatSpan(0|1|2)\`, \`S.beatFocus(0|1|2)\`, \`S.cue(kw, dur=0.75, fallbackBeat)\`.
   Available \`api\`:
   - Responsive Layout: \`api.mountBackdrop(svg, { fill, frameStroke })\`, \`api.placeSlot(g, 0|1|2, "${lay.id}", vp, u, opts)\`, \`api.placeTitle(g, "${lay.id}", vp, u)\`, \`api.placeFooter(g, "${lay.id}", vp, u)\`, \`api.connectSlots(pathEl, fromIdx, toIdx, "${lay.id}", vp, u)\`, \`api.cameraSlot(svg, slotIdx, zoom, "${lay.id}", vp)\`
   - Motion, VFX, Attention & Micro-Foley: \`api.focusLayer(g, S, beatIdx, { dimOpacity: 0.20, dy: 0 })\`, \`api.sfxCue(S, name, cueSec, opts)\`, \`api.vfxAtmosphere\`, \`api.vfxParticles\`, \`api.vfxRipple\`, \`api.vfxSweep\`, \`api.vfxParallax\`, \`api.el(tag, attrs, text?)\`, \`api.symbol(svg, name, opts)\`, \`api.fitText\`, \`api.reveal\`, \`api.drawPath\`, \`api.travel\`, \`api.stagger\`, \`api.count\`, \`api.easeOut\`, \`api.easeInOut\`, \`api.easeOutBack\`, \`api.spring\`, \`api.pulse\`
2. MANDATORY RESPONSIVE SLOT BOUNDS FOR "${lay.id}" (HARD GATE ON ALL 3 VIEWPORTS!):
${boundsDesc}
   - Keep title text <= 42 chars and footer text <= 54 chars so they fit cleanly on 540px mobile width!
   - Keep >= 16px vertical clearance between EVERY pair of visible \`<text>\` labels!
   - Call \`bg.update(S.viewport)\`, \`api.placeSlot(...)\`, \`api.placeTitle(...)\`, \`api.placeFooter(...)\`, and \`api.connectSlots(...)\` every frame!
3. NATURAL 60FPS MOTION LAWS (HARD GATE!):
   - FORBIDDEN: NEVER write \`if (S.cue(...))\` or \`latch[\`.
   - Stage progressively across ALL beats with \`api.travel\` / \`api.pulse\` / animated gauges alive through t=96%!
4. PREFIX EVERY id="..." and url(#...) with "${prefix}"!
5. Rich, painterly crafted SVG (140..320 nodes, zero sparse clipart boxes), readable fonts (>=11.5px), ALWAYS create SVG elements via \`api.el(...)\` (ZERO literal http://, https://, fetch(, new WebSocket(, XMLHttpRequest, data-theme=).${idBlock}
6. Return ONLY raw valid JavaScript defining \`function ${fnName}(root, api) { ... }\`. No markdown fences, no commentary.`;
}

export function sanitizeImpulseSceneJs(code) {
  return String(code || "")
    .replace(/["']http:\/\/www\.w3\.org\/2000\/svg["']/g, "api.NS")
    .replace(/\s+xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/g, "");
}

export function validateImpulseSceneJs(code, fnName) {
  new Function("root", "api", code + `\nif (typeof ${fnName} !== "function") throw new Error("Missing ${fnName}");`);
  const forbidden = [
    { name: "fetch(", re: /\bfetch\s*\(/ },
    { name: "XMLHttpRequest", re: /\bXMLHttpRequest\b/ },
    { name: "new WebSocket(", re: /\bnew\s+WebSocket\s*\(/ },
    { name: "http://", re: /http:\/\// },
    { name: "https://", re: /https:\/\// },
    { name: "data-theme=", re: /data-theme=/ },
  ];
  for (const fp of forbidden) {
    if (fp.re.test(code)) throw new Error(`Forbidden CSP token: ${fp.name}`);
  }
  if (/if\s*\([^)]*S\.cue\s*\(/.test(code)) {
    throw new Error("Motion anti-pattern rejected: boolean `if (S.cue(...))` snap detected.");
  }
  if (/\blatch\s*\[/.test(code)) {
    throw new Error("Motion anti-pattern rejected: `latch[...]` snap detected.");
  }
  if (!/(S\.beat\(|S\.beatSpan\(|S\.beatFocus\(|S\.cue\(|api\.focusLayer\()/.test(code)) {
    throw new Error("Missing beat/cue synchronization: must use S.beat(), S.beatSpan(), S.beatFocus(), S.cue(), or api.focusLayer()!");
  }
  if (!/(api\.placeSlot|api\.placeZone|api\.createStage|api\.composeScene|api\.drawSankey|api\.drawCutawayStack|api\.cameraFollow)/.test(code)) {
    throw new Error("Missing responsive placement: must use api.placeSlot(), api.createStage(), api.composeScene(), api.drawSankey(), api.drawCutawayStack(), or api.cameraFollow()!");
  }
}
