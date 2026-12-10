// SL-76: Wellness top-level nav, Cal Spas Solara sauna line on /saunas, home explore card — overlay when Sanity is stale.

import type { HomeContent, LineContent, NavGroup, SiteSettings } from "@/content/types";
import { SAUNAS_HREF, THERAPY_SPAS_HREF, insertNavItemIfMissing } from "./sl-63-therapy-saunas.ts";

export const SL76_HERO_IMAGE_SUFFIX = "calspas/sauna-solara-outdoor-hero";

export const SL76_SAUNA_MODEL_NAMES = [
  "Solara-Outdoor",
  "Solara-3",
  "Cal Aura Red Light DuoTherapy",
] as const;

const AURORA = /\baurora\b/i;

export function pageMentionsAurora(page: LineContent): boolean {
  const bits = [
    page.seo?.title,
    page.seo?.description,
    page.hero?.kicker,
    page.hero?.lead,
    page.points?.title,
    page.points?.lead,
    page.points?.kicker,
    page.models?.kicker,
    page.models?.title,
    page.models?.lead,
    page.feature?.body,
    page.closing?.body,
    ...(page.points?.items ?? []).flatMap((p) => [p.title, p.body]),
    ...(page.models?.items ?? []).flatMap((m) => [m.name, m.body, m.tag]),
  ].filter((x): x is string => typeof x === "string");
  return bits.some((t) => AURORA.test(t));
}

export function wellnessNavHasSaunas(settings: SiteSettings): boolean {
  const wellness = settings.navGroups.find((g) => g.label === "Wellness");
  return !!wellness?.items.some((i) => i.href === SAUNAS_HREF);
}

export function fireNavLacksSaunas(settings: SiteSettings): boolean {
  const fire = settings.navGroups.find((g) => g.label === "Fire");
  return !fire?.items.some((i) => i.href === SAUNAS_HREF);
}

export function navGroupsMatchSl76(merged: NavGroup[], defaults: NavGroup[]): boolean {
  if (merged.length !== defaults.length) return false;
  return defaults.every((def, i) => {
    const g = merged[i];
    if (!g || g.label !== def.label || g.href !== def.href) return false;
    if (g.label === "Wellness") return g.items.some((i) => i.href === SAUNAS_HREF);
    if (g.label === "Fire") return !g.items.some((i) => i.href === SAUNAS_HREF);
    return true;
  });
}

export function settingsShowSl76Nav(settings: SiteSettings, defaults: SiteSettings): boolean {
  return (
    wellnessNavHasSaunas(settings) &&
    fireNavLacksSaunas(settings) &&
    navGroupsMatchSl76(settings.navGroups, defaults.navGroups)
  );
}

export function saunasPageShowsSl76Catalog(page: LineContent): boolean {
  const names = (page.models?.items ?? []).map((m) => m.name);
  const hasModels = SL76_SAUNA_MODEL_NAMES.every((n) => names.includes(n));
  const heroOk =
    typeof page.hero?.image === "string" &&
    page.hero.image.includes(SL76_HERO_IMAGE_SUFFIX) &&
    page.hero.kicker.includes("Wellness");
  return hasModels && heroOk && !pageMentionsAurora(page);
}

function waterTherapyLink(defaults: SiteSettings) {
  const water = defaults.navGroups.find((g) => g.label === "Water");
  return water?.items.find((i) => i.href === THERAPY_SPAS_HREF) ?? null;
}

/** SL-63 therapy link only — saunas moved to Wellness in SL-76. */
export function applySl63ToSettingsWaterOnly(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const therapy = waterTherapyLink(defaults);
  if (!therapy) return merged;
  return {
    ...merged,
    navGroups: merged.navGroups.map((g) =>
      g.label === "Water" ? { ...g, items: insertNavItemIfMissing(g.items, "/hot-tubs", therapy) } : g,
    ),
  };
}

export function applySl76ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const withTherapy = applySl63ToSettingsWaterOnly(merged, defaults);
  if (settingsShowSl76Nav(withTherapy, defaults)) return withTherapy;
  const fireItems = withTherapy.navGroups
    .find((g) => g.label === "Fire")
    ?.items.filter((i) => i.href !== SAUNAS_HREF);
  const navGroups = defaults.navGroups.map((def) => {
    if (def.label === "Fire" && fireItems) {
      return { ...def, items: fireItems };
    }
    return def;
  });
  return { ...withTherapy, navGroups };
}

export function applySl76ToSaunasPage(merged: LineContent, defaults: LineContent): LineContent {
  if (saunasPageShowsSl76Catalog(merged)) return merged;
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

export function homeSaunasExploreShowsSl76(home: HomeContent, defaults: HomeContent): boolean {
  const item = home.lines.items.find((i) => i.href === SAUNAS_HREF);
  const def = defaults.lines.items.find((i) => i.href === SAUNAS_HREF);
  if (!item || !def) return false;
  return (
    item.kicker === def.kicker &&
    item.image === def.image &&
    item.image.includes(SL76_HERO_IMAGE_SUFFIX) &&
    !AURORA.test(item.body)
  );
}

export function applySl76ToHome(merged: HomeContent, defaults: HomeContent): HomeContent {
  if (homeSaunasExploreShowsSl76(merged, defaults)) return merged;
  const defSaunas = defaults.lines.items.find((i) => i.href === SAUNAS_HREF);
  if (!defSaunas) return merged;
  const items = merged.lines.items.map((i) => (i.href === SAUNAS_HREF ? defSaunas : i));
  return { ...merged, lines: { ...merged.lines, items } };
}