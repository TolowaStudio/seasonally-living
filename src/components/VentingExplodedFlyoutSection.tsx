import VentingExplodedPoster from "@/components/VentingExplodedPoster";

/** Labeled exploded stack poster — standalone after scroll assembly / showcase (SL-92). */
export default function VentingExplodedFlyoutSection() {
  return (
    <section
      className="section vent-exploded-flyout"
      id="explorer"
      style={{ scrollMarginTop: "var(--nav-h)" }}
    >
      <div className="wrap">
        <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--standalone" />
      </div>
    </section>
  );
}