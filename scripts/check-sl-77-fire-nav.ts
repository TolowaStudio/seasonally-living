// SL-77: Fire nav fuel-type menu (six items) and stale Sanity overlay.
// Run: node --experimental-strip-types scripts/check-sl-77-fire-nav.ts
import assert from "node:assert/strict";
import { SETTINGS } from "../src/content/settings.ts";
import { mergeContent } from "../src/lib/merge.ts";
import { applySl61ToSettings } from "../src/lib/hearth-catalog-sl61.ts";
import { applyFireplaceSplitToSettings } from "../src/lib/fireplace-split.ts";
import { applySl76ToSettings } from "../src/lib/sl-76-wellness-section.ts";
import {
  SL77_FIRE_BRAND_HREFS,
  applySl77ToSettings,
  fireNavHasBrandHrefs,
  fireNavMatchesSl77Contract,
  sl77FireNavContractItems,
} from "../src/lib/sl-77-fire-nav.ts";
import type { SiteSettings } from "../src/content/types.ts";

const contract = sl77FireNavContractItems(SETTINGS);
assert.equal(contract.length, 6, "Fire nav contract is six items");
assert.deepEqual(
  contract.map((i) => ({ href: i.href, label: i.label })),
  [
    { href: "/fireplaces", label: "All Fire" },
    { href: "/fireplaces?fuel=gas", label: "Gas" },
    { href: "/fireplaces?fuel=electric", label: "Electric" },
    { href: "/fireplaces?fuel=wood", label: "Wood" },
    { href: "/fireplaces?fuel=pellet", label: "Pellet" },
    { href: "/hearth-supplies", label: "Venting & Chimney" },
  ],
  "code defaults: Fire nav labels and hrefs in order",
);
assert.ok(fireNavMatchesSl77Contract(SETTINGS, SETTINGS), "code defaults match SL-77 contract");
assert.ok(!fireNavHasBrandHrefs(SETTINGS), "code defaults: Fire nav must not list brand hrefs");

/** Pre–SL-77 production siteSettings Fire group (18 items with brand links). */
const staleFireNav = {
  label: "Fire",
  href: "/fireplaces",
  items: [
    { href: "/fireplaces", label: "Fireplaces & stoves", note: "Every line, by kind of fire" },
    { href: "/fireplaces/stuv", label: "Stûv", note: "Belgian wood stoves & fireplaces" },
    { href: "/fireplaces/kuma", label: "Kuma", note: "American-built wood stoves" },
    { href: "/fireplaces/morso", label: "Morsø", note: "Danish cast-iron stoves" },
    { href: "/fireplaces/napoleon", label: "Napoleon", note: "Gas & electric fireplaces" },
    { href: "/fireplaces/pacific-energy", label: "Pacific Energy", note: "Wood & gas stoves and fireplaces" },
    { href: "/fireplaces/majestic", label: "Majestic", note: "Gas & wood fireplaces" },
    { href: "/fireplaces/rais", label: "RAIS", note: "Danish wood stoves" },
    { href: "/fireplaces/superior", label: "Superior", note: "Gas & wood fireplaces" },
    { href: "/fireplaces/regency", label: "Regency", note: "Wood & gas stoves and fireplaces" },
    { href: "/fireplaces/ambiance", label: "Ambiance", note: "Gas & electric fireplaces" },
    { href: "/fireplaces/mendota", label: "Mendota", note: "Gas fireplaces" },
    { href: "/fireplaces/breckwell", label: "Breckwell", note: "Wood & pellet stoves" },
    { href: "/fireplaces/amantii", label: "Amantii", note: "Electric fireplaces" },
    { href: "/fireplaces/gas", label: "Gas fireplaces & inserts", note: "Heat on burn-ban days" },
    { href: "/fireplaces/electric", label: "Electric fireplaces", note: "No venting needed" },
    { href: "/hearth-supplies", label: "Hearth & venting supplies", note: "Mantels, venting, parts" },
    { href: "/service", label: "Venting service", note: "Design, install, inspections" },
  ],
};

function settingsApplyChain(merged: SiteSettings): SiteSettings {
  return applySl77ToSettings(
    applySl76ToSettings(
      applyFireplaceSplitToSettings(applySl61ToSettings(merged, SETTINGS), SETTINGS),
      SETTINGS,
    ),
    SETTINGS,
  );
}

const staleIncoming = mergeContent(SETTINGS, {
  navGroups: [SETTINGS.navGroups[0]!, staleFireNav, SETTINGS.navGroups[2]!],
});
const waterBefore = SETTINGS.navGroups.find((g) => g.label === "Water")!;
const wellnessBefore = SETTINGS.navGroups.find((g) => g.label === "Wellness")!;

const patched = settingsApplyChain(staleIncoming);
assert.ok(fireNavMatchesSl77Contract(patched, SETTINGS), "merged path: Fire nav must match six-item contract");
assert.ok(!fireNavHasBrandHrefs(patched), "merged path: Fire nav must have zero brand hrefs");
for (const href of SL77_FIRE_BRAND_HREFS) {
  assert.ok(
    !patched.navGroups.find((g) => g.label === "Fire")!.items.some((i) => i.href === href),
    `merged Fire nav must not include ${href}`,
  );
}

const waterAfter = patched.navGroups.find((g) => g.label === "Water")!;
const wellnessAfter = patched.navGroups.find((g) => g.label === "Wellness")!;
assert.deepEqual(waterAfter.items, waterBefore.items, "merged path: Water group unchanged");
assert.deepEqual(wellnessAfter.items, wellnessBefore.items, "merged path: Wellness group unchanged");

assert.ok(fireNavHasBrandHrefs(staleIncoming), "stale Sanity merge alone must still list brand hrefs in Fire nav");

/** Removing SL-77 from the runtime chain must not satisfy the six-item label+href contract. */
const withoutSl77 = applySl76ToSettings(
  applyFireplaceSplitToSettings(applySl61ToSettings(staleIncoming, SETTINGS), SETTINGS),
  SETTINGS,
);
assert.ok(
  !fireNavMatchesSl77Contract(withoutSl77, SETTINGS),
  "mutation check: apply chain without SL-77 must not match SL-77 contract (stale labels / structure)",
);
assert.ok(
  fireNavMatchesSl77Contract(applySl77ToSettings(staleIncoming, SETTINGS), SETTINGS),
  "applySl77 alone on raw stale merge must replace Fire group with code defaults",
);

console.log("ok: SL-77 Fire nav six-item contract, stale Sanity overlay, Water/Wellness passthrough");