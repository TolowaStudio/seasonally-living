import geometry from "../data/layered-explorer-geometry.json";
import { ventingPartById, type VentingPartId } from "@/content/venting-parts";
import { ventingRenderUrl } from "@/lib/sl-90-venting-renders";

export const VENTING_LAYERED_BASE_PLATE_ID = geometry.basePlateCloudinaryId;
export const VENTING_LAYERED_INSTALLED_ID = geometry.installedCloudinaryId;

export const VENTING_LAYERED_CANVAS = geometry.canvas as [number, number];
export const VENTING_LAYERED_CONVERGENCE = geometry.convergencePoint as [number, number];
export const VENTING_LAYERED_INSTALLED_CROSSFADE = geometry.installedCrossfadeWindow as [number, number];
export const VENTING_LAYERED_LABELS_FADE = geometry.labelsFadeInWindow as [number, number];

export type LayeredExplorerPartGeom = (typeof geometry.parts)[number];

export const LAYERED_EXPLORER_PARTS = geometry.parts;

/** Responsive delivery — layered scene at display size stays under ~700 KB at w_1200. */
export const LAYERED_EXPLORER_DISPLAY_WIDTH = 1200;

export function layeredExplorerImageUrl(publicId: string): string {
  return ventingRenderUrl(publicId, LAYERED_EXPLORER_DISPLAY_WIDTH);
}

export function rampIn(t: number, window: readonly [number, number]): number {
  const [lo, hi] = window;
  if (t <= lo) return 0;
  if (t >= hi) return 1;
  return (t - lo) / (hi - lo);
}

export function partAtExplode(geom: LayeredExplorerPartGeom, explode: number): { x: number; y: number } {
  return {
    x: geom.cropOffset[0] + geom.explodeVector[0] * explode,
    y: geom.cropOffset[1] + geom.explodeVector[1] * explode,
  };
}

export function labelAnchorAtExplode(geom: LayeredExplorerPartGeom, explode: number): [number, number] {
  const base = geom.labelAnchor;
  const centroidHome = geom.homeCentroid;
  const centroidAsm = geom.assembledCentroid;
  const cx = centroidAsm[0] + (centroidHome[0] - centroidAsm[0]) * explode;
  const cy = centroidAsm[1] + (centroidHome[1] - centroidAsm[1]) * explode;
  const dx = cx - centroidAsm[0];
  const dy = cy - centroidAsm[1];
  return [base[0] + dx, base[1] + dy];
}

export function officialNameForLayeredPart(id: VentingPartId): string {
  const part = ventingPartById(id);
  if (!part) throw new Error(`layered geometry references unknown part id: ${id}`);
  return part.officialName;
}