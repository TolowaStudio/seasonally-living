// SL-94: layered explorer fit-to-frame, hit mapping, and thin-layer delivery.
// Run: node --experimental-strip-types scripts/check-sl-94-venting.ts
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import type { VentingPartId } from "../src/content/venting-parts.ts";
import {
  LAYERED_EXPLORER_PARTS,
  partAtExplode,
} from "../src/lib/sl-93-layered-part-travel.ts";
import {
  LAYERED_STAGE_FIT_MARGIN_PX,
  layeredCompositionBoundsAtExplode,
  layeredCompositionFitsStage,
  layeredCompositionFitsStageWithTransform,
  layeredCanvasPointToStage,
  layeredFitTransformForStage,
  layeredLabelLayoutForName,
  layeredPlacedLabelsAtExplode,
  layeredStagePointToCanvas,
} from "../src/lib/sl-94-layered-explorer-fit.ts";
import { ventingPartById } from "../src/content/venting-parts.ts";
import {
  LAYERED_MIN_HIT_TARGET_SCREEN_PX,
  LAYERED_PART_HIT_OPACITY_THRESHOLD,
  layeredHitPartAtCanvasPoint,
  layeredPartAlphaAtCanvasPoint,
  layeredPartHitTargetRectAtExplode,
} from "../src/lib/sl-94-layered-hit.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const STAGE_SIZES: { name: string; width: number; height: number }[] = [
  { name: "desktop", width: 1200, height: 800 },
  { name: "phone", width: 390, height: 260 },
];

const EXPLODE_FIT_SAMPLES = [0, 0.5, 1] as const;
const EXPLODE_HIT_SAMPLES = [0.1, 0.2, 0.3, 0.5, 1] as const;

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function assertMutationFails(fn: () => void, label: string): void {
  assert.throws(fn, assert.AssertionError, `mutation should fail: ${label}`);
}

function hitCtx(stageWidth: number, stageHeight: number, explode: number) {
  const bounds = layeredCompositionBoundsAtExplode(explode, stageWidth);
  const fit = layeredFitTransformForStage(bounds, stageWidth, stageHeight);
  return {
    stageWidth,
    stageHeight,
    fitScale: fit.scale,
  };
}

function assertFitInvariantAtSample(
  explode: number,
  stageWidth: number,
  stageHeight: number,
): void {
  const bounds = layeredCompositionBoundsAtExplode(explode, stageWidth);
  assert.ok(
    layeredCompositionFitsStage(bounds, explode, stageWidth, stageHeight, LAYERED_STAGE_FIT_MARGIN_PX),
    `composition must fit stage at explode=${explode} size=${stageWidth}x${stageHeight}`,
  );
  const fit = layeredFitTransformForStage(bounds, stageWidth, stageHeight, LAYERED_STAGE_FIT_MARGIN_PX);
  assert.ok(fit.scale > 0 && Number.isFinite(fit.scale), "fit scale must be positive finite");
}

function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  gap: number,
): boolean {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.h + gap <= b.y ||
    b.y + b.h + gap <= a.y
  );
}

