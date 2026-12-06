// Proves subscription writer tiers: no API key path, Claude limit → Neon → Composer, dry-run untouched, Opus refused.
// Run: node --experimental-strip-types scripts/check-writer-runner.ts
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  isRetryableWriterError,
  refuseUnattendedModel,
  runWriterTierChain,
  type SpawnLike,
} from "./content/writer-runner.ts";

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

type SpawnPlan = Record<string, "limit" | "ok" | "missing" | "usage" | "array-ok" | "composer-wrap">;

function mockSpawn(
  plan: SpawnPlan,
  hooks?: { onClaude?: (args: string[], input?: string) => void; onAgy?: (args: string[]) => void },
): SpawnLike {
  return (cmd, args, opts) => {
    const joined = args.join(" ");
    const input = typeof opts?.input === "string" ? opts.input : undefined;
    const emit = (payload: unknown) => ({ status: 0 as const, stdout: JSON.stringify(payload), stderr: "" });
    if (cmd === "sh" && joined.includes("command -v")) {
      const bin = args.at(-1) ?? "";
      if (plan[bin] === "missing") return { status: 1, stdout: "", stderr: "" };
      return { status: 0, stdout: `/mock/${bin}`, stderr: "" };
    }
    if (cmd === "claude") {
      hooks?.onClaude?.(args, input);
      if (plan.claude === "limit") return { status: 1, stdout: "", stderr: "usage limit reached for session" };
      if (plan.claude === "missing") return { status: 127, stdout: "", stderr: "not found" };
      if (plan.claude === "usage") {
        return { status: 1, stdout: "", stderr: "Input must be provided via --print or stdin" };
      }
      if (plan.claude === "array-ok") {
        return emit([
          { type: "assistant", message: { role: "assistant", content: [] } },
          {
            type: "result",
            subtype: "success",
            is_error: false,
            structured_output: sampleDraft,
            result: JSON.stringify(sampleDraft),
          },
        ]);
      }
      return emit(sampleDraft);
    }
    if (cmd === "agy") {
      hooks?.onAgy?.(args);
      if (plan.agy === "limit") return { status: 1, stdout: "", stderr: "rate limit" };
      if (plan.agy === "missing") return { status: 127, stdout: "", stderr: "not found" };
      return emit(sampleDraft);
    }
    if (cmd === "cursor-agent") {
      if (joined.includes("status")) return { status: 0, stdout: "Logged in as test@example.com", stderr: "" };
      if (plan["cursor-agent"] === "missing") return { status: 127, stdout: "", stderr: "not found" };
      if (plan["cursor-agent"] === "composer-wrap") {
        return {
          status: 0,
          stdout: JSON.stringify({ type: "result", result: JSON.stringify(sampleDraft), subtype: "success" }),
          stderr: "",
        };
      }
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
for (const rel of [
  "scripts/content/lib.ts",
  "scripts/content/run-weekly-draft.sh",
  "scripts/content/writer-runner.ts",
  "scripts/content/draft-week.ts",
  "scripts/content/draft-from-transcript.ts",
]) {
  assertNoPaidAnthropicPath(rel);
}
const caption = "scripts/content/caption-video.ts";
if (readFileSync(caption, "utf8").includes("callWriter") || readFileSync(caption, "utf8").includes("runWriter")) {
  assertNoPaidAnthropicPath(caption);
}

assert.throws(() => refuseUnattendedModel("claude-opus-5-5"), /refusing/);

assert.equal(isRetryableWriterError("Input must be provided", "", 1), true);
assert.equal(isRetryableWriterError("Model output was not JSON", "", 1), true);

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

const composerWrapped = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "draft one post",
  spawn: mockSpawn({ claude: "limit", agy: "limit", "cursor-agent": "composer-wrap" }),
  tiers: ["claude-max", "neon", "composer"],
});
assert.equal(composerWrapped.tier, "composer");
assert.equal(composerWrapped.draft.title, "Check post");
assert.equal(composerWrapped.draft.facebook, "Hello Wenatchee.");

let claudeInput: string | undefined;
let claudeArgs: string[] | undefined;
runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "unique prompt body for argv test",
  spawn: mockSpawn({ claude: "ok", agy: "ok", "cursor-agent": "ok" }, {
    onClaude: (args, input) => {
      claudeArgs = args;
      claudeInput = input;
    },
  }),
  tiers: ["claude-max"],
});
assert.ok(claudeInput?.includes("unique prompt body for argv test"), "claude prompt must be passed on stdin");
assert.ok(
  !claudeArgs?.some((a) => a.includes("unique prompt body")),
  "claude prompt must not appear as a disallowedTools token",
);
const webSearchIdx = claudeArgs?.indexOf("WebSearch") ?? -1;
assert.ok(webSearchIdx >= 0 && webSearchIdx === (claudeArgs?.length ?? 0) - 1, "args must end with disallowed tool names");

const claudeArray = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "draft one post",
  spawn: mockSpawn({ claude: "array-ok", agy: "ok", "cursor-agent": "ok" }),
  tiers: ["claude-max"],
});
assert.equal(claudeArray.draft.title, "Check post");

let agyArgs: string[] | undefined;
runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "neon prompt marker xyz",
  spawn: mockSpawn({ claude: "limit", agy: "ok", "cursor-agent": "missing" }, { onAgy: (args) => { agyArgs = args; } }),
  tiers: ["neon"],
});
const agyP = agyArgs?.indexOf("-p") ?? -1;
assert.ok(agyP >= 0, "agy must use -p");
assert.ok(agyArgs![agyP + 1]?.includes("neon prompt marker xyz"), "agy prompt must follow -p immediately");

const claudeUsageFallback = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "draft one post",
  spawn: mockSpawn({ claude: "usage", agy: "ok", "cursor-agent": "missing" }),
  tiers: ["claude-max", "neon", "composer"],
});
assert.equal(claudeUsageFallback.tier, "neon");

assert.throws(
  () =>
    runWriterTierChain({
      model: "claude-haiku-5-5",
      user: "x",
      spawn: mockSpawn({ claude: "limit", agy: "limit", "cursor-agent": "missing" }),
    }),
  /No subscription writer tier/,
);

const lib = readFileSync("scripts/content/lib.ts", "utf8");
assert.ok(lib.includes("runWriterTierChain"), "lib.ts must call the subscription runner");

// Partial drafts: fail mid-week → no JSON or preview on disk.
const weekOut = mkdtempSync(join(tmpdir(), "sl-writer-week-"));
delete process.env.CONTENT_WRITER_TEST_FAIL_ON_CALL;
const partial = spawnSync(
  "node",
  [
    "--experimental-strip-types",
    "scripts/content/draft-week.ts",
    "--week",
    "2026-01-05",
    "--only",
    "Mon,Wed",
    "--out",
    weekOut,
  ],
  {
    encoding: "utf8",
    env: {
      ...process.env,
      CONTENT_WRITER_ANTIGRAVITY_CACHE: agCache,
      CONTENT_WRITER_TEST_OK_SPAWN: "1",
      CONTENT_WRITER_TEST_FAIL_ON_CALL: "2",
    },
  },
);
assert.notEqual(partial.status, 0, partial.stdout + partial.stderr);
const weekDir = join(weekOut, "2026-01-05");
const leftover = existsSync(weekDir)
  ? readdirSync(weekDir).filter((n) => n.endsWith(".json") || n === "preview.md")
  : [];
assert.deepEqual(leftover, [], `partial run must write no draft files (got ${leftover.join(", ")})`);

console.log("writer-runner checks passed");