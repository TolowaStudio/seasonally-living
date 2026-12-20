import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import PageHero from "@/components/PageHero";
import { HERO_ART } from "@/content/heroes";
import SectionHead from "@/components/SectionHead";
import CtaBand from "@/components/CtaBand";
import RelatedLines from "@/components/RelatedLines";
import RichTitle from "@/components/RichTitle";
import Crumbs from "@/components/Crumbs";
import FaqSection from "@/components/FaqSection";
import { getPage, getSettings } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, socialMeta } from "@/lib/seo";
import type { ServiceContent } from "@/content/types";

// Content: Sanity document "page-service" (fallback: src/content/pages.ts).
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const c = await getPage<ServiceContent>("/service");
  return { title: c.seo.title, description: c.seo.description, ...socialMeta({ fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`, description: c.seo.description, path: "/service", ogKey: "service", ogAlt: c.hero.alt }) };
}

export default async function ServicePage() {
  const [c, settings] = await Promise.all([getPage<ServiceContent>("/service"), getSettings()]);
  const book = "/visit?interest=venting#book";
  return (
    <main>
      <Crumbs path="/service" />
      <PageHero kicker={c.hero.kicker} title={<RichTitle t={c.hero.title} />} lead={c.hero.lead} image={c.hero.image} alt={c.hero.alt} position={c.hero.position} art={HERO_ART["/service"]}>
        <Link href={book} className="btn btn-primary btn-lg">{c.hero.cta} <Icon name="arrow" size={18} /></Link>
        <Link href="/hearth-supplies" className="btn btn-lg btn-glass">{c.hero.secondaryCta}</Link>
      </PageHero>
      <section className="section">
        <div className="wrap">
          <SectionHead kicker={c.services.kicker} title={c.services.title} />
          <div className="grid-3" style={{ marginTop: 52 }}>
            {c.services.items.map((s) => (
              <div key={s.title} className="card" style={{ padding: 30 }}>
                <Icon name={s.icon} size={24} style={{ color: "var(--clay)" }} />
                <h3 className="h-md" style={{ marginTop: 16, fontSize: 22 }}>{s.title}</h3>
                <p className="body-muted" style={{ marginTop: 10 }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <FaqSection pageId="/service" settings={settings} />
      <RelatedLines current="/service" />
      <CtaBand title={c.closing.title} body={c.closing.body} cta={c.closing.cta} href={book} />
    </main>
  );
}
