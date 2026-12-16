# Contributing to Impulse

Thank you for your interest in contributing to **Impulse** — a zero-dependency, Apache-2.0 multi-format HTML5 + inline SVG + Canvas2D + practical media short-form explainer video and browser slide-deck engine.

## Core Architecture Invariants

Every pull request must preserve these non-negotiable invariants:

1. **Zero runtime npm dependencies:** `package.json` must not declare runtime `"dependencies"`. All engine modules use pure Node.js (`>= 22.0.0`) built-ins and standard browser APIs.
2. **100% Apache-2.0 clean-room originality:** All themes, reference shots, prompts, symbols, and docs must be 100% original physical-material or domain-native craft with zero third-party creator IP references (enforced deterministically by `assertReferenceFree` in `src/themes.mjs`).
3. **Zero external network requests & CSP-friendly generated embeds/players:** Never emit literal `http://` or `https://` URLs inside generated `<script>` blocks or SVG namespace strings (derive namespaces via `<svg id="..._nsSeed">` + `.namespaceURI`), and never load external CDNs or remote fonts. Standalone HTML exports embed inline `<script>`/`<style>` blocks that can be permitted via CSP hashes, nonces, or `'unsafe-inline'`.
4. **Native 3-viewport multi-ratio spatial discipline:** Every layout and visual component must reflow natively across **Desktop `16:9` (`960×540`)**, **Tablet `4:3` (`768×576`)**, and **Mobile `9:16` (`540×960`)** without horizontal mobile cropping.
5. **Continuous 60fps motion:** Keep PLL audio clock interpolation (`createSmoothAudioClock`) smooth, ban boolean snap latches in scene renderers (`validateImpulseSceneJs`), and preserve base transforms (`reveal()`) and dash patterns (`drawPath()`).
6. **Zero silent paid API calls & zero personal filesystem paths:** Never default to paid REST APIs without explicit user opt-in, and never hardcode local user paths in tracked OSS files.

## Local Development Setup

### Prerequisites
- **Node.js** `>= 22.0.0` (ES modules + native `WebSocket`)
- **Google Chrome** or **Chromium** (for the persistent 3-viewport Hybrid Chrome QA Gate and MP4/PPTX/PDF export)
- **FFmpeg** & **FFprobe** (for audio normalization, frame motion diffing, and MP4/WebM/GIF muxing)
- **Poppler (`poppler-utils`: `pdftotext`, `pdfimages`)** *(optional — needed for PDF report ingestion)*
- **unzip** (for validating zero-dependency `.pptx` OOXML archives in the test suite)

Verify your environment:

```bash
node bin/impulse.mjs doctor
```

### Running Tests & Release Preflight

```bash
# Run the full deterministic test suite (unit, ingestion, 3-viewport Chrome QA, MP4/PPTX/PDF/Slides)
npm test

# Inspect the exact npm package tarball contents
npm run pack:check

# Run automated license, exports, personal-path, IP-hygiene, and tarball checks
npm run release:check
```

## Common Contribution Paths

### Adding a New Visual World (`--theme`)
1. Define the theme in `src/themes.mjs` with a full 5-channel `toneLock` (`lexiconStyle`, `gaugeStyle`, `sfxProfile`, `captionTheme`, `bannedSlang`, and material palette).
2. Add its backdrop material pattern and gauge/SFX bindings in `src/motion-kit.mjs` if introducing a new visual metaphor.
3. Update `types/index.d.ts` (and `types/themes.d.ts` if exports change) and add assertions in `test/run-tests.mjs` verifying `assertReferenceFree` and `enforceThemeToneCongruence`.

### Adding a New Native Multi-Ratio Format
1. Register the layout contract and viewport bounds/reflow spec in `src/motion-kit.mjs` (`IMPULSE_LAYOUTS` and `NATIVE_FORMAT_IDS`).
2. Add a clean-room Apache-2.0 reference shot in `src/playbook.mjs` (`LAYOUT_REFERENCE_SHOTS`).
3. Verify `0/0/0` Desktop/Tablet/Mobile Chrome QA issues in `test/run-tests.mjs` and inspect rendered proof strips (`desktop_3up.jpg` and `mobile_3up.jpg`).

### Adding Cross-Domain Vector Symbols
1. Add clean `24×24` geometric vector definitions (`fill`, `stroke`, `accent` roles) to `src/symbols.mjs`.
2. Keep paths compact, legible at small sizes, and free of external assets or brand trademarks.
3. Verify via `node bin/impulse.mjs symbols` and `npm test`.

## Pull Request Process

1. Fork the repository and create a focused branch from `main`.
2. Keep changes scoped and well-tested; update `types/*.d.ts` and `README.md` if you change public CLI flags or exports.
3. Run `npm test`, `npm run pack:check`, and `npm run release:check` before opening a PR.
4. For visual, layout, player, or slide-deck changes, visually inspect rendered `desktop_3up.jpg` / `mobile_3up.jpg` (or slide screenshots) and include proof in your PR description.

## License

By contributing to Impulse, you agree that your contributions will be licensed under the **Apache License, Version 2.0** (see [LICENSE](./LICENSE), Section 5, and [NOTICE](./NOTICE)). Any new sample media added to the repository must be Apache-2.0 or CC0 (or, if third-party, explicitly attributed in `NOTICE` and excluded from the published npm tarball).
