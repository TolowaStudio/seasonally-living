// SL-105: pre-owned floor shows honest generic slots with Call us — no dollar amounts on the public site.
// Run: node --experimental-strip-types scripts/check-pre-owned-prices.ts
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  GENERIC_PRE_OWNED_TUB_ID,
  GENERIC_TUB_LOGO_OVERLAY,
  PRE_OWNED_PRICE_LABEL,
  SEASONALLY_LOGO_ID,
  preOwnedImageUrl,
} from "../src/lib/pre-owned-imagery.ts";
import { SPA_FIELDS } from "../src/lib/pre-owned-public.ts";

assert.equal(PRE_OWNED_PRICE_LABEL, "Call us");

const composite = preOwnedImageUrl(GENERIC_PRE_OWNED_TUB_ID, 800);
assert.match(composite, /res\.cloudinary\.com\/tolowa-studio/);
assert.ok(composite.includes(GENERIC_TUB_LOGO_OVERLAY), "composite must overlay the wordmark");
assert.ok(composite.includes(GENERIC_PRE_OWNED_TUB_ID), "composite must use the generic tub illustration");
assert.equal(SEASONALLY_LOGO_ID, "seasonally-living/brand/logo/seasonally-living-script-blue");

// Public GROQ still may read staff price, but the site must not surface it on pages.
assert.match(SPA_FIELDS, /\bprice\b/, "SPA_FIELDS may still select price for staff fields");
const sanity = readFileSync("src/lib/sanity.ts", "utf8");
assert.ok(!sanity.includes("price: publicPriceDollars"), "toPublicSpa must not attach price to the public spa");

const preOwnedUi = ["src/components/PreOwnedBrowser.tsx", "src/app/pre-owned/[slug]/page.tsx", "src/components/ShowroomArrivals.tsx"];
for (const f of preOwnedUi) {
  const text = readFileSync(f, "utf8");
  assert.match(text, /PRE_OWNED_PRICE_LABEL|Call us/, `${f} must show Call us`);
  assert.ok(!text.includes("formatPrice("), `${f} must not format dollar prices`);
}

const loader = readFileSync("src/lib/cloudinary-loader.ts", "utf8");
assert.match(loader, /isGenericPreOwnedTub/);

// No stand-in marketing names in shipped source.
const STAND_INS = [
  "Marble Six-Seat",
  "Square Gray Seven-Seat",
  "Deep Blue Five-Seat",
  "White Five-Person Family",
  "Round Cedar Barrel",
  "Compact Gray Three-Seat",
  "Tan Two-Person Lounger",
  "Small Two-Person Plug-and-Play",
];
function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}
for (const f of walk("src")) {
  const text = readFileSync(f, "utf8");
  for (const name of STAND_INS) assert.ok(!text.includes(name), `${f} must not name stand-in tub ${name}`);
}

const schema = readFileSync("studio/schemas.ts", "utf8");
assert.ok(!schema.includes("Add the price before listing this spa."), "Studio must not require a public price before listing");

const migration = readFileSync("scripts/sanity-sl-105-pre-owned-floor.ts", "utf8");
assert.match(migration, /preOwnedSpa-in-store-/);
for (const id of STAND_INS.map((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-"))) {
  void id;
}
assert.match(migration, /marble-six-seat/);

console.log("check-pre-owned-prices: ok (SL-105 Call us policy)");