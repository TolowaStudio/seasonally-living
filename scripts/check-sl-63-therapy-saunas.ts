// SL-63: Therapy Spas under Water, /saunas under Fire, and the saunas line page — including the Sanity merge overlay.
// Run: node --experimental-strip-types scripts/check-sl-63-therapy-saunas.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "../src/content/settings.ts";
import { INTEREST_IDS } from "../src/lib/interests.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  applySl63ToHotTubsPage,
  applySl63ToSaunasPage,
  applySl63ToSettings,
  fireNavHasSaunas,
  quickLinksHaveTherapySpas,
  saunasPageShowsSl63Catalog,
  SL63_SAUNA_MODEL_NAMES,
  waterNavHasTherapySpas,
} from "../src/lib/sl-63-therapy-saunas.ts";
import type { LineContent } from "../src/content/types.ts";

const therapyQuickLink = { label: "Therapy spas", href: "/hot-tubs#therapy" };

const saunasDefault: LineContent = {
  _type: "linePage",
  pageId: "/saunas",
  seo: { title: "Saunas & Red Light Therapy", description: "Cal Spas outdoor and 3-person indoor saunas, Aurora sauna options and red light therapy." },
  interest: "sauna",
  hero: {
    kicker: "Fire · Saunas & wellness",
    title: { before: "Heat that ", emphasis: "feels intentional." },
    lead: "Dry sauna heat for recovery and calm, plus red light therapy.",
    image: "img",
    alt: "alt",
    cta: "Book a sauna consult",
  },
  points: { kicker: "Why sauna here", title: "Fire and wellness", lead: "lead", items: [{ title: "a", body: "b" }] },
  models: {
    kicker: "Cal Spas & Aurora",
    title: "Outdoor, indoor and light therapy.",
    items: SL63_SAUNA_MODEL_NAMES.map((name) => ({ name, body: "body", tag: "tag" })),
  },
  feature: { kicker: "k", title: "t", body: "b", bullets: [], image: "i", alt: "a" },
  closing: { title: "Plan", body: "body", cta: "cta" },
  quickLinks: [],
};

const hotTubsDefault: LineContent = {
  _type: "linePage",
  pageId: "/hot-tubs",
  seo: { title: "Cal Spas Hot Tubs", description: "desc" },
  interest: "hot-tub",
  hero: {
    kicker: "k",
    title: { before: "b", emphasis: "e" },
    lead: "l",
    image: "i",
    alt: "a",
    cta: "c",
  },
  points: { kicker: "k", title: "t", lead: "l", items: [{ title: "a", body: "b" }] },
  feature: { kicker: "k", title: "t", body: "b", bullets: [], image: "i", alt: "a" },
  closing: { title: "t", body: "b", cta: "c" },
  quickLinks: [
    therapyQuickLink,
    { label: "See pre-owned spas", href: "/pre-owned" },
    { label: "Pool & spa care", href: "/spa-care" },
    { label: "Compare swim spas", href: "/swim-spas" },
  ],
};
import { parseRedirects } from "./check-legacy-urls.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");
assert.ok(waterNavHasTherapySpas(SETTINGS), "code defaults: Water nav must list Therapy spas");
assert.ok(fireNavHasSaunas(SETTINGS), "code defaults: Fire nav must link to /saunas");
assert.ok(saunasPageShowsSl63Catalog(saunasDefault), "code defaults: /saunas must list SL-63 models");
assert.ok(quickLinksHaveTherapySpas(hotTubsDefault.quickLinks), "code defaults: /hot-tubs quickLinks must include Therapy spas");

assert.ok(existsSync(join(root, "src/app/saunas/page.tsx")), "/saunas route page");
assert.match(pagesTs, /pageId:\s*"\/saunas"/, "LINES must include /saunas LineContent");
for (const name of SL63_SAUNA_MODEL_NAMES) {
  assert.match(pagesTs, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `pages.ts /saunas must list ${name}`);
}
assert.match(pagesTs, /label:\s*"Therapy spas"[\s\S]*href:\s*"\/hot-tubs#therapy"/, "pages.ts /hot-tubs quickLinks must include Therapy spas");
assert.ok(INTEREST_IDS.includes("sauna"), "visit booking must accept sauna interest");

const redirects = parseRedirects(readFileSync(join(root, "next.config.ts"), "utf8"));
assert.equal(redirects.get("/cal-saunas")?.destination, "/saunas", "/cal-saunas must redirect to /saunas");
assert.ok(!redirects.has("/saunas"), "/saunas must not redirect away (it is a real page)");

