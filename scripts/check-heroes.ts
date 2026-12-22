// Acceptance checks for the cinematic heroes (TS-5055, SL-59).
// Run: node --experimental-strip-types scripts/check-heroes.ts
//  1. Every main route opens on coded hero art, with a desktop and a phone frame.
//  2. Every hero frame uses strict Cloudinary public IDs, and both cloudinaryLoader and rendered PageHero emit Cloudinary URLs.
//  3. Coded art wins over the page's own (Sanity) image.
//  4. No desert / red-rock / Southwest wording in alt text or prompts, and the prompts forbid it.
//  5. Every shipped frame has a prompt in scripts/generate-heroes.mjs, so the art is reproducible.
//  6. The coded homepage copy follows the claims rules (scripts/claims.ts).
//  7. Fade-in (.reveal) content ends up visible.
//  8. Hero behaviour and SL-59 cleanup: phone crop served, header clear over every hero, zoom off under reduced motion,
//     zero local WebPs in public/hero/ with all 16 SL-134 videos preserved, and heat-guides.ts off local /hero/*.webp.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AREA_ART, HERO_ART, HOME_DOORS, HOME_HERO, opensOnPhoto } from "../src/content/heroes.ts";
import { CLOUDINARY_BASE } from "../src/lib/cloudinary.ts";
import cloudinaryLoader from "../src/lib/cloudinary-loader.ts";
import { pickHero } from "../src/lib/hero-src.ts";
import { violations } from "./claims.ts";

register("./test-support/ts-loader.mjs", import.meta.url);
const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const PageHero = (await import("../src/components/PageHero.tsx")).default;
const { HEAT_GUIDES } = await import("../src/content/heat-guides.ts");
const { heatGuideArticleJsonLd } = await import("../src/lib/heat-guides.ts");

const HERO_PREFIX = "seasonally-living/hero/";
const DESKTOP_ID_RE = /^seasonally-living\/hero\/[a-z0-9-]+$/;
const PHONE_ID_RE = /^seasonally-living\/hero\/[a-z0-9-]+-phone$/;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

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

