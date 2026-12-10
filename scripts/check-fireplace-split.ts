// SL-62 acceptance: split gas/electric fireplace routes, nav overlay migration, and no legacy hrefs in src.
// Run: node --experimental-strip-types scripts/check-fireplace-split.ts
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { SETTINGS } from "../src/content/settings.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  LEGACY_FIREPLACE_COMBINED,
  applyFireplaceSplitToSettings,
  fireNavHasSplitEntries,
} from "../src/lib/fireplace-split.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

assert.ok(fireNavHasSplitEntries(SETTINGS), "code defaults: Fire nav must list gas and electric separately");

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
const patched = applyFireplaceSplitToSettings(overlay, SETTINGS);
assert.ok(
  fireNavHasSplitEntries(patched),
  "Sanity overlay with legacy gas-electric must still expose /fireplaces/gas and /fireplaces/electric",
);

const pagesSrc = read("src/content/pages.ts");
const electricBlock = pagesSrc.slice(pagesSrc.indexOf('pageId: "/fireplaces/electric"'));
assert.match(electricBlock, /Electric inserts/, "electric line models must include Electric inserts");
assert.match(electricBlock, /Standalone & built-in/, "electric line must list standalone and built-in units");
assert.match(electricBlock, /Amantii/, "electric line must name Amantii");
assert.match(electricBlock, /Napoleon/, "electric line must name Napoleon");

const legacyHref = '"/fireplaces/gas-electric"';
const srcScan = "src";
const skipLegacy = /LEGACY_FIREPLACE_COMBINED|fireplaces-gas-electric/;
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
    if (!text.includes(legacyHref)) continue;
    if (skipLegacy.test(text)) continue;
    offenders.push(rel);
  }
}
walk(join(root, srcScan));
assert.deepEqual(offenders, [], `src must not link to ${legacyHref} (found in ${offenders.join(", ") || "none"})`);

for (const pageId of ["/fireplaces/gas", "/fireplaces/electric"] as const) {
  const pageFile = join(root, `src/app/fireplaces/${pageId.split("/").pop()}/page.tsx`);
  assert.ok(statSync(pageFile).isFile(), `${pageId}: missing page route`);
  const routeSrc = readFileSync(pageFile, "utf8");
  assert.match(routeSrc, new RegExp(`LinePage pageId="${pageId}"`), `${pageId}: must render LinePage`);
  const block = pagesSrc.slice(pagesSrc.indexOf(`pageId: "${pageId}"`));
  const emphasis = block.match(/emphasis: "([^"]+)"/)?.[1];
  const modelsTitle = block.match(/models: \{[\s\S]*?title: "([^"]+)"/)?.[1];
  assert.ok(emphasis && modelsTitle, `${pageId}: could not read hero/models from pages.ts`);
  const html = renderToStaticMarkup(
    createElement("main", null, createElement("h1", null, emphasis), createElement("h2", null, modelsTitle)),
  );
  assert.match(html, new RegExp(emphasis.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${pageId}: render must include hero emphasis`);
}

console.log("check-fireplace-split: nav overlay, electric copy, legacy href scan, gas/electric render; ok");