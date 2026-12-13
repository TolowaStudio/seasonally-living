// Cloudinary ids retired from hero use (SL-64). When Sanity still has these, code defaults win.
export const RETIRED_BRAND_HERO_IMAGES = new Set([
  "seasonally-living/brands/stuv/s-21-sf-2",
]);

/** Sanity alt text superseded in code (same Cloudinary id, new description). */
export const RETIRED_BRAND_HERO_ALTS: Partial<Record<string, string>> = {
  napoleon: "A Napoleon linear gas fireplace with a wide, low flame",
};

/** Sanity page hero image ids that must not win over src/content/pages.ts defaults. */
export const RETIRED_PAGE_HERO_IMAGES: Record<string, ReadonlySet<string>> = {
  "/": new Set(["seasonally-living/brand/calspas/hot-tub-underglow-night"]),
  "/swim-spas": new Set(["seasonally-living/brand/calspas/swim-pro-garden"]),
  "/hearth-supplies": new Set(["seasonally-living/brand/stock/mantel-brick"]),
  "/service": new Set(["seasonally-living/brand/stock/stove-living"]),
};

export const RETIRED_LANDING_HERO_IMAGES: Record<string, ReadonlySet<string>> = {
  "stuv-wood-stoves": new Set(["seasonally-living/brands/stuv/s-21-sf-2"]),
  "swim-spas": new Set(["seasonally-living/brand/calspas/swim-pro-garden"]),
};