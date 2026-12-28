import { visitHref } from "@/lib/visit-copy";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CtaBand from "@/components/CtaBand";
import Icon from "@/components/Icon";
import JsonLd from "@/components/JsonLd";
import { HEAT_GUIDES, HEAT_GUIDES_PATH, getHeatGuide } from "@/content/heat-guides";
import { heatGuideArticleJsonLd, heatGuideFaqJsonLd, heatGuidePath } from "@/lib/heat-guides";
import { SITE_TITLE_SUFFIX, breadcrumbJsonLd, socialMeta } from "@/lib/seo";
import { getSiteUrl, site } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => HEAT_GUIDES.map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getHeatGuide((await params).slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    ...socialMeta({ fullTitle: `${g.title} | ${SITE_TITLE_SUFFIX}`, description: g.description, path: heatGuidePath(g.slug), ogKey: "fireplaces", ogAlt: g.title }),
  };
}

export default async function HeatGuidePage({ params }: Props) {
  const g = getHeatGuide((await params).slug);
  if (!g) notFound();
  const related = g.related.map((s) => getHeatGuide(s)).filter((x) => !!x);
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <JsonLd
        data={[
          heatGuideArticleJsonLd(g, { name: site.name, url: getSiteUrl() }),
          heatGuideFaqJsonLd(g),
          breadcrumbJsonLd([
            { name: "Heat buying guides", path: HEAT_GUIDES_PATH },
            { name: g.short, path: heatGuidePath(g.slug) },
          ]),
        ]}
      />
      <article className="section">
        <div className="wrap narrow">
          <Link href={HEAT_GUIDES_PATH} className="small body-muted">&larr; All heat buying guides</Link>
          <span className="kicker" style={{ display: "block", marginTop: 24 }}>Fireplaces &amp; stoves · Buying guide · {g.readMinutes} min read</span>
          <h1 className="h-xl" style={{ marginTop: 14 }}>{g.title}</h1>

          <section className="card" aria-label="The short answer" style={{ padding: "clamp(20px, 3vw, 32px)", marginTop: 28 }}>
            <p className="kicker">The short answer</p>
            <p className="lead" style={{ marginTop: 10 }}>{g.answer}</p>
            <ul className="list-check" style={{ marginTop: 18 }}>
              {g.glance.map((x) => (
                <li key={x}><Icon name="check" size={16} /> {x}</li>
              ))}
            </ul>
          </section>

          {g.sections.map((s) => (
            <section key={s.heading} style={{ marginTop: 44 }}>
              <h2 className="h-lg">{s.heading}</h2>
              {s.body.split("\n\n").map((p) => (
                <p key={p} className="body-muted" style={{ marginTop: 14 }}>{p}</p>
              ))}
              {s.bullets && (
                <ul className="list-check" style={{ marginTop: 18 }}>
                  {s.bullets.map((b) => (
                    <li key={b}><Icon name="check" size={16} /> {b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section id="faq" style={{ marginTop: 56 }}>
            <h2 className="h-lg">Questions people ask</h2>
            <div className="faq" style={{ marginTop: 20 }}>
              {g.faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {related.length > 0 && (
            <nav aria-label="Related guides" style={{ marginTop: 48 }}>
              <p className="kicker">Keep reading</p>
              <ul style={{ marginTop: 12, display: "grid", gap: 8 }}>
                {related.map((r) => (
                  <li key={r.slug}><Link href={heatGuidePath(r.slug)} className="ul-link">{r.title}</Link></li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </article>
      <CtaBand title={g.closing.title} body={g.closing.body} cta={g.closing.cta} href={visitHref(g.closing.cta, "interest=hearth")} />
    </main>
  );
}
