// Run: node --experimental-strip-types scripts/check-health.ts   (SL-147)
// /api/health must read incomplete while confirmed newsletter signups would join no list.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./test-support/ts-loader.mjs", import.meta.url);
const { GET } = await import("../src/app/api/health/route.ts");
const { WORKSPACE_ID } = await import("../src/lib/lead-store.ts");

const claims = Buffer.from(JSON.stringify({ workspaceId: WORKSPACE_ID })).toString("base64url");
// Everything except the list is configured, so "complete" turns on the list check alone.
const base = {
  BREVO_API_KEY: "brevo-secret-value",
  TWENTY_API_URL: "https://crm.example.test",
  TWENTY_API_KEY: `x.${claims}.x`,
  NOTE_SIGNING_SECRET: "signing-secret-value-long-enough-for-hmac",
};
const LIST_VARS = ["AUDIENCE_PROVIDER", "KIT_API_KEY", "KIT_TAG_ID", "BREVO_LIST_ID"];

async function health(list: Record<string, string>) {
  for (const k of LIST_VARS) delete process.env[k];
  Object.assign(process.env, base, list);
  const res = GET();
  const text = await res.text();
  for (const secret of [...Object.values(base), "kit-secret-value"]) assert.ok(!text.includes(secret), "no key or value is returned");
  return { status: res.status, ...JSON.parse(text) };
}

const cases: [Record<string, string>, boolean, string][] = [
  [{ KIT_API_KEY: "kit-secret-value" }, true, "kit"],
  [{ AUDIENCE_PROVIDER: "brevo", BREVO_LIST_ID: "7" }, true, "brevo"],
  [{}, false, "log-only"],
  [{ KIT_API_KEY: "   " }, false, "log-only"],
  [{ AUDIENCE_PROVIDER: "brevo" }, false, "log-only"], // no list id
  [{ AUDIENCE_PROVIDER: "kitt", KIT_API_KEY: "kit-secret-value" }, false, "kit"], // falls back to Kit, still misconfigured
  [{ AUDIENCE_PROVIDER: "ghost" }, false, "ghost"], // stub: stores nothing
];
for (const [env, expected, provider] of cases) {
  const h = await health(env);
  const label = JSON.stringify(env);
  assert.equal(h.checks.list, expected, `checks.list for ${label}`);
  assert.equal(h.complete, expected, `complete for ${label}`);
  assert.equal(h.listProvider, provider, `listProvider for ${label}`);
  assert.equal(h.ok, true, "a missing list does not stop leads");
  assert.equal(h.status, 200);
}

const map = JSON.parse(readFileSync(new URL("../phase-secret-map.example.json", import.meta.url), "utf8")) as { name: string; key: string }[];
assert.equal(map.find((e) => e.name === "KIT_API_KEY")?.key, "KIT_API_KEY", "the example map loads the Kit key");

console.log("ok: health reports the newsletter list (SL-147)");
