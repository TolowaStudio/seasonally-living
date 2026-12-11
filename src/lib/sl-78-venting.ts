import type { LineContent, SiteSettings, VentingPageContent } from "../content/types.ts";
import { VENTING } from "../content/venting-page.ts";
import { VENTING_PARTS } from "../content/venting-parts.ts";
import { mergeContent } from "./merge.ts";

export const SL78_VENTING_PATH = "/venting";
export const SL78_HEARTH_VENTING_HREF = "/venting";

/** Hearth supplies must point at the dedicated venting page, not repeat the teaching arc. */
export function applySl78ToHearthSupplies(merged: LineContent): LineContent {
  const items = merged.points.items.map((item) => {
    if (item.title === "Venting & parts" || item.title.toLowerCase().includes("venting")) {
      return {
        title: "Venting & parts",
        body: `Class A systems, connector pipe, and how a chimney stacks — see our venting guide at ${SL78_VENTING_PATH}. DuraVent, Selkirk, AmeriVent and Excel on the shelf; HeatFab by special order.`,
      };
    }
    return item;
  });
  return mergeContent(merged, { points: { ...merged.points, items } });
}

export function ventingPageAfterSanityMerge(overlay: Partial<VentingPageContent> | null | undefined): VentingPageContent {
  return mergeContent(VENTING, overlay ?? {}) as VentingPageContent;
}

export function ventingPartsCount(): number {
  return VENTING_PARTS.length;
}

/** SL-77 landed with Venting & Chimney → /hearth-supplies; SL-78 repoints to /venting. */
export function applySl78ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const defaultVenting = defaults.navGroups
    .find((g) => g.label === "Fire")
    ?.items.find((i) => i.label === "Venting & Chimney");
  if (!defaultVenting || defaultVenting.href !== SL78_VENTING_PATH) return merged;

  return {
    ...merged,
    navGroups: merged.navGroups.map((g) => {
      if (g.label !== "Fire") return g;
      return {
        ...g,
        items: g.items.map((i) =>
          i.label === "Venting & Chimney" ? { ...i, href: defaultVenting.href, note: defaultVenting.note } : i,
        ),
      };
    }),
  };
}