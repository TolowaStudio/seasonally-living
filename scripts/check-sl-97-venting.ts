// SL-97: interactive layered explorer removed — static poster carries #explorer.
// Run: node --experimental-strip-types scripts/check-sl-97-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_FLYOUTS_ID = "seasonally-living/venting/exploded-flyouts";

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

const LAYERED_REMOVED = [
  "src/components/VentingLayeredExplorer.tsx",
  "src/components/VentingExplorerTeachingCard.tsx",
  "src/lib/sl-93-layered-explorer.ts",
  "src/lib/sl-93-layered-part-travel.ts",
  "src/lib/sl-94-layered-explorer-fit.ts",
  "src/lib/sl-94-layered-hit.ts",
  "src/data/layered-explorer-geometry.json",
  "src/data/layered-explorer-hit-alpha.json",
];

const LAYERED_MARKERS = [
  "vent-layered-explorer",
  "vent-layered-stage",
  "vent-explode-range",
  "vent-layered-labels-on",
  "VentingLayeredExplorer",
  "VentingExplorerTeachingCard",
  "vent-explorer-teaching-card",
  "vent-explorer-canvas--loading",
];

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

function servedVentingMarkup(): string {
  const paths = [
    "src/app/venting/page.tsx",
    "src/components/VentingExplodedFlyoutSection.tsx",
    "src/components/VentingExplodedPoster.tsx",
    "src/components/VentingInstalledShowcase.tsx",
    "src/components/VentingScrollAssembly.tsx",
    "src/components/venting/VentingSupplementalParts.tsx",
    "src/lib/sl-90-venting-renders.ts",
  ];
  return paths.map(readSrc).join("\n");
}

for (const rel of LAYERED_REMOVED) {
  assert.ok(!existsSync(join(root, rel)), `SL-97 removes layered artifact: ${rel}`);
}

assert.ok(existsSync(join(root, "src/content/venting-parts.ts")), "venting-parts.ts single source kept");

const page = readSrc("src/app/venting/page.tsx");
const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
const served = servedVentingMarkup();

assert.match(page, /VentingScrollAssembly/, "scroll assembly on /venting");
assert.match(page, /VentingInstalledShowcase/, "photoreal showcase on /venting");
assert.match(page, /VentingExplodedFlyoutSection/, "explorer section on /venting");
assert.match(
  page,
  /VentingScrollAssembly[\s\S]*VentingInstalledShowcase[\s\S]*VentingExplodedFlyoutSection/,
  "assembly → showcase → poster section order",
);

assert.match(flyout, /id="explorer"/, "#explorer anchor on poster section");
assert.match(flyout, /VentingExplodedPoster/, "poster is the section visual");
assert.doesNotMatch(flyout, /dynamic\s*\(/, "no layered client chunk on flyout section");
assert.doesNotMatch(flyout, /"use client"/, "flyout section is server-rendered shell around poster");

assert.match(served, /VENTING_EXPLODED_FLYOUTS_ID/, "poster uses approved flyouts Cloudinary id");
assert.match(served, new RegExp(EXPECTED_FLYOUTS_ID.replace(/\//g, "\\/")), "served tree references flyouts public id");
assert.match(served, /VENTING_PHOTOREAL_INSTALLED_ID/, "showcase photoreal id in served tree");
assert.match(served, /venting-installed-photo|venting-installed-figure/, "showcase markup in served tree");
assert.match(served, /vent-assembly/, "scroll assembly markup in served tree");

for (const marker of LAYERED_MARKERS) {
  assert.doesNotMatch(served, new RegExp(marker), `served /venting must not include layered marker: ${marker}`);
}

assert.doesNotMatch(readSrc("src/app/globals.css"), /\.vent-layered-/, "globals.css must not retain layered explorer styles");

assertMutationFails(() => {
  const withSlider = served.replace("id=\"explorer\"", 'id="explorer"\n<input id="vent-explode-range" />');
  assert.doesNotMatch(withSlider, /vent-explode-range/, "explode slider");
}, "MUTATION reintroduce explode slider in served venting markup");

assertMutationFails(() => {
  const noPoster = flyout.replace("<VentingExplodedPoster", "<div");
  assert.match(noPoster, /VentingExplodedPoster/, "poster component");
}, "MUTATION remove poster from flyout section");

console.log("check-sl-97-venting: ok");