// Bake downsampled alpha masks from delivered Cloudinary part PNGs for pointer picking.
// Run: node --experimental-strip-types scripts/generate-layered-explorer-hit-alpha.ts [--check]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import geometry from "../src/data/layered-explorer-geometry.json" with { type: "json" };

const CLOUDINARY_BASE = "https://res.cloudinary.com/tolowa-studio/image/upload";

const LAYERED_PART_LOADER_TRANSFORMS: Record<string, string> = {
  "seasonally-living/venting/layered/part-appliance-adapter": "e_outline:outer:2",
  "seasonally-living/venting/layered/part-firestop-radiation-shield": "e_outline:outer:2",
};

function layeredPartLoaderTransform(publicId: string): string | undefined {
  return LAYERED_PART_LOADER_TRANSFORMS[publicId];
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "src/data/layered-explorer-hit-alpha.json");
const checkOnly = process.argv.includes("--check");

const TARGET_CELLS_LONG = 32;

type PartAlpha = {
  id: string;
  cropW: number;
  cropH: number;
  gridW: number;
  gridH: number;
  /** Packed alpha 0–255, row-major gridW × gridH */
  alpha: number[];
};

function partImageUrl(publicId: string, cropW: number, cropH: number): string {
  const extra = layeredPartLoaderTransform(publicId);
  const chain = extra ? `f_auto,${extra},q_auto` : "f_auto,q_auto";
  return `${CLOUDINARY_BASE}/${chain},c_limit,w_${cropW},h_${cropH}/${publicId}`;
}

async function rasterizePart(
  publicId: string,
  cropW: number,
  cropH: number,
): Promise<{ gridW: number; gridH: number; alpha: number[] }> {
  const url = partImageUrl(publicId, cropW, cropH);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`fetch ${publicId}: ${res.status} ${res.statusText}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const step = Math.max(
    1,
    Math.ceil(Math.max(cropW, cropH) / TARGET_CELLS_LONG),
  );
  const gridW = Math.max(1, Math.ceil(cropW / step));
  const gridH = Math.max(1, Math.ceil(cropH / step));
  const { data, info } = await sharp(buf)
    .ensureAlpha()
    .resize(gridW, gridH, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels < 4) {
    throw new Error(`${publicId}: expected RGBA, got ${info.channels} channels`);
  }
  const alpha: number[] = [];
  const partGeom = geometry.parts.find((p) => p.cloudinaryId === publicId);
  const bboxLeft = partGeom ? partGeom.bbox[0] - partGeom.cropOffset[0] : 0;
  const bboxTop = partGeom ? partGeom.bbox[1] - partGeom.cropOffset[1] : 0;
  const bboxRight = partGeom ? partGeom.bbox[2] - partGeom.cropOffset[0] : cropW;
  const bboxBottom = partGeom ? partGeom.bbox[3] - partGeom.cropOffset[1] : cropH;
  for (let gy = 0; gy < gridH; gy++) {
    for (let gx = 0; gx < gridW; gx++) {
      const localX = ((gx + 0.5) / gridW) * cropW;
      const localY = ((gy + 0.5) / gridH) * cropH;
      const inBbox =
        localX >= bboxLeft &&
        localY >= bboxTop &&
        localX <= bboxRight &&
        localY <= bboxBottom;
      const pxIdx = (gy * gridW + gx) * info.channels;
      alpha.push(inBbox ? data[pxIdx + 3]! : 0);
    }
  }
  return { gridW, gridH, alpha };
}

async function buildPayload(): Promise<{ version: number; parts: PartAlpha[]; sha256: string }> {
  const parts: PartAlpha[] = [];
  for (const p of geometry.parts) {
    const [cropW, cropH] = p.cropSize as [number, number];
    const { gridW, gridH, alpha } = await rasterizePart(p.cloudinaryId as string, cropW, cropH);
    parts.push({
      id: p.id as string,
      cropW,
      cropH,
      gridW,
      gridH,
      alpha,
    });
  }
  const body = { version: 1, parts };
  const sha256 = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  return { ...body, sha256 };
}

const payload = await buildPayload();
const json = `${JSON.stringify({ version: payload.version, sha256: payload.sha256, parts: payload.parts }, null, 1)}\n`;

if (checkOnly) {
  const existing = readFileSync(outPath, "utf8");
  if (existing !== json) {
    console.error("generate-layered-explorer-hit-alpha: stale hit-alpha.json — re-run without --check");
    process.exit(1);
  }
  console.log("generate-layered-explorer-hit-alpha: check ok");
} else {
  writeFileSync(outPath, json);
  console.log(`generate-layered-explorer-hit-alpha: wrote ${outPath} sha256=${payload.sha256.slice(0, 12)}…`);
}