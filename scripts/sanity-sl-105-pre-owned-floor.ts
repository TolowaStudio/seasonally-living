// SL-105: unpublish the eight stand-in tubs and publish four honest generic "Call us" floor slots.
//
//   node --experimental-strip-types scripts/sanity-sl-105-pre-owned-floor.ts           # dry run
//   SANITY_TOKEN=... node --experimental-strip-types scripts/sanity-sl-105-pre-owned-floor.ts --apply
//
import { GENERIC_PRE_OWNED_TUB_ID } from "../src/lib/pre-owned-imagery.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-01-01/data`;
const token = process.env.SANITY_TOKEN;
const apply = process.argv.includes("--apply");
if (apply && !token) throw new Error("--apply needs SANITY_TOKEN (write access to project 83r23z7t)");

/** Stand-in documents that must leave the public floor (reversible: moved to reconditioning, not deleted). */
export const STAND_IN_IDS = [
  "preOwnedSpa-marble-six-seat",
  "preOwnedSpa-square-gray",
  "preOwnedSpa-deep-blue",
  "preOwnedSpa-white-family",
  "preOwnedSpa-backyard-round",
  "preOwnedSpa-compact-gray",
  "preOwnedSpa-tan-lounger",
  "preOwnedSpa-small-plug-and-play",
] as const;

const TEASER = "Photos and full details in store — call (509) 667-8833";

export const GENERIC_SLOTS = [1, 2, 3, 4].map((n) => ({
  _id: `preOwnedSpa-in-store-${n}`,
  _type: "preOwnedSpa" as const,
  title: "Pre-owned Hot Tub - In Store Now",
  slug: { _type: "slug" as const, current: `pre-owned-in-store-${n}` },
  status: "listed" as const,
  sortOrder: n,
  listedDate: new Date().toISOString().slice(0, 10),
  highlights: [TEASER],
  condition: TEASER,
  photos: [
    {
      _key: `generic-${n}`,
      image: GENERIC_PRE_OWNED_TUB_ID,
      alt: "Pre-owned hot tub in the Seasonally Living showroom",
    },
  ],
}));

async function query<T>(q: string): Promise<T> {
  const res = await fetch(`${API}/query/${DATASET}?query=${encodeURIComponent(q)}${token ? "&perspective=raw" : ""}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`query failed: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { result: T }).result;
}

async function main() {
  const listed = await query<{ _id: string; title: string; status: string }[]>(
    `*[_type == "preOwnedSpa" && status in ["listed","reserved","available","pending"]]{_id,title,status}`,
  );
  console.log(`Currently on the public floor: ${listed.length}`);
  for (const row of listed) console.log(`  ${row._id} (${row.status}) ${row.title}`);

  const mutations: unknown[] = [
    ...STAND_IN_IDS.map((id) => ({
      patch: {
        id,
        set: { status: "reconditioning" },
        unset: ["price"],
      },
    })),
    ...GENERIC_SLOTS.map((doc) => ({
      createOrReplace: {
        ...doc,
        price: undefined,
      },
    })),
  ];

  console.log(`\nPlan: unpublish ${STAND_IN_IDS.length} stand-ins -> reconditioning; upsert ${GENERIC_SLOTS.length} generic listed slots.`);
  for (const s of GENERIC_SLOTS) console.log(`  ${s._id} -> /pre-owned/${s.slug.current}`);

  if (!apply) return console.log("\nDry run. Re-run with SANITY_TOKEN=... and --apply to write.");

  const w = await fetch(`${API}/mutate/${DATASET}?returnIds=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ mutations }),
  });
  if (!w.ok) throw new Error(`mutate failed: ${w.status} ${await w.text()}`);
  console.log("Applied. ISR picks up within about a minute.");
}

if (import.meta.url === `file://${process.argv[1]}`) await main();