// 2. Strict Cloudinary public IDs, cloudinaryLoader output, and rendered PageHero <picture> URLs.
const frames = new Set<string>();
const allArt = [...Object.values(HERO_ART), AREA_ART];
for (const a of allArt) {
  assert.ok(a.image && a.phone, `${a.image}: needs a desktop and a phone frame`);
  assert.match(a.image, DESKTOP_ID_RE, `${a.image}: desktop hero ID must match ${DESKTOP_ID_RE}`);
  assert.ok(!a.image.endsWith("-phone"), `${a.image}: desktop hero ID must not end with -phone`);
  assert.match(a.phone, PHONE_ID_RE, `${a.phone}: phone hero ID must match ${PHONE_ID_RE}`);
  assert.equal(a.phone, `${a.image}-phone`, `${a.phone}: phone hero ID must pair with desktop ${a.image}`);
  frames.add(a.image).add(a.phone);
}
for (const f of frames) {
  assert.equal(
    cloudinaryLoader({ src: f, width: 1440 }),
    `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_1440/${f}`,
    `cloudinaryLoader default quality for ${f}`,
  );
  assert.equal(
    cloudinaryLoader({ src: f, width: 1200, quality: 82 }),
    `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1200/${f}`,
    `cloudinaryLoader explicit quality for ${f}`,
  );
}
assert.equal(
  cloudinaryLoader({ src: `/${HERO_PREFIX}home`, width: 960, quality: 82 }),
  `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_960/${HERO_PREFIX}home`,
  "cloudinaryLoader strips leading slash",
);
assert.equal(
  cloudinaryLoader({ src: "https://example.com/photo.jpg", width: 960, quality: 82 }),
  "https://example.com/photo.jpg",
  "cloudinaryLoader passes through full URLs",
);
for (const [label, a] of [...Object.entries(HERO_ART), ["AREA_ART", AREA_ART] as const]) {
  const html = renderToStaticMarkup(React.createElement(PageHero, { kicker: "k", title: "t", art: a }));
  const expectedPhone = `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1290/${a.phone}`;
  const expectedDesk = `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1290/${a.image}`;
  const sourceTag = html.match(/<source\b[^>]*media="\(max-width: 760px\)"[^>]*>/);
  assert.ok(sourceTag, `${label}: PageHero must render <source media="(max-width: 760px)">`);
  assert.ok(sourceTag[0].includes(expectedPhone), `${label}: phone <source> srcSet must point to ${expectedPhone}, got ${sourceTag[0]}`);
  const imgTag = html.match(/<img\b[^>]*class="cine-img"[^>]*>/);
  assert.ok(imgTag, `${label}: PageHero must render <img class="cine-img">`);
  assert.ok(imgTag[0].includes(`src="${expectedDesk}"`), `${label}: desktop <img> src must be ${expectedDesk}, got ${imgTag[0]}`);
  assert.doesNotMatch(sourceTag[0] + imgTag[0], /"\/hero\/|\.webp\b/, `${label}: PageHero must not emit local /hero/ or .webp URLs`);
}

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

// 8. Hero behaviour and SL-59 cleanup.
const hero = read("src/components/PageHero.tsx");
assert.match(hero, /<source media="\(max-width: 760px\)" srcSet=\{phone\.srcSet\}/, "PageHero must serve the 9:16 phone frame through <source>");
for (const path of [...Object.keys(ROUTES), "/areas/chelan", "/fireplaces/stuv"]) assert.ok(opensOnPhoto(path), `${path}: hero page must start with the clear over-photo header`);
assert.ok(!opensOnPhoto("/privacy") && !opensOnPhoto("/fireplaces/stuv/extra"), "pages without a hero keep the solid header");
assert.match(css, /prefers-reduced-motion[^{]*\{\s*\.cine-media\s*\{\s*animation:\s*none/, "the hero zoom must be off under prefers-reduced-motion");

const heroDir = join(root, "public/hero");
const videoDir = join(heroDir, "video");
assert.ok(existsSync(videoDir), "public/hero/video must remain for SL-134 living loops");
const localWebps = readdirSync(heroDir).filter((f) => f.endsWith(".webp"));
assert.deepEqual(localWebps, [], `public/hero must not ship WebP stills after SL-59; found: ${localWebps.slice(0, 5).join(", ")}`);
const videoFiles = readdirSync(videoDir).filter((f) => /\.(mp4|webm)$/.test(f));
assert.equal(videoFiles.length, 16, `public/hero/video must preserve all 16 SL-134 video files, found ${videoFiles.length}`);

assert.match(read("src/content/heroes.ts"), /const H = "seasonally-living\/hero\/"/, "heroes.ts must point stills at Cloudinary, not /hero/");
const heatGuides = read("src/lib/heat-guides.ts");
assert.doesNotMatch(heatGuides, /["'`]\/hero\/|\.webp\b/, "src/lib/heat-guides.ts must not reference local /hero/ or .webp paths");
assert.match(heatGuides, /cloudinaryUrl\("seasonally-living\/hero\/fireplaces",\s*"f_auto,q_auto,w_1600"\)/, "src/lib/heat-guides.ts must use Cloudinary URL for Article JSON-LD");
const articleLd = heatGuideArticleJsonLd(HEAT_GUIDES[0], { name: "Seasonally Living", url: "https://www.seasonallyliving.com" });
assert.deepEqual(
  articleLd.image,
  [`${CLOUDINARY_BASE}/f_auto,q_auto,w_1600/seasonally-living/hero/fireplaces`],
  "heatGuideArticleJsonLd must emit the Cloudinary fireplace hero URL",
);
for (const file of ["src/lib/hero-src.ts", "src/lib/cloudinary-loader.ts", "src/components/PageHero.tsx"]) {
  assert.doesNotMatch(read(file), /\b(isLocalHero|heroSrc)\b/, `${file} must not retain local hero bypass`);
}

console.log(`check-heroes: ${Object.keys(ROUTES).length} routes, ${frames.size} Cloudinary frames, PageHero + loader verified, 0 local WebPs, ${videoFiles.length} SL-134 videos intact; ok`);