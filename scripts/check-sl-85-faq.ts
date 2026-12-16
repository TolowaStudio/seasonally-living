// SL-85: core pages carry a FAQ block and FAQPage schema built from the same list.
// Run: node --experimental-strip-types scripts/check-sl-85-faq.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FAQ_PAGE_IDS, FAQ_TOKENS, PAGE_FAQS } from "../src/content/page-faqs.ts";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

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
    for (const t of f.a.match(/\{\{[^}]*\}\}/g) ?? []) assert.ok((FAQ_TOKENS as readonly string[]).includes(t), `${id}: unknown token ${t}`);
    assert.deepEqual(violations(`${f.q} ${f.a}`), [], `${id}: banned claim in "${f.q}"`);
    assert.doesNotMatch(f.a, /warrant|financ|\$\d|per month|guarantee/i, `${id}: unconfirmed warranty/financing/price claim in "${f.q}"`);
  }
}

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
  assert.match(page, new RegExp(`LinePage pageId="${id}"`), `${id} must render through LinePage`);
}

// 4. Schema and visible block come from one list.
const comp = read("src/components/FaqSection.tsx");
assert.match(comp, /faqJsonLd\(items\)/, "FaqSection must build FAQPage JSON-LD from items");
assert.match(comp, /items\.map\(\(f\) => \(\s*<details/, "FaqSection must render the same items as <details>");
assert.match(comp, /fillFaqTokens\(f\.a, settings\)/, "answers must have tokens filled before both uses");

console.log("check-sl-85-faq: ok");
