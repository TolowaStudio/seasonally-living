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
import hitAlpha from "../src/data/layered-explorer-hit-alpha.json" with { type: "json" };
import {
  LAYERED_STAGE_FIT_MARGIN_PX,
  layeredCompositionBoundsAtExplode,
  layeredCompositionFitsStage,
  layeredCompositionFitsStageWithTransform,
  layeredCanvasPointToStage,
  layeredFitTransformForStage,
  layeredLabelLayoutForName,
  layeredLabelLeaderPolylinePoints,
  layeredLabelTextBoundsCanvas,
  layeredLabelTextRenderParams,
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
const PHONE_HIT_EXPLODES = [0.1, 0.2, 0.5, 1] as const;
const DESKTOP_HIT_EXPLODES = [0.5, 1] as const;

const HIT_CANVAS_W = 1920;
const HIT_CANVAS_H = 1280;

/** Reviewer-verified canvas points — expectations come from the independent oracle, not the picker. */
const LITERAL_HIT_SPOTLIGHTS: {
  partId: VentingPartId;
  explode: number;
  x: number;
  y: number;
}[] = [
  { partId: "storm-collar", explode: 0.1, x: 985.2, y: 741.9 },
  { partId: "flashing", explode: 0.2, x: 900.8, y: 697.5 },
  { partId: "chimney-pipe", explode: 0.2, x: 989.8, y: 811.1 },
  { partId: "chimney-cap", explode: 1, x: 936.1, y: 54.0 },
];

/** Canvas points with multiple opaque layers (stack order decides the oracle winner). */
const MULTI_STACK_ORACLE_POINTS: { x: number; y: number; explode: number }[] = [
  { x: 930, y: 730, explode: 0.1 },
  { x: 970, y: 690, explode: 0.2 },
  { x: 930, y: 690, explode: 0.5 },
];

const alphaEntryByPartId = new Map(hitAlpha.parts.map((p) => [p.id, p]));

const ALPHA_BYTE_FLOOR = Math.ceil(LAYERED_PART_HIT_OPACITY_THRESHOLD * 255);

/** Minimum opaque alpha-grid cells per layer (baked hit-alpha); adapter/firestop are thin-callout layers. */
const MIN_OPAQUE_CELLS_BY_PART: Record<VentingPartId, number> = {
  "appliance-adapter": 60,
  "connector-pipe": 200,
  "ceiling-support-box": 130,
  "chimney-pipe": 240,
  "attic-insulation-shield": 170,
  "firestop-radiation-shield": 25,
  "elbow-strap": 190,
  "tee-cap-support": 240,
  "wall-thimble": 85,
  flashing: 75,
  "storm-collar": 110,
  "chimney-cap": 300,
};

function opaqueCellCountForPart(partId: string): number {
  const entry = alphaEntryByPartId.get(partId);
  if (!entry) return 0;
  let count = 0;
  for (const byte of entry.alpha) {
    if (byte >= ALPHA_BYTE_FLOOR) count += 1;
  }
  return count;
}

type HitAssertionCounts = { positive: number; negative: number };

function minHitToleranceCanvas(hitTarget: { stageWidth: number; fitScale: number }): number {
  if (hitTarget.stageWidth <= 0 || hitTarget.fitScale <= 0) return 1;
  return LAYERED_MIN_HIT_TARGET_SCREEN_PX * (HIT_CANVAS_W / hitTarget.stageWidth / hitTarget.fitScale);
}

/** Independent oracle: alpha ≥ threshold, highest stackOrder wins (no production picker). */
function oracleTopmostPartAtCanvasPoint(
  canvasX: number,
  canvasY: number,
  explode: number,
): VentingPartId | null {
  let bestId: VentingPartId | null = null;
  let bestStack = -1;
  for (const geom of LAYERED_EXPLORER_PARTS) {
    const alpha = layeredPartAlphaAtCanvasPoint(geom, canvasX, canvasY, explode);
    if (alpha < LAYERED_PART_HIT_OPACITY_THRESHOLD) continue;
    const stack = geom.stackOrder;
    if (stack > bestStack) {
      bestStack = stack;
      bestId = geom.id as VentingPartId;
    }
  }
  return bestId;
}

function oracleTopmostCanvasPointForPart(
  partId: VentingPartId,
  explode: number,
): { x: number; y: number } | null {
  const geom = LAYERED_EXPLORER_PARTS.find((p) => p.id === partId);
  const entry = alphaEntryByPartId.get(partId);
  if (!geom || !entry) return null;
  const pos = partAtExplode(geom, explode);
  const byteThreshold = Math.ceil(LAYERED_PART_HIT_OPACITY_THRESHOLD * 255);
  for (let gy = 0; gy < entry.gridH; gy++) {
    for (let gx = 0; gx < entry.gridW; gx++) {
      const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;
      if (byte < byteThreshold) continue;
      const x = pos.x + ((gx + 0.5) / entry.gridW) * entry.cropW;
      const y = pos.y + ((gy + 0.5) / entry.gridH) * entry.cropH;
      if (oracleTopmostPartAtCanvasPoint(x, y, explode) === partId) {
        return { x, y };
      }
    }
  }
  return null;
}

function nearestOpaqueDistance2AnyPart(
  canvasX: number,
  canvasY: number,
  explode: number,
  maxCanvasDist: number,
): number | null {
  const maxDist2 = maxCanvasDist * maxCanvasDist;
  let best: number | null = null;
  for (const geom of LAYERED_EXPLORER_PARTS) {
    const entry = alphaEntryByPartId.get(geom.id);
    if (!entry) continue;
    const pos = partAtExplode(geom, explode);
    const byteThreshold = Math.ceil(LAYERED_PART_HIT_OPACITY_THRESHOLD * 255);
    for (let gy = 0; gy < entry.gridH; gy++) {
      for (let gx = 0; gx < entry.gridW; gx++) {
        const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;
        if (byte < byteThreshold) continue;
        const cx = pos.x + ((gx + 0.5) / entry.gridW) * entry.cropW;
        const cy = pos.y + ((gy + 0.5) / entry.gridH) * entry.cropH;
        const dx = cx - canvasX;
        const dy = cy - canvasY;
        const d2 = dx * dx + dy * dy;
        if (d2 > maxDist2) continue;
        if (best === null || d2 < best) best = d2;
      }
    }
  }
  return best;
}

function globalCanvasPointOutsideAllHitSlop(
  explode: number,
  hitTarget: ReturnType<typeof hitCtx>,
): { x: number; y: number } | null {
  const tol = minHitToleranceCanvas(hitTarget);
  const step = 24;
  for (let y = step / 2; y < HIT_CANVAS_H; y += step) {
    for (let x = step / 2; x < HIT_CANVAS_W; x += step) {
      if (nearestOpaqueDistance2AnyPart(x, y, explode, tol) !== null) continue;
      return { x, y };
    }
  }
  return null;
}

function nonOpaqueCropPointWithOtherTopmost(
  partId: VentingPartId,
  explode: number,
): { x: number; y: number } | null {
  const geom = LAYERED_EXPLORER_PARTS.find((p) => p.id === partId);
  if (!geom) return null;
  const pos = partAtExplode(geom, explode);
  const step = 8;
  for (let ly = step / 2; ly < geom.cropSize[1]; ly += step) {
    for (let lx = step / 2; lx < geom.cropSize[0]; lx += step) {
      const x = pos.x + lx;
      const y = pos.y + ly;
      if (layeredPartAlphaAtCanvasPoint(geom, x, y, explode) >= LAYERED_PART_HIT_OPACITY_THRESHOLD) {
        continue;
      }
      const top = oracleTopmostPartAtCanvasPoint(x, y, explode);
      if (top !== null && top !== partId) {
        return { x, y };
      }
    }
  }
  return null;
}

function assertPickerMatchesOracleAtPoint(
  x: number,
  y: number,
  explode: number,
  stageWidth: number,
  stageHeight: number,
  label: string,
  counts: HitAssertionCounts,
  context: string,
): void {
  const expected = oracleTopmostPartAtCanvasPoint(x, y, explode);
  const ctx = hitCtx(stageWidth, stageHeight, explode);
  const picked = layeredHitPartAtCanvasPoint(x, y, explode, 1, ctx);
  assert.equal(
    picked,
    expected,
    `${label} picker must match oracle @ (${x.toFixed(1)},${y.toFixed(1)}) explode=${explode} ${context}`,
  );
  counts.positive += 1;
}

function leaderChipEdgeOnRect(
  chipEdge: [number, number],
  chipX: number,
  chipY: number,
  chipW: number,
  chipH: number,
  side: "left" | "right",
  tolerance = 1.5,
): boolean {
  const [ex, ey] = chipEdge;
  const onVerticalEdge =
    side === "left"
      ? Math.abs(ex - (chipX + chipW)) <= tolerance
      : Math.abs(ex - chipX) <= tolerance;
  const onVerticalSpan = ey >= chipY - tolerance && ey <= chipY + chipH + tolerance;
  return onVerticalEdge && onVerticalSpan;
}

function assertLeaderEndpointsOnChips(): void {
  for (const size of STAGE_SIZES) {
    for (const explode of EXPLODE_FIT_SAMPLES) {
      const placed = layeredPlacedLabelsAtExplode(explode, size.width);
      for (const p of placed) {
        const { chipEdge } = layeredLabelLeaderPolylinePoints(p);
        assert.ok(
          leaderChipEdgeOnRect(chipEdge, p.chipX, p.chipY, p.layout.chipW, p.layout.chipH, p.side),
          `leader must terminate on placed chip edge ${p.partId} @ ${size.name} explode=${explode}`,
        );
      }
    }
  }
}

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

function textBoxInsideChip(
  text: { minX: number; minY: number; maxX: number; maxY: number },
  chip: { x: number; y: number; w: number; h: number },
  epsilon = 1.5,
): boolean {
  return (
    text.minX >= chip.x - epsilon &&
    text.minY >= chip.y - epsilon &&
    text.maxX <= chip.x + chip.w + epsilon &&
    text.maxY <= chip.y + chip.h + epsilon
  );
}

function assertLabelTextInsideChips(): void {
  for (const size of STAGE_SIZES) {
    for (const explode of EXPLODE_FIT_SAMPLES) {
      const placed = layeredPlacedLabelsAtExplode(explode, size.width);
      const bySide: Record<"left" | "right", { partId: string; bounds: ReturnType<typeof layeredLabelTextBoundsCanvas> }[]> =
        { left: [], right: [] };

      for (const p of placed) {
        const chip = {
          x: p.chipX,
          y: p.chipY,
          w: p.layout.chipW,
          h: p.layout.chipH,
        };
        const textBounds = layeredLabelTextBoundsCanvas(p);
        assert.ok(
          textBoxInsideChip(textBounds, chip),
          `${p.partId} text must sit inside chip @ ${size.name} explode=${explode}`,
        );
        void layeredLabelTextRenderParams(p);
        bySide[p.side].push({ partId: p.partId, bounds: textBounds });
      }

      for (const side of ["left", "right"] as const) {
        const texts = bySide[side];
        for (let i = 0; i < texts.length; i++) {
          for (let j = i + 1; j < texts.length; j++) {
            const a = texts[i]!.bounds;
            const b = texts[j]!.bounds;
            const overlap = !(
              a.maxX <= b.minX ||
              b.maxX <= a.minX ||
              a.maxY <= b.minY ||
              b.maxY <= a.minY
            );
            assert.ok(
              !overlap,
              `same-side label text overlap ${side} ${texts[i]!.partId} vs ${texts[j]!.partId} @ ${size.name} explode=${explode}`,
            );
          }
        }
      }
    }
  }
}

async function assertLabelTextInsideChipsMutationGuard(): Promise<void> {
  const fitSrc = readSrc("src/lib/sl-94-layered-explorer-fit.ts");
  assert.match(fitSrc, /layeredLabelTextRenderParams/, "fit exports shared text layout");
  assert.match(fitSrc, /layeredLabelTextBoundsCanvas/, "fit exports text bounds for checks");

  const fitMutPath = join(root, "src/lib/__sl94_mut_label_text.ts");
  const fitMut = fitSrc.replace(
    "const textY = chipY + layout.chipH / 2 - ((lineCount - 1) * lineDy) / 2;",
    "const textY = placed.anchor[1] - placed.layout.chipH;",
  );
  assert.notEqual(fitMut, fitSrc, "label text layout mutation must change source");
  writeFileSync(fitMutPath, fitMut);
  try {
    const fitMod = await import(pathToFileURL(fitMutPath).href);
    const placed = layeredPlacedLabelsAtExplode(0.5, 390);
    assertMutationFails(() => {
      for (const p of placed) {
        const chip = { x: p.chipX, y: p.chipY, w: p.layout.chipW, h: p.layout.chipH };
        const textBounds = fitMod.layeredLabelTextBoundsCanvas(p);
        assert.ok(
          textBoxInsideChip(textBounds, chip),
          `MUTATION ${p.partId} text must stay inside chip`,
        );
      }
    }, "MUTATION label text must stay inside chip rects");
  } finally {
    if (existsSync(fitMutPath)) unlinkSync(fitMutPath);
  }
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

function assertFixedPointHitTableForStage(
  stageWidth: number,
  stageHeight: number,
  label: string,
  explodes: readonly number[],
): HitAssertionCounts {
  const totals: HitAssertionCounts = { positive: 0, negative: 0 };

  for (const explode of explodes) {
    const combo: HitAssertionCounts = { positive: 0, negative: 0 };

    for (const geom of LAYERED_EXPLORER_PARTS) {
      const partId = geom.id as VentingPartId;
      const point = oracleTopmostCanvasPointForPart(partId, explode);
      assert.ok(point, `${label} oracle topmost point for ${partId} @ explode=${explode}`);
      assertPickerMatchesOracleAtPoint(
        point!.x,
        point!.y,
        explode,
        stageWidth,
        stageHeight,
        label,
        combo,
        `part=${partId}`,
      );
    }

    const ctxNeg = hitCtx(stageWidth, stageHeight, explode);
    const globalNeg = globalCanvasPointOutsideAllHitSlop(explode, ctxNeg);
    assert.ok(globalNeg, `${label} must find canvas point outside all 44px hit slop @ explode=${explode}`);
    const globalPick = layeredHitPartAtCanvasPoint(globalNeg!.x, globalNeg!.y, explode, 1, ctxNeg);
    assert.equal(
      globalPick,
      oracleTopmostPartAtCanvasPoint(globalNeg!.x, globalNeg!.y, explode),
      `${label} picker on global slop-outside point must match oracle @ explode=${explode}`,
    );
    combo.negative += 1;

    for (const geom of LAYERED_EXPLORER_PARTS) {
      const partId = geom.id as VentingPartId;
      const cropNeg = nonOpaqueCropPointWithOtherTopmost(partId, explode);
      if (!cropNeg) continue;
      const picked = layeredHitPartAtCanvasPoint(cropNeg.x, cropNeg.y, explode, 1, ctxNeg);
      assert.notEqual(
        picked,
        partId,
        `${label} picker must not return non-opaque ${partId} @ explode=${explode}`,
      );
      combo.negative += 1;
    }

    assert.ok(
      combo.negative > 0,
      `${label} must execute negative hit assertions @ explode=${explode} (got ${combo.negative})`,
    );
    totals.positive += combo.positive;
    totals.negative += combo.negative;
  }

  for (const spotlight of LITERAL_HIT_SPOTLIGHTS) {
    if (!explodes.includes(spotlight.explode)) continue;
    assert.equal(
      oracleTopmostPartAtCanvasPoint(spotlight.x, spotlight.y, spotlight.explode),
      spotlight.partId,
      `${label} oracle at literal spotlight ${spotlight.partId}@${spotlight.explode}`,
    );
    assertPickerMatchesOracleAtPoint(
      spotlight.x,
      spotlight.y,
      spotlight.explode,
      stageWidth,
      stageHeight,
      label,
      totals,
      `literal=${spotlight.partId}`,
    );
  }

  for (const multi of MULTI_STACK_ORACLE_POINTS) {
    if (!explodes.includes(multi.explode)) continue;
    assertPickerMatchesOracleAtPoint(
      multi.x,
      multi.y,
      multi.explode,
      stageWidth,
      stageHeight,
      label,
      totals,
      "multi-stack",
    );
  }

  if (label === "phone") {
    const storm = LAYERED_EXPLORER_PARTS.find((p) => p.id === "storm-collar")!;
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
    assert.ok(transparentStormCell, "storm crop has transparent cells @0.1");
    assert.notEqual(
      layeredHitPartAtCanvasPoint(
        transparentStormCell!.x,
        transparentStormCell!.y,
        0.1,
        1,
        hitCtx(stageWidth, stageHeight, 0.1),
      ),
      "storm-collar",
      "transparent storm crop must not force storm-collar",
    );

    assert.notEqual(
      layeredHitPartAtCanvasPoint(946, 566, 0.2, 1, hitCtx(stageWidth, stageHeight, 0.2)),
      "chimney-cap",
      `${label} pad (946,566) @0.2 must not return chimney-cap`,
    );
    totals.negative += 1;
  }

  return totals;
}

function assertReviewHitCases(): HitAssertionCounts {
  const phone = STAGE_SIZES.find((s) => s.name === "phone")!;
  const desktop = STAGE_SIZES.find((s) => s.name === "desktop")!;
  const phoneCounts = assertFixedPointHitTableForStage(
    phone.width,
    phone.height,
    "phone",
    PHONE_HIT_EXPLODES,
  );
  const desktopCounts = assertFixedPointHitTableForStage(
    desktop.width,
    desktop.height,
    "desktop",
    DESKTOP_HIT_EXPLODES,
  );
  return {
    positive: phoneCounts.positive + desktopCounts.positive,
    negative: phoneCounts.negative + desktopCounts.negative,
  };
}

function assertOraclePickerAgreementWithHitModule(
  hitMod: { layeredHitPartAtCanvasPoint: typeof layeredHitPartAtCanvasPoint },
  stageWidth: number,
  stageHeight: number,
): void {
  for (const multi of MULTI_STACK_ORACLE_POINTS) {
    const expected = oracleTopmostPartAtCanvasPoint(multi.x, multi.y, multi.explode);
    const ctx = hitCtx(stageWidth, stageHeight, multi.explode);
    const picked = hitMod.layeredHitPartAtCanvasPoint(multi.x, multi.y, multi.explode, 1, ctx);
    assert.equal(
      picked,
      expected,
      `MUTATION multi-stack oracle agreement @ (${multi.x},${multi.y}) explode=${multi.explode}`,
    );
  }
}

function assertNoPickerOracleInCheck(): void {
  const self = readSrc("scripts/check-sl-94-venting.ts");
  const banned = "findOpaqueHitPoint" + "ForPart";
  assert.ok(!self.includes(`function ${banned}`), "check must not define picker pixel search helper");
  assert.doesNotMatch(
    self,
    /layeredTopmostOpaqueCanvasPointForPart\(/,
    "check must not use production picker search for expected hit points",
  );
  assert.doesNotMatch(
    self,
    /pickTopmostOpaquePartAtCanvasPoint\(/,
    "check must not use production picker as hit oracle",
  );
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

  assertChimneyCapPickedTargetOnPhone();
}

function capPickedScreenExtents(
  stageWidth: number,
  stageHeight: number,
  explode: number,
): { width: number; height: number } {
  const ctx = hitCtx(stageWidth, stageHeight, explode);
  const pxPerUnit = (stageWidth / HIT_CANVAS_W) * ctx.fitScale;
  let minSx = Infinity;
  let maxSx = -Infinity;
  let minSy = Infinity;
  let maxSy = -Infinity;
  let any = false;
  const step = 4;
  for (let cy = 0; cy < HIT_CANVAS_H; cy += step) {
    for (let cx = 0; cx < HIT_CANVAS_W; cx += step) {
      if (layeredHitPartAtCanvasPoint(cx, cy, explode, 1, ctx) !== "chimney-cap") continue;
      any = true;
      const sx = cx * pxPerUnit;
      const sy = cy * pxPerUnit;
      minSx = Math.min(minSx, sx);
      maxSx = Math.max(maxSx, sx);
      minSy = Math.min(minSy, sy);
      maxSy = Math.max(maxSy, sy);
    }
  }
  assert.ok(any, `cap must be pickable on phone @ explode=${explode}`);
  return { width: maxSx - minSx + step * pxPerUnit, height: maxSy - minSy + step * pxPerUnit };
}

function assertChimneyCapPickedTargetOnPhone(): void {
  const phone = STAGE_SIZES.find((s) => s.name === "phone")!;
  for (const explode of [0.5, 1] as const) {
    const extents = capPickedScreenExtents(phone.width, phone.height, explode);
    assert.ok(
      extents.width >= LAYERED_MIN_HIT_TARGET_SCREEN_PX - 1,
      `phone cap picked width @explode=${explode} must be >= ${LAYERED_MIN_HIT_TARGET_SCREEN_PX}px (got ${extents.width.toFixed(1)})`,
    );
    assert.ok(
      extents.height >= 30,
      `phone cap picked height @explode=${explode} must be >= 30px with slop (got ${extents.height.toFixed(1)})`,
    );
  }
}

function assertChimneyCapRoofPadSlopGuard(): void {
  const hitSrc = readSrc("src/lib/sl-94-layered-hit.ts");
  assert.match(
    hitSrc,
    /if \(!anyCrop && geom\.id === "chimney-cap" && explode < 0\.35\)/,
    "cap must skip slop only below explode 0.35 outside all crops",
  );
  const phone = STAGE_SIZES.find((s) => s.name === "phone")!;
  const ctx = hitCtx(phone.width, phone.height, 0.2);
  assert.notEqual(
    layeredHitPartAtCanvasPoint(946, 566, 0.2, 1, ctx),
    "chimney-cap",
    "roof pad (946,566) @0.2 must not false-pick cap via slop",
  );
}

const CAP_ROOF_GUARD_SNIPPET = `    if (!anyCrop && geom.id === "chimney-cap" && explode < 0.35) {
      continue;
    }
`;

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
  assert.match(layered, /layeredLabelTextRenderParams/, "component text position from placed chip layout");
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
  assertStageResizeWiring(layered);
}

function assertStageResizeWiring(componentSrc: string): void {
  assert.match(
    componentSrc,
    /ref=\{stageRef\}[\s\S]*className="vent-layered-stage"/,
    "stage ref on measurable vent-layered-stage element",
  );
  assert.match(componentSrc, /setStageSize\(\{ width: rect\.width, height: rect\.height \}\)/, "measure updates stageSize");
  assert.match(componentSrc, /const ro = new ResizeObserver\(measure\)/, "ResizeObserver drives stage remeasure");
  assert.match(componentSrc, /ro\.observe\(el\)/, "ResizeObserver watches stage element");
}

function assertStageResizeWiringMutationGuard(): void {
  const rel = "src/components/VentingLayeredExplorer.tsx";
  const src = readSrc(rel);
  const mut = src.replace("    ro.observe(el);\n", "");
  assert.notEqual(mut, src, "resize wiring mutation must change component");
  assertMutationFails(() => {
    assertStageResizeWiring(mut);
  }, "MUTATION removed ResizeObserver.observe must fail check");
}

function assertThinLayerDelivery(layeredLib: string, loader: string): void {
  assert.match(layeredLib, /part-appliance-adapter[\s\S]*e_outline:outer:2/, "appliance adapter outline transform");
  assert.doesNotMatch(layeredLib, /e_outline:outer:2:303030/, "outline must not use blur-slot color token");
  assert.doesNotMatch(layeredLib, /e_sharpen/, "sharpen must not cancel outline on thin layers");
  assert.match(loader, /layeredPartLoaderTransform/, "cloudinary loader applies layered part transforms");
}

function assertLayerOpaqueCoverageAudit(
  minOverrides?: Partial<Record<VentingPartId, number>>,
): void {
  assert.equal(typeof hitAlpha.sha256, "string", "hit-alpha must pin sha256");
  assert.ok(hitAlpha.sha256.length > 16, "hit-alpha sha256 must be populated");
  assert.equal(hitAlpha.parts.length, LAYERED_EXPLORER_PARTS.length, "hit-alpha must cover every explorer part");
  for (const geom of LAYERED_EXPLORER_PARTS) {
    const partId = geom.id as VentingPartId;
    const count = opaqueCellCountForPart(partId);
    const min = minOverrides?.[partId] ?? MIN_OPAQUE_CELLS_BY_PART[partId];
    assert.ok(
      count >= min,
      `${partId} opaque cells ${count} must be >= ${min} (alpha≥0.25 in baked hit-alpha)`,
    );
  }
}

function assertLayerOpaqueCoverageMutationGuard(): void {
  assertMutationFails(() => {
    assertLayerOpaqueCoverageAudit({ "appliance-adapter": 99_999 });
  }, "MUTATION adapter opaque coverage floor must fail check");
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
    const pipeSpot = LITERAL_HIT_SPOTLIGHTS.find((s) => s.partId === "chimney-pipe")!;
    const hit = hitMod.layeredHitPartAtCanvasPoint(
      pipeSpot.x,
      pipeSpot.y,
      pipeSpot.explode,
      1,
      ctx,
    );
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

  const stackMutPath = join(root, "src/lib/__sl94_mut_hit_stack.ts");
  const stackMut = hitSrc.replace(
    "if (stack > bestStack || (stack === bestStack && alpha > bestAlpha))",
    "if (stack < bestStack || (stack === bestStack && alpha > bestAlpha))",
  );
  assert.notEqual(stackMut, hitSrc, "stack inversion mutation must change source");
  writeFileSync(stackMutPath, stackMut);
  try {
    const stackMod = await import(pathToFileURL(stackMutPath).href);
    const phoneStage = STAGE_SIZES.find((s) => s.name === "phone")!;
    assertMutationFails(() => {
      assertOraclePickerAgreementWithHitModule(stackMod, phoneStage.width, phoneStage.height);
    }, "MUTATION inverted stack priority must fail oracle vs picker checks");
  } finally {
    if (existsSync(stackMutPath)) unlinkSync(stackMutPath);
  }

  const capGuardMutPath = join(root, "src/lib/__sl94_mut_cap_guard.ts");
  const capGuardMut = hitSrc.replace(CAP_ROOF_GUARD_SNIPPET, "");
  assert.notEqual(capGuardMut, hitSrc, "cap roof guard mutation must change hit source");
  writeFileSync(capGuardMutPath, capGuardMut);
  try {
    const capGuardMod = await import(pathToFileURL(capGuardMutPath).href);
    const phoneStage = STAGE_SIZES.find((s) => s.name === "phone")!;
    const ctx = hitCtx(phoneStage.width, phoneStage.height, 0.2);
    const mutPick = capGuardMod.layeredHitPartAtCanvasPoint(946, 566, 0.2, 1, ctx);
    assertMutationFails(() => {
      assert.notEqual(
        mutPick,
        "chimney-cap",
        "MUTATION without cap roof guard must not still avoid false cap pick",
      );
    }, "MUTATION removed cap roof slop guard must fail roof-pad check");
  } finally {
    if (existsSync(capGuardMutPath)) unlinkSync(capGuardMutPath);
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
assertChimneyCapRoofPadSlopGuard();
const hitAssertionCounts = assertReviewHitCases();
assertNoPickerOracleInCheck();
assertStageCanvasRoundTrip();
assertLabelPlacements();
assertLeaderEndpointsOnChips();
assertLabelTextInsideChips();
await assertLabelTextInsideChipsMutationGuard();
assertLabelFontReadableOnPhone();
await assertProductionSourceMutations();

const layered = readSrc("src/components/VentingLayeredExplorer.tsx");
const layeredLib = readSrc("src/lib/sl-93-layered-explorer.ts");
const loader = readSrc("src/lib/cloudinary-loader.ts");
assertThinLayerDelivery(layeredLib, loader);
assertLayerOpaqueCoverageAudit();
assertLayerOpaqueCoverageMutationGuard();
assertLabelsZOrder(layered);
assertLabelsZOrderMutationGuard();
assertComponentWiring(layered);
assertStageResizeWiringMutationGuard();

const boundsMid = layeredCompositionBoundsAtExplode(0.5, STAGE_SIZES[1]!.width);
const fitMid = layeredFitTransformForStage(boundsMid, STAGE_SIZES[1]!.width, STAGE_SIZES[1]!.height);
const productionFits = layeredCompositionFitsStageWithTransform(
  boundsMid,
  fitMid,
  STAGE_SIZES[1]!.width,
  STAGE_SIZES[1]!.height,
);
assert.ok(productionFits, "production fit transform must contain phone bounds at explode=0.5");

console.log(
  `check-sl-94-venting: ok (hit positive=${hitAssertionCounts.positive} negative=${hitAssertionCounts.negative})`,
);