import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import CtaBand from "@/components/CtaBand";
import FaqSection from "@/components/FaqSection";
import RichTitle from "@/components/RichTitle";
import ShowroomArrivals from "@/components/ShowroomArrivals";
import PageHero from "@/components/PageHero";
import { HERO_ART, HOME_DOORS, HOME_HERO } from "@/content/heroes";
import { FOUNDED } from "@/content/settings";
import { archivoItalic } from "@/app/fonts/archivo-italic";
import { getBrands, getPage, getSettings } from "@/lib/sanity";
import { socialMeta } from "@/lib/seo";
import { addressOf } from "@/lib/site";
import type { HomeContent } from "@/content/types";

// Content: Sanity documents "page-home" + "siteSettings" (fallback: src/content).
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const c = await getPage<HomeContent>("/");
  return { title: { absolute: c.seo.title }, description: c.seo.description, ...socialMeta({ fullTitle: c.seo.title, description: c.seo.description, path: "/", ogKey: "home", ogAlt: HERO_ART["/"].alt }) };
}

export default async function Home() {
  const [c, s, brands] = await Promise.all([getPage<HomeContent>("/"), getSettings(), getBrands()]);
  // Real catalogue data: the first two photographed models of each hearth line. Stûv is listed last, never as the
  // lead brand, until its dealer terms are in writing (TS-4996).
  const ordered = [...brands].sort((a, b) => Number(a.slug === "stuv") - Number(b.slug === "stuv"));
  const products = ordered.flatMap((b) => b.sections.flatMap((sec) => sec.models).filter((m) => m.image).slice(0, 2).map((m) => ({ brand: b.name, slug: b.slug, cat: b.categories[0], ...m })));
  return (
    <main className={archivoItalic.variable}>
      {/* HERO (TS-5055): cinematic, full bleed, feeling first. The proof line (TS-4999) carries on in the lead. */}
      <PageHero
        id="home-h1"
        kicker={`${HOME_HERO.kicker} ${FOUNDED}`}
        title={<RichTitle t={HOME_HERO.title} />}
        lead={HOME_HERO.lead}
        art={HERO_ART["/"]}
        footer={
          <ul className="cine-facts wrap" aria-label="Showroom at a glance">
            <li><b>{s.hours[0]?.days.replace("Tuesday – Saturday", "Tue to Sat")}</b>{s.hours[0]?.time}</li>
            <li><b><a href={`tel:${s.phoneTel}`}>{s.phoneDisplay}</a></b>Call or visit</li>
            <li><b>Since {FOUNDED}</b>Family-owned</li>
            <li><b>Official</b>Cal Spas dealer</li>
          </ul>
        }
      >
        <Link href="/visit" data-visit-cta className="btn btn-primary btn-lg">{c.hero.cta} <Icon name="arrow" size={18} /></Link>
        <Link href="#ways-in" className="btn btn-lg btn-glass">Explore fire &amp; water</Link>
      </PageHero>

      {/* THREE WAYS IN: fire, water, pre-owned, each a doorway into its section */}
      <nav id="ways-in" className="doors" aria-label="Fire, water and pre-owned">
        {HOME_DOORS.map((d) => (
          <Link key={d.href} href={d.href} className="door">
            <Image src={d.art.image} alt="" fill sizes="(max-width: 760px) 100vw, 34vw" />
            <span className="door-t">
              <i>{d.kicker}</i>
              <b>{d.title}</b>
              <span>{d.body}</span>
              <span className="door-go">Step inside <Icon name="arrow" size={16} /></span>
            </span>
          </Link>
        ))}
      </nav>

      {/* 1. HEARTH & VENTING: the moat */}
      <section className="section" aria-labelledby="hearth-h">
        <div className="wrap">
          <div className="sh-head">
            <div>
              <span className="kicker">{c.hearth.kicker}</span>
              <h2 id="hearth-h" className="h-xl" style={{ marginTop: 18 }}>{c.hearth.title}</h2>
              <p className="lead" style={{ marginTop: 16 }}>{c.hearth.body}</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href={c.hearth.ctaHref} className="btn btn-primary">{c.hearth.cta}</Link>
              <Link href={c.hearth.secondaryHref} className="btn btn-outline">{c.hearth.secondaryCta}</Link>
            </div>
          </div>
          <ul className="sh-grid">
            {products.slice(0, 8).map((p) => (
              <li key={p.brand + p.name} className="sh-prod">
                <Link href={`/fireplaces/${p.slug}`}>
                  <div className="ph"><Image src={p.image!} alt={p.alt ?? `${p.brand} ${p.name}`} fill sizes="(max-width: 620px) 50vw, 25vw" /></div>
                  <div className="b"><small>{p.brand}</small><h3>{p.name}</h3><p>{p.type ?? p.cat ?? "Hearth"}</p></div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* VENTING band, part of section 1 */}
      <section className="section-sm" style={{ paddingTop: 0 }}>
        <div className="wrap grid-4" style={{ alignItems: "start" }}>
          <div style={{ gridColumn: "span 2" }}>
            <span className="kicker">{c.venting.kicker}</span>
            <h2 className="h-lg" style={{ marginTop: 16, maxWidth: "20ch" }}>{c.venting.title}</h2>
            <p className="body-muted" style={{ marginTop: 14, maxWidth: "48ch" }}>{c.venting.body}</p>
            <Link href="/service" className="btn btn-ghost" style={{ marginTop: 18, color: "var(--clay)" }}>
              {c.venting.cta} <Icon name="arrow" size={16} className="arrow" />
            </Link>
          </div>
          {c.venting.cards.map((card) => (
            <div key={card.title} className="season-card">
              <Icon name={card.icon} size={22} style={{ color: "var(--clay)" }} />
              <p className="h-md" style={{ fontSize: 20, marginTop: 14 }}>{card.title}</p>
              <p className="small body-muted" style={{ marginTop: 8 }}>{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. CAL SPAS HOT TUBS: the volume, with pre-owned right beside it */}
      <section className="sh-split" aria-labelledby="tubs-h">
        <div>
          <span className="kicker">{c.hotTubs.kicker}</span>
          <h2 id="tubs-h" className="h-xl" style={{ marginTop: 18, maxWidth: "16ch" }}>{c.hotTubs.title}</h2>
          <p className="lead" style={{ marginTop: 16 }}>{c.hotTubs.body}</p>
          <ul className="list-check" style={{ marginTop: 22 }}>
            {c.hotTubs.bullets.map((b) => (
              <li key={b}><Icon name="check" size={16} /> {b}</li>
            ))}
          </ul>
          <div style={{ marginTop: 26 }}><Link href="/hot-tubs" className="btn btn-primary">{c.hotTubs.cta}</Link></div>
          <Link href="/pre-owned" className="card home-po" style={{ display: "block", marginTop: 30, padding: 24 }}>
            <span className="kicker">Pre-owned</span>
            <p className="h-md" style={{ fontSize: 22, marginTop: 10 }}>{c.hotTubs.preOwnedTitle}</p>
            <p className="small body-muted" style={{ marginTop: 8 }}>{c.hotTubs.preOwnedBody}</p>
            <span className="btn btn-ghost" style={{ marginTop: 12, paddingLeft: 0, color: "var(--clay)" }}>
              {c.hotTubs.preOwnedCta} <Icon name="arrow" size={16} className="arrow" />
            </span>
          </Link>
        </div>
        <div className="ph-cell">
          <Image src={HERO_ART["/hot-tubs"].image} alt={HERO_ART["/hot-tubs"].alt} fill sizes="(max-width: 1000px) 100vw, 50vw" style={{ objectFit: "cover" }} />
        </div>
      </section>

      <ShowroomArrivals />

      {/* MORE FROM THE SHOP: pools, swim spas, care, supplies, builders (all still in the nav and sitemap) */}
      <section className="section-sm" aria-labelledby="more-h" style={{ paddingBottom: 0 }}>
        <div className="wrap sh-head">
          <div>
            <span className="kicker">{c.more.kicker}</span>
            <h2 id="more-h" className="h-xl" style={{ marginTop: 18 }}>{c.more.title}</h2>
          </div>
        </div>
      </section>
      <nav aria-label="More from the shop">
        <div className="sh-lines">
          {c.more.items.map((l) => (
            <Link key={l.href} href={l.href} className="sh-line">
              <div className="ph"><Image src={l.image} alt="" fill sizes="(max-width: 620px) 100vw, (max-width: 1000px) 50vw, 33vw" /></div>
              <i>{l.kicker}</i>
              <h3>{l.title}</h3>
              <p>{l.body}</p>
            </Link>
          ))}
        </div>
      </nav>

      {/* FOUR SEASONS */}
      <section className="section-sm" aria-labelledby="seasons-h" style={{ paddingTop: 0 }}>
        <div className="wrap sh-head">
          <div>
            <span className="kicker">{c.seasons.kicker}</span>
            <h2 id="seasons-h" className="h-xl" style={{ marginTop: 18 }}>{c.seasons.title}</h2>
          </div>
          {c.seasons.credit && <p className="tiny body-muted">{c.seasons.credit}</p>}
        </div>
      </section>
      <div className="sh-lines four">
        {c.seasons.items.map((season, i) => (
          <div key={season.name} className="sh-line">
            {season.image && <div className="ph"><Image src={season.image} alt={season.alt ?? ""} fill sizes="(max-width: 620px) 100vw, (max-width: 1000px) 50vw, 25vw" /></div>}
            <i>{String(i + 1).padStart(2, "0")} · {season.name}</i>
            <h3 style={{ fontSize: 22 }}>{season.lead}</h3>
            <p>{season.note}</p>
          </div>
        ))}
      </div>

      {/* SHOWROOM */}
      <section className="section" data-theme="showroom-dark" style={{ background: "var(--base)", color: "var(--ink)" }} aria-labelledby="showroom-h">
        <div className="wrap split">
          <div>
            <span className="kicker">{c.showroom.kicker}</span>
            <h2 id="showroom-h" className="h-xl" style={{ marginTop: 18 }}>{c.showroom.title}</h2>
            <p className="lead" style={{ marginTop: 18 }}>{c.showroom.body}</p>
            <ul className="list-check" style={{ marginTop: 26 }}>
              <li><Icon name="pin" size={16} /> {addressOf(s)} ({s.address.note})</li>
              {s.hours.map((h) => (
                <li key={h.days}><Icon name="clock" size={16} /> {h.days}: {h.time}</li>
              ))}
              <li><Icon name="phone" size={16} /> {s.phoneDisplay}</li>
            </ul>
            <Link href="/visit" data-visit-cta className="btn btn-primary btn-lg" style={{ marginTop: 30 }}>{c.showroom.cta}</Link>
          </div>
          <div className="photo" style={{ aspectRatio: "5 / 4" }}>
            <Image src={c.showroom.image} alt={c.showroom.alt} fill sizes="(max-width: 940px) 100vw, 50vw" />
          </div>
        </div>
      </section>

      <FaqSection pageId="/" settings={s} />

      <CtaBand title="Come sit in the water. Or by the fire." />
    </main>
  );
}
