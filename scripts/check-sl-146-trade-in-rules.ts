// SL-146: renders /pre-owned (empty and stocked floor) and /pre-owned/sell with and without screening rules.
// Run: node --experimental-strip-types scripts/check-sl-146-trade-in-rules.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("./test-support/ts-loader.mjs", import.meta.url);

const React = (await import("react")).default;
const { prerenderToNodeStream } = (await import("react-dom/static" as string)) as { prerenderToNodeStream: (n: unknown) => Promise<{ prelude: AsyncIterable<Uint8Array> }> };
const { SETTINGS } = await import("../src/content/settings.ts");
const stub = (await import("@/lib/sanity" as string)) as { state: { settings: unknown; spas: unknown[] } };
const RULES = JSON.parse(readFileSync("scripts/fixtures/sl-146-trade-in-rules.json", "utf8")) as string[];
const HEADING = "Before we take a trade-in";

assert.equal((SETTINGS as { tradeInRules?: unknown }).tradeInRules, undefined, "no rules are written in code");

/** Server-renders an element tree, resolving async server components. */
const render = async (node: unknown) => {
  const chunks: Uint8Array[] = [];
  for await (const c of (await prerenderToNodeStream(node)).prelude) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
};
const page = async (file: string) => render(React.createElement((await import(`../src/app/${file}`)).default));

const views = [
  { name: "/pre-owned, empty floor", file: "pre-owned/page.tsx", spas: [] },
  { name: "/pre-owned, stocked floor", file: "pre-owned/page.tsx", spas: [{ title: "Test spa", slug: "test-spa", status: "listed" }] },
  { name: "/pre-owned/sell", file: "pre-owned/sell/page.tsx", spas: [] },
];

for (const view of views) {
  stub.state.spas = view.spas;
  const html = async (extra: object) => {
    stub.state.settings = { ...SETTINGS, ...extra };
    return page(view.file);
  };

  // Field missing, null, empty or only blanks: nothing renders, and the page is byte-for-byte the same.
  const today = await html({});
  for (const tradeInRules of [null, [], ["", "   ", null]]) {
    assert.equal(await html({ tradeInRules }), today, `${view.name}: ${JSON.stringify(tradeInRules)} must render as if unset`);
  }
  assert.ok(!today.includes(HEADING) && !today.includes("data-trade-in-rules"), `${view.name}: no heading or empty box`);

  const doc = new JSDOM(await html({ tradeInRules: RULES })).window.document;
  const blocks = doc.querySelectorAll("[data-trade-in-rules]");
  assert.equal(blocks.length, 1, `${view.name}: one rules block`);
  assert.equal(blocks[0].querySelector("h3")?.textContent, HEADING);
  assert.deepEqual([...blocks[0].querySelectorAll("li")].map((li) => li.textContent), RULES, `${view.name}: rules in order`);

  // Placement: above the sell form, or next to the sell link on a stocked floor.
  if (view.name === "/pre-owned, stocked floor") {
    assert.ok(blocks[0].parentElement!.querySelector('a[href="/pre-owned/sell"]'), `${view.name}: beside the sell link`);
  } else {
    const form = blocks[0].parentElement!.querySelector("form")!;
    assert.ok(form && blocks[0].compareDocumentPosition(form) & 4, `${view.name}: above the sell form`);
  }
}

// The real Sanity read keeps the Studio list, in order.
const { SanityClient } = await import("@sanity/client");
SanityClient.prototype.fetch = (async () => ({ _type: "siteSettings", tradeInRules: RULES })) as never;
const real = await import("../src/lib/sanity.ts");
assert.deepEqual((await real.getSettings()).tradeInRules, RULES);

assert.match(readFileSync("studio/schemas.ts", "utf8"), /strings\("tradeInRules", "[^"]+"\), description: "[^"]+"/, "Studio field with an editor description");

console.log("check-sl-146-trade-in-rules: ok");
process.exit(0);
