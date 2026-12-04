// Run: node --experimental-strip-types scripts/check-lead-conversion-tracking.ts   (SL-48)
// Lead forms share one conversion event id with Meta CAPI; tags stay off without env.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

// 1. Wiring: forms use lib/track; Tracking.tsx no longer watches form success in the DOM.
const leadForm = read("src/components/LeadForm.tsx");
const noteForm = read("src/components/NoteForm.tsx");
const tracking = read("src/components/Tracking.tsx");
const route = read("src/app/api/lead/route.ts");
const lp = read("src/app/lp/[campaign]/page.tsx");

assert.match(leadForm, /from "@\/lib\/track"/);
assert.match(noteForm, /from "@\/lib\/track"/);
assert.match(leadForm, /newConversionEventId\(\)/);
assert.match(leadForm, /eventId/);
assert.match(leadForm, /getMetaBrowserIds\(\)/);
assert.match(leadForm, /trackConversion\([^)]+\{[\s\S]*event_id: eventId/);
assert.match(noteForm, /event_id: eventId/);
assert.doesNotMatch(tracking, /MutationObserver/, "form success must not use a DOM observer");
assert.match(route, /sendMetaLead\(/);
assert.match(route, /oneLine\(d\.eventId/);
assert.match(lp, /pool-planning-2027[\s\S]*ctaLabel/);
assert.match(lp, /successTitle/);

// 2. sendMetaLead: with no env, nothing hits the network.
delete process.env.META_CAPI_TOKEN;
delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
const { sendMetaLead } = await import("../src/lib/meta-capi.ts");
let fetchCalls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (async () => {
  fetchCalls++;
  return new Response("{}", { status: 200 });
}) as typeof fetch;
assert.deepEqual(await sendMetaLead({ eventId: "x", email: "a@b.co" }), { sent: false, reason: "not configured" });
assert.equal(fetchCalls, 0, "meta CAPI must not call Graph without env");

// 3. sendMetaLead: mocked Graph receives the same event_id as the lead payload.
fetchCalls = 0;
const graphBodies: Record<string, unknown>[] = [];
process.env.META_CAPI_TOKEN = "test-token";
process.env.NEXT_PUBLIC_META_PIXEL_ID = "1234567890";
globalThis.fetch = (async (_url, init) => {
  fetchCalls++;
  graphBodies.push(JSON.parse(String(init?.body)));
  return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
}) as typeof fetch;

const capi = await sendMetaLead({ eventId: "evt-shared-99", email: "lead@example.com", phone: "5095550100", eventName: "Lead" });
assert.equal(capi.sent, true);
assert.equal((graphBodies[0]?.data as { event_id?: string }[])?.[0]?.event_id, "evt-shared-99");

globalThis.fetch = realFetch;
delete process.env.META_CAPI_TOKEN;
delete process.env.NEXT_PUBLIC_META_PIXEL_ID;

console.log("ok: lead conversion tracking (shared event id, Meta mocked, DOM observer gone)");