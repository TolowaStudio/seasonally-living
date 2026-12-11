"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useSyncExternalStore } from "react";
import { VENTING_SHOWCASE } from "@/content/venting-showcase";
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

function VentingExplodedPoster({ prominent }: { prominent: boolean }) {
  const { explodedFlyouts } = VENTING_SHOWCASE;
  return (
    <figure className={`vent-explorer-poster${prominent ? " vent-explorer-poster--primary" : ""}`}>
      <div
        className="vent-explorer-poster-frame"
        style={{ aspectRatio: `${explodedFlyouts.width} / ${explodedFlyouts.height}` }}
      >
        <Image
          src={explodedFlyouts.image}
          alt={explodedFlyouts.alt}
          fill
          sizes={
            prominent
              ? "(max-width: 900px) 100vw, min(720px, 92vw)"
              : "(max-width: 900px) 100vw, min(640px, 58vw)"
          }
          loading="lazy"
        />
      </div>
      <figcaption className="small body-muted vent-explorer-poster-caption">
        Exploded reference — same twelve parts as the scroll diagram. Print-friendly when 3D is unavailable.
      </figcaption>
    </figure>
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
  const mount3d = webglProbed && canWebgl;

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
            {!webglProbed ? (
              <p className="body-muted small" aria-busy="true">
                Loading interactive explorer…
              </p>
            ) : canWebgl ? (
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
            ) : (
              <p className="body-muted small">
                Interactive 3D needs WebGL. Use the exploded diagram and the part list below — same teaching content.
              </p>
            )}
            <VentingExplorerTeachingCard partId={selectedId} />
          </div>
          <div className={`vent-explorer-visuals${staticFallback ? " vent-explorer-visuals--static" : ""}`}>
            {!webglProbed ? (
              <div className="vent-explorer-canvas vent-explorer-canvas--loading" aria-busy="true">
                <p className="body-muted">Loading interactive explorer…</p>
              </div>
            ) : mount3d ? (
              <VentingChimneyExplorer selectedId={selectedId} onSelect={setSelectedId} explode={explode} />
            ) : null}
            <VentingExplodedPoster prominent={staticFallback} />
          </div>
        </div>

        {webglProbed && canWebgl ? (
          <p className="small body-muted vent-explorer-hint">
            Drag to orbit · Scroll or pinch to zoom · Click the model or a part name below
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