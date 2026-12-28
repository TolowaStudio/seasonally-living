import { visitHref } from "@/lib/visit-copy";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import PageHero from "./PageHero";
import SectionHead from "./SectionHead";
import CtaBand from "./CtaBand";
import NoteForm from "./NoteForm";
import RelatedLines from "./RelatedLines";
import RichTitle from "./RichTitle";
import { HERO_ART } from "@/content/heroes";
import Crumbs from "./Crumbs";
import FaqSection from "./FaqSection";
import { getPage, getSettings } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, socialMeta } from "@/lib/seo";
import type { LineContent } from "@/content/types";

/** "/fireplaces/gas" -> "fireplaces-gas" (the /og/<key> share image). */
export const ogKeyOf = (pageId: string) => (pageId === "/" ? "home" : pageId.replace(/^\//, "").replace(/\//g, "-"));

export async function lineMetadata(pageId: string): Promise<Metadata> {
  const c = await getPage<LineContent>(pageId);
  return {
    title: c.seo.title,
    description: c.seo.description,
    ...socialMeta({ fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`, description: c.seo.description, path: pageId, ogKey: ogKeyOf(pageId), ogAlt: c.hero.alt }),
  };
}

/** Renders a product-line page from its Sanity document (falls back to src/content/pages.ts). */
export default async function LinePage({ pageId, afterHero }: { pageId: string; afterHero?: React.ReactNode }) {
  const [{ interest, hero, points, models, feature, magnet, closing, quickLinks }, settings] = await Promise.all([getPage<LineContent>(pageId), getSettings()]);
  const book = visitHref(hero.cta, `interest=${interest}`);
  return (
    <main>
      <Crumbs path={pageId} />
      <PageHero kicker={hero.kicker} title={<RichTitle t={hero.title} />} lead={hero.lead} image={hero.image} alt={hero.alt} position={hero.position} art={HERO_ART[pageId]}>
        <Link href={book} className="btn btn-primary btn-lg">{hero.cta} <Icon name="arrow" size={18} /></Link>
        <a href="#more" className="btn btn-lg btn-glass">
          Learn more
        </a>
      </PageHero>

      {afterHero}

      <section className="section" id="more" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap">
          <SectionHead kicker={points.kicker} title={points.title} lead={points.lead} />
          <div className="grid-3" style={{ marginTop: 52 }}>
            {points.items.map((p, i) => (
              <div key={p.title} className="season-card">
                <span className="index" style={{ fontSize: 40 }}>{String(i + 1).padStart(2, "0")}</span>
                <p className="h-md" style={{ marginTop: 14, fontSize: 22 }}>{p.title}</p>
                <p className="body-muted" style={{ marginTop: 8 }}>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {models && models.items?.some((m) => m.name) && (
        <section className="section-sm" id={pageId === "/hot-tubs" ? "therapy" : undefined} style={{ paddingTop: 0, scrollMarginTop: pageId === "/hot-tubs" ? "var(--nav-h)" : undefined }}>
          <div className="wrap">
            <SectionHead kicker={models.kicker} title={models.title} lead={models.lead} />
            <div className={models.items.length === 2 ? "grid-2" : "grid-3"} style={{ marginTop: 40 }}>
              {models.items.filter((m) => m.name).map((m) => (
                <article key={m.name} className={`card${m.image ? " brand-model" : ""}`} style={{ padding: m.image ? 0 : 30 }}>
                  {m.image && (
                    <div className="brand-model-photo">
                      <Image src={m.image} alt={m.alt ?? m.name} fill sizes="(max-width: 640px) 100vw, (max-width: 940px) 50vw, 33vw" />
                    </div>
                  )}
                  <div style={{ padding: m.image ? 24 : 0 }}>
                  {m.tag && <span className="eyebrow">{m.tag}</span>}
                  <h3 className="h-md" style={{ marginTop: m.tag ? 10 : 0 }}>{m.name}</h3>
                  <p className="body-muted" style={{ marginTop: 10 }}>{m.body}</p>
                  {m.bullets && m.bullets.length > 0 && (
                    <ul className="list-check" style={{ marginTop: 18 }}>
                      {m.bullets.map((b) => (
                        <li key={b}><Icon name="check" size={16} /> {b}</li>
                      ))}
                    </ul>
                  )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section bg-paper2">
        <div className="wrap split">
          <div className="photo" style={{ aspectRatio: "4 / 5" }}>
            <Image src={feature.image} alt={feature.alt} fill sizes="(max-width: 940px) 100vw, 50vw" />
          </div>
          <div>
            <span className="kicker">{feature.kicker}</span>
            <h2 className="h-xl" style={{ marginTop: 18 }}>{feature.title}</h2>
            <p className="lead" style={{ marginTop: 18 }}>{feature.body}</p>
            <ul className="list-check" style={{ marginTop: 24 }}>
              {feature.bullets.map((b) => (
                <li key={b}><Icon name="check" size={16} /> {b}</li>
              ))}
            </ul>
            <Link href={book} className="btn btn-primary" style={{ marginTop: 30 }}>{hero.cta} <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
      </section>

      {quickLinks && quickLinks.some((q) => q.href && q.label) && (
        <section className="section-sm">
          <div className="wrap" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {quickLinks.filter((q) => q.href && q.label).map((q) => (
              <Link key={q.href} href={q.href} className="btn btn-outline">{q.label}</Link>
            ))}
          </div>
        </section>
      )}

      {magnet?.title && (
        <section className="section-sm bg-bone">
          <div className="wrap split" style={{ alignItems: "start" }}>
            <div>
              <span className="kicker">Not ready yet?</span>
              <h2 className="h-lg" style={{ marginTop: 16 }}>{magnet.title}</h2>
              <p className="body-muted" style={{ marginTop: 12, maxWidth: "44ch" }}>{magnet.body}</p>
            </div>
            <NoteForm defaultInterest={interest} />
          </div>
        </section>
      )}

      <FaqSection pageId={pageId} settings={settings} />

      <RelatedLines current={pageId} />

      <CtaBand title={closing.title} body={closing.body} cta={closing.cta} href={visitHref(closing.cta, `interest=${interest}`)} />
    </main>
  );
}
