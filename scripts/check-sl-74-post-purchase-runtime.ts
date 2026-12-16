// Run: node --experimental-strip-types scripts/check-sl-74-post-purchase-runtime.ts   (SL-74)
// Executes the real route handler, ScoreForm (in jsdom), score page and Footer. Sends nothing: Brevo's fetch is mocked.
import assert from "node:assert/strict";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("./test-support/ts-loader.mjs", import.meta.url);

const dom = new JSDOM("<!doctype html><html><body><div id=root></div></body></html>", { url: "https://www.seasonallyliving.com/review/score?s=8", pretendToBeVisual: true });
const g = globalThis as Record<string, unknown>;
for (const k of ["window", "document", "navigator", "HTMLElement", "FormData", "Event", "MouseEvent", "Node"]) {
  Object.defineProperty(g, k, { value: (dom.window as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
g.IS_REACT_ACT_ENVIRONMENT = true;
process.env.BREVO_API_KEY = "test-key-not-real";
process.env.LEAD_TO_EMAIL = "staff1@example.com, staff2@example.com";
const setEnv = (v: string) => { (process.env as Record<string, string>).NODE_ENV = v; };
setEnv("development"); // React exposes act() only outside production
console.log = () => {}; console.error = () => {}; // route logs; keep CI output readable
const out = (m: string) => process.stdout.write(m + "\n");

const React = (await import("react")).default;
const { createRoot } = await import("react-dom/client");
const { renderToStaticMarkup } = await import("react-dom/server");
const { NextRequest } = await import("next/server");
const { POST } = await import("../src/app/api/score/route.ts");
const ScoreForm = (await import("../src/components/ScoreForm.tsx")).default;
const ScorePage = (await import("../src/app/review/score/page.tsx")).default;
const Footer = (await import("../src/components/Footer.tsx")).default;
const sanity = (await import("@/lib/sanity")) as unknown as { state: { settings: Record<string, unknown> } };
const { SETTINGS } = await import("../src/content/settings.ts");
const { postPurchaseMessage, POST_PURCHASE_SEQUENCE, SCORE_VALUES } = await import("../src/lib/post-purchase.ts");

// ---- API route: staff-only delivery, validation, honeypot, rate limit, production failures ----
type Sent = { to: string[]; subject: string; text: string; replyTo?: string };
let sent: Sent[] = [];
let brevoStatus = 200;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (String(url).includes("brevo.com")) {
    const b = JSON.parse(String(init?.body));
    sent.push({ to: b.to.map((t: { email: string }) => t.email), subject: b.subject, text: b.textContent, replyTo: b.replyTo?.email });
    return new Response(brevoStatus === 200 ? "{}" : "nope", { status: brevoStatus });
  }
  return realFetch(url, init);
}) as typeof fetch;

let ipN = 0;
const post = (body: unknown, ip = `10.0.0.${++ipN}`, raw = false) =>
  POST(new NextRequest("https://www.seasonallyliving.com/api/score", { method: "POST", headers: { "x-forwarded-for": ip, "content-type": "application/json" }, body: raw ? String(body) : JSON.stringify(body) }));

// Every score 1-10 is accepted and delivered to staff only; the response never varies with the score (no gating server-side).
let firstBody: unknown;
for (const n of SCORE_VALUES) {
  sent = [];
  const res = await post({ score: n, ref: "ORD-9", comment: `comment ${n}`, email: "Buyer@Example.com" });
  assert.equal(res.status, 200, `score ${n}`);
  const body = await res.json();
  assert.deepEqual(body, { success: true });
  firstBody ??= body;
  assert.deepEqual(body, firstBody, "response identical for every score");
  assert.equal(sent.length, 1, `score ${n}: exactly one staff mail`);
  assert.deepEqual(sent[0].to, ["staff1@example.com", "staff2@example.com"], "staff only, never the buyer");
  assert.ok(sent[0].subject.includes(`${n}/10`) && sent[0].text.includes(`${n}/10`) && sent[0].text.includes(`comment ${n}`) && sent[0].text.includes("ORD-9"));
  assert.equal(sent[0].replyTo, "buyer@example.com");
}
// Optional fields really are optional.
sent = [];
assert.equal((await post({ score: 3 })).status, 200);
assert.match(sent[0].text, /\(no comment\)/);

// Invalid input is rejected and sends nothing.
for (const bad of [{ score: 0 }, { score: 11 }, { score: "x" }, { score: 4.5 }, {}, { score: 5, email: "not-an-email" }]) {
  sent = [];
  const res = await post(bad);
  assert.equal(res.status, 400, JSON.stringify(bad));
  assert.equal(sent.length, 0);
}
assert.equal((await post("{not json", undefined, true)).status, 400);
assert.equal((await post("x".repeat(6000), undefined, true)).status, 413);
assert.equal((await post("[1]", undefined, true)).status, 400);

// Honeypot: looks like success, delivers nothing.
sent = [];
const bot = await post({ score: 9, sl_hp: "http://spam" });
assert.equal(bot.status, 200);
assert.equal(sent.length, 0, "honeypot suppresses delivery");

// Per-IP rate limit: 6 per 10 minutes, then 429 with Retry-After.
sent = [];
for (let i = 0; i < 6; i++) assert.equal((await post({ score: 7 }, "203.0.113.9")).status, 200);
const limited = await post({ score: 7 }, "203.0.113.9");
assert.equal(limited.status, 429);
assert.ok(Number(limited.headers.get("Retry-After")) >= 1);
assert.equal(sent.length, 6, "the limited request delivered nothing");

// Production mail failures are reported, never a silent success.
setEnv("production");
brevoStatus = 500;
assert.equal((await post({ score: 6 })).status, 502);
brevoStatus = 200;
delete process.env.BREVO_API_KEY;
assert.equal((await post({ score: 6 })).status, 503);
process.env.BREVO_API_KEY = "test-key-not-real";
setEnv("development");

// ---- Rendered form: JS-off safety, preselection, one submission ----
const staticHtml = renderToStaticMarkup(React.createElement(ScoreForm, { initial: 8, reference: "ORD-1", reviewUrl: "https://g.page/r/X/review", phoneDisplay: "(509) 667-8833" }));
assert.match(staticHtml, /<form[^>]*method="post"/, "form never falls back to GET");
assert.ok(!/<form[^>]*method="get"/i.test(staticHtml));
assert.match(staticHtml, /<button[^>]*type="submit"[^>]*disabled/, "Send is disabled before hydration");

const fetchCalls: { url: string; body: Record<string, unknown> }[] = [];
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  fetchCalls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
  return new Response(JSON.stringify({ success: true }), { status: 200 });
}) as typeof fetch;

