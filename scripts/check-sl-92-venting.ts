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

/** Kept /venting UI. Markup checks run per file so a comment in one file cannot fail another. */
const KEPT_VENTING_UI = [
  "src/app/venting/page.tsx",
  "src/components/VentingExplodedFlyoutSection.tsx",
  "src/components/VentingExplodedPoster.tsx",
  "src/components/VentingScrollAssembly.tsx",
  "src/components/VentingInstalledShowcase.tsx",
  "src/components/venting/VentingSupplementalParts.tsx",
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

/** String literals that are the className value, including expressions like {cond ? "a" : "b"}. */
function classNameLiterals(code: string): string[] {
  const values: string[] = [];
  const attr = /className\s*=\s*/g;
  let match: RegExpExecArray | null;
  while ((match = attr.exec(code))) {
    let i = match.index + match[0].length;
    const quote = code[i];
    if (quote === '"' || quote === "'" || quote === "`") {
      const end = code.indexOf(quote, i + 1);
      if (end > i) values.push(code.slice(i + 1, end));
      continue;
    }
    if (quote !== "{") continue;
    let depth = 0;
    const start = i;
    for (; i < code.length; i++) {
      const ch = code[i];
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          i += 1;
          break;
        }
      }
    }
    const expr = code.slice(start, i);
    for (const literal of expr.matchAll(/["'`]([^"'`]*)["'`]/g)) {
      values.push(literal[1] ?? "");
    }
  }
  return values;
}

function isRetiredExplorerClass(token: string): boolean {
  return (
    token === "vent-explorer-card" ||
    token.startsWith("vent-explorer-card-") ||
    token === "vent-explorer-canvas" ||
    token.startsWith("vent-explorer-canvas-") ||
    token === "vent-explorer-part-btn" ||
    token.startsWith("vent-explorer-part-btn-")
  );
}

function assertNoExplorerMarkup(src: string, file: string): void {
  const code = stripComments(src);
  for (const literal of classNameLiterals(code)) {
    for (const token of literal.split(/\s+/)) {
      if (!token) continue;
      assert.ok(!isRetiredExplorerClass(token), `${file}: retired explorer class ${token}`);
    }
  }
  assert.doesNotMatch(code, /\bid\s*=\s*(?:\{)?["']vent-explode-range["']/, `${file}: no explode slider id`);
  assert.doesNotMatch(code, /<canvas\b/, `${file}: no canvas element`);
}

function assertNoRetiredExplorerCss(css: string): void {
  const code = stripComments(css);
  assert.doesNotMatch(code, /\.vent-explorer-poster--fallback\b/, "no dead WebGL-fallback poster rule");
  assert.doesNotMatch(code, /\.vent-explorer-card\b/, "no explorer teaching-card CSS");
  assert.doesNotMatch(code, /\.vent-explorer-canvas\b/, "no explorer canvas CSS");
  assert.doesNotMatch(code, /#vent-explode-range\b/, "no explode slider CSS");
  assert.doesNotMatch(code, /\.vent-explorer-part-btn\b/, "no explorer part-button CSS");
}

function assertPageHasNoExplorer(page: string): void {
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

function assertFlyoutOnPage(page: string): void {
  assert.match(page, /<VentingExplodedFlyoutSection\s*\/>/, "flyout component rendered on page");
}

function assertFlyoutRendersPoster(flyout: string): void {
  assert.match(flyout, /<VentingExplodedPoster\s/, "poster element in flyout section");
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

  assertPageHasNoExplorer(readSrc("src/app/venting/page.tsx"));
  assertAssemblyCopy(readSrc("src/components/VentingScrollAssembly.tsx"));

  for (const rel of KEPT_VENTING_UI) {
    assertNoExplorerMarkup(readSrc(rel), rel);
  }
  assertNoRetiredExplorerCss(readSrc("src/app/globals.css"));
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
  assertFlyoutOnPage(page);

  const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
  assertFlyoutRendersPoster(flyout);
  assert.match(flyout, /id="explorer"/, "#explorer anchor kept for scroll-assembly jump link");
  assert.match(flyout, /scrollMarginTop: "var\(--nav-h\)"/, "flyout section clears sticky nav");

  const poster = readSrc("src/components/VentingExplodedPoster.tsx");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ID/, "poster Cloudinary id export");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster spec alt text");
  assert.match(poster, /vent-explorer-poster/, "kept poster still uses its own frame classes");
}

assertHarnessRejectsSilentMutation();
assertExplorerAbsentFromRepo();
assertKeptSectionsPresent();

const pageWithExplorer = readSrc("src/app/venting/page.tsx").replace(
  "VentingExplodedFlyoutSection",
  "VentingExplorerSection",
);
assertMutationFails(
  () => assertPageHasNoExplorer(pageWithExplorer),
  "MUTATION reintroduce VentingExplorerSection on page",
);

const pageWithoutFlyout = readSrc("src/app/venting/page.tsx").replace(
  /<VentingExplodedFlyoutSection\s*\/>\n/,
  "",
);
assertMutationFails(
  () => assertFlyoutOnPage(pageWithoutFlyout),
  "MUTATION remove flyout section from page",
);

const flyoutWithoutPoster = readSrc("src/components/VentingExplodedFlyoutSection.tsx").replace(
  "<VentingExplodedPoster ",
  "<div ",
);
assertMutationFails(
  () => assertFlyoutRendersPoster(flyoutWithoutPoster),
  "MUTATION drop VentingExplodedPoster from flyout section",
);

const stale3dCopy = readSrc("src/components/VentingScrollAssembly.tsx").replace(
  "See the labeled exploded diagram",
  "Open the 3D explorer",
);
assertMutationFails(
  () => assertAssemblyCopy(stale3dCopy),
  "MUTATION restore 3D explorer scroll-assembly link text",
);

const flyoutWithTeachingCard = readSrc("src/components/VentingExplodedFlyoutSection.tsx").replace(
  'className="section vent-exploded-flyout"',
  'className="section vent-exploded-flyout vent-explorer-card"',
);
assertMutationFails(
  () => assertNoExplorerMarkup(flyoutWithTeachingCard, "VentingExplodedFlyoutSection.tsx"),
  "MUTATION reintroduce explorer teaching card className",
);

const showcaseComment = `${readSrc("src/components/VentingInstalledShowcase.tsx")}\n// TODO: revisit vent-explorer-card styling\n`;
assertNoExplorerMarkup(showcaseComment, "VentingInstalledShowcase.tsx comment");

const cssWithFallback = `${readSrc("src/app/globals.css")}\n.vent-explorer-poster--fallback { display: block; }\n`;
assertMutationFails(
  () => assertNoRetiredExplorerCss(cssWithFallback),
  "MUTATION restore dead WebGL-fallback poster rule",
);

const cssComment = `${readSrc("src/app/globals.css")}\n/* retired .vent-explorer-poster--fallback */\n`;
assertNoRetiredExplorerCss(cssComment);

console.log("check-sl-92-venting: ok");
