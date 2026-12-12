// SL-99: /fireplaces fuel filter must follow ?fuel= on client-side header nav (not only cold load + popstate).
// Run: node --experimental-strip-types scripts/check-sl-99-fireplaces-fuel-nav-sync.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  filterFamiliesByFuel,
  hearthActiveFuelAfterUrlParamChange,
  hearthActiveFuelFromParam,
} from "../src/lib/hearth-fuel.ts";
import type { HearthFuel } from "../src/content/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const collectionTs = readFileSync(join(root, "src/components/FireplacesCollection.tsx"), "utf8");

assert.match(
  collectionTs,
  /useMemo\([\s\S]*hearthActiveFuelFromParam[\s\S]*\[searchParams,\s*urlRevision\]/,
  "FireplacesCollection must derive active fuel from searchParams (SL-99 client nav)",
);
assert.match(
  collectionTs,
  /hearthFuelParamFromLocation\(searchParams\)/,
  "FireplacesCollection reads ?fuel= from the live URL when searchParams advance (SL-99)",
);

/** Header Fire menu path: pellet → gas → electric → wood → All Fire without remount. */
const navSequence: (string | null)[] = ["pellet", "gas", "electric", "wood", null];
let active: HearthFuel | null = hearthActiveFuelFromParam(navSequence[0]);
assert.equal(active, "pellet");

const expectedAfter: (HearthFuel | null)[] = ["gas", "electric", "wood", null];
for (let i = 0; i < expectedAfter.length; i++) {
  active = hearthActiveFuelAfterUrlParamChange(active, navSequence[i + 1]);
  assert.equal(active, expectedAfter[i], `after nav to fuel=${String(navSequence[i + 1])}`);
}

const families = [
  { title: "Wood stoves", fuel: "wood" as const },
  { title: "Wood inserts", fuel: "wood" as const },
  { title: "Pellet stoves", fuel: "pellet" as const },
  { title: "Gas fireplaces & inserts", fuel: "gas" as const },
  { title: "Electric", fuel: "electric" as const },
];

assert.equal(filterFamiliesByFuel(families, active).length, 5, "All Fire shows every family");

console.log("check-sl-99-fireplaces-fuel-nav-sync: ok");