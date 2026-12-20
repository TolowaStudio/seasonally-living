// SL-114: Pillar 1 completion guides (Clearances 18/6/2, 3-2-10, Through the Wall or Ceiling, Class A systems).
// Run: node --experimental-strip-types scripts/check-sl-114-pillar-1-guides.ts
//
// Proves: the four guides ship on the SL-86 template and validate; Article + FAQPage JSON-LD carry store
// attribution; they stay HELD until the release date; every number in the copy is on the allowlist of
// NFPA 211 / listing figures (no invented specs); the safety figures are stated exactly; part names are the
// official DuraVent names; connector pipe is never said to pass through a wall, ceiling or thimble.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANSWER_GUIDES, type AnswerGuide } from "../src/content/answer-guides.ts";
import { PILLAR_1_GUIDES, PILLAR_1_RELEASE } from "../src/content/answer-guides-pillar-1.ts";
import { VENTING_PART_OFFICIAL_NAMES } from "../src/content/venting-parts.ts";
import { answerGuideArticleJsonLd, answerGuideByline, answerGuideFooter, answerGuideFaqJsonLd, publishedAnswerGuides, validateAnswerGuide } from "../src/lib/answer-guide.ts";
import { violations } from "./claims.ts";

const SLUGS = ["clearances-plainly-18-6-2", "the-3-2-10-rule", "through-the-wall-or-through-the-ceiling", "duratech-duraplus-superpro-class-a-system"];
const g = (slug: string): AnswerGuide => {
  const x = PILLAR_1_GUIDES.find((y) => y.slug === slug);
  assert.ok(x, `missing guide ${slug}`);
  return x;
};

// ---- the four guides exist, are registered and validate ----
assert.deepEqual(PILLAR_1_GUIDES.map((x) => x.slug), SLUGS);
for (const slug of SLUGS) {
  const x = g(slug);
  assert.ok(ANSWER_GUIDES.includes(x), `${slug} is registered in ANSWER_GUIDES`);
  assert.deepEqual(validateAnswerGuide(x), [], `${slug} validates`);
  assert.ok(x.sections.length >= 4, `${slug} has question sections`);
  assert.ok((x.faqs ?? []).length >= 3, `${slug} has FAQs`);
}
assert.match(g(SLUGS[0]).title, /^Clearances, Plainly:/);
assert.match(g(SLUGS[1]).title, /^The 3-2-10 Rule:/);
assert.match(g(SLUGS[2]).title, /^Through the Wall or Through the Ceiling\?/);
assert.match(g(SLUGS[3]).title, /^DuraTech, DuraPlus, SuperPro:/);

// ---- schema: Article + FAQPage, store attribution ----
for (const x of PILLAR_1_GUIDES) {
  const a = answerGuideArticleJsonLd(x, { name: "Seasonally Living" }, "https://www.seasonallyliving.com");
  assert.equal(a["@type"], "Article");
  assert.equal(a.author.name, "Seasonally Living");
  assert.equal(a.url, `https://www.seasonallyliving.com/guides/${x.slug}`);
  const f = answerGuideFaqJsonLd(x)!;
  assert.equal(f["@type"], "FAQPage");
  assert.equal(f.mainEntity.length, x.faqs!.length);
}

