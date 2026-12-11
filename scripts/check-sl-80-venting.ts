// Run: node --experimental-strip-types scripts/check-sl-80-venting.ts   (SL-80)
// Fit-to-view on load/resize + flashing vs wall-thimble geometry and hit surfaces.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { VENTING_PARTS_BY_ORDER } from "../src/content/venting-parts.ts";
import {
  assembledStackHeight,
  buildPartGroup,
  explodedStackWorldBounds,
  fitCameraDistanceForAspect,
  maxAbsNdcForFittedCamera,
  PART_HEIGHT,
  refitExploredStackCamera,
  restOffsets,
  stackPartIds,
  ventingExplorerDefaultViewDir,
  ventingExplorerNdcFrameLimit,
  viewDirectionUnit,
} from "../src/lib/venting-chimney-3d.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const chimney3dPath = join(root, "src/lib/venting-chimney-3d.ts");
const explorerPath = join(root, "src/components/VentingChimneyExplorer.tsx");
const chimney3d = readFileSync(chimney3dPath, "utf8");
const explorerSrc = readFileSync(explorerPath, "utf8");

function extractFunctionBody(src: string, name: string): string {
  const marker = `export function ${name}`;
  const start = src.indexOf(marker);
  assert.ok(start >= 0, `${name} function present`);
  const fnTail = src.indexOf("distance: number } {", start);
  assert.ok(fnTail >= 0, `${name} function body brace`);
  const braceStart = fnTail + "distance: number } ".length;
  let depth = 0;
  let began = false;
  for (let i = braceStart; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") {
      depth++;
      began = true;
    } else if (ch === "}") {
      depth--;
      if (began && depth === 0) {
        return src.slice(start, i + 1);
      }
    }
  }
  throw new Error(`unclosed ${name}`);
}

function assertRefitBodyOrdering(refitBody: string): void {
  const offsetIdx = refitBody.indexOf(".sub(params.target)");
  const newTargetIdx = refitBody.indexOf("const newTarget = new THREE.Vector3(0, centerY, 0)");
  assert.ok(offsetIdx >= 0, "refit samples view offset from previous target");
  assert.ok(newTargetIdx > offsetIdx, "refit assigns new target after sampling offset");
  assert.ok(newTargetIdx >= 0, "refit targets explode centerY");
  assert.match(refitBody, /explodedStackWorldBounds\(params\.explodeT\)/, "refit uses explode bounds centerY");
}

function extractApplyFitToStackBody(explorer: string): string {
  const start = explorer.indexOf("function applyFitToStack");
  assert.ok(start >= 0, "applyFitToStack present");
  const braceStart = explorer.indexOf("{", start);
  let depth = 0;
  for (let i = braceStart; i < explorer.length; i++) {
    if (explorer[i] === "{") depth++;
    else if (explorer[i] === "}") {
      depth--;
      if (depth === 0) return explorer.slice(start, i + 1);
    }
  }
  throw new Error("unclosed applyFitToStack");
}

/** Explorer must apply explode-centered target and refit before mutating controls.target. */
function assertApplyFitBodyScoped(applyBody: string): void {
  assert.match(
    applyBody,
    /controls\.target\.copy\(fit\.target\)/,
    "applyFitToStack applies bounds-centered target from refit (not a fixed origin)",
  );
  assert.match(applyBody, /refitExploredStackCamera\(/, "applyFitToStack calls refit helper");
  assert.match(
    applyBody,
    /target:\s*controls\.target/,
    "refit samples view offset from the pre-refit orbit target",
  );
  const refitIdx = applyBody.indexOf("refitExploredStackCamera");
  const applyTargetIdx = applyBody.indexOf("controls.target.copy(fit.target)");
  assert.ok(refitIdx >= 0 && applyTargetIdx > refitIdx, "refit runs before controls.target gets the new center");
}

function assertResizeHandler(explorer: string): void {
  const resizeHandler = explorer.match(/const onResize = \(\) => \{([\s\S]*?)\n    \};/);
  assert.ok(resizeHandler, "ResizeObserver handler present");
  assert.match(
    resizeHandler![1],
    /applyFitToStack\(camera, controls, w \/ h, explodeFitRef\.current, true\)/,
    "viewport resize handler re-fits the stack",
  );
}

function assertFlashingCaseBlock(chimney: string): void {
  const flashingCase = chimney.match(/case "flashing":\s*\{([\s\S]*?)\n\s*break;\s*\n\s*\}/);
  assert.ok(flashingCase, "flashing mesh construction present");
  assert.doesNotMatch(flashingCase![1], /,\s*1,\s*true\s*\)/, "no openEnded cone in flashing case");
  assert.doesNotMatch(flashingCase![1], /openEnded:\s*true/, "roof flashing must be a closed solid");
  assert.match(flashingCase![1], /CylinderGeometry/, "flashing includes a roof base disc");
}

