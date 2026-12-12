"use client";

import dynamic from "next/dynamic";
import VentingExplodedPoster from "@/components/VentingExplodedPoster";

const VentingLayeredExplorer = dynamic(() => import("@/components/VentingLayeredExplorer"), {
  ssr: false,
  loading: () => (
    <div className="vent-explorer-canvas vent-explorer-canvas--loading" aria-busy="true">
      <p className="body-muted">Loading layered chimney explorer…</p>
    </div>
  ),
});

/** Layered photoreal chimney explorer with no-JS exploded poster fallback (SL-93). */
export default function VentingExplodedFlyoutSection() {
  return (
    <section
      className="section vent-explorer vent-exploded-flyout"
      id="explorer"
      style={{ scrollMarginTop: "var(--nav-h)" }}
      aria-labelledby="vent-explorer-heading"
    >
      <div className="wrap">
        <span className="kicker">Explore the stack</span>
        <h2 id="vent-explorer-heading" className="h-lg" style={{ marginTop: 14, maxWidth: "26ch" }}>
          Explode a real roof install — part by part.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "54ch" }}>
          Same twelve listed DuraTech parts as above. Slide to separate the stack along the chimney axis on the
          photoreal roof scene we use at the counter.
        </p>

        <div className="vent-explorer-poster--noscript-fallback">
          <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--fallback" />
        </div>
        <VentingLayeredExplorer />
      </div>
    </section>
  );
}