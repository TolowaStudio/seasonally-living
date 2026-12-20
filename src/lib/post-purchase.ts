// SL-74: post-delivery follow-up set. CODE ONLY: nothing here sends. Activation of customer sends waits on
// SL-34's approval (n8n or Brevo wiring is a separate, approved step).
//
// Sequence (days after delivery): spa-registration check-in -> 1-10 score -> Google review link.
//
// Review-policy rules (Google's review policy, FTC 2024 consumer-review rule), same as src/content/review-requests.ts:
//  - The score is PRIVATE feedback. It must never decide who is shown the Google link. Every buyer gets the same
//    review link whatever they score ("review gating" is banned), including right after they submit a score.
//  - No reward for a review or a score. Nothing in these messages mentions one.
//  - The link is the Google review URL once googleReviewUrl is populated in Sanity; until then it falls back to
//    the /review landing page, which holds the same Google button (and the Maps stop-gap).
// Pure functions with relative imports so scripts/check-sl-74-post-purchase.ts runs under plain node.

export const SCORE_MIN = 1;
export const SCORE_MAX = 10;
export const SCORE_VALUES = Array.from({ length: SCORE_MAX }, (_, i) => SCORE_MIN + i);

/** An integer 1-10 (number or numeric string), else null. */
export function parseScore(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\s*\d{1,2}\s*$/.test(v) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= SCORE_MIN && n <= SCORE_MAX ? n : null;
}

export type PostPurchaseStepId = "spa-registration" | "feedback-score" | "review-link";

/** Day offsets from the delivery date. Review stays at day 7 to match the SL-34 request. */
export const POST_PURCHASE_SEQUENCE: readonly { id: PostPurchaseStepId; dayAfterDelivery: number }[] = [
  { id: "spa-registration", dayAfterDelivery: 3 },
  { id: "feedback-score", dayAfterDelivery: 5 },
  { id: "review-link", dayAfterDelivery: 7 },
];

export type PostPurchaseInput = {
  firstName?: string;
  /** Plain words, e.g. "spa". Defaults to "spa" for the registration reminder. */
  purchase?: string;
  /** Who helped them, e.g. "Kimberly". Optional: the score question falls back to "How did we do?". */
  staffName?: string;
  /** Opaque order/customer reference carried into the score link so staff can match it. Optional. */
  ref?: string;
  /** Site origin, e.g. https://www.seasonallyliving.com (no trailing slash needed). */
  siteUrl: string;
  /** Sanity googleReviewUrl; empty falls back to <siteUrl>/review. */
  googleReviewUrl?: string;
  phoneDisplay: string;
  /** Link to the manufacturer registration page, when we have it. Optional. */
  registrationUrl?: string;
};

export type Message = { subject: string; text: string; html: string };

const hi = (n?: string) => (n?.trim() ? n.trim().split(/\s+/)[0] : "there");
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const origin = (u: string) => u.trim().replace(/\/+$/, "");
const BTN = "display:inline-block;padding:12px 22px;background:#c56a3c;color:#fff;border-radius:999px;text-decoration:none;font-weight:600";
const SMALL = "color:#777;font-size:12px";

/** The review link every buyer gets: the Google URL when configured, else the /review page. */
export function reviewLinkOf(i: Pick<PostPurchaseInput, "siteUrl" | "googleReviewUrl">): string {
  return i.googleReviewUrl?.trim() || `${origin(i.siteUrl)}/review`;
}

/** Score link for one value; the landing page confirms before saving (mail scanners that prefetch links record nothing). */
export function scoreLink(i: Pick<PostPurchaseInput, "siteUrl" | "ref">, score: number): string {
  const q = new URLSearchParams({ s: String(score) });
  if (i.ref?.trim()) q.set("r", i.ref.trim().slice(0, 40));
  return `${origin(i.siteUrl)}/review/score?${q}`;
}

const sign = (i: PostPurchaseInput) => ({
  text: ["Thank you,", "Cam & Susan McNeill and the crew", `Seasonally Living by Chim Chimney · ${i.phoneDisplay}`].join("\n"),
  html: `<p>Thank you,<br>Cam &amp; Susan McNeill and the crew<br>Seasonally Living by Chim Chimney &middot; ${esc(i.phoneDisplay)}</p>`,
});

export function spaRegistrationEmail(i: PostPurchaseInput): Message {
  const name = hi(i.firstName);
  const what = i.purchase?.trim() || "spa";
  const reg = i.registrationUrl?.trim();
  const ask = `Hope everything's good with your ${what}. Have you had the opportunity to register it?`;
  const why = "Registering puts your warranty on file with the manufacturer. It only takes a few minutes, and if you'd like a hand, call the shop and we'll walk you through it.";
  const s = sign(i);
  return {
    subject: `Quick check-in on your new ${what}`,
    text: [`Hi ${name},`, "", ask, "", why, ...(reg ? ["", `Register here: ${reg}`] : []), "", s.text].join("\n"),
    html: `<p>Hi ${esc(name)},</p><p>${esc(ask)}</p><p>${esc(why)}</p>${reg ? `<p><a href="${esc(reg)}" style="${BTN}">Register your ${esc(what)}</a></p>` : ""}${s.html}`,
  };
}

export function feedbackScoreEmail(i: PostPurchaseInput): Message {
  const name = hi(i.firstName);
  const who = i.staffName?.trim();
  const q = who ? `How was ${who}? On a scale of 1 to 10, how did we do?` : "How did we do? On a scale of 1 to 10, how would you rate your experience?";
  const note = "Your answer goes straight to Cam, not to a review site, and we read every one. Tell us how it went whatever the number is.";
  const s = sign(i);
  const links = SCORE_VALUES.map((n) => ({ n, url: scoreLink(i, n) }));
  return {
    subject: "How did we do? One tap, 1 to 10",
    text: [`Hi ${name},`, "", q, "", ...links.map((l) => `${l.n}: ${l.url}`), "", note, "", s.text].join("\n"),
    html: `<p>Hi ${esc(name)},</p><p>${esc(q)}</p><p>${links.map((l) => `<a href="${esc(l.url)}" style="${BTN.replace("12px 22px", "10px 14px")};margin:0 4px 8px 0">${l.n}</a>`).join(" ")}</p><p>${esc(note)}</p>${s.html}`,
  };
}

/** Same message for every buyer: no score in, no branching on one. */
export function reviewLinkEmail(i: PostPurchaseInput): Message {
  const name = hi(i.firstName);
  const url = reviewLinkOf(i);
  const body = "If you have a minute, a Google review helps your neighbors find us and tells us how we're doing. Good, bad or in between, we read every one.";
  const fine = "We don't offer anything in return for reviews. You're getting this note because you bought from us.";
  const s = sign(i);
  return {
    subject: "How are we doing?",
    text: [`Hi ${name},`, "", body, "", url, "", s.text, "", fine].join("\n"),
    html: `<p>Hi ${esc(name)},</p><p>${esc(body)}</p><p><a href="${esc(url)}" style="${BTN}">Leave a Google review</a></p>${s.html}<p style="${SMALL}">${esc(fine)}</p>`,
  };
}

export function postPurchaseMessage(step: PostPurchaseStepId, i: PostPurchaseInput): Message {
  return step === "spa-registration" ? spaRegistrationEmail(i) : step === "feedback-score" ? feedbackScoreEmail(i) : reviewLinkEmail(i);
}
