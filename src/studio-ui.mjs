/**
 * impulse/src/studio-ui.mjs — Zero-Dependency Impulse Studio Web UI (Apache-2.0)
 *
 * Tactile Swiss editorial studio workbench with docked Left Stage Rail (72px) +
 * Adjacent Left Editor Drawer (360px / 520px) + Full-Bleed Right Preview Stage &
 * 132px Multi-Layer Timeline (ruler, proportional scene clips, draggable true-position
 * beat markers, real narration waveform, 60fps draggable playhead, and full slide strip).
 *
 * 100% self-contained HTML/CSS/JS, zero external CDN/font requests, zero http(s) URLs,
 * full light & dark mode parity, draft-protected autosave, and WCAG AA contrast.
 */

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderStudioUiHtml({ title = "Impulse Studio", version = "1.1.0", studioToken = "" } = {}) {
  const safeTokenJson = JSON.stringify(String(studioToken || "")).replace(/<\/script/gi, "<\\/script");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escHtml(title)} — Impulse Studio</title>
<style>
  :root {
    --bg: #f6f5f2;
    --surface: #ffffff;
    --surface-rail: #f7f6f2;
    --surface-2: #efede7;
    --surface-hover: #e8e5dd;
    --mat: #eae7df;
    --ink: #141413;
    --ink-2: #3b3a36;
    --mute: #615e57;
    --rule: #e2dfd7;
    --rule-strong: #c9c4b8;
    --accent: #0f766e;
    --accent-soft: rgba(15, 118, 110, 0.11);
    --accent-ink: #ffffff;
    --warn: #b45309;
    --warn-soft: rgba(180, 83, 9, 0.12);
    --danger: #b91c1c;
    --danger-soft: rgba(185, 28, 28, 0.1);
    --shadow-stage: 0 10px 32px rgba(20, 20, 19, 0.09), 0 1px 3px rgba(20, 20, 19, 0.07);
    --shadow-pop: 0 12px 32px rgba(20, 20, 19, 0.14), 0 1px 3px rgba(20, 20, 19, 0.08);
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  }
  html.dark {
    --bg: #0f131a;
    --surface: #151b24;
    --surface-rail: #11161f;
    --surface-2: #1c2432;
    --surface-hover: #242e3f;
    --mat: #10141b;
    --ink: #f1f5f9;
    --ink-2: #cbd5e1;
    --mute: #94a3b8;
    --rule: #232d3d;
    --rule-strong: #324055;
    --accent: #2dd4bf;
    --accent-soft: rgba(45, 212, 191, 0.15);
    --accent-ink: #081214;
    --warn: #f59e0b;
    --warn-soft: rgba(245, 158, 11, 0.16);
    --danger: #f87171;
    --danger-soft: rgba(248, 113, 113, 0.14);
    --shadow-stage: 0 16px 42px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(255, 255, 255, 0.06);
    --shadow-pop: 0 16px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08);
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    overflow: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: var(--sans);
    font-size: 13px;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  button, select, input, textarea {
    font: inherit;
    color: inherit;
  }
  button {
    cursor: pointer;
    border: 1px solid transparent;
    background: transparent;
    border-radius: 6px;
    transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out), color 140ms var(--ease-out), transform 110ms var(--ease-out);
  }
  button:active:not(:disabled) { transform: scale(0.97); }
  button:disabled { opacity: 0.44; cursor: not-allowed; }
  button:focus-visible, select:focus-visible, input:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  /* Custom Range Sliders — zero browser-blue, zero harsh dark track */
  input[type="range"].mix-slider {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 20px;
    margin: 0;
    background: transparent;
    cursor: pointer;
  }
  input[type="range"].mix-slider::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(to right, var(--accent) var(--pct, 100%), var(--rule-strong) var(--pct, 100%));
  }
  input[type="range"].mix-slider.is-muted::-webkit-slider-runnable-track {
    background: var(--rule-strong);
  }
  input[type="range"].mix-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 14px;
    height: 14px;
    margin-top: -5px;
    border-radius: 50%;
    background: var(--surface);
    border: 2px solid var(--accent);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
    transition: transform 110ms var(--ease-out);
  }
  input[type="range"].mix-slider.is-muted::-webkit-slider-thumb {
    border-color: var(--mute);
  }
  input[type="range"].mix-slider:hover::-webkit-slider-thumb { transform: scale(1.12); }
  input[type="range"].mix-slider::-moz-range-track {
    height: 4px;
    border-radius: 999px;
    background: var(--rule-strong);
    border: 0;
  }
  input[type="range"].mix-slider::-moz-range-progress {
    height: 4px;
    border-radius: 999px;
    background: var(--accent);
  }
  input[type="range"].mix-slider::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--surface);
    border: 2px solid var(--accent);
  }

  /* Shell Layout */
  .app {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 48px minmax(0, 1fr);
    height: 100vh;
    width: 100vw;
  }

  /* Top Bar (48px — clean 3 zones) */
  .topbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 0 12px 0 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--rule);
    z-index: 30;
  }
  .tb-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .brand-mark {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: var(--ink);
    color: var(--surface);
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }
  .proj-title {
    font-weight: 600;
    font-size: 13px;
    letter-spacing: -0.01em;
    color: var(--ink);
    max-width: 360px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .save-pill {
    font-size: 11px;
    font-weight: 500;
    color: var(--mute);
    white-space: nowrap;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    border-radius: 999px;
    background: transparent;
    border: 0;
  }
  .save-pill.is-saving { color: var(--ink-2); }
  .save-pill.is-dirty { color: var(--warn); background: var(--warn-soft); }
  .save-pill.is-error { color: var(--danger); background: var(--danger-soft); cursor: pointer; }
  .save-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--mute);
    opacity: 0.6;
  }
  .save-pill.is-saving .save-dot { background: var(--accent); opacity: 1; }
  .save-pill.is-dirty .save-dot { background: var(--warn); opacity: 1; }
  .save-pill.is-error .save-dot { background: var(--danger); opacity: 1; }

  .tb-center {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .seg {
    display: inline-flex;
    align-items: center;
    height: 32px;
    padding: 3px;
    background: var(--surface-2);
    border: 1px solid var(--rule);
    border-radius: 6px;
    gap: 2px;
  }
  .seg button {
    height: 24px;
    padding: 0 10px;
    font-size: 12px;
    font-weight: 500;
    color: var(--mute);
    border-radius: 4px;
    border: 1px solid transparent;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
  }
  .seg button:hover:not(.active) { color: var(--ink); }
  .seg button.active {
    background: var(--surface);
    color: var(--ink);
    border-color: var(--rule);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  }

  .tb-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    position: relative;
  }
  .icon-btn {
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--rule);
    background: var(--surface);
    color: var(--ink-2);
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--ink); }
  .icon-btn.neutral-on {
    background: var(--surface-2);
    border-color: var(--rule-strong);
    color: var(--ink);
  }
  .btn-outline {
    height: 32px;
    padding: 0 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--rule-strong);
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
  }
  .btn-outline:hover:not(:disabled) { background: var(--surface-2); }
  .btn-primary {
    height: 32px;
    padding: 0 14px;
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-ink);
    background: var(--accent);
    border: 1px solid var(--accent);
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
    text-align: center;
  }
  .btn-primary:hover:not(:disabled) { filter: brightness(1.06); }
  .btn-primary.is-open {
    background: var(--surface);
    color: var(--ink);
    border-color: var(--rule-strong);
  }
  .btn-primary.is-open:hover:not(:disabled) {
    filter: none;
    background: var(--surface-2);
  }
  .btn-full { width: 100%; }

  /* Popovers (Help & Overflow Menu) */
  .popover {
    position: fixed;
    top: 52px;
    right: 12px;
    width: 264px;
    background: var(--surface);
    border: 1px solid var(--rule-strong);
    border-radius: 8px;
    box-shadow: var(--shadow-pop);
    padding: 8px;
    z-index: 60;
    display: none;
    flex-direction: column;
    gap: 4px;
  }
  .popover.open { display: flex; }
  .pop-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border-radius: 5px;
    font-size: 12.5px;
    color: var(--ink);
    text-align: left;
  }
  .pop-item:hover { background: var(--surface-2); }
  .pop-sep { height: 1px; background: var(--rule); margin: 4px 0; }
  .pop-head {
    padding: 4px 10px 2px;
    font-size: 11px;
    font-weight: 600;
    color: var(--mute);
  }
  .kbd-list {
    padding: 4px 10px 6px;
    display: grid;
    gap: 6px;
    font-size: 12px;
    color: var(--ink-2);
  }
  .kbd-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  kbd {
    font-family: var(--mono);
    font-size: 11px;
    padding: 1px 5px;
    border: 1px solid var(--rule-strong);
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--ink);
  }
  .pop-badge {
    font-size: 11px;
    font-weight: 500;
    color: var(--mute);
  }
  .pop-badge.on { color: var(--accent); font-weight: 600; }

  /* Main Workbench: 72px Left Rail + 360px/520px Left Drawer + Flexible Canvas/Timeline */
  .workbench {
    position: relative;
    display: grid;
    grid-template-columns: 72px 360px minmax(0, 1fr);
    min-height: 0;
    height: 100%;
  }
  .workbench.drawer-wide {
    grid-template-columns: 72px 520px minmax(0, 1fr);
  }
  .workbench.drawer-collapsed {
    grid-template-columns: 72px 0px minmax(0, 1fr);
  }

  /* Left Stage Rail (72px) — Joined Seamlessly to Drawer */
  .rail {
    background: var(--surface-rail);
    border-right: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 8px 0;
    gap: 2px;
    min-height: 0;
    z-index: 12;
  }
  .stage-btn {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 58px;
    padding: 6px 4px;
    border-radius: 0;
    border: 0;
    border-left: 2px solid transparent;
    color: var(--mute);
    background: transparent;
  }
  .stage-btn:hover {
    color: var(--ink);
    background: var(--surface-2);
  }
  .stage-btn.active {
    background: var(--surface);
    color: var(--ink);
    border-left: 2px solid var(--accent);
    margin-right: -1px;
    padding-right: 5px;
    z-index: 2;
  }
  .workbench.drawer-collapsed .stage-btn.active {
    margin-right: 0;
    padding-right: 4px;
    background: var(--surface-2);
  }
  .stage-btn svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }
  .stage-btn.active svg { color: var(--accent); }
  .stage-lbl {
    font-size: 11px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.01em;
  }
  .stage-dot {
    position: absolute;
    top: 10px;
    right: 14px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: none;
  }
  .stage-dot.edited { display: block; background: var(--accent); }
  .stage-dot.stale { display: block; background: var(--warn); }
  .stage-dot.error { display: block; background: var(--danger); }

  /* Adjacent Left Editor Drawer (360px / 520px) */
  .drawer {
    background: var(--surface);
    border-right: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
    z-index: 10;
  }
  .workbench.drawer-collapsed .drawer {
    border-right: 0;
    visibility: hidden;
    pointer-events: none;
  }
  .drawer-head {
    flex: 0 0 52px;
    height: 52px;
    padding: 0 12px 0 16px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--surface);
  }
  .drawer-head-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .drawer-title {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pill-tag {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--mute);
    white-space: nowrap;
  }
  .pill-tag.warn {
    background: var(--warn-soft);
    color: var(--warn);
  }
  .drawer-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .drawer-foot {
    flex: 0 0 56px;
    height: 56px;
    padding: 0 16px;
    border-top: 1px solid var(--rule);
    background: var(--surface);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .drawer-foot.hidden { display: none; }

  /* Get Started Checklist (Calm, non-blocking, inside drawer top) */
  .checklist {
    padding-bottom: 14px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .checklist-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .checklist-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .checklist-count {
    font-size: 11px;
    font-weight: 600;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .checklist-dismiss {
    width: 24px;
    height: 24px;
    padding: 0;
    color: var(--mute);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
  }
  .checklist-dismiss:hover { background: var(--surface-2); color: var(--ink); }
  .check-row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 26px;
    padding: 0 6px;
    border-radius: 5px;
    font-size: 12px;
    color: var(--ink-2);
    text-align: left;
  }
  .check-row:hover { background: var(--surface-2); color: var(--ink); }
  .check-row.done { color: var(--mute); }
  .check-row.done span.check-txt { text-decoration: line-through; }
  .check-box {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1.5px solid var(--rule-strong);
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: var(--accent-ink);
  }
  .check-row.done .check-box {
    background: var(--accent);
    border-color: var(--accent);
  }

  /* Hairline-divided Drawer Sections (NO nested cards inside panels!) */
  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section + .section {
    padding-top: 16px;
    border-top: 1px solid var(--rule);
  }
  .sec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sec-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink);
  }
  .link-btn {
    font-size: 11.5px;
    font-weight: 500;
    color: var(--accent);
    padding: 2px 4px;
    border-radius: 4px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .link-btn:hover { background: var(--accent-soft); }

  /* Form Controls (32px height, 6px radius, 12px labels, 13px inputs) */
  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .field label {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-2);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .field-hint {
    font-size: 11px;
    font-weight: 400;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .field input[type="text"],
  .field select {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border: 1px solid var(--rule-strong);
    border-radius: 6px;
    background: var(--bg);
    color: var(--ink);
    font-size: 13px;
  }
  .field textarea {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--rule-strong);
    border-radius: 6px;
    background: var(--bg);
    color: var(--ink);
    font-size: 13px;
    line-height: 1.48;
    min-height: 104px;
    resize: vertical;
  }
  .field textarea.code {
    font-family: var(--mono);
    font-size: 11.5px;
    line-height: 1.45;
    min-height: 420px;
    tab-size: 2;
  }
  .row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .help-note {
    font-size: 12px;
    color: var(--mute);
    line-height: 1.45;
  }

  /* Scene Strip Tabs inside Story / Code */
  .scene-tabs {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .scene-tab {
    height: 28px;
    min-width: 34px;
    padding: 0 10px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: var(--bg);
    color: var(--ink-2);
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    position: relative;
  }
  .scene-tab:hover:not(.active) { background: var(--surface-2); }
  .scene-tab.active {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
  .scene-tab.has-draft::after {
    content: "";
    position: absolute;
    top: 3px;
    right: 3px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--warn);
  }
  .scene-tab.active.has-draft::after { background: var(--accent-ink); }

  /* Visual World Swatches */
  .theme-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .theme-swatch {
    border: 1px solid var(--rule);
    border-radius: 6px;
    padding: 6px;
    background: var(--bg);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .theme-swatch:hover { border-color: var(--rule-strong); }
  .theme-swatch.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
    background: var(--surface);
  }
  .swatch-bar {
    height: 16px;
    border-radius: 3px;
    border: 1px solid rgba(128, 128, 128, 0.22);
    display: flex;
    overflow: hidden;
  }
  .swatch-name {
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--ink);
  }

  /* Artwork Plates (Clean Hairline Rows) */
  .art-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .art-item + .art-item {
    padding-top: 16px;
    border-top: 1px solid var(--rule);
  }
  .art-thumb {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    display: block;
    border-radius: 6px;
    border: 1px solid var(--rule);
    background: var(--mat);
  }
  .art-name {
    font-size: 13px;
    font-weight: 700;
    color: var(--ink);
  }
  .art-usage {
    font-size: 12px;
    color: var(--mute);
  }
  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    font-size: 11px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--ink-2);
  }

  /* Sound Mixer Channels — Identical Rows (0-100) */
  .mix-row {
    display: grid;
    grid-template-columns: 20px 52px 28px minmax(0, 1fr) 36px;
    align-items: center;
    gap: 8px;
    height: 36px;
  }
  .mix-icon {
    color: var(--mute);
    display: grid;
    place-items: center;
  }
  .mix-name {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .mix-mute {
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 6px;
    border: 1px solid var(--rule);
    background: var(--surface-2);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
  .mix-mute:hover { background: var(--surface-hover); }
  .mix-mute.muted {
    background: transparent;
    color: var(--mute);
    border-color: var(--rule);
  }
  .mix-pct {
    font-family: var(--mono);
    font-size: 11.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: var(--ink-2);
  }
  .mix-pct.muted { color: var(--mute); }

  .sfx-chips {
    display: flex;
    flex-wrap: nowrap;
    gap: 5px;
  }
  .sfx-chip {
    flex: 1 1 auto;
    height: 30px;
    padding: 0 7px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: var(--bg);
    color: var(--ink-2);
    font-size: 11.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    white-space: nowrap;
  }
  .sfx-chip svg { flex-shrink: 0; }
  .sfx-chip:hover {
    background: var(--surface-2);
    border-color: var(--rule-strong);
    color: var(--ink);
  }

  /* Export Format Selector & Single-Line Finished Files */
  .exp-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .exp-opt {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    padding: 9px 11px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: var(--bg);
    text-align: left;
  }
  .exp-opt:hover { border-color: var(--rule-strong); background: var(--surface-2); }
  .exp-opt.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
    background: var(--surface);
  }
  .exp-opt-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .exp-opt strong { font-size: 12.5px; font-weight: 600; color: var(--ink); }
  .exp-opt span { font-size: 11.5px; color: var(--mute); }
  .exp-radio {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1.5px solid var(--rule-strong);
    flex-shrink: 0;
  }
  .exp-opt.selected .exp-radio {
    border-color: var(--accent);
    border-width: 4px;
  }

  .file-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .file-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 7px 0;
    border-bottom: 1px solid var(--rule);
    font-size: 12px;
  }
  .file-row:last-child { border-bottom: 0; }
  .file-name {
    flex: 1 1 auto;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ink);
    font-weight: 500;
  }
  .file-size {
    flex: 0 0 auto;
    font-size: 11px;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .file-acts {
    flex: 0 0 auto;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }
  .file-acts a {
    color: var(--accent);
    text-decoration: none;
    font-weight: 600;
  }
  .file-acts a:hover { text-decoration: underline; }

  .err-banner {
    padding: 8px 10px;
    border: 1px solid var(--danger);
    border-radius: 6px;
    background: var(--danger-soft);
    color: var(--danger);
    font-size: 11.5px;
    font-family: var(--mono);
    white-space: pre-wrap;
  }
  .warn-banner {
    padding: 10px;
    border: 1px solid var(--warn);
    border-radius: 6px;
    background: var(--warn-soft);
    color: var(--ink);
    font-size: 12px;
    line-height: 1.45;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  /* Right Preview Stage + 132px Timeline */
  .stage-col {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) 132px;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: var(--mat);
  }
  .stage-viewport {
    position: relative;
    container-type: size;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }
  .stage-frame-shell {
    position: relative;
    flex-shrink: 0;
    background: var(--surface);
    border: 1px solid var(--rule-strong);
    border-radius: 4px;
    box-shadow: var(--shadow-stage);
    overflow: hidden;
  }
  /* Exact 100cqw/100cqh (content-box inside 24px viewport padding) -> 960x540 at 1440x900! */
  .stage-frame-shell.vp-desktop {
    width: min(100cqw, calc(100cqh * 16 / 9));
    height: min(100cqh, calc(100cqw * 9 / 16));
  }
  .stage-frame-shell.vp-tablet {
    width: min(100cqw, calc(100cqh * 4 / 3));
    height: min(100cqh, calc(100cqw * 3 / 4));
  }
  .stage-frame-shell.vp-mobile {
    width: min(100cqw, calc(100cqh * 9 / 16));
    height: min(100cqh, calc(100cqw * 16 / 9));
  }
  .stage-frame-shell iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    background: transparent;
  }
  .xray-hud {
    position: absolute;
    top: 6px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 14;
    background: rgba(15, 23, 42, 0.92);
    color: #f8fafc;
    border: 1px solid rgba(45, 212, 191, 0.5);
    border-radius: 6px;
    padding: 4px 10px;
    font-family: var(--mono);
    font-size: 11px;
    display: none;
    gap: 10px;
    align-items: center;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  }
  .xray-hud.visible { display: inline-flex; }
  .xray-hud b { color: #2dd4bf; font-weight: 600; }

  /* 132px Multi-Layer Timeline */
  .timeline {
    height: 132px;
    background: var(--surface);
    border-top: 1px solid var(--rule);
    padding: 6px 16px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    user-select: none;
  }
  .tl-controls {
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
  }
  .tl-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .tl-play {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--surface);
    border: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }
  .tl-play:hover { opacity: 0.88; }
  .tl-step {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: 1px solid var(--rule);
    background: var(--surface);
    color: var(--ink-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }
  .tl-step:hover { background: var(--surface-2); color: var(--ink); }
  .tl-clock {
    font-family: var(--mono);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--ink-2);
    padding-left: 4px;
    white-space: nowrap;
  }
  .tl-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .tl-speed {
    height: 28px;
    padding: 0 8px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: var(--surface);
    color: var(--ink-2);
    font-size: 11.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  .tl-toggle {
    height: 28px;
    padding: 0 9px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: transparent;
    color: var(--mute);
    font-size: 11.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }
  .tl-toggle:hover { background: var(--surface-2); color: var(--ink); }
  .tl-toggle.on {
    background: var(--surface-2);
    border-color: var(--rule-strong);
    color: var(--ink);
  }

  /* Video Timeline Track (14px ruler + 42px clips + 24px waveform = 80px) */
  .tl-track-wrap {
    position: relative;
    height: 80px;
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    cursor: pointer;
  }
  .tl-ruler {
    position: relative;
    height: 14px;
    border-bottom: 1px solid var(--rule);
    overflow: hidden;
  }
  .tl-tick {
    position: absolute;
    top: 0;
    height: 100%;
    display: flex;
    align-items: center;
    padding-left: 4px;
    border-left: 1px solid var(--rule-strong);
    font-family: var(--mono);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    color: var(--mute);
    pointer-events: none;
  }
  .tl-clips {
    position: relative;
    height: 42px;
    display: flex;
    gap: 3px;
    padding: 2px 0;
    min-width: 0;
  }
  .tl-clip {
    container-type: inline-size;
    position: relative;
    height: 38px;
    min-width: 0;
    background: var(--surface-2);
    border: 1px solid var(--rule);
    border-radius: 5px;
    padding: 4px 7px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 4px;
    overflow: hidden;
    cursor: pointer;
  }
  .tl-clip:hover { border-color: var(--rule-strong); }
  .tl-clip.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .tl-clip-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
    line-height: 1.22;
    white-space: normal;
    overflow-wrap: break-word;
    min-width: 0;
  }
  .tl-clip-dur {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--mute);
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
    line-height: 1.22;
  }
  @container (max-width: 185px) {
    .tl-clip-dur { display: none; }
  }

  /* True-Position Draggable Beat Markers (8px diamond at clip/wave seam, 24px hit area) */
  .tl-beats-layer {
    position: absolute;
    left: 0;
    right: 0;
    top: 44px;
    height: 24px;
    pointer-events: none;
    z-index: 4;
  }
  .beat-pin {
    position: absolute;
    top: 0;
    width: 24px;
    height: 24px;
    margin-left: -12px;
    padding: 0;
    border: 0;
    background: transparent;
    pointer-events: auto;
    display: grid;
    place-items: center;
    cursor: ew-resize;
  }
  .beat-pin:active { transform: none; }
  .beat-diamond {
    width: 8px;
    height: 8px;
    transform: rotate(45deg);
    border-radius: 1.5px;
    background: var(--surface);
    border: 1.5px solid var(--ink-2);
    transition: transform 110ms var(--ease-out), border-color 110ms var(--ease-out), background-color 110ms var(--ease-out);
  }
  .beat-pin:hover .beat-diamond,
  .beat-pin.dragging .beat-diamond {
    transform: rotate(45deg) scale(1.25);
    border-color: var(--accent);
    background: var(--accent);
  }

  /* 24px Real Narration Waveform */
  .tl-wave {
    position: relative;
    height: 24px;
    width: 100%;
    border-top: 1px solid var(--rule);
    background: var(--bg);
    border-radius: 0 0 4px 4px;
    overflow: hidden;
  }
  .tl-wave canvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* 2px Accent Playhead spanning ruler + clips + waveform */
  .tl-playhead {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0%;
    width: 2px;
    margin-left: -1px;
    background: var(--accent);
    pointer-events: none;
    z-index: 6;
  }
  .tl-playhead::before {
    content: "";
    position: absolute;
    top: -1px;
    left: -5px;
    width: 12px;
    height: 10px;
    background: var(--accent);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
  }

  /* Slides Timeline Strip (one tile per actual slide: Cover + Scenes + Closing) */
  .tl-slides {
    height: 80px;
    display: flex;
    gap: 8px;
    align-items: stretch;
    overflow-x: auto;
    padding: 4px 0;
  }
  .slide-tile {
    flex: 1 1 0;
    min-width: 104px;
    padding: 8px 10px;
    border: 1px solid var(--rule);
    border-radius: 6px;
    background: var(--bg);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: left;
    gap: 4px;
    overflow: hidden;
  }
  .slide-tile:hover { border-color: var(--rule-strong); background: var(--surface-2); }
  .slide-tile.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
    background: var(--accent-soft);
  }
  .slide-tile-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .slide-tile.active .slide-tile-top { color: var(--accent); }
  .slide-tile-title {
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Toast (positioned above 132px timeline so it never obscures controls or clips) */
  .toast {
    position: fixed;
    right: 16px;
    bottom: 144px;
    z-index: 99;
    padding: 9px 13px;
    border-radius: 6px;
    background: var(--ink);
    color: var(--surface);
    font-size: 12px;
    font-weight: 500;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    opacity: 0;
    transform: translateY(8px);
    pointer-events: none;
    transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
  }
  .toast.show { opacity: 1; transform: translateY(0); }

  /* Optional Quick Tour (only launched from ? menu — never auto-blocks!) */
  .tour-ring {
    position: fixed;
    z-index: 90;
    pointer-events: none;
    border: 2px solid var(--accent);
    border-radius: 6px;
    box-shadow: 0 0 0 4px var(--accent-soft), 0 0 0 9999px rgba(15, 23, 42, 0.28);
    transition: top 200ms var(--ease-out), left 200ms var(--ease-out), width 200ms var(--ease-out), height 200ms var(--ease-out), opacity 150ms var(--ease-out);
    opacity: 0;
  }
  .tour-ring.visible { opacity: 1; }
  .tour-card {
    position: fixed;
    z-index: 95;
    width: 320px;
    max-width: calc(100vw - 24px);
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--rule-strong);
    border-radius: 8px;
    box-shadow: var(--shadow-pop);
    padding: 14px 16px;
    display: none;
    flex-direction: column;
    gap: 10px;
  }
  .tour-card.visible { display: flex; }
  .tour-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .tour-step-pill { font-family: var(--mono); font-size: 11px; font-weight: 600; color: var(--accent); }
  .tour-title { font-size: 13.5px; font-weight: 700; color: var(--ink); }
  .tour-body { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink-2); }
  .tour-foot { display: flex; align-items: center; justify-content: space-between; padding-top: 6px; border-top: 1px solid var(--rule); }
  .tour-actions { display: flex; gap: 6px; }

  @media (max-width: 1100px) {
    .workbench,
    .workbench.drawer-wide {
      grid-template-columns: 72px minmax(0, 1fr);
    }
    .drawer {
      position: absolute;
      left: 72px;
      top: 0;
      bottom: 0;
      width: 360px;
      box-shadow: var(--shadow-pop);
    }
    .workbench.drawer-wide .drawer { width: min(520px, calc(100vw - 88px)); }
    .workbench.drawer-collapsed .drawer { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; }
  }
