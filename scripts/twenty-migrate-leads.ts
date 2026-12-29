// SL-139: copy seasonallyLivingLead records from the Tolowa workspace into the client's own workspace, then check
// the count. Copies only: the source is never changed. Safe to re-run: a record whose id is already there is left
// as it is (staff may have edited it), so a second run only picks up leads written since the first.
//
//   TWENTY_API_URL=... TWENTY_SOURCE_API_KEY=<Tolowa key> TWENTY_API_KEY=<client key> \
//     node --experimental-strip-types scripts/twenty-migrate-leads.ts [--apply]      # dry run without --apply
//
// Output carries counts and record ids only, never a name, email or phone.
import { fileURLToPath } from "node:url";
import { BASE_FIELDS, EXTENDED_FIELDS, WORKSPACE_ID, workspaceOfKey } from "../src/lib/lead-store.ts";

type Rec = Record<string, unknown> & { id: string };
const FIELDS = [...BASE_FIELDS, ...EXTENDED_FIELDS];
const COPIED = ["id", "createdAt", "name", ...FIELDS.map((f) => f.name)];
const DATES = new Set<string>(["createdAt", ...FIELDS.filter((f) => f.type === "DATE_TIME").map((f) => f.name)]);

const empty = (v: unknown) => v === null || v === undefined || v === "";
const same = (field: string, a: unknown, b: unknown) =>
  empty(a) || empty(b) ? empty(a) === empty(b) : DATES.has(field) ? Date.parse(String(a)) === Date.parse(String(b)) : a === b;

async function readAll(base: string, key: string): Promise<Map<string, Rec>> {
  const all = new Map<string, Rec>();
  let cursor = "";
  for (;;) {
    const res = await fetch(`${base}/rest/seasonallyLivingLeads?limit=60&depth=0${cursor ? `&starting_after=${encodeURIComponent(cursor)}` : ""}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`read: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const json = (await res.json()) as { data?: { seasonallyLivingLeads?: Rec[] }; pageInfo?: { hasNextPage?: boolean; endCursor?: string }; totalCount?: number };
    const page = json.data?.seasonallyLivingLeads;
    if (!page) throw new Error("read: response has no data.seasonallyLivingLeads");
    for (const r of page) all.set(r.id, r);
    if (!json.pageInfo?.hasNextPage) {
      if (typeof json.totalCount === "number" && json.totalCount !== all.size) throw new Error(`read: got ${all.size} of ${json.totalCount} records`);
      return all;
    }
    if (!json.pageInfo.endCursor || json.pageInfo.endCursor === cursor) throw new Error("read: paging did not advance");
    cursor = json.pageInfo.endCursor;
  }
}

export async function migrateLeads(o: { url: string; sourceKey: string; targetKey: string; apply: boolean; log?: (line: string) => void }) {
  const log = o.log ?? console.log;
  const base = o.url.trim().replace(/\/$/, "");
  if (workspaceOfKey(o.targetKey) !== WORKSPACE_ID) throw new Error(`target key is not a key of workspace ${WORKSPACE_ID}; nothing copied`);
  const from = workspaceOfKey(o.sourceKey);
  if (!from || from === WORKSPACE_ID) throw new Error("source key must belong to the old workspace; nothing copied");

  const source = await readAll(base, o.sourceKey.trim());
  // A dry run may come before the object exists (scripts/twenty-add-lead-fields.ts --apply creates it).
  const before = await readAll(base, o.targetKey.trim()).catch((err: Error) => {
    if (!o.apply && /object 'seasonallyLivingLeads' not found/.test(err.message)) return new Map<string, Rec>();
    throw err;
  });
  const todo = [...source.values()].filter((r) => !before.has(r.id));
  log(`source ${source.size}, already in client workspace ${source.size - todo.length}, to copy ${todo.length}`);
  if (!o.apply) {
    log("Dry run. Re-run with --apply.");
    return { ok: true, source: source.size, copied: 0, missing: todo.length, different: 0 };
  }

  for (const r of todo) {
    const res = await fetch(`${base}/rest/seasonallyLivingLeads`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${o.targetKey.trim()}` },
      body: JSON.stringify(Object.fromEntries(COPIED.filter((f) => !empty(r[f])).map((f) => [f, r[f]]))),
    });
    // The error body can echo the record, so only the status is logged.
    if (!res.ok) log(`FAILED ${res.status} ${r.id}`);
  }

  const after = await readAll(base, o.targetKey.trim());
  const missing = [...source.keys()].filter((id) => !after.has(id));
  const different = todo.filter((r) => after.has(r.id) && COPIED.some((f) => !same(f, r[f], after.get(r.id)![f])));
  for (const id of missing) log(`MISSING ${id}`);
  for (const r of different) log(`DIFFERENT ${r.id}: ${COPIED.filter((f) => !same(f, r[f], after.get(r.id)![f])).join(", ")}`);
  const ok = missing.length === 0 && different.length === 0;
  log(`${ok ? "count check passed" : "COUNT CHECK FAILED"}: ${source.size - missing.length} of ${source.size} source leads are in the client workspace (${after.size} there in total)`);
  return { ok, source: source.size, copied: todo.filter((r) => after.has(r.id)).length, missing: missing.length, different: different.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { TWENTY_API_URL: url, TWENTY_SOURCE_API_KEY: sourceKey, TWENTY_API_KEY: targetKey } = process.env;
  if (!url || !sourceKey || !targetKey) throw new Error("TWENTY_API_URL, TWENTY_SOURCE_API_KEY and TWENTY_API_KEY are required");
  const r = await migrateLeads({ url, sourceKey, targetKey, apply: process.argv.includes("--apply") });
  if (!r.ok) process.exitCode = 1;
}
