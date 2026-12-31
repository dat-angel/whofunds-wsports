#!/usr/bin/env node
/** Render brand social slides (A–F) into exports/samples/social/. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { useRenderCache } from "./render-cache.mjs";
import sharp from "sharp";
import { auditSlideLayout } from "./audit-social-layout.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..");
const OUT_DIR = path.join(REPO, "exports", "samples", "social");

/** slide id -> formats */
const SLIDES = [
  { id: "connectors", formats: ["1080x1350", "1080x1080"] },
  { id: "industry-mix", formats: ["1080x1350", "1080x1080"] },
  { id: "repeat-buyers", formats: ["1080x1350", "1080x1080"] },
  { id: "by-the-numbers", formats: ["1080x1350", "1080x1080"] },
  { id: "sources", formats: ["1080x1350", "1080x1080"] },
  { id: "closing", formats: ["1080x1350", "1080x1080"] },
];

const SIZES = {
  "1080x1350": { width: 1080, height: 1350 },
  "1080x1080": { width: 1080, height: 1080 },
};

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  const map = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
  };
  return map[ext] || "application/octet-stream";
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split("?")[0]);
      const file = path.join(REPO, urlPath.replace(/^\//, ""));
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

async function stripPng(filePath) {
  const buf = await sharp(filePath).png().toBuffer();
  await fs.promises.writeFile(filePath, buf);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const server = await startServer();
  const { port } = server.address();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH, args:["--no-sandbox"]} : {});
  const page = await browser.newPage();
  await useRenderCache(page);

  for (const { id, formats } of SLIDES) {
    for (const fmt of formats) {
      const size = SIZES[fmt];
      const url = `http://127.0.0.1:${port}/exports/social-export.html?slide=${id}&format=${fmt}`;
      await page.setViewportSize(size);
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.body?.dataset?.ready === "1", { timeout: 20000 });
      const renderErr = await page.evaluate(() => document.body?.dataset?.error || "");
      if (renderErr) throw new Error(`${id} ${fmt}: ${renderErr}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      const layoutErrors = await auditSlideLayout(page, size);
      if (layoutErrors.length) {
        throw new Error(`${id} ${fmt} layout audit failed:\n  - ${layoutErrors.join("\n  - ")}`);
      }
      const out = path.join(OUT_DIR, `who-funds-${id}-${fmt}.png`);
      await page.screenshot({ path: out, fullPage: false });
      await stripPng(out);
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