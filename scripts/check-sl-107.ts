// SL-107: Honest /pre-owned floor intro; hide price sort until a listed spa has a public price.
// Run: node --experimental-strip-types scripts/check-sl-107.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { anySpaHasUsableListedPrice, spaHasUsableListedPrice } from "../src/lib/pre-owned-public.ts";
import type { PreOwnedSpa } from "../src/content/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const spa = (o: Partial<PreOwnedSpa> = {}): PreOwnedSpa => ({ title: "t", slug: "t", status: "listed", ...o });

assert.equal(spaHasUsableListedPrice(spa({ price: 4000 })), true);
assert.equal(spaHasUsableListedPrice(spa({ price: undefined })), false);
assert.equal(spaHasUsableListedPrice(spa({ status: "reserved", price: 2000 })), true);
assert.equal(spaHasUsableListedPrice(spa({ status: "sold", price: 2000 })), false);
assert.equal(anySpaHasUsableListedPrice([spa(), spa({ price: 1 })]), true);
assert.equal(anySpaHasUsableListedPrice([spa(), spa({ status: "reserved" })]), false);

const gallery = read("src/components/PreOwnedGallery.tsx");
for (const bad of ["with its price posted", "Open any spa for photos", "stop in to buy it"]) {
  assert.ok(!gallery.includes(bad), `PreOwnedGallery must not claim "${bad}"`);
}
assert.match(gallery, /Every used tub on the floor right now/, "floor intro must describe tubs on the floor");
assert.match(gallery, /Prices by phone while we photograph each one/, "floor intro must be honest about pricing");

const browser = read("src/components/PreOwnedBrowser.tsx");
assert.match(browser, /anySpaHasUsableListedPrice/, "gallery must gate price sort on usable listed prices");
assert.match(browser, /price-asc/, "price sort options must remain in code for when prices return");
assert.match(browser, /sortOptions/, "sort list must be conditional, not a deleted feature");

console.log("check-sl-107: ok");