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
import { isVisible } from "../src/lib/journal-state.ts";
import { violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const bodyText = (body: PortableBlock[]) => body.map((b) => b.children.map((c) => c.text).join("")).join("\n\n");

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
assert.equal(DEFAULT_POSTS.filter((x) => x.status === "published").length, DEFAULT_POSTS.length - pillar.length);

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
assert.ok(stoveH2.filter((h) => h.endsWith("?")).length >= 5, "stovepipe article: question headings");
assert.ok(/stovepipe/i.test(stove.title) && /chimney pipe/i.test(stove.title), "stovepipe article title carries both terms");
const failH2 = fails.body.filter((b) => b.style === "h2").map((b) => b.children[0].text);
for (const n of [1, 2, 3, 4]) assert.ok(failH2.some((h) => h.startsWith(`${n}. `)), `four-ways article: section ${n}`);
assert.ok(!failH2.some((h) => h.startsWith("5. ")), "four-ways article: exactly four ways");
assert.match(fails.title, /^Four ways venting fails/);

// ---------- official part names, verbatim, and the failures match the /venting page ----------
const stoveText = bodyText(stove.body);
const failsText = bodyText(fails.body);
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

// ---------- safety: connector pipe never passes through structure ----------
for (const post of pillar) {
  const text = bodyText(post.body);
  // Headings name the mistake ("1. Connector pipe through a ceiling or wall"); only body sentences are checked.
  for (const sentence of post.body.filter((b) => b.style !== "h2").flatMap((b) => b.children.map((c) => c.text).join("").split(/(?<=[.!?])\s+/))) {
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
