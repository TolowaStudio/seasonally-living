// SL-82: PostHog key + Search Console token are injected from build env, never committed.
// Run: node --experimental-strip-types scripts/check-sl-82-analytics-baked.ts
// Built-output proof (needs `npm run build` with the env set): node scripts/verify-sl-82-built.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Bash body of cloudbuild.yaml `require-analytics-substitutions` ($$ → $ for local bash). */
function extractCloudBuildGuardBash(cloud: string): string {
  const marker = "id: require-analytics-substitutions";
  const start = cloud.indexOf(marker);
  assert.notEqual(start, -1, "cloudbuild must define require-analytics-substitutions");
  const pipeIdx = cloud.indexOf("- |", start);
  assert.notEqual(pipeIdx, -1, "require-analytics-substitutions must use a bash script block");
  const envIdx = cloud.indexOf("    env:", pipeIdx);
  assert.notEqual(envIdx, -1, "require-analytics-substitutions must set POSTHOG_KEY/GSC_TOKEN env");
  const block = cloud.slice(pipeIdx + 3, envIdx);
  return block
    .split("\n")
    .map((line) => line.replace(/^ {8}/, ""))
    .join("\n")
    .replace(/\$\$/g, "$")
    .trim();
}

function runCloudBuildGuard(script: string, env: Record<string, string>): number {
  try {
    execFileSync("bash", ["-c", script], {
      cwd: root,
      env: { ...process.env, ...env },
      stdio: "pipe",
    });
    return 0;
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { status?: number };
    return typeof err.status === "number" ? err.status : 1;
  }
}

// 1. No literal PostHog project key (phc_...) in any tracked source file.
const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of tracked) {
  if (!/\.(ts|tsx|mjs|js|ya?ml|md|example)$|Dockerfile$/.test(f)) continue;
  let text: string;
  try { text = readFileSync(join(root, f), "utf8"); } catch { continue; }
  assert.doesNotMatch(text, /\bphc_[A-Za-z0-9]{20,}/, `${f}: PostHog key must not be committed`);
}

// 2. Config reads both values from env and has no fallback.
delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
delete process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
delete process.env.NEXT_PUBLIC_POSTHOG_HOST;
const off = await import("../src/lib/tracking-config.ts?off");
assert.equal(off.tracking.posthogKey, undefined, "no PostHog key without build env");
assert.equal(off.tracking.googleSiteVerification, undefined, "no verification token without build env");
assert.equal(off.tracking.posthogHost, "https://us.i.posthog.com");

process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key_for_check_only";
process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = "test-verification-token";
const on = await import("../src/lib/tracking-config.ts?on");
assert.equal(on.tracking.posthogKey, "phc_test_key_for_check_only");
assert.equal(on.tracking.googleSiteVerification, "test-verification-token");

// 3. Wiring: Dockerfile and cloudbuild pass both values through; layout and Tracking consume them.
const docker = readFileSync(join(root, "Dockerfile"), "utf8");
for (const n of ["NEXT_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION"]) {
  assert.match(docker, new RegExp(`ARG ${n}=\\n`), `Dockerfile ARG ${n} must default empty`);
  assert.match(docker, new RegExp(`${n}=\\$${n}`), `Dockerfile ENV must forward ${n}`);
}
const cloud = readFileSync(join(root, "cloudbuild.yaml"), "utf8");
assert.match(cloud, /--build-arg=NEXT_PUBLIC_POSTHOG_KEY=\$\{_POSTHOG_KEY\}/);
assert.match(cloud, /--build-arg=NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=\$\{_GOOGLE_SITE_VERIFICATION\}/);
assert.match(cloud, /_POSTHOG_KEY: ""/, "cloudbuild substitution default must be empty (set on the trigger)");
assert.match(cloud, /^  _GA4_ID: "?G-98Q2JGSYHZ"?$/m, "cloudbuild _GA4_ID default must be G-98Q2JGSYHZ (SL-142)");
assert.match(cloud, /^  _GOOGLE_SITE_VERIFICATION: ""$/m, "cloudbuild Search Console token default must be empty (SL-82)");
assert.match(cloud, /--build-arg=NEXT_PUBLIC_GA4_ID=\$\{_GA4_ID\}/);
assert.match(cloud, /id: require-analytics-substitutions/);
assert.match(
  cloud,
  /POSTHOG_KEY=\$\{_POSTHOG_KEY\}[\s\S]*GSC_TOKEN=\$\{_GOOGLE_SITE_VERIFICATION\}/,
  "cloudbuild guard must map substitutions into POSTHOG_KEY and GSC_TOKEN env",
);
const guardBash = extractCloudBuildGuardBash(cloud);
assert.match(guardBash, /test -n "\$\{POSTHOG_KEY\}"/, "guard must test PostHog substitution");
assert.match(guardBash, /test -n "\$\{GSC_TOKEN\}"/, "guard must test Search Console substitution");
assert.equal((guardBash.match(/exit 1/g) ?? []).length, 2, "guard must exit 1 when a substitution is empty");

assert.notEqual(
  runCloudBuildGuard(guardBash, { POSTHOG_KEY: "", GSC_TOKEN: "ci-dummy-verification-token" }),
  0,
  "guard must fail when PostHog substitution is empty",
);
assert.notEqual(
  runCloudBuildGuard(guardBash, { POSTHOG_KEY: "phc_ci_dummy", GSC_TOKEN: "" }),
  0,
  "guard must fail when Search Console substitution is empty",
);
assert.notEqual(
  runCloudBuildGuard(guardBash, { POSTHOG_KEY: "   ", GSC_TOKEN: "ci-dummy-verification-token" }),
  0,
  "guard must fail when PostHog substitution is whitespace-only",
);
assert.notEqual(
  runCloudBuildGuard(guardBash, { POSTHOG_KEY: "phc_ci_dummy", GSC_TOKEN: "  \t  " }),
  0,
  "guard must fail when Search Console substitution is whitespace-only",
);
assert.equal(
  runCloudBuildGuard(guardBash, {
    POSTHOG_KEY: "phc_ci_dummy",
    GSC_TOKEN: "ci-dummy-verification-token",
  }),
  0,
  "guard must pass when both substitutions are set",
);

assert.match(readFileSync(join(root, "src/app/layout.tsx"), "utf8"), /verification:\s*tracking\.googleSiteVerification/);
assert.match(readFileSync(join(root, "src/components/Tracking.tsx"), "utf8"), /posthog\.register\(\{site:/);

console.log("check-sl-82-analytics-baked: ok");
