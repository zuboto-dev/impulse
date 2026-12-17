---
name: impulse-pharos-video
description: Generate, export (HTML5, 60fps Browser Slides, 16:9/9:16 MP4, WebM, GIF, PowerPoint .pptx, PDF), and embed responsive (Desktop 16:9 · Tablet 4:3 · Mobile 9:16) 60fps HTML5+SVG+Canvas+Media short-form explainer videos from topic specs or directly from Markdown/HTML/PDF reports using the zero-dependency Apache-2.0 Impulse v1.1 engine.
---

# Impulse v1.1 · Explainer Video, Multi-Format Export & Pharos Embed Skill

Use this skill whenever:
1. You are publishing a substantive Pharos visual report (`>= 700` words, or `>= 4` sections and `>= 450` words) and want a concise, high-detail narrated walkthrough video embedded near the top so the owner grasps the real mechanisms and findings immediately.
2. The owner asks you to explain any topic (molecular biology, accounting/MBA, real estate, crafts, music, software, or any Markdown/HTML/PDF report) as an engaging short-form animated video — or export it as an interactive **60fps Browser Slide Deck (`slides.html`)**, **16:9 / 9:16 MP4**, **WebM**, **GIF**, **PowerPoint (`.pptx`)** with speaker notes, or an **Executive `.pdf` deck**.

## 1. Impulse v1.1 Capability Contract (Zero npm Dependencies, Apache-2.0)

- **Direct Report Ingestion (`--from md|html|pdf`):** Pass any Markdown file, Pharos HTML report, or PDF directly to `impulse ingest` or `impulse build --from` to extract quantitative KPIs, tables, domain/theme recommendations, and real local/base64/PDF images automatically.
- **9 Cohesive Visual Worlds (`impulse themes`, `--theme`):**
  - *5 Precision Material Themes (zero slang):* `architectural_cutaway`, `optical_light_table`, `illustrated_field_manual`, `kinetic_transit_atlas`, `annotated_workbench`
  - *4 Cohesive Casual & Scroll-Stopping Worlds:* `pop_zine_brutalist` (*Neo-Brutalist Pop-Zine*), `arcade_hud` (*Retro-Tech Arcade HUD*), `sketch_doodle` (*Napkin Sketch & Marker Doodle*), `editorial_collage` (*Kinetic Magazine Collage*)
  - Every world enforces 5-channel Theme-Tone Lock: backdrop material, typography, rock-steady gauge style (`telemetry` | `sticker` | `arcade_hp` | `doodle` | `audit_scale`), readable 5–6 word phrase captions, and world-matched Web Audio SFX.
- **Rich Visual Primitives:** 11 native multi-ratio formats (`editorial-poster`, `media-spotlight`, `incident-diff`, `sankey-flow`, `spatial-atlas`, `canvas-sim`, `clause-redline`, `depth-cutaway`, `before-after`, `hero-chart`, `chambers`), **47 offline cross-domain SVG symbols (`api.symbol`)**, **alpha-transparent PNG cutout compositing (`api.cutout`)**, **real photographic example cards with 60fps Ken Burns slow-zoom & verdict badges (`api.photoCard`)**, and **auto-generated `16:9` & `9:16` cover thumbnails** (`~0.55s`).
- **Two-Layer Zero-Defect QA & Perf Telemetry:** Persistent single-Chrome 3-viewport Hybrid QA (`0/0/0` D/T/M, `0` broken images, `0` missing facts, `0` pause leaks), optional Stage 4B Vision Critic (`--critic self` for manual proof-strip review, `--critic off` to disable, or `--critic auto` for local authenticated CLIs — zero silent paid Vision REST APIs), per-stage latency & cost telemetry (`manifest.json`), and shared-Chrome parallel batching (`impulse batch`).
- **Multi-Format Export (`impulse export`):** Instant (`0.01s`) Canva/Google Slides-style **60fps Browser Slide Deck (`--format slides` → `slides.html`)** with Filmstrip, Grid Overview, Click-to-Reveal Beat Stepping, Speaker Notes + Timer, Laser Pointer, and `16:9/4:3/9:16` live reflow; Full HD `1080p` (`deviceScaleFactor: 2` lossless PNG pipe) **MP4** (`1920×1080` / `1080×1920`, optional `--resolution 720p`), **WebM**, 2-pass **GIF**, zero-dep **1080p OOXML PowerPoint (`.pptx`)**, and print-ready **1080p Executive `.pdf` decks**.

## 2. Standard End-to-End Workflow

