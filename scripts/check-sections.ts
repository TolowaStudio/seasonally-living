// Run: node --experimental-strip-types scripts/check-sections.ts   (TS-5000)
// Journal and guides stay dark at launch: out of the nav and sitemap and noindex, behind one Studio switch.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDarkPath, sectionsLive, withDarkSectionsHidden } from "../src/lib/sections.ts";
import { SETTINGS } from "../src/content/settings.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

for (const p of ["/journal", "/journal/first-fire", "/guides", "/guides/pool-planning", "/journal/rss.xml"]) assert.ok(isDarkPath(p), p);
for (const p of ["/", "/journalism", "/hot-tubs", "/pre-owned", "/guidesx"]) assert.ok(!isDarkPath(p), p);

assert.equal(SETTINGS.contentSectionsLive, false, "journal and guides ship dark (TS-5000)");
assert.equal(sectionsLive(SETTINGS), false);
const hidden = withDarkSectionsHidden(SETTINGS);
const hrefs = [...hidden.navLinks, ...hidden.navGroups.flatMap((g) => g.items)].map((l) => l.href);
assert.ok(!hrefs.some(isDarkPath), "no journal or guides link in the nav while dark");
assert.ok(hrefs.includes("/visit") && hrefs.includes("/pre-owned"), "other nav links stay");
const on = withDarkSectionsHidden({ ...SETTINGS, contentSectionsLive: true });
assert.ok(on.navLinks.some((l) => l.href === "/journal"), "the switch brings Journal back");

const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
assert.match(sitemap, /live \|\| !isDarkPath\(p\)/, "sitemap must drop dark paths unless live");
for (const d of ["journal", "guides"]) {
  const f = join(root, `src/app/${d}/layout.tsx`);
  assert.ok(existsSync(f), `${d} needs a layout that sets noindex while dark`);
  assert.match(readFileSync(f, "utf8"), /index: false/);
}
console.log("ok: journal and guides dark (nav, sitemap, noindex) behind one switch");
