#!/usr/bin/env node
/** Upload SL-93 layered venting explorer assets to Cloudinary (cloud: tolowa-studio). */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CLOUD = "tolowa-studio";
const ASSET_DIR = join(homedir(), "sl-venting-assets");

const PART_IDS = [
  "appliance-adapter",
  "connector-pipe",
  "ceiling-support-box",
  "chimney-pipe",
  "attic-insulation-shield",
  "firestop-radiation-shield",
  "elbow-strap",
  "tee-cap-support",
  "wall-thimble",
  "flashing",
  "storm-collar",
  "chimney-cap",
];

const uploads = [
  {
    file: "media-generation-venting-scene-base-plate-0-9a13ea97-1864-4d8c-9db4-4bb157deeac5.png",
    public_id: "seasonally-living/venting/layered/base-plate",
  },
  ...PART_IDS.map((id) => ({
    file: `part-${id}.png`,
    public_id: `seasonally-living/venting/layered/part-${id}`,
  })),
];

const apiKey = process.env.CLOUDINARY_API_KEY;
const secret = process.env.CLOUDINARY_API_SECRET;
if (!apiKey || !secret) {
  console.error("Set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET");
  process.exit(1);
}

async function uploadOne({ file, public_id }) {
  const path = join(ASSET_DIR, file);
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `overwrite=true&public_id=${public_id}&timestamp=${timestamp}${secret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");
  const form = new FormData();
  form.set("file", new Blob([readFileSync(path)]), file);
  form.set("public_id", public_id);
  form.set("overwrite", "true");
  form.set("timestamp", String(timestamp));
  form.set("api_key", apiKey);
  form.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body: form });
  const j = await res.json();
  if (!res.ok) throw new Error(`${public_id}: ${JSON.stringify(j)}`);
  const delivery = `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,c_limit,w_1200/${public_id}`;
  const head = await fetch(delivery, { method: "HEAD" });
  console.log(`up   ${public_id} (${j.width}x${j.height}, ${j.bytes} B) delivery=${head.status}`);
  if (head.status !== 200) throw new Error(`delivery ${delivery} returned ${head.status}`);
}

for (const item of uploads) {
  await uploadOne(item);
}
console.log("upload-sl-93-layered-venting-assets: ok");