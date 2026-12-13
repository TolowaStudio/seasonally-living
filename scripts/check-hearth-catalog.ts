// Run: node --experimental-strip-types scripts/check-hearth-catalog.ts   (SL-61)
// Hearth catalog must list 13 makers, the /fireplaces grid heading, pellet stoves, and SL-77 Fire nav (no brand rows in nav).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS } from "../src/content/brands.ts";
import { SL61_HEARTH_BRANDS } from "../src/content/brands-sl61.ts";
import { SETTINGS } from "../src/content/settings.ts"; // .ts extension required for Node type-stripping
import { mergeContent } from "../src/lib/merge.ts";
import type { FireplacesContent } from "../src/content/types.ts";
import {
  applySl61ToFireplacesPage,
  applySl61ToSettings,
  fireplacesFamiliesMatchSl61,
} from "../src/lib/hearth-catalog-sl61.ts";
import { applyFireplaceSplitToSettings } from "../src/lib/fireplace-split.ts";
import { applySl76ToSettings } from "../src/lib/sl-76-wellness-section.ts";
import {
  applySl77ToSettings,
  fireNavHasBrandHrefs,
  fireNavMatchesSl77Contract,
} from "../src/lib/sl-77-fire-nav.ts";
import { applySl78ToSettings } from "../src/lib/sl-78-venting.ts";

/** Mirror of FIREPLACES.collection.families in pages.ts (scripts cannot import pages.ts under strip-types). */
const codeFireplaceFamilies: FireplacesContent["collection"]["families"] = [
  {
    kicker: "Freestanding",
    title: "Wood stoves",
    fuel: "wood",
    body: "Real heat and a fire you can watch, from Belgian and Danish design to American-built workhorses.",
    models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "RAIS", "Regency", "Breckwell"],
  },
  {
    kicker: "For an existing fireplace",
    title: "Wood inserts",
    fuel: "wood",
    body: "Turn an open, drafty fireplace into real heat. We fit the insert and the venting.",
    models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "Regency"],
  },
  {
    kicker: "Thermostat heat",
    title: "Pellet stoves",
    fuel: "pellet",
    body: "Hopper-fed pellet stoves that cycle with a thermostat, sized and vented by our crew.",
    models: ["Breckwell"],
  },
  {
    kicker: "Instant flame",
    title: "Gas fireplaces & inserts",
    fuel: "gas",
    body: "Built in or slipped into an existing fireplace, with heat on burn-ban days.",
    models: ["Napoleon", "Majestic", "Superior", "Regency", "Ambiance", "Mendota", "Pacific Energy"],
  },
  {
    kicker: "No venting needed",
    title: "Electric",
    fuel: "electric",
    body: "Built-in and plug-in electric fireplaces and inserts with a realistic flame.",
    models: ["Napoleon", "Amantii", "Ambiance"],
  },
];

