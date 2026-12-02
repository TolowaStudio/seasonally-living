// TS-4996: bring live Sanity content in line with the claim rules in scripts/claims.ts.
// Sanity wins over the code defaults (src/lib/merge.ts), so fixing src/content alone does not change the live copy.
//
//   node --experimental-strip-types scripts/sanity-fix-claims.ts                 # dry run: prints every change, writes nothing
//   SANITY_TOKEN=... node --experimental-strip-types scripts/sanity-fix-claims.ts --apply
//
// It also sets siteSettings.founded to FOUNDED (src/content/settings.ts). Drafts are fixed too (with a token), so a
// later publish can't bring a claim back. Pre-owned spa documents are skipped: their prices are data, not copy.
import { FOUNDED } from "../src/content/settings.ts";
import { rewrite, violations } from "./claims.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-01-01/data`;
const token = process.env.SANITY_TOKEN;
const apply = process.argv.includes("--apply");
if (apply && !token) throw new Error("--apply needs SANITY_TOKEN (write access to project 83r23z7t)");

type Doc = { _id: string; _type: string; [k: string]: unknown };
type Change = { path: string; from: string; to: string; stillBanned: string[] };

/** Walks a document and returns every string field the rules change, with a Sanity patch path. */
export function changesIn(doc: Doc): Change[] {
  const out: Change[] = [];
  const visit = (v: unknown, path: string) => {
    if (typeof v === "string") {
      if (violations(v).length) {
        const to = rewrite(v);
        if (to !== v) out.push({ path, from: v, to, stillBanned: violations(to) });
      }
    } else if (Array.isArray(v)) {
      v.forEach((x, i) => visit(x, x && typeof x === "object" && "_key" in x ? `${path}[_key=="${(x as { _key: string })._key}"]` : `${path}[${i}]`));
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) visit(x, path ? `${path}.${k}` : k);
    }
  };
  visit(doc, "");
  return out;
}

async function main() {
  const query = encodeURIComponent(`*[!(_type match "system.*") && !(_type in ["preOwnedSpa", "sanity.imageAsset", "sanity.fileAsset"])]`);
  const res = await fetch(`${API}/query/${DATASET}?query=${query}${token ? "&perspective=raw" : ""}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`query failed: ${res.status} ${await res.text()}`);
  const docs = ((await res.json()) as { result: Doc[] }).result;

  const mutations: unknown[] = [];
  for (const doc of docs) {
    const changes = changesIn(doc);
    const set: Record<string, unknown> = Object.fromEntries(changes.map((c) => [c.path, c.to]));
    if ((doc._id === "siteSettings" || doc._id === "drafts.siteSettings") && doc.founded !== undefined && doc.founded !== FOUNDED) {
      set.founded = FOUNDED;
      changes.push({ path: "founded", from: String(doc.founded), to: String(FOUNDED), stillBanned: [] });
    }
    if (!changes.length) continue;
    console.log(`\n${doc._id} (${doc._type})`);
    for (const c of changes) {
      console.log(`  ${c.path}\n    - ${c.from}\n    + ${c.to || "(sentence removed)"}`);
      if (c.stillBanned.length) console.log(`    ! still banned after rewrite: ${c.stillBanned.join(", ")} (fix this one by hand in Studio)`);
    }
    mutations.push({ patch: { id: doc._id, set } });
  }

  console.log(`\n${mutations.length} document(s) to change out of ${docs.length} read.`);
  const leftover = mutations.length ? docs.flatMap((d) => changesIn(d)).filter((c) => c.stillBanned.length).length : 0;
  if (leftover) console.log(`${leftover} field(s) still need a hand edit after the rewrite (marked "!").`);
  if (!apply) return console.log("Dry run. Re-run with SANITY_TOKEN=... and --apply to write.");
  if (!mutations.length) return;
  const w = await fetch(`${API}/mutate/${DATASET}?returnIds=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ mutations }),
  });
  if (!w.ok) throw new Error(`mutate failed: ${w.status} ${await w.text()}`);
  console.log("Applied. Pages pick it up within about a minute (ISR revalidate 60s).");
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
