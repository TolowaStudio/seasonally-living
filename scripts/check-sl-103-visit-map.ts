// Run: node --experimental-strip-types scripts/check-sl-103-visit-map.ts   (SL-103)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "../src/content/settings.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

/** Mirrors src/lib/site.ts (plain-node checks cannot import site.ts — it uses @/ paths). */
const addressOf = (s: typeof SETTINGS) =>
  `${s.address.line1}, ${s.address.city}, ${s.address.state} ${s.address.zip}`;
const mapsEmbedUrlOf = (s: typeof SETTINGS) =>
  `https://www.google.com/maps?q=${encodeURIComponent(`${s.legalName} ${addressOf(s)}`)}&output=embed`;
const directionsUrlOf = (s: typeof SETTINGS) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${s.legalName} ${addressOf(s)}`)}`;

const expectedEmbed =
  "https://www.google.com/maps?q=Seasonally%20Living%20by%20Chim%20Chimney%201407%20Maiden%20Ln%2C%20Wenatchee%2C%20WA%2098801&output=embed";
const expectedDirections =
  "https://www.google.com/maps/dir/?api=1&destination=Seasonally%20Living%20by%20Chim%20Chimney%201407%20Maiden%20Ln%2C%20Wenatchee%2C%20WA%2098801";

assert.equal(mapsEmbedUrlOf(SETTINGS), expectedEmbed);
assert.equal(directionsUrlOf(SETTINGS), expectedDirections);
assert.ok(expectedEmbed.includes("output=embed"), "embed URL must use output=embed");

const siteTs = read("src/lib/site.ts");
assert.match(siteTs, /export const mapsEmbedUrlOf/, "site.ts must export mapsEmbedUrlOf");
assert.match(siteTs, /export const directionsUrlOf/, "site.ts must export directionsUrlOf");
assert.match(siteTs, /output=embed/, "site.ts embed helper must use output=embed");
assert.match(siteTs, /maps\/dir\/\?api=1&destination=/, "site.ts directions helper must use Maps dir API");

const visitPage = read("src/app/visit/page.tsx");
assert.match(visitPage, /mapsEmbedUrlOf\(s\)/, "visit page must wire embed URL helper");
assert.match(visitPage, /directionsUrlOf\(s\)/, "visit page must wire directions URL helper");
assert.match(
  visitPage,
  /<iframe[\s\S]*src=\{mapsEmbedUrlOf\(s\)\}[\s\S]*loading="lazy"[\s\S]*title="Map — Seasonally Living by Chim Chimney, 1407 Maiden Ln, Wenatchee, WA 98801"/,
  "visit page must render lazy-loaded map iframe with title",
);
assert.match(
  visitPage,
  /href=\{directionsUrlOf\(s\)\}[\s\S]*target="_blank"[\s\S]*Get Directions/,
  "visit page must link Get Directions in a new tab",
);

console.log("check-sl-103-visit-map: ok");