### Step 1 · Prepare a `topic.json` OR ingest a report directly (`--from`)
Option A — Direct from any `.md`, `.html`, or `.pdf` report:
```bash
impulse ingest --from ./report.html --out ./dist/topic.json
# Or build directly in one command:
impulse build --from ./report.html --out ./dist/video --agent claude:opus:low --vibe punchy --critic self
```

Option B — Structured `topic.json` (attach real `photo_*` photographs or transparent `hero_cutout` PNGs whenever real-world visual examples help!):
```json
{
  "id": "my_report_walkthrough",
  "title": "Short Clear Video Title",
  "domain": "Report Domain",
  "sourceLabel": "Human-Readable Report Title",
  "preferredThemeId": "architectural_cutaway",
  "vibe": "punchy",
  "assets": {
    "hero_cutout": "./cutouts/hero.png",
    "photo_example_a": "./photos/example_a.jpg"
  },
  "facts": [
    "Include exact verified numbers, thresholds, and causal mechanisms (Dual-Coding speaks AND displays them)."
  ]
}
```
Prefer real practical photographs (`photo_*` → `api.photoCard`) over conceptual AI-generated illustrations whenever real examples aid comprehension.

### Step 2 · Build & Verify with the Impulse CLI
Run via installed `impulse` / `npx impulse-video` (or `node ./bin/impulse.mjs` from a local checkout):
```bash
impulse build \
  --input topic.json \
  --out ./dist/video \
  --agent claude:opus:low \
  --vibe punchy \
  --critic self \
  --audio-src /api/files/<audioFileId>/content \
  --asset-url hero_cutout=/api/files/<cutoutFileId>/content,photo_example_a=/api/files/<photoFileId>/content
```
Supported `--agent` values:
- `claude:opus:low` / `claude:sonnet:low` (Claude CLI — crisp editorial craft)
- `codex` (Codex CLI — high visual/Canvas2D physics density)
- `gemini:gemini-2.5-pro:low` / `gemini-cli:gemini-2.5-pro` (Gemini API / CLI)
- `anthropic:claude-opus-4-6` · `openai:gpt-4.1` · `ollama:gemma4:12b` (`$0` local parity)

Fast mode (~48s cold-cache with 0 repairs), single-scene iteration (~20s), or parallel batch throughput:
```bash
impulse build --input topic.json --out ./dist/video --fast --agent claude:opus:low --tts kokoro --critic self
impulse build --input topic.json --out ./dist/video --scene s2
impulse batch --inputs ./topics_dir --out ./dist/batch --fast --concurrency 2 --agent claude:opus:low --tts kokoro --critic self
```

### Step 3 · Optional Multi-Format Export (Browser Slide Deck / 1080p MP4 / GIF / PowerPoint / PDF)
```bash
# Instant 60fps Canva/Google Slides-style browser presentation deck (retains 100% vector sharpness & motion):
impulse export --dir ./dist/video --format slides

# Export Slides + 1080p 16:9 & 9:16 MP4 + 1080p PowerPoint (.pptx) + 1080p Executive PDF in one command:
impulse export --dir ./dist/video --format all --out ./dist/video/exports --resolution 1080p --fps 30 --workers 3

# Or export individual formats:
impulse export --dir ./dist/video --format mp4 --viewport all --resolution 1080p --fps 30
impulse export --dir ./dist/video --format pptx --mode beats
impulse export --dir ./dist/video --format pdf
impulse export --dir ./dist/video --format gif --max-sec 6
```

### Step 4 · Visually Inspect & Embed into Pharos `publish_document`
1. **Visual Proof Gate:** Always inspect `dist/video/desktop_3up.jpg`, `dist/video/mobile_3up.jpg`, and `dist/video/thumbnail_16x9.jpg` before shipping.
2. **Stream Assets to Pharos:** Register `narration.mp3`, `thumbnail_16x9.jpg`, and any `photo_*` / `hero_cutout` (or exported `.mp4`/`.pptx`/`.pdf`) via `attach_file` and upload raw bytes via `PUT /api/files/<file.id>/content` (verify `HTTP 206` byte-range support).
3. **Embed Cleanly:** Merge `dist/video/pharos_embed.json` (`{ css, markup, script }`) inside a `<section class="sec" data-section="Video Walkthrough" data-pharos-impulse="1" data-pharos-poster="/api/files/<posterFileId>/content">` (or via `pharos impulse embed` when using the Pharos CLI helper). Keep player CSS aligned with Swiss Base Kit palette variables so `publish_document` returns `qualityWarnings: []`.
4. **Never expose bare internal Pharos IDs** in visible report prose or comments — always refer to human-readable titles.
