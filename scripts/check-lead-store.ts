// Run: node --experimental-strip-types scripts/check-lead-store.ts   (TS-4997)
// The lead store maps each form to the right Twenty record, follows the source standard, falls back to the
// original fields on a 400, never throws, and the route saves to Twenty before it sends any email.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_FIELDS, coreRecord, EXTENDED_FIELDS, formTypeOf, fullRecord, leadStoreConfigured, lineOf, packedRecord, sourceOf, storeLead, WORKSPACE_ID, type LeadInput } from "../src/lib/lead-store.ts";
import { addLeadFields } from "./twenty-add-lead-fields.ts";
import { migrateLeads } from "./twenty-migrate-leads.ts";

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
const keyFor = (workspaceId: string) => `x.${Buffer.from(JSON.stringify({ workspaceId })).toString("base64url")}.x`;
const TOLOWA = "7edc0d2d-a1b1-45f9-a050-4c86d2338966";
assert.equal(WORKSPACE_ID, "98343976-a3b9-4fba-800e-aa515dc2fd8f");
process.env.TWENTY_API_KEY = keyFor(WORKSPACE_ID);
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

// SL-139: a key of any other workspace (or an unreadable one) sends nothing anywhere.
for (const wrong of [keyFor(TOLOWA), "test-key"]) {
  process.env.TWENTY_API_KEY = wrong;
  calls.length = 0; logs.length = 0;
  assert.equal(leadStoreConfigured(), false, "health must not report a ready CRM");
  assert.deepEqual(await storeLead(base), { ok: false });
  assert.equal(calls.length, 0, "no lead leaves for the wrong workspace");
  assert.ok(logs.some((l) => l.includes('"code":"wrong_workspace"') && l.includes('"event":"lead.store_error"')));
}

delete process.env.TWENTY_API_KEY;
assert.deepEqual(await storeLead(base), { ok: false, skipped: true });
console.error = quiet; console.warn = warn;

// The route saves to Twenty before any email, and only fails when both paths failed.
const route = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
const storeAt = route.indexOf("await storeLead(");
assert.ok(storeAt > 0, "route must call storeLead");
assert.ok(storeAt < route.indexOf("await sendConfirmation()"), "Twenty write must come before the confirmation email");
assert.ok(storeAt < route.indexOf("to: staffRecipients()"), "Twenty write must come before the staff email");
assert.match(route, /if \(!stored\.ok\) \{[\s\S]{0,200}delivery_failed/, "error only when the Twenty write and the staff email both failed");

// SL-139: every field the app writes is created in the client workspace.
const schema = new Set<string>(["name", ...BASE_FIELDS.map((f) => f.name), ...EXTENDED_FIELDS.map((f) => f.name)]);
for (const field of Object.keys(fullRecord(base))) assert.ok(schema.has(field), `schema lacks ${field}`);

// SL-139: the schema script only touches the client workspace, writes nothing on a dry run, creates only what is
// missing and stops at the first failure.
const allFields = [...BASE_FIELDS, ...EXTENDED_FIELDS].map((f) => f.name);
assert.equal(allFields.length, 24);
async function provision(o: { fields?: string[]; apply?: boolean; key?: string; fieldStatus?: number; healthStatus?: number }) {
  let fields = o.fields; // undefined: the object does not exist yet
  const requests: string[] = [], posted: string[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    requests.push(`${init?.method ?? "GET"} ${path}`);
    if (path === "/healthz") return new Response("", { status: o.healthStatus ?? 200 });
    if (init?.method !== "POST") {
      const objects = fields ? [{ id: "obj-1", nameSingular: "seasonallyLivingLead", fields: fields.map((name) => ({ name })) }] : [];
      return Response.json({ data: { objects } });
    }
    if (path === "/rest/metadata/objects") {
      // These names are the REST paths the site writes to and the migration reads.
      const created = JSON.parse(String(init.body)) as { nameSingular: string; namePlural: string };
      assert.equal(created.nameSingular, "seasonallyLivingLead");
      assert.equal(created.namePlural, "seasonallyLivingLeads");
      fields = ["name"];
      return new Response("{}", { status: 201 });
    }
    const body = JSON.parse(String(init.body)) as { name: string; objectMetadataId: string };
    assert.equal(body.objectMetadataId, "obj-1");
    posted.push(body.name);
    return new Response("{}", { status: o.fieldStatus ?? 201 });
  }) as typeof fetch;
  const result = await addLeadFields({ url: "https://crm.example.test/", key: o.key ?? keyFor(WORKSPACE_ID), apply: o.apply ?? true, pauseMs: 0, log: () => {} });
  return { ...result, requests, posted, writes: requests.filter((r) => r.startsWith("POST")) };
}

