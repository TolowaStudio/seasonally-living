import VentingExplodedPoster from "@/components/VentingExplodedPoster";

/** Static exploded flyout poster at #explorer (SL-97; interactive layered explorer removed). */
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
          The full install, labeled part by part.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "54ch" }}>
          Same twelve listed DuraTech parts as above — the exploded diagram we keep at the venting counter, with every
          official name in listed order.
        </p>

        <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--standalone vent-exploded-flyout-poster" />
      </div>
    </section>
  );
}