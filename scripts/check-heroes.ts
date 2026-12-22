// Acceptance checks for the cinematic heroes (TS-5055, SL-59).
// Run: node --experimental-strip-types scripts/check-heroes.ts
//  1. Every main route opens on coded hero art, with a desktop and a phone frame.
//  2. Every hero frame resolves on Cloudinary (no broken hero at 390px or 1440px).
//  3. Coded art wins over the page's own (Sanity) image.
//  4. No desert / red-rock / Southwest wording in alt text or prompts, and the prompts forbid it.
//  5. Every shipped frame has a prompt in scripts/generate-heroes.mjs, so the art is reproducible.
//  6. The coded homepage copy follows the claims rules (scripts/claims.ts).
//  7. Fade-in (.reveal) content ends up visible.
//  8. Hero behaviour the PR promises: phone crop served, header clear over every hero, zoom off under reduced motion, no local WebP bulk in public/hero/.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AREA_ART, HERO_ART, HOME_DOORS, HOME_HERO, opensOnPhoto } from "../src/content/heroes.ts";
import { heroDeliveryUrl, pickHero } from "../src/lib/hero-src.ts";
import { violations } from "./claims.ts";

const HERO_PREFIX = "seasonally-living/hero/";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

async function headOk(url: string) {
  const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(30_000) });
  assert.equal(res.status, 200, `HEAD ${url} -> ${res.status}`);
}

// 1. Routes Jake named, and the file that renders each one's hero.
const ROUTES: Record<string, string> = {
  "/": "src/app/page.tsx",
  "/fireplaces": "src/app/fireplaces/page.tsx",
  "/saunas": "src/app/saunas/page.tsx",
  "/fireplaces/gas": "src/app/fireplaces/gas/page.tsx",
  "/fireplaces/electric": "src/app/fireplaces/electric/page.tsx",
  "/service": "src/app/service/page.tsx",
  "/venting": "src/app/venting/page.tsx",
  "/hearth-supplies": "src/app/hearth-supplies/page.tsx",
  "/hot-tubs": "src/app/hot-tubs/page.tsx",
  "/swim-spas": "src/app/swim-spas/page.tsx",
  "/pre-owned": "src/app/pre-owned/page.tsx",
  "/pre-owned/sell": "src/app/pre-owned/sell/page.tsx",
  "/pools": "src/app/pools/page.tsx",
  "/spa-care": "src/app/spa-care/page.tsx",
  "/builders": "src/app/builders/page.tsx",
  "/about": "src/app/about/page.tsx",
  "/visit": "src/app/visit/page.tsx",
};
const linePage = read("src/components/LinePage.tsx");
assert.match(linePage, /art=\{HERO_ART\[pageId\]\}/, "LinePage must pass the coded art to PageHero");
for (const [path, file] of Object.entries(ROUTES)) {
  assert.ok(HERO_ART[path], `${path}: no entry in HERO_ART`);
  const src = read(file);
  const wired = src.includes(`HERO_ART["${path}"]`) || (/<LinePage\b/.test(src) && src.includes(`"${path}"`));
  assert.ok(wired, `${path}: ${file} doesn't render HERO_ART["${path}"]`);
}
assert.match(read("src/app/areas/[town]/page.tsx"), /art=\{AREA_ART\}/, "area pages must use AREA_ART");

