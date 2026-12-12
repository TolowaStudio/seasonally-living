import geometry from "../data/layered-explorer-geometry.json" with { type: "json" };
import { LAYERED_EXPLORER_PARTS, partAtExplode } from "./sl-93-layered-part-travel.ts";

const [CANVAS_W, CANVAS_H] = geometry.canvas as [number, number];
const VENTING_LAYERED_INSTALLED_CROSSFADE = geometry.installedCrossfadeWindow as [number, number];

function rampIn(t: number, window: readonly [number, number]): number {
  const [lo, hi] = window;
  if (t <= lo) return 0;
  if (t >= hi) return 1;
  return (t - lo) / (hi - lo);
}

function labelAnchorAtExplode(
  geom: (typeof LAYERED_EXPLORER_PARTS)[number],
  explode: number,
): [number, number] {
  const home = geom.labelAnchor;
  const asm = geom.assembledCentroid;
  return [asm[0] + (home[0] - asm[0]) * explode, asm[1] + (home[1] - asm[1]) * explode];
}

/** Inset from the stage edge in CSS pixels when fitting composition bounds. */
export const LAYERED_STAGE_FIT_MARGIN_PX = 16;

/** Horizontal margin (canvas px) reserved for label chips and leaders. */
export const LAYERED_LABEL_MARGIN_CANVAS_X = 56;

/** Max chip width used for fit bounds (longest official part name). */
export const LAYERED_LABEL_CHIP_MAX_W = 580;
export const LAYERED_LABEL_CHIP_MIN_W = 200;
const LABEL_CHIP_PAD = 12;
const LABEL_CHAR_WIDTH_EST = 0.52;
const LABEL_LINE_HEIGHT = 1.22;
/** Keep chips in horizontal margin bands so labels do not cover the stack. */
const STACK_BAND_MIN_X = 828;
const STACK_BAND_MAX_X = 1092;

export type LayeredLabelLayout = {
  fontSize: number;
  chipW: number;
  chipH: number;
  lines: string[];
};

function splitOfficialLabelLines(name: string): string[] {
  const maxChars = 16;
  if (name.length <= maxChars) return [name];
  const words = name.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [name];
}

function maxChipWidthInMargin(side: "left" | "right"): number {
  if (side === "left") {
    return Math.max(LAYERED_LABEL_CHIP_MIN_W, STACK_BAND_MIN_X - LAYERED_LABEL_MARGIN_CANVAS_X);
  }
  return Math.max(
    LAYERED_LABEL_CHIP_MIN_W,
    CANVAS_W - LAYERED_LABEL_MARGIN_CANVAS_X - STACK_BAND_MAX_X,
  );
}

/** Label chip + font sized for readable screen px without glyph squeezing. */
export function layeredLabelLayoutForName(
  name: string,
  stageWidth: number,
  fitScale: number,
  side: "left" | "right",
  minScreenPx = 13,
  maxScreenPx = 21,
): LayeredLabelLayout {
  const lines = splitOfficialLabelLines(name);
  const longest = Math.max(...lines.map((l) => l.length));
  const pxPerUnit =
    stageWidth > 0 && fitScale > 0 ? (stageWidth / CANVAS_W) * fitScale : 1;
  const minFont = minScreenPx / pxPerUnit;
  const maxFont = maxScreenPx / pxPerUnit;
  const marginMaxW = maxChipWidthInMargin(side);
  let font = Math.min(maxFont, Math.max(minFont, 18));
  let chipW = Math.min(
    marginMaxW,
    longest * font * LABEL_CHAR_WIDTH_EST + LABEL_CHIP_PAD * 2,
  );
  chipW = Math.max(LAYERED_LABEL_CHIP_MIN_W, chipW);
  const inner = chipW - LABEL_CHIP_PAD * 2;
  if (longest * font * LABEL_CHAR_WIDTH_EST > inner) {
    font = inner / (longest * LABEL_CHAR_WIDTH_EST);
  } else {
    font = Math.max(font, minFont);
  }
  chipW = Math.min(
    marginMaxW,
    Math.max(chipW, longest * font * LABEL_CHAR_WIDTH_EST + LABEL_CHIP_PAD * 2),
  );
  const chipH = lines.length * font * LABEL_LINE_HEIGHT + LABEL_CHIP_PAD * 2;
  return { fontSize: font, chipW, chipH, lines };
}

export type LayeredCanvasRect = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type LayeredFitTransform = {
  scale: number;
  translateX: number;
  translateY: number;
};

export type LayeredStagePoint = {
  stageX: number;
  stageY: number;
};

function unionRect(
  acc: LayeredCanvasRect,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): LayeredCanvasRect {
  return {
    minX: Math.min(acc.minX, minX),
    minY: Math.min(acc.minY, minY),
    maxX: Math.max(acc.maxX, maxX),
    maxY: Math.max(acc.maxY, maxY),
  };
}

function labelChipRect(
  anchorY: number,
  side: "left" | "right",
): { minX: number; minY: number; maxX: number; maxY: number } {
  const y0 = anchorY - 36;
  const y1 = anchorY + 36;
  if (side === "left") {
    const maxX = STACK_BAND_MIN_X;
    return { minX: 0, minY: y0, maxX, maxY: y1 };
  }
  const minX = STACK_BAND_MAX_X;
  return { minX, minY: y0, maxX: CANVAS_W, maxY: y1 };
}

