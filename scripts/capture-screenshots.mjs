#!/usr/bin/env node
/** PR screenshots: visualizations page at desktop and 390px wide. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { useRenderCache } from "./render-cache.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..");
const OUT_DIR = path.join(REPO, "exports", "samples", "pr-screenshots");

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  const map = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "text/json; charset=utf-8",
  };
  return map[ext] || "application/octet-stream";
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split("?")[0]);
      const rel = urlPath === "/" ? "/visualizations.html" : urlPath;
      const file = path.join(REPO, rel.replace(/^\//, ""));
      if (!file.startsWith(REPO) || !fs.existsSync(file)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": contentType(file) });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: width === 390 ? 2400 : 1800 });
  await page.goto("http://127.0.0.1:PORT/visualizations.html".replace("PORT", page._port), {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(800);
  const out = path.join(OUT_DIR, name);
  await page.screenshot({ path: out, fullPage: true });
  console.log("wrote", path.relative(REPO, out));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const server = await startServer();
  const port = server.address().port;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH, args:["--no-sandbox"]} : {});
  const page = await browser.newPage();
  await useRenderCache(page);
  page._port = port;
  const base = `http://127.0.0.1:${port}/visualizations.html`;
  for (const [w, tag] of [
    [1280, "desktop"],
    [390, "mobile-390"],
  ]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 3200 : 2200 });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    for (const id of ["network", "mix", "matrix"]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const out = path.join(OUT_DIR, `${id}-${tag}.png`);
      await page.locator(`#${id}`).screenshot({ path: out });
      console.log("wrote", path.relative(REPO, out));
    }
  }
  await browser.close();
  server.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});