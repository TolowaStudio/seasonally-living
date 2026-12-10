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
  hooks?: {
    onClaude?: (args: string[], input?: string, opts?: import("node:child_process").SpawnSyncOptions) => void;
    onAgy?: (args: string[], opts?: import("node:child_process").SpawnSyncOptions) => void;
    onComposer?: (args: string[], opts?: import("node:child_process").SpawnSyncOptions) => void;
  },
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
      hooks?.onClaude?.(args, input, opts);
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
      hooks?.onAgy?.(args, opts);
      if (plan.agy === "limit") return { status: 1, stdout: "", stderr: "rate limit" };
      if (plan.agy === "missing") return { status: 127, stdout: "", stderr: "not found" };
      return emit(sampleDraft);
    }
    if (cmd === "cursor-agent") {
      if (!joined.includes("status")) hooks?.onComposer?.(args, opts);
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

function walkFiles(root: string, acc: string[] = []): string[] {
  if (!existsSync(root)) return acc;
  for (const ent of readdirSync(root, { withFileTypes: true })) {
    const p = join(root, ent.name);
    if (ent.isDirectory()) walkFiles(p, acc);
    else acc.push(p);
  }
  return acc;
}

const needles = ["motion-anthropic-api-key", anthropicKey, "api.anthropic.com"] as const;
const scanFiles: string[] = [...walkFiles("scripts/content"), ...walkFiles("automation")];
for (const ent of readdirSync("scripts", { withFileTypes: true })) {
  if (ent.isFile() && !ent.name.startsWith("check-")) scanFiles.push(join("scripts", ent.name));
}
for (const rel of [...new Set(scanFiles)]) {
  const base = rel.split("/").pop() ?? "";
  if (base.startsWith("check-")) continue;
  const text = readFileSync(rel, "utf8");
  for (const needle of needles) {
    assert.equal(text.includes(needle), false, `${rel} must not reference ${needle}`);
  }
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
assert.ok(agyArgs?.includes("--mode") && agyArgs?.includes("plan"), "agy must run in plan mode");
assert.ok(agyArgs?.includes("--sandbox"), "agy must run sandboxed");

let composerArgs: string[] | undefined;
let composerCwd: string | undefined;
runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "composer tier",
  spawn: mockSpawn({ claude: "missing", agy: "missing", "cursor-agent": "ok" }, {
    onComposer: (args, o) => {
      composerArgs = args;
      composerCwd = typeof o?.cwd === "string" ? o.cwd : undefined;
    },
  }),
  tiers: ["composer"],
});
assert.ok(composerArgs?.includes("--mode") && composerArgs?.includes("ask"), "cursor-agent must use ask mode");
assert.equal(composerArgs?.includes("--trust"), false, "cursor-agent must not use --trust");
assert.ok(composerCwd && composerCwd.includes("sl-writer-isolated"), "tiers must run outside repo cwd");

const badAg = join(mkdtempSync(join(tmpdir(), "sl-writer-bad-ag-")), "antigravity.json");
writeFileSync(badAg, JSON.stringify({ auth: { status: "unauthenticated" } }) + "\n");
const priorCache = process.env.CONTENT_WRITER_ANTIGRAVITY_CACHE;
process.env.CONTENT_WRITER_ANTIGRAVITY_CACHE = badAg;
const neonSkip = runWriterTierChain({
  model: "claude-haiku-5-5",
  user: "skip neon",
  spawn: mockSpawn({ claude: "limit", agy: "ok", "cursor-agent": "ok" }),
  tiers: ["claude-max", "neon", "composer"],
});
process.env.CONTENT_WRITER_ANTIGRAVITY_CACHE = priorCache;
assert.equal(neonSkip.tier, "composer");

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

const okOut = mkdtempSync(join(tmpdir(), "sl-writer-ok-"));
delete process.env.CONTENT_WRITER_TEST_FAIL_ON_CALL;
const okRun = spawnSync(
  "node",
  [
    "--experimental-strip-types",
    "scripts/content/draft-week.ts",
    "--week",
    "2026-01-05",
    "--only",
    "Mon",
    "--out",
    okOut,
  ],
  {
    encoding: "utf8",
    env: {
      ...process.env,
      CONTENT_WRITER_ANTIGRAVITY_CACHE: agCache,
      CONTENT_WRITER_TEST_OK_SPAWN: "1",
    },
  },
);
assert.equal(okRun.status, 0, okRun.stderr + okRun.stdout);
const okWeekDir = join(okOut, "2026-01-05");
const preview = readFileSync(join(okWeekDir, "preview.md"), "utf8");
assert.match(preview, /\*\*Writer tier:\*\*/, "preview.md must record writer tier");
const jsonName = readdirSync(okWeekDir).find((n) => n.endsWith(".json"));
assert.ok(jsonName, "expected one draft json");
const doc = JSON.parse(readFileSync(join(okWeekDir, jsonName!), "utf8")) as { _draftMeta?: { writerTier?: string } };
assert.ok(doc._draftMeta?.writerTier, "draft json must set _draftMeta.writerTier");

console.log("writer-runner checks passed");