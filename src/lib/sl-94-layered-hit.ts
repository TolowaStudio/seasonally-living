import type { VentingPartId } from "../content/venting-parts.ts";
import { LAYERED_EXPLORER_PARTS, partAtExplode } from "./sl-93-layered-part-travel.ts";

/** Parts below this explode-stack opacity do not receive pointer hits. */
export const LAYERED_PART_HIT_OPACITY_THRESHOLD = 0.08;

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

/** Topmost stack order wins; only when the explode stack is visible enough to be interactive. */
export function layeredHitPartAtCanvasPoint(
  canvasX: number,
  canvasY: number,
  explode: number,
  partStackOpacity: number,
): VentingPartId | null {
  if (partStackOpacity < LAYERED_PART_HIT_OPACITY_THRESHOLD) {
    return null;
  }

  const ordered = [...LAYERED_EXPLORER_PARTS].sort((a, b) => b.stackOrder - a.stackOrder);
  for (const geom of ordered) {
    const pos = partAtExplode(geom, explode);
    if (pointInRect(canvasX, canvasY, pos.x, pos.y, geom.cropSize[0], geom.cropSize[1])) {
      return geom.id as VentingPartId;
    }
  }
  return null;
}

/** Canvas-space rect used for hit testing — matches visible layer placement (no min target inflation). */
export function layeredPartHitRectAtExplode(
  geom: (typeof LAYERED_EXPLORER_PARTS)[number],
  explode: number,
): { x: number; y: number; w: number; h: number } {
  const pos = partAtExplode(geom, explode);
  return { x: pos.x, y: pos.y, w: geom.cropSize[0], h: geom.cropSize[1] };
}