/** Union of layers (and label chips) that must stay inside the stage at this explode value. */
export function layeredCompositionBoundsAtExplode(explode: number): LayeredCanvasRect {
  let bounds: LayeredCanvasRect = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };

  const installedOpacity = 1 - rampIn(explode, VENTING_LAYERED_INSTALLED_CROSSFADE);
  if (installedOpacity > 0.02) {
    bounds = unionRect(bounds, 0, 0, CANVAS_W, CANVAS_H);
  }

  for (const geom of LAYERED_EXPLORER_PARTS) {
    const pos = partAtExplode(geom, explode);
    bounds = unionRect(
      bounds,
      pos.x,
      pos.y,
      pos.x + geom.cropSize[0],
      pos.y + geom.cropSize[1],
    );
    const anchor = labelAnchorAtExplode(geom, explode);
    const chip = labelChipRect(anchor[1], geom.labelSide as "left" | "right");
    bounds = unionRect(bounds, chip.minX, chip.minY, chip.maxX, chip.maxY);
  }

  if (!Number.isFinite(bounds.minX)) {
    bounds = { minX: 0, minY: 0, maxX: CANVAS_W, maxY: CANVAS_H };
  }

  return bounds;
}

/** Scale and translate (CSS px) so composition bounds fit inside the stage with margin. */
export function layeredFitTransformForStage(
  bounds: LayeredCanvasRect,
  stageWidth: number,
  stageHeight: number,
  marginPx: number = LAYERED_STAGE_FIT_MARGIN_PX,
): LayeredFitTransform {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { scale: 1, translateX: 0, translateY: 0 };
  }

  const pxPerCanvasX = stageWidth / CANVAS_W;
  const pxPerCanvasY = stageHeight / CANVAS_H;
  const contentW = (bounds.maxX - bounds.minX) * pxPerCanvasX;
  const contentH = (bounds.maxY - bounds.minY) * pxPerCanvasY;
  const availW = Math.max(1, stageWidth - marginPx * 2);
  const availH = Math.max(1, stageHeight - marginPx * 2);
  const scale =
    contentW > 0 && contentH > 0 ? Math.min(availW / contentW, availH / contentH) : 1;

  const scaledW = contentW * scale;
  const scaledH = contentH * scale;
  const contentLeft = bounds.minX * pxPerCanvasX;
  const contentTop = bounds.minY * pxPerCanvasY;

  const translateX = (stageWidth - scaledW) / 2 - contentLeft * scale;
  const translateY = (stageHeight - scaledH) / 2 - contentTop * scale;

  return { scale, translateX, translateY };
}

/** Map a pointer position on the stage (CSS px) to canvas coordinates using the same fit transform as the visual. */
export function layeredStagePointToCanvas(
  stagePoint: LayeredStagePoint,
  fit: LayeredFitTransform,
  stageWidth: number,
  stageHeight: number,
): { x: number; y: number } | null {
  if (stageWidth <= 0 || stageHeight <= 0) return null;
  const localX = (stagePoint.stageX - fit.translateX) / fit.scale;
  const localY = (stagePoint.stageY - fit.translateY) / fit.scale;
  return {
    x: (localX / stageWidth) * CANVAS_W,
    y: (localY / stageHeight) * CANVAS_H,
  };
}

/** Forward map: canvas coordinates → stage CSS px (inverse of layeredStagePointToCanvas). */
export function layeredCanvasPointToStage(
  canvasX: number,
  canvasY: number,
  fit: LayeredFitTransform,
  stageWidth: number,
  stageHeight: number,
): { stageX: number; stageY: number } | null {
  if (stageWidth <= 0 || stageHeight <= 0) return null;
  const localX = (canvasX / CANVAS_W) * stageWidth;
  const localY = (canvasY / CANVAS_H) * stageHeight;
  return {
    stageX: localX * fit.scale + fit.translateX,
    stageY: localY * fit.scale + fit.translateY,
  };
}

export function layeredCompositionFitsStageWithTransform(
  bounds: LayeredCanvasRect,
  fit: LayeredFitTransform,
  stageWidth: number,
  stageHeight: number,
  marginPx: number = LAYERED_STAGE_FIT_MARGIN_PX,
): boolean {
  const pxPerCanvasX = stageWidth / CANVAS_W;
  const pxPerCanvasY = stageHeight / CANVAS_H;

  const corners = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.minX, y: bounds.maxY },
    { x: bounds.maxX, y: bounds.maxY },
  ];

  for (const c of corners) {
    const localX = c.x * pxPerCanvasX;
    const localY = c.y * pxPerCanvasY;
    const sx = localX * fit.scale + fit.translateX;
    const sy = localY * fit.scale + fit.translateY;
    if (sx < marginPx - 0.5 || sy < marginPx - 0.5) return false;
    if (sx > stageWidth - marginPx + 0.5 || sy > stageHeight - marginPx + 0.5) return false;
  }
  return true;
}

/** True when the full fitted composition sits inside the stage rectangle with margin (CSS px). */
export function layeredCompositionFitsStage(
  bounds: LayeredCanvasRect,
  explode: number,
  stageWidth: number,
  stageHeight: number,
  marginPx: number = LAYERED_STAGE_FIT_MARGIN_PX,
): boolean {
  void explode;
  const fit = layeredFitTransformForStage(bounds, stageWidth, stageHeight, marginPx);
  return layeredCompositionFitsStageWithTransform(bounds, fit, stageWidth, stageHeight, marginPx);
}