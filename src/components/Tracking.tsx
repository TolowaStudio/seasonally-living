"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONSENT_KEY, isGranted, setConsent, useConsent } from "@/lib/consent";
import { trackConversion } from "@/lib/track";
import { ANALYTICS_SITE, ANALYTICS_VENTURE } from "@/lib/analytics-baked";
import { buildPostHogInitScript } from "@/lib/posthog-init-script";
import { analyticsExcluded, anyTagEnabled, googleEnabled, metaEnabled, posthogEnabled, tracking } from "@/lib/tracking-config";

// Mounted once in the root layout. With no NEXT_PUBLIC_* tag env set it renders nothing and attaches nothing.
//  - Google (GA4 / Ads): loads right away in Consent Mode v2, defaulting to denied (no cookies) until the visitor accepts.
//  - Meta Pixel: has no consent mode, so it loads only after the visitor accepts.
//  - PostHog: first-party site analytics on production hosts unless the visitor opts out ("No thanks").
//  - Listeners fire call_click, directions_click, booking_started and the form conversions.

const j = JSON.stringify;

// Runs before gtag.js. Stored choice wins over the default, so a returning visitor never flashes "denied".
const googleInit = () => `
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;
var c=${j(tracking.consentDefault)};try{var s=localStorage.getItem(${j(CONSENT_KEY)});if(s==='granted'||s==='denied')c=s}catch(e){}
gtag('consent','default',{ad_storage:c,ad_user_data:c,ad_personalization:c,analytics_storage:c,wait_for_update:500});
gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',true);
gtag('js',new Date());
${tracking.ga4Id ? `gtag('config',${j(tracking.ga4Id)});` : ""}
${tracking.adsId ? `gtag('config',${j(tracking.adsId)});` : ""}
`;

const metaInit = (id: string) => `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init',${j(id)});fbq('track','PageView');
`;

// Keep `posthog.register({site:` reference visible for SL-82 static check via buildPostHogInitScript.
const posthogInit = (key: string, host: string) => {
  void ANALYTICS_SITE;
  void ANALYTICS_VENTURE;
  return buildPostHogInitScript(key, host);
};

const MAP_HOSTS = /^(https?:)?\/\/(www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.apple\.com|goo\.gl\/maps|maps\.app\.goo\.gl)/i;

/** Click and booking-form focus listeners. LeadForm / NoteForm fire conversions directly. Only attached when a tag is enabled. */
function useConversionListeners(excluded: boolean) {
  const bookingFocused = useRef(false);
  const pathname = usePathname();
  // "Once per page view": a client-side navigation starts a new one.
  useEffect(() => {
    bookingFocused.current = false;
  }, [pathname]);
  useEffect(() => {
    if (!anyTagEnabled || excluded) return;

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const where = a.closest("[data-track-area]")?.getAttribute("data-track-area") ?? undefined;
      if (href.startsWith("tel:")) {
        trackConversion("call_click", { phone: href.slice(4), area: where });
      } else if (MAP_HOSTS.test(href)) {
        trackConversion("directions_click", { area: where });
      } else {
        // Visit CTA: a marked button to /visit, its contact form, or a same-page #book anchor (campaign pages).
        // The event keeps its original name so reports and ad conversions stay comparable (SL-136).
        const u = new URL(a.href, location.href);
        const sameOrigin = u.origin === location.origin;
        const toVisit = sameOrigin && u.pathname === "/visit" && (u.hash === "#book" || u.searchParams.has("interest") || a.hasAttribute("data-visit-cta"));
        const samePageBook = sameOrigin && u.hash === "#book" && u.pathname === location.pathname;
        if (toVisit || samePageBook) {
          trackConversion("booking_started", { via: "link", area: where, interest: u.searchParams.get("interest") ?? undefined });
        }
      }
    };

    // Starting to fill in the contact form counts once per page view.
    const onFocusIn = (e: FocusEvent) => {
      if (bookingFocused.current) return;
      const form = (e.target as Element | null)?.closest?.("form[data-lead-form]");
      if (!form) return;
      bookingFocused.current = true;
      trackConversion("booking_started", { via: "form" });
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocusIn, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("focusin", onFocusIn, true);
    };
  }, [excluded]);
}

/** Banner copy must match what loads (SL-137): PostHog runs before any choice, ad cookies wait for Accept. */
function bannerText() {
  const optInAds = (googleEnabled && tracking.consentDefault === "denied") || metaEnabled;
  if (posthogEnabled) {
    return `Analytics are on by default: we record page visits, clicks and a replay of your session (what you type in forms is hidden). Choose No thanks to turn this off.${optInAds ? " Accept also allows ad measurement." : ""}`;
  }
  return tracking.consentDefault === "denied"
    ? "We use cookies to see which pages and ads bring people in. Ad cookies stay off unless you accept."
    : "We use cookies to see which pages and ads bring people in. Choose No thanks to opt out.";
}

function ConsentBanner() {
  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      data-theme="showroom-dark"
      style={{
        position: "fixed", left: 16, bottom: 16, zIndex: 60, maxWidth: 340, padding: "14px 16px",
        background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--line-strong)",
        borderRadius: "var(--r-md)", boxShadow: "var(--shadow-md)", fontSize: 13.5, lineHeight: 1.5,
      }}
    >
      <p style={{ color: "var(--ink-soft)" }}>
        {bannerText()}{" "}
        <Link href="/privacy" style={{ textDecoration: "underline" }}>Privacy policy</Link>
      </p>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" className="btn btn-primary" style={{ padding: "8px 16px", fontSize: 13.5 }} onClick={() => setConsent("granted")}>
          Accept
        </button>
        <button type="button" className="btn btn-outline" style={{ padding: "8px 16px", fontSize: 13.5 }} onClick={() => setConsent("denied")}>
          No thanks
        </button>
      </div>
    </div>
  );
}

export default function Tracking() {
  const consent = useConsent();
  const excluded = analyticsExcluded(usePathname());
  useConversionListeners(excluded);
  // The score page URL holds the private score and order reference: load no tag there, so nothing can read it.
  if (!anyTagEnabled || excluded) return null;
  const granted = isGranted(consent);
  return (
    <>
      {googleEnabled && (
        <>
          <Script id="gtag-init" strategy="afterInteractive">{googleInit()}</Script>
          <Script id="gtag-js" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent((tracking.ga4Id ?? tracking.adsId)!)}`} strategy="afterInteractive" />
        </>
      )}
      {granted && metaEnabled && <Script id="meta-pixel" strategy="afterInteractive">{metaInit(tracking.metaPixelId!)}</Script>}
      {consent !== "denied" && posthogEnabled && <Script id="posthog-init" strategy="afterInteractive">{posthogInit(tracking.posthogKey!, tracking.posthogHost)}</Script>}
      {consent === "unset" ? <ConsentBanner /> : null}
    </>
  );
}
