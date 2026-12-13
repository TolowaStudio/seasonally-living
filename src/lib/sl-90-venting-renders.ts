import { CLOUDINARY_BASE } from "@/lib/cloudinary";

/** Cloudinary public IDs (cloud: tolowa-studio). */
export const VENTING_PHOTOREAL_INSTALLED_ID = "seasonally-living/venting/photoreal-installed";
export const VENTING_EXPLODED_FLYOUTS_ID = "seasonally-living/venting/exploded-flyouts";

export const VENTING_PHOTOREAL_INSTALLED_ALT =
  "Chimney cap, DuraTech chimney pipe, storm collar, and roof flashing of a Class A chimney system above a roofline.";

export const VENTING_EXPLODED_FLYOUTS_ALT =
  "Labeled exploded diagram of all twelve DuraTech Class A chimney parts, with every part labeled by its official name.";

/** Responsive delivery URL — never point at multi-MB originals. */
export function ventingRenderUrl(publicId: string, width: number): string {
  return `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
}