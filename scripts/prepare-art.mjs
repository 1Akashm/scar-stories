// Copies the chosen designs from ./tattoo into ./public/art as optimised WebP,
// builds the pencil "sketch" twin used by the hero reveal, and writes
// src/data/art-dims.json so <Image> always gets real dimensions (no layout shift).
// Run: node scripts/prepare-art.mjs   (the original ./tattoo folder is never modified)
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const src = path.join(root, "tattoo");
const out = path.join(root, "public", "art");

const files = {
  "9.png": "dragon-samurai",
  "19.png": "samurai-sakura",
  "7.png": "tiger-geisha",
  "11.jpg": "koi-moons",
  "12.jpg": "archer-chariot",
  "13.jpg": "archer-verse",
  "14.jpg": "hourglass-scorpion",
  "18.jpg": "compass-path",
  "6.webp": "peony",
};

await mkdir(out, { recursive: true });
await mkdir(path.join(root, "src", "data"), { recursive: true });
const dims = {};

for (const [file, name] of Object.entries(files)) {
  const img = sharp(path.join(src, file)).flatten({ background: "#ffffff" }).resize({ height: 1600, withoutEnlargement: true });
  const info = await img.webp({ quality: 82 }).toFile(path.join(out, `${name}.webp`));
  dims[name] = { w: info.width, h: info.height };
  console.log(name, info.width, info.height, Math.round(info.size / 1024) + "KB");
}

// Pencil-sketch twin of the hero piece: edge-detect, invert, soften.
const hero = path.join(src, "9.png");
const meta = dims["dragon-samurai"];
const grey = await sharp(hero).flatten({ background: "#ffffff" }).resize({ height: meta.h }).greyscale().toBuffer();
const invBlur = await sharp(grey).negate().blur(10).toBuffer();
const dodged = await sharp(grey).composite([{ input: invBlur, blend: "colour-dodge" }]).greyscale().toBuffer();
// darken graphite strokes, keep paper white
await sharp(dodged).gamma(2.6).linear(1.15, -12).webp({ quality: 80 }).toFile(path.join(out, "dragon-samurai-sketch.webp"));
dims["dragon-samurai-sketch"] = meta;

await writeFile(path.join(root, "src", "data", "art-dims.json"), JSON.stringify(dims, null, 2));
console.log("done");
