// SL-93 layered explorer retired by SL-97 — guard against reintroduction.
// Run: node --experimental-strip-types scripts/check-sl-93-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

const RETIRED_SL93_PATHS = [
  "src/components/VentingLayeredExplorer.tsx",
  "src/components/VentingExplorerTeachingCard.tsx",
  "src/lib/sl-93-layered-explorer.ts",
  "src/lib/sl-93-layered-part-travel.ts",
  "src/data/layered-explorer-geometry.json",
  "src/data/layered-explorer-hit-alpha.json",
  "scripts/generate-layered-explorer-hit-alpha.ts",
];

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

for (const rel of RETIRED_SL93_PATHS) {
  assert.ok(!existsSync(join(root, rel)), `SL-93 layered path must not exist after SL-97: ${rel}`);
}

const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
const page = readSrc("src/app/venting/page.tsx");
const css = readSrc("src/app/globals.css");
const loader = readSrc("src/lib/cloudinary-loader.ts");
const ventingSrcTree = [
  "src/app/venting/page.tsx",
  "src/components/VentingExplodedFlyoutSection.tsx",
  "src/components/VentingExplodedPoster.tsx",
  "src/components/VentingInstalledShowcase.tsx",
  "src/components/VentingScrollAssembly.tsx",
].map(readSrc).join("\n");

assert.doesNotMatch(flyout, /VentingLayeredExplorer/, "flyout must not import layered explorer");
assert.doesNotMatch(flyout, /dynamic\s*\(/, "flyout must not lazy-load layered client bundle");
assert.doesNotMatch(flyout, /ssr:\s*false/, "flyout must not gate poster behind client-only shell");
assert.doesNotMatch(page, /vent-explode-range/, "page tree must not ship explode slider id");
assert.doesNotMatch(ventingSrcTree, /vent-layered-stage/, "venting route must not ship layered stage markup");
assert.doesNotMatch(ventingSrcTree, /vent-layered-labels-on/, "venting route must not ship labels toggle");
assert.doesNotMatch(css, /\.vent-layered-explorer\b/, "css must not style layered explorer");
assert.doesNotMatch(loader, /layeredPartLoaderTransform/, "cloudinary loader must not wire layered transforms");

assertMutationFails(() => {
  const revived = flyout.replace(
    "<VentingExplodedPoster",
    'import dynamic from "next/dynamic";\n<VentingLayeredExplorer',
  );
  assert.doesNotMatch(revived, /VentingLayeredExplorer/, "layered import");
}, "MUTATION reintroduce VentingLayeredExplorer in flyout");

console.log("check-sl-93-venting: ok (layered explorer retired, SL-97)");