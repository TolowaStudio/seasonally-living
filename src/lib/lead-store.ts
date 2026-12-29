// Store of record for website leads (TS-4997): every valid submission is written to Twenty
// (object seasonallyLivingLead, API plural seasonallyLivingLeads) BEFORE any email is sent, so a mail outage
// can't lose a lead. No imports, so scripts/check-lead-store.ts can test it under plain node.
//
// Runtime env (server only, Phase -> Cloud Run env at deploy; never in the repo):
//   TWENTY_API_URL   e.g. https://crm.example.com (no trailing slash; the REST API lives under /rest)
//   TWENTY_API_KEY   a key of the client's OWN Twenty workspace (WORKSPACE_ID); any other workspace's key is refused
//
// The object's original fields (TOL-2921) are name, email, phone, source, sourceDetail, line, stage, bookedAt.
// scripts/twenty-add-lead-fields.ts creates the object and every field below. Until the extra ones exist, a write that Twenty
// rejects with 400 is retried with the original fields only and the details packed into sourceDetail,
// so nothing is lost while the data model catches up.

export type FormType = "VISIT" | "PRE_OWNED" | "SELL_TRADE" | "PRE_OWNED_ALERT" | "FEEDBACK" | "NOTE";
export type Line = "FIREPLACES" | "HOT_TUBS" | "POOLS" | "OTHER";
export type Source = "LIST_WAVE" | "GHOST_SEGMENT" | "SOCIAL" | "GOOGLE" | "ADS" | "BUILDER" | "WALK_IN";

type Touch = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
  landing?: string;
  referrer?: string;
  ts?: number;
};

export type LeadInput = {
  kind: "visit" | "note";
  feedback: boolean;
  interests: string[];
  name: string;
  email?: string | null;
  phone: string;
  message: string;
  when: string;
  unit: string;
  guide?: string;
  source: string; // the page the form was on (path, maybe with query)
  origin: string; // site origin, to make pageUrl absolute
  optIn: boolean;
  attribution: { first?: Touch; last?: Touch };
  rid: string;
  submittedAt: Date;
};

/** The Seasonally Living workspace on the shared Twenty instance (SL-139). Website leads go nowhere else. */
export const WORKSPACE_ID = "98343976-a3b9-4fba-800e-aa515dc2fd8f";

/**
 * The workspace a Twenty API key belongs to, from the key's own JWT claims. Twenty routes a request by this
 * claim and rejects a key whose signature doesn't match, so reading it here needs no verification or request.
 */
