// Acceptance checks for living heroes (SL-134): silent loops over the still hero.
// Run: node --experimental-strip-types scripts/check-sl-134-hero-video.ts
//  1. Reduced motion and Save-Data never load a loop; everyone else does.
//  2. Sources: WebM first, MP4 second, phone cut on phones.
//  3. Every loop named in HERO_ART has all four files on disk, each within its byte budget.
//  4. The still is always server-rendered; the loop is client-only, added after load, muted, inline,
//     paused off-screen, and hidden by CSS under reduced motion.
//  5. The settle zoom moves the media box (still and loop together), not the still alone.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HERO_ART } from "../src/content/heroes.ts";
import { HERO_PHONE_QUERY, HERO_VIDEO_BUDGET, HERO_VIDEO_FILES, heroVideoSources, shouldLoadHeroVideo } from "../src/lib/hero-video.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// 1.
assert.equal(shouldLoadHeroVideo({ reducedMotion: false, saveData: false }), true);
assert.equal(shouldLoadHeroVideo({ reducedMotion: true, saveData: false }), false, "reduced motion must get the still only");
assert.equal(shouldLoadHeroVideo({ reducedMotion: false, saveData: true }), false, "Save-Data must get the still only");
assert.equal(shouldLoadHeroVideo({ reducedMotion: true, saveData: true }), false);

// 2.
assert.deepEqual(heroVideoSources("/hero/video/x", false), [
  { src: "/hero/video/x-1280.webm", type: "video/webm" },
  { src: "/hero/video/x-1280.mp4", type: "video/mp4" },
]);
assert.deepEqual(heroVideoSources("/hero/video/x", true).map((s) => s.src), ["/hero/video/x-phone.webm", "/hero/video/x-phone.mp4"]);
assert.match(read("src/components/PageHero.tsx"), new RegExp(`<source media="${HERO_PHONE_QUERY.replace(/[()]/g, "\\$&")}"`), "loop and still must switch to the phone cut at the same breakpoint");

// 3.
let loops = 0;
for (const [path, art] of Object.entries(HERO_ART)) {
  if (!art.video) continue;
  loops++;
  assert.match(art.video, /^\/hero\/video\/[a-z0-9-]+$/, `${path}: video must be a base path under /hero/video/`);
  for (const suffix of HERO_VIDEO_FILES) {
    const file = join(root, "public", art.video + suffix);
    assert.ok(existsSync(file), `${path}: missing ${art.video}${suffix} (run scripts/hero-videos.sh)`);
    const max = suffix.startsWith("-phone") ? HERO_VIDEO_BUDGET.phone : HERO_VIDEO_BUDGET.desktop;
    const n = statSync(file).size;
    assert.ok(n <= max, `${path}: ${art.video}${suffix} is ${Math.round(n / 1024)} KB, budget ${Math.round(max / 1024)} KB`);
  }
}

// 4.
const hero = read("src/components/PageHero.tsx");
assert.match(hero, /<picture>[\s\S]*className="cine-img"[\s\S]*<\/picture>[\s\S]*<HeroVideo\b/, "the still <img> must render before (under) the loop");
assert.match(hero, /art\?\.video && <HeroVideo/, "only art with a video gets a loop");
assert.doesNotMatch(hero, /^"use client"/, "PageHero stays a server component so the still is in the HTML");
const vid = read("src/components/HeroVideo.tsx");
assert.match(vid, /^"use client";/, "HeroVideo must be a client component");
assert.match(vid, /if \(!sources\) return null;/, "no <video> in the server HTML: no-JS visitors get exactly the still");
assert.match(vid, /prefers-reduced-motion: reduce/, "must read prefers-reduced-motion");
assert.match(vid, /saveData/, "must read Save-Data");
assert.match(vid, /shouldLoadHeroVideo\(/, "must gate loading on shouldLoadHeroVideo");
assert.match(vid, /readyState === "complete"[\s\S]*addEventListener\("load"/, "must wait for load so the still stays the LCP element");
assert.match(vid, /new IntersectionObserver[\s\S]*\.pause\(\)/, "must pause when the hero is off-screen");
for (const attr of ["muted", "loop", "playsInline", 'aria-hidden="true"']) assert.ok(vid.includes(attr), `<video> must be ${attr}`);
assert.doesNotMatch(vid, /\bautoPlay\b|\bposter=/, "play is driven by the observer; the still underneath is the poster");
const css = read("src/app/globals.css");
assert.match(css, /prefers-reduced-motion[^{]*\{\s*\.cine-media \.cine-video\s*\{\s*display:\s*none/, "CSS must hide the loop under reduced motion too");
assert.match(css, /\.cine-media \.cine-video\s*\{[^}]*opacity:\s*0/, "the loop must stay invisible until it plays");

// 5.
assert.match(css, /\.cine-media\s*\{\s*animation:\s*cine-settle/, "the settle zoom must move the media box");
assert.doesNotMatch(css, /\.cine-img\s*\{[^}]*animation:/, "the still must not zoom on its own, or the loop would slip against it");

console.log(`check-sl-134-hero-video: ${loops} loop(s) wired, gating, sources and still-first render ok`);
