// Run: node --experimental-strip-types scripts/check-sl-106-honeypot.ts   (SL-106)
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LEAD_HONEYPOT_FIELD,
  honeypotFilled,
  logHoneypotDrop,
} from "../src/lib/lead-honeypot.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

assert.equal(LEAD_HONEYPOT_FIELD, "sl_hp");

const leadForms = [
  "src/components/LeadForm.tsx",
  "src/components/NoteForm.tsx",
  "src/components/FeedbackForm.tsx",
  "src/components/PreOwnedSellForm.tsx",
  "src/components/PreOwnedAlertForm.tsx",
];

for (const rel of leadForms) {
  const src = read(rel);
  assert.match(src, /name=\{LEAD_HONEYPOT_FIELD\}/, `${rel} must render honeypot via LEAD_HONEYPOT_FIELD`);
  assert.match(src, /fd\.get\(LEAD_HONEYPOT_FIELD\)/, `${rel} must read honeypot via LEAD_HONEYPOT_FIELD`);
  assert.doesNotMatch(src, /name="company"/, `${rel} must not use company honeypot`);
  assert.doesNotMatch(src, /fd\.get\("company"\)/, `${rel} must not post company honeypot`);
}

const route = read("src/app/api/lead/route.ts");
assert.match(route, /honeypotFilled\(/);
assert.match(route, /logHoneypotDrop\(/);
assert.doesNotMatch(route, /\bd\.company\b/, "route must not read company honeypot");
const dropAt = route.indexOf("logHoneypotDrop");
const successAt = route.indexOf('NextResponse.json({ success: true })', dropAt);
assert.ok(dropAt > 0 && successAt > dropAt, "honeypot drop must log before fake success");

// No company honeypot left under src (forms + route).
const srcFiles = readdirSync(join(root, "src"), { recursive: true })
  .filter((f): f is string => typeof f === "string" && (f.endsWith(".ts") || f.endsWith(".tsx")))
  .map((f) => join("src", f));
for (const rel of srcFiles) {
  const text = read(rel);
  if (text.includes('name="company"') && text.includes("left: -9999")) {
    assert.fail(`${rel} still has a hidden company honeypot input`);
  }
}

assert.equal(honeypotFilled({}), false);
assert.equal(honeypotFilled({ sl_hp: "" }), false);
assert.equal(honeypotFilled({ sl_hp: "   " }), false);
assert.equal(honeypotFilled({ sl_hp: "bot" }), true);
assert.equal(honeypotFilled({ company: "Acme Inc" }), false, "legacy company field must not trip honeypot");

const logs: string[] = [];
const saved = console.log;
console.log = (m: string) => {
  logs.push(String(m));
};
logHoneypotDrop({ kind: "note" }, "spamtext");
console.log = saved;
assert.equal(logs.length, 1);
const parsed = JSON.parse(logs[0]!) as { event: string; kind: string; marker: string };
assert.equal(parsed.event, "lead.honeypot_drop");
assert.equal(parsed.kind, "note");
assert.match(parsed.marker, /^len:\d+$/);

console.log("ok: SL-106 honeypot (sl_hp in forms, drop log path, no company trap)");