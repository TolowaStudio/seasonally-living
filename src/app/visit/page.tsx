import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { HERO_ART } from "@/content/heroes";
import Icon from "@/components/Icon";
import LeadForm from "@/components/LeadForm";
import { INTEREST_IDS } from "@/lib/interests";
import { addressOf, directionsUrlOf, mapsEmbedUrlOf, mapsUrlOf } from "@/lib/site";
import Crumbs from "@/components/Crumbs";
import FaqSection from "@/components/FaqSection";
import { getPage, getSettings } from "@/lib/sanity";
import { publicBookingUrl } from "@/lib/public-booking";
import { SITE_TITLE_SUFFIX, socialMeta } from "@/lib/seo";
import { BOOKING_CALENDAR_CTA, VISIT_SMALL_BUSINESS_DISCLAIMER } from "@/lib/visit-copy";
import type { SimpleContent } from "@/content/types";

// Content: Sanity documents "page-visit" + "siteSettings" (fallback: src/content). Dynamic (reads ?interest=).
export async function generateMetadata(): Promise<Metadata> {
  const c = await getPage<SimpleContent>("/visit");
  return { title: c.seo.title, description: c.seo.description, ...socialMeta({ fullTitle: `${c.seo.title} | ${SITE_TITLE_SUFFIX}`, description: c.seo.description, path: "/visit", ogKey: "visit", ogAlt: c.alt || "The Seasonally Living showroom" }) };
}

export default async function VisitPage({ searchParams }: { searchParams: Promise<{ interest?: string }> }) {
  const [{ interest }, c, s] = await Promise.all([searchParams, getPage<SimpleContent>("/visit"), getSettings()]);
  const initial = interest && INTEREST_IDS.includes(interest) ? interest : "hot-tub";
  const bookingUrl = publicBookingUrl();
  return (
    <main>
      <Crumbs path="/visit" />
      <PageHero kicker={c.kicker} title={c.title} lead={c.lead} art={HERO_ART["/visit"]} size="tall">
        <a href={`tel:${s.phoneTel}`} className="btn btn-primary btn-lg"><Icon name="phone" size={18} /> Call the showroom</a>
        <a href={directionsUrlOf(s)} target="_blank" rel="noopener noreferrer" className="btn btn-lg btn-glass">Get directions <Icon name="arrow" size={18} /></a>
      </PageHero>
      <section className="section-sm">
        <div className="wrap contact-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: 64, alignItems: "start" }}>
          <aside className="contact-rail" style={{ position: "sticky", top: "calc(var(--nav-h) + 24px)" }}>
            <span className="kicker">Find us</span>
            <p className="h-lg" style={{ marginTop: 16 }}>The showroom, next to Home Depot.</p>
            <ul className="list-check" style={{ marginTop: 26 }}>
              <li><Icon name="pin" size={16} /> <a className="ul-link" href={mapsUrlOf(s)} target="_blank" rel="noopener noreferrer">{addressOf(s)}</a> ({s.address.note})</li>
              {s.hours.map((h) => (
                <li key={h.days}><Icon name="clock" size={16} /> {h.days}: {h.time}</li>
              ))}
              <li><Icon name="phone" size={16} /> <a className="ul-link" href={`tel:${s.phoneTel}`}>{s.phoneDisplay}</a></li>
              <li><Icon name="mail" size={16} /> <a className="ul-link" href={`mailto:${s.email}`}>{s.email}</a></li>
            </ul>
            <p style={{ marginTop: 26 }}>
              <a className="btn btn-primary" href={directionsUrlOf(s)} target="_blank" rel="noopener noreferrer">
                Get Directions
              </a>
            </p>
            <div
              style={{
                marginTop: 20,
                width: "100%",
                aspectRatio: "4 / 3",
                borderRadius: "var(--r-md)",
                overflow: "hidden",
                border: "1px solid var(--ink-10)",
              }}
            >
              <iframe
                src={mapsEmbedUrlOf(s)}
                loading="lazy"
                title="Map — Seasonally Living by Chim Chimney, 1407 Maiden Ln, Wenatchee, WA 98801"
                aria-label="Map — Seasonally Living by Chim Chimney, 1407 Maiden Ln, Wenatchee, WA 98801"
                referrerPolicy="no-referrer-when-downgrade"
                style={{ display: "block", width: "100%", height: "100%", border: 0 }}
              />
            </div>
            <p className="small body-muted" style={{ marginTop: 28 }}>{VISIT_SMALL_BUSINESS_DISCLAIMER}</p>
          </aside>
          <div id="book" className="card" style={{ padding: "clamp(24px, 4vw, 44px)", scrollMarginTop: "calc(var(--nav-h) + 20px)" }}>
            <h2 className="h-lg">Contact us</h2>
            <p className="body-muted" style={{ margin: "12px 0 26px" }}>
              You don&apos;t need this form to visit. Use it to ask a question, and we&apos;ll call or email within one business day.
            </p>
            {bookingUrl && (
              <p style={{ margin: "0 0 22px" }}>
                <a className="btn btn-lg" href={bookingUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                  {BOOKING_CALENDAR_CTA} <Icon name="arrow" size={18} />
                </a>
              </p>
            )}
            <LeadForm defaultInterest={initial} bookingUrl={bookingUrl} />
          </div>
        </div>
      </section>
      <FaqSection pageId="/visit" settings={s} />
    </main>
  );
}
