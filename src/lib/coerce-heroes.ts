import { RETIRED_PAGE_HERO_IMAGES } from "@/content/retired-heroes";

type WithHero = { hero?: { image?: string; alt?: string; position?: string; lead?: string; kicker?: string; title?: unknown; cta?: string } };

/** If Sanity still has a retired hero image, use the code default hero fields for that page. */
export function applyRetiredPageHero<T extends WithHero>(pageId: string, merged: T, fallback: T): T {
  const retired = RETIRED_PAGE_HERO_IMAGES[pageId];
  const img = merged.hero?.image;
  if (!retired?.has(img ?? "") || !fallback.hero) return merged;
  return { ...merged, hero: { ...merged.hero, ...fallback.hero } };
}