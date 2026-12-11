// SL-78: /venting education page — overlay when Sanity page-venting is stale or missing SL-78 sections.

import { VENTING_COUNTER_BRANDS } from "../content/venting-page.ts";
import { VENTING_PART_OFFICIAL_NAMES } from "../content/venting-parts.ts";
import type { VentingContent } from "../content/types.ts";

export const SL78_VENTING_PHONE = "(509) 667-8833";

const STOVEPIPE_TITLE = /stovepipe/i;

function textBlob(page: VentingContent): string {
  return JSON.stringify(page);
}

export function ventingPageListsAllParts(page: VentingContent): boolean {
  const blob = textBlob(page);
  return VENTING_PART_OFFICIAL_NAMES.every((name) => blob.includes(name));
}

export function ventingPageBrandOrderOk(page: VentingContent): boolean {
  const names = page.brands?.items?.map((b) => b.name) ?? [];
  const expected = VENTING_COUNTER_BRANDS.map((b) => b.name);
  return names.length === expected.length && names.every((n, i) => n === expected[i]);
}

export function ventingPageShowsSl78(page: VentingContent): boolean {
  return (
    STOVEPIPE_TITLE.test(page.hero?.title?.emphasis ?? "") &&
    page.failures?.items?.length === 4 &&
    page.faq?.items?.length === 2 &&
    page.closing?.phoneDisplay === SL78_VENTING_PHONE &&
    ventingPageBrandOrderOk(page) &&
    page.tagline?.emphasis === "Safety"
  );
}

export function applySl78ToVentingPage(merged: VentingContent, defaults: VentingContent): VentingContent {
  if (ventingPageShowsSl78(merged)) return merged;
  return {
    ...merged,
    seo: defaults.seo,
    interest: defaults.interest,
    hero: defaults.hero,
    tagline: defaults.tagline,
    hook: defaults.hook,
    system: defaults.system,
    connectorExplainer: defaults.connectorExplainer,
    failures: defaults.failures,
    brands: defaults.brands,
    faq: defaults.faq,
    closing: defaults.closing,
  };
}