import * as THREE from "three";
import type { VentingPartId } from "@/content/venting-parts";

/** Vertical extent of each part in scene units (true-proportion-ish, low poly). */
export const PART_HEIGHT: Record<VentingPartId, number> = {
  "appliance-adapter": 0.45,
  "connector-pipe": 0.85,
  "ceiling-support-box": 0.38,
  "chimney-pipe": 1.55,
  "attic-insulation-shield": 0.28,
  "firestop-radiation-shield": 0.1,
  "elbow-strap": 0.55,
  "tee-cap-support": 0.65,
  "wall-thimble": 0.42,
  flashing: 0.32,
  "storm-collar": 0.12,
  "chimney-cap": 0.38,
};

const STACK_ORDER: VentingPartId[] = [
  "appliance-adapter",
  "connector-pipe",
  "ceiling-support-box",
  "chimney-pipe",
  "attic-insulation-shield",
  "firestop-radiation-shield",
  "elbow-strap",
  "tee-cap-support",
  "wall-thimble",
  "flashing",
  "storm-collar",
  "chimney-cap",
];

function pipeSegment(height: number, radiusTop: number, radiusBottom = radiusTop): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20);
  return new THREE.Mesh(geo);
}

function boxPart(w: number, h: number, d: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
}

type PartPbr = {
  color: number;
  metalness: number;
  roughness: number;
  envMapIntensity: number;
};

function partMaterial(params: PartPbr): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: params.color,
    metalness: params.metalness,
    roughness: params.roughness,
  });
  mat.envMapIntensity = params.envMapIntensity;
  return mat;
}

/** Per-part PBR materials for the explorer (visual only — geometry unchanged). */
export function ventingPartRenderMaterial(id: VentingPartId): THREE.MeshStandardMaterial {
  switch (id) {
    case "appliance-adapter":
      return partMaterial({
        color: 0x1a1816,
        metalness: 0.1,
        roughness: 0.86,
        envMapIntensity: 0.22,
      });
    case "connector-pipe":
      return partMaterial({
        color: 0x101010,
        metalness: 0.06,
        roughness: 0.9,
        envMapIntensity: 0.18,
      });
    case "ceiling-support-box":
      return partMaterial({
        color: 0x454a52,
        metalness: 0.16,
        roughness: 0.58,
        envMapIntensity: 0.45,
      });
    case "chimney-pipe":
      return partMaterial({
        color: 0xa6abb0,
        metalness: 0.74,
        roughness: 0.26,
        envMapIntensity: 1.05,
      });
    case "attic-insulation-shield":
      return partMaterial({
        color: 0x969b9f,
        metalness: 0.52,
        roughness: 0.42,
        envMapIntensity: 0.85,
      });
    case "firestop-radiation-shield":
      return partMaterial({
        color: 0x3a3834,
        metalness: 0.14,
        roughness: 0.68,
        envMapIntensity: 0.35,
      });
    case "elbow-strap":
      return partMaterial({
        color: 0x8f9396,
        metalness: 0.48,
        roughness: 0.46,
        envMapIntensity: 0.75,
      });
    case "tee-cap-support":
      return partMaterial({
        color: 0xaeb3b8,
        metalness: 0.68,
        roughness: 0.32,
        envMapIntensity: 0.95,
      });
    case "wall-thimble":
      return partMaterial({
        color: 0x6b7076,
        metalness: 0.32,
        roughness: 0.52,
        envMapIntensity: 0.55,
      });
    case "flashing":
      return partMaterial({
        color: 0x756f64,
        metalness: 0.4,
        roughness: 0.58,
        envMapIntensity: 0.65,
      });
    case "storm-collar":
      return partMaterial({
        color: 0x807a70,
        metalness: 0.44,
        roughness: 0.54,
        envMapIntensity: 0.7,
      });
    case "chimney-cap":
      return partMaterial({
        color: 0xd2d7db,
        metalness: 0.8,
        roughness: 0.2,
        envMapIntensity: 1.1,
      });
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }
}

