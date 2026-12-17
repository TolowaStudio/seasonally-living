// Run AFTER `npm run build`: node --experimental-strip-types scripts/verify-heat-guides-built.ts   (SL-115)
// Reads the prerendered HTML of each heat guide and checks what a visitor and a crawler actually get: the answer
// text on the page, and parsed Article + FAQPage JSON-LD carrying that guide's content. Source-level checks
// (check-sl-115-heat-guides.ts) cannot see a component that was imported but never rendered.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HEAT_GUIDES } from "../src/content/heat-guides.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const decode = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

for (const g of HEAT_GUIDES) {
  const file = join(root, ".next/server/app/heat-guides", `${g.slug}.html`);
  const html = readFileSync(file, "utf8");
  const text = norm(decode(html));
  assert.ok(text.includes(norm(g.answer)), `${g.slug}: answer block text is not rendered`);
  assert.ok(html.includes("The short answer"), `${g.slug}: answer block label missing`);

  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const nodes = blocks.flatMap((b) => (Array.isArray(b) ? b : b["@graph"] ?? [b]));
  const article = nodes.find((n) => n["@type"] === "Article");
  const faq = nodes.find((n) => n["@type"] === "FAQPage");
  assert.ok(article, `${g.slug}: no Article JSON-LD`);
  assert.equal(article.headline, g.title, `${g.slug}: Article headline`);
  assert.equal(article.description, g.description, `${g.slug}: Article description`);
  assert.ok(faq, `${g.slug}: no FAQPage JSON-LD`);
  const entities = faq.mainEntity as { "@type": string; name: string; acceptedAnswer: { text: string } }[];
  assert.equal(entities.length, g.faq.length, `${g.slug}: FAQPage question count`);
  g.faq.forEach((f, i) => {
    assert.equal(entities[i]["@type"], "Question");
    assert.equal(entities[i].name, f.q, `${g.slug}: FAQ question ${i}`);
    assert.equal(entities[i].acceptedAnswer.text, f.a, `${g.slug}: FAQ answer ${i}`);
  });
}
console.log(`ok: ${HEAT_GUIDES.length} built heat guides render the answer block and parse as Article + FAQPage`);
