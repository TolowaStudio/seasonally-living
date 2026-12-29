// Checks the weekly draft wrapper (TOL-3371): the dry run works without a key and costs nothing, an
// Opus/Fable model is refused, and the launchd template fires on Sunday (Weekday 0) and points at the wrapper.
// Run: node --experimental-strip-types scripts/check-weekly-draft.ts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const sh = "scripts/content/run-weekly-draft.sh";
const env = { ...process.env, DRAFT_OUT_ROOT: `${process.env.TMPDIR ?? "/tmp"}/sl-weekly-check` };

const dry = spawnSync("bash", [sh, "--dry-run"], { env, encoding: "utf8" });
assert.equal(dry.status, 0, `dry run failed: ${dry.stderr}`);
assert.match(dry.stdout, /weekly draft: week=\d{4}-\d{2}-\d{2}/);

const opus = spawnSync("bash", [sh, "--dry-run"], { env: { ...env, DRAFT_MODEL: "claude-opus-5-5" }, encoding: "utf8" });
assert.equal(opus.status, 2, "an Opus model must be refused for the unattended run");

// macOS has no GNU `timeout`: the wrapper must not call it (it would exit 127 on the Mini every Sunday),
// and the portable cap it uses instead has to actually kill a runaway child.
const wrapper = readFileSync(sh, "utf8");
assert.ok(!/^\s*timeout\s/m.test(wrapper), "wrapper must not call GNU timeout (absent on stock macOS)");
assert.ok(wrapper.includes("alarm 3600"), "wrapper must cap the run at 60 minutes");
const cap = spawnSync("perl", ["-e", "alarm 1; exec @ARGV", "--", "sleep", "10"], { encoding: "utf8", timeout: 8000 });
assert.equal(cap.signal, "SIGALRM", "the perl alarm cap must kill a runaway child");

const plist = readFileSync("automation/launchd/com.tolowa.seasonally-living.draft-week.plist", "utf8");
assert.match(plist, /<key>Weekday<\/key><integer>0<\/integer>/, "must fire on Sunday");
assert.ok(plist.includes("scripts/content/run-weekly-draft.sh"), "must call the wrapper");

// launchd starts jobs with PATH=/usr/bin:/bin:/usr/sbin:/sbin, which has no node or gcloud. The first
// scheduled run died with "node: command not found" (exit 127). Under that PATH the wrapper must either
// work (it adds the Homebrew dirs) or stop with its own exit 3 naming the tool; never a bare 127.
const launchdPath = spawnSync("bash", [sh, "--dry-run"], { env: { ...env, PATH: "/usr/bin:/bin:/usr/sbin:/sbin" }, encoding: "utf8" });
assert.ok(
  launchdPath.status === 0 || (launchdPath.status === 3 && /'node' not found on PATH/.test(launchdPath.stderr)),
  `under launchd's PATH the wrapper exited ${launchdPath.status}: ${launchdPath.stderr}`,
);
assert.match(plist, /<key>PATH<\/key><string>[^<]*\/opt\/homebrew\/bin/, "plist must set a PATH that includes Homebrew");

// The job must load the host's own sign-in (~/.zshenv) before the wrapper: run the template's own command
// with a throwaway HOME whose .zshenv sets a marker, and a stand-in script that prints it.
const argv = [...plist.match(/<key>ProgramArguments<\/key>\s*<array>([\s\S]*?)<\/array>/)![1].matchAll(/<string>([^<]*)<\/string>/g)].map((m) => m[1]);
assert.deepEqual(argv.slice(0, 2), ["/bin/zsh", "-c"], "the job must start through zsh so ~/.zshenv is read");
if (existsSync("/bin/zsh")) {
  const home = mkdtempSync(join(tmpdir(), "sl-zshenv-"));
  writeFileSync(join(home, ".zshenv"), "export SL_SIGNIN_MARKER=loaded\n");
  const probe = join(home, "probe.sh");
  writeFileSync(probe, 'echo "marker=$SL_SIGNIN_MARKER"\n');
  const r = spawnSync(argv[0], [argv[1], argv[2], probe], { env: { HOME: home, PATH: "/usr/bin:/bin" }, encoding: "utf8" });
  assert.match(r.stdout, /marker=loaded/, `the job command did not load ~/.zshenv: ${r.stderr}`);
}

