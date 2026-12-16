/**
 * impulse/src/symbols.mjs — Impulse Cross-Domain Vector Icon & Symbol Library (Apache-2.0)
 *
 * Zero-dependency, 100% CSP-safe 24x24 vector icon registry covering 6 knowledge domains:
 *   - bio      (11): Molecular Biology & Bioengineering
 *   - finance  (7) : Accounting & MBA
 *   - property (7) : Real Estate & Moving
 *   - craft    (7) : Knitting & Crochet
 *   - music    (8) : Music Performance & AI Transcription / Arrangement
 *   - general  (7) : Universal Explainer Anchors
 *
 * Every symbol is encoded as structured SVG primitive descriptors ({ tag, attrs, role })
 * with zero innerHTML strings and zero URL literals, enabling clean theme recoloring
 * (color, accent, fill), crisp badge backing, and reveal()/travel() transform safety.
 */

export const SYMBOL_DOMAINS = Object.freeze([
  "bio",
  "finance",
  "property",
  "craft",
  "music",
  "general",
]);

function sym(id, domain, label, shapes) {
  return {
    id,
    domain,
    label,
    viewBox: "0 0 24 24",
    shapes,
  };
}

export const IMPULSE_SYMBOLS = {
  // ── 1. Molecular Biology & Bioengineering (bio — 11) ──────────────────────
  dna_helix: sym("dna_helix", "bio", "DNA Double Helix", [
    { tag: "path", attrs: { d: "M 7 2 C 7 6.5, 17 7.5, 17 12 C 17 16.5, 7 17.5, 7 22" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 17 2 C 17 6.5, 7 7.5, 7 12 C 7 16.5, 17 17.5, 17 22" }, role: "accent" },
    { tag: "line", attrs: { x1: 8.2, y1: 3.8, x2: 15.8, y2: 3.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8.4, y1: 10.2, x2: 15.6, y2: 10.2 }, role: "accent" },
    { tag: "line", attrs: { x1: 8.4, y1: 13.8, x2: 15.6, y2: 13.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8.2, y1: 20.2, x2: 15.8, y2: 20.2 }, role: "accent" },
  ]),

  mrna_strand: sym("mrna_strand", "bio", "mRNA Single Strand", [
    { tag: "path", attrs: { d: "M 5 16 Q 9.2 13.6, 13.5 16 Q 17.8 18.4, 21.8 15.5" }, role: "stroke" },
    { tag: "circle", attrs: { cx: 3.6, cy: 16, r: 1.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 7.4, y1: 15, x2: 7.4, y2: 9.2 }, role: "accent" },
    { tag: "circle", attrs: { cx: 7.4, cy: 8.4, r: 1, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 10.4, y1: 15, x2: 10.4, y2: 10.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 13.5, y1: 16, x2: 13.5, y2: 9.4 }, role: "accent" },
    { tag: "circle", attrs: { cx: 13.5, cy: 8.6, r: 1, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 16.6, y1: 16.9, x2: 16.6, y2: 11.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 19.6, y1: 16.5, x2: 19.6, y2: 9.8 }, role: "accent" },
    { tag: "circle", attrs: { cx: 19.6, cy: 9, r: 1, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  ribosome: sym("ribosome", "bio", "Ribosome Complex", [
    { tag: "path", attrs: { d: "M 5.5 12.8 C 5.5 7.8, 8.3 5.5, 12 5.5 C 15.7 5.5, 18.5 7.8, 18.5 12.8 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 5.5 12.8 C 5.5 7.8, 8.3 5.5, 12 5.5 C 15.7 5.5, 18.5 7.8, 18.5 12.8 Z" }, role: "stroke" },
    { tag: "rect", attrs: { x: 6.8, y: 15.6, width: 10.4, height: 4.8, rx: 2.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.2, y1: 14.2, x2: 21.8, y2: 14.2 }, role: "accent" },
    { tag: "path", attrs: { d: "M 12 5.5 C 12 3.4, 14.4 2.6, 16.8 3.6" }, role: "accent" },
    { tag: "circle", attrs: { cx: 14.6, cy: 3.1, r: 1.1, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 17.6, cy: 3.9, r: 1.1, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  lipid_nanoparticle: sym("lipid_nanoparticle", "bio", "Lipid Nanoparticle (LNP)", [
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9.1 }, role: "fill" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9.1 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 6.1, "stroke-dasharray": "2 2", "stroke-width": 1.3 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 2.9, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 18.4, cy: 5.6, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 21.1, cy: 12, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 18.4, cy: 18.4, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 21.1, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 5.6, cy: 18.4, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 2.9, cy: 12, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 5.6, cy: 5.6, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "path", attrs: { d: "M 8.6 10.6 C 9.6 8.8, 12 8.8, 12 10.8 C 12 12.6, 9.6 13, 10.6 14.6 C 11.6 15.8, 14.4 15, 15.4 13.2" }, role: "accent" },
  ]),

  cell_membrane: sym("cell_membrane", "bio", "Phospholipid Bilayer", [
    { tag: "rect", attrs: { x: 10.3, y: 4.2, width: 3.4, height: 15.6, rx: 1.7 }, role: "fill" },
    { tag: "rect", attrs: { x: 10.3, y: 4.2, width: 3.4, height: 15.6, rx: 1.7 }, role: "accent" },
    { tag: "circle", attrs: { cx: 4.4, cy: 6.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 8, cy: 6.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 16, cy: 6.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 19.6, cy: 6.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 4.4, cy: 17.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 8, cy: 17.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 16, cy: 17.5, r: 1.6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 19.6, cy: 17.5, r: 1.6 }, role: "stroke" },
    { tag: "line", attrs: { x1: 4.4, y1: 8.2, x2: 4.4, y2: 11.1, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8, y1: 8.2, x2: 8, y2: 11.1, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16, y1: 8.2, x2: 16, y2: 11.1, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 19.6, y1: 8.2, x2: 19.6, y2: 11.1, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 4.4, y1: 12.9, x2: 4.4, y2: 15.8, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8, y1: 12.9, x2: 8, y2: 15.8, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16, y1: 12.9, x2: 16, y2: 15.8, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 19.6, y1: 12.9, x2: 19.6, y2: 15.8, "stroke-width": 1.4 }, role: "stroke" },
  ]),

  enzyme_scissors: sym("enzyme_scissors", "bio", "Enzyme / CRISPR Scissors", [
    { tag: "circle", attrs: { cx: 6, cy: 7.4, r: 2.5 }, role: "fill" },
    { tag: "circle", attrs: { cx: 6, cy: 16.6, r: 2.5 }, role: "fill" },
    { tag: "circle", attrs: { cx: 6, cy: 7.4, r: 2.5 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 6, cy: 16.6, r: 2.5 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8.1, y1: 9.1, x2: 20.5, y2: 18 }, role: "stroke" },
    { tag: "line", attrs: { x1: 8.1, y1: 14.9, x2: 20.5, y2: 6 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12.8, cy: 12, r: 1.2, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 18.2, y1: 3, x2: 18.2, y2: 21, "stroke-dasharray": "2.2 2.2" }, role: "accent" },
  ]),

  antibody: sym("antibody", "bio", "Y-Shaped Antibody (IgG)", [
    { tag: "path", attrs: { d: "M 10.6 21 L 10.6 12.2 L 5.2 6.2" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 13.4 21 L 13.4 12.2 L 18.8 6.2" }, role: "stroke" },
    { tag: "line", attrs: { x1: 10.6, y1: 14.8, x2: 13.4, y2: 14.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 7.8, y1: 13.5, x2: 3.4, y2: 8.6 }, role: "accent" },
    { tag: "line", attrs: { x1: 16.2, y1: 13.5, x2: 20.6, y2: 8.6 }, role: "accent" },
    { tag: "circle", attrs: { cx: 4.5, cy: 5.2, r: 1.5, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 19.5, cy: 5.2, r: 1.5, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  protein_fold: sym("protein_fold", "bio", "Folded Protein Ribbon", [
    { tag: "circle", attrs: { cx: 10.4, cy: 11.6, r: 3.8 }, role: "fill" },
    { tag: "path", attrs: { d: "M 3.5 16 C 3.5 9, 8.4 5, 10 9.5 C 11.2 13.2, 7.2 18.5, 10.8 18.5 C 14.2 18.5, 13.8 6.6, 17 7.6 C 19.4 8.3, 18.4 14.4, 15.8 15.5" }, role: "stroke" },
    { tag: "line", attrs: { x1: 15.8, y1: 15.5, x2: 20.8, y2: 15.5 }, role: "accent" },
    { tag: "polyline", attrs: { points: "18.4,13.1 21,15.5 18.4,17.9" }, role: "accent" },
    { tag: "circle", attrs: { cx: 10.4, cy: 11.6, r: 1.5, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  atp_star: sym("atp_star", "bio", "ATP Energy Burst", [
    { tag: "polygon", attrs: { points: "12,2.4 14.1,6.8 18.8,5.2 17.2,9.9 21.6,12 17.2,14.1 18.8,18.8 14.1,17.2 12,21.6 9.9,17.2 5.2,18.8 6.8,14.1 2.4,12 6.8,9.9 5.2,5.2 9.9,6.8" }, role: "fill" },
    { tag: "polygon", attrs: { points: "12,2.4 14.1,6.8 18.8,5.2 17.2,9.9 21.6,12 17.2,14.1 18.8,18.8 14.1,17.2 12,21.6 9.9,17.2 5.2,18.8 6.8,14.1 2.4,12 6.8,9.9 5.2,5.2 9.9,6.8" }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 3.3 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 1.3, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  microscope: sym("microscope", "bio", "Laboratory Microscope", [
    { tag: "polygon", attrs: { points: "10.2,3.2 13.6,4.6 10.2,12.8 6.8,11.4" }, role: "fill" },
    { tag: "polygon", attrs: { points: "10.2,3.2 13.6,4.6 10.2,12.8 6.8,11.4" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 13 8.8 C 18 9.8, 19.2 16, 15.6 20.8" }, role: "stroke" },
    { tag: "line", attrs: { x1: 4, y1: 20.8, x2: 20, y2: 20.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 5.5, y1: 16.6, x2: 14.5, y2: 16.6 }, role: "accent" },
    { tag: "circle", attrs: { cx: 16.5, cy: 13.4, r: 1.5, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  pipette: sym("pipette", "bio", "Micropipette Dropper", [
    { tag: "path", attrs: { d: "M 15.2 4.6 L 17.8 2.8 C 19.2 1.9, 21.1 2.5, 21.6 4 C 22.1 5.2, 21.6 6.6, 20.6 7.5 L 19.4 8.8 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 15.2 4.6 L 17.8 2.8 C 19.2 1.9, 21.1 2.5, 21.6 4 C 22.1 5.2, 21.6 6.6, 20.6 7.5 L 19.4 8.8 Z" }, role: "accent" },
    { tag: "line", attrs: { x1: 13.8, y1: 5.8, x2: 18.2, y2: 10.2 }, role: "stroke" },
    { tag: "path", attrs: { d: "M 15 7 L 8.2 13.8 L 6.6 17.4 L 10.2 15.8 L 17 9" }, role: "stroke" },
    { tag: "line", attrs: { x1: 9.6, y1: 12.6, x2: 12, y2: 15 }, role: "accent" },
    { tag: "path", attrs: { d: "M 4.8 18.6 C 4.8 18.6, 3.2 20.4, 3.2 21.2 C 3.2 22, 3.9 22.6, 4.8 22.6 C 5.7 22.6, 6.4 22, 6.4 21.2 C 6.4 20.4, 4.8 18.6, 4.8 18.6 Z", fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  // ── 2. Accounting & MBA (finance — 7) ─────────────────────────────────────
  balance_sheet: sym("balance_sheet", "finance", "Balance Sheet", [
    { tag: "rect", attrs: { x: 3.5, y: 3, width: 17, height: 4.4, rx: 1 }, role: "fill" },
    { tag: "rect", attrs: { x: 3.5, y: 3, width: 17, height: 18, rx: 1.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 3.5, y1: 7.4, x2: 20.5, y2: 7.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 7.4, x2: 12, y2: 21 }, role: "stroke" },
    { tag: "line", attrs: { x1: 5.8, y1: 10.8, x2: 9.8, y2: 10.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 5.8, y1: 14.2, x2: 9.8, y2: 14.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 14.2, y1: 10.8, x2: 18.2, y2: 10.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 14.2, y1: 14.2, x2: 18.2, y2: 14.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 5.8, y1: 17.8, x2: 9.8, y2: 17.8 }, role: "accent" },
    { tag: "line", attrs: { x1: 14.2, y1: 17.8, x2: 18.2, y2: 17.8 }, role: "accent" },
  ]),

  ledger_book: sym("ledger_book", "finance", "General Ledger Book", [
    { tag: "rect", attrs: { x: 5, y: 3, width: 14.4, height: 18, rx: 1.6 }, role: "fill" },
    { tag: "path", attrs: { d: "M 5 4.6 A 1.6 1.6 0 0 1 6.6 3 L 19.4 3 L 19.4 21 L 6.6 21 A 1.6 1.6 0 0 1 5 19.4 Z" }, role: "stroke" },
    { tag: "line", attrs: { x1: 8.2, y1: 3, x2: 8.2, y2: 21 }, role: "stroke" },
    { tag: "polygon", attrs: { points: "14.2,3 17.2,3 17.2,7.4 15.7,6 14.2,7.4", fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 10.6, y1: 9.8, x2: 17, y2: 9.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 10.6, y1: 13.4, x2: 17, y2: 13.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 10.6, y1: 17, x2: 15.2, y2: 17 }, role: "accent" },
  ]),

  cash_waterfall: sym("cash_waterfall", "finance", "Cash Flow Waterfall", [
    { tag: "rect", attrs: { x: 3, y: 5, width: 3.2, height: 15, rx: 0.6 }, role: "fill" },
    { tag: "rect", attrs: { x: 3, y: 5, width: 3.2, height: 15, rx: 0.6 }, role: "stroke" },
    { tag: "rect", attrs: { x: 8, y: 5, width: 3.2, height: 5, rx: 0.6 }, role: "accent" },
    { tag: "rect", attrs: { x: 13, y: 10, width: 3.2, height: 4, rx: 0.6 }, role: "accent" },
    { tag: "rect", attrs: { x: 18, y: 14, width: 3.2, height: 6, rx: 0.6 }, role: "fill" },
    { tag: "rect", attrs: { x: 18, y: 14, width: 3.2, height: 6, rx: 0.6 }, role: "stroke" },
    { tag: "line", attrs: { x1: 6.2, y1: 5, x2: 8, y2: 5, "stroke-width": 1.3 }, role: "stroke" },
    { tag: "line", attrs: { x1: 11.2, y1: 10, x2: 13, y2: 10, "stroke-width": 1.3 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.2, y1: 14, x2: 18, y2: 14, "stroke-width": 1.3 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.2, y1: 20, x2: 22, y2: 20 }, role: "stroke" },
  ]),

  profit_bar: sym("profit_bar", "finance", "Profit Growth Bars", [
    { tag: "rect", attrs: { x: 15.8, y: 7.4, width: 3.4, height: 13, rx: 0.6 }, role: "fill" },
    { tag: "polyline", attrs: { points: "3,3.5 3,20.4 21,20.4" }, role: "stroke" },
    { tag: "rect", attrs: { x: 5.8, y: 14.4, width: 3.4, height: 6, rx: 0.6 }, role: "stroke" },
    { tag: "rect", attrs: { x: 10.8, y: 11, width: 3.4, height: 9.4, rx: 0.6 }, role: "stroke" },
    { tag: "rect", attrs: { x: 15.8, y: 7.4, width: 3.4, height: 13, rx: 0.6 }, role: "accent" },
    { tag: "path", attrs: { d: "M 6.4 11.2 L 12 7.8 L 19 3.8" }, role: "accent" },
    { tag: "polyline", attrs: { points: "16.1,3.5 19.2,3.7 18.4,6.6" }, role: "accent" },
  ]),

  audit_stamp: sym("audit_stamp", "finance", "Audit Verified Stamp", [
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "fill" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 6.3, "stroke-dasharray": "2 2", "stroke-width": 1.3 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "8.5,12.2 10.9,14.6 15.7,9.4" }, role: "accent" },
  ]),

  compound_curve: sym("compound_curve", "finance", "Compounding Growth Curve", [
    { tag: "path", attrs: { d: "M 3.5 19.5 C 9.4 19.2, 14.8 16.4, 19.6 4.8 L 19.6 19.5 Z" }, role: "fill" },
    { tag: "polyline", attrs: { points: "3.5,3.5 3.5,19.5 20.6,19.5" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 3.5 19.2 C 9.4 19, 14.8 16.2, 19.6 4.8" }, role: "accent" },
    { tag: "polyline", attrs: { points: "16.8,5.6 19.7,4.6 20.5,7.4" }, role: "accent" },
    { tag: "circle", attrs: { cx: 14.2, cy: 14.5, r: 1.4, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  briefcase: sym("briefcase", "finance", "Executive Briefcase", [
    { tag: "rect", attrs: { x: 2.8, y: 7.6, width: 18.4, height: 12.8, rx: 2 }, role: "fill" },
    { tag: "rect", attrs: { x: 2.8, y: 7.6, width: 18.4, height: 12.8, rx: 2 }, role: "stroke" },
    { tag: "path", attrs: { d: "M 8.8 7.6 L 8.8 5.2 A 1.4 1.4 0 0 1 10.2 3.8 L 13.8 3.8 A 1.4 1.4 0 0 1 15.2 5.2 L 15.2 7.6" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 2.8 12.2 Q 12 14.4, 21.2 12.2" }, role: "stroke" },
    { tag: "rect", attrs: { x: 10.5, y: 11.4, width: 3, height: 2.6, rx: 0.6, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  // ── 3. Real Estate & Moving (property — 7) ────────────────────────────────
  house_blueprint: sym("house_blueprint", "property", "House Blueprint", [
    { tag: "polygon", attrs: { points: "5,9.4 12,3.4 19,9.4 19,18.2 5,18.2" }, role: "fill" },
    { tag: "polyline", attrs: { points: "2.6,10.6 12,3 21.4,10.6" }, role: "stroke" },
    { tag: "polyline", attrs: { points: "5,8.8 5,18.2 19,18.2 19,8.8" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 9.8 18.2 L 9.8 13 L 14.2 13 L 14.2 18.2" }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 8.6, r: 1.3 }, role: "stroke" },
    { tag: "line", attrs: { x1: 5, y1: 21, x2: 19, y2: 21, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 5, y1: 20, x2: 5, y2: 22, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 19, y1: 20, x2: 19, y2: 22, "stroke-width": 1.4 }, role: "accent" },
  ]),

  lease_key: sym("lease_key", "property", "Lease Key", [
    { tag: "circle", attrs: { cx: 7.4, cy: 12, r: 4.4 }, role: "fill" },
    { tag: "circle", attrs: { cx: 7.4, cy: 12, r: 4.4 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 6.7, cy: 12, r: 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 11.8, y1: 12, x2: 21.2, y2: 12 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.6, y1: 12, x2: 16.6, y2: 15.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 20, y1: 12, x2: 20, y2: 16.2 }, role: "accent" },
  ]),

  escrow_lock: sym("escrow_lock", "property", "Escrow Security Lock", [
    { tag: "rect", attrs: { x: 5, y: 10.6, width: 14, height: 10, rx: 2 }, role: "fill" },
    { tag: "rect", attrs: { x: 5, y: 10.6, width: 14, height: 10, rx: 2 }, role: "stroke" },
    { tag: "path", attrs: { d: "M 8 10.6 L 8 7.2 A 4 4 0 0 1 16 7.2 L 16 10.6" }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 14.6, r: 1.5, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 12, y1: 15.8, x2: 12, y2: 18 }, role: "accent" },
  ]),

  moving_box: sym("moving_box", "property", "Moving Carton Box", [
    { tag: "polygon", attrs: { points: "12,3 20.5,7.4 20.5,16.8 12,21.2 3.5,16.8 3.5,7.4" }, role: "fill" },
    { tag: "polygon", attrs: { points: "12,3 20.5,7.4 20.5,16.8 12,21.2 3.5,16.8 3.5,7.4" }, role: "stroke" },
    { tag: "polyline", attrs: { points: "3.5,7.4 12,11.8 20.5,7.4" }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 11.8, x2: 12, y2: 21.2 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "7.8,5.2 16.2,9.6 16.2,13.6" }, role: "accent" },
  ]),

  location_pin: sym("location_pin", "property", "Location Pin", [
    { tag: "path", attrs: { d: "M 12 2.8 C 7.6 2.8, 4.5 6.1, 4.5 10.1 C 4.5 15.2, 12 21.2, 12 21.2 C 12 21.2, 19.5 15.2, 19.5 10.1 C 19.5 6.1, 16.4 2.8, 12 2.8 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 12 2.8 C 7.6 2.8, 4.5 6.1, 4.5 10.1 C 4.5 15.2, 12 21.2, 12 21.2 C 12 21.2, 19.5 15.2, 19.5 10.1 C 19.5 6.1, 16.4 2.8, 12 2.8 Z" }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 10, r: 2.6 }, role: "accent" },
  ]),

  inspection_shield: sym("inspection_shield", "property", "Home Inspection Shield", [
    { tag: "path", attrs: { d: "M 12 2.6 L 19.5 5.6 L 19.5 11.4 C 19.5 16.3, 16.2 19.8, 12 21.4 C 7.8 19.8, 4.5 16.3, 4.5 11.4 L 4.5 5.6 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 12 2.6 L 19.5 5.6 L 19.5 11.4 C 19.5 16.3, 16.2 19.8, 12 21.4 C 7.8 19.8, 4.5 16.3, 4.5 11.4 L 4.5 5.6 Z" }, role: "stroke" },
    { tag: "polyline", attrs: { points: "8.6,12 11,14.5 15.8,9.2" }, role: "accent" },
  ]),

  floorplan_grid: sym("floorplan_grid", "property", "Floorplan Layout Grid", [
    { tag: "rect", attrs: { x: 3, y: 3.5, width: 18, height: 17, rx: 1 }, role: "fill" },
    { tag: "rect", attrs: { x: 3, y: 3.5, width: 18, height: 17, rx: 1 }, role: "stroke" },
    { tag: "line", attrs: { x1: 11.5, y1: 3.5, x2: 11.5, y2: 11 }, role: "stroke" },
    { tag: "line", attrs: { x1: 11.5, y1: 15.6, x2: 11.5, y2: 20.5 }, role: "stroke" },
    { tag: "line", attrs: { x1: 11.5, y1: 11, x2: 21, y2: 11 }, role: "stroke" },
    { tag: "line", attrs: { x1: 11.5, y1: 15.6, x2: 15.8, y2: 15.6 }, role: "accent" },
    { tag: "path", attrs: { d: "M 15.8 15.6 A 4.3 4.3 0 0 0 11.5 11.3" }, role: "accent" },
  ]),

  // ── 4. Knitting & Crochet (craft — 7) ─────────────────────────────────────
  yarn_ball: sym("yarn_ball", "craft", "Yarn Ball", [
    { tag: "circle", attrs: { cx: 11.2, cy: 11.4, r: 7.8 }, role: "fill" },
    { tag: "circle", attrs: { cx: 11.2, cy: 11.4, r: 7.8 }, role: "stroke" },
    { tag: "path", attrs: { d: "M 5 7.4 C 8.4 6.8, 13.4 9, 17.2 14" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 4 11.8 C 7.4 11.2, 11.8 13, 15.2 18" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 9.4 3.9 C 13.4 6.6, 15 10.4, 14.2 14.4" }, role: "accent" },
    { tag: "path", attrs: { d: "M 13.6 4.4 C 16.6 6.8, 18 9.4, 18.2 12.2" }, role: "accent" },
    { tag: "path", attrs: { d: "M 15.6 17.8 C 17.2 20.4, 20 18.8, 21.6 20.6" }, role: "accent" },
  ]),

  crochet_hook: sym("crochet_hook", "craft", "Crochet Hook", [
    { tag: "path", attrs: { d: "M 3.6 18.4 L 9.8 12.2 L 11.8 14.2 L 5.6 20.4 A 1.4 1.4 0 0 1 3.6 18.4 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 3.6 18.4 L 9.8 12.2 L 11.8 14.2 L 5.6 20.4 A 1.4 1.4 0 0 1 3.6 18.4 Z" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 10.8 13.2 L 16.8 7.2 C 18.2 5.8, 20.2 6.2, 20.4 7.8 C 20.6 9.1, 19.4 10.1, 18.2 9.6" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 14.4 4.2 C 16.6 3.4, 19.2 4.6, 19.2 7.2 C 19.2 9.8, 16.8 11.6, 14.2 11.2" }, role: "accent" },
  ]),

  knitting_needles: sym("knitting_needles", "craft", "Crossed Knitting Needles", [
    { tag: "line", attrs: { x1: 5.2, y1: 5.2, x2: 19.8, y2: 19.8 }, role: "stroke" },
    { tag: "line", attrs: { x1: 18.8, y1: 5.2, x2: 4.2, y2: 19.8 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 4.8, cy: 4.8, r: 2.1, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 19.2, cy: 4.8, r: 2.1, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "path", attrs: { d: "M 8.4 14.4 C 8.4 18.2, 15.6 18.2, 15.6 14.4" }, role: "accent" },
  ]),

  knit_stitch_v: sym("knit_stitch_v", "craft", "Knit Stitch (V-Loop)", [
    { tag: "path", attrs: { d: "M 4.2 8.2 C 4.2 4.2, 9.6 4.2, 10.6 8.2" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 13.4 8.2 C 14.4 4.2, 19.8 4.2, 19.8 8.2" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 7.2 5.8 C 6.8 11.2, 9.2 15.5, 12 18.8" }, role: "accent" },
    { tag: "path", attrs: { d: "M 16.8 5.8 C 17.2 11.2, 14.8 15.5, 12 18.8" }, role: "accent" },
    { tag: "path", attrs: { d: "M 9.2 16.8 C 7.6 19.2, 6.2 20.4, 5.5 21.2" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 14.8 16.8 C 16.4 19.2, 17.8 20.4, 18.5 21.2" }, role: "stroke" },
  ]),

  purl_bump: sym("purl_bump", "craft", "Purl Stitch Bump", [
    { tag: "line", attrs: { x1: 7.5, y1: 3.6, x2: 7.5, y2: 8.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.5, y1: 3.6, x2: 16.5, y2: 8.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 7.5, y1: 15.6, x2: 7.5, y2: 20.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.5, y1: 15.6, x2: 16.5, y2: 20.4 }, role: "stroke" },
    { tag: "path", attrs: { d: "M 4.4 12 C 4.4 9.2, 8.2 8.4, 12 8.4 C 15.8 8.4, 19.6 9.2, 19.6 12 C 19.6 14.8, 15.8 15.6, 12 15.6 C 8.2 15.6, 4.4 14.8, 4.4 12 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 4.4 12 C 4.4 9.2, 8.2 8.4, 12 8.4 C 15.8 8.4, 19.6 9.2, 19.6 12 C 19.6 14.8, 15.8 15.6, 12 15.6 C 8.2 15.6, 4.4 14.8, 4.4 12 Z" }, role: "accent" },
    { tag: "path", attrs: { d: "M 6.8 12 C 9.4 11.1, 14.6 11.1, 17.2 12", "stroke-width": 1.3 }, role: "accent" },
  ]),

  crochet_chain: sym("crochet_chain", "craft", "Crochet Foundation Chain", [
    { tag: "path", attrs: { d: "M 8.6 12 C 8.6 9.2, 11.9 8.5, 15.2 10.6 C 12.2 14.6, 8.6 14.8, 8.6 12 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 3.2 12 C 3.2 9.2, 6.5 8.5, 9.8 10.6 C 6.8 14.6, 3.2 14.8, 3.2 12 Z" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 8.6 12 C 8.6 9.2, 11.9 8.5, 15.2 10.6 C 12.2 14.6, 8.6 14.8, 8.6 12 Z" }, role: "accent" },
    { tag: "path", attrs: { d: "M 14 12 C 14 9.2, 17.3 8.5, 20.6 10.6 C 17.6 14.6, 14 14.8, 14 12 Z" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 19.8 10.8 C 21.3 10.8, 21.8 12.6, 21.1 14.4" }, role: "accent" },
  ]),

  gauge_swatch: sym("gauge_swatch", "craft", "Knitting Gauge Swatch", [
    { tag: "rect", attrs: { x: 7.5, y: 7.5, width: 13.5, height: 13.5, rx: 1.4 }, role: "fill" },
    { tag: "rect", attrs: { x: 7.5, y: 7.5, width: 13.5, height: 13.5, rx: 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 7.5, y1: 3.8, x2: 21, y2: 3.8, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 7.5, y1: 2.6, x2: 7.5, y2: 5, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 14.2, y1: 3, x2: 14.2, y2: 4.6, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 21, y1: 2.6, x2: 21, y2: 5, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 3.8, y1: 7.5, x2: 3.8, y2: 21, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 2.6, y1: 7.5, x2: 5, y2: 7.5, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 3, y1: 14.2, x2: 4.6, y2: 14.2, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 2.6, y1: 21, x2: 5, y2: 21, "stroke-width": 1.4 }, role: "accent" },
    { tag: "polyline", attrs: { points: "10.2,11 11.6,12.8 13,11", "stroke-width": 1.4 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "15.5,11 16.9,12.8 18.3,11", "stroke-width": 1.4 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "10.2,15.8 11.6,17.6 13,15.8", "stroke-width": 1.4 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "15.5,15.8 16.9,17.6 18.3,15.8", "stroke-width": 1.4 }, role: "stroke" },
  ]),

  // ── 5. Music Performance & AI Transcription (music — 8) ───────────────────
  treble_clef: sym("treble_clef", "music", "Treble Clef (G-Clef)", [
    { tag: "path", attrs: { d: "M 10 19.6 C 10 21.4, 13.2 21.4, 13.2 19.2 L 12 4.2 C 11.8 2.4, 14.8 2.4, 14.8 4.8 C 14.8 7.5, 8.2 10.2, 8.2 14.2 C 8.2 17.1, 11 18.4, 13.8 17.6 C 16.5 16.8, 17.2 14, 15.8 12.1 C 14.5 10.4, 11.5 10.8, 11.2 13 C 11 14.4, 12.2 15.4, 13.4 15" }, role: "stroke" },
    { tag: "circle", attrs: { cx: 13.2, cy: 14.4, r: 1.2, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 4.5, y1: 14.4, x2: 6.8, y2: 14.4, "stroke-width": 1.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 17.4, y1: 14.4, x2: 19.7, y2: 14.4, "stroke-width": 1.4 }, role: "accent" },
  ]),

  piano_keys: sym("piano_keys", "music", "Piano Keyboard", [
    { tag: "rect", attrs: { x: 7.5, y: 5, width: 4.5, height: 14 }, role: "fill" },
    { tag: "rect", attrs: { x: 3, y: 5, width: 18, height: 14, rx: 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 7.5, y1: 13.4, x2: 7.5, y2: 19 }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 13.4, x2: 12, y2: 19 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.5, y1: 13.4, x2: 16.5, y2: 19 }, role: "stroke" },
    { tag: "rect", attrs: { x: 6.1, y: 5, width: 2.8, height: 8.4, rx: 0.6, fill: "currentColor", stroke: "none" }, role: "stroke" },
    { tag: "rect", attrs: { x: 10.6, y: 5, width: 2.8, height: 8.4, rx: 0.6, fill: "currentColor", stroke: "none" }, role: "stroke" },
    { tag: "rect", attrs: { x: 15.1, y: 5, width: 2.8, height: 8.4, rx: 0.6, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  waveform_bars: sym("waveform_bars", "music", "Audio Waveform Bars", [
    { tag: "line", attrs: { x1: 3.4, y1: 10, x2: 3.4, y2: 14 }, role: "stroke" },
    { tag: "line", attrs: { x1: 6.3, y1: 7.4, x2: 6.3, y2: 16.6 }, role: "stroke" },
    { tag: "line", attrs: { x1: 9.1, y1: 4.6, x2: 9.1, y2: 19.4 }, role: "accent" },
    { tag: "line", attrs: { x1: 12, y1: 2.8, x2: 12, y2: 21.2 }, role: "accent" },
    { tag: "line", attrs: { x1: 14.9, y1: 5.4, x2: 14.9, y2: 18.6 }, role: "accent" },
    { tag: "line", attrs: { x1: 17.7, y1: 8, x2: 17.7, y2: 16 }, role: "stroke" },
    { tag: "line", attrs: { x1: 20.6, y1: 10.2, x2: 20.6, y2: 13.8 }, role: "stroke" },
  ]),

  midi_piano_roll: sym("midi_piano_roll", "music", "MIDI Piano Roll", [
    { tag: "rect", attrs: { x: 6.2, y: 4, width: 15, height: 16, rx: 1 }, role: "fill" },
    { tag: "rect", attrs: { x: 2.8, y: 4, width: 18.4, height: 16, rx: 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 6.2, y1: 4, x2: 6.2, y2: 20 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.8, y1: 8, x2: 5, y2: 8, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.8, y1: 12, x2: 5, y2: 12, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.8, y1: 16, x2: 5, y2: 16, "stroke-width": 1.4 }, role: "stroke" },
    { tag: "rect", attrs: { x: 7.8, y: 6.2, width: 4.6, height: 2.2, rx: 0.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "rect", attrs: { x: 11.2, y: 10.6, width: 6.4, height: 2.2, rx: 0.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "rect", attrs: { x: 8.6, y: 15, width: 4.6, height: 2.2, rx: 0.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "rect", attrs: { x: 15.4, y: 6.2, width: 3.8, height: 2.2, rx: 0.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 13.8, y1: 4, x2: 13.8, y2: 20, "stroke-dasharray": "2 1.8", "stroke-width": 1.2 }, role: "stroke" },
  ]),

  metronome: sym("metronome", "music", "Tempo Metronome", [
    { tag: "polygon", attrs: { points: "8.5,3.5 15.5,3.5 19.2,20.5 4.8,20.5" }, role: "fill" },
    { tag: "polygon", attrs: { points: "8.5,3.5 15.5,3.5 19.2,20.5 4.8,20.5" }, role: "stroke" },
    { tag: "line", attrs: { x1: 5.6, y1: 16.5, x2: 18.4, y2: 16.5 }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 16.5, x2: 18.6, y2: 5.8 }, role: "accent" },
    { tag: "circle", attrs: { cx: 15.8, cy: 10.2, r: 1.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 16.5, r: 1.1, fill: "currentColor", stroke: "none" }, role: "stroke" },
  ]),

  chord_triad: sym("chord_triad", "music", "Chord Triad Stack", [
    { tag: "line", attrs: { x1: 3.2, y1: 8, x2: 20.8, y2: 8, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 3.2, y1: 12.5, x2: 20.8, y2: 12.5, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 3.2, y1: 17, x2: 20.8, y2: 17, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 14.2, y1: 3.8, x2: 14.2, y2: 17 }, role: "stroke" },
    { tag: "rect", attrs: { x: 9.4, y: 15.3, width: 4.8, height: 3.4, rx: 1.7, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "rect", attrs: { x: 9.4, y: 10.8, width: 4.8, height: 3.4, rx: 1.7, fill: "currentColor", stroke: "none" }, role: "stroke" },
    { tag: "rect", attrs: { x: 9.4, y: 6.3, width: 4.8, height: 3.4, rx: 1.7, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  quarter_note: sym("quarter_note", "music", "Quarter Note", [
    { tag: "circle", attrs: { cx: 10.2, cy: 17, r: 4.5 }, role: "fill" },
    { tag: "path", attrs: { d: "M 13.8 15.2 C 14.5 16.5, 13.4 18.6, 11.3 19.6 C 9.2 20.6, 7 20.2, 6.3 18.9 C 5.6 17.6, 6.7 15.5, 8.8 14.5 C 10.9 13.5, 13.1 13.9, 13.8 15.2 Z", fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "line", attrs: { x1: 13.7, y1: 16, x2: 13.7, y2: 3.5 }, role: "stroke" },
    { tag: "line", attrs: { x1: 16.2, y1: 17, x2: 20.2, y2: 17, "stroke-width": 1.3 }, role: "stroke" },
  ]),

  staff_lines: sym("staff_lines", "music", "Musical Staff & Measure", [
    { tag: "line", attrs: { x1: 2.5, y1: 5.5, x2: 21.5, y2: 5.5, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.5, y1: 8.75, x2: 21.5, y2: 8.75, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.5, y1: 12, x2: 21.5, y2: 12, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.5, y1: 15.25, x2: 21.5, y2: 15.25, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.5, y1: 18.5, x2: 21.5, y2: 18.5, "stroke-width": 1.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 2.5, y1: 5.5, x2: 2.5, y2: 18.5 }, role: "stroke" },
    { tag: "line", attrs: { x1: 21.5, y1: 5.5, x2: 21.5, y2: 18.5 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 8.4, cy: 15.2, r: 1.8, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "circle", attrs: { cx: 15.4, cy: 12, r: 1.8, fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "polyline", attrs: { points: "10.1,15.2 10.1,7.6 17.1,5.6 17.1,12" }, role: "accent" },
  ]),

  // ── 6. Universal Explainer Anchors (general — 7) ──────────────────────────
  warning_tri: sym("warning_tri", "general", "Warning Alert Triangle", [
    { tag: "path", attrs: { d: "M 10.7 4.1 L 2.8 18.2 A 1.5 1.5 0 0 0 4.1 20.5 L 19.9 20.5 A 1.5 1.5 0 0 0 21.2 18.2 L 13.3 4.1 A 1.5 1.5 0 0 0 10.7 4.1 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 10.7 4.1 L 2.8 18.2 A 1.5 1.5 0 0 0 4.1 20.5 L 19.9 20.5 A 1.5 1.5 0 0 0 21.2 18.2 L 13.3 4.1 A 1.5 1.5 0 0 0 10.7 4.1 Z" }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 9.2, x2: 12, y2: 14.4 }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 17.4, r: 1.15, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  check_circle: sym("check_circle", "general", "Verified Check Circle", [
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "fill" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "8.2,12.3 10.8,14.9 16,9.3" }, role: "accent" },
  ]),

  clock_dial: sym("clock_dial", "general", "Clock Timing Dial", [
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "fill" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9 }, role: "stroke" },
    { tag: "polyline", attrs: { points: "12,6.8 12,12 15.8,14.2" }, role: "accent" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 1.1, fill: "currentColor", stroke: "none" }, role: "stroke" },
  ]),

  lightbulb: sym("lightbulb", "general", "Insight Lightbulb", [
    { tag: "path", attrs: { d: "M 12 4.5 A 5.6 5.6 0 0 0 8.2 14.2 C 8.8 14.8, 9.2 15.6, 9.3 16.5 L 14.7 16.5 C 14.8 15.6, 15.2 14.8, 15.8 14.2 A 5.6 5.6 0 0 0 12 4.5 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 12 4.5 A 5.6 5.6 0 0 0 8.2 14.2 C 8.8 14.8, 9.2 15.6, 9.3 16.5 L 14.7 16.5 C 14.8 15.6, 15.2 14.8, 15.8 14.2 A 5.6 5.6 0 0 0 12 4.5 Z" }, role: "stroke" },
    { tag: "line", attrs: { x1: 9.6, y1: 19, x2: 14.4, y2: 19 }, role: "stroke" },
    { tag: "line", attrs: { x1: 10.5, y1: 21.2, x2: 13.5, y2: 21.2 }, role: "stroke" },
    { tag: "line", attrs: { x1: 12, y1: 1.8, x2: 12, y2: 2.8 }, role: "accent" },
    { tag: "line", attrs: { x1: 4.5, y1: 4.8, x2: 5.4, y2: 5.7 }, role: "accent" },
    { tag: "line", attrs: { x1: 19.5, y1: 4.8, x2: 18.6, y2: 5.7 }, role: "accent" },
    { tag: "polyline", attrs: { points: "10.2,12 12,10.2 13.8,12" }, role: "accent" },
  ]),

  target_ring: sym("target_ring", "general", "Target Bullseye", [
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9.2 }, role: "fill" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 9.2 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 5.4 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 2.1, fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  sparkles: sym("sparkles", "general", "Highlight Sparkles", [
    { tag: "path", attrs: { d: "M 10 3.2 L 11.7 8.3 L 16.8 10 L 11.7 11.7 L 10 16.8 L 8.3 11.7 L 3.2 10 L 8.3 8.3 Z" }, role: "fill" },
    { tag: "path", attrs: { d: "M 10 3.2 L 11.7 8.3 L 16.8 10 L 11.7 11.7 L 10 16.8 L 8.3 11.7 L 3.2 10 L 8.3 8.3 Z" }, role: "stroke" },
    { tag: "path", attrs: { d: "M 18 3.5 L 18.8 5.8 L 21.1 6.6 L 18.8 7.4 L 18 9.7 L 17.2 7.4 L 14.9 6.6 L 17.2 5.8 Z", fill: "currentColor", stroke: "none" }, role: "accent" },
    { tag: "path", attrs: { d: "M 17.2 14.5 L 17.9 16.4 L 19.8 17.1 L 17.9 17.8 L 17.2 19.7 L 16.5 17.8 L 14.6 17.1 L 16.5 16.4 Z", fill: "currentColor", stroke: "none" }, role: "accent" },
  ]),

  person_badge: sym("person_badge", "general", "Person Badge", [
    { tag: "rect", attrs: { x: 3, y: 3, width: 18, height: 18, rx: 4 }, role: "fill" },
    { tag: "rect", attrs: { x: 3, y: 3, width: 18, height: 18, rx: 4 }, role: "stroke" },
    { tag: "circle", attrs: { cx: 12, cy: 9.4, r: 2.8 }, role: "accent" },
    { tag: "path", attrs: { d: "M 6.6 18.2 C 7.2 15.1, 9.2 14, 12 14 C 14.8 14, 16.8 15.1, 17.4 18.2" }, role: "stroke" },
  ]),
};

/**
 * List symbols filtered by domain, or grouped by all 6 domains when omitted.
 */
export function listSymbolsByDomain(domain) {
  if (domain !== undefined && domain !== null && String(domain).trim() !== "") {
    const key = String(domain).trim().toLowerCase();
    return Object.values(IMPULSE_SYMBOLS).filter((s) => s.domain === key);
  }
  const grouped = {};
  for (const d of SYMBOL_DOMAINS) grouped[d] = [];
  for (const s of Object.values(IMPULSE_SYMBOLS)) {
    if (grouped[s.domain]) grouped[s.domain].push(s);
  }
  return grouped;
}

const DOMAIN_KEYWORDS = {
  bio: [
    "biology", "bioengineering", "biotech", "molecular", "genetic", "genome", "genomics",
    "cell", "cellular", "vaccine", "therapeutics", "pharma", "crispr", "dna", "rna", "mrna",
    "protein", "enzyme", "antibody", "ribosome", "lipid", "nanoparticle", "mitochondria", "assay",
  ],
  finance: [
    "finance", "financial", "accounting", "mba", "gaap", "ifrs", "balance sheet", "ledger",
    "cash flow", "waterfall", "ebitda", "margin", "profit", "revenue", "valuation", "dcf",
    "audit", "cpa", "compound", "interest", "irr", "npv", "roi", "equity", "liabilities", "assets",
    "working capital", "unit economics", "capex", "opex", "budget",
  ],
  property: [
    "real estate", "property", "housing", "home", "mortgage", "lease", "rent", "rental",
    "landlord", "tenant", "escrow", "closing", "moving", "relocation", "relocate", "packing",
    "inspection", "appraisal", "floorplan", "blueprint", "neighborhood", "zoning", "title", "deed",
  ],
  craft: [
    "knitting", "knit", "crochet", "yarn", "wool", "fiber", "skein", "stitch", "purl",
    "stockinette", "garter", "gauge", "swatch", "tension", "amigurumi", "needle", "hook",
    "cast on", "bind off", "handcraft", "textile", "pattern", "chain stitch",
  ],
  music: [
    "music", "musical", "piano", "keyboard", "treble", "clef", "midi", "transcription",
    "arrangement", "arrange", "audio", "waveform", "acoustic", "metronome", "tempo", "bpm",
    "rhythm", "chord", "triad", "harmony", "voicing", "melody", "staff", "sheet music",
    "score", "daw", "pitch", "polyphonic", "note", "octave", "rehearsal",
  ],
  general: [
    "warning", "risk", "verify", "verified", "time", "latency", "speed", "insight",
    "target", "goal", "metric", "highlight", "user", "team", "stakeholder",
  ],
};

const SYMBOL_KEYWORDS = {
  // bio
  dna_helix: ["dna", "helix", "genome", "gene", "chromosom", "base pair", "sequencing", "genetic", "double strand"],
  mrna_strand: ["mrna", "rna", "codon", "transcript", "messenger", "single strand", "nucleotide", "uracil", "splice"],
  ribosome: ["ribosome", "translation", "polypeptide", "trna", "amino acid", "synthesis", "subunit"],
  lipid_nanoparticle: ["lnp", "lipid", "nanoparticle", "encapsulat", "delivery", "vesicle", "micelle", "carrier", "vaccine"],
  cell_membrane: ["membrane", "bilayer", "phospholipid", "channel", "receptor", "transmembrane", "cytoplasm", "endocytosis"],
  enzyme_scissors: ["crispr", "cas9", "enzyme", "restriction", "cleav", "edit", "splice", "cut", "nuclease", "scissors"],
  antibody: ["antibody", "igg", "immune", "antigen", "bind", "neutraliz", "epitope", "monoclonal"],
  protein_fold: ["protein", "fold", "alphafold", "ribbon", "tertiary", "conformation", "peptide", "domain", "active site"],
  atp_star: ["atp", "energy", "mitochondri", "metabolism", "phosphorylat", "cellular respiration", "synthase"],
  microscope: ["microscope", "imaging", "cell", "histology", "lab", "specimen", "optics", "magnif"],
  pipette: ["pipette", "assay", "reagent", "sample", "wet lab", "titration", "aliquot", "protocol", "droplet"],

  // finance
  balance_sheet: ["balance sheet", "assets", "liabilities", "equity", "solvency", "t-account", "working capital", "book value"],
  ledger_book: ["ledger", "journal", "double entry", "debit", "credit", "bookkeeping", "accounting", "gaap", "accrual"],
  cash_waterfall: ["waterfall", "cash flow", "bridge", "ebitda", "free cash", "fcf", "burn", "runway", "unit economics"],
  profit_bar: ["profit", "margin", "revenue", "earnings", "net income", "gross margin", "eps", "quarterly", "growth"],
  audit_stamp: ["audit", "cpa", "compliance", "sox", "verified", "attest", "reconcil", "controls", "tax"],
  compound_curve: ["compound", "interest", "exponential", "irr", "cagr", "roi", "npv", "dcf", "discount", "return"],
  briefcase: ["mba", "executive", "corporate", "strategy", "portfolio", "deal", "acquisition", "m&a", "firm", "capital"],

  // property
  house_blueprint: ["house", "home", "blueprint", "mortgage", "property", "architecture", "buyer", "seller", "roof", "listing"],
  lease_key: ["lease", "rent", "rental", "key", "tenant", "landlord", "move-in", "handover", "renewal", "deposit"],
  escrow_lock: ["escrow", "closing", "earnest", "title", "deed", "contingency", "underwrit", "down payment", "trust"],
  moving_box: ["moving", "move", "relocat", "pack", "box", "carton", "movers", "truck", "inventory", "declutter"],
  location_pin: ["location", "neighborhood", "commute", "map", "district", "zip", "comps", "proximity", "walkscore"],
  inspection_shield: ["inspection", "inspector", "appraisal", "warranty", "defect", "radon", "structural", "insurance", "disclosure"],
  floorplan_grid: ["floorplan", "floor plan", "sqft", "square foot", "room", "layout", "zoning", "footprint", "renovation"],

  // craft
  yarn_ball: ["yarn", "wool", "skein", "fiber", "ply", "worsted", "merino", "cotton", "hank", "stash", "weight"],
  crochet_hook: ["crochet", "hook", "amigurumi", "slip stitch", "single crochet", "double crochet", "magic ring", "granny"],
  knitting_needles: ["knit", "knitting", "needle", "circular", "dpn", "cast on", "bind off", "cable", "raglan"],
  knit_stitch_v: ["knit stitch", "stockinette", "v-shape", "right side", "stitch", "decrease", "increase", "k2tog"],
  purl_bump: ["purl", "garter", "bump", "ridge", "wrong side", "ribbing", "seed stitch", "moss"],
  crochet_chain: ["chain", "foundation", "braid", "loop", "turning chain", "lace", "cord"],
  gauge_swatch: ["gauge", "swatch", "tension", "blocking", "rows per inch", "stitches per inch", "measure", "sizing", "fit"],

  // music
  treble_clef: ["treble", "clef", "g-clef", "notation", "sight-read", "sight read", "classical", "solfege", "score"],
  piano_keys: ["piano", "keyboard", "keys", "octave", "fingering", "scale", "pedal", "ivory", "accompaniment"],
  waveform_bars: ["waveform", "audio", "sound", "spectrum", "frequency", "fft", "onset", "acoustic", "timbre", "signal"],
  midi_piano_roll: ["midi", "piano roll", "transcription", "daw", "quantize", "velocity", "polyphonic", "stem", "synth", "ai music"],
  metronome: ["metronome", "tempo", "bpm", "rhythm", "beat", "groove", "timing", "syncopation", "pulse", "rubato"],
  chord_triad: ["chord", "triad", "harmony", "voicing", "inversion", "progression", "cadence", "arpeggio", "interval", "major", "minor"],
  quarter_note: ["quarter note", "note", "melody", "pitch", "phrase", "articulation", "dynamics", "rest", "duration"],
  staff_lines: ["staff", "sheet music", "measure", "barline", "arrangement", "lead sheet", "transcribe", "partitura", "stave"],

  // general
  warning_tri: ["warning", "risk", "pitfall", "trap", "bottleneck", "stall", "failure", "error", "danger", "alert", "mistake"],
  check_circle: ["verify", "verified", "check", "pass", "solved", "proof", "optimal", "valid", "complete", "ship"],
  clock_dial: ["time", "latency", "deadline", "schedule", "speed", "duration", "wait", "fast", "slow", "minute", "hour", "second"],
  lightbulb: ["insight", "idea", "breakthrough", "aha", "principle", "concept", "mental model", "takeaway", "lesson"],
  target_ring: ["target", "goal", "kpi", "benchmark", "precision", "accuracy", "focus", "objective", "outcome"],
  sparkles: ["ai", "model", "magic", "automate", "smart", "engine", "novel", "generative", "clean"],
  person_badge: ["user", "learner", "customer", "owner", "team", "stakeholder", "buyer", "musician", "patient", "analyst"],
};

function matchesTerm(haystack, term) {
  if (!haystack || !term) return false;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (term.length <= 4 && !term.includes(" ")) {
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(haystack);
  }
  return new RegExp(`(?:^|[^a-z0-9])${escaped}`, "i").test(haystack);
}

/**
 * Scan a topicSpec ({ title, domain, facts, learnerContext, sourceLabel }) and return
 * 6-10 most relevant symbol IDs + a crisp one-line authoring guide for LLM scene authors.
 */
export function suggestSymbolsForTopic(topicSpec = {}) {
  const spec = typeof topicSpec === "string"
    ? { title: topicSpec, domain: "", facts: [] }
    : (topicSpec && typeof topicSpec === "object" ? topicSpec : {});

  const titleText = String(spec.title || "").toLowerCase();
  const domainText = String(spec.domain || "").toLowerCase();
  const contextText = `${String(spec.learnerContext || "")} ${String(spec.sourceLabel || "")}`.toLowerCase();
  const factsArr = Array.isArray(spec.facts)
    ? spec.facts.map((f) => (typeof f === "string" ? f : JSON.stringify(f || "")))
    : [String(spec.facts || "")];
  const factsText = factsArr.join(" ").toLowerCase();

  // 1. Score domains
  const domainScores = {};
  for (const d of SYMBOL_DOMAINS) {
    let ds = 0;
    for (const kw of (DOMAIN_KEYWORDS[d] || [])) {
      if (matchesTerm(domainText, kw)) ds += 5;
      if (matchesTerm(titleText, kw)) ds += 4;
      if (matchesTerm(contextText, kw)) ds += 2;
      if (matchesTerm(factsText, kw)) ds += 1.5;
    }
    domainScores[d] = ds;
  }

  const specialistDomains = SYMBOL_DOMAINS.filter((d) => d !== "general");
  const topDomainScore = Math.max(...specialistDomains.map((d) => domainScores[d]), 0);
  const matchedDomains = specialistDomains
    .filter((d) => domainScores[d] > 0 && domainScores[d] >= topDomainScore * 0.45)
    .sort((a, b) => domainScores[b] - domainScores[a]);

  // 2. Score individual symbols
  const scored = Object.values(IMPULSE_SYMBOLS).map((entry, idx) => {
    let score = 0;
    const kws = SYMBOL_KEYWORDS[entry.id] || [];
    for (const kw of kws) {
      if (matchesTerm(titleText, kw)) score += 6;
      if (matchesTerm(domainText, kw)) score += 5;
      if (matchesTerm(contextText, kw)) score += 2.5;
      if (matchesTerm(factsText, kw)) score += 2.5;
    }
    if (entry.domain !== "general" && matchedDomains.includes(entry.domain)) {
      const rankBoost = entry.domain === matchedDomains[0] ? 4.5 : 2.5;
      score += rankBoost;
    }
    if (entry.domain === "general" && matchedDomains.length === 0) {
      score += 2.5;
    }
    return { entry, score, idx };
  });

  scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));

  // 3. Select 8 crisp symbols (guaranteed 6-10) balancing domain icons + 1-2 universal anchors
  const selected = [];
  const seen = new Set();
  const pushSym = (entry) => {
    if (!entry || seen.has(entry.id) || selected.length >= 10) return;
    seen.add(entry.id);
    selected.push(entry);
  };

  if (matchedDomains.length > 0) {
    // Up to 6 top-scoring specialist symbols from matched domain(s)
    for (const item of scored) {
      if (selected.length >= 6) break;
      if (item.entry.domain !== "general" && item.score > 0) pushSym(item.entry);
    }
    // Add 2 relevant general anchors (e.g. warning_tri, check_circle, lightbulb, clock_dial)
    const generalScored = scored.filter((item) => item.entry.domain === "general");
    for (const item of generalScored.slice(0, 2)) pushSym(item.entry);
    // Top up to 8 with next-best matched specialist symbols if available
    for (const item of scored) {
      if (selected.length >= 8) break;
      if (item.score > 0) pushSym(item.entry);
    }
  } else {
    // Generic/cross-cutting topic: pick top keyword hits + universal set
    for (const item of scored) {
      if (selected.length >= 8) break;
      if (item.score > 0) pushSym(item.entry);
    }
    for (const id of ["lightbulb", "target_ring", "check_circle", "warning_tri", "clock_dial", "sparkles", "profit_bar", "person_badge"]) {
      if (selected.length >= 8) break;
      pushSym(IMPULSE_SYMBOLS[id]);
    }
  }

  const finalIds = selected.slice(0, 10).map((e) => e.id);
  const finalEntries = selected.slice(0, 10).map((e) => ({ id: e.id, domain: e.domain, label: e.label }));
  const domainsOut = matchedDomains.length > 0 ? matchedDomains : ["general"];
  const catalogStr = finalEntries.map((e) => `${e.id} (${e.label})`).join(", ");
  const guide = `Suggested vector symbols — api.symbol(svg, name, { x, y, size, color, accent, badgeBg }): ${catalogStr}.`;

  return {
    domains: domainsOut,
    symbols: finalIds,
    entries: finalEntries,
    guide,
  };
}

// Compact browser payload (100% CSP-safe structured SVG descriptors; zero URL literals)
const COMPACT_BROWSER_SYMBOLS = Object.fromEntries(
  Object.values(IMPULSE_SYMBOLS).map((s) => [
    s.id,
    s.shapes.map((sh) => (
      sh.role && sh.role !== "stroke"
        ? { tag: sh.tag, attrs: sh.attrs, role: sh.role }
        : { tag: sh.tag, attrs: sh.attrs }
    )),
  ]),
);

export const SYMBOLS_BROWSER_SOURCE = `
const IMP_SYMBOLS = ${JSON.stringify(COMPACT_BROWSER_SYMBOLS)};

function renderImpulseSymbol(el, parentSvg, name, {
  x = 0,
  y = 0,
  size = 32,
  color = "#0f172a",
  accent = "#0f766e",
  fill = "none",
  strokeWidth = 1.9,
  rot = 0,
  opacity = 1,
  badgeBg = null,
  badgeBorder = null,
  badgeShape = "circle",
} = {}) {
  const raw = String(name || "").trim();
  const norm = raw.toLowerCase().replace(/[\\s-]+/g, "_");
  const resolvedId = IMP_SYMBOLS[raw] ? raw : (IMP_SYMBOLS[norm] ? norm : "sparkles");
  const shapes = IMP_SYMBOLS[resolvedId] || [];
  const s = Math.max(4, Number(size) || 32);
  const op = Math.max(0, Math.min(1, Number(opacity ?? 1)));
  const g = el("g", {
    class: "imp-symbol",
    "data-symbol": resolvedId,
    transform: "translate(" + (Number(x) || 0).toFixed(2) + "," + (Number(y) || 0).toFixed(2) + ")",
    opacity: op.toFixed(3),
  });

  if (badgeBg || badgeBorder) {
    if (badgeShape === "square" || badgeShape === "rounded") {
      const bw = s * 1.34;
      const half = bw / 2;
      const rx = badgeShape === "square" ? 2 : Math.max(3, bw * 0.22);
      g.appendChild(el("rect", {
        x: (-half).toFixed(2),
        y: (-half).toFixed(2),
        width: bw.toFixed(2),
        height: bw.toFixed(2),
        rx: rx.toFixed(2),
        fill: badgeBg || "none",
        stroke: badgeBorder || "none",
        "stroke-width": badgeBorder ? "1.5" : "0",
      }));
    } else {
      g.appendChild(el("circle", {
        cx: "0",
        cy: "0",
        r: (s * 0.68).toFixed(2),
        fill: badgeBg || "none",
        stroke: badgeBorder || "none",
        "stroke-width": badgeBorder ? "1.5" : "0",
      }));
    }
  }

  const sc = s / 24;
  const rotNum = Number(rot) || 0;
  const innerTf = (Math.abs(rotNum) > 0.01 ? "rotate(" + rotNum.toFixed(2) + ") " : "")
    + "scale(" + sc.toFixed(4) + ") translate(-12,-12)";
  const inner = el("g", { transform: innerTf });
  const baseSw = Math.max(0.4, Number(strokeWidth) || 1.9);
  const swRatio = baseSw / 1.9;
  const customFill = fill && fill !== "none";

  for (let i = 0; i < shapes.length; i++) {
    const sh = shapes[i];
    const role = sh.role || "stroke";
    const a = Object.assign({}, sh.attrs || {});

    if (a["stroke-width"] !== undefined) {
      a["stroke-width"] = (Number(a["stroke-width"]) * swRatio).toFixed(2);
    }

    if (role === "fill") {
      a.fill = customFill ? fill : accent;
      if (a["fill-opacity"] === undefined) a["fill-opacity"] = customFill ? "1" : "0.18";
      if (a.stroke === undefined) a.stroke = "none";
      else if (a.stroke === "currentColor") a.stroke = color;
    } else if (role === "accent") {
      if (a.stroke !== "none") a.stroke = accent;
      if (a.fill === "currentColor") a.fill = accent;
      else if (a.fill === undefined) a.fill = "none";
      if (a.stroke !== "none") {
        if (a["stroke-width"] === undefined) a["stroke-width"] = baseSw.toFixed(2);
        if (a["stroke-linecap"] === undefined) a["stroke-linecap"] = "round";
        if (a["stroke-linejoin"] === undefined) a["stroke-linejoin"] = "round";
      }
    } else {
      if (a.stroke !== "none") a.stroke = color;
      if (a.fill === "currentColor") a.fill = color;
      else if (a.fill === undefined) a.fill = "none";
      if (a.stroke !== "none") {
        if (a["stroke-width"] === undefined) a["stroke-width"] = baseSw.toFixed(2);
        if (a["stroke-linecap"] === undefined) a["stroke-linecap"] = "round";
        if (a["stroke-linejoin"] === undefined) a["stroke-linejoin"] = "round";
      }
    }

    inner.appendChild(el(sh.tag, a));
  }

  g.appendChild(inner);
  if (parentSvg && typeof parentSvg.appendChild === "function") {
    parentSvg.appendChild(g);
  }
  return g;
}
`;
