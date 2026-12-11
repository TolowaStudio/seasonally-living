"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { VENTING_PARTS_BY_ORDER } from "@/content/venting-parts";
import {
  useVentingExplorerState,
  VentingExplorerTeachingCard,
} from "@/components/VentingExplorerUi";

const VentingChimneyExplorer = dynamic(() => import("@/components/VentingChimneyExplorer"), {
  ssr: false,
  loading: () => (
    <div className="vent-explorer-canvas vent-explorer-canvas--loading" aria-busy="true">
      <p className="body-muted">Loading 3D chimney explorer…</p>
    </div>
  ),
});

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function subscribeWebgl() {
  return () => {};
}

function getWebglSnapshot() {
  return webglAvailable();
}

function getWebglServerSnapshot() {
  return false;
}

export default function VentingExplorerSection() {
  const canWebgl = useSyncExternalStore(subscribeWebgl, getWebglSnapshot, getWebglServerSnapshot);
  const { selectedId, setSelectedId, explode, setExplode } = useVentingExplorerState();

  if (!canWebgl) {
    return null;
  }

  return (
    <section
      className="section vent-explorer"
      id="explorer"
      style={{ scrollMarginTop: "var(--nav-h)" }}
      aria-labelledby="vent-explorer-heading"
    >
      <div className="wrap">
        <span className="kicker">Explore the stack</span>
        <h2 id="vent-explorer-heading" className="h-lg" style={{ marginTop: 14, maxWidth: "24ch" }}>
          Spin it, explode it, tap any part.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "54ch" }}>
          Same twelve listed DuraTech parts as above — drag to orbit, pinch or scroll to zoom, use Explode to see
          separation along the stack axis. Built for the front-counter monitor and your phone.
        </p>

        <div className="vent-explorer-layout">
          <div className="vent-explorer-side">
            <label className="vent-explorer-explode" htmlFor="vent-explode-range">
              <span className="h-md" style={{ fontSize: 18 }}>
                Explode
              </span>
              <input
                id="vent-explode-range"
                type="range"
                min={0}
                max={100}
                value={Math.round(explode * 100)}
                onChange={(e) => setExplode(Number(e.target.value) / 100)}
                className="vent-explorer-slider"
              />
            </label>
            <VentingExplorerTeachingCard partId={selectedId} />
          </div>
          <VentingChimneyExplorer selectedId={selectedId} onSelect={setSelectedId} explode={explode} />
        </div>

        <p className="small body-muted vent-explorer-hint">
          Drag to orbit · Scroll or pinch to zoom · Click the model or a part name below
        </p>

        <div className="vent-explorer-parts">
          {VENTING_PARTS_BY_ORDER.map((part) => {
            const active = part.id === selectedId;
            return (
              <button
                key={part.id}
                type="button"
                className={`vent-explorer-part-btn${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setSelectedId(part.id)}
              >
                <span className="vent-explorer-part-order">{String(part.stackOrder).padStart(2, "0")}</span>
                <span className="vent-explorer-part-name">{part.officialName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
