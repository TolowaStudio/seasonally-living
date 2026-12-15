// SL-82 / TS-4980: non-secret analytics constants for www.seasonallyliving.com.
// The PostHog project key and the Search Console verification token are NOT stored here: they are injected
// at build time (NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION) from Cloud Build substitutions
// (see cloudbuild.yaml), so rotating either is a trigger change, not a code change.
//
// PostHog: a dedicated seasonally-living-web project is preferred, but the org is at its project limit
// (Dec 2025). Events go to the shared tolowastudio-web project with site/venture super properties until a
// separate project exists.

export const BAKED_POSTHOG_HOST = "https://us.i.posthog.com";

/** TOL-1738: hostname site slug and venture for PostHog dashboards. */
export const ANALYTICS_SITE = "www.seasonallyliving.com";
export const ANALYTICS_VENTURE = "seasonally-living";
