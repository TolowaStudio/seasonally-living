import type { Metadata } from "next";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import Icon from "@/components/Icon";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import RichTitle from "@/components/RichTitle";
import { HERO_ART } from "@/content/heroes";
import { IMG } from "@/content/pages";
import {
  CHECKLIST_ANSWER,
  CHECKLIST_DESC,
  CHECKLIST_FAQ,
  CHECKLIST_GROUPS,
  CHECKLIST_REDFLAGS,
  CHECKLIST_TITLE,
} from "@/content/used-tub-inspection-guide";
import { SITE_TITLE_SUFFIX, absoluteUrl, breadcrumbJsonLd, faqJsonLd, socialMeta } from "@/lib/seo";

// SL-116 (GTM Pillar 5): buyer-side inspection checklist. Copy lives in src/content/pre-owned-checklist.ts.
export const revalidate = 3600;

const PATH = "/pre-owned/inspection-checklist";

export const metadata: Metadata = {
  title: CHECKLIST_TITLE,
  description: CHECKLIST_DESC,
  ...socialMeta({ fullTitle: `${CHECKLIST_TITLE} | ${SITE_TITLE_SUFFIX}`, description: CHECKLIST_DESC, path: PATH, ogKey: "pre-owned", ogAlt: CHECKLIST_TITLE }),
};

export default function InspectionChecklistPage() {
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: CHECKLIST_TITLE,
    description: CHECKLIST_DESC,
    mainEntityOfPage: absoluteUrl(PATH),
    publisher: { "@type": "Organization", name: "Seasonally Living" },
  };
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: CHECKLIST_TITLE,
    description: CHECKLIST_ANSWER,
    step: CHECKLIST_GROUPS.map((g) => ({ "@type": "HowToStep", name: g.title, text: g.items.join(" "), url: `${absoluteUrl(PATH)}#${g.id}` })),
  };
  const crumbs = breadcrumbJsonLd([
    { name: "Pre-owned spas", path: "/pre-owned" },
    { name: "Used hot tub inspection checklist", path: PATH },
  ]);

  return (
    <main>
      <JsonLd data={[article, howTo, faqJsonLd(CHECKLIST_FAQ), crumbs]} />
      <PageHero
        kicker="Pre-owned guide"
        title={<RichTitle t={{ before: "Buying a used hot tub: ", emphasis: "the inspection checklist.", after: "" }} />}
        lead="What to look at, listen for and ask before you pay for a used tub."
        image={IMG.hotTubSnow}
        alt="A hot tub in a snowy forest"
        art={HERO_ART["/pre-owned/inspection-checklist"]}
      >
        <Link href="/pre-owned" className="btn btn-primary btn-lg">See pre-owned spas <Icon name="arrow" size={18} /></Link>
        <Link href="/pre-owned/sell" className="btn btn-lg btn-glass">Sell or trade in</Link>
      </PageHero>

      <section className="section-sm" id="answer">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <span className="kicker">The short answer</span>
          <p className="lead" style={{ marginTop: 16 }} data-answer-block>{CHECKLIST_ANSWER}</p>
          <p className="body-muted" style={{ marginTop: 16 }}>
            This checklist works for any used tub, from any seller. Looking at tubs on our floor?{" "}
            <Link href="/pre-owned" style={{ color: "var(--clay)", fontWeight: 600 }}>Browse pre-owned spas</Link>. Selling one instead?{" "}
            <Link href="/pre-owned/sell" style={{ color: "var(--clay)", fontWeight: 600 }}>Sell or trade in your hot tub</Link>.
          </p>
        </div>
      </section>

      <section className="section-sm bg-bone" id="checklist">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <span className="kicker">The checklist</span>
          <h2 className="h-xl" style={{ marginTop: 18 }}>{CHECKLIST_GROUPS.length} things to check.</h2>
          {CHECKLIST_GROUPS.map((g, i) => (
            <div key={g.id} id={g.id} style={{ marginTop: 40, scrollMarginTop: "var(--nav-h)" }}>
              <h3 className="h-md" style={{ fontSize: 24 }}>{i + 1}. {g.title}</h3>
              <p className="body-muted" style={{ marginTop: 8 }}>{g.why}</p>
              <ul className="list-check" style={{ marginTop: 16 }}>
                {g.items.map((it) => (
                  <li key={it}><Icon name="check" size={16} /> {it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="section-sm" id="red-flags">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <span className="kicker">Walk-away signs</span>
          <h2 className="h-xl" style={{ marginTop: 18 }}>Red flags.</h2>
          <ul className="list-check" style={{ marginTop: 20 }}>
            {CHECKLIST_REDFLAGS.map((r) => (
              <li key={r}><Icon name="check" size={16} /> {r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-sm bg-bone" id="faq" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          <span className="kicker">Questions</span>
          <h2 className="h-xl" style={{ marginTop: 18 }}>Buying a used hot tub.</h2>
          <div className="faq" style={{ marginTop: 36 }}>
            {CHECKLIST_FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Want to see what's on the floor?"
        body="Browse the pre-owned spas at our Wenatchee showroom."
        cta="See pre-owned spas"
        href="/pre-owned#floor"
      />
    </main>
  );
}
