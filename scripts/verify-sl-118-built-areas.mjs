#!/usr/bin/env node
// SL-118: prove the BUILT /areas pages render the pillar links and a valid FAQPage JSON-LD that matches the visible FAQs.
// Run after `npm run build`. Usage: node scripts/verify-sl-118-built-areas.mjs
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const SLUGS = ["wenatchee", "east-wenatchee", "leavenworth", "chelan", "cashmere"];
const PILLARS = ["/hot-tubs", "/fireplaces", "/pools"];
const decode = (t) => t.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\\u003c/g, "<");
const strip = (h) => decode(h.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

for (const slug of SLUGS) {
  const file = `.next/server/app/areas/${slug}.html`;
  assert.ok(existsSync(file), `${slug}: built page ${file} exists`);
  const html = readFileSync(file, "utf8");

  // Pillar anchors inside the town sections (<a href="/hot-tubs" class="po-cta" ...>).
  const anchors = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*class="po-cta"|<a [^>]*class="po-cta"[^>]*href="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  for (const p of PILLARS) assert.ok(anchors.includes(p), `${slug}: rendered section anchor to ${p}`);

  // FAQPage JSON-LD parsed from the emitted scripts, compared with the visible <details> FAQs.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1].replace(/\\u003c/g, "<")));
  const faqPages = blocks.flatMap((b) => (Array.isArray(b) ? b : [b])).filter((b) => b["@type"] === "FAQPage");
  assert.equal(faqPages.length, 1, `${slug}: exactly one FAQPage JSON-LD emitted`);
  const ld = faqPages[0].mainEntity;
  assert.ok(ld.length >= 4, `${slug}: FAQPage has at least four questions`);
  const visible = [...html.matchAll(/<details[^>]*><summary[^>]*>([\s\S]*?)<\/summary><p[^>]*>([\s\S]*?)<\/p><\/details>/g)].map((m) => ({ q: strip(m[1]), a: strip(m[2]) }));
  assert.equal(visible.length, ld.length, `${slug}: visible FAQ count equals schema count`);
  ld.forEach((e, i) => {
    assert.equal(e["@type"], "Question", `${slug}: Q${i} type`);
    assert.equal(e.acceptedAnswer?.["@type"], "Answer", `${slug}: Q${i} answer type`);
    assert.equal(strip(e.name), visible[i].q, `${slug}: schema question ${i} matches visible`);
    assert.equal(strip(e.acceptedAnswer.text), visible[i].a, `${slug}: schema answer ${i} matches visible`);
  });
}
console.log("ok: five built /areas pages render pillar links and matching FAQPage JSON-LD");
