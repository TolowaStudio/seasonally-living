import Image from "next/image";
import { VENTING_SHOWCASE } from "@/content/venting-showcase";

export default function VentingInstalledShowcase() {
  const { photorealInstalled } = VENTING_SHOWCASE;

  return (
    <section
      className="section vent-installed-showcase"
      id="installed-showcase"
      style={{ scrollMarginTop: "var(--nav-h)" }}
      aria-labelledby="vent-installed-heading"
    >
      <div className="wrap">
        <span className="kicker">Installed correctly</span>
        <h2 id="vent-installed-heading" className="h-lg" style={{ marginTop: 14, maxWidth: "32ch" }}>
          Class A above the roofline — cap, pipe, collar, and flashing.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "58ch" }}>
          The visible run is only part of the system; everything below the deck still has to meet code. This is the
          finished look we aim for on every install in the valley.
        </p>
        <figure
          className="vent-installed-photo"
          style={{ aspectRatio: `${photorealInstalled.width} / ${photorealInstalled.height}` }}
        >
          <Image
            src={photorealInstalled.image}
            alt={photorealInstalled.alt}
            fill
            sizes="(max-width: 940px) 100vw, min(1100px, 92vw)"
            loading="lazy"
          />
        </figure>
      </div>
    </section>
  );
}