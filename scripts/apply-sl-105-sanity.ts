// SL-105: unpublish stand-in tubs, publish four generic “Call us” floor slots, fix /pre-owned page copy.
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
  "preOwnedSpa-square-gray",
  "preOwnedSpa-deep-blue",
  "preOwnedSpa-white-family",
  "preOwnedSpa-backyard-round",
  "preOwnedSpa-compact-gray",
  "preOwnedSpa-tan-lounger",
  "preOwnedSpa-small-plug-and-play",
] as const;

const SLOT_COPY = "Photos and full details in store — call (509) 667-8833";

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
    photos: [
      {
        _key: `generic-${n}`,
        image: PRE_OWNED_GENERIC_TUB_IMAGE,
        alt: "Pre-owned hot tub in the Seasonally Living showroom",
      },
    ],
  };
}

const mutations: { patch?: object; createOrReplace?: object }[] = [
  ...STAND_IN_IDS.map((id) => ({
    patch: { id, set: { status: "reconditioning" } },
  })),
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

const res = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ mutations }),
});
const body = await res.json();
if (!res.ok) {
  console.error("Sanity mutate failed", res.status, JSON.stringify(body).slice(0, 800));
  process.exit(1);
}
console.log(`SL-105: ${STAND_IN_IDS.length} stand-ins -> reconditioning, 4 generic slots upserted, page-pre-owned copy patched`);
console.log("transaction", body.transactionId);