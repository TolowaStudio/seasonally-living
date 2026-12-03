// TS-4997: add the website-lead fields to Twenty's seasonallyLivingLead object (additive; removable in
// Settings > Data model). Safe to re-run: fields that already exist are skipped.
//
//   TWENTY_API_URL=https://... TWENTY_API_KEY=... node --experimental-strip-types scripts/twenty-add-lead-fields.ts           # dry run
//   TWENTY_API_URL=https://... TWENTY_API_KEY=... node --experimental-strip-types scripts/twenty-add-lead-fields.ts --apply
//
// The key needs metadata (admin) access. Until this runs, the site still saves every lead: it falls back to the
// original fields and packs the details into sourceDetail (src/lib/lead-store.ts).
import { EXTENDED_FIELDS } from "../src/lib/lead-store.ts";

const base = process.env.TWENTY_API_URL?.trim().replace(/\/$/, "");
const key = process.env.TWENTY_API_KEY?.trim();
if (!base || !key) throw new Error("TWENTY_API_URL and TWENTY_API_KEY are required");
const apply = process.argv.includes("--apply");
const headers = { "Content-Type": "application/json", Authorization: `Bearer ${key}` };

type Field = { name: string };
type Obj = { id: string; nameSingular: string; fields?: Field[] };

const res = await fetch(`${base}/rest/metadata/objects`, { headers });
if (!res.ok) throw new Error(`objects: ${res.status} ${await res.text()}`);
// Twenty versions differ: the list is either data.objects or data itself.
const json = (await res.json()) as { data?: { objects?: Obj[] } | Obj[] };
const objects: Obj[] = Array.isArray(json.data) ? json.data : (json.data?.objects ?? []);
const obj = objects.find((o) => o.nameSingular === "seasonallyLivingLead");
if (!obj) throw new Error("seasonallyLivingLead object not found");
const have = new Set((obj.fields ?? []).map((f) => f.name));

const COLORS = ["blue", "green", "orange", "purple", "red", "gray"];
for (const f of EXTENDED_FIELDS) {
  if (have.has(f.name)) {
    console.log(`skip   ${f.name} (exists)`);
    continue;
  }
  const body: Record<string, unknown> = { objectMetadataId: obj.id, type: f.type, name: f.name, label: f.label, isNullable: true };
  if ("options" in f) body.options = f.options.map((v, i) => ({ value: v, label: v.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()), position: i, color: COLORS[i % COLORS.length] }));
  if (!apply) {
    console.log(`create ${f.name} (${f.type})  [dry run]`);
    continue;
  }
  const r = await fetch(`${base}/rest/metadata/fields`, { method: "POST", headers, body: JSON.stringify(body) });
  console.log(`${r.ok ? "created" : `FAILED ${r.status}`} ${f.name}${r.ok ? "" : `: ${(await r.text()).slice(0, 200)}`}`);
}
if (!apply) console.log("\nDry run. Re-run with --apply to create the fields.");
