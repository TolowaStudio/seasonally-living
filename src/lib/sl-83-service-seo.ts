// SL-83 (SEO/AEO F4): /service is the service-and-repair page. Its title and description used to read as a venting page
// ("Stove & Fireplace Venting"), which now belongs to /venting. Studio may still hold that old SEO block, so the code
// default wins whenever the overlay carries the retired title.
import type { ServiceContent } from "../content/types.ts";

export const SL83_RETIRED_SERVICE_TITLES = ["stove & fireplace venting", "stove and fireplace venting"];

const normalise = (t: string) => t.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "").toLowerCase();

/** A blank or retired title takes the whole code-default SEO block (a Studio description written for the venting title goes too). */
export function applySl83ToServicePage(merged: ServiceContent, defaults: ServiceContent): ServiceContent {
  const title = normalise(merged.seo?.title ?? "");
  if (title && !SL83_RETIRED_SERVICE_TITLES.includes(title)) return merged;
  return { ...merged, seo: { ...defaults.seo } };
}
