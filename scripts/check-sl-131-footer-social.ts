// Run: node --experimental-strip-types scripts/check-sl-131-footer-social.ts   (SL-131)
// Executes the real Footer (socialLinksOf, SocialLinks, Icon) and checks the rendered markup.
import assert from "node:assert/strict";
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

// socialLinksOf: https only, trimmed, empty -> none
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "", instagramUrl: undefined }), []);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "http://facebook.com/x", instagramUrl: "javascript:alert(1)" }), []);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: "   ", instagramUrl: `  ${IG} ` }).map((l) => l.url), [IG]);
assert.deepEqual(Footer.socialLinksOf({ ...SETTINGS, facebookUrl: FB, instagramUrl: IG }).map((l) => l.name), ["facebook", "instagram"]);

const render = (over: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(Footer.default as never, { settings: { ...SETTINGS, ...over } as never, areas: [] }));

const html = render({ facebookUrl: FB, instagramUrl: IG });
for (const [url, label] of [[FB, "Seasonally Living on Facebook"], [IG, "Seasonally Living on Instagram"]]) {
  const a = html.match(new RegExp(`<a[^>]*href="${url}"[^>]*>`))?.[0];
  assert.ok(a, `link to ${url} rendered`);
  assert.ok(a.includes(`aria-label="${label}"`), `${label} aria-label`);
  assert.ok(a.includes('rel="noopener noreferrer"') && a.includes('target="_blank"'), "safe external link");
}
assert.ok(/data-testid="footer-social"[\s\S]*?<svg/.test(html), "icons render as svg");

const bad = render({ facebookUrl: "javascript:alert(1)", instagramUrl: "" });
assert.ok(!bad.includes("footer-social") && !bad.includes("javascript:"), "no social list for unsafe/empty URLs");

// Configured defaults must be the real profiles, never a lookalike host.
for (const [k, host] of [["facebookUrl", "facebook.com"], ["instagramUrl", "instagram.com"]] as const) {
  const u = (SETTINGS as Record<string, unknown>)[k];
  if (typeof u === "string" && u) {
    const h = new URL(u).hostname;
    assert.ok(h === host || h.endsWith("." + host), `${k} is on ${host}`);
  }
}
console.log("check-sl-131-footer-social: ok");
