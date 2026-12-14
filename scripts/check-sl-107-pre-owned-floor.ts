// SL-107: honest /pre-owned floor intro; hide price sort until any listed spa has a posted price.
// Run: node --experimental-strip-types scripts/check-sl-107-pre-owned-floor.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRE_OWNED_FLOOR_INTRO } from "../src/content/pre-owned-floor.ts";
import { anyListedSpaHasUsablePrice } from "../src/lib/pre-owned-public.ts";
import type { PreOwnedSpa } from "../src/content/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const MISLEADING = [
  "with its price posted",
  "Open any spa for photos and details",
  "stop in to buy it",
];
for (const phrase of MISLEADING) {
  assert.ok(!PRE_OWNED_FLOOR_INTRO.includes(phrase), `floor intro must not say "${phrase}"`);
}
assert.match(PRE_OWNED_FLOOR_INTRO, /photograph each one/i, "floor intro must explain prices are by phone while photos are added");

const gallery = read("src/components/PreOwnedGallery.tsx");
assert.match(gallery, /PRE_OWNED_FLOOR_INTRO/, "PreOwnedGallery must use centralized floor intro copy");

const browser = read("src/components/PreOwnedBrowser.tsx");
assert.match(browser, /anyListedSpaHasUsablePrice\(/, "PreOwnedBrowser must gate price sort on anyListedSpaHasUsablePrice");
assert.match(browser, /price-asc/, "price-asc sort must remain defined for when spas are priced");
assert.match(browser, /price-desc/, "price-desc sort must remain defined for when spas are priced");
assert.match(browser, /sorts\.map/, "sort options must come from filtered sorts, not the full SORTS list");

const spa = (price?: number): Pick<PreOwnedSpa, "status" | "price"> => ({ status: "listed", price });
assert.equal(anyListedSpaHasUsablePrice([spa(), spa(), spa()]), false, "all Call-us spas → no price sort");
assert.equal(anyListedSpaHasUsablePrice([spa(), spa(4500)]), true, "one priced spa → price sort allowed");
assert.equal(anyListedSpaHasUsablePrice([{ status: "sold", price: 9000 }]), false, "sold price does not enable price sort");

console.log("check-sl-107-pre-owned-floor: ok");