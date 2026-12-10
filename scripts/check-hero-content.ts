// SL-64: weak or misleading hero images must not ship in code defaults.
// Run: node --experimental-strip-types scripts/check-hero-content.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS, getBrand } from "../src/content/brands.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = readFileSync(join(root, "src/content/pages.ts"), "utf8");
const landing = readFileSync(join(root, "src/content/landing.ts"), "utf8");

const stuv = getBrand("stuv")!;
assert.notEqual(stuv.heroImage, "seasonally-living/brands/stuv/s-21-sf-2", "Stûv brand hero must not use the brick-wall Stûv 21 photo");
assert.equal(stuv.heroImage, "seasonally-living/brands/stuv/hero");
assert.match(stuv.heroAlt, /s\[16\]|16/i, "Stûv hero alt should match the s[16]cube hero");

const napoleon = getBrand("napoleon")!;
assert.equal(napoleon.heroImage, "seasonally-living/brands/napoleon/hero");
assert.match(napoleon.heroAlt, /TLV-62|Tall Linear Vector 62/i);
assert.match(napoleon.heroAlt, /Luminous Logs/i);

const homeHero = pages.match(/export const HOME[\s\S]*?hero:\s*\{[\s\S]*?\n  \},/);
assert.ok(homeHero, "HOME.hero block");
assert.doesNotMatch(homeHero![0], /image:\s*IMG\.csUnderglow/, "Home hero must not use underglow (can read as deck-recessed)");
assert.match(homeHero![0], /image:\s*IMG\.csMountain/);

const hotTubsBlock = pages.match(/pageId: "\/hot-tubs"[\s\S]*?hero:\s*\{[^\n]+\}/);
assert.ok(hotTubsBlock, "/hot-tubs line page");
assert.doesNotMatch(hotTubsBlock![0], /IMG\.csUnderglow/);

const swimBlock = pages.match(/pageId: "\/swim-spas"[\s\S]*?hero:\s*\{[^\n]+\}/);
assert.ok(swimBlock, "/swim-spas line page");
assert.doesNotMatch(swimBlock![0], /image:\s*IMG\.csSwimPro/);
assert.match(swimBlock![0], /image:\s*IMG\.csSwim(Commander|X)/);

const hearthBlock = pages.match(/pageId: "\/hearth-supplies"[\s\S]*?hero:\s*\{[^\n]+\}/);
assert.ok(hearthBlock);
assert.match(hearthBlock![0], /image:\s*IMG\.stoveMinimal/);

assert.match(pages, /export const SERVICE[\s\S]*?hero:[\s\S]*?image:\s*IMG\.chimneyBrick/);

assert.match(pages, /showroomExterior:\s*\{/);
assert.match(pages, /showroomExterior:\s*B \+ "showroom\/exterior"|image:\s*IMG\.showroomExterior/);

assert.equal(BRANDS.length, 13, "hearth catalog includes SL-61 brands");

assert.doesNotMatch(landing, /stuv-wood-stoves[\s\S]*?s-21-sf-2/);
assert.doesNotMatch(landing, /slug: "swim-spas"[\s\S]*?hero:[\s\S]*?csSwimPro/);

const retired = readFileSync(join(root, "src/content/retired-heroes.ts"), "utf8");
assert.match(retired, /RETIRED_PAGE_HERO_IMAGES/);
assert.match(retired, /RETIRED_LANDING_HERO_IMAGES/);

console.log("check-hero-content: SL-64 hero defaults ok");