</style>
</head>
<body>
<div class="app" id="studioApp">
  <header class="topbar">
    <div class="tb-left">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
          <polygon points="4.5,2.5 13,8 4.5,13.5"/>
        </svg>
      </span>
      <span class="proj-title" id="projTitle">${escHtml(title)}</span>
      <button type="button" class="save-pill" id="saveStatus" title="Save status">
        <span class="save-dot" aria-hidden="true"></span>
        <span id="saveStatusText">Saved</span>
      </button>
    </div>

    <div class="tb-center">
      <div class="seg" role="group" aria-label="Preview format">
        <button type="button" id="surfVideo" class="active" data-surface="video">Video</button>
        <button type="button" id="surfSlides" data-surface="slides">Slides</button>
      </div>
      <div class="seg" role="group" aria-label="Screen ratio">
        <button type="button" id="vpDesktop" class="active" data-vp="desktop">16:9</button>
        <button type="button" id="vpTablet" data-vp="tablet">4:3</button>
        <button type="button" id="vpMobile" data-vp="mobile">9:16</button>
      </div>
    </div>

    <div class="tb-right">
      <button type="button" class="icon-btn" id="btnGuide" aria-expanded="false" title="Help & shortcuts (?)">
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="8" cy="8" r="6.2"/>
          <path d="M6.3 6.3a1.8 1.8 0 0 1 3.4.6c0 1.2-1.7 1.5-1.7 2.4"/>
          <circle cx="8" cy="11.6" r="0.6" fill="currentColor" stroke="none"/>
        </svg>
      </button>
      <button type="button" class="icon-btn" id="btnMore" aria-expanded="false" title="View options">
        <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="8" r="1.2"/>
          <circle cx="8" cy="8" r="1.2"/>
          <circle cx="12.5" cy="8" r="1.2"/>
        </svg>
      </button>
      <button type="button" class="btn-primary" id="btnJumpExport">Export</button>
    </div>
  </header>

  <main class="workbench" id="workbench">
    <nav class="rail" aria-label="Studio stages">
      <button type="button" class="stage-btn active" data-stage="story">
        <span class="stage-dot" id="dotStory"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 3.5h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z"/>
          <line x1="6.5" y1="7.5" x2="13.5" y2="7.5"/>
          <line x1="6.5" y1="10.5" x2="13.5" y2="10.5"/>
          <line x1="6.5" y1="13.5" x2="10.5" y2="13.5"/>
        </svg>
        <span class="stage-lbl">Story</span>
      </button>
      <button type="button" class="stage-btn" data-stage="curate">
        <span class="stage-dot" id="dotCurate"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="10" cy="10" r="6.8"/>
          <circle cx="8" cy="7.5" r="1" fill="currentColor" stroke="none"/>
          <circle cx="12.2" cy="7.5" r="1" fill="currentColor" stroke="none"/>
          <circle cx="7.2" cy="11.2" r="1" fill="currentColor" stroke="none"/>
          <path d="M12.5 11.2a1.7 1.7 0 0 1 0 3.4"/>
        </svg>
        <span class="stage-lbl">Look</span>
      </button>
      <button type="button" class="stage-btn" data-stage="heroes">
        <span class="stage-dot" id="dotHeroes"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="10,3.2 17,7.2 10,11.2 3,7.2"/>
          <polyline points="3,10.8 10,14.8 17,10.8"/>
          <polyline points="3,14.2 10,18.2 17,14.2"/>
        </svg>
        <span class="stage-lbl">Artwork</span>
      </button>
      <button type="button" class="stage-btn" data-stage="beats">
        <span class="stage-dot" id="dotBeats"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="4" y1="8" x2="4" y2="12"/>
          <line x1="7" y1="5.5" x2="7" y2="14.5"/>
          <line x1="10" y1="3.5" x2="10" y2="16.5"/>
          <line x1="13" y1="6.5" x2="13" y2="13.5"/>
          <line x1="16" y1="8.5" x2="16" y2="11.5"/>
        </svg>
        <span class="stage-lbl">Sound</span>
      </button>
      <button type="button" class="stage-btn" data-stage="code">
        <span class="stage-dot" id="dotCode"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="7.2,6 3.2,10 7.2,14"/>
          <polyline points="12.8,6 16.8,10 12.8,14"/>
          <line x1="11.2" y1="4.8" x2="8.8" y2="15.2"/>
        </svg>
        <span class="stage-lbl">Code</span>
      </button>
      <button type="button" class="stage-btn" data-stage="export">
        <span class="stage-dot" id="dotExport"></span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M10 3.5v8.5"/>
          <polyline points="6.5,8.5 10,12 13.5,8.5"/>
          <path d="M4 13.5v2a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-2"/>
        </svg>
        <span class="stage-lbl">Export</span>
      </button>
    </nav>

    <aside class="drawer" id="drawer" aria-label="Stage editor">
      <div class="drawer-head">
        <div class="drawer-head-left">
          <span class="drawer-title" id="drawerTitle">Story</span>
          <span class="pill-tag" id="drawerTag" style="display:none;"></span>
        </div>
        <button type="button" class="icon-btn" id="btnCollapseDrawer" style="width:28px;height:28px;border:0;" title="Collapse panel ([)">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="10,3.5 5.5,8 10,12.5"/>
          </svg>
        </button>
      </div>
      <div class="drawer-body" id="drawerBody"></div>
      <div class="drawer-foot hidden" id="drawerFoot"></div>
    </aside>

    <section class="stage-col" aria-label="Live preview stage">
      <div class="stage-viewport">
        <div class="xray-hud" id="xrayHud"></div>
        <div class="stage-frame-shell vp-desktop" id="frameShell">
          <iframe id="previewFrame" title="Impulse Live Preview"></iframe>
        </div>
      </div>

      <footer class="timeline" id="timeline">
        <div class="tl-controls">
          <div class="tl-left">
            <button type="button" class="tl-step" id="btnPrevBeat" title="Previous beat (&larr;)">
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="4" y1="3.5" x2="4" y2="12.5"/><polygon points="12,3.5 6,8 12,12.5" fill="currentColor" stroke="none"/>
              </svg>
            </button>
            <button type="button" class="tl-play" id="btnPlay" aria-label="Play" title="Play / Pause (Space)">
              <svg id="playIcon" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true">
                <polygon points="5,3 13,8 5,13"/>
              </svg>
            </button>
            <button type="button" class="tl-step" id="btnNextBeat" title="Next beat (&rarr;)">
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="4,3.5 10,8 4,12.5" fill="currentColor" stroke="none"/><line x1="12" y1="3.5" x2="12" y2="12.5"/>
              </svg>
            </button>
            <span class="tl-clock" id="tlClock">0:00 / 0:00</span>
          </div>
          <div class="tl-right">
            <select class="tl-speed" id="selSpeed" aria-label="Playback speed" title="Preview speed">
              <option value="0.75">0.75&times;</option>
              <option value="1" selected>1&times;</option>
              <option value="1.25">1.25&times;</option>
              <option value="1.5">1.5&times;</option>
            </select>
            <button type="button" class="tl-toggle on" id="btnCc" aria-pressed="true" title="Captions (C)">CC</button>
            <button type="button" class="tl-toggle on" id="btnMasterMute" aria-pressed="false" title="Mute preview audio (M)">
              <svg id="muteIcon" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="2.5,6 5.5,6 9,3.2 9,12.8 5.5,10 2.5,10"/><path d="M11.3 5.7a3.2 3.2 0 0 1 0 4.6"/><path d="M13.2 3.8a5.8 5.8 0 0 1 0 8.4"/>
              </svg>
            </button>
          </div>
        </div>
        <div id="tlBody"></div>
      </footer>
    </section>
  </main>
