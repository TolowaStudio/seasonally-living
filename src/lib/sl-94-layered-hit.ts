import type { VentingPartId } from "../content/venting-parts.ts";
import hitAlpha from "../data/layered-explorer-hit-alpha.json" with { type: "json" };
import { LAYERED_EXPLORER_PARTS, partAtExplode } from "./sl-93-layered-part-travel.ts";

/** Parts below this explode-stack opacity do not receive pointer hits. */
export const LAYERED_PART_HIT_OPACITY_THRESHOLD = 0.25;

export const LAYERED_MIN_HIT_TARGET_SCREEN_PX = 44;

const CANVAS_W = 1920;
const CANVAS_H = 1280;

const ALPHA_BYTE_THRESHOLD = Math.ceil(LAYERED_PART_HIT_OPACITY_THRESHOLD * 255);

const alphaByPartId = new Map(
  hitAlpha.parts.map((p) => [p.id, p]),
);

export type LayeredHitTargetContext = {
  stageWidth: number;
  stageHeight: number;
  fitScale: number;
};

type PartGeom = (typeof LAYERED_EXPLORER_PARTS)[number];

export function partBBoxAtExplode(
  geom: PartGeom,
  explode: number,
): { minX: number; minY: number; maxX: number; maxY: number } {
  const pos = partAtExplode(geom, explode);
  const [bx0, by0, bx1, by1] = geom.bbox;
  const ox = bx0 - geom.cropOffset[0];
  const oy = by0 - geom.cropOffset[1];
  return {
    minX: pos.x + ox,
    minY: pos.y + oy,
    maxX: pos.x + (bx1 - geom.cropOffset[0]),
    maxY: pos.y + (by1 - geom.cropOffset[1]),
  };
}

function partCropContains(
  geom: PartGeom,
  canvasX: number,
  canvasY: number,
  explode: number,
): boolean {
  const pos = partAtExplode(geom, explode);
  const [cropW, cropH] = geom.cropSize;
  return (
    canvasX >= pos.x &&
    canvasY >= pos.y &&
    canvasX <= pos.x + cropW &&
    canvasY <= pos.y + cropH
  );
}

/** Alpha 0–1 at canvas coordinates inside this part layer (crop-local sampling). */
export function layeredPartAlphaAtCanvasPoint(
  geom: PartGeom,
  canvasX: number,
  canvasY: number,
  explode: number,
): number {
  const entry = alphaByPartId.get(geom.id);
  if (!entry) return 0;
  const pos = partAtExplode(geom, explode);
  const localX = canvasX - pos.x;
  const localY = canvasY - pos.y;
  if (localX < 0 || localY < 0 || localX >= entry.cropW || localY >= entry.cropH) {
    return 0;
  }
  const gx = Math.min(entry.gridW - 1, Math.floor((localX / entry.cropW) * entry.gridW));
  const gy = Math.min(entry.gridH - 1, Math.floor((localY / entry.cropH) * entry.gridH));
  const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;
  return byte / 255;
}

function isOpaqueAtPoint(geom: PartGeom, canvasX: number, canvasY: number, explode: number): boolean {
  return layeredPartAlphaAtCanvasPoint(geom, canvasX, canvasY, explode) >= LAYERED_PART_HIT_OPACITY_THRESHOLD;
}

function canvasUnitsPerScreenPx(hitTarget: LayeredHitTargetContext): number {
  if (hitTarget.stageWidth <= 0 || hitTarget.fitScale <= 0) return 1;
  return CANVAS_W / hitTarget.stageWidth / hitTarget.fitScale;
}

function minHitToleranceCanvas(hitTarget: LayeredHitTargetContext): number {
  return LAYERED_MIN_HIT_TARGET_SCREEN_PX * canvasUnitsPerScreenPx(hitTarget);
}

function cellCenterCanvas(
  geom: PartGeom,
  explode: number,
  gx: number,
  gy: number,
  entry: (typeof hitAlpha.parts)[number],
): { x: number; y: number } {
  const pos = partAtExplode(geom, explode);
  const cx = pos.x + ((gx + 0.5) / entry.gridW) * entry.cropW;
  const cy = pos.y + ((gy + 0.5) / entry.gridH) * entry.cropH;
  return { x: cx, y: cy };
}

