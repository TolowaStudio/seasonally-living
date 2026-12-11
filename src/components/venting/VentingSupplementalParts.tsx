import { ventingSupplementalParts } from "@/content/venting-parts";
import { VentingPartSvg } from "@/components/VentingPartSvg";

/** Firestop and through-the-wall parts — always on the page (not only reduced-motion fallback). */
export default function VentingSupplementalParts() {
  const parts = ventingSupplementalParts();
  return (
    <div className="venting-supplemental wrap" id="venting-supplemental-parts" style={{ marginTop: 48 }}>
      <p className="kicker">Also in the system</p>
      <h3 className="h-md" style={{ marginTop: 14, fontSize: 22 }}>
        Firestop and through-the-wall parts
      </h3>
      <p className="body-muted" style={{ marginTop: 10, maxWidth: 640 }}>
        The ceiling scroll shows the straight-up route. These listed parts still belong in a complete DuraTech plan.
      </p>
      <div className="grid-2" style={{ marginTop: 28 }}>
        {parts.map((part) => (
          <article key={part.id} className="season-card" id={`venting-part-${part.id}`}>
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <div style={{ width: 72, flexShrink: 0 }}>
                <VentingPartSvg id={part.id} active />
              </div>
              <div>
                <h4 className="h-md" style={{ fontSize: 20 }}>{part.officialName}</h4>
                <p className="body-muted" style={{ marginTop: 8 }}>{part.teachingLine}</p>
                <p className="body-muted" style={{ marginTop: 8, fontSize: 14 }}>
                  <strong>What goes wrong:</strong> {part.failureMode}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}