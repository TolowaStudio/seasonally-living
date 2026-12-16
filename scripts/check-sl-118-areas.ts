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
});
const page = readFileSync(join(root, "src/app/areas/[town]/page.tsx"), "utf8");
assert.match(page, /faqJsonLd\(faqs\)/, "FAQPage JSON-LD still emitted");
assert.match(page, /a\.sections\.map/, "page renders the town sections");
console.log("ok: five distinct town pages, pillar links, FAQ schema kept");
