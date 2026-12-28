/** Shared copy for /visit and the visit auto-ack email (no imports — safe for check scripts). */

export const VISIT_SMALL_BUSINESS_DISCLAIMER =
  "We're a small family showroom and walk-ins are always welcome. If you'd like one-on-one time, call ahead and we'll set it aside.";

export const BOOKING_CALENDAR_CTA = "Pick a 15-minute time on our calendar";

/**
 * SL-136: where a CTA lands on /visit. An invitation to come in ("Visit...", "Come...", "See...", "Plan a stop...") opens the top
 * of the page: hours, map and phone. Anything else ("Ask about...", "Request service") goes to the contact form.
 */
export function visitHref(cta: string, query = ""): string {
  const path = query ? `/visit?${query}` : "/visit";
  return /^(visit|come|see|plan a stop)\b/i.test(cta.trim()) ? path : `${path}#book`;
}
