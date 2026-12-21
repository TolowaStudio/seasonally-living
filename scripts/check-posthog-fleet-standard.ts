// Run: node --experimental-strip-types scripts/check-posthog-fleet-standard.ts   (SHOP-1233)
// Checks that PostHog loads on production hosts with fleet-standard capture (autocapture, web vitals,
// exception capture, session recording with masked inputs) unless the visitor opted out.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const trackingSrc = readFileSync(join(root, "src/components/Tracking.tsx"), "utf8");

assert.match(trackingSrc, /autocapture:true/, "autocapture must be enabled");
assert.match(trackingSrc, /capture_performance:true/, "web vitals / performance capture must be enabled");
assert.match(trackingSrc, /capture_exceptions:true/, "exception autocapture must be enabled");
assert.match(trackingSrc, /disable_session_recording:false/, "session recording must be enabled");
assert.match(trackingSrc, /maskAllInputs:true/, "session recording must mask inputs");
assert.match(trackingSrc, /www\.seasonallyliving\.com/, "production host guard must include www.seasonallyliving.com");
assert.match(trackingSrc, /consent !== "denied" && posthogEnabled/, "PostHog must load unless visitor opted out");

console.log("check-posthog-fleet-standard: ok");
