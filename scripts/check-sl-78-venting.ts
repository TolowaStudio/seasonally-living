// SL-78: /venting page, shared parts data, hearth-supplies link, sitemap — including Sanity merge overlay.
// Run: node --experimental-strip-types scripts/check-sl-78-venting.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LINES, ALL_PAGES } from "../src/content/pages.ts";
import { VENTING } from "../src/content/venting-page.ts";
import {
  VENTING_PARTS,
  VENTING_SCROLL_ASSEMBLY_IDS,
  VENTING_SUPPLEMENTAL_IDS,
  ventingScrollSteps,
  ventingSupplementalParts,
} from "../src/content/venting-parts.ts";
import { mergeContent } from "../src/lib/merge.ts";
import {
  applySl78ToHearthSupplies,
  applySl78ToSettings,
  applySl78ToVentingPage,
  ventingPageAfterSanityMerge,
} from "../src/lib/sl-78-venting.ts";
import { applySl77ToSettings } from "../src/lib/sl-77-fire-nav.ts";
import { SETTINGS } from "../src/content/settings.ts";
import type { LineContent } from "../src/content/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.ok(existsSync(join(root, "src/app/venting/page.tsx")), "/venting route must exist");

const ventingPage = readFileSync(join(root, "src/app/venting/page.tsx"), "utf8");
assert.match(ventingPage, /VentingScrollAssembly/, "venting page must render scroll assembly");
assert.match(ventingPage, /getVentingPage/, "venting page must use merged content path");

const hearthPage = readFileSync(join(root, "src/app/hearth-supplies/page.tsx"), "utf8");
assert.match(hearthPage, /HearthVentingLink/, "hearth-supplies must link to /venting teaching page");
const hearthLink = readFileSync(join(root, "src/components/HearthVentingLink.tsx"), "utf8");
assert.match(hearthLink, /href="\/venting"/, "hearth venting band must link to /venting");

const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
assert.match(sitemap, /\/venting/, "sitemap must list /venting");

assert.ok(ALL_PAGES.some((p) => p.pageId === "/venting"), "ALL_PAGES must include venting defaults");

assert.equal(VENTING_PARTS.length, 12, "exactly 12 core DuraTech parts");
for (const part of VENTING_PARTS) {
  assert.ok(part.id && part.officialName && part.job && part.failureMode && part.teachingLine);
  assert.ok(typeof part.stackOrder === "number");
}

const scrollSteps = ventingScrollSteps();
assert.equal(scrollSteps.length, VENTING_SCROLL_ASSEMBLY_IDS.length);
const scrollIds = scrollSteps.map((p) => p.id);
assert.deepEqual(scrollIds, [...VENTING_SCROLL_ASSEMBLY_IDS], "scroll assembly order");

const assembly = readFileSync(join(root, "src/components/VentingScrollAssembly.tsx"), "utf8");
const ventingPageTsx = readFileSync(join(root, "src/app/venting/page.tsx"), "utf8");
assert.match(assembly, /officialName/, "assembly must render official DuraVent names from shared data");
assert.match(assembly, /vent-assembly-static-fallback/, "reduced-motion / no-JS fallback stack required");
const globalsCss = readFileSync(join(root, "src/app/globals.css"), "utf8");
assert.match(globalsCss, /\.vent-assembly-body/, "scroll assembly layout CSS must exist in globals.css");
assert.match(globalsCss, /\.vent-part-svg/, "part SVG sizing must exist in globals.css");
assert.match(
  ventingPageTsx,
  /VentingExplodedFlyoutSection/,
  "/venting must include exploded flyout poster after scroll assembly (SL-92; explorer removed)",
);
assert.doesNotMatch(ventingPageTsx, /VentingExplorerSection/, "SL-92 removed the Three.js explorer section");
assert.match(ventingPageTsx, /VentingSupplementalParts/, "motion visitors must see supplemental parts on the page");
assert.equal(
  ventingScrollSteps().length + ventingSupplementalParts().length,
  12,
  "scroll steps + supplemental ids cover all 12 parts",
);
assert.equal(VENTING_SUPPLEMENTAL_IDS.length, 4);
const coveredIds = new Set([...VENTING_SCROLL_ASSEMBLY_IDS, ...VENTING_SUPPLEMENTAL_IDS]);
assert.equal(coveredIds.size, 12, "scroll + supplemental must cover every part once");

assert.match(VENTING.hero.title.emphasis ?? "", /stovepipe/i, "hook headline");
assert.equal(VENTING.brands.items[0]?.name, "DuraVent", "DuraVent leads the counter list");
assert.match(VENTING.brands.items.map((b) => b.name).join(","), /Selkirk,AmeriVent,Excel/);
assert.ok(VENTING.brands.items.some((b) => /HeatFab/i.test(b.name)), "HeatFab listed");

const hearthDefault = LINES.find((p) => p.pageId === "/hearth-supplies");
assert.ok(hearthDefault, "hearth defaults exist");
assert.match(JSON.stringify(hearthDefault.points.items), /\/venting/, "code defaults link venting to /venting");

