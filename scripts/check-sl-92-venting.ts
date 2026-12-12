// SL-92: Three.js explorer removed from /venting — poster + scroll assembly + showcase remain.
// Run: node --experimental-strip-types scripts/check-sl-92-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

const REMOVED_PATHS = [
  "src/components/VentingExplorerSection.tsx",
  "src/components/VentingChimneyExplorer.tsx",
  "src/components/VentingExplorerUi.tsx",
  "src/lib/venting-chimney-3d.ts",
  "src/lib/webgl-probe.ts",
  "scripts/check-sl-79-venting.ts",
  "scripts/check-sl-80-venting.ts",
];

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

function assertExplorerAbsentFromRepo(): void {
  for (const rel of REMOVED_PATHS) {
    assert.ok(!existsSync(join(root, rel)), `SL-92 retired path must not exist: ${rel}`);
  }

  const pkg = JSON.parse(readSrc("package.json")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  assert.equal(pkg.dependencies?.three, undefined, "three.js dependency removed with explorer");
  assert.equal(pkg.devDependencies?.["@types/three"], undefined, "@types/three removed with explorer");

  const page = readSrc("src/app/venting/page.tsx");
  assert.doesNotMatch(page, /VentingExplorerSection/, "page must not import explorer section");
  assert.doesNotMatch(page, /VentingChimneyExplorer/, "page must not reference chimney explorer");
  assert.doesNotMatch(page, /dynamic\s*\(/, "page must not lazy-load a client explorer chunk");
  assert.doesNotMatch(page, /from\s+["']three/, "page must not import three");

  const assemblySrc = readSrc("src/components/VentingScrollAssembly.tsx");
  assert.doesNotMatch(assemblySrc, /Open the 3D explorer/i, "scroll assembly must not advertise removed 3D explorer");
  assert.doesNotMatch(assemblySrc, /spin and explode/i, "scroll assembly must not describe removed 3D interactions");

  const ventingTree = [
    "src/app/venting/page.tsx",
    "src/components/VentingExplodedFlyoutSection.tsx",
    "src/components/VentingExplodedPoster.tsx",
    "src/components/VentingScrollAssembly.tsx",
    "src/components/VentingInstalledShowcase.tsx",
  ]
    .map(readSrc)
    .join("\n");
  assert.doesNotMatch(ventingTree, /vent-explorer-canvas/, "no explorer canvas markup classes");
  assert.doesNotMatch(ventingTree, /vent-explode-range/, "no explode slider id");
  assert.doesNotMatch(ventingTree, /vent-explorer-card/, "no explorer teaching card");
  assert.doesNotMatch(ventingTree, /vent-explorer-part-btn/, "no explorer part button grid");
  assert.doesNotMatch(ventingTree, /<canvas/, "no canvas elements on kept venting UI");
}

function assertKeptSectionsPresent(): void {
  const page = readSrc("src/app/venting/page.tsx");
  assert.match(page, /VentingScrollAssembly/, "scroll assembly on /venting");
  assert.match(page, /VentingInstalledShowcase/, "photoreal showcase on /venting");
  assert.match(page, /VentingExplodedFlyoutSection/, "standalone flyout section on /venting");
  assert.match(
    page,
    /VentingScrollAssembly[\s\S]*VentingInstalledShowcase[\s\S]*VentingExplodedFlyoutSection/,
    "scroll → showcase → flyout order preserved",
  );

  const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
  assert.match(flyout, /VentingExplodedPoster/, "flyout section renders poster component");
  assert.match(flyout, /id="explorer"/, "#explorer anchor kept for scroll-assembly jump link");
  assert.match(flyout, /scrollMarginTop: "var\(--nav-h\)"/, "flyout section clears sticky nav");

  const poster = readSrc("src/components/VentingExplodedPoster.tsx");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ID/, "poster Cloudinary id export");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster spec alt text");
}

assertExplorerAbsentFromRepo();
assertKeptSectionsPresent();

const pageWithExplorer = readSrc("src/app/venting/page.tsx").replace(
  "VentingExplodedFlyoutSection",
  "VentingExplorerSection",
);
assertMutationFails(
  () => assert.doesNotMatch(pageWithExplorer, /VentingExplorerSection/, "no explorer section on page"),
  "MUTATION reintroduce VentingExplorerSection on page",
);

const pageWithoutFlyout = readSrc("src/app/venting/page.tsx").replace(
  /<VentingExplodedFlyoutSection\s*\/>\n/,
  "",
);
assertMutationFails(
  () => assert.match(pageWithoutFlyout, /<VentingExplodedFlyoutSection\s*\/>/, "flyout component rendered on page"),
  "MUTATION remove flyout section from page",
);

const flyoutWithoutPoster = readSrc("src/components/VentingExplodedFlyoutSection.tsx").replace(
  "<VentingExplodedPoster ",
  "<div ",
);
assertMutationFails(
  () => assert.match(flyoutWithoutPoster, /<VentingExplodedPoster\s/, "poster element in flyout section"),
  "MUTATION drop VentingExplodedPoster from flyout section",
);

const stale3dCopy = readSrc("src/components/VentingScrollAssembly.tsx").replace(
  "See the labeled exploded diagram",
  "Open the 3D explorer",
);
assertMutationFails(
  () => {
    assert.doesNotMatch(stale3dCopy, /Open the 3D explorer/i, "no 3D explorer promo");
  },
  "MUTATION restore 3D explorer scroll-assembly link text",
);

console.log("check-sl-92-venting: ok");