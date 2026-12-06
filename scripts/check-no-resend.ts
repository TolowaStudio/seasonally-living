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

  const audienceFile = mustRead("src/lib/audience.ts");
  const audience = stripLineComments(audienceFile);
  if (audience && /resend/i.test(audience)) found.push("src/lib/audience.ts must not reference Resend (use Kit or Brevo)");
  if (audienceFile && !/https:\/\/api\.kit\.com\/v4/.test(audienceFile)) {
    found.push("src/lib/audience.ts must use Kit API v4 (https://api.kit.com/v4) for confirmed subscribers");
  }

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

const mapExample = readFileSync(join(root, "phase-secret-map.example.json"), "utf8");

function seedMinimalTree(dir: string) {
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x", version: "0", dependencies: {} }));
  writeFileSync(join(dir, "phase-secret-map.example.json"), mapExample);
  for (const rel of ["src/lib/mail.ts", "src/lib/audience.ts", "src/lib/audience-config.ts"] as const) {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, readFileSync(join(root, rel), "utf8"));
  }
  mkdirSync(join(dir, "scripts"), { recursive: true });
}

/** Plant one bad artifact and assert the checker reports it (guards against silent regressions). */
function probe(label: string, mutate: (dir: string) => void, hit: (found: string[]) => boolean) {
  const dir = mkdtempSync(join(tmpdir(), "sl58-resend-"));
  try {
    seedMinimalTree(dir);
    mutate(dir);
    const found = resendResidue(dir);
    assert.ok(hit(found), `${label}: expected a hit, got: ${found.join("; ") || "(none)"}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

probe(
  "RESEND_* env wiring",
  (d) => writeFileSync(join(d, "scripts/planted-resend.ts"), "export const x = process.env.RESEND_API_KEY;\n"),
  (f) => f.some((s) => s.includes("planted-resend")),
);
probe(
  "resend package dependency",
  (d) => writeFileSync(join(d, "package.json"), JSON.stringify({ name: "x", version: "0", dependencies: { resend: "1.0.0" } })),
  (f) => f.some((s) => s.includes("package.json dep resend")),
);
probe(
  "resend SDK import",
  (d) => writeFileSync(join(d, "src/lib/bad-import.ts"), 'import { Resend } from "resend";\n'),
  (f) => f.some((s) => s.includes("bad-import.ts")),
);
probe(
  "resend.com URL",
  (d) => writeFileSync(join(d, "src/lib/bad-url.ts"), "export const u = \"https://api.resend.com/emails\";\n"),
  (f) => f.some((s) => s.includes("bad-url.ts")),
);
probe(
  "NOTE_SIGNING_SECRET Phase path",
  (d) => {
    const map = JSON.parse(mapExample) as { name: string; path?: string; key: string }[];
    const note = map.find((e) => e.name === "NOTE_SIGNING_SECRET");
    if (note) note.path = "/gcp";
    writeFileSync(join(d, "phase-secret-map.example.json"), JSON.stringify(map));
  },
  (f) => f.some((s) => s.includes("NOTE_SIGNING_SECRET")),
);
probe(
  "audience Kit API v4 URL",
  (d) => {
    let aud = readFileSync(join(d, "src/lib/audience.ts"), "utf8");
    aud = aud.replaceAll("https://api.kit.com/v4", "https://example.com/v1");
    writeFileSync(join(d, "src/lib/audience.ts"), aud);
  },
  (f) => f.some((s) => s.includes("audience.ts") && s.includes("Kit API v4")),
);

{
  const dir = mkdtempSync(join(tmpdir(), "sl58-resend-clean-"));
  try {
    seedMinimalTree(dir);
    assert.deepEqual(resendResidue(dir), [], "minimal clean tree should have no Resend residue");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

assert.deepEqual(resendResidue(root), [], "Resend is retired (SL-58); remove the references above");
console.log("ok: no Resend dependency or RESEND_* wiring in repo");