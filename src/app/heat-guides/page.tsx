import type { Metadata } from "next";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { HEAT_GUIDES, HEAT_GUIDES_PATH } from "@/content/heat-guides";
import { heatGuidePath } from "@/lib/heat-guides";
import { SITE_TITLE_SUFFIX, breadcrumbJsonLd, socialMeta } from "@/lib/seo";

const TITLE = "Heat buying guides: stoves, inserts and fuel";
const DESC = "Plain answers on wood stove sizing, inserts vs. freestanding stoves, and the real cost and effort of wood, gas, pellet and electric heat.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  ...socialMeta({ fullTitle: `${TITLE} | ${SITE_TITLE_SUFFIX}`, description: DESC, path: HEAT_GUIDES_PATH, ogKey: "fireplaces", ogAlt: TITLE }),
};

export default function HeatGuidesIndex() {
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <JsonLd data={breadcrumbJsonLd([{ name: "Heat buying guides", path: HEAT_GUIDES_PATH }])} />
      <section className="section">
        <div className="wrap narrow">
          <span className="kicker">Fireplaces &amp; stoves</span>
          <h1 className="h-xl" style={{ marginTop: 14 }}>Heat buying guides</h1>
          <p className="lead" style={{ marginTop: 16 }}>{DESC}</p>
          <ul style={{ marginTop: 36, display: "grid", gap: 20 }}>
            {HEAT_GUIDES.map((g) => (
              <li key={g.slug} className="card" style={{ padding: 24 }}>
                <h2 className="h-md"><Link href={heatGuidePath(g.slug)} className="ul-link">{g.title}</Link></h2>
                <p className="body-muted" style={{ marginTop: 10 }}>{g.answer}</p>
                <p className="small body-muted" style={{ marginTop: 10 }}>{g.readMinutes} min read</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </main>
  );
}
