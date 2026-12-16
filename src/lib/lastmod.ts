// SL-110: truthful sitemap lastmod. A URL gets a lastModified only when a real content date exists for it;
// otherwise the field is left out. Never a build-time or request-time "now".

/** Valid ISO date/time string -> itself; anything else -> undefined. */
export function validDate(d: string | undefined | null): string | undefined {
  if (!d) return undefined;
  const t = Date.parse(d);
  return Number.isNaN(t) ? undefined : d;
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
 * copy). Update the date in the same PR that changes the copy. Pages not listed here get no lastmod.
 */
export const PAGE_LASTMOD: Record<string, string> = {
  "/venting": "2026-12-12",
  "/pre-owned/sell": "2026-12-03",
  "/privacy": "2026-11-15",
  "/areas": "2026-12-10",
  "/guides": "2026-11-13",
};
