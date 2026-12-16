// SL-117: Pillar 4 wellness articles. Run: node --experimental-strip-types scripts/check-sl-117-wellness-articles.ts
// Fails if: disease-treatment language appears, an article lacks evidence grades / FAQ / Solara+Aura mentions,
// the owner-review gate lets a draft out in production, or a draft reaches the sitemap or is indexable.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EVIDENCE_KEY, WELLNESS_ARTICLES, WELLNESS_DISCLAIMER } from "../src/content/wellness-articles.ts";
import { isArticleIndexable, isArticleVisible } from "../src/lib/wellness-gate.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Disease-treatment language. "treats/cures/prevents X" is only allowed in the explicit negation sentences below.
const BANNED = [
  /\b(cures?|cured|curing)\b/i, /\b(treats?|treated|treating|treatment)\b/i, /\bprevents?\b/i, /\bheals?\b/i,
  /\b(cancer|diabetes|alzheimer|dementia|arthritis|fibromyalgia|depression|anxiety disorder|hypertension|stroke|heart disease|cardiovascular|mortality|detox)/i,
  /\breduces? (the )?risk\b/i, /\bclinically proven\b/i, /\bFDA[- ]approved\b/i,
];
// Sentences that deny a claim are the only place those verbs may appear.
const NEGATION = /\b(won't|don't|doesn't|not|neither|never|cannot|can't|no)\b/i;

function texts(a: (typeof WELLNESS_ARTICLES)[number]): string[] {
  return [
    a.title, a.description, a.lead, a.cta.title, a.cta.body,
    ...a.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.evidence ?? []).flatMap((e) => [e.claim, e.note])]),
    ...a.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

for (const a of [...WELLNESS_ARTICLES.map((x) => ({ name: x.slug, t: texts(x).concat(WELLNESS_DISCLAIMER) }))]) {
  for (const para of a.t) {
    for (const sentence of para.split(/(?<=[.!?])\s+/)) {
      for (const re of BANNED) {
        if (re.test(sentence)) assert.ok(NEGATION.test(sentence), `${a.name}: disease-treatment language: "${sentence}"`);
      }
      assert.ok(!/\b(cancer|diabetes|alzheimer|dementia|arthritis|fibromyalgia|heart disease|cardiovascular|mortality|detox)/i.test(sentence), `${a.name}: named condition: "${sentence}"`);
    }
  }
}

assert.equal(WELLNESS_ARTICLES.length, 2);
for (const a of WELLNESS_ARTICLES) {
  const all = texts(a).join(" ");
  assert.match(all, /Solara/, `${a.slug}: mentions Cal Spas Solara`);
  assert.match(all, /Cal Aura/, `${a.slug}: mentions Cal Aura`);
  assert.ok(a.faqs.length >= 4, `${a.slug}: FAQ`);
  const ev = a.sections.flatMap((s) => s.evidence ?? []);
  assert.ok(ev.length >= 3 && ev.every((e) => e.grade in EVIDENCE_KEY && e.note.length > 10), `${a.slug}: every evidence row graded`);
  assert.equal(a.ownerApproved, false, `${a.slug}: ships as draft until the owner approves (flip only in a reviewed PR with owner sign-off)`);

  // Gate: draft hidden in production, visible in dev or with the preview flag; never indexable.
  assert.equal(isArticleVisible(a, { NODE_ENV: "production" }), false);
  assert.equal(isArticleVisible(a, { NODE_ENV: "production", WELLNESS_PREVIEW: "1" }), true);
  assert.equal(isArticleVisible(a, { NODE_ENV: "development" }), true);
  assert.equal(isArticleIndexable(a), false);
  // Approved articles go public and indexable.
  assert.equal(isArticleVisible({ ownerApproved: true }, { NODE_ENV: "production" }), true);
  assert.equal(isArticleIndexable({ ownerApproved: true }), true);

  // Route wiring: page exists and renders through the gated component.
  const page = readFileSync(join(root, `src/app${a.path}/page.tsx`), "utf8");
  assert.match(page, new RegExp(`slug="${a.slug}"`));
}

// Component emits Article + FAQPage JSON-LD and noindex for drafts.
const comp = readFileSync(join(root, "src/components/WellnessArticlePage.tsx"), "utf8");
assert.match(comp, /"@type": "Article"/);
assert.match(comp, /faqJsonLd\(a\.faqs\)/);
assert.match(comp, /index: false/);
assert.match(comp, /notFound\(\)/);

// Sitemap lists only approved articles.
const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
assert.match(sitemap, /WELLNESS_ARTICLES\.filter\(\(a\) => a\.ownerApproved\)/, "sitemap must list only owner-approved articles");

console.log("ok: wellness articles are evidence-graded, claim-free, gated for owner review");
