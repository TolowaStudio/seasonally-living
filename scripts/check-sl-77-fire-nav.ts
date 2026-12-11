// SL-77: Fire nav is six fuel-type links — no brand rows; stale siteSettings overlay must match code.
// Run: node --experimental-strip-types scripts/check-sl-77-fire-nav.ts
import assert from "node:assert/strict";
import { SETTINGS } from "../src/content/settings.ts";
import { applyFireplaceSplitToSettings } from "../src/lib/fireplace-split.ts";
import { applySl61ToSettings } from "../src/lib/hearth-catalog-sl61.ts";
import { applySl76ToSettings } from "../src/lib/sl-76-wellness-section.ts";
import {
  SL77_FIRE_NAV_HREFS,
  applySl77ToSettings,
  fireNavHasBrandLinks,
  fireNavMatchesSl77,
} from "../src/lib/sl-77-fire-nav.ts";
import { mergeContent } from "../src/lib/merge.ts";

const SL77_LABELS = ["All Fire", "Gas", "Electric", "Wood", "Pellet", "Venting & Chimney"] as const;

function mergeSettingsLikeRuntime(base: typeof SETTINGS) {
  return applySl77ToSettings(
    applySl76ToSettings(applyFireplaceSplitToSettings(applySl61ToSettings(base, SETTINGS), SETTINGS), SETTINGS),
    SETTINGS,
  );
}

assert.ok(fireNavMatchesSl77(SETTINGS), "code defaults: Fire nav must be SL-77 fuel menu");
const fire = SETTINGS.navGroups.find((g) => g.label === "Fire")!;
assert.equal(fire.items.length, 6, "Fire nav must have exactly six items");
assert.deepEqual(
  fire.items.map((i) => i.label),
  [...SL77_LABELS],
  "Fire nav labels order",
);
assert.ok(!fireNavHasBrandLinks(SETTINGS), "code defaults: Fire nav must not list brand pages");

/** Production-shaped siteSettings: long brand list under Fire (pre–SL-77). */
const staleBrandFireNav = {
  label: "Fire",
  href: "/fireplaces",
  items: [
    { href: "/fireplaces", label: "Fireplaces & stoves", note: "" },
    { href: "/fireplaces/stuv", label: "Stûv", note: "" },
    { href: "/fireplaces/kuma", label: "Kuma", note: "" },
    { href: "/fireplaces/morso", label: "Morsø", note: "" },
    { href: "/fireplaces/napoleon", label: "Napoleon", note: "" },
    { href: "/fireplaces/pacific-energy", label: "Pacific Energy", note: "" },
    { href: "/fireplaces/gas", label: "Gas fireplaces & inserts", note: "" },
    { href: "/hearth-supplies", label: "Hearth & venting supplies", note: "" },
    { href: "/service", label: "Venting service", note: "" },
  ],
};

const water = SETTINGS.navGroups.find((g) => g.label === "Water")!;
const wellness = SETTINGS.navGroups.find((g) => g.label === "Wellness")!;
const overlay = mergeContent(SETTINGS, {
  navGroups: [water, staleBrandFireNav, wellness],
});
const patched = mergeSettingsLikeRuntime(overlay);
assert.ok(fireNavMatchesSl77(patched), "stale Sanity Fire nav must patch to SL-77 menu");
assert.ok(!fireNavHasBrandLinks(patched), "patched Fire nav must drop all brand links");
assert.deepEqual(
  patched.navGroups.find((g) => g.label === "Fire")!.items.map((i) => i.href),
  [...SL77_FIRE_NAV_HREFS],
  "patched Fire hrefs",
);

const waterItems = patched.navGroups.find((g) => g.label === "Water")!.items.map((i) => i.href);
assert.deepEqual(waterItems, SETTINGS.navGroups.find((g) => g.label === "Water")!.items.map((i) => i.href), "Water nav unchanged");

console.log("check-sl-77-fire-nav: code defaults, stale overlay, Water untouched; ok");