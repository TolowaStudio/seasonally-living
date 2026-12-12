// SL-93: layered photoreal venting explorer at #explorer (DOM/SVG, no WebGL).
// Run: node --experimental-strip-types scripts/check-sl-93-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENTING_PARTS_BY_ORDER, VENTING_PART_OFFICIAL_NAMES } from "../src/content/venting-parts.ts";
import {
  LAYERED_EXPLORER_PARTS,
  partCentroidAtExplode,
  type LayeredExplorerPartGeom,
} from "../src/lib/sl-93-layered-part-travel.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function assertMutationFails(fn: () => void, label: string): void {
  assert.throws(fn, assert.AssertionError, `mutation should fail: ${label}`);
}

function extractLayeredExplorerBlock(src: string): string {
  const start = src.indexOf("export default function VentingLayeredExplorer");
  assert.ok(start >= 0, "VentingLayeredExplorer component export");
  return src.slice(start);
}

function assertSliderAdjacency(layered: string): void {
  const canvasEnd = layered.indexOf("vent-explorer-canvas");
  assert.ok(canvasEnd >= 0, "vent-explorer-canvas present");
  const afterCanvas = layered.slice(canvasEnd);
  const sliderIdx = afterCanvas.indexOf('htmlFor="vent-explode-range"');
  assert.ok(sliderIdx >= 0, "explode slider label after canvas region");
  const between = afterCanvas.slice(0, sliderIdx);
  assert.doesNotMatch(
    between,
    /<h[1-6]|<p className|<article/,
    "no headings or teaching content between visual canvas and explode slider",
  );
}

function assertLabelDerivation(layered: string): void {
  assert.match(layered, /officialNameForLayeredPart/, "labels resolve names via venting-parts helper");
  assert.doesNotMatch(layered, /VENTING_PART_OFFICIAL_NAMES\.map/, "do not hardcode name list in component");
  for (const name of VENTING_PART_OFFICIAL_NAMES) {
    assert.ok(!layered.includes(`"${name}"`), `layered explorer must not hardcode official name: ${name}`);
  }
  assert.match(layered, /LAYERED_EXPLORER_PARTS\.map/, "geometry parts drive layers");
}

