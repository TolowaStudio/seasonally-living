// Test-only module hooks for scripts/check-*.ts: resolves "@/" to src/, probes extensions, transpiles .ts/.tsx,
// and swaps modules that need a running Next app or Sanity for stubs (scripts/test-support/stubs).
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const stub = (n) => pathToFileURL(join(root, "scripts/test-support/stubs", n)).href;
const STUBS = {
  "@/lib/sanity": "sanity.ts", "@/lib/journal": "journal.ts", "next/link": "link.tsx", "next/image": "image.tsx", "next/script": "script.tsx", "next/navigation": "navigation.ts", "next/font/local": "font.ts",
  "@/components/NoteForm": "empty.tsx", "@/components/Nav": "nav.tsx", "./NoteForm": "empty.tsx", "./Nav": "nav.tsx",
  "./CookieSettingsLink": "empty.tsx", "@/components/CookieSettingsLink": "empty.tsx",
};
const probe = (base) => [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find((p) => existsSync(p) && /\.tsx?$/.test(p));

export async function resolve(spec, ctx, next) {
  if (STUBS[spec]) return { url: stub(STUBS[spec]), shortCircuit: true };
  if (spec === "next/server") return next("next/server.js", ctx);
  let file;
  if (spec.startsWith("@/")) file = probe(join(root, "src", spec.slice(2)));
  else if (spec.startsWith(".") && ctx.parentURL?.startsWith("file:") && !/\.\w+$/.test(spec)) file = probe(join(dirname(fileURLToPath(ctx.parentURL)), spec));
  if (file) {
    // Components sit beside their stubs by relative name too.
    const rel = "./" + file.split("/").pop().replace(/\.tsx?$/, "");
    if (STUBS[rel] && file.includes("/components/")) return { url: stub(STUBS[rel]), shortCircuit: true };
    return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  return next(spec, ctx);
}

export async function load(url, ctx, next) {
  if (!/\.tsx?$/.test(url) || !url.startsWith("file:")) return next(url, ctx);
  const src = await readFile(fileURLToPath(url), "utf8");
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }, fileName: url });
  return { format: "module", source: out.outputText, shortCircuit: true };
}
