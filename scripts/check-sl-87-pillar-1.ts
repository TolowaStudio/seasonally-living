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
import { DEFAULT_POSTS, type JournalPost, type PortableBlock } from "../src/content/journal.ts";
import { PILLAR_1_FAILS_SLUG, PILLAR_1_STOVEPIPE_SLUG } from "../src/content/journal-venting-pillar.ts";
import { VENTING_PARTS } from "../src/content/venting-parts.ts";
import { isVisible } from "../src/lib/journal-state.ts";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const bodyText = (body: PortableBlock[]) =>
  body.map((b) => (b.table ? [b.table.caption, ...b.table.header, ...b.table.rows.flat()].join("\n") : b.children.map((c) => c.text).join(""))).join("\n\n");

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
// The table renders (component), is carried into the feed and counts toward reading time (lib).
assert.match(read("src/components/PortableBody.tsx"), /b\.table/, "PortableBody renders table blocks");
assert.match(read("src/lib/journal.ts"), /<table>/, "bodyHtml writes the table into the feed");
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
  "The NFPA 211 3-2-10 rule puts the top of the chimney at least 3 feet above where it passes through the roof and at least 2 feet higher than any part of the building within 10 feet.",
];
const UNIT = /\b\d+(?:\.\d+)?\s?(?:feet|foot|ft|inch(?:es)?|in\.|"|°F|°C|gauge|mm|cm)\b/i;
const ALLOWED_LISTINGS = ["UL 103 HT", "NFPA 211"];
const sentencesOf = (text: string) => text.split(/\n+/).flatMap((line) => line.split(/(?<=[.!?])\s+/));
function listingProblems(text: string): string[] {
  const out: string[] = [];
  for (const sentence of sentencesOf(text)) {
    const clean = sentence.replace(/^What right looks like: .*?\bheight\. /, "").trim();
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
assert.match(failsText, /at least 2 feet higher than any part of the building within 10 feet/);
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
  { n: 4, hub: "Elbows without added height", heading: /elbows without added height/i, hubTerms: [/Extra turns/, /height/, /draft/, /spillage/], why: [/every turn slows the exhaust/i, /sluggish draft/i, /smoke spilling/i], right: [/add height when you add a turn/i, /Elbow Strap/] },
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
for (const post of pillar) {
  const text = bodyText(post.body);
  // Headings name the mistake ("1. Connector pipe through a ceiling or wall"); only body sentences are checked.
  for (const sentence of post.body.filter((b) => b.style !== "h2" && b.style !== "h3" && !b.table).flatMap((b) => b.children.map((c) => c.text).join("").split(/(?<=[.!?])\s+/))) {
    if (/connector pipe|stovepipe|DVL|DuraBlack/i.test(sentence) && /thimble|through (a|the) (wall|ceiling|floor|attic)|into a (ceiling|wall)/i.test(sentence)) {
      assert.match(sentence, /\b(not|never|stops?|ends?|no)\b|rather than|instead|without|what it looks like|concealed/i, `${post.slug}: sentence could read as connector pipe through structure: "${sentence}"`);
    }
  }
  assert.ok(!/single-wall[^.]*\b(only|is fine|is allowed|is okay)\b[^.]*(wall|ceiling)/i.test(text), `${post.slug}: no permission for single-wall through structure`);
}
assert.match(stoveText, /Connector pipe does not go through the thimble\./, "the thimble sentence says connector pipe stays out");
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
