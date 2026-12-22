/**
 * impulse/src/adapters.mjs — Zero-Dependency Multi-Agent & Local Model Adapter (Apache-2.0)
 *
 * Supported providers (no silent fallbacks!):
 *   - "claude:opus:low" (aliases: "opus", "opus-low")               -> Claude CLI
 *   - "codex" / "codex:<model>:low" (default: "codex:default:low")  -> Codex CLI
 *   - "gemini:gemini-2.5-pro" (aliases: "gemini", "gemini-flash")   -> Gemini CLI (if installed) or Gemini REST API
 *   - "gemini-cli:gemini-2.5-pro"                                   -> Gemini CLI directly
 *   - "anthropic:claude-opus-4-6" (aliases: "anthropic")            -> Anthropic Messages REST API
 *   - "openai:gpt-4.1" (aliases: "openai", "gpt-4.1")               -> OpenAI Chat Completions API
 *   - "ollama:gemma4:12b" / "local:<model>" / "openai-compat:<m>"   -> Local OpenAI-compatible endpoint ($0)
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { assertReferenceFree } from "./themes.mjs";

export const SUPPORTED_PROVIDERS = [
  "claude",
  "codex",
  "agy",
  "gemini",
  "gemini-cli",
  "gemini-api",
  "anthropic",
  "openai",
  "ollama",
  "local",
  "openai-compat",
];

export function normalizeAgentSpec(raw = "claude:opus:low") {
  const s = String(raw ?? "").trim() || "claude:opus:low";
  if (s.includes(":")) return s;
  if (s === "opus" || s === "opus-low") return "claude:opus:low";
  if (s === "sonnet" || s === "sonnet-low") return "claude:sonnet:low";
  if (s === "haiku" || s === "haiku-low") return "claude:haiku:low";
  if (s === "codex" || s === "codex-low") return "codex:default:low";
  if (s === "agy") return "agy:default:low";
  if (s === "gemini" || s === "gemini-pro") return "gemini:gemini-2.5-pro:low";
  if (s === "gemini-flash") return "gemini:gemini-2.5-flash:low";
  if (s === "anthropic" || s === "claude-api") return "anthropic:claude-opus-4-6:low";
  if (s === "openai") return "openai:gpt-4.1";
  if (s === "ollama") return "ollama:gemma4:12b";
  if (s === "local") return "local:gemma4:12b";
  if (s.startsWith("gpt-")) return `openai:${s}`;
  if (s.startsWith("gemini-")) return `gemini:${s}`;
  return `claude:${s}:low`;
}

export function resolveRepairAgentSpec(explicitRepairAgent = null, fallbackAgent = "claude:opus:low") {
  const raw = explicitRepairAgent ?? process.env.IMPULSE_REPAIR_AGENT ?? null;
  const trimmed = raw !== null && raw !== undefined ? String(raw).trim() : "";
  if (!trimmed || /^(same|default|inherit|none|off)$/i.test(trimmed)) {
    return normalizeAgentSpec(fallbackAgent);
  }
  return normalizeAgentSpec(trimmed);
}

export function parseAgentSpec(rawSpec = "claude:opus:low") {
  const spec = normalizeAgentSpec(rawSpec);
  const firstColon = spec.indexOf(":");
  if (firstColon < 0) return { spec, provider: spec, model: "", effort: "low" };
  const provider = spec.slice(0, firstColon).toLowerCase();
  const rest = spec.slice(firstColon + 1);

  // Preserve model tags with colons for ollama/local (e.g., "ollama:gemma4:12b")
  if (provider === "ollama" || provider === "local" || provider === "openai-compat") {
    return { spec, provider, model: rest, effort: "default" };
  }

  const lastColon = rest.lastIndexOf(":");
  if (lastColon >= 0) {
    const tail = rest.slice(lastColon + 1).toLowerCase();
    if (["low", "medium", "high", "xhigh", "max", "minimal", "default", "none"].includes(tail)) {
      return { spec, provider, model: rest.slice(0, lastColon), effort: tail };
    }
  }
  return { spec, provider, model: rest, effort: "low" };
}

export function detectEnvironmentTools() {
  const hasCmd = (cmd) => spawnSync("which", [cmd], { encoding: "utf8" }).status === 0;
  return {
    node: process.version,
    ffmpeg: hasCmd("ffmpeg"),
    ffprobe: hasCmd("ffprobe"),
    uv: hasCmd("uv"),
    claudeCli: hasCmd("claude"),
    codexCli: hasCmd("codex"),
    agyCli: hasCmd("agy"),
    geminiCli: hasCmd("gemini"),
    ollamaCli: hasCmd("ollama"),
    openaiApiKey: Boolean(process.env.OPENAI_API_KEY),
    anthropicApiKey: Boolean(process.env.ANTHROPIC_API_KEY),
    geminiApiKey: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
  };
}

function getModelTimeoutMs() {
  const n = Number(process.env.IMPULSE_MODEL_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 300000;
}

let cachedHasGeminiCli = null;
function hasGeminiCli() {
  if (cachedHasGeminiCli === null) {
    cachedHasGeminiCli = spawnSync("which", ["gemini"], { encoding: "utf8" }).status === 0;
  }
  return cachedHasGeminiCli;
}

function killWithFallback(child) {
  try {
    child.kill("SIGTERM");
  } catch {}
  const force = setTimeout(() => {
    try {
      child.kill("SIGKILL");
    } catch {}
  }, 3000);
  if (typeof force.unref === "function") force.unref();
}

function callAgyCli(prompt, model, effort, spec, label, t0) {
  const timeoutMs = getModelTimeoutMs();
  const fullPrompt = `Do NOT invoke any tools, shell commands, or file reads. Respond with raw text only.\n\n${prompt}`;
  const args = ["--disable-slash-commands", "--output-format", "json"];
  if (model && model.toLowerCase() !== "default") {
    args.push("--model", model);
  }
  const hasTierSuffix = /-(low|medium|high|xhigh|max)$/i.test(model || "");
  if (effort && effort !== "default" && effort !== "none" && !hasTierSuffix) {
    args.push("--effort", effort);
  }
  args.push(`--print=${fullPrompt}`);
  return new Promise((resolve, reject) => {
    const child = spawn("agy", args, { cwd: os.tmpdir(), stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      killWithFallback(child);
      reject(new Error(`AGY CLI [${spec}] timeout ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      const raw = stdout.trim();
      if (code !== 0 || !raw) {
        return reject(new Error(`AGY CLI [${spec}:${label}] exit=${code}: ${stderr.slice(0, 260)}`));
      }
      let text = raw;
      try {
        const env = JSON.parse(raw);
        if (env && typeof env.response === "string") {
          text = env.response.trim();
        }
      } catch {
        // Fallback to raw text if CLI returned plain text
      }
      if (!text) {
        return reject(new Error(`AGY CLI [${spec}:${label}] empty response`));
      }
      resolve({ text, sec, spec });
    });
  });
}

function callGeminiCli(prompt, model, spec, label, t0) {
  const timeoutMs = getModelTimeoutMs();
  const args = ["-p", ""];
  if (model) args.unshift("-m", model);
  return new Promise((resolve, reject) => {
    const child = spawn("gemini", args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      killWithFallback(child);
      reject(new Error(`Gemini CLI [${spec}] timeout ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.stdin.on("error", () => {});
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      if (code !== 0 || !stdout.trim()) {
        return reject(new Error(`Gemini CLI [${spec}:${label}] exit=${code}: ${stderr.slice(0, 260)}`));
      }
      resolve({ text: stdout.trim(), sec, spec });
    });
    child.stdin.write(prompt);
    child.stdin.end();
  });
}

export async function callImpulseModel(prompt, rawSpec = "claude:opus:low", label = "impulse") {
  assertReferenceFree(prompt, label);
  const { spec, provider, model, effort } = parseAgentSpec(rawSpec);
  const timeoutMs = getModelTimeoutMs();
  const t0 = performance.now();

  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new Error(
      `Unsupported Impulse provider "${provider}" in "${spec}". Supported: ${SUPPORTED_PROVIDERS.join(", ")}`
    );
  }

  if (provider === "codex") {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "impulse-codex-"));
    const outFile = path.join(tmpDir, "last_msg.txt");
    const args = ["exec"];
    if (model && model.toLowerCase() !== "default") {
      args.push("-m", model);
    }
    if (effort && effort !== "default" && effort !== "none") {
      args.push("-c", `model_reasoning_effort="${effort}"`);
    }
    args.push(
      "--skip-git-repo-check",
      "--sandbox", "read-only",
      "-o", outFile,
      "-"
    );
    try {
      const res = await new Promise((resolve, reject) => {
        const child = spawn("codex", args, { stdio: ["pipe", "pipe", "pipe"] });
        let stderr = "";
        const timer = setTimeout(() => {
          killWithFallback(child);
          reject(new Error(`Codex [${spec}] timeout ${Math.round(timeoutMs / 1000)}s`));
        }, timeoutMs);
        child.stderr.on("data", (d) => (stderr += d.toString()));
        child.stdin.on("error", () => {});
        child.on("error", (err) => {
          clearTimeout(timer);
          reject(err);
        });
        child.on("close", (code) => {
          clearTimeout(timer);
          resolve({ code, stderr });
        });
        child.stdin.write(prompt);
        child.stdin.end();
      });
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      const text = (await fs.readFile(outFile, "utf8").catch(() => "")).trim();
      if (res.code !== 0 || !text) {
        throw new Error(`Codex [${spec}:${label}] exit=${res.code}: ${res.stderr.slice(-260)}`);
      }
      return { text, sec, spec };
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  if (provider === "agy") {
    return callAgyCli(prompt, model || "default", effort, spec, label, t0);
  }

  if (provider === "gemini-cli") {
    return callGeminiCli(prompt, model || "gemini-2.5-pro", spec, label, t0);
  }

  if (provider === "gemini" || provider === "gemini-api") {
    if (provider === "gemini" && hasGeminiCli()) {
      return callGeminiCli(prompt, model || "gemini-2.5-pro", spec, label, t0);
    }
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY (or GOOGLE_API_KEY) missing and `gemini` CLI not found");
    }
    const modelId = model || "gemini-2.5-pro";
    const base = (process.env.IMPULSE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.25 },
    };
    let res;
    let rawBody;
    try {
      res = await fetch(`${base}/models/${encodeURIComponent(modelId)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      rawBody = await res.text();
    } catch (err) {
      const e = new Error(`Gemini [${spec}:${label}] network error: ${err?.message || err}`, { cause: err });
      e.isProviderTransportError = true;
      throw e;
    }
    let j = {};
    try { j = rawBody ? JSON.parse(rawBody) : {}; } catch {}
    const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
    if (!res.ok) {
      const e = new Error(`Gemini [${spec}:${label}] HTTP ${res.status}: ${j.error?.message || rawBody.slice(0, 220)}`);
      e.isProviderTransportError = true;
      e.httpStatus = res.status;
      throw e;
    }
    const parts = j.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || "").join("").trim();
    if (!text) throw new Error(`Gemini [${spec}:${label}] empty response`);
    return { text, sec, spec };
  }

  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY missing");
    const base = (process.env.IMPULSE_ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/$/, "");
    const body = {
      model: model || "claude-opus-4-6",
      max_tokens: 8192,
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }],
    };
    let res;
    let rawBody;
    try {
      res = await fetch(`${base}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      rawBody = await res.text();
    } catch (err) {
      const e = new Error(`Anthropic [${spec}:${label}] network error: ${err?.message || err}`, { cause: err });
      e.isProviderTransportError = true;
      throw e;
    }
    let j = {};
    try { j = rawBody ? JSON.parse(rawBody) : {}; } catch {}
    const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
    if (!res.ok) {
      const e = new Error(`Anthropic [${spec}:${label}] HTTP ${res.status}: ${j.error?.message || rawBody.slice(0, 220)}`);
      e.isProviderTransportError = true;
      e.httpStatus = res.status;
      throw e;
    }
    const text = (j.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    if (!text) throw new Error(`Anthropic [${spec}:${label}] empty response`);
    return { text, sec, spec };
  }

  if (provider === "openai" || provider === "ollama" || provider === "local" || provider === "openai-compat") {
    const isLocal = provider !== "openai";
    const apiKey = isLocal
      ? process.env.IMPULSE_LOCAL_API_KEY || process.env.OLLAMA_API_KEY || "ollama"
      : process.env.OPENAI_API_KEY;
    if (!isLocal && !apiKey) throw new Error("OPENAI_API_KEY missing");

    const rawLocalHost = process.env.IMPULSE_LOCAL_BASE_URL || process.env.IMPULSE_OLLAMA_URL || process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
    const normalizedLocal = rawLocalHost.replace(/\/$/, "");
    const defaultLocal = /\/v1$/i.test(normalizedLocal) ? normalizedLocal : `${normalizedLocal}/v1`;
    const base = (
      isLocal
        ? defaultLocal
        : process.env.IMPULSE_OPENAI_BASE_URL || "https://api.openai.com/v1"
    ).replace(/\/$/, "");

    const resolvedModel = model && model.toLowerCase() !== "default"
      ? model
      : (isLocal ? "gemma4:12b" : "gpt-4.1");
    const body = {
      model: resolvedModel,
      messages: [{ role: "user", content: prompt }],
    };
    if (!isLocal && effort && resolvedModel.startsWith("gpt-5")) body.reasoning_effort = effort;
    else if (!resolvedModel.startsWith("gpt-5")) body.temperature = 0.2;

    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    let res;
    let rawBody;
    try {
      res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      rawBody = await res.text();
    } catch (err) {
      const e = new Error(`${provider} [${spec}:${label}] network error: ${err?.message || err}`, { cause: err });
      e.isProviderTransportError = true;
      throw e;
    }
    let j = {};
    try { j = rawBody ? JSON.parse(rawBody) : {}; } catch {}
    const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
    if (!res.ok) {
      const e = new Error(`${provider} [${spec}:${label}] HTTP ${res.status}: ${j.error?.message || rawBody.slice(0, 220)}`);
      e.isProviderTransportError = true;
      e.httpStatus = res.status;
      throw e;
    }
    const text = (j.choices?.[0]?.message?.content || "").trim();
    if (!text) throw new Error(`${provider} [${spec}:${label}] empty response`);
    return { text, sec, spec };
  }

  // Claude CLI (stateless text-only call: skip user hooks & MCP server boot for fast, deterministic latency)
  const cliArgs = [
    "-p",
    "--model", model || "opus",
    "--tools", "",
    "--no-session-persistence",
    "--strict-mcp-config",
    "--mcp-config", "{\"mcpServers\":{}}",
    "--settings", "{\"disableAllHooks\":true}",
  ];
  if (effort && effort !== "default") cliArgs.push("--effort", effort);
  return new Promise((resolve, reject) => {
    const child = spawn("claude", cliArgs, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      killWithFallback(child);
      reject(new Error(`Claude [${spec}] timeout ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.stdin.on("error", () => {});
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const sec = Number(((performance.now() - t0) / 1000).toFixed(2));
      if (code !== 0 || !stdout.trim()) {
        return reject(new Error(`Claude [${spec}:${label}] exit=${code}: ${stderr.slice(0, 260)}`));
      }
      resolve({ text: stdout.trim(), sec, spec });
    });
    child.stdin.write(prompt);
    child.stdin.end();
  });
}
