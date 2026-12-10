// Quick render verification: code defaults + apply layers (no @/ alias).
// Run: node --experimental-strip-types scripts/verify-sl-76-render.ts
import assert from "node:assert/strict";
import { HOME, LINES } from "../src/content/pages.ts";
import { SETTINGS } from "../src/content/settings.ts";
import { mergeContent } from "../src/lib/merge.ts";
import { applySl76ToHome, applySl76ToSaunasPage, applySl76ToSettings, pageMentionsAurora } from "../src/lib/sl-76-wellness-section.ts";

const saunasDefault = LINES.find((p) => p.pageId === "/saunas");
assert.ok(saunasDefault);

const settings = applySl76ToSettings(mergeContent(SETTINGS, SETTINGS), SETTINGS);
const saunas = applySl76ToSaunasPage(mergeContent(saunasDefault, saunasDefault), saunasDefault);
const home = applySl76ToHome(mergeContent(HOME, HOME), HOME);

const navText = settings.navGroups.map((g) => g.label).join(",");
assert.equal(navText, "Water,Fire,Wellness");
assert.ok(!settings.navGroups.find((g) => g.label === "Fire")?.items.some((i) => i.href === "/saunas"));

const blob = JSON.stringify({ settings, saunas, homeSaunas: home.lines.items.find((i) => i.href === "/saunas") });
assert.ok(!/aurora/i.test(blob), "rendered payload must not contain Aurora");
assert.ok(blob.includes("sauna-solara-outdoor-hero"), "hero image id must appear");
assert.ok(blob.includes("Solara-Outdoor") && blob.includes("Cal Aura"), "model cards must appear");

assert.ok(!pageMentionsAurora(saunas));
console.log("ok: SL-76 render verify (defaults + apply layer, no Aurora)");