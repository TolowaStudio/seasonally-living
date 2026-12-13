// Run: node --experimental-strip-types scripts/check-lead-conversion-tracking.ts   (SL-48)
// Runtime checks: shared event id, Meta mocked, trackConversion no-op without env, /api/lead -> CAPI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const trackingSrc = read("src/components/Tracking.tsx");
assert.doesNotMatch(trackingSrc, /MutationObserver/, "form success must not use a DOM observer");

const lp = read("src/app/lp/[campaign]/page.tsx");
assert.match(lp, /pool-planning-2027[\s\S]*ctaLabel/);
assert.match(lp, /successTitle/);
assert.match(read("src/app/api/lead/route.ts"), /dispatchLeadMetaCapi\(/);

const {
  dispatchLeadMetaCapi,
} = await import("../src/lib/lead-meta-dispatch.ts");
const {
  leadMetaPayload,
  noteLeadConversionAfterSuccess,
  visitLeadConversionAfterSuccess,
} = await import("../src/lib/lead-conversion-flow.ts");
const { sendMetaLead } = await import("../src/lib/meta-capi.ts");

// Shared event id in the lead POST body and conversion fan-out (success path only).
const sharedId = "evt-client-42";
const payload = leadMetaPayload(sharedId, "fb.1.1.2");
assert.equal(payload.eventId, sharedId);
const ok = visitLeadConversionAfterSuccess({
  ok: true,
  success: true,
  eventId: sharedId,
  interest: "pool",
  path: "/lp/pool-planning-2027",
  noteOptIn: false,
});
assert.equal(ok?.props.event_id, sharedId);
assert.equal(visitLeadConversionAfterSuccess({ ok: false, success: false, eventId: sharedId, interest: "pool", path: "/" }), null);
assert.equal(
  visitLeadConversionAfterSuccess({ ok: true, success: false, eventId: sharedId, interest: "pool", path: "/" }),
  null,
  "failed submit must not schedule a conversion",
);
const note = noteLeadConversionAfterSuccess({
  ok: true,
  success: true,
  eventId: sharedId,
  interests: ["pool"],
  path: "/note",
});
assert.equal(note?.props.event_id, sharedId);
const sell = visitLeadConversionAfterSuccess({
  ok: true,
  success: true,
  eventId: sharedId,
  interest: "pre-owned-supply",
  path: "/pre-owned/sell",
});
assert.equal(sell?.name, "preowned_inquiry");

// dispatchLeadMetaCapi -> Graph receives the same event_id (Meta mocked).
let fetchCalls = 0;
const graphBodies: Record<string, unknown>[] = [];
const realFetch = globalThis.fetch;
delete process.env.META_CAPI_TOKEN;
delete process.env.NEXT_PUBLIC_META_PIXEL_ID;

globalThis.fetch = (async () => {
  fetchCalls++;
  return new Response("{}", { status: 200 });
}) as typeof fetch;
assert.deepEqual(await sendMetaLead({ eventId: "x", email: "a@b.co" }), { sent: false, reason: "not configured" });
assert.equal(fetchCalls, 0, "meta CAPI must not call Graph without env");

process.env.META_CAPI_TOKEN = "test-token";
process.env.NEXT_PUBLIC_META_PIXEL_ID = "1234567890";
fetchCalls = 0;
graphBodies.length = 0;
globalThis.fetch = (async (_url, init) => {
  fetchCalls++;
  graphBodies.push(JSON.parse(String(init?.body)));
  return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
}) as typeof fetch;

assert.equal(
  dispatchLeadMetaCapi({
    feedback: false,
    kind: "visit",
    rawEventId: "evt-route-77",
    rawFbp: "fb.1.1.2",
    rawFbc: undefined,
    email: "pat@example.com",
    phone: "",
    base: "https://www.seasonallyliving.com",
    source: "/visit?utm_source=google",
    interests: ["hot-tub"],
    userAgent: "test-agent",
    clientIp: "203.0.113.10",
  }),
  "evt-route-77",
);
await new Promise((r) => setTimeout(r, 50));
assert.equal((graphBodies[0]?.data as { event_id?: string }[])?.[0]?.event_id, "evt-route-77");
assert.equal(dispatchLeadMetaCapi({
  feedback: true,
  kind: "visit",
  rawEventId: "evt-feedback",
  rawFbp: undefined,
  rawFbc: undefined,
  email: "x@y.co",
  phone: "",
  base: "https://www.seasonallyliving.com",
  source: "/review",
  interests: ["feedback"],
  userAgent: null,
  clientIp: "1.1.1.1",
}), undefined);

// trackConversion is a no-op for third-party tags when no NEXT_PUBLIC_* env is set.
delete process.env.META_CAPI_TOKEN;
delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
delete process.env.NEXT_PUBLIC_GA4_ID;
delete process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
const gtagCalls: unknown[][] = [];
const fbqCalls: unknown[][] = [];
const posthogCaptures: unknown[][] = [];
const { trackConversionOnWindow } = await import("../src/lib/conversion-fanout.ts");
const mockWin = {
  location: { pathname: "/visit" },
  gtag: (...a: unknown[]) => void gtagCalls.push(a),
  fbq: (...a: unknown[]) => void fbqCalls.push(a),
  posthog: { capture: (...a: unknown[]) => void posthogCaptures.push(a) },
};
assert.equal(trackConversionOnWindow("lead_submitted", { event_id: "evt-tags-off", interest: "hot-tub" }, mockWin), "evt-tags-off");
assert.equal(gtagCalls.length, 0, "gtag must not run when tag env is unset");
assert.equal(fbqCalls.length, 0, "fbq must not run when tag env is unset");
assert.equal(posthogCaptures.length, 0, "posthog must not run when tag env is unset");

globalThis.fetch = realFetch;

console.log("ok: lead conversion tracking (runtime event id, Meta mocked, route dispatch, tags off without env)");