/** Builds a labeled mesh group for one stack part (geometry origin at group base). */
export function buildPartGroup(id: VentingPartId, baseMaterial: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  group.name = id;
  group.userData.partId = id;

  const mat = baseMaterial.clone();
  group.userData.baseMaterial = mat;

  const add = (mesh: THREE.Mesh) => {
    mesh.material = mat;
    mesh.userData.partId = id;
    group.add(mesh);
  };

  const h = PART_HEIGHT[id];

  switch (id) {
    case "appliance-adapter": {
      const m = pipeSegment(h, 0.34, 0.44);
      m.position.y = h / 2;
      add(m);
      break;
    }
    case "connector-pipe": {
      const m = pipeSegment(h, 0.3);
      m.position.y = h / 2;
      add(m);
      break;
    }
    case "ceiling-support-box": {
      const flange = boxPart(1.05, 0.12, 1.05);
      flange.position.y = 0.06;
      add(flange);
      const collar = pipeSegment(h - 0.12, 0.32);
      collar.position.y = 0.12 + (h - 0.12) / 2;
      add(collar);
      break;
    }
    case "chimney-pipe": {
      const m = pipeSegment(h, 0.36);
      m.position.y = h / 2;
      add(m);
      break;
    }
    case "attic-insulation-shield": {
      const m = pipeSegment(h, 0.46, 0.42);
      m.position.y = h / 2;
      add(m);
      break;
    }
    case "firestop-radiation-shield": {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, h, 24));
      disc.position.y = h / 2;
      add(disc);
      break;
    }
    case "elbow-strap": {
      const elbow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 12, 24, Math.PI * 0.55));
      elbow.rotation.z = Math.PI / 2;
      elbow.position.set(0.15, h * 0.45, 0);
      add(elbow);
      const strap = boxPart(0.65, 0.08, 0.18);
      strap.position.y = h * 0.12;
      add(strap);
      break;
    }
    case "tee-cap-support": {
      const stem = pipeSegment(h * 0.55, 0.28);
      stem.position.y = (h * 0.55) / 2;
      add(stem);
      const branch = pipeSegment(0.45, 0.22);
      branch.rotation.z = Math.PI / 2;
      branch.position.set(0.34, h * 0.35, 0);
      add(branch);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2));
      cap.position.y = h * 0.72;
      add(cap);
      break;
    }
    case "wall-thimble": {
      // Through-wall thimble: narrow sleeve + small square flange (not roof-scale).
      const sleeve = pipeSegment(h * 0.72, 0.3, 0.34);
      sleeve.position.y = (h * 0.72) / 2;
      add(sleeve);
      const plate = boxPart(0.52, 0.1, 0.52);
      plate.position.y = h * 0.72 + 0.05;
      add(plate);
      break;
    }
    case "flashing": {
      // Closed roof flashing — must raycast as Part 10 (open cones let clicks pass through to thimble).
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 24));
      base.position.y = 0.03;
      add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, h - 0.06, 20));
      cone.position.y = 0.06 + (h - 0.06) / 2;
      add(cone);
      break;
    }
    case "storm-collar": {
      const ring = pipeSegment(h, 0.38, 0.34);
      ring.position.y = h / 2;
      add(ring);
      break;
    }
    case "chimney-cap": {
      const skirt = pipeSegment(h * 0.45, 0.4, 0.36);
      skirt.position.y = (h * 0.45) / 2;
      add(skirt);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, h * 0.55, 16));
      roof.position.y = h * 0.45 + (h * 0.55) / 2;
      add(roof);
      break;
    }
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }

  return group;
}

/** Cumulative Y offset for each part's rest position (stack grows upward). */
export function restOffsets(): Map<VentingPartId, number> {
  const map = new Map<VentingPartId, number>();
  let y = 0;
  for (const id of STACK_ORDER) {
    map.set(id, y);
    y += PART_HEIGHT[id] + 0.06;
  }
  return map;
}

export function stackPartIds(): VentingPartId[] {
  return [...STACK_ORDER];
}

export function explodeSpacing(): number {
  return 0.85;
}

const CAMERA_FOV_DEG = 42;
const FIT_MARGIN = 1.22;
const NDC_FRAME_LIMIT = 0.98;

/** Same default bearing as VentingChimneyExplorer initial fit. */
export const ventingExplorerDefaultViewDir = new THREE.Vector3(2.8, 3.2, 3.6).normalize();

/** Horizontal reach of the assembled stack at explode=0 (scene units). */
export function assembledStackHalfWidth(): number {
  return 0.58;
}

/** Total vertical extent of the stack before Y centering (explode=0). */
export function assembledStackHeight(): number {
  let top = 0;
  for (const id of STACK_ORDER) {
    top = Math.max(top, (restOffsets().get(id) ?? 0) + PART_HEIGHT[id]);
  }
  return top;
}

/** World-space vertical bounds after stack Y centering and explode offsets. */
export function explodedStackWorldBounds(explodeT = 0): {
  centerY: number;
  height: number;
  halfWidth: number;
} {
  const stackTop = assembledStackHeight();
  const stackCenterY = -stackTop / 2;
  const gap = explodeSpacing();
  const offsets = restOffsets();
  let minLocal = Infinity;
  let maxLocal = -Infinity;
  STACK_ORDER.forEach((id, index) => {
    const base = (offsets.get(id) ?? 0) + index * gap * Math.max(0, explodeT);
    minLocal = Math.min(minLocal, base);
    maxLocal = Math.max(maxLocal, base + PART_HEIGHT[id]);
  });
  const minY = stackCenterY + minLocal;
  const maxY = stackCenterY + maxLocal;
  return {
    centerY: (minY + maxY) / 2,
    height: maxY - minY,
    halfWidth: assembledStackHalfWidth(),
  };
}

