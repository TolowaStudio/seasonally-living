// SL-87: Pillar 1 flagship articles ("Stovepipe vs. chimney pipe", "Four ways venting fails") are DRAFTS.
// Run: node --experimental-strip-types scripts/check-sl-87-pillar-1.ts
//
// Proves: both posts ship in the code defaults, are invisible everywhere the site would list them
// (status draft, no publishAt, nothing posted), are written answer-first with question headings, use the
// official DuraVent part names verbatim, repeat no banned claim, and never say connector pipe may pass
// through a wall, ceiling or Wall Thimble (the point PR #67's review caught on /venting).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_POSTS, type JournalPost, type PortableTable } from "../src/content/journal.ts";
import { PILLAR_1_FAILS_SLUG, PILLAR_1_STOVEPIPE_SLUG } from "../src/content/journal-venting-pillar.ts";
import { VENTING_PARTS } from "../src/content/venting-parts.ts";
import { isVisible } from "../src/lib/journal-state.ts";
import { esc, bodyFaq, bodyFaqJsonLd, bodyHtml, bodyText, readingMinutes } from "../src/lib/journal-body.ts";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const bySlug = (slug: string): JournalPost => {
  const post = DEFAULT_POSTS.find((x) => x.slug === slug);
  assert.ok(post, `DEFAULT_POSTS has no post with slug ${slug}`);
  return post;
};
const stove = bySlug(PILLAR_1_STOVEPIPE_SLUG);
const fails = bySlug(PILLAR_1_FAILS_SLUG);
const pillar = [stove, fails];