function nearestOpaqueOnPart(
  geom: PartGeom,
  canvasX: number,
  canvasY: number,
  explode: number,
  maxCanvasDist: number,
): number | null {
  const entry = alphaByPartId.get(geom.id);
  if (!entry) return null;
  let best: number | null = null;
  const maxDist2 = maxCanvasDist * maxCanvasDist;
  for (let gy = 0; gy < entry.gridH; gy++) {
    for (let gx = 0; gx < entry.gridW; gx++) {
      const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;
      if (byte < ALPHA_BYTE_THRESHOLD) continue;
      const c = cellCenterCanvas(geom, explode, gx, gy, entry);
      const dx = c.x - canvasX;
      const dy = c.y - canvasY;
      const d2 = dx * dx + dy * dy;
      if (d2 > maxDist2) continue;
      if (best === null || d2 < best) best = d2;
    }
  }
  return best;
}

/** Centred hit padding so the target is at least 44 CSS px without moving the visible crop. */
export function layeredPartHitTargetRectAtExplode(
  geom: PartGeom,
  explode: number,
  hitTarget: LayeredHitTargetContext,
): { x: number; y: number; w: number; h: number } {
  const pos = partAtExplode(geom, explode);
  const [cropW, cropH] = geom.cropSize;
  const pxPerUnit =
    hitTarget.stageWidth > 0 && hitTarget.fitScale > 0
      ? (hitTarget.stageWidth / CANVAS_W) * hitTarget.fitScale
      : 1;
  const minCanvasW = LAYERED_MIN_HIT_TARGET_SCREEN_PX / pxPerUnit;
  const minCanvasH = LAYERED_MIN_HIT_TARGET_SCREEN_PX / pxPerUnit;
  const w = Math.max(cropW, minCanvasW);
  const h = Math.max(cropH, minCanvasH);
  return {
    x: pos.x + cropW / 2 - w / 2,
    y: pos.y + cropH / 2 - h / 2,
    w,
    h,
  };
}

function expansionAllowsPart(
  geom: PartGeom,
  canvasX: number,
  canvasY: number,
  explode: number,
  hitTarget: LayeredHitTargetContext,
): boolean {
  const padded = layeredPartHitTargetRectAtExplode(geom, explode, hitTarget);
  if (
    canvasX < padded.x ||
    canvasY < padded.y ||
    canvasX > padded.x + padded.w ||
    canvasY > padded.y + padded.h
  ) {
    return false;
  }
  if (isOpaqueAtPoint(geom, canvasX, canvasY, explode)) {
    return true;
  }
  for (const other of LAYERED_EXPLORER_PARTS) {
    if (other.id === geom.id) continue;
    if (isOpaqueAtPoint(other, canvasX, canvasY, explode)) {
      return false;
    }
  }
  return true;
}

export function pickTopmostOpaquePartAtCanvasPoint(
  canvasX: number,
  canvasY: number,
  explode: number,
): VentingPartId | null {
  const opaqueParts = LAYERED_EXPLORER_PARTS.filter((geom) =>
    isOpaqueAtPoint(geom, canvasX, canvasY, explode),
  );
  if (opaqueParts.length === 0) return null;
  return pickFromOpaqueParts(opaqueParts, canvasX, canvasY, explode);
}

function pickFromOpaqueParts(
  opaqueParts: PartGeom[],
  canvasX: number,
  canvasY: number,
  explode: number,
): VentingPartId {
  let bestId: VentingPartId | null = null;
  let bestStack = -1;
  let bestAlpha = -1;
  for (const geom of opaqueParts) {
    const alpha = layeredPartAlphaAtCanvasPoint(geom, canvasX, canvasY, explode);
    const stack = geom.stackOrder;
    if (stack > bestStack || (stack === bestStack && alpha > bestAlpha)) {
      bestStack = stack;
      bestAlpha = alpha;
      bestId = geom.id as VentingPartId;
    }
  }
  return bestId!;
}

