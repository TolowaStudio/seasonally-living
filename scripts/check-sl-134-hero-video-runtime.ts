// Run: node --experimental-strip-types scripts/check-sl-134-hero-video-runtime.ts   (SL-134)
// Mounts the real HeroVideo in jsdom and server-renders the real PageHero, with matchMedia, Save-Data,
// IntersectionObserver and the page load event under the test's control. "No request" here means no <video> or
// <source> element ever reaches the document: without one the browser has nothing to fetch.
import assert from "node:assert/strict";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("./test-support/ts-loader.mjs", import.meta.url);

const dom = new JSDOM("<!doctype html><html><body><div id=root></div></body></html>", { url: "https://www.seasonallyliving.com/", pretendToBeVisual: true });
const w = dom.window as unknown as Window & typeof globalThis;
// Drain jsdom's initial document load event before mocking readyState so it never leaks into mount() on faster Node runtimes.
if (w.document.readyState !== "complete") {
  await new Promise<void>((r) => w.addEventListener("load", () => r(), { once: true }));
}
const g = globalThis as Record<string, unknown>;
for (const k of ["window", "document", "navigator", "HTMLElement", "Event", "Node"]) {
  Object.defineProperty(g, k, { value: (w as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
g.IS_REACT_ACT_ENVIRONMENT = true;
(process.env as Record<string, string>).NODE_ENV = "development"; // act() only outside production

// Controllable media queries.
type MQ = { matches: boolean; fns: Set<() => void> };
const mqs = new Map<string, MQ>();
const mq = (q: string) => { if (!mqs.has(q)) mqs.set(q, { matches: false, fns: new Set() }); return mqs.get(q)!; };
w.matchMedia = ((q: string) => {
  const m = mq(q);
  return { get matches() { return m.matches; }, media: q, addEventListener: (_: string, f: () => void) => m.fns.add(f), removeEventListener: (_: string, f: () => void) => m.fns.delete(f) };
}) as unknown as typeof w.matchMedia;
const REDUCE = "(prefers-reduced-motion: reduce)";
const PHONE = "(max-width: 760px)";

// Save-Data.
const conn = new w.EventTarget() as EventTarget & { saveData: boolean };
conn.saveData = false;
Object.defineProperty(w.navigator, "connection", { value: conn, configurable: true });

// Page load state.
let readyState = "loading";
Object.defineProperty(w.document, "readyState", { get: () => readyState, configurable: true });

// IntersectionObserver and media playback.
let ioCb: ((e: { isIntersecting: boolean }[]) => void) | null = null;
w.IntersectionObserver = class { constructor(cb: typeof ioCb) { ioCb = cb; } observe() {} disconnect() { ioCb = null; } } as unknown as typeof IntersectionObserver;
g.IntersectionObserver = w.IntersectionObserver;
let plays = 0, pauses = 0, rejectPlay = false;
w.HTMLMediaElement.prototype.play = function () { plays++; return rejectPlay ? Promise.reject(new Error("NotAllowedError")) : Promise.resolve(); };
w.HTMLMediaElement.prototype.pause = function () { pauses++; };

const React = (await import("react")).default;
const { act } = React as unknown as { act: (f: () => unknown) => Promise<void> };
const { createRoot } = await import("react-dom/client");
const { renderToStaticMarkup } = await import("react-dom/server");
const HeroVideo = (await import("../src/components/HeroVideo.tsx")).default;
const PageHero = (await import("../src/components/PageHero.tsx")).default;

const VIDEO = "/hero/video/fixture";
const tick = () => act(() => new Promise((r) => setTimeout(r, 5)));
const fire = async (q: string, matches: boolean) => { mq(q).matches = matches; await act(() => { for (const f of mq(q).fns) f(); }); await tick(); };
const videoEl = () => w.document.querySelector("video");
const srcs = () => [...w.document.querySelectorAll("source")].map((s) => s.getAttribute("src"));

async function mount(opts: { loaded?: boolean } = {}) {
  readyState = opts.loaded ? "complete" : "loading";
  const host = w.document.createElement("div");
  host.className = "cine-hero"; // the real PageHero section: the pause button is portalled into it
  w.document.body.append(host);
  const root = createRoot(host);
  await act(() => root.render(React.createElement(HeroVideo, { video: VIDEO, phonePosition: "center 40%" })));
  await tick();
  return { root, host };
}
async function load() { readyState = "complete"; await act(() => { w.dispatchEvent(new w.Event("load")); }); await tick(); }
async function reset(r: { root: { unmount(): void }; host: HTMLElement }) {
  await act(() => r.root.unmount()); r.host.remove();
  mq(REDUCE).matches = false; mq(PHONE).matches = false; conn.saveData = false;
  w.sessionStorage.clear();
}

// 1. Server HTML: the still only. HeroVideo renders nothing; PageHero with a video still ships its <img> and no <video>.
assert.equal(renderToStaticMarkup(React.createElement(HeroVideo, { video: VIDEO })), "", "HeroVideo must render nothing on the server");
const ssr = renderToStaticMarkup(React.createElement(PageHero, { kicker: "k", title: "t", art: { image: "seasonally-living/hero/home", phone: "seasonally-living/hero/home-phone", alt: "Still alt", video: VIDEO } }));
assert.match(ssr, /<source[^>]*media="\(max-width: 760px\)"[^>]*srcSet="https:\/\/res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_82,c_limit,w_1290\/seasonally-living\/hero\/home-phone\b/i, "server HTML must carry Cloudinary phone <source>");
assert.match(ssr, /<img[^>]*src="https:\/\/res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_82,c_limit,w_1290\/seasonally-living\/hero\/home"[^>]*class="cine-img"/, "server HTML must carry the Cloudinary desktop still");
assert.match(ssr, /alt="Still alt"/);
assert.doesNotMatch(ssr, /<video|<source[^>]*\.(webm|mp4)/, "server HTML must not carry the loop");
const ssrNoVideo = renderToStaticMarkup(React.createElement(PageHero, { kicker: "k", title: "t", art: { image: "seasonally-living/hero/home", phone: "seasonally-living/hero/home-phone", alt: "Still alt" } }));
assert.equal(ssr, ssrNoVideo, "a video must not change the server HTML at all");

// 2. Waits for load, then loads the desktop cut, reveals only once playing, plays and pauses with visibility.
{
  const r = await mount();
  assert.equal(videoEl(), null, "no <video> before the load event");
  await load();
  const v = videoEl();
  assert.ok(v, "<video> added after load");
  assert.deepEqual(srcs(), [`${VIDEO}-1280.webm`, `${VIDEO}-1280.mp4`]);
  assert.ok(v.muted && v.loop && v.hasAttribute("playsinline"), "muted, looping, inline");
  assert.equal(v.getAttribute("aria-hidden"), "true");
  assert.doesNotMatch(v.className, /is-playing/, "invisible until it plays");
  const p0 = plays, q0 = pauses;
  await act(() => ioCb!([{ isIntersecting: true }]));
  assert.equal(plays, p0 + 1, "plays when the hero is on screen");
  await act(() => { v.dispatchEvent(new w.Event("playing")); });
  assert.match(videoEl()!.className, /\bis-playing\b/, "fades in once it is playing");
  await act(() => ioCb!([{ isIntersecting: false }]));
  assert.equal(pauses, q0 + 1, "pauses when the hero leaves the screen");
  await reset(r);
}

// 3. Already loaded (client navigation): still deferred one task, then added.
{
  const r = await mount({ loaded: true });
  assert.ok(videoEl(), "added when the page had already loaded");
  await reset(r);
}

// 4. Reduced motion and Save-Data: never a <video>.
for (const [label, set] of [["reduced motion", () => { mq(REDUCE).matches = true; }], ["Save-Data", () => { conn.saveData = true; }]] as const) {
  set();
  const r = await mount();
  await load();
  assert.equal(videoEl(), null, `${label}: no <video>`);
  assert.equal(w.document.querySelectorAll("source").length, 0, `${label}: no source requested`);
  await reset(r);
}

// 5. Race: preferences switched on while the page is still loading win over the pending load.
{
  const r = await mount();
  await fire(REDUCE, true);
  await load();
  assert.equal(videoEl(), null, "reduced motion turned on before load: no <video> after load");
  await reset(r);
}
{
  const r = await mount();
  conn.saveData = true;
  await act(() => { conn.dispatchEvent(new w.Event("change")); });
  await load();
  assert.equal(videoEl(), null, "Save-Data turned on before load: no <video> after load");
  await reset(r);
}

// 6. Reduced motion turned on mid-visit removes the loop, leaving the still.
{
  const r = await mount();
  await load();
  assert.ok(videoEl());
  await fire(REDUCE, true);
  assert.equal(videoEl(), null, "reduced motion mid-visit removes the loop");
  await reset(r);
}

// 6b. Save-Data turned on mid-visit removes the loop too; turning it off again re-adds it, hidden until it plays.
{
  const r = await mount();
  await load();
  await act(() => { videoEl()!.dispatchEvent(new w.Event("playing")); });
  assert.match(videoEl()!.className, /is-playing/);
  conn.saveData = true;
  await act(() => { conn.dispatchEvent(new w.Event("change")); });
  await tick();
  assert.equal(videoEl(), null, "Save-Data mid-visit removes the loop");
  conn.saveData = false;
  await act(() => { conn.dispatchEvent(new w.Event("change")); });
  await tick();
  assert.ok(videoEl(), "Save-Data off again re-adds the loop");
  assert.doesNotMatch(videoEl()!.className, /is-playing/, "a re-added loop is hidden until it plays again");
  await reset(r);
}

// 7. Breakpoint crossings swap cuts in both directions and restart the fade.
{
  const r = await mount();
  await load();
  await act(() => { videoEl()!.dispatchEvent(new w.Event("playing")); });
  assert.match(videoEl()!.className, /is-playing/);
  await fire(PHONE, true);
  assert.deepEqual(srcs(), [`${VIDEO}-phone.webm`, `${VIDEO}-phone.mp4`], "narrowing past 760px loads the phone cut");
  assert.doesNotMatch(videoEl()!.className, /is-playing/, "the new cut is hidden until it plays");
  assert.ok(ioCb, "the new cut is observed for visibility");
  await fire(PHONE, false);
  assert.deepEqual(srcs(), [`${VIDEO}-1280.webm`, `${VIDEO}-1280.mp4`], "widening past 760px returns to the desktop cut");
  await reset(r);
}

// 8. Phone at start gets the phone cut.
{
  mq(PHONE).matches = true;
  const r = await mount();
  await load();
  assert.deepEqual(srcs(), [`${VIDEO}-phone.webm`, `${VIDEO}-phone.mp4`]);
  await reset(r);
}

// 9. Pause/play control (SL-133, WCAG 2.2.2).
const btn = () => w.document.querySelector<HTMLButtonElement>("button.cine-pause");
const startPlaying = async () => { await act(() => ioCb!([{ isIntersecting: true }])); await act(() => { videoEl()!.dispatchEvent(new w.Event("playing")); }); };
{
  // Only after mount, and only once the loop is really playing.
  assert.equal(renderToStaticMarkup(React.createElement(HeroVideo, { video: VIDEO })), "", "no button on the server");
  assert.doesNotMatch(ssr, /<button/, "server hero HTML has no pause button");
  const r = await mount();
  assert.equal(btn(), null, "no button before the load event");
  await load();
  assert.ok(videoEl());
  assert.equal(btn(), null, "no button before the loop is playing");
  await startPlaying();
  const b = btn()!;
  assert.ok(b, "button once the loop plays");
  assert.equal(b.type, "button");
  assert.equal(b.getAttribute("aria-label"), "Pause background video");
  assert.equal(b.getAttribute("aria-pressed"), "false");
  assert.ok(b.closest(".cine-hero") && !b.closest("video"), "button sits in the hero, outside the media layer");
  b.focus();
  const q0 = pauses;
  await act(() => { b.click(); });
  assert.ok(pauses > q0, "click pauses the video");
  assert.equal(btn(), b, "same button element, so focus is kept");
  assert.equal(w.document.activeElement, b, "focus stays on the button");
  assert.equal(b.getAttribute("aria-label"), "Play background video");
  assert.equal(b.getAttribute("aria-pressed"), "true");
  assert.equal(w.sessionStorage.getItem("sl-hero-video-paused"), "1", "choice kept for the session");
  // Scrolling away and back must not resume a visitor-paused loop.
  const p1 = plays;
  await act(() => ioCb!([{ isIntersecting: false }]));
  await act(() => ioCb!([{ isIntersecting: true }]));
  assert.equal(plays, p1, "scroll back does not resume a paused loop");
  // Breakpoint swap keeps the paused state: new cut, still no play, button reads Play.
  await fire(PHONE, true);
  assert.deepEqual(srcs(), [`${VIDEO}-phone.webm`, `${VIDEO}-phone.mp4`]);
  await act(() => ioCb!([{ isIntersecting: true }]));
  assert.equal(plays, p1, "breakpoint swap does not resume a paused loop");
  const bAfterSwap = btn()!;
  assert.equal(bAfterSwap.getAttribute("aria-label"), "Play background video", "paused button survives the cut swap");
  bAfterSwap.focus();
  assert.equal(w.document.activeElement, bAfterSwap, "focus kept on button after paused breakpoint swap");
  // Play again.
  await act(() => { bAfterSwap.click(); });
  assert.equal(btn(), bAfterSwap, "same button through successful Play attempt");
  assert.equal(w.document.activeElement, bAfterSwap, "focus stays on button during Play attempt");
  assert.equal(plays, p1 + 1, "Play resumes");
  await act(() => { videoEl()!.dispatchEvent(new w.Event("playing")); });
  assert.equal(btn(), bAfterSwap, "same button after playback starts");
  assert.equal(w.document.activeElement, bAfterSwap, "focus stays on button after playback starts");
  assert.equal(btn()!.getAttribute("aria-label"), "Pause background video");
  assert.equal(w.sessionStorage.getItem("sl-hero-video-paused"), null);
  await reset(r);
}
{
  // Paused state survives a remount in the same session (next page): the loop never plays, the button reads Play.
  w.sessionStorage.setItem("sl-hero-video-paused", "1");
  const r = await mount();
  await load();
  const p0 = plays;
  await act(() => ioCb!([{ isIntersecting: true }]));
  assert.equal(plays, p0, "remounted loop stays paused");
  const bRemount = btn()!;
  assert.equal(bRemount.getAttribute("aria-label"), "Play background video");
  assert.equal(bRemount.getAttribute("aria-pressed"), "true");
  bRemount.focus();
  await act(() => { bRemount.click(); });
  assert.equal(plays, p0 + 1, "stored pause: Play calls play()");
  assert.equal(btn(), bRemount, "same button through stored-pause Play attempt");
  assert.equal(w.document.activeElement, bRemount, "focus stays on button through stored-pause Play attempt");
  await act(() => { videoEl()!.dispatchEvent(new w.Event("playing")); });
  assert.equal(btn(), bRemount, "same button after stored-pause resume plays");
  assert.equal(w.document.activeElement, bRemount, "focus stays on button after stored-pause resume");
  await reset(r);
}
for (const [label, set] of [["reduced motion", () => { mq(REDUCE).matches = true; }], ["Save-Data", () => { conn.saveData = true; }]] as const) {
  // Even with a stored pause, those visitors get neither video nor button.
  w.sessionStorage.setItem("sl-hero-video-paused", "1");
  set();
  const r = await mount();
  await load();
  assert.equal(videoEl(), null, `${label}: no video`);
  assert.equal(btn(), null, `${label}: no pause button`);
  await reset(r);
}
{
  // play() rejected: the still stays, and there is never a Pause label on a stopped video.
  rejectPlay = true;
  const r = await mount();
  await load();
  await act(() => ioCb!([{ isIntersecting: true }]));
  await tick();
  assert.equal(btn(), null, "play() rejection: no button, still only");
  assert.doesNotMatch(videoEl()!.className, /is-playing/);
  rejectPlay = false;
  await reset(r);
}
{
  // A Play click that the browser rejects flips the control back to Play, never a Pause label on a stopped video.
  w.sessionStorage.setItem("sl-hero-video-paused", "1");
  const r = await mount();
  await load();
  const bReject = btn()!;
  bReject.focus();
  rejectPlay = true;
  await act(() => { bReject.click(); });
  await tick();
  assert.equal(btn(), bReject, "same button after rejected Play click");
  assert.equal(w.document.activeElement, bReject, "focus stays on button after rejected Play click");
  assert.equal(btn()!.getAttribute("aria-label"), "Play background video", "rejected play() keeps the Play label");
  assert.equal(btn()!.getAttribute("aria-pressed"), "true");
  assert.equal(w.sessionStorage.getItem("sl-hero-video-paused"), "1", "rejected play() keeps session pause");
  rejectPlay = false;
  await reset(r);
}
{
  // After the loop was playing, scroll back with play() rejected: never a Pause label on a stopped video.
  const r = await mount();
  await load();
  await startPlaying();
  assert.equal(btn()!.getAttribute("aria-label"), "Pause background video");
  await act(() => ioCb!([{ isIntersecting: false }]));
  rejectPlay = true;
  await act(async () => {
    ioCb!([{ isIntersecting: true }]);
    await new Promise((r) => setTimeout(r, 5));
  });
  const bIo = btn();
  assert.ok(!bIo || bIo.getAttribute("aria-label") === "Play background video", "observer reject: no Pause label on stopped video");
  assert.doesNotMatch(videoEl()!.className, /is-playing/, "observer reject: loop not shown as playing");
  rejectPlay = false;
  await reset(r);
}

process.stdout.write("check-sl-134-hero-video-runtime: server still-only, load gate, reveal, visibility, reduced motion, Save-Data, race, breakpoint and SL-133 pause control ok\n");
process.exit(0);
