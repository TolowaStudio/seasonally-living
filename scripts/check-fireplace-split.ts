// SL-62 acceptance: split gas/electric fireplace routes, nav overlay migration, and no legacy hrefs in src.
// Run: node --experimental-strip-types scripts/check-fireplace-split.ts
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "../src/content/settings.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  LEGACY_FIREPLACE_COMBINED,
  applyFireplaceSplitToSettings,
  splitLegacyGasElectricHrefItems,
} from "../src/lib/fireplace-split.ts";
import { applySl61ToSettings } from "../src/lib/hearth-catalog-sl61.ts";
import { applySl76ToSettings } from "../src/lib/sl-76-wellness-section.ts";
import { applySl77ToSettings, fireNavMatchesSl77Contract } from "../src/lib/sl-77-fire-nav.ts";
import { applySl78ToSettings } from "../src/lib/sl-78-venting.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

/** One `line({ ... }),` entry in pages.ts (not trailing content from later pages). */
function lineBlockFor(src: string, pageId: string): string {
  const marker = `pageId: "${pageId}"`;
  const start = src.indexOf(marker);
  assert.ok(start >= 0, `pages.ts missing ${pageId}`);
  const open = src.lastIndexOf("line({", start);
  const close = src.indexOf("\n  }),\n  line({", start);
  assert.ok(close > start, `${pageId}: could not bound line block in pages.ts`);
  return src.slice(open, close + "\n  }),".length);
}

const fireNav = SETTINGS.navGroups.find((g) => g.label === "Fire")!;
const fuelHrefs = fireNav.items.map((i) => i.href);
assert.ok(fuelHrefs.includes("/fireplaces?fuel=gas") && fuelHrefs.includes("/fireplaces?fuel=electric"), "code defaults: Fire nav uses fuel filters for gas and electric");
assert.ok(fireNavMatchesSl77Contract(SETTINGS, SETTINGS), "code defaults: Fire nav matches SL-77 contract");

/** Seeded production siteSettings before SL-62: one combined gas-electric nav item, no electric row. */
const seededFireNav = {
  label: "Fire",
  href: "/fireplaces",
  items: [
    { href: "/fireplaces", label: "Fireplaces & stoves", note: "Every line, by kind of fire" },
    { href: "/fireplaces/stuv", label: "Stûv", note: "Belgian wood stoves & fireplaces" },
    { href: "/fireplaces/kuma", label: "Kuma", note: "American-built wood stoves" },
    { href: "/fireplaces/morso", label: "Morsø", note: "Danish cast-iron stoves" },
    { href: "/fireplaces/napoleon", label: "Napoleon", note: "Gas & electric fireplaces" },
    { href: LEGACY_FIREPLACE_COMBINED, label: "Gas & electric inserts", note: "Heat on burn-ban days" },
    { href: "/hearth-supplies", label: "Hearth & venting supplies", note: "Mantels, venting, parts" },
    { href: "/service", label: "Venting service", note: "Design, install, inspections" },
  ],
};

const overlay = mergeContent(SETTINGS, { navGroups: [SETTINGS.navGroups[0], seededFireNav] });
const patched = applySl78ToSettings(
  applySl77ToSettings(
    applySl76ToSettings(
      applyFireplaceSplitToSettings(applySl61ToSettings(overlay, SETTINGS), SETTINGS),
      SETTINGS,
    ),
    SETTINGS,
  ),
  SETTINGS,
);
assert.ok(
  fireNavMatchesSl77Contract(patched, SETTINGS),
  "Sanity overlay with legacy gas-electric and brand links must resolve to SL-77 Fire nav",
);

const gasNav = { href: "/fireplaces/gas", label: "Gas fireplaces & inserts", note: "Heat on burn-ban days" };
const electricNav = { href: "/fireplaces/electric", label: "Electric fireplaces", note: "No venting needed" };
const legacyAndElectric = [
  ...seededFireNav.items.slice(0, 6),
  electricNav,
  ...seededFireNav.items.slice(6),
];
const deduped = splitLegacyGasElectricHrefItems(legacyAndElectric, [gasNav, electricNav]);
assert.equal(
  deduped.filter((i) => i.href === "/fireplaces/electric").length,
  1,
  "legacy + existing electric must not duplicate the electric nav item",
);

const pagesSrc = read("src/content/pages.ts");
const electricLine = lineBlockFor(pagesSrc, "/fireplaces/electric");
const electricModels = electricLine.split("feature:")[0] ?? "";
const electricFeature = electricLine.split("feature:")[1]?.split("magnet:")[0] ?? "";
assert.match(electricModels, /name: "Electric inserts"/, "electric models must include Electric inserts section");
assert.match(electricModels, /Standalone & built-in electric units/, "electric models must list standalone and built-in units");
assert.match(electricModels, /Amantii/, "electric models must name Amantii");
assert.match(electricModels, /Napoleon electric/, "electric models must name Napoleon electric lines");
assert.match(electricFeature, /Napoleon electric fireplaces/, "electric feature must name Napoleon");
assert.match(electricFeature, /Amantii/, "electric feature must name Amantii");

const legacyHref = '"/fireplaces/gas-electric"';
const offenders: string[] = [];
function walk(dir: string): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "node_modules" && name !== ".next") walk(p);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(name)) continue;
    const rel = relative(root, p);
    const text = readFileSync(p, "utf8");
    text.split("\n").forEach((line, i) => {
      if (!line.includes(legacyHref)) return;
      if (/LEGACY_FIREPLACE_COMBINED\s*=/.test(line)) return;
      offenders.push(`${rel}:${i + 1}`);
    });
  }
}
walk(join(root, "src"));
assert.deepEqual(offenders, [], `src must not link to ${legacyHref} (found in ${offenders.join(", ") || "none"})`);

for (const pageId of ["/fireplaces/gas", "/fireplaces/electric"] as const) {
  const slug = pageId.split("/").pop()!;
  const pageFile = join(root, `src/app/fireplaces/${slug}/page.tsx`);
  assert.ok(statSync(pageFile).isFile(), `${pageId}: missing page route`);
  const routeSrc = readFileSync(pageFile, "utf8");
  const esc = pageId.replace(/\//g, "\\/");
  assert.match(
    routeSrc,
    new RegExp(`export const generateMetadata\\s*=\\s*\\(\\)\\s*=>\\s*lineMetadata\\("${esc}"\\)`),
    `${pageId}: must export generateMetadata -> lineMetadata`,
  );
  assert.match(
    routeSrc,
    new RegExp(`return\\s+<LinePage\\s+pageId="${esc}"\\s*/>`),
    `${pageId}: default export must return LinePage (not a stub or null)`,
  );
  assert.doesNotMatch(routeSrc, /return\s+null/, `${pageId}: route must not return null`);

  const line = lineBlockFor(pagesSrc, pageId);
  const emphasis = line.match(/emphasis: "([^"]+)"/)?.[1];
  const closingTitle = line.match(/closing: \{[\s\S]*?title: "([^"]+)"/)?.[1];
  assert.ok(emphasis && closingTitle, `${pageId}: line content must include hero and closing`);
}

console.log("check-fireplace-split: nav overlay, electric copy, legacy href scan, route wiring; ok");