/** Stale CMS hearth copy that duplicates venting teaching. */
const staleHearth: LineContent = mergeContent(hearthDefault, {
  points: {
    ...hearthDefault.points,
    items: [
      {
        title: "Venting & parts",
        body: "DuraVent, Selkirk, AmeriVent, Excel and common fittings, with help designing the system for your appliance.",
      },
      ...hearthDefault.points.items.slice(1),
    ],
  },
});

const mergedHearth = applySl78ToHearthSupplies(staleHearth);
const ventingItem = mergedHearth.points.items.find((i) => i.title === "Venting & parts");
assert.ok(ventingItem?.body.includes("/venting"), "SL-78 overlay must repoint stale hearth venting copy to /venting");

const staleVentingOverlay = { hook: { title: "Stale hook from CMS", lead: "Stale", bullets: [] } };
const mergedVenting = ventingPageAfterSanityMerge(mergeContent(VENTING, staleVentingOverlay));
assert.equal(mergedVenting.hook.title, "Stale hook from CMS", "venting sanity overlay merges hook");
assert.equal(mergedVenting.brands.items[0]?.name, "DuraVent", "brand order preserved after overlay");

/** PR #68 legacy ventingPage shape (hook.body, failures, connectorExplainer). */
const legacyVentingSanity = {
  hook: { title: "CMS hook title", body: "CMS hook body from Studio" },
  system: { body: "CMS system body" },
  failures: { kicker: "Bad", title: "Failures", items: [{ title: "Bad flue", body: "Smoke rolls out." }] },
  connectorExplainer: {
    kicker: "Connector",
    title: "Explainer",
    body: "Connector stays in the room.",
    connectorNote: "DVL is connector only.",
    classANote: "Class A is insulated.",
  },
  faq: { items: [{ title: "Mix brands?", body: "No." }] },
  brands: { kicker: "Brands", title: "Counter", lead: "Lead", items: [{ name: "OnlyOne", note: "Short list" }] },
};
const legacyMerged = applySl78ToVentingPage(mergeContent(VENTING, legacyVentingSanity), VENTING, legacyVentingSanity);
assert.equal(legacyMerged.hook.lead, "CMS hook body from Studio");
assert.equal(legacyMerged.system.lead, "CMS system body");
assert.equal(legacyMerged.wrongLooks.items[0]?.title, "Bad flue");
assert.equal(legacyMerged.connectorVsChimney.bullets[0], "DVL is connector only.");
assert.equal(legacyMerged.faq[0]?.question, "Mix brands?");
assert.equal(legacyMerged.brands.items[0]?.name, "DuraVent", "partial brand list must fall back to code defaults");

const studioOverlay = {
  ...legacyVentingSanity,
  wrongLooks: { kicker: "Studio", title: "Wrong looks", items: [{ title: "Studio card", body: "From Studio." }] },
  connectorVsChimney: {
    kicker: "Studio",
    title: "Connector",
    body: "Studio connector copy.",
    bullets: ["Studio bullet."],
  },
};
const modernFieldsWin = applySl78ToVentingPage(mergeContent(VENTING, studioOverlay), VENTING, studioOverlay);
assert.equal(modernFieldsWin.wrongLooks.items[0]?.title, "Studio card");
assert.equal(modernFieldsWin.connectorVsChimney.bullets[0], "Studio bullet.");

const taglineOverlay = {
  tagline: { before: "Old ", emphasis: "legacy", after: " tagline" },
  safetyTagline: "Studio safety line wins.",
};
const safetyWins = applySl78ToVentingPage(mergeContent(VENTING, taglineOverlay), VENTING, taglineOverlay);
assert.equal(safetyWins.safetyTagline, "Studio safety line wins.");
const legacyTaglineOnly = applySl78ToVentingPage(mergeContent(VENTING, { tagline: taglineOverlay.tagline }), VENTING, {
  tagline: taglineOverlay.tagline,
});
assert.match(legacyTaglineOnly.safetyTagline, /legacy/);

const schemas = readFileSync(join(root, "studio/schemas.ts"), "utf8");
assert.match(schemas, /wrongLooks/, "Studio ventingPage must expose wrongLooks");
assert.match(schemas, /connectorVsChimney/, "Studio ventingPage must expose connectorVsChimney");
assert.match(schemas, /safetyTagline/, "Studio ventingPage must expose safetyTagline");

const fireVenting = SETTINGS.navGroups.find((g) => g.label === "Fire")?.items.find((i) => i.label === "Venting & Chimney");
assert.equal(fireVenting?.href, "/venting", "Fire nav Venting & Chimney must point at /venting");

const staleSl77Venting = applySl77ToSettings(
  mergeContent(SETTINGS, {
    navGroups: SETTINGS.navGroups.map((g) =>
      g.label === "Fire"
        ? {
            ...g,
            items: g.items.map((i) =>
              i.label === "Venting & Chimney" ? { ...i, href: "/hearth-supplies", note: "Mantels, venting, parts" } : i,
            ),
          }
        : g,
    ),
  }),
  SETTINGS,
);
const patchedNav = applySl78ToSettings(staleSl77Venting, SETTINGS);
const patchedVenting = patchedNav.navGroups.find((g) => g.label === "Fire")?.items.find((i) => i.label === "Venting & Chimney");
assert.equal(patchedVenting?.href, "/venting", "SL-78 settings overlay must repoint stale Venting & Chimney href");

console.log("check-sl-78-venting: ok");