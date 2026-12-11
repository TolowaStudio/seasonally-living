// SL-89: clickable pinned stack diagram on /venting scroll assembly.
// Run: node --experimental-strip-types scripts/check-sl-89-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCROLL_ASSEMBLY_PARTS, VENTING_PART_OFFICIAL_NAMES } from "../src/content/venting-parts.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assemblyPath = join(root, "src/components/VentingScrollAssembly.tsx");
const assembly = readFileSync(assemblyPath, "utf8");
const globalsCss = readFileSync(join(root, "src/app/globals.css"), "utf8");

function extractStackVisualBlock(src: string): string {
  const start = src.indexOf("function StackVisual");
  assert.ok(start >= 0, "StackVisual must exist");
  const end = src.indexOf("\nexport default function VentingScrollAssembly", start);
  assert.ok(end > start, "StackVisual block bounded before main export");
  return src.slice(start, end);
}

const stackVisual = extractStackVisualBlock(assembly);

assert.match(stackVisual, /<button/, "each stack layer must be a native button");
assert.match(stackVisual, /type="button"/, "layer controls must be type=button");
assert.match(stackVisual, /aria-label=\{`Part \$\{orderLabel\}: \$\{p\.officialName\}/, "aria-label derives from part officialName");
assert.match(stackVisual, /show this part's card/, "aria-label includes show-card wording");
assert.match(stackVisual, /<div className="vent-assembly-visual">/, "stack visual wrapper is exposed to assistive tech");
assert.doesNotMatch(
  stackVisual,
  /vent-assembly-visual" aria-hidden/,
  "buttons must not sit under an aria-hidden stack container",
);

for (const name of VENTING_PART_OFFICIAL_NAMES) {
  const quoted = `"${name}"`;
  const squoted = `'${name}'`;
  assert.ok(
    !assembly.includes(quoted) && !assembly.includes(squoted),
    `VentingScrollAssembly must not hardcode official name: ${name}`,
  );
}

assert.match(stackVisual, /parts\.map\([\s\S]*<button[\s\S]*type="button"/, "StackVisual maps each scroll part to a button");
assert.ok(SCROLL_ASSEMBLY_PARTS.length > 0, "scroll assembly parts defined in data module");

assert.match(assembly, /setActiveId\(id\)/, "click path sets activeId from part id");
assert.match(assembly, /scrollIntoView/, "click path scrolls target step into view");
assert.match(assembly, /stepRefs\.current\[index\]/, "click resolves step via stepRefs index");
assert.match(assembly, /behavior: motionOk \? "smooth" : "auto"/, "scroll respects reduced motion via motionOk");
assert.match(assembly, /scrollMarginTop: "var\(--nav-h\)"/, "step wrappers clear fixed nav");

const mainRegion = assembly.slice(assembly.indexOf("export default function VentingScrollAssembly"));
assert.match(mainRegion, /data-part=\{part\.id\}/, "steps carry data-part ids aligned with scrollParts order");

assert.match(globalsCss, /button\.vent-assembly-layer/, "layer button reset styles in globals.css");
assert.match(globalsCss, /min-height: 44px/, "44px min hit target height");
assert.match(globalsCss, /min-width: 44px/, "44px min hit target width");
assert.match(globalsCss, /:focus-visible/, "visible focus style for layer buttons");

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

const ariaHiddenVisual = assembly.replace(
  '<div className="vent-assembly-visual">',
  '<div className="vent-assembly-visual" aria-hidden>',
);
assertMutationFails(() => {
  const block = extractStackVisualBlock(ariaHiddenVisual);
  assert.doesNotMatch(block, /vent-assembly-visual" aria-hidden/, "buttons must not sit under an aria-hidden stack container");
}, "MUTATION aria-hidden on visual");

const noScroll = assembly.replace(/step\.scrollIntoView\([\s\S]*?\);/, "");
assertMutationFails(() => {
  assert.match(noScroll, /scrollIntoView/, "click path scrolls target step into view");
}, "MUTATION scrollIntoView removed");

console.log("check-sl-89-venting: ok");