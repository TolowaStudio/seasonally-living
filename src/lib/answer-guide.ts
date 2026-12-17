// SL-86: pure helpers for answer-block guides: validation, publish filter and JSON-LD.
// Relative imports only, so plain-node checks (scripts/check-sl-86-answer-guides.ts) can load it.
import type { AnswerGuide } from "../content/answer-guides.ts";

export const FIRST_SENTENCE_MAX = 240;

/** First sentence of a paragraph (up to the first ". ", "? " or "! " or the end). */
export function firstSentence(text: string): string {
  const t = text.trim();
  const m = t.match(/^[\s\S]*?[.!?](?=\s|$)/);
  return (m ? m[0] : t).trim();
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Problems that would make a guide poor for extraction or bad schema. Empty list = good to publish. */
export function validateAnswerGuide(g: AnswerGuide): string[] {
  const out: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) out.push(msg); };
  need(SLUG.test(g.slug), "slug must be lowercase words joined by hyphens");
  need(g.title.trim().endsWith("?"), "title must be a question");
  need(!!g.kicker.trim(), "kicker is required");
  need(ISO.test(g.publishedAt), "publishedAt must be YYYY-MM-DD");
  if (g.updatedAt) need(ISO.test(g.updatedAt) && g.updatedAt >= g.publishedAt, "updatedAt must be YYYY-MM-DD and not before publishedAt");
  const lead = (label: string, text: string) => {
    const s = firstSentence(text);
    need(s.length > 0, `${label}: answer is empty`);
    need(s.length <= FIRST_SENTENCE_MAX, `${label}: first sentence is ${s.length} chars; lead with a short direct answer (max ${FIRST_SENTENCE_MAX})`);
    need(!/\?$/.test(s), `${label}: first sentence must answer, not ask`);
  };
  lead("page answer", g.answer);
  need(g.sections.length > 0, "at least one question section is required");
  g.sections.forEach((s, i) => {
    need(s.question.trim().endsWith("?"), `section ${i + 1}: heading must be a question`);
    lead(`section ${i + 1}`, s.answer);
  });
  const qs = new Set<string>();
  for (const sec of g.sections) {
    need(!qs.has(sec.question), `section "${sec.question}" is listed twice`);
    qs.add(sec.question);
  }
  const seen = new Set<string>();
  for (const f of g.faqs ?? []) {
    need(f.q.trim().endsWith("?") && !!f.a.trim(), `faq "${f.q}": needs a question ending in "?" and an answer`);
    need(!seen.has(f.q), `faq "${f.q}" is listed twice`);
    seen.add(f.q);
  }
  return out;
}

/** Today as YYYY-MM-DD in the store's time zone (Pacific), so a guide dated for a local day goes live that day. */
export const todayPacific = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** Published = valid and dated on or before `today` (YYYY-MM-DD). Invalid guides are dropped, never half-shown; a slug used twice is dropped entirely. Newest first, slug breaks ties. */
export function publishedAnswerGuides(all: AnswerGuide[], today: string): AnswerGuide[] {
  const count = new Map<string, number>();
  for (const g of all) count.set(g.slug, (count.get(g.slug) ?? 0) + 1);
  return all
    .filter((g) => count.get(g.slug) === 1 && g.publishedAt <= today && validateAnswerGuide(g).length === 0)
    .sort((a, b) => (a.publishedAt === b.publishedAt ? a.slug.localeCompare(b.slug) : a.publishedAt < b.publishedAt ? 1 : -1));
}

/** Where a guide lives. The hub cards, sitemap and template all use this. */
export const answerGuideHref = (slug: string) => `/guides/${slug}`;

export type StoreInfo = { name: string; city: string; state: string; line1: string; phoneDisplay: string };

/** Visible store attribution: the byline above the title and the footer line under the article. */
export const answerGuideByline = (g: AnswerGuide, s: StoreInfo) => `By ${s.name}, ${s.city}`;
export const answerGuideFooter = (s: StoreInfo) => `Written by the team at ${s.name}, ${s.line1}, ${s.city}, ${s.state}. Call ${s.phoneDisplay} or stop by the showroom.`;

export type Attribution = { name: string; legalName?: string };

const normalise = (base: string) => base.replace(/\/$/, "");

/** Article JSON-LD. Author and publisher are the store, linked to the site-wide LocalBusiness by @id. */
export function answerGuideArticleJsonLd(g: AnswerGuide, store: Attribution, baseUrl: string) {
  const base = normalise(baseUrl);
  const url = `${base}${answerGuideHref(g.slug)}`;
  const org = { "@type": "Organization", "@id": `${base}/#business`, name: store.name };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.seo?.description || firstSentence(g.answer),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: g.publishedAt,
    dateModified: g.updatedAt ?? g.publishedAt,
    author: org,
    publisher: org,
    isPartOf: { "@type": "CollectionPage", "@id": `${base}/guides`, name: "Guides" },
  };
}

/** FAQPage JSON-LD, or null when the guide has no FAQs (an empty FAQPage is invalid). */
export function answerGuideFaqJsonLd(g: AnswerGuide) {
  const faqs = (g.faqs ?? []).filter((f) => f.q.trim() && f.a.trim());
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export const estimateMinutes = (g: AnswerGuide) => {
  if (g.readMinutes) return g.readMinutes;
  const words = [g.answer, ...g.sections.flatMap((s) => [s.answer, s.details ?? "", ...(s.bullets ?? [])])].join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
};
