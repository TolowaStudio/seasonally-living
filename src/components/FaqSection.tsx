import JsonLd from "@/components/JsonLd";
import { PAGE_FAQS, fillFaqTokens } from "@/content/page-faqs";
import { faqJsonLd } from "@/lib/seo";
import { addressOf } from "@/lib/site";
import type { SiteSettings } from "@/content/types";

type Contact = Pick<SiteSettings, "address" | "phoneDisplay" | "hours">;


/**
 * SL-85: visible FAQ block + FAQPage JSON-LD for a core page, from one list (src/content/page-faqs.ts).
 * The schema is built from the same strings the <details> render, so Google never sees an answer the page hides.
 */
export default function FaqSection({ pageId, settings }: { pageId: string; settings: Contact }) {
  const block = PAGE_FAQS[pageId];
  if (!block) return null;
  // Tokens come from siteSettings so the FAQ never goes stale against the Studio.
  const contact = { phone: settings.phoneDisplay, address: addressOf(settings), hours: (settings.hours ?? []).map((h) => `${h.days}: ${h.time}`).join("; ") };
  const items = block.items.map((f) => ({ q: f.q, a: fillFaqTokens(f.a, contact) }));
  return (
    <section className="section" id="faq" style={{ scrollMarginTop: "var(--nav-h)" }}>
      <JsonLd data={faqJsonLd(items)} />
      <div className="wrap" style={{ maxWidth: 860 }}>
        <span className="kicker">{block.kicker}</span>
        <h2 className="h-xl" style={{ marginTop: 18 }}>{block.title}</h2>
        <div className="faq" style={{ marginTop: 36 }}>
          {items.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
