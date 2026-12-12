// Run: node --experimental-strip-types scripts/check-sl-99-fuel-nav.ts   (SL-99)
// Header /fireplaces?fuel= client nav must re-apply the chip filter while the page stays mounted.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { HearthFuel, HearthFuelManualOverride } from "../src/lib/hearth-fuel.ts";
import {
  effectiveHearthFuelManual,
  expireHearthFuelManualOnParamChange,
  filterFamiliesByFuel,
  parseHearthFuelParam,
  resolveHearthActiveFuel,
} from "../src/lib/hearth-fuel.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const collectionTs = readFileSync(join(root, "src/components/FireplacesCollection.tsx"), "utf8");

assert.match(collectionTs, /resolveHearthActiveFuel/, "collection must derive active fuel via resolveHearthActiveFuel");
assert.match(
  collectionTs,
  /effectiveHearthFuelManual\(manual,\s*overrideExpired,\s*fuelParam\)/,
  "collection must apply expired chip override before resolve",
);
assert.match(collectionTs, /expireHearthFuelManualOnParamChange/, "collection must expire override on param divergence");
assert.match(collectionTs, /const fuelParam = searchParams\.get\("fuel"\)/, "fuelParam must track search params");
assert.match(
  collectionTs,
  /onPop[\s\S]*setManual\(null\)/,
  "popstate must clear manual (no address-bar latch)",
);

/** Mirrors component render + router ?fuel= updates. */
function onFuelParamChange(
  prevFuelParam: string | null,
  fuelParam: string | null,
  manual: HearthFuelManualOverride | null,
  overrideExpired: boolean,
): { prevFuelParam: string | null; manual: HearthFuelManualOverride | null; overrideExpired: boolean; active: HearthFuel | null } {
  const nextExpired = expireHearthFuelManualOnParamChange(prevFuelParam, fuelParam, manual, overrideExpired);
  const effective = effectiveHearthFuelManual(manual, nextExpired, fuelParam);
  return {
    prevFuelParam: fuelParam,
    manual,
    overrideExpired: nextExpired,
    active: resolveHearthActiveFuel(fuelParam, effective),
  };
}

/** SL-99 round 1: override could re-latch when fuelParam returned to fuelParamAtPick. */
function resolveHearthActiveFuelRound1(
  fuelParam: string | null,
  manual: HearthFuelManualOverride | null,
): HearthFuel | null {
  const urlActive = parseHearthFuelParam(fuelParam);
  if (manual !== null && manual.fuelParamAtPick === fuelParam) return manual.fuel;
  return urlActive;
}

/** Client nav while mounted: ?fuel= changes with no remount; manual override from chips must not block. */
let prevFuelParam: string | null = "pellet";
let fuelParam: string | null = "pellet";
let manual: HearthFuelManualOverride | null = null;
let overrideExpired = false;
let active: HearthFuel | null;
assert.equal(resolveHearthActiveFuel(fuelParam, effectiveHearthFuelManual(manual, overrideExpired, fuelParam)), "pellet");

fuelParam = "gas";
({ prevFuelParam, manual, overrideExpired } = onFuelParamChange(prevFuelParam, fuelParam, manual, overrideExpired));
assert.equal(
  resolveHearthActiveFuel(fuelParam, effectiveHearthFuelManual(manual, overrideExpired, fuelParam)),
  "gas",
  "pellet → gas header nav must re-resolve filter to gas",
);

fuelParam = null;
({ prevFuelParam, manual, overrideExpired } = onFuelParamChange(prevFuelParam, fuelParam, manual, overrideExpired));
assert.equal(
  resolveHearthActiveFuel(fuelParam, effectiveHearthFuelManual(manual, overrideExpired, fuelParam)),
  null,
  "All Fire (/fireplaces) must clear fuel filter",
);

/** Chip replaceState lag — override applies only while fuelParam still matches pick. */
manual = { fuel: "gas", fuelParamAtPick: "pellet" };
overrideExpired = false;
prevFuelParam = "pellet";
fuelParam = "pellet";
assert.equal(
  resolveHearthActiveFuel(fuelParam, effectiveHearthFuelManual(manual, overrideExpired, fuelParam)),
  "gas",
);
fuelParam = "electric";
({ prevFuelParam, manual, overrideExpired, active } = onFuelParamChange(prevFuelParam, fuelParam, manual, overrideExpired));
assert.equal(active, "electric", "header nav must ignore stale chip override");

/** Round trip: chip override must not reapply when returning to pick-time param. */
fuelParam = "pellet";
({ active } = onFuelParamChange(prevFuelParam, fuelParam, manual, overrideExpired));
assert.equal(active, "pellet", "return to pellet must resolve from URL after override was expired");

const chipLatchManual: HearthFuelManualOverride = { fuel: "gas", fuelParamAtPick: "pellet" };
assert.equal(
  resolveHearthActiveFuelRound1("pellet", chipLatchManual),
  "gas",
  "mutation guard: round-1 resolver latched gas on pellet return",
);
{
  let m: HearthFuelManualOverride | null = chipLatchManual;
  let expired = false;
  let prev: string | null = "pellet";
  assert.equal(resolveHearthActiveFuel("pellet", m), "gas");
  ({ prev, manual: m, overrideExpired: expired, active } = onFuelParamChange(prev, "electric", m, expired));
  assert.equal(active, "electric");
  ({ active } = onFuelParamChange(prev, "pellet", m, expired));
  assert.equal(active, "pellet");
}

/** Popstate latch: stale { bar @ router } must not win on later header nav to same param. */
{
  const popLatchManual: HearthFuelManualOverride = { fuel: "electric", fuelParamAtPick: "gas" };
  assert.equal(
    resolveHearthActiveFuelRound1("gas", popLatchManual),
    "electric",
    "mutation guard: round-1 popstate latch showed electric on ?fuel=gas",
  );
  manual = null;
  overrideExpired = false;
  ({ active } = onFuelParamChange("electric", "gas", manual, overrideExpired));
  assert.equal(active, "gas", "header nav to gas must follow URL after popstate cleared manual");
}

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