// SL-61: production siteSettings and page-fireplaces still list the old four makers and omit pellet stoves.
// mergeContent keeps the CMS array length and merges string arrays by incoming index, so stale published docs
// hide the nine new nav links and overwrite the Pellet stoves family. Patch after merge from code defaults.

import type { FireplacesContent, NavLink, SiteSettings } from "@/content/types";

export const SL61_BRAND_SLUGS = [
  "pacific-energy",
  "majestic",
  "rais",
  "superior",
  "regency",
  "ambiance",
  "mendota",
  "breckwell",
  "amantii",
] as const;

/** Union merged Fire items with code defaults by href; order follows defaults. */
export function mergeFireNavItems<T extends NavLink>(merged: T[], defaults: NavLink[]): T[] {
  const byHref = new Map(merged.map((i) => [i.href, i]));
  return defaults.map((d) => (byHref.get(d.href) as T | undefined) ?? (d as T));
}

function fireGroup(settings: SiteSettings) {
  return settings.navGroups.find((g) => g.label === "Fire");
}

export function applySl61ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const defaultFire = fireGroup(defaults);
  const mergedFire = fireGroup(merged);
  if (!defaultFire || !mergedFire) return merged;
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) =>
      g.label === "Fire" ? { ...g, items: mergeFireNavItems(mergedFire.items, defaultFire.items) } : g,
    ),
  };
}

export function fireNavHasSl61BrandLinks(settings: SiteSettings): boolean {
  const fire = fireGroup(settings);
  if (!fire) return false;
  const hrefs = new Set(fire.items.map((i) => i.href));
  return SL61_BRAND_SLUGS.every((slug) => hrefs.has(`/fireplaces/${slug}`));
}

export function applySl61ToFireplacesPage(merged: FireplacesContent, defaults: FireplacesContent): FireplacesContent {
  const defFamilies = defaults.collection.families;
  const mergedFamilies = merged.collection.families;
  const families = defFamilies.map((defFamily) => {
    const fromMerged = mergedFamilies.find((f) => f.title === defFamily.title);
    return fromMerged ? { ...fromMerged, models: defFamily.models, fuel: defFamily.fuel } : defFamily;
  });
  return {
    ...merged,
    collection: { ...merged.collection, families },
  };
}

export function fireplacesFamiliesMatchSl61(page: FireplacesContent): boolean {
  const pellet = page.collection.families.find((f) => f.title === "Pellet stoves");
  if (!pellet?.models.includes("Breckwell")) return false;
  const wood = page.collection.families.find((f) => f.title === "Wood stoves");
  if (!wood?.models.includes("Pacific Energy") || !wood.models.includes("RAIS")) return false;
  const gas = page.collection.families.find((f) => f.title === "Gas fireplaces & inserts");
  return !!(gas?.models.includes("Majestic") && gas.models.includes("Mendota"));
}