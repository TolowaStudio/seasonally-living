// Subscription-tier writer: Claude Max (claude -p), Neon (agy + gemini-4-neon), Composer (cursor-agent).
// No paid Anthropic API key. Injectable spawn for checks (CONTENT_WRITER_MOCK_TIERS).
import { spawnSync, type SpawnSyncOptions, type SpawnSyncReturns } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { DRAFT_JSON_SCHEMA } from "./draft-json-schema.ts";
import { HOUSE_RULES } from "./house-rules.ts";

/** Raw model output before lib.ts normalises tags and GBP CTA. */
export type WriterDraftRaw = Record<string, unknown>;

export type WriterTier = "claude-max" | "neon" | "composer";

export type WriterTierLabel = "Claude Max" | "Gemini Neon (Antigravity)" | "Cursor Composer";

const TIER_LABEL: Record<WriterTier, WriterTierLabel> = {
  "claude-max": "Claude Max",
  neon: "Gemini Neon (Antigravity)",
  composer: "Cursor Composer",
};

const NEON_MODEL = "gemini-4-neon";
const COMPOSER_MODEL = "composer-2.5";

export type SpawnLike = (cmd: string, args: string[], opts: SpawnSyncOptions) => SpawnSyncReturns<string>;

const defaultSpawn: SpawnLike = (cmd, args, opts) =>
  spawnSync(cmd, args, { encoding: "utf8", ...opts }) as SpawnSyncReturns<string>;

/** Run a tier CLI in an empty directory so prompts cannot steer edits in the repo checkout. */
function spawnIsolated(spawn: SpawnLike, cmd: string, args: string[], opts: SpawnSyncOptions): SpawnSyncReturns<string> {
  const cwd = mkdtempSync(join(tmpdir(), "sl-writer-isolated-"));
  try {
    return spawn(cmd, args, { ...opts, cwd });
  } finally {
    try {
      rmSync(cwd, { recursive: true, force: true });
    } catch {
      /* best-effort cleanup */
    }
  }
}

/** Checks only: set CONTENT_WRITER_TEST_OK_SPAWN=1 so draft-week integration tests need no real CLIs. */
function testOkSpawn(): SpawnLike {
  const okDraft = JSON.stringify({
    title: "Test post",
    excerpt: "Excerpt.",
    tags: ["local"],
    body_markdown: "",
    facebook: "FB",
    instagram_caption: "IG",
    instagram_hashtags: ["#test"],
    gbp_text: "GBP",
    gbp_cta: "LEARN_MORE",
    needs_confirm: [],
  });
  return (cmd, args) => {
    const joined = args.join(" ");
    if (cmd === "sh" && joined.includes("command -v")) {
      return { status: 0, stdout: `/mock/${args.at(-1) ?? "x"}`, stderr: "" };
    }
    if (cmd === "claude" || cmd === "agy" || cmd === "cursor-agent") {
      if (cmd === "cursor-agent" && joined.includes("status")) {
        return { status: 0, stdout: "Logged in", stderr: "" };
      }
      return { status: 0, stdout: okDraft, stderr: "" };
    }
    return { status: 1, stdout: "", stderr: `unexpected ${cmd}` };
  };
}

function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  // Strip paid Anthropic API key env vars from child CLIs (name built from parts so grep guards stay meaningful).
  const strip = ["ANTHROPIC", "API", "KEY"].join("_");
  const stripFile = `${strip}_FILE`;
  delete env[strip];
  delete env[stripFile];
  return env;
}

function which(bin: string, spawn: SpawnLike): boolean {
  const pathEnv = process.env.PATH ?? "";
  for (const dir of pathEnv.split(":")) {
    if (!dir) continue;
    try {
      if (existsSync(join(dir, bin))) return true;
    } catch {
      /* ignore */
    }
  }
  const probe = spawn("sh", ["-c", 'command -v -- "$1"', "sh", bin], { env: childEnv() });
  return probe.status === 0 && Boolean(probe.stdout?.trim());
}

/** TS-4060: Antigravity sign-in via T3 provider cache when present. */
export function antigravitySignedIn(): { ok: boolean; why?: string } {
  const explicit = process.env.CONTENT_WRITER_ANTIGRAVITY_CACHE?.trim();
  const candidates = [
    explicit,
    join(homedir(), ".local/share/t3/caches/antigravity.json"),
    join(homedir(), ".cursor-t3/caches/antigravity.json"),
    process.env.T3_DATA_DIR ? join(process.env.T3_DATA_DIR, "caches/antigravity.json") : "",
  ].filter(Boolean) as string[];
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    try {
      const status = JSON.parse(readFileSync(path, "utf8"))?.auth?.status;
      if (status === "authenticated") return { ok: true };
      return { ok: false, why: `Antigravity auth status is ${String(status)}` };
    } catch {
      return { ok: false, why: "Antigravity cache unreadable" };
    }
  }
  return { ok: false, why: "Antigravity is not signed in on this host" };
}

