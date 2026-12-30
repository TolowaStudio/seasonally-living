// Run: node --experimental-strip-types scripts/check-claims.ts   (TS-4996)
// Fails if an unverified claim (scripts/claims.ts) is back in shipped copy: src/, the content-engine prompts and
// the email templates. Also checks the rewrite rules used on live Sanity content turn each claim into clean copy.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { rewrite, violations } from "./claims.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCAN = ["src", "scripts/content", "studio"];
const SKIP = /node_modules|\.next/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (SKIP.test(p)) return [];
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|md|json)$/.test(n) ? [p] : [];
  });
}

const problems: string[] = [];
for (const base of SCAN) {
  for (const file of walk(join(root, base))) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      // The assumption note in settings.ts names the old year on purpose.
      if (/the old site said 1979/.test(line)) return;
      for (const why of violations(line)) problems.push(`${relative(root, file)}:${i + 1}: ${why}`);
    });
  }
}
assert.deepEqual(problems, [], `unverified claims in copy:\n${problems.join("\n")}`);

// The Sanity rewrites leave nothing banned behind.
const samples = [
  "We started as Chim Chimney in 1979, and venting is still the heart of the trade. We design and install the venting for every stove and insert we sell, inspect the venting you already have, and keep one of the region's largest venting parts counters.",
  "Spring 2027 install slots are limited. Getting on the list now holds your place in the design queue.",
  "Trade-ins, inspected in our shop. Call for prices. Every spa is wet-tested.",
  "Pre-owned spas, every price posted.",
  "Browse what's here now, with every price posted.",
  "Every price is posted here, and the arrival alert is the best way to see new tubs first.",
  "Every pre-owned spa on the floor shows its price; call us and we'll talk through the spa.",
  "Every listing shows its price; call or stop in to purchase.",
];
assert.equal(rewrite("Pre-owned spas, every price posted."), "Pre-owned spas, inspected in our shop.");
for (const s of samples) assert.deepEqual(violations(rewrite(s)), [], `rewrite left a claim in: ${rewrite(s)}`);
assert.ok(violations("Every pre-owned spa on the floor shows its price.").length, "the retired price claim is caught");
assert.equal(rewrite("Family-owned since 1979."), "Family-owned since 1978.");
assert.equal(rewrite("Spring 2027 install slots are limited. Getting on the list now holds your place in the design queue."), "");

console.log("ok: no unverified claims in shipped copy; Sanity rewrites clean");
