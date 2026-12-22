// SL-76: Wellness nav, Cal Saunas Solara line, no Aurora — including Sanity merge overlay.
// Run: node --experimental-strip-types scripts/check-sl-76-wellness-section.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HOME, LINES } from "../src/content/pages.ts";
import { SETTINGS } from "../src/content/settings.ts";
import { HERO_ART } from "../src/content/heroes.ts";
import cloudinaryLoader from "../src/lib/cloudinary-loader.ts";
import { pickHero } from "../src/lib/hero-src.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  applySl76ToHome,
  applySl76ToSaunasPage,
  applySl76ToSettings,
  fireNavLacksSaunas,
  pageMentionsAurora,
  saunasPageShowsSl76Catalog,
  SL76_HERO_IMAGE_SUFFIX,
  SL76_SAUNA_MODEL_NAMES,
  wellnessNavHasSaunas,
} from "../src/lib/sl-76-wellness-section.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");
const saunasDefault = LINES.find((p) => p.pageId === "/saunas");
assert.ok(saunasDefault, "LINES must include /saunas");

assert.ok(wellnessNavHasSaunas(SETTINGS), "code defaults: Wellness nav must link to /saunas");
assert.ok(fireNavLacksSaunas(SETTINGS), "code defaults: Fire nav must not list /saunas");
assert.equal(SETTINGS.navGroups.map((g) => g.label).join(","), "Water,Fire,Wellness", "nav group order");

const navLabels = [...SETTINGS.navGroups.map((g) => g.label), ...SETTINGS.navLinks.filter((l) => l.href !== "/visit" && l.href !== "/journal").map((l) => l.label)];
assert.deepEqual(navLabels.slice(0, 5), ["Water", "Fire", "Wellness", "Builders", "Our story"], "main nav order");

assert.ok(saunasPageShowsSl76Catalog(saunasDefault), "code defaults: /saunas must list SL-76 Solara catalog");
assert.ok(!pageMentionsAurora(saunasDefault), "code defaults: /saunas must not mention Aurora");
assert.ok(!/\bcedar\b/i.test(JSON.stringify(saunasDefault)), "code defaults: /saunas must not describe cedar (Solara is Canadian Hemlock)");
assert.ok(saunasDefault.hero.image.includes(SL76_HERO_IMAGE_SUFFIX), "hero must use Solara outdoor hero image");

for (const name of SL76_SAUNA_MODEL_NAMES) {
  assert.match(pagesTs, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `pages.ts /saunas must list ${name}`);
}
assert.ok(!/aurora/i.test(pagesTs.match(/pageId:\s*"\/saunas"[\s\S]*?pageId:\s*"\/swim-spas"/)?.[0] ?? ""), "pages.ts saunas block must not mention Aurora");

const homeSaunas = HOME.lines.items.find((i) => i.href === "/saunas");
assert.ok(homeSaunas?.kicker === "Wellness", "home explore card kicker must be Wellness");
assert.ok(homeSaunas?.image.includes(SL76_HERO_IMAGE_SUFFIX), "home explore card must use sauna hero image");

/** Stale SL-63 shape: saunas under Fire, Aurora copy. */
const staleFireNav = {
  label: "Fire",
  href: "/fireplaces",
  items: [
    { href: "/fireplaces", label: "Fireplaces & stoves", note: "Every line" },
    { href: "/saunas", label: "Saunas & wellness", note: "Outdoor" },
    { href: "/fireplaces/stuv", label: "Stûv", note: "Belgian" },
  ],
};

const staleSaunasIncoming = {
  seo: { title: "Saunas", description: "Aurora sauna options and red light." },
  hero: {
    kicker: "Fire · Saunas & wellness",
    lead: "Aurora options.",
    image: "seasonally-living/brand/stock/stove-living",
    alt: "stove",
  },
  models: {
    items: [
      { name: "Cal Spas outdoor sauna", body: "old" },
      { name: "Aurora sauna options", body: "old" },
    ],
  },
};

const overlaySettings = applySl76ToSettings(
  mergeContent(SETTINGS, { navGroups: [SETTINGS.navGroups[0], staleFireNav] }),
  SETTINGS,
);
assert.ok(wellnessNavHasSaunas(overlaySettings), "merged settings: Wellness must expose /saunas");
assert.ok(fireNavLacksSaunas(overlaySettings), "merged settings: Fire must not keep /saunas");

const overlaySaunas = applySl76ToSaunasPage(mergeContent(saunasDefault, staleSaunasIncoming), saunasDefault);
assert.ok(saunasPageShowsSl76Catalog(overlaySaunas), "merged /saunas must show Solara + Cal Aura");
assert.ok(!pageMentionsAurora(overlaySaunas), "merged /saunas must not mention Aurora");

const staleHomeSaunas = { kicker: "Fire", body: "Aurora options.", image: "seasonally-living/brand/stock/stove-living" };
const overlayHome = applySl76ToHome(
  mergeContent(HOME, { lines: { items: HOME.lines.items.map((i) => (i.href === "/saunas" ? { ...i, ...staleHomeSaunas } : i)) } }),
  HOME,
);
const patchedHomeSaunas = overlayHome.lines.items.find((i) => i.href === "/saunas");
assert.ok(patchedHomeSaunas?.kicker === "Wellness", "merged home must patch saunas explore card");
assert.ok(!/aurora/i.test(patchedHomeSaunas?.body ?? ""), "merged home saunas body must not mention Aurora");

assert.ok(existsSync(join(root, "src/app/saunas/page.tsx")), "/saunas route exists");

const saunaArt = HERO_ART["/saunas"];
assert.equal(saunaArt?.image, "seasonally-living/hero/saunas", "HERO_ART /saunas must use slug saunas (coded hero wins over content)");
assert.equal(saunaArt?.phone, "seasonally-living/hero/saunas-phone", "HERO_ART /saunas phone must use slug saunas-phone");
assert.match(saunaArt?.alt ?? "", /Solara/i, "HERO_ART /saunas alt must describe Solara");
const served = pickHero(saunaArt, saunasDefault?.hero.image, saunasDefault?.hero.alt, "center");
assert.ok(served.wide === "seasonally-living/hero/saunas" && !served.wide.includes("hearth-supplies"), "served hero path");
assert.equal(
  cloudinaryLoader({ src: served.wide, width: 1440 }),
  "https://res.cloudinary.com/tolowa-studio/image/upload/f_auto,q_auto,c_limit,w_1440/seasonally-living/hero/saunas",
  "cloudinaryLoader must emit Cloudinary URL for saunas hero (default quality)",
);
assert.equal(
  cloudinaryLoader({ src: served.wide, width: 1200, quality: 82 }),
  "https://res.cloudinary.com/tolowa-studio/image/upload/f_auto,q_82,c_limit,w_1200/seasonally-living/hero/saunas",
  "cloudinaryLoader must emit Cloudinary URL for saunas hero (q_82)",
);
assert.equal(
  cloudinaryLoader({ src: served.phone!, width: 640, quality: 82 }),
  "https://res.cloudinary.com/tolowa-studio/image/upload/f_auto,q_82,c_limit,w_640/seasonally-living/hero/saunas-phone",
  "cloudinaryLoader must emit Cloudinary URL for saunas phone hero",
);

console.log("ok: SL-76 wellness nav, Solara sauna line, home card, merge overlay, cinematic hero");