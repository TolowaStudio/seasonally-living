/**
 * DuraVent DuraTech Class A parts — single source for SL-78 (/venting) and SL-79 (3D explorer).
 * Official names and teaching copy follow the Installation Key; stackOrder matches the 3D stack.
 */

export type VentingPartId =
  | "appliance-adapter"
  | "connector-pipe"
  | "ceiling-support-box"
  | "chimney-pipe"
  | "attic-insulation-shield"
  | "firestop-radiation-shield"
  | "elbow-strap"
  | "tee-cap-support"
  | "wall-thimble"
  | "flashing"
  | "storm-collar"
  | "chimney-cap";

export type VentingPart = {
  id: VentingPartId;
  /** Official DuraVent part name — use verbatim in all page copy. */
  officialName: string;
  stackOrder: number;
  job: string;
  failureMode: string;
  teachingLine: string;
  /** Shown in the scroll-built through-the-ceiling assembly (Concept B). */
  scrollAssembly: boolean;
  /** Through-the-wall variant parts (same data module, separate callout on the page). */
  wallVariant: boolean;
};

export const VENTING_PARTS: VentingPart[] = [
  {
    id: "appliance-adapter",
    officialName: "Appliance Adapter",
    stackOrder: 1,
    job: "Connects the listed chimney system to the appliance flue collar at the rated interface.",
    failureMode: "Wrong adapter or loose connection — leaks exhaust and heat at the stove.",
    teachingLine: "Where the listed chimney meets the stove: every brand sizes this joint to the appliance.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "connector-pipe",
    officialName: "DVL / DuraBlack Connector Pipe",
    stackOrder: 2,
    job: "Listed connector pipe (DVL double-wall or DuraBlack single-wall) from the stove to the ceiling support box — living space only.",
    failureMode: "Run through a wall or ceiling — connector pipe is not listed for concealed spaces.",
    teachingLine: "This is the piece people call stovepipe. It is one part, not the chimney.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "ceiling-support-box",
    officialName: "Ceiling Support Box",
    stackOrder: 3,
    job: "Carries the chimney weight and provides the transition from connector pipe to Class A chimney pipe through the ceiling.",
    failureMode: "Unsupported stack weight or wrong opening size — ceiling damage and listed clearance failures.",
    teachingLine: "The ceiling is where connector pipe ends and the listed chimney begins.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "chimney-pipe",
    officialName: "DuraTech Chimney Pipe",
    stackOrder: 4,
    job: "Insulated Class A chimney pipe through framed spaces and the attic to the roof.",
    failureMode: "Undersized flue — smoke rollout, poor draft, and creosote in the wrong places.",
    teachingLine: "Double-wall insulated pipe engineered as a system — not single-wall stovepipe in the wall.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "attic-insulation-shield",
    officialName: "Attic Insulation Shield",
    stackOrder: 5,
    job: "Keeps attic insulation from packing against the hot chimney pipe.",
    failureMode: "No shield — insulation against hot pipe is a fire risk and kills draft.",
    teachingLine: "Insulation belongs on the house, not on the pipe.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "firestop-radiation-shield",
    officialName: "Firestop Radiation Shield",
    stackOrder: 6,
    job: "Required at floor penetrations that do not use a listed ceiling support box at that pass.",
    failureMode: "Skipped firestop where the listing requires one — heat reaches combustibles in the chase.",
    teachingLine: "Ceiling support box or firestop radiation shield at a pass — listed for that opening, not both stacked for the same job.",
    scrollAssembly: false,
    wallVariant: false,
  },
  {
    id: "elbow-strap",
    officialName: "Elbow and Elbow Strap",
    stackOrder: 7,
    job: "Changes direction for offset or horizontal runs; strap supports elbow weight per the Installation Key.",
    failureMode: "Extra elbows without added height — sluggish draft and smoke spill at the appliance.",
    teachingLine: "Each elbow is draft you pay for; add height when you add turns.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "tee-cap-support",
    officialName: "Tee, Cap and Tee Support",
    stackOrder: 8,
    job: "Exterior cleanout tee on the horizontal Class A run before it turns up; cap and support per listing.",
    failureMode: "Blocked or unsupported tee — creosote buildup with no access to clean.",
    teachingLine: "The tee is how you service a horizontal run without dismantling the house.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "wall-thimble",
    officialName: "Wall Thimble",
    stackOrder: 9,
    job: "Listed pass-through for insulated Class A chimney pipe through a combustible wall; the horizontal chimney section extends into the room.",
    failureMode: "Connector pipe or single-wall through the wall — heat where listed Class A must carry the run.",
    teachingLine: "Connector pipe stops in the room; listed chimney pipe passes through the thimble.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "flashing",
    officialName: "Roof Flashing",
    stackOrder: 10,
    job: "Weather-seals the chimney at the roof plane; pitch-matched flashing per Installation Key.",
    failureMode: "Wrong pitch or loose flashing — roof leaks and rust at the penetration.",
    teachingLine: "Flashing is matched to your roof pitch, not one-size generic.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "storm-collar",
    officialName: "Storm Collar",
    stackOrder: 11,
    job: "Seals the joint between flashing and chimney pipe above the roof.",
    failureMode: "Missing storm collar — water follows the pipe into the attic.",
    teachingLine: "The collar is the last line against rain at the roof line.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "chimney-cap",
    officialName: "Chimney Cap",
    stackOrder: 12,
    job: "Terminates the system at the top — spark arrest, rain, and draft stability.",
    failureMode: "Open top or wrong cap — downdraft, water, and animals in the flue.",
    teachingLine: "The cap finishes the system at the sky.",
    scrollAssembly: true,
    wallVariant: false,
  },
];

