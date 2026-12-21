// Run: node --experimental-strip-types scripts/check-posthog-fleet-standard.ts   (SHOP-1233)
// Behavioral test of Seasonally Living's PostHog bootstrap script and consent opt-out/re-opt-in sync.
import assert from "node:assert/strict";
import vm from "node:vm";
import { buildPostHogInitScript } from "../src/lib/posthog-init-script.ts";

function runBootstrap(hostname: string, storedConsent: string | null) {
  const initCalls: Array<{ key: string; config: Record<string, unknown> }> = [];
  const registerCalls: Array<Record<string, unknown>> = [];
  let optInCalls = 0;

  const stubPosthog = {
    __SV: 1,
    init(key: string, config: Record<string, unknown>) {
      initCalls.push({ key, config });
      const loaded = config.loaded as ((ph: unknown) => void) | undefined;
      loaded?.({ opt_in_capturing: () => { optInCalls += 1; } });
    },
    opt_in_capturing() {
      optInCalls += 1;
    },
    register(props: Record<string, unknown>) {
      registerCalls.push(props);
    },
  };

  const sandbox = {
    location: { hostname },
    localStorage: {
      getItem: (k: string) => (k === "sl-consent" ? storedConsent : null),
    },
    document: {
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore: () => {} } }],
    },
    window: { posthog: stubPosthog },
    posthog: stubPosthog,
  };

  const script = buildPostHogInitScript("phc_test_key_only", "https://us.i.posthog.com");
  vm.runInNewContext(script, sandbox);
  return { initCalls, registerCalls, optInCalls };
}

// 1. Both production hosts initialize PostHog with fleet-standard flags and call opt_in_capturing
//    (ensuring re-accepting after a prior opt-out + reload resumes capture).
for (const host of ["www.seasonallyliving.com", "seasonallyliving.com"]) {
  const res = runBootstrap(host, null);
  assert.equal(res.initCalls.length, 1, `${host}: should init once`);
  const cfg = res.initCalls[0].config;
  assert.equal(cfg.autocapture, true, `${host}: autocapture on`);
  assert.equal(cfg.capture_pageview, "history_change", `${host}: history_change pageview`);
  assert.equal(cfg.capture_pageleave, true, `${host}: pageleave on`);
  assert.equal(cfg.capture_performance, true, `${host}: web vitals on`);
  assert.equal(cfg.capture_exceptions, true, `${host}: exception autocapture on`);
  assert.equal(cfg.disable_session_recording, false, `${host}: session recording on`);
  assert.equal((cfg.session_recording as { maskAllInputs?: boolean })?.maskAllInputs, true, `${host}: inputs masked`);
  assert.ok(res.optInCalls >= 1, `${host}: must clear any prior opt-out on init`);
  assert.equal(res.registerCalls[0]?.site, "www.seasonallyliving.com");
  assert.equal(res.registerCalls[0]?.venture, "seasonally-living");
}

// 2. Non-production / preview hosts never initialize PostHog.
for (const host of ["seasonally-living-bwwskun44q-uw.a.run.app", "localhost"]) {
  const res = runBootstrap(host, "granted");
  assert.equal(res.initCalls.length, 0, `${host}: preview/local host must skip init`);
}

// 3. Declined consent skips init even on production host.
{
  const res = runBootstrap("www.seasonallyliving.com", "denied");
  assert.equal(res.initCalls.length, 0, "denied consent must skip init");
}

// 4. setConsent syncs opt_out_capturing and opt_in_capturing against window.posthog.
{
  const store = new Map<string, string>();
  let optOut = 0;
  let optIn = 0;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
    posthog: {
      opt_out_capturing: () => { optOut += 1; },
      opt_in_capturing: () => { optIn += 1; },
    },
    dispatchEvent: () => {},
    addEventListener() {},
    removeEventListener() {},
    location: { reload: () => {} },
  };
  (globalThis as unknown as { Event: unknown }).Event = class {};
  const { setConsent } = await import("../src/lib/consent.ts");

  setConsent("denied");
  assert.equal(optOut, 1, "denied must call posthog.opt_out_capturing()");
  assert.equal(optIn, 0);

  setConsent("granted");
  assert.equal(optIn, 1, "granted must call posthog.opt_in_capturing()");
}

console.log("check-posthog-fleet-standard: ok");
