// Pre-owned "I'm Interested" inquiry mail (pure; importable from scripts/check-pre-owned-inquiry.ts).

import { renderEmail } from "../emails/render.ts";
import { CLOUDINARY_BASE } from "./cloudinary.ts";
import { escapeHtml } from "./text.ts";

export function preOwnedPhotoUrl(publicId: string, width = 1200): string {
  const id = publicId.replace(/^\/+/, "");
  return `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_${width}/${id}`;
}

/** Hours, map and phone: where the pre-owned auto-reply sends the buyer (SL-136: no booking needed). */
export function preOwnedVisitUrl(base: string): string {
  return `${base.replace(/\/$/, "")}/visit?interest=pre-owned`;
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

export function preOwnedInquiryAckEmail(o: { name: string; unitTitle: string; visitUrl: string }) {
  const first = o.name ? `Hi ${o.name},` : "Hi,";
  const { html, text } = renderEmail({
    preheader: "Come see this spa Tuesday to Saturday, 10 to 4. No appointment needed.",
    heading: `We got your note about ${o.unitTitle}`,
    paragraphs: [
      `${first} thanks for telling us you're interested in this pre-owned spa. Kimberly or someone from the shop will follow up if they need anything else.`,
      "Come see it Tuesday to Saturday, 10 to 4, no appointment needed. Kimberly can walk the tub with you, answer questions, and help with next steps. To be sure she's in, call (509) 667-8833 first.",
    ],
    cta: { label: "Hours and directions", href: o.visitUrl },
    footerNote: "Prefer to talk now? Call (509) 667-8833.",
  });
  return { subject: `Your ${o.unitTitle} inquiry — come see it any time we're open`, html, text };
}