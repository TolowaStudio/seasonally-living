// Pre-owned "I'm Interested" inquiry mail (pure; importable from scripts/check-pre-owned-inquiry.ts).

import { renderEmail } from "../emails/render.ts";
import { CLOUDINARY_BASE } from "./cloudinary.ts";
import { escapeHtml } from "./text.ts";

export function preOwnedPhotoUrl(publicId: string, width = 1200): string {
  const id = publicId.replace(/^\/+/, "");
  return `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_${width}/${id}`;
}

/** Showroom booking link for a pre-owned inquiry auto-reply. */
export function preOwnedBookingUrl(base: string): string {
  const configured = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
  if (!configured) return `${base.replace(/\/$/, "")}/visit?interest=pre-owned#book`;
  if (/^https?:\/\//i.test(configured)) return configured;
  const path = configured.startsWith("/") ? configured : `/${configured}`;
  return `${base.replace(/\/$/, "")}${path}`;
}

export type PreOwnedUnitMail = {
  title: string;
  slug: string;
  pageUrl: string;
  photoUrl?: string;
  photoAlt?: string;
};

/** Extra plain-text lines for staff when a visit names a real pre-owned unit. */
export function staffPreOwnedTextLines(u: PreOwnedUnitMail): string[] {
  return [
    "",
    "Pre-owned unit",
    `Title: ${u.title}`,
    `Slug: ${u.slug}`,
    `Listing: ${u.pageUrl}`,
    ...(u.photoUrl ? [`Photo: ${u.photoUrl}`] : []),
  ];
}

/** Staff notification HTML: unit thumbnail (when present) plus the same plain body as textContent. */
export function staffVisitMailHtml(plainBody: string, unit?: PreOwnedUnitMail): string {
  const e = escapeHtml;
  const thumb =
    unit?.photoUrl ?
      `<p style="margin:0 0 20px;"><a href="${e(unit.pageUrl)}"><img src="${e(unit.photoUrl)}" alt="${e(unit.photoAlt || unit.title)}" width="400" style="max-width:100%;height:auto;border-radius:8px;display:block;" /></a></p>
<p style="margin:0 0 8px;font-size:14px;color:#4f5a60;"><a href="${e(unit.pageUrl)}" style="color:#b8581f;">${e(unit.title)}</a> · ${e(unit.slug)}</p>`
    : "";
  const body = e(plainBody).replace(/\n/g, "<br>\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1d2327;">
${thumb}
<div>${body}</div>
</body></html>`;
}

export function preOwnedInquiryAckEmail(o: { name: string; unitTitle: string; bookingUrl: string }) {
  const first = o.name ? `Hi ${o.name},` : "Hi,";
  const { html, text } = renderEmail({
    preheader: "Book a 15-minute showroom visit with Kimberly to see this spa.",
    heading: `We got your note about ${o.unitTitle}`,
    paragraphs: [
      `${first} thanks for telling us you're interested in this pre-owned spa. Kimberly or someone from the shop will follow up if they need anything else.`,
      "When you're ready, pick a 15-minute showroom time and come talk with Kimberly. She can walk the tub with you, answer questions, and help with next steps.",
    ],
    cta: { label: "Book a 15-minute visit", href: o.bookingUrl },
    footerNote: "Prefer to talk now? Call (509) 667-8833.",
  });
  return { subject: `Your ${o.unitTitle} inquiry — book a quick visit`, html, text };
}