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
  restOffsets,
  stackPartIds,
} from "../src/lib/venting-chimney-3d.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const chimney3d = readFileSync(join(root, "src/lib/venting-chimney-3d.ts"), "utf8");
const explorerSrc = readFileSync(join(root, "src/components/VentingChimneyExplorer.tsx"), "utf8");

assert.doesNotMatch(
  chimney3d,
  /ConeGeometry\(0\.62,\s*h,\s*20,\s*1,\s*true\)/,
  "roof flashing must be a closed solid so raycasts select Part 10, not pass through to wall thimble",
);
assert.match(
  chimney3d,
  /case "flashing":[\s\S]*CylinderGeometry/,
  "flashing includes a roof base disc distinct from wall thimble",
);
assert.match(
  chimney3d,
  /case "wall-thimble":[\s\S]*0\.52/,
  "wall thimble uses a smaller through-wall flange than roof flashing",
);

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
const desktopDist = fitCameraDistanceForAspect(16 / 9, 0);
const phoneDist = fitCameraDistanceForAspect(9 / 16, 0);
assert.ok(
  desktopDist > 7.5,
  `desktop fit distance frames full stack (got ${desktopDist.toFixed(2)})`,
);
assert.ok(
  phoneDist > 7.5,
  `phone fit distance frames full stack (got ${phoneDist.toFixed(2)})`,
);
assert.ok(phoneDist >= desktopDist * 0.85, "narrow aspect does not under-frame vs desktop");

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
assert.match(
  explorerSrc,
  /applyFitToStack[\s\S]*onResize/,
  "viewport resize re-fits the stack",
);

assert.equal(stackPartIds().length, VENTING_PARTS_BY_ORDER.length, "3D stack still covers all parts");

console.log("check-sl-80-venting: ok");