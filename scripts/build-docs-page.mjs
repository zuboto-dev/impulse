/**
 * scripts/build-docs-page.mjs — Static Zero-Dependency Documentation Page Generator (Apache-2.0)
 *
 * Generates `site/docs/index.html` (`https://impulse.zuboto.com/docs/`) sharing the exact
 * seamless design language, theme state (`impulse_site_theme`), and B2 brand mark of the
 * Impulse showcase landing page, populated directly from live engine registries
 * (`IMPULSE_THEMES`, `IMPULSE_LAYOUTS`, `NATIVE_FORMAT_IDS`, `IMPULSE_SYMBOLS`).
 */
import { IMPULSE_THEMES } from "../src/themes.mjs";
import { IMPULSE_SYMBOLS, SYMBOL_DOMAINS } from "../src/symbols.mjs";
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS } from "../src/motion-kit.mjs";

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function uiIcon(name) {
  if (name === "brand") {
    return `<svg class="ui-ico brand-mark" width="21" height="21" viewBox="0 0 32 32" fill="none" aria-hidden="true"><polygon points="5.2,6 7.8,6 4.4,26 1.8,26" fill="currentColor" opacity="0.32"/><polygon points="10.4,5 15.0,5 11.4,27 6.8,27" fill="currentColor" opacity="0.72"/><polygon points="17.8,4 27.6,4 22.6,28 12.8,28" fill="var(--accent)"/><polygon points="22.2,4 27.6,4 25.0,16 19.6,16" fill="currentColor"/></svg>`;
  }
  const paths = {
    sun:
      '<circle cx="8" cy="8" r="3"/><line x1="8" y1="1.8" x2="8" y2="3.3"/><line x1="8" y1="12.7" x2="8" y2="14.2"/><line x1="1.8" y1="8" x2="3.3" y2="8"/><line x1="12.7" y1="8" x2="14.2" y2="8"/><line x1="3.6" y1="3.6" x2="4.7" y2="4.7"/><line x1="11.3" y1="11.3" x2="12.4" y2="12.4"/><line x1="12.4" y1="3.6" x2="11.3" y2="4.7"/><line x1="4.7" y1="11.3" x2="3.6" y2="12.4"/>',
    moon:
      '<path d="M12.8 9.9A5.2 5.2 0 1 1 6.1 3.2a4.1 4.1 0 0 0 6.7 6.7Z"/>',
    copy:
      '<rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',
    check:
      '<polyline points="3.2 8.4 6.5 11.7 13 4.8"/>',
    external:
      '<path d="M9.5 2.5h4v4"/><line x1="7.2" y1="8.8" x2="13.4" y2="2.6"/><path d="M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3"/>',
    search:
      '<circle cx="7.2" cy="7.2" r="4.6"/><line x1="10.6" y1="10.6" x2="13.8" y2="13.8"/>',
    arrowLeft:
      '<line x1="12.5" y1="8" x2="3.5" y2="8"/><polyline points="7.5 4 3.5 8 7.5 12"/>',
  };
  return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
}

function renderSymbolSvg(symbolDef) {
  const parts = [];
  for (const shape of symbolDef.shapes || []) {
    const tag = shape.tag;
    const role = shape.role || "stroke";
    const src = shape.attrs || {};
    const attrs = {};
    for (const [k, v] of Object.entries(src)) {
      if (k === "fill" || k === "stroke") continue;
      attrs[k] = v;
    }

    if (role === "fill") {
      attrs.class = "f";
    } else if (role === "accent") {
      if (src.stroke === "none" && src.fill === "currentColor") {
        attrs.class = "af";
      } else {
        attrs.class = "a";
        if (src.stroke === "none") attrs.stroke = "none";
        if (src.fill === "currentColor") attrs.fill = "var(--accent)";
      }
    } else {
      if (src.stroke === "none" && src.fill === "currentColor") {
        attrs.class = "sf";
      } else {
        attrs.class = "s";
        if (src.stroke === "none") attrs.stroke = "none";
        if (src.fill === "currentColor") attrs.fill = "var(--ink)";
      }
    }

    const attrStr = Object.entries(attrs)
      .map(([k, v]) => `${k}="${escHtml(v)}"`)
      .join(" ");
    parts.push(`<${tag} ${attrStr}/>`);
  }
  return `<svg class="sym-svg" width="24" height="24" viewBox="${escHtml(symbolDef.viewBox || "0 0 24 24")}" aria-hidden="true">${parts.join("")}</svg>`;
}

function codeBlock({ label, code, copyText }) {
  const toCopy = copyText ?? code;
  return `
    <div class="code-card">
      <div class="code-head">
        <span>${escHtml(label)}</span>
        <button type="button" class="copy-btn" data-copy="${escHtml(toCopy)}" aria-label="Copy ${escHtml(label)}">
          <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
          <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
          <span class="copy-lbl">Copy</span>
        </button>
      </div>
      <pre><code>${escHtml(code)}</code></pre>
    </div>`;
}

const DOMAIN_TITLES = {
  bio: "Biology",
  finance: "Finance & MBA",
  property: "Living & Property",
  craft: "Knitting & Craft",
  music: "Music & Audio",
  general: "General",
};

const FORMAT_REFLOW_NOTE = {
  "editorial-poster": "Asymmetric 2-col spread -> vertical poster with top hero stat",
  "media-spotlight": "Full frame + 2x macro zoom -> ROI focus + docked callout band",
  "incident-diff": "Split waterfall + syntax diff -> sliding rail above wrapped diff",
  "sankey-flow": "Left-to-right ribbons -> 90 deg top-to-bottom vertical Sankey",
  "spatial-atlas": "1600x900 2D camera flight + aspect-adapted mini-map",
  "canvas-sim": "60/35 physics sim + curve -> 1:1 square sim above live curve",
  "clause-redline": "Clause sheet + consequence tree -> zoomed clause above tree",
  "depth-cutaway": "Exploded 2.5D slabs -> tall vertical orthographic cutaway",
  chambers: "3-zone horizontal flow -> 3-zone vertical stack",
  "hero-chart": "Wide curve + callouts -> tall chart + stacked callouts",
  "before-after": "Side-by-side split -> top-vs-bottom vertical comparison",
};

