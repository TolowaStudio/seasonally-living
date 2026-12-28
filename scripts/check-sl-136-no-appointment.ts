// SL-136: the site says walk in or call. Rendered pages, links and events: check-sl-136-runtime.ts. Showroom pages must not read as if a visit needs booking.
// Run: node --experimental-strip-types scripts/check-sl-136-no-appointment.ts
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_FAQS } from "../src/content/page-faqs.ts";
import { RETIRED_COPY, withCurrentCopy } from "../src/content/retired-copy.ts";
import { visitHref } from "../src/lib/visit-copy.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Inspections and pool design visits are appointments (the crew goes to the customer), so only showroom wording is banned.
const BANNED =
  /\bbook(ing)? (a|an|your) (\w+ ){0,2}(visit|try-out|consult|time|slot)|\bbook a (visit|time)\b|request my visit|calendar list|appointments? (are )?welcome|by appointment|quick booking link/i;

const files = ["src/content", "src/components", "src/app", "src/emails", "src/lib"]
  .flatMap((dir) => readdirSync(join(root, dir), { recursive: true }).map((f) => join(dir, String(f))))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith(join("src", "app", "comps")) && !f.endsWith("retired-copy.ts"));
assert.ok(files.length > 100, "the scan must find the source files");
for (const f of [...files, "public/llms.txt"]) {
  const hit = readFileSync(join(root, f), "utf8").match(BANNED);
  assert.equal(hit, null, `${f}: "${hit?.[0]}" reads as if a showroom visit must be booked (SL-136)`);
}
for (const bad of ["Book a visit", "Book a fireplace consult", "Book a swim spa consult", "Book a try-out", "Sundays by appointment"]) assert.match(bad, BANNED);
assert.doesNotMatch("Book your venting inspection before the cold snap", BANNED);

const answer = PAGE_FAQS["/visit"].items.find((i) => i.q === "Do I need an appointment?")?.a ?? "";
assert.match(answer, /^No\. /, "the appointment question is answered with a plain no");

// Text stored in Sanity from the old defaults is swapped on read; anything else is untouched.
for (const [old, now] of RETIRED_COPY) {
  assert.ok(!RETIRED_COPY.has(now), `replacement is itself retired: ${now}`);
  assert.doesNotMatch(now, BANNED);
  assert.deepEqual(withCurrentCopy({ hero: { cta: old }, items: [{ a: old }] }), { hero: { cta: now }, items: [{ a: now }] });
}
const other = { _type: "linePage", n: 3, none: null, list: ["Stoves"], cta: "Request service" };
assert.deepEqual(withCurrentCopy(other), other);
const sanity = readFileSync(join(root, "src/lib/sanity.ts"), "utf8");
assert.equal(sanity.match(/client\.fetch/g)?.length, sanity.match(/withCurrentCopy\(/g)?.length, "every Sanity read goes through withCurrentCopy");

// Invitations open the hours and map; questions open the form.
assert.equal(visitHref("Visit the showroom"), "/visit");
assert.equal(visitHref("Come try a hot tub", "interest=hot-tub"), "/visit?interest=hot-tub");
assert.equal(visitHref("Ask about saunas", "interest=sauna"), "/visit?interest=sauna#book");
assert.equal(visitHref("Request service"), "/visit#book");

// Analytics still finds the form and the plain /visit buttons.
const read = (f: string) => readFileSync(join(root, f), "utf8");
assert.match(read("src/components/LeadForm.tsx"), /<form [^>]*data-lead-form/);
assert.match(read("src/components/Tracking.tsx"), /form\[data-lead-form\]/);
assert.match(read("src/components/Nav.tsx"), /href="\/visit" data-visit-cta/);

console.log("check-sl-136-no-appointment: ok");
