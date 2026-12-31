#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(REPO, "exports", "samples", "social");
const files = fs.readdirSync(DIR).filter((f) => f.endsWith("-1080x1350.png")).sort();
const thumbW = 270;
const thumbH = 338;
const cols = 3;
const rows = Math.ceil(files.length / cols);
const sheetW = cols * thumbW;
const sheetH = rows * thumbH + 40;

async function main() {
  const composites = [];
  for (let i = 0; i < files.length; i++) {
    const buf = await sharp(path.join(DIR, files[i])).resize(thumbW, thumbH, { fit: "cover" }).png().toBuffer();
    const col = i % cols;
    const row = Math.floor(i / cols);
    composites.push({ input: buf, left: col * thumbW, top: row * thumbH + 40 });
  }
  const base = await sharp({
    create: { width: sheetW, height: sheetH, channels: 3, background: { r: 232, g: 238, b: 250 } },
  })
    .composite(composites)
    .png()
    .toBuffer();
  const out = path.join(DIR, "contact-sheet-1080x1350.png");
  await fs.promises.writeFile(out, base);
  console.log("wrote", path.relative(REPO, out));
}

main();