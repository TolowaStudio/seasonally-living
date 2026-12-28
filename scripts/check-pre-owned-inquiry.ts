// SL-66: pre-owned "I'm Interested" flow — UI labels, staff mail unit block, buyer visit auto-reply.
// Run: node --experimental-strip-types scripts/check-pre-owned-inquiry.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  preOwnedVisitUrl,
  preOwnedInquiryAckEmail,
  preOwnedPhotoUrl,
  staffPreOwnedTextLines,
  staffVisitMailHtml,
} from "../src/lib/pre-owned-inquiry-mail.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const unit = {
  title: "2019 Cal Spas Escape",
  slug: "2019-cal-spas-escape",
  pageUrl: "https://www.seasonallyliving.com/pre-owned/2019-cal-spas-escape",
  photoUrl: preOwnedPhotoUrl("seasonally-living/pre-owned/2019-cal-spas-escape/1", 600),
  photoAlt: "Cal Spas on the showroom floor",
};

assert.match(preOwnedPhotoUrl("seasonally-living/pre-owned/x/1"), /res\.cloudinary\.com\/tolowa-studio/);
assert.equal(preOwnedVisitUrl("https://www.seasonallyliving.com/"), "https://www.seasonallyliving.com/visit?interest=pre-owned");
// SL-136: a configured calendar never turns this reply back into a booking request.
const prev = process.env.NEXT_PUBLIC_BOOKING_URL;
process.env.NEXT_PUBLIC_BOOKING_URL = "https://book.example.test/kimberly";
assert.equal(preOwnedVisitUrl("https://www.seasonallyliving.com"), "https://www.seasonallyliving.com/visit?interest=pre-owned");
if (prev === undefined) delete process.env.NEXT_PUBLIC_BOOKING_URL;
else process.env.NEXT_PUBLIC_BOOKING_URL = prev;

const lines = staffPreOwnedTextLines(unit);
assert.ok(lines.some((l) => l.includes(unit.pageUrl)), "staff text must include listing URL");
assert.ok(lines.some((l) => l.includes(unit.photoUrl!)), "staff text must include photo URL");

const html = staffVisitMailHtml("Name: Pat\nEmail: pat@example.com", unit);
assert.match(html, new RegExp(unit.photoUrl!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(html, /pat@example\.com/);

const ack = preOwnedInquiryAckEmail({
  name: "Pat",
  unitTitle: unit.title,
  visitUrl: "https://www.seasonallyliving.com/visit?interest=pre-owned",
});
assert.match(ack.subject, /2019 Cal Spas Escape/);
for (const body of [ack.text, ack.html]) {
  assert.match(body, /Tuesday to Saturday, 10 to 4, no appointment needed/);
  assert.match(body, /call \(509\) 667-8833 first/);
}
assert.match(ack.html, /Hours and directions/);
assert.doesNotMatch(ack.text, /\bbook\b|15-minute/i);
assert.match(ack.html, /interest=pre-owned/);

const browser = readFileSync(join(root, "src/components/PreOwnedBrowser.tsx"), "utf8");
assert.match(browser, /I'm Interested/);
assert.match(browser, /#inquire/);

const detail = readFileSync(join(root, "src/app/pre-owned/[slug]/page.tsx"), "utf8");
assert.match(detail, /I'm Interested/);
assert.match(detail, /ctaLabel="I'm Interested"/);

const route = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
assert.match(route, /preOwnedInquiryAckEmail/);
assert.match(route, /staffVisitMailHtml/);
assert.match(route, /staffPreOwnedTextLines/);
const staffIdx = route.indexOf("to: staffRecipients()");
const ackIdx = route.lastIndexOf("preOwnedInquiryAckEmail(");
assert.ok(staffIdx > 0 && ackIdx > staffIdx, "buyer ack is sent after the staff notification block");

console.log("check-pre-owned-inquiry: ok");