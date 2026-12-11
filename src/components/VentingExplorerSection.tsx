"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import VentingExplodedPoster from "@/components/VentingExplodedPoster";
import { VENTING_PARTS_BY_ORDER } from "@/content/venting-parts";
import {
  getClientHydratedServerSnapshot,
  getClientHydratedSnapshot,
  probeWebglAvailable,
  subscribeClientHydrated,
} from "@/lib/webgl-probe";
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

function subscribeWebgl() {
  return () => {};
}

function getWebglSnapshot() {
  return probeWebglAvailable();
}

function getWebglServerSnapshot() {
  return false;
}

function ExplorerVisual({
  webglProbed,
  canWebgl,
  selectedId,
  onSelect,
  explode,
}: {
  webglProbed: boolean;
  canWebgl: boolean;
  selectedId: ReturnType<typeof useVentingExplorerState>["selectedId"];
  onSelect: ReturnType<typeof useVentingExplorerState>["setSelectedId"];
  explode: number;
}) {
  if (!webglProbed) {
    return (
      <div className="vent-explorer-visual-stack">
        <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--fallback" />
        <div className="vent-explorer-canvas vent-explorer-canvas--loading" aria-busy="true">
          <p className="body-muted">Loading interactive explorer…</p>
        </div>
      </div>
    );
  }

  if (!canWebgl) {
    return <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--fallback" />;
  }

  return (
    <div className="vent-explorer-visual-stack">
      <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--inline" />
      <VentingChimneyExplorer selectedId={selectedId} onSelect={onSelect} explode={explode} />
    </div>
  );
}

export default function VentingExplorerSection() {
  const clientReady = useSyncExternalStore(
    subscribeClientHydrated,
    getClientHydratedSnapshot,
    getClientHydratedServerSnapshot,
  );
  const canWebgl = useSyncExternalStore(subscribeWebgl, getWebglSnapshot, getWebglServerSnapshot);
  const { selectedId, setSelectedId, explode, setExplode } = useVentingExplorerState();

  const webglProbed = clientReady;
  const staticFallback = webglProbed && !canWebgl;

  return (
    <section
      className="section vent-explorer"
      id="explorer"
      style={{ scrollMarginTop: "var(--nav-h)" }}
      aria-labelledby="vent-explorer-heading"
    >
      <div className="wrap">
        <span className="kicker">Explore the stack</span>
        <h2 id="vent-explorer-heading" className="h-lg" style={{ marginTop: 14, maxWidth: "28ch" }}>
          {staticFallback ? "Tap a part to learn what it does." : "Spin it, explode it, tap any part."}
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "54ch" }}>
          {staticFallback
            ? "Same twelve DuraTech parts as above. Use the exploded diagram and the part list — teaching copy still comes from our parts sheet."
            : "Same twelve listed DuraTech parts as above — drag to orbit, pinch or scroll to zoom, use Explode to see separation along the stack axis. Built for the front-counter monitor and your phone."}
        </p>

        <div className="vent-explorer-layout">
          <div className="vent-explorer-side">
            {webglProbed && canWebgl ? (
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
                  disabled={!canWebgl}
                />
              </label>
            ) : null}
            <VentingExplorerTeachingCard partId={selectedId} />
          </div>
          <ExplorerVisual
            webglProbed={webglProbed}
            canWebgl={canWebgl}
            selectedId={selectedId}
            onSelect={setSelectedId}
            explode={explode}
          />
        </div>

        {(webglProbed && canWebgl) || staticFallback ? (
          <p
            className="small body-muted vent-explorer-hint"
            role={staticFallback ? "status" : undefined}
          >
            {webglProbed && canWebgl
              ? "Drag to orbit · Scroll or pinch to zoom · Click the model or a part name below"
              : "Interactive 3D is unavailable here — use the labeled poster above and the part list below."}
          </p>
        ) : null}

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