function raycastPartId(groups: THREE.Object3D[], origin: THREE.Vector3, direction: THREE.Vector3): string | undefined {
  const raycaster = new THREE.Raycaster(origin, direction.normalize());
  const hits = raycaster.intersectObjects(groups, true);
  const hit = hits[0]?.object;
  if (!hit) return undefined;
  let id = hit.userData?.partId as string | undefined;
  if (id) return id;
  let p: THREE.Object3D | null = hit;
  while (p && !id) {
    id = p.userData?.partId as string | undefined;
    p = p.parent;
  }
  return id;
}

function assertFlashingThimbleRaycasts(): void {
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a847a });
  const flashing = buildPartGroup("flashing", mat);
  const thimble = buildPartGroup("wall-thimble", mat);
  const offsets = restOffsets();
  const stackShift = -assembledStackHeight() / 2;
  flashing.position.y = (offsets.get("flashing") ?? 0) + stackShift;
  thimble.position.y = (offsets.get("wall-thimble") ?? 0) + stackShift;
  flashing.updateMatrixWorld(true);
  thimble.updateMatrixWorld(true);

  const flashY = flashing.position.y + PART_HEIGHT.flashing / 2;
  const thimbleY = thimble.position.y + PART_HEIGHT["wall-thimble"] * 0.35;
  assert.equal(
    raycastPartId([flashing], new THREE.Vector3(0, flashY + 2, 0), new THREE.Vector3(0, -1, 0)),
    "flashing",
    "axis ray on flashing hits Part 10",
  );
  assert.equal(
    raycastPartId([thimble], new THREE.Vector3(0.35, thimbleY, 0), new THREE.Vector3(-1, 0, 0)),
    "wall-thimble",
    "side ray on thimble sleeve hits Part 09",
  );
}

function assertBearingStableOnExplodeSteps(): void {
  const aspect = 16 / 9;
  let cameraPosition = ventingExplorerDefaultViewDir.clone().multiplyScalar(fitCameraDistanceForAspect(aspect, 0));
  let target = new THREE.Vector3(0, 0, 0);
  const dir0 = viewDirectionUnit(cameraPosition, target);

  for (const t of [0.2, 0.5, 1]) {
    const fit = refitExploredStackCamera({
      cameraPosition,
      target,
      aspect,
      explodeT: t,
      preserveViewDirection: true,
    });
    const dirN = viewDirectionUnit(fit.cameraPosition, fit.target);
    const dot = dir0.dot(dirN);
    assert.ok(dot > 0.9999, `bearing stable at explode=${t} (dot=${dot.toFixed(6)})`);
    cameraPosition = fit.cameraPosition;
    target = fit.target;
  }

  cameraPosition = ventingExplorerDefaultViewDir.clone().multiplyScalar(fitCameraDistanceForAspect(aspect, 0) * 0.7);
  target = new THREE.Vector3(0, 0, 0);
  const yaw = new THREE.Matrix4().makeRotationY((50 * Math.PI) / 180);
  cameraPosition.sub(target).applyMatrix4(yaw).add(target);
  const dirYaw = viewDirectionUnit(cameraPosition, target);
  const fitExploded = refitExploredStackCamera({
    cameraPosition,
    target,
    aspect,
    explodeT: 1,
    preserveViewDirection: true,
  });
  const dirAfter = viewDirectionUnit(fitExploded.cameraPosition, fitExploded.target);
  assert.ok(dirYaw.dot(dirAfter) > 0.9999, "yawed/zoomed bearing stable at full explode");
}

