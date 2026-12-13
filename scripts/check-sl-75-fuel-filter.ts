// Run: node --experimental-strip-types scripts/check-sl-75-fuel-filter.ts   (SL-75)
// /fireplaces fuel filter must tag families from merged page-fireplaces (code + Sanity apply layer).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FireplacesContent, HearthFuel } from "../src/content/types.ts";
import { applySl61ToFireplacesPage } from "../src/lib/hearth-catalog-sl61.ts";
import {
  HEARTH_FUEL_CHIPS,
  filterFamiliesByFuel,
  hearthFuelOf,
  parseHearthFuelParam,
} from "../src/lib/hearth-fuel.ts";
import { mergeContent } from "../src/lib/merge.ts";

/** Mirror of FIREPLACES.collection.families in pages.ts (scripts cannot import pages.ts under strip-types). */
const codeFireplaceFamilies: FireplacesContent["collection"]["families"] = [
  {
    kicker: "Freestanding",
    title: "Wood stoves",
    fuel: "wood",
    body: "Real heat and a fire you can watch, from Belgian and Danish design to American-built workhorses.",
    models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "RAIS", "Regency", "Breckwell"],
  },
  {
    kicker: "For an existing fireplace",
    title: "Wood inserts",
    fuel: "wood",
    body: "Turn an open, drafty fireplace into real heat. We fit the insert and the venting.",
    models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "Regency"],
  },
  {
    kicker: "Thermostat heat",
    title: "Pellet stoves",
    fuel: "pellet",
    body: "Hopper-fed pellet stoves that cycle with a thermostat, sized and vented by our crew.",
    models: ["Breckwell"],
  },
  {
    kicker: "Instant flame",
    title: "Gas fireplaces & inserts",
    fuel: "gas",
    body: "Built in or slipped into an existing fireplace, with heat on burn-ban days.",
    models: ["Napoleon", "Majestic", "Superior", "Regency", "Ambiance", "Mendota", "Pacific Energy"],
  },
  {
    kicker: "No venting needed",
    title: "Electric",
    fuel: "electric",
    body: "Built-in and plug-in electric fireplaces and inserts with a realistic flame.",
    models: ["Napoleon", "Amantii", "Ambiance"],
  },
];

function fireplacesDefaults(): FireplacesContent {
  return {
    _type: "fireplacesPage",
    pageId: "/fireplaces",
    seo: { title: "", description: "" },
    hero: { kicker: "", title: {}, lead: "", image: "", alt: "", cta: "", secondaryCta: "" },
    collection: { kicker: "", title: "", lead: "", note: "", families: codeFireplaceFamilies },
    burnBan: { kicker: "", title: "", body: "", bullets: [], image: "", alt: "" },
    steps: { kicker: "", title: "", items: [] },
    magnet: { title: "", body: "" },
    closing: { title: "", body: "", cta: "" },
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const fireplacesPage = readFileSync(join(root, "src/app/fireplaces/page.tsx"), "utf8");
assert.match(fireplacesPage, /FireplacesCollection/, "fireplaces page must render FireplacesCollection");

const collectionTs = readFileSync(join(root, "src/components/FireplacesCollection.tsx"), "utf8");
assert.match(collectionTs, /HEARTH_FUEL_CHIPS/, "fuel chips wired in collection UI");
for (const label of ["All", "Gas", "Electric", "Wood", "Pellet"]) {
  assert.ok(HEARTH_FUEL_CHIPS.some((c) => c.label === label), `chip label ${label}`);
}

assert.equal(parseHearthFuelParam("gas"), "gas");
assert.equal(parseHearthFuelParam("nope"), null);
assert.equal(parseHearthFuelParam(null), null);

const defaults = fireplacesDefaults();
for (const f of defaults.collection.families) {
  assert.equal(hearthFuelOf(f), f.fuel, `code family ${f.title} fuel`);
}

/** Stale published page-fireplaces without pellet or fuel fields (SL-61 overlay shape). */
const staleFamilies = [
  {
    kicker: "Freestanding",
    title: "Wood stoves",
    body: "Stale CMS copy for wood stoves.",
    models: ["Stûv", "Kuma", "Morsø"],
  },
  {
    kicker: "For an existing fireplace",
    title: "Wood inserts",
    body: "Stale CMS copy for wood inserts.",
    models: ["Stûv", "Kuma", "Morsø"],
  },
  {
    kicker: "Instant flame",
    title: "Gas fireplaces & inserts",
    body: "Stale CMS copy for gas.",
    models: ["Napoleon"],
  },
  {
    kicker: "No venting needed",
    title: "Electric",
    body: "Stale CMS copy for electric.",
    models: ["Napoleon"],
  },
];

const overlay = mergeContent(defaults, {
  collection: { ...defaults.collection, families: staleFamilies },
});
const merged = applySl61ToFireplacesPage(overlay, defaults);

assert.equal(merged.collection.families.length, 5, "merged families count");
const fuels = merged.collection.families.map((f) => hearthFuelOf(f));
assert.deepEqual(
  fuels,
  ["wood", "wood", "pellet", "gas", "electric"] satisfies HearthFuel[],
  "merged families carry fuels from code defaults after SL-61 apply",
);

for (const fuel of ["gas", "electric", "wood", "pellet"] as const) {
  const n = filterFamiliesByFuel(merged.collection.families, fuel).length;
  assert.ok(n >= 1, `filter ${fuel} must match at least one merged family`);
  if (fuel === "wood") assert.equal(n, 2);
  if (fuel === "pellet") assert.equal(n, 1);
}

assert.equal(filterFamiliesByFuel(merged.collection.families, null).length, 5);

console.log("check-sl-75-fuel-filter: ok");