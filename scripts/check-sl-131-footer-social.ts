// Run: node --experimental-strip-types scripts/check-sl-131-footer-social.ts   (SL-131)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "../src/content/settings.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const footer = readFileSync(join(root, "src/components/Footer.tsx"), "utf8");
const icons = readFileSync(join(root, "src/components/Icon.tsx"), "utf8");

for (const n of ["facebook", "instagram"]) {
  assert.ok(footer.includes(`name: "${n}"`), `footer lists ${n}`);
  assert.ok(footer.includes(`Seasonally Living on ${n[0].toUpperCase()}${n.slice(1)}`), `${n} has an accessible label`);
  assert.ok(new RegExp(`\\b${n}:\\s*[(<]`).test(icons), `Icon draws ${n}`);
}
assert.ok(/aria-label=\{l\.label\}/.test(footer) && /rel="noopener noreferrer"/.test(footer), "icon links are labelled and safe");
assert.ok(/\^https:\\\//.test(footer), "only https URLs render");
assert.ok(footer.includes("<SocialLinks"), "footer renders SocialLinks");

// Configured URLs must be the real profiles, never a placeholder.
for (const [k, host] of [["facebookUrl", "facebook.com"], ["instagramUrl", "instagram.com"]] as const) {
  const u = (SETTINGS as Record<string, unknown>)[k];
  if (typeof u === "string" && u) assert.ok(new URL(u).hostname.endsWith(host), `${k} is on ${host}`);
}
console.log("check-sl-131-footer-social: ok");