export function workspaceOfKey(key: string): string | undefined {
  try {
    const claims = JSON.parse(atob(key.trim().split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { workspaceId?: unknown };
    return typeof claims.workspaceId === "string" ? claims.workspaceId : undefined;
  } catch {
    return undefined;
  }
}

const SOURCES = ["LIST_WAVE", "GHOST_SEGMENT", "SOCIAL", "GOOGLE", "ADS", "BUILDER", "WALK_IN"] as const;

/** The TOL-2921 fields of seasonallyLivingLead (Twenty adds `name` itself). */
export const BASE_FIELDS = [
  { name: "source", type: "SELECT", label: "Source", options: SOURCES },
  { name: "line", type: "SELECT", label: "Line", options: ["FIREPLACES", "HOT_TUBS", "OUTDOOR_KITCHENS", "POOLS", "OTHER"] },
  { name: "stage", type: "SELECT", label: "Stage", options: ["NEW", "BOOKED", "CONSULTED", "SOLD", "LOST"] },
  { name: "email", type: "TEXT", label: "Email" },
  { name: "phone", type: "TEXT", label: "Phone" },
  { name: "sourceDetail", type: "TEXT", label: "Source detail" },
  { name: "bookedAt", type: "DATE_TIME", label: "Booked at" },
] as const;

/** The extra fields TS-4997 adds to seasonallyLivingLead. */
export const EXTENDED_FIELDS = [
  { name: "formType", type: "SELECT", label: "Form type", options: ["VISIT", "PRE_OWNED", "SELL_TRADE", "PRE_OWNED_ALERT", "FEEDBACK", "NOTE"] },
  { name: "message", type: "TEXT", label: "Message" },
  { name: "pageUrl", type: "TEXT", label: "Page URL" },
  { name: "interests", type: "TEXT", label: "Interests" },
  { name: "unit", type: "TEXT", label: "Pre-owned unit" },
  { name: "bestTime", type: "TEXT", label: "Best time" },
  { name: "utmSource", type: "TEXT", label: "UTM source" },
  { name: "utmMedium", type: "TEXT", label: "UTM medium" },
  { name: "utmCampaign", type: "TEXT", label: "UTM campaign" },
  { name: "utmTerm", type: "TEXT", label: "UTM term" },
  { name: "utmContent", type: "TEXT", label: "UTM content" },
  { name: "gclid", type: "TEXT", label: "Google click id" },
  { name: "firstTouch", type: "TEXT", label: "First touch" },
  { name: "lastTouch", type: "TEXT", label: "Last touch" },
  { name: "optIn", type: "BOOLEAN", label: "Note opt-in" },
  { name: "refId", type: "TEXT", label: "Website ref" },
  { name: "submittedAt", type: "DATE_TIME", label: "Submitted at" },
] as const;

/** Why leads can't be stored, or undefined when the store is ready. */
export function leadStoreProblem(): "not_configured" | "wrong_workspace" | undefined {
  const key = process.env.TWENTY_API_KEY?.trim();
  if (!process.env.TWENTY_API_URL?.trim() || !key) return "not_configured";
  return workspaceOfKey(key) === WORKSPACE_ID ? undefined : "wrong_workspace";
}

export const leadStoreConfigured = () => !leadStoreProblem();

export function formTypeOf(i: Pick<LeadInput, "kind" | "feedback" | "interests">): FormType {
  if (i.kind === "note") return "NOTE";
  if (i.feedback) return "FEEDBACK";
  if (i.interests.includes("pre-owned-supply")) return "SELL_TRADE";
  if (i.interests.includes("pre-owned-alert")) return "PRE_OWNED_ALERT";
  if (i.interests.includes("pre-owned")) return "PRE_OWNED";
  return "VISIT";
}

/** Interest ids -> the object's `line` select. First match wins, so a mixed note signup still gets one line. */
export function lineOf(interests: string[]): Line {
  for (const i of interests) {
    if (i === "hearth" || i === "venting") return "FIREPLACES";
    if (i === "hot-tub" || i === "swim-spa" || i.startsWith("pre-owned")) return "HOT_TUBS";
    if (i === "pool") return "POOLS";
  }
  return "OTHER";
}

/**
 * Source standard (docs/crm/source-standard.md), applied to the FIRST touch. No attribution at all leaves the
 * source empty on purpose, so it shows on the data-quality line instead of being guessed.
 */
export function sourceOf(first?: Touch): Source | undefined {
  if (!first) return undefined;
  const src = (first.utm_source || "").toLowerCase();
  const medium = (first.utm_medium || "").toLowerCase();
  const ref = (first.referrer || "").toLowerCase();
  const paid = ["cpc", "ppc", "paid", "paid_social", "paidsocial"].includes(medium);
  if (first.gclid || paid) return "ADS";
  if (src === "ghost" || src === "note") return "GHOST_SEGMENT";
  if (/^google\b/.test(src) || /(^|\.)google\./.test(ref)) return "GOOGLE";
  if (/facebook|instagram|tiktok|pinterest|youtube|^fb$|^ig$/.test(src) || /(facebook|instagram|tiktok|pinterest|youtube)\./.test(ref)) return "SOCIAL";
  if ((first.utm_campaign || "").toLowerCase().startsWith("wave-")) return "LIST_WAVE";
  if ((first.landing || "").startsWith("/builders") && src === "builder") return "BUILDER";
  return undefined;
}

export function describeTouch(t?: Touch): string {
  if (!t) return "";
  const bits = [
    t.utm_source && `source=${t.utm_source}`,
    t.utm_medium && `medium=${t.utm_medium}`,
    t.utm_campaign && `campaign=${t.utm_campaign}`,
    t.gclid && "gclid",
    t.fbclid && "fbclid",
    t.referrer && `ref=${t.referrer}`,
    t.landing && `landing=${t.landing}`,
  ].filter(Boolean);
  return bits.join(" ").slice(0, 500);
}

const clip = (s: string | undefined, n: number) => (s ? s.slice(0, n) : "");
const absolute = (origin: string, path: string) => (!path ? "" : /^https?:\/\//.test(path) ? path : `${origin.replace(/\/$/, "")}${path.startsWith("/") ? "" : "/"}${path}`);

/** The fields every version of the object has. */
export function coreRecord(i: LeadInput) {
  const type = formTypeOf(i);
  const first = i.attribution.first;
  return {
    name: clip(i.name || i.email || i.phone || "Website lead", 200),
    email: i.email || "",
    phone: i.phone,
    line: lineOf(i.interests),
    stage: "NEW",
    ...(sourceOf(first) ? { source: sourceOf(first) } : {}),
    sourceDetail: clip(
      [`form=${type}`, describeTouch(i.attribution.last) && `last: ${describeTouch(i.attribution.last)}`, `ref=${i.rid}`].filter(Boolean).join(" | "),
      1000,
    ),
  };
}

/** Core fields plus the TS-4997 extended fields. */
export function fullRecord(i: LeadInput) {
  const first = i.attribution.first ?? {};
  return {
    ...coreRecord(i),
    formType: formTypeOf(i),
    message: clip(i.message, 4000),
    pageUrl: clip(absolute(i.origin, i.source), 500),
    interests: i.interests.join(", ") + (i.guide ? ` (guide: ${i.guide})` : ""),
    unit: i.unit,
    bestTime: i.when,
    utmSource: first.utm_source ?? "",
    utmMedium: first.utm_medium ?? "",
    utmCampaign: first.utm_campaign ?? "",
    utmTerm: first.utm_term ?? "",
    utmContent: first.utm_content ?? "",
    gclid: first.gclid ?? "",
    firstTouch: describeTouch(i.attribution.first),
    lastTouch: describeTouch(i.attribution.last),
    optIn: i.optIn,
    refId: i.rid,
    submittedAt: i.submittedAt.toISOString(),
  };
}

/** Fallback when the extended fields don't exist yet: original fields only, details packed into sourceDetail. */
export function packedRecord(i: LeadInput) {
  const f = fullRecord(i);
  const detail = [
    f.sourceDetail,
    f.pageUrl && `page=${f.pageUrl}`,
    f.interests && `interests=${f.interests}`,
    f.unit && `unit=${f.unit}`,
    f.bestTime && `when=${f.bestTime}`,
    f.firstTouch && `first: ${f.firstTouch}`,
    `optIn=${f.optIn ? "yes" : "no"}`,
    `at=${f.submittedAt}`,
    f.message && `message: ${f.message}`,
  ].filter(Boolean).join(" | ");
  return { ...coreRecord(i), sourceDetail: clip(detail, 5000) };
}

export type StoreResult = { ok: boolean; id?: string; mode?: "full" | "packed"; status?: number; skipped?: boolean };

async function post(body: unknown): Promise<Response> {
  const base = process.env.TWENTY_API_URL!.trim().replace(/\/$/, "");
  return fetch(`${base}/rest/seasonallyLivingLeads`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.TWENTY_API_KEY!.trim()}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
}

/** The new record's id from Twenty's create response. The lead is already saved, so a surprise shape only warns. */
const idOf = async (res: Response, rid: string): Promise<string | undefined> => {
  let id: unknown;
  try {
    const j = (await res.json()) as { data?: Record<string, { id?: unknown } | undefined> };
    id = Object.values(j?.data ?? {})[0]?.id;
  } catch {
    id = undefined;
  }
  if (typeof id === "string" && id) return id;
  console.warn(JSON.stringify({ event: "lead.store_id_missing", rid, note: "Twenty create response had no data.<object>.id" }));
  return undefined;
};

/** Writes one lead. Never throws. Logs {"event":"lead.store_error"} on failure (TS-4978 alerts on it). */
export async function storeLead(i: LeadInput): Promise<StoreResult> {
  const problem = leadStoreProblem();
  if (problem === "not_configured") {
    if (process.env.NODE_ENV === "production") console.error(JSON.stringify({ event: "lead.store_error", rid: i.rid, code: problem }));
    return { ok: false, skipped: true };
  }
  if (problem) {
    console.error(JSON.stringify({ event: "lead.store_error", rid: i.rid, code: problem, note: "TWENTY_API_KEY is not a Seasonally Living workspace key; nothing sent" }));
    return { ok: false };
  }
  try {
    const res = await post(fullRecord(i));
    if (res.ok) return { ok: true, id: await idOf(res, i.rid), mode: "full" };
    // 400 = usually an extended field the object doesn't have yet. Retry with the original fields only.
    if (res.status === 400) {
      console.warn(JSON.stringify({ event: "lead.store_degraded", rid: i.rid, status: 400, note: "run scripts/twenty-add-lead-fields.ts" }));
      const retry = await post(packedRecord(i));
      if (retry.ok) return { ok: true, id: await idOf(retry, i.rid), mode: "packed" };
      console.error(JSON.stringify({ event: "lead.store_error", rid: i.rid, status: retry.status }));
      return { ok: false, status: retry.status };
    }
    console.error(JSON.stringify({ event: "lead.store_error", rid: i.rid, status: res.status }));
    return { ok: false, status: res.status };
  } catch (err) {
    console.error(JSON.stringify({ event: "lead.store_error", rid: i.rid, code: "fetch_failed", note: err instanceof Error ? err.message.slice(0, 120) : "unknown" }));
    return { ok: false };
  }
}
