// Run: node --experimental-strip-types scripts/check-sl-106-honeypot.ts   (SL-106)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const routeTs = read("src/app/api/lead/route.ts");
assert.match(routeTs, /sl_hp\?: unknown; \/\/ honeypot/, "route.ts Payload must declare sl_hp honeypot field");
assert.doesNotMatch(routeTs, /company\?: unknown; \/\/ honeypot/, "route.ts must not use company honeypot field");
assert.match(routeTs, /typeof d\.sl_hp === "string" && d\.sl_hp\.trim\(\)/, "route.ts must check d.sl_hp in honeypot branch");
assert.doesNotMatch(routeTs, /d\.company/, "route.ts must not reference d.company for honeypot");
assert.match(
  routeTs,
  /lead\.honeypot_drop[\s\S]*return NextResponse\.json\(\{ success: true \}\)/,
  "route.ts honeypot drop must log lead.honeypot_drop before fake success return",
);
assert.match(routeTs, /marker: "sl_hp"/, "honeypot drop log must include marker sl_hp");

const formPaths = [
  "src/components/LeadForm.tsx",
  "src/components/FeedbackForm.tsx",
  "src/components/NoteForm.tsx",
  "src/components/PreOwnedAlertForm.tsx",
  "src/components/PreOwnedSellForm.tsx",
] as const;

for (const rel of formPaths) {
  const src = read(rel);
  assert.match(src, /name="sl_hp"/, `${rel} hidden input must use name="sl_hp"`);
  assert.match(src, /fd\.get\("sl_hp"\)/, `${rel} payload must read sl_hp from form data`);
  assert.doesNotMatch(src, /name="company"/, `${rel} must not use name="company" honeypot`);
  assert.doesNotMatch(src, /fd\.get\("company"\)/, `${rel} must not read company honeypot`);
}

console.log("check-sl-106-honeypot: ok");