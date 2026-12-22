// Quick render verification: content payloads + the cinematic hero the /saunas page actually serves (HERO_ART wins).
// Run: node --experimental-strip-types scripts/verify-sl-76-render.ts
import assert from "node:assert/strict";
import { register } from "node:module";
import { HOME, LINES } from "../src/content/pages.ts";
import { SETTINGS } from "../src/content/settings.ts";
import { HERO_ART } from "../src/content/heroes.ts";
import { CLOUDINARY_BASE } from "../src/lib/cloudinary.ts";
import cloudinaryLoader from "../src/lib/cloudinary-loader.ts";
import { mergeContent } from "../src/lib/merge.ts";
import { pickHero } from "../src/lib/hero-src.ts";
import {
  applySl76ToHome,
  applySl76ToSaunasPage,
  applySl76ToSettings,
  pageMentionsAurora,
} from "../src/lib/sl-76-wellness-section.ts";

register("./test-support/ts-loader.mjs", import.meta.url);
const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const PageHero = (await import("../src/components/PageHero.tsx")).default;

const saunasDefault = LINES.find((p) => p.pageId === "/saunas");
assert.ok(saunasDefault);

const settings = applySl76ToSettings(mergeContent(SETTINGS, SETTINGS), SETTINGS);
const saunas = applySl76ToSaunasPage(mergeContent(saunasDefault, saunasDefault), saunasDefault);
const home = applySl76ToHome(mergeContent(HOME, HOME), HOME);

const navText = settings.navGroups.map((g) => g.label).join(",");
assert.equal(navText, "Water,Fire,Wellness");
assert.ok(!settings.navGroups.find((g) => g.label === "Fire")?.items.some((i) => i.href === "/saunas"));

const blob = JSON.stringify({ settings, saunas, homeSaunas: home.lines.items.find((i) => i.href === "/saunas") });
assert.ok(!/aurora/i.test(blob), "rendered payload must not contain Aurora");
assert.ok(blob.includes("sauna-solara-outdoor-hero"), "content hero image id must appear (Sanity fallback)");
assert.ok(blob.includes("Solara-Outdoor") && blob.includes("Cal Aura"), "model cards must appear");
assert.ok(!pageMentionsAurora(saunas));

// Coded cinematic hero (what PageHero serves via pickHero — wins over content image).
const art = HERO_ART["/saunas"];
assert.ok(art, "/saunas must have HERO_ART");
const slug = art.image.replace(/^seasonally-living\/hero\//, "");
assert.equal(slug, "saunas", "HERO_ART slug must be saunas, not hearth-supplies");
assert.match(art.alt, /Solara/i, "served hero alt must name the Solara sauna");

const picked = pickHero(art, saunas.hero.image, saunas.hero.alt, saunas.hero.position ?? "center");
assert.equal(picked.wide, "seasonally-living/hero/saunas", "pickHero wide path must be Cloudinary saunas art");
assert.equal(picked.phone, "seasonally-living/hero/saunas-phone", "pickHero phone path must be Cloudinary saunas-phone art");
assert.equal(picked.label, art.alt);
assert.ok(!picked.wide!.includes("hearth-supplies"), "served wide hero must not be hearth-supplies");

// Direct cloudinaryLoader checks (with and without quality).
assert.equal(
  cloudinaryLoader({ src: picked.wide!, width: 1290, quality: 82 }),
  `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1290/seasonally-living/hero/saunas`,
);
assert.equal(
  cloudinaryLoader({ src: picked.phone!, width: 640 }),
  `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_640/seasonally-living/hero/saunas-phone`,
);

// Real PageHero SSR render for /saunas.
const renderedHtml = renderToStaticMarkup(
  React.createElement(PageHero, {
    kicker: saunas.hero.kicker,
    title: "Saunas & Wellness",
    lead: saunas.hero.lead,
    image: saunas.hero.image,
    alt: saunas.hero.alt,
    art,
  }),
);
const sourceTag = renderedHtml.match(/<source\b[^>]*media="\(max-width: 760px\)"[^>]*>/);
assert.ok(sourceTag, "rendered PageHero must include phone <source>");
assert.ok(
  sourceTag[0].includes(`${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1290/seasonally-living/hero/saunas-phone`),
  `phone <source> must point to Cloudinary saunas-phone, got ${sourceTag[0]}`,
);
const imgTag = renderedHtml.match(/<img\b[^>]*class="cine-img"[^>]*>/);
assert.ok(imgTag, "rendered PageHero must include desktop <img>");
assert.ok(
  imgTag[0].includes(`src="${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_1290/seasonally-living/hero/saunas"`),
  `desktop <img> must point to Cloudinary saunas, got ${imgTag[0]}`,
);
assert.ok(!/\/hero\/hearth-supplies|\.webp\b/.test(renderedHtml), "rendered /saunas hero must not reference hearth-supplies or local .webp");

console.log("ok: SL-76 render verify (content + HERO_ART /saunas + real PageHero SSR)");
console.log(renderedHtml);