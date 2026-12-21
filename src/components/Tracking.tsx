"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONSENT_KEY, isGranted, setConsent, useConsent } from "@/lib/consent";
import { trackConversion } from "@/lib/track";
import { ANALYTICS_SITE, ANALYTICS_VENTURE } from "@/lib/analytics-baked";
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

const posthogInit = (key: string, host: string) => `
(function(){
var h=String(location.hostname||'').toLowerCase();
if(h!=='www.seasonallyliving.com'&&h!=='seasonallyliving.com')return;
try{if(localStorage.getItem(${j(CONSENT_KEY)})==='denied')return;}catch(e){}
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init(${j(key)},{api_host:${j(host)},defaults:'2025-05-24',autocapture:true,capture_pageview:'history_change',capture_pageleave:true,capture_performance:true,capture_exceptions:true,disable_session_recording:false,session_recording:{maskAllInputs:true},person_profiles:'identified_only'});
posthog.register({site:${j(ANALYTICS_SITE)},venture:${j(ANALYTICS_VENTURE)}});
})();
`;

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
        // Booking CTA: the booking form on /visit, or a same-page #book anchor (campaign pages).
        const u = new URL(a.href, location.href);
        const sameOrigin = u.origin === location.origin;
        const toVisit = sameOrigin && u.pathname === "/visit" && (u.hash === "#book" || u.searchParams.has("interest"));
        const samePageBook = sameOrigin && u.hash === "#book" && u.pathname === location.pathname;
        if (toVisit || samePageBook) {
          trackConversion("booking_started", { via: "link", area: where, interest: u.searchParams.get("interest") ?? undefined });
        }
      }
    };

    // Starting to fill in the booking form counts once per page view.
    const onFocusIn = (e: FocusEvent) => {
      if (bookingFocused.current) return;
      const form = (e.target as Element | null)?.closest?.('form[aria-label="Book a visit"]');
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
        {tracking.consentDefault === "denied"
          ? "We use cookies to see which pages and ads bring people in. Nothing is shared until you say yes."
          : "We use cookies to see which pages and ads bring people in. Choose No thanks to opt out."}{" "}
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
