// Copy rules for claims we can't back up (TS-4996). Shared by scripts/check-claims.ts (repo) and
// scripts/sanity-fix-claims.ts (live Sanity content), so the code defaults and the CMS follow one list.
// No imports: plain node loads it.

/** Phrases that must not appear anywhere in shipped copy. */
export const BANNED: { re: RegExp; why: string }[] = [
  { re: /\b1979\b/, why: "founding year is 1978 (FOUNDED in src/content/settings.ts; assumption from Jake, 2026-12-02)" },
  { re: /largest (venting|selection)/i, why: "\"one of the region's largest venting counters\" is unverified" },
  { re: /install slots are limited/i, why: "\"spring install slots are limited\" is unverified scarcity" },
  { re: /design queue/i, why: "\"holds your place in the design queue\" implies scarcity we can't show" },
  { re: /every price is posted/i, why: "pre-owned policy is Call us on the site (SL-105)" },
  { re: /(its |the )?price posted/i, why: "pre-owned policy is Call us on the site (SL-105)" },
  { re: /has its price posted/i, why: "pre-owned policy is Call us on the site (SL-105)" },
];

/** Rewrites applied to live Sanity strings, in order. Each turns a banned phrase into the code-default wording. */
export const REWRITES: { re: RegExp; to: string }[] = [
  { re: /\b1979\b/g, to: "1978" },
  { re: /,? and keep one of the region's largest venting parts counters\./g, to: ", and keep a venting parts counter stocked with the common pipe, caps and fittings." },
  { re: /One of the largest selections of venting and parts in the region, plus/g, to: "Venting pipe, caps, fittings and parts on the shelf, plus" },
  { re: /One of the largest venting selections in the region, so jobs don't wait on parts\./g, to: "Common venting pipe and fittings on the shelf at the counter, so most jobs don't wait on an order." },
  { re: /The region's /g, to: "The valley's " },
  { re: /Every price is posted here, and the arrival alert is the best way to see new tubs first\./g, to: "Call us for what's on the floor now, and the arrival alert is the best way to hear about the next one." },
  { re: /Browse what's here now, with every price posted\./g, to: "Browse what's here now and call us for pricing." },
  // Whole sentences that only carry the unverified claim are dropped.
  { re: /\s*[^.!?]*install slots are limited[^.!?]*[.!?]/gi, to: "" },
  { re: /\s*[^.!?]*design queue[^.!?]*[.!?]/gi, to: "" },
  { re: /;? ?call to purchase\./gi, to: "." },
];

export function rewrite(s: string): string {
  let out = s;
  for (const r of REWRITES) out = out.replace(r.re, r.to);
  return out.replace(/^\s+/, "");
}

export function violations(text: string): string[] {
  return BANNED.filter((b) => b.re.test(text)).map((b) => b.why);
}