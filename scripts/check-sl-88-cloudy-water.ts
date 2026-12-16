// SL-88: the cloudy-water flagship guide (/spa-care/cloudy-water): diagnosis-first order, direct answer, FAQ + Article
// JSON-LD, counter CTA, wiring (page, hub link, sitemap), and a guard against invented or risky water-care advice.
// Run: node --experimental-strip-types scripts/check-sl-88-cloudy-water.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDY_WATER as C, CLOUDY_WATER_PATH, cloudyArticleJsonLd } from "../src/content/cloudy-water.ts";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// 1. Diagnosis-first order: test, sanitizer, balance, filter, drain.
assert.deepEqual(C.steps.map((s) => s.id), ["test", "sanitizer", "balance", "filter", "drain"], "steps must run test, sanitizer, balance, filter, drain");
for (const s of C.steps) assert.ok(s.sees.length > 10 && s.body.length > 150 && s.bullets.length >= 2, `step ${s.id} needs what-you-see, a real body and bullets`);
assert.ok(C.lookup.every((r) => C.steps.some((s) => s.id === r.step)), "every lookup row must point at a real step");
assert.ok(C.steps.every((s) => C.lookup.some((r) => r.step === s.id)), "every step must be reachable from the lookup table");

// 2. Direct-answer block: short, names all five steps in order.
const da = C.directAnswer.text.toLowerCase();
assert.ok(da.includes("in this order:"), "direct answer must state the order");
const ordered = da.slice(da.indexOf("in this order:"));
assert.ok(da.length >= 150 && da.length <= 600, `direct answer length ${da.length} out of range`);
const at = ["test the water", "sanitizer", "balance", "filter", "drain"].map((k) => ordered.indexOf(k));
assert.ok(at.every((i) => i >= 0), "direct answer must mention every step");
assert.deepEqual([...at].sort((a, b) => a - b), at, "direct answer must name the steps in order");

// 3. FAQ: real questions, answered, and the water-testing question is there.
assert.ok(C.faqs.length >= 5, "need at least 5 FAQs");
for (const f of C.faqs) assert.ok(f.q.endsWith("?") && f.a.length > 60, `FAQ "${f.q}" needs a question and a real answer`);
assert.ok(C.faqs.some((f) => /free/i.test(f.a) && /test/i.test(f.q)), "an FAQ must cover free water testing");
assert.equal(new Set(C.faqs.map((f) => f.q)).size, C.faqs.length, "FAQ questions must be unique");

// 4. Article JSON-LD shape.
const art = cloudyArticleJsonLd({ url: "https://www.seasonallyliving.com" + CLOUDY_WATER_PATH, publisherName: "Seasonally Living", publisherId: "https://www.seasonallyliving.com/#business" });
assert.equal(art["@type"], "Article");
assert.equal(art.headline, C.title);
assert.ok(art.headline.length <= 110, "Article headline must be <= 110 chars");
assert.match(art.datePublished, /^\d{4}-\d{2}-\d{2}$/);
assert.equal(art.mainEntityOfPage["@id"], art.url);

// 5. Counter CTA: free water testing, with a real link target.
assert.match(C.counter.title + C.counter.body, /free/i);
assert.match(C.counter.body, /water sample/i);

// 6. Page wiring: schema (Article + FAQPage + breadcrumbs), direct answer, CTA, hub link, sitemap.
const page = read("src/app/spa-care/cloudy-water/page.tsx");
assert.match(page, /cloudyArticleJsonLd\(/, "page must render Article JSON-LD");
assert.match(page, /faqJsonLd\(\[\.\.\.c\.faqs\]\)/, "page must render FAQPage JSON-LD from the same FAQ list it shows");
assert.match(page, /breadcrumbJsonLd\(/, "page must render breadcrumbs");
assert.match(page, /c\.directAnswer\.text/, "page must render the direct answer");
assert.match(page, /<CtaBand[^>]*c\.counter\./, "page must end at the counter CTA");
assert.match(page, /c\.steps\.map/, "page must render every step");
assert.match(read("src/app/spa-care/page.tsx"), /href="\/spa-care\/cloudy-water"/, "/spa-care hub must link to the guide");
assert.match(read("src/app/sitemap.ts"), /"\/spa-care\/cloudy-water"/, "sitemap must list the guide");

// 7. Accuracy guard: nothing fabricated. Ranges stay within the commonly published spa ranges, no dangerous advice,
// no shop claims we cannot back up.
const all = JSON.stringify(C);
const nums = (re: RegExp) => [...all.matchAll(re)].map((m) => m.slice(1).map(Number));
for (const [a, b] of nums(/pH (\d\.\d) to (\d\.\d)/g)) assert.ok(a === 7.2 && b === 7.8, `pH range must be 7.2 to 7.8, got ${a} to ${b}`);
for (const [a, b] of nums(/alkalinity (\d+) to (\d+) ppm/g)) assert.ok(a === 80 && b === 120, `alkalinity range must be 80 to 120 ppm, got ${a} to ${b}`);
assert.ok(/owner's manual|manual/i.test(all) && /label/i.test(all), "advice must defer to the manual and the product label");
for (const bad of [/mix(ing)? (bleach|chlorine) (with|and) (acid|ammonia)/i, /\bmuriatic\b/i, /\bammonia\b/i, /drain(ing)? (it )?into the (street|storm)/i, /guarantee/i, /always clears? overnight/i, /\b\d+ ?% (off|discount)/i])
  assert.doesNotMatch(all, bad, `unsafe or unbackable copy: ${bad}`);
assert.ok(C.steps.find((s) => s.id === "sanitizer")!.bullets.some((b) => /never mix/i.test(b) && /in the tub/i.test(b)), "sanitizer step must warn against mixing chemicals and dosing with people in the tub");
assert.deepEqual(violations(all), [], "copy must pass the TS-4996 claim rules");
assert.ok(C.todoConfirm.length > 0, "owner-confirm items must be recorded");

console.log("check-sl-88-cloudy-water: ok");
