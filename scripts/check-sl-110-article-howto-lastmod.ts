// SL-110: Article/HowTo JSON-LD actually emitted by the rendered pages, and truthful per-URL sitemap lastmod from the real
// sitemap() with fixture data. Run: node --experimental-strip-types scripts/check-sl-110-article-howto-lastmod.ts
import assert from "node:assert/strict";
import { register } from "node:module";

register("./test-support/ts-loader.mjs", import.meta.url);

const React = (await import("react")).default;
void React;
const { renderToStaticMarkup } = await import("react-dom/server");
const sanity = (await import("@/lib/sanity")) as unknown as { state: { settings: Record<string, unknown>; guides: unknown[]; brands: unknown[]; spas: unknown[] } };
const journal = (await import("@/lib/journal")) as unknown as { journalState: { posts: unknown[] } };
const { SETTINGS } = await import("../src/content/settings.ts");
const { GUIDES } = await import("../src/content/guides.ts");
const { SELL_STEPS } = await import("../src/content/pre-owned-sell.ts");
const { ANSWER_GUIDES } = await import("../src/content/answer-guides.ts");
const { PAGE_LASTMOD, latestDate, validDate, mergeGuideDates, guidesIndexLastmod } = await import("../src/lib/lastmod.ts");
const { default: sitemap } = await import("../src/app/sitemap.ts");
const { default: GuideLanding } = await import("../src/app/guides/[slug]/page.tsx");
const { default: SellPage } = await import("../src/app/pre-owned/sell/page.tsx");

const BASE = "https://www.seasonally.test";
process.env.NEXT_PUBLIC_SITE_URL = BASE;
sanity.state.settings = { ...SETTINGS, contentSectionsLive: true };

/** Every JSON-LD block in rendered HTML, parsed (flattening @graph). */
const ldOf = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1].replace(/\\u003c/g, "<")))
    .flatMap((o) => (o["@graph"] ? o["@graph"] : [o]));
const render = async (el: Promise<React.ReactElement> | React.ReactElement) => renderToStaticMarkup(await el);

// ---- Date helpers
assert.equal(validDate("2026-12-11"), "2026-12-11");
assert.equal(validDate("2026-12-11T10:00:00.123Z"), "2026-12-11T10:00:00.123Z");
assert.equal(validDate("Dec 11, 2026"), undefined, "non-ISO strings are not dates");
assert.equal(validDate("2026-13-45"), undefined);
assert.equal(latestDate("2026-11-01", undefined, "garbage", "2026-12-01"), "2026-12-01");
assert.equal(latestDate(undefined, "nope"), undefined);
for (const [p, d] of Object.entries(PAGE_LASTMOD)) assert.ok(p.startsWith("/") && validDate(d) && Date.parse(d) <= Date.now(), `bad PAGE_LASTMOD ${p}`);
assert.deepEqual(mergeGuideDates({ publishedAt: "2026-11-12", updatedAt: "2026-12-11" }, { publishedAt: "2026-01-01", updatedAt: "2026-12-16T09:00:00Z" }), { publishedAt: "2026-11-12", updatedAt: "2026-12-16T09:00:00Z" });
assert.deepEqual(mergeGuideDates({ publishedAt: "2026-11-12", updatedAt: "2026-12-11" }, { updatedAt: "2026-10-01" }), { publishedAt: "2026-11-12", updatedAt: "2026-12-11" }, "a Studio date never moves updatedAt earlier");
assert.deepEqual(mergeGuideDates(undefined, { publishedAt: "junk" }), { publishedAt: undefined, updatedAt: undefined });
assert.equal(guidesIndexLastmod([{ updatedAt: "2026-11-01" }, { publishedAt: "2026-12-05" }, {}]), "2026-12-05");
assert.equal(guidesIndexLastmod([{}]), undefined);
for (const x of GUIDES) {
  assert.ok(validDate(x.publishedAt) && validDate(x.updatedAt), `${x.slug} needs real dates`);
  assert.ok(Date.parse(x.updatedAt!) >= Date.parse(x.publishedAt!) && Date.parse(x.updatedAt!) <= Date.now(), `${x.slug} dates out of order`);
}

