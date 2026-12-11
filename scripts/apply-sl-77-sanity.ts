// Push SL-77 Fire nav group (six fuel-type items) to Sanity production siteSettings.
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-77-sanity.ts
//
import { SETTINGS } from "../src/content/settings.ts";
import { fireNavMatchesSl77Contract } from "../src/lib/sl-77-fire-nav.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const token = process.env.SANITY_TOKEN;
if (!token) throw new Error("SANITY_TOKEN is required");

const defaultFire = SETTINGS.navGroups.find((g) => g.label === "Fire");
if (!defaultFire) throw new Error("code defaults missing Fire nav group");

const queryUrl = `https://${PROJECT}.api.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent('*[_id == "siteSettings"][0]{navGroups}')}`;
const queryRes = await fetch(queryUrl, { headers: { Authorization: `Bearer ${token}` } });
const queryBody = (await queryRes.json()) as { result?: { navGroups?: unknown } };
if (!queryRes.ok) {
  console.error("Sanity query failed", queryRes.status, JSON.stringify(queryBody).slice(0, 500));
  process.exit(1);
}

const existing = queryBody.result;
if (!existing?.navGroups || !Array.isArray(existing.navGroups)) {
  console.error("siteSettings missing navGroups");
  process.exit(1);
}

let n = 0;
function withKeys(v: unknown): unknown {
  if (Array.isArray(v)) {
    return v.map((x) =>
      x && typeof x === "object" && !Array.isArray(x) ? { _key: `k${(n++).toString(36)}`, ...(withKeys(x) as object) } : withKeys(x),
    );
  }
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)]));
  return v;
}

const navGroups = (existing.navGroups as { label?: string; href?: string; items?: unknown }[]).map((g) => {
  if (g.label !== "Fire") return g;
  return { ...g, href: defaultFire.href, items: withKeys(defaultFire.items) };
});

const patch = {
  navGroups: withKeys(navGroups),
};

const asSettings = {
  ...SETTINGS,
  navGroups: navGroups as typeof SETTINGS.navGroups,
};
if (fireNavMatchesSl77Contract(asSettings, SETTINGS)) {
  console.log("siteSettings Fire nav already matches SL-77 contract; patching anyway for _key stability");
}

const mutateRes = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    mutations: [{ patch: { id: "siteSettings", set: patch } }],
  }),
});
const mutateBody = await mutateRes.json();
if (!mutateRes.ok) {
  console.error("Sanity mutate failed", mutateRes.status, JSON.stringify(mutateBody).slice(0, 500));
  process.exit(1);
}

console.log("patched siteSettings Fire nav group to SL-77 six-item menu:");
for (const item of defaultFire.items) {
  console.log(`  ${item.label} → ${item.href}`);
}
console.log("transaction", mutateBody.transactionId);