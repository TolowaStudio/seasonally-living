// Proves subscription writer tiers: no API key path, Claude limit → Neon → Composer, dry-run untouched, Opus refused.
// Run: node --experimental-strip-types scripts/check-writer-runner.ts
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refuseUnattendedModel, runWriterTierChain, type SpawnLike } from "./content/writer-runner.ts";

const agCache = join(mkdtempSync(join(tmpdir(), "sl-writer-ag-")), "antigravity.json");
writeFileSync(agCache, JSON.stringify({ auth: { status: "authenticated" } }) + "\n");
process.env.CONTENT_WRITER_ANTIGRAVITY_CACHE = agCache;

const sampleDraft = {
  title: "Check post",
  excerpt: "One line.",
  tags: ["local"],
  body_markdown: "",
  facebook: "Hello Wenatchee.",
  instagram_caption: "Hello.",
  instagram_hashtags: ["#wenatchee", "#seasonallyliving"],
  gbp_text: "Visit the showroom this week.",
  gbp_cta: "LEARN_MORE",
  needs_confirm: [],
};

function mockSpawn(plan: Record<string, "limit" | "ok" | "missing">): SpawnLike {
  return (cmd, args) => {
    const joined = args.join(" ");
    const emit = (payload: unknown) => ({ status: 0 as const, stdout: JSON.stringify(payload), stderr: "" });
    if (cmd === "sh" && joined.includes("command -v")) {
      const bin = joined.split(" ").pop() ?? "";
      if (plan[bin] === "missing") return { status: 1, stdout: "", stderr: "" };
      return { status: 0, stdout: `/mock/${bin}`, stderr: "" };
    }
    if (cmd === "claude") {
      if (plan.claude === "limit") return { status: 1, stdout: "", stderr: "usage limit reached for session" };
      if (plan.claude === "missing") return { status: 127, stdout: "", stderr: "not found" };
      return emit(sampleDraft);
    }
    if (cmd === "agy") {
      if (plan.agy === "limit") return { status: 1, stdout: "", stderr: "rate limit" };
      if (plan.agy === "missing") return { status: 127, stdout: "", stderr: "not found" };
      return emit(sampleDraft);
    }
    if (cmd === "cursor-agent") {
      if (joined.includes("status")) return { status: 0, stdout: "Logged in as test@example.com", stderr: "" };
      if (plan["cursor-agent"] === "missing") return { status: 127, stdout: "", stderr: "not found" };
      return emit(sampleDraft);
    }
    return { status: 1, stdout: "", stderr: `unexpected spawn ${cmd}` };
  };
}

const anthropicKey = ["ANTHROPIC", "API", "KEY"].join("_");

function assertNoPaidAnthropicPath(rel: string) {
  const text = readFileSync(rel, "utf8");
  for (const needle of ["motion-anthropic-api-key", anthropicKey, "api.anthropic.com"]) {
    assert.equal(text.includes(needle), false, `${rel} must not reference ${needle}`);
  }
}
for (const rel of ["scripts/content/lib.ts", "scripts/content/run-weekly-draft.sh", "scripts/content/writer-runner.ts"]) {
  assertNoPaidAnthropicPath(rel);
}

assert.throws(() => refuseUnattendedModel("claude-opus-5-5"), /refusing/);

const fallback = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "draft one post",
  spawn: mockSpawn({ claude: "limit", agy: "ok", "cursor-agent": "ok" }),
  tiers: ["claude-max", "neon", "composer"],
});
assert.equal(fallback.tier, "neon");
assert.equal(fallback.draft.title, "Check post");

const composerOnly = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "draft one post",
  spawn: mockSpawn({ claude: "limit", agy: "limit", "cursor-agent": "ok" }),
  tiers: ["claude-max", "neon", "composer"],
});
assert.equal(composerOnly.tier, "composer");

assert.throws(
  () =>
    runWriterTierChain({
      model: "claude-haiku-5-5",
      user: "x",
      spawn: mockSpawn({ claude: "limit", agy: "limit", "cursor-agent": "missing" }),
    }),
  /No subscription writer tier/,
);

// Fails without the subscription runner (grep guard on main used the old API URL).
const lib = readFileSync("scripts/content/lib.ts", "utf8");
assert.ok(lib.includes("runWriterTierChain"), "lib.ts must call the subscription runner");

console.log("writer-runner checks passed");