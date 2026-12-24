// Run: node --experimental-strip-types scripts/check-sl-131-footer-social.ts   (SL-131)
// Executes the real Footer (socialLinksOf, SocialLinks, Icon) and checks the rendered markup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./test-support/ts-loader.mjs", import.meta.url);

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const Footer = (await import("../src/components/Footer.tsx")) as unknown as {
  default: unknown;
  socialLinksOf: (s: Record<string, unknown>) => { name: string; url: string }[];
};
const { SETTINGS } = await import("../src/content/settings.ts");

const FB = "https://www.facebook.com/seasonallyliving";
const IG = "https://www.instagram.com/seasonallyliving";

// CI must run this file on every pull request, before the build, and stop on a failure.
const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
assert.match(ci, /^on:\n  pull_request:/m, "CI runs on pull requests");
const step = ci.match(/- name: Content checks\n[\s\S]*?(?=\n      - name: )/)?.[0] ?? "";
assert.match(step, /set -euo pipefail/, "a failing check stops CI");
assert.match(step, /for f in scripts\/check-\*\.ts; do[\s\S]*node --experimental-strip-types "\$f"/, "CI runs every scripts/check-*.ts");
assert.ok(ci.indexOf("- name: Content checks") < ci.indexOf("- name: Build"), "checks run before the build");

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// socialLinksOf: https only, trimmed, empty -> none
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "", instagramUrl: undefined }), []);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "http://facebook.com/x", instagramUrl: "javascript:alert(1)" }), []);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "   ", instagramUrl: `  ${IG} ` }).map((l) => l.url), [IG]);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: FB, instagramUrl: IG }).map((l) => l.name), ["facebook", "instagram"]);

const render = (over: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(Footer.default as never, { settings: { ...SETTINGS, ...over } as never, areas: [] }));

const html = render({ facebookUrl: FB, instagramUrl: IG });
for (const [url, label] of [[FB, "Seasonally Living on Facebook"], [IG, "Seasonally Living on Instagram"]]) {
  const a = html.match(new RegExp(`<a[^>]*href="${escapeRe(url)}"[^>]*>`))?.[0];
  assert.ok(a, `link to ${url} rendered`);
  assert.ok(a.includes(`aria-label="${label}"`), `${label} aria-label`);
  assert.ok(a.includes('rel="noopener noreferrer"') && a.includes('target="_blank"'), "safe external link");
}
for (const url of [FB, IG]) {
  const li = html.match(new RegExp(`<a[^>]*href="${escapeRe(url)}"[^>]*>([\\s\\S]*?)</a>`))?.[1] ?? "";
  assert.ok(/<svg[^>]*>[\s\S]*<(path|circle|rect|g)\b/.test(li), `${url} has a nonempty svg icon`);
}
// Runtime settings: lookalike, unrelated and swapped hosts are rejected.
for (const [f, i] of [
  ["https://facebook.com.example.org/seasonallyliving", ""],
  ["https://example.org/seasonallyliving", ""],
  [IG, ""],
  ["", FB],
  ["", "https://instagram.com.evil.io/x"],
] as const) assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: f, instagramUrl: i }), [], `rejects ${f}${i}`);
assert.equal(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "https://facebook.com/x", instagramUrl: "" }).length, 1);

const bad = render({ facebookUrl: "javascript:alert(1)", instagramUrl: "" });
assert.ok(!bad.includes("footer-social") && !bad.includes("javascript:"), "no social list for unsafe/empty URLs");

// Configured defaults must pass the same strict https + apex/www rule as the footer.
const { onPlatform } = await import("../src/lib/social.ts");
for (const [k, name] of [["facebookUrl", "facebook"], ["instagramUrl", "instagram"]] as const) {
  const u = (SETTINGS as Record<string, unknown>)[k];
  if (typeof u === "string" && u) assert.ok(onPlatform(name, u), `${k} is https apex/www ${name}`);
}
assert.ok(!onPlatform("facebook", "http://facebook.com/x"), "http rejected");
assert.ok(!onPlatform("instagram", "https://evil.instagram.com/x"), "subdomain rejected");
assert.ok(onPlatform("instagram", "HTTPS://www.instagram.com/x"), "uppercase scheme accepted");

// Studio parity: both fields live in the siteSettings definition.
const schemas = readFileSync(new URL("../studio/schemas.ts", import.meta.url), "utf8");
const start = schemas.indexOf('name: "siteSettings"');
const end = schemas.indexOf("defineType(", start); // the next document starts here
assert.ok(start >= 0 && end > start, "siteSettings definition found");
const ss = schemas.slice(start, end);
assert.ok(ss.includes('str("facebookUrl"') && ss.includes('str("instagramUrl"'), "siteSettings has facebookUrl and instagramUrl");

// JSON-LD sameAs
const { localBusinessJsonLd } = await import("../src/lib/seo.ts");
const sa = (o: Record<string, unknown>) => (localBusinessJsonLd({ ...SETTINGS, sameAs: [], facebookUrl: "", instagramUrl: "", ...o } as never) as { sameAs?: string[] }).sameAs;
assert.deepEqual(sa({ facebookUrl: FB }), [FB], "facebook alone");
assert.deepEqual(sa({ instagramUrl: IG }), [IG], "instagram alone");
assert.deepEqual(sa({ facebookUrl: FB, instagramUrl: IG }), [FB, IG]);
assert.deepEqual(sa({ sameAs: [FB, IG], facebookUrl: FB, instagramUrl: IG }), [FB, IG], "no duplicates");
const upper = "HTTPS://www.instagram.com/x";
assert.deepEqual(sa({ instagramUrl: upper }), [upper], "uppercase https kept");
for (const [f, i] of [
  ["http://facebook.com/x", "http://instagram.com/x"],
  ["https://evil.facebook.com/x", "https://evil.instagram.com/x"],
  [IG, FB],
] as const) assert.equal(sa({ facebookUrl: f, instagramUrl: i }), undefined, `rejects ${f} ${i}`);
console.log("check-sl-131-footer-social: ok");