/** Topmost opaque stack order at the point; else nearest opaque within the 44px tolerance. */
export function layeredHitPartAtCanvasPoint(
  canvasX: number,
  canvasY: number,
  explode: number,
  partStackOpacity: number,
  hitTarget?: LayeredHitTargetContext,
): VentingPartId | null {
  if (partStackOpacity < LAYERED_PART_HIT_OPACITY_THRESHOLD) {
    return null;
  }

  const topmost = pickTopmostOpaquePartAtCanvasPoint(canvasX, canvasY, explode);
  if (topmost) {
    return topmost;
  }

  if (!hitTarget) {
    return null;
  }

  const tol = minHitToleranceCanvas(hitTarget);
  let nearestId: VentingPartId | null = null;
  let nearestD2: number | null = null;

  const anyCrop = LAYERED_EXPLORER_PARTS.some((geom) =>
    partCropContains(geom, canvasX, canvasY, explode),
  );

  for (const geom of LAYERED_EXPLORER_PARTS) {
    if (!expansionAllowsPart(geom, canvasX, canvasY, explode, hitTarget)) {
      continue;
    }
    // Below ~0.35 explode, cap slop outside crops steals hits from collar/flashing (946,566 @0.2).
    // At higher explode the cap crop is isolated enough to honour the 44px min target on phone.
    if (!anyCrop && geom.id === "chimney-cap" && explode < 0.35) {
      continue;
    }
    const d2 = nearestOpaqueOnPart(geom, canvasX, canvasY, explode, tol);
    if (d2 === null) continue;
    if (nearestD2 === null || d2 < nearestD2) {
      nearestD2 = d2;
      nearestId = geom.id as VentingPartId;
    }
  }

  return nearestId;
}

/**
 * Deterministic canvas point (row-major alpha scan) where this part is the topmost opaque layer.
 * Used for fixed hit-test coordinates — not picker search.
 */
export function layeredTopmostOpaqueCanvasPointForPart(
  partId: VentingPartId,
  explode: number,
): { x: number; y: number } | null {
  const geom = LAYERED_EXPLORER_PARTS.find((p) => p.id === partId);
  if (!geom) return null;
  const entry = alphaByPartId.get(partId);
  if (!entry) return null;
  const pos = partAtExplode(geom, explode);
  for (let gy = 0; gy < entry.gridH; gy++) {
    for (let gx = 0; gx < entry.gridW; gx++) {
      const byte = entry.alpha[gy * entry.gridW + gx] ?? 0;
      if (byte < ALPHA_BYTE_THRESHOLD) continue;
      const x = pos.x + ((gx + 0.5) / entry.gridW) * entry.cropW;
      const y = pos.y + ((gy + 0.5) / entry.gridH) * entry.cropH;
      if (pickTopmostOpaquePartAtCanvasPoint(x, y, explode) === partId) {
        return { x, y };
      }
    }
  }
  return null;
}

/**
 * Deterministic non-opaque point in this part's crop that lies outside the 44px nearest-opaque hit slop.
 */
export function layeredNonOpaqueCanvasPointOutsideHitSlop(
  partId: VentingPartId,
  explode: number,
  hitTarget: LayeredHitTargetContext,
): { x: number; y: number } | null {
  const geom = LAYERED_EXPLORER_PARTS.find((p) => p.id === partId);
  if (!geom) return null;
  const pos = partAtExplode(geom, explode);
  const tol = minHitToleranceCanvas(hitTarget);
  const step = 8;
  for (let ly = step / 2; ly < geom.cropSize[1]; ly += step) {
    for (let lx = step / 2; lx < geom.cropSize[0]; lx += step) {
      const x = pos.x + lx;
      const y = pos.y + ly;
      if (isOpaqueAtPoint(geom, x, y, explode)) continue;
      const nearestD2 = nearestOpaqueOnPart(geom, x, y, explode, tol);
      if (nearestD2 !== null) continue;
      return { x, y };
    }
  }
  return null;
}