function assertLabelPlacements(): void {
  for (const size of STAGE_SIZES) {
    for (const explode of EXPLODE_FIT_SAMPLES) {
      const bounds = layeredCompositionBoundsAtExplode(explode, size.width);
      const fit = layeredFitTransformForStage(bounds, size.width, size.height);
      const pxPerUnit = (size.width / 1920) * fit.scale;
      const minGapCanvas = 4 / pxPerUnit;
      const placed = layeredPlacedLabelsAtExplode(explode, size.width);
      assert.equal(placed.length, 12, `12 label rects @ ${size.name} explode=${explode}`);

      const bySide: Record<"left" | "right", typeof placed> = { left: [], right: [] };
      for (const p of placed) {
        bySide[p.side].push(p);
      }
      for (const side of ["left", "right"] as const) {
        const chips = bySide[side].map((p) => ({
          x: p.chipX,
          y: p.chipY,
          w: p.layout.chipW,
          h: p.layout.chipH,
        }));
        for (let i = 0; i < chips.length; i++) {
          for (let j = i + 1; j < chips.length; j++) {
            assert.ok(
              !rectsOverlap(chips[i]!, chips[j]!, minGapCanvas),
              `same-side overlap ${side} ${size.name} explode=${explode}`,
            );
          }
        }
      }

      for (const p of placed) {
        const corners = [
          { x: p.chipX, y: p.chipY },
          { x: p.chipX + p.layout.chipW, y: p.chipY },
          { x: p.chipX, y: p.chipY + p.layout.chipH },
          { x: p.chipX + p.layout.chipW, y: p.chipY + p.layout.chipH },
        ];
        for (const c of corners) {
          const stagePt = layeredCanvasPointToStage(c.x, c.y, fit, size.width, size.height);
          assert.ok(stagePt, "chip corner maps to stage");
          assert.ok(stagePt!.stageX >= LAYERED_STAGE_FIT_MARGIN_PX - 1, "chip inside fit margin x");
          assert.ok(stagePt!.stageY >= LAYERED_STAGE_FIT_MARGIN_PX - 1, "chip inside fit margin y");
          assert.ok(stagePt!.stageX <= size.width - LAYERED_STAGE_FIT_MARGIN_PX + 1, "chip inside stage x");
          assert.ok(stagePt!.stageY <= size.height - LAYERED_STAGE_FIT_MARGIN_PX + 1, "chip inside stage y");
        }
      }
    }
  }
}

function findOpaqueHitPointForPart(
  partId: VentingPartId,
  explode: number,
  hitTarget: ReturnType<typeof hitCtx>,
): { x: number; y: number } | null {
  const geom = LAYERED_EXPLORER_PARTS.find((p) => p.id === partId)!;
  const pos = partAtExplode(geom, explode);
  const step = 6;
  for (let y = 0; y < geom.cropSize[1]; y += step) {
    for (let x = 0; x < geom.cropSize[0]; x += step) {
      const px = pos.x + x;
      const py = pos.y + y;
      if (layeredPartAlphaAtCanvasPoint(geom, px, py, explode) < LAYERED_PART_HIT_OPACITY_THRESHOLD) {
        continue;
      }
      const hit = layeredHitPartAtCanvasPoint(px, py, explode, 1, hitTarget);
      if (hit === partId) {
        return { x: px, y: py };
      }
    }
  }
  return null;
}

