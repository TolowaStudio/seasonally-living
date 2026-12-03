// Run: node --experimental-strip-types scripts/check-hosts.ts   (TS-4975, TS-5000)
// www is the only indexable host, the bare domain 301s to www with path and query kept, /comps is a 404 on www,
// and nothing defaults the site URL back to the bare domain.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CANONICAL_ORIGIN, hostDecision } from "../src/lib/hosts.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(CANONICAL_ORIGIN, "https://www.seasonallyliving.com");
assert.deepEqual(hostDecision("seasonallyliving.com", "/hot-tubs", "?utm_source=x"), { redirect: "https://www.seasonallyliving.com/hot-tubs?utm_source=x" });
assert.deepEqual(hostDecision("SeasonallyLiving.com:443", "/", ""), { redirect: "https://www.seasonallyliving.com/" });
assert.deepEqual(hostDecision("www.seasonallyliving.com", "/hot-tubs"), { noindex: false });
assert.deepEqual(hostDecision("www.seasonallyliving.com", "/comps"), { notFound: true });
assert.deepEqual(hostDecision("www.seasonallyliving.com", "/comps/a/hot-tubs"), { notFound: true });
assert.deepEqual(hostDecision("www.seasonallyliving.com", "/compsx"), { noindex: false });
assert.deepEqual(hostDecision("seasonally-living-895468771800.us-west1.run.app", "/comps"), { noindex: true });
assert.deepEqual(hostDecision("localhost:3040", "/"), { noindex: true });

const site = readFileSync(join(root, "src/lib/site.ts"), "utf8");
assert.ok(!/"https:\/\/seasonallyliving\.com"/.test(site), "getSiteUrl() must not default to the bare domain");
const docker = readFileSync(join(root, "Dockerfile"), "utf8");
assert.match(docker, /ARG NEXT_PUBLIC_SITE_URL=https:\/\/www\.seasonallyliving\.com/, "Dockerfile must pass NEXT_PUBLIC_SITE_URL (www) into the build");

console.log("ok: hosts (www canonical, apex 301, /comps 404 on www, previews noindex)");
