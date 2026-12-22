// JSON-LD for the Pillar 3 heat guides (SL-115): Article + FAQPage, built from src/content/heat-guides.ts. Pure, no I/O.
import { HEAT_GUIDES_PATH, type HeatGuide } from "@/content/heat-guides";
import { absoluteUrl, cloudinaryUrl, faqJsonLd } from "@/lib/seo";

export const heatGuidePath = (slug: string) => `${HEAT_GUIDES_PATH}/${slug}`;

export function heatGuideArticleJsonLd(g: HeatGuide, publisher: { name: string; url: string }) {
  const org = { "@type": "Organization", name: publisher.name, url: publisher.url };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    datePublished: g.published,
    dateModified: g.modified,
    mainEntityOfPage: absoluteUrl(heatGuidePath(g.slug)),
    image: [cloudinaryUrl("seasonally-living/hero/fireplaces", "f_auto,q_auto,w_1600")],
    author: org,
    publisher: org,
  };
}

export const heatGuideFaqJsonLd = (g: HeatGuide) => faqJsonLd(g.faq);
