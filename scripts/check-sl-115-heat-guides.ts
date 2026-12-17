// Run: node --experimental-strip-types scripts/check-sl-115-heat-guides.ts   (SL-115)
// Rendering (answer block, parsed JSON-LD) is verified on the built output by scripts/verify-heat-guides-built.ts (CI, after build).
// Pillar 3 flagships: three guides with an answer block, Article + FAQPage schema, in the sitemap, and no installation
// cost page or invented price anywhere.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXCLUDED_HEAT_TOPICS, HEAT_GUIDES } from "../src/content/heat-guides.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.deepEqual(HEAT_GUIDES.map((g) => g.slug), ["what-size-wood-stove", "insert-or-freestanding-stove", "wood-gas-pellet-electric-cost-comparison"]);
assert.deepEqual([...EXCLUDED_HEAT_TOPICS], ["installation-cost"]);
assert.equal(new Set(HEAT_GUIDES.map((g) => g.slug)).size, 3);

for (const g of HEAT_GUIDES) {
  const words = g.answer.trim().split(/\s+/).length;
  assert.ok(words >= 30 && words <= 75, `${g.slug}: answer block is ${words} words, want 30-75`);
  assert.ok(g.faq.length >= 4, `${g.slug}: needs at least 4 FAQ entries`);
  assert.ok(g.sections.length >= 5, `${g.slug}: needs real sections`);
  assert.ok(g.description.length <= 170, `${g.slug}: meta description too long`);
  for (const r of g.related) assert.ok(HEAT_GUIDES.some((x) => x.slug === r && x.slug !== g.slug), `${g.slug}: bad related ${r}`);
  const text = JSON.stringify({ ...g, todoConfirm: undefined });
  assert.ok(!/\$\s?\d/.test(text), `${g.slug}: no dollar figures (no invented prices)`);
  assert.ok(!/\bper (?:sq|square)[^"]{0,12}\$|rebate|tax credit/i.test(text), `${g.slug}: no rebate or credit claims`);
}
assert.ok(!existsSync(join(root, "src/app/heat-guides/installation-cost")), "installation-cost page must not exist");
assert.ok(!HEAT_GUIDES.some((g) => /install/.test(g.slug)), "no installation-cost slug");

const page = readFileSync(join(root, "src/app/heat-guides/[slug]/page.tsx"), "utf8");
assert.match(page, /heatGuideArticleJsonLd/);
assert.match(page, /heatGuideFaqJsonLd/);
assert.match(page, /The short answer/);
const lib = readFileSync(join(root, "src/lib/heat-guides.ts"), "utf8");
assert.match(lib, /"@type": "Article"/);
assert.match(lib, /faqJsonLd/);
assert.match(readFileSync(join(root, "src/app/sitemap.ts"), "utf8"), /HEAT_GUIDES/);
console.log("ok: 3 heat guides with answer block, Article + FAQPage schema, sitemap; installation-cost excluded");