// 2. Cloudinary delivery for representative widths (acceptance: 390 and 1440 viewports).
const frames = new Set<string>();
for (const a of [...Object.values(HERO_ART), AREA_ART]) {
  assert.ok(a.image && a.phone, `${a.image}: needs a desktop and a phone frame`);
  assert.match(a.image, /^seasonally-living\/hero\//, `${a.image}: hero still image must be a Cloudinary ID`);
  assert.match(a.phone, /^seasonally-living\/hero\//, `${a.phone}: hero phone frame must be a Cloudinary ID`);
  frames.add(a.image).add(a.phone);
}
for (const f of frames) {
  const widths = f.endsWith("-phone") ? [390, 640] : [960, 1440];
  for (const w of widths) {
    await headOk(heroDeliveryUrl(f, w));
  }
}
assert.equal(heroDeliveryUrl("seasonally-living/hero/x-phone", 3000).includes("w_3000"), true, "Cloudinary scales phone frames on demand");

// 3. Coded art wins over the page image; pages without art keep theirs.
const art = HERO_ART["/hot-tubs"];
assert.equal(pickHero(art, "seasonally-living/brand/calspas/hot-tub-mountain-patio", "old", "center 40%").wide, art.image);
assert.equal(pickHero(art, "x", "old", "center 40%").label, art.alt);
assert.equal(pickHero(undefined, "brand/hero", "Brand alt", "center 40%").wide, "brand/hero");
assert.equal(pickHero(undefined, "brand/hero", "Brand alt", "center 40%").objectPosition, "center 40%");

// 4. Nothing that reads as the desert Southwest.
const SOUTHWEST = /desert|arizona|utah|sandstone|saguaro|cactus|mesa\b|red rock|red-rock|red cliffs?/i;
for (const a of Object.values(HERO_ART)) assert.doesNotMatch(a.alt, SOUTHWEST, `alt text: ${a.alt}`);
const gen = read("scripts/generate-heroes.mjs");
assert.match(gen, /never red rock/, "prompts must forbid red rock");
assert.match(gen, /not a desert canyon/, "prompts must forbid a desert canyon");
const scenes = [...gen.matchAll(/scene:\s*([\s\S]*?)phone:/g)].map((m) => m[1]);
assert.ok(scenes.length >= 13, `read ${scenes.length} scene prompts, expected 13`);
for (const s of scenes) assert.doesNotMatch(s.replace(/not red, orange or pink|not the desert Southwest/g, ""), SOUTHWEST, "a scene prompt mentions the Southwest");

// 5. Reproducible: every shipped frame has a prompt (except official manufacturer photos).
const OFFICIAL_MANUFACTURER_HERO_SLUGS = new Set(["saunas"]);
const slugs = new Set([...gen.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]));
for (const f of frames) {
  const slug = f.replace(new RegExp(`^${HERO_PREFIX}`), "").replace(/-phone$/, "");
  if (OFFICIAL_MANUFACTURER_HERO_SLUGS.has(slug)) continue;
  assert.ok(slugs.has(slug), `${f}: no prompt for "${slug}" in generate-heroes.mjs`);
}
assert.equal(HERO_ART["/saunas"].image, `${HERO_PREFIX}saunas`, "/saunas must use its own hero slug, not hearth-supplies");
assert.match(HERO_ART["/saunas"].alt, /Solara/i, "/saunas hero alt must describe the Solara sauna");

// 6. Coded homepage copy follows the claims rules.
const copy = [HOME_HERO.kicker, HOME_HERO.title.before, HOME_HERO.title.emphasis, HOME_HERO.lead, ...HOME_DOORS.flatMap((d) => [d.title, d.body])];
for (const line of copy) assert.deepEqual(violations(line), [], `claims: ${line}`);
assert.doesNotMatch(HOME_HERO.lead, /servic/i, "hot tub service is referred out; the hero mustn't claim servicing");

// 7. Fade-in content becomes visible: the "in" rule must beat the html.js hiding rule (blank /fireplaces grids, 2026-12-02).
const css = read("src/app/globals.css");
assert.match(css, /html\.js \.reveal\.in[^{]*\{[^}]*opacity:\s*1/, "globals.css: html.js .reveal.in must set opacity 1");
assert.match(css, /prefers-reduced-motion[\s\S]*?html\.js \.reveal\b[^{]*\{[^}]*opacity:\s*1/, "reduced motion must show .reveal under html.js");

// 8. Hero behaviour the PR promises.
const hero = read("src/components/PageHero.tsx");
assert.match(hero, /<source media="\(max-width: 760px\)" srcSet=\{phone\.srcSet\}/, "PageHero must serve the 9:16 phone frame through <source>");
for (const path of [...Object.keys(ROUTES), "/areas/chelan", "/fireplaces/stuv"]) assert.ok(opensOnPhoto(path), `${path}: hero page must start with the clear over-photo header`);
assert.ok(!opensOnPhoto("/privacy") && !opensOnPhoto("/fireplaces/stuv/extra"), "pages without a hero keep the solid header");
assert.match(css, /prefers-reduced-motion[^{]*\{\s*\.cine-media\s*\{\s*animation:\s*none/, "the hero zoom must be off under prefers-reduced-motion");
const heroDir = join(root, "public/hero");
assert.ok(existsSync(heroDir), "public/hero/video must remain for SL-134 living loops");
const localWebps = readdirSync(heroDir).filter((f) => f.endsWith(".webp"));
assert.deepEqual(localWebps, [], `public/hero must not ship WebP stills after SL-59; found: ${localWebps.slice(0, 5).join(", ")}`);
assert.match(read("src/content/heroes.ts"), /const H = "seasonally-living\/hero\/"/, "heroes.ts must point stills at Cloudinary, not /hero/");

console.log(`check-heroes: ${Object.keys(ROUTES).length} routes, ${frames.size} Cloudinary frames, 390/1440 delivery ok, video dir kept; ok`);