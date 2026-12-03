// TS-5174: load runtime secrets from Phase when the container starts, so the keys are never stored in the
// Cloud Run revision (where anyone with run.services.get can read plain env vars). Phase only, no Secret Manager.
// Plain Node, no dependencies: it runs before the Next server and is copied into the image beside server.js.

export const PHASE_API = "https://api.phase.dev";

/** Phase CLI tokens look like pss_service:v2:<token>:<extra>; the REST API wants the token part. */
export function phaseAuth(token) {
  const t = String(token).trim();
  const parts = t.split(":");
  if (parts[0] === "pss_service" && parts.length >= 3) return `Bearer ServiceAccount ${parts[2]}`;
  if (parts[0] === "pss_user" && parts.length >= 3) return `Bearer User ${parts[2]}`;
  return `Bearer ServiceAccount ${t}`;
}

const NAME = /^[A-Z][A-Z0-9_]*$/;

/**
 * PHASE_SECRET_MAP is JSON (no values, only where to find them):
 * [{"name":"BREVO_API_KEY","app_id":"<uuid>","env":"Production","path":"/","key":"brevo-api-key"}, ...]
 * Returns { entries, errors }. A bad entry is reported and skipped, never guessed.
 */
export function parseMap(raw) {
  const errors = [];
  if (!raw || !String(raw).trim()) return { entries: [], errors: ["PHASE_SECRET_MAP is empty"] };
  let list;
  try { list = JSON.parse(raw); } catch { return { entries: [], errors: ["PHASE_SECRET_MAP is not valid JSON"] }; }
  if (!Array.isArray(list)) return { entries: [], errors: ["PHASE_SECRET_MAP must be a JSON array"] };
  const entries = [];
  const seen = new Set();
  list.forEach((e, i) => {
    const ok = e && typeof e === "object"
      && typeof e.name === "string" && NAME.test(e.name)
      && typeof e.app_id === "string" && e.app_id.trim()
      && typeof e.env === "string" && e.env.trim()
      && typeof e.key === "string" && e.key.trim()
      && (e.path === undefined || (typeof e.path === "string" && e.path.startsWith("/")));
    if (!ok) { errors.push(`PHASE_SECRET_MAP[${i}] is missing name, app_id, env or key`); return; }
    if (seen.has(e.name)) { errors.push(`PHASE_SECRET_MAP names ${e.name} twice`); return; }
    seen.add(e.name);
    entries.push({ name: e.name, app_id: e.app_id.trim(), env: e.env.trim(), path: e.path || "/", key: e.key.trim() });
  });
  return { entries, errors };
}

/** Pick the one secret for this key out of a Phase response. Throws on any shape it does not understand. */
export function pickValue(body, entry) {
  const list = Array.isArray(body) ? body : body && typeof body === "object" && Array.isArray(body.data) ? body.data : null;
  if (!list) throw new Error("unexpected response");
  const want = entry.key.toUpperCase();
  const hits = list.filter((s) => s && typeof s === "object" && typeof s.key === "string" && s.key.toUpperCase() === want
    && (typeof s.path !== "string" || s.path === entry.path));
  if (hits.length === 0) return null;
  if (hits.length > 1) throw new Error("more than one secret matches");
  const v = hits[0].value;
  if (typeof v !== "string") throw new Error("secret has no readable value (is server-side encryption on for this app?)");
  return v;
}

function secretsUrl(base, e) {
  const q = new URLSearchParams({ app_id: e.app_id, env: e.env, path: e.path, key: e.key });
  return `${base}/v1/secrets/?${q}`;
}

async function fetchOne(e, { auth, fetchImpl, base, timeoutMs }) {
  // A GET is safe to repeat, so a dropped or cut-off read gets one retry. An HTTP error does not.
  for (let attempt = 1; attempt <= 2; attempt++) {
    let res;
    try {
      res = await fetchImpl(secretsUrl(base, e), {
        headers: { Authorization: auth, Accept: "application/json", "User-Agent": "seasonally-living-boot/1.0" },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (attempt < 2) continue;
      throw new Error(`request failed (${err && err.name ? err.name : "error"})`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    let body;
    try { body = await res.json(); } catch {
      if (attempt < 2) continue;
      throw new Error("response was not JSON");
    }
    return pickValue(body, e);
  }
  throw new Error("unreachable");
}

/**
 * Fetch every mapped secret and set it on `env`. Never logs or returns a value: the result holds names only.
 * A key that cannot be loaded is left unset, so /api/health reports that check as false.
 */
export async function loadPhaseSecrets({ token, entries, env, fetchImpl = globalThis.fetch, base = PHASE_API, timeoutMs = 10000 }) {
  const auth = phaseAuth(token);
  const loaded = [];
  const missing = [];
  await Promise.all(entries.map(async (e) => {
    try {
      const v = await fetchOne(e, { auth, fetchImpl, base, timeoutMs });
      if (v === null || v.trim() === "") { missing.push({ name: e.name, reason: "not found in Phase" }); return; }
      env[e.name] = v;
      loaded.push(e.name);
    } catch (err) {
      missing.push({ name: e.name, reason: err instanceof Error ? err.message : "error" });
    }
  }));
  loaded.sort();
  missing.sort((a, b) => a.name.localeCompare(b.name));
  return { loaded, missing };
}
