// SL-65: Dec 8 review copy — Kuma Idaho lead, spa electrical clarity, venting counter brands & safety-first tagline.
// Run: node --experimental-strip-types scripts/check-sl-65-copy.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS } from "../src/content/brands.ts";
import { FOUNDED } from "../src/content/settings.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesText = readFileSync(join(root, "src/content/pages.ts"), "utf8");
const landingText = readFileSync(join(root, "src/content/landing.ts"), "utf8");

const kuma = BRANDS.find((b) => b.slug === "kuma")!;
assert.match(kuma.summary, /^Made in Idaho/i, "Kuma hero lead must open with Made in Idaho");
assert.match(kuma.summary, /Pacific Northwest|Idaho/i, "Kuma summary must highlight Idaho / Pacific Northwest craftsmanship");
assert.ok(
  kuma.sections.flatMap((s) => s.models).some((m) => m.inShowroom),
  "Kuma must mark at least one showroom model inShowroom",
);
assert.ok(
  kuma.sections[0].models.some((m) => m.inShowroom),
  "Kuma inserts on the floor should be marked inShowroom",
);

const noNewWiring = /do not run new electrical|don't run new electrical|we do not run new electrical wiring/i;
function spaElectricalOk(text: string): boolean {
  return /hook-up|hookup|disconnect/i.test(text) && /add-on/i.test(text) && /already in place|right circuit/i.test(text);
}

function slicePage(pageId: string): string {
  const start = pagesText.indexOf(`pageId: "${pageId}"`);
  assert.ok(start >= 0, `missing ${pageId} in pages.ts`);
  const next = pagesText.indexOf(`pageId: "`, start + 1);
  return next < 0 ? pagesText.slice(start) : pagesText.slice(start, next);
}

function sliceLanding(slug: string): string {
  const start = landingText.indexOf(`slug: "${slug}"`);
  assert.ok(start >= 0, `missing landing slug ${slug} in landing.ts`);
  const next = landingText.indexOf(`slug: "`, start + 1);
  return next < 0 ? landingText.slice(start) : landingText.slice(start, next);
}

const homeHotTubs = pagesText.match(/hotTubs:\s*\{[\s\S]*?\n  \},/)?.[0] ?? "";
assert.ok(homeHotTubs, "home hotTubs block missing in pages.ts");

const spaSurfaces: [string, string][] = [
  ["home hotTubs (pages.ts)", homeHotTubs],
  ["/hot-tubs (pages.ts)", slicePage("/hot-tubs")],
  ["/swim-spas (pages.ts)", slicePage("/swim-spas")],
  ["/pre-owned (pages.ts)", slicePage("/pre-owned")],
  ["lp/hot-tubs-wenatchee (landing.ts)", sliceLanding("hot-tubs-wenatchee")],
  ["lp/pre-owned-hot-tubs (landing.ts)", sliceLanding("pre-owned-hot-tubs")],
  ["lp/swim-spas (landing.ts)", sliceLanding("swim-spas")],
];

for (const [name, text] of spaSurfaces) {
  assert.ok(text.length > 0, `${name}: empty slice`);
  assert.ok(spaElectricalOk(text), `${name}: electrical hook-up must be add-on when circuit exists`);
  assert.match(text, noNewWiring, `${name}: must state Seasonally Living does not run new electrical wiring`);
}

const ventingBlob = [
  slicePage("/hearth-supplies"),
  pagesText.match(/export const SERVICE[\s\S]*?};\n\nexport const ABOUT/)?.[0] ?? "",
  pagesText.match(/venting:\s*\{[\s\S]*?\n  \},/)?.[0] ?? "",
  pagesText.match(/hearth:\s*\{[\s\S]*?\n  \},/)?.[0] ?? "",
].join("\n");
assert.match(ventingBlob, /region'?s Venting Counter/i, "hearth/service/home must position the Region's Venting Counter");
assert.match(ventingBlob, /come up and design with us/i, "venting counter invite: come up and design with us");
for (const brand of ["DuraVent", "Selkirk", "AmeriVent", "Excel"]) {
  assert.match(ventingBlob, new RegExp(brand), `venting copy must list carried brand ${brand}`);
}
assert.match(ventingBlob, /HeatFab/i, "venting copy must mention HeatFab");
assert.match(ventingBlob, /special order/i, "HeatFab must be noted as special order");

const aboutBlock = pagesText.match(/export const ABOUT[\s\S]*?};\n\nexport const VISIT/)?.[0] ?? "";
assert.match(aboutBlock, /title: "Comfort, Safety, and Leisure\."/, "Our Story values use the legacy tagline");
assert.match(aboutBlock, /Safety first/i, "Our Story must state safety as the top priority");
assert.match(ventingBlob, /Comfort,\s*Safety,\s*and\s*Leisure|safety first/i, "venting pages work in Comfort, Safety, and Leisure / safety first");

assert.equal(FOUNDED, 1978, "FOUNDED year is 1978");
assert.ok(!/\b1979\b/.test(pagesText.replace(/the old site said 1979/, "")), "pages.ts must not ship 1979 as founding year");

console.log("SL-65 copy checks passed");