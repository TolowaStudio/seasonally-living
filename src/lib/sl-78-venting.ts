import type { LineContent, VentingPageContent } from "../content/types.ts";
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