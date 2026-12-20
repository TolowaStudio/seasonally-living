export const state: { settings: Record<string, unknown> } = { settings: {} };
export async function getSettings() { return state.settings; }
export async function getReviewPage() { return (await import("../../../src/content/review.ts")).REVIEW_PAGE; }
