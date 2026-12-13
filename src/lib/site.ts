import { SETTINGS } from "@/content/settings";
import { CANONICAL_ORIGIN } from "./hosts";
import type { NavGroup, NavLink, SiteSettings } from "@/content/types";

export type { NavGroup, NavLink };

/** Static defaults (used by client components and as the Sanity fallback). Live values come from getSettings(). */
export const site = SETTINGS;

export const addressOf = (s: Pick<SiteSettings, "address">) =>
  `${s.address.line1}, ${s.address.city}, ${s.address.state} ${s.address.zip}`;
export const mapsUrlOf = (s: Pick<SiteSettings, "address" | "legalName">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.legalName} ${addressOf(s)}`)}`;
export const mapsEmbedUrlOf = (s: Pick<SiteSettings, "address" | "legalName">) =>
  `https://www.google.com/maps?q=${encodeURIComponent(`${s.legalName} ${addressOf(s)}`)}&output=embed`;
export const directionsUrlOf = (s: Pick<SiteSettings, "address" | "legalName">) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${s.legalName} ${addressOf(s)}`)}`;

export const addressBlock = addressOf(SETTINGS);
export const mapsUrl = mapsUrlOf(SETTINGS);

/** Absolute origin for canonicals, sitemap, OG and email links. Defaults to www (TS-4975), so a missing build arg can't flip it to the bare domain. */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return explicit ? explicit.replace(/\/$/, "") : CANONICAL_ORIGIN;
}

/** Every page reachable from the nav plus the note page. */
export function allPagesOf(s: Pick<SiteSettings, "navGroups" | "navLinks">): NavLink[] {
  return [...s.navGroups.flatMap((g) => g.items), ...s.navLinks, { href: "/note", label: "The monthly note" }];
}
