#!/usr/bin/env node
/**
 * impulse/bin/impulse.mjs — Impulse CLI (Apache-2.0)
 *
 * Commands:
 *   impulse doctor
 *   impulse formats
 *   impulse build|render --input topic.json --out ./dist [options]
 */
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { detectEnvironmentTools, normalizeAgentSpec, SUPPORTED_PROVIDERS } from "../src/adapters.mjs";
import { validateTtsProvider, startLocalAudioDaemon } from "../src/audio-align.mjs";
import { detectChromeBinary } from "../src/chrome-gate.mjs";
import { IMPULSE_LAYOUTS, NATIVE_FORMAT_IDS } from "../src/motion-kit.mjs";
import { IMPULSE_THEMES, PRECISION_THEME_IDS, CASUAL_THEME_IDS, normalizeThemeId } from "../src/themes.mjs";
import { SYMBOL_DOMAINS, listSymbolsByDomain } from "../src/symbols.mjs";
import {
  buildImpulseVideo,
  buildImpulseSeries,
  buildImpulseBatch,
  normalizeSplitMode,
  SPLIT_MODES,
  exportImpulseVideo,
  exportImpulsePptx,
  exportImpulsePdf,
  exportImpulseSlides,
  ingestReportToTopicSpec,
  normalizeIntakeBudget,
  normalizePacingMode,
  normalizeOpeningPreset,
  normalizeSlideEndingPreset,
  normalizeEndingArchetype,
  ENDING_ARCHETYPE_IDS,
  startImpulseStudio,
  IMPULSE_VERSION,
} from "../src/engine.mjs";

function whichBin(bin) {
  try {
    return execFileSync("which", [bin], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null;
  } catch {
    return null;
  }
}

function argVal(flag, fallback = null) {
  const argv = process.argv.slice(2);
  const eqPrefix = `${flag}=`;
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === flag) {
      const next = argv[i + 1];
      if (next === undefined || next === "" || next.startsWith("--")) {
        throw new Error(`Flag "${flag}" requires a value.`);
      }
      return next;
    }
    if (tok.startsWith(eqPrefix)) {
      const val = tok.slice(eqPrefix.length);
      if (!val.trim()) {
        throw new Error(`Flag "${flag}" requires a non-empty value.`);
      }
      return val;
    }
  }
  return fallback;
}

function collectKvFlags(flag) {
  const out = {};
  const argv = process.argv.slice(2);
  const eqPrefix = `${flag}=`;
  for (let i = 0; i < argv.length; i++) {
    let raw = null;
    if (argv[i] === flag) {
      raw = argv[i + 1];
      if (raw === undefined || raw.startsWith("--")) {
        throw new Error(`Flag "${flag}" requires key=value pairs.`);
      }
    } else if (argv[i].startsWith(eqPrefix)) {
      raw = argv[i].slice(eqPrefix.length);
    } else {
      continue;
    }
    if (!raw || !raw.trim()) {
      throw new Error(`Flag "${flag}" requires non-empty key=value pairs.`);
    }
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf("=");
      const k = eq > 0 ? trimmed.slice(0, eq).trim() : "";
      const v = eq > 0 ? trimmed.slice(eq + 1).trim() : "";
      if (!k || !v) {
        throw new Error(`Invalid entry "${trimmed}" for flag "${flag}"; expected key=value.`);
      }
      out[k] = v;
    }
  }
  return out;
}

function hasFlag(flag) {
  return process.argv.includes(flag);
}