function assertReviewHitCasesForStage(stageWidth: number, stageHeight: number, label: string): void {
  const storm = LAYERED_EXPLORER_PARTS.find((p) => p.id === "storm-collar")!;
  const flashing = LAYERED_EXPLORER_PARTS.find((p) => p.id === "flashing")!;
  const pipe = LAYERED_EXPLORER_PARTS.find((p) => p.id === "chimney-pipe")!;

  if (label === "phone") {
    const ctx01 = hitCtx(stageWidth, stageHeight, 0.1);
    const stormClick01 = findOpaqueHitPointForPart("storm-collar", 0.1, ctx01);
    assert.ok(stormClick01, `${label} storm-collar has opaque winning pixel @0.1`);

    const stormPos01 = partAtExplode(storm, 0.1);
    const grid = 9;
    let transparentStormCell: { x: number; y: number } | null = null;
    for (let iy = 0; iy < grid && !transparentStormCell; iy++) {
      for (let ix = 0; ix < grid; ix++) {
        const x = stormPos01.x + ((ix + 0.5) / grid) * storm.cropSize[0];
        const y = stormPos01.y + ((iy + 0.5) / grid) * storm.cropSize[1];
        if (layeredPartAlphaAtCanvasPoint(storm, x, y, 0.1) < LAYERED_PART_HIT_OPACITY_THRESHOLD) {
          transparentStormCell = { x, y };
          break;
        }
      }
    }
    assert.ok(transparentStormCell, "storm crop has transparent cells");
    const otherHit = layeredHitPartAtCanvasPoint(
      transparentStormCell!.x,
      transparentStormCell!.y,
      0.1,
      1,
      hitCtx(stageWidth, stageHeight, 0.1),
    );
    assert.notEqual(otherHit, "storm-collar", "transparent storm crop must not force storm-collar");

    const ctx03 = hitCtx(stageWidth, stageHeight, 0.3);
    const stormClick03 = findOpaqueHitPointForPart("storm-collar", 0.3, ctx03);
    assert.ok(stormClick03, `${label} storm-collar has opaque winning pixel @0.3`);
    assert.equal(
      layeredHitPartAtCanvasPoint(stormClick03!.x, stormClick03!.y, 0.3, 1, ctx03),
      "storm-collar",
      `${label} storm collar click @0.3`,
    );
  }

  const ctx02 = hitCtx(stageWidth, stageHeight, 0.2);
  const flashPoint = findOpaqueHitPointForPart("flashing", 0.2, ctx02);
  const pipePoint = findOpaqueHitPointForPart("chimney-pipe", 0.2, ctx02);
  assert.ok(flashPoint, `${label} flashing has opaque winning pixel @0.2`);
  assert.ok(pipePoint, `${label} chimney-pipe has opaque winning pixel @0.2`);
  assert.equal(
    layeredHitPartAtCanvasPoint(flashPoint!.x, flashPoint!.y, 0.2, 1, ctx02),
    "flashing",
    `${label} flashing click @0.2`,
  );
  assert.equal(
    layeredHitPartAtCanvasPoint(pipePoint!.x, pipePoint!.y, 0.2, 1, ctx02),
    "chimney-pipe",
    `${label} pipe click @0.2`,
  );

  assert.notEqual(
    layeredHitPartAtCanvasPoint(946, 566, 0.2, 1, hitCtx(stageWidth, stageHeight, 0.2)),
    "chimney-cap",
    `${label} pad (946,566) @0.2 must not return chimney-cap`,
  );

  const ctx05 = hitCtx(stageWidth, stageHeight, 0.5);
  const stormPoint = findOpaqueHitPointForPart("storm-collar", 0.5, ctx05);
  assert.ok(stormPoint, `${label} storm-collar has opaque winning pixel @0.5`);
  assert.equal(
    layeredHitPartAtCanvasPoint(stormPoint!.x, stormPoint!.y, 0.5, 1, ctx05),
    "storm-collar",
    `${label} storm collar click @0.5`,
  );
}

function assertReviewHitCases(): void {
  for (const size of STAGE_SIZES) {
    assertReviewHitCasesForStage(size.width, size.height, size.name);
  }
}

function assertHitContract(): void {
  assert.equal(layeredHitPartAtCanvasPoint(500, 500, 0, 0), null, "opacity 0 stack is not clickable");
  assert.equal(
    layeredHitPartAtCanvasPoint(500, 500, 0, LAYERED_PART_HIT_OPACITY_THRESHOLD - 0.01),
    null,
    "stack below hit threshold is not clickable",
  );

  for (const size of STAGE_SIZES) {
    const ctx = hitCtx(size.width, size.height, 1);
    for (const geom of LAYERED_EXPLORER_PARTS) {
      const pos = partAtExplode(geom, 1);
      const cx = pos.x + geom.cropSize[0] / 2;
      const cy = pos.y + geom.cropSize[1] / 2;
      assert.equal(
        layeredHitPartAtCanvasPoint(cx, cy, 1, 1, ctx),
        geom.id,
        `crop centre @explode=1 ${size.name} must hit ${geom.id}`,
      );
    }
  }

  const phone = STAGE_SIZES.find((s) => s.name === "phone")!;
  const firestop = LAYERED_EXPLORER_PARTS.find((p) => p.id === "firestop-radiation-shield")!;
  const ctx1 = hitCtx(phone.width, phone.height, 1);
  const target = layeredPartHitTargetRectAtExplode(firestop, 1, ctx1);
  const pxPerUnit = (phone.width / 1920) * ctx1.fitScale;
  assert.ok(target.w * pxPerUnit >= LAYERED_MIN_HIT_TARGET_SCREEN_PX - 0.5, "phone hit target width");
  assert.ok(target.h * pxPerUnit >= LAYERED_MIN_HIT_TARGET_SCREEN_PX - 0.5, "phone hit target height");
}

