// Acceptance checks for the new Cal Spas hero (SL-135).
// Run: node --experimental-strip-types scripts/check-sl-135-hero-wiring.ts
//  1. /hot-tubs, and the "Water" card on /, use the new still and never the old one.
//  2. The old loop (hot-tub-steam) is gone: no route uses it and no file ships.
//  3. The new loop plays on /hot-tubs only. Every other route, / included, has its own still, so a loop of this tub
//     would change the scene there.
//  4. Cloudinary serves the new frames, and still serves the old ones so the swap can be undone.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HERO_ART, HOME_DOORS } from "../src/content/heroes.ts";
import { CLOUDINARY_BASE } from "../src/lib/cloudinary.ts";

const NEW_STILL = "seasonally-living/hero/hot-tubs-calspas";
const OLD_STILL = "seasonally-living/hero/hot-tubs";
const NEW_LOOP = "/hero/video/hot-tubs-calspas-steam";

// 1.
const tubs = HERO_ART["/hot-tubs"];
assert.equal(tubs.image, NEW_STILL, "/hot-tubs must use the new Cal Spas still");
assert.equal(tubs.phone, `${NEW_STILL}-phone`, "/hot-tubs must use the new Cal Spas phone still");
assert.equal(HOME_DOORS.find((d) => d.href === "/hot-tubs")?.art.image, NEW_STILL, 'the "Water" card on / must show the new tub');

// 2.
for (const [path, art] of Object.entries(HERO_ART)) assert.doesNotMatch(art.video ?? "", /hot-tub-steam/, `${path}: must not use the old tub's loop`);
const videoDir = join(dirname(fileURLToPath(import.meta.url)), "../public/hero/video");
assert.deepEqual(readdirSync(videoDir).filter((f) => f.startsWith("hot-tub-steam")), [], "the old tub's loop files must not ship");

// 3.
const users = Object.entries(HERO_ART).filter(([, art]) => art.video === NEW_LOOP).map(([path]) => path);
assert.deepEqual(users, ["/hot-tubs"], "the new loop belongs to the /hot-tubs still only");

// 4.
const status = async (id: string) => {
  const url = `${CLOUDINARY_BASE}/f_auto,q_82,c_limit,w_640/${id}`;
  for (let attempt = 1; ; attempt++) {
    const got = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10_000) }).then((r) => r.status, (e) => String(e));
    if (got === 200 || got === 404 || attempt === 3) return got;
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
};
const ids = [NEW_STILL, OLD_STILL].flatMap((id) => [id, `${id}-phone`]);
const statuses = await Promise.all(ids.map(status));
ids.forEach((id, i) => assert.equal(statuses[i], 200, `${id}: Cloudinary must return 200, got ${statuses[i]}`));

console.log(`check-sl-135-hero-wiring: new still and loop on /hot-tubs only, old loop gone, ${ids.length} Cloudinary frames served; ok`);
