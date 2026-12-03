// Sections that stay dark at launch (TS-5000): /journal and /guides, with all their pages. One switch turns them on:
// Site settings > "Journal and guides are live" in the Studio (no deploy). While dark they still render (signed
// guide links from the note signup keep working), but they are out of the nav, out of the sitemap, and noindex.
// No imports, so plain-node checks can load it.

export const DARK_PREFIXES = ["/journal", "/guides"] as const;

export const isDarkPath = (href: string) => DARK_PREFIXES.some((p) => href === p || href.startsWith(`${p}/`) || href.startsWith(`${p}?`));

export const sectionsLive = (s: { contentSectionsLive?: boolean }) => s.contentSectionsLive === true;

/** Settings with dark sections removed from the nav, unless the switch is on. */
export function withDarkSectionsHidden<T extends { contentSectionsLive?: boolean; navGroups: { items: { href: string }[] }[]; navLinks: { href: string }[] }>(s: T): T {
  if (sectionsLive(s)) return s;
  return {
    ...s,
    navGroups: s.navGroups.map((g) => ({ ...g, items: g.items.filter((i) => !isDarkPath(i.href)) })),
    navLinks: s.navLinks.filter((l) => !isDarkPath(l.href)),
  };
}
