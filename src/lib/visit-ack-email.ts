// Visit request auto-ack (importable from check scripts via relative paths).

import { SETTINGS } from "../content/settings.ts";
import { renderEmail } from "../emails/render.ts";
import { BOOKING_CALENDAR_CTA } from "./visit-copy.ts";

export function visitAckEmail(o: { name?: string; bookingUrl?: string }) {
  const { line1, city, state, zip, note } = SETTINGS.address;
  const address = `${line1}, ${city}, ${state} ${zip}${note ? ` (${note})` : ""}`;
  const { html, text } = renderEmail({
    preheader: "We got your message. Our team will follow up shortly.",
    heading: "We got your message",
    paragraphs: [
      `${o.name ? `Hi ${o.name}, thank` : "Thank"} you for reaching out to Seasonally Living.`,
      "A member of our team will call or email within one business day.",
      "No need to wait for us to visit: walk in Tuesday to Saturday, 10 to 4. No appointment needed.",
      `Showroom: ${address}`,
      `Phone: ${SETTINGS.phoneDisplay}`,
      ...(o.bookingUrl
        ? ["If you'd like to grab a specific 15-minute slot while you wait, use the calendar link below."]
        : []),
    ],
    cta: o.bookingUrl ? { label: BOOKING_CALENDAR_CTA, href: o.bookingUrl } : undefined,
    footerNote: "This is an automated confirmation. Reply to this email if you need to add details.",
  });
  return { subject: "We got your message — Seasonally Living", html, text };
}