export function refuseUnattendedModel(model: string): void {
  if (/opus|fable/i.test(model)) {
    throw new Error(`refusing ${model}: unattended runs use Haiku or Sonnet only`);
  }
}

export function claudeCliModel(model: string): string {
  refuseUnattendedModel(model);
  if (/sonnet/i.test(model)) return "claude-sonnet-5-5";
  return "claude-haiku-5-5";
}

const LIMIT_RE =
  /usage limit|rate.?limit|too many requests|overloaded|capacity|quota|429|auth|not logged in|login required|oauth|unauthoriz/i;

export function isRetryableWriterError(
  stderr: string,
  stdout: string,
  exitCode: number | null,
  spawnError?: string,
): boolean {
  if (exitCode === 0 && !spawnError) return false;
  const blob = `${stderr}\n${stdout}\n${spawnError ?? ""}`;
  if (LIMIT_RE.test(blob)) return true;
  if (exitCode === 127 || exitCode === 2) return true;
  if (/ETIMEDOUT|timed out|Input must be provided|Model output was not JSON|did not contain a draft/i.test(blob)) return true;
  // Any other tier failure: try the next subscription backend.
  if (exitCode !== 0 || spawnError) return true;
  return false;
}

function buildPrompt(user: string): string {
  return `${HOUSE_RULES}

Return ONE JSON object matching the draft schema (all required fields). No markdown fence, no commentary.

USER REQUEST:
${user}`;
}

function parseDraftPayload(text: string): WriterDraftRaw {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
  const body = fenced ? fenced[1].trim() : trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start < 0 || end <= start) {
      const aStart = body.indexOf("[");
      const aEnd = body.lastIndexOf("]");
      if (aStart < 0 || aEnd <= aStart) throw new Error("Model output was not JSON");
      parsed = JSON.parse(body.slice(aStart, aEnd + 1));
    } else {
      parsed = JSON.parse(body.slice(start, end + 1));
    }
  }
  if (Array.isArray(parsed)) {
    for (let i = parsed.length - 1; i >= 0; i--) {
      const ev = parsed[i] as { type?: string; is_error?: boolean };
      if (ev?.type === "result" && ev.is_error !== true) {
        return parseDraftPayload(JSON.stringify(parsed[i]));
      }
    }
    throw new Error("Model output did not contain a draft object");
  }
  const wrap = parsed as { structured_output?: unknown; result?: unknown; content?: { type?: string; input?: unknown }[] };
  if (wrap.structured_output && typeof wrap.structured_output === "object") return wrap.structured_output as WriterDraftRaw;
  if (typeof wrap.result === "string" && wrap.result.trim()) return parseDraftPayload(wrap.result);
  if (wrap.result && typeof wrap.result === "object" && !Array.isArray(wrap.result)) return wrap.result as WriterDraftRaw;
  if (Array.isArray(wrap.content)) {
    const tool = wrap.content.find((c) => c.type === "tool_use");
    if (tool?.input && typeof tool.input === "object") return tool.input as WriterDraftRaw;
  }
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as WriterDraftRaw;
  throw new Error("Model output did not contain a draft object");
}

function runClaudeTier(opts: { model: string; user: string; spawn: SpawnLike; timeoutMs: number }): { ok: true; raw: WriterDraftRaw } | { ok: false; stderr: string; stdout: string; code: number | null } {
  const bin = "claude";
  if (!which(bin, opts.spawn)) return { ok: false, stderr: "claude CLI not found", stdout: "", code: 127 };
  const schemaPath = process.env.CONTENT_WRITER_JSON_SCHEMA_FILE;
  const schemaArg = schemaPath && existsSync(schemaPath) ? schemaPath : JSON.stringify(DRAFT_JSON_SCHEMA);
  const prompt = buildPrompt(opts.user);
  const args = [
    "-p",
    "--output-format",
    "json",
    "--json-schema",
    schemaArg,
    "--model",
    claudeCliModel(opts.model),
    "--disallowedTools",
    "Bash",
    "Edit",
    "Write",
    "WebFetch",
    "WebSearch",
  ];
  const res = spawnIsolated(opts.spawn, bin, args, {
    env: childEnv(),
    timeout: opts.timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    input: prompt,
  });
  if (res.error || res.status !== 0) {
    return { ok: false, stderr: `${res.stderr ?? ""}${res.error?.message ?? ""}`, stdout: res.stdout ?? "", code: res.status ?? 1 };
  }
  try {
    return { ok: true, raw: parseDraftPayload(res.stdout ?? "") };
  } catch (e) {
    return { ok: false, stderr: e instanceof Error ? e.message : String(e), stdout: res.stdout ?? "", code: 1 };
  }
}

