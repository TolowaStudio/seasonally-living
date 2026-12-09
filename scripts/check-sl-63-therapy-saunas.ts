// SL-63: Therapy Spas under Water and /saunas under Fire must stay wired in content and redirects.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseRedirects } from "./check-legacy-urls.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { SETTINGS } = await import("../src/content/settings.ts");
const { INTEREST_IDS } = await import("../src/lib/interests.ts");
const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");

const water = SETTINGS.navGroups.find((g) => g.label === "Water");
const fire = SETTINGS.navGroups.find((g) => g.label === "Fire");
assert.ok(water, "Water nav group");
assert.ok(fire, "Fire nav group");

assert.ok(water.items.some((i) => /therapy\s*spa/i.test(i.label)), "Water nav must list Therapy Spas");
assert.ok(fire.items.some((i) => i.href === "/saunas"), "Fire nav must link to /saunas");
assert.ok(existsSync(join(root, "src/app/saunas/page.tsx")), "/saunas route page");
assert.match(pagesTs, /pageId:\s*"\/saunas"/, "LINES must include /saunas LineContent");
assert.ok(INTEREST_IDS.includes("sauna"), "visit booking must accept sauna interest");

const redirects = parseRedirects(readFileSync(join(root, "next.config.ts"), "utf8"));
assert.equal(redirects.get("/cal-saunas")?.destination, "/saunas", "/cal-saunas must redirect to /saunas");
assert.ok(!redirects.has("/saunas"), "/saunas must not redirect away (it is a real page)");

assert.match(pagesTs, /label:\s*"Therapy spas"[\s\S]*href:\s*"\/hot-tubs#therapy"/, "/hot-tubs quickLinks must include Therapy Spas");

console.log("ok: SL-63 therapy spas and saunas nav, page, interest, redirects");