import { showroomMapEmbedUrl } from "@/lib/showroom-map";

const MAP_LABEL = "Interactive map: Seasonally Living showroom at 1407 Maiden Ln, Wenatchee";

/** Lazy-loaded Google Maps embed (no API key) for the showroom pin (SL-103). */
export default function ShowroomMapEmbed() {
  return (
    <div
      className="showroom-map"
      style={{
        marginTop: 28,
        width: "100%",
        aspectRatio: "4 / 3",
        position: "relative",
        overflow: "hidden",
        borderRadius: "var(--r-md, 8px)",
        border: "1px solid var(--line, rgba(0,0,0,.08))",
      }}
    >
      <iframe
        src={showroomMapEmbedUrl}
        title={MAP_LABEL}
        aria-label={MAP_LABEL}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}