// Production path: the article component must feed the store's own name into the JSON-LD and render byline + footer.
const component = readFileSync(new URL("../src/components/AnswerGuideArticle.tsx", import.meta.url), "utf8");
assert.match(component, /answerGuideArticleJsonLd\(g, \{ name: s\.name \}/, "component passes the store name as JSON-LD author");
assert.match(component, /answerGuideByline\(g, store\)/, "component renders the store byline");
assert.match(component, /answerGuideFooter\(store\)/, "component renders the store footer");
const probe = { name: "Seasonally Living", city: "Test City", state: "WA", line1: "1 Main St", phoneDisplay: "(555) 000-0000" };
for (const x of PILLAR_1_GUIDES) {
  assert.match(answerGuideByline(x, probe), /Seasonally Living/);
  assert.match(answerGuideFooter(probe), /Seasonally Living/);
}

// ---- held until release: nothing publishes today ----
assert.ok(PILLAR_1_RELEASE > "2026-12-16", "release date is in the future (held draft)");
for (const x of PILLAR_1_GUIDES) assert.equal(x.publishedAt, PILLAR_1_RELEASE);
assert.deepEqual(publishedAnswerGuides(ANSWER_GUIDES, "2026-12-16").map((x) => x.slug), [], "held before the release date");
assert.deepEqual(publishedAnswerGuides(ANSWER_GUIDES, PILLAR_1_RELEASE).map((x) => x.slug).sort(), [...SLUGS].sort(), "all four go live on the release date");

// ---- text of each guide ----
const text = (x: AnswerGuide) => [x.title, x.answer, x.seo?.title ?? "", x.seo?.description ?? "", ...x.sections.flatMap((s) => [s.question, s.answer, s.details ?? "", ...(s.bullets ?? [])]), ...(x.faqs ?? []).flatMap((f) => [f.q, f.a])].join("\n");
const all = PILLAR_1_GUIDES.map(text).join("\n");

// ---- zero invented specs: every number is a known NFPA 211 / listing figure ----
// 18/6/2 clearances, 3-2-10 height rule, 10 ft radius, UL 103 HT, NFPA 211. Anything else must be added here on purpose.
const ALLOWED = new Set(["18", "6", "2", "3", "10", "103", "211"]);
for (const n of all.match(/\d+(?:\.\d+)?/g) ?? []) assert.ok(ALLOWED.has(n), `number "${n}" is not an allowlisted NFPA 211 / listing figure`);
assert.deepEqual(violations(all), [], "no banned claims");
assert.ok(!/\b(guarantee|guaranteed|always safe|code[- ]compliant|meets code)\b/i.test(all), "no safety guarantees");

// ---- the safety figures, stated exactly ----
const clr = text(g(SLUGS[0]));
assert.match(g(SLUGS[0]).answer, /18 for single-wall connector pipe, 6 to walls for double-wall \(DVL\) and 2 for Class A chimney pipe/);
assert.match(clr, /18 inches from combustibles/);
assert.match(clr, /6 inches to walls/);
assert.match(clr, /2 inches to combustibles/);
assert.match(clr, /general figure for a listed Class A system/);
assert.doesNotMatch(text(g(SLUGS[3])) + clr, /triple-wall|Selkirk|sold by DuraVent|each listed at 2 inches/, "no unsourced per-product specs");
assert.match(clr, /stove's manual[^.]*pipe's listing|stove's manual and the pipe's listing/);
const h = text(g(SLUGS[1]));
assert.match(g(SLUGS[1]).answer, /^The top of a chimney must be at least 3 feet above the highest point where it passes through the roof and at least 2 feet higher than any part of the building within 10 feet of it\.$/);
assert.match(h, /highest point where (?:the chimney|it) passes through the roof/, "NFPA 211 measures 3 ft from highest roof-penetration point");
assert.match(h, /NFPA 211/, "attributed to NFPA 211");
const g4 = g(SLUGS[3]);
assert.doesNotMatch([g4.answer, g4.seo?.description ?? "", ...g4.sections.slice(1).map((x) => x.answer + (x.details ?? "")), ...(g4.faqs ?? []).map((x) => x.a)].join(" "), /UL 103 HT/, "per-line listing standard is not asserted for DuraPlus or SuperPro");
assert.doesNotMatch(PILLAR_1_GUIDES.map(text).join(" "), /we size a run|we look at a photo|we match a system/, "no unconfirmed shop-process claims");
assert.doesNotMatch(g(SLUGS[3]).answer, /\d inch/, "per-product clearance is not stated");

// ---- part names are the official ones; connector pipe never goes through a wall, ceiling or thimble ----
const OFFICIAL = new Set(VENTING_PART_OFFICIAL_NAMES);
for (const name of ["Ceiling Support Box", "Attic Insulation Shield", "Firestop Radiation Shield", "Wall Thimble", "Tee, Cap and Tee Support", "Roof Flashing", "Storm Collar", "Chimney Cap", "DuraTech Chimney Pipe"]) {
  assert.ok(OFFICIAL.has(name), `${name} is an official name in venting-parts.ts`);
}
const route = text(g(SLUGS[2]));
for (const name of ["Ceiling Support Box", "Attic Insulation Shield", "Wall Thimble", "Tee, Cap and Tee Support", "Roof Flashing", "Storm Collar", "Chimney Cap"]) assert.ok(route.includes(name), `route guide names ${name}`);
assert.match(route, /Connector pipe stays in the room[^.]*never passes through the wall or ceiling/);
assert.match(route, /Connector pipe stops in the room and never goes through the thimble/);
assert.ok(!/connector pipe[^.]{0,40}\b(may|can|is allowed to) (pass|go|run)\b[^.]{0,30}(wall|ceiling|thimble)/i.test(all), "never say connector pipe may pass through");
assert.ok(!/(single-wall|DuraBlack)[^.]{0,60}(through|into) (a |the )?(wall|ceiling|attic)[^.]*\bis (fine|ok|allowed)/i.test(all));
// Mixing brands is always wrong.
assert.match(text(g(SLUGS[3])), /cannot mix|No\. A chimney system is listed as a matched set/);

// ---- no stock claims for lines we have not confirmed ----
assert.ok(!/\bwe (stock|carry|sell) (DuraPlus|SuperPro)/i.test(all), "no stock claim for DuraPlus or SuperPro");

console.log("check-sl-114-pillar-1-guides: ok");
