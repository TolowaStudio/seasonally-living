// Upload official Cal Saunas imagery to Cloudinary (tolowa-studio). Requires CLOUDINARY_URL from Phase app studio, Production.
//   CLOUDINARY_URL=cloudinary://key:secret@tolowa-studio node scripts/upload-sl-76-cal-saunas.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ASSETS = [
  {
    url: "https://calsaunas.com/imgs/Sauan-banner-Solara-D.jpg",
    public_id: "seasonally-living/brand/calspas/saunas-hero-solara-outdoor",
    fallbackName: "solara-banner.jpg",
  },
  {
    url: "https://calsaunas.com/imgs/Solara-Outdoor-product-img-2.webp",
    public_id: "seasonally-living/brand/calspas/saunas-solara-outdoor",
    fallbackName: "solara-outdoor.webp",
  },
  {
    url: "https://calsaunas.com/imgs/Solara-3-product-img-2.webp",
    public_id: "seasonally-living/brand/calspas/saunas-solara-3",
    fallbackName: "solara-3.webp",
  },
  {
    url: "https://calsaunas.com/imgs/Infrared-light-product-img.webp",
    public_id: "seasonally-living/brand/calspas/saunas-cal-aura",
    fallbackName: "cal-aura.webp",
  },
];

async function download(url, dest) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
  return buf;
}

async function upload(cloud, apiKey, secret, filePath, public_id) {
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `overwrite=true&public_id=${public_id}&timestamp=${timestamp}${secret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");
  const form = new FormData();
  const blob = new Blob([readFileSync(filePath)]);
  form.set("file", blob, filePath.split("/").pop());
  form.set("public_id", public_id);
  form.set("overwrite", "true");
  form.set("timestamp", String(timestamp));
  form.set("api_key", apiKey);
  form.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  const j = await res.json();
  if (!res.ok) throw new Error(`${public_id}: ${JSON.stringify(j)}`);
  return j;
}

const url = process.env.CLOUDINARY_URL;
if (!url) {
  console.error("Set CLOUDINARY_URL=cloudinary://key:secret@tolowa-studio");
  process.exit(1);
}
const { username: apiKey, password: secret, hostname: cloud } = new URL(url);

for (const asset of ASSETS) {
  const dest = join(tmpdir(), asset.fallbackName);
  await download(asset.url, dest);
  const j = await upload(cloud, decodeURIComponent(apiKey), secret, dest, asset.public_id);
  const delivery = `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto/${asset.public_id}`;
  const head = await fetch(delivery, { method: "HEAD" });
  console.log(head.ok ? `ok   ${asset.public_id} (${j.width}x${j.height}) -> ${delivery}` : `FAIL delivery ${asset.public_id} ${head.status}`);
}