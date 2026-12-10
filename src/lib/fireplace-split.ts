// SL-62: seeded Sanity siteSettings and home/area documents still reference the old combined
// /fireplaces/gas-electric route. mergeContent keeps the CMS array length, so runtime patching
// replaces the legacy link (and inserts /fireplaces/electric when it is missing after a gas row).

import type { HomeContent, NavLink, SiteSettings } from "@/content/types";

export const LEGACY_FIREPLACE_COMBINED = "/fireplaces/gas-electric";
const GAS = "/fireplaces/gas";
const ELECTRIC = "/fireplaces/electric";

type HrefItem = { href: string };

/** Replace the legacy combined href, or insert electric after gas when electric is still missing. */
export function splitLegacyGasElectricHrefItems<T extends HrefItem>(items: T[], replacements: [T, T]): T[] {
  const hasLegacy = items.some((i) => i.href === LEGACY_FIREPLACE_COMBINED);
  const hasElectric = items.some((i) => i.href === ELECTRIC);
  if (hasLegacy) {
    const legacyIdx = items.findIndex((i) => i.href === LEGACY_FIREPLACE_COMBINED);
    const withoutSplit = items.filter(
      (i) => i.href !== LEGACY_FIREPLACE_COMBINED && i.href !== GAS && i.href !== ELECTRIC,
    );
    const insertAt = Math.min(legacyIdx, withoutSplit.length);
    return [...withoutSplit.slice(0, insertAt), replacements[0], replacements[1], ...withoutSplit.slice(insertAt)];
  }
  if (hasElectric) return items;
  const gasIdx = items.findIndex((i) => i.href === GAS);
  if (gasIdx < 0) return items;
  return [...items.slice(0, gasIdx + 1), replacements[1], ...items.slice(gasIdx + 1)];
}

function fireNavReplacements(defaults: SiteSettings): [NavLink, NavLink] | null {
  const fire = defaults.navGroups.find((g) => g.label === "Fire");
  const gas = fire?.items.find((i) => i.href === GAS);
  const electric = fire?.items.find((i) => i.href === ELECTRIC);
  return gas && electric ? [gas, electric] : null;
}

export function applyFireplaceSplitToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const replacements = fireNavReplacements(defaults);
  if (!replacements) return merged;
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) =>
      g.label === "Fire" ? { ...g, items: splitLegacyGasElectricHrefItems(g.items, replacements) } : g,
    ),
  };
}

export function applyFireplaceSplitToHome(merged: HomeContent, defaults: HomeContent): HomeContent {
  const gas = defaults.lines.items.find((i) => i.href === GAS);
  const electric = defaults.lines.items.find((i) => i.href === ELECTRIC);
  if (!gas || !electric) return merged;
  return {
    ...merged,
    lines: {
      ...merged.lines,
      items: splitLegacyGasElectricHrefItems(merged.lines.items, [gas, electric]),
    },
  };
}

export function applyFireplaceSplitToAreaLines<T extends HrefItem>(merged: T[], defaults: T[]): T[] {
  const gas = defaults.find((i) => i.href === GAS);
  const electric = defaults.find((i) => i.href === ELECTRIC);
  if (!gas || !electric) return merged;
  return splitLegacyGasElectricHrefItems(merged, [gas, electric]);
}

export function fireNavHasSplitEntries(settings: SiteSettings): boolean {
  const fire = settings.navGroups.find((g) => g.label === "Fire");
  if (!fire) return false;
  const hrefs = fire.items.map((i) => i.href);
  return hrefs.includes(GAS) && hrefs.includes(ELECTRIC) && !hrefs.includes(LEGACY_FIREPLACE_COMBINED);
}