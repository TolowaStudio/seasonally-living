// Run: node --experimental-strip-types scripts/check-hearth-catalog.ts   (SL-61)
// Hearth catalog must list 13 makers, the /fireplaces grid heading, pellet stoves, and Fire nav links.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS } from "../src/content/brands.ts";
import { SETTINGS } from "../src/content/settings.ts"; // .ts extension required for Node type-stripping

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SLUGS = [
  "stuv",
  "kuma",
  "morso",
  "napoleon",
  "pacific-energy",
  "majestic",
  "rais",
  "superior",
  "regency",
  "ambiance",
  "mendota",
  "breckwell",
  "amantii",
] as const;

assert.equal(BRANDS.length, SLUGS.length, `expected ${SLUGS.length} hearth brands`);
for (const slug of SLUGS) {
  assert.ok(BRANDS.some((b) => b.slug === slug), `missing brand slug ${slug}`);
}

const fireplacesPage = readFileSync(join(root, "src/app/fireplaces/page.tsx"), "utf8");
assert.match(fireplacesPage, /title="Brands we stand behind\."/, "fireplaces brand grid heading");
assert.doesNotMatch(fireplacesPage, /makers we stand behind/i);

const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");
assert.match(pagesTs, /title:\s*"Pellet stoves"/, "collection needs a Pellet stoves family card");
assert.match(pagesTs, /Pellet stoves[\s\S]*models:\s*\["Breckwell"\]/, "pellet family lists Breckwell");

const fire = SETTINGS.navGroups.find((g) => g.label === "Fire");
assert.ok(fire, "Fire nav group");
for (const slug of SLUGS) {
  assert.ok(
    fire!.items.some((i) => i.href === `/fireplaces/${slug}`),
    `Fire nav missing /fireplaces/${slug}`,
  );
}

console.log("ok: hearth catalog (13 brands, heading, families, nav)");