function printHelp() {
  console.log(`Impulse v${IMPULSE_VERSION} (Apache-2.0) — 11-Format Native Multi-Ratio HTML5+SVG+Canvas+Media Video Engine

Usage:
  impulse --version | -v
  impulse doctor
  impulse formats
  impulse themes
  impulse symbols [bio|finance|property|craft|music|general]
  impulse build --input <topic.json> --out <dir> [options]
  impulse build --from <report.md|html|pdf> --out <dir> [options]
  impulse series --input <topic.json> --out <dir> [options] (force multi-part Context-Rebuilt series)
  impulse render --input <topic.json> --out <dir> [options]  (alias of build)
  impulse ingest --from <report.md|html|pdf> [--out topic.json] [--assets-dir <dir>] [options]
  impulse export --dir <buildDir> --format <slides|mp4|webm|gif|pptx|pdf|all> [--out <path>] [options]
  impulse studio [--dir <buildDir>] [--workspace <dir>] [--port 4892] [--no-open]   (local Impulse Studio Projects Home & Editor)
  impulse batch --inputs <a.json,b.json|dir> --out <dir> [--concurrency 2] [options]
  impulse audio-daemon [--port 4891] [--idle 900] [--no-preload]

Export Options (impulse export):
  --dir <buildDir>        Existing Impulse build output directory containing scenes.cache.json
  --format <fmt>          slides (60fps browser slide deck) | mp4 (default) | webm | gif | pptx | pdf | all
  --out <path>            Output file path (or directory when --format all / --viewport all)
  --viewport <vp>         Video/slides viewport: desktop (16:9, default) | tablet (4:3) | mobile (9:16) | all (mp4/webm/gif)
  --resolution <res>      Video resolution preset: 1080p (Full HD default) | 720p (fast draft)
  --frame-format <fmt>    Intermediate video capture: png (lossless default) | jpeg (fast draft)
  --fps <n>               Frames per second (default: 30 for video, 15 for gif; supports 60)
  --workers <n>           Parallel Headless Chrome tabs for MP4/GIF rendering (default: 2)
  --crf <n>               H.264/VP9 CRF quality factor (default: 16)
  --max-sec <n>           Optional preview trim duration in seconds
  --no-subtitles          Disable burned-in kinetic captions on video export
  --no-sfx                Disable synthesized procedural SFX cues on video export (default: enabled)
  --music <subtle|off>    Procedural background underscore bed on video export (default: subtle)
  --no-music              Disable background underscore bed on video export (alias for --music off)
  --mode <scenes|beats>   Slide granularity for pptx/pdf decks (default: scenes)
  --no-notes              Omit speaker notes (pptx) or archival transcript footer (pdf)
  --no-cover              Omit Slide 1 / Page 1 cover thumbnail
  --slides-head <preset>  Slides opening preset: auto | editorial_cover | chapter_index | cold_open_paradox | visual_hook_first | bold_claim_reveal | question_tension
  --slides-tail <preset>  Slides closing preset: auto | transformed_cover | unified_map | action_rule | qa_horizon | minimal_mark | summary_loop
  --no-embed-assets       For slides format, link ./assets/ instead of inlining data URIs
  --embed-audio           For slides format, inline narration.mp3 inside slides.html
  --audio-src <url>       For slides format (and --format all), audio URL override (default: ./narration.mp3)
  --asset-url <k=url,...> For slides format (and --format all), asset URL override map (repeatable)
  --mount-id <id>         For slides format (and --format all), DOM mount prefix (default: imp_deck)

Ingestion Options (impulse ingest & impulse build --from):
  --from <file>           Source report (.md | .html | .pdf | .txt)
  --assets-dir <dir>      Directory to store extracted inline/PDF images
  --title <text>          Override extracted report title
  --domain <text>         Override detected report domain
  --scenes <n>            Override target scene count (2..6)
  --max-facts <n>         Maximum quantitative facts to extract (default: 8)

Batch Options (impulse batch):
  --inputs <paths|dir>    Comma-separated topic JSON paths or directory of .json specs
  --concurrency <n>       Max parallel video builds (default: 2)
  --agents <spec,...>     Comma-separated agent pool assigned round-robin across batch items
  --no-shared-chrome      Disable shared persistent Headless Chrome QA pool across batch videos
  --no-warm-audio         Disable shared warm local MLX audio daemon for multi-video Kokoro batches
  --allow-qa-fail         Exit 0 even if one or more batch videos fail build or QA verification

Build Options:
  --agent <spec>          Authoring agent (${SUPPORTED_PROVIDERS.join(" | ")})
                          Examples: claude:opus:low (default), codex,
                                    gemini:gemini-2.5-pro:low, anthropic:claude-opus-4-6,
                                    openai:gpt-4.1, ollama:gemma4:12b
  --director <spec>       Optional separate Director agent (Cinematographer & default Story Architect; defaults to --agent)
  --story-agent <spec>    Optional dedicated agent for Stage 1A Story Architect (defaults to --director)
  --hero-agent <spec>     Optional dedicated agent for Stage 2.5 Shared Hero SVG Rig authoring (defaults to --scene-agent)
  --pace <mode>           Natural narrative pacing: auto (default) | short (~55-70s, 3-4 scenes) | story (~90-135s, 5-6 calm scenes)
  --no-hero-rig           Disable Stage 2.5 Shared Hero SVG Rig extraction (scenes draw artwork inline)
  --fast                  Lossless fast mode: Two-Pass Writers' Room + full-bleed bespoke code + parallel Stage 1B||2 + fast surgical diff-patch repair (preserves 100% bespoke illustration quality)
  --split <mode>          Stage 0 Context Rebuilding & story split: auto (default, splits dense multi-arc topics into 2-4 linked episodes) | single (force 1 video) | series (force multi-part series)
  --max-episodes <n>      Maximum episodes when splitting via Stage 0 Context Rebuilder (2..4, default: 3)
  --series-concurrency <n> Parallel episodes rendered simultaneously in series mode (default: 2)
  --author-mode <mode>    Scene authoring engine: code (default, 100% bespoke SVG/Canvas art) | declarative (opt-in compact JSON spec -> deterministic template JS)
  --scene-agent <spec>    Optional separate agent for Stage 3 scene authoring (defaults to --agent; or sonnet when --fast --author-mode declarative)
  --repair-agent <spec>   Optional fast model for Stage 4A surgical diff-patch repairs (e.g. claude:sonnet:low, ollama:qwen2.5-coder:14b; defaults to sonnet under --fast with Opus)
  --director-mode <mode>  Directing pipeline: writers-room (default) | unified | single-pass
  --vibe <vibe>           Retention & tone vibe: editorial (default) | punchy | doomscroll
  --intake-budget <mode>  Cognitive intake & pacing budget: strict | balanced (default) | off
  --ending <archetype>    Native closing archetype: auto (default) | ${ENDING_ARCHETYPE_IDS.join(" | ")}
  --music <subtle|off>    World-matched procedural background underscore: subtle (default) | off
  --no-music              Disable background underscore (alias for --music off)
  --concurrency <n>       Parallel Stage 3 authoring & Stage 4A QA workers per video (default: 4)
  --theme <id>            Lock a cohesive visual world (9 themes: 5 precision + 4 casual: pop_zine_brutalist | arcade_hud | sketch_doodle | editorial_collage; aliases: pop-zine, arcade, doodle, collage)
  --viewport <vp>         Initial player viewport: auto (default) | desktop | tablet | mobile
  --critic <mode>         Stage 4B Vision Critic: auto (local codex-cli/claude-cli, zero API keys) | self | off | codex-cli | claude-cli | openai-api | gemini-api
  --consensus             Enable Multi-Agent Repeated Consensus Review (Claude CLI + Codex CLI) across Story, Hero Rig, and Scene gates
  --review-panel <spec>   Consensus reviewer panel (local CLIs only): auto (default when --consensus set) | claude+codex | claude-cli | codex-cli
  --review-rounds <n>     Max repeated consensus review rounds per gate (1..5, default: 3)
  --review-gates <list>   Consensus checkpoints: all (default: story,hero,scene) or subset (e.g. story,scene)
  --mode <mode>           Layout mode: auto (default, 11 native formats) | open-world (opt-in)
  --scene <id>            Incremental rebuild for a single scene (e.g. s2) reusing cached audio
  --resume                Reuse existing blueprint.json & cached audio in --out directory
  --assets <k=path,...>   Real image/screenshot assets for media-spotlight (repeatable)
  --asset-url <k=url,...> Embed URL override for pharos_embed.json (e.g. hero_ui=/api/files/.../content)
  --audio-src <url>       Audio src embedded in pharos_embed.json (default: ./narration.mp3)
  --mount-id <id>         DOM prefix for embed fragment (default: imp)
  --tts <provider>        TTS provider: openai (default) | kokoro | openai-compat | local (env: IMPULSE_TTS_BASE_URL / IMPULSE_KOKORO_URL)
  --voice <name>          TTS voice name (default: cedar)
  --voice-style <style>   Editorial TTS delivery: documentary (default) | hook | mechanism | verdict
  --no-cache              Bypass SHA-256 audio/alignment cache
  --keep-tmp              Keep intermediate raw audio/WAV scratch files in .tmp/
  --max-repairs <n>       Chrome auto-repair rounds per scene (default: 2)
  --allow-qa-fail         Exit 0 even if Chrome QA verification fails (default: exits 1 on QA failure)
`);
}

