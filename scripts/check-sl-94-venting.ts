// SL-94: layered explorer fit-to-frame, hit mapping, and thin-layer delivery.
// Run: node --experimental-strip-types scripts/check-sl-94-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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
  layeredStagePointToCanvas,
} from "../src/lib/sl-94-layered-explorer-fit.ts";
import { ventingPartById, type VentingPartId } from "../src/content/venting-parts.ts";
import {
  LAYERED_MIN_HIT_TARGET_SCREEN_PX,
  LAYERED_PART_HIT_OPACITY_THRESHOLD,
  layeredHitPartAtCanvasPoint,
  layeredPartHitTargetRectAtExplode,
} from "../src/lib/sl-94-layered-hit.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const STAGE_SIZES: { name: string; width: number; height: number }[] = [
  { name: "desktop", width: 1200, height: 800 },
  { name: "phone", width: 390, height: 260 },
];

const EXPLODE_SAMPLES = [0, 0.5, 1] as const;

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function assertMutationFails(fn: () => void, label: string): void {
  assert.throws(fn, assert.AssertionError, `mutation should fail: ${label}`);
}

function assertFitInvariantAtSample(explode: number, stageWidth: number, stageHeight: number): void {
  const bounds = layeredCompositionBoundsAtExplode(explode);
  assert.ok(
    layeredCompositionFitsStage(bounds, explode, stageWidth, stageHeight, LAYERED_STAGE_FIT_MARGIN_PX),
    `composition must fit stage at explode=${explode} size=${stageWidth}x${stageHeight}`,
  );
  const fit = layeredFitTransformForStage(bounds, stageWidth, stageHeight, LAYERED_STAGE_FIT_MARGIN_PX);
  assert.ok(fit.scale > 0 && Number.isFinite(fit.scale), "fit scale must be positive finite");
}

function assertHitContract(): void {
  const storm = LAYERED_EXPLORER_PARTS.find((p) => p.id === "storm-collar")!;
  const stormHome = partAtExplode(storm, 1);
  const stormProbeX = stormHome.x + storm.cropSize[0] / 2;
  const stormProbeY = stormHome.y + storm.cropSize[1] / 2;

  assert.equal(layeredHitPartAtCanvasPoint(500, 500, 0, 0), null, "opacity 0 stack is not clickable");
  assert.equal(
    layeredHitPartAtCanvasPoint(stormProbeX, stormProbeY, 0, LAYERED_PART_HIT_OPACITY_THRESHOLD - 0.01),
    null,
    "stack below hit threshold is not clickable",
  );

  const phone = STAGE_SIZES.find((s) => s.name === "phone")!;
  const bounds1 = layeredCompositionBoundsAtExplode(1);
  const fit1 = layeredFitTransformForStage(bounds1, phone.width, phone.height);
  const hitCtx = {
    stageWidth: phone.width,
    stageHeight: phone.height,
    fitScale: fit1.scale,
  };

  assert.equal(
    layeredHitPartAtCanvasPoint(stormProbeX, stormProbeY, 1, 1, hitCtx),
    "storm-collar" as VentingPartId,
    "storm collar centre hits part 11 with production hitTarget",
  );
  assert.notEqual(
    layeredHitPartAtCanvasPoint(stormProbeX, stormProbeY, 1, 1, hitCtx),
    "wall-thimble",
    "storm collar point must not map to wall thimble",
  );

  for (const geom of LAYERED_EXPLORER_PARTS) {
    const pos = partAtExplode(geom, 1);
    const cx = pos.x + geom.cropSize[0] / 2;
    const cy = pos.y + geom.cropSize[1] / 2;
    assert.equal(
      layeredHitPartAtCanvasPoint(cx, cy, 1, 1, hitCtx),
      geom.id,
      `crop centre @explode=1 phone must hit ${geom.id}`,
    );
  }

  const pxPerUnit = (phone.width / 1920) * fit1.scale;
  const firestop = LAYERED_EXPLORER_PARTS.find((p) => p.id === "firestop-radiation-shield")!;
  const target = layeredPartHitTargetRectAtExplode(firestop, 1, hitCtx);
  assert.ok(target.w * pxPerUnit >= LAYERED_MIN_HIT_TARGET_SCREEN_PX - 0.5, "phone hit target width");
  assert.ok(target.h * pxPerUnit >= LAYERED_MIN_HIT_TARGET_SCREEN_PX - 0.5, "phone hit target height");
}

function assertStageCanvasRoundTrip(): void {
  const stageW = STAGE_SIZES[0]!.width;
  const stageH = STAGE_SIZES[0]!.height;
  const bounds = layeredCompositionBoundsAtExplode(0.5);
  const fit = layeredFitTransformForStage(bounds, stageW, stageH);
  const sample = { x: 940, y: 520 };
  const stagePt = layeredCanvasPointToStage(sample.x, sample.y, fit, stageW, stageH);
  assert.ok(stagePt, "forward map");
  const back = layeredStagePointToCanvas(stagePt!, fit, stageW, stageH);
  assert.ok(back, "inverse map");
  assert.ok(Math.abs(back!.x - sample.x) < 1.5, "round-trip x");
  assert.ok(Math.abs(back!.y - sample.y) < 1.5, "round-trip y");
}

