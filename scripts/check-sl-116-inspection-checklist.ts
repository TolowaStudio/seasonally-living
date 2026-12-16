// SL-116 (GTM Pillar 5): the used-hot-tub inspection checklist page.
// Run: node --experimental-strip-types scripts/check-sl-116-inspection-checklist.ts
// Guards: answer block, schema, links to /pre-owned and /pre-owned/sell, sitemap entry, and zero unverified
// store-process or warranty claims (owners have not confirmed the shop's reconditioning process).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECKLIST_ANSWER, CHECKLIST_DESC, CHECKLIST_FAQ, CHECKLIST_GROUPS, CHECKLIST_REDFLAGS, CHECKLIST_TITLE } from "../src/content/used-tub-inspection-guide.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

assert.equal(CHECKLIST_TITLE, "Buying a Used Hot Tub: The Inspection Checklist");
assert.ok(CHECKLIST_ANSWER.length > 80 && CHECKLIST_ANSWER.length < 450, "answer block must be a short quotable paragraph");
assert.ok(CHECKLIST_GROUPS.length >= 6 && CHECKLIST_GROUPS.every((g) => g.items.length >= 3), "checklist needs real depth");
assert.ok(CHECKLIST_FAQ.length >= 3);

// No store-process, reconditioning, testing or warranty claims anywhere in the guide copy.
const text = [CHECKLIST_TITLE, CHECKLIST_DESC, CHECKLIST_ANSWER, ...CHECKLIST_REDFLAGS, ...CHECKLIST_FAQ.flatMap((f) => [f.q, f.a]), ...CHECKLIST_GROUPS.flatMap((g) => [g.title, g.why, ...g.items])].join("\n");
const BANNED: [RegExp, string][] = [
  [/\bwarrant(y|ies)\b|\bguarantee/i, "warranty or guarantee claim"],
  [/\brecondition/i, "reconditioning claim"],
  [/\bwe (inspect|test|repair|replace|clean|sanitiz|wet-test|certif)/i, "store-process claim"],
  [/\bour (shop|techs?|technicians?|process|inspection)\b/i, "store-process claim"],
  [/wet-?tested|certified|inspected (by|in) our/i, "unverified process claim"],
];
for (const [re, why] of BANNED) assert.doesNotMatch(text, re, `guide copy must not make a ${why}`);

const page = read("src/app/pre-owned/inspection-checklist/page.tsx");
assert.match(page, /href="\/pre-owned"/, "page must link to /pre-owned");
assert.match(page, /href="\/pre-owned\/sell"/, "page must link to /pre-owned/sell");
assert.match(page, /faqJsonLd\(CHECKLIST_FAQ\)/, "FAQPage schema required");
assert.match(page, /"@type": "HowTo"/, "HowTo schema required");
assert.match(page, /"@type": "Article"/, "Article schema required");
assert.match(page, /breadcrumbJsonLd/, "BreadcrumbList schema required");
assert.match(page, /data-answer-block/, "answer block required");
assert.match(page, /canonical|socialMeta/, "canonical required");
assert.match(read("src/app/sitemap.ts"), /"\/pre-owned\/inspection-checklist"/, "sitemap must list the page");
assert.match(read("src/app/pre-owned/sell/page.tsx"), /\/pre-owned\/inspection-checklist/, "/pre-owned/sell must link back");
assert.match(read("src/components/PreOwnedGallery.tsx"), /\/pre-owned\/inspection-checklist/, "/pre-owned must link to the checklist");

console.log("check-sl-116-inspection-checklist: ok");
