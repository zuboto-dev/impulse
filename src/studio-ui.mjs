/**
 * impulse/src/studio-ui.mjs — Zero-Dependency Impulse Studio Web UI (Apache-2.0)
 *
 * Tactile Swiss editorial studio workbench for end-to-end Impulse workflow inspection,
 * Head/Tail curation (independent Video vs. Slides presets), Shared Hero SVG Rig
 * inspection, beat scrubbing, live DOM X-Ray, scene code hot-reload, and 1-click export.
 *
 * 100% self-contained HTML/CSS/JS, zero external CDN/font requests, full light & dark mode parity.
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
    --surface-2: #f1efe9;
    --mat: #ebe8e1;
    --ink: #141413;
    --ink-2: #3b3a36;
    --mute: #6b6860;
    --rule: #e3e0d8;
    --rule-strong: #cdc8bd;
    --accent: #0f766e;
    --accent-soft: rgba(15, 118, 110, 0.1);
    --accent-ink: #ffffff;
    --warn: #b45309;
    --danger: #b91c1c;
    --ok: #0f766e;
    --shadow-stage: 0 12px 36px rgba(20, 20, 19, 0.1), 0 1px 3px rgba(20, 20, 19, 0.08);
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  }
  html.dark {
    --bg: #0c0f14;
    --surface: #131822;
    --surface-2: #19202d;
    --mat: #090b0f;
    --ink: #f1f5f9;
    --ink-2: #cbd5e1;
    --mute: #8a97ab;
    --rule: #212a38;
    --rule-strong: #324055;
    --accent: #2dd4bf;
    --accent-soft: rgba(45, 212, 191, 0.14);
    --accent-ink: #081214;
    --warn: #f59e0b;
    --danger: #f87171;
    --ok: #2dd4bf;
    --shadow-stage: 0 18px 48px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(255, 255, 255, 0.05);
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
  input[type="range"] {
    width: 100%;
    accent-color: var(--accent);
    cursor: pointer;
  }
  button {
    cursor: pointer;
    border: 1px solid transparent;
    background: transparent;
    border-radius: 4px;
    transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out), color 140ms var(--ease-out), transform 110ms var(--ease-out);
  }
  button:active:not(:disabled) { transform: scale(0.97); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  button:focus-visible, select:focus-visible, input:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  .app {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 48px minmax(0, 1fr);
    height: 100vh;
    width: 100vw;
  }

  /* Top bar */
  .topbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 0 14px;
    background: var(--surface);
    border-bottom: 1px solid var(--rule);
    z-index: 20;
  }
  .tb-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: -0.015em;
    flex-shrink: 0;
  }
  .brand-mark {
    width: 20px;
    height: 20px;
    border-radius: 4px;
    background: var(--ink);
    color: var(--surface);
    display: grid;
    place-items: center;
  }
  .tb-sep {
    width: 1px;
    height: 18px;
    background: var(--rule);
    flex-shrink: 0;
  }
  .proj-title {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ink);
  }
  .proj-meta {
    font-size: 11px;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .tb-center {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .seg {
    display: inline-flex;
    padding: 2px;
    background: var(--surface-2);
    border: 1px solid var(--rule);
    border-radius: 5px;
    gap: 2px;
  }
  .seg button {
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 500;
    color: var(--mute);
    border-radius: 3px;
  }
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
    gap: 6px;
  }
  .tool-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 9px;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink-2);
    border: 1px solid var(--rule);
    background: var(--surface);
  }
  .tool-btn:hover { background: var(--surface-2); }
  .tool-btn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .primary-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    font-size: 12px;
    font-weight: 600;
    background: var(--accent);
    color: var(--accent-ink);
    border-color: var(--accent);
  }
  .primary-btn:hover { filter: brightness(1.06); }

  /* Main 3-pane workbench */
  .workbench {
    display: grid;
    grid-template-columns: 212px minmax(0, 1fr) 364px;
    min-height: 0;
    height: 100%;
  }

  /* Left workflow stage rail */
  .rail {
    background: var(--surface);
    border-right: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 10px 8px;
    gap: 4px;
    overflow-y: auto;
  }
  .rail-head {
    padding: 4px 8px 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--mute);
    letter-spacing: 0.02em;
  }
  .stage-btn {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    text-align: left;
    padding: 8px 9px;
    border-radius: 5px;
    color: var(--ink-2);
  }
  .stage-btn:hover { background: var(--surface-2); }
  .stage-btn.active {
    background: var(--accent-soft);
    color: var(--ink);
    border-color: rgba(15, 118, 110, 0.25);
  }
  html.dark .stage-btn.active {
    border-color: rgba(45, 212, 191, 0.35);
  }
  .stage-num {
    width: 22px;
    height: 22px;
    border-radius: 4px;
    border: 1px solid var(--rule-strong);
    display: grid;
    place-items: center;
    font-size: 10.5px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--mute);
    flex-shrink: 0;
  }
  .stage-btn.active .stage-num {
    background: var(--accent);
    color: var(--accent-ink);
    border-color: var(--accent);
  }
  .stage-copy {
    min-width: 0;
    flex: 1;
  }
  .stage-name {
    font-weight: 600;
    font-size: 12.5px;
    line-height: 1.25;
  }
  .stage-sub {
    font-size: 11px;
    color: var(--mute);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rail-foot {
    margin-top: auto;
    padding: 10px 8px 4px;
    border-top: 1px solid var(--rule);
    font-size: 11px;
    color: var(--mute);
    display: grid;
    gap: 4px;
  }
  .kbd-row {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }
  kbd {
    font-family: var(--mono);
    font-size: 10px;
    padding: 1px 4px;
    border: 1px solid var(--rule-strong);
    border-radius: 3px;
    background: var(--surface-2);
    color: var(--ink-2);
  }

  /* Center stage + scrubber */
  .stage-col {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) 92px;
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
    padding: 20px 24px;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }
  .stage-frame-shell {
    position: relative;
    flex-shrink: 1;
    background: var(--surface);
    border: 1px solid var(--rule-strong);
    border-radius: 4px;
    box-shadow: var(--shadow-stage);
    overflow: hidden;
    transition: width 180ms var(--ease-out), height 180ms var(--ease-out);
  }
  .stage-frame-shell.vp-desktop {
    width: min(calc(100cqw - 48px), calc((100cqh - 48px) * 16 / 9));
    height: min(calc(100cqh - 48px), calc((100cqw - 48px) * 9 / 16));
  }
  .stage-frame-shell.vp-tablet {
    width: min(calc(100cqw - 48px), calc((100cqh - 48px) * 4 / 3));
    height: min(calc(100cqh - 48px), calc((100cqw - 48px) * 3 / 4));
  }
  .stage-frame-shell.vp-mobile {
    height: min(calc(100cqh - 40px), calc((100cqw - 48px) * 16 / 9));
    width: min(calc(100cqw - 48px), calc((100cqh - 40px) * 9 / 16));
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
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 14;
    background: rgba(15, 23, 42, 0.92);
    color: #f8fafc;
    border: 1px solid rgba(45, 212, 191, 0.55);
    border-radius: 4px;
    padding: 4px 10px;
    font-family: var(--mono);
    font-size: 11px;
    display: none;
    gap: 10px;
    align-items: center;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
  }
  .xray-hud.visible { display: inline-flex; }
  .xray-hud b { color: #2dd4bf; font-weight: 600; }

  /* Filmstrip & Beat Scrubber */
  .timeline {
    background: var(--surface);
    border-top: 1px solid var(--rule);
    padding: 8px 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
    overflow: hidden;
  }
  .tl-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
  }
  .tl-controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .tl-clock {
    font-family: var(--mono);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--ink-2);
    min-width: 84px;
  }
  .tl-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink);
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tl-track {
    display: flex;
    gap: 4px;
    height: 36px;
    align-items: stretch;
    min-width: 0;
    overflow: hidden;
  }
  .tl-seg {
    position: relative;
    min-width: 0;
    background: var(--surface-2);
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 3px 7px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: left;
    overflow: hidden;
  }
  .tl-seg:hover { border-color: var(--rule-strong); }
  .tl-seg.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .tl-seg-top {
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--ink-2);
    gap: 4px;
  }
  .tl-seg-name {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tl-beats {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .beat-dot {
    font-family: var(--mono);
    font-size: 9.5px;
    padding: 1px 4px;
    border-radius: 2px;
    background: var(--surface);
    border: 1px solid var(--rule-strong);
    color: var(--mute);
  }
  .beat-dot:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  /* Right Contextual Inspector */
  .inspector {
    background: var(--surface);
    border-left: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .insp-head {
    padding: 11px 14px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .insp-title {
    font-weight: 700;
    font-size: 13px;
  }
  .insp-sub {
    font-size: 11px;
    color: var(--mute);
  }
  .insp-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .field label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink-2);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .field label span.hint {
    font-weight: 400;
    color: var(--mute);
    font-size: 11px;
  }
  .field input[type="text"],
  .field input[type="number"],
  .field select,
  .field textarea {
    width: 100%;
    padding: 7px 9px;
    border: 1px solid var(--rule-strong);
    border-radius: 4px;
    background: var(--bg);
    color: var(--ink);
    font-size: 12.5px;
  }
  .field textarea {
    resize: vertical;
    min-height: 76px;
    line-height: 1.45;
  }
  .field textarea.code {
    font-family: var(--mono);
    font-size: 11px;
    min-height: 240px;
    line-height: 1.42;
    tab-size: 2;
  }
  .group-box {
    border: 1px solid var(--rule);
    border-radius: 5px;
    padding: 11px;
    background: var(--bg);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .group-title {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--ink);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .badge {
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 3px;
    background: var(--surface-2);
    border: 1px solid var(--rule);
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .badge.accent {
    background: var(--accent-soft);
    border-color: rgba(15, 118, 110, 0.3);
    color: var(--accent);
  }
  .theme-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .theme-swatch {
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 6px;
    background: var(--surface);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .theme-swatch:hover { border-color: var(--rule-strong); }
  .theme-swatch.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
  }
  .swatch-bar {
    height: 14px;
    border-radius: 2px;
    border: 1px solid rgba(128, 128, 128, 0.25);
    display: flex;
    overflow: hidden;
  }
  .swatch-name {
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--ink);
  }
  .hero-card {
    border: 1px solid var(--rule);
    border-radius: 5px;
    overflow: hidden;
    background: var(--bg);
  }
  .hero-card img {
    display: block;
    width: 100%;
    height: auto;
    border-bottom: 1px solid var(--rule);
  }
  .hero-card-body {
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .layer-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .layer-chip {
    font-family: var(--mono);
    font-size: 10px;
    padding: 2px 5px;
    border-radius: 3px;
    background: var(--surface);
    border: 1px solid var(--rule);
    color: var(--ink-2);
  }
  .export-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .export-card {
    border: 1px solid var(--rule);
    border-radius: 5px;
    padding: 10px;
    background: var(--surface);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .export-card:hover {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .export-card strong { font-size: 12.5px; color: var(--ink); }
  .export-card span { font-size: 11px; color: var(--mute); }
  .file-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 9px;
    border: 1px solid var(--rule);
    border-radius: 4px;
    background: var(--surface);
    font-size: 11.5px;
  }
  .file-row a {
    color: var(--accent);
    text-decoration: none;
    font-weight: 600;
  }
  .file-row a:hover { text-decoration: underline; }
  .err-banner {
    padding: 8px 10px;
    border: 1px solid var(--danger);
    border-radius: 4px;
    background: rgba(185, 28, 28, 0.08);
    color: var(--danger);
    font-size: 11.5px;
    font-family: var(--mono);
    white-space: pre-wrap;
  }
  .row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .scene-picker {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .scene-pill {
    padding: 4px 8px;
    border: 1px solid var(--rule);
    border-radius: 4px;
    font-size: 11.5px;
    font-weight: 600;
    background: var(--bg);
    color: var(--mute);
  }
  .scene-pill.active {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }

  /* Toast */
  .toast {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 99;
    padding: 9px 13px;
    border-radius: 5px;
    background: var(--ink);
    color: var(--surface);
    font-size: 12px;
    font-weight: 500;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    opacity: 0;
    transform: translateY(8px);
    pointer-events: none;
    transition: opacity 180ms var(--ease-out), transform 180ms var(--ease-out);
  }
  .toast.show {
    opacity: 1;
    transform: translateY(0);
  }

  /* Interactive Onboarding Tour */
  .tour-ring {
    position: fixed;
    z-index: 90;
    pointer-events: none;
    border: 2px solid var(--accent);
    border-radius: 6px;
    box-shadow: 0 0 0 4px var(--accent-soft), 0 0 0 9999px rgba(15, 23, 42, 0.34);
    transition: top 220ms var(--ease-out), left 220ms var(--ease-out), width 220ms var(--ease-out), height 220ms var(--ease-out), opacity 160ms var(--ease-out);
    opacity: 0;
  }
  html.dark .tour-ring {
    box-shadow: 0 0 0 4px var(--accent-soft), 0 0 0 9999px rgba(0, 0, 0, 0.52);
  }
  .tour-ring.visible { opacity: 1; }
  .tour-card {
    position: fixed;
    z-index: 95;
    width: 348px;
    max-width: calc(100vw - 24px);
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--rule-strong);
    border-radius: 6px;
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.24);
    padding: 14px 16px;
    display: none;
    flex-direction: column;
    gap: 10px;
    transition: top 200ms var(--ease-out), left 200ms var(--ease-out);
  }
  .tour-card.visible { display: flex; }
  .tour-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .tour-step-pill {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 3px;
    background: var(--accent-soft);
    color: var(--accent);
  }
  .tour-title {
    font-size: 13.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--ink);
  }
  .tour-body {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .tour-body strong { color: var(--ink); }
  .tour-tip {
    font-size: 11.5px;
    color: var(--mute);
    background: var(--surface-2);
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 6px 8px;
  }
  .tour-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 4px;
    border-top: 1px solid var(--rule);
  }
  .tour-dots {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .tour-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--rule-strong);
  }
  .tour-dot.active {
    width: 16px;
    border-radius: 3px;
    background: var(--accent);
  }
  .tour-actions {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  @media (max-width: 1100px) {
    .workbench { grid-template-columns: 176px minmax(0, 1fr) 310px; }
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
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8">
            <polygon points="4,2.5 13,8 4,13.5" fill="currentColor" stroke="none"/>
          </svg>
        </span>
        <span>Impulse Studio</span>
      </div>
      <span class="tb-sep"></span>
      <span class="proj-title" id="projTitle">${escHtml(title)}</span>
      <span class="proj-meta" id="projMeta">v${escHtml(version)}</span>
    </div>

    <div class="tb-center">
      <div class="seg" role="group" aria-label="Preview surface">
        <button type="button" id="surfVideo" class="active" data-surface="video">Video</button>
        <button type="button" id="surfSlides" data-surface="slides">Slides</button>
      </div>
      <div class="seg" role="group" aria-label="Viewport aspect ratio">
        <button type="button" id="vpDesktop" class="active" data-vp="desktop">16:9</button>
        <button type="button" id="vpTablet" data-vp="tablet">4:3</button>
        <button type="button" id="vpMobile" data-vp="mobile">9:16</button>
      </div>
    </div>

    <div class="tb-right">
      <button type="button" class="tool-btn" id="btnGuide" title="Interactive Studio Walkthrough (?)">Guide</button>
      <button type="button" class="tool-btn" id="btnXray" aria-pressed="false" title="Toggle Live DOM X-Ray (X)">X-Ray</button>
      <button type="button" class="tool-btn active" id="btnVoice" aria-pressed="true" title="Mute / Unmute Narration Voice (V)">Voice</button>
      <button type="button" class="tool-btn active" id="btnBgm" aria-pressed="true" title="Toggle Background Music Pad (B)">BGM</button>
      <button type="button" class="tool-btn active" id="btnSfx" aria-pressed="true" title="Toggle Procedural Sound Effects (M)">SFX</button>
      <button type="button" class="tool-btn active" id="btnCc" aria-pressed="true" title="Toggle Captions (C)">CC</button>
      <button type="button" class="tool-btn" id="btnTheme" aria-pressed="false" title="Toggle Light / Dark Studio UI">Dark</button>
      <button type="button" class="primary-btn" id="btnJumpExport">Export</button>
    </div>
  </header>

  <main class="workbench">
    <nav class="rail" aria-label="Workflow stages">
      <div class="rail-head">Workflow Stages</div>
      <button type="button" class="stage-btn active" data-stage="curate">
        <span class="stage-num">01</span>
        <span class="stage-copy"><div class="stage-name">Head/Tail &amp; World</div><div class="stage-sub" id="railCurateSub">Video vs Slides</div></span>
      </button>
      <button type="button" class="stage-btn" data-stage="story">
        <span class="stage-num">02</span>
        <span class="stage-copy"><div class="stage-name">Story &amp; Script</div><div class="stage-sub" id="railStorySub">Narration &amp; facts</div></span>
      </button>
      <button type="button" class="stage-btn" data-stage="heroes">
        <span class="stage-num">03</span>
        <span class="stage-copy"><div class="stage-name">Shared Hero Rigs</div><div class="stage-sub" id="railHeroSub">Master SVG plates</div></span>
      </button>
      <button type="button" class="stage-btn" data-stage="beats">
        <span class="stage-num">04</span>
        <span class="stage-copy"><div class="stage-name">Sound &amp; Beats</div><div class="stage-sub" id="railAudioSub">TTS · BGM · SFX · Cues</div></span>
      </button>
      <button type="button" class="stage-btn" data-stage="code">
        <span class="stage-num">05</span>
        <span class="stage-copy"><div class="stage-name">Scene Code</div><div class="stage-sub" id="railCodeSub">Live hot-reload</div></span>
      </button>
      <button type="button" class="stage-btn" data-stage="export">
        <span class="stage-num">06</span>
        <span class="stage-copy"><div class="stage-name">Export &amp; Deliver</div><div class="stage-sub" id="railExportSub">MP4 · Slides · PPTX</div></span>
      </button>

      <div class="rail-foot">
        <div class="kbd-row"><span>Play / Pause</span><kbd>Space</kbd></div>
        <div class="kbd-row"><span>16:9 · 4:3 · 9:16</span><kbd>1 2 3</kbd></div>
        <div class="kbd-row"><span>DOM X-Ray</span><kbd>X</kbd></div>
        <div class="kbd-row"><span>Step Beats</span><kbd>&larr; &rarr;</kbd></div>
        <div class="kbd-row"><span>Studio Guide</span><kbd>?</kbd></div>
      </div>
    </nav>

    <section class="stage-col" aria-label="Live preview stage">
      <div class="stage-viewport">
        <div class="xray-hud" id="xrayHud"></div>
        <div class="stage-frame-shell vp-desktop" id="frameShell">
          <iframe id="previewFrame" title="Impulse Live Preview"></iframe>
        </div>
      </div>

      <footer class="timeline">
        <div class="tl-bar">
          <div class="tl-controls">
            <button type="button" class="tool-btn" id="btnPlay">Play</button>
            <button type="button" class="tool-btn" id="btnPrevBeat" title="Previous beat (&larr;)">&larr; Beat</button>
            <button type="button" class="tool-btn" id="btnNextBeat" title="Next beat (&rarr;)">Beat &rarr;</button>
            <span class="tl-clock" id="tlClock">0:00 / 0:00</span>
          </div>
          <div class="tl-label" id="tlSceneLabel">Loading project...</div>
        </div>
        <div class="tl-track" id="tlTrack"></div>
      </footer>
    </section>

    <aside class="inspector" aria-label="Stage editor">
      <div class="insp-head">
        <div>
          <div class="insp-title" id="inspTitle">Head/Tail &amp; World</div>
          <div class="insp-sub" id="inspSub">Independent Video vs Slides presets</div>
        </div>
        <button type="button" class="tool-btn" id="btnReloadPreview" title="Reload live stage">Reload</button>
      </div>
      <div class="insp-body" id="inspBody"></div>
    </aside>
  </main>
</div>
<div class="tour-ring" id="tourRing" aria-hidden="true"></div>
<div class="tour-card" id="tourCard" role="dialog" aria-modal="false" aria-labelledby="tourTitle">
  <div class="tour-top">
    <span class="tour-step-pill" id="tourStepPill">Step 1 / 7</span>
    <button type="button" class="tool-btn" id="tourSkip" style="padding:2px 7px;font-size:11px;">Skip (Esc)</button>
  </div>
  <div class="tour-title" id="tourTitle"></div>
  <p class="tour-body" id="tourBody"></p>
  <div class="tour-tip" id="tourTip"></div>
  <div class="tour-foot">
    <div class="tour-dots" id="tourDots"></div>
    <div class="tour-actions">
      <button type="button" class="tool-btn" id="tourPrev">Back</button>
      <button type="button" class="primary-btn" id="tourNext">Next</button>
    </div>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script>
(function () {
  const STUDIO_TOKEN = ${safeTokenJson};
  const S = {
    project: null,
    catalog: null,
    surface: "video",
    viewport: "desktop",
    stage: "curate",
    activeSceneIdx: 0,
    activeHeroIdx: 0,
    xray: false,
    captions: true,
    voiceOn: true,
    voiceVolume: 1.0,
    rate: 1.0,
    bgmOn: true,
    bgmVolume: 1.0,
    sfx: true,
    sfxVolume: 1.0,
    dark: false,
    previewSeq: 0,
    exportJob: null,
    audioJob: null,
    audioPollTimer: null,
    pollTimer: null,
    telemetryTimer: null,
    tourIdx: -1,
    tourPreXray: false,
  };

  const $ = (id) => document.getElementById(id);
  const frameEl = $("previewFrame");
  const frameShell = $("frameShell");
  const xrayHud = $("xrayHud");
  const inspTitle = $("inspTitle");
  const inspSub = $("inspSub");
  const inspBody = $("inspBody");
  const tlTrack = $("tlTrack");
  const tlClock = $("tlClock");
  const tlSceneLabel = $("tlSceneLabel");
  const toastEl = $("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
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

  function bridge() {
    try { return frameEl.contentWindow && frameEl.contentWindow.__impulseStudioBridge; } catch (_) { return null; }
  }

  function reloadPreview(seekAfterSec = null) {
    S.previewSeq += 1;
    const url = "/preview/" + S.surface + "?viewport=" + S.viewport + "&dark=" + (S.dark ? "1" : "0") + "&v=" + S.previewSeq;
    frameEl.onload = () => {
      const b = bridge();
      if (!b) return;
      if (typeof b.setViewport === "function") b.setViewport(S.viewport);
      if (S.surface === "video") {
        if (typeof b.setXray === "function") b.setXray(S.xray);
        if (typeof b.setCaptions === "function") b.setCaptions(S.captions);
        if (typeof b.setVoiceMuted === "function") b.setVoiceMuted(!S.voiceOn);
        if (typeof b.setVoiceVolume === "function") b.setVoiceVolume(S.voiceVolume);
        if (typeof b.setRate === "function") b.setRate(S.rate);
        if (typeof b.setBgm === "function") b.setBgm(S.bgmOn);
        if (typeof b.setBgmVolume === "function") b.setBgmVolume(S.bgmVolume);
        if (typeof b.setSfx === "function") b.setSfx(S.sfx);
        if (typeof b.setSfxVolume === "function") b.setSfxVolume(S.sfxVolume);
      }
      if (seekAfterSec !== null && typeof b.seek === "function") {
        b.seek(seekAfterSec);
      }
      refreshTelemetry();
    };
    frameEl.src = url;
  }

  function setViewport(vp) {
    S.viewport = vp;
    frameShell.className = "stage-frame-shell vp-" + vp;
    document.querySelectorAll("[data-vp]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-vp") === vp);
    });
    const b = bridge();
    if (b && typeof b.setViewport === "function") b.setViewport(vp);
    refreshTelemetry();
  }

  function setSurface(surface) {
    if (S.surface === surface) return;
    S.surface = surface;
    document.querySelectorAll("[data-surface]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-surface") === surface);
    });
    reloadPreview();
  }

  function setDarkMode(dark) {
    S.dark = Boolean(dark);
    document.documentElement.classList.toggle("dark", S.dark);
    $("btnTheme").textContent = S.dark ? "Light" : "Dark";
    $("btnTheme").setAttribute("aria-pressed", S.dark ? "true" : "false");
    reloadPreview();
  }

  function setStage(stageId) {
    S.stage = stageId;
    document.querySelectorAll("[data-stage]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-stage") === stageId);
    });
    renderInspector();
  }

  function seekTo(sec, sceneIdx = null) {
    if (sceneIdx !== null && sceneIdx >= 0 && S.project && sceneIdx < S.project.scenes.length) {
      S.activeSceneIdx = sceneIdx;
    }
    const b = bridge();
    if (b && typeof b.seek === "function") b.seek(sec);
    renderTimeline();
    if (S.stage === "story" || S.stage === "beats" || S.stage === "code") renderInspector();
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
    const beats = allBeatTimes();
    if (!beats.length) return;
    const b = bridge();
    const curT = b && b.getState ? (b.getState().t || 0) : 0;
    let curIdx = 0;
    for (let i = 0; i < beats.length; i++) {
      if (beats[i].t <= curT + 0.15) curIdx = i;
    }
    const nextIdx = Math.max(0, Math.min(beats.length - 1, curIdx + delta));
    seekTo(beats[nextIdx].t, beats[nextIdx].sceneIdx);
  }

  function refreshTelemetry() {
    const b = bridge();
    const st = b && typeof b.getState === "function" ? b.getState() : null;
    if (!S.project) return;
    if (st && st.surface === "video") {
      tlClock.textContent = fmtTime(st.t) + " / " + fmtTime(st.durationSec);
      $("btnPlay").textContent = st.playing ? "Pause" : "Play";
      const sc = S.project.scenes[st.sceneIdx];
      if (sc) {
        tlSceneLabel.textContent = sc.shortLabel + " · " + sc.layout;
        if (st.sceneIdx !== S.activeSceneIdx) {
          S.activeSceneIdx = st.sceneIdx;
          document.querySelectorAll(".tl-seg").forEach((el, idx) => el.classList.toggle("active", idx === S.activeSceneIdx));
        }
      }
      if (S.xray) {
        xrayHud.classList.add("visible");
        xrayHud.innerHTML =
          "<span><b>X-RAY</b> " + esc(st.viewport) + "</span>" +
          "<span>SVG <b>" + st.svgNodes + "</b></span>" +
          "<span>HERO <b>" + esc((st.heroMounts || []).join(", ") || "none") + "</b></span>" +
          "<span>HEAD/TAIL <b>" + esc(st.openingPreset) + " / " + esc(st.endingArchetype) + "</b></span>";
      } else {
        xrayHud.classList.remove("visible");
      }
    } else if (st && st.surface === "slides") {
      tlClock.textContent = "Slide " + (st.slideIdx + 1) + " / " + st.slideCount;
      $("btnPlay").textContent = st.playing ? "Pause" : "Play";
      tlSceneLabel.textContent = "Slides · Head=" + st.slidesHead + " · Tail=" + st.slidesTail;
      if (S.xray) {
        xrayHud.classList.add("visible");
        xrayHud.innerHTML =
          "<span><b>SLIDES</b> " + esc(st.viewport) + "</span>" +
          "<span>SVG <b>" + st.svgNodes + "</b></span>" +
          "<span>HEAD/TAIL <b>" + esc(st.slidesHead) + " / " + esc(st.slidesTail) + "</b></span>";
      } else {
        xrayHud.classList.remove("visible");
      }
    }
  }

  function renderHeaderAndRail() {
    const p = S.project;
    if (!p) return;
    $("projTitle").textContent = p.title;
    $("projMeta").textContent =
      p.scenes.length + " scenes · " + p.durationSec.toFixed(1) + "s · " + p.heroAssets.length + " hero rig" + (p.heroAssets.length === 1 ? "" : "s");
    $("railCurateSub").textContent = p.themeName;
    $("railStorySub").textContent = p.scenes.length + " scenes · " + p.pace + " pace";
    $("railHeroSub").textContent = p.heroAssets.length ? (p.heroAssets.length + " master plate(s)") : "No shared rigs";
    $("railAudioSub").textContent = (S.bgmOn ? "BGM" : "No BGM") + " · " + (S.sfx ? "SFX" : "Mute") + " · " + fmtTime(p.durationSec);
    $("railCodeSub").textContent = "s1–s" + p.scenes.length + " editable";
    $("railExportSub").textContent = p.exports.length ? (p.exports.length + " file(s) ready") : "MP4 · Slides · PPTX";
  }

  function renderTimeline() {
    const p = S.project;
    if (!p) return;
    tlTrack.innerHTML = "";
    const total = Math.max(1, p.durationSec);
    p.scenes.forEach((sc, idx) => {
      const seg = document.createElement("div");
      seg.className = "tl-seg" + (idx === S.activeSceneIdx ? " active" : "");
      seg.style.flex = String(Math.max(0.8, (sc.durationSec / total) * 10));
      seg.onclick = () => seekTo(sc.startSec + 0.15, idx);

      const top = document.createElement("div");
      top.className = "tl-seg-top";
      top.innerHTML = '<span class="tl-seg-name">' + esc(sc.id.toUpperCase() + " · " + sc.shortLabel) + "</span><span>" + Math.round(sc.durationSec) + "s</span>";
      seg.appendChild(top);

      const beats = document.createElement("div");
      beats.className = "tl-beats";
      (sc.beatStarts || []).forEach((bs, bi) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "beat-dot";
        dot.textContent = "b" + (bi + 1);
        dot.title = "Seek to " + sc.id + " beat " + (bi + 1) + " (" + bs.toFixed(1) + "s)";
        dot.onclick = (ev) => {
          ev.stopPropagation();
          seekTo(sc.startSec + bs + 0.08, idx);
        };
        beats.appendChild(dot);
      });
      seg.appendChild(beats);
      tlTrack.appendChild(seg);
    });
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

  function renderInspector() {
    const p = S.project;
    const c = S.catalog;
    if (!p || !c) return;

    if (S.stage === "curate") {
      inspTitle.textContent = "Head/Tail & Visual World";
      inspSub.textContent = "Independent presets for Video vs. Browser Slides";
      inspBody.innerHTML = "";

      const videoBox = document.createElement("div");
      videoBox.className = "group-box";
      videoBox.innerHTML =
        '<div class="group-title"><span>Video Opening &amp; Ending</span><span class="badge accent">MP4 / Player</span></div>' +
        '<div class="field"><label>Opening Hook (Head)</label><select id="selVideoHead">' +
        c.openingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (p.headTail.video.head === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>Ending Archetype (Tail)</label><select id="selVideoTail">' +
        c.videoEndingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (p.headTail.video.tail === x.id ? " selected" : "") + ">" + esc(x.name) + " (" + esc(x.cadence) + ")</option>").join("") +
        "</select></div>";
      inspBody.appendChild(videoBox);

      const slidesBox = document.createElement("div");
      slidesBox.className = "group-box";
      slidesBox.innerHTML =
        '<div class="group-title"><span>Browser Slides Opening &amp; Ending</span><span class="badge">Slides / Deck</span></div>' +
        '<div class="field"><label>Slides Opener (Head)</label><select id="selSlidesHead">' +
        c.openingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (p.headTail.slides.head === x.id ? " selected" : "") + ">" + esc(x.name) + (x.slidesIncludeCover ? " · Cover" : " · Direct") + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>Slides Closer (Tail)</label><select id="selSlidesTail">' +
        c.slidesEndingPresets.map((x) => '<option value="' + esc(x.id) + '"' + (p.headTail.slides.tail === x.id ? " selected" : "") + ">" + esc(x.name) + (x.appendClosingSlide ? " · +End Slide" : "") + "</option>").join("") +
        "</select></div>";
      inspBody.appendChild(slidesBox);

      const worldField = document.createElement("div");
      worldField.className = "field";
      worldField.innerHTML = '<label>Visual World Theme <span class="hint">' + esc(p.themeName) + '</span></label><div class="theme-grid" id="themeGrid"></div>';
      inspBody.appendChild(worldField);
      const grid = worldField.querySelector("#themeGrid");
      c.themes.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "theme-swatch" + (t.id === p.themeId ? " active" : "");
        b.setAttribute("data-theme-id", t.id);
        b.innerHTML =
          '<div class="swatch-bar"><span style="flex:2;background:' + esc(t.backdrop) + '"></span><span style="flex:1;background:' + esc(t.accentPrimary) + '"></span><span style="flex:1;background:' + esc(t.accentSecondary) + '"></span></div>' +
          '<span class="swatch-name">' + esc(t.name) + "</span>";
        b.onclick = () => saveCurate({ themeId: t.id });
        grid.appendChild(b);
      });

      const optsRow = document.createElement("div");
      optsRow.className = "row-2";
      optsRow.innerHTML =
        '<div class="field"><label>Vibe</label><select id="selVibe">' +
        c.vibes.map((v) => '<option value="' + esc(v.id) + '"' + (p.vibe === v.id ? " selected" : "") + ">" + esc(v.name) + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>Background Music</label><select id="selMusic">' +
        '<option value="subtle"' + (p.musicMode !== "off" ? " selected" : "") + ">Subtle Pad</option>" +
        '<option value="off"' + (p.musicMode === "off" ? " selected" : "") + ">Off</option>" +
        "</select></div>";
      inspBody.appendChild(optsRow);

      const lockField = document.createElement("div");
      lockField.className = "field";
      lockField.innerHTML =
        '<label>Header Lock &amp; Closing Payoff</label>' +
        '<input type="text" id="inpHeaderLock" value="' + esc(p.headerLock) + '" placeholder="e.g. PLATE 01 · TITLE" />' +
        '<input type="text" id="inpClosingPayoff" value="' + esc(p.closingPayoff) + '" placeholder="Closing payoff thesis line" />';
      inspBody.appendChild(lockField);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "primary-btn";
      saveBtn.id = "btnSaveCurate";
      saveBtn.textContent = "Apply & Reload Live Preview";
      saveBtn.onclick = () => saveCurate({
        vibe: $("selVibe").value,
        musicMode: $("selMusic").value,
        headerLock: $("inpHeaderLock").value,
        closingPayoff: $("inpClosingPayoff").value,
        headTail: {
          video: { head: $("selVideoHead").value, tail: $("selVideoTail").value },
          slides: { head: $("selSlidesHead").value, tail: $("selSlidesTail").value },
        },
      });
      inspBody.appendChild(saveBtn);
      return;
    }

    if (S.stage === "story") {
      const sc = p.scenes[S.activeSceneIdx] || p.scenes[0];
      inspTitle.textContent = "Story & Script";
      inspSub.textContent = "Edit scene narration, labels & must-show anchors";
      inspBody.innerHTML = "";
      inspBody.appendChild(buildScenePicker());

      const form = document.createElement("div");
      form.className = "group-box";
      form.innerHTML =
        '<div class="field"><label>Scene Title</label><input type="text" id="inpSceneLabel" value="' + esc(sc.shortLabel) + '" /></div>' +
        '<div class="field"><label>Layout Format</label><select id="selSceneLayout">' +
        c.layouts.map((l) => '<option value="' + esc(l.id) + '"' + (sc.layout === l.id ? " selected" : "") + ">" + esc(l.name) + " (" + esc(l.id) + ")</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>Narration Script <span class="hint">' + sc.wordCount + " words · " + sc.durationSec.toFixed(1) + 's</span></label><textarea id="txtNarration">' + esc(sc.narration) + "</textarea></div>" +
        '<div class="field"><label>Must-Show Anchors <span class="hint">comma-separated</span></label><input type="text" id="inpMustShow" value="' + esc((sc.mustShowExact || []).join(", ")) + '" /></div>';
      inspBody.appendChild(form);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "primary-btn";
      saveBtn.textContent = "Save Scene Script";
      saveBtn.onclick = async () => {
        try {
          const data = await apiPost("/api/scene/" + encodeURIComponent(sc.id), {
            shortLabel: $("inpSceneLabel").value,
            layout: $("selSceneLayout").value,
            narration: $("txtNarration").value,
            mustShowExact: $("inpMustShow").value.split(",").map((x) => x.trim()).filter(Boolean),
          });
          S.project = data.project;
          renderHeaderAndRail();
          renderTimeline();
          renderInspector();
          reloadPreview(sc.startSec + 0.15);
          showToast("Saved " + sc.id + " metadata & reloaded stage");
        } catch (err) {
          showToast("Error: " + err.message);
        }
      };
      inspBody.appendChild(saveBtn);
      return;
    }

    if (S.stage === "heroes") {
      inspTitle.textContent = "Shared Hero SVG Rigs";
      inspSub.textContent = "Master plates mounted across cuts via api.hero()";
      inspBody.innerHTML = "";
      if (!p.heroAssets.length) {
        inspBody.innerHTML = '<div class="group-box"><div class="group-title">No Shared Hero Rigs in this build</div><div class="insp-sub">Build with Impulse v1.2 Storyboard Hero Rig enabled to inspect and edit master plates here.</div></div>';
        return;
      }
      if (S.activeHeroIdx >= p.heroAssets.length) S.activeHeroIdx = 0;
      const picker = document.createElement("div");
      picker.className = "scene-picker";
      p.heroAssets.forEach((h, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "scene-pill" + (idx === S.activeHeroIdx ? " active" : "");
        b.textContent = h.id;
        b.onclick = () => { S.activeHeroIdx = idx; renderInspector(); };
        picker.appendChild(b);
      });
      inspBody.appendChild(picker);

      const h = p.heroAssets[S.activeHeroIdx];
      const card = document.createElement("div");
      card.className = "hero-card";
      card.innerHTML =
        (h.previewUrl ? '<img src="' + esc(h.previewUrl) + '" alt="' + esc(h.name) + ' preview" />' : "") +
        '<div class="hero-card-body">' +
        '<div class="group-title"><span>' + esc(h.name) + '</span><span class="badge accent">' + h.svgNodes + " SVG nodes</span></div>" +
        '<div class="insp-sub">Mounted in: ' + esc((h.usedInScenes || []).join(", ") || "all scenes") + " · fn: " + esc(h.fnName) + "</div>" +
        '<div class="layer-list">' + (h.layers || []).map((l) => '<span class="layer-chip">' + esc(l) + "</span>").join("") + "</div>" +
        "</div>";
      inspBody.appendChild(card);

      const codeBox = document.createElement("div");
      codeBox.className = "field";
      codeBox.innerHTML = '<label>Master Rig Code <span class="hint">CSP &amp; syntax validated</span></label><textarea class="code" id="txtHeroCode">' + esc(h.code) + '</textarea><div id="heroErr"></div>';
      inspBody.appendChild(codeBox);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "primary-btn";
      saveBtn.textContent = "Save Hero Rig & Hot-Reload All Scenes";
      saveBtn.onclick = async () => {
        $("heroErr").innerHTML = "";
        try {
          const data = await apiPost("/api/hero/" + encodeURIComponent(h.id), { code: $("txtHeroCode").value });
          S.project = data.project;
          reloadPreview();
          showToast("Updated hero rig '" + h.id + "' across all scenes");
        } catch (err) {
          $("heroErr").innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
        }
      };
      inspBody.appendChild(saveBtn);
      return;
    }

    if (S.stage === "beats") {
      const sc = p.scenes[S.activeSceneIdx] || p.scenes[0];
      const mix = p.audioMix || {};
      const curProv = mix.ttsProvider || "kokoro";
      const provObj = (c.ttsProviders || []).find((pr) => pr.id === curProv) || (c.ttsProviders || [])[0] || { id: "kokoro", voices: ["af_heart"] };
      const curVoice = mix.voice || provObj.voices[0] || "af_heart";
      const curStyle = mix.voiceStyle || "documentary";
      inspTitle.textContent = "Sound Mixer, TTS & Beats";
      inspSub.textContent = "Live Voice (TTS), BGM pad, SFX audition & beat timing";
      inspBody.innerHTML = "";

      // 1. Narration Voice (TTS) Mixer + Re-synthesize
      const ttsBox = document.createElement("div");
      ttsBox.className = "group-box";
      ttsBox.innerHTML =
        '<div class="group-title"><span>Narration Voice (TTS)</span><span class="badge accent">' + (S.voiceOn ? Math.round(S.voiceVolume * 100) + "%" : "Muted") + "</span></div>" +
        '<div class="field"><label>Voice Volume <span class="hint" id="lblVoiceVol">' + Math.round(S.voiceVolume * 100) + '%</span></label>' +
        '<input type="range" id="rngVoiceVol" min="0" max="100" step="5" value="' + Math.round(S.voiceVolume * 100) + '" /></div>' +
        '<div class="row-2">' +
        '<div class="field"><label>Playback Speed</label><select id="selRate">' +
        [0.75, 1, 1.25, 1.5].map((r) => '<option value="' + r + '"' + (Math.abs(S.rate - r) < 0.01 ? " selected" : "") + ">" + r + "&times;</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>TTS Provider</label><select id="selTtsProv">' +
        (c.ttsProviders || []).map((pr) => '<option value="' + esc(pr.id) + '"' + (pr.id === curProv ? " selected" : "") + ">" + esc(pr.name) + "</option>").join("") +
        "</select></div></div>" +
        '<div class="row-2">' +
        '<div class="field"><label>Voice</label><select id="selTtsVoice">' +
        [...new Set([curVoice, ...(provObj.voices || [])])].map((v) => '<option value="' + esc(v) + '"' + (v === curVoice ? " selected" : "") + ">" + esc(v) + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>Delivery Style</label><select id="selTtsStyle">' +
        (c.voiceStyles || ["documentary"]).map((vs) => '<option value="' + esc(vs) + '"' + (vs === curStyle ? " selected" : "") + ">" + esc(vs) + "</option>").join("") +
        "</select></div></div>" +
        '<div class="row-2">' +
        '<button type="button" class="tool-btn" id="btnToggleVoicePanel">' + (S.voiceOn ? "Mute Voice" : "Unmute Voice") + "</button>" +
        '<button type="button" class="primary-btn" id="btnResynthTts"' + (S.audioJob && S.audioJob.status === "running" ? " disabled" : "") + ">" + (S.audioJob && S.audioJob.status === "running" ? "Synthesizing..." : "Re-synthesize TTS") + "</button>" +
        "</div>" +
        (S.audioJob && S.audioJob.error ? '<div class="err-banner">' + esc(S.audioJob.error) + "</div>" : "");
      inspBody.appendChild(ttsBox);

      ttsBox.querySelector("#rngVoiceVol").oninput = (ev) => {
        S.voiceVolume = Number(ev.target.value) / 100;
        ttsBox.querySelector("#lblVoiceVol").textContent = Math.round(S.voiceVolume * 100) + "%";
        const b = bridge();
        if (b && b.setVoiceVolume) b.setVoiceVolume(S.voiceVolume);
      };
      ttsBox.querySelector("#selRate").onchange = (ev) => {
        S.rate = Number(ev.target.value) || 1;
        const b = bridge();
        if (b && b.setRate) b.setRate(S.rate);
      };
      ttsBox.querySelector("#selTtsProv").onchange = (ev) => {
        const nextPr = (c.ttsProviders || []).find((pr) => pr.id === ev.target.value);
        const selV = ttsBox.querySelector("#selTtsVoice");
        if (nextPr && selV) {
          selV.innerHTML = nextPr.voices.map((v) => '<option value="' + esc(v) + '">' + esc(v) + "</option>").join("");
        }
      };
      ttsBox.querySelector("#btnToggleVoicePanel").onclick = () => {
        $("btnVoice").click();
        renderInspector();
      };
      ttsBox.querySelector("#btnResynthTts").onclick = () => triggerResynthesize({
        ttsProvider: ttsBox.querySelector("#selTtsProv").value,
        voice: ttsBox.querySelector("#selTtsVoice").value,
        voiceStyle: ttsBox.querySelector("#selTtsStyle").value,
      });

      // 2. Background Music (BGM) Channel
      const bState = bridge() && bridge().getState ? bridge().getState() : null;
      const bgmBox = document.createElement("div");
      bgmBox.className = "group-box";
      bgmBox.innerHTML =
        '<div class="group-title"><span>Background Music (BGM)</span><span class="badge">' + esc((bState && bState.bgmKey) || p.themeName) + "</span></div>" +
        '<div class="field"><label>Music Bed Level <span class="hint" id="lblBgmVol">' + Math.round(S.bgmVolume * 100) + '%</span></label>' +
        '<input type="range" id="rngBgmVol" min="0" max="150" step="5" value="' + Math.round(S.bgmVolume * 100) + '" /></div>' +
        '<div class="row-2">' +
        '<button type="button" class="tool-btn' + (S.bgmOn ? " active" : "") + '" id="btnToggleBgmPanel">' + (S.bgmOn ? "Music: On" : "Music: Off") + "</button>" +
        '<button type="button" class="tool-btn" id="btnTestCadence">Test Closing Chord</button>' +
        "</div>";
      inspBody.appendChild(bgmBox);

      bgmBox.querySelector("#rngBgmVol").oninput = (ev) => {
        S.bgmVolume = Number(ev.target.value) / 100;
        bgmBox.querySelector("#lblBgmVol").textContent = Math.round(S.bgmVolume * 100) + "%";
        const b = bridge();
        if (b && b.setBgmVolume) b.setBgmVolume(S.bgmVolume);
      };
      bgmBox.querySelector("#btnToggleBgmPanel").onclick = () => {
        $("btnBgm").click();
        renderInspector();
      };
      bgmBox.querySelector("#btnTestCadence").onclick = () => {
        const b = bridge();
        if (b && b.auditionCadence) { b.auditionCadence(); showToast("Played world closing cadence chord"); }
      };

      // 3. Procedural Sound Effects (SFX) Channel + Live Audition
      const sfxBox = document.createElement("div");
      sfxBox.className = "group-box";
      sfxBox.innerHTML =
        '<div class="group-title"><span>Sound Effects (SFX)</span><span class="badge">' + (S.sfx ? Math.round(S.sfxVolume * 100) + "%" : "Off") + "</span></div>" +
        '<div class="field"><label>SFX Level <span class="hint" id="lblSfxVol">' + Math.round(S.sfxVolume * 100) + '%</span></label>' +
        '<input type="range" id="rngSfxVol" min="0" max="150" step="5" value="' + Math.round(S.sfxVolume * 100) + '" /></div>' +
        '<div class="scene-picker">' +
        ["cut", "beat", "metric", "stamp", "settle"].map((r) => '<button type="button" class="tool-btn" data-aud-sfx="' + r + '" style="padding:4px 8px;font-size:11px;">Test ' + r + "</button>").join("") +
        "</div>" +
        '<div class="row-2">' +
        '<button type="button" class="tool-btn' + (S.sfx ? " active" : "") + '" id="btnToggleSfxPanel">' + (S.sfx ? "SFX: On" : "SFX: Off") + "</button>" +
        '<button type="button" class="primary-btn" id="btnSaveAudioMix">Save Sound Mix</button>' +
        "</div>";
      inspBody.appendChild(sfxBox);

      sfxBox.querySelector("#rngSfxVol").oninput = (ev) => {
        S.sfxVolume = Number(ev.target.value) / 100;
        sfxBox.querySelector("#lblSfxVol").textContent = Math.round(S.sfxVolume * 100) + "%";
        const b = bridge();
        if (b && b.setSfxVolume) b.setSfxVolume(S.sfxVolume);
      };
      sfxBox.querySelectorAll("[data-aud-sfx]").forEach((btn) => {
        btn.onclick = () => {
          const role = btn.getAttribute("data-aud-sfx");
          const b = bridge();
          if (b && b.auditionSfx) { b.auditionSfx(role); showToast("Auditioned '" + role + "' SFX"); }
        };
      });
      sfxBox.querySelector("#btnToggleSfxPanel").onclick = () => {
        $("btnSfx").click();
        renderInspector();
      };
      sfxBox.querySelector("#btnSaveAudioMix").onclick = () => saveCurate({
        musicMode: S.bgmOn ? "subtle" : "off",
        audioMix: {
          voiceVolume: S.voiceVolume,
          voiceMuted: !S.voiceOn,
          rate: S.rate,
          bgmEnabled: S.bgmOn,
          bgmVolume: S.bgmVolume,
          sfxEnabled: S.sfx,
          sfxVolume: S.sfxVolume,
          ttsProvider: ttsBox.querySelector("#selTtsProv").value,
          voice: ttsBox.querySelector("#selTtsVoice").value,
          voiceStyle: ttsBox.querySelector("#selTtsStyle").value,
        },
      });

      // 4. Per-Scene Beat Timing Cues
      inspBody.appendChild(buildScenePicker());
      const box = document.createElement("div");
      box.className = "group-box";
      box.innerHTML =
        '<div class="group-title"><span>' + esc(sc.shortLabel) + ' · Beat Cues</span><span class="badge">' + sc.durationSec.toFixed(2) + "s · " + esc(sc.aligner) + "</span></div>" +
        (sc.beatStarts || []).map((bs, bi) =>
          '<div class="field"><label>Beat ' + (bi + 1) + ' Start (sec) <span class="hint">global ' + (sc.startSec + bs).toFixed(1) + 's</span></label>' +
          '<div class="row-2"><input type="number" step="0.1" min="0" max="' + sc.durationSec.toFixed(1) + '" data-beat-input="' + bi + '" value="' + bs.toFixed(2) + '" />' +
          '<button type="button" class="tool-btn" data-jump-beat="' + bi + '">Preview Beat ' + (bi + 1) + "</button></div></div>"
        ).join("");
      inspBody.appendChild(box);
      box.querySelectorAll("[data-jump-beat]").forEach((btn) => {
        btn.onclick = () => {
          const bi = Number(btn.getAttribute("data-jump-beat"));
          const inp = box.querySelector('[data-beat-input="' + bi + '"]');
          const val = Number(inp ? inp.value : 0) || 0;
          seekTo(sc.startSec + val + 0.08, S.activeSceneIdx);
        };
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "tool-btn";
      saveBtn.textContent = "Save Beat Timings & Reload";
      saveBtn.onclick = async () => {
        const vals = [...box.querySelectorAll("[data-beat-input]")].map((i) => Number(i.value) || 0);
        try {
          const data = await apiPost("/api/scene/" + encodeURIComponent(sc.id), { beatStarts: vals });
          S.project = data.project;
          renderTimeline();
          reloadPreview(sc.startSec + (vals[0] || 0));
          showToast("Saved " + sc.id + " beat markers");
        } catch (err) {
          showToast("Error: " + err.message);
        }
      };
      inspBody.appendChild(saveBtn);
      return;
    }

    if (S.stage === "code") {
      const sc = p.scenes[S.activeSceneIdx] || p.scenes[0];
      inspTitle.textContent = "Scene Code & Hot-Reload";
      inspSub.textContent = sc.fnName + " (" + sc.svgNodes + " SVG nodes)";
      inspBody.innerHTML = "";
      inspBody.appendChild(buildScenePicker());

      const meta = document.createElement("div");
      meta.className = "insp-sub";
      meta.textContent = "Hero mounts: " + ((sc.heroMounts || []).join(", ") || "inline only");
      inspBody.appendChild(meta);

      const field = document.createElement("div");
      field.className = "field";
      field.innerHTML = '<label>Scene JavaScript <span class="hint">Validated before save</span></label><textarea class="code" id="txtSceneCode">' + esc(sc.code) + '</textarea><div id="sceneCodeErr"></div>';
      inspBody.appendChild(field);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "primary-btn";
      saveBtn.textContent = "Validate, Save & Hot-Reload";
      saveBtn.onclick = async () => {
        $("sceneCodeErr").innerHTML = "";
        try {
          const data = await apiPost("/api/scene/" + encodeURIComponent(sc.id), { code: $("txtSceneCode").value });
          S.project = data.project;
          reloadPreview(sc.startSec + sc.durationSec * 0.65);
          showToast("Hot-reloaded " + sc.id + " cleanly");
        } catch (err) {
          $("sceneCodeErr").innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
        }
      };
      inspBody.appendChild(saveBtn);
      return;
    }

    if (S.stage === "export") {
      inspTitle.textContent = "1-Click Multi-Format Export";
      inspSub.textContent = "Uses active Video & Slides Head/Tail curation";
      inspBody.innerHTML = "";

      const optBox = document.createElement("div");
      optBox.className = "group-box";
      optBox.innerHTML =
        '<div class="row-2">' +
        '<div class="field"><label>Video Resolution</label><select id="expRes"><option value="720p">720p (Fast)</option><option value="1080p" selected>1080p Full HD</option></select></div>' +
        '<div class="field"><label>Deck Granularity</label><select id="expMode"><option value="scenes" selected>Per Scene</option><option value="beats">Per Beat</option></select></div>' +
        "</div>";
      inspBody.appendChild(optBox);

      const grid = document.createElement("div");
      grid.className = "export-grid";
      const targets = [
        { fmt: "slides", title: "Browser Slides", desc: "60fps HTML5 · Head=" + p.headTail.slides.head },
        { fmt: "mp4", title: "MP4 Video", desc: S.viewport + " · H.264 + SFX + BGM" },
        { fmt: "pptx", title: "PowerPoint .pptx", desc: "Retina slides + speaker notes" },
        { fmt: "pdf", title: "Executive .pdf", desc: "Print deck + cover slide" },
        { fmt: "webm", title: "WebM Video", desc: S.viewport + " · VP9 web video" },
        { fmt: "gif", title: "Animated GIF", desc: S.viewport + " · 15fps loop" },
      ];
      targets.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "export-card";
        b.setAttribute("data-export-fmt", t.fmt);
        b.innerHTML = "<strong>" + esc(t.title) + "</strong><span>" + esc(t.desc) + "</span>";
        b.onclick = () => triggerExport(t.fmt);
        grid.appendChild(b);
      });
      inspBody.appendChild(grid);

      const jobBox = document.createElement("div");
      jobBox.id = "exportJobStatus";
      if (S.exportJob) {
        const j = S.exportJob;
        jobBox.className = "group-box";
        jobBox.innerHTML =
          '<div class="group-title"><span>Export: ' + esc(j.meta?.format?.toUpperCase() || "") + '</span><span class="badge accent">' + esc(j.status) + "</span></div>" +
          (j.status === "running" ? '<div class="insp-sub">Rendering in background...</div>' : "") +
          (j.error ? '<div class="err-banner">' + esc(j.error) + "</div>" : "") +
          (j.result?.url ? '<div class="file-row"><span>' + esc(j.result.fileName) + " (" + fmtBytes(j.result.bytes) + ')</span><a href="' + esc(j.result.url) + '" target="_blank" rel="noopener">Open</a></div>' : "");
      }
      inspBody.appendChild(jobBox);

      const filesBox = document.createElement("div");
      filesBox.className = "group-box";
      filesBox.innerHTML =
        '<div class="group-title"><span>Generated Exports</span><span class="badge">' + p.exports.length + "</span></div>" +
        (p.exports.length
          ? p.exports.map((f) =>
              '<div class="file-row"><span>' + esc(f.name) + " · " + fmtBytes(f.bytes) + '</span><span><a href="' + esc(f.url) + '" target="_blank" rel="noopener">View</a> &middot; <a href="' + esc(f.url) + '?download=1">Save</a></span></div>'
            ).join("")
          : '<div class="insp-sub">No exported files yet. Pick any format above.</div>');
      inspBody.appendChild(filesBox);
    }
  }

  function buildScenePicker() {
    const picker = document.createElement("div");
    picker.className = "scene-picker";
    S.project.scenes.forEach((sc, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "scene-pill" + (idx === S.activeSceneIdx ? " active" : "");
      b.textContent = sc.id.toUpperCase();
      b.onclick = () => {
        S.activeSceneIdx = idx;
        seekTo(sc.startSec + 0.15, idx);
      };
      picker.appendChild(b);
    });
    return picker;
  }

  async function saveCurate(patch) {
    try {
      const data = await apiPost("/api/curate", patch);
      S.project = data.project;
      renderHeaderAndRail();
      renderInspector();
      reloadPreview();
      showToast("Curated settings applied & player recompiled");
    } catch (err) {
      showToast("Error: " + err.message);
    }
  }

  async function triggerResynthesize(opts) {
    try {
      const data = await apiPost("/api/audio/resynthesize", opts);
      S.audioJob = data.job;
      renderInspector();
      showToast("Re-synthesizing narration via " + opts.ttsProvider + " (" + opts.voice + ")...");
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
            showToast(S.audioJob.status === "done" ? "Narration audio updated & beat cues re-aligned" : ("TTS error: " + S.audioJob.error));
          }
          if (S.stage === "beats") renderInspector();
        } catch (_) {}
      }, 700);
    } catch (err) {
      showToast("TTS error: " + err.message);
    }
  }

  async function triggerExport(fmt) {
    try {
      const resSel = $("expRes");
      const modeSel = $("expMode");
      const data = await apiPost("/api/export", {
        format: fmt,
        viewport: S.viewport,
        resolution: resSel ? resSel.value : "1080p",
        mode: modeSel ? modeSel.value : "scenes",
        includeSubtitles: S.captions,
        includeSfx: S.sfx,
        includeMusic: S.bgmOn,
      });
      S.exportJob = data.job;
      renderInspector();
      showToast("Started " + fmt.toUpperCase() + " export...");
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
            renderHeaderAndRail();
            showToast(S.exportJob.status === "done" ? ("Export ready: " + (S.exportJob.result?.fileName || fmt)) : ("Export failed: " + S.exportJob.error));
          }
          if (S.stage === "export") renderInspector();
        } catch (_) {}
      }, 600);
    } catch (err) {
      showToast("Export error: " + err.message);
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
    btn.onclick = () => setStage(btn.getAttribute("data-stage"));
  });
  $("btnJumpExport").onclick = () => setStage("export");
  $("btnReloadPreview").onclick = () => reloadPreview();
  $("btnTheme").onclick = () => setDarkMode(!S.dark);
  $("btnPlay").onclick = () => { const b = bridge(); if (b && b.togglePlay) b.togglePlay(); refreshTelemetry(); };
  $("btnPrevBeat").onclick = () => stepBeat(-1);
  $("btnNextBeat").onclick = () => stepBeat(1);
  $("btnXray").onclick = () => {
    S.xray = !S.xray;
    $("btnXray").classList.toggle("active", S.xray);
    $("btnXray").setAttribute("aria-pressed", S.xray ? "true" : "false");
    const b = bridge();
    if (b && b.setXray) b.setXray(S.xray);
    refreshTelemetry();
  };
  $("btnVoice").onclick = () => {
    S.voiceOn = !S.voiceOn;
    $("btnVoice").classList.toggle("active", S.voiceOn);
    $("btnVoice").setAttribute("aria-pressed", S.voiceOn ? "true" : "false");
    const b = bridge();
    if (b && b.setVoiceMuted) b.setVoiceMuted(!S.voiceOn);
    showToast(S.voiceOn ? "Narration Voice: On" : "Narration Voice: Muted");
  };
  $("btnBgm").onclick = () => {
    S.bgmOn = !S.bgmOn;
    $("btnBgm").classList.toggle("active", S.bgmOn);
    $("btnBgm").setAttribute("aria-pressed", S.bgmOn ? "true" : "false");
    const b = bridge();
    if (b && b.setBgm) b.setBgm(S.bgmOn);
    renderHeaderAndRail();
    showToast(S.bgmOn ? "Background Music: On" : "Background Music: Off");
  };
  $("btnCc").onclick = () => {
    S.captions = !S.captions;
    $("btnCc").classList.toggle("active", S.captions);
    $("btnCc").setAttribute("aria-pressed", S.captions ? "true" : "false");
    const b = bridge();
    if (b && b.setCaptions) b.setCaptions(S.captions);
  };
  $("btnSfx").onclick = () => {
    S.sfx = !S.sfx;
    $("btnSfx").classList.toggle("active", S.sfx);
    $("btnSfx").setAttribute("aria-pressed", S.sfx ? "true" : "false");
    const b = bridge();
    if (b && b.setSfx) b.setSfx(S.sfx);
    renderHeaderAndRail();
    showToast(S.sfx ? "Sound Effects: On" : "Sound Effects: Off");
  };

  const TOUR_STORAGE_KEY = "impulse_studio_onboarded_v1";
  const TOUR_STEPS = [
    {
      selector: ".tb-center",
      title: "1. One project, two surfaces & three screens",
      body: "Switch between your narrated <strong>Video</strong> and interactive <strong>Browser Slides</strong>, and preview <strong>16:9</strong> desktop, <strong>4:3</strong> tablet, and <strong>9:16</strong> mobile in real time.",
      tip: "Try pressing 1, 2, or 3 on your keyboard anytime to check responsive framing.",
      onEnter() {
        setStage("curate");
        if (S.surface !== "video") setSurface("video");
        setViewport("desktop");
      },
    },
    {
      selector: ".timeline",
      title: "2. Scrub scenes and individual beats",
      body: "Each block on the bottom filmstrip is a scene (<strong>S1–S5</strong>). Click a scene or its beat buttons (<strong>b1</strong>, <strong>b2</strong>, <strong>b3</strong>) to jump straight to that visual reveal.",
      tip: "Press Space to play or pause, and Left / Right arrows to step beat by beat.",
      onEnter() {
        if (S.project?.scenes?.[0]) seekTo(S.project.scenes[0].startSec + 4.5, 0);
      },
    },
    {
      selector: ".inspector",
      title: "3. Curate Video vs. Slides independently",
      body: "Use the right panel to pick separate <strong>Opening (Head)</strong> and <strong>Ending (Tail)</strong> styles for Videos and Slides, swap across <strong>9 Visual Worlds</strong>, or toggle music — instant 0-cost hot reload.",
      tip: "Example: Cold-Open Paradox for Video, Chapter Roadmap Cover + Q&A slide for Slides.",
      onEnter() {
        setStage("curate");
      },
    },
    {
      selector: ".inspector",
      title: "4. Mix Voice (TTS), Background Music & SFX",
      body: "Open <strong>04 · Sound &amp; Beats</strong> to adjust live <strong>Voice volume/speed</strong>, switch <strong>TTS provider &amp; voice</strong> (and re-synthesize), mix <strong>Background Music</strong>, audition <strong>procedural SFX</strong>, and adjust beat timings.",
      tip: "You can also toggle Voice (V), BGM (B), and SFX (M) right from the top bar anytime.",
      onEnter() {
        setStage("beats");
      },
    },
    {
      selector: ".inspector",
      title: "5. Inspect Shared Hero Artwork Plates",
      body: "In <strong>03 · Shared Hero Rigs</strong>, inspect the reusable master SVG plates mounted across scenes via <code>api.hero()</code> so boats, maps, and landmarks stay 100% identical across cuts.",
      tip: "Editing a master hero plate updates every scene that mounts it simultaneously.",
      onEnter() {
        setStage("heroes");
      },
    },
    {
      selector: "#frameShell",
      title: "6. Verify alignment live with DOM X-Ray",
      body: "Click <strong>X-Ray</strong> (or press <strong>X</strong>) to reveal bounding boxes, the subtitle safety fence, live SVG node counts, and which master hero plate is mounted on screen.",
      tip: "Great for catching mobile label overlaps or checking Hero Rig mounts before exporting.",
      onEnter() {
        setStage("curate");
        if (!S.xray) $("btnXray").click();
        if (S.project?.scenes?.length >= 4) seekTo(S.project.scenes[3].startSec + 8.0, 3);
      },
    },
    {
      selector: ".inspector",
      title: "7. Export all formats in one click",
      body: "Open <strong>06 · Export &amp; Deliver</strong> to render <strong>Browser Slides</strong>, <strong>MP4</strong>, <strong>WebM</strong>, <strong>GIF</strong>, <strong>PowerPoint .pptx</strong>, or <strong>Executive .pdf</strong> — each honoring your Video or Slides presets.",
      tip: "You can reopen this walkthrough anytime by clicking Guide in the top bar or pressing ?.",
      onEnter() {
        if (S.xray !== S.tourPreXray) $("btnXray").click();
        setStage("export");
      },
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
    const cw = card.offsetWidth || 348;
    const ch = card.offsetHeight || 210;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left;
    let top;

    if (step.selector === ".inspector") {
      // Place cleanly to the left of the right inspector, vertically centered
      left = Math.max(16, r.left - cw - 18);
      top = Math.max(60, Math.min(vh - ch - 20, r.top + 36));
    } else if (step.selector === ".timeline") {
      // Place directly above the timeline bar, centered
      left = Math.max(16, Math.min(vw - cw - 16, r.left + (r.width - cw) / 2));
      top = Math.max(60, r.top - ch - 18);
    } else if (step.selector === ".tb-center") {
      // Place cleanly below the top bar center
      left = Math.max(16, Math.min(vw - cw - 16, r.left + (r.width - cw) / 2));
      top = Math.min(vh - ch - 16, r.bottom + 14);
    } else {
      // Stage highlight: place in bottom-left of viewport over left rail/matte without covering canvas center
      left = Math.max(16, Math.min(vw - cw - 16, r.left + 14));
      top = Math.max(60, Math.min(vh - ch - 110, r.bottom - ch - 12));
    }
    card.style.left = Math.round(left) + "px";
    card.style.top = Math.round(top) + "px";
  }

  function renderTourStep(idx) {
    if (idx < 0 || idx >= TOUR_STEPS.length) {
      closeTour(true);
      return;
    }
    S.tourIdx = idx;
    const step = TOUR_STEPS[idx];
    if (typeof step.onEnter === "function") step.onEnter();
    $("tourStepPill").textContent = "Step " + (idx + 1) + " / " + TOUR_STEPS.length;
    $("tourTitle").textContent = step.title;
    $("tourBody").innerHTML = step.body;
    $("tourTip").textContent = step.tip;
    $("tourPrev").disabled = idx === 0;
    $("tourNext").textContent = idx === TOUR_STEPS.length - 1 ? "Finish" : "Next";
    const dots = $("tourDots");
    dots.innerHTML = TOUR_STEPS.map((_, di) => '<span class="tour-dot' + (di === idx ? " active" : "") + '"></span>').join("");
    requestAnimationFrame(positionTourUi);
  }

  function startTour(idx = 0) {
    S.tourPreXray = S.xray;
    renderTourStep(idx);
  }

  function closeTour(markDone = true) {
    if (S.tourIdx >= 0 && S.xray !== S.tourPreXray && S.tourIdx === 5) {
      $("btnXray").click();
    }
    S.tourIdx = -1;
    $("tourRing").classList.remove("visible");
    $("tourCard").classList.remove("visible");
    if (markDone) {
      try { localStorage.setItem(TOUR_STORAGE_KEY, "1"); } catch (_) {}
    }
  }

  $("btnGuide").onclick = () => startTour(0);
  $("tourSkip").onclick = () => closeTour(true);
  $("tourPrev").onclick = () => { if (S.tourIdx > 0) renderTourStep(S.tourIdx - 1); };
  $("tourNext").onclick = () => {
    if (S.tourIdx < TOUR_STEPS.length - 1) renderTourStep(S.tourIdx + 1);
    else closeTour(true);
  };
  window.addEventListener("resize", () => { if (S.tourIdx >= 0) positionTourUi(); });

  // Keyboard shortcuts (instant, zero animation delay)
  document.addEventListener("keydown", (ev) => {
    const tag = (ev.target && ev.target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (S.tourIdx >= 0) {
      if (ev.key === "Escape") { ev.preventDefault(); closeTour(true); return; }
      if (ev.key === "ArrowRight" || ev.key === "Enter") { ev.preventDefault(); $("tourNext").click(); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); $("tourPrev").click(); return; }
    }
    if (ev.key === "?") {
      ev.preventDefault();
      startTour(0);
      return;
    }
    if (ev.code === "Space") {
      ev.preventDefault();
      $("btnPlay").click();
    } else if (ev.key === "1") {
      setViewport("desktop");
    } else if (ev.key === "2") {
      setViewport("tablet");
    } else if (ev.key === "3") {
      setViewport("mobile");
    } else if (ev.key === "x" || ev.key === "X") {
      $("btnXray").click();
    } else if (ev.key === "c" || ev.key === "C") {
      $("btnCc").click();
    } else if (ev.key === "v" || ev.key === "V") {
      $("btnVoice").click();
    } else if (ev.key === "b" || ev.key === "B") {
      $("btnBgm").click();
    } else if (ev.key === "m" || ev.key === "M") {
      $("btnSfx").click();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      stepBeat(-1);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      stepBeat(1);
    }
  });

  async function refreshProject() {
    const res = await fetch("/api/project");
    const data = await res.json();
    if (data.ok) {
      S.project = data.project;
      if (data.catalog) S.catalog = data.catalog;
      renderHeaderAndRail();
      renderTimeline();
      renderInspector();
    }
  }

  // Expose automation/test handle cleanly
  window.__impulseStudio = {
    setViewport,
    setSurface,
    setDarkMode,
    setStage,
    seekTo,
    triggerExport,
    refreshProject,
    startTour,
    closeTour,
    goToTourStep: renderTourStep,
    toggleXray: () => $("btnXray").click(),
    getState: () => ({
      surface: S.surface,
      viewport: S.viewport,
      stage: S.stage,
      dark: S.dark,
      xray: S.xray,
      captions: S.captions,
      sfx: S.sfx,
      tourIdx: S.tourIdx,
      title: S.project?.title || "",
      sceneCount: S.project?.scenes?.length || 0,
      heroCount: S.project?.heroAssets?.length || 0,
      headTail: S.project?.headTail || null,
      preview: bridge() ? bridge().getState() : null,
    }),
  };

  async function init() {
    const res = await fetch("/api/project");
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Failed to load project");
    S.project = data.project;
    S.catalog = data.catalog;
    const am = S.project?.audioMix || {};
    S.voiceOn = !am.voiceMuted;
    S.voiceVolume = Number.isFinite(Number(am.voiceVolume)) ? Number(am.voiceVolume) : 1.0;
    S.rate = Number.isFinite(Number(am.rate)) ? Number(am.rate) : 1.0;
    S.bgmOn = S.project?.musicMode !== "off" && am.bgmEnabled !== false;
    S.bgmVolume = Number.isFinite(Number(am.bgmVolume)) ? Number(am.bgmVolume) : 1.0;
    S.sfx = am.sfxEnabled !== false;
    S.sfxVolume = Number.isFinite(Number(am.sfxVolume)) ? Number(am.sfxVolume) : 1.0;
    $("btnVoice").classList.toggle("active", S.voiceOn);
    $("btnBgm").classList.toggle("active", S.bgmOn);
    $("btnSfx").classList.toggle("active", S.sfx);
    renderHeaderAndRail();
    renderTimeline();
    renderInspector();
    reloadPreview();
    S.telemetryTimer = setInterval(refreshTelemetry, 250);
    // Auto-launch calm first-visit onboarding walkthrough (skipped if already completed or ?notour=1)
    const params = new URLSearchParams(window.location.search || "");
    let seenTour = false;
    try { seenTour = localStorage.getItem(TOUR_STORAGE_KEY) === "1"; } catch (_) {}
    if (!seenTour && params.get("notour") !== "1") {
      setTimeout(() => startTour(0), 420);
    }
  }

  init().catch((err) => {
    inspBody.innerHTML = '<div class="err-banner">' + esc(err.message) + "</div>";
  });
})();
</script>
</body>
</html>`;
}
