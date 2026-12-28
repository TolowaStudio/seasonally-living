// SL-136: renders the real pages and components and checks what a customer sees, where each button goes,
// and which analytics events fire. Run: node --experimental-strip-types scripts/check-sl-136-runtime.ts
import assert from "node:assert/strict";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("./test-support/ts-loader.mjs", import.meta.url);

const ORIGIN = "https://www.seasonallyliving.com";
const dom = new JSDOM("<!doctype html><html><body><div id=root></div></body></html>", { url: `${ORIGIN}/`, pretendToBeVisual: true });
const w = dom.window;
const g = globalThis as Record<string, unknown>;
for (const k of ["window", "document", "navigator", "location", "localStorage", "HTMLElement", "FormData", "Event", "Node"]) {
  Object.defineProperty(g, k, { value: (w as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
g.IS_REACT_ACT_ENVIRONMENT = true;
(process.env as Record<string, string>).NODE_ENV = "development"; // act() only outside production
process.env.NEXT_PUBLIC_GA4_ID = "G-TEST000000"; // tracking-config reads this at import
delete process.env.NEXT_PUBLIC_BOOKING_URL;

const React = (await import("react")).default;
const { act } = React as unknown as { act: (f: () => unknown) => Promise<void> };
const { createRoot } = await import("react-dom/client");
const { renderToStaticMarkup } = await import("react-dom/server");
// Async server components inside a page need the static renderer.
const { prerenderToNodeStream } = (await import("react-dom/static" as string)) as { prerenderToNodeStream: (n: unknown) => Promise<{ prelude: AsyncIterable<Uint8Array> }> };
const { SETTINGS } = await import("../src/content/settings.ts");
const stub = (await import("@/lib/sanity" as string)) as { state: { settings: unknown; guides: unknown[]; brands: unknown[] } };
const { GUIDES } = await import("../src/content/guides.ts");
const { BRANDS } = await import("../src/content/brands.ts");
Object.assign(stub.state, { settings: SETTINGS, guides: GUIDES, brands: BRANDS });

type Props = Record<string, unknown>;
const el = (C: unknown, props: Props = {}) => React.createElement(C as React.FC<Props>, props);
const parse = (html: string) => new JSDOM(`<body>${html}</body>`).window.document;
const squash = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const links = (d: ParentNode) => [...d.querySelectorAll("a[href]")].map((a) => ({ text: squash(a.textContent), href: a.getAttribute("href")!, cls: a.className }));
const page = async (file: string, props: Props = {}) => {
  const mod = (await import(`../src/${file}`)) as { default: (p: Props) => unknown };
  const chunks: Uint8Array[] = [];
  for await (const c of (await prerenderToNodeStream(await mod.default(props))).prelude) chunks.push(c);
  return parse(Buffer.concat(chunks).toString("utf8").replaceAll("<!-- -->", ""));
};
const params = (p: Props) => ({ params: Promise.resolve(p), searchParams: Promise.resolve({}) });
/** The document has a link reading exactly `text` that goes to `href`. */
const has = (d: ParentNode, text: string, href: string, where: string) =>
  assert.ok(links(d).some((l) => l.text === text && l.href === href), `${where}: "${text}" -> ${href}; got ${JSON.stringify(links(d).filter((l) => l.text === text || l.href.startsWith("/visit")))}`);

const TEL = `tel:${SETTINGS.phoneTel}`;
const VISIT = "Visit the showroom";

// ---- Header, phone menu, footer, banner ----
const Nav = (await import("../src/components/Nav.tsx")).default;
const nav = parse(renderToStaticMarkup(el(Nav, { settings: SETTINGS })));
const header = nav.querySelector("header")!;
has(header, VISIT, "/visit", "desktop header");
has(header, SETTINGS.phoneDisplay, TEL, "desktop header");
header.remove();
has(nav, VISIT, "/visit", "phone menu");
has(nav, "Call the showroom", TEL, "phone menu");
const Footer = (await import("../src/components/Footer.tsx")).default;
const footer = parse(renderToStaticMarkup(el(Footer, { settings: SETTINGS, areas: [] })));
has(footer, "No appointment needed. Come on in.", "/visit", "footer");
assert.match(squash(footer.body.textContent), /Sunday & Monday: Closed \(call us to arrange a visit\)/);
const CtaBand = (await import("../src/components/CtaBand.tsx")).default;
const band = parse(renderToStaticMarkup(el(CtaBand)));
has(band, VISIT, "/visit", "CtaBand");
has(band, SETTINGS.phoneDisplay, TEL, "CtaBand");
assert.match(squash(band.body.textContent), /no appointment needed/);

// ---- Pages ----
const home = await page("app/page.tsx");
assert.equal(links(home).filter((l) => l.text === VISIT && l.href === "/visit").length, 3, "homepage hero, showroom section and banner");
has(home, "Ask about venting", "/service", "homepage");
for (const [file, cta, href] of [
  ["app/hot-tubs/page.tsx", "Come try a hot tub", "/visit?interest=hot-tub"],
  ["app/fireplaces/gas/page.tsx", "See fireplaces in person", "/visit?interest=hearth"],
  ["app/fireplaces/electric/page.tsx", "See fireplaces in person", "/visit?interest=hearth"],
  ["app/fireplaces/page.tsx", "See fireplaces in person", "/visit?interest=hearth"],
  ["app/saunas/page.tsx", "Ask about saunas", "/visit?interest=sauna#book"],
  ["app/swim-spas/page.tsx", "Ask about swim spas", "/visit?interest=swim-spa#book"],
  // Work at the customer's home keeps its request wording and opens the form.
  ["app/service/page.tsx", "Request service", "/visit?interest=venting#book"],
  ["app/pools/page.tsx", "Join the spring install list", "/visit?interest=pool#book"],
  ["app/areas/[town]/page.tsx", VISIT, "/visit?interest=hearth"],
] as const) {
  const slug = "wenatchee";
  has(await page(file, params({ town: slug })), cta, href, file);
}
assert.match(squash((await page("app/pools/page.tsx")).body.textContent), /set up a design consult/, "pool design consult wording stays");
has(await page("app/about/page.tsx"), "Come meet us", "/visit", "about");

const brand = BRANDS.find((b) => b.sections.some((s) => s.models.length))!;
const BrandPage = (await import("../src/components/BrandPage.tsx")).default;
const bp = parse(renderToStaticMarkup(el(BrandPage, { b: brand, others: [] })));
has(bp, `See ${brand.name} in the showroom`, "/visit?interest=hearth", "brand page");
has(bp, "See fireplaces in person", "/visit?interest=hearth", "brand page");
const asks = links(bp).filter((l) => l.text.startsWith("Ask about the "));
assert.ok(asks.length > 0 && asks.every((l) => l.href === "/visit?interest=hearth#book"), "model questions open the contact form");

const { signToken } = await import("../src/lib/tokens.ts");
const utm = (slug: string) => `utm_source=site&utm_medium=guide&utm_campaign=${slug}`;
for (const [slug, cta, interest] of [["winter-hot-tub-care", "Come try a hot tub", "hot-tub"], ["burn-ban-fireplace-guide", "See fireplaces in person", "hearth"]] as const) {
  const guide = GUIDES.find((x) => x.slug === slug)!;
  assert.equal(guide.interest, interest);
  const t = signToken({ t: "guide", e: "pat@example.com", g: guide.slug, exp: Date.now() + 600_000 });
  has(await page("app/guides/[slug]/read/page.tsx", { ...params({ slug: guide.slug }), searchParams: Promise.resolve({ t }) }), cta, `/visit?interest=${interest}&${utm(guide.slug)}`, `guide ${guide.slug}`);
  has(await page("app/guides/[slug]/page.tsx", params({ slug: guide.slug })), VISIT, `/visit?interest=${interest}&${utm(guide.slug)}`, `guide ${guide.slug}`);
}
const { HEAT_GUIDES } = await import("../src/content/heat-guides.ts");
has(await page("app/heat-guides/[slug]/page.tsx", params({ slug: HEAT_GUIDES[0].slug })), VISIT, "/visit?interest=hearth", "heat guide");

const { LANDING_PAGES } = await import("../src/content/landing.ts");
const LP: Record<string, string> = { "hot-tub": "Come try a hot tub", "swim-spa": "Ask about swim spas" };
for (const lp of LANDING_PAGES) {
  const d = await page("app/lp/[campaign]/page.tsx", params({ campaign: lp.slug }));
  if (LP[lp.interest]) has(d, LP[lp.interest], "#book", `lp ${lp.slug}`);
  assert.ok(d.querySelector("#book form"), `lp ${lp.slug}: the button's target holds the form`);
}
assert.deepEqual(LANDING_PAGES.filter((p) => p.interest === "hearth").map((p) => p.hero.cta).sort(), ["See fireplaces in person", "See wood stoves in person"]);

// ---- /visit and the contact form ----
const visitMod = await import("../src/app/visit/page.tsx");
const meta = await visitMod.generateMetadata();
assert.match(String(meta.description), /Walk in Tuesday to Saturday, 10 to 4\. No appointment needed\./);
const visit = await page("app/visit/page.tsx", { searchParams: Promise.resolve({ interest: "sauna" }) });
assert.equal(squash(visit.querySelector("h1")?.textContent), "Come see us. No appointment needed.");
const primary = visit.querySelector("a.btn-primary")!;
assert.deepEqual([squash(primary.textContent), primary.getAttribute("href")], ["Call the showroom", TEL], "calling is the first and primary button");
assert.ok(links(visit).some((l) => l.text === "Get directions" && l.cls.includes("btn-glass")));
const card = visit.querySelector("#book")!;
assert.equal(squash(card.querySelector("h2")?.textContent), "Contact us");
assert.match(squash(card.textContent), /You don't need this form to visit\./);
const form = card.querySelector("form")!;
assert.equal(form.getAttribute("aria-label"), "Contact us");
for (const n of ["name", "phone", "email", "when", "message"]) assert.ok(form.querySelector(`[name=${n}]`), `field ${n}`);
assert.equal(squash(form.querySelector("label[for=lf-when]")?.textContent), "Best time to reach you");
assert.equal(squash(form.querySelector("button[type=submit]")?.textContent), "Send message");
assert.equal(squash(form.querySelector(".opt-tile.sel")?.textContent), "Saunas & wellness", "?interest= still preselects the topic");

// ---- Welcome emails ----
const { WELCOME, welcomeEmail } = await import("../src/emails/welcome.ts");
const invites: string[] = [];
for (const [interest, steps] of Object.entries(WELCOME)) {
  steps.forEach((s, step) => {
    const m = welcomeEmail({ interest, step: step as 0 | 1 | 2, base: ORIGIN, unsubscribeUrl: `${ORIGIN}/u` });
    const url = new URL(m.text.split(`${s.cta}: `)[1].split("\n")[0]);
    const invite = /showroom|in person|come try/i.test(s.cta);
    if (invite) invites.push(s.cta);
    assert.equal(url.hash, invite ? "" : "#book", `${interest} email ${step + 1}: ${s.cta}`);
    assert.equal(url.searchParams.get("interest"), interest);
    assert.equal(url.searchParams.get("utm_campaign"), `welcome-${interest}`);
    assert.equal(url.searchParams.get("utm_content"), `e${step + 1}`);
  });
}
assert.ok(invites.includes("Plan a stop at the showroom") && invites.includes("Come try a hot tub"));

// ---- Analytics events and the sent message, in the browser ----
const Tracking = (await import("../src/components/Tracking.tsx")).default;
const LeadForm = (await import("../src/components/LeadForm.tsx")).default;
const events: { name: string; props: Props }[] = [];
(w as unknown as Props).gtag = (kind: string, name: string, props: Props) => { if (kind === "event") events.push({ name, props }); };
const root = createRoot(w.document.getElementById("root")!);
await act(() => root.render(React.createElement(React.Fragment, null,
  el(Tracking), el(Nav, { settings: SETTINGS }), el(LeadForm),
  React.createElement("a", { href: "/visit?interest=hearth", id: "t-interest" }, "x"),
  React.createElement("a", { href: "/visit#book", id: "t-form" }, "x"),
  React.createElement("a", { href: "/visit", id: "t-menu" }, "x"),
  React.createElement("a", { href: "/about", id: "t-other" }, "x"))));
w.document.addEventListener("click", (e) => e.preventDefault()); // jsdom has no navigation
const click = async (a: Element | null | undefined) => {
  events.length = 0;
  await act(() => a!.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })));
  return events.map((e) => e.name);
};
const q = (s: string) => w.document.querySelector(s);
assert.deepEqual(await click(q("header a.nav-book")), ["booking_started"], "header visit button");
assert.deepEqual(await click(q(`header a[href="${TEL}"]`)), ["call_click"], "header phone number");
assert.deepEqual(await click(q("#t-interest")), ["booking_started"]);
assert.deepEqual(await click(q("#t-form")), ["booking_started"]);
assert.deepEqual(await click(q("#t-menu")), [], "a plain menu link is not a conversion");
assert.deepEqual(await click(q("#t-other")), []);
events.length = 0;
for (const id of ["lf-name", "lf-email"]) await act(() => q(`#${id}`)!.dispatchEvent(new w.FocusEvent("focusin", { bubbles: true })));
assert.deepEqual(events.map((e) => [e.name, e.props.via]), [["booking_started", "form"]], "first form focus counts once");

let body: Props = {};
globalThis.fetch = (async (_: string, init: RequestInit) => { body = JSON.parse(String(init.body)); return new Response('{"success":true}', { status: 200 }); }) as unknown as typeof fetch;
(q("#lf-name") as HTMLInputElement).value = "Pat";
(q("#lf-email") as HTMLInputElement).value = "pat@example.com";
await act(async () => { q("form[data-lead-form]")!.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await new Promise((r) => setTimeout(r, 20)); });
assert.equal(body.name, "Pat");
const sent = squash(q('[role="status"]')?.textContent);
assert.match(sent, /^Thanks, we got your message\./);
assert.match(sent, /You\u2019re welcome to stop in any time we\u2019re open\./);
await act(() => root.unmount());

// ---- Old wording stored in Sanity, through the real reads (expected text written out, not derived from the map) ----
const { SanityClient } = await import("@sanity/client");
const docs: Record<string, unknown> = {
  "page-home": { _type: "homePage", hero: { cta: "Book a showroom visit" }, showroom: { cta: "Book a visit" } },
  "page-hot-tubs": { _type: "linePage", hero: { cta: "Book a try-out" }, closing: { title: "Studio title", body: "The fastest way to choose a tub is to try a few. Book a time and we'll have them warm." } },
  "page-visit": { _type: "simplePage", title: "Book a visit or consult." },
  siteSettings: { _type: "siteSettings", hours: [{ days: "Tuesday – Saturday", time: "10am – 4pm" }, { days: "Sunday & Monday", time: "Closed (appointments welcome)" }] },
  "landingPage-hot-tubs-wenatchee": { _type: "landingPage", form: { title: "Book a try-out" } },
};
SanityClient.prototype.fetch = (async (query: string, p: { id?: string }) => {
  if (p?.id) return docs[p.id] ?? null;
  if (query.includes('"guide"')) return [{ slug: GUIDES[0].slug, closing: { cta: "Book a try-out" } }];
  if (query.includes('"serviceAreaPage"')) return [{ slug: "wenatchee", faqs: [{ q: "Hours?", a: "1407 Maiden Ln, Wenatchee, WA 98801, next to Home Depot. We're open Tuesday to Saturday, 10am to 4pm, and appointments are welcome on Sunday and Monday." }] }];
  return [];
}) as never;
const real = await import("../src/lib/sanity.ts");
type Any = Record<string, Record<string, string>>;
const rHome = (await real.getPage("/")) as unknown as Any;
assert.deepEqual([rHome.hero.cta, rHome.showroom.cta], ["Visit the showroom", "Visit the showroom"]);
const rTubs = (await real.getPage("/hot-tubs")) as unknown as Any;
assert.equal(rTubs.hero.cta, "Come try a hot tub");
assert.equal(rTubs.closing.title, "Studio title", "other Studio text is kept");
assert.equal(rTubs.closing.body, "The fastest way to choose a tub is to try a few. Walk in Tuesday to Saturday, 10 to 4, no appointment needed.");
assert.equal(((await real.getPage("/visit")) as unknown as { title: string }).title, "Come see us. No appointment needed.");
assert.equal((await real.getSettings()).hours[1].time, "Closed (call us to arrange a visit)");
assert.equal((await real.getLanding("hot-tubs-wenatchee"))?.form.title, "Come try a hot tub");
assert.equal((await real.getGuide(GUIDES[0].slug))?.closing.cta, "Come try a hot tub");
assert.equal((await real.getArea("wenatchee"))?.faqs?.[0].a, "1407 Maiden Ln, Wenatchee, WA 98801, next to Home Depot. Walk in Tuesday to Saturday, 10am to 4pm, no appointment needed. For a Sunday or Monday, call us to arrange a visit.");

console.log("check-sl-136-runtime: ok");
process.exit(0);
