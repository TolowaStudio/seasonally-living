// SL-92: Three.js explorer removed from /venting — poster + scroll assembly + showcase remain.
// SL-97 replaced the layered explorer with the static poster at #explorer. This check must not require it back.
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

/** Core sections outside the poster. A WebGL canvas here would be the retired Three.js model. */
const CORE_VENTING = [
  "src/app/venting/page.tsx",
  "src/components/VentingScrollAssembly.tsx",
  "src/components/VentingInstalledShowcase.tsx",
];

/**
 * A mutation guard must fail when the assertion does not notice the mutation.
 * assert.fail throws AssertionError, so it has to sit outside the catch —
 * otherwise a guard that never fires is reported as a pass.
 */
function assertMutationFails(fn: () => void, label: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  if (!(caught instanceof assert.AssertionError)) {
    const detail = caught === undefined ? "assertion still passed" : `threw ${String(caught)}`;
    assert.fail(`mutation was not caught (${detail}): ${label}`);
  }
}

function assertHarnessRejectsSilentMutation(): void {
  let rejected = false;
  try {
    assertMutationFails(() => {
      assert.ok(true);
    }, "HARNESS noop mutation");
  } catch (err) {
    rejected = err instanceof assert.AssertionError;
  }
  assert.ok(rejected, "assertMutationFails must reject a mutation the assertion does not catch");
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

function assertPageHasNoThreeJs(page: string): void {
  const code = stripComments(page);
  assert.doesNotMatch(code, /VentingExplorerSection/, "page must not import explorer section");
  assert.doesNotMatch(code, /VentingChimneyExplorer/, "page must not reference chimney explorer");
  assert.doesNotMatch(code, /dynamic\s*\(/, "page must not lazy-load a client explorer chunk");
  assert.doesNotMatch(code, /from\s+["']three/, "page must not import three");
}

function assertAssemblyCopy(assemblySrc: string): void {
  const code = stripComments(assemblySrc);
  assert.doesNotMatch(code, /Open the 3D explorer/i, "scroll assembly must not advertise removed 3D explorer");
  assert.doesNotMatch(code, /spin and explode/i, "scroll assembly must not describe removed 3D interactions");
}

function assertNoWebGlOnCore(sources: string[]): void {
  const code = sources.map(stripComments).join("\n");
  assert.doesNotMatch(code, /vent-explorer-part-btn/, "no legacy part-button grid outside the poster");
  assert.doesNotMatch(code, /from\s+["']three/, "no three imports on core venting sections");
  assert.doesNotMatch(code, /<canvas\b/, "no WebGL canvas on core venting sections");
}

function assertFlyoutContract(flyout: string): void {
  const code = stripComments(flyout);
  assert.match(flyout, /<VentingExplodedPoster\s/, "poster element in flyout section");
  assert.doesNotMatch(code, /VentingLayeredExplorer/, "SL-97 removed layered DOM explorer");
  assert.doesNotMatch(code, /dynamic\s*\(/, "flyout must not lazy-load removed layered bundle");
  assert.match(flyout, /id="explorer"/, "#explorer anchor kept for scroll-assembly jump link");
  assert.match(flyout, /scrollMarginTop: "var\(--nav-h\)"/, "flyout section clears sticky nav");
}

/** The Three.js no-WebGL rule. The live poster uses --standalone, not this selector. */
function assertNoRetiredWebGlFallbackCss(css: string): void {
  const code = stripComments(css);
  assert.doesNotMatch(code, /\.vent-explorer-poster--fallback\b/, "no dead WebGL-fallback poster rule");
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

  assertPageHasNoThreeJs(readSrc("src/app/venting/page.tsx"));
  assertAssemblyCopy(readSrc("src/components/VentingScrollAssembly.tsx"));
  assertNoWebGlOnCore(CORE_VENTING.map(readSrc));
  assertNoRetiredWebGlFallbackCss(readSrc("src/app/globals.css"));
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
  assert.match(page, /<VentingExplodedFlyoutSection\s*\/>/, "flyout component rendered on page");

  assertFlyoutContract(readSrc("src/components/VentingExplodedFlyoutSection.tsx"));

  const poster = readSrc("src/components/VentingExplodedPoster.tsx");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ID/, "poster Cloudinary id export");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster spec alt text");
}

assertHarnessRejectsSilentMutation();
assertExplorerAbsentFromRepo();
assertKeptSectionsPresent();

const pageWithExplorer = readSrc("src/app/venting/page.tsx").replace(
  "VentingExplodedFlyoutSection",
  "VentingExplorerSection",
);
assertMutationFails(
  () => assertPageHasNoThreeJs(pageWithExplorer),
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
  () => assertFlyoutContract(flyoutWithoutPoster),
  "MUTATION drop VentingExplodedPoster from flyout section",
);

const flyoutWithLayer = `${readSrc("src/components/VentingExplodedFlyoutSection.tsx")}\nconst retired = VentingLayeredExplorer;\n`;
assertMutationFails(
  () => assertFlyoutContract(flyoutWithLayer),
  "MUTATION reintroduce VentingLayeredExplorer on the flyout",
);

const stale3dCopy = readSrc("src/components/VentingScrollAssembly.tsx").replace(
  "See the labeled exploded diagram",
  "Open the 3D explorer",
);
assertMutationFails(
  () => assertAssemblyCopy(stale3dCopy),
  "MUTATION restore 3D explorer scroll-assembly link text",
);

const coreSources = CORE_VENTING.map(readSrc);
const showcaseWithCanvas = coreSources.slice();
showcaseWithCanvas[2] = `${showcaseWithCanvas[2]}\n<canvas aria-hidden="true" />\n`;
assertMutationFails(
  () => assertNoWebGlOnCore(showcaseWithCanvas),
  "MUTATION reintroduce WebGL canvas on the showcase",
);

const showcaseComment = `${coreSources[2]}\n// TODO: do not restore <canvas or vent-explorer-part-btn\n`;
assertNoWebGlOnCore([coreSources[0], coreSources[1], showcaseComment]);

const cssWithFallback = `${readSrc("src/app/globals.css")}\n.vent-explorer-poster--fallback { display: block; }\n`;
assertMutationFails(
  () => assertNoRetiredWebGlFallbackCss(cssWithFallback),
  "MUTATION restore dead WebGL-fallback poster rule",
);

const cssComment = `${readSrc("src/app/globals.css")}\n/* retired .vent-explorer-poster--fallback */\n`;
assertNoRetiredWebGlFallbackCss(cssComment);

console.log("check-sl-92-venting: ok");