// ---- Guide landing page emits Article JSON-LD with the guide's real dates
const g0 = GUIDES[0];
const studioEdit = { ...g0, summary: "Edited in Studio.", updatedAt: "2026-12-16T09:00:00Z" };
sanity.state.guides = [studioEdit, { ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
const landing = ldOf(await render(GuideLanding({ params: Promise.resolve({ slug: g0.slug }) })));
const art = landing.filter((o) => o["@type"] === "Article");
assert.equal(art.length, 1, "exactly one Article on a guide page");
assert.equal(art[0].headline, g0.title);
assert.equal(art[0].mainEntityOfPage, `${BASE}/guides/${g0.slug}`);
assert.equal(art[0].datePublished, g0.publishedAt);
assert.equal(art[0].dateModified, "2026-12-16T09:00:00Z");
assert.equal(art[0].publisher.name, SETTINGS.name);
const undated = ldOf(await render(GuideLanding({ params: Promise.resolve({ slug: GUIDES[1].slug }) }))).find((o) => o["@type"] === "Article");
assert.ok(undated && !("datePublished" in undated) && !("dateModified" in undated), "an undated guide must not invent Article dates");

// ---- Sell page emits HowTo JSON-LD: ordered steps from the visible step list
const howto = ldOf(await render(SellPage())).filter((o) => o["@type"] === "HowTo");
assert.equal(howto.length, 1, "exactly one HowTo on the sell page");
assert.equal(howto[0].url, `${BASE}/pre-owned/sell`);
assert.deepEqual(howto[0].step.map((s: { position: number }) => s.position), SELL_STEPS.map((_, i) => i + 1));
assert.deepEqual(howto[0].step.map((s: { name: string; text: string }) => [s.name, s.text]), SELL_STEPS.map((s) => [s.title, s.body]));
assert.ok(howto[0].step.every((s: { "@type": string }) => s["@type"] === "HowToStep"));

// ---- sitemap(): per-URL lastModified from content dates; omitted where unknown
sanity.state.guides = [studioEdit, { ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
journal.journalState.posts = [
  { slug: "edited", updatedAt: "2026-12-14T08:00:00.000Z", publishAt: "2026-12-01" },
  { slug: "scheduled", publishAt: "2026-12-02" },
  { slug: "no-dates" },
];
const map = await sitemap();
const at = (path: string) => map.find((e) => e.url === `${BASE}${path}`);
assert.equal(at(`/guides/${g0.slug}`)?.lastModified, "2026-12-16T09:00:00Z", "Studio-edited guide uses its edit date");
assert.ok(at(`/guides/${GUIDES[1].slug}`) && !("lastModified" in at(`/guides/${GUIDES[1].slug}`)!), "undated guide has no lastModified");
assert.equal(at("/guides")?.lastModified, "2026-12-16T09:00:00Z", "the guides index follows its newest guide, not a fixed date");
assert.equal(at("/journal/edited")?.lastModified, "2026-12-14T08:00:00.000Z");
assert.equal(at("/journal/scheduled")?.lastModified, "2026-12-02");
assert.ok(at("/journal/no-dates") && !("lastModified" in at("/journal/no-dates")!));
assert.equal(at("/venting")?.lastModified, PAGE_LASTMOD["/venting"], "code page uses its recorded content date");
assert.ok(at("/hot-tubs") && !("lastModified" in at("/hot-tubs")!), "a page with no content date has no lastModified");
const live = ANSWER_GUIDES.filter((a) => a.publishedAt <= new Date().toISOString().slice(0, 10));
for (const a of live) assert.equal(at(`/guides/${a.slug}`)?.lastModified, a.updatedAt ?? a.publishedAt, `answer guide ${a.slug} date`);
const stamp = map.map((e) => e.lastModified).filter(Boolean) as string[];
assert.ok(stamp.every((d) => validDate(String(d))), "every lastModified is an ISO date");
assert.ok(new Set(stamp).size > 3, "dates differ per URL, not one blanket stamp");
// With no guide dates anywhere, the index has none either.
sanity.state.guides = [{ ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
const bare = await sitemap();
const idx = bare.find((e) => e.url === `${BASE}/guides`)!;
assert.equal(idx.lastModified, guidesIndexLastmod(live), "index date comes only from dated guides");

console.log("check-sl-110-article-howto-lastmod: ok");
