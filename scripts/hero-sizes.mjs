#!/usr/bin/env node
// Writes the picked hero frames into public/hero/ at every width the loader asks for (TS-5055).
//   node scripts/hero-sizes.mjs <dir-of-generated-jpgs> home=1 home-phone=2 fireplaces=1 ...
// A slug with no pick uses variant 1. Output: public/hero/<slug>[-phone]-<width>.webp
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const WIDTHS = [640, 960, 1290, 1600, 2560];
const PHONE_MAX = 1290;
const [dir, ...pickArgs] = process.argv.slice(2);
if (!dir) throw new Error("usage: hero-sizes.mjs <dir> [slug=variant ...]");
const picks = Object.fromEntries(pickArgs.map((p) => p.split("=")));
const out = join(process.cwd(), "public/hero");
mkdirSync(out, { recursive: true });

const files = readdirSync(dir).filter((f) => /-\d+\.(jpe?g|png)$/.test(f));
const names = [...new Set(files.map((f) => f.replace(/-\d+\.\w+$/, "")))].sort();
for (const name of names) {
  const v = picks[name] ?? "1";
  const file = files.find((f) => f.startsWith(`${name}-${v}.`));
  if (!file) { console.log(`skip ${name}: no variant ${v}`); continue; }
  const widths = name.endsWith("-phone") ? WIDTHS.filter((w) => w <= PHONE_MAX) : WIDTHS;
  for (const w of widths) {
    await sharp(join(dir, file)).resize({ width: w, withoutEnlargement: true }).webp({ quality: w >= 1600 ? 74 : 78, effort: 6 }).toFile(join(out, `${name}-${w}.webp`));
  }
  console.log(`${name} <- ${file}`);
}