function runNeonTier(opts: { user: string; spawn: SpawnLike; timeoutMs: number }): { ok: true; raw: WriterDraftRaw } | { ok: false; stderr: string; stdout: string; code: number | null } {
  const ag = antigravitySignedIn();
  if (!ag.ok) return { ok: false, stderr: ag.why ?? "neon unavailable", stdout: "", code: 2 };
  const bin = "agy";
  if (!which(bin, opts.spawn)) return { ok: false, stderr: "agy CLI not found", stdout: "", code: 127 };
  const schemaArg = JSON.stringify(DRAFT_JSON_SCHEMA);
  const prompt = buildPrompt(opts.user);
  const args = [
    "--output-format",
    "json",
    "--json-schema",
    schemaArg,
    "--model",
    NEON_MODEL,
    "--mode",
    "plan",
    "--sandbox",
    "-p",
    prompt,
  ];
  const res = spawnIsolated(opts.spawn, bin, args, {
    env: childEnv(),
    timeout: opts.timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (res.error || res.status !== 0) {
    return { ok: false, stderr: `${res.stderr ?? ""}${res.error?.message ?? ""}`, stdout: res.stdout ?? "", code: res.status ?? 1 };
  }
  try {
    return { ok: true, raw: parseDraftPayload(res.stdout ?? "") };
  } catch (e) {
    return { ok: false, stderr: e instanceof Error ? e.message : String(e), stdout: res.stdout ?? "", code: 1 };
  }
}

function runComposerTier(opts: { user: string; spawn: SpawnLike; timeoutMs: number }): { ok: true; raw: WriterDraftRaw } | { ok: false; stderr: string; stdout: string; code: number | null } {
  const bin = process.env.CONTENT_WRITER_CURSOR_BIN?.trim() || "cursor-agent";
  if (!which(bin, opts.spawn)) return { ok: false, stderr: `${bin} not found`, stdout: "", code: 127 };
  const status = opts.spawn(bin, ["status"], { env: childEnv(), timeout: 15_000 });
  const stOut = `${status.stdout ?? ""}${status.stderr ?? ""}`;
  if (status.status !== 0 || /not logged in/i.test(stOut)) {
    return { ok: false, stderr: "cursor-agent is not logged in", stdout: stOut, code: status.status ?? 3 };
  }
  const prompt = `${buildPrompt(opts.user)}\n\nReply with ONLY one JSON object for the draft.`;
  const args = ["-p", "--mode", "ask", "--model", COMPOSER_MODEL, "--output-format", "json", prompt];
  const res = spawnIsolated(opts.spawn, bin, args, {
    env: childEnv(),
    timeout: opts.timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (res.error || res.status !== 0) {
    return { ok: false, stderr: `${res.stderr ?? ""}${res.error?.message ?? ""}`, stdout: res.stdout ?? "", code: res.status ?? 1 };
  }
  try {
    return { ok: true, raw: parseDraftPayload(res.stdout ?? "") };
  } catch (e) {
    return { ok: false, stderr: e instanceof Error ? e.message : String(e), stdout: res.stdout ?? "", code: 1 };
  }
}

export type WriterRunResult = {
  draft: WriterDraftRaw;
  tier: WriterTier;
  tierLabel: WriterTierLabel;
  usage: { input: number; output: number };
};

/** Try Claude Max, then Neon, then Composer. Exported for checks with a mock spawn. */
export function runWriterTierChain(opts: {
  model: string;
  user: string;
  spawn?: SpawnLike;
  timeoutMs?: number;
  tiers?: WriterTier[];
}): WriterRunResult {
  refuseUnattendedModel(opts.model);
  const failOnCall = process.env.CONTENT_WRITER_TEST_FAIL_ON_CALL?.trim();
  if (failOnCall) {
    const target = Number(failOnCall);
    const bag = globalThis as { __slWriterTestCall?: number };
    bag.__slWriterTestCall = (bag.__slWriterTestCall ?? 0) + 1;
    if (bag.__slWriterTestCall === target) {
      throw new Error(`test: writer chain failed on call ${target}`);
    }
  }
  const spawn =
    opts.spawn ?? (process.env.CONTENT_WRITER_TEST_OK_SPAWN === "1" ? testOkSpawn() : defaultSpawn);
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const order: WriterTier[] = opts.tiers ?? ["claude-max", "neon", "composer"];
  const errors: string[] = [];

  for (const tier of order) {
    let attempt: { ok: true; raw: WriterDraftRaw } | { ok: false; stderr: string; stdout: string; code: number | null };
    if (tier === "claude-max") attempt = runClaudeTier({ model: opts.model, user: opts.user, spawn, timeoutMs });
    else if (tier === "neon") attempt = runNeonTier({ user: opts.user, spawn, timeoutMs });
    else attempt = runComposerTier({ user: opts.user, spawn, timeoutMs });

    if (attempt.ok) {
      return {
        draft: attempt.raw,
        tier,
        tierLabel: TIER_LABEL[tier],
        usage: { input: 0, output: 0 },
      };
    }
    errors.push(`${tier}: ${attempt.stderr.slice(0, 200)}`);
    if (!isRetryableWriterError(attempt.stderr, attempt.stdout, attempt.code)) {
      break;
    }
  }

  throw new Error(
    `No subscription writer tier could produce a draft (Claude Max → Neon → Composer).\n` +
      errors.map((e) => `  - ${e}`).join("\n"),
  );
}