export function buildDocsHtml({ version, homepage, repoUrl, faviconUri }) {
  const siteUrl = homepage.replace(/\/+$/, "");
  const githubUrl = repoUrl.replace(/\/+$/, "");
  const docsCanonical = `${siteUrl}/docs/`;

  const installPrompt = `Install the Impulse skill from github.com/zuboto-dev/impulse.`;
  const buildPrompt = `Turn ./report.pdf into a 60-second Impulse video, then export slides and a 1080p MP4.`;

  const themeEntries = Object.values(IMPULSE_THEMES);
  const precisionThemes = themeEntries.filter((t) => t.family === "precision");
  const casualThemes = themeEntries.filter((t) => t.family !== "precision");

  const renderThemeCard = (t) => {
    const tl = t.toneLock || {};
    const accent = tl.accentPrimary || "#0f766e";
    const accent2 = tl.accentSecondary || "#d49a45";
    const darkBg = Boolean(tl.dark);
    const swatchInk = darkBg ? "#f1f5f9" : "#181c22";
    return `
      <article class="theme-card">
        <div class="theme-swatch" style="background:${escHtml(t.backdrop)};color:${swatchInk}">
          <span class="swatch-dots">
            <i style="background:${escHtml(accent)}"></i>
            <i style="background:${escHtml(accent2)}"></i>
          </span>
          <span class="swatch-badge">${escHtml(tl.gaugeStyle || "telemetry")}</span>
        </div>
        <div class="theme-body">
          <div class="theme-head">
            <h4>${escHtml(t.name)}</h4>
            <button type="button" class="copy-chip" data-copy="--theme ${escHtml(t.id)}" title="Copy --theme flag"><code>${escHtml(t.id)}</code></button>
          </div>
          <p>${escHtml(t.bestFor)}</p>
        </div>
      </article>`;
  };

  const formatsRows = NATIVE_FORMAT_IDS.map((id) => {
    const fmt = IMPULSE_LAYOUTS[id];
    if (!fmt) return "";
    const reflow = FORMAT_REFLOW_NOTE[id] || "Native 16:9 / 4:3 / 9:16 layout";
    return `
      <tr>
        <td><code>${escHtml(id)}</code></td>
        <td><span class="tag-pill">${escHtml(fmt.modality || "svg")}</span></td>
        <td>${escHtml(reflow)}</td>
        <td>${escHtml(fmt.bestFor || "")}</td>
      </tr>`;
  }).join("");

  const symbolList = Object.entries(IMPULSE_SYMBOLS).map(([id, def]) => ({ id, ...def }));
  const domainCounts = {};
  for (const dom of SYMBOL_DOMAINS) domainCounts[dom] = 0;
  for (const sym of symbolList) domainCounts[sym.domain] = (domainCounts[sym.domain] || 0) + 1;

  const symbolFilterBtns = [
    `<button type="button" class="sym-filter active" data-sym-domain="all" aria-pressed="true">All (${symbolList.length})</button>`,
    ...SYMBOL_DOMAINS.map(
      (dom) =>
        `<button type="button" class="sym-filter" data-sym-domain="${escHtml(dom)}" aria-pressed="false">${escHtml(DOMAIN_TITLES[dom] || dom)} (${domainCounts[dom] || 0})</button>`
    ),
  ].join("");

  const symbolTiles = symbolList
    .map(
      (sym) => `
      <button type="button" class="sym-tile" data-sym-id="${escHtml(sym.id)}" data-sym-domain="${escHtml(sym.domain)}" data-sym-search="${escHtml(`${sym.id} ${sym.label || ""} ${sym.domain}`.toLowerCase())}" data-copy="${escHtml(sym.id)}" title="Copy symbol ID: ${escHtml(sym.id)}">
        ${renderSymbolSvg(sym)}
        <span class="sym-id">${escHtml(sym.id)}</span>
      </button>`
    )
    .join("");

  const quickCliCode = `# Check local toolchain (Node 22+, Chrome, FFmpeg, agent CLIs)
npx impulse-video doctor

# Or install globally (\`impulse\` and \`impulse-video\` commands)
npm install -g impulse-video

# Install the agent skill via skills CLI
npx skills add zuboto-dev/impulse`;

  const buildCliCode = `# Build directly from any Markdown, HTML, or PDF report
npx impulse-video build \\
  --from ./report.pdf \\
  --out ./dist/demo \\
  --agent claude:opus:low \\
  --vibe punchy \\
  --tts local \\
  --critic self

# Extract an editable TopicSpec + report images first
npx impulse-video ingest --from ./report.html --out ./dist/topic.json

# Fast single-scene iteration (~20s, reuses cached audio & sibling scenes)
npx impulse-video build --input ./dist/topic.json --out ./dist/demo --scene s2

# Parallel batch render sharing 1 persistent Chrome QA pool
npx impulse-video batch --inputs ./topics --out ./dist/batch --concurrency 3 --critic self`;

  const localZeroCode = `# Point Impulse at Ollama (or any local OpenAI-compatible LLM server)
export IMPULSE_OLLAMA_URL=http://127.0.0.1:11434

# Optional: point at a local Kokoro / OpenAI-compatible neural TTS server
export IMPULSE_TTS_BASE_URL=http://127.0.0.1:8880/v1

npx impulse-video build \\
  --from ./README.md \\
  --out ./dist/local_demo \\
  --agent ollama:gemma4:12b \\
  --tts kokoro \\
  --critic self`;

  const exportCliCode = `# 60fps interactive browser slide deck (~0.01s, zero LLM calls)
npx impulse-video export --dir ./dist/demo --format slides

# Full HD 1080p MP4 — desktop 16:9 + vertical 9:16 Shorts
npx impulse-video export --dir ./dist/demo --format mp4 --viewport all --resolution 1080p --fps 30

# Looping 2-pass GIF preview & VP9 WebM
npx impulse-video export --dir ./dist/demo --format gif --max-sec 6
npx impulse-video export --dir ./dist/demo --format webm --viewport desktop --fps 30

# PowerPoint (.pptx with editable speaker notes) & Executive PDF
npx impulse-video export --dir ./dist/demo --format pptx --mode beats
npx impulse-video export --dir ./dist/demo --format pdf --mode scenes

# Export slides + 1080p MP4 (16:9 & 9:16) + PPTX + PDF together
npx impulse-video export --dir ./dist/demo --format all --resolution 1080p --fps 30 --workers 3`;

  const apiCode = `import {
  buildImpulseVideo,
  ingestReportToTopicSpec,
  exportImpulseSlides,
  exportImpulseVideo,
  exportImpulsePptx,
  exportImpulsePdf,
} from "impulse-video";

const outDir = "./dist/report_video";
const topic = await ingestReportToTopicSpec("./report.html", { maxFacts: 8 });

const built = await buildImpulseVideo(topic, {
  outDir,
  agent: "claude:sonnet:low",
  vibe: "punchy",
  tts: "local",
  critic: "self",
});

console.log("Verified:", built.verification.passed, built.outputs.playerHtml);

await exportImpulseSlides({ buildDir: outDir, outPath: \`\${outDir}/exports/slides.html\` });
await exportImpulsePptx({ buildDir: outDir, outPath: \`\${outDir}/exports/deck.pptx\`, mode: "beats" });`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Documentation — Impulse v${escHtml(version)}</title>
  <link rel="icon" type="image/svg+xml" href="../icon.svg" />
  <link rel="icon" type="image/png" href="${faviconUri}" />
  <meta name="description" content="Complete Impulse v${escHtml(version)} documentation: AI agent setup, CLI reference, local $0 models & TTS, 9 visual worlds, 11 native multi-ratio formats, 47 offline symbols, exports, and JavaScript/TypeScript API." />
  <link rel="canonical" href="${escHtml(docsCanonical)}" />
  <script>
    (function () {
      try {
        var saved = localStorage.getItem("impulse_site_theme");
        if (saved === "dark" || (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
          document.documentElement.classList.add("dark");
        }
      } catch (e) {}
    })();
  </script>
  <style>
    :root {
      --bg: #f6f5f1;
      --surface: #ffffff;
      --tint: #efede8;
      --ink: #121518;
      --mute: #525963;
      --faint: #6c737f;
      --rule: rgba(18, 21, 24, 0.055);
      --rule-strong: rgba(18, 21, 24, 0.10);
      --accent: #0f766e;
      --accent-hover: #0d645d;
      --accent-ink: #ffffff;
      --accent-soft: rgba(15, 118, 110, 0.09);
      --elev: 0 12px 34px rgba(18, 21, 24, 0.055), 0 1px 2px rgba(18, 21, 24, 0.03);
      --sans: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", "Segoe UI", system-ui, sans-serif;
      --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    }
    html.dark {
      --bg: #080b10;
      --surface: #0f141d;
      --tint: #151c28;
      --ink: #f1f5f9;
      --mute: #9ca8ba;
      --faint: #7c899d;
      --rule: rgba(255, 255, 255, 0.05);
      --rule-strong: rgba(255, 255, 255, 0.095);
      --accent: #00d9a3;
      --accent-hover: #34ebbc;
      --accent-ink: #071312;
      --accent-soft: rgba(0, 217, 163, 0.12);
      --elev: 0 22px 54px rgba(0, 0, 0, 0.45), 0 1px 0 rgba(255, 255, 255, 0.045) inset;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; color-scheme: light; }
    html.dark { color-scheme: dark; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      font-size: 15.5px;
      line-height: 1.62;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
      overflow-x: clip;
    }
    ::selection { background: var(--accent-soft); color: var(--ink); }
    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; }
    code {
      font-family: var(--mono);
      font-size: 0.85em;
      padding: 1px 5px;
      border-radius: 5px;
      background: color-mix(in srgb, var(--ink) 6%, transparent);
      color: var(--ink);
    }
    pre code { padding: 0; background: transparent; border-radius: 0; font-size: 0.81rem; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .ui-ico { display: block; flex: 0 0 auto; }

    /* ── Header ─────────────────────────────────────────────────────── */
    .topnav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: color-mix(in srgb, var(--bg) 90%, transparent);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--rule);
    }
    .topnav-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 24px;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      font-weight: 650;
      font-size: 0.98rem;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .brand-ver {
      font-family: var(--mono);
      font-size: 0.7rem;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 5px;
      background: var(--accent-soft);
      color: var(--accent);
      margin-left: 2px;
    }
    .nav-right { display: flex; align-items: center; gap: 4px; }
    .nav-links { display: flex; align-items: center; gap: 2px; }
    .nav-links a {
      padding: 6px 10px;
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--mute);
      border-radius: 6px;
      white-space: nowrap;
      transition: color 140ms ease, background-color 140ms ease;
    }
    .nav-links a:hover { color: var(--ink); background: var(--tint); }
    .nav-links a.active { color: var(--accent); background: var(--accent-soft); font-weight: 600; }
    .theme-btn {
      width: 34px;
      height: 34px;
      margin-left: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--mute);
      cursor: pointer;
      transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease, transform 120ms var(--ease-out);
    }
    .theme-btn:hover { color: var(--ink); background: var(--tint); border-color: var(--rule); }
    .theme-btn:active { transform: scale(0.96); }
    .ico-sun { display: none; }
    html.dark .ico-sun { display: inline-flex; }
    html.dark .ico-moon { display: none; }

    /* ── Docs Shell ─────────────────────────────────────────────────── */
    .docs-shell {
      max-width: 1120px;
      margin: 0 auto;
      padding: 36px 24px 64px;
      display: grid;
      grid-template-columns: 224px minmax(0, 1fr);
      gap: 48px;
      align-items: start;
    }

    /* Sticky Sidebar TOC */
    .docs-sidebar {
      position: sticky;
      top: 80px;
      max-height: calc(100vh - 104px);
      overflow-y: auto;
      padding-right: 8px;
    }
    .toc-group { margin-bottom: 20px; }
    .toc-group-label {
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--faint);
      margin: 0 0 8px 10px;
    }
    .toc-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .toc-list a {
      display: block;
      padding: 5px 10px;
      border-radius: 6px;
      font-size: 0.84rem;
      color: var(--mute);
      transition: color 140ms ease, background-color 140ms ease;
    }
    .toc-list a:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 4%, transparent); }
    .toc-list a.active {
      color: var(--accent);
      background: var(--accent-soft);
      font-weight: 600;
    }

    /* Mobile Jump Bar */
    .mobile-toc {
      display: none;
      margin-bottom: 24px;
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
    }
    .mobile-toc summary {
      padding: 11px 16px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--ink);
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .mobile-toc summary::-webkit-details-marker { display: none; }
    .mobile-toc-links {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0 14px 14px;
    }
    .mobile-toc-links a {
      font-size: 0.8rem;
      padding: 5px 10px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ink) 6%, transparent);
      color: var(--ink);
    }

    /* Main Content Column */
    .docs-main {
      min-width: 0;
      max-width: 820px;
    }
    .docs-hero {
      padding-bottom: 32px;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      font-weight: 550;
      color: var(--mute);
      margin-bottom: 18px;
      transition: color 140ms ease;
    }
    .back-link:hover { color: var(--accent); }
    .docs-hero h1 {
      margin: 0 0 12px;
      font-size: clamp(2rem, 4vw, 2.85rem);
      font-weight: 790;
      letter-spacing: -0.036em;
      line-height: 1.06;
      color: var(--ink);
    }
    .docs-lead {
      margin: 0 0 22px;
      max-width: 60ch;
      font-size: 1.04rem;
      color: var(--mute);
      line-height: 1.58;
    }
    .meta-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .meta-pill {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 6px;
      background: var(--surface);
      box-shadow: var(--elev);
      font-family: var(--mono);
      font-size: 0.74rem;
      color: var(--mute);
    }
    .meta-pill strong { color: var(--ink); font-weight: 650; margin-right: 4px; }

    /* Sections */
    .doc-sec {
      position: relative;
      padding-top: 44px;
      margin-top: 44px;
      scroll-margin-top: 76px;
    }
    .doc-sec::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, var(--rule) 0%, var(--rule) 75%, transparent 100%);
    }
    .doc-sec h2 {
      margin: 0 0 10px;
      font-size: 1.48rem;
      font-weight: 740;
      letter-spacing: -0.028em;
      line-height: 1.18;
      color: var(--ink);
    }
    .doc-sec h3 {
      margin: 26px 0 10px;
      font-size: 1.02rem;
      font-weight: 660;
      letter-spacing: -0.015em;
      color: var(--ink);
    }
    .doc-sec p {
      margin: 0 0 14px;
      color: var(--mute);
    }
    .doc-sec p strong { color: var(--ink); font-weight: 620; }

    /* Copy Buttons */
    .copy-btn {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 27px;
      padding: 0 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ink) 6%, transparent);
      color: var(--mute);
      font-size: 0.74rem;
      font-weight: 550;
      cursor: pointer;
      white-space: nowrap;
      flex: 0 0 auto;
      transition: color 140ms ease, background-color 140ms ease, transform 120ms var(--ease-out);
    }
    .copy-btn:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 11%, transparent); }
    .copy-btn:active { transform: scale(0.97); }
    .copy-btn.copied { color: var(--accent); background: var(--accent-soft); }
    .copy-ico-ok { display: none; }
    .copy-btn.copied .copy-ico-def { display: none; }
    .copy-btn.copied .copy-ico-ok { display: inline-flex; }

    /* Prompt Cards */
    .prompt-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin: 18px 0 8px;
    }
    .prompt-card {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .prompt-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.8rem;
      font-weight: 640;
      color: var(--mute);
    }
    .prompt-card-quote {
      margin: 0;
      font-size: 0.96rem;
      font-weight: 560;
      line-height: 1.5;
      color: var(--ink);
      flex: 1 1 auto;
    }
    .prompt-card-foot {
      font-size: 0.75rem;
      color: var(--faint);
    }

    /* Code Cards */
    .code-card {
      margin: 16px 0 20px;
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow: hidden;
    }
    .code-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px 8px 16px;
      border-bottom: 1px solid var(--rule);
      font-family: var(--mono);
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--faint);
    }
    .code-card pre {
      margin: 0;
      padding: 14px 16px 16px;
      overflow-x: auto;
      line-height: 1.62;
      color: var(--ink);
    }

    /* Seamless Data Tables */
    .doc-table-wrap {
      margin: 16px 0 20px;
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow-x: auto;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      min-width: 520px;
    }
    .doc-table th {
      text-align: left;
      padding: 11px 14px;
      font-family: var(--mono);
      font-size: 0.71rem;
      font-weight: 650;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--faint);
      border-bottom: 1px solid var(--rule);
      white-space: nowrap;
    }
    .doc-table td {
      padding: 10px 14px;
      border-bottom: 1px solid var(--rule);
      color: var(--mute);
      vertical-align: top;
    }
    .doc-table tr:last-child td { border-bottom: 0; }
    .doc-table td strong { color: var(--ink); font-weight: 600; }
    .tag-pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 5px;
      font-family: var(--mono);
      font-size: 0.71rem;
      font-weight: 600;
      background: var(--accent-soft);
      color: var(--accent);
      white-space: nowrap;
    }

    /* Prerequisites / Vibe / Shortcuts Compact Grids */
    .info-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin: 16px 0 20px;
    }
    .info-card {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      padding: 16px;
    }
    .info-card-kicker {
      font-family: var(--mono);
      font-size: 0.7rem;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 4px;
    }
    .info-card h4 {
      margin: 0 0 6px;
      font-size: 0.92rem;
      font-weight: 650;
      color: var(--ink);
    }
    .info-card p {
      margin: 0;
      font-size: 0.81rem;
      line-height: 1.5;
      color: var(--mute);
    }

    /* Visual Worlds Grid */
    .theme-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin: 14px 0 20px;
    }
    .theme-card {
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .theme-swatch {
      height: 44px;
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--rule);
    }
    .swatch-dots { display: inline-flex; gap: 6px; }
    .swatch-dots i {
      display: block;
      width: 11px;
      height: 11px;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.14);
    }
    .swatch-badge {
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 650;
      opacity: 0.78;
    }
    .theme-body { padding: 12px 14px 14px; }
    .theme-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
      flex-wrap: wrap;
    }
    .theme-head h4 { margin: 0; font-size: 0.88rem; font-weight: 650; color: var(--ink); }
    .copy-chip {
      appearance: none;
      border: 0;
      padding: 0;
      background: transparent;
      cursor: pointer;
    }
    .copy-chip code {
      font-size: 0.72rem;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .copy-chip:hover code { background: var(--accent-soft); color: var(--accent); }
    .copy-chip.copied code { background: var(--accent); color: var(--accent-ink); }
    .theme-body p { margin: 0; font-size: 0.79rem; line-height: 1.48; color: var(--mute); }

    /* Interactive 47-Symbol Catalog */
    .sym-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin: 14px 0;
    }
    .sym-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .sym-filter {
      appearance: none;
      border: 0;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ink) 5%, transparent);
      color: var(--mute);
      padding: 5px 10px;
      font-size: 0.76rem;
      font-weight: 560;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .sym-filter:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 9%, transparent); }
    .sym-filter.active { background: var(--accent-soft); color: var(--accent); font-weight: 640; }
    .sym-search-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 0 11px;
      height: 32px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--rule);
      box-shadow: var(--elev);
      color: var(--faint);
      min-width: 190px;
    }
    .sym-search {
      border: 0;
      outline: 0;
      background: transparent;
      color: var(--ink);
      font-family: inherit;
      font-size: 0.8rem;
      width: 100%;
    }
    .sym-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
      gap: 10px;
    }
    .sym-tile {
      appearance: none;
      border: 1px solid var(--rule);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: var(--elev);
      padding: 13px 10px 11px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      color: var(--ink);
      transition: transform 120ms var(--ease-out), background-color 140ms ease, border-color 140ms ease;
    }
    .sym-tile:hover {
      background: color-mix(in srgb, var(--accent) 7%, var(--surface));
      transform: translateY(-1px);
    }
    .sym-tile.copied {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 40%, transparent);
    }
    .sym-tile[hidden] { display: none; }
    .sym-svg .s { stroke: var(--ink); stroke-width: 1.65; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .sym-svg .sf { fill: var(--ink); stroke: none; }
    .sym-svg .a { stroke: var(--accent); stroke-width: 1.75; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .sym-svg .af { fill: var(--accent); stroke: none; }
    .sym-svg .f { fill: color-mix(in srgb, var(--accent) 18%, transparent); stroke: none; }
    .sym-id {
      font-family: var(--mono);
      font-size: 0.69rem;
      color: var(--mute);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .sym-tile.copied .sym-id { color: var(--accent); font-weight: 650; }
    .sym-empty {
      margin: 14px 0 0;
      font-size: 0.84rem;
      color: var(--faint);
      display: none;
    }

    /* Callout Note */
    .callout {
      margin: 18px 0;
      padding: 14px 18px;
      border-radius: 10px;
      background: var(--surface);
      border: 1px solid var(--rule);
      box-shadow: var(--elev);
      font-size: 0.86rem;
      color: var(--mute);
    }
    .callout strong { color: var(--ink); }

    /* Keyboard Key Chips */
    kbd {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 5px;
      font-family: var(--mono);
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--ink);
      background: color-mix(in srgb, var(--ink) 7%, transparent);
    }

    /* Footer */
    .site-footer {
      position: relative;
      max-width: 1120px;
      margin: 40px auto 0;
      padding: 28px 24px 44px;
      font-size: 0.84rem;
      color: var(--mute);
    }
    .site-footer::before {
      content: "";
      position: absolute;
      top: 0;
      left: 24px;
      right: 24px;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--rule) 14%, var(--rule) 86%, transparent);
    }
    .footer-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .footer-links { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .footer-links a:hover { color: var(--ink); }

    /* Responsive */
    @media (max-width: 920px) {
      .docs-shell {
        grid-template-columns: 1fr;
        gap: 0;
        padding-top: 24px;
      }
      .docs-sidebar { display: none; }
      .mobile-toc { display: block; }
      .info-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .topnav-inner, .docs-shell, .site-footer { padding-left: 16px; padding-right: 16px; }
      .hide-sm { display: none; }
      .nav-links a { padding: 6px 7px; font-size: 0.8rem; }
      .prompt-grid, .theme-grid { grid-template-columns: 1fr; }
      .sym-grid { grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); }
    }
  </style>
