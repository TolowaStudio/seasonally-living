// SL-105: unpublish stand-in tubs (reversible → reconditioning), upsert four generic floor slots, fix /pre-owned copy.
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-105-sanity.ts
//
import { PRE_OWNED_GENERIC_TUB_IMAGE } from "../src/lib/pre-owned-public.ts";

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

const SLOT_COPY = "Photos and full details in store — call (509) 667-8833";
const PHOTO_ALT = "Pre-owned hot tub in the Seasonally Living showroom";

function genericSlot(n: number) {
  const slug = `pre-owned-in-store-${n}`;
  return {
    _id: `preOwnedSpa-in-store-${n}`,
    _type: "preOwnedSpa" as const,
    title: "Pre-owned Hot Tub - In Store Now",
    slug: { _type: "slug", current: slug },
    status: "listed",
    sortOrder: n,
    listedDate: "2026-12-14",
    condition: SLOT_COPY,
    highlights: [SLOT_COPY],
    photos: [{ _key: `generic-${n}`, image: PRE_OWNED_GENERIC_TUB_IMAGE, alt: PHOTO_ALT }],
  };
}

const mutations = [
  ...STAND_IN_IDS.map((id) => ({ patch: { id, set: { status: "reconditioning" } } })),
  ...[1, 2, 3, 4].map((n) => ({ createOrReplace: genericSlot(n) })),
  {
    patch: {
      id: "page-pre-owned",
      set: {
        "points.lead":
          "Pre-owned spas move fast, especially in winter. Call us for pricing on what's here now, and the arrival alert is the best way to hear about new tubs first.",
        "hero.lead":
          "Every trade-in comes back through our own shop. It's inspected, repaired and cleaned before it goes on the floor. Browse what's here now and ask about any spa.",
      },
    },
  },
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