/** World-space corners used to prove fit against the default elevated camera. */
export function explodedStackFramingSamplePoints(explodeT = 0): THREE.Vector3[] {
  const { centerY, height, halfWidth } = explodedStackWorldBounds(explodeT);
  const minY = centerY - height / 2;
  const maxY = centerY + height / 2;
  const hw = halfWidth;
  return [
    new THREE.Vector3(0, minY, 0),
    new THREE.Vector3(0, maxY, 0),
    new THREE.Vector3(hw, minY, hw),
    new THREE.Vector3(-hw, minY, -hw),
    new THREE.Vector3(hw, maxY, hw),
    new THREE.Vector3(-hw, maxY, -hw),
    new THREE.Vector3(hw, maxY, -hw),
    new THREE.Vector3(-hw, minY, hw),
  ];
}

/** Max |NDC x| and |NDC y| when the explorer camera frames the stack at this distance. */
export function maxAbsNdcForFittedCamera(
  aspect: number,
  explodeT: number,
  distance: number,
): { maxAbsX: number; maxAbsY: number } {
  const { centerY } = explodedStackWorldBounds(explodeT);
  const target = new THREE.Vector3(0, centerY, 0);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, aspect, 0.1, 500);
  camera.position.copy(target).add(ventingExplorerDefaultViewDir.clone().multiplyScalar(distance));
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

  let maxAbsX = 0;
  let maxAbsY = 0;
  const ndc = new THREE.Vector3();
  for (const point of explodedStackFramingSamplePoints(explodeT)) {
    ndc.copy(point).project(camera);
    maxAbsX = Math.max(maxAbsX, Math.abs(ndc.x));
    maxAbsY = Math.max(maxAbsY, Math.abs(ndc.y));
  }
  return { maxAbsX, maxAbsY };
}

/**
 * Camera distance so the full stack fits in a perspective view (matches explorer camera).
 * Distance is validated by projecting asymmetric explode bounds through the default view.
 */
export function fitCameraDistanceForAspect(aspect: number, explodeT = 0): number {
  if (!(aspect > 0)) return 8;
  const { height, halfWidth } = explodedStackWorldBounds(explodeT);
  const halfH = height / 2;
  const fovRad = (CAMERA_FOV_DEG * Math.PI) / 180;
  const fitHeight = halfH / Math.tan(fovRad / 2);
  const fitWidth = halfWidth / Math.tan(fovRad / 2) / aspect;
  let distance = Math.max(fitHeight, fitWidth) * FIT_MARGIN;

  let ndc = maxAbsNdcForFittedCamera(aspect, explodeT, distance);
  while (Math.max(ndc.maxAbsX, ndc.maxAbsY) > NDC_FRAME_LIMIT && distance < 400) {
    distance *= 1.04;
    ndc = maxAbsNdcForFittedCamera(aspect, explodeT, distance);
  }
  return distance;
}

export const ventingExplorerCameraFovDeg = CAMERA_FOV_DEG;
export const ventingExplorerFitMargin = FIT_MARGIN;
export const ventingExplorerNdcFrameLimit = NDC_FRAME_LIMIT;

/** Shared refit math for explorer and SL-80 behavioral checks. */
export function refitExploredStackCamera(params: {
  cameraPosition: THREE.Vector3;
  target: THREE.Vector3;
  aspect: number;
  explodeT: number;
  preserveViewDirection: boolean;
}): { cameraPosition: THREE.Vector3; target: THREE.Vector3; distance: number } {
  const distance = fitCameraDistanceForAspect(params.aspect, params.explodeT);
  const { centerY } = explodedStackWorldBounds(params.explodeT);
  const viewOffset = params.cameraPosition.clone().sub(params.target);
  const newTarget = new THREE.Vector3(0, centerY, 0);
  if (!params.preserveViewDirection || viewOffset.lengthSq() < 1e-6) {
    viewOffset.copy(ventingExplorerDefaultViewDir).multiplyScalar(distance);
  } else {
    viewOffset.setLength(distance);
  }
  const cameraPosition = newTarget.clone().add(viewOffset);
  return { cameraPosition, target: newTarget, distance };
}

export function viewDirectionUnit(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 {
  return to.clone().sub(from).normalize();
}