function assertComponentWiring(layered: string): void {
  assert.match(layered, /layeredCompositionBoundsAtExplode/, "component uses composition bounds");
  assert.match(layered, /layeredFitTransformForStage/, "component uses fit transform");
  assert.match(layered, /layeredHitPartAtCanvasPoint/, "component hit-tests in canvas space");
  assert.match(layered, /vent-layered-stage-fit/, "inner fit wrapper");
  assert.match(layered, /pointerEvents:\s*"none"/, "part buttons do not steal misaligned hits");
  assert.match(layered, /layeredPartLoaderTransform|geom\.cloudinaryId/, "layers load from cloudinary ids");
  assert.match(layered, /vent-layered-label-chip/, "label chips in svg");
  assert.match(layered, /layeredLabelLayoutForName/, "per-name label layout");
  assert.doesNotMatch(layered, /lengthAdjust/, "no glyph squeezing on labels");
}

function assertThinLayerDelivery(layeredLib: string, loader: string): void {
  assert.match(layeredLib, /part-appliance-adapter[\s\S]*e_outline:outer:2/, "appliance adapter outline transform");
  assert.doesNotMatch(layeredLib, /e_outline:outer:2:303030/, "outline must not use blur-slot color token");
  assert.doesNotMatch(layeredLib, /e_sharpen/, "sharpen must not cancel outline on thin layers");
  assert.match(loader, /layeredPartLoaderTransform/, "cloudinary loader applies layered part transforms");
}

function assertLabelFontReadableOnPhone(): void {
  const phoneW = STAGE_SIZES.find((s) => s.name === "phone")!.width;
  const bounds = layeredCompositionBoundsAtExplode(0.5);
  const fit = layeredFitTransformForStage(bounds, phoneW, STAGE_SIZES[1]!.height);
  const pxPerUnit = (phoneW / 1920) * fit.scale;
  for (const geom of LAYERED_EXPLORER_PARTS) {
    const part = ventingPartById(geom.id as VentingPartId);
    assert.ok(part, `part ${geom.id}`);
    const name = part.officialName;
    const layout = layeredLabelLayoutForName(
      name,
      phoneW,
      fit.scale,
      geom.labelSide as "left" | "right",
    );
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
}

for (const size of STAGE_SIZES) {
  for (const explode of EXPLODE_SAMPLES) {
    assertFitInvariantAtSample(explode, size.width, size.height);
  }
}

assertHitContract();
assertStageCanvasRoundTrip();
assertLabelFontReadableOnPhone();

const layered = readSrc("src/components/VentingLayeredExplorer.tsx");
const layeredLib = readSrc("src/lib/sl-93-layered-explorer.ts");
const loader = readSrc("src/lib/cloudinary-loader.ts");
assertThinLayerDelivery(layeredLib, loader);
assertComponentWiring(layered);

const boundsMid = layeredCompositionBoundsAtExplode(0.5);
const fitMid = layeredFitTransformForStage(boundsMid, STAGE_SIZES[1]!.width, STAGE_SIZES[1]!.height);
const sabotagedFit = { ...fitMid, scale: fitMid.scale * 1.55 };
assertMutationFails(() => {
  assert.ok(
    layeredCompositionFitsStageWithTransform(
      boundsMid,
      sabotagedFit,
      STAGE_SIZES[1]!.width,
      STAGE_SIZES[1]!.height,
    ),
    "MUTATION oversized scale should fail containment",
  );
}, "MUTATION oversized scale breaks fit invariant");

const boundsRt = layeredCompositionBoundsAtExplode(0.5);
const fitRt = layeredFitTransformForStage(boundsRt, STAGE_SIZES[0]!.width, STAGE_SIZES[0]!.height);
const brokenFit = { ...fitRt, translateX: fitRt.translateX + 80 };
assertMutationFails(() => {
  const stagePt = layeredCanvasPointToStage(940, 520, fitRt, STAGE_SIZES[0]!.width, STAGE_SIZES[0]!.height);
  assert.ok(stagePt, "stage point");
  const back = layeredStagePointToCanvas(
    stagePt!,
    brokenFit,
    STAGE_SIZES[0]!.width,
    STAGE_SIZES[0]!.height,
  );
  assert.ok(
    back && Math.abs(back.x - 940) < 1.5 && Math.abs(back.y - 520) < 1.5,
    "wrong translate must not round-trip",
  );
}, "MUTATION wrong translate breaks stage/canvas round-trip");

console.log("check-sl-94-venting: ok");