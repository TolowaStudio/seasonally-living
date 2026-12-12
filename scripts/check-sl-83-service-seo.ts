// SL-83: /service title and description speak to service and repair, not venting, even over a stale Studio overlay.
// Run: node --experimental-strip-types scripts/check-sl-83-service-seo.ts
import assert from "node:assert/strict";
import { SERVICE } from "../src/content/pages.ts";
import { applySl83ToServicePage } from "../src/lib/sl-83-service-seo.ts";

assert.doesNotMatch(SERVICE.seo.title, /venting/i, "/service title must not be a venting title (that is /venting)");
assert.match(SERVICE.seo.title, /service/i, "/service title must say service");
assert.match(SERVICE.seo.description, /repair/i, "/service description must cover repair intent");
assert.match(SERVICE.seo.description, /hot tub/i, "/service description must cover hot tub service");
assert.match(SERVICE.seo.description, /Wenatchee/, "/service description must name Wenatchee");
assert.ok(SERVICE.seo.description.length <= 170, `description too long (${SERVICE.seo.description.length})`);

const stale = { ...SERVICE, seo: { title: "Stove & Fireplace Venting", description: "old" } };
assert.deepEqual(applySl83ToServicePage(stale, SERVICE).seo, SERVICE.seo, "retired Studio title must fall back to the code default");

const edited = { ...SERVICE, seo: { title: "Studio's own title", description: "Studio's own description" } };
assert.deepEqual(applySl83ToServicePage(edited, SERVICE).seo, edited.seo, "a new Studio title must be kept");

console.log("check-sl-83-service-seo: ok");
