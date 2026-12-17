// Run: node --experimental-strip-types scripts/check-sl-118-areas.ts   (SL-118)
// Each /areas town page has its own deep sections, links into the three pillar hubs, keeps the FAQ schema
// inputs, and does not reuse another town's section text. Reads source text (areas.ts has extensionless imports).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "src/content/areas.ts"), "utf8");
const PILLARS = ["/hot-tubs", "/fireplaces", "/pools"];
const keyword: Record<string, RegExp> = {
  wenatchee: /smoke/i,
  "east-wenatchee": /wind/i,
  leavenworth: /freez/i,
  chelan: /hillside/i,
  cashmere: /well water/i,
};

const starts = [...src.matchAll(/^    slug: "([a-z-]+)",$/gm)];
assert.deepEqual(starts.map((m) => m[1]), Object.keys(keyword), "five town pages");
const seen = new Map<string, string>();
const perTown = new Map<string, string[]>();
starts.forEach((m, i) => {
  const slug = m[1];
  const block = src.slice(m.index!, starts[i + 1]?.index ?? src.length);
  const sec = block.match(/^    sections: \[\n([\s\S]*?)\n    \],\n/m);
  assert.ok(sec, `${slug}: has a sections block`);
  const headings = [...sec[1].matchAll(/heading: "([^"]+)"/g)].map((x) => x[1]);
  const links = [...sec[1].matchAll(/link: \{ href: "([^"]+)"/g)].map((x) => x[1]);
  const strings = [...sec[1].matchAll(/^ {10}"([^"]{40,})",?$/gm)].map((x) => x[1]);
  assert.ok(headings.length >= 3, `${slug}: at least three town sections`);
  assert.equal(links.length, headings.length, `${slug}: every section has a link`);
  const text = strings.join(" ");
  assert.ok(text.split(/\s+/).length >= 250, `${slug}: sections carry real substance`);
  assert.match(text, keyword[slug], `${slug}: town-specific topic present`);
  for (const p of PILLARS) assert.ok(links.includes(p), `${slug}: links to pillar ${p}`);
  assert.ok((block.match(/\{ q: "/g) ?? []).length >= 4, `${slug}: FAQs kept and extended`);
  for (const t of [...headings, ...strings]) {
    assert.ok(!seen.has(t), `${slug}: text repeated from ${seen.get(t)}: ${t.slice(0, 50)}`);
    seen.set(t, slug);
  }
  perTown.set(slug, [...headings, ...strings]);
});

// Templated city-name swaps: the same paragraph with only the town name changed. Normalise every town name to
// one token (and collapse case/punctuation) so a swapped copy compares equal.
const TOWN_NAMES = /\b(east wenatchee|wenatchee|leavenworth|chelan|cashmere)\b/gi;
const normalise = (t: string) => t.replace(TOWN_NAMES, "TOWN").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function findSwaps(towns: Map<string, string[]>): string[] {
  const owner = new Map<string, string>();
  const hits: string[] = [];
  for (const [slug, texts] of towns) {
    for (const t of texts) {
      const n = normalise(t);
      const prior = owner.get(n);
      if (prior && prior !== slug) hits.push(`${slug} repeats ${prior}: ${t.slice(0, 50)}`);
      else owner.set(n, slug);
    }
  }
  return hits;
}
assert.deepEqual(findSwaps(perTown), [], "no town reuses another town's text with only the name swapped");
// Negative test: the detector must catch a swapped copy.
const sample = "Winterizing a tub in Leavenworth means checking the pumps before the first hard freeze of the year.";
assert.equal(findSwaps(new Map([["leavenworth", [sample]], ["chelan", [sample.replace("Leavenworth", "Chelan")]]])).length, 1, "detector flags a city-name swap");
assert.equal(findSwaps(new Map([["leavenworth", [sample]], ["chelan", [sample.replace("Leavenworth", "East Wenatchee")]]])).length, 1, "detector flags a swap to a multi-word town");

// Leavenworth winterization must not present draining as sufficient (residual water in pumps and plumbing).
const lw = perTown.get("leavenworth")!.join(" ") + " " + (src.match(/Leavenworth hot tub from freezing[\s\S]*?\},\n/) ?? [""])[0];
assert.match(lw, /residual water|water left in the pumps/i, "leavenworth: winterization covers residual water");
assert.match(lw, /manufacturer/i, "leavenworth: winterization defers to the manufacturer's instructions");
assert.doesNotMatch(src, /or draining it for long absences/, "leavenworth: no drain-only advice");

const page = readFileSync(join(root, "src/app/areas/[town]/page.tsx"), "utf8");
assert.match(page, /faqJsonLd\(faqs\)/, "FAQPage JSON-LD still emitted");
assert.match(page, /a\.sections\.map/, "page renders the town sections");
console.log("ok: five distinct town pages, pillar links, FAQ schema kept");
