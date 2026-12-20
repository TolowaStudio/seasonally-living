import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import type { AnswerGuide } from "@/content/answer-guides";
import { answerGuideArticleJsonLd, answerGuideByline, answerGuideFaqJsonLd, answerGuideFooter, estimateMinutes } from "@/lib/answer-guide";
import { breadcrumbJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/sanity";
import { getSiteUrl } from "@/lib/site";

const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const paras = (t?: string) => (t ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** The reusable answer-block article: question headings, direct answer first, specifics after, store byline, Article + FAQPage JSON-LD. */
export default async function AnswerGuideArticle({ guide: g }: { guide: AnswerGuide }) {
  const s = await getSettings();
  const store = { name: s.name, city: s.address.city, state: s.address.state, line1: s.address.line1, phoneDisplay: s.phoneDisplay };
  const ld = [
    answerGuideArticleJsonLd(g, { name: s.name }, getSiteUrl()),
    answerGuideFaqJsonLd(g),
    breadcrumbJsonLd([{ name: "Guides", path: "/guides" }, { name: g.title, path: `/guides/${g.slug}` }]),
  ].filter(Boolean);
  const faqs = (g.faqs ?? []).filter((f) => f.q.trim() && f.a.trim());
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <JsonLd data={ld} />
      <article className="section-sm">
        <div className="wrap-narrow">
          <Link href="/guides" className="small body-muted">&larr; All guides</Link>
          <p className="jr-meta" style={{ marginTop: 28 }}>
            {g.kicker} · {answerGuideByline(g, store)} · {g.updatedAt && g.updatedAt !== g.publishedAt ? `Updated ${fmt(g.updatedAt)}` : fmt(g.publishedAt)} · {estimateMinutes(g)} min read
          </p>
          <h1 className="h-xl" style={{ marginTop: 14 }}>{g.title}</h1>
          <p className="lead" style={{ marginTop: 18 }}>{g.answer}</p>
          {g.sections.map((sec) => (
            <section key={sec.question} style={{ marginTop: 44 }}>
              <h2 className="h-md">{sec.question}</h2>
              <p style={{ marginTop: 12, fontWeight: 600 }}>{sec.answer}</p>
              {paras(sec.details).map((p) => <p key={p} className="body-muted" style={{ marginTop: 12 }}>{p}</p>)}
              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="list-check" style={{ marginTop: 14 }}>
                  {sec.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </section>
          ))}
          {faqs.length > 0 && (
            <section style={{ marginTop: 56 }}>
              <h2 className="h-md">Quick answers</h2>
              <div style={{ marginTop: 20, display: "grid" }}>
                {faqs.map((f) => (
                  <details key={f.q} style={{ borderTop: "1px solid var(--line)", padding: "18px 0" }}>
                    <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 18 }}>{f.q}</summary>
                    <p className="body-muted" style={{ marginTop: 10 }}>{f.a}</p>
                  </details>
                ))}
                <div style={{ borderTop: "1px solid var(--line)" }} />
              </div>
            </section>
          )}
          <p className="small body-muted" style={{ marginTop: 40 }}>{answerGuideFooter(store)}</p>
        </div>
      </article>
      <CtaBand title="Questions about your own place?" body="Bring a photo, or just call. We're happy to talk it through." />
    </main>
  );
}
