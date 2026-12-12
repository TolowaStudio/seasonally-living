import geometry from "../data/layered-explorer-geometry.json" with { type: "json" };
import { ventingPartById, type VentingPartId } from "@/content/venting-parts";
import { ventingRenderUrl } from "@/lib/sl-90-venting-renders";

export {
  LAYERED_EXPLORER_PARTS,
  partAtExplode,
  partCentroidAtExplode,
  type LayeredExplorerPartGeom,
} from "./sl-93-layered-part-travel.ts";

export const VENTING_LAYERED_BASE_PLATE_ID = geometry.basePlateCloudinaryId;
export const VENTING_LAYERED_INSTALLED_ID = geometry.installedCloudinaryId;

export const VENTING_LAYERED_CANVAS = geometry.canvas as [number, number];
export const VENTING_LAYERED_CONVERGENCE = geometry.convergencePoint as [number, number];
export const VENTING_LAYERED_INSTALLED_CROSSFADE = geometry.installedCrossfadeWindow as [number, number];
export const VENTING_LAYERED_LABELS_FADE = geometry.labelsFadeInWindow as [number, number];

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

import type { LayeredExplorerPartGeom } from "./sl-93-layered-part-travel.ts";

export function labelAnchorAtExplode(geom: LayeredExplorerPartGeom, explode: number): [number, number] {
  const home = geom.labelAnchor;
  const asm = geom.assembledCentroid;
  return [
    asm[0] + (home[0] - asm[0]) * explode,
    asm[1] + (home[1] - asm[1]) * explode,
  ];
}

export function officialNameForLayeredPart(id: VentingPartId): string {
  const part = ventingPartById(id);
  if (!part) throw new Error(`layered geometry references unknown part id: ${id}`);
  return part.officialName;
}