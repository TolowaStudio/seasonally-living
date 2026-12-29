// TS-4997 / SL-139: create the seasonallyLivingLead object and its website-lead fields in the client's Twenty
// workspace (additive; removable in Settings > Data model). Safe to re-run: what already exists is skipped.
//
//   TWENTY_API_URL=https://... TWENTY_API_KEY=... node --experimental-strip-types scripts/twenty-add-lead-fields.ts           # dry run
//   TWENTY_API_URL=https://... TWENTY_API_KEY=... node --experimental-strip-types scripts/twenty-add-lead-fields.ts --apply
//
// The key needs metadata (admin) access and must be a Seasonally Living workspace key. If the extra fields are
// missing, the site still saves every lead: it packs the details into sourceDetail (src/lib/lead-store.ts).
import { BASE_FIELDS, EXTENDED_FIELDS, WORKSPACE_ID, workspaceOfKey } from "../src/lib/lead-store.ts";

const base = process.env.TWENTY_API_URL?.trim().replace(/\/$/, "");
const key = process.env.TWENTY_API_KEY?.trim();
if (!base || !key) throw new Error("TWENTY_API_URL and TWENTY_API_KEY are required");
if (workspaceOfKey(key) !== WORKSPACE_ID) throw new Error(`TWENTY_API_KEY is not a key of workspace ${WORKSPACE_ID}; nothing changed`);
const apply = process.argv.includes("--apply");
const headers = { "Content-Type": "application/json", Authorization: `Bearer ${key}` };

type Obj = { id: string; nameSingular: string; fields?: { name: string }[] };

async function findLead(): Promise<Obj | undefined> {
  const res = await fetch(`${base}/rest/metadata/objects?limit=200`, { headers });
  if (!res.ok) throw new Error(`objects: ${res.status} ${await res.text()}`);
  // Twenty versions differ: the list is either data.objects or data itself.
  const json = (await res.json()) as { data?: { objects?: Obj[] } | Obj[] };
  const objects: Obj[] = Array.isArray(json.data) ? json.data : (json.data?.objects ?? []);
  return objects.find((o) => o.nameSingular === "seasonallyLivingLead");
}

let obj = await findLead();
if (!obj && apply) {
  const r = await fetch(`${base}/rest/metadata/objects`, {
    method: "POST",
    headers,
    body: JSON.stringify({ nameSingular: "seasonallyLivingLead", namePlural: "seasonallyLivingLeads", labelSingular: "Website lead", labelPlural: "Website leads", icon: "IconInbox" }),
  });
  if (!r.ok) throw new Error(`create object: ${r.status} ${(await r.text()).slice(0, 200)}`);
  console.log("created object seasonallyLivingLead");
  obj = await findLead();
  if (!obj) throw new Error("object was created but is not listed yet; re-run");
} else if (!obj) {
  console.log("create object seasonallyLivingLead  [dry run]");
}
const have = new Set((obj?.fields ?? []).map((f) => f.name));

const COLORS = ["blue", "green", "orange", "purple", "red", "gray"];
const LABELS: Record<string, string> = { BOOKED: "Booked visit" };
let failed = 0;
for (const f of [...BASE_FIELDS, ...EXTENDED_FIELDS]) {
  if (have.has(f.name)) {
    console.log(`skip   ${f.name} (exists)`);
    continue;
  }
  if (!apply) {
    console.log(`create ${f.name} (${f.type})  [dry run]`);
    continue;
  }
  const body: Record<string, unknown> = { objectMetadataId: obj!.id, type: f.type, name: f.name, label: f.label, isNullable: true };
  if ("options" in f) body.options = f.options.map((v, i) => ({ value: v, label: LABELS[v] ?? v.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()), position: i, color: COLORS[i % COLORS.length] }));
  const r = await fetch(`${base}/rest/metadata/fields`, { method: "POST", headers, body: JSON.stringify(body) });
  console.log(`${r.ok ? "created" : `FAILED ${r.status}`} ${f.name}${r.ok ? "" : `: ${(await r.text()).slice(0, 200)}`}`);
  // Stop at the first failure and go slowly: each new field migrates a table on the instance every workspace
  // shares, and it answered 502 for several minutes during an unpaced run (2026-12-29).
  if (!r.ok) {
    failed++;
    break;
  }
  await new Promise((done) => setTimeout(done, 5000));
  const health = await fetch(`${base}/healthz`);
  if (!health.ok) {
    console.log(`FAILED health ${health.status} after ${f.name}; wait for Twenty to recover, then re-run`);
    failed++;
    break;
  }
}
if (!apply) console.log("\nDry run. Re-run with --apply.");
if (failed) process.exitCode = 1;
