// Builds the hero before/after pair and the floating ink cut-outs.
// Run after prepare-art:  node scripts/prepare-hero.mjs
//
// Hero: two Unsplash photos of the same forearm (stencil day / healed). The designs were
// redrawn between the two, so the stencil is aligned on the shared landmarks (crescent moon,
// lower flower, arm position) rather than every line. The stencil's purple is re-inked in red;
// both are graded monochrome to match the site.
import sharp from "sharp";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const out = path.join(root, "public", "art");
await mkdir(out, { recursive: true });

const STENCIL = "https://images.unsplash.com/photo-1704345911745-f2524e8b76f6?w=2400&q=90&fm=jpg";
const HEALED = "https://images.unsplash.com/photo-1704345911815-5d9aa04aeb80?w=2400&q=90&fm=jpg";
// similarity transform stencil -> healed frame (see README): scale, rotation (rad), offset (px @2400w)
const T = { s: 2.1, th: 0.247, tx: -28.4, ty: 479.6 };
const OW = 2400, OH = 3200;
// crop both frames to the arm so the seam always crosses skin, not the dark background
const CROP = { left: 700, top: 80, width: 1320, height: 2900 };
const FINAL_W = 660, FINAL_H = 1450;

const get = async (url) => Buffer.from(await (await fetch(url)).arrayBuffer());

async function hero() {
  const [sBuf, hBuf] = await Promise.all([get(STENCIL), get(HEALED)]);
  const sten = await sharp(sBuf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const SW = sten.info.width, SH = sten.info.height, sd = sten.data;
  const aligned = Buffer.alloc(OW * OH * 3);
  const c = Math.cos(-T.th), si = Math.sin(-T.th);
  for (let y = 0; y < OH; y++) {
    for (let x = 0; x < OW; x++) {
      const dx = x - OW / 2 - T.tx, dy = y - OH / 2 - T.ty;
      const qx = Math.min(SW - 1.001, Math.max(0, (c * dx - si * dy) / T.s + SW / 2));
      const qy = Math.min(SH - 1.001, Math.max(0, (si * dx + c * dy) / T.s + SH / 2));
      const x0 = qx | 0, y0 = qy | 0, fx = qx - x0, fy = qy - y0, o = (y * OW + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        const p = (yy, xx) => sd[(yy * SW + xx) * 3 + ch];
        aligned[o + ch] = (p(y0, x0) * (1 - fx) + p(y0, x0 + 1) * fx) * (1 - fy) + (p(y0 + 1, x0) * (1 - fx) + p(y0 + 1, x0 + 1) * fx) * fy;
      }
    }
  }
  // grade: monochrome skin, stencil ink re-coloured to the studio red
  const graded = Buffer.alloc(aligned.length);
  for (let i = 0; i < aligned.length; i += 3) {
    const r = aligned[i], g = aligned[i + 1], b = aligned[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const mono = Math.min(255, Math.max(0, (lum - 128) * 1.25 + 132));
    const ink = Math.min(1, Math.max(0, (b - g - 18) / 55));
    graded[i] = mono * (1 - ink) + 212 * ink * (0.55 + mono / 560);
    graded[i + 1] = mono * (1 - ink) + 42 * ink;
    graded[i + 2] = mono * (1 - ink) + 32 * ink;
  }
  await sharp(graded, { raw: { width: OW, height: OH, channels: 3 } }).extract(CROP).resize(FINAL_W, FINAL_H).webp({ quality: 84 }).toFile(path.join(out, "hero-before.webp"));
  await sharp(await sharp(hBuf).resize(OW, OH, { fit: "cover" }).toBuffer()).extract(CROP).greyscale().normalise({ lower: 2, upper: 99.5 }).linear(1.15, 6).resize(FINAL_W, FINAL_H).webp({ quality: 84 }).toFile(path.join(out, "hero-after.webp"));
}

// Ink cut-outs: line art from the flash sheets with paper removed (alpha = darkness).
const cuts = [

  { name: "cut-compass", from: "compass-path", box: [130, 40, 220, 240] },
  { name: "cut-sun", from: "archer-verse", box: [270, 140, 640, 520] },
  { name: "cut-koi", from: "koi-moons", box: [190, 220, 370, 650] },
  { name: "cut-sketch", from: "dragon-samurai-sketch", box: [0, 0, 900, 1600] },
  { name: "cut-dragon", from: "dragon-samurai", box: [250, 0, 460, 460] },

];
const inks = { paper: [239, 233, 223], ink: [10, 10, 10], red: [212, 42, 32] };

async function cutouts() {
  const dims = {};
  for (const c of cuts) {
    const [left, top, width, height] = c.box;
    const { data, info } = await sharp(path.join(out, `${c.from}.webp`))
      .extract({ left, top, width, height })
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (const [tone, rgb] of Object.entries(inks)) {
      const px = Buffer.alloc(info.width * info.height * 4);
      for (let i = 0; i < info.width * info.height; i++) {
        const a = Math.min(255, Math.max(0, (235 - data[i]) * 1.6));
        px.set([rgb[0], rgb[1], rgb[2], a], i * 4);
      }
      await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 85, alphaQuality: 90 }).toFile(path.join(out, `${c.name}-${tone}.webp`));
    }
    dims[c.name] = { w: info.width, h: info.height };
  }
  const file = path.join(root, "src", "data", "art-dims.json");
  const all = JSON.parse(await readFile(file, "utf8"));
  Object.assign(all, dims, { "hero-before": { w: FINAL_W, h: FINAL_H }, "hero-after": { w: FINAL_W, h: FINAL_H } });
  await writeFile(file, JSON.stringify(all, null, 2));
}

if (!process.argv.includes("--cuts-only")) await hero();
await cutouts();
console.log("hero + cut-outs done");
