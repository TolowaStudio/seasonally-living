import geometry from "../data/layered-explorer-geometry.json" with { type: "json" };

export type LayeredExplorerPartGeom = (typeof geometry.parts)[number];

export const LAYERED_EXPLORER_PARTS = geometry.parts;

export function partAtExplode(geom: LayeredExplorerPartGeom, explode: number): { x: number; y: number } {
  const travel = explode - 1;
  return {
    x: geom.cropOffset[0] + geom.explodeVector[0] * travel,
    y: geom.cropOffset[1] + geom.explodeVector[1] * travel,
  };
}

/** Canvas-pixel centroid of the part layer at explode t (assembled→home travel). */
export function partCentroidAtExplode(
  geom: LayeredExplorerPartGeom,
  explode: number,
): { x: number; y: number } {
  const pos = partAtExplode(geom, explode);
  return {
    x: pos.x + (geom.homeCentroid[0] - geom.cropOffset[0]),
    y: pos.y + (geom.homeCentroid[1] - geom.cropOffset[1]),
  };
}