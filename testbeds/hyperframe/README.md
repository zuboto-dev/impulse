# Hyperframe Authoring & Export Testbed

Empirical, zero-dependency evaluation comparing **Impulse** against **HyperFrames** (`heygen-com/hyperframes`, Apache-2.0 CLI/framework; proprietary Studio) and prototyping three clean-room HyperFrames-inspired capabilities for **Impulse v1.2**.

## How to Run

```bash
node testbeds/hyperframe/benchmark.mjs
```

## Key Empirical Results

| Dimension | Impulse + Clean-Room Prototype | HyperFrames (`heygen-com/hyperframes`) | Delta / Verdict |
| :--- | :--- | :--- | :--- |
| **Runtime npm Dependencies** | **0** (pure Node 22+ ESM) | **18** (`puppeteer-core`, `hono`, `esbuild`, `fontkit`, `postcss`, `undici`, ...) | **-100% dependency surface** |
| **Package Footprint** | **282.6 KB** tarball (46 files) | 18 prod packages + ~150–300 MB Chromium download | Instant install, zero transitive supply-chain risk |
| **Declarative Timing Runtime** | **1983 B (1.94 KB)** zero-dep JS | **~70 KB** minified GSAP timeline runtime | **36.1x smaller than GSAP (~1.94 KB vs ~70 KB)** |
| **Multi-Ratio Responsiveness** | **1 single source** -> 16:9 / 4:3 / 9:16 native reflow | Fixed-pixel canvas per aspect ratio (3 compositions or crop) | Native reflow verified across `960x540`, `768x576`, `540x960` |
| **Batch Parameterized Throughput** | **50 variants in 1.367 ms** (**36,586 variants/sec**), **0 LLM calls**, **$0** | `--batch data.json --strict-variables` | Full `--strict-variables` + HTML-escaping parity in pure JS |
| **Declarative Chrome Determinism** | **0 console errors**, **0 runtime exceptions**, **100% forward/backward parity** at `0.5s`, `2.5s`, `4.5s` | GSAP seekable timeline | SVG + HTML base transforms preserved; wipe `clip-path` verified mid-flight (`inset(0px 19.85% 0px 0px)`) |
| **Hyperframe Bridge Interop** | Exported `quantum_v11` -> **191.3 KB** in **2.16 ms**, **0 external URLs**, **0 errors** across 4 scenes | Standard `data-start` / `data-duration` composition sections | `window.__impulseSeek(t)` + semantic `<section class="hf-scene">` verified across 16:9 / 4:3 / 9:16 |

## Visual & Artifact Proofs

- [declarative-bridge.mjs](./declarative-bridge.mjs) — Zero-dep declarative timing runtime (`1983 B`), strict `{{var}}` batch compiler, and Hyperframe seek-bridge exporter.
- [benchmark.mjs](./benchmark.mjs) — End-to-end live Headless Chrome CDP + Node benchmark suite.
- [declarative_proof.jpg](./declarative_proof.jpg) — 3-up live Headless Chrome render at `t = 0.5s | 2.5s | 4.5s` proving `fade`, `rise`, `scale`, `wipe`, `dim`, `fade`-exit, and SVG base-transform preservation.
- [quantum_hyperframe.html](./quantum_hyperframe.html) — Portable single-file Hyperframe bridge export of `dist/v11_ab/quantum_v11` (`0` external URLs, `0` runtime errors).
- [quantum_hyperframe_proof.jpg](./quantum_hyperframe_proof.jpg) — 3-up live Headless Chrome seek proof of `quantum_hyperframe.html` across scenes `s1`, `s2`, `s4`.
- [results.json](./results.json) — Full machine-readable metrics and assertions.

## Impulse v1.2 Adoption Matrix

| Capability | Verdict | Recommended Impulse v1.2 Action |
| :--- | :--- | :--- |
| Zero-Dep Declarative HTML+SVG Timing Runtime (`data-start`, `data-duration`, `data-enter`, `data-exit`) | **ADOPT (Clean-Room)** | Merge the 1.94 KB zero-dep runtime into src/motion-kit.mjs as api.applyDeclarativeTimings() for .imp-html overlays and simple cards, preserving Impulse's 0-dep & base-transform invariants. |
| Parameterized Data-Template Compiler (`--batch data.json --strict-variables`) | **ADOPT (High ROI)** | Add `impulse render --template ... --batch data.json --strict-variables` powered by zero-dep HTML-escaped `{{var}}` substitution. |
| Hyperframe-Compatible Seek Bridge Export (`window.__impulseSeek(t)` + `data-start` / `data-duration` sections) | **ADOPT (Opt-In Exporter)** | Offer `impulse export --format hyperframe` as a lightweight zero-dep single-file bridge alongside MP4/WebM/GIF/PPTX/PDF. |
| GSAP Animation Runtime | **SKIP** | Do NOT add GSAP to Impulse core. |
| Puppeteer / Managed Chromium / 18-Package CLI Stack (`puppeteer-core`, `hono`, `esbuild`, `postcss`, etc.) | **SKIP** | Keep Impulse's native Node 22+ WebSocket CDP driver and 0 runtime npm dependencies. |
| Fixed-Canvas Single-Ratio Composition Model | **SKIP** | Keep Impulse's single-source native 16:9 / 4:3 / 9:16 responsive layouts as default. |
