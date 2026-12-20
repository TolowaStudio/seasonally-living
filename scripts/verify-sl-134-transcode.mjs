#!/usr/bin/env node
// SL-134: runs scripts/hero-videos.sh on a generated 1280x720 fixture (with an audio track, to prove it is stripped)
// and checks every cut with ffprobe: codec, dimensions, no audio, playable duration, and the byte budget the site
// enforces. Needs ffmpeg + ffprobe (CI installs them). Run: node scripts/verify-sl-134-transcode.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "sl-134-transcode-"));
const KB = 1024;
// Same numbers as HERO_VIDEO_BUDGET in src/lib/hero-video.ts.
const BUDGET = { desk: 1.2 * KB * KB, phone: 500 * KB };
try {
  const master = join(dir, "master.mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=24", "-f", "lavfi", "-i", "sine=frequency=440",
    "-t", "4", "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-shortest", master]);
  execFileSync("bash", [join(root, "scripts/hero-videos.sh"), master, "fixture", "0.3"], { env: { ...process.env, HERO_VIDEO_OUT: dir }, stdio: "inherit" });
  const cuts = [
    ["fixture-1280.webm", "vp9", 1280, 720, BUDGET.desk],
    ["fixture-1280.mp4", "h264", 1280, 720, BUDGET.desk],
    ["fixture-phone.webm", "vp9", 404, 720, BUDGET.phone],
    ["fixture-phone.mp4", "h264", 404, 720, BUDGET.phone],
  ];
  for (const [name, codec, width, height, max] of cuts) {
    const file = join(dir, name);
    const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8" }));
    const video = probe.streams.filter((s) => s.codec_type === "video");
    assert.equal(video.length, 1, `${name}: one video stream`);
    assert.equal(probe.streams.filter((s) => s.codec_type === "audio").length, 0, `${name}: audio must be stripped`);
    assert.equal(video[0].codec_name, codec, `${name}: codec`);
    assert.equal(video[0].width, width, `${name}: width`);
    assert.equal(video[0].height, height, `${name}: height`);
    assert.equal(video[0].pix_fmt, "yuv420p", `${name}: yuv420p plays everywhere`);
    assert.ok(Math.abs(Number(probe.format.duration) - 4) < 0.3, `${name}: duration ${probe.format.duration}`);
    const n = statSync(file).size;
    assert.ok(n > KB && n <= max, `${name}: ${Math.round(n / KB)} KB, budget ${Math.round(max / KB)} KB`);
  }
  // faststart: the moov atom precedes mdat, so Safari can start playing before the whole MP4 arrives.
  for (const name of ["fixture-1280.mp4", "fixture-phone.mp4"]) {
    const bytes = readFileSync(join(dir, name));
    assert.ok(bytes.indexOf("moov") < bytes.indexOf("mdat"), `${name}: moov must come before mdat (faststart)`);
  }
  // Force the CRF retry path: a phone budget the first pass cannot meet must still end within it, at a higher CRF.
  // Just under the first-pass phone sizes in CI (about 36 KB WebM, 43 KB MP4), so each cut must retry at least once.
  const tight = 33 * KB;
  const log = execFileSync("bash", [join(root, "scripts/hero-videos.sh"), master, "tight", "0.5"], {
    env: { ...process.env, HERO_VIDEO_OUT: dir, HERO_VIDEO_PHONE_MAX: String(tight) }, encoding: "utf8",
  });
  process.stdout.write(log);
  for (const [name, firstCrf] of [["tight-phone.webm", 34], ["tight-phone.mp4", 26]]) {
    const n = statSync(join(dir, name)).size;
    assert.ok(n > KB && n <= tight, `${name}: ${Math.round(n / KB)} KB, forced budget ${tight / KB} KB`);
    const crf = Number(log.match(new RegExp(`${name.replace(".", "\\.")}\\s+\\d+ KB \\(crf (\\d+)\\)`))?.[1]);
    assert.ok(crf > firstCrf, `${name}: expected a retry above crf ${firstCrf}, got ${crf}`);
  }
  console.log("verify-sl-134-transcode: 4 cuts, codecs, dimensions, no audio, budgets, CRF retry ok");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
