// SL-71: the /spa-care chemical Q&A answers only from the knowledge base, cites it, and falls back to the counter.
// Run: node --experimental-strip-types scripts/check-sl-71-chem-qa.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHEMICAL_KB } from "../src/content/chemical-kb.ts";
import { askChemicalKb, fallbackCopy } from "../src/lib/chem-qa.ts";
import { handleAsk, IP_LIMIT, GLOBAL_LIMIT } from "../src/lib/chem-ask-handler.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Knowledge base is well formed.
const ids = new Set<string>();
for (const e of CHEMICAL_KB) {
  assert.ok(e.id && e.title && e.answer && e.source && e.keywords.length, `entry ${e.id} incomplete`);
  assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
  ids.add(e.id);
  // No doses or prices in the KB: those go to the counter.
  assert.doesNotMatch([e.answer, ...(e.points ?? [])].join(" "), /\$\d|\b\d+\s?(oz|ounces?|grams?|g|kg|lbs?|pounds?|cups?|scoops?|tablets?|dollars?|tablespoons?|teaspoons?)\b/i, `${e.id} states a dose or price`);
}

const top = (q: string) => {
  const r = askChemicalKb(q);
  assert.equal(r.status, "answer", `"${q}" should be answered`);
  return r.status === "answer" ? r.answers : [];
};

// The three questions from the ticket.
assert.equal(top("What should I use bromine for?")[0].id, "bromine");
assert.equal(top("Chlorine vs. bromine?")[0].id, "chlorine-vs-bromine");
assert.equal(top("What does UV do?")[0].id, "uv");
assert.equal(top("why is my hot tub water cloudy")[0].id, "cloudy-water");
for (const a of top("What does UV do?")) assert.ok(a.source && a.title, "every answer carries a citation");

// Answers are verbatim KB text (grounded), never invented.
for (const q of ["bromine", "ph and alkalinity", "foam", "what does UV do"]) {
  for (const a of top(q)) {
    const e = CHEMICAL_KB.find((x) => x.id === a.id)!;
    assert.deepEqual([a.title, a.answer, a.points, a.source], [e.title, e.answer, e.points ?? [], e.source]);
  }
}

// Mixing questions return the safety entry first; vague or relevant comparisons behave.
assert.equal(top("Can I mix chlorine and bromine?")[0].id, "mixing-safety");
assert.deepEqual(top("UV vs ozone?").map((a) => a.id).sort(), ["ozone", "uv"]);
assert.equal(askChemicalKb("Which is better?").status, "fallback");

// Fallbacks.
const fb = (q: unknown) => { const r = askChemicalKb(q); assert.equal(r.status, "fallback", `${String(q)} should fall back`); return r.status === "fallback" ? r.reason : ""; };
assert.equal(fb("what is the capital of France"), "no_match");
assert.equal(fb(""), "empty");
assert.equal(fb(undefined), "empty");
assert.equal(fb({ a: 1 }), "empty");
assert.equal(fb("How much bromine do I add to a 400 gallon tub?"), "needs_counter");
assert.equal(fb("I got a rash after the hot tub"), "needs_counter");
assert.equal(fb("how much does bromine cost"), "needs_counter");
assert.equal(fb("bromine cost"), "needs_counter");
assert.equal(fb("bromine price"), "needs_counter");
assert.equal(fb("How many grams of bromine should I add?"), "needs_counter");
assert.equal(fb("Do you carry bromine?"), "needs_counter");
assert.equal(fb("bromine in stock"), "needs_counter");
assert.equal(fb("Chlorine makes my skin itchy"), "needs_counter");
// Stopword-only input is a miss too, and every miss carries the counter fallback.
assert.equal(fb("what do I do?"), "empty");
for (const r of ["no_match", "empty", "needs_counter"] as const) assert.equal(fallbackCopy(r).showCounter, true, `${r} must show the counter`);

// Sources are honestly labelled, and no entry claims store inventory.
for (const e of CHEMICAL_KB) {
  assert.match(e.source, /not yet reviewed|care guide/i, `${e.id} source must be labelled`);
  assert.doesNotMatch([e.answer, ...(e.points ?? [])].join(" "), /\bwe (carry|stock|sell|have)\b/i, `${e.id} claims store inventory`);
}

// Route: rate limits (per IP, then global) return 429 with Retry-After.
const call = (ip: string, body = JSON.stringify({ question: "What does UV do?" })) =>
  handleAsk(new Request("http://x/api/spa-care/ask", { method: "POST", headers: { "x-forwarded-for": ip }, body }));
for (let i = 0; i < IP_LIMIT; i++) assert.equal((await call("10.0.0.1")).status, 200, `request ${i + 1} within the per-IP limit`);
const limited = await call("10.0.0.1");
assert.equal(limited.status, 429, "per-IP limit");
assert.ok(Number(limited.headers.get("Retry-After")) >= 1, "per-IP Retry-After");
assert.equal((await call("10.0.0.2")).status, 200, "another IP is unaffected");
assert.equal((await call("10.0.0.3", "not json")).status, 400);
assert.equal((await call("10.0.0.4", JSON.stringify({ question: "é".repeat(1500) }))).status, 413, "limit counts bytes");
// Exhaust the global budget from distinct IPs (some already spent above), then expect 429 for a fresh IP.
let globalHit: Response | undefined;
for (let i = 0; i < GLOBAL_LIMIT + 5 && !globalHit; i++) {
  const r = await call(`10.1.${Math.floor(i / 250)}.${i % 250}`);
  if (r.status === 429) globalHit = r;
}
assert.ok(globalHit, "global limit reached");
assert.ok(Number(globalHit.headers.get("Retry-After")) >= 1, "global Retry-After");

// Wiring: page mounts the widget; the widget renders the counter for every fallback, ungated by reason.
assert.match(readFileSync(join(root, "src/app/spa-care/page.tsx"), "utf8"), /ChemicalQA/);
const widget = readFileSync(join(root, "src/components/ChemicalQA.tsx"), "utf8");
assert.match(widget, /tel:\$\{phoneTel\}/);
assert.match(widget, /showroom counter/);
assert.match(widget, /e\.points\.map/, "cited notes render full entry points");
assert.match(widget, /e\.source/, "cited notes show source");
assert.match(readFileSync(join(root, "src/app/spa-care/page.tsx"), "utf8"), /<ChemicalQA [^>]*phoneTel=\{s\.phoneTel\}/, "page mounts widget with phone");
assert.match(widget, /fallbackCopy\(result\.reason\)\.message[\s\S]{0,40}\{counter\}/, "fallback branch renders the counter");
assert.doesNotMatch(widget, /reason\s*!==/, "counter must not be gated on the fallback reason");
assert.match(readFileSync(join(root, "src/app/api/spa-care/ask/route.ts"), "utf8"), /handleAsk/);
console.log("SL-71 chemical Q&A checks passed");
