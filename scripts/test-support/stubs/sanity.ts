export const state: { settings: Record<string, unknown>; guides: unknown[]; brands: unknown[]; spas: unknown[] } = { settings: {}, guides: [], brands: [], spas: [] };
export async function getSettings() { return state.settings; }
export async function getReviewPage() { return (await import("../../../src/content/review.ts")).REVIEW_PAGE; }
export async function getGuides() { return state.guides; }
export async function getGuide(slug: string) { return (state.guides as { slug: string }[]).find((g) => g.slug === slug) ?? null; }
export async function getBrands() { return state.brands; }
export async function getPreOwnedSpas() { return state.spas; }