for (const key of [keyFor(TOLOWA), "test-key"]) {
  globalThis.fetch = (async () => assert.fail("no request may be sent with the wrong key")) as typeof fetch;
  await assert.rejects(addLeadFields({ url: "https://crm.example.test", key, apply: true }), /nothing changed/);
}
assert.deepEqual((await provision({ apply: false })).writes, [], "a dry run writes nothing, even with no object");

const fresh = await provision({});
assert.equal(fresh.ok, true);
assert.equal(fresh.writes[0], "POST /rest/metadata/objects");
assert.deepEqual(fresh.posted, allFields);

const partial = await provision({ fields: ["name", "source", "message"] });
assert.ok(!partial.writes.includes("POST /rest/metadata/objects"), "an existing object is not recreated");
assert.deepEqual(partial.posted, allFields.filter((f) => f !== "source" && f !== "message"));

for (const failure of [{ fieldStatus: 502 }, { healthStatus: 502 }]) {
  const stopped = await provision({ fields: ["name"], ...failure });
  assert.equal(stopped.ok, false, `${JSON.stringify(failure)} signals failure`);
  assert.deepEqual(stopped.posted, [allFields[0]], "nothing more is created after the first failure");
  assert.equal(stopped.requests.at(-1), "fieldStatus" in failure ? "POST /rest/metadata/fields" : "GET /healthz");
}

// SL-139: the migration copies across pages, keeps ids, fails the count check on a lost record and re-runs cleanly.
type Rec = Record<string, unknown> & { id: string };
const src: Rec[] = Array.from({ length: 3 }, (_, n) => ({ id: `id-${n}`, createdAt: "2026-12-01T00:00:00.000Z", name: `Lead ${n}`, email: "", stage: "NEW", position: n }));
const target = new Map<string, Rec>();
let drop = "id-2";
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const isSource = String((init?.headers as Record<string, string>).Authorization).includes(keyFor(TOLOWA));
  if (init?.method === "POST") {
    assert.ok(!isSource, "the source workspace is never written");
    const rec = JSON.parse(String(init.body)) as Rec;
    assert.equal(rec.position, undefined, "only the lead fields are copied");
    if (rec.id === drop) return new Response("{}", { status: 400 });
    target.set(rec.id, rec);
    return new Response("{}", { status: 201 });
  }
  const all = isSource ? src : [...target.values()];
  const start = Number(new URL(url).searchParams.get("starting_after") ?? 0);
  const page = all.slice(start, start + 2);
  return Response.json({ data: { seasonallyLivingLeads: page }, totalCount: all.length, pageInfo: { hasNextPage: start + 2 < all.length, endCursor: String(start + 2) } });
}) as typeof fetch;
const run = (apply: boolean, targetKey = keyFor(WORKSPACE_ID)) => migrateLeads({ url: "https://crm.example.test", sourceKey: keyFor(TOLOWA), targetKey, apply, log: () => {} });
await assert.rejects(run(true, keyFor(TOLOWA)), /nothing copied/);
assert.equal((await run(false)).missing, 3);
assert.equal(target.size, 0, "a dry run writes nothing");
assert.deepEqual(await run(true), { ok: false, source: 3, copied: 2, missing: 1, different: 0 });
drop = "";
target.get("id-0")!.stage = "SOLD"; // edited by staff after the first run
assert.deepEqual(await run(true), { ok: true, source: 3, copied: 1, missing: 0, different: 0 });
assert.equal(target.get("id-0")!.stage, "SOLD", "a re-run never overwrites");

console.log("ok: lead store (form types, source standard, fallback, workspace pin, schema script, migration, store-before-email)");
