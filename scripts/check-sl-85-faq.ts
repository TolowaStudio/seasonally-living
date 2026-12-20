// SL-85: core pages carry a FAQ block and FAQPage schema built from the same list.
// Run: node --experimental-strip-types scripts/check-sl-85-faq.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FAQ_PAGE_IDS, FAQ_TOKENS, PAGE_FAQS, fillFaqTokens } from "../src/content/page-faqs.ts";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// 0. The SL-85 route list is pinned here, so emptying PAGE_FAQS / FAQ_PAGE_IDS cannot pass.
//    (/venting keeps its own FAQPage and is proven in scripts/verify-sl-85-built.mjs.)
const REQUIRED = ["/spa-care", "/fireplaces", "/hot-tubs", "/swim-spas", "/service", "/pre-owned", "/saunas"];
for (const id of REQUIRED) {
  assert.ok(PAGE_FAQS[id]?.items.length >= 4, `${id} must have a FAQ list in PAGE_FAQS`);
  assert.ok((FAQ_PAGE_IDS as readonly string[]).includes(id), `${id} must be in FAQ_PAGE_IDS`);
}

// 1. Every core page has a real FAQ list.
assert.deepEqual(Object.keys(PAGE_FAQS).sort(), [...FAQ_PAGE_IDS].sort(), "PAGE_FAQS keys must equal FAQ_PAGE_IDS");
for (const id of FAQ_PAGE_IDS) {
  const b = PAGE_FAQS[id];
  assert.ok(b.items.length >= 4, `${id}: needs at least 4 questions (has ${b.items.length})`);
  const qs = new Set<string>();
  for (const f of b.items) {
    assert.ok(f.q.trim().endsWith("?"), `${id}: question must end with "?": ${f.q}`);
    assert.ok(f.a.trim().length >= 25, `${id}: answer too thin: ${f.q}`);
    assert.ok(!qs.has(f.q), `${id}: duplicate question: ${f.q}`);
    qs.add(f.q);
    assert.doesNotMatch(f.q, /[{}]/, `${id}: braces in question: ${f.q}`);
    assert.doesNotMatch(f.a.replace(/\{\{(phone|address|hours)\}\}/g, ""), /[{}]/, `${id}: stray or malformed token in "${f.q}"`);
    for (const t of f.a.match(/\{\{[^}]*\}\}/g) ?? []) assert.ok((FAQ_TOKENS as readonly string[]).includes(t), `${id}: unknown token ${t}`);
    assert.deepEqual(violations(`${f.q} ${f.a}`), [], `${id}: banned claim in "${f.q}"`);
    assert.doesNotMatch(f.a, /warrant|financ|\$\d|per month|guarantee/i, `${id}: unconfirmed warranty/financing/price claim in "${f.q}"`);
  }
}

// 1b. Token fill actually runs: nothing is left over, "$" in a value is literal, and each value lands in the text.
const contact = { phone: "(509) 000-0000", address: "1 Test Rd, Town, WA 99999", hours: "Mon: 9am – 5pm; Tue: $5 off" };
for (const id of FAQ_PAGE_IDS) {
  for (const f of PAGE_FAQS[id].items) {
    const out = fillFaqTokens(f.a, contact);
    assert.doesNotMatch(out, /\{\{|\}\}/, `${id}: token left after fill in "${f.q}"`);
    for (const [tok, val] of [["{{phone}}", contact.phone], ["{{address}}", contact.address], ["{{hours}}", contact.hours]]) {
      if (f.a.includes(tok)) assert.ok(out.includes(val), `${id}: ${tok} not filled with its value in "${f.q}"`);
    }
  }
}
assert.equal(fillFaqTokens("{{hours}}", { ...contact, hours: "$& $1" }), "$& $1", "$ patterns in a value must stay literal");

// 2. Pages that already ship their own FAQ keep it (no double FAQPage on one URL).
for (const own of ["src/app/venting/page.tsx", "src/app/pre-owned/sell/page.tsx", "src/app/areas/[town]/page.tsx"]) {
  assert.match(read(own), /FAQPage|faqJsonLd/, `${own} should keep its own FAQPage`);
  assert.doesNotMatch(read(own), /FaqSection/, `${own} must not also render the shared FaqSection`);
}

// 3. Wiring: each core page renders FaqSection with its own id; LinePage covers the line routes.
const direct: Record<string, string> = {
  "/": "src/app/page.tsx",
  "/fireplaces": "src/app/fireplaces/page.tsx",
  "/service": "src/app/service/page.tsx",
  "/visit": "src/app/visit/page.tsx",
};
for (const [id, file] of Object.entries(direct)) {
  assert.match(read(file), new RegExp(`<FaqSection pageId="${id}"`), `${file} must render <FaqSection pageId="${id}">`);
}
assert.match(read("src/components/LinePage.tsx"), /<FaqSection pageId=\{pageId\}/, "LinePage must render FaqSection");
for (const id of ["/hot-tubs", "/swim-spas", "/saunas", "/pre-owned", "/pools", "/spa-care"]) {
  const slug = id.slice(1);
  const page = read(`src/app/${slug}/page.tsx`);
  assert.match(page, new RegExp(`<LinePage\\s+pageId="${id}"`), `${id} must render through LinePage`);
}

// 4. Schema and visible block come from one list.
const comp = read("src/components/FaqSection.tsx");
assert.match(comp, /faqJsonLd\(items\)/, "FaqSection must build FAQPage JSON-LD from items");
assert.match(comp, /items\.map\(\(f\) => \(\s*<details/, "FaqSection must render the same items as <details>");
assert.match(comp, /fillFaqTokens\(f\.a, contact\)/, "answers must have tokens filled before both uses");
// The rendered output (schema = visible, one block per page, /venting included) is proven on the built HTML:
// scripts/verify-sl-85-built.mjs, run in CI after `npm run build`.

console.log("check-sl-85-faq: ok");
