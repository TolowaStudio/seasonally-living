// Conversion fan-out to ad tags (no "use client" — scripts/check-lead-conversion-tracking.ts tests it under plain node).
import { anyTagEnabled, tracking, type ConversionName } from "./tracking-config.ts";

export type TrackProps = Record<string, string | number | boolean | undefined>;

type Win = {
  location: { pathname: string };
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  posthog?: { capture: (name: string, props?: Record<string, unknown>) => void };
};

const META_EVENT: Record<ConversionName, { name: string; custom?: boolean }> = {
  lead_submitted: { name: "Lead" },
  preowned_inquiry: { name: "Lead" },
  newsletter_signup: { name: "Subscribe" },
  call_click: { name: "Contact" },
  directions_click: { name: "FindLocation" },
  booking_started: { name: "BookingStarted", custom: true },
};

const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export function newConversionEventId(): string {
  return uuid();
}

const clean = (props: TrackProps) =>
  Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) as Record<string, string | number | boolean>;

/** Fan out to enabled tags on `win`. No-ops when `win` is missing or no tag env is set. */
export function trackConversionOnWindow(name: ConversionName, props: TrackProps, win: Win | undefined): string {
  const eventId = typeof props.event_id === "string" && props.event_id ? props.event_id : uuid();
  if (!win || !anyTagEnabled) return eventId;
  const p = clean({ ...props, event_id: eventId, page_path: win.location.pathname });
  try {
    if (typeof win.gtag === "function") {
      if (tracking.ga4Id) win.gtag("event", name, { ...p, send_to: tracking.ga4Id });
      const label = tracking.adsLabels[name];
      if (tracking.adsId && label) {
        win.gtag("event", "conversion", { send_to: `${tracking.adsId}/${label}`, transaction_id: eventId });
      }
    }
    if (tracking.metaPixelId && typeof win.fbq === "function") {
      const m = META_EVENT[name];
      const params = { ...p };
      delete params.event_id;
      delete params.page_path;
      win.fbq(m.custom ? "trackCustom" : "track", m.name, params, { eventID: eventId });
    }
    if (tracking.posthogKey && win.posthog && typeof win.posthog.capture === "function") {
      win.posthog.capture(name, p);
    }
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.warn("track: failed", name, err);
  }
  return eventId;
}