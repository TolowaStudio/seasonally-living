export const state: { settings: Record<string, unknown>; guides: unknown[]; brands: unknown[]; spas: unknown[] } = { settings: {}, guides: [], brands: [], spas: [] };
export async function getSettings() { return state.settings; }
export async function getReviewPage() { return (await import("../../../src/content/review.ts")).REVIEW_PAGE; }
export async function getGuides() { return state.guides; }
export async function getGuide(slug: string) { return (state.guides as { slug: string }[]).find((g) => g.slug === slug) ?? null; }
export async function getBrands() { return state.brands; }
export async function getPreOwnedSpas() { return state.spas; }
// Page content straight from the code defaults (what the site renders with Sanity down).
export async function getPage(id: string) { return (await import("../../../src/content/pages.ts")).ALL_PAGES.find((p) => p.pageId === id); }
export async function getVentingPage() { return (await import("../../../src/content/venting-page.ts")).VENTING; }
export async function getAreas() { return (await import("../../../src/content/areas.ts")).AREAS; }
export async function getArea(slug: string) { return (await getAreas()).find((a) => a.slug === slug); }
export async function getLanding(slug: string) { return (await import("../../../src/content/landing.ts")).LANDING_PAGES.find((p) => p.slug === slug) ?? null; }
export async function getRecentlySold() { return []; }