// A real (non-dry) run must leave preview.md at <root>/<week>/, where people and the runbook look for it.
const stubDir = mkdtempSync(join(tmpdir(), "sl-stub-"));
const stub = join(stubDir, "claude");
writeFileSync(stub, `#!/bin/bash\necho '{"title":"T","excerpt":"E","tags":["hearth"],"body_markdown":"","facebook":"f","instagram_caption":"i","instagram_hashtags":["#a"],"gbp_text":"g","gbp_cta":"LEARN_MORE","needs_confirm":[]}'\n`);
chmodSync(stub, 0o755);
const root = join(stubDir, "weekly");
const real = spawnSync("bash", [sh], { env: { ...process.env, DRAFT_OUT_ROOT: root, SL_CLAUDE_BIN: stub, SL_TIERS: "claude" }, encoding: "utf8" });
assert.equal(real.status, 0, real.stderr);
const week = /week=(\d{4}-\d{2}-\d{2})/.exec(real.stdout)![1];
assert.ok(existsSync(join(root, week, "preview.md")), `no preview.md at ${root}/${week}/`);

// The installer renders the template with the real checkout path and home, leaves no placeholder, and
// writes a valid plist. --no-load keeps the check from touching launchctl (a real job could be loaded).
const installer = "scripts/content/install-weekly-schedule.sh";
const shown = spawnSync("bash", [installer], { encoding: "utf8" });
assert.equal(shown.status, 0, shown.stderr);
assert.ok(!shown.stdout.includes("REPLACE_ME"), "rendered plist still has a placeholder");
const wrapperPath = /<string>([^<]*run-weekly-draft\.sh)<\/string>/.exec(shown.stdout)?.[1];
assert.ok(wrapperPath && existsSync(wrapperPath), `rendered plist points at ${wrapperPath}, which does not exist`);
const fakeHome = mkdtempSync(join(tmpdir(), "sl-install-"));
const agents = join(fakeHome, "LaunchAgents");
const ienv = { ...process.env, HOME: fakeHome, LAUNCH_AGENTS_DIR: agents };
const dest = join(agents, "com.tolowa.seasonally-living.draft-week.plist");
const inst = spawnSync("bash", [installer, "--install", "--no-load"], { env: ienv, encoding: "utf8" });
assert.equal(inst.status, 0, inst.stderr);
assert.ok(existsSync(dest) && !readFileSync(dest, "utf8").includes("REPLACE_ME"), "install must write a filled-in plist");
if (process.platform === "darwin") {
  assert.equal(spawnSync("plutil", ["-lint", dest]).status, 0, "installed plist must lint");
}
const gone = spawnSync("bash", [installer, "--uninstall", "--no-load"], { env: ienv, encoding: "utf8" });
assert.equal(gone.status, 0, gone.stderr);
assert.ok(!existsSync(dest), "uninstall must remove the plist");
assert.equal(spawnSync("bash", [installer, "--bogus"], { encoding: "utf8" }).status, 2, "unknown flag must be refused");

// ---- SL-43: subscription-first runner, no paid key ----
// 1. No secret read, no paid-key variable and no direct Anthropic API call anywhere in scripts/ or automation/
//    (this check is the one file allowed to name them).
const banned = /motion-anthropic-api-key|ANTHROPIC_API_KEY|api\.anthropic\.com|gcloud\s+secrets/;
const walk = (d: string): string[] =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
for (const f of [...walk("scripts"), ...walk("automation")]) {
  if (f.endsWith("check-weekly-draft.ts")) continue;
  assert.ok(!banned.test(readFileSync(f, "utf8")), `${f} still reads a paid key or calls the Anthropic API`);
}

