import Image from "next/image";
import { VENTING_PHOTOREAL_INSTALLED_ALT, VENTING_PHOTOREAL_INSTALLED_ID } from "@/lib/sl-90-venting-renders";

export default function VentingInstalledShowcase() {
  return (
    <section className="section" id="installed-class-a" aria-labelledby="venting-installed-heading">
      <div className="wrap">
        <span className="kicker">Above the roofline</span>
        <h2 id="venting-installed-heading" className="h-lg" style={{ marginTop: 14, maxWidth: "28ch" }}>
          What a Class A install looks like in the field.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          A DuraTech Class A system through a composition-shingle roof — chimney cap, pipe, storm collar,
          and flashing sealed above the roofline so weather stays outside the chase.
        </p>
        <figure className="venting-installed-figure" style={{ marginTop: 32 }}>
          <div className="photo venting-installed-photo" style={{ aspectRatio: "16 / 10", position: "relative" }}>
            <Image
              src={VENTING_PHOTOREAL_INSTALLED_ID}
              alt={VENTING_PHOTOREAL_INSTALLED_ALT}
              fill
              sizes="(max-width: 940px) 100vw, min(1200px, 92vw)"
            />
          </div>
          <figcaption className="small body-muted" style={{ marginTop: 12 }}>
            DuraTech Class A chimney components above the roofline: chimney cap, insulated chimney pipe,
            storm collar, and roof flashing.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}