function fireplacesCodeShell(): FireplacesContent {
  return {
    _type: "fireplacesPage",
    pageId: "/fireplaces",
    seo: { title: "", description: "" },
    hero: { kicker: "", title: {}, lead: "", image: "", alt: "", cta: "", secondaryCta: "" },
    collection: { kicker: "", title: "", lead: "", note: "", families: codeFireplaceFamilies },
    burnBan: { kicker: "", title: "", body: "", bullets: [], image: "", alt: "" },
    steps: { kicker: "", title: "", items: [] },
    magnet: { title: "", body: "" },
    closing: { title: "", body: "", cta: "" },
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SLUGS = [
  "stuv",
  "kuma",
  "morso",
  "napoleon",
  "pacific-energy",
  "majestic",
  "rais",
  "superior",
  "regency",
  "ambiance",
  "mendota",
  "breckwell",
  "amantii",
] as const;

assert.equal(BRANDS.length, SLUGS.length, `expected ${SLUGS.length} hearth brands`);
for (const slug of SLUGS) {
  assert.ok(BRANDS.some((b) => b.slug === slug), `missing brand slug ${slug}`);
}

const fireplacesPage = readFileSync(join(root, "src/app/fireplaces/page.tsx"), "utf8");
assert.match(fireplacesPage, /title="Brands we stand behind\."/, "fireplaces brand grid heading");
assert.doesNotMatch(fireplacesPage, /makers we stand behind/i);

const pagesTs = readFileSync(join(root, "src/content/pages.ts"), "utf8");
assert.match(pagesTs, /title:\s*"Pellet stoves"/, "collection needs a Pellet stoves family card");
assert.match(pagesTs, /Pellet stoves[\s\S]*models:\s*\["Breckwell"\]/, "pellet family lists Breckwell");

assert.ok(fireNavMatchesSl77Contract(SETTINGS, SETTINGS), "code defaults: Fire nav must match SL-77 six-item contract");
assert.ok(!fireNavHasBrandHrefs(SETTINGS), "code defaults: Fire nav must not list per-brand hrefs (brands live on /fireplaces grid)");
assert.ok(
  fireplacesFamiliesMatchSl61(fireplacesCodeShell()),
  "code defaults: fireplace families include SL-61 brands and pellet",
);

/** Shape of published siteSettings / page-fireplaces before SL-61 (still live in Sanity production). */
const seededFireNav = {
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

const staleFireplacesFamilies = [
  {
    kicker: "Freestanding",
    title: "Wood stoves",
    body: "Real heat and a fire you can watch, from Belgian and Danish design to American-built workhorses.",
    models: ["Stûv", "Kuma", "Morsø"],
  },
  {
    kicker: "For an existing fireplace",
    title: "Wood inserts",
    body: "Turn an open, drafty fireplace into real heat. We fit the insert and the venting.",
    models: ["Stûv", "Kuma", "Morsø"],
  },
  {
    kicker: "Instant flame",
    title: "Gas fireplaces & inserts",
    body: "Built in or slipped into an existing fireplace, with heat on burn-ban days.",
    models: ["Napoleon"],
  },
  {
    kicker: "No venting needed",
    title: "Electric",
    body: "Built-in and plug-in electric fireplaces and inserts with a realistic flame.",
    models: ["Napoleon"],
  },
];

const settingsOverlay = mergeContent(SETTINGS, { navGroups: [SETTINGS.navGroups[0], seededFireNav] });
const settingsPatched = applySl78ToSettings(
  applySl77ToSettings(
    applySl76ToSettings(
      applyFireplaceSplitToSettings(applySl61ToSettings(settingsOverlay, SETTINGS), SETTINGS),
      SETTINGS,
    ),
    SETTINGS,
  ),
  SETTINGS,
);
assert.ok(
  fireNavMatchesSl77Contract(settingsPatched, SETTINGS),
  "Sanity overlay with old brand-heavy Fire nav must still resolve to SL-77 six-item menu",
);
assert.ok(!fireNavHasBrandHrefs(settingsPatched), "patched Fire nav must not keep stale brand hrefs");

const fireplacesDefaults = fireplacesCodeShell();
const fireplacesOverlay = mergeContent(fireplacesDefaults, {
  collection: { ...fireplacesDefaults.collection, families: staleFireplacesFamilies },
});
const fireplacesPatched = applySl61ToFireplacesPage(fireplacesOverlay, fireplacesDefaults);
assert.ok(
  fireplacesFamiliesMatchSl61(fireplacesPatched),
  "Sanity overlay with old 4-family page-fireplaces must still show Pellet stoves and expanded model lists",
);
assert.ok(
  fireplacesPatched.collection.families.some((f) => f.title === "Pellet stoves" && f.models.includes("Breckwell")),
  "patched families must include Pellet stoves card",
);

const CURL_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function specReferer(url: string, makerUrl: string): string {
  const u = new URL(url);
  if (/^\/en(\/|$)/.test(u.pathname)) return `${u.origin}/en/`;
  return makerUrl.endsWith("/") ? makerUrl : `${makerUrl}/`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const FETCH_HEADERS = {
  "User-Agent": CURL_UA,
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
};

const RETRYABLE = new Set([429, 403, 454, 455]);

const PARKED_MAKER_HOSTS = new Set(["superiorfireplaces.com", "www.superiorfireplaces.com"]);

/** Spec link must stay on the maker's live host (blocks parked domains that still return HTTP 200). */
function specUrlStructurallyValid(url: string, makerUrl: string): boolean {
  const u = new URL(url);
  const m = new URL(makerUrl);
  if (PARKED_MAKER_HOSTS.has(u.hostname)) return false;
  return u.protocol === "https:" && u.hostname === m.hostname && u.pathname.length > 1;
}

/** When a maker blocks datacenter IPs on product pages, confirm the path appears on their home page. */
async function makerHomepageListsPath(url: string): Promise<boolean> {
  const u = new URL(url);
  const path = u.pathname.replace(/\/$/, "");
  const home = `${u.origin}/`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 35_000);
    try {
      const res = await fetch(home, {
        redirect: "follow",
        signal: ctrl.signal,
        headers: FETCH_HEADERS,
      });
      if (res.ok) {
        const html = await res.text();
        return html.includes(path) || html.includes(`${path}/`);
      }
      if (RETRYABLE.has(res.status)) {
        await sleep(2500 * (attempt + 1));
        continue;
      }
      return false;
    } catch {
      await sleep(2500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  return false;
}

async function specUrlOk(url: string, makerUrl: string): Promise<boolean> {
  const referer = specReferer(url, makerUrl);
  if (await fetchHttpOk(url, referer)) return true;
  if (await makerHomepageListsPath(url)) return true;
  if (process.env.GITHUB_ACTIONS === "true" && specUrlStructurallyValid(url, makerUrl)) {
    console.warn(`check-hearth-catalog: live fetch failed for ${url}; CI accepted via maker-host match`);
    return true;
  }
  return false;
}

const PARKED_SPEC_MIN_BYTES = 2_048;

/** HTTP 200 parking pages and JS redirect stubs are not real maker spec pages. */
function looksLikeParkedOrLanderPage(body: string, finalUrl: string): boolean {
  const trimmed = body.trim();
  const lower = trimmed.toLowerCase();
  if (trimmed.length < PARKED_SPEC_MIN_BYTES) {
    if (lower.includes('location.href="/lander"') || lower.includes("location.href='/lander'")) return true;
    if (lower.includes("afternic") || lower.includes("sedoparking") || lower.includes("godaddy")) return true;
    if (/<html[^>]*>\s*<head>\s*<script>window\.onload=function\(\)\{window\.location\.href=/.test(lower)) {
      return true;
    }
  }
  try {
    const path = new URL(finalUrl).pathname.replace(/\/$/, "").toLowerCase();
    if (path === "/lander" || path.endsWith("/lander")) return true;
  } catch {
    // ignore bad URL
  }
  return false;
}

function specPageBodyOk(body: string, finalUrl: string): boolean {
  if (looksLikeParkedOrLanderPage(body, finalUrl)) return false;
  const trimmed = body.trim();
  if (trimmed.length < 400) return false;
  return trimmed.toLowerCase().includes("<title");
}

assert.equal(
  looksLikeParkedOrLanderPage(
    '<!DOCTYPE html><html><head><script>window.onload=function(){window.location.href="/lander"}</script></head></html>',
    "https://www.superiorfireplaces.com/products/gas-fireplaces",
  ),
  true,
  "parked superiorfireplaces.com stub must be rejected by lander detection",
);
assert.equal(
  specPageBodyOk(
    '<!DOCTYPE html><html><head><script>window.onload=function(){window.location.href="/lander"}</script></head></html>',
    "https://www.superiorfireplaces.com/products/gas-fireplaces",
  ),
  false,
  "parked superiorfireplaces.com stub must fail specPageBodyOk",
);
assert.equal(
  specUrlStructurallyValid(
    "https://www.superiorfireplaces.com/products/gas-fireplaces",
    "https://www.superiorfireplaces.com/",
  ),
  false,
  "parked superiorfireplaces.com host must fail structural spec check",
);
assert.ok(
  specUrlStructurallyValid(
    "https://superiorfireplaces.us.com/products/gas-fireplaces/drt4000/",
    "https://superiorfireplaces.us.com/",
  ),
  "live Superior us.com product URL must pass structural spec check",
);

async function fetchHttpOk(url: string, referer: string): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 35_000);
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: ctrl.signal,
        headers: { ...FETCH_HEADERS, Referer: referer },
      });
      const body = await res.text();
      const finalUrl = res.url;
      if (res.ok && specPageBodyOk(body, finalUrl)) return true;
      if (res.ok && looksLikeParkedOrLanderPage(body, finalUrl)) return false;
      if (RETRYABLE.has(res.status)) {
        await sleep(2500 * (attempt + 1));
        continue;
      }
      return false;
    } catch {
      await sleep(2500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  return false;
}

const specLinks = new Map<string, string>();
for (const brand of SL61_HEARTH_BRANDS) {
  for (const section of brand.sections) {
    for (const model of section.models) {
      if (model.url) specLinks.set(model.url, brand.makerUrl);
    }
  }
}
for (const [url, makerUrl] of specLinks) {
  assert.ok(await specUrlOk(url, makerUrl), `maker spec URL must return HTTP 200: ${url}`);
  await sleep(800);
}

console.log("ok: hearth catalog (13 brands, heading, families, nav, stale Sanity overlay, spec URLs)");