const { act } = React;
const host = document.getElementById("root")!;
const root = createRoot(host);
await act(async () => { root.render(React.createElement(ScoreForm, { initial: 8, reference: "ORD-1", reviewUrl: "https://g.page/r/X/review", phoneDisplay: "(509) 667-8833" })); });
const btn = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === label)!;
assert.equal(btn("8").getAttribute("aria-pressed"), "true", "link score preselected");
assert.equal(fetchCalls.length, 0, "opening a score link records nothing");
assert.equal((host.querySelector('button[type="submit"]') as HTMLButtonElement).disabled, false, "enabled after hydration");
await act(async () => { btn("3").dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
assert.equal(btn("3").getAttribute("aria-pressed"), "true");
assert.equal(btn("8").getAttribute("aria-pressed"), "false");
const setVal = (sel: string, v: string) => {
  const el = host.querySelector(sel) as HTMLInputElement | HTMLTextAreaElement;
  const proto = el instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, v);
};
setVal("#sc-comment", "slow install"); setVal("#sc-email", "a@b.co");
const form = host.querySelector("form")!;
await act(async () => { form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); });
assert.equal(fetchCalls.length, 1, "exactly one submission");
assert.equal(fetchCalls[0].url, "/api/score");
assert.deepEqual(fetchCalls[0].body, { score: 3, ref: "ORD-1", comment: "slow install", email: "a@b.co", sl_hp: "" });
assert.ok(!window.location.search.includes("slow"), "private fields never in the URL");
// Same Google link whatever the score (3 here).
const link = host.querySelector('a[href="https://g.page/r/X/review"]');
assert.ok(link && /Leave a Google review/.test(link.textContent ?? ""), "low score still gets the Google link");
await act(async () => { root.unmount(); });

