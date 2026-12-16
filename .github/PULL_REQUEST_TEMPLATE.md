## Summary
Briefly describe what this PR changes and why.

## Area
- [ ] Core Engine / Pipeline (`src/engine.mjs`, `src/story-craft.mjs`, `src/playbook.mjs`)
- [ ] Formats, Motion Kit, Themes, or Symbols (`src/motion-kit.mjs`, `src/themes.mjs`, `src/symbols.mjs`)
- [ ] Exporters or Ingestion (`src/exporter-*.mjs`, `src/ingest.mjs`)
- [ ] Chrome QA Gate, Audio, Adapters, or Batch (`src/chrome-gate.mjs`, `src/audio-align.mjs`, `src/adapters.mjs`, `src/batch-runner.mjs`)
- [ ] CLI, Types, Docs, Packaging, or CI

## Verification Checklist
- [ ] `npm test` passes locally (all unit, ingestion, 3-viewport Hybrid Chrome QA, and export tests)
- [ ] `npm run release:check` exits `0` (Apache-2.0 license, zero runtime dependencies, zero personal paths, zero creator IP leaks, lean tarball)
- [ ] `npm run pack:check` confirms clean package contents (zero `dist/`, `site/`, `.github/`, or `.env` files)
- [ ] Generated HTML/SVG/JS output stays 100% CSP-safe (zero literal `http://` or `https://` in `<script>` or SVG namespaces)
- [ ] All prompts, themes, shots, and docs are 100% clean-room Apache-2.0 (`assertReferenceFree`)
- [ ] *(For visual/layout/player/slide changes)* Visually inspected rendered `desktop_3up.jpg` and `mobile_3up.jpg` (or slide deck screenshots)
