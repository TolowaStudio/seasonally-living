// SL-77: Fire dropdown is fuel-type menu only — stale Sanity still lists per-brand links.

import type { NavLink, SiteSettings } from "@/content/types";

const BRAND_PATH = /^\/fireplaces\/[a-z0-9-]+$/;

export const SL77_FIRE_NAV_HREFS = [
  "/fireplaces",
  "/fireplaces?fuel=gas",
  "/fireplaces?fuel=electric",
  "/fireplaces?fuel=wood",
  "/fireplaces?fuel=pellet",
  "/hearth-supplies",
] as const;

function fireGroup(settings: SiteSettings) {
  return settings.navGroups.find((g) => g.label === "Fire");
}

export function fireNavHasBrandLinks(settings: SiteSettings): boolean {
  const fire = fireGroup(settings);
  if (!fire) return false;
  return fire.items.some(
    (i) => BRAND_PATH.test(i.href) && i.href !== "/fireplaces/gas" && i.href !== "/fireplaces/electric",
  );
}

export function fireNavMatchesSl77(settings: SiteSettings): boolean {
  const fire = fireGroup(settings);
  if (!fire) return false;
  if (fire.items.length !== SL77_FIRE_NAV_HREFS.length) return false;
  if (fireNavHasBrandLinks(settings)) return false;
  return SL77_FIRE_NAV_HREFS.every((href, i) => fire.items[i]?.href === href);
}

export function defaultFireNavItems(defaults: SiteSettings): NavLink[] | null {
  return fireGroup(defaults)?.items ?? null;
}

export function applySl77ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  if (fireNavMatchesSl77(merged)) return merged;
  const items = defaultFireNavItems(defaults);
  if (!items) return merged;
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) => (g.label === "Fire" ? { ...g, items } : g)),
  };
}