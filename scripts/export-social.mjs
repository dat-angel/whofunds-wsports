#!/usr/bin/env node
/** Render social-ready PNGs from visualizations.html export mode. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..");
const OUT_DIR = path.join(REPO, "exports", "samples");

const VIEWS = ["network", "mix", "matrix"];
const FORMATS = [
  { id: "1080x1350", width: 1080, height: 1350, cls: "" },
  { id: "1080x1080", width: 1080, height: 1080, cls: "square" },
];

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  const map = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "text/json; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
    ".svg": "image/svg+xml",
  };
  return map[ext] || "application/octet-stream";
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split("?")[0]);
      const rel = urlPath === "/" ? "/visualizations.html" : urlPath;
      const file = path.join(REPO, rel.replace(/^\//, ""));
      if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      res.writeHead(200, { "Content-Type": contentType(file) });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const server = await startServer();
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch();
  const page = await browser.newPage();

  for (const view of VIEWS) {
    for (const fmt of FORMATS) {
      const scope = view === "network" ? "&scope=multi" : "";
      const url = `${base}/visualizations.html?export=${view}&format=${fmt.id}${scope}`;
      await page.setViewportSize({ width: fmt.width, height: fmt.height });
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      const frame = page.locator("#export-frame");
      const out = path.join(OUT_DIR, `who-funds-${view}-${fmt.id}.png`);
      await frame.screenshot({ path: out, omitBackground: false });
      console.log("wrote", path.relative(REPO, out));
    }
  }

  await browser.close();
  server.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});