</head>
<body>
  <header class="topnav">
    <div class="topnav-inner">
      <a class="brand" href="../">
        ${uiIcon("brand")}
        <span>Impulse</span>
        <span class="brand-ver">v${escHtml(version)}</span>
      </a>
      <div class="nav-right">
        <nav class="nav-links" aria-label="Primary navigation">
          <a href="../#examples">Examples</a>
          <a href="../#story" class="hide-sm">How it works</a>
          <a href="../#exports" class="hide-sm">Exports</a>
          <a href="./" class="active" aria-current="page">Docs</a>
          <a href="${escHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="hide-sm">GitHub</a>
        </nav>
        <button type="button" class="theme-btn" id="themeToggle" aria-label="Toggle dark mode" title="Toggle light or dark mode">
          <span class="ico-moon">${uiIcon("moon")}</span>
          <span class="ico-sun">${uiIcon("sun")}</span>
        </button>
      </div>
    </div>
  </header>

  <div class="docs-shell">
    <aside class="docs-sidebar" aria-label="Documentation sections">
      <div class="toc-group">
        <div class="toc-group-label">Start</div>
        <ul class="toc-list">
          <li><a href="#quickstart">Quick start</a></li>
          <li><a href="#install">CLI &amp; prerequisites</a></li>
        </ul>
      </div>
      <div class="toc-group">
        <div class="toc-group-label">Create</div>
        <ul class="toc-list">
          <li><a href="#build">Build &amp; ingest</a></li>
          <li><a href="#models">Models &amp; $0 local</a></li>
          <li><a href="#worlds">Visual worlds &amp; vibe</a></li>
          <li><a href="#formats">11 native formats</a></li>
        </ul>
      </div>
      <div class="toc-group">
        <div class="toc-group-label">Deliver</div>
        <ul class="toc-list">
          <li><a href="#exports">Exports &amp; decks</a></li>
          <li><a href="#shortcuts">Slide deck controls</a></li>
          <li><a href="#symbols">47 offline symbols</a></li>
        </ul>
      </div>
      <div class="toc-group">
        <div class="toc-group-label">Extend</div>
        <ul class="toc-list">
          <li><a href="#api">JS / TS API</a></li>
          <li><a href="#outputs">Outputs &amp; CSP</a></li>
        </ul>
      </div>
    </aside>

    <main class="docs-main">
      <details class="mobile-toc">
        <summary>On this page <span>&#9662;</span></summary>
        <div class="mobile-toc-links">
          <a href="#quickstart">Quick start</a>
          <a href="#install">CLI</a>
          <a href="#build">Build</a>
          <a href="#models">Models &amp; $0 local</a>
          <a href="#worlds">Worlds</a>
          <a href="#formats">11 Formats</a>
          <a href="#exports">Exports</a>
          <a href="#shortcuts">Shortcuts</a>
          <a href="#symbols">47 Symbols</a>
          <a href="#api">API</a>
          <a href="#outputs">Outputs</a>
        </div>
      </details>

      <header class="docs-hero">
        <a class="back-link" href="../">${uiIcon("arrowLeft")}<span>Back to live showcase</span></a>
        <h1>Impulse Documentation</h1>
        <p class="docs-lead">Zero-dependency HTML5, inline SVG, Canvas2D, and media short-form explainer video &amp; 60fps browser slide-deck engine for AI agents and native 16:9 / 4:3 / 9:16 playback.</p>
        <div class="meta-strip">
          <span class="meta-pill"><strong>Apache-2.0</strong></span>
          <span class="meta-pill"><strong>0</strong> npm deps</span>
          <span class="meta-pill"><strong>Node</strong> &ge; 22</span>
          <span class="meta-pill"><strong>${NATIVE_FORMAT_IDS.length}</strong> multi-ratio formats</span>
          <span class="meta-pill"><strong>${themeEntries.length}</strong> visual worlds</span>
          <span class="meta-pill"><strong>${symbolList.length}</strong> offline symbols</span>
        </div>
      </header>

      <!-- 1. Quick Start -->
      <section id="quickstart" class="doc-sec">
        <h2>Quick start with your AI agent</h2>
        <p>Impulse ships as an agent skill. Paste either prompt into <strong>Claude Code, Codex, Gemini CLI, Cursor, or Antigravity</strong> — no CLI flags to memorize.</p>
        <div class="prompt-grid">
          <div class="prompt-card">
            <div class="prompt-card-head">
              <span>1. Install the skill</span>
              <button type="button" class="copy-btn" data-copy="${escHtml(installPrompt)}" aria-label="Copy install prompt">
                <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
                <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
                <span class="copy-lbl">Copy</span>
              </button>
            </div>
            <p class="prompt-card-quote">&ldquo;Install the Impulse skill from <code>github.com/zuboto-dev/impulse</code>.&rdquo;</p>
            <div class="prompt-card-foot">Loads the skill instructions and CLI workflow automatically.</div>
          </div>

          <div class="prompt-card">
            <div class="prompt-card-head">
              <span>2. Turn any doc into a short</span>
              <button type="button" class="copy-btn" data-copy="${escHtml(buildPrompt)}" aria-label="Copy build prompt">
                <span class="copy-ico copy-ico-def">${uiIcon("copy")}</span>
                <span class="copy-ico copy-ico-ok">${uiIcon("check")}</span>
                <span class="copy-lbl">Copy</span>
              </button>
            </div>
            <p class="prompt-card-quote">&ldquo;Turn <code>./report.pdf</code> into a 60-second Impulse video, then export slides and a 1080p MP4.&rdquo;</p>
            <div class="prompt-card-foot">Works with PDF, Markdown, HTML, or plain notes.</div>
          </div>
        </div>
      </section>

      <!-- 2. CLI & Prerequisites -->
      <section id="install" class="doc-sec">
        <h2>CLI &amp; prerequisites</h2>
        <p>Use <code>npx impulse-video</code> with zero global install, or install globally to get both the <code>impulse</code> and <code>impulse-video</code> binaries. For CI pipelines and team repos, install the skill directly via <code>npx skills</code>.</p>
        ${codeBlock({ label: "Terminal · Install & Doctor", code: quickCliCode })}
        <div class="info-grid">
          <div class="info-card">
            <div class="info-card-kicker">RUNTIME</div>
            <h4>Node.js &ge; 22</h4>
            <p>Uses Node&rsquo;s native global <code>WebSocket</code> for headless Chrome CDP — zero external npm packages.</p>
          </div>
          <div class="info-card">
            <div class="info-card-kicker">RENDER &amp; AUDIO</div>
            <h4>Chrome + FFmpeg</h4>
            <p>Chrome/Chromium powers 3-viewport layout QA and exports; FFmpeg handles <code>-16 LUFS</code> voice and MP4/GIF muxing.</p>
          </div>
          <div class="info-card">
            <div class="info-card-kicker">OPTIONAL</div>
            <h4>Poppler for PDFs</h4>
            <p><code>pdftotext</code> and <code>pdfimages</code> let <code>--from ./report.pdf</code> extract text and embedded photographs cleanly.</p>
          </div>
        </div>
      </section>

      <!-- 3. Build & Ingest -->
      <section id="build" class="doc-sec">
        <h2>Build, ingest &amp; batch</h2>
        <p>Pass any <strong>Markdown (<code>.md</code>), HTML (<code>.html</code>), or PDF (<code>.pdf</code>)</strong> file to <code>--from</code>, or author a structured <code>topic.json</code>. Every scene runs through a Two-Pass Writers&rsquo; Room (<em>Story Architect</em> &rarr; <em>Cinematographer</em>), acoustic silence alignment, and a persistent 3-viewport Hybrid Chrome QA gate.</p>
        ${codeBlock({ label: "CLI · Build, Ingest & Iterate", code: buildCliCode })}

        <h3>Key flags &amp; environment variables</h3>
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead>
              <tr>
                <th>Flag / Env</th>
                <th>Values / Default</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>--from &lt;file&gt;</code></td>
                <td><code>.md | .html | .pdf | .txt</code></td>
                <td>Ingest a report directly into a verified video (including extracted figures/photos).</td>
              </tr>
              <tr>
                <td><code>--theme &lt;id&gt;</code></td>
                <td>9 worlds (auto if omitted)</td>
                <td>Locks backdrop material, palette, gauge metaphor, kinetic captions, and SFX profile.</td>
              </tr>
              <tr>
                <td><code>--vibe &lt;mode&gt;</code></td>
                <td><code>editorial</code> (default) | <code>punchy</code> | <code>doomscroll</code></td>
                <td>Dials cold-open energy, visual interrupt cadence, gauges, and kinetic caption intensity.</td>
              </tr>
              <tr>
                <td><code>--scene &lt;id&gt;</code></td>
                <td><code>s1</code>, <code>s2</code>, &hellip;</td>
                <td>Rebuilds one scene in ~20s while reusing cached narration and verified sibling scenes.</td>
              </tr>
              <tr>
                <td><code>--critic &lt;mode&gt;</code></td>
                <td><code>self</code> | <code>off</code> | <code>auto</code> | <code>claude-cli</code> | <code>codex-cli</code></td>
                <td>Stage 4B visual review of proof strips. Never calls silent paid Vision REST APIs.</td>
              </tr>
              <tr>
                <td><code>--tts &lt;provider&gt;</code></td>
                <td><code>openai</code> (default) | <code>kokoro</code> | <code>openai-compat</code> | <code>local</code></td>
                <td>Pluggable voiceover engine. Use <code>kokoro</code>, <code>openai-compat</code>, or <code>local</code> for $0 offline voice.</td>
              </tr>
              <tr>
                <td><code>--voice &lt;name&gt;</code></td>
                <td><code>cedar</code> / provider ID</td>
                <td>Select narrator voice (for example <code>cedar</code>, <code>marin</code>, or <code>af_heart</code> for Kokoro).</td>
              </tr>
              <tr>
                <td><code>IMPULSE_OLLAMA_URL</code></td>
                <td><code>http://127.0.0.1:11434</code></td>
                <td>Base URL for <code>ollama:*</code> and <code>local:*</code> OpenAI-compatible LLM inference.</td>
              </tr>
              <tr>
                <td><code>IMPULSE_TTS_BASE_URL</code></td>
                <td><code>http://127.0.0.1:8880/v1</code></td>
                <td>Base URL for <code>--tts kokoro</code> or <code>--tts openai-compat</code> local TTS servers.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 4. Models & Local $0 -->
      <section id="models" class="doc-sec">
        <h2>Models, voice &amp; $0 local setup</h2>
        <p>Impulse has pluggable adapters with <strong>zero silent fallbacks</strong>. Direct videos with local subscription CLIs, hosted APIs, or run completely offline at <strong>$0/video</strong> with Ollama and local neural TTS.</p>
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead>
              <tr>
                <th><code>--agent</code> Spec</th>
                <th>Backend</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>claude:opus:low</code> / <code>claude:sonnet:low</code></td>
                <td>Claude CLI</td>
                <td>Uses local authenticated CLI session.</td>
              </tr>
              <tr>
                <td><code>codex</code></td>
                <td>Codex CLI</td>
                <td>Uses local authenticated Codex CLI session.</td>
              </tr>
              <tr>
                <td><code>gemini:gemini-2.5-pro:low</code> / <code>gemini-cli:gemini-2.5-pro</code></td>
                <td>Gemini API / CLI</td>
                <td>Supports both Gemini CLI and <code>GEMINI_API_KEY</code>.</td>
              </tr>
              <tr>
                <td><code>anthropic:claude-opus-4-6</code></td>
                <td>Anthropic API</td>
                <td>Direct Messages API via <code>ANTHROPIC_API_KEY</code>.</td>
              </tr>
              <tr>
                <td><code>openai:gpt-4.1</code></td>
                <td>OpenAI API</td>
                <td>Direct Chat Completions via <code>OPENAI_API_KEY</code>.</td>
              </tr>
              <tr>
                <td><code>ollama:gemma4:12b</code> / <code>local:&lt;model&gt;</code></td>
                <td>Local OpenAI-compat</td>
                <td>Runs on Ollama, vLLM, or LM Studio at <strong>$0</strong>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        ${codeBlock({ label: "Terminal · $0 Offline Build", code: localZeroCode })}
      </section>

      <!-- 5. Visual Worlds & Vibe -->
      <section id="worlds" class="doc-sec">
        <h2>9 visual worlds &amp; vibe dial</h2>
        <p>Every world enforces a <strong>Theme-Tone Congruence Lock</strong> binding backdrop material, palette, gauge style, caption typography, SFX profile, and spoken register. Click any world ID to copy its <code>--theme</code> flag.</p>

        <h3>Precision material worlds</h3>
        <div class="theme-grid">
          ${precisionThemes.map(renderThemeCard).join("")}
        </div>

        <h3>Casual &amp; scroll-stopping worlds</h3>
        <div class="theme-grid">
          ${casualThemes.map(renderThemeCard).join("")}
        </div>

        <h3><code>--vibe</code> retention dial</h3>
        <div class="info-grid">
          <div class="info-card">
            <div class="info-card-kicker">--vibe editorial</div>
            <h4>Documentary clarity</h4>
            <p>Calm, high-trust pacing for executive briefs, technical specs, and deep explainers (default).</p>
          </div>
          <div class="info-card">
            <div class="info-card-kicker">--vibe punchy</div>
            <h4>Sharp cold-open hook</h4>
            <p>Faster beat rhythm, highlighted word-pop captions, and crisp pattern interrupts every 2–3 seconds.</p>
          </div>
          <div class="info-card">
            <div class="info-card-kicker">--vibe doomscroll</div>
            <h4>Shorts-native energy</h4>
            <p>Maximum scroll-stopping momentum with live reaction gauges, stamp slams, and lively SFX accents.</p>
          </div>
        </div>
      </section>

      <!-- 6. 11 Native Multi-Ratio Formats -->
      <section id="formats" class="doc-sec">
        <h2>11 native multi-ratio formats</h2>
        <p>Every scene rebuilds its coordinates natively for <strong>Desktop 16:9</strong> (<code>960&times;540</code>), <strong>Tablet 4:3</strong> (<code>768&times;576</code>), and <strong>Mobile 9:16</strong> (<code>540&times;960</code>) — never cropping a widescreen slide onto a phone. Opt-in <code>--mode open-world</code> is also available for custom spatial canvases.</p>
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead>
              <tr>
                <th>Format ID</th>
                <th>Modality</th>
                <th>16:9 &rarr; 9:16 Reflow</th>
                <th>Best For</th>
              </tr>
            </thead>
            <tbody>
              ${formatsRows}
            </tbody>
          </table>
        </div>
      </section>

      <!-- 7. Exports -->
      <section id="exports" class="doc-sec">
        <h2>Exports &amp; decks</h2>
        <p>Build once, then export locally with <strong>zero additional LLM calls</strong>. Browser slide decks compile in ~0.01s; PowerPoint (<code>.pptx</code>) and Executive <code>.pdf</code> decks build in under a second; Full HD <code>1080p</code> MP4s render deterministically through parallel Chrome tabs into BT.709 H.264 + AAC.</p>
        ${codeBlock({ label: "CLI · Multi-Format Export", code: exportCliCode })}
      </section>

      <!-- 8. Slide Deck Controls -->
      <section id="shortcuts" class="doc-sec">
        <h2>Browser slide deck controls</h2>
        <p><code>slides.html</code> opens in manual-first Keynote-style beat stepping (<code>mode: "beat"</code>): each beat animates cleanly and holds while ambient 60fps Canvas2D physics and Ken Burns photo motion stay alive.</p>
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead>
              <tr>
                <th>Input / Key</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Click stage</strong> · <kbd>Space</kbd> · <kbd>&rarr;</kbd></td>
                <td>Advance to the next motion beat (or next slide)</td>
              </tr>
              <tr>
                <td><kbd>&larr;</kbd></td>
                <td>Step back to the previous beat (or previous slide)</td>
              </tr>
              <tr>
                <td><kbd>Shift</kbd>+<kbd>&rarr;</kbd> / <kbd>&larr;</kbd></td>
                <td>Jump directly to next or previous slide (<kbd>0</kbd>–<kbd>9</kbd> jumps by index)</td>
              </tr>
              <tr>
                <td><kbd>B</kbd> · <kbd>P</kbd> · <kbd>R</kbd></td>
                <td>Toggle manual Beat vs. Live Present (<kbd>B</kbd>), Auto-Play (<kbd>P</kbd>), Replay slide (<kbd>R</kbd>)</td>
              </tr>
              <tr>
                <td><kbd>V</kbd> · <kbd>C</kbd> · <kbd>M</kbd></td>
                <td>Toggle Voiceover (<kbd>V</kbd>), kinetic Captions (<kbd>C</kbd>), and subtle SFX (<kbd>M</kbd>)</td>
              </tr>
              <tr>
                <td><kbd>S</kbd> · <kbd>G</kbd> · <kbd>N</kbd> · <kbd>L</kbd> · <kbd>F</kbd></td>
                <td>Filmstrip (<kbd>S</kbd>), Grid (<kbd>G</kbd>), Speaker Notes (<kbd>N</kbd>), Laser (<kbd>L</kbd>), Fullscreen (<kbd>F</kbd>)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 9. 47 Offline Symbols -->
      <section id="symbols" class="doc-sec">
        <h2>${symbolList.length} offline vector symbols</h2>
        <p>Built-in Apache-2.0 <code>24&times;24</code> icons rendered via <code>api.symbol(svg, id, opts)</code> alongside transparent hero cutouts (<code>api.cutout</code>) and Ken Burns photography cards (<code>api.photoCard</code>). Click any tile to copy its exact ID.</p>

        <div class="sym-controls">
          <div class="sym-filters" role="group" aria-label="Filter symbols by domain">
            ${symbolFilterBtns}
          </div>
          <label class="sym-search-wrap" aria-label="Search symbols">
            ${uiIcon("search")}
            <input id="symSearch" class="sym-search" type="search" placeholder="Filter ${symbolList.length} symbols..." autocomplete="off" />
          </label>
        </div>

        <div id="symGrid" class="sym-grid">
          ${symbolTiles}
        </div>
        <p id="symEmpty" class="sym-empty">No symbols match that filter.</p>
      </section>

      <!-- 10. Programmatic API -->
      <section id="api" class="doc-sec">
        <h2>JavaScript &amp; TypeScript API</h2>
        <p>Impulse ships pure ES modules with complete per-subpath TypeScript declarations (18 <code>.d.ts</code> files).</p>
        ${codeBlock({ label: "ESM · Build & Export Programmatically", code: apiCode })}
        <p>Available subpath exports: <code>impulse-video/themes</code>, <code>impulse-video/symbols</code>, <code>impulse-video/motion-kit</code>, <code>impulse-video/ingest</code>, <code>impulse-video/exporter-slides</code>, <code>impulse-video/exporter-video</code>, <code>impulse-video/exporter-deck</code>, <code>impulse-video/chrome-gate</code>, and <code>impulse-video/batch-runner</code>.</p>
      </section>

      <!-- 11. Outputs & CSP -->
      <section id="outputs" class="doc-sec">
        <h2>Build outputs &amp; offline CSP</h2>
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead>
              <tr>
                <th>Artifact</th>
                <th>What it contains</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>player.html</code></td>
                <td>Standalone responsive HTML5 + SVG + Canvas2D player (<code>Auto / 16:9 / 4:3 / 9:16</code>, SFX, speed, X-Ray).</td>
              </tr>
              <tr>
                <td><code>slides.html</code></td>
                <td>60fps manual-step interactive Browser Slide Deck created by <code>export --format slides</code>.</td>
              </tr>
              <tr>
                <td><code>narration.mp3</code></td>
                <td>Broadcast <code>-16 LUFS</code> speech track aligned with acoustic silence clamping (0 pause leaks).</td>
              </tr>
              <tr>
                <td><code>pharos_embed.json</code></td>
                <td>Drop-in <code>{ css, markup, script }</code> fragment for embedding inside any report or web app.</td>
              </tr>
              <tr>
                <td><code>desktop_3up.jpg</code> / <code>mobile_3up.jpg</code></td>
                <td>Dual-viewport Headless Chrome visual proof strips for quick human or Stage 4B inspection.</td>
              </tr>
              <tr>
                <td><code>thumbnail_16x9.jpg</code> / <code>9x16.jpg</code></td>
                <td>Theme-native <code>1280&times;720</code> and <code>720&times;1280</code> cover posters generated automatically.</td>
              </tr>
              <tr>
                <td><code>manifest.json</code></td>
                <td>Chrome QA collision counts plus per-stage latency, throughput, and cost telemetry.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="callout">
          <strong>Zero external network requests by default.</strong> Generated <code>player.html</code>, <code>slides.html</code>, and <code>pharos_embed.json</code> load zero remote fonts or CDNs and never place literal URLs inside <code>&lt;script&gt;</code> or SVG namespaces. Under strict <code>Content-Security-Policy</code> headers, allow the bundled inline script/style via CSP hashes, nonces, or <code>'unsafe-inline'</code>.
        </div>
      </section>
    </main>
  </div>

  <footer class="site-footer">
    <div class="footer-bar">
      <div>Impulse v${escHtml(version)} &middot; Apache-2.0 License</div>
      <nav class="footer-links" aria-label="Footer links">
        <a href="../">Showcase</a>
        <a href="./">Docs</a>
        <a href="${escHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${escHtml(githubUrl)}/issues" target="_blank" rel="noopener noreferrer">Issues</a>
        <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">License</a>
      </nav>
    </div>
  </footer>

  <div id="liveAnnounce" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></div>

  <script>
    (function () {
      var liveAnnounce = document.getElementById("liveAnnounce");
      function announce(msg) { if (liveAnnounce) liveAnnounce.textContent = msg; }

      // Theme toggle (shared with main showcase page)
      var themeToggle = document.getElementById("themeToggle");
      if (themeToggle) {
        themeToggle.addEventListener("click", function () {
          var nextDark = !document.documentElement.classList.contains("dark");
          document.documentElement.classList.toggle("dark", nextDark);
          try { localStorage.setItem("impulse_site_theme", nextDark ? "dark" : "light"); } catch (e) {}
          announce(nextDark ? "Dark mode enabled." : "Light mode enabled.");
        });
      }

      // Copy buttons, theme chips, and symbol tiles
      function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          return navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
        }
        fallbackCopy(text);
        return Promise.resolve();
      }
      function fallbackCopy(text) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
      }

      document.querySelectorAll("[data-copy]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var text = btn.getAttribute("data-copy") || "";
          if (!text) return;
          copyText(text).then(function () {
            btn.classList.add("copied");
            var lbl = btn.querySelector(".copy-lbl");
            var prev = lbl ? lbl.textContent : null;
            if (lbl) lbl.textContent = "Copied";
            announce("Copied " + text);
            setTimeout(function () {
              btn.classList.remove("copied");
              if (lbl && prev !== null) lbl.textContent = prev;
            }, 1400);
          });
        });
      });

      // Symbol filter + live search
      var activeDomain = "all";
      var symSearch = document.getElementById("symSearch");
      var symTiles = Array.prototype.slice.call(document.querySelectorAll(".sym-tile"));
      var symEmpty = document.getElementById("symEmpty");

      function updateSymbolGrid() {
        var q = (symSearch ? symSearch.value : "").trim().toLowerCase();
        var visible = 0;
        for (var i = 0; i < symTiles.length; i++) {
          var tile = symTiles[i];
          var domMatch = activeDomain === "all" || tile.getAttribute("data-sym-domain") === activeDomain;
          var qMatch = !q || (tile.getAttribute("data-sym-search") || "").indexOf(q) !== -1;
          var show = domMatch && qMatch;
          tile.hidden = !show;
          if (show) visible++;
        }
        if (symEmpty) symEmpty.style.display = visible === 0 ? "block" : "none";
      }

      document.querySelectorAll(".sym-filter").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeDomain = btn.getAttribute("data-sym-domain") || "all";
          document.querySelectorAll(".sym-filter").forEach(function (b) {
            var on = b === btn;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", on ? "true" : "false");
          });
          updateSymbolGrid();
        });
      });
      if (symSearch) {
        symSearch.addEventListener("input", updateSymbolGrid);
      }

      // Sidebar TOC active scroll-spy
      var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc-list a"));
      var sections = tocLinks.map(function (a) {
        var id = (a.getAttribute("href") || "").replace(/^#/, "");
        return { link: a, el: document.getElementById(id) };
      }).filter(function (s) { return Boolean(s.el); });

      function updateToc() {
        var y = window.scrollY + 120;
        var current = sections[0];
        for (var i = 0; i < sections.length; i++) {
          if (sections[i].el.offsetTop <= y) current = sections[i];
        }
        for (var j = 0; j < sections.length; j++) {
          sections[j].link.classList.toggle("active", sections[j] === current);
        }
      }
      if (sections.length) {
        window.addEventListener("scroll", updateToc, { passive: true });
        updateToc();
      }
    })();
  </script>
</body>
</html>
`;
}
