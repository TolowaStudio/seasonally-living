// Run: node --experimental-strip-types scripts/check-legacy-urls.ts   (TS-4976)
// Every URL in the live Squarespace sitemap (as of 2026-11-26) must land on a page that exists here,
// directly or through one permanent redirect in next.config.ts. Saved links and rankings carry over.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export const SQUARESPACE_PATHS = [
  "/about", "/contact", "/gas-fireplace", "/wood-fireplaces", "/electric-fireplaces", "/calspas",
  "/seasonally-living-remodel-sale", "/fireplace-stove", "/calflame", "/cal-saunas", "/hearth-supplies",
  "/pool-spa-care", "/home-resort", "/swim-pro", "/construction-design-services", "/home", "/gallery", "/shop",
];

/** source -> { destination, permanent } parsed from the redirects() list in next.config.ts. */
export function parseRedirects(src: string) {
  const out = new Map<string, { destination: string; permanent: boolean }>();
  for (const m of src.matchAll(/\{\s*source:\s*"([^"]+)",\s*destination:\s*"([^"]+)",\s*permanent:\s*(true|false)\s*\}/g)) {
    out.set(m[1], { destination: m[2], permanent: m[3] === "true" });
  }
  return out;
}

/** True when a static App Router page exists for this path ("/" -> src/app/page.tsx). */
export function hasPage(path: string) {
  const dir = path === "/" ? "" : path;
  return existsSync(join(root, "src/app", dir, "page.tsx"));
}

/** Paths that used to be real pages and must 301 to the split gas/electric routes (SL-62). */
export const SPLIT_FIREPLACE_LEGACY = [
  { source: "/fireplaces/gas-electric", destination: "/fireplaces/gas" },
  { source: "/gas-fireplace", destination: "/fireplaces/gas" },
  { source: "/electric-fireplaces", destination: "/fireplaces/electric" },
] as const;

const redirects = parseRedirects(readFileSync(join(root, "next.config.ts"), "utf8"));
for (const p of SQUARESPACE_PATHS) {
  if (hasPage(p)) continue;
  const r = redirects.get(p);
  assert.ok(r, `${p} (Squarespace sitemap) has no page and no redirect`);
  assert.ok(r.permanent, `${p} must redirect permanently (301/308)`);
  assert.ok(hasPage(r.destination), `${p} redirects to ${r.destination}, which has no page`);
}
for (const { source, destination } of SPLIT_FIREPLACE_LEGACY) {
  const r = redirects.get(source);
  assert.ok(r, `${source} must redirect permanently to ${destination}`);
  assert.ok(r.permanent, `${source} must redirect permanently (301/308)`);
  assert.equal(r.destination, destination, `${source} must redirect to ${destination}, not ${r.destination}`);
  assert.ok(hasPage(destination), `${source} redirects to ${destination}, which has no page`);
  assert.ok(!hasPage(source), `${source} must not remain a static page (redirect only)`);
}
console.log(
  `ok: all ${SQUARESPACE_PATHS.length} Squarespace sitemap URLs and ${SPLIT_FIREPLACE_LEGACY.length} split-fireplace legacy paths resolve`,
);
