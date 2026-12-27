#!/usr/bin/env node
/**
 * Zero-dependency local static server for PawYield AI.
 * Run with: node server.mjs
 * License: MIT
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, "app");
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

export function createServer() {
  return http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    const safeRel = path.normalize(reqPath === "/" ? "/index.html" : reqPath).replace(/^(\.\.[/\\])+/, "");
    const fullPath = path.join(APP_DIR, safeRel);
    if (!fullPath.startsWith(APP_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const srv = createServer();
  srv.listen(PORT, "127.0.0.1", () => {
    console.log(`PawYield AI running locally at http://127.0.0.1:${PORT}`);
  });
}
