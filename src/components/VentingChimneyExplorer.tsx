"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { VentingPartId } from "@/content/venting-parts";
import {
  buildPartGroup,
  explodedStackWorldBounds,
  explodeSpacing,
  fitCameraDistanceForAspect,
  PART_HEIGHT,
  restOffsets,
  stackPartIds,
  ventingExplorerCameraFovDeg,
} from "@/lib/venting-chimney-3d";

type Props = {
  selectedId: VentingPartId;
  onSelect: (id: VentingPartId) => void;
  explode: number;
};

function setHighlight(group: THREE.Group, on: boolean) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat.emissive) return;
    mat.emissive.setHex(on ? 0xd0703a : 0x000000);
    mat.emissiveIntensity = on ? 0.55 : 0;
  });
}

const DEFAULT_VIEW_DIR = new THREE.Vector3(2.8, 3.2, 3.6).normalize();

function applyFitToStack(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  aspect: number,
  explodeT: number,
  preserveViewDirection: boolean,
) {
  const { centerY } = explodedStackWorldBounds(explodeT);
  const distance = fitCameraDistanceForAspect(aspect, explodeT);
  const target = controls.target;
  target.set(0, centerY, 0);

  const viewOffset = camera.position.clone().sub(target);
  if (!preserveViewDirection || viewOffset.lengthSq() < 1e-6) {
    viewOffset.copy(DEFAULT_VIEW_DIR).multiplyScalar(distance);
  } else {
    viewOffset.setLength(distance);
  }
  camera.position.copy(target).add(viewOffset);

  controls.minDistance = distance * 0.45;
  controls.maxDistance = distance * 2.4;
  controls.update();
}

export default function VentingChimneyExplorer({ selectedId, onSelect, explode }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const explodeFitRef = useRef(explode);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });
  useEffect(() => {
    explodeFitRef.current = explode;
  }, [explode]);
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    groups: Map<VentingPartId, THREE.Group>;
    raycaster: THREE.Raycaster;
    pointer: THREE.Vector2;
  } | null>(null);

  const applyExplode = useCallback((t: number) => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const offsets = restOffsets();
    const gap = explodeSpacing();
    const ids = stackPartIds();
    ids.forEach((id, index) => {
      const g = ctx.groups.get(id);
      if (!g) return;
      const base = offsets.get(id) ?? 0;
      g.position.y = base + index * gap * t;
    });
  }, []);

  const applySelection = useCallback((id: VentingPartId) => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    for (const [pid, group] of ctx.groups) {
      setHighlight(group, pid === id);
    }
  }, []);

  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    if (!sceneReady) return;
    applyExplode(explode);
    const ctx = sceneRef.current;
    if (!ctx) return;
    const mount = mountRef.current;
    if (!mount) return;
    const w = mount.clientWidth;
    const h = mount.clientHeight;
    if (w < 1 || h < 1) return;
    applyFitToStack(ctx.camera, ctx.controls, w / h, explode, true);
  }, [sceneReady, explode, applyExplode]);

  useEffect(() => {
    if (!sceneReady) return;
    applySelection(selectedId);
  }, [sceneReady, selectedId, applySelection]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 640;
    const height = mount.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1c1a18);

    const camera = new THREE.PerspectiveCamera(ventingExplorerCameraFovDeg, width / height, 0.1, 80);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xf0ede8, 0x24211e, 0.85);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(4, 6, 3);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd4a55a, 0.35);
    fill.position.set(-3, 2, -2);
    scene.add(fill);

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x8a847a,
      metalness: 0.15,
      roughness: 0.62,
    });

    const groups = new Map<VentingPartId, THREE.Group>();
    const stack = new THREE.Group();
    for (const id of stackPartIds()) {
      const g = buildPartGroup(id, baseMat);
      groups.set(id, g);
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
    scene.add(stack);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    applyFitToStack(camera, controls, width / height, explodeFitRef.current, false);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    sceneRef.current = { renderer, camera, controls, groups, raycaster, pointer };
    setSceneReady(true);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w < 1 || h < 1) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      applyFitToStack(camera, controls, w / h, explodeFitRef.current, true);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    const pick = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([...groups.values()], true);
      const hit = hits[0]?.object;
      let id = hit?.userData?.partId as VentingPartId | undefined;
      if (!id && hit) {
        let p: THREE.Object3D | null = hit;
        while (p && !id) {
          id = p.userData?.partId as VentingPartId | undefined;
          p = p.parent;
        }
      }
      if (id) onSelectRef.current(id);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pick(e.clientX, e.clientY);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    return () => {
      setSceneReady(false);
      cancelAnimationFrame(frame);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      controls.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      sceneRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="vent-explorer-canvas"
      role="img"
      aria-label="Interactive three-dimensional Class A chimney stack. Click a part or use the part list below."
    />
  );
}