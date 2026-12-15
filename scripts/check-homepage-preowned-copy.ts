// Run: node --experimental-strip-types scripts/check-homepage-preowned-copy.ts   (SL-132)
// Acceptance check for PR #96: the homepage pre-owned sections must default to
// call-for-pricing copy. Both default `lead` strings (ShowroomArrivals and the
// shared Arrivals comp) must contain the new sentence and must not contain the
// old "Every price is posted" claim. Added at the request of the Hydrogen
// review on PR #96, which blocked for missing test coverage of this requirement.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const NEW_SENTENCE = "Call us for pricing on what's on the floor.";
const OLD_CLAIM = "Every price is posted";

const extractDefaultLead = (src: string, component: string, rel: string): string => {
  const re = new RegExp(`${component}\\(\\{[\\s\\S]*?lead = "([^"]*)"`);
  const m = src.match(re);
  assert.ok(m, `${rel}: ${component} must declare a default lead string`);
  return m[1];
};

const targets = [
  { rel: "src/components/ShowroomArrivals.tsx", component: "ShowroomArrivals" },
  { rel: "src/comps/shared.tsx", component: "Arrivals" },
] as const;

for (const { rel, component } of targets) {
  const src = read(rel);
  const lead = extractDefaultLead(src, component, rel);
  assert.ok(
    lead.includes(NEW_SENTENCE),
    `${rel}: ${component} default lead must contain "${NEW_SENTENCE}" (got: "${lead}")`,
  );
  assert.ok(
    !lead.includes(OLD_CLAIM),
    `${rel}: ${component} default lead must not contain "${OLD_CLAIM}"`,
  );
  assert.ok(!src.includes(OLD_CLAIM), `${rel} must not contain "${OLD_CLAIM}" anywhere`);
}

console.log("check-homepage-preowned-copy: ok");
