// Run: node --experimental-strip-types scripts/check-visit-ack.ts   (SL-67)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { visitAckEmail } from "../src/lib/visit-ack-email.ts";
import { publicBookingUrl } from "../src/lib/public-booking.ts";
import { BOOKING_CALENDAR_CTA, VISIT_SMALL_BUSINESS_DISCLAIMER } from "../src/lib/visit-copy.ts";
import type { VisitAckMailPayload } from "../src/lib/visit-ack-send.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const plain = visitAckEmail({ name: "Alex" });
assert.match(plain.subject, /got your message/i);
assert.match(plain.text, /Hi Alex/);
assert.match(plain.text, /1407 Maiden Ln/);
assert.match(plain.text, /\(509\) 667-8833/);
assert.ok(!plain.text.includes(BOOKING_CALENDAR_CTA), "no calendar CTA without booking URL");
// SL-136: both formats say walk in, with or without a calendar link.
for (const m of [plain, visitAckEmail({ bookingUrl: "https://calendar.example/slots" })]) {
  for (const body of [m.text, m.html]) assert.match(body, /walk in Tuesday to Saturday, 10 to 4\. No appointment needed\./);
}

const booked = visitAckEmail({ name: "Alex", bookingUrl: "https://calendar.example/slots" });
assert.ok(booked.text.includes(BOOKING_CALENDAR_CTA));
assert.match(booked.text, /https:\/\/calendar\.example\/slots/);

delete process.env.NEXT_PUBLIC_BOOKING_URL;
assert.equal(publicBookingUrl(), undefined);
process.env.NEXT_PUBLIC_BOOKING_URL = " https://calendar.example/book ";
assert.equal(publicBookingUrl(), "https://calendar.example/book");
process.env.NEXT_PUBLIC_BOOKING_URL = "not-a-url";
assert.equal(publicBookingUrl(), undefined);
delete process.env.NEXT_PUBLIC_BOOKING_URL;

assert.match(
  VISIT_SMALL_BUSINESS_DISCLAIMER,
  /walk-ins are always welcome/i,
  "disclaimer must welcome walk-ins",
);
assert.ok(VISIT_SMALL_BUSINESS_DISCLAIMER.includes("family showroom"), "disclaimer names small family showroom");

const { maybeSendVisitAck } = await import("../src/lib/visit-ack-send.ts");

const ackBase = {
  name: "Pat",
  rid: "rid-test",
  isProd: false,
  bookingUrl: undefined as string | undefined,
};

let visitorMails: VisitAckMailPayload[] = [];
const captureSend = async (msg: VisitAckMailPayload) => {
  visitorMails.push(msg);
  return { ok: true, status: 201 };
};

visitorMails = [];
await maybeSendVisitAck({
  ...ackBase,
  kind: "visit",
  feedback: false,
  email: "visitor@example.com",
  sendMail: captureSend,
});
assert.equal(visitorMails.length, 1, "non-feedback visit must send visitor auto-ack");
assert.equal(visitorMails[0].to, "visitor@example.com");
assert.match(visitorMails[0].subject, /got your message/i);
assert.match(visitorMails[0].text, /Hi Pat/);

visitorMails = [];
await maybeSendVisitAck({
  ...ackBase,
  kind: "visit",
  feedback: true,
  email: "cam@example.com",
  sendMail: captureSend,
});
assert.equal(visitorMails.length, 0, "feedback visit must not send visit auto-ack");

visitorMails = [];
await maybeSendVisitAck({
  ...ackBase,
  kind: "note",
  feedback: false,
  email: "note@example.com",
  sendMail: captureSend,
});
assert.equal(visitorMails.length, 0, "note signup must not send visit auto-ack");

visitorMails = [];
await maybeSendVisitAck({
  ...ackBase,
  kind: "visit",
  feedback: false,
  email: "visitor@example.com",
  bookingUrl: "https://calendar.example/15",
  sendMail: captureSend,
});
assert.match(visitorMails[0].text, /https:\/\/calendar\.example\/15/);

const route = read("src/app/api/lead/route.ts");
assert.match(route, /maybeSendVisitAck\(/, "lead route must call shared visit ack sender");
const storeAt = route.indexOf("await storeLead(");
const ackAt = route.indexOf("maybeSendVisitAck(");
assert.ok(storeAt > 0 && ackAt > storeAt, "visit ack runs after Twenty save");

const leadForm = read("src/components/LeadForm.tsx");
const sentBranch = leadForm.match(/if \(status === "sent"\) \{([\s\S]*?)\n  \}\n\n  return \(/)?.[1];
assert.ok(sentBranch, "LeadForm must have a post-submit sent branch");
assert.match(sentBranch, /!unit && bookingUrl/, "success state gates calendar CTA on bookingUrl");
assert.match(sentBranch, /BOOKING_CALENDAR_CTA/);
assert.match(sentBranch, /href=\{bookingUrl\}/, "success state must link to bookingUrl");

const visitPage = read("src/app/visit/page.tsx");
const visitWithoutPreFormCta = visitPage.replace(/\{bookingUrl && \(\s*<p[\s\S]*?<\/p>\s*\)\}\s*/m, "");
assert.match(visitWithoutPreFormCta, /<LeadForm\b/, "visit page must still mount LeadForm when booking URL is unset");
assert.doesNotMatch(
  visitWithoutPreFormCta,
  /\{bookingUrl &&[\s\S]*<LeadForm/,
  "LeadForm must not be conditional on bookingUrl",
);

console.log("check-visit-ack: ok");