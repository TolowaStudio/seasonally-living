// Fails if /venting or shared venting-parts module is removed — regression guard for SL-78.
// Run: node --experimental-strip-types scripts/verify-sl-78-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENTING_SCROLL_ASSEMBLY_IDS } from "../src/content/venting-parts.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const partsFile = join(root, "src/content/venting-parts.ts");
const routeFile = join(root, "src/app/venting/page.tsx");

assert.ok(existsSync(partsFile), "venting-parts.ts must exist");
assert.ok(existsSync(routeFile), "src/app/venting/page.tsx must exist");

const partsSrc = readFileSync(partsFile, "utf8");
assert.match(partsSrc, /export const VENTING_PARTS/, "shared parts export required");

const pageSrc = readFileSync(routeFile, "utf8");
assert.ok(VENTING_SCROLL_ASSEMBLY_IDS.length >= 8, "scroll assembly ids defined");
assert.match(pageSrc, /VentingScrollAssembly/, "page must render scroll assembly from shared parts data");

console.log("verify-sl-78-venting: ok");