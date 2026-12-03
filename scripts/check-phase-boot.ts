// TS-5174: the container loads its secrets from Phase at start (docker/phase-secrets.mjs). Mocks fetch; no network.
// Checks the map parser, the strict response reader, one retry on a dropped read, no retry on HTTP errors,
// and that no secret value ever appears in the result.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadPhaseSecrets, parseMap, phaseAuth, pickValue } from "../docker/phase-secrets.mjs";

assert.equal(phaseAuth("pss_service:v2:abc:def"), "Bearer ServiceAccount abc");
assert.equal(phaseAuth("pss_user:v1:u1:x"), "Bearer User u1");
assert.equal(phaseAuth(" raw "), "Bearer ServiceAccount raw");

// Map parsing
assert.deepEqual(parseMap(undefined).entries, []);
assert.match(parseMap("").errors[0], /empty/);
assert.match(parseMap("{").errors[0], /not valid JSON/);
assert.match(parseMap("{}").errors[0], /array/);
const good = { name: "BREVO_API_KEY", app_id: "app-1", env: "Production", key: "brevo-api-key" };
const m = parseMap(JSON.stringify([good, { ...good, name: "lower" }, { ...good, name: "TWENTY_API_KEY", path: "gcp" }, good]));
assert.deepEqual(m.entries, [{ ...good, path: "/" }]);
assert.equal(m.errors.length, 3, m.errors.join("; "));

// Strict response reading
const e = { name: "X", app_id: "a", env: "Production", path: "/", key: "brevo-api-key" };
assert.equal(pickValue([{ key: "BREVO-API-KEY", value: "v1", path: "/" }], e), "v1");
assert.equal(pickValue({ data: [{ key: "brevo-api-key", value: "v2" }] }, e), "v2");
assert.equal(pickValue([{ key: "OTHER", value: "v" }], e), null);
assert.equal(pickValue([{ key: "BREVO-API-KEY", value: "v", path: "/gcp" }], e), null, "other path is not a match");
assert.throws(() => pickValue({ error: "nope" }, e), /unexpected response/);
assert.throws(() => pickValue({ data: null }, e), /unexpected response/);
assert.throws(() => pickValue([{ key: "brevo-api-key", value: "a" }, { key: "BREVO-API-KEY", value: "b" }], e), /more than one/);
assert.throws(() => pickValue([{ key: "brevo-api-key", value: { ciphertext: "x" } }], e), /no readable value/);

// Loading
const SECRET = "s3cr3t-value-never-logged";
const entries = [
  { name: "BREVO_API_KEY", app_id: "shop", env: "Production", path: "/", key: "brevo-api-key" },
  { name: "NOTE_SIGNING_SECRET", app_id: "gcp", env: "Production", path: "/gcp", key: "note-key" },
  { name: "TWENTY_API_KEY", app_id: "shop", env: "Production", path: "/", key: "twenty" },
  { name: "SANITY_WRITE_TOKEN", app_id: "shop", env: "Production", path: "/", key: "sanity" },
  { name: "KIT_API_KEY", app_id: "shop", env: "Production", path: "/", key: "kit" },
];
const seen: { url: string; auth: string }[] = [];
let brevoDrops = 1;
const fakeFetch = (async (url: string, init: RequestInit) => {
  const u = new URL(url);
  seen.push({ url, auth: String((init.headers as Record<string, string>).Authorization) });
  const key = u.searchParams.get("key");
  if (key === "brevo-api-key" && brevoDrops-- > 0) throw new TypeError("fetch failed");
  if (key === "brevo-api-key") return Response.json([{ key: "BREVO-API-KEY", value: SECRET, path: "/" }]);
  if (key === "note-key") return Response.json({ data: [{ key: "NOTE-KEY", value: SECRET + "2", path: "/gcp" }] });
  if (key === "twenty") return new Response("{}", { status: 403 });
  if (key === "sanity") return Response.json([]);
  return new Response("<html>", { status: 200 });
}) as typeof fetch;

const env: Record<string, string | undefined> = { TWENTY_API_KEY: "old-plain" };
const r = await loadPhaseSecrets({ token: "pss_service:v2:tok:x", entries, env, fetchImpl: fakeFetch, base: "http://phase.test" });
assert.deepEqual(r.loaded, ["BREVO_API_KEY", "NOTE_SIGNING_SECRET"]);
assert.deepEqual(r.missing.map((x) => x.name), ["KIT_API_KEY", "SANITY_WRITE_TOKEN", "TWENTY_API_KEY"]);
assert.match(r.missing.find((x) => x.name === "TWENTY_API_KEY")!.reason, /HTTP 403/);
assert.match(r.missing.find((x) => x.name === "SANITY_WRITE_TOKEN")!.reason, /not found/);
assert.match(r.missing.find((x) => x.name === "KIT_API_KEY")!.reason, /not JSON/);
assert.equal(env.BREVO_API_KEY, SECRET);
assert.equal(env.NOTE_SIGNING_SECRET, SECRET + "2");
assert.equal(env.TWENTY_API_KEY, "old-plain", "a key Phase did not return is left as it was");
assert.ok(!JSON.stringify(r).includes(SECRET), "the result never carries a value");
// Every request names exactly one key, its app, env and path, and uses the service-account header.
for (const s of seen) {
  const u = new URL(s.url);
  assert.equal(u.pathname, "/v1/secrets/");
  for (const p of ["app_id", "env", "path", "key"]) assert.ok(u.searchParams.get(p), `${p} in ${s.url}`);
  assert.equal(s.auth, "Bearer ServiceAccount tok");
}
assert.equal(seen.filter((s) => s.url.includes("key=brevo-api-key")).length, 2, "dropped read retried once");
assert.equal(seen.filter((s) => s.url.includes("key=twenty")).length, 1, "HTTP error not retried");
assert.equal(seen.filter((s) => s.url.includes("key=kit")).length, 2, "non-JSON body retried once");
assert.ok(seen.some((s) => new URL(s.url).searchParams.get("path") === "/gcp"));

// The image starts through boot.mjs, and boot.mjs drops the Phase token before the app loads.
const dockerfile = readFileSync(new URL("../Dockerfile", import.meta.url), "utf8");
assert.match(dockerfile, /CMD \["node", "boot\.mjs"\]/);
assert.match(dockerfile, /docker\/boot\.mjs/);
const boot = readFileSync(new URL("../docker/boot.mjs", import.meta.url), "utf8");
assert.ok(boot.indexOf("delete process.env.PHASE_SERVICE_TOKEN") < boot.indexOf('import("./server.js")'));
assert.ok(!/console\.(log|error)\([^)]*process\.env\[/.test(boot), "boot never logs an env value");

console.log("phase boot checks passed");
