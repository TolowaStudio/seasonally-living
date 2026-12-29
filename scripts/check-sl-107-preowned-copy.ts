// SL-107: honest /pre-owned floor intro + price sort only when a spa has a public price.
// Run: node --experimental-strip-types scripts/check-sl-107-preowned-copy.ts
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { PreOwnedSpa } from "../src/content/types.ts";
import { PRE_OWNED_FLOOR_INTRO } from "../src/lib/pre-owned-floor-intro.ts";
import { rewrite } from "./claims.ts";
import { buildSpaSortOptions } from "../src/lib/pre-owned-ui.ts";

const OLD_PATTERNS = [/price posted/i, /every price is posted/i, /Open any spa for photos/i];

function walkSrc(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkSrc(p, out);
    else if (/\.(ts|tsx|css)$/.test(name)) out.push(p);
  }
  return out;
}

// SL-144: the home page fix must not be undone by the Sanity rewrites, and prompts must not repeat the claim.
assert.equal(rewrite("Pre-owned spas, every price posted."), "Pre-owned spas, inspected in our shop.");
assert.ok(!/price (is )?posted/i.test(rewrite("Browse what's here now and ask about any spa.")));

for (const file of [...walkSrc("src"), ...walkSrc("scripts/content")]) {
  const text = readFileSync(file, "utf8");
  for (const re of OLD_PATTERNS) {
    assert.ok(!re.test(text), `${file} still matches ${re}`);
  }
}

const gallery = readFileSync("src/components/PreOwnedGallery.tsx", "utf8");
assert.match(gallery, /PRE_OWNED_FLOOR_INTRO/, "PreOwnedGallery must render the floor intro constant");

const pages = readFileSync("src/content/pages.ts", "utf8");
const preOwnedBlock = pages.match(/pageId:\s*"\/pre-owned"[\s\S]*?pageId:\s*"\/spa-care"/)?.[0] ?? "";
assert.ok(!/price posted/i.test(preOwnedBlock), "pages.ts /pre-owned defaults must not promise posted prices");

assert.equal(
  PRE_OWNED_FLOOR_INTRO,
  "Every used tub on the floor right now. Prices by phone while we photograph each one — call (509) 667-8833 or stop in to buy it.",
);

const spa = (slug: string, o: Partial<PreOwnedSpa> = {}): PreOwnedSpa => ({ title: slug, slug, status: "listed", ...o });
const unpriced = [spa("a"), spa("b", { status: "reserved" }), spa("c", { brand: "Cal Spas" })];
const priced = [...unpriced, spa("d", { price: 4500 })];

const noPriceOpts = buildSpaSortOptions(unpriced);
assert.ok(!noPriceOpts.some((o) => o.id === "price-asc" || o.id === "price-desc"), "unpriced floor must not offer price sorts");
assert.ok(noPriceOpts.some((o) => o.id === "arrival"), "unpriced floor still has non-price sorts");

const withPriceOpts = buildSpaSortOptions(priced);
assert.ok(withPriceOpts.some((o) => o.id === "price-asc"), "priced floor must offer price-asc");
assert.ok(withPriceOpts.some((o) => o.id === "price-desc"), "priced floor must offer price-desc");

assert.deepEqual(buildSpaSortOptions([]), [], "empty list yields no sort options");

const browser = readFileSync("src/components/PreOwnedBrowser.tsx", "utf8");
assert.match(browser, /buildSpaSortOptions/, "PreOwnedBrowser must use buildSpaSortOptions");
assert.match(browser, /sortOptions\.length\s*>\s*0/, "PreOwnedBrowser must hide Sort when buildSpaSortOptions returns nothing");

const applySanity = readFileSync("scripts/apply-sl-107-sanity.ts", "utf8");
assert.ok(!/createOrReplace\s*:/.test(applySanity), "apply-sl-107-sanity must not createOrReplace the whole document");
assert.match(applySanity, /patch:\s*\{\s*id:\s*(DOC_ID|["']page-pre-owned["'])/, "apply-sl-107-sanity must patch page-pre-owned by id");
assert.match(applySanity, /["']hero\.lead["']/, "apply-sl-107-sanity must target hero.lead");
assert.match(applySanity, /["']points\.lead["']/, "apply-sl-107-sanity must target points.lead");