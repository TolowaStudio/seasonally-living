// Run: node --experimental-strip-types scripts/check-lead-store.ts   (TS-4997)
// The lead store maps each form to the right Twenty record, follows the source standard, falls back to the
// original fields on a 400, never throws, and the route saves to Twenty before it sends any email.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { coreRecord, formTypeOf, fullRecord, lineOf, packedRecord, sourceOf, storeLead, type LeadInput } from "../src/lib/lead-store.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const base: LeadInput = {
  kind: "visit", feedback: false, interests: ["hot-tub"], name: "Pat Doe", email: "pat@example.com", phone: "(509) 555-0100",
  message: "Looking at a 6-seat tub", when: "Saturday morning", unit: "", source: "/hot-tubs?utm_source=google", origin: "https://www.seasonallyliving.com",
  optIn: false, attribution: { first: { utm_source: "google", utm_medium: "organic", landing: "/hot-tubs" }, last: { referrer: "www.google.com/" } },
  rid: "abc12345", submittedAt: new Date("2026-12-02T18:00:00Z"),
};

// Form types: the five forms in TS-4997 plus the arrival alert.
assert.equal(formTypeOf(base), "VISIT");
assert.equal(formTypeOf({ ...base, interests: ["pre-owned"] }), "PRE_OWNED");
assert.equal(formTypeOf({ ...base, interests: ["pre-owned-supply"] }), "SELL_TRADE");
assert.equal(formTypeOf({ ...base, interests: ["pre-owned-alert"] }), "PRE_OWNED_ALERT");
assert.equal(formTypeOf({ ...base, feedback: true }), "FEEDBACK");
assert.equal(formTypeOf({ ...base, kind: "note" }), "NOTE");

assert.equal(lineOf(["venting"]), "FIREPLACES");
assert.equal(lineOf(["pre-owned-supply"]), "HOT_TUBS");
assert.equal(lineOf(["pool", "hearth"]), "POOLS");
assert.equal(lineOf([]), "OTHER");

// Source standard (docs/crm/source-standard.md), first touch.
assert.equal(sourceOf({ gclid: "x" }), "ADS");
assert.equal(sourceOf({ utm_source: "facebook", utm_medium: "paid" }), "ADS");
assert.equal(sourceOf({ utm_source: "note" }), "GHOST_SEGMENT");
assert.equal(sourceOf({ referrer: "www.google.com/" }), "GOOGLE");
assert.equal(sourceOf({ utm_source: "instagram" }), "SOCIAL");
assert.equal(sourceOf({ utm_campaign: "wave-1-everyone", utm_source: "cam-email" }), "LIST_WAVE");
assert.equal(sourceOf({ utm_source: "builder", landing: "/builders" }), "BUILDER");
assert.equal(sourceOf(undefined), undefined);
assert.equal(sourceOf({ landing: "/" }), undefined, "no attribution leaves source empty on purpose");

const full = fullRecord(base);
assert.equal(full.formType, "VISIT");
assert.equal(full.pageUrl, "https://www.seasonallyliving.com/hot-tubs?utm_source=google");
assert.equal(full.utmSource, "google");
assert.equal(full.source, "GOOGLE");
assert.equal(full.stage, "NEW");
assert.equal(full.submittedAt, "2026-12-02T18:00:00.000Z");
const core = coreRecord(base);
assert.deepEqual(Object.keys(core).sort(), ["email", "line", "name", "phone", "source", "sourceDetail", "stage"]);
assert.match(packedRecord(base).sourceDetail, /message: Looking at a 6-seat tub/);
assert.equal(coreRecord({ ...base, name: "", email: null, phone: "509" }).name, "509", "feedback without a name still gets a record name");

// storeLead: full write, 400 -> packed retry, outage -> ok:false and never throws.
process.env.TWENTY_API_URL = "https://crm.example.test/";
process.env.TWENTY_API_KEY = "test-key";
const calls: { url: string; body: Record<string, unknown> }[] = [];
let script: number[] = [];
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  calls.push({ url, body: JSON.parse(String(init?.body)) });
  const status = script.shift() ?? 201;
  if (status === 0) throw new Error("network down");
  return new Response(JSON.stringify({ data: { createSeasonallyLivingLead: { id: "rec-1" } } }), { status });
}) as typeof fetch;
const quiet = console.error, warn = console.warn;
const logs: string[] = [];
console.error = (m: string) => logs.push(String(m));
console.warn = (m: string) => logs.push(String(m));

script = [201];
assert.deepEqual(await storeLead(base), { ok: true, id: "rec-1", mode: "full" });
assert.equal(calls[0].url, "https://crm.example.test/rest/seasonallyLivingLeads");
assert.equal(calls[0].body.formType, "VISIT");

calls.length = 0; script = [400, 201];
assert.deepEqual(await storeLead(base), { ok: true, id: "rec-1", mode: "packed" });
assert.equal(calls.length, 2);
assert.equal(calls[1].body.formType, undefined, "the retry sends original fields only");

calls.length = 0; script = [0];
assert.deepEqual(await storeLead(base), { ok: false });
assert.ok(logs.some((l) => l.includes('"event":"lead.store_error"')), "a failed write logs lead.store_error for the alert");

delete process.env.TWENTY_API_KEY;
assert.deepEqual(await storeLead(base), { ok: false, skipped: true });
console.error = quiet; console.warn = warn;

// The route saves to Twenty before any email, and only fails when both paths failed.
const route = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
const storeAt = route.indexOf("await storeLead(");
assert.ok(storeAt > 0, "route must call storeLead");
assert.ok(storeAt < route.indexOf("await sendConfirmation()"), "Twenty write must come before the confirmation email");
assert.ok(storeAt < route.indexOf("await sendMail({ to: staffRecipients()"), "Twenty write must come before the staff email");
assert.match(route, /if \(!stored\.ok\) \{[\s\S]{0,200}delivery_failed/, "error only when the Twenty write and the staff email both failed");

console.log("ok: lead store (form types, source standard, fallback, store-before-email)");
