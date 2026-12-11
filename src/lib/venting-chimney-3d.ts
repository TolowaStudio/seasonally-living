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
      const plate = boxPart(0.9, 0.14, 0.9);
      plate.position.y = h / 2;
      add(plate);
      const bore = pipeSegment(h + 0.05, 0.26);
      bore.position.y = h / 2;
      add(bore);
      break;
    }
    case "flashing": {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, h, 20, 1, true));
      cone.position.y = h / 2;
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