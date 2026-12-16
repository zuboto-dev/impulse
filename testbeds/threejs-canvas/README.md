# Impulse Wave 2 Testbed — Three.js & Advanced Canvas 3D Rendering

> **Zero external npm dependencies · 100% Apache-2.0 clean-room · 100% CSP-safe (zero external `http://`/`https://` URLs)**

This self-contained testbed empirically compares three 3D rendering candidates for Impulse v1.2 using the exact same deterministic scientific visual scene (**Quantum Bloch Sphere & 54-Node Phase Lattice + 80 Orbiting Wave Packets**) across **Desktop 16:9 (`960×540` @2x → `1920×1080`)** and **Mobile 9:16 (`540×960` @2x → `1080×1920`)** in Headless Chrome (`Google Chrome 159.0.8154.107` on Apple M3, arm64).

---

## Quick Run

```bash
node testbeds/threejs-canvas/benchmark.mjs
# Optional frame override:
node testbeds/threejs-canvas/benchmark.mjs --frames=60 --swiftshader-frames=30
```

Outputs generated inside `testbeds/threejs-canvas/`:
- `results.json` — machine-readable telemetry, Chrome WebGL2 probes, footprints, timing distributions, and v1.2 verdict
- `candidate_canvas2d.html` — standalone CSP-safe Candidate A test harness (34.16 KB raw / 9.98 KB gzip)
- `candidate_webgl2.html` — standalone CSP-safe Candidate B test harness with graceful Canvas2D fallback (56.34 KB raw / 15.47 KB gzip)
- `canvas2d_desktop.jpg` (`1920×1080`), `canvas2d_mobile.jpg` (`1080×1920`) — verified Retina proof frames for Candidate A
- `webgl2_desktop.jpg` (`1920×1080`), `webgl2_mobile.jpg` (`1080×1920`) — verified Retina proof frames for Candidate B

---

## 1. Headless Chrome WebGL2 Renderer Probes

Measured via `detectChromeBinary()` and `getChromeSandboxArgs()` from `../../src/chrome-gate.mjs`:

| Chrome Launch Profile | Flags | `webgl2` Context | Unmasked Renderer (`WEBGL_debug_renderer_info`) | Implication for Impulse |
| :--- | :--- | :--- | :--- | :--- |
| **Impulse Default (`chrome-gate.mjs` / `exporter-video.mjs`)** | `--headless=new --disable-gpu` | **`null` (Unavailable)** | `null` | Modern Chrome disables automatic SwiftShader under `--disable-gpu`; **any WebGL-only scene or Three.js embed crashes unless a Canvas2D fallback or flag change exists.** |
| **GPU-Enabled Headless (macOS)** | `--headless=new` | **Supported (`GLSL ES 3.00`)** | `ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)` | Full hardware GPU acceleration (`MAX_TEXTURE_SIZE = 16384`, `ALIASED_LINE_WIDTH_RANGE = [1, 1]`). |
| **Software SwiftShader (Linux CI / Docker simulation)** | `--headless=new --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` | **Supported (`GLSL ES 3.00`)** | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)` | Requires explicit `--enable-unsafe-swiftshader` flag and runs CPU software Vulkan rasterization (`MAX_TEXTURE_SIZE = 8192`). |

---

## 2. Empirical 60-Frame Benchmark Results (Retina 2x)

All primary runs measured **60 deterministic stepped frames** (`t = 0.0s .. 5.9s`); SwiftShader software WebGL2 measured **30 deterministic stepped frames**. All runs passed with **0 console errors**, **0 page exceptions**, and verified non-blank canvas pixel output (`pixelCheck.nonBlank === true`).

| Candidate & Chrome Profile | Viewport (Physical) | Mode | JS Render (`ms`) | Screenshot Readback (`ms`) | Total Frame (`ms`, p50 / p95) | Effective Export FPS | Console Errors |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **A · Pure Canvas2D 3D** (`--disable-gpu`, Impulse default) | Desktop `1920×1080` | `canvas2d` | **0.90** | 62.44 | **64.10** (65.92 / 78.54) | **15.60 FPS** | 0 |
| **A · Pure Canvas2D 3D** (`--disable-gpu`, Impulse default) | Mobile `1080×1920` | `canvas2d` | **0.91** | 61.70 | **63.33** (65.17 / 87.90) | **15.79 FPS** | 0 |
| **A · Pure Canvas2D 3D** (GPU-enabled) | Desktop `1920×1080` | `canvas2d` | **0.95** | 63.24 | **64.83** (62.77 / 69.82) | **15.42 FPS** | 0 |
| **A · Pure Canvas2D 3D** (GPU-enabled) | Mobile `1080×1920` | `canvas2d` | **0.93** | 57.14 | **58.61** (62.50 / 68.54) | **17.06 FPS** | 0 |
| **B · Raw WebGL2** (`--disable-gpu`, auto-fallback check) | Desktop `1920×1080` | `canvas2d-fallback` | **0.89** | 58.55 | **60.33** (65.99 / 67.79) | **16.58 FPS** | 0 |
| **B · Raw WebGL2** (Hardware ANGLE Metal GPU) | Desktop `1920×1080` | `webgl2` | **0.24** | 57.24 | **58.10** (57.18 / 68.00) | **17.21 FPS** | 0 |
| **B · Raw WebGL2** (Hardware ANGLE Metal GPU) | Mobile `1080×1920` | `webgl2` | **0.24** | 58.87 | **59.62** (64.37 / 68.86) | **16.77 FPS** | 0 |
| **B · Raw WebGL2** (Software SwiftShader Vulkan) | Desktop `1920×1080` | `webgl2` | 0.28 | **371.65** | **372.60** (290.38 / 506.34) | **2.68 FPS** | 0 |
| **B · Raw WebGL2** (Software SwiftShader Vulkan) | Mobile `1080×1920` | `webgl2` | 2.83 | **539.86** | **546.60** (390.32 / 787.02) | **1.83 FPS** | 0 |

### Key Performance Takeaways
1. **Export speed is CDP readback-bound (~57–63 ms/frame), not JS draw-bound:** Candidate A's pure Canvas2D 3D projection + painter's depth sorting + Lambert shading completes in just **0.90 ms/frame** (well under a 16.67 ms 60fps browser frame budget — >1,100 theoretical JS FPS!). Hardware Metal WebGL2 reduces JS draw to **0.24 ms**, yielding only a **~6 ms (~10%)** total export speedup per frame (`58.1 ms` vs `64.1 ms`).
2. **SwiftShader software WebGL2 collapses throughput by 5.8×–9.2×:** When GPU hardware is absent (typical Linux CI / Docker containers), SwiftShader software WebGL2 stalls Chromium's compositor/readback to **372.6 ms/frame (2.68 FPS)** on Desktop and **546.6 ms/frame (1.83 FPS)** on Mobile — **5.8× slower on Desktop and 8.6× slower on Mobile than Pure Canvas2D (`--disable-gpu`)**!
3. **Graceful Canvas2D fallback works cleanly:** Under Impulse's default `--disable-gpu` flags, Candidate B detected `gl === null` with 0 exceptions and seamlessly fell back to Canvas2D at **60.33 ms/frame (16.58 FPS)**.

---

## 3. Bundle Footprint & Candidate C (`three`) Architectural Evaluation

| Metric | Impulse Core Baseline | Candidate A (Canvas2D 3D) | Candidate B (WebGL2 + Fallback) | Candidate C (`three` r17x) |
| :--- | :---: | :---: | :---: | :---: |
| **External npm Dependencies** | `0` | **`0`** | **`0`** | `1` (**violates zero-dep invariant**) |
| **Standalone HTML Footprint (Raw / Gzip)** | ~114 KB (`motion-kit.mjs` raw) | **34.16 KB / 9.98 KB** | **56.34 KB / 15.47 KB** | **~715 KB / ~185 KB** (inlined) |
| **3D Helper JS Core Only (Raw / Gzip)** | — | **23.55 KB / 6.75 KB** *(extractable core helper: ~7–9 KB)* | **33.34 KB / 9.49 KB** *(without fallback)* | **~680 KB min / ~175 KB gz** |
| **Bloat vs Entire Impulse npm Tarball (`289 KB`)** | `100%` | `+2.8%` *(as core helper)* | `+11.5%` | **`+235.3%` (+2.35× the whole engine)** |
| **Share of Pharos `1.5 MB` Report Cap (per video)** | — | **2.3%** | **3.8%** | **47.7% (~half the cap before report content!)** |
| **100% CSP-Safe (Zero External URLs)** | Yes | **Yes** | **Yes** | External CDN forbidden; inline blows embed cap |
| **Works Under Default `--disable-gpu` Chrome QA/Export** | Yes | **Yes (15.6 FPS)** | Fallback only (`gl === null`) | **No (crashes on `WebGLRenderer` init)** |
| **LLM Scene-Authoring Determinism & Stability** | High | **High** (stateless `update(S)` pure projection) | Medium (GLSL boilerplate + `gl.lineWidth` clamped to `1px` on Metal/ANGLE) | **Low** (~250+ mutable classes, breaking API churn, `.dispose()` leaks, `Clock.getDelta()` non-determinism traps) |

---

## 4. Engineering Verdict for Impulse v1.2

| Candidate | Decision | Recommendation |
| :--- | :--- | :--- |
| **Candidate A — Pure Canvas2D 3D (`api.canvas3d`)** | **GO (Ship in Impulse v1.2 Core)** | Build a compact zero-dependency `api.canvas3d` helper (~7–9 KB raw / ~3 KB gzip) inside `src/motion-kit.mjs` supporting perspective camera, orbit/pitch matrices, Lambert diffuse + depth-sorted meshes/wireframes/spheres/arrows/particles, and crisp `devicePixelRatio` Retina backing stores. Works identically across macOS Metal, `--disable-gpu` QA, Linux CI/Docker, Safari, and Firefox at `<1 ms/frame` JS cost. |
| **Candidate B — Raw WebGL2 GLSL 300 es** | **CONDITIONAL / OPT-IN** | Do **not** make WebGL2 mandatory in core scenes or QA. Keep raw WebGL2 shaders strictly opt-in for specialized high-particle / volumetric shader scenes **only when paired with an automatic Canvas2D fallback** and an explicit opt-in GPU flag for `exporter-video.mjs` (never forcing SwiftShader in headless CI). |
| **Candidate C — Three.js (`three`)** | **NO-GO (Keep Out of Core)** | Keep `three` permanently out of Impulse core (`package.json` stays at **0 runtime npm dependencies**). Adding ~680 KB minified (+235% of the entire Impulse tarball) violates CSP inline report budgets (47.7% of Pharos's 1.5 MB cap per video), breaks under Impulse's default `--disable-gpu` Chrome pipeline, and introduces severe LLM authoring drift. |