</div>

<!-- Help & Shortcuts Popover -->
<div class="popover" id="popHelp" role="dialog" aria-label="Help and shortcuts">
  <div class="pop-head">Quick actions</div>
  <button type="button" class="pop-item" id="btnStartTour"><span>Take quick tour</span><span class="pop-badge">4 steps</span></button>
  <button type="button" class="pop-item" id="btnResetChecklist"><span>Show Get started checklist</span></button>
  <div class="pop-sep"></div>
  <div class="pop-head">Keyboard shortcuts</div>
  <div class="kbd-list">
    <div class="kbd-row"><span>Play / Pause</span><kbd>Space</kbd></div>
    <div class="kbd-row"><span>Step beats / slides</span><kbd>&larr; &rarr;</kbd></div>
    <div class="kbd-row"><span>Screen ratio</span><kbd>1 2 3</kbd></div>
    <div class="kbd-row"><span>Toggle panel</span><kbd>[</kbd></div>
    <div class="kbd-row"><span>Layout X-Ray</span><kbd>X</kbd></div>
    <div class="kbd-row"><span>Captions / Mute</span><kbd>C / M</kbd></div>
    <div class="kbd-row"><span>Apply code</span><kbd>&#8984;S</kbd></div>
  </div>
</div>

<!-- View Options Overflow Popover -->
<div class="popover" id="popMore" role="menu" aria-label="View options">
  <button type="button" class="pop-item" id="btnTheme" role="menuitem">
    <span>Appearance</span>
    <span class="pop-badge" id="lblTheme">Light</span>
  </button>
  <button type="button" class="pop-item" id="btnXray" role="menuitem">
    <span>Layout X-Ray</span>
    <span class="pop-badge" id="lblXray">Off</span>
  </button>
  <div class="pop-sep"></div>
  <button type="button" class="pop-item" id="btnReloadPreview" role="menuitem">
    <span>Reload preview</span>
  </button>
</div>

<!-- Optional Quick Tour (never auto-launched) -->
<div class="tour-ring" id="tourRing" aria-hidden="true"></div>
<div class="tour-card" id="tourCard" role="dialog" aria-modal="false" aria-labelledby="tourTitle">
  <div class="tour-top">
    <span class="tour-step-pill" id="tourStepPill">1 / 4</span>
    <button type="button" class="link-btn" id="tourSkip">Close</button>
  </div>
  <div class="tour-title" id="tourTitle"></div>
  <p class="tour-body" id="tourBody"></p>
  <div class="tour-foot">
    <span class="field-hint">Press Esc anytime</span>
    <div class="tour-actions">
      <button type="button" class="btn-outline" id="tourPrev" style="height:28px;padding:0 10px;">Back</button>
      <button type="button" class="btn-primary" id="tourNext" style="height:28px;padding:0 12px;">Next</button>
    </div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script>
(function () {
  const STUDIO_TOKEN = ${safeTokenJson};
  const CHECKLIST_KEY = "impulse_studio_checklist_v2";
  const STAGE_ALIASES = { look: "curate", artwork: "heroes", sound: "beats" };
  const STAGE_META = {
    story: { title: "Story", tag: "" },
    curate: { title: "Look", tag: "" },
    heroes: { title: "Artwork", tag: "" },
    beats: { title: "Sound", tag: "" },
    code: { title: "Code", tag: "Advanced" },
    export: { title: "Export", tag: "" },
  };
  const VIBE_LABELS = {
    editorial: "Editorial — calm & precise",
    punchy: "Punchy — brisk & dynamic",
    doomscroll: "Fast-paced — kinetic highlights",
  };
  const HUMAN_LAYOUT_NAMES = {
    "chambers": "Three-Column Breakdown",
    "hero-chart": "Hero Chart & Callouts",
    "before-after": "Before vs. After Split",
    "editorial-poster": "Editorial Poster",
    "media-spotlight": "Photo Spotlight",
    "incident-diff": "Timeline & Diff",
    "sankey-flow": "Flow Diagram",
    "spatial-atlas": "Spatial Map",
    "canvas-sim": "Animated Simulation",
    "clause-redline": "Document Comparison",
    "depth-cutaway": "Exploded Cutaway",
  };
  function cleanPresetName(raw) {
    return String(raw || "").replace(/\\s*\\([^)]*\\)/g, "").trim();
  }
  const VOICE_STYLE_OPTIONS = [
    { id: "documentary", label: "Documentary" },
    { id: "punchy", label: "Punchy" },
    { id: "doomscroll", label: "Fast-paced" },
    { id: "hook", label: "Crisp opener" },
    { id: "verdict", label: "Calm & measured" },
  ];
  const CHECKLIST_TASKS = [
    { id: "story", stage: "story", label: "Review the story" },
    { id: "curate", stage: "curate", label: "Pick a look" },
    { id: "heroes", stage: "heroes", label: "Check the artwork" },
    { id: "beats", stage: "beats", label: "Listen to the sound" },
    { id: "export", stage: "export", label: "Export" },
  ];

  const S = {
    project: null,
    catalog: null,
    surface: "video",
    viewport: "desktop",
    stage: "story",
    drawerCollapsed: false,
    heroCodeOpen: false,
    editingSceneIdx: 0,
    playingSceneIdx: 0,
    activeHeroIdx: 0,
    selectedExportFmt: "mp4",
    exportRes: "1080p",
    exportMode: "scenes",
    xray: false,
    captions: true,
    masterMuted: false,
    voiceOn: true,
    voicePct: 100,
    rate: 1.0,
    bgmOn: true,
    bgmPct: 100,
    sfxOn: true,
    sfxPct: 100,
    dark: false,
    previewSeq: 0,
    exportJob: null,
    audioJob: null,
    audioPollTimer: null,
    pollTimer: null,
    playheadT: 0,
    playing: false,
    slideIdx: 0,
    slidesList: [],
    saveState: "saved", // saved | saving | dirty | error
    lastFailedSave: null,
    drafts: {
      scenes: Object.create(null),
      curate: null,
      code: Object.create(null),
      heroCode: Object.create(null),
    },
    autosaveTimers: {
      curate: null,
      scenes: Object.create(null),
    },
    pendingAudioMix: null,
    checklist: { dismissed: false, done: Object.create(null) },
    tourIdx: -1,
  };

  const $ = (id) => document.getElementById(id);
  const workbenchEl = $("workbench");
  const frameEl = $("previewFrame");
  const frameShell = $("frameShell");
  const xrayHud = $("xrayHud");
  const drawerTitle = $("drawerTitle");
  const drawerTag = $("drawerTag");
  const drawerBody = $("drawerBody");
  const drawerFoot = $("drawerFoot");
  const tlBody = $("tlBody");
  const tlClock = $("tlClock");
  const toastEl = $("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtTime(sec) {
    const n = Math.max(0, Number(sec) || 0);
    const m = Math.floor(n / 60);
    const s = Math.floor(n % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function fmtBytes(b) {
    const n = Number(b) || 0;
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    if (n >= 1024) return Math.round(n / 1024) + " KB";
    return n + " B";
  }

  function cleanSceneTitle(raw, idx) {
    let s = String(raw || "").trim();
    s = s.replace(/^s\\d+\\s*[·\\-:]\\s*/i, "");
    s = s.replace(/^\\d+\\s*[·\\-:.]\\s*/, "");
    return s || ("Scene " + (idx + 1));
  }

  function humanizeToken(raw) {
    return String(raw || "")
      .replace(/^hero_/i, "")
      .replace(/_g$/i, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/\\s+/g, " ")
      .replace(/\\b\\w/g, (m) => m.toUpperCase())
      .trim();
  }

  function humanizeVoiceName(v) {
    const map = {
      af_heart: "Heart · Warm",
      af_bella: "Bella · Clear",
      am_michael: "Michael · Calm",
      am_fenrir: "Fenrir · Deep",
      bf_emma: "Emma · UK",
      bm_george: "George · UK",
      cedar: "Cedar",
      alloy: "Alloy",
      ash: "Ash",
      coral: "Coral",
      sage: "Sage",
      onyx: "Onyx",
      nova: "Nova",
    };
    return map[v] || humanizeToken(v);
  }

  function formatSceneUsage(usedInScenes) {
    const nums = (usedInScenes || [])
      .map((id) => {
        const m = String(id).match(/(\\d+)/);
        return m ? Number(m[1]) : null;
      })
      .filter((n) => n !== null);
    if (!nums.length) return "Used across this project";
    if (nums.length === 1) return "Used in scene " + nums[0];
    return "Used in scenes " + nums.join(", ");
  }

  function loadChecklistState() {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        S.checklist.dismissed = Boolean(parsed.dismissed);
        S.checklist.done = parsed.done || Object.create(null);
      }
    } catch (_) {}
    const params = new URLSearchParams(window.location.search || "");
    if (params.get("notour") === "1") S.checklist.dismissed = true;
  }

  function persistChecklistState() {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(S.checklist));
    } catch (_) {}
  }

  function markChecklistDone(taskId) {
    if (!taskId || S.checklist.done[taskId]) return;
    S.checklist.done[taskId] = true;
    persistChecklistState();
  }

  function setSaveStatus(state, label) {
    S.saveState = state;
    const pill = $("saveStatus");
    const txt = $("saveStatusText");
    pill.className = "save-pill" + (state === "saving" ? " is-saving" : state === "dirty" ? " is-dirty" : state === "error" ? " is-error" : "");
    txt.textContent = label || (state === "saving" ? "Saving..." : state === "dirty" ? "Unsaved changes" : state === "error" ? "Couldn't save" : "Saved");
  }

  const pendingSaveRunners = { curate: null, scenes: Object.create(null), audioMix: null };
  const failedSaveRunners = { curate: null, scenes: Object.create(null), beats: Object.create(null), audioMix: null };
  const activeSavePromises = new Set();
  let codeApplyError = false;

  function hasFailedSaves() {
    return (
      Boolean(failedSaveRunners.curate) ||
      Object.keys(failedSaveRunners.scenes).length > 0 ||
      Object.keys(failedSaveRunners.beats).length > 0 ||
      Boolean(failedSaveRunners.audioMix)
    );
  }

  function syncSaveStatus({ saving = false, completing = false } = {}) {
    if (hasFailedSaves() || codeApplyError) {
      setSaveStatus("error", "Couldn't save");
      return;
    }
    const otherActive = activeSavePromises.size > (completing ? 1 : 0);
    const hasPendingRunners =
      Boolean(pendingSaveRunners.curate) ||
      Object.keys(pendingSaveRunners.scenes).length > 0 ||
      Boolean(pendingSaveRunners.audioMix);
    if (saving || otherActive || hasPendingRunners) {
      setSaveStatus("saving", "Saving...");
      return;
    }
    if (Object.keys(S.drafts.code).length > 0 || Object.keys(S.drafts.heroCode).length > 0) {
      setSaveStatus("dirty", "Unapplied code");
      return;
    }
    if (Object.keys(S.drafts.scenes).length > 0 || Boolean(S.drafts.curate) || Boolean(S.pendingAudioMix)) {
      setSaveStatus("saving", "Saving...");
      return;
    }
    setSaveStatus("saved", "Saved");
  }

  function trackSave(promise) {
    activeSavePromises.add(promise);
    promise.finally(() => {
      activeSavePromises.delete(promise);
      syncSaveStatus();
    });
    return promise;
  }

  async function retryFailedSaves() {
    const tasks = [];
    if (failedSaveRunners.curate) tasks.push(failedSaveRunners.curate());
    for (const sid of Object.keys(failedSaveRunners.scenes)) {
      if (failedSaveRunners.scenes[sid]) tasks.push(failedSaveRunners.scenes[sid]());
    }
    for (const sid of Object.keys(failedSaveRunners.beats)) {
      if (failedSaveRunners.beats[sid]) tasks.push(failedSaveRunners.beats[sid]());
    }
    if (failedSaveRunners.audioMix) tasks.push(failedSaveRunners.audioMix());
    if (tasks.length) {
      await Promise.allSettled(tasks);
      syncSaveStatus();
    }
  }

  function updateRailDots() {
    const hasStoryDraft = Object.keys(S.drafts.scenes).length > 0;
    const hasCurateDraft = Boolean(S.drafts.curate);
    const hasHeroDraft = Object.keys(S.drafts.heroCode).length > 0;
    const hasCodeDraft = Object.keys(S.drafts.code).length > 0;
    const scenesStale = Array.isArray(S.project?.scenesStale) && S.project.scenesStale.length > 0;
    const audioErr = S.audioJob && S.audioJob.status === "error";
    const audioStale = Boolean(S.project && S.project.audioOutOfDate);
    const expErr = S.exportJob && S.exportJob.status === "error";

    $("dotStory").className = "stage-dot" + (hasStoryDraft ? " edited" : scenesStale ? " stale" : "");
    $("dotCurate").className = "stage-dot" + (hasCurateDraft ? " edited" : "");
    $("dotHeroes").className = "stage-dot" + (hasHeroDraft ? " edited" : "");
    $("dotBeats").className = "stage-dot" + (audioErr ? " error" : audioStale ? " stale" : "");
    $("dotCode").className = "stage-dot" + (hasCodeDraft ? " edited" : "");
    $("dotExport").className = "stage-dot" + (expErr ? " error" : "");

    syncSaveStatus();
  }

  function bridge() {
    try { return frameEl.contentWindow && frameEl.contentWindow.__impulseStudioBridge; } catch (_) { return null; }
  }

  function applyAudioStateToBridge() {
    const b = bridge();
    if (!b) return;
    if (S.surface === "video") {
      if (typeof b.setVoiceVolume === "function") b.setVoiceVolume(S.voicePct / 100);
      if (typeof b.setBgmVolume === "function") b.setBgmVolume(S.bgmPct / 100);
      if (typeof b.setSfxVolume === "function") b.setSfxVolume(S.sfxPct / 100);
      if (typeof b.setVoiceMuted === "function") b.setVoiceMuted(S.masterMuted || !S.voiceOn);
      if (typeof b.setBgm === "function") b.setBgm(!S.masterMuted && S.bgmOn);
      if (typeof b.setSfx === "function") b.setSfx(!S.masterMuted && S.sfxOn);
      if (typeof b.setRate === "function") b.setRate(S.rate);
      if (typeof b.setCaptions === "function") b.setCaptions(S.captions);
      if (typeof b.setXray === "function") b.setXray(S.xray);
    } else {
      if (typeof b.setCaptions === "function") b.setCaptions(S.captions);
      if (typeof b.setVoiceMuted === "function") b.setVoiceMuted(S.masterMuted || !S.voiceOn);
    }
  }

  function reloadPreview(seekAfterSec = null, slideIdxAfter = null) {
    S.previewSeq += 1;
    const url = "/preview/" + S.surface + "?viewport=" + S.viewport + "&dark=" + (S.dark ? "1" : "0") + "&v=" + S.previewSeq;
    frameEl.onload = () => {
      const b = bridge();
      if (!b) return;
      if (typeof b.setViewport === "function") b.setViewport(S.viewport);
      applyAudioStateToBridge();
      if (S.surface === "video" && seekAfterSec !== null && typeof b.seek === "function") {
        b.seek(seekAfterSec);
      } else if (S.surface === "slides") {
        const st = typeof b.getState === "function" ? b.getState() : null;
        if (st && Array.isArray(st.slides)) S.slidesList = st.slides;
        if (slideIdxAfter !== null && typeof b.goToSlide === "function") {
          b.goToSlide(Math.max(0, Math.min((S.slidesList.length || 1) - 1, slideIdxAfter)));
        }
        renderTimeline();
      }
      refreshTelemetry();
    };
    frameEl.src = url;
  }

  function updateWorkbenchClass() {
    const isWide = !S.drawerCollapsed && (S.stage === "code" || (S.stage === "heroes" && S.heroCodeOpen));
    workbenchEl.classList.toggle("drawer-wide", isWide);
    workbenchEl.classList.toggle("drawer-collapsed", S.drawerCollapsed);
    $("btnJumpExport").classList.toggle("is-open", !S.drawerCollapsed && S.stage === "export");
  }

  function setViewport(vp) {
    S.viewport = vp;
    frameShell.className = "stage-frame-shell vp-" + vp;
    document.querySelectorAll("[data-vp]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-vp") === vp);
    });
    const syncVp = () => {
      const b = bridge();
      if (b && typeof b.setViewport === "function") b.setViewport(vp);
      refreshTelemetry();
    };
    syncVp();
    requestAnimationFrame(syncVp);
    if (S.stage === "export") renderDrawer();
  }

  function setSurface(surface) {
    if (S.surface === surface) return;
    S.surface = surface;
    document.querySelectorAll("[data-surface]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-surface") === surface);
    });
    $("selSpeed").style.display = surface === "video" ? "" : "none";
    S.slidesList = computeExpectedSlidesList();
    renderTimeline();
    if (S.stage === "curate") renderDrawer();
    reloadPreview();
  }

  function setDarkMode(dark) {
    S.dark = Boolean(dark);
    document.documentElement.classList.toggle("dark", S.dark);
    $("lblTheme").textContent = S.dark ? "Dark" : "Light";
    reloadPreview(S.surface === "video" ? S.playheadT : null, S.surface === "slides" ? S.slideIdx : null);
    drawWaveform();
  }

  function toggleDrawer(forceOpen = null) {
    S.drawerCollapsed = forceOpen === null ? !S.drawerCollapsed : !forceOpen;
    updateWorkbenchClass();
  }

  function setStage(rawStageId, { toggleIfActive = false } = {}) {
    const stageId = STAGE_ALIASES[rawStageId] || rawStageId;
    if (!STAGE_META[stageId]) return;
    if (toggleIfActive && S.stage === stageId) {
      S.drawerCollapsed = !S.drawerCollapsed;
      updateWorkbenchClass();
      return;
    }
    S.stage = stageId;
    S.drawerCollapsed = false;
    if (stageId !== "heroes") S.heroCodeOpen = false;
    markChecklistDone(stageId);
    document.querySelectorAll("[data-stage]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-stage") === stageId);
    });
    updateWorkbenchClass();
    renderDrawer();
  }

  function getSceneEffective(sc) {
    const d = S.drafts.scenes[sc.id];
    if (!d) return sc;
    return { ...sc, ...d };
  }

  function getCurateEffective() {
    const p = S.project;
    if (!p) return null;
    const base = {
      themeId: p.themeId,
      vibe: p.vibe,
      headerLock: p.headerLock || "",
      closingPayoff: p.closingPayoff || "",
      videoHead: p.headTail.video.head,
      videoTail: p.headTail.video.tail,
      slidesHead: p.headTail.slides.head,
      slidesTail: p.headTail.slides.tail,
    };
    return S.drafts.curate ? { ...base, ...S.drafts.curate } : base;
  }

  function getCodeEffective(sc) {
    return Object.prototype.hasOwnProperty.call(S.drafts.code, sc.id) ? S.drafts.code[sc.id] : sc.code;
  }

  function getHeroCodeEffective(h) {
    return Object.prototype.hasOwnProperty.call(S.drafts.heroCode, h.id) ? S.drafts.heroCode[h.id] : h.code;
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Impulse-Studio-Token": STUDIO_TOKEN,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || ("HTTP " + res.status));
    return data;
  }

  function hasUnsavedWork() {
    return (
      hasFailedSaves() ||
      codeApplyError ||
      Object.keys(S.drafts.code).length > 0 ||
      Object.keys(S.drafts.heroCode).length > 0 ||
      Object.keys(S.drafts.scenes).length > 0 ||
      Boolean(S.drafts.curate) ||
      Boolean(S.pendingAudioMix) ||
      activeSavePromises.size > 0
    );
  }

  window.addEventListener("beforeunload", (ev) => {
    if (hasUnsavedWork()) {
      ev.preventDefault();
      ev.returnValue = "";
    }
  });

  async function flushPendingSaves() {
    let hadFailure = false;
    for (let pass = 0; pass < 4; pass++) {
      const tasks = [];
      if (pendingSaveRunners.curate) {
        clearTimeout(S.autosaveTimers.curate);
        const fn = pendingSaveRunners.curate;
        pendingSaveRunners.curate = null;
        tasks.push(fn());
      }
      for (const sid of Object.keys(pendingSaveRunners.scenes)) {
        const fn = pendingSaveRunners.scenes[sid];
        if (!fn) continue;
        clearTimeout(S.autosaveTimers.scenes[sid]);
        delete pendingSaveRunners.scenes[sid];
        tasks.push(fn());
      }
      if (pendingSaveRunners.audioMix) {
        clearTimeout(audioMixTimer);
        const fn = pendingSaveRunners.audioMix;
        pendingSaveRunners.audioMix = null;
        tasks.push(fn());
      }
      const inFlight = [...activeSavePromises];
      const batch = [...tasks, ...inFlight];
      if (!batch.length) break;
      const settled = await Promise.allSettled(batch);
      if (settled.some((r) => r.status === "rejected" || r.value === false)) {
        hadFailure = true;
      }
      const hasMoreRunners =
        Boolean(pendingSaveRunners.curate) ||
        Object.keys(pendingSaveRunners.scenes).length > 0 ||
        Boolean(pendingSaveRunners.audioMix) ||
        activeSavePromises.size > 0;
      if (!hasMoreRunners) break;
    }
    const stillDirty =
      Object.keys(S.drafts.scenes).length > 0 ||
      Boolean(S.drafts.curate) ||
      Boolean(S.pendingAudioMix);
    if (hadFailure || hasFailedSaves() || codeApplyError || S.saveState === "error" || stillDirty) {
      return { ok: false, reason: "Pending edits failed to save — retry saving before exporting" };
    }
    return { ok: true };
  }

  // Draft-protected debounced autosave for Look settings (merges theme + dropdowns + text!)
  function queueCurateSave(patch, { immediate = false } = {}) {
    const merged = { ...(getCurateEffective() || {}), ...patch };
    S.drafts.curate = merged;
    clearTimeout(S.autosaveTimers.curate);
    const run = () => trackSave((async () => {
      pendingSaveRunners.curate = null;
      if (!S.drafts.curate) return true;
      const snap = { ...S.drafts.curate };
      const payload = {
        themeId: snap.themeId,
        vibe: snap.vibe,
        headerLock: snap.headerLock,
        closingPayoff: snap.closingPayoff,
        headTail: {
          video: { head: snap.videoHead, tail: snap.videoTail },
          slides: { head: snap.slidesHead, tail: snap.slidesTail },
        },
      };
      try {
        const data = await apiPost("/api/curate", payload);
        S.project = data.project;
        if (JSON.stringify(S.drafts.curate) === JSON.stringify(snap)) {
          S.drafts.curate = null;
        }
        failedSaveRunners.curate = null;
        S.lastFailedSave = hasFailedSaves() ? retryFailedSaves : null;
        syncSaveStatus({ completing: true });
        updateRailDots();
        S.slidesList = computeExpectedSlidesList();
        if (S.surface === "slides") renderTimeline();
        reloadPreview(S.surface === "video" ? S.playheadT : null, S.surface === "slides" ? S.slideIdx : null);
        return true;
      } catch (err) {
        failedSaveRunners.curate = run;
        S.lastFailedSave = retryFailedSaves;
        syncSaveStatus({ completing: true });
        showToast("Couldn't save: " + err.message);
        return false;
      }
    })());
    pendingSaveRunners.curate = run;
    updateRailDots();
    syncSaveStatus({ saving: true });
    if (immediate) run();
    else S.autosaveTimers.curate = setTimeout(run, 400);
  }

  // Draft-protected debounced autosave for Story scene edits
  function queueSceneSave(sceneId, patch) {
    const sc = (S.project?.scenes || []).find((x) => x.id === sceneId);
    if (!sc) return;
    const prev = S.drafts.scenes[sceneId] || {
      shortLabel: sc.shortLabel,
      layout: sc.layout,
      narration: sc.narration,
      mustShowExact: [...(sc.mustShowExact || [])],
    };
    const next = { ...prev, ...patch };
    S.drafts.scenes[sceneId] = next;
    clearTimeout(S.autosaveTimers.scenes[sceneId]);
    const run = () => trackSave((async () => {
      delete pendingSaveRunners.scenes[sceneId];
      if (!S.drafts.scenes[sceneId]) return true;
      const snap = { ...S.drafts.scenes[sceneId] };
      try {
        const data = await apiPost("/api/scene/" + encodeURIComponent(sceneId), {
          shortLabel: snap.shortLabel,
          layout: snap.layout,
          narration: snap.narration,
          mustShowExact: snap.mustShowExact,
        });
        S.project = data.project;
        if (JSON.stringify(S.drafts.scenes[sceneId]) === JSON.stringify(snap)) {
          delete S.drafts.scenes[sceneId];
        }
        delete failedSaveRunners.scenes[sceneId];
        S.lastFailedSave = hasFailedSaves() ? retryFailedSaves : null;
        syncSaveStatus({ completing: true });
        updateRailDots();
        renderTimeline();
        const staleEl = $("storyStaleTag");
        if (staleEl) {
          const isStale = Array.isArray(S.project?.scenesStale) && S.project.scenesStale.includes(sceneId);
          staleEl.style.display = isStale ? "" : "none";
        }
        return true;
      } catch (err) {
        failedSaveRunners.scenes[sceneId] = run;
        S.lastFailedSave = retryFailedSaves;
        syncSaveStatus({ completing: true });
        showToast("Couldn't save: " + err.message);
        return false;
      }
    })());
    pendingSaveRunners.scenes[sceneId] = run;
    updateRailDots();
    syncSaveStatus({ saving: true });
    S.autosaveTimers.scenes[sceneId] = setTimeout(run, 400);
  }

  // Debounced autosave for Sound Mix settings (merges rapid sequential changes cleanly!)
  let audioMixTimer = null;
  function queueAudioMixSave(extra = {}) {
    S.pendingAudioMix = { ...(S.pendingAudioMix || {}), ...extra };
    clearTimeout(audioMixTimer);
    const run = () => trackSave((async () => {
      pendingSaveRunners.audioMix = null;
      const mergedExtra = { ...(S.pendingAudioMix || {}) };
      try {
        const data = await apiPost("/api/curate", {
          musicMode: S.bgmOn ? "subtle" : "off",
          audioMix: {
            voiceVolume: Number((S.voicePct / 100).toFixed(2)),
            voiceMuted: !S.voiceOn,
            rate: S.rate,
            bgmEnabled: S.bgmOn,
            bgmVolume: Number((S.bgmPct / 100).toFixed(2)),
            sfxEnabled: S.sfxOn,
            sfxVolume: Number((S.sfxPct / 100).toFixed(2)),
            ...mergedExtra,
          },
        });
        S.project = data.project;
        if (JSON.stringify(S.pendingAudioMix || {}) === JSON.stringify(mergedExtra)) {
          S.pendingAudioMix = null;
        }
        failedSaveRunners.audioMix = null;
        S.lastFailedSave = hasFailedSaves() ? retryFailedSaves : null;
        syncSaveStatus({ completing: true });
        updateRailDots();
        return true;
      } catch (err) {
        failedSaveRunners.audioMix = run;
        S.lastFailedSave = retryFailedSaves;
        syncSaveStatus({ completing: true });
        showToast("Couldn't save sound settings: " + err.message);
        return false;
      }
    })());
    pendingSaveRunners.audioMix = run;
    syncSaveStatus({ saving: true });
    audioMixTimer = setTimeout(run, 400);
  }

  function selectEditingScene(sceneIdx) {
    if (!S.project || sceneIdx < 0 || sceneIdx >= S.project.scenes.length) return;
    if (S.editingSceneIdx === sceneIdx) return;
    S.editingSceneIdx = sceneIdx;
    if (S.stage === "story" || S.stage === "code") renderDrawer();
  }

  function updatePlaybackIndicator() {
    const el = $("playingBadge");
    if (!el || !S.project) return;
    if (S.playingSceneIdx !== S.editingSceneIdx) {
      el.style.display = "";
      el.textContent = "Playing scene " + (S.playingSceneIdx + 1) + " · Follow";
    } else {
      el.style.display = "none";
    }
  }

  function seekTo(sec, sceneIdx = null) {
    if (!S.project) return;
    const clamped = Math.max(0, Math.min(S.project.durationSec || 0, Number(sec) || 0));
    S.playheadT = clamped;
    if (sceneIdx === null) {
      const found = S.project.scenes.findIndex((s) => clamped >= s.startSec && clamped < s.endSec);
      sceneIdx = found >= 0 ? found : S.project.scenes.length - 1;
    }
    const validIdx = Math.max(0, Math.min(S.project.scenes.length - 1, sceneIdx));
    S.playingSceneIdx = validIdx;
    const editChanged = validIdx !== S.editingSceneIdx;
    S.editingSceneIdx = validIdx;

    const b = bridge();
    if (b && typeof b.seek === "function") b.seek(clamped);
    updatePlayheadVisual();
    syncActiveClipHighlight();
    // Safe redraw: S.drafts preserves any unsaved Story or Code edits for the previous scene!
    if (editChanged && (S.stage === "story" || S.stage === "code")) {
      renderDrawer();
    } else {
      updatePlaybackIndicator();
    }
    refreshTelemetry();
  }

  function allBeatTimes() {
    if (!S.project) return [];
    const list = [];
    S.project.scenes.forEach((sc, si) => {
      (sc.beatStarts || [0.2]).forEach((bs, bi) => {
        list.push({ t: Number((sc.startSec + bs).toFixed(2)), sceneIdx: si, beatIdx: bi });
      });
    });
    return list;
  }

  function stepBeat(delta) {
    const b = bridge();
    if (S.surface === "slides") {
      if (delta > 0 && b && b.next) b.next();
      else if (delta < 0 && b && b.prev) b.prev();
      setTimeout(refreshTelemetry, 40);
      return;
    }
    const beats = allBeatTimes();
    if (!beats.length) return;
    const curT = S.playheadT || 0;
    let curIdx = 0;
    for (let i = 0; i < beats.length; i++) {
      if (beats[i].t <= curT + 0.15) curIdx = i;
    }
    const nextIdx = Math.max(0, Math.min(beats.length - 1, curIdx + delta));
    seekTo(beats[nextIdx].t, beats[nextIdx].sceneIdx);
  }

  function computeExpectedSlidesList() {
    const p = S.project;
    if (!p) return [];
    const list = [];
    if (p.headTail?.slides?.includeCover) {
      list.push({ idx: list.length, kind: "cover", title: "Cover", sceneIdx: null });
    }
    p.scenes.forEach((sc, i) => {
      list.push({ idx: list.length, kind: "scene", title: cleanSceneTitle(sc.shortLabel, i), sceneIdx: i });
    });
    if (p.headTail?.slides?.appendClosingSlide) {
      const tailObj = (S.catalog?.slidesEndingPresets || []).find((x) => x.id === p.headTail.slides.tail);
      list.push({ idx: list.length, kind: "closing", title: tailObj ? tailObj.name : "Closing", sceneIdx: null });
    }
    return list;
  }

  function updatePlayheadVisual() {
    const ph = $("tlPlayhead");
    if (!ph || !S.project) return;
    const total = Math.max(0.1, S.project.durationSec || 1);
    const pct = Math.max(0, Math.min(100, (S.playheadT / total) * 100));
    ph.style.left = pct.toFixed(3) + "%";
    drawWaveform();
  }

  function syncActiveClipHighlight() {
    document.querySelectorAll(".tl-clip").forEach((el, idx) => {
      el.classList.toggle("active", idx === S.playingSceneIdx);
    });
  }

  function syncPlayButtonIcon(isPlaying) {
    const icon = $("playIcon");
    if (!icon) return;
    if (isPlaying) {
      icon.innerHTML = '<rect x="4" y="3" width="2.8" height="10" rx="0.6"/><rect x="9.2" y="3" width="2.8" height="10" rx="0.6"/>';
      $("btnPlay").setAttribute("aria-label", "Pause");
    } else {
      icon.innerHTML = '<polygon points="5,3 13,8 5,13"/>';
      $("btnPlay").setAttribute("aria-label", "Play");
    }
  }

  function refreshTelemetry() {
    const b = bridge();
    const st = b && typeof b.getState === "function" ? b.getState() : null;
    if (!S.project) return;
    if (st && st.surface === "video") {
      S.playheadT = Number(st.t) || 0;
      S.playing = Boolean(st.playing);
      tlClock.textContent = fmtTime(S.playheadT) + " / " + fmtTime(st.durationSec);
      syncPlayButtonIcon(S.playing);
      updatePlayheadVisual();
      if (typeof st.sceneIdx === "number" && st.sceneIdx !== S.playingSceneIdx) {
        S.playingSceneIdx = st.sceneIdx;
        syncActiveClipHighlight();
        updatePlaybackIndicator();
      }
      if (S.xray) {
        xrayHud.classList.add("visible");
        xrayHud.innerHTML =
          "<span><b>X-RAY</b> " + esc(st.viewport) + "</span>" +
          "<span>SVG <b>" + st.svgNodes + "</b></span>" +
          "<span>HERO <b>" + esc((st.heroMounts || []).join(", ") || "none") + "</b></span>";
      } else {
        xrayHud.classList.remove("visible");
      }
    } else if (st && st.surface === "slides") {
      S.playing = Boolean(st.playing);
      S.slideIdx = Number(st.slideIdx) || 0;
      if (Array.isArray(st.slides) && st.slides.length) {
        const changed = st.slides.length !== S.slidesList.length;
        S.slidesList = st.slides;
        if (changed) renderTimeline();
      }
      tlClock.textContent = "Slide " + (S.slideIdx + 1) + " / " + (st.slideCount || S.slidesList.length || 1);
      syncPlayButtonIcon(S.playing);
      document.querySelectorAll(".slide-tile").forEach((el, idx) => {
        el.classList.toggle("active", idx === S.slideIdx);
      });
      if (S.xray) {
        xrayHud.classList.add("visible");
        xrayHud.innerHTML =
          "<span><b>SLIDES</b> " + esc(st.viewport) + "</span>" +
          "<span>SVG <b>" + st.svgNodes + "</b></span>" +
          "<span>SLIDE <b>" + (S.slideIdx + 1) + "/" + st.slideCount + "</b></span>";
      } else {
        xrayHud.classList.remove("visible");
      }
    }
  }

  function drawWaveform() {
    const canvas = $("tlWaveCanvas");
    if (!canvas || !S.project) return;
    const peaks = Array.isArray(S.project.audioPeaks) && S.project.audioPeaks.length ? S.project.audioPeaks : [0.2, 0.5, 0.3];
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 4) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const cs = getComputedStyle(document.documentElement);
    const accent = cs.getPropertyValue("--accent").trim() || "#0f766e";
    const mute = S.dark ? "rgba(148,163,184,0.34)" : "rgba(97,94,87,0.28)";
    const total = Math.max(0.1, S.project.durationSec || 1);
    const prog = Math.max(0, Math.min(1, S.playheadT / total));
    const n = peaks.length;
    const step = w / n;
    const barW = Math.max(1.5 * dpr, step * 0.62);
    const cy = h * 0.5;
    for (let i = 0; i < n; i++) {
      const amp = Math.max(0.08, Math.min(1, Number(peaks[i]) || 0.1));
      const bh = Math.max(2 * dpr, amp * (h - 4 * dpr));
      const x = i * step + (step - barW) * 0.5;
      const frac = (i + 0.5) / n;
      ctx.fillStyle = frac <= prog ? accent : mute;
      ctx.fillRect(x, cy - bh * 0.5, barW, bh);
    }
  }

  function renderTimeline() {
    const p = S.project;
    if (!p) return;
    tlBody.innerHTML = "";

    if (S.surface === "slides") {
      const slides = S.slidesList.length ? S.slidesList : computeExpectedSlidesList();
      const strip = document.createElement("div");
      strip.className = "tl-slides";
      slides.forEach((sl, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slide-tile" + (idx === S.slideIdx ? " active" : "");
        const kindLabel = sl.kind === "cover" ? "Cover" : sl.kind === "closing" ? "Ending" : ("Scene " + ((sl.sceneIdx ?? idx) + 1));
        const cleanTit = sl.kind === "scene" && sl.sceneIdx !== null && p.scenes[sl.sceneIdx]
          ? cleanSceneTitle(p.scenes[sl.sceneIdx].shortLabel, sl.sceneIdx)
          : sl.title;
        btn.title = (idx + 1) + " · " + cleanTit;
        btn.innerHTML =
          '<div class="slide-tile-top"><span>' + (idx + 1) + '</span><span>' + esc(kindLabel) + '</span></div>' +
          '<div class="slide-tile-title">' + esc(cleanTit) + '</div>';
        btn.onclick = () => {
          S.slideIdx = idx;
          const b = bridge();
          if (b && typeof b.goToSlide === "function") b.goToSlide(idx);
          if (sl.sceneIdx !== null && sl.sceneIdx !== undefined) {
            S.playingSceneIdx = sl.sceneIdx;
            selectEditingScene(sl.sceneIdx);
          }
          refreshTelemetry();
        };
        strip.appendChild(btn);
      });
      tlBody.appendChild(strip);
      return;
    }

    // Video Multi-Layer Timeline (Ruler + Clips + Draggable Beats + Waveform + Playhead)
    const total = Math.max(0.5, p.durationSec || 1);
    const wrap = document.createElement("div");
    wrap.className = "tl-track-wrap";
    wrap.id = "tlTrackWrap";

    // 1. 16px Time Ruler
    const ruler = document.createElement("div");
    ruler.className = "tl-ruler";
    const stepSec = total > 75 ? 15 : total > 35 ? 10 : 5;
    for (let t = 0; t <= total - 2; t += stepSec) {
      const tick = document.createElement("span");
      tick.className = "tl-tick";
      tick.style.left = ((t / total) * 100).toFixed(3) + "%";
      tick.textContent = fmtTime(t);
      ruler.appendChild(tick);
    }
    wrap.appendChild(ruler);

    // 2. 40px Proportional Scene Clips
    const clips = document.createElement("div");
    clips.className = "tl-clips";
    p.scenes.forEach((sc, idx) => {
      const eff = getSceneEffective(sc);
      const label = (idx + 1) + " " + cleanSceneTitle(eff.shortLabel, idx);
      const clip = document.createElement("div");
      clip.className = "tl-clip" + (idx === S.playingSceneIdx ? " active" : "");
      clip.style.flex = String(Math.max(0.4, sc.durationSec));
      clip.title = label + " (" + sc.durationSec.toFixed(1) + "s)";
      clip.innerHTML =
        '<span class="tl-clip-label">' + esc(label) + "</span>" +
        '<span class="tl-clip-dur">' + Math.round(sc.durationSec) + "s</span>";
      clips.appendChild(clip);
    });
    wrap.appendChild(clips);

    // 3. True-Position Draggable Beat Markers
    const beatsLayer = document.createElement("div");
    beatsLayer.className = "tl-beats-layer";
    p.scenes.forEach((sc, si) => {
      (sc.beatStarts || []).forEach((bs, bi) => {
        const globalSec = sc.startSec + bs;
        const pct = Math.max(0.4, Math.min(99.6, (globalSec / total) * 100));
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "beat-pin";
        pin.style.left = pct.toFixed(3) + "%";
        pin.title = "Scene " + (si + 1) + " · Beat " + (bi + 1) + " (" + fmtTime(globalSec) + ") — click to jump, drag to move";
        pin.innerHTML = '<span class="beat-diamond"></span>';
        pin.onpointerdown = (ev) => {
          ev.stopPropagation();
          try { pin.setPointerCapture(ev.pointerId); } catch (_) {}
          pin.classList.add("dragging");
          const startX = ev.clientX;
          let moved = false;
          let newLocal = bs;
          const onMove = (mv) => {
            if (Math.abs(mv.clientX - startX) > 3) moved = true;
            if (!moved) return;
            const r = wrap.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (mv.clientX - r.left) / Math.max(1, r.width)));
            const gSec = frac * total;
            newLocal = Math.max(0.05, Math.min(sc.durationSec - 0.15, gSec - sc.startSec));
            pin.style.left = (((sc.startSec + newLocal) / total) * 100).toFixed(3) + "%";
            seekTo(sc.startSec + newLocal, si);
          };
          const onUp = async (up) => {
            pin.classList.remove("dragging");
            pin.removeEventListener("pointermove", onMove);
            pin.removeEventListener("pointerup", onUp);
            if (!moved) {
              seekTo(sc.startSec + bs + 0.06, si);
              return;
            }
            const nextBeats = [...(sc.beatStarts || [])];
            nextBeats[bi] = Number(newLocal.toFixed(2));
            nextBeats.sort((a, b) => a - b);
            const saveBeats = () => trackSave((async () => {
              syncSaveStatus({ saving: true });
              try {
                const data = await apiPost("/api/scene/" + encodeURIComponent(sc.id), { beatStarts: nextBeats });
                S.project = data.project;
                delete failedSaveRunners.beats[sc.id];
                S.lastFailedSave = hasFailedSaves() ? retryFailedSaves : null;
                syncSaveStatus({ completing: true });
                renderTimeline();
                reloadPreview(sc.startSec + newLocal);
                showToast("Moved beat " + (bi + 1) + " to " + fmtTime(sc.startSec + newLocal));
                return true;
              } catch (err) {
                failedSaveRunners.beats[sc.id] = saveBeats;
                S.lastFailedSave = retryFailedSaves;
                syncSaveStatus({ completing: true });
                showToast("Couldn't save beat: " + err.message);
                return false;
              }
            })());
            saveBeats();
          };
          pin.addEventListener("pointermove", onMove);
          pin.addEventListener("pointerup", onUp);
        };
        beatsLayer.appendChild(pin);
      });
    });
    wrap.appendChild(beatsLayer);

    // 4. 24px Real Narration Waveform
    const wave = document.createElement("div");
    wave.className = "tl-wave";
    wave.innerHTML = '<canvas id="tlWaveCanvas"></canvas>';
    wrap.appendChild(wave);

    // 5. 2px Accent Playhead
    const ph = document.createElement("div");
    ph.className = "tl-playhead";
    ph.id = "tlPlayhead";
    wrap.appendChild(ph);

    // Drag-scrub anywhere across the timeline track
    const scrubAtEvent = (ev) => {
      const r = wrap.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
      seekTo(frac * total);
    };
    wrap.onpointerdown = (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest(".beat-pin")) return;
      wrap.setPointerCapture(ev.pointerId);
      scrubAtEvent(ev);
      const onMove = (mv) => scrubAtEvent(mv);
      const onUp = () => {
        wrap.removeEventListener("pointermove", onMove);
        wrap.removeEventListener("pointerup", onUp);
      };
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerup", onUp);
    };

    tlBody.appendChild(wrap);
    requestAnimationFrame(updatePlayheadVisual);
  }

  function buildChecklistEl() {
    if (S.checklist.dismissed) return null;
    const doneCount = CHECKLIST_TASKS.filter((t) => S.checklist.done[t.id]).length;
    const box = document.createElement("div");
    box.className = "checklist";
    box.id = "getStartedChecklist";
    box.innerHTML =
      '<div class="checklist-head">' +
      '<span class="checklist-title">Get started <span class="checklist-count">' + doneCount + " / " + CHECKLIST_TASKS.length + "</span></span>" +
      '<button type="button" class="checklist-dismiss" id="btnDismissChecklist" title="Dismiss checklist" aria-label="Dismiss checklist">' +
      '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>' +
      "</button></div>";

    CHECKLIST_TASKS.forEach((task) => {
      const isDone = Boolean(S.checklist.done[task.id]);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "check-row" + (isDone ? " done" : "");
      row.innerHTML =
        '<span class="check-box">' +
        (isDone ? '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2.2,6.2 4.8,8.8 9.8,3.4"/></svg>' : "") +
        '</span><span class="check-txt">' + esc(task.label) + "</span>";
      row.onclick = () => setStage(task.stage);
      box.appendChild(row);
    });

    box.querySelector("#btnDismissChecklist").onclick = () => {
      S.checklist.dismissed = true;
      persistChecklistState();
      renderDrawer();
    };
    return box;
  }

  function buildSceneTabs() {
    const bar = document.createElement("div");
    bar.className = "scene-tabs";
    S.project.scenes.forEach((sc, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      const hasDraft = S.stage === "code"
        ? Object.prototype.hasOwnProperty.call(S.drafts.code, sc.id)
        : Object.prototype.hasOwnProperty.call(S.drafts.scenes, sc.id);
      b.className = "scene-tab" + (idx === S.editingSceneIdx ? " active" : "") + (hasDraft ? " has-draft" : "");
      b.textContent = String(idx + 1);
      b.title = (idx + 1) + " " + cleanSceneTitle(getSceneEffective(sc).shortLabel, idx);
      b.onclick = () => seekTo(sc.startSec + 0.15, idx);
      bar.appendChild(b);
    });
    return bar;
  }

  function speakerSvg(muted) {
    if (muted) {
      return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="2.5,6 5.5,6 9,3.2 9,12.8 5.5,10 2.5,10"/><line x1="11.2" y1="5.8" x2="14.2" y2="10.2"/><line x1="14.2" y1="5.8" x2="11.2" y2="10.2"/></svg>';
    }
    return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="2.5,6 5.5,6 9,3.2 9,12.8 5.5,10 2.5,10"/><path d="M11.3 5.7a3.2 3.2 0 0 1 0 4.6"/><path d="M13.2 3.8a5.8 5.8 0 0 1 0 8.4"/></svg>';
  }

  function renderDrawer() {
    const p = S.project;
    const c = S.catalog;
    if (!p || !c) return;

    const meta = STAGE_META[S.stage] || STAGE_META.story;
    drawerTitle.textContent = S.stage === "heroes" && S.heroCodeOpen ? "Artwork code" : meta.title;
    const tagTxt = S.stage === "heroes" && S.heroCodeOpen ? "Advanced" : meta.tag;
    drawerTag.textContent = tagTxt;
    drawerTag.style.display = tagTxt ? "" : "none";
    drawerTag.className = "pill-tag";

    drawerBody.innerHTML = "";
    drawerFoot.innerHTML = "";
    drawerFoot.classList.add("hidden");

    const cl = buildChecklistEl();
    if (cl && !(S.stage === "heroes" && S.heroCodeOpen)) {
      drawerBody.appendChild(cl);
    }

    // ── STAGE 1: STORY ──────────────────────────────────────────────
    if (S.stage === "story") {
      const sc = p.scenes[S.editingSceneIdx] || p.scenes[0];
      const eff = getSceneEffective(sc);
      const wordCount = String(eff.narration || "").trim().split(/\\s+/).filter(Boolean).length;

      const isSceneStale = Array.isArray(p.scenesStale) && p.scenesStale.includes(sc.id);
      const secScenes = document.createElement("div");
      secScenes.className = "section";
      secScenes.innerHTML =
        '<div class="sec-head"><span class="sec-title">Scene ' + (S.editingSceneIdx + 1) + ' of ' + p.scenes.length + '</span>' +
        '<span style="display:inline-flex;align-items:center;gap:6px;">' +
        '<span class="pill-tag warn" id="storyStaleTag" style="' + (isSceneStale ? "" : "display:none;") + '">Needs rebuild</span>' +
        '<button type="button" class="link-btn" id="playingBadge" style="display:none;"></button>' +
        '<span class="field-hint">' + sc.durationSec.toFixed(1) + 's</span></span></div>';
      secScenes.appendChild(buildSceneTabs());
      drawerBody.appendChild(secScenes);
      $("playingBadge").onclick = () => selectEditingScene(S.playingSceneIdx);
      updatePlaybackIndicator();

      const secForm = document.createElement("div");
      secForm.className = "section";
      secForm.innerHTML =
        '<div class="field"><label for="inpSceneLabel">Scene title</label><input type="text" id="inpSceneLabel" value="' + esc(cleanSceneTitle(eff.shortLabel, S.editingSceneIdx)) + '" /></div>' +
        '<div class="field"><label for="txtNarration">Narration <span class="field-hint" id="lblWordCount">' + wordCount + ' words</span></label><textarea id="txtNarration">' + esc(eff.narration) + '</textarea></div>' +
        '<div class="field"><label for="inpMustShow">On-screen facts <span class="field-hint">comma-separated</span></label><input type="text" id="inpMustShow" value="' + esc((eff.mustShowExact || []).join(", ")) + '" placeholder="e.g. 1831, 5,000 prints" /></div>' +
        '<div class="field"><label for="selSceneLayout">Visual layout</label><select id="selSceneLayout">' +
        c.layouts.map((l) => '<option value="' + esc(l.id) + '"' + (eff.layout === l.id ? " selected" : "") + ">" + esc(HUMAN_LAYOUT_NAMES[l.id] || cleanPresetName(l.name)) + "</option>").join("") +
        "</select></div>" +
        '<div class="help-note">Changing layout or on-screen facts updates the blueprint and flags this scene for visual rebuild in Code or CLI.</div>';
      drawerBody.appendChild(secForm);

      const syncStoryDraft = () => {
        const narr = $("txtNarration").value;
        const wc = narr.trim().split(/\\s+/).filter(Boolean).length;
        $("lblWordCount").textContent = wc + " words";
        queueSceneSave(sc.id, {
          shortLabel: $("inpSceneLabel").value,
          layout: $("selSceneLayout").value,
          narration: narr,
          mustShowExact: $("inpMustShow").value.split(",").map((x) => x.trim()).filter(Boolean),
        });
      };
      $("inpSceneLabel").oninput = syncStoryDraft;
      $("txtNarration").oninput = syncStoryDraft;
      $("inpMustShow").oninput = syncStoryDraft;
      $("selSceneLayout").onchange = syncStoryDraft;
      return;
    }

    // ── STAGE 2: LOOK (Visual World + Tone + Active Surface Head/Tail ONLY) ──
    if (S.stage === "curate") {
      const eff = getCurateEffective();

      const secTheme = document.createElement("div");
      secTheme.className = "section";
      const curThemeObj = c.themes.find((t) => t.id === eff.themeId) || c.themes[0];
      secTheme.innerHTML =
        '<div class="sec-head"><span class="sec-title">Visual theme</span><span class="field-hint" id="lblActiveTheme">' + esc(curThemeObj?.name || p.themeName) + '</span></div>' +
        '<div class="theme-grid" id="themeGrid"></div>';
      drawerBody.appendChild(secTheme);

      const grid = secTheme.querySelector("#themeGrid");
      c.themes.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "theme-swatch" + (t.id === eff.themeId ? " active" : "");
        b.setAttribute("data-theme-id", t.id);
        b.innerHTML =
          '<div class="swatch-bar"><span style="flex:2;background:' + esc(t.backdrop) + '"></span><span style="flex:1;background:' + esc(t.accentPrimary) + '"></span><span style="flex:1;background:' + esc(t.accentSecondary) + '"></span></div>' +
          '<span class="swatch-name">' + esc(t.name) + "</span>";
        b.onclick = () => {
          grid.querySelectorAll(".theme-swatch").forEach((x) => x.classList.toggle("active", x === b));
          $("lblActiveTheme").textContent = t.name;
          // Merges with all current Look edits so nothing is ever lost!
          queueCurateSave({ themeId: t.id }, { immediate: true });
        };
        grid.appendChild(b);
      });

      const secTone = document.createElement("div");
      secTone.className = "section";
      secTone.innerHTML =
        '<div class="field"><label for="selVibe">Pacing tone</label><select id="selVibe">' +
        c.vibes.map((v) => '<option value="' + esc(v.id) + '"' + (eff.vibe === v.id ? " selected" : "") + ">" + esc(VIBE_LABELS[v.id] || v.name) + "</option>").join("") +
        "</select></div>";
      drawerBody.appendChild(secTone);
      $("selVibe").onchange = () => queueCurateSave({ vibe: $("selVibe").value });

      // Opening & Ending strictly for the ACTIVE surface (Video OR Slides)
      const secHeadTail = document.createElement("div");
      secHeadTail.className = "section";
      if (S.surface === "video") {
        secHeadTail.innerHTML =
          '<div class="sec-head"><span class="sec-title">Video opening &amp; ending</span><span class="field-hint">Video surface</span></div>' +
          '<div class="field"><label for="selVideoHead">Opening style</label><select id="selVideoHead">' +
          c.openingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (eff.videoHead === x.id ? " selected" : "") + ">" + esc(cleanPresetName(x.name)) + "</option>").join("") +
          "</select></div>" +
          '<div class="field"><label for="selVideoTail">Ending style</label><select id="selVideoTail">' +
          c.videoEndingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (eff.videoTail === x.id ? " selected" : "") + ">" + esc(cleanPresetName(x.name)) + "</option>").join("") +
          "</select></div>" +
          '<div class="field"><label for="inpClosingPayoff">Closing takeaway</label><textarea id="inpClosingPayoff" style="min-height:56px;" placeholder="Memorable final thesis line">' + esc(eff.closingPayoff) + "</textarea></div>" +
          '<div class="field"><label for="inpHeaderLock">Top plate label <span class="field-hint">optional</span></label><input type="text" id="inpHeaderLock" value="' + esc(eff.headerLock) + '" placeholder="e.g. Plate 01 · Title" /></div>';
        drawerBody.appendChild(secHeadTail);
        $("selVideoHead").onchange = () => queueCurateSave({ videoHead: $("selVideoHead").value });
        $("selVideoTail").onchange = () => queueCurateSave({ videoTail: $("selVideoTail").value });
        $("inpClosingPayoff").oninput = () => queueCurateSave({ closingPayoff: $("inpClosingPayoff").value });
        $("inpHeaderLock").oninput = () => queueCurateSave({ headerLock: $("inpHeaderLock").value });
      } else {
        secHeadTail.innerHTML =
          '<div class="sec-head"><span class="sec-title">Slides opening &amp; ending</span><span class="field-hint">Slides surface</span></div>' +
          '<div class="field"><label for="selSlidesHead">Opening slide</label><select id="selSlidesHead">' +
          c.openingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (eff.slidesHead === x.id ? " selected" : "") + ">" + esc(cleanPresetName(x.name)) + (x.slidesIncludeCover ? " — with cover slide" : " — start on scene 1") + "</option>").join("") +
          "</select></div>" +
          '<div class="field"><label for="selSlidesTail">Closing slide</label><select id="selSlidesTail">' +
          c.slidesEndingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (eff.slidesTail === x.id ? " selected" : "") + ">" + esc(cleanPresetName(x.name)) + (x.appendClosingSlide ? " — adds closing slide" : " — ends on last scene") + "</option>").join("") +
          "</select></div>" +
          '<div class="field"><label for="inpClosingPayoff">Closing takeaway</label><textarea id="inpClosingPayoff" style="min-height:56px;" placeholder="Final slide thesis line">' + esc(eff.closingPayoff) + "</textarea></div>";
        drawerBody.appendChild(secHeadTail);
        $("selSlidesHead").onchange = () => queueCurateSave({ slidesHead: $("selSlidesHead").value });
        $("selSlidesTail").onchange = () => queueCurateSave({ slidesTail: $("selSlidesTail").value });
        $("inpClosingPayoff").oninput = () => queueCurateSave({ closingPayoff: $("inpClosingPayoff").value });
      }
      return;
    }

    // ── STAGE 3: ARTWORK (Shared Hero Plates — Code behind button!) ──
    if (S.stage === "heroes") {
      if (!p.heroAssets.length) {
        const empty = document.createElement("div");
        empty.className = "section";
        empty.innerHTML = '<div class="sec-title">No shared artwork plates</div><p class="help-note">This project renders each scene independently. Shared artwork plates appear here when scenes reuse a master illustration.</p>';
        drawerBody.appendChild(empty);
        return;
      }
      if (S.activeHeroIdx >= p.heroAssets.length) S.activeHeroIdx = 0;

      if (S.heroCodeOpen) {
        const h = p.heroAssets[S.activeHeroIdx];
        const sec = document.createElement("div");
        sec.className = "section";
        sec.innerHTML =
          '<div class="sec-head"><button type="button" class="link-btn" id="btnBackArtwork">&larr; All artwork</button><span class="field-hint">' + esc(h.name) + '</span></div>' +
          '<div class="field"><label for="txtHeroCode">Master plate JavaScript</label><textarea class="code" id="txtHeroCode">' + esc(getHeroCodeEffective(h)) + '</textarea><div id="heroErr"></div></div>';
        drawerBody.appendChild(sec);

        $("btnBackArtwork").onclick = () => {
          S.heroCodeOpen = false;
          updateWorkbenchClass();
          renderDrawer();
        };
        $("txtHeroCode").oninput = () => {
          const val = $("txtHeroCode").value;
          const latest = (S.project?.heroAssets || []).find((x) => x.id === h.id) || h;
          if (val === latest.code) delete S.drafts.heroCode[h.id];
          else S.drafts.heroCode[h.id] = val;
          codeApplyError = false;
          updateRailDots();
          syncHeroFooter();
        };

        const syncHeroFooter = () => {
          const dirty = Object.prototype.hasOwnProperty.call(S.drafts.heroCode, h.id);
          const disBtn = $("btnDiscardHero");
          if (disBtn) disBtn.disabled = !dirty;
        };

        drawerFoot.classList.remove("hidden");
        drawerFoot.innerHTML =
          '<button type="button" class="btn-outline" id="btnDiscardHero">Discard</button>' +
          '<button type="button" class="btn-primary btn-full" id="btnApplyHero">Apply artwork code (&#8984;S)</button>';
        syncHeroFooter();

        $("btnDiscardHero").onclick = () => {
          delete S.drafts.heroCode[h.id];
          codeApplyError = false;
          updateRailDots();
          renderDrawer();
        };
        $("btnApplyHero").onclick = async () => {
          $("heroErr").innerHTML = "";
          const sentCode = $("txtHeroCode").value;
          codeApplyError = false;
          syncSaveStatus({ saving: true });
          try {
            const data = await apiPost("/api/hero/" + encodeURIComponent(h.id), { code: sentCode });
            S.project = data.project;
            const curDraft = S.drafts.heroCode[h.id];
            if (curDraft === undefined || curDraft === sentCode) {
              delete S.drafts.heroCode[h.id];
            }
            updateRailDots();
            reloadPreview(S.playheadT);
            showToast("Updated " + h.name + " across all scenes");
            syncHeroFooter();
          } catch (err) {
            codeApplyError = true;
            syncSaveStatus();
            $("heroErr").innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
          }
        };
        return;
      }

      // Calm Artwork Gallery View (zero code jargon!)
      p.heroAssets.forEach((h, idx) => {
        const item = document.createElement("div");
        item.className = "art-item";
        const layersHtml = (h.layers || []).slice(0, 6).map((l) => '<span class="chip">' + esc(humanizeToken(l)) + "</span>").join("");
        item.innerHTML =
          (h.previewUrl ? '<img class="art-thumb" src="' + esc(h.previewUrl) + '" alt="' + esc(h.name) + '" />' : "") +
          '<div><div class="art-name">' + esc(h.name) + '</div><div class="art-usage">' + esc(formatSceneUsage(h.usedInScenes)) + "</div></div>" +
          (layersHtml ? '<div class="chip-row">' + layersHtml + "</div>" : "") +
          '<div><button type="button" class="btn-outline" data-edit-hero="' + idx + '">Edit artwork code</button></div>';
        item.querySelector("[data-edit-hero]").onclick = () => {
          S.activeHeroIdx = idx;
          S.heroCodeOpen = true;
          updateWorkbenchClass();
          renderDrawer();
        };
        drawerBody.appendChild(item);
      });
      return;
    }

    // ── STAGE 4: SOUND (3 Identical 0-100 Channels + Voice + Music + Effects) ──
    if (S.stage === "beats") {
      const mix = { ...(p.audioMix || {}), ...(S.pendingAudioMix || {}) };
      const provList = c.ttsProviders || [];
      const curProv = provList.some((x) => x.id === mix.ttsProvider) ? mix.ttsProvider : (provList[0]?.id || "kokoro");
      const provObj = provList.find((x) => x.id === curProv) || { id: "kokoro", name: "Kokoro Local", costLabel: "Free · Local", voices: ["af_heart"] };
      const curVoice = provObj.voices.includes(mix.voice) ? mix.voice : provObj.voices[0];
      const curStyle = mix.voiceStyle || "documentary";

      // 1. Three Identical Channel Rows (all 0-100, single %, matching mute icons)
      const secMixer = document.createElement("div");
      secMixer.className = "section";
      secMixer.innerHTML = '<div class="sec-head"><span class="sec-title">Channels</span></div>';

      const channels = [
        {
          id: "voice",
          name: "Voice",
          icon: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="2" width="5" height="8" rx="2.5"/><path d="M3.5 7.8a4.5 4.5 0 0 0 9 0"/><line x1="8" y1="12.3" x2="8" y2="14.5"/></svg>',
          on: S.voiceOn,
          pct: S.voicePct,
          onToggle: () => {
            S.voiceOn = !S.voiceOn;
            applyAudioStateToBridge();
            queueAudioMixSave();
            renderDrawer();
          },
          onSlide: (pct) => {
            S.voicePct = pct;
            if (pct > 0 && !S.voiceOn) S.voiceOn = true;
            applyAudioStateToBridge();
            queueAudioMixSave();
          },
        },
        {
          id: "bgm",
          name: "Music",
          icon: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.2V4.2l7-1.4v8"/><circle cx="4.3" cy="12.2" r="1.7"/><circle cx="11.3" cy="10.8" r="1.7"/></svg>',
          on: S.bgmOn,
          pct: S.bgmPct,
          onToggle: () => {
            S.bgmOn = !S.bgmOn;
            applyAudioStateToBridge();
            queueAudioMixSave();
            renderDrawer();
          },
          onSlide: (pct) => {
            S.bgmPct = pct;
            if (pct > 0 && !S.bgmOn) S.bgmOn = true;
            applyAudioStateToBridge();
            queueAudioMixSave();
          },
        },
        {
          id: "sfx",
          name: "Effects",
          icon: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h2l1.6-4.2 2.2 8.4 2-5.6 1.5 1.4H14"/></svg>',
          on: S.sfxOn,
          pct: S.sfxPct,
          onToggle: () => {
            S.sfxOn = !S.sfxOn;
            applyAudioStateToBridge();
            queueAudioMixSave();
            renderDrawer();
          },
          onSlide: (pct) => {
            S.sfxPct = pct;
            if (pct > 0 && !S.sfxOn) S.sfxOn = true;
            applyAudioStateToBridge();
            queueAudioMixSave();
          },
        },
      ];

      channels.forEach((ch) => {
        const row = document.createElement("div");
        row.className = "mix-row";
        const displayPct = ch.on ? ch.pct : 0;
        row.innerHTML =
          '<span class="mix-icon" aria-hidden="true">' + ch.icon + "</span>" +
          '<span class="mix-name">' + ch.name + "</span>" +
          '<button type="button" class="mix-mute' + (ch.on ? "" : " muted") + '" aria-label="' + (ch.on ? "Mute " : "Unmute ") + ch.name + '" title="' + (ch.on ? "Mute " : "Unmute ") + ch.name + '">' + speakerSvg(!ch.on) + "</button>" +
          '<input type="range" class="mix-slider' + (ch.on ? "" : " is-muted") + '" min="0" max="100" step="1" value="' + displayPct + '" style="--pct:' + displayPct + '%" aria-label="' + ch.name + ' volume" />' +
          '<span class="mix-pct' + (ch.on ? "" : " muted") + '">' + displayPct + "%</span>";
        row.querySelector(".mix-mute").onclick = ch.onToggle;
        const slider = row.querySelector(".mix-slider");
        const pctEl = row.querySelector(".mix-pct");
        slider.oninput = (ev) => {
          const val = Number(ev.target.value);
          slider.style.setProperty("--pct", val + "%");
          slider.classList.toggle("is-muted", val === 0);
          pctEl.textContent = val + "%";
          pctEl.classList.toggle("muted", val === 0);
          ch.onSlide(val);
        };
        secMixer.appendChild(row);
      });
      drawerBody.appendChild(secMixer);

      // 2. Voice Generation Section (Strictly Valid Voices per Provider + Preview Line + Cost/Out-of-date)
      const secVoice = document.createElement("div");
      secVoice.className = "section";
      secVoice.innerHTML =
        '<div class="sec-head"><span class="sec-title">Narration voice</span>' +
        (p.audioOutOfDate ? '<span class="pill-tag warn">Out of date</span>' : '<span class="field-hint">' + esc(provObj.costLabel || "Free · Local") + "</span>") +
        "</div>" +
        '<div class="field"><label for="selTtsProv">Voice engine</label><select id="selTtsProv">' +
        provList.map((pr) => '<option value="' + esc(pr.id) + '"' + (pr.id === curProv ? " selected" : "") + ">" + esc(pr.name) + "</option>").join("") +
        "</select></div>" +
        '<div class="row-2">' +
        '<div class="field"><label for="selTtsVoice">Voice</label><select id="selTtsVoice">' +
        provObj.voices.map((v) => '<option value="' + esc(v) + '"' + (v === curVoice ? " selected" : "") + ">" + esc(humanizeVoiceName(v)) + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label for="selTtsStyle">Delivery</label><select id="selTtsStyle">' +
        VOICE_STYLE_OPTIONS.map((vs) => '<option value="' + esc(vs.id) + '"' + (vs.id === curStyle ? " selected" : "") + ">" + esc(vs.label) + "</option>").join("") +
        "</select></div></div>" +
        '<div><button type="button" class="btn-outline" id="btnPreviewLine">Preview line</button></div>' +
        (S.audioJob && S.audioJob.error ? '<div class="err-banner">' + esc(S.audioJob.error) + "</div>" : "");
      drawerBody.appendChild(secVoice);

      const syncRegenBtnLabel = () => {
        const nextPr = provList.find((x) => x.id === $("selTtsProv").value) || provObj;
        const btn = $("btnResynthTts");
        if (!btn) return;
        const running = S.audioJob && S.audioJob.status === "running";
        btn.disabled = Boolean(running);
        btn.textContent = running ? "Regenerating narration..." : ("Regenerate narration · " + (nextPr.costLabel || "Free"));
      };

      $("selTtsProv").onchange = (ev) => {
        const nextPr = provList.find((pr) => pr.id === ev.target.value);
        const selV = $("selTtsVoice");
        if (nextPr && selV) {
          selV.innerHTML = nextPr.voices.map((v) => '<option value="' + esc(v) + '">' + esc(humanizeVoiceName(v)) + "</option>").join("");
          queueAudioMixSave({ ttsProvider: nextPr.id, voice: nextPr.voices[0] });
        }
        syncRegenBtnLabel();
      };
      $("selTtsVoice").onchange = () => queueAudioMixSave({ ttsProvider: $("selTtsProv").value, voice: $("selTtsVoice").value });
      $("selTtsStyle").onchange = () => queueAudioMixSave({ voiceStyle: $("selTtsStyle").value });
      $("btnPreviewLine").onclick = () => {
        const sc = p.scenes[S.editingSceneIdx] || p.scenes[0];
        const b = bridge();
        if (b && typeof b.previewSegment === "function" && sc) {
          b.previewSegment(sc.startSec, Math.min(sc.endSec, sc.startSec + 5.5));
          showToast("Previewing scene " + (S.editingSceneIdx + 1) + " narration");
        }
      };

      // 3. Background Music Preview (single mute control lives cleanly in Channels above!)
      const secMusic = document.createElement("div");
      secMusic.className = "section";
      secMusic.innerHTML =
        '<div class="sec-head"><span class="sec-title">Ending music</span><span class="field-hint">' + (S.bgmOn ? "Subtle pad" : "Muted") + '</span></div>' +
        '<div><button type="button" class="btn-outline" id="btnTestCadence">Preview ending</button></div>';
      drawerBody.appendChild(secMusic);
      $("btnTestCadence").onclick = () => {
        const b = bridge();
        if (b && b.auditionCadence) { b.auditionCadence(); showToast("Played closing chord"); }
      };

      // 4. Sound Effects Section (Single Row of Play Chips)
      const secSfx = document.createElement("div");
      secSfx.className = "section";
      const sfxRoles = [
        { id: "cut", label: "Cut" },
        { id: "beat", label: "Beat" },
        { id: "metric", label: "Number" },
        { id: "stamp", label: "Stamp" },
        { id: "settle", label: "Settle" },
      ];
      secSfx.innerHTML =
        '<div class="sec-head"><span class="sec-title">Sound effects</span></div>' +
        '<div class="sfx-chips">' +
        sfxRoles.map((r) => '<button type="button" class="sfx-chip" data-aud-sfx="' + r.id + '"><svg viewBox="0 0 12 12" width="9" height="9" fill="currentColor" aria-hidden="true"><polygon points="2.5,1.5 10.5,6 2.5,10.5"/></svg>' + r.label + "</button>").join("") +
        "</div>" +
        '<div class="help-note">Tip: Drag the diamond beat markers directly on the timeline to shift timing cues.</div>';
      drawerBody.appendChild(secSfx);
      secSfx.querySelectorAll("[data-aud-sfx]").forEach((btn) => {
        btn.onclick = () => {
          const role = btn.getAttribute("data-aud-sfx");
          const b = bridge();
          if (b && b.auditionSfx) { b.auditionSfx(role); showToast("Played " + btn.textContent.trim() + " effect"); }
        };
      });

      // Sticky Footer: Single Filled Primary Action (Regenerate narration)
      drawerFoot.classList.remove("hidden");
      drawerFoot.innerHTML = '<button type="button" class="btn-primary btn-full" id="btnResynthTts"></button>';
      syncRegenBtnLabel();
      $("btnResynthTts").onclick = () => triggerResynthesize({
        ttsProvider: $("selTtsProv").value,
        voice: $("selTtsVoice").value,
        voiceStyle: $("selTtsStyle").value,
      });
      return;
    }

    // ── STAGE 5: CODE (520px drawer, Advanced, Draft-Protected, Bound Strictly to Opened Scene ID!) ──
    if (S.stage === "code") {
      const scIdx = S.editingSceneIdx;
      const sc = p.scenes[scIdx] || p.scenes[0];
      const sec = document.createElement("div");
      sec.className = "section";
      sec.innerHTML =
        '<div class="sec-head" style="min-width:0;"><span class="sec-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">Scene ' + (scIdx + 1) + ' — ' + esc(cleanSceneTitle(getSceneEffective(sc).shortLabel, scIdx)) + '</span>' +
        '<span style="display:inline-flex;align-items:center;gap:6px;min-width:0;flex-shrink:0;">' +
        '<button type="button" class="link-btn" id="playingBadge" style="display:none;"></button>' +
        '<span class="field-hint" style="max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="' + esc(sc.fnName) + '">' + esc(sc.fnName) + "</span></span></div>";
      sec.appendChild(buildSceneTabs());
      drawerBody.appendChild(sec);
      $("playingBadge").onclick = () => selectEditingScene(S.playingSceneIdx);
      updatePlaybackIndicator();

      const secEd = document.createElement("div");
      secEd.className = "section";
      secEd.innerHTML =
        '<div class="field"><label for="txtSceneCode">Scene JavaScript <span class="field-hint">Validated on apply</span></label>' +
        '<textarea class="code" id="txtSceneCode" data-scene-id="' + esc(sc.id) + '" data-scene-idx="' + scIdx + '">' + esc(getCodeEffective(sc)) + '</textarea><div id="sceneCodeErr"></div></div>';
      drawerBody.appendChild(secEd);

      const syncCodeFooter = () => {
        const dirty = Object.prototype.hasOwnProperty.call(S.drafts.code, sc.id);
        const dis = $("btnDiscardCode");
        if (dis) dis.disabled = !dirty;
      };

      $("txtSceneCode").oninput = () => {
        const val = $("txtSceneCode").value;
        const latest = (S.project?.scenes || []).find((x) => x.id === sc.id) || sc;
        if (val === latest.code) delete S.drafts.code[sc.id];
        else S.drafts.code[sc.id] = val;
        codeApplyError = false;
        updateRailDots();
        syncCodeFooter();
        const tabs = drawerBody.querySelectorAll(".scene-tab");
        if (tabs[scIdx]) tabs[scIdx].classList.toggle("has-draft", val !== latest.code);
      };

      drawerFoot.classList.remove("hidden");
      drawerFoot.innerHTML =
        '<button type="button" class="btn-outline" id="btnDiscardCode">Discard</button>' +
        '<button type="button" class="btn-primary btn-full" id="btnApplyCode">Apply changes (&#8984;S)</button>';
      syncCodeFooter();

      $("btnDiscardCode").onclick = () => {
        delete S.drafts.code[sc.id];
        codeApplyError = false;
        updateRailDots();
        renderDrawer();
      };
      $("btnApplyCode").onclick = () => applyActiveSceneCode(sc.id);
      return;
    }

    // ── STAGE 6: EXPORT (Format Selector + Contextual Settings + 1 Primary Button + Finished Files) ──
    if (S.stage === "export") {
      const formats = [
        { fmt: "mp4", title: "MP4 Video", desc: "H.264 video with voice, music & effects" },
        { fmt: "slides", title: "Browser Slides", desc: "Interactive 60fps HTML5 presentation" },
        { fmt: "pptx", title: "PowerPoint (.pptx)", desc: "High-res slide deck with speaker notes" },
        { fmt: "pdf", title: "PDF Deck", desc: "Print-ready executive deck" },
        { fmt: "webm", title: "WebM Video", desc: "Lightweight VP9 web video" },
        { fmt: "gif", title: "Animated GIF", desc: "Looping 15fps clip" },
      ];
      const activeFmt = formats.find((f) => f.fmt === S.selectedExportFmt) || formats[0];
      const isVideoFmt = ["mp4", "webm", "gif"].includes(activeFmt.fmt);
      const isDeckFmt = ["pptx", "pdf"].includes(activeFmt.fmt);
      const vpLabel = S.viewport === "desktop" ? "16:9" : S.viewport === "tablet" ? "4:3" : "9:16";

      const secFmt = document.createElement("div");
      secFmt.className = "section";
      secFmt.innerHTML = '<div class="sec-head"><span class="sec-title">Format</span></div><div class="exp-list" id="expList"></div>';
      drawerBody.appendChild(secFmt);
      const listEl = secFmt.querySelector("#expList");
      formats.forEach((f) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "exp-opt" + (f.fmt === activeFmt.fmt ? " selected" : "");
        btn.setAttribute("data-export-fmt", f.fmt);
        btn.innerHTML =
          '<span class="exp-opt-copy"><strong>' + esc(f.title) + "</strong><span>" + esc(f.desc) + "</span></span>" +
          '<span class="exp-radio" aria-hidden="true"></span>';
        btn.onclick = () => { S.selectedExportFmt = f.fmt; renderDrawer(); };
        listEl.appendChild(btn);
      });

      // Contextual Settings
      const secOpts = document.createElement("div");
      secOpts.className = "section";
      if (isVideoFmt) {
        secOpts.innerHTML =
          '<div class="sec-head"><span class="sec-title">Settings</span><span class="field-hint">' + vpLabel + ' framing</span></div>' +
          '<div class="field"><label for="expRes">Resolution</label><select id="expRes">' +
          '<option value="1080p"' + (S.exportRes === "1080p" ? " selected" : "") + ">1080p Full HD</option>" +
          '<option value="720p"' + (S.exportRes === "720p" ? " selected" : "") + ">720p Fast preview</option>" +
          "</select></div>";
        drawerBody.appendChild(secOpts);
        $("expRes").onchange = (ev) => { S.exportRes = ev.target.value; };
      } else if (isDeckFmt) {
        secOpts.innerHTML =
          '<div class="sec-head"><span class="sec-title">Settings</span></div>' +
          '<div class="field"><label for="expMode">Slide granularity</label><select id="expMode">' +
          '<option value="scenes"' + (S.exportMode === "scenes" ? " selected" : "") + ">One slide per scene</option>" +
          '<option value="beats"' + (S.exportMode === "beats" ? " selected" : "") + ">One slide per beat</option>" +
          "</select></div>";
        drawerBody.appendChild(secOpts);
        $("expMode").onchange = (ev) => { S.exportMode = ev.target.value; };
      } else {
        secOpts.innerHTML =
          '<div class="sec-head"><span class="sec-title">Settings</span><span class="field-hint">' + vpLabel + ' default</span></div>' +
          '<div class="help-note">Exports a standalone HTML5 deck using your Slides opening and closing settings.</div>';
        drawerBody.appendChild(secOpts);
      }

      // Export Preflight Guard (unapplied code, stale narration audio, or stale visual scenes)
      const unappliedCode = Object.keys(S.drafts.code).length > 0 || Object.keys(S.drafts.heroCode).length > 0;
      const staleAudioBlocks = Boolean(p.audioOutOfDate && ["mp4", "webm", "slides"].includes(activeFmt.fmt));
      const staleScenesList = Array.isArray(p.scenesStale) ? p.scenesStale : [];
      const blockedByPreflight = unappliedCode || staleAudioBlocks || staleScenesList.length > 0;

      if (blockedByPreflight) {
        const secPre = document.createElement("div");
        secPre.className = "section";
        const msgs = [];
        if (unappliedCode) msgs.push("Apply or discard your unapplied code edits before exporting.");
        if (staleAudioBlocks) msgs.push("Narration script changed since audio was generated — regenerate narration in Sound first.");
        if (staleScenesList.length > 0) {
          const nums = staleScenesList.map((id) => { const m = String(id).match(/(\\d+)/); return m ? m[1] : id; });
          msgs.push("Visual layout or facts changed for scene" + (nums.length > 1 ? "s " : " ") + nums.join(", ") + " — update scene code or rebuild before exporting.");
        }
        secPre.innerHTML =
          '<div class="warn-banner" id="exportPreflightWarn">' +
          '<div><strong>Resolve before exporting</strong></div>' +
          msgs.map((m) => "<div>" + esc(m) + "</div>").join("") +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          (unappliedCode ? '<button type="button" class="btn-outline" id="btnGoCodeFix" style="height:28px;">Review code</button>' : "") +
          (staleAudioBlocks ? '<button type="button" class="btn-outline" id="btnGoSoundFix" style="height:28px;">Go to Sound</button>' : "") +
          (staleScenesList.length > 0 ? '<button type="button" class="btn-outline" id="btnGoStoryFix" style="height:28px;">Review scenes</button>' : "") +
          "</div></div>";
        drawerBody.appendChild(secPre);
        if ($("btnGoCodeFix")) $("btnGoCodeFix").onclick = () => setStage(Object.keys(S.drafts.code).length ? "code" : "heroes");
        if ($("btnGoSoundFix")) $("btnGoSoundFix").onclick = () => setStage("beats");
        if ($("btnGoStoryFix")) $("btnGoStoryFix").onclick = () => setStage("code");
      }

      // Active Job Status
      if (S.exportJob && (S.exportJob.status === "running" || S.exportJob.error)) {
        const secJob = document.createElement("div");
        secJob.className = "section";
        secJob.innerHTML =
          '<div class="sec-head"><span class="sec-title">Current export</span><span class="pill-tag">' + esc(S.exportJob.status === "running" ? "Rendering..." : "Failed") + "</span></div>" +
          (S.exportJob.error ? '<div class="err-banner">' + esc(S.exportJob.error) + "</div>" : '<div class="help-note">Rendering in the background. You can keep reviewing your project.</div>');
        drawerBody.appendChild(secJob);
      }

      // Finished Files (Human names, zero raw project IDs, single-line View · Save!)
      const secFiles = document.createElement("div");
      secFiles.className = "section";
      secFiles.innerHTML =
        '<div class="sec-head"><span class="sec-title">Finished files</span><span class="field-hint">' + p.exports.length + "</span></div>" +
        (p.exports.length
          ? '<div class="file-list">' + p.exports.map((f) => {
              const label = f.displayName || f.name;
              return '<div class="file-row"><span class="file-name" title="' + esc(f.downloadName || label) + '">' + esc(label) + '</span><span class="file-size">' + fmtBytes(f.bytes) + '</span><span class="file-acts"><a href="' + esc(f.url) + '" target="_blank" rel="noopener">View</a> &middot; <a href="' + esc(f.url) + '?download=1">Save</a></span></div>';
            }).join("") + "</div>"
          : '<div class="help-note">No files exported yet.</div>');
      drawerBody.appendChild(secFiles);

      // Sticky Footer: Single Filled Primary Button
      const running = S.exportJob && S.exportJob.status === "running";
      drawerFoot.classList.remove("hidden");
      drawerFoot.innerHTML =
        '<button type="button" class="btn-primary btn-full" id="btnRunExport"' + (running || blockedByPreflight ? " disabled" : "") + ">" +
        (running ? "Exporting..." : ("Export " + esc(activeFmt.title))) +
        "</button>";
      $("btnRunExport").onclick = () => triggerExport(activeFmt.fmt);
    }
  }

  async function applyActiveSceneCode(explicitSceneId = null) {
    const ed = $("txtSceneCode");
    if (!ed || !S.project) return;
    const targetId = explicitSceneId || ed.getAttribute("data-scene-id");
    const targetIdx = S.project.scenes.findIndex((s) => s.id === targetId);
    const sc = targetIdx >= 0 ? S.project.scenes[targetIdx] : null;
    if (!sc) return;
    const sentCode = ed.value;
    const errEl = $("sceneCodeErr");
    if (errEl) errEl.innerHTML = "";
    codeApplyError = false;
    syncSaveStatus({ saving: true });
    try {
      const data = await apiPost("/api/scene/" + encodeURIComponent(sc.id), { code: sentCode });
      S.project = data.project;
      const curDraft = S.drafts.code[sc.id];
      const stillMatches = curDraft === undefined || curDraft === sentCode;
      if (stillMatches) {
        delete S.drafts.code[sc.id];
      }
      updateRailDots();
      reloadPreview(sc.startSec + sc.durationSec * 0.5);
      showToast("Applied scene " + (targetIdx + 1) + " code");
      const liveEd = $("txtSceneCode");
      if (stillMatches && liveEd && liveEd.getAttribute("data-scene-id") === sc.id) renderDrawer();
    } catch (err) {
      codeApplyError = true;
      syncSaveStatus();
      if (errEl) errEl.innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
    }
  }

  async function triggerResynthesize(opts) {
    try {
      const flush = await flushPendingSaves();
      if (!flush.ok) {
        showToast(flush.reason || "Pending edits failed to save — retry before regenerating narration");
        return;
      }
      const data = await apiPost("/api/audio/resynthesize", opts);
      S.audioJob = data.job;
      renderDrawer();
      showToast("Regenerating narration...");
      clearInterval(S.audioPollTimer);
      S.audioPollTimer = setInterval(async () => {
        try {
          const r = await fetch("/api/jobs/" + encodeURIComponent(S.audioJob.id));
          const jData = await r.json();
          if (!jData.ok) return;
          S.audioJob = jData.job;
          if (S.audioJob.status !== "running") {
            clearInterval(S.audioPollTimer);
            await refreshProject();
            reloadPreview(0);
            showToast(S.audioJob.status === "done" ? "Narration updated" : ("Audio error: " + S.audioJob.error));
          }
          updateRailDots();
          if (S.stage === "beats") renderDrawer();
        } catch (_) {}
      }, 700);
    } catch (err) {
      showToast("Audio error: " + err.message);
    }
  }

  async function triggerExport(fmt) {
    try {
      if (Object.keys(S.drafts.code).length > 0 || Object.keys(S.drafts.heroCode).length > 0) {
        showToast("Apply or discard unapplied code changes before exporting");
        return;
      }
      const flush = await flushPendingSaves();
      if (!flush.ok) {
        showToast(flush.reason || "Pending edits failed to save — retry before exporting");
        if (S.stage === "export") renderDrawer();
        return;
      }
      const needsAudio = fmt === "mp4" || fmt === "webm" || fmt === "slides";
      if (needsAudio && S.project?.audioOutOfDate) {
        showToast("Regenerate narration in Sound before exporting " + fmt.toUpperCase());
        if (S.stage === "export") renderDrawer();
        return;
      }
      if (Array.isArray(S.project?.scenesStale) && S.project.scenesStale.length > 0) {
        showToast("Rebuild stale scenes before exporting");
        if (S.stage === "export") renderDrawer();
        return;
      }
      const data = await apiPost("/api/export", {
        format: fmt,
        viewport: S.viewport,
        resolution: S.exportRes,
        mode: S.exportMode,
        includeSubtitles: S.captions,
        includeSfx: !S.masterMuted && S.sfxOn,
        includeMusic: !S.masterMuted && S.bgmOn,
        audioMix: {
          voiceMuted: S.masterMuted || !S.voiceOn,
          voiceVolume: Number((S.voicePct / 100).toFixed(2)),
          bgmEnabled: !S.masterMuted && S.bgmOn,
          bgmVolume: Number((S.bgmPct / 100).toFixed(2)),
          sfxEnabled: !S.masterMuted && S.sfxOn,
          sfxVolume: Number((S.sfxPct / 100).toFixed(2)),
        },
      });
      S.exportJob = data.job;
      updateRailDots();
      if (S.stage === "export") renderDrawer();
      showToast("Exporting " + fmt.toUpperCase() + "...");
      clearInterval(S.pollTimer);
      S.pollTimer = setInterval(async () => {
        try {
          const r = await fetch("/api/jobs/" + encodeURIComponent(S.exportJob.id));
          const jData = await r.json();
          if (!jData.ok) return;
          S.exportJob = jData.job;
          if (S.exportJob.status !== "running") {
            clearInterval(S.pollTimer);
            const projRes = await fetch("/api/project");
            const projData = await projRes.json();
            if (projData.ok) S.project = projData.project;
            showToast(S.exportJob.status === "done" ? ("Export ready: " + (S.exportJob.result?.displayName || fmt.toUpperCase())) : ("Export failed: " + S.exportJob.error));
          }
          updateRailDots();
          if (S.stage === "export") renderDrawer();
        } catch (_) {}
      }, 600);
    } catch (err) {
      showToast("Export error: " + err.message);
    }
  }

  // Popover helpers
  function closePopovers() {
    $("popHelp").classList.remove("open");
    $("popMore").classList.remove("open");
    $("btnGuide").setAttribute("aria-expanded", "false");
    $("btnMore").setAttribute("aria-expanded", "false");
  }

  function togglePopover(popId, btnId) {
    const pop = $(popId);
    const wasOpen = pop.classList.contains("open");
    closePopovers();
    if (!wasOpen) {
      pop.classList.add("open");
      $(btnId).setAttribute("aria-expanded", "true");
    }
  }

  // Event bindings
  document.querySelectorAll("[data-surface]").forEach((btn) => {
    btn.onclick = () => setSurface(btn.getAttribute("data-surface"));
  });
  document.querySelectorAll("[data-vp]").forEach((btn) => {
    btn.onclick = () => setViewport(btn.getAttribute("data-vp"));
  });
  document.querySelectorAll("[data-stage]").forEach((btn) => {
    btn.onclick = () => setStage(btn.getAttribute("data-stage"), { toggleIfActive: true });
  });
  $("btnCollapseDrawer").onclick = () => toggleDrawer(false);
  $("btnJumpExport").onclick = () => setStage("export");
  $("btnGuide").onclick = (ev) => { ev.stopPropagation(); togglePopover("popHelp", "btnGuide"); };
  $("btnMore").onclick = (ev) => { ev.stopPropagation(); togglePopover("popMore", "btnMore"); };
  $("btnStartTour").onclick = () => { closePopovers(); startTour(0); };
  $("btnResetChecklist").onclick = () => {
    closePopovers();
    S.checklist.dismissed = false;
    persistChecklistState();
    renderDrawer();
  };
  $("btnTheme").onclick = () => { closePopovers(); setDarkMode(!S.dark); };
  $("btnReloadPreview").onclick = () => { closePopovers(); reloadPreview(S.surface === "video" ? S.playheadT : null, S.surface === "slides" ? S.slideIdx : null); };
  $("btnXray").onclick = () => {
    closePopovers();
    S.xray = !S.xray;
    $("lblXray").textContent = S.xray ? "On" : "Off";
    $("lblXray").classList.toggle("on", S.xray);
    const b = bridge();
    if (b && b.setXray) b.setXray(S.xray);
    refreshTelemetry();
  };
  $("saveStatus").onclick = () => {
    if (S.saveState === "error" || hasFailedSaves()) retryFailedSaves();
  };

  $("btnPlay").onclick = () => {
    const b = bridge();
    if (b && b.togglePlay) b.togglePlay();
    refreshTelemetry();
  };
  $("btnPrevBeat").onclick = () => stepBeat(-1);
  $("btnNextBeat").onclick = () => stepBeat(1);
  $("selSpeed").onchange = (ev) => {
    S.rate = Number(ev.target.value) || 1;
    applyAudioStateToBridge();
    queueAudioMixSave();
  };
  $("btnCc").onclick = () => {
    S.captions = !S.captions;
    $("btnCc").classList.toggle("on", S.captions);
    $("btnCc").setAttribute("aria-pressed", S.captions ? "true" : "false");
    applyAudioStateToBridge();
  };
  $("btnMasterMute").onclick = () => {
    S.masterMuted = !S.masterMuted;
    $("btnMasterMute").classList.toggle("on", !S.masterMuted);
    $("btnMasterMute").setAttribute("aria-pressed", S.masterMuted ? "true" : "false");
    $("btnMasterMute").innerHTML = speakerSvg(S.masterMuted);
    applyAudioStateToBridge();
  };

  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("#popHelp, #popMore, #btnGuide, #btnMore")) closePopovers();
  });

  // Short Optional 4-Step Tour (only launched on demand from ? menu)
  const TOUR_STEPS = [
    {
      selector: ".rail",
      title: "Pick a stage on the left",
      body: "Work top-to-bottom from Story to Look, Artwork, Sound, Code, and Export. The editor drawer opens right beside the stage you choose.",
      onEnter() { setStage("story"); },
    },
    {
      selector: ".drawer",
      title: "Edit right beside your preview",
      body: "Story, Look, and Sound settings autosave as you edit. Code edits stay draft-protected until you click Apply.",
      onEnter() { setStage("curate"); },
    },
    {
      selector: "#frameShell",
      title: "Switch Video, Slides & screen ratios",
      body: "Use the top bar to switch between Video and Browser Slides, and check 16:9, 4:3, and 9:16 framing live.",
      onEnter() { setViewport("desktop"); },
    },
    {
      selector: "#timeline",
      title: "Scrub the timeline & move beats",
      body: "Drag the playhead across the waveform, click scenes to jump, or drag diamond beat markers to fine-tune timing.",
      onEnter() { if (S.project?.scenes?.[0]) seekTo(S.project.scenes[0].startSec + 4.5, 0); },
    },
  ];

  function positionTourUi() {
    const ring = $("tourRing");
    const card = $("tourCard");
    if (S.tourIdx < 0 || S.tourIdx >= TOUR_STEPS.length) {
      ring.classList.remove("visible");
      card.classList.remove("visible");
      return;
    }
    const step = TOUR_STEPS[S.tourIdx];
    const target = document.querySelector(step.selector);
    if (!target) return;
    const r = target.getBoundingClientRect();
    const pad = 4;
    ring.style.top = Math.max(4, r.top - pad) + "px";
    ring.style.left = Math.max(4, r.left - pad) + "px";
    ring.style.width = Math.min(window.innerWidth - 8, r.width + pad * 2) + "px";
    ring.style.height = Math.min(window.innerHeight - 8, r.height + pad * 2) + "px";
    ring.classList.add("visible");

    card.classList.add("visible");
    const cw = card.offsetWidth || 320;
    const ch = card.offsetHeight || 170;
    let left = Math.min(window.innerWidth - cw - 16, r.right + 16);
    let top = Math.max(58, Math.min(window.innerHeight - ch - 16, r.top + 20));
    if (step.selector === "#timeline") {
      left = Math.max(16, Math.min(window.innerWidth - cw - 16, r.left + (r.width - cw) / 2));
      top = Math.max(58, r.top - ch - 16);
    } else if (step.selector === "#frameShell") {
      left = Math.max(16, r.left + 16);
      top = Math.max(58, r.top + 16);
    }
    card.style.left = Math.round(left) + "px";
    card.style.top = Math.round(top) + "px";
  }

  function renderTourStep(idx) {
    if (idx < 0 || idx >= TOUR_STEPS.length) { closeTour(); return; }
    S.tourIdx = idx;
    const step = TOUR_STEPS[idx];
    if (typeof step.onEnter === "function") step.onEnter();
    $("tourStepPill").textContent = (idx + 1) + " / " + TOUR_STEPS.length;
    $("tourTitle").textContent = step.title;
    $("tourBody").textContent = step.body;
    $("tourPrev").disabled = idx === 0;
    $("tourNext").textContent = idx === TOUR_STEPS.length - 1 ? "Done" : "Next";
    requestAnimationFrame(positionTourUi);
  }

  function startTour(idx = 0) { renderTourStep(idx); }
  function closeTour() {
    S.tourIdx = -1;
    $("tourRing").classList.remove("visible");
    $("tourCard").classList.remove("visible");
  }

  $("tourSkip").onclick = () => closeTour();
  $("tourPrev").onclick = () => { if (S.tourIdx > 0) renderTourStep(S.tourIdx - 1); };
  $("tourNext").onclick = () => {
    if (S.tourIdx < TOUR_STEPS.length - 1) renderTourStep(S.tourIdx + 1);
    else closeTour();
  };
  window.addEventListener("resize", () => {
    drawWaveform();
    if (S.tourIdx >= 0) positionTourUi();
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "s") {
      if (S.stage === "code") {
        ev.preventDefault();
        applyActiveSceneCode();
        return;
      }
      if (S.stage === "heroes" && S.heroCodeOpen && $("btnApplyHero")) {
        ev.preventDefault();
        $("btnApplyHero").click();
        return;
      }
    }
    const tag = (ev.target && ev.target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (ev.key === "Escape") {
      closePopovers();
      if (S.tourIdx >= 0) closeTour();
      return;
    }
    if (S.tourIdx >= 0) {
      if (ev.key === "ArrowRight" || ev.key === "Enter") { ev.preventDefault(); $("tourNext").click(); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); $("tourPrev").click(); return; }
    }
    if (ev.key === "?") { ev.preventDefault(); togglePopover("popHelp", "btnGuide"); }
    else if (ev.key === "[") { ev.preventDefault(); toggleDrawer(); }
    else if (ev.code === "Space") { ev.preventDefault(); $("btnPlay").click(); }
    else if (ev.key === "1") setViewport("desktop");
    else if (ev.key === "2") setViewport("tablet");
    else if (ev.key === "3") setViewport("mobile");
    else if (ev.key === "x" || ev.key === "X") $("btnXray").click();
    else if (ev.key === "c" || ev.key === "C") $("btnCc").click();
    else if (ev.key === "m" || ev.key === "M") $("btnMasterMute").click();
    else if (ev.key === "ArrowLeft") { ev.preventDefault(); stepBeat(-1); }
    else if (ev.key === "ArrowRight") { ev.preventDefault(); stepBeat(1); }
  });

  // 60fps Playhead RAF loop (only polls bridge time cleanly — never redraws forms!)
  function rafLoop() {
    const b = bridge();
    if (b && typeof b.getState === "function" && S.surface === "video") {
      const st = b.getState();
      if (st && st.surface === "video") {
        const nextT = Number(st.t) || 0;
        if (Math.abs(nextT - S.playheadT) > 0.015 || Boolean(st.playing) !== S.playing) {
          S.playheadT = nextT;
          S.playing = Boolean(st.playing);
          tlClock.textContent = fmtTime(S.playheadT) + " / " + fmtTime(st.durationSec);
          syncPlayButtonIcon(S.playing);
          updatePlayheadVisual();
          if (typeof st.sceneIdx === "number" && st.sceneIdx !== S.playingSceneIdx) {
            S.playingSceneIdx = st.sceneIdx;
            syncActiveClipHighlight();
            updatePlaybackIndicator();
          }
        }
      }
    }
    requestAnimationFrame(rafLoop);
  }

  async function refreshProject() {
    const res = await fetch("/api/project");
    const data = await res.json();
    if (data.ok) {
      S.project = data.project;
      if (data.catalog) S.catalog = data.catalog;
      $("projTitle").textContent = S.project.title;
      S.slidesList = computeExpectedSlidesList();
      updateRailDots();
      renderTimeline();
      renderDrawer();
    }
  }

  window.__impulseStudio = {
    setViewport,
    setSurface,
    setDarkMode,
    setStage,
    toggleDrawer,
    seekTo,
    triggerExport,
    triggerResynthesize,
    refreshProject,
    startTour,
    closeTour,
    goToTourStep: renderTourStep,
    toggleXray: () => $("btnXray").click(),
    setSelectedExportFormat: (fmt) => { S.selectedExportFmt = fmt; if (S.stage === "export") renderDrawer(); },
    setHeroCodeOpen: (open) => { S.heroCodeOpen = Boolean(open); updateWorkbenchClass(); if (S.stage === "heroes") renderDrawer(); },
    dismissChecklist: () => { S.checklist.dismissed = true; persistChecklistState(); renderDrawer(); },
    getDrafts: () => ({
      scenes: Object.keys(S.drafts.scenes),
      curate: S.drafts.curate,
      code: Object.keys(S.drafts.code),
      heroCode: Object.keys(S.drafts.heroCode),
    }),
    getState: () => ({
      surface: S.surface,
      viewport: S.viewport,
      stage: S.stage,
      drawerCollapsed: S.drawerCollapsed,
      dark: S.dark,
      xray: S.xray,
      captions: S.captions,
      masterMuted: S.masterMuted,
      sfx: S.sfxOn,
      bgm: S.bgmOn,
      voiceOn: S.voiceOn,
      saveState: S.saveState,
      tourIdx: S.tourIdx,
      title: S.project?.title || "",
      sceneCount: S.project?.scenes?.length || 0,
      heroCount: S.project?.heroAssets?.length || 0,
      slideCount: S.slidesList.length,
      headTail: S.project?.headTail || null,
      preview: bridge() ? bridge().getState() : null,
    }),
  };

  async function init() {
    loadChecklistState();
    const res = await fetch("/api/project");
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Failed to load project");
    S.project = data.project;
    S.catalog = data.catalog;
    $("projTitle").textContent = S.project.title;

    const am = S.project?.audioMix || {};
    S.voiceOn = !am.voiceMuted;
    S.voicePct = Math.max(0, Math.min(100, Math.round((Number.isFinite(Number(am.voiceVolume)) ? Number(am.voiceVolume) : 1) * 100)));
    S.rate = Number.isFinite(Number(am.rate)) ? Number(am.rate) : 1.0;
    $("selSpeed").value = String(S.rate);
    S.bgmOn = S.project?.musicMode !== "off" && am.bgmEnabled !== false;
    S.bgmPct = Math.max(0, Math.min(100, Math.round((Number.isFinite(Number(am.bgmVolume)) ? Number(am.bgmVolume) : 1) * 100)));
    S.sfxOn = am.sfxEnabled !== false;
    S.sfxPct = Math.max(0, Math.min(100, Math.round((Number.isFinite(Number(am.sfxVolume)) ? Number(am.sfxVolume) : 1) * 100)));
    S.slidesList = computeExpectedSlidesList();

    updateWorkbenchClass();
    updateRailDots();
    renderTimeline();
    renderDrawer();
    reloadPreview();
    setInterval(refreshTelemetry, 350);
    requestAnimationFrame(rafLoop);
  }

  init().catch((err) => {
    drawerBody.innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
  });
})();
</script>
</body>
</html>`;
}
