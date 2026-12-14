// Pre-owned price rules (TOL-3675 + SL-105 Call us). Checks without a browser:
//   - priced spas show dollars; listed/reserved without a price show "Call us"; sold show no price line;
//   - the public GROQ projection selects `price` and never an intake / cost field;
//   - gallery order puts unpriced spas last for both price sorts;
//   - the old "Call for price" / "we don't post prices" copy is gone from src;
//   - the Studio price field allows blank for listed/reserved (blank → Call us on the site).
// Run: node --experimental-strip-types scripts/check-pre-owned-prices.ts
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { MAX_PUBLIC_PRICE, SPA_FIELDS, cleanPrice, formatPrice, priceLabel, publicPrice } from "../src/lib/pre-owned-public.ts";
import { sortSpas } from "../src/lib/pre-owned-ui.ts";
import type { PreOwnedSpa } from "../src/content/types.ts";

// 1. cleanPrice / publicPrice
assert.equal(cleanPrice(4995), 4995);
assert.equal(cleanPrice(4995.4), 4995);
for (const bad of [0, -5, NaN, Infinity, MAX_PUBLIC_PRICE + 1, "4995", "$4,995", null, undefined, {}]) {
  assert.equal(cleanPrice(bad), undefined, `cleanPrice(${String(bad)})`);
}
assert.equal(publicPrice("listed", 4995), 4995);
assert.equal(publicPrice("reserved", 4995), 4995);
assert.equal(publicPrice("sold", 4995), undefined, "a sold spa must not carry a price");
assert.equal(formatPrice(4995), "$4,995");
assert.equal(formatPrice(12000), "$12,000");
assert.equal(priceLabel("listed", undefined), "Call us");
assert.equal(priceLabel("reserved", null), "Call us");
assert.equal(priceLabel("listed", 4995), "$4,995");
assert.equal(priceLabel("sold", 4995), undefined);
assert.equal(priceLabel("sold", undefined), undefined);

// 2. The public projection selects price and no internal field.
assert.match(SPA_FIELDS, /\bprice\b/, "SPA_FIELDS must select price");
for (const field of ["acquisitionCost", "reconCost", "intakeNotes", "receivedDate", "source"]) {
  assert.ok(!new RegExp(`\\b${field}\\b`).test(SPA_FIELDS), `SPA_FIELDS must not select ${field}`);
}

// 3. sanity.ts builds the public spa through publicPrice (never spreads the raw price through).
const sanity = readFileSync("src/lib/sanity.ts", "utf8");
assert.match(sanity, /publicPrice\(status, price\)/, "toPublicSpa must publish price through publicPrice");
assert.match(sanity, /const \{ rawStatus, recon, price, \.\.\.rest \} = r;/, "raw price must be pulled out before ...rest");

// 4. Sort: available before reserved, featured first, unpriced spas last in both price sorts.
const spa = (slug: string, o: Partial<PreOwnedSpa> = {}): PreOwnedSpa => ({ title: slug, slug, status: "listed", ...o });
const set = [spa("none"), spa("mid", { price: 5000 }), spa("low", { price: 3000 }), spa("high", { price: 9000 }), spa("res", { price: 1000, status: "reserved" })];
const order = (s: PreOwnedSpa[]) => s.map((x) => x.slug).join(",");
assert.equal(order(sortSpas(set, "price-asc")), "low,mid,high,none,res");
assert.equal(order(sortSpas(set, "price-desc")), "high,mid,low,none,res");
assert.equal(order(sortSpas([...set, spa("star", { price: 8000, featured: true })], "price-asc")), "star,low,mid,high,none,res");
assert.equal(set[0].slug, "none", "sortSpas must not mutate its input");

// 5. No leftover "price on request" copy in the shipped source.
const OLD_COPY = ["Call for price", "We don't post prices", "We don&apos;t post prices", "Prices are not posted", "Prices are never shown"];
function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css)$/.test(name)) out.push(p);
  }
  return out;
}
for (const f of walk("src")) {
  const text = readFileSync(f, "utf8");
  for (const phrase of OLD_COPY) assert.ok(!text.includes(phrase), `${f} still says "${phrase}"`);
}

// 6. Gallery and detail use priceLabel in the po-price slot.
const browser = readFileSync("src/components/PreOwnedBrowser.tsx", "utf8");
assert.match(browser, /priceLabel\(/, "PreOwnedBrowser must use priceLabel");
assert.match(browser, /po-price/, "PreOwnedBrowser must render po-price");
const page = readFileSync("src/app/pre-owned/[slug]/page.tsx", "utf8");
assert.match(page, /priceLabel\(/, "spa detail page must use priceLabel");
assert.match(page, /po-price-lg/, "spa detail page must render the large price line");

// 7. The Studio price field exists, is public (listing group), optional when listing (blank → Call us).
const schema = readFileSync("studio/schemas.ts", "utf8");
const start = schema.indexOf('name: "price"');
assert.ok(start > 0, "studio/schemas.ts must define a price field");
const block = schema.slice(start, schema.indexOf('name: "listedDate"'));
assert.ok(block.includes('group: "listing"'), "price must be in the public listing group");
assert.ok(block.includes("Call us"), "price field description must say blank shows Call us");
assert.ok(!block.includes("Add the price before listing this spa."), "price must not be required before listing");

// 8. Server pages must not import values from the "use client" Cloudinary loader (og:image / JSON-LD image URLs broke).

assert.ok(!page.includes("cloudinary-loader"), "the spa page must import CLOUDINARY_BASE from @/lib/cloudinary, not the client loader");
assert.ok(!/^\s*["']use client["']/m.test(readFileSync("src/lib/cloudinary.ts", "utf8")), "src/lib/cloudinary.ts must stay server-safe");

console.log("check-pre-owned-prices: ok");
