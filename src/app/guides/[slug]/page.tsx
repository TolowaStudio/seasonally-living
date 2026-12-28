import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/Icon";
import NoteForm from "@/components/NoteForm";
import AnswerGuideArticle from "@/components/AnswerGuideArticle";
import JsonLd from "@/components/JsonLd";
import { ANSWER_GUIDES } from "@/content/answer-guides";
import { firstSentence, publishedAnswerGuides, todayPacific } from "@/lib/answer-guide";
import { getGuide, getSettings } from "@/lib/sanity";
import { getSiteUrl } from "@/lib/site";
import { articleJsonLd } from "@/lib/seo";

// SL-86: an open answer-block guide wins over a lead-magnet guide with the same slug.
const answerGuide = (slug: string) => publishedAnswerGuides(ANSWER_GUIDES, todayPacific()).find((a) => a.slug === slug);

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const a = answerGuide(slug);
  if (a) {
    const description = a.seo?.description || firstSentence(a.answer);
    return { title: a.seo?.title || a.title, description, alternates: { canonical: `/guides/${a.slug}` }, openGraph: { type: "article", title: a.seo?.title || a.title, description, publishedTime: a.publishedAt, modifiedTime: a.updatedAt } };
  }
  const g = await getGuide(slug);
  if (!g) return {};
  return { title: g.seo?.title || g.title, description: g.seo?.description || g.summary };
}

// The landing page shows what the guide covers; the full guide sits behind the email confirmation.
export default async function GuideLanding({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const a = answerGuide(slug);
  if (a) return <AnswerGuideArticle guide={a} />;
  const [g, settings] = await Promise.all([getGuide(slug), getSettings()]);
  if (!g) notFound();
  const book = `/visit?interest=${g.interest}&utm_source=site&utm_medium=guide&utm_campaign=${g.slug}`;
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <JsonLd
        data={articleJsonLd({
          headline: g.title,
          description: g.seo?.description || g.summary,
          path: `/guides/${g.slug}`,
          datePublished: g.publishedAt,
          dateModified: g.updatedAt ?? g.publishedAt,
          publisher: { name: settings.name }, baseUrl: getSiteUrl(),
        })}
      />
      <section className="section">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <div>
            <span className="kicker">{g.kicker} · Free guide</span>
            <h1 className="h-xl" style={{ marginTop: 18 }}>{g.title}</h1>
            <p className="lead" style={{ marginTop: 16 }}>{g.summary}</p>
            <ul className="list-check" style={{ marginTop: 26 }}>
              {g.gives.map((x) => (
                <li key={x}><Icon name="check" size={16} /> {x}</li>
              ))}
            </ul>
            <p className="small body-muted" style={{ marginTop: 22 }}>About {g.readMinutes} minutes to read.</p>
          </div>
          <div>
            <div className="card" style={{ padding: "clamp(24px, 4vw, 40px)" }}>
              <h2 className="h-md" style={{ marginBottom: 16 }}>Where should we send it?</h2>
              <NoteForm compact guide={g.slug} guideTitle={g.title} submitLabel="Send me the guide" />
            </div>
            <p className="body-muted" style={{ marginTop: 22 }}>
              Rather talk to a person?{" "}
              <Link href={book} className="ul-link" style={{ color: "var(--clay)" }}>Visit the showroom</Link> or call (509) 667-8833.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
