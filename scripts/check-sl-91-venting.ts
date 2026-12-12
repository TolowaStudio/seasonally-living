// SL-91: Explorer rendered look — runtime material properties on actual mesh objects.
// Run: node --experimental-strip-types scripts/check-sl-91-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import type { VentingPartId } from "../src/content/venting-parts.ts";
import {
  assembleVentingExplorerStack,
  buildVentingExplorerPartGroups,
  createVentingExplorerShadowFloor,
  firstMeshStandardMaterial,
  installVentingExplorerLights,
  sampleExplorerPartMaterials,
} from "../src/lib/venting-explorer-scene.ts";
import { stackPartIds } from "../src/lib/venting-chimney-3d.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw unexpected: ${err}`);
    return;
  }
  assert.fail(`mutation should fail: ${label}`);
}

function assertMaterialContract(samples: ReturnType<typeof sampleExplorerPartMaterials>): void {
  assert.equal(samples.size, stackPartIds().length, "every stack part has a mesh material sample");

  const connector = samples.get("connector-pipe");
  const chimney = samples.get("chimney-pipe");
  const support = samples.get("ceiling-support-box");
  const cap = samples.get("chimney-cap");
  const flashing = samples.get("flashing");
  assert.ok(connector && chimney && support && cap && flashing, "key finish samples present");

  assert.ok(
    connector.colorHex <= 0x202020,
    `connector pipe stays matte black on mesh (got #${connector.colorHex.toString(16)})`,
  );
  assert.ok(
    connector.metalness < 0.2,
    `connector keeps low metalness so IBL cannot blow it to grey (metalness=${connector.metalness})`,
  );
  assert.ok(connector.envMapIntensity < 0.35, "connector damps env reflections");

  assert.ok(
    chimney.colorHex > connector.colorHex + 0x500000,
    "stainless/galvanized chimney pipe reads lighter than blackened connector on mesh albedo",
  );
  assert.ok(chimney.metalness > 0.65, "chimney pipe stays visibly metallic");
  assert.ok(chimney.envMapIntensity > 0.9, "chimney pipe picks up IBL sheen");

  assert.ok(support.colorHex < chimney.colorHex, "painted support box darker than stainless pipe");
  assert.ok(support.metalness < chimney.metalness - 0.25, "support box less metallic than chimney pipe");

  assert.ok(cap.colorHex > chimney.colorHex, "cap finish lighter/brighter than pipe on mesh");
  assert.ok(cap.metalness >= chimney.metalness, "cap at least as metallic as chimney pipe");
  assert.notEqual(chimney.colorHex, cap.colorHex, "cap and pipe are not the same albedo");

  assert.ok(
    flashing.colorHex > connector.colorHex + 0x200000 && flashing.colorHex < cap.colorHex,
    "flashing sits between dark connector and bright cap",
  );

  for (const id of stackPartIds()) {
    const s = samples.get(id);
    assert.ok(s, `sample for ${id}`);
    assert.ok(Number.isFinite(s.metalness) && s.metalness >= 0 && s.metalness <= 1);
    assert.ok(Number.isFinite(s.roughness) && s.roughness >= 0 && s.roughness <= 1);
    assert.ok(s.envMapIntensity > 0 && s.envMapIntensity <= 1.25, `${id} envMapIntensity in sane range`);
  }
}

function assertExplorerInitWiring(): void {
  const explorer = readSrc("src/components/VentingChimneyExplorer.tsx");
  const sceneLib = readSrc("src/lib/venting-explorer-scene.ts");
  assert.match(explorer, /buildVentingExplorerPartGroups\(\)/, "explorer builds per-part groups at runtime");
  assert.match(explorer, /installVentingExplorerEnvironment/, "explorer installs IBL before first frame");
  assert.match(explorer, /configureVentingExplorerRenderer/, "explorer configures shadow + tone mapping");
  assert.match(explorer, /renderer\.compile\(scene, camera\)/, "explorer compiles scene after env + materials");
  assert.match(sceneLib, /RoomEnvironment/, "scene module generates RoomEnvironment PMREM");
  assert.match(sceneLib, /scene\.environment\s*=\s*envTexture/, "IBL assigned on scene.environment");
  assert.match(sceneLib, /mesh\.receiveShadow\s*=\s*true/, "part meshes receive shadows between stack parts");
}

function buildVentingExplorerSceneShell(): THREE.Scene {
  const scene = new THREE.Scene();
  const groups = buildVentingExplorerPartGroups();
  scene.add(assembleVentingExplorerStack(groups));
  scene.add(createVentingExplorerShadowFloor());
  installVentingExplorerLights(scene);
  return scene;
}

function assertExplorerSceneHasIbl(scene: THREE.Scene): void {
  assert.ok(scene.environment, "venting explorer scene.environment must hold PMREM IBL after install");
}

function bleachExplorerPartMeshes(groups: Map<VentingPartId, THREE.Group>): void {
  for (const group of groups.values()) {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      mat.color.setHex(0xe8e4dc);
      mat.metalness = 0.9;
      mat.roughness = 0.2;
      mat.envMapIntensity = 1.2;
    });
  }
}

function runMutationGuards(): void {
  {
    const groups = buildVentingExplorerPartGroups();
    bleachExplorerPartMeshes(groups);
    const samples = sampleExplorerPartMaterials(groups);
    assertMutationFails(
      () => assertMaterialContract(samples),
      "MUTATION uniform bleached materials on live meshes",
    );
  }

  {
    const groups = buildVentingExplorerPartGroups();
    const connector = groups.get("connector-pipe");
    assert.ok(connector, "connector group for env damp mutation");
    firstMeshStandardMaterial(connector).envMapIntensity = 1.2;
    const samples = sampleExplorerPartMaterials(groups);
    assertMutationFails(
      () => assertMaterialContract(samples),
      "MUTATION connector envMapIntensity not damped on live mesh",
    );
  }

  {
    const scene = buildVentingExplorerSceneShell();
    scene.environment = new THREE.DataTexture(new Uint8Array(3), 1, 1);
    scene.environment = null;
    assertMutationFails(() => assertExplorerSceneHasIbl(scene), "MUTATION stripped scene.environment");
  }
}

const groups = buildVentingExplorerPartGroups();
assertMaterialContract(sampleExplorerPartMaterials(groups));

const probeScene = buildVentingExplorerSceneShell();
probeScene.environment = new THREE.DataTexture(new Uint8Array(3), 1, 1);
assertExplorerSceneHasIbl(probeScene);

assertExplorerInitWiring();
runMutationGuards();

console.log("check-sl-91-venting: ok");