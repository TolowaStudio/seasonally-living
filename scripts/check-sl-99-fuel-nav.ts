// Run: node --experimental-strip-types scripts/check-sl-99-fuel-nav.ts   (SL-99)
// Header /fireplaces?fuel= client nav must re-apply the chip filter while the page stays mounted.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  filterFamiliesByFuel,
  parseHearthFuelParam,
  resolveHearthActiveFuel,
} from "../src/lib/hearth-fuel.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const collectionTs = readFileSync(join(root, "src/components/FireplacesCollection.tsx"), "utf8");

assert.match(collectionTs, /resolveHearthActiveFuel/, "collection must derive active fuel via resolveHearthActiveFuel");
assert.match(
  collectionTs,
  /resolveHearthActiveFuel\(fuelParam,\s*manual\)/,
  "collection must pass live search params into fuel resolver (client nav)",
);
assert.match(collectionTs, /const fuelParam = searchParams\.get\("fuel"\)/, "fuelParam must track search params");

/** Client nav while mounted: ?fuel= changes with no remount; manual override from chips must not block. */
let fuelParam: string | null = "pellet";
let manual = null;
assert.equal(resolveHearthActiveFuel(fuelParam, manual), "pellet");

fuelParam = "gas";
assert.equal(
  resolveHearthActiveFuel(fuelParam, manual),
  "gas",
  "pellet → gas header nav must re-resolve filter to gas",
);

fuelParam = null;
assert.equal(resolveHearthActiveFuel(fuelParam, manual), null, "All Fire (/fireplaces) must clear fuel filter");

/** Chip replaceState can lag Next searchParams — override applies only while fuelParam still matches pick. */
manual = { fuel: "gas", fuelParamAtPick: "pellet" };
assert.equal(resolveHearthActiveFuel("pellet", manual), "gas");
assert.equal(resolveHearthActiveFuel("electric", manual), "electric", "header nav must ignore stale chip override");

assert.equal(parseHearthFuelParam("wood"), "wood");

const sampleFamilies = [
  { title: "Pellet stoves", fuel: "pellet" as const },
  { title: "Gas fireplaces & inserts", fuel: "gas" as const },
];
assert.equal(
  filterFamiliesByFuel(sampleFamilies, resolveHearthActiveFuel("pellet", null)).length,
  1,
);
assert.equal(
  filterFamiliesByFuel(sampleFamilies, resolveHearthActiveFuel("gas", null)).length,
  1,
);

console.log("check-sl-99-fuel-nav: ok");