/** Published production shape before SL-63 Studio updates (Cal Saunas line, shorter nav arrays). */
const staleSaunasIncoming = {
  seo: { title: "Cal Saunas: Traditional & Infrared", description: "Traditional and infrared saunas from Cal Saunas." },
  interest: "fireplace",
  hero: {
    kicker: "Fire · Cal Saunas",
    title: { before: "Traditional ", emphasis: "heat." },
    lead: "Shop Cal Saunas traditional and infrared models.",
    image: "seasonally-living/brand/stock/stove-living",
    alt: "Sauna",
    cta: "Book a visit",
  },
  models: {
    kicker: "Cal Saunas",
    title: "Traditional & infrared.",
    items: [
      { tag: "Traditional", name: "Traditional sauna", body: "Wood-fired heat." },
      { tag: "Infrared", name: "Infrared sauna", body: "Infrared panels." },
    ],
  },
};

const staleWaterNav = {
  label: "Water",
  href: "/hot-tubs",
  items: [
    { href: "/hot-tubs", label: "Cal Spas hot tubs", note: "Try one in the showroom" },
    { href: "/swim-spas", label: "Swim spas", note: "Swim Pro & Swim Pro X" },
    { href: "/pre-owned", label: "Pre-owned spas", note: "Inspected trade-ins" },
    { href: "/pre-owned/sell", label: "Sell or trade in your tub", note: "We haul it away" },
    { href: "/pools", label: "Swimming pools", note: "Installed by our crew" },
    { href: "/spa-care", label: "Pool & spa care", note: "Chemicals, filters, supplies" },
  ],
};

const staleFireNav = {
  label: "Fire",
  href: "/fireplaces",
  items: [
    { href: "/fireplaces", label: "Fireplaces & stoves", note: "Every line, by kind of fire" },
    { href: "/fireplaces/stuv", label: "Stûv", note: "Belgian wood stoves & fireplaces" },
    { href: "/fireplaces/kuma", label: "Kuma", note: "American-built wood stoves" },
    { href: "/fireplaces/morso", label: "Morsø", note: "Danish cast-iron stoves" },
    { href: "/fireplaces/napoleon", label: "Napoleon", note: "Gas & electric fireplaces" },
    { href: "/fireplaces/gas-electric", label: "Gas & electric inserts", note: "Heat on burn-ban days" },
    { href: "/hearth-supplies", label: "Hearth & venting supplies", note: "Mantels, venting, parts" },
    { href: "/service", label: "Venting service", note: "Design, install, inspections" },
  ],
};

const staleHotTubsQuickLinks = [
  { label: "See pre-owned spas", href: "/pre-owned" },
  { label: "Pool & spa care", href: "/spa-care" },
  { label: "Compare swim spas", href: "/swim-spas" },
];

const overlaySettings = applySl63ToSettings(
  mergeContent(SETTINGS, { navGroups: [staleWaterNav, staleFireNav] }),
  SETTINGS,
);
assert.ok(waterNavHasTherapySpas(overlaySettings), "merged settings: Water nav must expose Therapy spas");
assert.ok(fireNavHasSaunas(overlaySettings), "merged settings: Fire nav must expose /saunas");

const overlaySaunas = applySl63ToSaunasPage(mergeContent(saunasDefault, staleSaunasIncoming), saunasDefault);
assert.ok(saunasPageShowsSl63Catalog(overlaySaunas), "merged /saunas must show Outdoor, indoor, Aurora and red light (no Cal Saunas line)");
assert.match(overlaySaunas.seo.title, /Saunas & Red Light Therapy/, "merged /saunas SEO must not keep Cal Saunas title");
for (const name of ["Outdoor", "3-person indoor", "Aurora", "Red light"]) {
  assert.ok(
    overlaySaunas.models?.items.some((m) => m.name.toLowerCase().includes(name.toLowerCase())),
    `merged /saunas models must include ${name}`,
  );
}

const overlayHotTubs = applySl63ToHotTubsPage(
  mergeContent(hotTubsDefault, { quickLinks: staleHotTubsQuickLinks }),
  hotTubsDefault,
);
assert.ok(quickLinksHaveTherapySpas(overlayHotTubs.quickLinks), "merged /hot-tubs quickLinks must include Therapy spas");

console.log("ok: SL-63 therapy spas and saunas nav, page, interest, redirects (merge overlay)");