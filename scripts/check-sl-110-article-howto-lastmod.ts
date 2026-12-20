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
const { CLOUDY_WATER, CLOUDY_WATER_PUBLISHED } = await import("../src/content/cloudy-water.ts");
const { default: CloudyPage } = await import("../src/app/spa-care/cloudy-water/page.tsx");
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
assert.equal(validDate("2026-02-30"), undefined, "impossible calendar day");
assert.equal(validDate("2026-02-30T12:00:00+01:00"), undefined, "impossible day with an offset");
assert.equal(validDate("2026-02-28T12:00:00+01:00"), "2026-02-28T12:00:00+01:00");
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

// ---- Cloudy-water guide: HowTo from all five visible steps, plus its Article
const cw = ldOf(await render(CloudyPage()));
const cwHow = cw.filter((o) => o["@type"] === "HowTo");
assert.equal(cwHow.length, 1, "exactly one HowTo on the cloudy-water guide");
assert.equal(CLOUDY_WATER.steps.length, 5);
assert.deepEqual(cwHow[0].step.map((s: { position: number; name: string }) => [s.position, s.name]), CLOUDY_WATER.steps.map((s, i) => [i + 1, s.name]));
assert.ok(cw.some((o) => o["@type"] === "Article" && o.datePublished === CLOUDY_WATER_PUBLISHED));

// ---- sitemap(): per-URL lastModified from content dates; omitted where unknown
sanity.state.guides = [studioEdit, { ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
journal.journalState.posts = [
  { slug: "edited", updatedAt: "2026-12-14T08:00:00.000Z", publishAt: "2026-12-01" },
  { slug: "scheduled", publishAt: "2026-12-02" },
  { slug: "edited-then-scheduled", updatedAt: "2026-12-01T08:00:00.000Z", publishAt: "2026-12-10" },
  { slug: "no-dates" },
];
const map = await sitemap();
const at = (path: string) => map.find((e) => e.url === `${BASE}${path}`);
assert.equal(at(`/guides/${g0.slug}`)?.lastModified, "2026-12-16T09:00:00Z", "Studio-edited guide uses its edit date");
assert.ok(at(`/guides/${GUIDES[1].slug}`) && !("lastModified" in at(`/guides/${GUIDES[1].slug}`)!), "undated guide has no lastModified");
assert.equal(at("/guides")?.lastModified, "2026-12-16T09:00:00Z", "the guides index follows its newest guide, not a fixed date");
assert.equal(at("/journal/edited")?.lastModified, "2026-12-14T08:00:00.000Z");
assert.equal(at("/journal/scheduled")?.lastModified, "2026-12-02");
assert.equal(at("/journal/edited-then-scheduled")?.lastModified, "2026-12-10", "published after its last edit: publication date wins");
assert.ok(at("/journal/no-dates") && !("lastModified" in at("/journal/no-dates")!));
assert.equal(at("/pre-owned/sell")?.lastModified, PAGE_LASTMOD["/pre-owned/sell"], "code page uses its recorded content date");
assert.ok(at("/venting") && !("lastModified" in at("/venting")!), "Studio-merged /venting has no provable date, so none is emitted");
assert.equal(at("/spa-care/cloudy-water")?.lastModified, CLOUDY_WATER_PUBLISHED, "cloudy-water guide uses its publication date");
assert.ok(at("/hot-tubs") && !("lastModified" in at("/hot-tubs")!), "a page with no content date has no lastModified");
// Published answer-guide fixture (the production list is empty today, so push one in): individual + index dates.
const fx = (slug: string, publishedAt: string, updatedAt?: string) => ({
  slug, kicker: "Hot tubs", title: `Is ${slug} real?`, answer: "Yes, it is. More detail follows.", publishedAt, updatedAt,
  sections: [{ question: "Why?", answer: "Because it is. More detail follows." }],
});
ANSWER_GUIDES.push(fx("fixture-live", "2026-12-10", "2026-12-10"), fx("fixture-edited", "2026-12-01", "2026-12-12"), fx("fixture-future", "2999-01-01"));
const withAnswers = await sitemap();
const atA = (path: string) => withAnswers.find((e) => e.url === `${BASE}${path}`);
assert.equal(atA("/guides/fixture-live")?.lastModified, "2026-12-10");
assert.equal(atA("/guides/fixture-edited")?.lastModified, "2026-12-12", "answer guide prefers updatedAt");
assert.ok(!atA("/guides/fixture-future"), "an unpublished (future-dated) answer guide is not in the sitemap");
assert.equal(atA("/guides")?.lastModified, "2026-12-16T09:00:00Z", "index follows the newest guide overall");
// Remove the fixtures by slug: ANSWER_GUIDES also holds the real (future-dated) Pillar 1 guides, so positions are not stable.
const dropFixture = (slug: string) => { const i = ANSWER_GUIDES.findIndex((g) => g.slug === slug); if (i >= 0) ANSWER_GUIDES.splice(i, 1); };
dropFixture("fixture-live"); dropFixture("fixture-edited");
sanity.state.guides = [{ ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
ANSWER_GUIDES.push(fx("fixture-edited", "2026-12-01", "2026-12-12"));
assert.equal((await sitemap()).find((e) => e.url === `${BASE}/guides`)?.lastModified, "2026-12-12", "index date comes from an answer guide alone");
ANSWER_GUIDES.length = 0;
const stamp = map.map((e) => e.lastModified).filter(Boolean) as string[];
assert.ok(stamp.every((d) => validDate(String(d))), "every lastModified is an ISO date");
assert.ok(new Set(stamp).size > 3, "dates differ per URL, not one blanket stamp");
// With no guide dates anywhere, the index has none either.
sanity.state.guides = [{ ...GUIDES[1], publishedAt: undefined, updatedAt: undefined }];
const bare = await sitemap();
const idx = bare.find((e) => e.url === `${BASE}/guides`)!;
assert.equal(idx.lastModified, undefined, "index date comes only from dated guides");

console.log("check-sl-110-article-howto-lastmod: ok");
