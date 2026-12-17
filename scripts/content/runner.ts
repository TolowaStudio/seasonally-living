// Subscription-first model runner for the content scripts (SL-43, TS-3293). No API key, no gcloud secret
// read, no direct HTTP call to a model vendor. Tiers are tried in order; the first that returns a usable
// draft wins, and its name is recorded in the draft (meta.tier) and in preview.md:
//   1. claude   Claude Max through `claude -p` (host's own sign-in). Haiku or Sonnet only.
//   2. neon     Gemini through Antigravity (`neon` on PATH, else the `gemini` CLI), where signed in.
//   3. composer Composer through the Cursor agent CLI (`agent`).
// A limit, rate-limit, auth error, timeout, missing CLI or an unparseable answer moves to the next tier.
// If every tier fails, runWriter throws NoTierAvailable and the caller exits non-zero before writing
// anything. Test hooks: SL_CLAUDE_BIN, SL_NEON_BIN, SL_COMPOSER_BIN replace the executables;
// SL_TIERS=claude,neon,composer picks a subset or order.
import { spawn } from "node:child_process";

export type Tier = "claude" | "neon" | "composer";
export const ALL_TIERS: Tier[] = ["claude", "neon", "composer"];

export class NoTierAvailable extends Error {}

/** Unattended runs use Haiku or Sonnet only. Throws on Opus or Fable (any spelling). */
export function assertAllowedModel(model: string): void {
  if (/opus|fable/i.test(model)) throw new Error(`refusing ${model}: unattended runs use Haiku or Sonnet only`);
}

const TIMEOUT_MS = Number(process.env.SL_TIER_TIMEOUT_MS ?? 180_000);

function run(bin: string, args: string[], input: string): Promise<{ code: number | null; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    // Never hand a paid key to a child: the subscription CLIs must use their own sign-in.
    const env = { ...process.env };
    for (const k of Object.keys(env)) if (/^(ANTHROPIC|GEMINI|GOOGLE|CURSOR)_API_KEY/.test(k)) delete env[k];
    const child = spawn(bin, args, { env, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, out, err });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}

/** Pull the first balanced JSON object out of a reply (models sometimes wrap it in a fence or prose). */
export function extractJson(text: string): Record<string, unknown> {
  for (let start = text.indexOf("{"); start >= 0; start = text.indexOf("{", start + 1)) {
    for (let end = text.lastIndexOf("}"); end > start; end = text.lastIndexOf("}", end - 1)) {
      try {
        const v = JSON.parse(text.slice(start, end + 1));
        if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
      } catch {
        /* try a shorter slice */
      }
    }
  }
  throw new Error("reply held no JSON object");
}

function claudeAlias(model: string): string {
  return /haiku/i.test(model) ? "haiku" : "sonnet";
}

/** Executables to try for a tier, in order. Neon is Antigravity: the `neon` alias, else the `gemini` CLI. */
function invocations(tier: Tier, model: string): { bin: string; args: string[] }[] {
  if (tier === "claude") return [{ bin: process.env.SL_CLAUDE_BIN ?? "claude", args: ["-p", "--model", claudeAlias(model), "--tools", "", "--output-format", "text"] }];
  if (tier === "neon") {
    if (process.env.SL_NEON_BIN) return [{ bin: process.env.SL_NEON_BIN, args: ["-p", ""] }];
    return [
      { bin: "neon", args: ["-p", ""] },
      { bin: process.env.SL_GEMINI_BIN ?? "gemini", args: ["-p", ""] },
    ];
  }
  return [{ bin: process.env.SL_COMPOSER_BIN ?? "agent", args: ["-p", "--mode", "ask", "--model", process.env.SL_COMPOSER_MODEL ?? "composer-2.5", "--output-format", "text"] }];
}

export function tierOrder(): Tier[] {
  const want = (process.env.SL_TIERS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const list = want.length ? want.filter((t): t is Tier => (ALL_TIERS as string[]).includes(t)) : ALL_TIERS;
  return list.length ? list : ALL_TIERS;
}

/** Ask the tiers in order. `prompt` must already say "reply with only a JSON object". */
export async function runTiers(model: string, prompt: string): Promise<{ tier: Tier; json: Record<string, unknown> }> {
  assertAllowedModel(model);
  const why: string[] = [];
  for (const tier of tierOrder()) {
    let got: Record<string, unknown> | undefined;
    for (const { bin, args } of invocations(tier, model)) {
      try {
        const r = await run(bin, args, prompt);
        if (r.code !== 0) {
          why.push(`${tier} (${bin}): exit ${r.code} (${(r.err || r.out).trim().slice(0, 160).replace(/\s+/g, " ")})`);
          continue;
        }
        got = extractJson(r.out);
        break;
      } catch (e) {
        // A missing CLI (ENOENT) or an unreadable reply moves to the next candidate, then the next tier.
        why.push(`${tier} (${bin}): ${(e as Error).message}`);
      }
    }
    if (got) return { tier, json: got };
    console.error(`content runner: ${tier} unavailable, trying next tier`);
  }
  throw new NoTierAvailable(`No model tier is available (Claude Max, Neon, Composer all failed). Nothing was written.\n  ${why.join("\n  ")}`);
}
