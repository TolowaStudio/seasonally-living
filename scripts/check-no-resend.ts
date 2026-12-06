// Run: node --experimental-strip-types scripts/check-no-resend.ts   (SL-58)
// Resend is retired (Brevo transactional + Kit newsletter). Fails if Resend SDK, RESEND_* wiring, or send URLs return.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Paths where the word "Resend" may appear only in deprecation prose (never RESEND_* env names). */
const PROSE_OK = new Set(["docs/deploy.md", "src/lib/mail.ts"]);

const CODE_DIRS = ["src", "scripts", "docker"] as const;
const ROOT_CONFIG = [".env.example", "phase-secret-map.example.json", "Dockerfile", "cloudbuild.yaml", "README.md", "CLAUDE.md"] as const;

const FORBIDDEN = [
  /\bRESEND_[A-Z0-9_]+\b/,
  /resend\.com/i,
  /from\s+["']resend["']/,
  /@resend\//,
  /["']resend["']\s*:/,
];

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === "node_modules" || name === ".next") continue;
      walk(p, acc);
    } else if (/\.(ts|tsx|mjs|js|json|yaml|yml|md|example)$/.test(name)) acc.push(p);
  }
  return acc;
}

export function resendResidue(projectRoot: string): string[] {
  const found: string[] = [];
  const pkg = JSON.parse(readFileSync(join(projectRoot, "package.json"), "utf8"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const name of Object.keys(deps)) {
    if (name === "resend" || name.startsWith("@resend/")) found.push(`package.json dep ${name}`);
  }

  for (const rel of ROOT_CONFIG) {
    const p = join(projectRoot, rel);
    if (!existsSync(p)) continue;
    scanFile(rel, readFileSync(p, "utf8"), found);
  }

  for (const dir of CODE_DIRS) {
    const base = join(projectRoot, dir);
    if (!existsSync(base)) continue;
    for (const p of walk(base)) {
      const rel = relative(projectRoot, p);
      if (rel.endsWith("check-no-resend.ts")) continue;
      scanFile(rel, readFileSync(p, "utf8"), found);
    }
  }

  const mail = readFileSync(join(projectRoot, "src/lib/mail.ts"), "utf8");
  if (!/api\.brevo\.com/.test(mail)) found.push("src/lib/mail.ts must send through Brevo (api.brevo.com)");
  const audience = readFileSync(join(projectRoot, "src/lib/audience.ts"), "utf8");
  if (/resend/i.test(audience)) found.push("src/lib/audience.ts must not reference Resend (use Kit or Brevo)");

  const map = readFileSync(join(projectRoot, "phase-secret-map.example.json"), "utf8");
  if (/resend/i.test(map)) found.push("phase-secret-map.example.json must not map Resend secrets");

  return found;
}

function scanFile(rel: string, text: string, found: string[]) {
  let body = text;
  if (rel === "src/lib/mail.ts") {
    body = text
      .split("\n")
      .filter((line) => !/^\/\/.*Resend/i.test(line))
      .join("\n");
  }
  if (PROSE_OK.has(rel)) {
    for (const re of FORBIDDEN) {
      if (re.test(text)) found.push(`${rel}: ${re}`);
    }
    return;
  }
  for (const re of FORBIDDEN) {
    if (re.test(body)) found.push(`${rel}: ${re}`);
  }
}

assert.deepEqual(resendResidue(root), [], "Resend is retired (SL-58); remove the references above");
console.log("ok: no Resend dependency or RESEND_* wiring in repo");