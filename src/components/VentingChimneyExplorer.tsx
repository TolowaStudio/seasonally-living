"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { VentingPartId } from "@/content/venting-parts";
import {
  buildPartGroup,
  explodeSpacing,
  PART_HEIGHT,
  refitExploredStackCamera,
  restOffsets,
  stackPartIds,
  ventingExplorerCameraFovDeg,
  ventingPartRenderMaterial,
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

function applyFitToStack(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  aspect: number,
  explodeT: number,
  preserveViewDirection: boolean,
) {
  const fit = refitExploredStackCamera({
    cameraPosition: camera.position,
    target: controls.target,
    aspect,
    explodeT,
    preserveViewDirection,
  });
  controls.target.copy(fit.target);
  camera.position.copy(fit.cameraPosition);
  controls.minDistance = fit.distance * 0.45;
  controls.maxDistance = fit.distance * 2.4;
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
    scene.background = new THREE.Color(0x141210);

    const camera = new THREE.PerspectiveCamera(ventingExplorerCameraFovDeg, width / height, 0.1, 80);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xe8e4dc, 0x1a1816, 0.55);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff8f0, 1.35);
    key.position.set(4.5, 7, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 24;
    key.shadow.bias = -0.0002;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc9a86c, 0.42);
    fill.position.set(-3.5, 2.5, -2.5);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x8ab4d4, 0.28);
    rim.position.set(-1, 4, 4);
    scene.add(rim);

    const shadowFloor = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f0e0c, roughness: 0.92, metalness: 0.05 }),
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -3.35;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const groups = new Map<VentingPartId, THREE.Group>();
    const stack = new THREE.Group();
    for (const id of stackPartIds()) {
      const g = buildPartGroup(id, ventingPartRenderMaterial(id));
      groups.set(id, g);
      stack.add(g);
      g.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) mesh.castShadow = true;
      });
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
      pmrem.dispose();
      envTex.dispose();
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