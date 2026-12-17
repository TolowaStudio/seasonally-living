import type { Metadata } from "next";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { CLOUDY_WATER, CLOUDY_WATER_PATH, cloudyArticleJsonLd } from "@/content/cloudy-water";
import { absoluteUrl, breadcrumbJsonLd, faqJsonLd, howToJsonLd, ogImagePath, socialMeta, SITE_TITLE_SUFFIX } from "@/lib/seo";
import { getSiteUrl, site } from "@/lib/site";

// SL-88: Pillar 2 flagship guide. Public (not behind the /guides email gate) so it can rank and be quoted.
// Content lives in src/content/cloudy-water.ts.
export const revalidate = 3600;

const c = CLOUDY_WATER;

export const metadata: Metadata = {
  title: c.seo.title,
  description: c.seo.description,
  ...socialMeta({ fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`, description: c.seo.description, path: CLOUDY_WATER_PATH, ogKey: "spa-care", ogAlt: "Clear hot tub water rippling in warm evening light" }),
};

export default function CloudyWaterPage() {
  const url = absoluteUrl(CLOUDY_WATER_PATH);
  const stepName = (id: string) => c.steps.find((s) => s.id === id)!.name;
  const ask = "/visit?interest=hot-tub#book";
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <JsonLd
        data={[
          cloudyArticleJsonLd({ url, image: absoluteUrl(ogImagePath("spa-care")), publisherName: site.name, publisherId: `${absoluteUrl("/")}/#business` }),
          howToJsonLd({ name: c.title, description: c.seo.description, path: CLOUDY_WATER_PATH, baseUrl: getSiteUrl(), steps: c.steps.map((x) => ({ name: x.name, text: x.body })) }),
          faqJsonLd(c.faqs),
          breadcrumbJsonLd([{ name: "Pool & spa care", path: "/spa-care" }, { name: "Cloudy hot tub water", path: CLOUDY_WATER_PATH }]),
        ]}
      />
      <article className="section">
        <div className="wrap" style={{ maxWidth: 780 }}>
          <span className="kicker">{c.kicker}</span>
          <h1 className="h-xl" style={{ marginTop: 18 }}>{c.title}</h1>
          <p className="lead" style={{ marginTop: 16 }}>{c.lead}</p>

          <div id="direct-answer" className="card" style={{ padding: "clamp(22px, 3vw, 32px)", marginTop: 32 }}>
            <p className="eyebrow">{c.directAnswer.label}</p>
            <p style={{ marginTop: 10, fontSize: 18, lineHeight: 1.6 }}>{c.directAnswer.text}</p>
          </div>

          <h2 className="h-lg" style={{ marginTop: 48 }}>What you see, and where to start</h2>
          <div className="card" style={{ padding: 0, marginTop: 18, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr><th style={{ padding: 14 }}>What you see</th><th style={{ padding: 14 }}>Likely cause</th><th style={{ padding: 14 }}>Go to</th></tr>
              </thead>
              <tbody>
                {c.lookup.map((r) => (
                  <tr key={r.step} style={{ borderTop: "1px solid var(--line, rgba(0,0,0,.12))" }}>
                    <td style={{ padding: 14 }}>{r.sees}</td>
                    <td style={{ padding: 14 }}>{r.cause}</td>
                    <td style={{ padding: 14 }}><a href={`#${r.step}`} className="ul-link" style={{ color: "var(--clay)" }}>{stepName(r.step)}</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="body-muted small" style={{ marginTop: 14 }}>Work through the steps in order. Each one is quicker and cheaper than the one after it.</p>

          <ol style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
            {c.steps.map((s, i) => (
              <li key={s.id} id={s.id} style={{ marginTop: 44, scrollMarginTop: "var(--nav-h)" }}>
                <span className="eyebrow">Step {i + 1}</span>
                <h2 className="h-lg" style={{ marginTop: 8 }}>{s.name}</h2>
                <p className="body-muted" style={{ marginTop: 10 }}><strong>What you see:</strong> {s.sees}</p>
                <p style={{ marginTop: 12, lineHeight: 1.7 }}>{s.body}</p>
                <ul className="list-check" style={{ marginTop: 14 }}>
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </li>
            ))}
          </ol>

          <section id="faq" style={{ marginTop: 64 }}>
            <h2 className="h-lg">Cloudy hot tub water: common questions</h2>
            <div style={{ marginTop: 18, display: "grid", gap: 22 }}>
              {c.faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="h-md" style={{ fontSize: 20 }}>{f.q}</h3>
                  <p className="body-muted" style={{ marginTop: 8, lineHeight: 1.7 }}>{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="small body-muted" style={{ marginTop: 40 }}>
            General guidance only. Your spa&apos;s owner&apos;s manual and your chemical labels win wherever they differ. More at <Link href="/spa-care" className="ul-link" style={{ color: "var(--clay)" }}>Pool &amp; spa care</Link>.
          </p>
        </div>
      </article>
      <CtaBand title={c.counter.title} body={c.counter.body} cta={c.counter.cta} href={ask} />
    </main>
  );
}
