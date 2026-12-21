// SL-110: truthful sitemap lastmod. A URL gets a lastModified only when a real content date exists for it;
// otherwise the field is left out. Never a build-time or request-time "now".

/** Valid ISO date/time string -> itself; anything else -> undefined. */
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;
export function validDate(d: string | undefined | null): string | undefined {
  if (!d || !ISO.test(d)) return undefined;
  if (Number.isNaN(Date.parse(d))) return undefined;
  // Validate the calendar day on its own (Date.parse rolls Feb 30 over to Mar 2, and an offset must not hide it).
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  const cal = new Date(Date.UTC(y, m - 1, day));
  return cal.getUTCFullYear() === y && cal.getUTCMonth() === m - 1 && cal.getUTCDate() === day ? d : undefined;
}

/** The later of the given dates (ignoring blanks and invalid ones). */
export function latestDate(...dates: (string | undefined | null)[]): string | undefined {
  let best: string | undefined;
  for (const d of dates) {
    const v = validDate(d);
    if (v && (!best || Date.parse(v) > Date.parse(best))) best = v;
  }
  return best;
}

/**
 * Last real content change of pages whose copy lives in code (date of the last commit that changed the page's
 * copy) and that Studio cannot override. /venting is deliberately absent: Studio content merges into it, so its true
 * modified date is unknowable here and it gets no lastmod. Update the date in the same PR that changes the copy.
 */
export const PAGE_LASTMOD: Record<string, string> = {
  "/pre-owned/sell": "2026-12-03",
  "/privacy": "2026-11-15",
  "/areas": "2026-12-10",
};

/**
 * Guide dates after a Studio merge: a code default keeps its own publish date, and the modified date is the later
 * of the code date and the Studio document's _updatedAt. A Studio-only guide uses its own dates.
 */
export function mergeGuideDates(base: { publishedAt?: string; updatedAt?: string } | undefined, studio: { publishedAt?: string; updatedAt?: string }) {
  return base
    ? { publishedAt: base.publishedAt ?? validDate(studio.publishedAt), updatedAt: latestDate(base.updatedAt, studio.updatedAt) }
    : { publishedAt: validDate(studio.publishedAt), updatedAt: validDate(studio.updatedAt) };
}

/**
 * The /guides index lists every guide's title and summary, so it changed when the newest of them changed.
 * Undated guides contribute nothing; with no dates at all the index gets no lastmod.
 */
export function guidesIndexLastmod(items: { updatedAt?: string; publishedAt?: string }[]): string | undefined {
  return latestDate(...items.flatMap((g) => [g.updatedAt, g.publishedAt]));
}
