// SL-86: answer-block guide template: validation, publish filter, Article + FAQPage JSON-LD with store attribution, hub and route wiring.
// Run: node --experimental-strip-types scripts/check-sl-86-answer-guides.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ANSWER_GUIDES, type AnswerGuide } from "../src/content/answer-guides.ts";
import { answerGuideByline, answerGuideFooter, answerGuideHref, todayPacific, answerGuideArticleJsonLd, answerGuideFaqJsonLd, firstSentence, publishedAnswerGuides, validateAnswerGuide } from "../src/lib/answer-guide.ts";

const good: AnswerGuide = {
  slug: "how-often-test-hot-tub-water",
  kicker: "Hot tubs",
  title: "How often should I test my hot tub water?",
  answer: "Test it about twice a week while you are using the tub. Heavier use or a full bather load means testing more often.",
  sections: [
    { question: "What should I test for?", answer: "At minimum, test pH, alkalinity and sanitizer.", details: "Follow your owner's manual for targets.", bullets: ["pH", "Alkalinity", "Sanitizer"] },
  ],
  faqs: [{ q: "Can I use test strips?", a: "Yes. Strips are fine for routine checks." }],
  publishedAt: "2026-12-01",
  updatedAt: "2026-12-10",
};

assert.deepEqual(validateAnswerGuide(good), [], "fixture guide must validate");
for (const g of ANSWER_GUIDES) assert.deepEqual(validateAnswerGuide(g), [], `shipped guide ${g.slug} must validate`);

// Extraction shape.
assert.equal(firstSentence("Test twice a week. More if busy."), "Test twice a week.");
assert.ok(validateAnswerGuide({ ...good, title: "Hot tub water testing" }).some((m) => /title must be a question/.test(m)));
assert.ok(validateAnswerGuide({ ...good, sections: [{ question: "Testing", answer: "Twice a week." }] }).some((m) => /heading must be a question/.test(m)));
assert.ok(validateAnswerGuide({ ...good, answer: "x".repeat(300) + "." }).some((m) => /first sentence is/.test(m)));
assert.ok(validateAnswerGuide({ ...good, answer: "Do you know? Probably." }).some((m) => /must answer, not ask/.test(m)));
assert.ok(validateAnswerGuide({ ...good, sections: [] }).some((m) => /at least one/.test(m)));
assert.ok(validateAnswerGuide({ ...good, faqs: [{ q: "Same?", a: "a" }, { q: "Same?", a: "b" }] }).some((m) => /twice/.test(m)));

// Publish filter: future-dated, invalid and duplicate-slug guides are held; newest first.
const newer = { ...good, slug: "newer", publishedAt: "2026-12-05" };
const future = { ...good, slug: "future", publishedAt: "2027-01-01" };
const bad = { ...good, slug: "bad", title: "Not a question" };
const dupe = { ...good, publishedAt: "2026-11-01" };
assert.deepEqual(publishedAnswerGuides([good, future, bad, newer, dupe], "2026-12-16").map((g) => g.slug), ["newer"], "a slug used twice is dropped entirely");
assert.deepEqual(publishedAnswerGuides([good, future, bad, newer], "2026-12-16").map((g) => g.slug), ["newer", good.slug]);
assert.deepEqual(publishedAnswerGuides([{ ...good, slug: "b-guide", publishedAt: "2026-12-05" }, newer], "2026-12-16").map((g) => g.slug), ["b-guide", "newer"], "equal dates sort by slug");
assert.ok(validateAnswerGuide({ ...good, sections: [good.sections[0], good.sections[0]] }).some((m) => /twice/.test(m)));
// Pacific day: 2026-12-17 03:00 UTC is still 12-16 in Pacific.
assert.equal(todayPacific(new Date("2026-12-17T03:00:00Z")), "2026-12-16");
assert.equal(todayPacific(new Date("2026-12-17T09:00:00Z")), "2026-12-17");

// Rendered strings the hub and template use.
const store = { name: "Seasonally Living", city: "Wenatchee", state: "WA", line1: "1 Main St", phoneDisplay: "(509) 555-0100" };
assert.equal(answerGuideHref(good.slug), "/guides/how-often-test-hot-tub-water");
assert.equal(answerGuideByline(good, store), "By Seasonally Living, Wenatchee");
assert.equal(answerGuideFooter(store), "Written by the team at Seasonally Living, 1 Main St, Wenatchee, WA. Call (509) 555-0100 or stop by the showroom.");

// Article JSON-LD: store is author and publisher, linked to the site-wide business entity.
const article = answerGuideArticleJsonLd(good, { name: "Seasonally Living" }, "https://www.seasonallyliving.com/");
assert.equal(article["@type"], "Article");
assert.equal(article.headline, good.title);
assert.equal(article.url, "https://www.seasonallyliving.com/guides/how-often-test-hot-tub-water");
assert.equal(article.datePublished, "2026-12-01");
assert.equal(article.dateModified, "2026-12-10");
assert.equal(article.author.name, "Seasonally Living");
assert.equal(article.author["@id"], "https://www.seasonallyliving.com/#business");
assert.deepEqual(article.publisher, article.author);
assert.equal(article.description, "Test it about twice a week while you are using the tub.");
assert.equal(answerGuideArticleJsonLd({ ...good, updatedAt: undefined }, { name: "SL" }, "https://x.test").dateModified, "2026-12-01");

// FAQPage JSON-LD: mirrors the visible FAQs; absent (not empty) when there are none.
const faq = answerGuideFaqJsonLd(good)!;
assert.equal(faq["@type"], "FAQPage");
assert.deepEqual(faq.mainEntity, [{ "@type": "Question", name: "Can I use test strips?", acceptedAnswer: { "@type": "Answer", text: "Yes. Strips are fine for routine checks." } }]);
assert.equal(answerGuideFaqJsonLd({ ...good, faqs: [] }), null);
assert.equal(answerGuideFaqJsonLd({ ...good, faqs: undefined }), null);

// Wiring: the template emits both schemas, /guides/[slug] serves it, the hub and sitemap list published guides.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const tpl = read("src/components/AnswerGuideArticle.tsx");
assert.match(tpl, /answerGuideArticleJsonLd\(/);
assert.match(tpl, /answerGuideFaqJsonLd\(/);
assert.match(tpl, /answerGuideByline\(g, store\)/);
assert.match(tpl, /answerGuideFooter\(store\)/);
assert.match(tpl, /<h1[^>]*>\{g\.title\}/);
assert.match(tpl, /<h2[^>]*>\{sec\.question\}/);
assert.match(read("src/app/guides/[slug]/page.tsx"), /<AnswerGuideArticle guide=\{a\} \/>/);
assert.match(read("src/app/guides/page.tsx"), /publishedAnswerGuides\(ANSWER_GUIDES/);
assert.match(read("src/app/guides/page.tsx"), /href=\{answerGuideHref\(a\.slug\)\}/);
assert.doesNotMatch(read("src/app/guides/page.tsx") + read("src/app/sitemap.ts") + read("src/app/guides/[slug]/page.tsx"), /toISOString\(\)\.slice\(0, 10\)/, "today must be the Pacific date");
assert.match(read("src/app/sitemap.ts"), /publishedAnswerGuides\(ANSWER_GUIDES/);

console.log("check-sl-86-answer-guides: ok");
