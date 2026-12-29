import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { FEEDBACK_INTEREST, INTERESTS, INTEREST_IDS, LEAD_INTEREST_IDS } from "@/lib/interests";
import { cleanAttribution, describeTouch } from "@/lib/attribution";
import { cleanEmail, multiLine, oneLine, tagOf } from "@/lib/text";
import { FEEDBACK_PHONE_LIMIT, FEEDBACK_PHONE_WINDOW_MS, feedbackPhoneKey } from "@/lib/lead-guards";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { mailConfigured, sendMail, staffRecipients } from "@/lib/mail";
import { NOTE_CONSENT_TEXT, NOTE_CONSENT_VERSION } from "@/lib/note-consent";
import { signingAvailable } from "@/lib/tokens";
import { confirmLink, linkBase } from "@/lib/note-links";
import { confirmRequestEmail } from "@/emails/note-emails";
import {
  preOwnedVisitUrl,
  preOwnedInquiryAckEmail,
  preOwnedPhotoUrl,
  staffPreOwnedTextLines,
  staffVisitMailHtml,
  type PreOwnedUnitMail,
} from "@/lib/pre-owned-inquiry-mail";
import type { PreOwnedSpa } from "@/content/types";
import { publicBookingUrl } from "@/lib/public-booking";
import { maybeSendVisitAck } from "@/lib/visit-ack-send";
import { getGuide, getPreOwnedSpa } from "@/lib/sanity";
import { leadStoreConfigured, storeLead } from "@/lib/lead-store";
import { dispatchLeadMetaCapi } from "@/lib/lead-meta-dispatch";

// POST /api/lead: visit requests ("visit") and note / guide signups ("note").
// Order (TS-4997): validate -> save to Twenty (store of record) -> email. The visitor sees success if either the
// Twenty write or the staff email worked, and an error only if both failed.
// Every error is { success: false, error, code }. A caller can never put a CR/LF or other control
// character into a subject, header or reply-to: every reflected field goes through oneLine().

type Payload = {
  kind?: unknown;
  interest?: unknown;
  interests?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  when?: unknown;
  message?: unknown;
  optIn?: unknown;
  source?: unknown;
  unit?: unknown;
  guide?: unknown;
  attribution?: unknown;
  sl_hp?: unknown; // honeypot
  eventId?: unknown;
  fbp?: unknown;
  fbc?: unknown;
};

const MAX_BODY = 20_000;
const fail = (status: number, code: string, error: string, headers?: Record<string, string>) =>
  NextResponse.json({ success: false, error, code }, { status, headers });
const label = (id: string) => (id === FEEDBACK_INTEREST ? "Private feedback for Cam" : (INTERESTS.find((i) => i.id === id)?.label ?? id));

