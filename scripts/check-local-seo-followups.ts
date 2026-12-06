// SL-35 / TS-3288: area FAQ phone token, phone-only feedback rate limit, pre-owned seller @id, LP share images, short area titles.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { areaFaqsForDisplay, AREA_FAQ_PHONE } from "../src/lib/area-copy.ts";
import { rateLimit } from "../src/lib/rate-limit.ts";
import { oneLine } from "../src/lib/text.ts";

const FEEDBACK_PHONE_LIMIT = 2;
const FEEDBACK_PHONE_WINDOW_MS = 60 * 60_000;

function feedbackPhoneKey(phone: string): string {
  const line = oneLine(phone, 40);
  const digits = line.replace(/\D/g, "");
  const core = digits.length >= 10 ? digits.slice(-10) : digits;
  return `feedback-phone:${core || line}`;
}
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function businessSchemaId(baseUrl: string) {
  return `${baseUrl.replace(/\/$/, "")}/#business`;
}

// --- Area FAQs use settings phone, not a stale hardcoded number ---
const chelan = areaFaqsForDisplay(
  [{ q: "Test", a: `Call ${AREA_FAQ_PHONE} today.` }],
  "(555) 100-2000",
);
assert.equal(chelan[0].a, "Call (555) 100-2000 today.");
assert.doesNotMatch(chelan[0].a, /667-8833/);

// --- Repeated phone-only feedback hits the per-phone cap ---
const phone = "(509) 111-2222";
const key = feedbackPhoneKey(phone);
assert.equal(key, "feedback-phone:5091112222");
for (let i = 0; i < FEEDBACK_PHONE_LIMIT; i++) {
  const r = rateLimit(key, FEEDBACK_PHONE_LIMIT, FEEDBACK_PHONE_WINDOW_MS);
  assert.ok(r.ok, `attempt ${i + 1} should pass`);
}
const blocked = rateLimit(key, FEEDBACK_PHONE_LIMIT, FEEDBACK_PHONE_WINDOW_MS);
assert.equal(blocked.ok, false, "third phone-only feedback within the window must be rate-limited");

// --- Pre-owned Product/Offer seller links to the site-wide business entity ---
const preOwnedPage = readFileSync(join(root, "src/app/pre-owned/[slug]/page.tsx"), "utf8");
assert.match(preOwnedPage, /businessSchemaId/);
assert.match(preOwnedPage, /@id.*businessSchemaId/);

const id = businessSchemaId("https://seasonallyliving.com");
assert.equal(id, "https://seasonallyliving.com/#business");

// --- Campaign LPs emit socialMeta with per-campaign og keys ---
const lpPage = readFileSync(join(root, "src/app/lp/[campaign]/page.tsx"), "utf8");
assert.match(lpPage, /socialMeta\(/);
assert.match(lpPage, /ogKey:\s*`lp-\$\{campaign\}`/);

const leadRoute = readFileSync(join(root, "src/app/api/lead/route.ts"), "utf8");
assert.match(leadRoute, /feedbackPhoneKey/);

// --- Service-area <title> values stay within ~60 chars once the site suffix is added ---
const TITLE_SUFFIX = " | Seasonally Living, Wenatchee"; // keep in sync with src/lib/seo.ts SITE_TITLE_SUFFIX
const MAX_FULL_TITLE = 60;
const areasSrc = readFileSync(join(root, "src/content/areas.ts"), "utf8");
for (const m of areasSrc.matchAll(/slug: "([^"]+)"[\s\S]*?\n\s*title: "([^"]+)"/g)) {
  const [, slug, title] = m;
  const full = `${title}${TITLE_SUFFIX}`;
  assert.ok(full.length <= MAX_FULL_TITLE, `${slug} title is ${full.length} chars: ${full}`);
}
const areasPage = readFileSync(join(root, "src/app/areas/page.tsx"), "utf8");
const hub = areasPage.match(/const title = "([^"]+)"/);
assert.ok(hub, "areas hub title");
const hubFull = `${hub[1]}${TITLE_SUFFIX}`;
assert.ok(hubFull.length <= MAX_FULL_TITLE, `areas hub title is ${hubFull.length} chars: ${hubFull}`);

// --- Every area page has a Studio document id that matches what the seed script writes (areaPage-<slug>),
// and every town it serves is in settings.serviceArea (feeds LocalBusiness areaServed). A mismatch means edits
// in Studio land in a document the site never reads. ---
const slugs = [...areasSrc.matchAll(/^    slug: "([^"]+)",$/gm)].map((m) => m[1]);
assert.ok(slugs.length >= 7, `expected at least 7 area pages, found ${slugs.length}`);
assert.equal(new Set(slugs).size, slugs.length, "duplicate area slug");
for (const needed of ["entiat", "lake-wenatchee"]) assert.ok(slugs.includes(needed), `missing area page ${needed}`);
const studioCfg = readFileSync(join(root, "studio/sanity.config.ts"), "utf8");
const studioSlugs = [...(studioCfg.match(/const AREA_PAGES = \[([\s\S]*?)\]\.map/)?.[1] ?? "").matchAll(/\["([^"]+)",/g)].map((m) => m[1]);
assert.deepEqual([...studioSlugs].sort(), [...slugs].sort(), "studio/sanity.config.ts AREA_PAGES must list exactly the slugs in src/content/areas.ts");
const settingsSrc = readFileSync(join(root, "src/content/settings.ts"), "utf8");
const serviceArea = settingsSrc.match(/serviceArea: \[([^\]]*)\]/)?.[1] ?? "";
for (const m of areasSrc.matchAll(/^    serves: \[([^\]]*)\],$/gm)) {
  for (const town of [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])) {
    assert.ok(serviceArea.includes(`"${town}"`), `${town} is served by an area page but missing from settings.serviceArea`);
  }
}

console.log("check-local-seo-followups: ok");