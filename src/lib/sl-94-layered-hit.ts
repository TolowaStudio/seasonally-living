import type { VentingPartId } from "../content/venting-parts.ts";
import { LAYERED_EXPLORER_PARTS, partAtExplode } from "./sl-93-layered-part-travel.ts";

/** Parts below this explode-stack opacity do not receive pointer hits. */
export const LAYERED_PART_HIT_OPACITY_THRESHOLD = 0.25;

export const LAYERED_MIN_HIT_TARGET_SCREEN_PX = 44;

const CANVAS_W = 1920;
const CANVAS_H = 1280;

export type LayeredHitTargetContext = {
  stageWidth: number;
  stageHeight: number;
  fitScale: number;
};

function pointInRect(
  x: number,
  y: number,
  left: number,
  top: number,
  width: number,
  height: number,
): boolean {
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

/** Centred hit padding so the target is at least 44 CSS px without moving the visible crop. */
export function layeredPartHitTargetRectAtExplode(
  geom: (typeof LAYERED_EXPLORER_PARTS)[number],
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

function cropRectAtExplode(geom: (typeof LAYERED_EXPLORER_PARTS)[number], explode: number) {
  const pos = partAtExplode(geom, explode);
  return { x: pos.x, y: pos.y, w: geom.cropSize[0], h: geom.cropSize[1] };
}

function cropMeetsMinTarget(
  geom: (typeof LAYERED_EXPLORER_PARTS)[number],
  hitTarget: LayeredHitTargetContext,
): boolean {
  const pxPerUnit =
    hitTarget.stageWidth > 0 && hitTarget.fitScale > 0
      ? (hitTarget.stageWidth / CANVAS_W) * hitTarget.fitScale
      : 1;
  const minCanvas = LAYERED_MIN_HIT_TARGET_SCREEN_PX / pxPerUnit;
  return geom.cropSize[0] >= minCanvas && geom.cropSize[1] >= minCanvas;
}

/** Topmost stack order wins; only when the explode stack is visible enough to be interactive. */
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

  const ordered = [...LAYERED_EXPLORER_PARTS].sort((a, b) => b.stackOrder - a.stackOrder);

  for (const geom of ordered) {
    const crop = cropRectAtExplode(geom, explode);
    if (pointInRect(canvasX, canvasY, crop.x, crop.y, crop.w, crop.h)) {
      return geom.id as VentingPartId;
    }
  }

  if (!hitTarget) {
    return null;
  }

  for (const geom of ordered) {
    if (cropMeetsMinTarget(geom, hitTarget)) {
      continue;
    }
    const padded = layeredPartHitTargetRectAtExplode(geom, explode, hitTarget);
    if (pointInRect(canvasX, canvasY, padded.x, padded.y, padded.w, padded.h)) {
      return geom.id as VentingPartId;
    }
  }
  return null;
}
