// SL-94 layered fit/hit checks retired by SL-97 — guard against reintroduction.
// Run: node --experimental-strip-types scripts/check-sl-94-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

const RETIRED_SL94_PATHS = [
  "src/lib/sl-94-layered-explorer-fit.ts",
  "src/lib/sl-94-layered-hit.ts",
];

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

for (const rel of RETIRED_SL94_PATHS) {
  assert.ok(!existsSync(join(root, rel)), `SL-94 layered lib must not exist after SL-97: ${rel}`);
}

const allSrc = readSrc("src/app/venting/page.tsx") + readSrc("src/components/VentingExplodedFlyoutSection.tsx");
assert.doesNotMatch(allSrc, /layeredCompositionBoundsAtExplode/, "no SL-94 fit helper on venting route");
assert.doesNotMatch(allSrc, /layeredHitPartAtCanvasPoint/, "no SL-94 hit helper on venting route");
assert.doesNotMatch(readSrc("src/lib/cloudinary-loader.ts"), /layeredPartLoaderTransform/, "loader must not apply layered outline transforms");

const css = readSrc("src/app/globals.css");
assert.doesNotMatch(css, /\.vent-explorer-slider\b/, "css must not style explode slider");
assert.doesNotMatch(css, /\.vent-layered-stage\b/, "css must not style layered stage");

assertMutationFails(() => {
  const cssWithSlider = `${css}\n.vent-explorer-slider { width: 100%; }\n`;
  assert.doesNotMatch(cssWithSlider, /\.vent-explorer-slider\b/, "slider style");
}, "MUTATION restore explode slider CSS");

console.log("check-sl-94-venting: ok (layered fit/hit retired, SL-97)");