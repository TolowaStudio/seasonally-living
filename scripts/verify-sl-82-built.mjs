#!/usr/bin/env node
// SL-82: prove the BUILT output carries the PostHog key and the Search Console meta tag.
// Run after `npm run build` with NEXT_PUBLIC_POSTHOG_KEY and NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION set (CI uses dummy values).
// Usage: node scripts/verify-sl-82-built.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const token = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
if (!key || !token) {
  console.error("verify-sl-82-built: set NEXT_PUBLIC_POSTHOG_KEY and NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION");
  process.exit(1);
}

function* walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}
const found = { key: false, meta: false };
for (const f of walk(".next")) {
  if (!/\.(js|html|rsc|body)$/.test(f)) continue;
  const t = readFileSync(f, "utf8");
  if (t.includes(key)) found.key = true;
  if (t.includes(`name="google-site-verification" content="${token}"`)) found.meta = true;
}
if (!found.key) { console.error("verify-sl-82-built: PostHog key not found in .next output"); process.exit(1); }
if (!found.meta) { console.error("verify-sl-82-built: google-site-verification meta tag not found in .next output"); process.exit(1); }
console.log("verify-sl-82-built: ok");