function assertLayeredCloudinary(layered: string): void {
  const geometrySrc = readFileSync(join(root, "src/data/layered-explorer-geometry.json"), "utf8");
  assert.match(geometrySrc, /seasonally-living\/venting\/layered\//, "layered public id prefix in geometry");
  assert.match(geometrySrc, /layered\/base-plate/, "base plate cloudinary id in geometry");
  assert.doesNotMatch(layered, /res\.cloudinary\.com/, "layered component must use public id constants, not raw URLs");
  assert.doesNotMatch(layered, /\.png/, "no local png paths in layered explorer");
}

function assertTeachingCard(layered: string, cardSrc: string): void {
  assert.match(layered, /VentingExplorerTeachingCard/, "explorer opens teaching card component");
  assert.match(layered, /show this part's card/, "part hit targets describe card action");
  assert.match(cardSrc, /scrollMarginTop: "var\(--nav-h\)"/, "teaching card respects sticky nav offset");
  assert.match(cardSrc, /part\.job/, "teaching card uses job from venting-parts");
  assert.match(cardSrc, /part\.failureMode/, "teaching card uses failureMode");
  assert.match(cardSrc, /part\.teachingLine/, "teaching card uses teachingLine");
}

function assertFullCanvasStage(css: string): void {
  assert.match(css, /\.vent-layered-stage[\s\S]*aspect-ratio:\s*1920\s*\/\s*1280/, "stage locked to canvas 3:2");
  assert.match(css, /\.vent-layered-stage-fit/, "fit transform wrapper on stage content");
  assert.match(css, /\.vent-layered-explorer-canvas[\s\S]*max-width/, "stage width constrained, not height-cropped");
  assert.doesNotMatch(
    css,
    /\.vent-layered-base-img[\s\S]*object-fit:\s*cover/,
    "base plate must not cover-crop the canvas",
  );
  assert.doesNotMatch(
    css,
    /\.vent-layered-installed-img[\s\S]*object-fit:\s*cover/,
    "installed render must not cover-crop the canvas",
  );
}

function assertReducedMotion(layered: string, css: string): void {
  assert.match(layered, /prefers-reduced-motion/, "client listens for reduced motion");
  assert.match(layered, /behavior: motionOk \? "smooth" : "auto"/, "scroll honors reduced motion");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.vent-layered-part/, "css disables layered transitions");
}

function assertNoJsFallback(flyout: string, css: string): void {
  assert.match(flyout, /vent-explorer-poster--noscript-fallback/, "fallback wrapper class");
  assert.match(flyout, /vent-explorer-canvas--loading/, "dynamic loading shell class in flyout section");
  assert.match(flyout, /ssr:\s*false/, "layered explorer client-only for poster fallback");
  assert.match(
    css,
    /html:not\(\.js\)\s+\.vent-layered-explorer\s*,\s*\nhtml:not\(\.js\)\s+\.vent-explorer-canvas--loading\s*\{[^}]*display:\s*none/,
    "no-js CSS hides layered explorer and dynamic loading shell (poster-only fallback)",
  );
}

function assertGeometryMatchesParts(): void {
  const geometry = JSON.parse(
    readFileSync(join(root, "src/data/layered-explorer-geometry.json"), "utf8"),
  ) as { parts: { id: string }[] };
  const ids = new Set(VENTING_PARTS_BY_ORDER.map((p) => p.id));
  assert.equal(geometry.parts.length, 12, "twelve layered parts");
  for (const g of geometry.parts) {
    assert.ok(ids.has(g.id as (typeof VENTING_PARTS_BY_ORDER)[number]["id"]), `geometry part ${g.id} in venting-parts`);
  }
}

function assertPartTravelEndpoints(libSrc: string): void {
  assert.match(libSrc, /const travel = explode - 1/, "partAtExplode uses explode-1 travel factor");
  const eps = 0.05;
  for (const g of LAYERED_EXPLORER_PARTS) {
    const at0 = partCentroidAtExplode(g, 0);
    const at1 = partCentroidAtExplode(g, 1);
    assert.ok(
      Math.abs(at0.x - g.assembledCentroid[0]) < eps && Math.abs(at0.y - g.assembledCentroid[1]) < eps,
      `centroid@explode=0 matches assembledCentroid for ${g.id}`,
    );
    assert.ok(
      Math.abs(at1.x - g.homeCentroid[0]) < eps && Math.abs(at1.y - g.homeCentroid[1]) < eps,
      `centroid@explode=1 matches homeCentroid for ${g.id}`,
    );
  }
}

function wrongCentroidAtExplode(geom: LayeredExplorerPartGeom, explode: number): { x: number; y: number } {
  const pos = {
    x: geom.cropOffset[0] + geom.explodeVector[0] * explode,
    y: geom.cropOffset[1] + geom.explodeVector[1] * explode,
  };
  return {
    x: pos.x + (geom.homeCentroid[0] - geom.cropOffset[0]),
    y: pos.y + (geom.homeCentroid[1] - geom.cropOffset[1]),
  };
}

function runContract(): void {
  assert.ok(existsSync(join(root, "src/data/layered-explorer-geometry.json")), "geometry json committed");
  const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
  const layered = readSrc("src/components/VentingLayeredExplorer.tsx");
  const lib = readSrc("src/lib/sl-93-layered-explorer.ts");
  const card = readSrc("src/components/VentingExplorerTeachingCard.tsx");
  const css = readSrc("src/app/globals.css");
  const page = readSrc("src/app/venting/page.tsx");

  assert.match(flyout, /id="explorer"/, "#explorer anchor on section");
  assert.match(page, /VentingExplodedFlyoutSection/, "flyout/explorer section on page");
  assert.match(layered, /vent-explorer-canvas/, "layered visual canvas class");
  assert.match(layered, /id="vent-explode-range"/, "explode range input id");
  assert.match(layered, /layeredCompositionBoundsAtExplode/, "SL-94 fit-to-frame bounds");
  assert.match(layered, /layeredHitPartAtCanvasPoint/, "SL-94 canvas hit mapping");
  assert.match(layered, /vent-layered-labels-toggle/, "labels toggle region");
  assert.match(layered, /vent-layered-labels-on/, "labels checkbox id");
  assert.doesNotMatch(
    [page, flyout, layered, lib].join("\n"),
    /from\s+["']three/,
    "no three.js on layered explorer path",
  );
  assert.doesNotMatch(layered, /<canvas/, "no canvas element — DOM/SVG only");

  assertSliderAdjacency(extractLayeredExplorerBlock(layered));
  assertLabelDerivation(layered);
  assertLayeredCloudinary(layered);
  assertTeachingCard(layered, card);
  assertFullCanvasStage(css);
  assertReducedMotion(layered, css);
  assertNoJsFallback(flyout, css);
  assertGeometryMatchesParts();
  assertPartTravelEndpoints(readSrc("src/lib/sl-93-layered-part-travel.ts"));
}

runContract();

const layered = readSrc("src/components/VentingLayeredExplorer.tsx");
const separatedSlider = layered.replace(
  '</div>\n\n      <label className="vent-explorer-explode"',
  '</div>\n      <p className="body-muted">extra</p>\n      <label className="vent-explorer-explode"',
);
assertMutationFails(
  () => assertSliderAdjacency(extractLayeredExplorerBlock(separatedSlider)),
  "MUTATION insert content between visual and slider",
);

const hardcodedName = layered.replace(
  "officialNameForLayeredPart(partId)",
  '"Appliance Adapter"',
);
assertMutationFails(() => assertLabelDerivation(hardcodedName), "MUTATION hardcode official part name");

const g0 = LAYERED_EXPLORER_PARTS[0]!;
assertMutationFails(() => {
  const c0 = wrongCentroidAtExplode(g0, 0);
  assert.ok(
    Math.abs(c0.x - g0.assembledCentroid[0]) < 0.05,
    "old explode*t formula must not satisfy assembled@0",
  );
}, "MUTATION partAtExplode without explode-1 travel");

const css = readSrc("src/app/globals.css");
const cssWithoutLoadingHide = css.replace(
  /html:not\(\.js\) \.vent-layered-explorer,\s*\nhtml:not\(\.js\) \.vent-explorer-canvas--loading/,
  "html:not(.js) .vent-layered-explorer",
);
assert.notEqual(cssWithoutLoadingHide, css, "mutation must change CSS (no silent no-op)");
assertMutationFails(
  () => assertNoJsFallback(readSrc("src/components/VentingExplodedFlyoutSection.tsx"), cssWithoutLoadingHide),
  "MUTATION remove no-js hide for dynamic loading shell",
);

console.log("check-sl-93-venting: ok");