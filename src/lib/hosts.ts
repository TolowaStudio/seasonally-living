// The live hosts (TS-4975). Jake chose www as the canonical host on 2026-11-26; the bare domain redirects to it.
// No imports, so src/proxy.ts and the plain-node check scripts can both use it.
export const CANONICAL_HOST = "www.seasonallyliving.com";
export const APEX_HOST = "seasonallyliving.com";
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

export type HostDecision = { redirect: string } | { notFound: true } | { noindex: boolean };

/**
 * What the proxy does with one request (TS-4975, TS-5000):
 *  - the bare domain 301s to the same path and query on www (one hop, nothing else redirects);
 *  - /comps is a 404 on www (it still works on run.app and locally for design review);
 *  - every host except www is noindex, so the run.app preview never competes with the live site.
 */
export function hostDecision(rawHost: string, pathname: string, search = ""): HostDecision {
  const host = rawHost.split(":")[0].toLowerCase();
  if (host === APEX_HOST) return { redirect: `${CANONICAL_ORIGIN}${pathname}${search}` };
  if (host === CANONICAL_HOST && /^\/comps(\/|$)/.test(pathname)) return { notFound: true };
  return { noindex: host !== CANONICAL_HOST };
}
