// Generic pre-owned floor art (SL-105): flat tub illustration + real wordmark composite via Cloudinary.
import { CLOUDINARY_BASE } from "./cloudinary.ts";

export const GENERIC_PRE_OWNED_TUB_ID = "seasonally-living/pre-owned/generic-tub";
export const SEASONALLY_LOGO_ID = "seasonally-living/brand/logo/seasonally-living-script-blue";

/** Cloudinary overlay chain: logo in the upper cream band of the generic illustration. */
export const GENERIC_TUB_LOGO_OVERLAY =
  "l_seasonally-living:brand:logo:seasonally-living-script-blue,g_north,y_40,w_340,c_limit/fl_layer_apply";

export const PRE_OWNED_PRICE_LABEL = "Call us";

const norm = (id: string) => id.replace(/^\//, "");

/** True when this public ID should render with the wordmark composited (never AI-generated text). */
export function isGenericPreOwnedTub(publicId: string): boolean {
  return norm(publicId) === GENERIC_PRE_OWNED_TUB_ID;
}

/** Delivery URL for a pre-owned listing image at a given width (server metadata, mail, loader). */
export function preOwnedImageUrl(publicId: string, width: number, quality: "auto" | number = "auto"): string {
  const q = quality === "auto" ? "q_auto" : `q_${quality}`;
  const id = norm(publicId);
  const chain = `${CLOUDINARY_BASE}/f_auto,${q},c_limit,w_${width}`;
  if (isGenericPreOwnedTub(id)) return `${chain}/${GENERIC_TUB_LOGO_OVERLAY}/${GENERIC_PRE_OWNED_TUB_ID}`;
  return `${chain}/${id}`;
}