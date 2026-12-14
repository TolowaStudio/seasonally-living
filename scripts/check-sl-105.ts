// SL-105: four honest generic pre-owned slots, “Call us” pricing, stand-ins off the site.
// Run: node --experimental-strip-types scripts/check-sl-105.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CALL_US_PRICE_LABEL,
  PRE_OWNED_GENERIC_TUB_IMAGE,
  PRE_OWNED_WORDMARK_IMAGE,
  priceLabel,
} from "../src/lib/pre-owned-public.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(priceLabel(undefined), CALL_US_PRICE_LABEL);
assert.equal(PRE_OWNED_GENERIC_TUB_IMAGE, "seasonally-living/pre-owned/generic-tub");
assert.equal(PRE_OWNED_WORDMARK_IMAGE, "seasonally-living/brand/logo/seasonally-living-script-blue");

const STAND_IN_TITLES = [
  "Marble Six-Seat",
  "Square Gray Seven-Seat",
  "Deep Blue Five-Seat",
  "White Five-Person Family",
  "Round Cedar Barrel",
  "Compact Gray Three-Seat",
  "Tan Two-Person Lounger",
  "Small Two-Person Plug-and-Play",
];

for (const title of STAND_IN_TITLES) {
  assert.ok(!readFileSync(join(root, "src/content/pre-owned.ts"), "utf8").includes(title), `demo data must not name stand-in: ${title}`);
}

const preOwnedSurfaces = [
  "src/components/PreOwnedBrowser.tsx",
  "src/app/pre-owned/[slug]/page.tsx",
  "src/components/ShowroomArrivals.tsx",
];

for (const rel of preOwnedSurfaces) {
  const text = readFileSync(join(root, rel), "utf8");
  assert.match(text, /priceLabel\(/, `${rel} must use priceLabel()`);
  assert.ok(!/\bformatPrice\(/.test(text), `${rel} must not call formatPrice directly`);
  assert.ok(!/price !== undefined &&/.test(text), `${rel} must always show a price line (Call us when unset)`);
}

const pages = readFileSync(join(root, "src/content/pages.ts"), "utf8");
const preOwnedBlock = pages.slice(pages.indexOf('pageId: "/pre-owned"'));
assert.ok(!/every price posted/i.test(preOwnedBlock), "/pre-owned defaults must not promise every price posted");

const apply = readFileSync(join(root, "scripts/apply-sl-105-sanity.ts"), "utf8");
for (const id of [
  "preOwnedSpa-marble-six-seat",
  "preOwnedSpa-square-gray",
  "preOwnedSpa-deep-blue",
  "preOwnedSpa-white-family",
  "preOwnedSpa-backyard-round",
  "preOwnedSpa-compact-gray",
  "preOwnedSpa-tan-lounger",
  "preOwnedSpa-small-plug-and-play",
]) {
  assert.match(apply, new RegExp(id), `apply-sl-105-sanity must unpublish stand-in ${id}`);
}
assert.match(apply, /preOwnedSpa-in-store-\$\{n\}/, "apply script must upsert four in-store slot documents");
assert.match(apply, /pre-owned-in-store-\$\{n\}/, "apply script must use stable in-store slugs");
assert.match(apply, /PRE_OWNED_GENERIC_TUB_IMAGE/, "apply script must use generic tub image constant");

console.log("check-sl-105: ok");