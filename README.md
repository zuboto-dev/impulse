# Impulse

**Zero-dependency, Apache-2.0 HTML5 + inline SVG + Canvas2D + practical media short-form explainer video and 60fps browser slide-deck engine** built for AI agents and native multi-screen playback (**Desktop `16:9` · Tablet `4:3` · Mobile `9:16`**).

> **Apache-2.0 · 0 Runtime npm Dependencies · Node.js `>= 22` · Zero External URLs by Default · 11 Native Multi-Ratio Formats · 9 Cohesive Visual Worlds · 47 Offline Vector Symbols**

Build verified, broadcast-grade explainer videos from structured topic specs or directly from **Markdown (`.md`)**, **HTML (`.html`)**, or **PDF (`.pdf`)** reports — then export them into an interactive **60fps Browser Slide Deck (`slides.html`)**, **Full HD `1080p` MP4 (`16:9` & `9:16`)**, **VP9 WebM**, **2-pass GIF**, **zero-dependency PowerPoint (`.pptx`) with Speaker Notes**, or a print-ready **Executive `.pdf` deck**.

**Live Showcase:** [https://impulse.zuboto.com](https://impulse.zuboto.com) · **Docs:** [https://impulse.zuboto.com/docs/](https://impulse.zuboto.com/docs/) · **Source:** [github.com/zuboto-dev/impulse](https://github.com/zuboto-dev/impulse)

---

## Why Impulse?

- **Zero Runtime Dependencies & Self-Contained Offline Output:** Pure Node.js `>= 22` ES modules with per-subpath TypeScript declarations (`types/index.d.ts` + 18 `types/*.d.ts` files). By default, generated standalone `player.html`, `slides.html`, and `pharos_embed.json` bundles make zero external CDN requests, load zero remote fonts, and contain zero literal `http://` or `https://` URLs inside `<script>` or SVG namespaces *(caller-supplied `--audio-src` / `--asset-url` overrides may point to custom media paths; under strict `Content-Security-Policy` headers, authorize embedded inline `<script>`, `<style>`, and inline `style` attributes via CSP hashes, nonces, or `'unsafe-inline'`)*.
- **10× Fast Declarative Engine (`--fast` & `impulse audio-daemon`):** Compiles compact ~550-token semantic Scene Specs deterministically into 60fps 11-format multi-ratio scenes while overlapping narration synthesis, alignment, and streaming Chrome QA — dropping cold-cache builds from `5–8 min` (`$1.10` API-equiv) down to **`~47–74 s` (`$0.16` API-equiv, `0` repairs, `0/0/0` QA)** while keeping full imperative `--author-mode code` available for bespoke custom shaders and scenes.
- **Instant 60fps Browser Slide Deck (`impulse export --format slides`):** Compiles any Impulse video in `~0.01s` into a self-contained Keynote / Google Slides presentation (`slides.html`) preserving **100% Retina vector sharpness and live 60fps Canvas2D + SVG + Ken Burns photo motion** with manual-first motion beat stepping.
- **Full HD `1080p` Multi-Format Export (`mp4 | webm | gif | pptx | pdf | all`):** Deterministic parallel-tab Headless Chrome capture at `deviceScaleFactor: 2` + lossless PNG frames into BT.709 `yuv420p` H.264 + AAC **`1920×1080` (`16:9`)** and **`1080×1920` (`9:16`)** MP4s, plus zero-dependency OOXML PowerPoint (`.pptx` with Speaker Notes) and Executive `.pdf` decks in `< 1s`.
- **Direct Report Ingestion (`impulse ingest` & `impulse build --from`):** Ingest any `.md`, `.html`, or `.pdf` report directly to extract quantitative KPIs, tables, theme hints, and real local/base64/PDF images wired straight into `api.photoCard(...)` and `api.cutout(...)`.
- **Two-Pass Writers' Room, Anti-Slop Gates & Persistent 3-Viewport Hybrid Chrome QA:** Separates *Story Architect* and *Cinematographer* passes, enforces Dual-Coding (every critical metric spoken AND shown on screen), verifies **`0/0/0`** Desktop/Tablet/Mobile layout collisions + `0` broken images + `0` subtitle pause leaks via a single persistent Chrome pool, and supports optional Stage 4B Vision Film Critic review (`--critic self` for manual proof-strip review, `--critic off` to disable, or `--critic auto` for local authenticated CLIs — zero silent paid Vision REST APIs).
- **True Multi-Agent & `$0` Local Model Parity:** Native adapters for **Claude CLI**, **Codex CLI**, **Gemini API / CLI**, **Anthropic API**, **OpenAI API**, and **Ollama / local OpenAI-compatible servers** (`$0` local parity) with zero silent fallbacks.

---

## Install

```bash
# Run immediately via npx (zero global install)
npx impulse-video doctor

# Or install globally (`impulse` and `impulse-video` binaries)
npm install -g impulse-video
impulse --version
```

*(From a local git clone, substitute `node bin/impulse.mjs` for `impulse`.)*

### Prerequisites
- **Node.js `>= 22.0.0`** *(uses Node's native global `WebSocket` for Chrome CDP)*
- **Google Chrome or Chromium** (for 3-viewport Hybrid Chrome QA and MP4/PPTX/PDF export)
- **FFmpeg & FFprobe** (for `-16 LUFS` narration normalization and MP4/WebM/GIF muxing)
- **Poppler (`pdftotext`, `pdfimages`)** *(optional — needed only for PDF report ingestion)*
- **Authoring LLM backend:** at least one of `claude`, `codex`, `gemini`, an API key, or local `ollama`
- **Voice narration (TTS):** default `--tts openai` requires `OPENAI_API_KEY`, or pass `--tts kokoro`, `--tts openai-compat`, or `--tts local` for `$0` offline voice narration

---

## CLI Quickstart

### 1. Inspect Toolchain, Formats, Visual Worlds, Symbols & Tests

```bash
# Verify local prerequisites (Node 22+, Chrome/Chromium, ffmpeg/ffprobe, agent CLIs/keys)
impulse doctor

# Inspect all 11 native multi-ratio formats, 9 visual worlds, and 47 offline vector symbols
impulse formats
impulse themes
impulse symbols

# From a local clone: run all 30 deterministic unit, ingestion, 3-viewport Chrome QA & export tests
npm test

# From a local clone: run automated Apache-2.0 zero-leak release preflight & tarball check
npm run release:check
npm run pack:check
```

### 2. Build a Verified Explainer Video (`build` / `render`)

Run your first build from any folder — either directly from an existing document (`--from`) or from a minimal 6-line `topic.json` (pass `--tts local` for `$0` offline speech, or set `OPENAI_API_KEY` for default OpenAI TTS):

```bash
# Option A: build directly from any Markdown, HTML, or PDF file in your folder (~48s cold-cache with --fast)
npx impulse-video build \
  --from ./README.md \
  --out ./dist/demo \
  --fast \
  --agent claude:opus:low \
  --vibe punchy \
  --tts local \
  --critic self

# Option B: write a self-contained 6-line topic.json in any empty folder & build it
cat <<'EOF' > ./topic.json
{
  "id": "cache_invalidation_101",
  "title": "Why Cache Invalidation Breaks Under Load",
  "sceneCount": 3,
  "facts": ["Stale reads spike when TTLs expire together", "Jittered TTL + single-flight locking cuts DB spikes by 84%"]
}
EOF

npx impulse-video build \
  --input ./topic.json \
  --out ./dist/demo \
  --vibe punchy \
  --agent claude:sonnet:low \
  --tts local \
  --critic self

# Fast single-scene rebuild (~20s) on the SAME topic & --out dir (reuses cached audio & sibling scenes)
npx impulse-video build \
  --input ./topic.json \
  --out ./dist/demo \
  --scene s2

# From a local git clone: parallel multi-video batch sharing 1 persistent Chrome QA pool + warm local MLX audio daemon
impulse batch \
  --inputs examples/domains \
  --out ./dist/five_domains \
  --fast \
  --concurrency 2 \
  --agent claude:opus:low \
  --tts kokoro \
  --critic self
```

### 3. Ingest Any Markdown, HTML, or PDF Report Directly (`ingest` / `--from`)

```bash
# Extract a TopicSpec + local/base64/PDF images from any report
impulse ingest --from ./README.md --out ./dist/readme_topic.json

# Or build a verified video directly from a report in one command
impulse build \
  --from ./report.html \
  --out ./dist/report_video \
  --agent codex \
  --vibe punchy \
  --critic self
```

### 4. Export to 60fps Browser Slides, 1080p MP4, PowerPoint, PDF, or GIF (`export`)

```bash
# 60fps Interactive Browser Slide Deck (Canva / Keynote UX, ~0.01s)
impulse export --dir ./dist/demo --format slides

# Full HD 1080p MP4 (1920x1080 16:9 + 1080x1920 9:16; optional --resolution 720p)
impulse export --dir ./dist/demo --format mp4 --viewport all --resolution 1080p --fps 30

# Zero-dependency PowerPoint (.pptx with editable Speaker Notes) & Executive PDF
impulse export --dir ./dist/demo --format pptx --mode beats
impulse export --dir ./dist/demo --format pdf --mode scenes

# 2-pass palette-optimized GIF preview & VP9 WebM (invoked explicitly via --format gif / --format webm)
impulse export --dir ./dist/demo --format gif --max-sec 6
impulse export --dir ./dist/demo --format webm --viewport desktop --fps 30

# Export core deliverables in one command: slides + 1080p MP4 (16:9 & 9:16) + PPTX + PDF
# (WebM and GIF are invoked separately via --format webm / --format gif)
impulse export --dir ./dist/demo --format all --resolution 1080p --fps 30 --workers 3
```

### Supported `--agent` Specifications
- `claude:opus:low` / `claude:sonnet:low` — Claude CLI
- `codex` — Codex CLI
- `gemini:gemini-2.5-pro:low` / `gemini-cli:gemini-2.5-pro` — Gemini API / CLI
- `anthropic:claude-opus-4-6` — Anthropic Messages API
- `openai:gpt-4.1` — OpenAI Chat Completions API
- `ollama:gemma4:12b` / `local:<model>` — `$0` local OpenAI-compatible servers

### Key CLI Flags & Environment Variables

| Flag / Env Var | Values / Default | Purpose |
| --- | --- | --- |
| `--from <file>` | `.md \| .html \| .pdf \| .txt` | Ingest a report directly into a verified video (`impulse ingest` / `impulse build --from`) |
| `--theme <id>` | 9 visual worlds (auto if omitted) | Lock backdrop material, palette, gauge style, captions & SFX (`architectural_cutaway`, `pop_zine_brutalist`, `arcade_hud`, etc.) |
| `--vibe <mode>` | `editorial` *(default)* \| `punchy` \| `doomscroll` | Dial retention pacing, cold-open energy, gauges, and kinetic captions |
| `--critic <mode>` | `self` \| `off` \| `auto` \| `codex-cli` \| `claude-cli` | Stage 4B Vision Film Critic (`self` = manual proof-strip review; `off` = skip; `auto` = local CLIs only, zero silent paid APIs) |
| `--tts <provider>` | `openai` *(default)* \| `kokoro` \| `openai-compat` \| `local` | Pluggable TTS narration synthesis (`local` uses OS speech; `kokoro` / `openai-compat` hit `$0` local TTS) |
| `--voice <name>` | `cedar` *(default)* / provider voice ID | Select TTS narrator voice (e.g. `cedar`, `marin`, `af_heart` for Kokoro) |
| `--format <fmt>` | `slides \| mp4 \| webm \| gif \| pptx \| pdf \| all` | Target format for `impulse export --dir <buildDir>` |
| `IMPULSE_OLLAMA_URL` | `http://127.0.0.1:11434` *(default)* | Base URL for `ollama:*` / `local:*` OpenAI-compatible LLM inference (`IMPULSE_LOCAL_BASE_URL` also supported) |
| `IMPULSE_TTS_BASE_URL` | `http://127.0.0.1:8880/v1` *(default)* | Base URL for `--tts kokoro` or `--tts openai-compat` local TTS servers (`IMPULSE_KOKORO_URL` also supported) |

### Output Artifacts (`./dist/demo`)
| Artifact | Description |
| --- | --- |
| `player.html` | Standalone responsive HTML5 + SVG + Canvas2D + Media player (`Auto · 16:9 · 4:3 · 9:16`, SFX toggle, `0.75×–1.5×` speed, Live DOM X-Ray) |
| `slides.html` | *(via `export --format slides`)* 60fps manual-step interactive Browser Slide Deck (`~0.01s` compile) |
| `narration.mp3` | Broadcast `-16 LUFS` narration aligned with acoustic silence clamping (`0` pause leaks) |
| `pharos_embed.json` | Drop-in self-contained `{ css, markup, script }` HTML embed bundle for Pharos or any web app *(zero external URLs by default unless overridden via `--audio-src`/`--asset-url`; authorize inline `<script>`, `<style>`, and `style` attributes under strict CSP)* |
| `desktop_3up.jpg` / `mobile_3up.jpg` | Dual-viewport Headless Chrome visual proof strips |
| `thumbnail_16x9.jpg` / `thumbnail_9x16.jpg` | Auto-generated `1280×720` & `720×1280` theme-native cover thumbnails (`~0.55s`) |
| `manifest.json` | Full Chrome QA verification + per-stage Latency, Throughput & Cost telemetry (`performance`) |

---

## Manual-Step Browser Slide Deck Controls (`slides.html`)

`impulse export --format slides` opens in **manual-first Keynote-style beat stepping (`mode: "beat"`)** so presenters control the room: each motion beat plays at natural speed and holds cleanly while ambient 60fps Canvas2D physics, floating cutouts, and Ken Burns photo motion remain alive. Quiet chrome collapses by default so the slide owns `> 90%` of the viewport.

| Input / Shortcut | Action |
| --- | --- |
| **Click stage** · `Space` · `→` | Advance to the next motion beat (or next slide) |
| `←` | Step back to the previous motion beat (or previous slide) |
| `Shift + →` · `PageDown` | Jump directly to the next slide |
| `Shift + ←` · `PageUp` | Jump directly to the previous slide |
| `0` – `9` | Jump directly to slide index |
| `P` | Toggle Auto-Play / Pause |
| `B` | Toggle **Manual Beat Stepping** (`beat`) vs. **Continuous Live Present** (`live`) |
| `V` | Toggle synchronized `narration.mp3` Voiceover |
| `C` | Toggle world-matched kinetic captions *(auto-enabled with Voiceover)* |
| `S` | Toggle collapsible Filmstrip Sidebar |
| `G` | Toggle Slide Grid Overview |
| `N` | Toggle Speaker Notes Drawer *(with Presenter Timer & Exact Metrics)* |
| `L` | Toggle Laser Pointer *(`Esc` to dismiss)* |
| `M` | Toggle quiet procedural Web Audio SFX |
| `R` | Replay current slide from Beat 0 |
| `F` | Toggle Fullscreen *(plus `16:9 / 4:3 / 9:16` viewport switcher in the toolbar)* |

---

## 11 Native Multi-Ratio Formats (`impulse formats`)

Every format adapts natively across Desktop `16:9` (`960×540`), Tablet `4:3` (`768×576`), and Mobile `9:16` (`540×960`) with **zero horizontal mobile cropping** (plus opt-in `--mode open-world`).

| Format ID | Family & Modality | Native `16:9 → 9:16` Reflow | Best For |
| --- | --- | --- | --- |
| `editorial-poster` | Non-boxed · `html-svg` | Asymmetric 2-col magazine spread → vertical poster with top hero stat | Executive status updates, KPI verdicts (zero card grids) |
| `media-spotlight` | Hybrid · `media-svg` | Full frame + `2×` macro spotlight → ROI focus zoom + docked callout band | Real product/UI tours, hardware photos, artifact walkthroughs |
| `incident-diff` | Hybrid · `html-svg` | Split latency waterfall + syntax diff → sliding pan-rail above wrapped diff | Postmortems, root-cause chains, code/config trace audits |
| `sankey-flow` | Non-boxed · `svg` | Left-to-right proportional ribbons → native `90°` top-to-bottom vertical Sankey | Unit economics, margins, funnels, token cost breakdowns |
| `spatial-atlas` | Non-boxed · `svg` | Continuous `1600×900` 2D virtual camera flight + aspect-adapted corner mini-map | Research landscapes, competitor quadrants, literature surveys |
| `canvas-sim` | Hybrid · `canvas-svg` | `60/35` physics sim + live SVG curve → `1:1` square hero above live curve | Queueing, memory/GPU allocation, dense particle physics |
| `clause-redline` | Hybrid · `html-svg` | Editorial clause sheet + consequence tree → zoomed clause above cascading tree | Policy, legal, licensing, compliance, IF/THEN primers |
| `depth-cutaway` | Non-boxed · `svg` | Exploded 2.5D isometric slabs → tall vertical orthographic cutaway | Hardware/OS/network stacks, layered systems architecture |
| `chambers` | Structured · `svg` | 3-zone native slot reflow across `16:9`, `4:3`, and `9:16` | Pipelines, security sandboxes, causal step flows |
| `hero-chart` | Structured · `svg` | Wide curve + callouts → tall vertical chart + stacked callouts | Scaling laws, latency/cost curves, benchmarks |
| `before-after` | Structured · `svg` | Side-by-side split → stacked top-vs-bottom comparison | A/B comparisons, naive vs. engineered fixes, trade-offs |

---

## 9 Cohesive Visual Worlds (`--theme`) & `--vibe` Dial

Every visual world enforces a **5-channel Theme-Tone Congruence Lock** binding backdrop material, palette, rock-steady gauge style (zero jitter), kinetic caption styling, procedural SFX profile, and spoken lexicon — paired with `--vibe editorial | punchy | doomscroll`.

### 5 Precision Material Themes *(calibrated telemetry gauges, zero internet slang)*
| Theme ID | Name | Backdrop | Best For |
| --- | --- | --- | --- |
| `architectural_cutaway` | Architectural Cutaway | `#f5edd9` | Systems architectures, hardware pipelines, biological mechanisms |
| `optical_light_table` | Optical Light-Table | `#121720` | ML math, tensors, GPU compute, signal processing, benchmarks |
| `illustrated_field_manual` | Illustrated Field-Manual | `#faf5e8` | Science explainers, countable unit grids, technical field guides |
| `kinetic_transit_atlas` | Kinetic Transit Atlas | `#f4efe3` | Network topologies, routing, logistics, multi-hop workflows |
| `annotated_workbench` | Annotated Workbench | `#efe6d5` | Trace/log/JSON audits, debugging walkthroughs, code inspections |

### 4 Cohesive Casual & Scroll-Stopping Worlds
| Theme ID | Name | Backdrop | Gauge Metaphor | Visual Grammar |
| --- | --- | --- | --- | --- |
| `pop_zine_brutalist` | Neo-Brutalist Pop-Zine | `#fef7d6` | `sticker` | Acid-cream stock, `2.5px` ink borders, hard zero-blur shadows, poster blocks |
| `arcade_hud` | Retro-Tech Arcade HUD | `#0b1120` | `arcade_hp` | Deep CRT navy, stepped pixel HP/combo bars, inventory slots, 8-bit chiptune SFX |
| `sketch_doodle` | Napkin Sketch & Marker Doodle | `#f8f9fb` | `doodle` | Ruled notebook stock, round ink marker strokes, yellow highlighters, reacting doodle |
| `editorial_collage` | Kinetic Magazine Collage | `#f4eee2` | `audit_scale` | Warm newsprint, serif + grotesk editorial contrast, highlighter sweeps, real photos |

---

## 47 Offline Cross-Domain Vector Symbols (`impulse symbols`)

Built-in Apache-2.0 `24×24` vector icons (`api.symbol`) complement transparent alpha-PNG hero cutouts (`api.cutout`) and real photographic example cards with 60fps Ken Burns slow-zoom (`api.photoCard`):

| Domain | Count | Included Symbols |
| --- | --- | --- |
| `bio` | **11** | `dna_helix`, `mrna_strand`, `ribosome`, `lipid_nanoparticle`, `cell_membrane`, `enzyme_scissors`, `antibody`, `protein_fold`, `atp_star`, `microscope`, `pipette` |
| `finance` | **7** | `balance_sheet`, `ledger_book`, `cash_waterfall`, `profit_bar`, `audit_stamp`, `compound_curve`, `briefcase` |
| `property` | **7** | `house_blueprint`, `lease_key`, `escrow_lock`, `moving_box`, `location_pin`, `inspection_shield`, `floorplan_grid` |
| `craft` | **7** | `yarn_ball`, `crochet_hook`, `knitting_needles`, `knit_stitch_v`, `purl_bump`, `crochet_chain`, `gauge_swatch` |
| `music` | **8** | `treble_clef`, `piano_keys`, `waveform_bars`, `midi_piano_roll`, `metronome`, `chord_triad`, `quarter_note`, `staff_lines` |
| `general` | **7** | `warning_tri`, `check_circle`, `clock_dial`, `lightbulb`, `target_ring`, `sparkles`, `person_badge` |

---

## Honest Benchmarks & Performance Telemetry

Every Impulse build writes exact per-stage wall-clock latency, token counts, TTS characters, cache hits, and cost breakdowns into `manifest.json` (`performance`). Measured baseline numbers — including honest single-video flagship LLM latency:

| Dimension | Measured Result | Notes |
| --- | --- | --- |
| **Multi-Domain Quality Rubric** | **99.5 / 100** | Internal QA rubric across flagship builds (`0/0/0` D/T/M Hybrid Chrome QA layout collisions & `0` broken images across all 12 live showcase demos; `0` subtitle pause leaks) |
| **Batch Throughput** | **~3× (3-worker harness)** | Measured in the deterministic 3-worker parallel batch test harness (`test/run-tests.mjs`, simulated 90 ms builds); real LLM batch scaling depends on provider rate limits and optional shared Chrome QA pooling |
| **Cost Efficiency** | **`~$0.01`/video (CLI) · `$0`/video (local)** | Subscription CLIs (`claude` / `codex`) incur TTS-only incremental cash cost (`~$1/100 videos`); `ollama:*` + local TTS/alignment runs at `$0` |
| **Single-Video Flagship LLM Latency *(Honest)*** | **8–15 min end-to-end** | Full Two-Pass Writers' Room + TTS/alignment + parallel scene authoring + 3-viewport Chrome QA + auto-repair with flagship reasoning models |
| **Fast Iteration & Instant Exports** | **`~20s` (`--scene`) · `0.01s` (`slides`) · `< 1s` (`pptx`/`pdf`) · `~0.55s` (thumbnails)** | Incremental single-scene rebuilds reuse cached audio & verified sibling scenes; slide deck and OOXML exports run locally with zero LLM calls |
| **Deterministic Verification Suite** | **20 / 20 tests passing** | Covers all 11 formats, 9 themes, 47 symbols, IP guard, CSP hygiene, ingestion, 3-viewport Chrome QA, `1080p` MP4, `.pptx`, `.pdf`, and `slides.html` |

---

## Programmatic API (ES Modules + TypeScript)

```js
import {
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
  critic: "self",
});

console.log("Verified:", built.verification.passed, built.outputs.playerHtml);

await exportImpulseSlides({
  buildDir: outDir,
  outPath: `${outDir}/exports/slides.html`,
});
await exportImpulsePptx({
  buildDir: outDir,
  outPath: `${outDir}/exports/deck.pptx`,
  mode: "beats",
});
```

Additional subpath exports include `impulse-video/themes`, `impulse-video/symbols`, `impulse-video/motion-kit`, `impulse-video/ingest`, `impulse-video/exporter-slides`, `impulse-video/exporter-video`, `impulse-video/exporter-deck`, `impulse-video/chrome-gate`, and `impulse-video/batch-runner`.

---

## Showcase Site, Community & License

- **Showcase Site & Docs:** The live 12-domain showcase and documentation site at [impulse.zuboto.com](https://impulse.zuboto.com) is hosted in its own dedicated static repository ([zuboto-dev/impulse-site](https://github.com/zuboto-dev/impulse-site)) and generated locally via `npm run site:build`.
- **Contributing:** See [CONTRIBUTING.md](./CONTRIBUTING.md) for architectural invariants, local setup, and how to add new themes, formats, or symbols.
- **Changelog:** See [CHANGELOG.md](./CHANGELOG.md) for the `v1.1.0` and `v1.0.0` release notes.
- **Security:** See [SECURITY.md](./SECURITY.md) for vulnerability reporting and CSP/sandbox guidance.
- **Code of Conduct:** See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
- **License & Notices:** Licensed under the **Apache License, Version 2.0** — see [LICENSE](./LICENSE) and [NOTICE](./NOTICE). Both the published npm package (`impulse-video`) and all included example assets (`examples/domains/photos/`) are 100% Apache-2.0.