async function main() {
  const cmd = process.argv[2] || "help";
  if (cmd === "--version" || cmd === "-v") {
    console.log(`impulse-video v${IMPULSE_VERSION}`);
    return;
  }
  if (cmd === "help" || cmd === "--help" || cmd === "-h") {
    printHelp();
    return;
  }

  if (cmd === "formats") {
    const list = NATIVE_FORMAT_IDS.map((id) => {
      const l = IMPULSE_LAYOUTS[id];
      return { id: l.id, name: l.name, modality: l.modality, bestFor: l.bestFor, reflow: l.reflowNote || "Native 3-viewport slot layout" };
    });
    console.log(JSON.stringify({ version: IMPULSE_VERSION, nativeFormatCount: list.length, formats: list }, null, 2));
    return;
  }

  if (cmd === "themes") {
    const mapTheme = (id) => {
      const t = IMPULSE_THEMES[id];
      return {
        id: t.id,
        name: t.name,
        family: t.family,
        backdrop: t.backdrop,
        gaugeStyle: t.toneLock.gaugeStyle,
        sfxProfile: t.toneLock.sfxProfile,
        captionTheme: t.toneLock.captionTheme,
        bannedSlang: t.toneLock.bannedSlang,
        tagline: t.tagline,
        bestFor: t.bestFor,
      };
    };
    console.log(
      JSON.stringify(
        {
          version: IMPULSE_VERSION,
          totalThemes: PRECISION_THEME_IDS.length + CASUAL_THEME_IDS.length,
          precisionThemes: PRECISION_THEME_IDS.map(mapTheme),
          casualWorlds: CASUAL_THEME_IDS.map(mapTheme),
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === "symbols") {
    const dom = process.argv[3] && !process.argv[3].startsWith("-") ? process.argv[3].toLowerCase() : null;
    const grouped = dom ? { [dom]: listSymbolsByDomain(dom) } : listSymbolsByDomain();
    const total = Object.values(grouped).reduce((a, list) => a + list.length, 0);
    console.log(JSON.stringify({ version: IMPULSE_VERSION, domains: SYMBOL_DOMAINS, totalSymbols: total, symbols: grouped }, null, 2));
    return;
  }

  if (cmd === "batch") {
    const inputsArg = argVal("--inputs");
    const outRoot = argVal("--out");
    if (!inputsArg || !outRoot) {
      printHelp();
      process.exit(1);
    }
    const rawParts = inputsArg.split(",").map((s) => s.trim()).filter(Boolean);
    const files = [];
    for (const part of rawParts) {
      const abs = path.resolve(part);
      const st = await fs.stat(abs);
      if (st.isDirectory()) {
        const entries = (await fs.readdir(abs)).filter((f) => f.endsWith(".json")).sort();
        for (const f of entries) files.push(path.join(abs, f));
      } else {
        files.push(abs);
      }
    }
    const agentsFlag = argVal("--agents");
    const agentsList = agentsFlag
      ? agentsFlag.split(",").map((s) => normalizeAgentSpec(s.trim())).filter(Boolean)
      : undefined;
    const res = await buildImpulseBatch(files, {
      outRoot: path.resolve(outRoot),
      concurrency: Math.max(1, Number(argVal("--concurrency", "2"))),
      agent: normalizeAgentSpec(argVal("--agent", "claude:opus:low")),
      agents: agentsList,
      directorAgent: argVal("--director") ? normalizeAgentSpec(argVal("--director")) : undefined,
      storyAgent: argVal("--story-agent") ? normalizeAgentSpec(argVal("--story-agent")) : undefined,
      sceneAgent: argVal("--scene-agent") ? normalizeAgentSpec(argVal("--scene-agent")) : undefined,
      repairAgent: argVal("--repair-agent") ? normalizeAgentSpec(argVal("--repair-agent")) : undefined,
      fast: hasFlag("--fast"),
      authorMode: argVal("--author-mode", undefined),
      directorMode: argVal("--director-mode", undefined),
      warmAudio: !hasFlag("--no-warm-audio"),
      vibe: argVal("--vibe", undefined),
      intakeBudget: argVal("--intake-budget") ? normalizeIntakeBudget(argVal("--intake-budget")) : undefined,
      opening: argVal("--opening") ? normalizeOpeningPreset(argVal("--opening")) : undefined,
      videoHead: argVal("--video-head") ? normalizeOpeningPreset(argVal("--video-head")) : undefined,
      videoTail: argVal("--video-tail") ? normalizeEndingArchetype(argVal("--video-tail")) : undefined,
      slidesHead: argVal("--slides-head") ? normalizeOpeningPreset(argVal("--slides-head")) : undefined,
      slidesTail: argVal("--slides-tail") ? normalizeSlideEndingPreset(argVal("--slides-tail")) : undefined,
      ending: argVal("--ending") ? normalizeEndingArchetype(argVal("--ending")) : undefined,
      music: hasFlag("--no-music") ? "off" : argVal("--music", undefined),
      theme: argVal("--theme") ? (normalizeThemeId(argVal("--theme")) || argVal("--theme")) : undefined,
      critic: argVal("--critic", "self"),
      consensus: hasFlag("--consensus") || undefined,
      reviewPanel: argVal("--review-panel", undefined),
      reviewRounds: argVal("--review-rounds") ? Number(argVal("--review-rounds")) : undefined,
      reviewGates: argVal("--review-gates", undefined),
      ttsProvider: validateTtsProvider(argVal("--tts", "openai")),
      voice: argVal("--voice", "cedar"),
      defaultViewport: argVal("--viewport", "auto"),
      shareChromePool: !hasFlag("--no-shared-chrome"),
      noCache: hasFlag("--no-cache"),
    });
    console.log(JSON.stringify(res.summary, null, 2));
    const failedBuilds = Number(res.failedCount ?? res.summary?.failed ?? 0);
    const qaFailedCount = Math.max(0, Number(res.summary?.succeeded ?? 0) - Number(res.summary?.passedQa ?? 0));
    if ((failedBuilds > 0 || qaFailedCount > 0) && !hasFlag("--allow-qa-fail")) {
      process.exitCode = 1;
    }
    return;
  }

  if (cmd === "audio-daemon") {
    const port = Number(argVal("--port", "4891"));
    const idleSec = Number(argVal("--idle", "900"));
    const preload = !hasFlag("--no-preload");
    const daemon = await startLocalAudioDaemon({ port, idleSec, preload, keepAlive: true });
    console.log(JSON.stringify({
      ok: true,
      url: daemon.url,
      token: daemon.token,
      reused: daemon.reused,
      pid: daemon.pid || null,
      idleSec,
      hint: `export IMPULSE_AUDIO_DAEMON_URL=${daemon.url} IMPULSE_AUDIO_DAEMON_TOKEN=${daemon.token}`,
    }, null, 2));
    if (!daemon.reused) {
      const stopAndExit = async () => {
        await daemon.stop().catch(() => {});
        process.exit(0);
      };
      process.on("SIGINT", stopAndExit);
      process.on("SIGTERM", stopAndExit);
      // Keep CLI foreground alive until interrupted or idle watchdog exits the child
      if (daemon.closed) await daemon.closed;
    }
    return;
  }

  if (cmd === "doctor") {
    const tools = detectEnvironmentTools();
    const chrome = detectChromeBinary();
    const status = {
      version: IMPULSE_VERSION,
      license: "Apache-2.0",
      nativeFormats: NATIVE_FORMAT_IDS.length,
      ...tools,
      tts: {
        defaultProvider: "openai",
        openaiApiKey: tools.openaiApiKey
          ? "set — needed for default --tts openai (or use --tts kokoro|openai-compat|local for $0 offline voice)"
          : "missing — needed for default --tts openai (or use --tts kokoro|openai-compat|local for $0 offline voice)",
        localSystemTts: Boolean(whichBin("say") || whichBin("espeak-ng")),
        localApiUrlConfigured: Boolean(process.env.IMPULSE_TTS_BASE_URL || process.env.IMPULSE_KOKORO_URL),
      },
      chromeBinary: chrome || null,
      exportTools: {
        pdftotext: whichBin("pdftotext"),
        pdfimages: whichBin("pdfimages"),
        pdftoppm: whichBin("pdftoppm"),
        soffice: whichBin("soffice"),
      },
      ready: Boolean(tools.ffmpeg && tools.ffprobe && chrome),
    };
    console.log(JSON.stringify(status, null, 2));
    if (!status.ready) process.exitCode = 1;
    return;
  }

  if (cmd === "ingest") {
    const fromArg = argVal("--from") || (process.argv[3] && !process.argv[3].startsWith("-") ? process.argv[3] : null);
    if (!fromArg) {
      printHelp();
      process.exit(1);
    }
    const outPath = argVal("--out");
    const assetsOutDir = argVal("--assets-dir") || (outPath ? path.join(path.dirname(path.resolve(outPath)), "ingested_assets") : null);
    const topicSpec = await ingestReportToTopicSpec(path.resolve(fromArg), {
      assetsOutDir,
      title: argVal("--title"),
      domain: argVal("--domain"),
      vibe: argVal("--vibe"),
      theme: argVal("--theme") ? (normalizeThemeId(argVal("--theme")) || argVal("--theme")) : null,
      sceneCount: argVal("--scenes") ? Number(argVal("--scenes")) : null,
      maxFacts: Number(argVal("--max-facts", "8")),
    });
    if (outPath) {
      const absOut = path.resolve(outPath);
      await fs.mkdir(path.dirname(absOut), { recursive: true });
      await fs.writeFile(absOut, JSON.stringify(topicSpec, null, 2) + "\n", "utf8");
      console.log(JSON.stringify({ ok: true, outPath: absOut, id: topicSpec.id, title: topicSpec.title, domain: topicSpec.domain, preferredThemeId: topicSpec.preferredThemeId, facts: topicSpec.facts.length, assets: Object.keys(topicSpec.assets || {}) }, null, 2));
    } else {
      console.log(JSON.stringify(topicSpec, null, 2));
    }
    return;
  }

  if (cmd === "studio") {
    const buildDirArg = argVal("--dir") || (process.argv[3] && !process.argv[3].startsWith("-") ? process.argv[3] : null);
    const workspaceArg = argVal("--workspace");
    const port = Number(argVal("--port", "4892"));
    const host = argVal("--host", "127.0.0.1");
    if (!["127.0.0.1", "localhost", "::1"].includes(String(host).trim().toLowerCase())) {
      throw new Error(`impulse studio only binds to loopback hosts (127.0.0.1, localhost, ::1); refused --host ${host}`);
    }
    const openBrowser = !hasFlag("--no-open");
    let resolvedWorkspace = workspaceArg ? path.resolve(workspaceArg) : null;
    if (!buildDirArg && !resolvedWorkspace) {
      const distCandidate = path.resolve("dist");
      try {
        await fs.access(distCandidate);
        resolvedWorkspace = distCandidate;
      } catch {
        resolvedWorkspace = path.resolve("studio_projects");
        await fs.mkdir(resolvedWorkspace, { recursive: true });
      }
    }
    const studio = await startImpulseStudio({
      buildDir: buildDirArg ? path.resolve(buildDirArg) : null,
      workspaceDir: resolvedWorkspace,
      host,
      port,
      openBrowser,
    });
    console.log(JSON.stringify({
      ok: true,
      url: studio.url,
      mode: studio.mode,
      workspaceDir: studio.workspaceDir,
      buildDir: studio.buildDir,
      version: IMPULSE_VERSION,
    }, null, 2));
    const shutdown = async () => {
      await studio.close().catch(() => {});
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    return;
  }

  if (cmd === "export") {
    const buildDir = argVal("--dir") || (process.argv[3] && !process.argv[3].startsWith("-") ? process.argv[3] : null);
    if (!buildDir) {
      printHelp();
      process.exit(1);
    }
    const absDir = path.resolve(buildDir);
    const format = String(argVal("--format", "mp4")).toLowerCase();
    const outArg = argVal("--out");
    const viewport = String(argVal("--viewport", "desktop")).toLowerCase();
    const resolution = String(argVal("--resolution", "1080p")).toLowerCase();
    const frameFormat = String(argVal("--frame-format", "png")).toLowerCase();
    const fps = argVal("--fps") ? Number(argVal("--fps")) : (format === "gif" ? 15 : 30);
    const workers = Math.max(1, Number(argVal("--workers", "2")));
    const crf = Number(argVal("--crf", "16"));
    const maxDurationSec = argVal("--max-sec") ? Number(argVal("--max-sec")) : null;
    const includeSubtitles = !hasFlag("--no-subtitles");
    const includeSfx = hasFlag("--no-sfx") ? false : undefined;
    const musicMode = hasFlag("--no-music") ? "off" : argVal("--music", undefined);
    const mode = String(argVal("--mode", "scenes")).toLowerCase();
    const includeNotes = !hasFlag("--no-notes");
    const includeCover = hasFlag("--no-cover") ? false : undefined;
    const slidesHead = argVal("--slides-head") ? normalizeOpeningPreset(argVal("--slides-head")) : undefined;
    const slidesTail = argVal("--slides-tail") ? normalizeSlideEndingPreset(argVal("--slides-tail")) : undefined;
    const embedAssets = !hasFlag("--no-embed-assets");
    const embedAudio = hasFlag("--embed-audio");

    if (format === "slides") {
      const outPath = outArg ? path.resolve(outArg) : path.join(absDir, "exports", "slides.html");
      const res = await exportImpulseSlides({
        buildDir: absDir,
        outPath,
        audioSrc: argVal("--audio-src", null),
        assetUrls: collectKvFlags("--asset-url"),
        embedAssets,
        embedAudio,
        includeCover,
        slidesHead,
        slidesTail,
        defaultViewport: viewport === "all" ? "desktop" : viewport,
        mountId: argVal("--mount-id", "imp_deck"),
      });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (format === "mp4" || format === "webm" || format === "gif") {
      const res = await exportImpulseVideo({
        buildDir: absDir,
        outPath: outArg ? path.resolve(outArg) : null,
        format,
        viewport,
        resolution,
        frameFormat,
        fps,
        workers,
        crf,
        maxDurationSec,
        includeSubtitles,
        includeSfx,
        musicMode,
      });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (format === "pptx") {
      const outPath = outArg ? path.resolve(outArg) : path.join(absDir, "exports", "deck.pptx");
      const res = await exportImpulsePptx({ buildDir: absDir, outPath, mode, includeNotes, includeCover });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (format === "pdf") {
      const outPath = outArg ? path.resolve(outArg) : path.join(absDir, "exports", "deck.pdf");
      const res = await exportImpulsePdf({ buildDir: absDir, outPath, mode, includeNotes, includeCover });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (format === "all") {
      const exportDir = outArg ? path.resolve(outArg) : path.join(absDir, "exports");
      await fs.mkdir(exportDir, { recursive: true });
      const slidesRes = await exportImpulseSlides({
        buildDir: absDir,
        outPath: path.join(exportDir, "slides.html"),
        audioSrc: argVal("--audio-src", null),
        assetUrls: collectKvFlags("--asset-url"),
        embedAssets,
        embedAudio,
        includeCover,
        slidesHead,
        slidesTail,
        defaultViewport: viewport === "all" ? "desktop" : viewport,
        mountId: argVal("--mount-id", "imp_deck"),
      });
      const mp4Res = await exportImpulseVideo({
        buildDir: absDir,
        outPath: path.join(exportDir, "video.mp4"),
        format: "mp4",
        viewport: "all",
        resolution,
        frameFormat,
        fps,
        workers,
        crf,
        maxDurationSec,
        includeSubtitles,
        includeSfx,
        musicMode,
      });
      const pptxRes = await exportImpulsePptx({ buildDir: absDir, outPath: path.join(exportDir, "deck.pptx"), mode, includeNotes, includeCover });
      const pdfRes = await exportImpulsePdf({ buildDir: absDir, outPath: path.join(exportDir, "deck.pdf"), mode, includeNotes, includeCover });
      console.log(JSON.stringify({ ok: true, format: "all", exportDir, slides: slidesRes, video: mp4Res, pptx: pptxRes, pdf: pdfRes }, null, 2));
      return;
    }

    throw new Error(`Unsupported export format "${format}". Use: slides | mp4 | webm | gif | pptx | pdf | all`);
  }

  if (cmd === "build" || cmd === "render" || cmd === "series") {
    const inputPath = argVal("--input");
    const fromPath = argVal("--from");
    const outDir = argVal("--out");
    if ((!inputPath && !fromPath) || !outDir) {
      printHelp();
      process.exit(1);
    }
    let topicSpec;
    let inputDir;
    if (fromPath) {
      const absFrom = path.resolve(fromPath);
      const absOut = path.resolve(outDir);
      await fs.mkdir(absOut, { recursive: true });
      topicSpec = await ingestReportToTopicSpec(absFrom, {
        assetsOutDir: path.join(absOut, ".ingest_assets"),
        title: argVal("--title"),
        domain: argVal("--domain"),
        vibe: argVal("--vibe", null),
        theme: argVal("--theme") ? (normalizeThemeId(argVal("--theme")) || argVal("--theme")) : null,
        sceneCount: argVal("--scenes") ? Number(argVal("--scenes")) : null,
        maxFacts: Number(argVal("--max-facts", "8")),
      });
      await fs.writeFile(path.join(absOut, "ingested_topic.json"), JSON.stringify(topicSpec, null, 2) + "\n", "utf8");
      inputDir = path.dirname(absFrom);
    } else {
      const absInput = path.resolve(inputPath);
      topicSpec = JSON.parse(await fs.readFile(absInput, "utf8"));
      inputDir = path.dirname(absInput);
    }
    const splitOpt = cmd === "series"
      ? "series"
      : (argVal("--split") ? normalizeSplitMode(argVal("--split")) : "auto");
    const buildRunner = cmd === "series" ? buildImpulseSeries : buildImpulseVideo;
    const manifest = await buildRunner(topicSpec, {
      outDir,
      inputDir,
      split: splitOpt,
      maxEpisodes: argVal("--max-episodes") ? Number(argVal("--max-episodes")) : undefined,
      seriesConcurrency: argVal("--series-concurrency") ? Number(argVal("--series-concurrency")) : undefined,
      agent: normalizeAgentSpec(argVal("--agent", "claude:opus:low")),
      directorAgent: argVal("--director") ? normalizeAgentSpec(argVal("--director")) : undefined,
      storyAgent: argVal("--story-agent") ? normalizeAgentSpec(argVal("--story-agent")) : undefined,
      heroAgent: argVal("--hero-agent") ? normalizeAgentSpec(argVal("--hero-agent")) : undefined,
      sceneAgent: argVal("--scene-agent") ? normalizeAgentSpec(argVal("--scene-agent")) : undefined,
      repairAgent: argVal("--repair-agent") ? normalizeAgentSpec(argVal("--repair-agent")) : undefined,
      pace: argVal("--pace") ? normalizePacingMode(argVal("--pace")) : undefined,
      scenes: argVal("--scenes") ? Number(argVal("--scenes")) : undefined,
      noHeroRig: hasFlag("--no-hero-rig"),
      fast: hasFlag("--fast"),
      authorMode: argVal("--author-mode", undefined),
      directorMode: argVal("--director-mode", undefined),
      concurrency: argVal("--concurrency") ? Math.max(1, Number(argVal("--concurrency"))) : undefined,
      vibe: argVal("--vibe", undefined),
      intakeBudget: argVal("--intake-budget") ? normalizeIntakeBudget(argVal("--intake-budget")) : undefined,
      opening: argVal("--opening") ? normalizeOpeningPreset(argVal("--opening")) : undefined,
      videoHead: argVal("--video-head") ? normalizeOpeningPreset(argVal("--video-head")) : undefined,
      videoTail: argVal("--video-tail") ? normalizeEndingArchetype(argVal("--video-tail")) : undefined,
      slidesHead: argVal("--slides-head") ? normalizeOpeningPreset(argVal("--slides-head")) : undefined,
      slidesTail: argVal("--slides-tail") ? normalizeSlideEndingPreset(argVal("--slides-tail")) : undefined,
      ending: argVal("--ending") ? normalizeEndingArchetype(argVal("--ending")) : undefined,
      music: hasFlag("--no-music") ? "off" : argVal("--music", undefined),
      theme: argVal("--theme") ? (normalizeThemeId(argVal("--theme")) || argVal("--theme")) : undefined,
      defaultViewport: argVal("--viewport", "auto"),
      critic: argVal("--critic", undefined),
      consensus: hasFlag("--consensus") || undefined,
      reviewPanel: argVal("--review-panel", undefined),
      reviewRounds: argVal("--review-rounds") ? Number(argVal("--review-rounds")) : undefined,
      reviewGates: argVal("--review-gates", undefined),
      mode: argVal("--mode", "auto"),
      resume: hasFlag("--resume"),
      onlyScene: argVal("--scene"),
      assets: collectKvFlags("--assets"),
      assetUrls: collectKvFlags("--asset-url"),
      audioSrc: argVal("--audio-src", "./narration.mp3"),
      mountId: argVal("--mount-id", "imp"),
      ttsProvider: validateTtsProvider(argVal("--tts", "openai")),
      voice: argVal("--voice", "cedar"),
      voiceStyle: argVal("--voice-style", "documentary"),
      noCache: hasFlag("--no-cache"),
      keepTmp: hasFlag("--keep-tmp"),
      maxRepairRounds: Number(argVal("--max-repairs", "2")),
    });
    console.log(JSON.stringify(manifest.outputs, null, 2));
    if (manifest.verification && manifest.verification.passed === false && !hasFlag("--allow-qa-fail")) {
      process.exitCode = 1;
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error("Impulse fatal:", err?.message || err);
  process.exit(1);
});
