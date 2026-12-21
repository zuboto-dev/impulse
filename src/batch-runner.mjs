/**
 * impulse/src/batch-runner.mjs — Impulse Multi-Video Parallel Batch Throughput Engine (Apache-2.0)
 *
 * Zero dependencies. Executes multi-video Impulse batches concurrently across a bounded worker queue
 * while sharing a single persistent Headless Chrome CDP pool (`createChromeAuditPool()`), isolating
 * per-video failures, and writing a consolidated `batch_manifest.json` with aggregate Throughput,
 * Latency, and Efficiency metrics.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createChromeAuditPool } from "./chrome-gate.mjs";
import { validateTtsProvider, startLocalAudioDaemon } from "./audio-align.mjs";
import { buildImpulseVideo, IMPULSE_VERSION } from "./engine.mjs";
import { summarizeBatchPerformance } from "./perf-telemetry.mjs";

function slugifyId(raw, fallback = "video") {
  const cleaned = String(raw || fallback)
    .replace(/[^a-z0-9_]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  return cleaned || fallback;
}

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

async function loadTopicItem(rawItem, idx, { outRoot, usedSlugs }) {
  let itemObj;
  if (typeof rawItem === "string") {
    itemObj = { topicPath: rawItem };
  } else if (rawItem && typeof rawItem === "object") {
    itemObj = { ...rawItem };
  } else {
    throw new Error(`Invalid batch item at index ${idx}: expected topic object or JSON file path`);
  }

  let topicSpec = itemObj.topicSpec;
  let inputDir = itemObj.inputDir;
  let sourcePath = itemObj.topicPath || itemObj.input || itemObj.path || null;

  if (typeof topicSpec === "string") {
    sourcePath = topicSpec;
    topicSpec = null;
  }

  if (!topicSpec) {
    if (!sourcePath) {
      throw new Error(`Batch item ${idx} is missing both \`topicSpec\` and topic JSON file path`);
    }
    const resolvedPath = path.resolve(sourcePath);
    const rawJson = await fs.readFile(resolvedPath, "utf8");
    topicSpec = JSON.parse(rawJson);
    if (!inputDir) inputDir = path.dirname(resolvedPath);
  }

  if (!topicSpec || typeof topicSpec !== "object") {
    throw new Error(`Batch item ${idx} resolved to an invalid topicSpec`);
  }

  const baseName = sourcePath ? path.basename(sourcePath, path.extname(sourcePath)) : `video_${idx + 1}`;
  let slug = slugifyId(topicSpec.id || baseName, `video_${idx + 1}`);
  if (usedSlugs.has(slug)) {
    slug = `${slug}_${idx + 1}`;
  }
  usedSlugs.add(slug);

  const outDir = itemObj.outDir
    ? path.resolve(itemObj.outDir)
    : outRoot
      ? path.join(path.resolve(outRoot), slug)
      : path.resolve(path.join("./impulse_batch_out", slug));

  return {
    slug,
    topicSpec,
    outDir,
    inputDir: inputDir ? path.resolve(inputDir) : undefined,
    overrides: itemObj,
  };
}

/**
 * Build a batch of Impulse explainer videos in parallel with an optional shared Chrome QA pool.
 *
 * @param {Array<string|object>} items - Array of topic JSON paths or `{ topicSpec, outDir?, inputDir?, audioSrc?, mountId?, theme?, vibe? }` objects.
 * @param {object} [opts]
 * @param {number} [opts.concurrency=2] - Max parallel video builds.
 * @param {boolean} [opts.shareChromePool=true] - Share 1 persistent Chrome CDP pool across all builds.
 * @param {string} [opts.agent] - Authoring agent spec.
 * @param {string} [opts.directorAgent] - Optional Director agent spec.
 * @param {string} [opts.vibe] - Default retention vibe (`editorial` | `punchy` | `doomscroll`).
 * @param {string} [opts.theme] - Default theme ID or alias.
 * @param {string} [opts.critic="self"] - Stage 4B Vision Critic mode.
 * @param {string} [opts.ttsProvider="openai"] - Default TTS provider (`openai` | `local`).
 * @param {string} [opts.voice] - Default TTS voice.
 * @param {string} [opts.defaultViewport="auto"] - Initial player viewport.
 * @param {string} [opts.outRoot] - Root directory for per-video folders and `batch_manifest.json`.
 * @param {Function} [opts.buildFn] - Optional custom builder `(topicSpec, buildOpts) => Promise<manifest>` (e.g. for tests).
 * @param {object} [opts.sharedChromePool] - Optional caller-owned Chrome pool (not closed by batch runner).
 * @param {Function} [opts.onProgress] - Optional callback invoked as each video completes.
 * @param {boolean} [opts.silent=false] - Suppress console progress logging.
 */
