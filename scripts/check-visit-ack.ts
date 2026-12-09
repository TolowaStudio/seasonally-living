// Run: node --experimental-strip-types scripts/check-visit-ack.ts   (SL-67)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { visitAckEmail } from "../src/lib/visit-ack-email.ts";
import { publicBookingUrl } from "../src/lib/public-booking.ts";
import { BOOKING_CALENDAR_CTA, VISIT_SMALL_BUSINESS_DISCLAIMER } from "../src/lib/visit-copy.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const plain = visitAckEmail({ name: "Alex" });
assert.match(plain.subject, /visit request/i);
assert.match(plain.text, /Hi Alex/);
assert.match(plain.text, /1407 Maiden Ln/);
assert.match(plain.text, /\(509\) 667-8833/);
assert.ok(!plain.text.includes(BOOKING_CALENDAR_CTA), "no calendar CTA without booking URL");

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

assert.ok(VISIT_SMALL_BUSINESS_DISCLAIMER.includes("family showroom"), "disclaimer names small family showroom");

const route = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
assert.match(route, /visitAckEmail/, "lead route sends visit acknowledgment email");
assert.match(route, /sendVisitAck/);

const leadForm = readFileSync(join(root, "src/components/LeadForm.tsx"), "utf8");
assert.match(leadForm, /VISIT_SMALL_BUSINESS_DISCLAIMER|showVisitDisclaimer/);
assert.match(leadForm, /bookingUrl/);

const visitPage = readFileSync(join(root, "src/app/visit/page.tsx"), "utf8");
assert.match(visitPage, /publicBookingUrl/);
assert.match(visitPage, /BOOKING_CALENDAR_CTA/);
assert.match(visitPage, /VISIT_SMALL_BUSINESS_DISCLAIMER/);

console.log("check-visit-ack: ok");