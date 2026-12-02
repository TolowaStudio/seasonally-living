// Hero art (TS-5055) ships with the site under public/hero/, pre-sized by scripts/hero-sizes.mjs, so it doesn't
// depend on Cloudinary credentials. Kept free of "use client" so the server (PageHero) and the client loader
// share it.

/** Widths written for each frame. Phone frames stop at 1290 (their source width). */
export const HERO_WIDTHS = [640, 960, 1290, 1600, 2560] as const;
export const PHONE_MAX = 1290;

export const isLocalHero = (src: string) => src.startsWith("/hero/");

/** "/hero/home" at 1200px -> "/hero/home-1290.webp": the smallest written width that covers the request. */
export function heroSrc(src: string, width: number): string {
  const max = src.endsWith("-phone") ? PHONE_MAX : HERO_WIDTHS[HERO_WIDTHS.length - 1];
  const w = HERO_WIDTHS.find((x) => x >= Math.min(width, max)) ?? max;
  return `${src}-${w}.webp`;
}