export const VENTING_PARTS_BY_ORDER = [...VENTING_PARTS].sort((a, b) => a.stackOrder - b.stackOrder);

export const SCROLL_ASSEMBLY_PARTS = VENTING_PARTS_BY_ORDER.filter((p) => p.scrollAssembly);

export const WALL_VARIANT_PARTS = VENTING_PARTS_BY_ORDER.filter((p) => p.wallVariant);

export const VENTING_PART_OFFICIAL_NAMES = VENTING_PARTS_BY_ORDER.map((p) => p.officialName);

/** Scroll narrative for through-the-ceiling Class A (teaching order in the scroll UX). */
export const VENTING_SCROLL_ASSEMBLY_IDS: readonly VentingPartId[] = [
  "appliance-adapter",
  "connector-pipe",
  "ceiling-support-box",
  "chimney-pipe",
  "attic-insulation-shield",
  "flashing",
  "storm-collar",
  "chimney-cap",
];

export function ventingPartById(id: VentingPartId): VentingPart | undefined {
  return VENTING_PARTS.find((p) => p.id === id);
}

export function ventingScrollSteps(): VentingPart[] {
  return VENTING_SCROLL_ASSEMBLY_IDS.map((id) => {
    const p = ventingPartById(id);
    if (!p) throw new Error(`Missing venting part: ${id}`);
    return p;
  });
}

export const VENTING_WALL_VARIANT_IDS: readonly VentingPartId[] = WALL_VARIANT_PARTS.map((p) => p.id);

/** Listed parts taught outside the ceiling scroll (firestop at each floor + wall route). */
export const VENTING_SUPPLEMENTAL_IDS: readonly VentingPartId[] = [
  "firestop-radiation-shield",
  ...VENTING_WALL_VARIANT_IDS,
];

export function ventingSupplementalParts(): VentingPart[] {
  return VENTING_SUPPLEMENTAL_IDS.map((id) => {
    const p = ventingPartById(id);
    if (!p) throw new Error(`Missing venting part: ${id}`);
    return p;
  });
}

export function ventingAllPartsTeachingOrder(): VentingPart[] {
  return VENTING_PARTS_BY_ORDER;
}