function assertStageCanvasRoundTrip(): void {
  const stageW = STAGE_SIZES[0]!.width;
  const stageH = STAGE_SIZES[0]!.height;
  const bounds = layeredCompositionBoundsAtExplode(0.5, stageW);
  const fit = layeredFitTransformForStage(bounds, stageW, stageH);
  const sample = { x: 940, y: 520 };
  const stagePt = layeredCanvasPointToStage(sample.x, sample.y, fit, stageW, stageH);
  assert.ok(stagePt, "forward map");
  const back = layeredStagePointToCanvas(stagePt!, fit, stageW, stageH);
  assert.ok(back, "inverse map");
  assert.ok(Math.abs(back!.x - sample.x) < 1.5, "round-trip x");
  assert.ok(Math.abs(back!.y - sample.y) < 1.5, "round-trip y");
}

const LAYERED_INSTALLED_Z_INDEX = 5;
const LAYERED_PART_Z_BASE = 10;

function layeredLabelsZIndexFloor(): number {
  let maxPartZ = 0;
  for (const geom of LAYERED_EXPLORER_PARTS) {
    maxPartZ = Math.max(maxPartZ, LAYERED_PART_Z_BASE + geom.stackOrder);
  }
  return Math.max(LAYERED_INSTALLED_Z_INDEX, maxPartZ);
}

