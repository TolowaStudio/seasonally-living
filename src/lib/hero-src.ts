// Cinematic hero art (TS-5055, SL-59) is Cloudinary public IDs in the tolowa-studio cloud
// (seasonally-living/hero/<slug>). Living hero loops (SL-134) still ship under public/hero/video/.
// Kept free of "use client" so Server Components (PageHero) can import pickHero.

/** Which photograph a hero shows: coded art (src/content/heroes.ts) wins over the page's own (Sanity) image. */
export function pickHero(
  art: { image: string; phone?: string; alt: string; position?: string } | undefined,
  image: string | undefined,
  alt: string | undefined,
  position: string,
) {
  return {
    wide: art?.image ?? image,
    phone: art?.phone,
    label: art?.alt ?? alt ?? "",
    objectPosition: art?.position ?? (art ? "center" : position),
  };
}