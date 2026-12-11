import type { LineContent, SiteSettings, VentingPageContent } from "../content/types.ts";
import { VENTING } from "../content/venting-page.ts";
import { VENTING_PARTS } from "../content/venting-parts.ts";
import { mergeContent } from "./merge.ts";

export const SL78_VENTING_PATH = "/venting";
export const SL78_HEARTH_VENTING_HREF = "/venting";

/** Pre-SL-78-review Sanity ventingPage shape shipped in PR #68. */
type LegacyVentingSanity = {
  tagline?: { before?: string; emphasis?: string; after?: string };
  safetyTagline?: string;
  hook?: { kicker?: string; title?: string; body?: string; lead?: string; bullets?: string[] };
  system?: { kicker?: string; title?: string; body?: string; lead?: string };
  connectorExplainer?: {
    kicker?: string;
    title?: string;
    body?: string;
    connectorNote?: string;
    classANote?: string;
  };
  failures?: { kicker?: string; title?: string; items?: { title: string; body: string }[] };
  wrongLooks?: VentingPageContent["wrongLooks"];
  connectorVsChimney?: VentingPageContent["connectorVsChimney"];
  faq?: { kicker?: string; title?: string; items?: { title: string; body: string }[] };
  brands?: VentingPageContent["brands"];
};

function ventingFaqFromLegacy(
  legacy: LegacyVentingSanity["faq"],
  current: VentingPageContent["faq"],
  defaults: VentingPageContent["faq"],
): VentingPageContent["faq"] {
  if (current.length >= 2 && current.every((f) => f.question && f.answer)) return current;
  if (!legacy?.items?.length) return defaults;
  return legacy.items.map((item) => ({ question: item.title, answer: item.body }));
}

export function ventingBrandsComplete(brands: VentingPageContent["brands"]): boolean {
  return brands.items.length >= 5 && brands.items[0]?.name === "DuraVent";
}

/** Map legacy Studio fields and enforce code defaults for partial overlays. */
export function applySl78ToVentingPage(
  merged: VentingPageContent,
  defaults: VentingPageContent,
  rawOverlay?: unknown,
): VentingPageContent {
  const legacy = (rawOverlay ?? merged) as LegacyVentingSanity & VentingPageContent;
  const raw = rawOverlay && typeof rawOverlay === "object" ? (rawOverlay as LegacyVentingSanity) : null;
  const patches: Partial<VentingPageContent> = {};

  const hookBodyOnly = Boolean(raw?.hook?.body && !raw.hook?.lead);
  if (hookBodyOnly && legacy.hook?.body) {
    patches.hook = {
      title: legacy.hook.title || merged.hook.title || defaults.hook.title,
      lead: legacy.hook.body,
      bullets: merged.hook.bullets?.length ? merged.hook.bullets : defaults.hook.bullets,
    };
  } else if (!merged.hook.bullets?.length) {
    patches.hook = { ...merged.hook, bullets: defaults.hook.bullets };
  }

  const systemBodyOnly = Boolean(raw?.system?.body && !raw.system?.lead);
  if (systemBodyOnly && legacy.system?.body) {
    patches.system = {
      kicker: legacy.system.kicker || merged.system.kicker || defaults.system.kicker,
      title: legacy.system.title || merged.system.title || defaults.system.title,
      lead: legacy.system.body,
    };
  }

  const hasWrongLooks = Boolean(raw?.wrongLooks?.items?.length);
  if (!hasWrongLooks && raw?.failures?.items?.length) {
    patches.wrongLooks = {
      kicker: raw.failures.kicker ?? defaults.wrongLooks.kicker,
      title: raw.failures.title ?? defaults.wrongLooks.title,
      items: raw.failures.items,
    };
  }

  const hasConnectorVsChimney = Boolean(raw?.connectorVsChimney?.body || raw?.connectorVsChimney?.bullets?.length);
  if (!hasConnectorVsChimney && raw?.connectorExplainer) {
    const cx = raw.connectorExplainer;
    const notes = [cx.connectorNote, cx.classANote].filter((x): x is string => Boolean(x));
    patches.connectorVsChimney = {
      kicker: cx.kicker ?? defaults.connectorVsChimney.kicker,
      title: cx.title ?? defaults.connectorVsChimney.title,
      body: cx.body ?? defaults.connectorVsChimney.body,
      bullets: notes.length ? notes : defaults.connectorVsChimney.bullets,
    };
  }

  if (raw?.faq?.items?.length) {
    patches.faq = raw.faq.items.map((item) => ({ question: item.title, answer: item.body }));
  } else if (!merged.faq?.every((f) => f.question && f.answer)) {
    patches.faq = ventingFaqFromLegacy(legacy.faq, merged.faq, defaults.faq);
  }

  const hasSafetyTagline = Boolean(raw?.safetyTagline?.trim());
  if (!hasSafetyTagline && raw?.tagline) {
    const parts = [raw.tagline.before, raw.tagline.emphasis, raw.tagline.after].filter(Boolean);
    if (parts.length) patches.safetyTagline = parts.join(" ");
  }

  if (!ventingBrandsComplete(merged.brands)) {
    patches.brands = defaults.brands;
  }

  return mergeContent(mergeContent(defaults, merged), patches) as VentingPageContent;
}

/** Hearth supplies must point at the dedicated venting page, not repeat the teaching arc. */
export function applySl78ToHearthSupplies(merged: LineContent): LineContent {
  const items = merged.points.items.map((item) => {
    if (item.title === "Venting & parts" || item.title.toLowerCase().includes("venting")) {
      return {
        title: "Venting & parts",
        body: `Class A systems, connector pipe, and how a chimney stacks — see our venting guide at ${SL78_VENTING_PATH}. DuraVent, Selkirk, AmeriVent and Excel on the shelf; HeatFab by special order.`,
      };
    }
    return item;
  });
  return mergeContent(merged, { points: { ...merged.points, items } });
}

export function ventingPageAfterSanityMerge(overlay: Partial<VentingPageContent> | null | undefined): VentingPageContent {
  const merged = mergeContent(VENTING, overlay ?? {}) as VentingPageContent;
  return applySl78ToVentingPage(merged, VENTING, overlay);
}

export function ventingPartsCount(): number {
  return VENTING_PARTS.length;
}

/** SL-77 landed with Venting & Chimney → /hearth-supplies; SL-78 repoints to /venting. */
export function applySl78ToSettings(merged: SiteSettings, defaults: SiteSettings): SiteSettings {
  const defaultVenting = defaults.navGroups
    .find((g) => g.label === "Fire")
    ?.items.find((i) => i.label === "Venting & Chimney");
  if (!defaultVenting || defaultVenting.href !== SL78_VENTING_PATH) return merged;

  return {
    ...merged,
    navGroups: merged.navGroups.map((g) => {
      if (g.label !== "Fire") return g;
      return {
        ...g,
        items: g.items.map((i) =>
          i.label === "Venting & Chimney" ? { ...i, href: defaultVenting.href, note: defaultVenting.note } : i,
        ),
      };
    }),
  };
}