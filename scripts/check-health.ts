// Run: node --experimental-strip-types scripts/check-health.ts   (SL-147)
// /api/health must read incomplete while confirmed newsletter signups would join no list.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./test-support/ts-loader.mjs", import.meta.url);
const { GET } = await import("../src/app/api/health/route.ts");
const { WORKSPACE_ID } = await import("../src/lib/lead-store.ts");

const claims = Buffer.from(JSON.stringify({ workspaceId: WORKSPACE_ID })).toString("base64url");
// Fixture credentials are made fresh on every run; none is committed.
const fake = () => randomBytes(24).toString("hex");
const kitKey = fake();
// Everything except the list is configured, so "complete" turns on the list check alone.
const base = {
  BREVO_API_KEY: fake(),
  TWENTY_API_URL: "https://crm.example.test",
  TWENTY_API_KEY: `${fake()}.${claims}.${fake()}`,
  NOTE_SIGNING_SECRET: fake(),
};
type MapEntry = { name: string; app_id: string; env: string; path: string; key: string };
const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const map = JSON.parse(read("phase-secret-map.example.json")) as MapEntry[];
// Neither the env var names nor the Phase key names of any secret may appear in the response.
const SECRET_NAMES = [...new Set([...Object.keys(base), "KIT_API_KEY", ...map.flatMap((e) => [e.name, e.key])])];
const LIST_VARS = ["AUDIENCE_PROVIDER", "KIT_API_KEY", "KIT_TAG_ID", "BREVO_LIST_ID"];

async function health(list: Record<string, string>) {
  for (const k of LIST_VARS) delete process.env[k];
  Object.assign(process.env, base, list);
  const res = GET();
  const text = await res.text();
  for (const value of [...Object.values(base), kitKey]) assert.ok(!text.includes(value), "no secret value is returned");
  for (const name of SECRET_NAMES) assert.ok(!text.toLowerCase().includes(name.toLowerCase()), `no secret name is returned: ${name}`);
  return { status: res.status, ...JSON.parse(text) };
}

const cases: [Record<string, string>, boolean, string][] = [
  [{ KIT_API_KEY: kitKey }, true, "kit"],
  [{ AUDIENCE_PROVIDER: "brevo", BREVO_LIST_ID: "7" }, true, "brevo"],
  [{}, false, "log-only"],
  [{ KIT_API_KEY: "   " }, false, "log-only"],
  [{ AUDIENCE_PROVIDER: "brevo" }, false, "log-only"], // no list id
  [{ AUDIENCE_PROVIDER: "kitt", KIT_API_KEY: kitKey }, false, "kit"], // falls back to Kit, still misconfigured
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

assert.deepEqual(
  map.filter((e) => e.name === "KIT_API_KEY"),
  [{ name: "KIT_API_KEY", app_id: "<seasonally-living app uuid>", env: "Production", path: "/", key: "KIT_API_KEY" }],
  "the example map loads the Kit key from the seasonally-living Phase app",
);
const docs = read("docs/deploy.md");
assert.match(
  docs,
  /^\| `KIT_API_KEY` \| seasonally-living \/ Production \/ `\/`[^|]*\| `KIT_API_KEY` \|/m,
  "docs/deploy.md lists the Kit key with its Phase app and key name",
);

// The release warning: the machine's map must be updated first, or the candidate reads incomplete.
const warns = (text: string) =>
  text.split("\n").some((line) => /KIT_API_KEY.*release machine.*phase-secret-map\.json.*reads? incomplete/i.test(line));
assert.ok(warns(docs), "docs/deploy.md carries the release warning");
const warning = "Add `KIT_API_KEY` to the release machine's `phase-secret-map.json`, or the candidate reads incomplete.";
assert.ok(warns(`## Release note\r\n${warning}\r\n`));
assert.ok(!warns("Adds `KIT_API_KEY` to the example map."), "a body without the warning is rejected");

// The PR body must carry it too. Only SL-147's own PR is checked; other PRs and local runs have nothing to check.
const event = process.env.GITHUB_EVENT_PATH;
const pr = event ? JSON.parse(readFileSync(event, "utf8")).pull_request : undefined;
if (pr?.head.ref.startsWith("claude/sl-147-")) assert.ok(warns(pr.body ?? ""), "the PR body carries the release warning");

console.log("ok: health reports the newsletter list (SL-147)");
