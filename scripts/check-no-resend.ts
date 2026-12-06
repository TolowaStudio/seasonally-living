// Run: node --experimental-strip-types scripts/check-no-resend.ts   (SL-58)
// Resend is retired (Brevo transactional + Kit newsletter). Fails if Resend SDK, RESEND_* wiring, or send URLs return.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Deprecation prose only (still must not contain RESEND_* env names). */
const PROSE_OK = new Set(["docs/deploy.md"]);

const WALK_DIRS = ["src", "scripts", "docker", "studio", ".github", "docs"] as const;
const ROOT_FILES = [
  ".env.example",
  "phase-secret-map.example.json",
  "Dockerfile",
  "cloudbuild.yaml",
  "README.md",
  "CLAUDE.md",
  "next.config.ts",
  "docs/deploy.md",
] as const;

const SCAN_FILE = /\.(ts|tsx|mjs|js|json|yaml|yml|md|example|sh)$/;

const FORBIDDEN = [
  /\bRESEND_[A-Z0-9_]+\b/i,
  /resend\.com/i,
  /(?:from|import|require)\s*\(?\s*["']@?resend(?:\/|["'])/i,
  /@resend\//i,
  /["']resend["']\s*:/,
];

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === "node_modules" || name === ".next") continue;
      walk(p, acc);
    } else if (SCAN_FILE.test(name)) acc.push(p);
  }
  return acc;
}

function stripLineComments(text: string) {
  return text
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");
}

function pkgResidue(pkgPath: string, rel: string, found: string[]) {
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  const deps = {
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.optionalDependencies,
    ...pkg.peerDependencies,
  };
  for (const name of Object.keys(deps ?? {})) {
    if (name === "resend" || name.startsWith("@resend/")) found.push(`${rel} dep ${name}`);
  }
  for (const [k, v] of Object.entries<string>(pkg.scripts ?? {})) {
    if (/\bresend\b/i.test(v)) found.push(`${rel} script ${k}`);
  }
}

export function resendResidue(projectRoot: string): string[] {
  const found: string[] = [];
  pkgResidue(join(projectRoot, "package.json"), "package.json", found);
  const studioPkg = join(projectRoot, "studio/package.json");
  if (existsSync(studioPkg)) pkgResidue(studioPkg, "studio/package.json", found);

  for (const rel of ROOT_FILES) {
    const p = join(projectRoot, rel);
    if (!existsSync(p)) continue;
    scanFile(rel, readFileSync(p, "utf8"), found);
  }

  for (const dir of WALK_DIRS) {
    const base = join(projectRoot, dir);
    if (!existsSync(base)) continue;
    for (const p of walk(base)) {
      const rel = relative(projectRoot, p);
      if (rel.endsWith("check-no-resend.ts")) continue;
      scanFile(rel, readFileSync(p, "utf8"), found);
    }
  }

  const mustRead = (rel: string) => {
    const p = join(projectRoot, rel);
    if (!existsSync(p)) {
      found.push(`missing required file ${rel}`);
      return "";
    }
    return readFileSync(p, "utf8");
  };

  const mail = mustRead("src/lib/mail.ts");
  const mailBody = stripLineComments(mail);
  if (mail && !/BREVO_SEND_URL\s*=\s*["']https:\/\/api\.brevo\.com/.test(mail)) {
    found.push("src/lib/mail.ts must define BREVO_SEND_URL for api.brevo.com");
  }
  if (mail && /resend/i.test(mailBody)) found.push("src/lib/mail.ts must not reference Resend outside comments");

  const audience = stripLineComments(mustRead("src/lib/audience.ts"));
  if (audience && /resend/i.test(audience)) found.push("src/lib/audience.ts must not reference Resend (use Kit or Brevo)");

  const audCfg = mustRead("src/lib/audience-config.ts");
  if (audCfg && /\bresend\b/i.test(audCfg)) found.push("src/lib/audience-config.ts must not name Resend as a provider");

  const map = mustRead("phase-secret-map.example.json");
  if (!map) return found;
  if (/resend/i.test(map)) found.push("phase-secret-map.example.json must not map Resend secrets");

  let mapJson: { name: string; path?: string; key: string }[];
  try {
    mapJson = JSON.parse(map) as { name: string; path?: string; key: string }[];
  } catch {
    found.push("phase-secret-map.example.json is not valid JSON");
    return found;
  }
  const note = mapJson.find((e) => e.name === "NOTE_SIGNING_SECRET");
  if (!note || note.path !== "/") {
    found.push("phase-secret-map.example.json NOTE_SIGNING_SECRET must use path / on the seasonally-living app");
  }

  return found;
}

function scanFile(rel: string, text: string, found: string[]) {
  const body = rel === "src/lib/mail.ts" ? stripLineComments(text) : text;
  const target = PROSE_OK.has(rel) ? text : body;
  for (const re of FORBIDDEN) {
    if (re.test(target)) found.push(`${rel}: ${String(re)}`);
  }
}

// Self-test: detector catches a planted bad file in a minimal tree.
const tmp = mkdtempSync(join(tmpdir(), "sl58-resend-"));
const mapExample = readFileSync(join(root, "phase-secret-map.example.json"), "utf8");
try {
  writeFileSync(join(tmp, "package.json"), JSON.stringify({ name: "x", version: "0", dependencies: {} }));
  writeFileSync(join(tmp, "phase-secret-map.example.json"), mapExample);
  for (const rel of ["src/lib/mail.ts", "src/lib/audience.ts", "src/lib/audience-config.ts"] as const) {
    const p = join(tmp, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, readFileSync(join(root, rel), "utf8"));
  }
  mkdirSync(join(tmp, "scripts"), { recursive: true });
  writeFileSync(join(tmp, "scripts/planted-resend.ts"), "export const x = process.env.RESEND_API_KEY;\n");
} catch {
  rmSync(tmp, { recursive: true, force: true });
  throw new Error("self-test setup failed");
}
const planted = resendResidue(tmp);
rmSync(tmp, { recursive: true, force: true });
assert.ok(planted.some((s) => s.includes("planted-resend")), `self-test expected a hit, got: ${planted.join("; ")}`);

assert.deepEqual(resendResidue(root), [], "Resend is retired (SL-58); remove the references above");
console.log("ok: no Resend dependency or RESEND_* wiring in repo");