// Push SL-78 /venting page to Sanity production.
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-78-sanity.ts
//
import { VENTING } from "../src/content/venting-page.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const token = process.env.SANITY_TOKEN;
if (!token) throw new Error("SANITY_TOKEN is required");

let n = 0;
function withKeys(v: unknown): unknown {
  if (Array.isArray(v))
    return v.map((x) => (x && typeof x === "object" && !Array.isArray(x) ? { _key: `k${(n++).toString(36)}`, ...(withKeys(x) as object) } : withKeys(x)));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)]));
  return v;
}

const docs = [{ _id: "page-venting", ...VENTING }].map((d) => withKeys(d) as { _id: string; _type: string });

const res = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ mutations: docs.map((d) => ({ createOrReplace: d })) }),
});
const body = await res.json();
if (!res.ok) {
  console.error("Sanity mutate failed", res.status, JSON.stringify(body).slice(0, 500));
  process.exit(1);
}
console.log(`createOrReplace: ${docs.length} documents`);
for (const d of docs) console.log(`  ${d._id} (${d._type})`);
console.log("transaction", body.transactionId);