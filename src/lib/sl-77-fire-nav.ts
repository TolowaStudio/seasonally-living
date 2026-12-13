// SL-77: Fire nav dropdown — six fuel-type links instead of per-brand overflow.
// Stale Sanity siteSettings still carry the 18-item brand list; patch after merge from code defaults.

import type { NavLink, SiteSettings } from "@/content/types";

export const SL77_FIRE_BRAND_HREFS = [
  "/fireplaces/stuv",
  "/fireplaces/kuma",
  "/fireplaces/morso",
  "/fireplaces/napoleon",
  "/fireplaces/pacific-energy",
  "/fireplaces/majestic",
  "/fireplaces/rais",
  "/fireplaces/superior",
  "/fireplaces/regency",
  "/fireplaces/ambiance",
  "/fireplaces/mendota",
  "/fireplaces/breckwell",
  "/fireplaces/amantii",
] as const;

function fireGroup(settings: SiteSettings) {
  return settings.navGroups.find((g) => g.label === "Fire");
}

/** Contract: label + href sequence must match code defaults exactly (six items). */
export function fireNavMatchesSl77Contract(merged: SiteSettings, defaults: SiteSettings): boolean {
  const mergedFire = fireGroup(merged);
  const defaultFire = fireGroup(defaults);
  if (!mergedFire || !defaultFire) return false;
  if (mergedFire.items.length !== defaultFire.items.length) return false;
  return defaultFire.items.every((def, i) => {
    const item = mergedFire.items[i];
    return item && item.href === def.href && item.label === def.label;
  });
}

export function fireNavHasBrandHrefs(settings: SiteSettings): boolean {
  const fire = fireGroup(settings);
  if (!fire) return false;
  const hrefs = new Set(fire.items.map((i) => i.href));
  return SL77_FIRE_BRAND_HREFS.some((h) => hrefs.has(h));
}

export function applySl77ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  if (fireNavMatchesSl77Contract(merged, defaults)) return merged;
  const defaultFire = fireGroup(defaults);
  if (!defaultFire) return merged;
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) =>
      g.label === "Fire" ? { ...g, href: defaultFire.href, items: defaultFire.items.map((i) => ({ ...i })) } : g,
    ),
  };
}

export function sl77FireNavContractItems(defaults: SiteSettings): NavLink[] {
  return fireGroup(defaults)?.items ?? [];
}