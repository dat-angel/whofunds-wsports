#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(REPO, "exports", "samples", "social");

const ORDER = [
  "who-funds-connectors-1080x1350.png",
  "who-funds-industry-mix-1080x1350.png",
  "who-funds-repeat-buyers-1080x1350.png",
  "who-funds-by-the-numbers-1080x1350.png",
  "who-funds-sources-1080x1350.png",
  "who-funds-closing-1080x1350.png",
];

const thumbW = 270;
const format = process.argv[2] || "1080x1350";
const thumbH = format==="1080x1080" ? 270 : 338;
const cols = 3;
const rows = Math.ceil(ORDER.length / cols);
const sheetW = cols * thumbW;
const sheetH = rows * thumbH + 40;

async function main() {
  const composites = [];
  for (let i = 0; i < ORDER.length; i++) {
    const file = ORDER[i];
    const buf = await sharp(path.join(DIR, file.replace("1080x1350",format))).resize(thumbW, thumbH, { fit: "cover" }).png().toBuffer();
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
  const out = path.join(DIR, `contact-sheet-${format}.png`);
  await fs.promises.writeFile(out, base);
  console.log("wrote", path.relative(REPO, out));
}

main();