// 2. Fake CLIs: Claude hits a limit, Neon works; then Neon fails and Composer works; then everything fails.
const bin = mkdtempSync(join(tmpdir(), "sl-fakebin-"));
const fake = (name: string, body: string) => {
  const p = join(bin, name);
  writeFileSync(p, `#!/bin/bash\n${body}\n`);
  chmodSync(p, 0o755);
  return p;
};
const draftJson = JSON.stringify({ title: "T", excerpt: "E", tags: ["hearth"], body_markdown: "", facebook: "f", instagram_caption: "i", instagram_hashtags: ["#a"], gbp_text: "g", gbp_cta: "LEARN_MORE", needs_confirm: [] });
const limited = fake("claude", `echo "$@" >> "${bin}/claude.log"; echo "usage limit reached" >&2; exit 1`);
const neon = fake("neon", `echo '${draftJson}'`);
const composer = fake("agent", `echo '${draftJson}'`);
const failing = fake("fail", "echo 'not signed in' >&2; exit 1");
const call = (e: Record<string, string>, extra: string[] = []) => {
  const out = join(mkdtempSync(join(tmpdir(), "sl-out-")), "wk");
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/content/draft-week.ts", "--week", "2026-12-21", "--only", "Mon", "--out", out, ...extra], {
    env: { ...process.env, SL_CLAUDE_BIN: limited, SL_NEON_BIN: neon, SL_COMPOSER_BIN: composer, ...e },
    encoding: "utf8",
  });
  return { ...r, out };
};
const viaNeon = call({});
assert.equal(viaNeon.status, 0, viaNeon.stderr);
assert.match(readFileSync(join(viaNeon.out, "2026-12-21", "preview.md"), "utf8"), /Drafted by: neon/, "preview.md must name the tier");
assert.match(readFileSync(join(bin, "claude.log"), "utf8"), /--model haiku/, "Claude tier must run Haiku by default");
const viaComposer = call({ SL_NEON_BIN: failing });
assert.equal(viaComposer.status, 0, viaComposer.stderr);
assert.match(readFileSync(join(viaComposer.out, "2026-12-21", "preview.md"), "utf8"), /Drafted by: composer/);
const none = call({ SL_NEON_BIN: failing, SL_COMPOSER_BIN: failing });
assert.notEqual(none.status, 0, "no tier available must exit non-zero");
assert.match(none.stderr, /No model tier is available/);
assert.ok(!existsSync(none.out) || readdirSync(none.out).length === 0, "no partial drafts when no tier works");
// No `neon` alias on PATH (spawn ENOENT) must still reach the `gemini` CLI (Antigravity) before Composer.
const gemini = fake("gemini", `echo '${draftJson}'`);
const noAlias = call({ SL_NEON_BIN: "", PATH: bin, SL_GEMINI_BIN: gemini, SL_COMPOSER_BIN: failing });
assert.equal(noAlias.status, 0, noAlias.stderr);
assert.match(readFileSync(join(noAlias.out, "2026-12-21", "preview.md"), "utf8"), /Drafted by: neon/, "missing neon must fall back to gemini");
const nope = join(bin, "nope");
assert.notEqual(call({ SL_CLAUDE_BIN: nope, SL_NEON_BIN: nope, SL_COMPOSER_BIN: nope }).status, 0, "missing CLIs must exit non-zero");

// 3. A dry run makes no model call; Opus and Fable are refused by the wrapper and by the runner.
const spy = fake("spy", `echo called >> "${bin}/spy.log"; exit 1`);
const dryRun = call({ SL_CLAUDE_BIN: spy, SL_NEON_BIN: spy, SL_COMPOSER_BIN: spy }, ["--dry-run"]);
assert.equal(dryRun.status, 0, dryRun.stderr);
assert.ok(!existsSync(join(bin, "spy.log")), "--dry-run must not call any model CLI");
for (const m of ["claude-opus-5-5", "claude-fable-5-2"]) {
  assert.equal(spawnSync("bash", [sh, "--dry-run"], { env: { ...env, DRAFT_MODEL: m }, encoding: "utf8" }).status, 2, `${m} refused by the wrapper`);
  const r = call({}, ["--model", m]);
  assert.notEqual(r.status, 0, `${m} refused by the runner`);
  assert.match(r.stderr, /refusing/);
}

console.log("weekly-draft checks passed");