export async function POST(req: NextRequest) {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !mailConfigured() && !leadStoreConfigured()) {
    console.error(JSON.stringify({ event: "lead.error", code: "not_configured", note: "no BREVO_API_KEY, and no TWENTY_API_URL/TWENTY_API_KEY for the client workspace" }));
    return fail(503, "not_configured", "The form is temporarily unavailable. Please call (509) 667-8833.");
  }
  // Twenty still saves the lead, so this is a degraded mode, not a lead error: warn instead of tripping the
  // lead-error alert on every submission. /api/health reports the missing mail key (complete:false).
  if (isProd && !mailConfigured()) console.warn(JSON.stringify({ event: "lead.mail_skipped", code: "mail_not_configured" }));

  const ip = clientIp(req.headers);
  const byIp = rateLimit(`ip:${ip}`, 8, 10 * 60_000);
  if (!byIp.ok) return fail(429, "rate_limited", "Too many requests. Please wait a few minutes or call (509) 667-8833.", { "Retry-After": String(byIp.retryAfter) });
  if (!rateLimit("global", 300, 60 * 60_000).ok) return fail(429, "rate_limited", "We're getting a lot of requests right now. Please call (509) 667-8833.", { "Retry-After": "600" });

  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "too_large", "Request too large");
  let d: Payload;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return fail(413, "too_large", "Request too large");
    d = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Invalid request");
  }
  if (!d || typeof d !== "object" || Array.isArray(d)) return fail(400, "bad_json", "Invalid request");

  // Bots fill the hidden field; pretend success and do nothing.
  if (typeof d.sl_hp === "string" && d.sl_hp.trim()) {
    console.warn(
      JSON.stringify({
        event: "lead.honeypot_drop",
        kind: d.kind === "note" ? "note" : d.kind === "visit" ? "visit" : "unknown",
        ts: new Date().toISOString(),
        marker: "sl_hp",
      }),
    );
    return NextResponse.json({ success: true });
  }

  const kind = d.kind === "note" ? "note" : "visit";
  const email = cleanEmail(d.email);
  const name = oneLine(d.name, kind === "note" ? 60 : 120);
  // "Tell Cam directly" (/review): a way to reply (email or phone) and the message. Name is optional.
  const feedback = kind === "visit" && d.interest === FEEDBACK_INTEREST;
  if (feedback) {
    if (oneLine(d.email, 254) && !email) return fail(400, "bad_email", "That email doesn't look right");
    const phone = oneLine(d.phone, 40);
    if (!email && !phone) return fail(400, "missing_contact", "Please add an email or phone so Cam can reply");
    if (!multiLine(d.message, 2000)) return fail(400, "missing_message", "Please tell us what happened");
    if (!email && phone) {
      const byPhone = rateLimit(feedbackPhoneKey(phone), FEEDBACK_PHONE_LIMIT, FEEDBACK_PHONE_WINDOW_MS);
      if (!byPhone.ok) {
        return fail(429, "rate_limited", "That number was just used. Please wait a few minutes or call (509) 667-8833.", {
          "Retry-After": String(byPhone.retryAfter),
        });
      }
    }
  } else {
    if (!email) return fail(400, "bad_email", "Please enter a valid email");
    if (kind === "visit" && !name) return fail(400, "missing_name", "Please add your name");
  }
  if (email && !rateLimit(`email:${email}`, 4, 60 * 60_000).ok) return fail(429, "rate_limited", "That address was just used. Please check your inbox, or call (509) 667-8833.", { "Retry-After": "900" });

  // Guide signups: the guide decides the interest tag.
  const guideSlug = oneLine(d.guide, 96);
  const guide = kind === "note" && guideSlug ? await getGuide(guideSlug) : undefined;
  if (kind === "note" && guideSlug && !guide) return fail(400, "bad_guide", "That guide wasn't found");

  const rawInterests = kind === "note" ? (Array.isArray(d.interests) ? d.interests : []) : [d.interest];
  const interests = [...new Set([...(guide ? [guide.interest] : []), ...rawInterests.map((i) => oneLine(i, 40))])].filter((i) => (kind === "visit" ? LEAD_INTEREST_IDS : INTEREST_IDS).includes(i)).slice(0, 8);
  const tags = interests.map(label).join(", ") || "General";

  // A unit is only accepted if its slug is a real pre-owned spa; the title is then rebuilt from our data.
  let unit = "";
  let preOwnedSpa: PreOwnedSpa | null = null;
  if (kind === "visit" && interests.includes("pre-owned")) {
    const slug = /\(([a-z0-9-]{1,96})\)\s*$/.exec(oneLine(d.unit, 200))?.[1];
    const spa = slug ? await getPreOwnedSpa(slug) : null;
    if (spa) {
      unit = oneLine(`${spa.title} (${spa.slug})`, 160);
      preOwnedSpa = spa;
    }
  }

  const optIn = kind === "note" || (!feedback && d.optIn === true);
  // A note signup without a working confirmation link would look like success while storing nothing.
  if (kind === "note" && !signingAvailable()) {
    console.error(JSON.stringify({ event: "lead.error", code: "no_signing_secret", note: "NOTE_SIGNING_SECRET unset: note signups disabled" }));
    return fail(503, "not_configured", "Signups are temporarily unavailable. Please call (509) 667-8833.");
  }
  const source = oneLine(d.source, 200);
  const attribution = cleanAttribution(d.attribution);
  const rid = randomUUID().slice(0, 8);
  const base = linkBase(req.nextUrl.origin);
  const preOwnedMail: PreOwnedUnitMail | undefined = preOwnedSpa
    ? {
        title: preOwnedSpa.title,
        slug: preOwnedSpa.slug,
        pageUrl: `${base}/pre-owned/${preOwnedSpa.slug}`,
        ...(preOwnedSpa.photos?.[0]
          ? {
              photoUrl: preOwnedPhotoUrl(preOwnedSpa.photos[0].image, 600),
              photoAlt: oneLine(preOwnedSpa.photos[0].alt || preOwnedSpa.title, 200),
            }
          : {}),
      }
    : undefined;

  // Store of record first, so a mail outage can't lose the lead.
  const message = multiLine(d.message, 2000);
  const stored = await storeLead({
    kind, feedback, interests, name, email, phone: oneLine(d.phone, 40), message, when: oneLine(d.when, 120), unit,
    guide: guide?.slug, source, origin: base, optIn, attribution, rid, submittedAt: new Date(),
  });

  const subject = feedback ? `Private feedback for Cam${name ? ` from ${name}` : ""}` : kind === "visit" ? `Visit request: ${name} (${tags})${unit ? ` - ${unit}` : ""}` : `Note signup (unconfirmed): ${email} (${tags})${guide ? ` - ${guide.title}` : ""}`;
  const text = [
    feedback
      ? "Private feedback for Cam from the /review page. This person was also invited to post a public Google review; this form is a direct line, not a filter."
      : kind === "visit" ? "New contact form message from seasonallyliving.com" : "New Seasonally Living note signup (waiting on email confirmation)",
    "",
    `Name: ${name || "-"}`,
    `Email: ${email || "-"}`,
    `Phone: ${oneLine(d.phone, 40) || "-"}`,
    `Interest: ${tags}`,
    guide ? `Guide: ${guide.title}` : "",
    unit ? `Unit: ${unit}` : "",
    kind === "visit" && !feedback ? `Best time: ${oneLine(d.when, 120) || "-"}` : "",
    feedback ? "" : `Note opt-in: ${optIn ? "yes (double opt-in email sent)" : "no"}`,
    `Source page: ${source || "-"}`,
    "",
    `First touch: ${describeTouch(attribution.first)}`,
    `Last touch: ${describeTouch(attribution.last)}`,
    `Ref: ${rid}`,
    `CRM: ${stored.ok ? `saved in Twenty${stored.id ? ` (${stored.id})` : ""}` : "NOT saved in Twenty. Please add it by hand."}`,
    "",
    kind === "visit" ? `Message:\n${message || "(none)"}` : "",
    ...(preOwnedMail ? staffPreOwnedTextLines(preOwnedMail) : []),
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");

  // Double opt-in: nothing is added to any list until the signed link is clicked.
  let pending = false;
  async function sendConfirmation(): Promise<boolean> {
    if (!optIn) return true;
    const link = signingAvailable()
      ? confirmLink(base, { e: email!, n: name || undefined, i: interests, s: source, g: guide?.slug, ct: NOTE_CONSENT_TEXT, cv: NOTE_CONSENT_VERSION, ts: Date.now(), rid })
      : null;
    if (!link) {
      console.error(JSON.stringify({ event: "lead.warn", rid, code: "no_signing_secret", note: "NOTE_SIGNING_SECRET unset: double opt-in email not sent" }));
      return true;
    }
    const m = confirmRequestEmail({ name: name || undefined, interests, confirmUrl: link, guideTitle: guide?.title });
    const sent = await sendMail({ to: email!, subject: m.subject, text: m.text, html: m.html });
    // A skipped send only counts as sent in local dev (it is logged there). In production it means no mail key.
    const ok = sent.ok || (!!sent.skipped && !isProd);
    pending = ok;
    return ok;
  }

  // A note signup sends the confirmation first, so a failed send (and the person's retry) can't pile duplicate staff emails.
  // A visit request always reaches staff first: the confirmation is a bonus.
  // If it can't go out but the signup is saved in Twenty, the visitor still gets success (pending: false) and staff follow up.
  let confirmFailed = false;
  if (kind === "note" && !(await sendConfirmation())) {
    if (!stored.ok) return fail(502, "confirm_failed", "We couldn't send the confirmation email. Please try again.");
    confirmFailed = true;
  }
  const staffHtml = kind === "visit" && preOwnedMail ? staffVisitMailHtml(text, preOwnedMail) : undefined;
  const staff = await sendMail({
    to: staffRecipients(),
    subject: confirmFailed ? `${subject} [confirmation email failed]` : subject,
    text,
    ...(staffHtml ? { html: staffHtml } : {}),
    replyTo: email ?? undefined,
  });
  const devSkip = !!staff.skipped && !isProd;
  if (!staff.ok && !devSkip) {
    console.error(JSON.stringify({ event: "lead.mail_error", rid, status: staff.status, stored: stored.ok }));
    if (!stored.ok) {
      console.error(JSON.stringify({ event: "lead.error", rid, code: "lost", note: "Twenty write and staff email both failed" }));
      return fail(502, "delivery_failed", "We couldn't send that. Please call (509) 667-8833.");
    }
  }
  if (kind === "visit") {
    await sendConfirmation();
    if (preOwnedMail && email) {
      const ack = preOwnedInquiryAckEmail({ name, unitTitle: preOwnedMail.title, visitUrl: preOwnedVisitUrl(base) });
      const ackMail = await sendMail({ to: email, subject: ack.subject, text: ack.text, html: ack.html });
      const ackSkip = !!ackMail.skipped && !isProd;
      if (!ackMail.ok && !ackSkip) {
        console.error(JSON.stringify({ event: "lead.mail_error", rid, note: "pre_owned_ack", status: ackMail.status, stored: stored.ok }));
      }
    } else {
      await maybeSendVisitAck({
        kind,
        feedback,
        email,
        name,
        rid,
        isProd,
        bookingUrl: publicBookingUrl(),
        sendMail,
      });
    }
  }

  console.log(JSON.stringify({
    event: "lead",
    rid,
    kind,
    interests,
    guide: guide?.slug,
    unit: unit || undefined,
    source: source.split("?")[0],
    optIn,
    pendingConfirmation: pending,
    who: email ? await tagOf(email) : undefined,
    emailDomain: email ? email.split("@")[1] : undefined,
    attribution,
    staffMail: staff.ok ? "sent" : devSkip ? "dev-log" : "failed",
    crm: stored.ok ? stored.mode : stored.skipped ? "not-configured" : "failed",
  }));

  dispatchLeadMetaCapi({
    feedback,
    kind,
    rawEventId: d.eventId,
    rawFbp: d.fbp,
    rawFbc: d.fbc,
    email,
    phone: d.phone,
    base,
    source,
    interests,
    userAgent: req.headers.get("user-agent"),
    clientIp: ip,
  });

  return NextResponse.json({ success: true, pending, ...(confirmFailed ? { confirmFailed: true } : {}) });
}