// ---- Score page + footer destinations with Sanity populated and empty ----
const GOOGLE = "https://g.page/r/POPULATED/review";
const pageHtml = async (settings: Record<string, unknown>, q: { s?: string; r?: string } = { s: "8" }) => {
  sanity.state.settings = settings;
  const el = await (ScorePage as (p: { searchParams: Promise<typeof q> }) => Promise<React.ReactElement>)({ searchParams: Promise.resolve(q) });
  return renderToStaticMarkup(el);
};
const populated = { ...SETTINGS, googleReviewUrl: ` ${GOOGLE} ` };
const empty = { ...SETTINGS, googleReviewUrl: "" };
delete process.env.GOOGLE_REVIEW_URL;
// The page passes the Google URL into the form; verify by rendering the post-submit view through the same element.
const reviewUrlProp = async (settings: Record<string, unknown>) => {
  sanity.state.settings = settings;
  const el = (await (ScorePage as (p: { searchParams: Promise<{ s: string }> }) => Promise<React.ReactElement>)({ searchParams: Promise.resolve({ s: "8" }) })) as React.ReactElement;
  type N = { props?: { reviewUrl?: string; children?: unknown } } | null | undefined;
  const find = (n: unknown): N => (n && typeof n === "object" ? ((n as N)?.props?.reviewUrl !== undefined ? (n as N) : ([] as unknown[]).concat((n as N)?.props?.children ?? []).map(find).find(Boolean)) : undefined);
  return find(el)?.props as unknown as { reviewUrl: string; initial: number | null };
};
const pp = await reviewUrlProp(populated);
assert.equal(pp.reviewUrl, GOOGLE, "configured Google URL reaches the form (trimmed)");
assert.equal(pp.initial, 8);
const pe = await reviewUrlProp(empty);
assert.ok(pe.reviewUrl.startsWith("https://www.google.com/maps/search/"), "empty Sanity falls back to the Maps stop-gap, never blank");
assert.ok(!(await pageHtml(populated, { s: "99" })).includes("aria-pressed=\"true\""), "out-of-range link preselects nothing");

for (const [label, settings] of [["populated", populated], ["empty", empty]] as const) {
  const html = renderToStaticMarkup(React.createElement(Footer, { settings: settings as never, areas: [] }));
  assert.match(html, /<a[^>]*href="\/review"[^>]*>\s*Leave a Google review/, `footer CTA (${label})`);
}

// ---- Sequence: each step's content and destination, both formats; generation sends nothing ----
globalThis.fetch = (async () => { throw new Error("a customer send was attempted"); }) as typeof fetch;
const inp = { firstName: "Pat", staffName: "Kimberly", ref: "ORD-5", siteUrl: "https://www.seasonallyliving.com", phoneDisplay: "(509) 667-8833", googleReviewUrl: GOOGLE, registrationUrl: "https://example.com/reg" };
const expect: Record<string, { subject: RegExp; body: RegExp; dest: string[] }> = {
  "spa-registration": { subject: /Quick check-in/, body: /register it/i, dest: ["https://example.com/reg"] },
  "feedback-score": { subject: /How did we do/, body: /How was Kimberly\?/, dest: SCORE_VALUES.map((n) => `https://www.seasonallyliving.com/review/score?s=${n}&r=ORD-5`) },
  "review-link": { subject: /How are we doing/, body: /Google review/, dest: [GOOGLE] },
};
assert.deepEqual(POST_PURCHASE_SEQUENCE.map((s) => s.id), Object.keys(expect));
for (const step of POST_PURCHASE_SEQUENCE) {
  const m = postPurchaseMessage(step.id, inp);
  const e = expect[step.id];
  assert.match(m.subject, e.subject, step.id);
  for (const fmt of [m.text, m.html]) {
    assert.match(fmt, e.body, step.id);
    for (const d of e.dest) assert.ok(fmt.includes(d.replace(/&/g, fmt === m.html ? "&amp;" : "&")), `${step.id} carries ${d}`);
  }
  // Steps never carry another step's destination.
  if (step.id !== "review-link") assert.ok(!m.text.includes(GOOGLE), `${step.id} has no Google link`);
  if (step.id !== "feedback-score") assert.ok(!m.text.includes("/review/score"), `${step.id} has no score links`);
}
// Review email is byte-identical whatever came before it (no score input exists).
assert.equal(postPurchaseMessage("review-link", inp).text, postPurchaseMessage("review-link", { ...inp }).text);
// Before the Sanity value exists, the review step points at /review.
assert.ok(postPurchaseMessage("review-link", { ...inp, googleReviewUrl: "" }).text.includes("https://www.seasonallyliving.com/review"));

out("SL-74 runtime checks passed");
process.exit(0);