function parseVentLayeredLabelsZIndex(componentSrc: string): number {
  const match = componentSrc.match(
    /className="vent-layered-labels"[\s\S]*?style=\{\{[\s\S]*?zIndex:\s*(\d+)/,
  );
  assert.ok(match, "vent-layered-labels SVG must declare zIndex in style");
  return Number(match[1]);
}

function assertLabelsZOrder(componentSrc: string): void {
  const floor = layeredLabelsZIndexFloor();
  const labelsZ = parseVentLayeredLabelsZIndex(componentSrc);
  assert.ok(
    labelsZ > floor,
    `labels SVG zIndex ${labelsZ} must exceed max(part layers, installed) (${floor})`,
  );
  assert.match(
    componentSrc,
    /vent-layered-installed[\s\S]*?zIndex:\s*5\b/,
    "installed render must use zIndex 5",
  );
}

function assertLabelsZOrderMutationGuard(): void {
  const rel = "src/components/VentingLayeredExplorer.tsx";
  const src = readSrc(rel);
  const floor = layeredLabelsZIndexFloor();
  const mut = src.replace(
    /(className="vent-layered-labels"[\s\S]*?zIndex:\s*)\d+/,
    `$1${floor}`,
  );
  assert.notEqual(mut, src, "labels zIndex mutation must change component source");
  assertMutationFails(() => {
    assertLabelsZOrder(mut);
  }, "MUTATION labels SVG zIndex not above parts must fail check");
}

function assertComponentWiring(layered: string): void {
  assert.match(layered, /layeredCompositionBoundsAtExplode/, "component uses composition bounds");
  assert.match(layered, /layeredFitTransformForStage/, "component uses fit transform");
  assert.match(layered, /layeredHitPartAtCanvasPoint/, "component hit-tests in canvas space");
  assert.match(layered, /layeredPlacedLabelsAtExplode/, "component uses placed label layout");
  assert.match(layered, /vent-layered-stage-fit/, "inner fit wrapper");
  assert.match(
    layered,
    /pointerEvents:\s*["']none["']/,
    "part buttons must not capture pointer events; stage alpha pick only",
  );
  assert.match(
    layered,
    /onClick=\{\s*\(\)\s*=>\s*selectPart\(partId\)\s*\}/,
    "part onClick for AT/voice activation without receiving pointer hits",
  );
  assert.match(layered, /layeredPartLoaderTransform|geom\.cloudinaryId/, "layers load from cloudinary ids");
  assert.match(layered, /vent-layered-label-chip/, "label chips in svg");
  assert.doesNotMatch(layered, /lengthAdjust/, "no glyph squeezing on labels");
  assert.doesNotMatch(layered, /labelChipRect/, "no stand-in chip bounds in component");
}

function assertThinLayerDelivery(layeredLib: string, loader: string): void {
  assert.match(layeredLib, /part-appliance-adapter[\s\S]*e_outline:outer:2/, "appliance adapter outline transform");
  assert.doesNotMatch(layeredLib, /e_outline:outer:2:303030/, "outline must not use blur-slot color token");
  assert.doesNotMatch(layeredLib, /e_sharpen/, "sharpen must not cancel outline on thin layers");
  assert.match(loader, /layeredPartLoaderTransform/, "cloudinary loader applies layered part transforms");
}

function assertLabelFontReadableOnPhone(): void {
  const phoneW = STAGE_SIZES.find((s) => s.name === "phone")!.width;
  const bounds = layeredCompositionBoundsAtExplode(0.5, phoneW);
  const fit = layeredFitTransformForStage(bounds, phoneW, STAGE_SIZES[1]!.height);
  const pxPerUnit = (phoneW / 1920) * fit.scale;
  for (const geom of LAYERED_EXPLORER_PARTS) {
    const part = ventingPartById(geom.id as VentingPartId);
    assert.ok(part, `part ${geom.id}`);
    const name = part.officialName;
    const layout = layeredLabelLayoutForName(name, phoneW, geom.labelSide as "left" | "right");
    const screenPx = layout.fontSize * pxPerUnit;
    assert.ok(screenPx >= 12.5, `phone label "${name}" must be >= ~13px screen, got ${screenPx}`);
    const longest = Math.max(...layout.lines.map((l) => l.length));
    const estWidthPx = longest * layout.fontSize * 0.52 * pxPerUnit;
    const chipInnerPx = (layout.chipW - 24) * pxPerUnit;
    assert.ok(
      estWidthPx <= chipInnerPx + 2,
      `label "${name}" must fit chip without glyph squeeze (${estWidthPx} <= ${chipInnerPx})`,
    );
    const chipHeightPx = layout.chipH * pxPerUnit;
    const textHeightPx = layout.lines.length * layout.fontSize * 1.22 * pxPerUnit;
    assert.ok(
      chipHeightPx + 2 >= textHeightPx,
      `chip must cover label text for "${name}" (${chipHeightPx} >= ${textHeightPx})`,
    );
  }
  const fitSrc = readSrc("src/lib/sl-94-layered-explorer-fit.ts");
  assert.doesNotMatch(
    fitSrc,
    /layeredLabelLayoutForName\([^)]*fitScale/,
    "label layout must not take fitScale",
  );
  assert.doesNotMatch(fitSrc, /function labelChipRect/, "fit bounds must not use labelChipRect stand-in");
}

async function assertProductionSourceMutations(): Promise<void> {
  const fitPath = join(root, "src/lib/sl-94-layered-explorer-fit.ts");
  const hitPath = join(root, "src/lib/sl-94-layered-hit.ts");
  const fitSrc = readSrc("src/lib/sl-94-layered-explorer-fit.ts");
  const hitSrc = readSrc("src/lib/sl-94-layered-hit.ts");

  const fitMutPath = join(root, "src/lib/__sl94_mut_fit.ts");
  const fitMut = fitSrc.replace(
    "contentW > 0 && contentH > 0 ? Math.min(availW / contentW, availH / contentH) : 1",
    "99",
  );
  assert.notEqual(fitMut, fitSrc, "fit mutation must change source");
  writeFileSync(fitMutPath, fitMut);
  try {
    const fitMod = await import(pathToFileURL(fitMutPath).href);
    const bounds = fitMod.layeredCompositionBoundsAtExplode(0.5, 390);
    const fits = fitMod.layeredCompositionFitsStage(bounds, 0.5, 390, 260);
    assertMutationFails(() => {
      assert.ok(fits, "MUTATION broken fit scale must fail containment");
    }, "MUTATION production fit function neutered");
  } finally {
    if (existsSync(fitMutPath)) unlinkSync(fitMutPath);
  }

  const hitMutPath = join(root, "src/lib/__sl94_mut_hit.ts");
  let hitMut = hitSrc.replace(
    "return byte / 255;",
    "return 0;",
  );
  hitMut = hitMut.replace(
    "return layeredPartAlphaAtCanvasPoint(geom, canvasX, canvasY, explode) >= LAYERED_PART_HIT_OPACITY_THRESHOLD;",
    "return false;",
  );
  hitMut = hitMut.replaceAll(
    "const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;",
    "const byte = 0;",
  );
  assert.notEqual(hitMut, hitSrc, "hit mutation must change source");
  writeFileSync(hitMutPath, hitMut);
  try {
    const hitMod = await import(pathToFileURL(hitMutPath).href);
    const ctx = hitCtx(390, 260, 0.2);
    const pipePoint = findOpaqueHitPointForPart("chimney-pipe", 0.2, ctx);
    assert.ok(pipePoint, "pipe click point for hit mutation guard");
    const hit = hitMod.layeredHitPartAtCanvasPoint(pipePoint.x, pipePoint.y, 0.2, 1, ctx);
    assertMutationFails(() => {
      assert.equal(
        hit,
        "chimney-pipe",
        "MUTATION alpha sampling disabled must not still pick chimney-pipe",
      );
    }, "MUTATION production hit alpha sampling");
  } finally {
    if (existsSync(hitMutPath)) unlinkSync(hitMutPath);
  }
  void fitPath;
  void hitPath;
}

const alphaGen = spawnSync(
  "node",
  ["--experimental-strip-types", join(root, "scripts/generate-layered-explorer-hit-alpha.ts"), "--check"],
  { encoding: "utf8" },
);
assert.equal(alphaGen.status, 0, `hit-alpha data must match generator: ${alphaGen.stderr || alphaGen.stdout}`);

for (const size of STAGE_SIZES) {
  for (const explode of EXPLODE_FIT_SAMPLES) {
    assertFitInvariantAtSample(explode, size.width, size.height);
  }
}

assertHitContract();
assertReviewHitCases();
assertStageCanvasRoundTrip();
assertLabelPlacements();
assertLabelFontReadableOnPhone();
await assertProductionSourceMutations();

const layered = readSrc("src/components/VentingLayeredExplorer.tsx");
const layeredLib = readSrc("src/lib/sl-93-layered-explorer.ts");
const loader = readSrc("src/lib/cloudinary-loader.ts");
assertThinLayerDelivery(layeredLib, loader);
assertLabelsZOrder(layered);
assertLabelsZOrderMutationGuard();
assertComponentWiring(layered);

const boundsMid = layeredCompositionBoundsAtExplode(0.5, STAGE_SIZES[1]!.width);
const fitMid = layeredFitTransformForStage(boundsMid, STAGE_SIZES[1]!.width, STAGE_SIZES[1]!.height);
const productionFits = layeredCompositionFitsStageWithTransform(
  boundsMid,
  fitMid,
  STAGE_SIZES[1]!.width,
  STAGE_SIZES[1]!.height,
);
assert.ok(productionFits, "production fit transform must contain phone bounds at explode=0.5");

console.log("check-sl-94-venting: ok");