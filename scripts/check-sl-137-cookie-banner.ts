// Run: node --experimental-strip-types scripts/check-sl-137-cookie-banner.ts   (SL-137)
// Renders <Tracking /> in the three consent states, for every banner configuration: no banner or privacy copy may
// claim nothing is shared before consent. With PostHog on, the copy must say analytics are on by default, PostHog
// must load before a choice and after Accept, and No thanks must turn it off.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

// Tag config is read once at import, so every banner configuration runs in its own process.
const POSTHOG = { NEXT_PUBLIC_POSTHOG_KEY: randomUUID() };
const GOOGLE = { NEXT_PUBLIC_GA4_ID: randomUUID() };
const META = { NEXT_PUBLIC_META_PIXEL_ID: randomUUID() };
const CONFIGS: Record<string, Record<string, string>> = {
  posthog: POSTHOG,
  "posthog + google + meta": { ...POSTHOG, ...GOOGLE, ...META },
  "google, default denied": GOOGLE,
  "google, default granted": { ...GOOGLE, NEXT_PUBLIC_CONSENT_DEFAULT: "granted" },
  meta: META,
};
const config = process.env.SL137_CONFIG;
if (!config) {
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NEXT_PUBLIC_")));
  for (const [name, env] of Object.entries(CONFIGS)) {
    const run = spawnSync(process.execPath, ["--experimental-strip-types", fileURLToPath(import.meta.url)], {
      env: { ...inherited, ...env, SL137_CONFIG: name } as NodeJS.ProcessEnv,
      stdio: "inherit",
    });
    assert.equal(run.status, 0, `banner configuration failed: ${name}`);
  }
  console.log("check-sl-137-cookie-banner: ok");
  process.exit(0);
}
const posthog = "NEXT_PUBLIC_POSTHOG_KEY" in CONFIGS[config];

register("./test-support/ts-loader.mjs", import.meta.url);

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
  assert.equal(loaded(), posthog, "no choice: PostHog loads when configured");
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
const accepted = await visit("Accept");
assert.deepEqual([accepted.banner, accepted.loaded, accepted.stored], [false, posthog, "granted"], "Accept: PostHog stays on");
assert.ok(!accepted.calls.includes("out"));

const declined = await visit("No thanks");
assert.deepEqual([declined.banner, declined.loaded, declined.stored], [false, false, "denied"], "No thanks: PostHog off");
assert.deepEqual(declined.calls, ["out"], "No thanks: opt_out_capturing on the running tag");

if (posthog) {
  assert.match(none.text, /on by default/i, "banner must say analytics run by default");
  assert.match(none.text, /replay/i, "banner must mention session replay");
  assert.match(none.text, /No thanks to turn this off/i, "banner must offer the opt-out");
}

const privacy = [PRIVACY_INTRO, ...PRIVACY_SECTIONS.flatMap((s) => s.body)].join("\n");
assert.match(privacy, /PostHog analytics is on by default/);
assert.match(privacy, /No thanks to turn it off/);
for (const copy of [none.text, privacy]) {
  assert.doesNotMatch(copy, /nothing is shared|until you say yes|only if you accept/i);
}