// ---------- draft only: nothing publishes ----------
const farFuture = Date.parse("2099-01-01T00:00:00Z");
for (const post of pillar) {
  assert.equal(post.status, "draft", `${post.slug} must stay a draft`);
  assert.equal(post.publishAt, undefined, `${post.slug} must not carry a publishAt`);
  assert.equal(post.posted, undefined, `${post.slug} must not be marked posted`);
  assert.equal(post.social, undefined, `${post.slug} must carry no social copy until reviewed`);
  assert.equal(isVisible(post, Date.now()), false, `${post.slug} must be hidden now`);
  assert.equal(isVisible(post, farFuture), false, `${post.slug} must be hidden no matter the date`);
  assert.match(post.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
}
// The list is built through isVisible (src/lib/journal.ts), so hidden here means off /journal, the feed and the sitemap.
assert.match(read("src/lib/journal.ts"), /isVisible\(p, now\)/, "getPosts must filter through isVisible");
assert.equal(new Set(DEFAULT_POSTS.map((x) => x.slug)).size, DEFAULT_POSTS.length, "default slugs are unique");
assert.equal(new Set(DEFAULT_POSTS.map((x) => x._id)).size, DEFAULT_POSTS.length, "default ids are unique");
// The four earlier defaults are untouched: still published.
for (const slug of ["hot-tub-through-a-wenatchee-freeze", "burn-ban-stages-explained", "what-certified-pre-owned-should-mean", "why-we-design-venting-first"]) {
  assert.equal(bySlug(slug).status, "published", `${slug} stays published`);
}

// ---------- shape: AEO answer-first, question headings ----------
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
for (const post of pillar) {
  const first = post.body[0];
  assert.ok(first && !first.listItem && (first.style ?? "normal") === "normal", `${post.slug}: opens with a plain answer paragraph`);
  const lead = first.children.map((c) => c.text).join("");
  assert.ok(words(lead) >= 40 && words(lead) <= 120, `${post.slug}: the opening answer is ${words(lead)} words (want 40-120)`);
  assert.ok(post.excerpt.length >= 80 && post.excerpt.length <= 320, `${post.slug}: excerpt length ${post.excerpt.length}`);
  assert.ok(post.tags.includes("venting"), `${post.slug}: tagged venting`);
  assert.ok(post.body.filter((b) => b.style === "h2").length >= 5, `${post.slug}: at least five sections`);
  assert.ok(words(bodyText(post.body)) >= 450, `${post.slug}: ${words(bodyText(post.body))} words is too thin for a flagship`);
  const keys = post.body.map((b) => b._key);
  assert.equal(new Set(keys).size, keys.length, `${post.slug}: block keys are unique`);
}
const stoveH2 = stove.body.filter((b) => b.style === "h2").map((b) => b.children[0].text);
assert.ok(stoveH2.filter((h) => h.endsWith("?")).length >= 3, "stovepipe article: question headings");
assert.equal(stove.title, "Stovepipe vs. Chimney Pipe: The Difference That Keeps Houses Safe", "ticket title, exact");
assert.equal(fails.title, "Four Ways Venting Fails in Real Houses", "ticket title, exact");
const failH2 = fails.body.filter((b) => b.style === "h2").map((b) => b.children[0].text);
for (const n of [1, 2, 3, 4]) assert.ok(failH2.some((h) => h.startsWith(`${n}. `)), `four-ways article: section ${n}`);
assert.ok(!failH2.some((h) => h.startsWith("5. ")), "four-ways article: exactly four ways");

const stoveText = bodyText(stove.body);
const failsText = bodyText(fails.body);

// ---------- ticket structure: direct-answer block + comparison table + FAQ ----------
const tables = stove.body.filter((b) => b.table);
assert.equal(tables.length, 1, "stovepipe article carries exactly one comparison table");
const t = tables[0].table!;
assert.deepEqual(t.header.slice(1), ["Stovepipe (connector pipe)", "Chimney pipe (Class A)"], "table compares the two pipes");
assert.ok(t.rows.length >= 5, "table has at least five rows");
for (const r of t.rows) {
  assert.equal(r.length, t.header.length, `table row "${r[0]}" has a cell per column`);
  assert.ok(r.every((c) => c.trim().length > 0), `table row "${r[0]}" has no empty cell`);
}
const tableRow = (label: string) => {
  const r = t.rows.find((x) => x[0] === label);
  assert.ok(r, `table row "${label}"`);
  return r;
};
assert.match(tableRow("Through a wall, ceiling or attic?")[1], /^No\b/, "table: connector pipe may not pass through structure");
assert.match(tableRow("Through a wall, ceiling or attic?")[2], /^Yes\b/, "table: chimney pipe may, at listed clearances");
assert.match(tableRow("DuraVent name")[1], /DVL \/ DuraBlack Connector Pipe/);
assert.match(tableRow("DuraVent name")[2], /DuraTech Chimney Pipe/);
assert.match(tableRow("Listing")[2], /UL 103 HT/);
// The table really renders: transpile the real PortableBody.tsx and render the real article body with React.
const compiled = ts.transpileModule(read("src/components/PortableBody.tsx"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace('from "next/link"', 'from "next/link.js"');
// Inside the repo (not os.tmpdir) so the transpiled module resolves react and next from node_modules.
const cacheDir = join(root, "node_modules", ".cache", "sl-87");
mkdirSync(cacheDir, { recursive: true });
writeFileSync(join(cacheDir, "PortableBody.mjs"), compiled);
const PortableBody = (await import(pathToFileURL(join(cacheDir, "PortableBody.mjs")).href)).default as (props: { blocks: typeof stove.body }) => unknown;
const render = (body: typeof stove.body) => renderToStaticMarkup(createElement(PortableBody as never, { blocks: body }));
const html = render(stove.body);
const reEsc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const htmlEsc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const cell = (tag: string, text: string) => new RegExp(`<${tag}[^>]*>${reEsc(htmlEsc(text))}</${tag}>`);
assert.match(html, /<table class="jr-table"><caption>Connector pipe \(stovepipe\) compared with Class A chimney pipe<\/caption>/, "rendered table has its caption");
for (const h of t.header.filter(Boolean)) assert.match(html, cell("th", h), `rendered header "${h}"`);
for (const r of t.rows) {
  assert.match(html, cell("th", r[0]), `rendered row header "${r[0]}"`);
  for (const c of r.slice(1)) assert.match(html, cell("td", c), `rendered cell "${c}"`);
}
assert.match(html, /<th scope="col">/, "column headers carry scope");
assert.match(html, /<th scope="row">DuraVent name<\/th>/, "row headers carry scope");
assert.match(html, /role="region"[^>]*tabindex="0"|tabindex="0"[^>]*role="region"/, "the scroll region is labelled and keyboard reachable");
assert.equal((html.match(/<table/g) ?? []).length, 1, "exactly one table rendered");
assert.ok(html.indexOf("<table") > html.indexOf("What is chimney pipe?") && html.indexOf("<table") < html.indexOf("How do they connect?"), "table sits between the definitions and the connection section");
// The same fixture through the feed HTML and reading-time text (the real functions, not source regexes).
const feed = bodyHtml(stove.body);
assert.match(feed, /<table><caption>Connector pipe \(stovepipe\) compared with Class A chimney pipe<\/caption><thead><tr><th><\/th><th>Stovepipe \(connector pipe\)<\/th><th>Chimney pipe \(Class A\)<\/th><\/tr><\/thead>/, "feed table head");
for (const r of t.rows) assert.ok(feed.includes(`<th>${r[0]}</th>`) && r.slice(1).every((c) => feed.includes(`<td>${c.replace(/&/g, "&amp;")}</td>`)), `feed row "${r[0]}"`);
assert.ok(bodyText(stove.body).includes("Stovepipe (connector pipe) | Chimney pipe (Class A)"), "text for reading time includes the header row");
assert.ok(readingMinutes(stove.body) >= 2, "reading time counts the whole article");
assert.equal(bodyHtml([{ _type: "block", style: "normal", children: [{ _type: "span", text: "a" }], table: { caption: "c<", header: ["", "x"], rows: [["r&", "y"]] } }]), "<table><caption>c&lt;</caption><thead><tr><th></th><th>x</th></tr></thead><tbody><tr><th>r&amp;</th><td>y</td></tr></tbody></table>", "table cells are HTML-escaped");
// The second article's table: same checks, on its own content and through the real renderer and feed.
const failTables = fails.body.filter((b) => b.table);
assert.equal(failTables.length, 1, "four-ways article carries exactly one comparison table");
const ft = failTables[0].table!;
assert.deepEqual(ft.header, ["", "What it looks like", "What right looks like"], "four-ways table compares looks with right");
assert.equal(ft.rows.length, 4, "four-ways table has one row per failure");
ft.rows.forEach((r, i) => {
  assert.equal(r.length, ft.header.length, `four-ways row ${i + 1} has a cell per column`);
  assert.ok(r.every((c) => c.trim().length > 0), `four-ways row ${i + 1} has no empty cell`);
  assert.ok(r[0].startsWith(`${i + 1}. `), `four-ways row ${i + 1} is failure ${i + 1}`);
  assert.ok(fails.body.some((b) => b.style === "h2" && b.children[0].text === r[0]), `four-ways row ${i + 1} label matches its section heading`);
});
assert.match(ft.rows[0][2], /Ceiling Support Box/);
assert.match(ft.rows[0][2], /DuraTech Chimney Pipe/);
assert.match(ft.rows[1][2], /Appliance Adapter/);
assert.match(ft.rows[2][2], /Attic Insulation Shield/);
assert.match(ft.rows[3][2], /at least one Elbow Strap supporting each offset/i, "four-ways table row 4 follows DuraVent DuraTech catalog p. 6 (at least one Elbow Strap per offset)");
assert.doesNotMatch(ft.rows[3][2], /each Elbow supported with an Elbow Strap|support each Elbow/i, "four-ways table row 4 does not require strapping every individual elbow");
const failsHtml = render(fails.body);
assert.equal((failsHtml.match(/<table/g) ?? []).length, 1, "four-ways article renders exactly one table");
assert.match(failsHtml, /<table class="jr-table"><caption>The four venting failures, what each looks like and what right looks like<\/caption>/);
for (const h of ft.header.filter(Boolean)) assert.match(failsHtml, cell("th", h), `four-ways rendered header "${h}"`);
for (const r of ft.rows) {
  assert.match(failsHtml, cell("th", r[0]), `four-ways rendered row header "${r[0]}"`);
  for (const c of r.slice(1)) assert.match(failsHtml, cell("td", c), `four-ways rendered cell "${c}"`);
}
assert.ok(failsHtml.indexOf("<table") > failsHtml.indexOf("Four mistakes") && failsHtml.indexOf("<table") < failsHtml.indexOf("1. Connector pipe through a ceiling or wall</h2>"), "four-ways table sits between the answer and section 1");
const failsFeed = bodyHtml(fails.body);
for (const r of ft.rows) assert.ok(failsFeed.includes(`<th>${esc(r[0])}</th>`) && r.slice(1).every((c) => failsFeed.includes(`<td>${esc(c)}</td>`)), `four-ways feed row "${r[0]}"`);

// ---------- FAQ schema: structured data equals the visible FAQ ----------
assert.match(read("src/app/journal/[slug]/page.tsx"), /bodyFaqJsonLd\(post\.body\)/, "the article route emits FAQ JSON-LD from the post body");
for (const post of pillar) {
  const ld = bodyFaqJsonLd(post.body) as { "@context": string; "@type": string; mainEntity: { "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }[] } | null;
  assert.ok(ld, `${post.slug}: emits FAQPage JSON-LD`);
  assert.equal(ld["@context"], "https://schema.org");
  assert.equal(ld["@type"], "FAQPage");
  const visible = bodyFaq(post.body);
  assert.ok(visible.length >= 3, `${post.slug}: at least three FAQ entries`);
  assert.deepEqual(ld.mainEntity.map((e) => [e["@type"], e.name, e.acceptedAnswer["@type"], e.acceptedAnswer.text]), visible.map((v) => ["Question", v.q, "Answer", v.a]), `${post.slug}: structured questions and answers match the visible FAQ`);
  // Each structured question and answer is really in the rendered page, word for word.
  const page = render(post.body);
  for (const e of ld.mainEntity) {
    assert.ok(page.includes(`<h3>${htmlEsc(e.name)}</h3>`), `${post.slug}: rendered FAQ question "${e.name}"`);
    assert.ok(page.includes(htmlEsc(e.acceptedAnswer.text)), `${post.slug}: rendered FAQ answer for "${e.name}"`);
  }
  assert.ok(!JSON.stringify(ld).includes("What is chimney pipe?"), `${post.slug}: only FAQ section questions are in the schema`);
}
assert.equal(bodyFaqJsonLd([{ _type: "block", style: "normal", children: [{ _type: "span", text: "No faq here" }] }]), null, "a post without a FAQ section emits no FAQPage");

for (const post of pillar) {
  const faqAt = post.body.findIndex((b) => b.style === "h2" && b.children[0]?.text === "Frequently asked questions");
  assert.ok(faqAt > 0, `${post.slug}: has a "Frequently asked questions" section`);
  const rest = post.body.slice(faqAt + 1);
  const qs = rest.filter((b) => b.style === "h3");
  assert.ok(qs.length >= 3, `${post.slug}: at least three FAQ questions`);
  for (const q of qs) {
    assert.ok(q.children[0].text.endsWith("?"), `${post.slug}: FAQ heading is a question: ${q.children[0].text}`);
    const at = post.body.indexOf(q);
    const next = post.body[at + 1];
    assert.ok(next && !next.style?.startsWith("h") && !next.listItem && next.children.length > 0, `${post.slug}: "${q.children[0].text}" is followed by its answer`);
  }
}

// ---------- safety copy tracks the listings (NFPA 211 / DuraVent), exactly ----------
// The only measurements the articles may state are the 3-2-10 chimney termination rule, and only in the one
// reviewed sentence below (DuraVent DuraTech guidance p. 7 names "any portion of a building", not any object;
// NFPA 211 and the IRC say the same). A number anywhere else, or the rule reworded, fails. A new measurement
// needs its reviewed sentence added here, with its source, by a person.
const APPROVED_MEASUREMENT_SENTENCES = [
  "The NFPA 211 3-2-10 rule puts the top of the chimney at least 3 feet above the highest point where it passes through the roof and at least 2 feet higher than any part of the building within a horizontal distance of 10 feet.",
];
const UNIT = /\b\d+(?:\.\d+)?\s?(?:feet|foot|ft|inch(?:es)?|in\.|"|°F|°C|gauge|mm|cm)\b/i;
const ALLOWED_LISTINGS = ["UL 103 HT", "NFPA 211"];
const sentencesOf = (text: string) => text.split(/\n+/).flatMap((line) => line.split(/(?<=[.!?])\s+/));
function listingProblems(text: string): string[] {
  const out: string[] = [];
  for (const sentence of sentencesOf(text)) {
    const clean = sentence.trim();
    if (UNIT.test(sentence) && !APPROVED_MEASUREMENT_SENTENCES.includes(clean)) out.push(`measurement outside its reviewed sentence: "${sentence}"`);
  }
  if (/\banything within\b/i.test(text)) out.push('3-2-10 must say "any part of the building", not "anything"');
  for (const m of text.match(/\b(?:UL|ULC|NFPA|ASTM|CSA)\s?[\w-]+(?: HT)?/g) ?? []) {
    if (!ALLOWED_LISTINGS.includes(m)) out.push(`listing reference "${m}" is not allowlisted`);
  }
  if (/\b\d+\s?(?:"|inch)\s?clearance|clearance of \d/i.test(text)) out.push('no invented clearance numbers; say "the clearances in its listing"');
  return out;
}
// The validator itself is tested: the right sentence passes, misapplied or reworded measurements fail.
assert.deepEqual(listingProblems(APPROVED_MEASUREMENT_SENTENCES[0]), [], "approved 3-2-10 sentence passes");
assert.ok(listingProblems("Maintain 3 feet of clearance from framing.").length > 0, "3 feet misapplied to framing fails");
assert.ok(listingProblems("Keep the pipe 2 feet from the wall.").length > 0, "2 feet misapplied to a wall fails");
assert.ok(listingProblems("The 3-2-10 rule puts the top at least 3 feet above the roof and 2 feet higher than anything within 10 feet.").length > 0, '"anything within 10 feet" fails');
assert.ok(listingProblems("The listing is UL 999 and ASTM E119.").length > 0, "unknown listing references fail");
assert.ok(listingProblems("Keep 18 inches clearance.").length > 0, "invented clearance fails");
for (const post of pillar) assert.deepEqual(listingProblems(bodyText(post.body)), [], `${post.slug}: safety copy matches the reviewed listing sentences`);
assert.ok(failsText.includes(APPROVED_MEASUREMENT_SENTENCES[0]), "four-ways article states the reviewed 3-2-10 sentence verbatim");
// The approved sentence is derived from the committed source excerpt, not from itself: each number and relation in the
// excerpt must appear in the sentence, and the sentence may carry no other number.
type ManufacturerClaim = {
  id: string;
  articles: string[];
  claim: string;
  source: string;
  mustMatch?: string[];
  mustMatchByArticle?: Record<string, string[]>;
  mustNotMatch?: string[];
  humanConfirmed: boolean;
};
const excerpts = JSON.parse(read("scripts/fixtures/sl-87-source-excerpts.json")) as {
  chimneyTermination: {
    aboveRoofPenetrationFeet: number;
    aboveBuildingWithinFeet: number;
    aboveBuildingByFeet: number;
    penetrationQualifier: string;
    distanceQualifier: string;
    referenceText: string;
  };
  manufacturerClaims: ManufacturerClaim[];
};
const src3210 = excerpts.chimneyTermination;
const refNums = [...src3210.referenceText.matchAll(/\b(\d+) feet\b/g)].map((m) => Number(m[1]));
assert.deepEqual(refNums, [src3210.aboveRoofPenetrationFeet, src3210.aboveBuildingByFeet, src3210.aboveBuildingWithinFeet], "excerpt text agrees with its own fields");
const approved = APPROVED_MEASUREMENT_SENTENCES[0];
assert.deepEqual([...approved.matchAll(/\b(\d+) feet\b/g)].map((m) => Number(m[1])), refNums, "approved sentence states exactly the excerpt's numbers, in order");
assert.match(approved, new RegExp(`at least ${src3210.aboveRoofPenetrationFeet} feet above the ${src3210.penetrationQualifier} where it passes through the roof`), "3 feet is measured from the HIGHEST point of roof penetration, as in the source");
assert.match(approved, new RegExp(`at least ${src3210.aboveBuildingByFeet} feet higher than any part of the building within a ${src3210.distanceQualifier} of ${src3210.aboveBuildingWithinFeet} feet`), "2 feet above any part of the building within a HORIZONTAL distance of 10 feet, as in the source");
assert.ok(src3210.referenceText.includes(src3210.penetrationQualifier) && src3210.referenceText.includes(src3210.distanceQualifier), "the source excerpt carries both qualifiers");
// Mutation: dropping either qualifier must fail the validator (the unqualified rule is the unsafe pitched-roof reading).
for (const q of [`${src3210.penetrationQualifier} `, `a ${src3210.distanceQualifier} of `]) {
  const weakened = approved.replace(q, "");
  assert.notEqual(weakened, approved, `mutation removed "${q.trim()}"`);
  assert.ok(listingProblems(weakened).length > 0, `sentence without "${q.trim()}" is rejected`);
}
// Manufacturer claims: each carries a source, is asserted against the real article copy (positive + forbidden
// patterns), and the drafts stay hidden while any is unconfirmed by a person.
assert.ok(excerpts.manufacturerClaims.length >= 6, "manufacturer claims include DuraVent DuraTech offset/Elbow Strap guidance");
const textsBySlug: Record<string, string> = {
  [PILLAR_1_STOVEPIPE_SLUG]: stoveText,
  [PILLAR_1_FAILS_SLUG]: failsText,
};
function manufacturerClaimProblems(claims: ManufacturerClaim[], bySlugText: Record<string, string>): string[] {
  const out: string[] = [];
  for (const c of claims) {
    if (!c.id || !c.claim || !c.source) out.push(`incomplete manufacturer claim metadata: ${JSON.stringify(c)}`);
    if (!Array.isArray(c.articles) || c.articles.length === 0) out.push(`claim ${c.id} has no target articles`);
    if (!(c.mustMatch?.length || Object.values(c.mustMatchByArticle ?? {}).some((a) => a.length))) out.push(`claim ${c.id} has no mustMatch assertions`);
    for (const slug of c.articles ?? []) {
      const text = bySlugText[slug];
      if (text === undefined) {
        out.push(`claim ${c.id} references unknown article "${slug}"`);
        continue;
      }
      for (const pat of [...(c.mustMatch ?? []), ...(c.mustMatchByArticle?.[slug] ?? [])]) {
        if (!new RegExp(pat, "i").test(text)) out.push(`claim ${c.id} (${slug}) missing expected pattern /${pat}/i`);
      }
      for (const pat of c.mustNotMatch ?? []) {
        if (new RegExp(pat, "i").test(text)) out.push(`claim ${c.id} (${slug}) matched forbidden pattern /${pat}/i`);
      }
    }
  }
  return out;
}
assert.deepEqual(manufacturerClaimProblems(excerpts.manufacturerClaims, textsBySlug), [], "every manufacturer claim is verified against the actual article copy");
// Negative / mutation tests: reverting the Elbow Strap guidance or dropping a manufacturer requirement must fail.
assert.ok(
  manufacturerClaimProblems(excerpts.manufacturerClaims, {
    ...textsBySlug,
    [PILLAR_1_FAILS_SLUG]: failsText.replace(/at least one Elbow Strap supporting each offset/gi, "each Elbow supported with an Elbow Strap"),
  }).length > 0,
  "reverting Elbow Strap copy to 'each Elbow supported with an Elbow Strap' fails manufacturer claim check",
);
assert.ok(
  manufacturerClaimProblems(excerpts.manufacturerClaims, {
    ...textsBySlug,
    [PILLAR_1_FAILS_SLUG]: `${failsText}\nsupport each Elbow and Elbow Strap as the Installation Key says.`,
  }).length > 0,
  "'support each Elbow' fails manufacturer claim check",
);
assert.ok(
  manufacturerClaimProblems(excerpts.manufacturerClaims, {
    ...textsBySlug,
    [PILLAR_1_STOVEPIPE_SLUG]: stoveText.replace(/UL 103 HT/g, "generic pipe"),
  }).length > 0,
  "dropping UL 103 HT fails manufacturer claim check",
);
assert.ok(
  manufacturerClaimProblems(excerpts.manufacturerClaims, {
    ...textsBySlug,
    [PILLAR_1_STOVEPIPE_SLUG]: stoveText.replace(/Mixing brands breaks the listing/g, "You can mix brands safely"),
  }).length > 0,
  "contradicting no-mixing-brands fails manufacturer claim check",
);
// One mutation per claim in each target article: the claim sentence is removed or contradicted and the check must fail.
const claimMutations: Array<[claimId: string, slug: string, from: RegExp, to: string]> = [
  ["connector-living-space-only", PILLAR_1_STOVEPIPE_SLUG, /listed for open living space only/gi, "listed for walls and ceilings"],
  ["connector-living-space-only", PILLAR_1_FAILS_SLUG, /listed for open living space only/gi, "listed for walls and ceilings"],
  ["wall-thimble-chimney-only", PILLAR_1_STOVEPIPE_SLUG, /pass-through for insulated chimney pipe/gi, "pass-through for connector pipe"],
  ["wall-thimble-chimney-only", PILLAR_1_STOVEPIPE_SLUG, /never enters the wall and does not go through the thimble/gi, "enters the wall through the thimble"],
  ["wall-thimble-chimney-only", PILLAR_1_FAILS_SLUG, /it carries chimney pipe, not connector pipe/gi, "it carries connector pipe"],
  ["wall-thimble-chimney-only", PILLAR_1_FAILS_SLUG, /is the pass-through, and it carries chimney pipe, not connector pipe/gi, "is the pass-through, and it carries connector pipe"],
  ["attic-insulation-shield", PILLAR_1_STOVEPIPE_SLUG, /An Attic Insulation Shield keeps insulation off the hot pipe/gi, "Insulation can rest on the hot pipe"],
  ["attic-insulation-shield", PILLAR_1_FAILS_SLUG, /an Attic Insulation Shield around the pipe so the insulation stays on the house/gi, "nothing around the pipe"],
];
for (const [id, slug, from, to] of claimMutations) {
  const orig = textsBySlug[slug];
  const mutated = orig.replace(from, to);
  assert.notEqual(mutated, orig, `mutation for ${id} in ${slug} changed the copy`);
  const problems = manufacturerClaimProblems(excerpts.manufacturerClaims, { ...textsBySlug, [slug]: mutated });
  assert.ok(problems.some((p) => p.includes(`claim ${id} (${slug})`)), `${id} fails in ${slug} when its claim sentence is removed or contradicted`);
}
if (excerpts.manufacturerClaims.some((c) => !c.humanConfirmed)) for (const post of pillar) assert.equal(post.status, "draft", `${post.slug} stays a draft until a person confirms every manufacturer claim`);
assert.ok(/\bany portion of a building\b/.test(src3210.referenceText) && !/anything/.test(approved), "source says a building portion, never 'anything'");

assert.ok(!/anything within/.test(read("src/content/journal-venting-pillar.ts").replace(/\/\/.*$/gm, "")), "no 'anything within' in the article source");
// The article claims agree with the single-source part data behind /venting (SL-78), which follows the DuraVent Installation Key.
const part = (id: string) => {
  const found = VENTING_PARTS.find((x) => x.id === id);
  assert.ok(found, `venting part ${id}`);
  return found;
};
assert.match(part("connector-pipe").job, /living space only/, "source: connector pipe is living space only");
assert.match(part("chimney-pipe").job, /Class A/, "source: DuraTech Chimney Pipe is Class A");
assert.match(part("wall-thimble").job, /insulated Class A chimney pipe/, "source: the Wall Thimble passes chimney pipe");
assert.match(part("wall-thimble").failureMode, /Connector pipe or single-wall through the wall/, "source: connector pipe through the wall is the failure");
assert.match(part("attic-insulation-shield").job, /insulation from packing against the hot chimney pipe/, "source: shield keeps insulation off the pipe");
for (const id of ["connector-pipe", "chimney-pipe", "ceiling-support-box", "wall-thimble", "attic-insulation-shield", "appliance-adapter"]) {
  assert.ok((stoveText + failsText).includes(part(id).officialName), `official name "${part(id).officialName}" used verbatim`);
}

// ---------- official part names, verbatim, and the failures match the /venting page ----------
for (const name of ["DVL / DuraBlack Connector Pipe", "DuraTech Chimney Pipe", "Ceiling Support Box", "Attic Insulation Shield", "Wall Thimble"]) {
  assert.ok(stoveText.includes(name), `stovepipe article uses "${name}"`);
}
for (const name of ["DuraTech Chimney Pipe", "Ceiling Support Box", "Attic Insulation Shield", "Wall Thimble", "Appliance Adapter", "Elbow and Elbow Strap"]) {
  assert.ok(failsText.includes(name), `four-ways article uses "${name}"`);
}
const ventingPage = read("src/content/venting-page.ts");
for (const title of ["Undersized flue", "Single-wall through a ceiling", "No attic insulation shield", "Elbows without added height"]) {
  assert.ok(ventingPage.includes(`title: "${title}"`), `/venting still lists "${title}"`);
}

// ---------- each numbered section covers its /venting failure: topic, why it fails, corrective guidance ----------
// Each hub item (src/content/venting-page.ts `wrongLooks`) maps to one numbered section. The section must carry
// the three labelled paragraphs, name the hub topic in its heading, and say the hub's reason and the fix.
const hubBody = (title: string) => {
  const m = ventingPage.indexOf(`title: "${title}"`);
  assert.ok(m >= 0, `hub item ${title}`);
  return ventingPage.slice(m, ventingPage.indexOf("}", m));
};
const TOPICS: { n: number; hub: string; heading: RegExp; hubTerms: RegExp[]; why: RegExp[]; right: RegExp[] }[] = [
  { n: 1, hub: "Single-wall through a ceiling", heading: /connector pipe through a ceiling or wall/i, hubTerms: [/Connector pipe/, /framed ceiling/, /Class A/], why: [/living space only/i, /framing/i], right: [/Ceiling Support Box/, /DuraTech Chimney Pipe/, /Wall Thimble/] },
  { n: 2, hub: "Undersized flue", heading: /undersized flue/i, hubTerms: [/Smoke/, /creosote/i, /flue/], why: [/flue smaller than the appliance/i, /creosote/i, /smoke/i], right: [/manual sets the flue size/i, /make and model/i, /Appliance Adapter/] },
  { n: 3, hub: "No attic insulation shield", heading: /no attic insulation shield/i, hubTerms: [/insulation/i, /hot pipe/, /fire risk/, /draft/], why: [/insulation touching hot pipe/i, /fire risk/i, /draft/i], right: [/Attic Insulation Shield around the pipe/] },
  { n: 4, hub: "Elbows without added height", heading: /elbows without added height/i, hubTerms: [/Extra turns/, /height/, /draft/, /spillage/], why: [/every turn slows the exhaust/i, /sluggish draft/i, /smoke spilling/i], right: [/add height when you add a turn/i, /at least one Elbow Strap supporting each offset/i, /Elbow and Elbow Strap/] },
];
const sectionBlocks = (n: number) => {
  const start = fails.body.findIndex((b) => b.style === "h2" && b.children[0].text.startsWith(`${n}. `));
  assert.ok(start >= 0, `four-ways section ${n} exists`);
  const end = fails.body.findIndex((b, i) => i > start && b.style === "h2");
  return { heading: fails.body[start].children[0].text, paras: fails.body.slice(start + 1, end).map((b) => b.children.map((c) => c.text).join("")) };
};
for (const t of TOPICS) {
  const { heading, paras } = sectionBlocks(t.n);
  assert.match(heading, t.heading, `section ${t.n} heading names the hub failure "${t.hub}"`);
  const hub = hubBody(t.hub);
  for (const re of t.hubTerms) assert.match(hub, re, `hub item "${t.hub}" still says ${re} (the section is checked against it)`);
  assert.equal(paras.length, 3, `section ${t.n}: three paragraphs`);
  const [looks, why, right] = paras;
  assert.match(looks, /^What it looks like: .{30,}/, `section ${t.n}: says what it looks like`);
  assert.match(why, /^Why it fails: .{30,}/, `section ${t.n}: says why it fails`);
  assert.match(right, /^What right looks like: .{30,}/, `section ${t.n}: says the fix`);
  for (const re of t.why) assert.match(why, re, `section ${t.n} why-it-fails covers ${re}`);
  for (const re of t.right) assert.match(right, re, `section ${t.n} fix covers ${re}`);
}

// ---------- safety: connector pipe never passes through structure ----------
// General check: a sentence naming connector pipe and a pass-through must carry a qualifier IN THE SAME CLAUSE as the
// pass-through. Clauses split on contrast words, semicolons AND "and", so an unrelated negation before "and"
// ("never goes through the ceiling and runs through the wall") never excuses an affirmative pass-through clause.
const STRUCTURE_RE = /thimble|through (?:a|the) (?:(?:wall|ceiling|floor|attic)\s+or\s+)?(?:wall|ceiling|floor|attic)|into (?:a|the) (?:ceiling|wall|floor|attic)/i;
const QUALIFIER_RE = /\b(not|never|stops?|ends?|no)\b|rather than|instead of|without|what it looks like|concealed|four mistakes\b/i;
const STRUCTURE_CLAUSE_SPLIT = /\b(?:but|yet|however|then|while|although|and)\b|;/i;
const CONNECTOR_RE = /connector pipe|stovepipe|DVL|DuraBlack/i;
const EXCLUDES_CONNECTOR_RE = /\b(?:not|never)\s+(?:connector pipe|stovepipe)\b/i;
function structureProblems(sentence: string): string[] {
  if (!CONNECTOR_RE.test(sentence)) return [];
  const clauses = sentence.split(STRUCTURE_CLAUSE_SPLIT);
  const out: string[] = [];
  for (let i = 0; i < clauses.length; i++) {
    const c = clauses[i];
    if (!STRUCTURE_RE.test(c) || QUALIFIER_RE.test(c)) continue;
    // Safe only when this clause describes a chimney-only part without naming connector pipe and a later clause
    // explicitly excludes connector pipe ("a listed Wall Thimble is the pass-through, and it carries chimney pipe, not connector pipe").
    const excludedLater = !CONNECTOR_RE.test(c) && clauses.slice(i + 1).some((next) => EXCLUDES_CONNECTOR_RE.test(next));
    if (!excludedLater) out.push(`unqualified pass-through clause: "${c.trim()}"`);
  }
  return out;
}
// Identification and the wall transition (DuraVent: black-painted DuraTech chimney pipe and stainless DuraBlack
// connector pipe both exist; DuraTech catalog p. 15: on a wall route the chimney section projects into the room
// past the interior wall, so connector pipe never runs to the wall face or into the wall). Each rule has negative cases.
// A negation only counts when it attaches to the thing being negated (no sentence-wide exemption):
// A color word is never allowed (the article says "do not go by color or finish" without naming one);
// "black, not stainless" and "runs to the thimble, not the wall" must fail.
const COLOR = "(?:black|silver|stainless|painted|galvanized|chrome|gr[ae]y|shiny)";
const COLOR_RE = new RegExp(`\\b${COLOR}\\b`, "i");
const WALL_RE = /\b(?:to|reaches|runs? to|up to|into|through)\s+(?:a|the)\s+(?:(?:ceiling|floor)\s+or\s+)?(?:wall thimble|thimble|wall)\b/i;
// A negation only exempts the clause it sits in, and only when it governs the verb that leads to the target:
// "never runs to the wall" passes; "never goes through the ceiling and runs through the wall" fails because
// the clause that reaches the wall ("runs through the wall") carries no negation of its own.
const CLAUSE_SPLIT = /\b(?:but|yet|instead|however|then|and|while|although)\b|[,;:]/i;
const WALL_NEGATED_BEFORE = /\b(?:never|does not|do not|doesn't|cannot|can't|must not)\s+(?:run|go|reach|enter|connect|pass)\w*\b[^,;]*$/i;
const FAILURE_LABEL_RE = /^\s*(?:what it looks like:|four mistakes\b[^:]*:)/i;
/** True when this clause reaches or penetrates the wall or thimble without a negation governing that verb. */
function clauseReachesWall(clause: string): boolean {
  const m = WALL_RE.exec(clause);
  return m !== null && !WALL_NEGATED_BEFORE.test(clause.slice(0, m.index + m[0].length));
}
function identificationProblems(text: string, requireMarkings: boolean): string[] {
  const out: string[] = [];
  for (const sentence of sentencesOf(text)) {
    if (COLOR_RE.test(sentence)) out.push(`identifies pipe by color or finish: "${sentence}"`);
  }
  if (requireMarkings && !(/\b(marking|label|stamp)\b/i.test(text) && /\b(?:manual|listing documents)\b/i.test(text))) out.push("identification must point to markings and the listing documents");
  return out;
}
function wallProblems(text: string, connectorWhereItGoes?: string): string[] {
  const out: string[] = [];
  for (const sentence of sentencesOf(text)) {
    if (!CONNECTOR_RE.test(sentence)) continue;
    // Failure-description leads ("What it looks like: ...", "Four mistakes ...: ...") name the mistake itself,
    // unless a clause gives an affirmative instruction with an active verb ("runs/goes/passes through the wall").
    const isFailureLead = FAILURE_LABEL_RE.test(sentence);
    const badClause = sentence.split(CLAUSE_SPLIT).some((clause) => {
      if (!clauseReachesWall(clause)) return false;
      if (isFailureLead && !/\b(?:runs|goes|passes|enters|reaches|connects)\b/i.test(clause)) return false;
      return true;
    });
    if (badClause) out.push(`connector pipe described as reaching or penetrating the wall or thimble: "${sentence}"`);
  }
  if (connectorWhereItGoes !== undefined && /thimble/i.test(connectorWhereItGoes)) out.push(`table sends connector pipe to the Wall Thimble: "${connectorWhereItGoes}"`);
  return out;
}
/** Validate EVERY data column of a table (not only the last column), binding each cell to its column header. */
function tableSafetyProblems(table: PortableTable): string[] {
  const out: string[] = [];
  for (const row of table.rows) {
    for (let col = 1; col < row.length; col++) {
      const header = table.header[col] ?? "";
      const labeled = header ? `${header}: ${row[col]}` : row[col];
      for (const err of structureProblems(labeled)) out.push(`table[${row[0]}][${header}]: ${err}`);
      for (const err of wallProblems(labeled)) out.push(`table[${row[0]}][${header}]: ${err}`);
    }
  }
  return out;
}
const proseTextOf = (post: JournalPost) =>
  post.body
    .filter((b) => b.style !== "h2" && b.style !== "h3" && !b.table)
    .map((b) => b.children.map((c) => c.text).join(""))
    .join("\n\n");
for (const post of pillar) {
  const text = bodyText(post.body);
  // Headings name the mistake ("1. Connector pipe through a ceiling or wall") or ask the FAQ question
  // ("Can I use stovepipe through a wall or ceiling?"); every body prose sentence and EVERY table data column is checked.
  for (const sentence of post.body.filter((b) => b.style !== "h2" && b.style !== "h3" && !b.table).flatMap((b) => b.children.map((c) => c.text).join("").split(/(?<=[.!?])\s+/))) {
    assert.deepEqual(structureProblems(sentence), [], `${post.slug}: sentence could read as connector pipe through structure`);
  }
  for (const b of post.body) {
    if (b.table) assert.deepEqual(tableSafetyProblems(b.table), [], `${post.slug}: table data column could read as connector pipe through structure`);
  }
  assert.ok(!/single-wall[^.]*\b(only|is fine|is allowed|is okay)\b[^.]*(wall|ceiling)/i.test(text), `${post.slug}: no permission for single-wall through structure`);
}
// Negative cases: the statements review round 3 found wrong must fail; the corrected ones must pass.
assert.ok(identificationProblems("If it's a plain black pipe you can see in the room, it is connector pipe.", false).length > 0, "color-based connector test fails");
assert.ok(identificationProblems("If it's silver or stainless, thick, and disappears into the ceiling, it is chimney pipe.", false).length > 0, "color-based chimney test fails");
assert.ok(identificationProblems("Black pipe straight into the framing is mistake 1.", false).length > 0, "color shorthand fails");
assert.ok(identificationProblems("Some text with no way to identify the pipe.", true).length > 0, "missing marking guidance fails");
assert.ok(wallProblems("Connector pipe runs to the Wall Thimble.").length > 0, "connector pipe to the thimble fails");
assert.ok(identificationProblems("If the pipe is black, not stainless, it is connector pipe.", false).length > 0, "color with a negation in the sentence still fails");
assert.ok(wallProblems("Connector pipe runs to the Wall Thimble, not the wall.").length > 0, "thimble route with a negation in the sentence still fails");
assert.ok(wallProblems("Connector pipe goes to the wall, never to the thimble.").length > 0, "wall route with a trailing negation still fails");
assert.ok(wallProblems("Connector pipe then goes into the wall.").length > 0, "connector pipe into the wall fails");
// Review B1/B3 (Haiku, GPT-6.3): an unrelated negated verb must not exempt an affirmative instruction joined by "and", "but", etc.
for (const bad of [
  "Connector pipe never goes through the ceiling but runs to the Wall Thimble.",
  "Connector pipe never goes through the ceiling and runs to the Wall Thimble.",
  "Connector pipe never goes through the ceiling and runs through the wall.",
  "Connector pipe never goes through the ceiling and passes through a wall.",
  "Connector pipe never goes through the ceiling and runs through the Wall Thimble.",
  "Connector pipe never goes through the ceiling, then runs to the wall.",
  "Connector pipe does not get hot; it runs to the thimble.",
  "Stovepipe does not touch framing while it runs into the wall.",
]) {
  assert.ok(wallProblems(bad).length > 0, `wallProblems rejects unrelated negation before affirmative wall/thimble clause: "${bad}"`);
}
for (const bad of [
  "Connector pipe never goes through the ceiling but runs to the Wall Thimble.",
  "Connector pipe never goes through the ceiling and runs through the wall.",
  "Connector pipe never goes through the ceiling and runs to the Wall Thimble.",
  "Connector pipe never goes through the ceiling, then runs through the wall.",
  "Connector pipe never goes through the ceiling; it passes through the attic.",
]) {
  assert.ok(structureProblems(bad).length > 0, `structureProblems rejects unrelated negation before affirmative pass-through clause: "${bad}"`);
}
// Table non-last column negative tests: mutations in column 1 (Stovepipe) and column 2 (What right looks like) must fail.
assert.ok(
  tableSafetyProblems({
    ...t,
    rows: t.rows.map((r) => (r[0] === "Job" ? [r[0], "Runs through the wall to carry exhaust", r[2]] : r)),
  }).length > 0,
  "table safety check catches non-last column (Stovepipe) pass-through mutation",
);
assert.ok(
  tableSafetyProblems({
    ...t,
    rows: t.rows.map((r) => (r[0] === "Where it goes" ? [r[0], "Never goes through the ceiling and runs through the wall", r[2]] : r)),
  }).length > 0,
  "table safety check catches non-last column unrelated-negation bypass",
);
assert.ok(
  tableSafetyProblems({
    ...ft,
    rows: ft.rows.map((r, idx) => (idx === 0 ? [r[0], r[1], "Connector pipe runs through the wall to the thimble"] : r)),
  }).length > 0,
  "table safety check catches last column pass-through mutation",
);
for (const good of [
  "Connector pipe never runs to the Wall Thimble.",
  "Connector pipe does not go into the wall.",
  "Connector pipe never goes through the ceiling and does not run through the wall.",
  "Connector pipe stops in the room and joins the projecting chimney section.",
]) {
  assert.deepEqual(wallProblems(good), [], `wallProblems still passes: "${good}"`);
  assert.deepEqual(structureProblems(good), [], `structureProblems still passes: "${good}"`);
}
assert.deepEqual(
  structureProblems("On a wall route, a listed Wall Thimble is the pass-through, and it carries chimney pipe, not connector pipe."),
  [],
  "structureProblems still passes chimney-only Wall Thimble sentence",
);
assert.ok(wallProblems("", "In the room, from the stove to the Ceiling Support Box or the Wall Thimble").length > 0, "the old table cell fails");
assert.deepEqual(wallProblems("Connector pipe stops in the room and joins the projecting chimney section. It never enters the wall.", t.rows.find((r) => r[0] === "Where it goes")![1]), [], "corrected wall wording passes");
assert.deepEqual(identificationProblems(stoveText, true), [], "stovepipe article identifies pipe by markings and paperwork, never by color");
assert.deepEqual(identificationProblems(failsText, false), [], "four-ways article never identifies pipe by color");
assert.deepEqual(wallProblems(proseTextOf(stove), t.rows.find((r) => r[0] === "Where it goes")![1]), [], "stovepipe article keeps connector pipe out of the wall and thimble");
assert.deepEqual(wallProblems(proseTextOf(fails)), [], "four-ways article keeps connector pipe out of the wall and thimble");
assert.match(stoveText, /chimney section projects into the room past the wall\. Connector pipe stops in the room and joins the projecting chimney section\. It never enters the wall and does not go through the thimble\./, "the wall route says what projects and what joins it");
assert.match(stoveText, /Do not go by color or finish/, "the article says not to identify pipe by color");
assert.match(stoveText, /No\. Connector pipe is not made for concealed spaces\./);
assert.match(stoveText, /No\. A chimney system is listed and tested as a matched set/);

// ---------- copy rules ----------
for (const post of pillar) {
  const all = [post.title, post.excerpt, bodyText(post.body)].join("\n");
  assert.deepEqual(violations(all), [], `${post.slug}: banned claim in copy`);
  assert.ok(!/\b(guarantee|certified|best in|largest|only shop|free estimate|lowest price)\b/i.test(all), `${post.slug}: unverified superlative or promise`);
  assert.ok(!/[—–]/.test(all), `${post.slug}: no em or en dashes in copy`);
  assert.ok(all.includes("(509) 667-8833"), `${post.slug}: shop phone present`);
}

// ---------- every shop-specific claim is flagged for a human ----------
const src = read("src/content/journal-venting-pillar.ts");
assert.equal((src.match(/TODO-confirm/g) ?? []).length >= 3, true, "TODO-confirm lists remain in the source");
assert.match(src, /Imports are types only/);

console.log("ok: SL-87 Pillar 1 articles are hidden drafts, answer-first, use official part names and keep connector pipe out of structure");
