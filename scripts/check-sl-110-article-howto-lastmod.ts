// SL-110: Article/HowTo JSON-LD helpers, guide dates, and truthful sitemap lastmod.
// Run: node --experimental-strip-types scripts/check-sl-110-article-howto-lastmod.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { articleJsonLd, howToJsonLd } from "../src/lib/schema-ld.ts";
import { PAGE_LASTMOD, latestDate, validDate } from "../src/lib/lastmod.ts";
import { GUIDES } from "../src/content/guides.ts";
import { SELL_STEPS } from "../src/content/pre-owned-sell.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// Article
const g = GUIDES[0];
const a = articleJsonLd({ headline: g.title, description: g.summary, path: `/guides/${g.slug}`, datePublished: g.publishedAt, dateModified: g.updatedAt, publisher: { name: "Seasonally Living" }, baseUrl: "https://example.test" });
assert.equal(a["@type"], "Article");
assert.ok(a.headline && a.description && a.mainEntityOfPage.endsWith(`/guides/${g.slug}`));
assert.ok(a.author && a.publisher);
assert.ok(!("datePublished" in articleJsonLd({ headline: "x", description: "y", path: "/z", publisher: { name: "n" }, baseUrl: "https://example.test" })), "no invented dates");

// Every guide carries real, ordered dates
for (const x of GUIDES) {
  assert.ok(validDate(x.publishedAt) && validDate(x.updatedAt), `${x.slug} needs real dates`);
  assert.ok(Date.parse(x.updatedAt!) >= Date.parse(x.publishedAt!), `${x.slug} updated before published`);
  assert.ok(Date.parse(x.updatedAt!) <= Date.now(), `${x.slug} dated in the future`);
}

// HowTo: genuine ordered sequence only
const h = howToJsonLd({ name: "n", description: "d", path: "/pre-owned/sell", baseUrl: "https://example.test", steps: SELL_STEPS.map((s) => ({ name: s.title, text: s.body })) });
assert.ok(h);
assert.equal(h["@type"], "HowTo");
assert.equal(h.step.length, SELL_STEPS.length);
assert.deepEqual(h.step.map((s) => s.position), SELL_STEPS.map((_, i) => i + 1));
assert.ok(h.step.every((s) => s["@type"] === "HowToStep" && s.name && s.text));
assert.equal(howToJsonLd({ name: "n", description: "d", path: "/x", baseUrl: "https://example.test", steps: [{ name: "one", text: "t" }] }), null, "one step is not a sequence");

// Date helpers
assert.equal(latestDate("2026-11-01", undefined, "garbage", "2026-12-01"), "2026-12-01");
assert.equal(latestDate(undefined, "nope"), undefined);
for (const [p, d] of Object.entries(PAGE_LASTMOD)) {
  assert.ok(p.startsWith("/") && validDate(d) && Date.parse(d) <= Date.now(), `bad PAGE_LASTMOD ${p}`);
}

// Wiring
const sitemap = read("src/app/sitemap.ts");
assert.doesNotMatch(sitemap, /new Date\(/, "sitemap must not use build-time timestamps");
assert.match(sitemap, /PAGE_LASTMOD/);
assert.match(sitemap, /g\.updatedAt/);
assert.match(read("src/app/guides/[slug]/page.tsx"), /articleJsonLd\(/);
assert.match(read("src/app/pre-owned/sell/page.tsx"), /howToJsonLd\(/);
assert.match(read("src/lib/sanity.ts"), /latestDate\(base\.updatedAt/);

console.log("check-sl-110-article-howto-lastmod: ok");