function runMutationGuardTests(): void {
  const pinExplorerTarget = explorerSrc.replace(
    "controls.target.copy(fit.target);",
    "controls.target.set(0, 0, 0);",
  );
  assertMutationFails(
    () => assertApplyFitBodyScoped(extractApplyFitToStackBody(pinExplorerTarget)),
    "MUTATION 1 explorer target pin",
  );

  const targetBeforeRefit = explorerSrc
    .replace("controls.target.copy(fit.target);", "/*TARGET_COPY*/")
    .replace(
      "const fit = refitExploredStackCamera({",
      "controls.target.copy(fit.target);\n  const fit = refitExploredStackCamera({",
    )
    .replace("/*TARGET_COPY*/", "");
  assertMutationFails(
    () => assertApplyFitBodyScoped(extractApplyFitToStackBody(targetBeforeRefit)),
    "MUTATION 2 target apply before refit",
  );

  const noResize = explorerSrc.replace(
    "      applyFitToStack(camera, controls, w / h, explodeFitRef.current, true);\n",
    "",
  );
  assertMutationFails(() => assertResizeHandler(noResize), "MUTATION 3 resize fit call removed");

  const openConeH = chimney3d.replace(
    "const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, h - 0.06, 20));",
    "const coneH = h - 0.06;\n      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, coneH, 24, 1, true));",
  );
  assertMutationFails(() => assertFlashingCaseBlock(openConeH), "MUTATION 4 open cone (h - 0.06 spelling)");

  const openConeLiteral = chimney3d.replace(
    "const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, h - 0.06, 20));",
    "const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, h - 0.06, 20, 1, true));",
  );
  assertMutationFails(() => assertFlashingCaseBlock(openConeLiteral), "MUTATION 5 open cone (literal)");

  const refitBody = extractFunctionBody(chimney3d, "refitExploredStackCamera");
  const badRefitOrder = refitBody.replace(
    "const viewOffset = params.cameraPosition.clone().sub(params.target);\n  const newTarget = new THREE.Vector3(0, centerY, 0);",
    "const newTarget = new THREE.Vector3(0, centerY, 0);\n  const viewOffset = params.cameraPosition.clone().sub(newTarget);",
  );
  assertMutationFails(() => assertRefitBodyOrdering(badRefitOrder), "refit library wrong offset order");
}

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

// --- main checks ---
assertRefitBodyOrdering(extractFunctionBody(chimney3d, "refitExploredStackCamera"));
assertApplyFitBodyScoped(extractApplyFitToStackBody(explorerSrc));
assertResizeHandler(explorerSrc);
assertFlashingCaseBlock(chimney3d);

const thimbleCase = chimney3d.match(/case "wall-thimble":\s*\{([\s\S]*?)\n\s*break;\s*\n\s*\}/);
assert.ok(thimbleCase, "wall thimble mesh construction present");
assert.match(thimbleCase![1], /0\.52/, "wall thimble uses a smaller through-wall flange than roof flashing");

assertFlashingThimbleRaycasts();
assertBearingStableOnExplodeSteps();

const offsets = restOffsets();
const thimbleY = offsets.get("wall-thimble") ?? -1;
const flashingY = offsets.get("flashing") ?? -1;
assert.ok(thimbleY < flashingY, "wall thimble sits below flashing in stack order per venting-parts");
assert.equal(VENTING_PARTS_BY_ORDER.find((p) => p.id === "wall-thimble")?.stackOrder, 9);
assert.equal(VENTING_PARTS_BY_ORDER.find((p) => p.id === "flashing")?.stackOrder, 10);

assert.ok(assembledStackHeight() > 6);

const aspects = [
  { name: "desktop", value: 16 / 9 },
  { name: "phone", value: 9 / 16 },
];
const explodeSamples = [0, 0.2, 0.25, 0.5, 1];

for (const aspect of aspects) {
  for (const explodeT of explodeSamples) {
    const distance = fitCameraDistanceForAspect(aspect.value, explodeT);
    const ndc = maxAbsNdcForFittedCamera(aspect.value, explodeT, distance);
    assert.ok(ndc.maxAbsX <= ventingExplorerNdcFrameLimit + 1e-4);
    assert.ok(ndc.maxAbsY <= ventingExplorerNdcFrameLimit + 1e-4);
  }
}

const boundsExploded = explodedStackWorldBounds(1);
const boundsRest = explodedStackWorldBounds(0);
assert.ok(boundsExploded.height > boundsRest.height);
assert.ok(boundsExploded.centerY > boundsRest.centerY);
assert.ok(fitCameraDistanceForAspect(16 / 9, 1) > fitCameraDistanceForAspect(16 / 9, 0));

assert.equal(stackPartIds().length, VENTING_PARTS_BY_ORDER.length);

runMutationGuardTests();

console.log("check-sl-80-venting: ok");