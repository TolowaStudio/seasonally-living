// Run: node --experimental-strip-types scripts/check-sl-78-venting.ts   (SL-78)
// /venting: shared parts module, Sanity overlay, hearth-supplies link, sitemap.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "../src/content/settings.ts";
import { VENTING } from "../src/content/venting-page.ts";
import {
  SCROLL_ASSEMBLY_PARTS,
  VENTING_PART_OFFICIAL_NAMES,
  VENTING_PARTS_BY_ORDER,
} from "../src/content/venting-parts.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  applySl78ToVentingPage,
  SL78_VENTING_PHONE,
  ventingPageBrandOrderOk,
  ventingPageShowsSl78,
} from "../src/lib/sl-78-venting.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(VENTING_PARTS_BY_ORDER.length, 12, "twelve core parts");
assert.deepEqual(
  VENTING_PART_OFFICIAL_NAMES,
  VENTING_PARTS_BY_ORDER.map((p) => p.officialName),
  "stack order matches official names",
);
for (let i = 0; i < VENTING_PARTS_BY_ORDER.length; i++) {
  assert.equal(VENTING_PARTS_BY_ORDER[i]!.stackOrder, i + 1);
}

const scrollIds = SCROLL_ASSEMBLY_PARTS.map((p) => p.id);
assert.deepEqual(
  scrollIds,
  [
    "appliance-adapter",
    "connector-pipe",
    "ceiling-support-box",
    "chimney-pipe",
    "attic-insulation-shield",
    "flashing",
    "storm-collar",
    "chimney-cap",
  ],
  "scroll assembly order",
);

assert.ok(ventingPageShowsSl78(VENTING), "code defaults pass SL-78 venting shape");
assert.equal(VENTING.closing.phoneDisplay, SL78_VENTING_PHONE);
assert.ok(ventingPageBrandOrderOk(VENTING));
assert.match(VENTING.brands.items[4]?.note ?? "", /special order/i, "HeatFab special-order note");

const assemblySrc = readFileSync(join(root, "src/components/VentingScrollAssembly.tsx"), "utf8");
assert.match(assemblySrc, /officialName/, "assembly renders officialName from venting-parts");
assert.match(assemblySrc, /SCROLL_ASSEMBLY_PARTS/, "assembly imports scroll order from venting-parts");
assert.match(assemblySrc, /\.dataset\.part/, "IntersectionObserver must read part id from intersecting target");
const observedStep = assemblySrc.match(
  /scrollParts\.map\(\(part, i\) => \(\s*<div[\s\S]*?stepRefs\.current\[i\] = el[\s\S]*?<PartCard part=\{part\}/,
)?.[0];
assert.ok(observedStep, "scroll step map with stepRefs must exist");
assert.match(observedStep!, /data-part=\{part\.id\}/, "observed scroll step element must expose data-part for the observer");

const ventingPage = readFileSync(join(root, "src/app/venting/page.tsx"), "utf8");
assert.match(ventingPage, /VentingScrollAssembly/, "venting route renders scroll assembly");
assert.match(ventingPage, /509.*667-8833|phoneDisplay|phoneTel/, "venting page shows showroom phone");

const hearthPage = readFileSync(join(root, "src/app/hearth-supplies/page.tsx"), "utf8");
assert.match(hearthPage, /href="\/venting"|HearthSuppliesVentingPromo/, "hearth-supplies links to /venting");

const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
assert.match(sitemap, /\/venting/, "sitemap includes /venting");

const heroes = readFileSync(join(root, "src/content/heroes.ts"), "utf8");
assert.match(heroes, /"\/venting"/, "HERO_ART registers /venting");

assert.ok(existsSync(join(root, "src/app/venting/page.tsx")), "/venting route file");

const fireNav = SETTINGS.navGroups.find((g) => g.label === "Fire")?.items ?? [];
const ventingNav = fireNav.find((i) => i.label === "Venting & Chimney");
assert.equal(ventingNav?.href, "/venting", "Fire nav Venting & Chimney must href /venting after SL-77 merge");

/** Stale Sanity: missing failures / wrong brands — overlay restores code defaults. */
const staleIncoming = {
  hero: { title: { before: "Old ", emphasis: "copy" }, kicker: "x", lead: "x", image: "x", alt: "x", cta: "x" },
  brands: { items: [{ name: "Wrong", note: "n" }] },
  failures: { items: [] },
  faq: { items: [] },
  closing: { phoneDisplay: "000" },
};
const overlay = applySl78ToVentingPage(mergeContent(VENTING, staleIncoming), VENTING);
assert.ok(ventingPageShowsSl78(overlay), "merged /venting after SL-78 apply");
assert.equal(overlay.closing.phoneDisplay, SL78_VENTING_PHONE);

console.log("check-sl-78-venting: ok");