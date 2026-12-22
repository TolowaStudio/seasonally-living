// Quick render verification: content payloads + the cinematic hero the /saunas page actually serves (HERO_ART wins).
// Run: node --experimental-strip-types scripts/verify-sl-76-render.ts
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HOME, LINES } from "../src/content/pages.ts";
import { SETTINGS } from "../src/content/settings.ts";
import { HERO_ART } from "../src/content/heroes.ts";
import { mergeContent } from "../src/lib/merge.ts";
import { heroDeliveryUrl, pickHero } from "../src/lib/hero-src.ts";
import {
  applySl76ToHome,
  applySl76ToSaunasPage,
  applySl76ToSettings,
  pageMentionsAurora,
} from "../src/lib/sl-76-wellness-section.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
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

for (const base of [art.image, art.phone]) {
  for (const w of base.endsWith("-phone") ? [390, 640] : [1440]) {
    const url = heroDeliveryUrl(base, w);
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(30_000) });
    assert.equal(res.status, 200, `missing Cloudinary hero ${base} at ${w}px (${res.status})`);
  }
}

// Simulated hero markup paths (same delivery URLs PageHero / next/image loader emits).
const simulatedHtml = [
  `<source media="(max-width: 760px)" srcset="${heroDeliveryUrl(picked.phone!, 640)} 640w" />`,
  `<img src="${heroDeliveryUrl(picked.wide!, 1290)}" alt="${picked.label}" />`,
].join("\n");
assert.match(simulatedHtml, /seasonally-living\/hero\/saunas/, "rendered hero HTML must reference seasonally-living/hero/saunas");
assert.ok(!/\/hero\/hearth-supplies/.test(simulatedHtml), "rendered /saunas hero must not reference hearth-supplies");

console.log("ok: SL-76 render verify (content + HERO_ART /saunas, simulated HTML below)");
console.log(simulatedHtml);