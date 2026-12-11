import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import PageHero from "@/components/PageHero";
import SectionHead from "@/components/SectionHead";
import CtaBand from "@/components/CtaBand";
import RelatedLines from "@/components/RelatedLines";
import RichTitle from "@/components/RichTitle";
import Crumbs from "@/components/Crumbs";
import VentingExplorerSection from "@/components/VentingExplorerSection";
import VentingScrollAssembly from "@/components/VentingScrollAssembly";
import { HERO_ART } from "@/content/heroes";
import { SETTINGS } from "@/content/settings";
import type { VentingContent } from "@/content/types";
import { getPage } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, socialMeta } from "@/lib/seo";

// Content: Sanity document "page-venting" (fallback: src/content/venting-page.ts).
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const c = await getPage<VentingContent>("/venting");
  return {
    title: c.seo.title,
    description: c.seo.description,
    ...socialMeta({
      fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`,
      description: c.seo.description,
      path: "/venting",
      ogKey: "venting",
      ogAlt: c.hero.alt,
    }),
  };
}

export default async function VentingPage() {
  const c = await getPage<VentingContent>("/venting");
  const book = `/visit?interest=${c.interest}#book`;
  const tel = SETTINGS.phoneTel;

  return (
    <main>
      <Crumbs path="/venting" leaf="Venting & chimney" />
      <PageHero
        kicker={c.hero.kicker}
        title={<RichTitle t={c.hero.title} />}
        lead={c.hero.lead}
        image={c.hero.image}
        alt={c.hero.alt}
        position={c.hero.position}
        art={HERO_ART["/venting"]}
      >
        <Link href={book} className="btn btn-primary btn-lg">
          {c.hero.cta} <Icon name="arrow" size={18} />
        </Link>
        <a href={`tel:${tel}`} className="btn btn-lg btn-glass">
          {c.closing.phoneDisplay}
        </a>
      </PageHero>

      <section className="section-sm">
        <div className="wrap">
          <p className="h-md" style={{ fontSize: "clamp(22px, 3vw, 28px)", maxWidth: "48ch" }}>
            {c.tagline.before}
            <em style={{ fontStyle: "normal", color: "var(--clay)", fontWeight: 600 }}>{c.tagline.emphasis}</em>
            {c.tagline.after}
          </p>
        </div>
      </section>

      <section className="section" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap grid-2" style={{ alignItems: "start", gap: 48 }}>
          <div>
            <span className="kicker">{c.hook.kicker}</span>
            <h2 className="h-lg" style={{ marginTop: 14 }}>{c.hook.title}</h2>
            <p className="body-muted" style={{ marginTop: 14 }}>{c.hook.body}</p>
          </div>
          <div>
            <span className="kicker">{c.system.kicker}</span>
            <h2 className="h-lg" style={{ marginTop: 14 }}>{c.system.title}</h2>
            <p className="body-muted" style={{ marginTop: 14 }}>{c.system.body}</p>
          </div>
        </div>
      </section>

      <VentingScrollAssembly />

      <VentingExplorerSection />

      <section className="section-sm bg-bone">
        <div className="wrap">
          <SectionHead kicker={c.connectorExplainer.kicker} title={c.connectorExplainer.title} lead={c.connectorExplainer.body} />
          <div className="grid-2" style={{ marginTop: 40, gap: 28 }}>
            <div className="card" style={{ padding: 28 }}>
              <h3 className="h-md" style={{ fontSize: 20 }}>DVL / DuraBlack connector pipe</h3>
              <p className="body-muted" style={{ marginTop: 12 }}>{c.connectorExplainer.connectorNote}</p>
            </div>
            <div className="card" style={{ padding: 28 }}>
              <h3 className="h-md" style={{ fontSize: 20 }}>Chimney pipe (Class A, insulated)</h3>
              <p className="body-muted" style={{ marginTop: 12 }}>{c.connectorExplainer.classANote}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead kicker={c.failures.kicker} title={c.failures.title} />
          <div className="grid-2" style={{ marginTop: 40, gap: 24 }}>
            {c.failures.items.map((item) => (
              <div key={item.title} className="season-card">
                <Icon name="shield" size={22} style={{ color: "var(--clay)" }} />
                <p className="h-md" style={{ marginTop: 14, fontSize: 22 }}>{item.title}</p>
                <p className="body-muted" style={{ marginTop: 8 }}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm bg-bone" id="counter" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap">
          <SectionHead kicker={c.brands.kicker} title={c.brands.title} lead={c.brands.lead} />
          <ol className="vent-brand-list" style={{ marginTop: 36 }}>
            {c.brands.items.map((b, i) => (
              <li key={b.name} className="card" style={{ padding: "22px 26px", marginBottom: 12 }}>
                <span className="eyebrow">{i === 0 ? "Lead line" : i === c.brands.items.length - 1 ? "Special order" : "On the shelf"}</span>
                <p className="h-md" style={{ marginTop: 8, fontSize: 24 }}>{b.name}</p>
                <p className="body-muted" style={{ marginTop: 8 }}>{b.note}</p>
              </li>
            ))}
          </ol>
          <p className="body-muted" style={{ marginTop: 20 }}>
            <Link href="/hearth-supplies" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
              Hearth & venting supplies
            </Link>{" "}
            — mantels, screens and parts on the shelf with this teaching page linked from the counter.
          </p>
        </div>
      </section>

      <section className="section-sm">
        <div className="wrap">
          <SectionHead kicker={c.faq.kicker} title={c.faq.title} />
          <div className="grid-2" style={{ marginTop: 32, gap: 24 }}>
            {c.faq.items.map((item) => (
              <div key={item.title} className="card" style={{ padding: 28 }}>
                <h3 className="h-md" style={{ fontSize: 20 }}>{item.title}</h3>
                <p className="body-muted" style={{ marginTop: 10 }}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <RelatedLines current="/venting" />
      <CtaBand
        title={c.closing.title}
        body={`${c.closing.body} Call ${c.closing.phoneDisplay}.`}
        cta={c.closing.cta}
        href={book}
      />
    </main>
  );
}