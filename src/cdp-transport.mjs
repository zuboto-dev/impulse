/**
 * impulse/src/cdp-transport.mjs — Cross-worker-safe Headless Chrome CDP transport (Apache-2.0)
 *
 * Uses `--remote-debugging-pipe` (POSIX fd 3/4, zero loopback TCP ports) by default on Linux/macOS
 * so sibling worker processes on the same host cannot discover or attach to each other's Chrome
 * DevTools endpoints. Falls back to `--remote-debugging-port=0` on Windows or when
 * `IMPULSE_CDP_TRANSPORT=ws` is explicitly set.
 */
import { spawn } from "node:child_process";

/**
 * Launches Headless Chrome and returns `{ chrome, ws }` where `ws` implements the minimal
 * WebSocket-compatible CDP surface (`send`, `close`, `onmessage`, `onerror`, `onclose`).
 */
export async function launchHeadlessChromeCdp(chromeBin, baseArgs, { timeoutMs = 15000 } = {}) {
  const usePipe = process.platform !== "win32" && process.env.IMPULSE_CDP_TRANSPORT !== "ws";
  if (usePipe) {
    const chrome = spawn(
      chromeBin,
      [...baseArgs, "--remote-debugging-pipe", "about:blank"],
      { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] },
    );
    const tx = chrome.stdio[3];
    const rx = chrome.stdio[4];
    let stderr = "";
    chrome.stderr?.on("data", (d) => {
      stderr += d.toString();
      if (stderr.length > 4096) stderr = stderr.slice(-2048);
    });

    let closed = false;
    const ws = {
      onmessage: null,
      onerror: null,
      onclose: null,
      send(payload) {
        if (closed || !tx || tx.destroyed || !tx.writable) {
          throw new Error("Chrome CDP pipe is closed");
        }
        const raw = typeof payload === "string" ? Buffer.from(payload, "utf8") : Buffer.from(payload);
        tx.write(Buffer.concat([raw, Buffer.from([0])]));
      },
      close() {
        closed = true;
        try { tx?.end(); } catch {}
        try { rx?.destroy(); } catch {}
      },
    };

    let buf = Buffer.alloc(0);
    rx.on("data", (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      let idx;
      while ((idx = buf.indexOf(0)) !== -1) {
        const frame = buf.subarray(0, idx).toString("utf8");
        buf = buf.subarray(idx + 1);
        if (frame && typeof ws.onmessage === "function") {
          ws.onmessage({ data: frame });
        }
      }
    });

    const emitClose = () => {
      if (closed) return;
      closed = true;
      if (typeof ws.onclose === "function") ws.onclose();
    };
    const emitError = (err) => {
      if (closed) return;
      if (typeof ws.onerror === "function") ws.onerror(err);
    };
    rx.on("end", emitClose);
    rx.on("close", emitClose);
    rx.on("error", emitError);
    tx.on("error", emitError);

    // Handshake with Browser.getVersion to verify the pipe is ready and fail fast on early Chrome exit.
    try {
      await new Promise((resolve, reject) => {
        let settled = false;
        const done = (fn, arg) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          chrome.off("error", onErr);
          chrome.off("exit", onExit);
          ws.onmessage = null;
          fn(arg);
        };
        const onErr = (err) => done(reject, err);
        const onExit = (code) => done(reject, new Error(`Chrome exited early (${code}): ${stderr.slice(-280)}`));
        const timer = setTimeout(
          () => done(reject, new Error(`Chrome CDP pipe startup timeout: ${stderr.slice(-280)}`)),
          timeoutMs,
        );
        chrome.once("error", onErr);
        chrome.once("exit", onExit);
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.id === 0) done(resolve);
          } catch {}
        };
        try {
          ws.send(JSON.stringify({ id: 0, method: "Browser.getVersion" }));
        } catch (err) {
          done(reject, err);
        }
      });
    } catch (err) {
      ws.close();
      try { chrome.kill("SIGKILL"); } catch {}
      throw err;
    }

    return { chrome, ws };
  }

  const chrome = spawn(
    chromeBin,
    [...baseArgs, "--remote-debugging-port=0", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  let browserWsUrl;
  let ws;
  try {
    browserWsUrl = await new Promise((resolve, reject) => {
      let stderr = "";
      const timer = setTimeout(
        () => reject(new Error(`Chrome CDP startup timeout: ${stderr.slice(-280)}`)),
        timeoutMs,
      );
      chrome.stderr.on("data", (d) => {
        stderr += d.toString();
        const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
      chrome.once("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      chrome.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (${code}): ${stderr.slice(-280)}`));
      });
    });

    ws = new WebSocket(browserWsUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = (ev) => reject(new Error(`Chrome CDP WebSocket error: ${ev?.message || "connection failed"}`));
    });
  } catch (err) {
    try { ws?.close(); } catch {}
    try { chrome.kill("SIGKILL"); } catch {}
    throw err;
  }
  return { chrome, ws };
}
