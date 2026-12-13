// SL-63: Therapy Spas under Water — therapy quick links and legacy overlay (saunas moved to SL-76 Wellness nav).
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
  applySl63ToSettings,
  quickLinksHaveTherapySpas,
  THERAPY_SPAS_HREF,
  waterNavHasTherapySpas,
} from "../src/lib/sl-63-therapy-saunas.ts";
import type { LineContent } from "../src/content/types.ts";
import { parseRedirects } from "./check-legacy-urls.ts";

const therapyQuickLink = { label: "Therapy spas", href: "/hot-tubs#therapy" };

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

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");
assert.ok(waterNavHasTherapySpas(SETTINGS), "code defaults: Water nav must list Therapy spas");
assert.ok(quickLinksHaveTherapySpas(hotTubsDefault.quickLinks), "code defaults: /hot-tubs quickLinks must include Therapy spas");

assert.ok(existsSync(join(root, "src/app/saunas/page.tsx")), "/saunas route page");
assert.match(pagesTs, /pageId:\s*"\/saunas"/, "LINES must include /saunas LineContent");
assert.match(pagesTs, /label:\s*"Therapy spas"[\s\S]*href:\s*"\/hot-tubs#therapy"/, "pages.ts /hot-tubs quickLinks must include Therapy spas");
assert.ok(INTEREST_IDS.includes("sauna"), "visit booking must accept sauna interest");

const redirects = parseRedirects(readFileSync(join(root, "next.config.ts"), "utf8"));
assert.equal(redirects.get("/cal-saunas")?.destination, "/saunas", "/cal-saunas must redirect to /saunas");
assert.ok(!redirects.has("/saunas"), "/saunas must not redirect away (it is a real page)");

const staleWaterNav = {
  label: "Water",
  href: "/hot-tubs",
  items: [
    { href: "/hot-tubs", label: "Cal Spas hot tubs", note: "Try one in the showroom" },
    { href: "/swim-spas", label: "Swim spas", note: "Swim Pro & Swim Pro X" },
  ],
};

const staleHotTubsQuickLinks = [
  { label: "See pre-owned spas", href: "/pre-owned" },
  { label: "Pool & spa care", href: "/spa-care" },
  { label: "Compare swim spas", href: "/swim-spas" },
];

const overlaySettings = applySl63ToSettings(
  mergeContent(SETTINGS, {
    navGroups: SETTINGS.navGroups.map((g) => (g.label === "Water" ? staleWaterNav : g)),
  }),
  SETTINGS,
);
assert.ok(waterNavHasTherapySpas(overlaySettings), "merged settings: Water nav must expose Therapy spas");
const waterGroup = overlaySettings.navGroups.find((g) => g.label === "Water");
assert.ok(waterGroup?.items.some((i) => i.href === THERAPY_SPAS_HREF), "merged Water must include therapy href");

const overlayHotTubs = applySl63ToHotTubsPage(mergeContent(hotTubsDefault, { quickLinks: staleHotTubsQuickLinks }), hotTubsDefault);
assert.ok(quickLinksHaveTherapySpas(overlayHotTubs.quickLinks), "merged /hot-tubs quickLinks must include Therapy spas");

console.log("ok: SL-63 therapy spas nav and hot-tubs quick links (merge overlay)");