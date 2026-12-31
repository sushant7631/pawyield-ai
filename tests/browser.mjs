/**
 * Minimal headless Chrome driver over the DevTools Protocol (no npm dependencies).
 * Used by tests/run_tests.mjs and tests/capture_screenshots.mjs.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function findChrome() {
  const candidates = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launchChrome() {
  const bin = findChrome();
  if (!bin) throw new Error("Chrome not found. Set CHROME_PATH.");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pawyield-chrome-"));
  const proc = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const portFile = path.join(dir, "DevToolsActivePort");
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      errors.push(msg.params.entry.text + " " + (msg.params.entry.url || ""));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
  const downloads = path.join(dir, "downloads");
  fs.mkdirSync(downloads);
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });

  const evaluate = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const waitFor = async (expr, timeout = 8000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (await evaluate(expr).catch(() => false)) return; await sleep(50); }
    throw new Error("Timed out waiting for " + expr);
  };
  return {
    errors, downloads, send, evaluate, waitFor, sleep,
    viewport: (width, height, scale = 1, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile }),
    async goto(url, timeout = 8000) { await send("Page.navigate", { url }); await waitFor("document.body && document.body.dataset.ready === 'true'", timeout); },
    async key(key) {
      const codes = { ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35, Tab: 9, Enter: 13 };
      for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: codes[key] });
    },
    async screenshot(file) {
      const h = await evaluate("document.documentElement.scrollHeight");
      const w = await evaluate("document.documentElement.clientWidth");
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      fs.writeFileSync(file, Buffer.from(data, "base64"));
    },
    async close() {
      ws.close(); proc.kill();
      await sleep(200);
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    },
  };
}
