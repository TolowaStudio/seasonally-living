// SL-110: Article and HowTo JSON-LD builders. Pure (no site imports) so the check script can run them.

/** schema.org Article for a guide / teaching page. Dates must be real content dates (SL-110). */
export function articleJsonLd(a: {
  headline: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
  publisher: { name: string };
  /** Absolute site base, e.g. https://www.seasonallyliving.com */
  baseUrl: string;
}) {
  const org = { "@type": "Organization", name: a.publisher.name, url: a.baseUrl };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.headline,
    description: a.description,
    mainEntityOfPage: `${a.baseUrl}${a.path}`,
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    ...(a.dateModified ? { dateModified: a.dateModified } : {}),
    author: org,
    publisher: org,
  };
}

/** schema.org HowTo. Only for a genuine ordered sequence of steps; returns null for fewer than two. */
export function howToJsonLd(h: { name: string; description: string; path: string; baseUrl: string; steps: { name: string; text: string }[] }) {
  if (h.steps.length < 2) return null;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: h.name,
    description: h.description,
    url: `${h.baseUrl}${h.path}`,
    step: h.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text })),
  };
}

