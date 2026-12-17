// JSON-LD for /pre-owned/inspection-checklist. No imports, so plain-node checks can load it.
import { faqJsonLd } from "./faq-jsonld.ts";

type Group = { id: string; title: string; items: readonly string[] };

export function inspectionChecklistJsonLd(o: {
  url: string;
  title: string;
  description: string;
  answer: string;
  groups: readonly Group[];
  faq: readonly { q: string; a: string }[];
  crumbs: unknown;
}) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: o.title,
      description: o.description,
      mainEntityOfPage: o.url,
      publisher: { "@type": "Organization", name: "Seasonally Living" },
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: o.title,
      description: o.answer,
      step: o.groups.map((g) => ({ "@type": "HowToStep", name: g.title, text: g.items.join(" "), url: `${o.url}#${g.id}` })),
    },
    faqJsonLd(o.faq),
    o.crumbs,
  ];
}
