import type { MetadataRoute } from "next";
import { AREAS } from "@/content/areas";
import { HEAT_GUIDES, HEAT_GUIDES_PATH } from "@/content/heat-guides";
import { allPagesOf, getSiteUrl } from "@/lib/site";
import { getBrands, getGuides, getPreOwnedSpas, getSettings } from "@/lib/sanity";
import { ANSWER_GUIDES } from "@/content/answer-guides";
import { answerGuideHref, publishedAnswerGuides, todayPacific } from "@/lib/answer-guide";
import { getPosts } from "@/lib/journal";
import { WELLNESS_ARTICLES } from "@/content/wellness-articles";
import { isDarkPath, sectionsLive } from "@/lib/sections";
import { CLOUDY_WATER_PATH, CLOUDY_WATER_PUBLISHED } from "@/content/cloudy-water";
import { PAGE_LASTMOD, guidesIndexLastmod, latestDate, validDate } from "@/lib/lastmod";

export const revalidate = 3600;

// Everything public and indexable: the home page, every nav page, every hearth brand, each pre-owned spa on
// the floor and the service-area pages. /review, /review/card and /api are deliberately absent (noindex).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const [settings, brands, spas, guides, posts] = await Promise.all([getSettings(), getBrands(), getPreOwnedSpas(), getGuides(), getPosts()]);
  // Pre-owned: the sell/trade-in page plus every spa on the floor (sold and in-shop spas are never listed). Guides: the index and each landing page (never /read).
  // /journal and /guides are listed only when the sections are live (TS-5000).
  const paths = [
    ...new Set([
      "",
      ...allPagesOf(settings).map((p) => p.href),
      ...brands.map((b) => `/fireplaces/${b.slug}`),
      "/pre-owned/sell",
      "/pre-owned/inspection-checklist",
      ...spas.map((s) => `/pre-owned/${s.slug}`),
      "/guides",
      ...guides.map((g) => `/guides/${g.slug}`),
      ...publishedAnswerGuides(ANSWER_GUIDES, todayPacific()).map((g) => answerGuideHref(g.slug)),
      "/areas",
      ...AREAS.map((a) => `/areas/${a.slug}`),
      "/venting",
      "/spa-care/cloudy-water",
      HEAT_GUIDES_PATH,
      ...HEAT_GUIDES.map((g) => `${HEAT_GUIDES_PATH}/${g.slug}`),
      "/journal",
      "/privacy",
      // SL-117: wellness articles are listed only after the owner approves the copy.
      ...WELLNESS_ARTICLES.filter((a) => a.ownerApproved).map((a) => a.path),
    ]),
  ];
  // TS-5000: journal and guides stay out until the "live" switch is on in Site settings.
  const live = sectionsLive(settings);
  // SL-110: lastModified only where a real content date exists (guide dates, code-page dates). Never build time.
  const answers = publishedAnswerGuides(ANSWER_GUIDES, todayPacific());
  const guideDates = new Map<string, string | undefined>([
    ...guides.map((g): [string, string | undefined] => [`/guides/${g.slug}`, validDate(g.updatedAt ?? g.publishedAt)]),
    ...answers.map((a): [string, string | undefined] => [answerGuideHref(a.slug), validDate(a.updatedAt ?? a.publishedAt)]),
    [CLOUDY_WATER_PATH, CLOUDY_WATER_PUBLISHED],
    ["/guides", guidesIndexLastmod([...guides, ...answers])],
  ]);
  const lastmodOf = (p: string) => guideDates.get(p) ?? PAGE_LASTMOD[p];
  const pages: MetadataRoute.Sitemap = paths.filter((p) => live || !isDarkPath(p)).map((p) => ({
    url: `${base}${p}`,
    ...(lastmodOf(p) ? { lastModified: lastmodOf(p) } : {}),
    changeFrequency: p.startsWith("/pre-owned/") ? "weekly" : "monthly",
    priority: p === "" ? 1 : p === "/hot-tubs" || p === "/fireplaces" ? 0.9 : p.startsWith("/areas") ? 0.6 : 0.7,
  }));
  const journal: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${base}/journal/${post.slug}`,
    ...(latestDate(post.updatedAt, post.publishAt) ? { lastModified: latestDate(post.updatedAt, post.publishAt) } : {}),
    changeFrequency: "yearly",
    priority: 0.6,
  }));
  return live ? [...pages, ...journal] : pages;
}
