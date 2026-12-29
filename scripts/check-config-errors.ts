// Run: node --experimental-strip-types scripts/check-config-errors.ts   (TS-5169)
// Config problems are reported, not silent, and a missing mail key does not raise a false lead error.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { audienceChoice } from "../src/lib/audience-config.ts";
import { storeLead, WORKSPACE_ID, type LeadInput } from "../src/lib/lead-store.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// 1. Audience provider: right choice, and each misconfiguration names its own reason(s).
const pick = (env: Record<string, string>) => audienceChoice(env);
assert.deepEqual(
  pick({}),
  { kind: "log-only", errors: ["no KIT_API_KEY set, so confirmed newsletter subscribers are only logged and join no list (SL-102)"] },
  "nothing set: log-only, and it says so (SL-102: this used to be silent)",
);
assert.deepEqual(pick({ KIT_API_KEY: "k" }), { kind: "kit", errors: [] }, "default is Kit when its key is set");
assert.deepEqual(pick({ AUDIENCE_PROVIDER: "brevo", BREVO_API_KEY: "b", BREVO_LIST_ID: "7" }), { kind: "brevo", brevoList: 7, errors: [] });
assert.deepEqual(pick({ AUDIENCE_PROVIDER: "ghost" }), { kind: "ghost", errors: [] });

let c = pick({ AUDIENCE_PROVIDER: "brevo", BREVO_API_KEY: "b", BREVO_LIST_ID: "abc" });
assert.equal(c.kind, "log-only");
assert.deepEqual(c.errors, ["AUDIENCE_PROVIDER=brevo but BREVO_LIST_ID is not a positive integer"]);

c = pick({ AUDIENCE_PROVIDER: "brevo", BREVO_LIST_ID: "7" });
assert.deepEqual(c.errors, ["AUDIENCE_PROVIDER=brevo but BREVO_API_KEY is unset"]);

c = pick({ AUDIENCE_PROVIDER: "brevo" });
assert.equal(c.errors.length, 2, "both brevo problems are reported, not just the first");

c = pick({ AUDIENCE_PROVIDER: "kit" });
assert.equal(c.kind, "log-only");
assert.deepEqual(c.errors, ["AUDIENCE_PROVIDER=kit but KIT_API_KEY is unset"]);

c = pick({ AUDIENCE_PROVIDER: "kitt", KIT_API_KEY: "k" });
assert.equal(c.kind, "kit", "a typo still falls back to Kit when its key is set");
assert.deepEqual(c.errors, ['AUDIENCE_PROVIDER="kitt" is not one of ghost, brevo, kit']);

c = pick({ AUDIENCE_PROVIDER: "bravo" });
assert.equal(c.kind, "log-only");
assert.equal(c.errors.length, 2, "a typo with no Kit key reports the typo and the log-only fallback");

// getAudience logs each distinct reason once (not just the first one per process).
const aud = readFileSync(join(root, "src/lib/audience.ts"), "utf8");
assert.match(aud, /choice\.errors\.forEach\(configError\)/, "getAudience reports every reason");
assert.match(aud, /reported\.has\(note\)/, "dedupe is per reason, not one flag for the process");

// 2. Lead store: a create response with no id still counts as saved, and warns with the rid.
process.env.TWENTY_API_URL = "https://crm.example.test/";
process.env.TWENTY_API_KEY = `x.${Buffer.from(JSON.stringify({ workspaceId: WORKSPACE_ID })).toString("base64url")}.x`;
let body = "{}";
globalThis.fetch = (async () => new Response(body, { status: 201 })) as typeof fetch;
const logs: string[] = [];
const err = console.error, warn = console.warn;
console.error = (m: string) => logs.push(`error ${m}`);
console.warn = (m: string) => logs.push(`warn ${m}`);
const lead: LeadInput = {
  kind: "visit", feedback: false, interests: ["hot-tub"], name: "Pat Doe", email: "pat@example.com", phone: "", message: "",
  when: "", unit: "", source: "/", origin: "https://www.seasonallyliving.com", optIn: false, attribution: {}, rid: "rid-5169", submittedAt: new Date(),
};
for (const b of ["{}", '{"data":{}}', '{"data":{"createSeasonallyLivingLead":{"id":42}}}', "not json"]) {
  body = b; logs.length = 0;
  assert.deepEqual(await storeLead(lead), { ok: true, id: undefined, mode: "full" }, `saved even when the body is ${b}`);
  assert.ok(logs.some((l) => l.startsWith("warn ") && l.includes('"event":"lead.store_id_missing"') && l.includes("rid-5169")), `warns with the rid for ${b}`);
  assert.ok(!logs.some((l) => l.includes("lead.store_error")), "a missing id is not a store error");
}
body = '{"data":{"createSeasonallyLivingLead":{"id":"rec-9"}}}'; logs.length = 0;
assert.deepEqual(await storeLead(lead), { ok: true, id: "rec-9", mode: "full" });
assert.equal(logs.length, 0, "a normal response logs nothing");
console.error = err; console.warn = warn;

// 3. Route: missing Brevo with Twenty set is a warning, not a lead error; the both-missing 503 stays.
const route = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
assert.match(route, /!mailConfigured\(\)\) console\.warn\(JSON\.stringify\(\{ event: "lead\.mail_skipped"/);
assert.doesNotMatch(route, /event: "lead\.error", code: "mail_not_configured"/, "no lead.error for a missing mail key");
assert.match(route, /!mailConfigured\(\) && !leadStoreConfigured\(\)\) \{[\s\S]{0,200}fail\(503, "not_configured"/, "503 when neither is set");

console.log("ok: config errors (audience reasons, missing lead id, mail-skipped warning)");
