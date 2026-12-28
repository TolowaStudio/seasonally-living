// Run: node --experimental-strip-types scripts/check-sl-137-cookie-banner.ts   (SL-137)
// Renders <Tracking /> in the three consent states: the banner copy and privacy page must say analytics are on
// by default, PostHog must load before a choice and after Accept, and No thanks must turn it off.
import assert from "node:assert/strict";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("./test-support/ts-loader.mjs", import.meta.url);
process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key_only";

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "https://www.seasonallyliving.com/" });
const { window } = dom;
Object.assign(globalThis, { window, document: window.document, location: window.location, Event: window.Event, IS_REACT_ACT_ENVIRONMENT: true });

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { default: Tracking } = await import("../src/components/Tracking.tsx");
const { PRIVACY_INTRO, PRIVACY_SECTIONS } = await import("../src/content/privacy.ts");

const calls: string[] = [];
(window as unknown as { posthog: unknown }).posthog = {
  opt_in_capturing: () => calls.push("in"),
  opt_out_capturing: () => calls.push("out"),
};

async function visit(choice?: "Accept" | "No thanks") {
  window.localStorage.clear();
  calls.length = 0;
  const host = window.document.createElement("div");
  const root = createRoot(host);
  await React.act(async () => root.render(React.createElement(Tracking)));
  const banner = () => host.querySelector('[aria-label="Cookie preferences"]');
  const loaded = () => !!host.querySelector("#posthog-init");
  assert.ok(banner(), "no choice: banner shows");
  assert.ok(loaded(), "no choice: PostHog loads");
  const text = banner()!.querySelector("p")!.textContent!;
  if (choice) {
    const button = [...host.querySelectorAll("button")].find((b) => b.textContent === choice)!;
    await React.act(async () => button.click());
  }
  const result = { text, banner: !!banner(), loaded: loaded(), calls: [...calls], stored: window.localStorage.getItem("sl-consent") };
  await React.act(async () => root.unmount());
  return result;
}

const none = await visit();
assert.match(none.text, /on by default/i, "banner must say analytics run by default");
assert.match(none.text, /replay/i, "banner must mention session replay");
assert.match(none.text, /No thanks to turn this off/i, "banner must offer the opt-out");

const accepted = await visit("Accept");
assert.deepEqual([accepted.banner, accepted.loaded, accepted.stored], [false, true, "granted"], "Accept: PostHog stays on");
assert.ok(!accepted.calls.includes("out"));

const declined = await visit("No thanks");
assert.deepEqual([declined.banner, declined.loaded, declined.stored], [false, false, "denied"], "No thanks: PostHog off");
assert.deepEqual(declined.calls, ["out"], "No thanks: opt_out_capturing on the running tag");

const privacy = [PRIVACY_INTRO, ...PRIVACY_SECTIONS.flatMap((s) => s.body)].join("\n");
assert.match(privacy, /PostHog analytics is on by default/);
assert.match(privacy, /No thanks to turn it off/);
for (const copy of [none.text, privacy]) {
  assert.doesNotMatch(copy, /nothing is shared|until you say yes|only if you accept/i);
}
console.log("check-sl-137-cookie-banner: ok");
