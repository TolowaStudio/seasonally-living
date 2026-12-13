// SL-89: clickable pinned stack diagram on /venting scroll assembly.
// Run: node --experimental-strip-types scripts/check-sl-89-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCROLL_ASSEMBLY_PARTS, VENTING_PART_OFFICIAL_NAMES } from "../src/content/venting-parts.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assemblyPath = join(root, "src/components/VentingScrollAssembly.tsx");
const globalsPath = join(root, "src/app/globals.css");
const assembly = readFileSync(assemblyPath, "utf8");
const globalsCss = readFileSync(globalsPath, "utf8");

function extractStackVisualBlock(src: string): string {
  const start = src.indexOf("function StackVisual");
  assert.ok(start >= 0, "StackVisual must exist");
  const end = src.indexOf("\nexport default function VentingScrollAssembly", start);
  assert.ok(end > start, "StackVisual block bounded before main export");
  return src.slice(start, end);
}

function extractSelectPartBody(src: string): string {
  const marker = "const selectPart = ";
  const start = src.indexOf(marker);
  assert.ok(start >= 0, "selectPart handler must exist");
  const arrow = src.indexOf("=> {", start);
  assert.ok(arrow > start, "selectPart arrow body");
  const braceStart = arrow + 3;
  let depth = 0;
  for (let i = braceStart; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error("unclosed selectPart");
}

function extractStepScrollMap(src: string): string {
  const start = src.indexOf('className="vent-assembly-steps"');
  assert.ok(start >= 0, "vent-assembly-steps region");
  const endMarker = "<PartCard part={part} />";
  const end = src.indexOf(endMarker, start);
  assert.ok(end > start, "step map includes PartCard");
  return src.slice(start, end + endMarker.length);
}

function extractLayerButtonCss(css: string): string {
  const start = css.indexOf("button.vent-assembly-layer {");
  assert.ok(start >= 0, "button.vent-assembly-layer rule block");
  const end = css.indexOf(".vent-assembly-steps", start);
  assert.ok(end > start, "layer button rules bounded before unrelated selectors");
  return css.slice(start, end);
}

function assertStackVisualInteractive(stackVisual: string): void {
  assert.match(stackVisual, /<button/, "each stack layer must be a native button");
  assert.match(stackVisual, /type="button"/, "layer controls must be type=button");
  assert.match(
    stackVisual,
    /aria-label=\{`Part \$\{orderLabel\}: \$\{p\.officialName\}/,
    "aria-label derives from part officialName",
  );
  assert.match(stackVisual, /show this part's card/, "aria-label includes show-card wording");
  assert.match(stackVisual, /<div className="vent-assembly-visual">/, "stack visual wrapper is exposed to assistive tech");
  assert.doesNotMatch(
    stackVisual,
    /vent-assembly-visual" aria-hidden/,
    "buttons must not sit under an aria-hidden stack container",
  );
  assert.match(
    stackVisual,
    /parts\.map\([\s\S]*<button[\s\S]*type="button"/,
    "StackVisual maps each scroll part to a button",
  );
  assert.match(stackVisual, /onSelectPart\(p\.id, i\)/, "click passes part id and scrollParts map index");
  assert.match(stackVisual, /aria-current=\{p\.id === activeId \? "true" : undefined\}/, "active layer exposes current part to assistive tech");
}

function assertClickPath(selectBody: string): void {
  assert.match(selectBody, /\(id: VentingPartId, index: number\)/, "selectPart receives id and index");
  assert.match(selectBody, /setActiveId\(id\)/, "selectPart sets activeId to the clicked part id");
  assert.match(selectBody, /const step = stepRefs\.current\[index\]/, "selectPart resolves the scrolled step by click index");
  assert.match(selectBody, /step\.scrollIntoView/, "selectPart scrolls the resolved step element");
  assert.match(selectBody, /block: "center"/, "selectPart scroll lands step in observer band (not top-parked start)");
  assert.match(selectBody, /behavior: motionOk \? "smooth" : "auto"/, "selectPart scroll honors reduced motion");
}

function assertStepNavOffset(stepMap: string): void {
  assert.match(stepMap, /data-part=\{part\.id\}/, "step wrapper carries data-part id");
  assert.match(stepMap, /scrollMarginTop: "var\(--nav-h\)"/, "step wrapper scroll-margin clears fixed nav");
  assert.match(stepMap, /stepRefs\.current\[i\] = el/, "step ref index matches scrollParts.map index");
}

function assertLayerButtonCss(layerCss: string): void {
  assert.match(layerCss, /button\.vent-assembly-layer \{/, "scoped layer button rule");
  assert.match(layerCss, /min-height: 44px/, "layer button min-height tap target");
  assert.match(layerCss, /min-width: 44px/, "layer button min-width tap target");
  assert.match(layerCss, /button\.vent-assembly-layer:focus-visible/, "layer button scoped focus-visible rule");
  assert.match(layerCss, /outline: 2px solid var\(--clay\)/, "layer button visible focus ring");
}

function assertNoHardcodedOfficialNames(src: string): void {
  for (const name of VENTING_PART_OFFICIAL_NAMES) {
    const quoted = `"${name}"`;
    const squoted = `'${name}'`;
    assert.ok(
      !src.includes(quoted) && !src.includes(squoted),
      `VentingScrollAssembly must not hardcode official name: ${name}`,
    );
  }
}

function assertSl89Contract(asm: string, css: string): void {
  assertStackVisualInteractive(extractStackVisualBlock(asm));
  assertClickPath(extractSelectPartBody(asm));
  assertStepNavOffset(extractStepScrollMap(asm));
  assertLayerButtonCss(extractLayerButtonCss(css));
  assertNoHardcodedOfficialNames(asm);
  assert.ok(SCROLL_ASSEMBLY_PARTS.length > 0, "scroll assembly parts defined in data module");
}

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

assertSl89Contract(assembly, globalsCss);

const ariaHiddenVisual = assembly.replace(
  '<div className="vent-assembly-visual">',
  '<div className="vent-assembly-visual" aria-hidden>',
);
assertMutationFails(
  () => assertStackVisualInteractive(extractStackVisualBlock(ariaHiddenVisual)),
  "MUTATION aria-hidden on visual",
);

const noScrollInSelect = assembly.replace(/step\.scrollIntoView\([\s\S]*?\);/, "");
assertMutationFails(() => assertClickPath(extractSelectPartBody(noScrollInSelect)), "MUTATION scrollIntoView removed");

const alwaysSmooth = assembly.replace(
  'behavior: motionOk ? "smooth" : "auto"',
  'behavior: "smooth"',
);
assertMutationFails(() => assertClickPath(extractSelectPartBody(alwaysSmooth)), "MUTATION hard-coded smooth scroll");

const parkAtStart = assembly.replace('block: "center"', 'block: "start"');
assertMutationFails(() => assertClickPath(extractSelectPartBody(parkAtStart)), "MUTATION scroll block start (observer band mismatch)");

const noOnClick = assembly.replace(/\s+onClick=\{\(\) => onSelectPart\(p\.id, i\)\}\n/, "\n");
assertMutationFails(
  () => assertStackVisualInteractive(extractStackVisualBlock(noOnClick)),
  "MUTATION layer button onClick removed",
);

const noClickActive = assembly.replace(
  "  const selectPart = (id: VentingPartId, index: number) => {\n    setActiveId(id);\n",
  "  const selectPart = (id: VentingPartId, index: number) => {\n",
);
assertMutationFails(() => assertClickPath(extractSelectPartBody(noClickActive)), "MUTATION selectPart setActiveId removed");

const noStepMargin = assembly.replace('                style={{ scrollMarginTop: "var(--nav-h)" }}\n', "");
assertMutationFails(() => assertStepNavOffset(extractStepScrollMap(noStepMargin)), "MUTATION step scrollMarginTop removed");

const noLayerMinHeight = globalsCss.replace("  min-height: 44px; min-width: 44px;", "  min-width: 44px;");
assertMutationFails(
  () => assertLayerButtonCss(extractLayerButtonCss(noLayerMinHeight)),
  "MUTATION layer button min-height removed",
);

const noLayerMinWidth = globalsCss.replace("  min-height: 44px; min-width: 44px;", "  min-height: 44px;");
assertMutationFails(
  () => assertLayerButtonCss(extractLayerButtonCss(noLayerMinWidth)),
  "MUTATION layer button min-width removed",
);

const noLayerFocus = globalsCss.replace(
  "button.vent-assembly-layer:focus-visible {\n  outline: 2px solid var(--clay); outline-offset: 3px;\n}\n",
  "",
);
assertMutationFails(
  () => assertLayerButtonCss(extractLayerButtonCss(noLayerFocus)),
  "MUTATION layer button focus-visible removed",
);

console.log("check-sl-89-venting: ok");