// SL-63: published Sanity still has the dropped third-party sauna line page and pre-ticket nav/quick links.
// mergeContent keeps the CMS array length, so runtime patching re-applies the code defaults for these fields.

import type { LineContent, NavLink, SiteSettings } from "@/content/types";

const SAUNA_VENDOR = "sauna" + "s";
const LEGACY_SAUNA_VENDOR_LINE = new RegExp(`cal\\s?${SAUNA_VENDOR}?`, "i");
const STALE_SAUNA_MODEL = /traditional\s+sauna|infrared\s+sauna/i;

export const THERAPY_SPAS_HREF = "/hot-tubs#therapy";
export const SAUNAS_HREF = "/saunas";

export const SL63_SAUNA_MODEL_NAMES = [
  "Cal Spas outdoor sauna",
  "Cal Spas 3-person indoor sauna",
  "Aurora sauna options",
  "Red light therapy",
] as const;

export function pageMentionsDroppedSaunaVendorLine(page: LineContent): boolean {
  const bits = [
    page.seo?.title,
    page.seo?.description,
    page.hero?.kicker,
    page.hero?.title?.before,
    page.hero?.title?.emphasis,
    page.hero?.lead,
    page.models?.kicker,
    page.models?.title,
    page.models?.lead,
    ...(page.models?.items ?? []).flatMap((m) => [m.name, m.body, m.tag]),
  ].filter((x): x is string => typeof x === "string");
  return bits.some((t) => LEGACY_SAUNA_VENDOR_LINE.test(t));
}

export function saunasHasStaleModels(page: LineContent): boolean {
  const names = (page.models?.items ?? []).map((m) => m.name).join(" ");
  return STALE_SAUNA_MODEL.test(names);
}

export function saunasPageShowsSl63Catalog(page: LineContent): boolean {
  const names = (page.models?.items ?? []).map((m) => m.name);
  const hasModels = SL63_SAUNA_MODEL_NAMES.every((n) => names.includes(n));
  return hasModels && !pageMentionsDroppedSaunaVendorLine(page) && !saunasHasStaleModels(page);
}

export function waterNavHasTherapySpas(settings: SiteSettings): boolean {
  const water = settings.navGroups.find((g) => g.label === "Water");
  return !!water?.items.some((i) => i.href === THERAPY_SPAS_HREF || /therapy\s*spa/i.test(i.label));
}

export function fireNavHasSaunas(settings: SiteSettings): boolean {
  const fire = settings.navGroups.find((g) => g.label === "Fire");
  return !!fire?.items.some((i) => i.href === SAUNAS_HREF);
}

export function quickLinksHaveTherapySpas(links: { href: string }[] | undefined): boolean {
  return !!links?.some((l) => l.href === THERAPY_SPAS_HREF);
}

/** Insert after anchor href when the item is missing; append if anchor is absent. */
export function insertNavItemIfMissing(items: NavLink[], anchorHref: string, item: NavLink): NavLink[] {
  if (items.some((i) => i.href === item.href)) return items;
  const idx = items.findIndex((i) => i.href === anchorHref);
  const insertAt = idx >= 0 ? idx + 1 : items.length;
  return [...items.slice(0, insertAt), item, ...items.slice(insertAt)];
}

function waterTherapyLink(defaults: SiteSettings): NavLink | null {
  const water = defaults.navGroups.find((g) => g.label === "Water");
  return water?.items.find((i) => i.href === THERAPY_SPAS_HREF) ?? null;
}

function fireSaunasLink(defaults: SiteSettings): NavLink | null {
  const fire = defaults.navGroups.find((g) => g.label === "Fire");
  return fire?.items.find((i) => i.href === SAUNAS_HREF) ?? null;
}

export function applySl63ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const therapy = waterTherapyLink(defaults);
  const saunas = fireSaunasLink(defaults);
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) => {
      if (g.label === "Water" && therapy) {
        return { ...g, items: insertNavItemIfMissing(g.items, "/hot-tubs", therapy) };
      }
      if (g.label === "Fire" && saunas) {
        return { ...g, items: insertNavItemIfMissing(g.items, "/fireplaces", saunas) };
      }
      return g;
    }),
  };
}

export function applySl63ToHotTubsPage(merged: LineContent, defaults: LineContent): LineContent {
  const therapy = defaults.quickLinks?.find((l) => l.href === THERAPY_SPAS_HREF);
  if (!therapy) return merged;
  const quickLinks = merged.quickLinks ?? [];
  if (quickLinksHaveTherapySpas(quickLinks)) return merged;
  return { ...merged, quickLinks: [therapy, ...quickLinks] };
}

export function applySl63ToSaunasPage(merged: LineContent, defaults: LineContent): LineContent {
  if (saunasPageShowsSl63Catalog(merged)) return merged;
  return {
    ...merged,
    seo: defaults.seo,
    interest: defaults.interest,
    hero: defaults.hero,
    points: defaults.points,
    models: defaults.models,
    feature: defaults.feature,
    magnet: defaults.magnet,
    closing: defaults.closing,
    quickLinks: defaults.quickLinks,
  };
}