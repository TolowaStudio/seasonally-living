// Run: node --experimental-strip-types scripts/check-sl-80-venting.ts   (SL-80)
// Fit-to-view on load/resize + flashing vs wall-thimble geometry and hit surfaces.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENTING_PARTS_BY_ORDER } from "../src/content/venting-parts.ts";
import {
  assembledStackHeight,
  explodedStackWorldBounds,
  fitCameraDistanceForAspect,
  maxAbsNdcForFittedCamera,
  restOffsets,
  stackPartIds,
  ventingExplorerNdcFrameLimit,
} from "../src/lib/venting-chimney-3d.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const chimney3d = readFileSync(join(root, "src/lib/venting-chimney-3d.ts"), "utf8");
const explorerSrc = readFileSync(join(root, "src/components/VentingChimneyExplorer.tsx"), "utf8");

const flashingCase = chimney3d.match(/case "flashing":\s*\{([\s\S]*?)\n\s*break;\s*\n\s*\}/);
assert.ok(flashingCase, "flashing mesh construction present");
assert.doesNotMatch(
  flashingCase![1],
  /ConeGeometry\([^)]*,\s*1,\s*true\s*\)/,
  "roof flashing must not use an open-ended cone",
);
assert.doesNotMatch(flashingCase![1], /openEnded:\s*true/, "roof flashing must be a closed solid");
assert.match(
  flashingCase![1],
  /CylinderGeometry/,
  "flashing includes a roof base disc distinct from wall thimble",
);

const thimbleCase = chimney3d.match(/case "wall-thimble":\s*\{([\s\S]*?)\n\s*break;\s*\n\s*\}/);
assert.ok(thimbleCase, "wall thimble mesh construction present");
assert.match(thimbleCase![1], /0\.52/, "wall thimble uses a smaller through-wall flange than roof flashing");

const offsets = restOffsets();
const thimbleY = offsets.get("wall-thimble") ?? -1;
const flashingY = offsets.get("flashing") ?? -1;
assert.ok(thimbleY < flashingY, "wall thimble sits below flashing in stack order per venting-parts");
assert.equal(
  VENTING_PARTS_BY_ORDER.find((p) => p.id === "wall-thimble")?.stackOrder,
  9,
  "shared data: wall thimble is Part 09",
);
assert.equal(
  VENTING_PARTS_BY_ORDER.find((p) => p.id === "flashing")?.stackOrder,
  10,
  "shared data: flashing is Part 10",
);

const stackHeight = assembledStackHeight();
assert.ok(stackHeight > 6, "assembled stack height is computed from shared part heights");

const aspects = [
  { name: "desktop", value: 16 / 9 },
  { name: "phone", value: 9 / 16 },
];
const explodeSamples = [0, 0.2, 0.25, 0.5, 1];

for (const aspect of aspects) {
  for (const explodeT of explodeSamples) {
    const distance = fitCameraDistanceForAspect(aspect.value, explodeT);
    const ndc = maxAbsNdcForFittedCamera(aspect.value, explodeT, distance);
    assert.ok(
      ndc.maxAbsX <= ventingExplorerNdcFrameLimit + 1e-4,
      `${aspect.name} explode=${explodeT}: |NDC x| ${ndc.maxAbsX.toFixed(3)} within frame`,
    );
    assert.ok(
      ndc.maxAbsY <= ventingExplorerNdcFrameLimit + 1e-4,
      `${aspect.name} explode=${explodeT}: |NDC y| ${ndc.maxAbsY.toFixed(3)} within frame`,
    );
  }
}

const boundsExploded = explodedStackWorldBounds(1);
const boundsRest = explodedStackWorldBounds(0);
assert.ok(boundsExploded.height > boundsRest.height, "exploded stack height exceeds rest height");
assert.ok(
  boundsExploded.centerY > boundsRest.centerY,
  "explode shifts world bounds upward so orbit target must move",
);
assert.ok(
  fitCameraDistanceForAspect(16 / 9, 1) > fitCameraDistanceForAspect(16 / 9, 0),
  "full explode needs a farther camera than assembled rest",
);

assert.match(explorerSrc, /fitCameraDistanceForAspect/, "explorer derives camera distance from stack bounds");
assert.match(
  explorerSrc,
  /explodedStackWorldBounds/,
  "fit-to-view centers orbit on explode-adjusted stack bounds",
);
assert.match(
  explorerSrc,
  /preserveViewDirection:\s*boolean/,
  "resize/refit preserves user orbit direction",
);

const resizeHandler = explorerSrc.match(/const onResize = \(\) => \{([\s\S]*?)\n    \};/);
assert.ok(resizeHandler, "ResizeObserver handler present");
assert.match(
  resizeHandler![1],
  /applyFitToStack\(camera, controls, w \/ h, explodeFitRef\.current, true\)/,
  "viewport resize handler re-fits the stack",
);

assert.equal(stackPartIds().length, VENTING_PARTS_BY_ORDER.length, "3D stack still covers all parts");

console.log("check-sl-80-venting: ok");