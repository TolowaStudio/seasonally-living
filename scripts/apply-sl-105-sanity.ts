// SL-105: unpublish 8 stand-in tubs (reversible → intake) and create 4 generic "Call us" floor slots.
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-105-sanity.ts
//
const PROJECT = "83r23z7t";
const DATASET = "production";
const token = process.env.SANITY_TOKEN;
if (!token) throw new Error("SANITY_TOKEN is required");

const STAND_IN_IDS = [
  "preOwnedSpa-marble-six-seat",
  "preOwnedSpa-compact-gray",
  "preOwnedSpa-tan-lounger",
  "preOwnedSpa-white-family",
  "preOwnedSpa-square-gray",
  "preOwnedSpa-backyard-round",
  "preOwnedSpa-deep-blue",
  "preOwnedSpa-small-plug-and-play",
] as const;

const GENERIC_IMAGE = "seasonally-living/pre-owned/generic-tub";
const PHOTO_ALT =
  "Illustration of a pre-owned hot tub at Seasonally Living — photos of the actual spa are in store";

const HIGHLIGHTS = [
  "One of the pre-owned spas on our floor right now",
  "Photos and full details in store — call (509) 667-8833",
] as const;

let n = 0;
function withKeys(v: unknown): unknown {
  if (Array.isArray(v))
    return v.map((x) => (x && typeof x === "object" && !Array.isArray(x) ? { _key: `k${(n++).toString(36)}`, ...(withKeys(x) as object) } : withKeys(x)));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)]));
  return v;
}

function genericSlot(slot: 1 | 2 | 3 | 4) {
  return {
    _id: `preOwnedSpa-generic-slot-${slot}`,
    _type: "preOwnedSpa",
    title: `Pre-owned Hot Tub ${slot} — In Store Now`,
    slug: { _type: "slug", current: `pre-owned-hot-tub-${slot}` },
    status: "listed",
    listedDate: "2026-12-14",
    sortOrder: slot,
    photos: [{ image: GENERIC_IMAGE, alt: PHOTO_ALT }],
    highlights: [...HIGHLIGHTS],
  };
}

const mutations = [
  ...STAND_IN_IDS.map((id) => ({ patch: { id, set: { status: "intake" } } })),
  ...( [1, 2, 3, 4] as const).map((slot) => ({ createIfNotExists: withKeys(genericSlot(slot)) })),
];

const mutateRes = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ mutations }),
});
const mutateBody = await mutateRes.json();
if (!mutateRes.ok) {
  console.error("Sanity mutate failed", mutateRes.status, JSON.stringify(mutateBody).slice(0, 800));
  process.exit(1);
}
console.log("SL-105 mutate ok:", mutateBody.transactionId);
console.log(`  intake: ${STAND_IN_IDS.length} stand-ins`);
console.log("  createIfNotExists: 4 generic floor slots");

const verifyQuery = `{
  "floor": *[_type == "preOwnedSpa" && status in ["listed", "reserved"]] | order(sortOrder asc) { _id, title, "slug": slug.current, status, price },
  "standInsOnFloor": *[_type == "preOwnedSpa" && _id in $standInIds && status in ["listed", "reserved"]] { _id }
}`;
const queryUrl = `https://${PROJECT}.api.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent(verifyQuery)}&$standInIds=${encodeURIComponent(JSON.stringify([...STAND_IN_IDS]))}`;
const queryRes = await fetch(queryUrl, { headers: { Authorization: `Bearer ${token}` } });
const queryBody = (await queryRes.json()) as {
  result?: { floor?: { _id: string; title: string; slug: string; status: string; price?: number }[]; standInsOnFloor?: { _id: string }[] };
};
if (!queryRes.ok) {
  console.error("Sanity verify query failed", queryRes.status, JSON.stringify(queryBody).slice(0, 500));
  process.exit(1);
}

const floor = queryBody.result?.floor ?? [];
const standInsOnFloor = queryBody.result?.standInsOnFloor ?? [];

console.log("\nQuery-back (listed/reserved on floor):");
for (const row of floor) {
  console.log(`  ${row._id}  ${row.slug}  status=${row.status}  price=${row.price ?? "(none)"}`);
}

let ok = true;
if (floor.length !== 4) {
  console.error(`\nFAIL: expected exactly 4 listed/reserved spas, got ${floor.length}`);
  ok = false;
}
if (standInsOnFloor.length > 0) {
  console.error(`\nFAIL: stand-in IDs still on floor: ${standInsOnFloor.map((x) => x._id).join(", ")}`);
  ok = false;
}
for (const id of STAND_IN_IDS) {
  if (floor.some((x) => x._id === id)) {
    console.error(`\nFAIL: stand-in ${id} still listed/reserved`);
    ok = false;
  }
}

if (!ok) process.exit(1);
console.log("\nSL-105 verify: ok (4 floor slots, no stand-ins on floor)");