export async function buildImpulseBatch(items, opts = {}) {
  if (!Array.isArray(items)) {
    throw new TypeError("buildImpulseBatch expects an array of topic items or JSON file paths");
  }

  const concurrencyRaw = Number(opts.concurrency);
  const concurrency = Number.isFinite(concurrencyRaw) && concurrencyRaw >= 1
    ? Math.floor(concurrencyRaw)
    : 2;
  const shareChromePool = opts.shareChromePool !== false;
  const critic = opts.critic ?? "self";
  const ttsProvider = opts.ttsFn ? (opts.ttsProvider ?? "openai") : validateTtsProvider(opts.ttsProvider ?? "openai");
  const defaultViewport = opts.defaultViewport ?? "auto";
  const outRoot = opts.outRoot ? path.resolve(opts.outRoot) : null;
  const execBuild = typeof opts.buildFn === "function" ? opts.buildFn : buildImpulseVideo;
  const silent = Boolean(opts.silent);
  const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;

  const batchT0 = performance.now();
  const usedSlugs = new Set();
  const results = new Array(items.length);
  const rawManifests = new Array(items.length).fill(null);

  let completed = 0;
  let ownedChromePool = null;
  let activeChromePool = opts.sharedChromePool || null;
  let ownedAudioDaemon = null;
  const scopedDaemonUrl = opts.audioDaemonUrl || process.env.IMPULSE_AUDIO_DAEMON_URL || "";
  const scopedDaemonToken = opts.audioDaemonToken || process.env.IMPULSE_AUDIO_DAEMON_TOKEN || "";
  const shouldStartAudioDaemon =
    opts.warmAudio !== false &&
    ttsProvider === "kokoro" &&
    !scopedDaemonUrl &&
    !process.env.IMPULSE_KOKORO_URL &&
    !process.env.IMPULSE_TTS_BASE_URL &&
    typeof opts.buildFn !== "function" &&
    items.length >= 2;

  const shouldCreatePool =
    !activeChromePool &&
    shareChromePool &&
    typeof opts.buildFn !== "function" &&
    items.length > 0;

  if (!silent && items.length > 0) {
    console.log(
      `[Impulse:batch] Starting ${items.length} video(s) | concurrency=${Math.min(concurrency, items.length)} | sharedChromePool=${Boolean(shouldCreatePool || activeChromePool)} | fast=${Boolean(opts.fast)} | critic=${critic} | tts=${ttsProvider}`
    );
  }

  try {
    if (shouldCreatePool) {
      ownedChromePool = await createChromeAuditPool();
      activeChromePool = ownedChromePool;
    }
    if (shouldStartAudioDaemon) {
      try {
        const daemonRoots = [process.cwd(), outRoot, os.tmpdir(), path.join(os.homedir(), ".cache", "impulse")].filter(Boolean);
        ownedAudioDaemon = await startLocalAudioDaemon({ port: 0, idleSec: 600, preload: true, allowedRoots: daemonRoots });
        if (!silent) {
          console.log(`[Impulse:batch] Warm local audio daemon active at ${ownedAudioDaemon.url}`);
        }
      } catch (daemonErr) {
        if (!silent) {
          console.warn(`[Impulse:batch] Warm audio daemon skipped (${daemonErr.message}); using per-build audio.`);
        }
      }
    }

    async function runSingleItem(rawItem, idx) {
      const itemT0 = performance.now();
      let resolvedId = `video_${idx + 1}`;
      let resolvedTitle = "";
      let resolvedOutDir = null;

      try {
        const loaded = await loadTopicItem(rawItem, idx, { outRoot, usedSlugs });
        resolvedId = loaded.slug;
        resolvedTitle = String(loaded.topicSpec.title || loaded.slug);
        resolvedOutDir = loaded.outDir;

        const ov = loaded.overrides;
        const agentPool = Array.isArray(opts.agents) && opts.agents.length > 0 ? opts.agents : null;
        const assignedAgent = ov.agent ?? (agentPool ? agentPool[idx % agentPool.length] : opts.agent);
        const innerSceneConcurrency = ov.sceneConcurrency ?? opts.sceneConcurrency ?? (opts.fast ? (concurrency >= 2 ? 2 : 4) : (concurrency >= 2 ? 1 : 2));
        const buildOpts = stripUndefined({
          outDir: loaded.outDir,
          inputDir: loaded.inputDir,
          agent: assignedAgent,
          directorAgent: ov.directorAgent ?? opts.directorAgent ?? assignedAgent,
          sceneAgent: ov.sceneAgent ?? opts.sceneAgent,
          repairAgent: ov.repairAgent ?? opts.repairAgent,
          fast: ov.fast ?? opts.fast,
          split: ov.split ?? opts.split ?? "single",
          maxEpisodes: ov.maxEpisodes ?? opts.maxEpisodes,
          authorMode: ov.authorMode ?? opts.authorMode,
          directorMode: ov.directorMode ?? opts.directorMode,
          concurrency: innerSceneConcurrency,
          vibe: ov.vibe ?? opts.vibe,
          intakeBudget: ov.intakeBudget ?? opts.intakeBudget,
          ending: ov.ending ?? opts.ending,
          music: ov.music ?? opts.music,
          theme: ov.theme ?? opts.theme,
          critic: ov.critic ?? critic,
          consensus: ov.consensus ?? opts.consensus,
          reviewPanel: ov.reviewPanel ?? opts.reviewPanel,
          reviewRounds: ov.reviewRounds ?? opts.reviewRounds,
          reviewGates: ov.reviewGates ?? opts.reviewGates,
          consensusReviewFn: ov.consensusReviewFn ?? opts.consensusReviewFn,
          ttsProvider: ov.ttsProvider ?? ttsProvider,
          ttsFn: ov.ttsFn ?? opts.ttsFn,
          voice: ov.voice ?? opts.voice,
          voiceStyle: ov.voiceStyle ?? opts.voiceStyle,
          aligner: ov.aligner ?? opts.aligner,
          defaultViewport: ov.defaultViewport ?? defaultViewport,
          audioSrc: ov.audioSrc ?? opts.audioSrc,
          mountId: ov.mountId ?? `imp_${loaded.slug}`,
          assets: ov.assets ?? opts.assets,
          assetUrls: ov.assetUrls ?? opts.assetUrls,
          noCache: ov.noCache ?? opts.noCache,
          keepTmp: ov.keepTmp ?? opts.keepTmp,
          resume: ov.resume ?? opts.resume,
          maxRepairRounds: ov.maxRepairRounds ?? opts.maxRepairRounds,
          sharedChromePool: activeChromePool || undefined,
          audioDaemonUrl: ov.audioDaemonUrl ?? ownedAudioDaemon?.url ?? (scopedDaemonUrl || undefined),
          audioDaemonToken: ov.audioDaemonUrl !== undefined
            ? ov.audioDaemonToken
            : (ov.audioDaemonToken ?? ownedAudioDaemon?.token ?? (scopedDaemonToken || undefined)),
        });

        const manifest = await execBuild(loaded.topicSpec, buildOpts);
        const wallSec = Number(((performance.now() - itemT0) / 1000).toFixed(3));
        rawManifests[idx] = manifest || null;

        const verification = manifest?.verification || null;
        const qaPassed = verification ? verification.passed !== false : true;
        const status = qaPassed ? "passed" : "qa_failed";
        const outputs = manifest?.outputs || null;

        const outcome = {
          index: idx,
          id: manifest?.id || resolvedId,
          title: manifest?.title || resolvedTitle,
          outDir: loaded.outDir,
          ok: true,
          status,
          wallSec,
          verification,
          performance: manifest?.performance || null,
          thumbnails: {
            thumbnail16x9Path: outputs?.thumbnail16x9Path || null,
            thumbnail9x16Path: outputs?.thumbnail9x16Path || null,
            desktopProofPath: outputs?.desktopProofPath || null,
            mobileProofPath: outputs?.mobileProofPath || null,
          },
          outputs,
          error: null,
        };

        completed += 1;
        if (!silent) {
          console.log(
            `[Impulse:batch] (${completed}/${items.length}) ${outcome.id} -> ${outcome.status} (${outcome.wallSec}s)`
          );
        }
        if (onProgress) {
          try {
            onProgress({ index: idx, total: items.length, completed, ...outcome });
          } catch {}
        }
        return outcome;
      } catch (err) {
        const wallSec = Number(((performance.now() - itemT0) / 1000).toFixed(3));
        const message = err instanceof Error ? err.message : String(err);

        const outcome = {
          index: idx,
          id: resolvedId,
          title: resolvedTitle || resolvedId,
          outDir: resolvedOutDir,
          ok: false,
          status: "error",
          wallSec,
          verification: null,
          performance: null,
          thumbnails: {
            desktopProofPath: null,
            mobileProofPath: null,
          },
          outputs: null,
          error: message,
        };

        completed += 1;
        if (!silent) {
          console.error(
            `[Impulse:batch] (${completed}/${items.length}) ${outcome.id} -> ERROR (${outcome.wallSec}s): ${message}`
          );
        }
        if (onProgress) {
          try {
            onProgress({ index: idx, total: items.length, completed, ...outcome });
          } catch {}
        }
        return outcome;
      }
    }

    if (items.length > 0) {
      let nextIdx = 0;
      const workerCount = Math.min(concurrency, items.length);
      const workers = Array.from({ length: workerCount }, async () => {
        while (true) {
          const idx = nextIdx++;
          if (idx >= items.length) return;
          results[idx] = await runSingleItem(items[idx], idx);
        }
      });
      await Promise.all(workers);
    }
  } finally {
    if (ownedAudioDaemon) {
      await ownedAudioDaemon.stop().catch(() => {});
    }
    if (ownedChromePool) {
      await ownedChromePool.close().catch(() => {});
    }
  }

  const batchWallSec = Number(((performance.now() - batchT0) / 1000).toFixed(3));
  const summary = summarizeBatchPerformance(results, batchWallSec);

  const batchManifest = {
    engine: "impulse-video-batch",
    version: IMPULSE_VERSION,
    license: "Apache-2.0",
    createdAt: new Date().toISOString(),
    config: stripUndefined({
      concurrency: Math.min(concurrency, Math.max(1, items.length)),
      requestedConcurrency: concurrency,
      shareChromePool,
      sharedChromePoolUsed: Boolean(activeChromePool),
      agent: opts.agent,
      directorAgent: opts.directorAgent,
      sceneAgent: opts.sceneAgent,
      fast: opts.fast,
      authorMode: opts.authorMode,
      directorMode: opts.directorMode,
      warmAudioDaemonUsed: Boolean(ownedAudioDaemon || scopedDaemonUrl),
      vibe: opts.vibe,
      theme: opts.theme,
      critic,
      consensus: opts.consensus,
      reviewPanel: opts.reviewPanel,
      reviewRounds: opts.reviewRounds,
      reviewGates: opts.reviewGates,
      ttsProvider,
      voice: opts.voice,
      defaultViewport,
      outRoot: outRoot || undefined,
    }),
    batchWallSec,
    summary,
    videos: results,
  };

  let batchManifestPath = null;
  if (outRoot) {
    await fs.mkdir(outRoot, { recursive: true });
    batchManifestPath = path.join(outRoot, "batch_manifest.json");
    await fs.writeFile(batchManifestPath, JSON.stringify(batchManifest, null, 2), "utf8");
  }

  if (!silent) {
    console.log(
      `[Impulse:batch] COMPLETE (${batchWallSec}s) | ${summary.succeeded}/${summary.totalVideos} ok (${summary.passedQa} QA-clean, ${summary.failed} failed) | ${summary.videosPerMin} vid/min (${summary.speedupVsSerial}x vs serial) | $${summary.totalCostUsd} total ($${summary.projected100VideosUsd}/100 vids)`
    );
  }

  return {
    ...batchManifest,
    batchManifestPath,
    manifests: rawManifests,
  };
}
