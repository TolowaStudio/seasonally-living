// SL-117: owner-review gate for the Pillar 4 wellness articles. Pure, so scripts/check-sl-117-wellness-articles.ts can test it.
// A draft article 404s in production, stays out of the sitemap and is noindex. It renders only in dev or with
// WELLNESS_PREVIEW=1 (a staging/review deploy). Publishing = the owner approves the copy, then `ownerApproved` flips to true
// in src/content/wellness-articles.ts in a reviewed PR.
export type ReviewState = { ownerApproved: boolean };

export function isArticleVisible(a: ReviewState, env: { NODE_ENV?: string; WELLNESS_PREVIEW?: string }): boolean {
  return a.ownerApproved || env.NODE_ENV !== "production" || env.WELLNESS_PREVIEW === "1";
}

export const isArticleIndexable = (a: ReviewState) => a.ownerApproved;
