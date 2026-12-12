import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { VentingPartId } from "../content/venting-parts";
import {
  buildPartGroup,
  PART_HEIGHT,
  restOffsets,
  stackPartIds,
  ventingPartRenderMaterial,
} from "./venting-chimney-3d.ts";

/** Renderer flags shared by the live explorer and SL-91 runtime checks. */
export function configureVentingExplorerRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}

export type VentingExplorerEnvironment = {
  pmrem: THREE.PMREMGenerator;
  envTexture: THREE.Texture;
};

/** PMREM RoomEnvironment IBL — must run after the renderer exists (sync, before first frame). */
export function installVentingExplorerEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): VentingExplorerEnvironment {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.background = new THREE.Color(0x141210);
  return { pmrem, envTexture };
}

export function installVentingExplorerLights(scene: THREE.Scene): THREE.DirectionalLight {
  const hemi = new THREE.HemisphereLight(0xd6d0c6, 0x201e1c, 0.36);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4e8, 1.55);
  key.position.set(5.2, 9.5, 4.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 28;
  key.shadow.camera.left = -4.2;
  key.shadow.camera.right = 4.2;
  key.shadow.camera.top = 5.5;
  key.shadow.camera.bottom = -6.5;
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.018;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xc0b498, 0.2);
  fill.position.set(-4.5, 2.8, -3.2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0x8aa8c8, 0.16);
  rim.position.set(-1.5, 5.2, 5.5);
  scene.add(rim);

  return key;
}

export function createVentingExplorerShadowFloor(): THREE.Mesh {
  const shadowFloor = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 48),
    new THREE.MeshStandardMaterial({ color: 0x0f0e0c, roughness: 0.92, metalness: 0.05 }),
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -3.35;
  shadowFloor.receiveShadow = true;
  return shadowFloor;
}

/** Part groups with per-part PBR materials (meshes wired in buildPartGroup). */
export function buildVentingExplorerPartGroups(): Map<VentingPartId, THREE.Group> {
  const groups = new Map<VentingPartId, THREE.Group>();
  for (const id of stackPartIds()) {
    const g = buildPartGroup(id, ventingPartRenderMaterial(id));
    groups.set(id, g);
    g.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }
  return groups;
}

/** Stack root group positioned like VentingChimneyExplorer (Y-centered, rest offsets). */
export function assembleVentingExplorerStack(groups: Map<VentingPartId, THREE.Group>): THREE.Group {
  const stack = new THREE.Group();
  for (const id of stackPartIds()) {
    const g = groups.get(id);
    if (!g) continue;
    stack.add(g);
  }
  const offsets = restOffsets();
  for (const [id, g] of groups) {
    g.position.y = offsets.get(id) ?? 0;
  }
  let stackTop = 0;
  for (const id of stackPartIds()) {
    const base = offsets.get(id) ?? 0;
    stackTop = Math.max(stackTop, base + PART_HEIGHT[id]);
  }
  stack.position.y = -stackTop / 2;
  return stack;
}

export function firstMeshStandardMaterial(group: THREE.Group): THREE.MeshStandardMaterial {
  let found: THREE.MeshStandardMaterial | undefined;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (found || !mesh.isMesh) return;
    const mat = mesh.material;
    if (mat instanceof THREE.MeshStandardMaterial) found = mat;
  });
  if (!found) {
    throw new Error(`no MeshStandardMaterial on group ${group.name}`);
  }
  return found;
}

export type PartMaterialSample = {
  colorHex: number;
  metalness: number;
  roughness: number;
  envMapIntensity: number;
};

export function sampleExplorerPartMaterials(
  groups: Map<VentingPartId, THREE.Group>,
): Map<VentingPartId, PartMaterialSample> {
  const out = new Map<VentingPartId, PartMaterialSample>();
  for (const id of stackPartIds()) {
    const group = groups.get(id);
    if (!group) continue;
    const mat = firstMeshStandardMaterial(group);
    out.set(id, {
      colorHex: mat.color.getHex(),
      metalness: mat.metalness,
      roughness: mat.roughness,
      envMapIntensity: mat.envMapIntensity,
    });
  }
  return out;
}