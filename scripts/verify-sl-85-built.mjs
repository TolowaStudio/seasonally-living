#!/usr/bin/env node
// SL-85: prove the BUILT pages carry one FAQPage JSON-LD block whose questions equal the visible questions,
// with no unfilled {{token}}. Run after `npm run build`. /visit is server-rendered per request, so it is not in .next as HTML.
// Usage: node scripts/verify-sl-85-built.mjs
import { existsSync, readFileSync } from "node:fs";

// [route, built html file, how the visible questions are marked up]
const PAGES = [
  ["/", "index", "summary"],
  ["/hot-tubs", "hot-tubs", "summary"],
  ["/swim-spas", "swim-spas", "summary"],
  ["/saunas", "saunas", "summary"],
  ["/pre-owned", "pre-owned", "summary"],
  ["/pools", "pools", "summary"],
  ["/spa-care", "spa-care", "summary"],
  ["/fireplaces", "fireplaces", "summary"],
  ["/service", "service", "summary"],
  // Already shipped their own FAQPage before SL-85; asserted here so that claim is proven, not assumed.
  ["/venting", "venting", "dt"],
  ["/pre-owned/sell", "pre-owned/sell", "summary"],
];
// A page that must NOT carry one (no FAQ copy of its own).
const NONE = [["/about", "about"]];

const unescape = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const fail = (m) => { console.error(`verify-sl-85-built: ${m}`); process.exit(1); };
const load = (name) => {
  const f = `.next/server/app/${name}.html`;
  if (!existsSync(f)) fail(`${f} missing (did the build run?)`);
  return readFileSync(f, "utf8");
};
const faqBlocks = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1].replace(/\\u003c/g, "<")))
    .flatMap((b) => b["@graph"] ?? [b])
    .filter((b) => b["@type"] === "FAQPage");

for (const [route, name, tag] of PAGES) {
  const html = load(name);
  const blocks = faqBlocks(html);
  if (blocks.length !== 1) fail(`${route}: expected exactly 1 FAQPage block, found ${blocks.length}`);
  const entities = blocks[0].mainEntity;
  if (!entities?.length) fail(`${route}: FAQPage has no questions`);
  const visible = [...html.matchAll(new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, "gs"))].map((m) => unescape(m[1].replace(/<[^>]+>/g, "")).trim());
  for (const e of entities) {
    if (e["@type"] !== "Question" || !e.name?.trim() || !e.acceptedAnswer?.text?.trim()) fail(`${route}: malformed Question ${JSON.stringify(e).slice(0, 80)}`);
    if (!visible.includes(e.name.trim())) fail(`${route}: schema question not visible on the page: ${e.name}`);
    if (/\{\{|\}\}/.test(e.name + e.acceptedAnswer.text)) fail(`${route}: unfilled token in "${e.name}"`);
  }
  if (/\{\{(phone|address|hours)\}\}/.test(html)) fail(`${route}: unfilled FAQ token in page HTML`);
  console.log(`  ${route}: ${entities.length} questions, schema = visible`);
}
for (const [route, name] of NONE) {
  if (faqBlocks(load(name)).length) fail(`${route}: unexpected FAQPage block`);
}
console.log("verify-sl-85-built: ok");
