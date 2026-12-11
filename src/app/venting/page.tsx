import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Crumbs from "@/components/Crumbs";
import CtaBand from "@/components/CtaBand";
import Icon from "@/components/Icon";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import RichTitle from "@/components/RichTitle";
import SectionHead from "@/components/SectionHead";
import VentingScrollAssembly from "@/components/venting/VentingScrollAssembly";
import VentingSupplementalParts from "@/components/venting/VentingSupplementalParts";
import { HERO_ART } from "@/content/heroes";
import { ventingScrollSteps } from "@/content/venting-parts";
import { getVentingPage } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, faqJsonLd, socialMeta } from "@/lib/seo";

export const revalidate = 60;

const SL78_PATH = "/venting";

export async function generateMetadata(): Promise<Metadata> {
  const c = await getVentingPage();
  return {
    title: c.seo.title,
    description: c.seo.description,
    ...socialMeta({
      fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`,
      description: c.seo.description,
      path: SL78_PATH,
      ogKey: "venting",
      ogAlt: c.hero.alt,
    }),
  };
}

export default async function VentingPage() {
  const c = await getVentingPage();
  const steps = ventingScrollSteps();
  const book = `/visit?interest=${c.interest}#book`;

  return (
    <main>
      <Crumbs path={SL78_PATH} leaf="Venting" />
      <JsonLd data={faqJsonLd(c.faq.map((f) => ({ q: f.question, a: f.answer })))} />

      <PageHero
        kicker={c.hero.kicker}
        title={<RichTitle t={c.hero.title} />}
        lead={c.hero.lead}
        image={c.hero.image}
        alt={c.hero.alt}
        art={HERO_ART["/venting"]}
      >
        <Link href={book} className="btn btn-primary btn-lg">
          {c.hero.cta} <Icon name="arrow" size={18} />
        </Link>
        <Link href="/hearth-supplies" className="btn btn-lg btn-glass">
          Venting Counter parts
        </Link>
      </PageHero>

      <section className="section" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap narrow">
          <h2 className="h-xl">{c.hook.title}</h2>
          <p className="lead" style={{ marginTop: 18 }}>{c.hook.lead}</p>
          <p className="body-muted" style={{ marginTop: 14, fontStyle: "italic" }}>{c.safetyTagline}</p>
          <ul className="list-check" style={{ marginTop: 24 }}>
            {c.hook.bullets.map((b) => (
              <li key={b}>
                <Icon name="check" size={16} /> {b}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-paper2" id="what-a-system-is">
        <div className="wrap">
          <SectionHead kicker={c.system.kicker} title={c.system.title} lead={c.system.lead} />
        </div>
      </section>

      <section className="section" id="class-a-assembly">
        <div className="wrap">
          <SectionHead
            kicker="The parts"
            title="Scroll the stack."
            lead="DuraVent DuraTech Class A, through the ceiling — part by part, with what each one does and what goes wrong when it is skipped."
          />
          <VentingScrollAssembly steps={steps} />
          <VentingSupplementalParts />
        </div>
      </section>

      <section className="section bg-paper2" id="what-wrong-looks-like">
        <div className="wrap">
          <SectionHead kicker={c.wrongLooks.kicker} title={c.wrongLooks.title} />
          <div className="grid-2" style={{ marginTop: 40 }}>
            {c.wrongLooks.items.map((item) => (
              <article key={item.title} className="season-card">
                <p className="h-md" style={{ fontSize: 20 }}>{item.title}</p>
                <p className="body-muted" style={{ marginTop: 10 }}>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="connector-vs-chimney">
        <div className="wrap split">
          <div>
            <span className="kicker">{c.connectorVsChimney.kicker}</span>
            <h2 className="h-xl" style={{ marginTop: 18 }}>{c.connectorVsChimney.title}</h2>
            <p className="lead" style={{ marginTop: 18 }}>{c.connectorVsChimney.body}</p>
            <ul className="list-check" style={{ marginTop: 20 }}>
              {c.connectorVsChimney.bullets.map((b) => (
                <li key={b}>
                  <Icon name="check" size={16} /> {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="photo" style={{ aspectRatio: "4 / 5", position: "relative" }}>
            <Image src={c.hero.image} alt="" fill sizes="(max-width: 940px) 100vw, 50vw" />
          </div>
        </div>
      </section>

      <section className="section-sm" id="venting-counter">
        <div className="wrap">
          <SectionHead kicker={c.brands.kicker} title={c.brands.title} lead={c.brands.lead} />
          <ol className="venting-brand-list" style={{ marginTop: 36 }}>
            {c.brands.items.map((b, i) => (
              <li key={b.name}>
                <span className="index">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="h-md" style={{ fontSize: 22 }}>{b.name}</p>
                  <p className="body-muted" style={{ marginTop: 6 }}>{b.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section bg-paper2" id="faq">
        <div className="wrap narrow">
          <SectionHead kicker="FAQ" title="Quick answers." />
          <dl style={{ marginTop: 32 }}>
            {c.faq.map((item) => (
              <div key={item.question} style={{ marginBottom: 28 }}>
                <dt className="h-md" style={{ fontSize: 20 }}>{item.question}</dt>
                <dd className="body-muted" style={{ marginTop: 8 }}>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <CtaBand title={c.closing.title} body={c.closing.body} cta={c.closing.cta} href={book} />
    </main>
  );
}