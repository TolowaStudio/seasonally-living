// SL-107: sync page-pre-owned line copy (no "price posted" claims) to Sanity production.
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-107-sanity.ts
//
import { LINES } from "../src/content/pages.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const token = process.env.SANITY_TOKEN;
if (!token) throw new Error("SANITY_TOKEN is required");

const preOwned = LINES.find((p) => p.pageId === "/pre-owned");
if (!preOwned) throw new Error("missing /pre-owned default in pages.ts");

const OLD_PATTERNS = [/price posted/i, /Open any spa for photos/i];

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

const doc = withKeys({ _id: "page-pre-owned", ...preOwned }) as { _id: string; _type: string };

const mutateRes = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ mutations: [{ createOrReplace: doc }] }),
});
const mutateBody = await mutateRes.json();
if (!mutateRes.ok) {
  console.error("Sanity mutate failed", mutateRes.status, JSON.stringify(mutateBody).slice(0, 800));
  process.exit(1);
}
console.log("SL-107 mutate ok:", mutateBody.transactionId);
console.log("  createOrReplace: page-pre-owned");

const verifyQuery = `*[_id == "page-pre-owned"][0]{
  "heroLead": hero.lead,
  "pointsLead": points.lead
}`;
const queryUrl = `https://${PROJECT}.api.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent(verifyQuery)}`;
const queryRes = await fetch(queryUrl, { headers: { Authorization: `Bearer ${token}` } });
const queryBody = (await queryRes.json()) as { result?: { heroLead?: string; pointsLead?: string } };
if (!queryRes.ok) {
  console.error("Sanity verify query failed", queryRes.status, JSON.stringify(queryBody).slice(0, 500));
  process.exit(1);
}

const heroLead = queryBody.result?.heroLead ?? "";
const pointsLead = queryBody.result?.pointsLead ?? "";
console.log("\nQuery-back page-pre-owned:");
console.log(`  hero.lead: ${heroLead}`);
console.log(`  points.lead: ${pointsLead}`);

let ok = true;
for (const text of [heroLead, pointsLead]) {
  for (const re of OLD_PATTERNS) {
    if (re.test(text)) {
      console.error(`\nFAIL: published copy still matches ${re}: ${text.slice(0, 120)}`);
      ok = false;
    }
  }
}
if (heroLead !== preOwned.hero.lead) {
  console.error("\nFAIL: hero.lead does not match code default");
  ok = false;
}
if (pointsLead !== preOwned.points.lead) {
  console.error("\nFAIL: points.lead does not match code default");
  ok = false;
}

if (!ok) process.exit(1);
console.log("\nSL-107 verify: ok (page-pre-owned matches code, no price-posted copy)");