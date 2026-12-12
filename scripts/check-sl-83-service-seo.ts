// SL-83: /service title and description speak to service and repair, not venting, even over a stale Studio overlay.
// Run: node --experimental-strip-types scripts/check-sl-83-service-seo.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SERVICE } from "../src/content/pages.ts";
import { applySl83ToServicePage } from "../src/lib/sl-83-service-seo.ts";

assert.doesNotMatch(SERVICE.seo.title, /venting/i, "/service title must not be a venting title (that is /venting)");
assert.match(SERVICE.seo.title, /service/i, "/service title must say service");
for (const word of [/fireplace/i, /stove/i, /hot tub/i]) {
  assert.match(SERVICE.seo.title, word, `/service title must cover ${word.source}`);
  assert.match(SERVICE.seo.description, word, `/service description must cover ${word.source}`);
}
assert.match(SERVICE.seo.description, /hot tub[^.]*repairs/i, "/service description must cover repair intent");
assert.match(SERVICE.seo.description, /hot tub/i, "/service description must cover hot tub service");
assert.match(SERVICE.seo.description, /Wenatchee/, "/service description must name Wenatchee");
assert.ok(SERVICE.seo.description.length <= 170, `description too long (${SERVICE.seo.description.length})`);

const stale = { ...SERVICE, seo: { title: "Stove & Fireplace Venting", description: "old" } };
assert.deepEqual(applySl83ToServicePage(stale, SERVICE).seo, SERVICE.seo, "retired Studio title must fall back to the code default");

for (const t of ["Stove & Fireplace Venting.", "stove & fireplace venting", "  Stove &amp; Fireplace Venting ", "Stove and Fireplace Venting"]) {
  assert.deepEqual(applySl83ToServicePage({ ...SERVICE, seo: { title: t, description: "old" } }, SERVICE).seo, SERVICE.seo, `retired variant "${t}" must fall back`);
}
const noSeo = { ...SERVICE, seo: {} } as unknown as typeof SERVICE;
assert.deepEqual(applySl83ToServicePage(noSeo, SERVICE).seo, SERVICE.seo, "empty seo must fall back to the code default");
assert.doesNotMatch(SERVICE.seo.description, /installs and repairs/i, "hearth repair is not a listed service; only hot tub repairs are");

const edited = { ...SERVICE, seo: { title: "Studio's own title", description: "Studio's own description" } };
assert.deepEqual(applySl83ToServicePage(edited, SERVICE).seo, edited.seo, "a new Studio title must be kept");

// Wiring: getPage("/service") must run the SL-83 fallback.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sanitySrc = readFileSync(join(root, "src/lib/sanity.ts"), "utf8");
assert.match(sanitySrc, /pageId === "\/service"\)\s*\{\s*merged = applySl83ToServicePage\(/, "getPage must apply applySl83ToServicePage for /service");

console.log("check-sl-83-service-seo: ok");
