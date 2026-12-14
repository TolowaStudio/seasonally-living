// SL-107: patch only hero.lead and points.lead on page-pre-owned (no createOrReplace).
//
//   SANITY_TOKEN=... node --experimental-strip-types scripts/apply-sl-107-sanity.ts
//
import { LINES } from "../src/content/pages.ts";

const PROJECT = "83r23z7t";
const DATASET = "production";
const DOC_ID = "page-pre-owned";
const token = process.env.SANITY_TOKEN;
if (!token) throw new Error("SANITY_TOKEN is required");

const preOwned = LINES.find((p) => p.pageId === "/pre-owned");
if (!preOwned) throw new Error("missing /pre-owned default in pages.ts");

const OLD_PATTERNS = [/price posted/i, /Open any spa for photos/i];

const INTENDED: Record<string, string> = {
  "hero.lead": preOwned.hero.lead,
  "points.lead": preOwned.points.lead,
};

const PATCH_PATHS = Object.keys(INTENDED);

function authHeaders(): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

async function queryDoc(): Promise<Record<string, unknown>> {
  const q = `*[_id == $id][0]`;
  const url = `https://${PROJECT}.api.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent(q)}&$id=${encodeURIComponent(JSON.stringify(DOC_ID))}`;
  const res = await fetch(url, { headers: authHeaders() });
  const body = (await res.json()) as { result?: Record<string, unknown> };
  if (!res.ok) {
    console.error("Sanity query failed", res.status, JSON.stringify(body).slice(0, 500));
    process.exit(1);
  }
  if (!body.result?._id) {
    console.error(`missing ${DOC_ID} in ${DATASET}`);
    process.exit(1);
  }
  return body.result;
}

function stripMeta(doc: Record<string, unknown>): Record<string, unknown> {
  const rest = { ...doc };
  delete rest._rev;
  delete rest._updatedAt;
  delete rest._createdAt;
  return rest;
}

function getAtPath(doc: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = doc;
  for (const p of parts) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

function hasOffending(text: string): boolean {
  return OLD_PATTERNS.some((re) => re.test(text));
}

/** Collect dotted paths to string leaves (skip Sanity meta keys). */
function walkStrings(obj: unknown, prefix: string, out: { path: string; value: string }[]): void {
  if (typeof obj === "string") {
    out.push({ path: prefix, value: obj });
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) walkStrings(obj[i], `${prefix}[${i}]`, out);
    return;
  }
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (k.startsWith("_")) continue;
      const next = prefix ? `${prefix}.${k}` : k;
      walkStrings(v, next, out);
    }
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function applyIntendedToSnapshot(doc: Record<string, unknown>, set: Record<string, string>): Record<string, unknown> {
  const out = structuredClone(stripMeta(doc)) as Record<string, unknown>;
  for (const [path, value] of Object.entries(set)) {
    const parts = path.split(".");
    let cur: Record<string, unknown> = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i]!;
      const next = cur[key];
      if (!next || typeof next !== "object" || Array.isArray(next)) {
        cur[key] = {};
      }
      cur = cur[key] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]!] = value;
  }
  return out;
}

const before = await queryDoc();

const offendingElsewhere: string[] = [];
const stringLeaves: { path: string; value: string }[] = [];
walkStrings(stripMeta(before), "", stringLeaves);
for (const { path, value } of stringLeaves) {
  if (!hasOffending(value)) continue;
  if (!PATCH_PATHS.includes(path)) offendingElsewhere.push(`${path}: ${value.slice(0, 80)}`);
}

if (offendingElsewhere.length > 0) {
  console.error("FAIL: offending copy outside patch targets (fix manually or extend script):");
  for (const line of offendingElsewhere) console.error(`  ${line}`);
  process.exit(1);
}

const patchSet: Record<string, string> = {};
for (const path of PATCH_PATHS) {
  const current = String(getAtPath(before, path) ?? "");
  const intended = INTENDED[path]!;
  if (current === intended) continue;
  if (hasOffending(current)) {
    patchSet[path] = intended;
    continue;
  }
  console.log(`SL-107: skip ${path} (differs from code default but has no offending copy; preserving Studio edit)`);
}

if (Object.keys(patchSet).length === 0) {
  console.log("SL-107 already applied: hero.lead and points.lead need no patch");
  for (const path of PATCH_PATHS) {
    const v = String(getAtPath(before, path) ?? "");
    if (hasOffending(v)) {
      console.error(`FAIL: ${path} still matches offending pattern: ${v.slice(0, 120)}`);
      process.exit(1);
    }
  }
  process.exit(0);
}

console.log("SL-107 patch fields:");
for (const [path, value] of Object.entries(patchSet)) {
  console.log(`  ${path} → ${value.slice(0, 100)}${value.length > 100 ? "…" : ""}`);
}

const expectedAfter = applyIntendedToSnapshot(before, patchSet);

const mutateRes = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...authHeaders() },
  body: JSON.stringify({
    mutations: [{ patch: { id: DOC_ID, set: patchSet } }],
  }),
});
const mutateBody = await mutateRes.json();
if (!mutateRes.ok) {
  console.error("Sanity mutate failed", mutateRes.status, JSON.stringify(mutateBody).slice(0, 800));
  process.exit(1);
}
console.log("SL-107 mutate ok:", mutateBody.transactionId);

const after = await queryDoc();

let ok = true;
for (const path of PATCH_PATHS) {
  const v = String(getAtPath(after, path) ?? "");
  const intended = INTENDED[path]!;
  if (path in patchSet) {
    if (v !== intended) {
      console.error(`FAIL: ${path} is "${v.slice(0, 120)}" expected code default`);
      ok = false;
    }
  }
  if (hasOffending(v)) {
    console.error(`FAIL: ${path} still has offending copy`);
    ok = false;
  }
}

if (!deepEqual(stripMeta(after), expectedAfter)) {
  console.error("FAIL: document changed outside patched fields");
  ok = false;
}

if (!ok) process.exit(1);
console.log("\nSL-107 verify: ok (targeted patch only, no collateral changes)");