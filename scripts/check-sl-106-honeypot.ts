// Run: node --experimental-strip-types scripts/check-sl-106-honeypot.ts   (SL-106)
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const companyHoneypotPatterns: { re: RegExp; label: string }[] = [
  { re: /name="company"/, label: 'name="company"' },
  { re: /fd\.get\("company"\)/, label: 'fd.get("company")' },
  { re: /d\.company/, label: "d.company" },
  { re: /company\?: unknown/, label: "company?: unknown" },
];

const walkSrcTs = (dir: string): string[] => {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) out.push(...walkSrcTs(abs));
    else if (name.endsWith(".ts") || name.endsWith(".tsx")) out.push(abs);
  }
  return out;
};

const extractSlHpBranchBlock = (routeTs: string): string => {
  const branchHead = 'if (typeof d.sl_hp === "string" && d.sl_hp.trim())';
  const idx = routeTs.indexOf(branchHead);
  assert.ok(idx >= 0, "route.ts must have sl_hp honeypot if-branch");
  const braceOpen = routeTs.indexOf("{", idx + branchHead.length);
  assert.ok(braceOpen >= 0, "honeypot branch must open a block");
  let depth = 0;
  for (let i = braceOpen; i < routeTs.length; i++) {
    if (routeTs[i] === "{") depth++;
    else if (routeTs[i] === "}") {
      depth--;
      if (depth === 0) return routeTs.slice(idx, i + 1);
    }
  }
  throw new Error("unclosed sl_hp honeypot branch block");
};

const routeTs = read("src/app/api/lead/route.ts");
assert.match(routeTs, /sl_hp\?: unknown; \/\/ honeypot/, "route.ts Payload must declare sl_hp honeypot field");

const honeypotBranch = extractSlHpBranchBlock(routeTs);
assert.match(honeypotBranch, /console\.warn/, "honeypot branch must log via console.warn");
const logEventIdx = honeypotBranch.indexOf('event: "lead.honeypot_drop"');
const logMarkerIdx = honeypotBranch.indexOf('marker: "sl_hp"');
const fakeSuccessIdx = honeypotBranch.indexOf("return NextResponse.json({ success: true })");
assert.ok(logEventIdx >= 0, "honeypot branch must log event lead.honeypot_drop");
assert.ok(logMarkerIdx >= 0, "honeypot branch log must include marker sl_hp");
assert.ok(fakeSuccessIdx >= 0, "honeypot branch must return fake success");
assert.ok(logEventIdx < fakeSuccessIdx, "lead.honeypot_drop log must precede fake success return inside branch");
assert.ok(logMarkerIdx < fakeSuccessIdx, "marker sl_hp must precede fake success return inside branch");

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
}

for (const abs of walkSrcTs(join(root, "src"))) {
  const src = readFileSync(abs, "utf8");
  const rel = relative(root, abs);
  for (const { re, label } of companyHoneypotPatterns) {
    assert.doesNotMatch(src, re, `${rel} must not contain company honeypot pattern ${label}`);
  }
}

console.log("check-sl-106-honeypot: ok");