// SL-103: /visit embeds an interactive showroom map and a Get Directions link.
// Run: node --experimental-strip-types scripts/check-sl-103-visit-map.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHOWROOM_MAP_EMBED_QUERY, showroomDirectionsUrl, showroomMapEmbedUrl } from "../src/lib/showroom-map.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

assert.match(SHOWROOM_MAP_EMBED_QUERY, /1407 Maiden Ln/, "embed query must pin the showroom street address");
assert.match(showroomMapEmbedUrl, /output=embed/, "map embed must use the no-key iframe form");
assert.match(decodeURIComponent(showroomMapEmbedUrl), new RegExp(SHOWROOM_MAP_EMBED_QUERY.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.equal(
  showroomDirectionsUrl,
  "https://www.google.com/maps/dir/?api=1&destination=Seasonally+Living+by+Chim+Chimney+1407+Maiden+Ln+Wenatchee+WA+98801",
  "directions URL must match the SL-103 spec",
);

const embed = read("src/components/ShowroomMapEmbed.tsx");
assert.match(embed, /loading="lazy"/, "map iframe must lazy-load");
assert.match(embed, /aria-label=/, "map iframe needs an accessible name");
assert.match(embed, /aspectRatio/, "map container must reserve space (CLS)");

const visit = read("src/app/visit/page.tsx");
assert.match(visit, /<ShowroomMapEmbed\b/, "visit page must render the embedded map");
assert.match(visit, /showroomDirectionsUrl/, "visit page must wire Get Directions");
assert.match(visit, /Get Directions/, "visit page must label the directions control");
assert.match(visit, /target="_blank"/, "directions must open in a new tab");
assert.match(visit, /mapsUrlOf\(s\)/, "existing address maps search link must remain");

console.log("check-sl-103-visit-map: ok");