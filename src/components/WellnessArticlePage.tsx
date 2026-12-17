import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Crumbs from "@/components/Crumbs";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { DRAFT_NOTICE, EVIDENCE_KEY, WELLNESS_DISCLAIMER, getWellnessArticle } from "@/content/wellness-articles";
import { getSettings } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, faqJsonLd, socialMeta } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import { isArticleIndexable, isArticleVisible } from "@/lib/wellness-gate";

const visible = (slug: string) => {
  const a = getWellnessArticle(slug);
  return a && isArticleVisible(a, { NODE_ENV: process.env.NODE_ENV, WELLNESS_PREVIEW: process.env.WELLNESS_PREVIEW }) ? a : null;
};

export function wellnessMetadata(slug: string): Metadata {
  const a = visible(slug);
  if (!a) return {};
  return {
    title: a.title,
    description: a.description,
    ...socialMeta({ fullTitle: `${a.title} | ${SITE_TITLE_SUFFIX}`, description: a.description, path: a.path, ogKey: "saunas", ogAlt: "Cal Spas Solara sauna" }),
    robots: isArticleIndexable(a) ? undefined : { index: false, follow: false },
  };
}

export default async function WellnessArticlePage({ slug }: { slug: string }) {
  const a = visible(slug);
  if (!a) notFound();
  const s = await getSettings();
  const base = getSiteUrl();
  const org = { "@type": "Organization", name: s.name, url: base };
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    mainEntityOfPage: `${base}${a.path}`,
    author: org,
    publisher: org,
  };
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <Crumbs path={a.path} leaf={a.title} />
      <JsonLd data={article} />
      <JsonLd data={faqJsonLd(a.faqs)} />
      <article className="section-sm">
        <div className="wrap" style={{ maxWidth: 760 }}>
          {!a.ownerApproved && (
            <p role="note" className="small" style={{ padding: 14, border: "2px solid var(--clay)", borderRadius: 8 }}>
              <strong>{DRAFT_NOTICE}</strong>
            </p>
          )}
          <span className="kicker" style={{ display: "block", marginTop: 18 }}>{a.kicker}</span>
          <h1 className="h-xl" style={{ marginTop: 18 }}>{a.title}</h1>
          <p className="lead" style={{ marginTop: 20 }}>{a.lead}</p>
          <p className="small body-muted" style={{ marginTop: 12 }}>{WELLNESS_DISCLAIMER}</p>
          {a.sections.map((sec) => (
            <section key={sec.heading} style={{ marginTop: 36 }}>
              <h2 className="h-md">{sec.heading}</h2>
              {sec.paragraphs.map((p, i) => (
                <p key={i} className="body-muted" style={{ marginTop: 12 }}>{p}</p>
              ))}
              {sec.evidence && (
                <ul style={{ marginTop: 16, paddingLeft: 0, listStyle: "none", display: "grid", gap: 12 }}>
                  {sec.evidence.map((e) => (
                    <li key={e.claim} className="card" style={{ padding: 16 }}>
                      <span className="eyebrow">Evidence: {e.grade}</span>
                      <p style={{ marginTop: 6 }}>{e.claim}</p>
                      <p className="small body-muted" style={{ marginTop: 4 }}>{e.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <section style={{ marginTop: 36 }}>
            <h2 className="h-md">How we grade evidence</h2>
            <dl style={{ marginTop: 12 }}>
              {Object.entries(EVIDENCE_KEY).map(([g, d]) => (
                <div key={g} style={{ marginTop: 8 }}>
                  <dt><strong>{g}</strong></dt>
                  <dd className="body-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section style={{ marginTop: 36 }}>
            <h2 className="h-md">Questions</h2>
            {a.faqs.map((f) => (
              <div key={f.q} style={{ marginTop: 16 }}>
                <h3 style={{ fontSize: 19, fontWeight: 600 }}>{f.q}</h3>
                <p className="body-muted" style={{ marginTop: 6 }}>{f.a}</p>
              </div>
            ))}
          </section>
          <p style={{ marginTop: 36 }}><Link href="/saunas" className="ul-link" style={{ color: "var(--clay)" }}>See Solara saunas and Cal Aura light panels</Link></p>
        </div>
      </article>
      <CtaBand title={a.cta.title} body={a.cta.body} href="/visit?interest=sauna#book" />
    </main>
  );
}
