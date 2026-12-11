/**
 * DuraVent DuraTech Class A all-fuel chimney parts (Installation Key).
 * Single source for Phase 1 /venting and Phase 2 3D explorer — official names only.
 */

export type VentingPartVariant = "through-ceiling" | "through-wall";

export type VentingPart = {
  id: string;
  /** Official DuraVent product name as used in the Installation Key. */
  officialName: string;
  /** Vertical stack order (lower = closer to the appliance). Same number = alternate route, not stacked together. */
  stackOrder: number;
  variant: VentingPartVariant;
  job: string;
  failureMode: string;
  teachingLine: string;
};

/** Core twelve parts from the DuraTech system table (plus variant groupings for tee, elbow, wall thimble). */
export const VENTING_PARTS: readonly VentingPart[] = [
  {
    id: "appliance-adapter",
    officialName: "Appliance Adapter",
    stackOrder: 10,
    variant: "through-ceiling",
    job: "Connects the listed chimney system to the appliance flue collar at the rated interface.",
    failureMode: "Wrong adapter or loose connection — leaks exhaust and heat at the stove.",
    teachingLine: "Where the listed chimney meets the stove: every brand sizes this joint to the appliance.",
  },
  {
    id: "connector-pipe",
    officialName: "DVL / DuraBlack Connector Pipe",
    stackOrder: 20,
    variant: "through-ceiling",
    job: "Single-wall connector from the stove to the ceiling support box in the living space only.",
    failureMode: "Run through a wall or ceiling — connector pipe is not listed for concealed spaces.",
    teachingLine: "This is the piece people call stovepipe. It is one part, not the chimney.",
  },
  {
    id: "ceiling-support-box",
    officialName: "Ceiling Support Box",
    stackOrder: 30,
    variant: "through-ceiling",
    job: "Carries the chimney weight and provides the transition from connector pipe to Class A chimney pipe through the ceiling.",
    failureMode: "Unsupported stack weight or wrong opening size — ceiling damage and listed clearance failures.",
    teachingLine: "The ceiling is where connector pipe ends and the listed chimney begins.",
  },
  {
    id: "chimney-pipe",
    officialName: "DuraTech Chimney Pipe",
    stackOrder: 40,
    variant: "through-ceiling",
    job: "Insulated Class A chimney pipe through framed spaces and the attic to the roof.",
    failureMode: "Undersized flue — smoke rollout, poor draft, and creosote in the wrong places.",
    teachingLine: "Double-wall insulated pipe engineered as a system — not single-wall stovepipe in the wall.",
  },
  {
    id: "attic-insulation-shield",
    officialName: "Attic Insulation Shield",
    stackOrder: 50,
    variant: "through-ceiling",
    job: "Keeps attic insulation from packing against the hot chimney pipe.",
    failureMode: "No shield — insulation against hot pipe is a fire risk and kills draft.",
    teachingLine: "Insulation belongs on the house, not on the pipe.",
  },
  {
    id: "firestop-radiation-shield",
    officialName: "Firestop Radiation Shield",
    stackOrder: 35,
    variant: "through-ceiling",
    job: "Required at each floor penetration to block heat and flame spread through the assembly.",
    failureMode: "Skipped firestop — heat reaches combustibles in the chase.",
    teachingLine: "Every floor the pipe passes through gets a listed firestop.",
  },
  {
    id: "elbow-strap",
    officialName: "Elbow and Elbow Strap",
    stackOrder: 45,
    variant: "through-wall",
    job: "Changes direction for offset or horizontal runs; strap supports elbow weight per the Installation Key.",
    failureMode: "Extra elbows without added height — sluggish draft and smoke spill at the appliance.",
    teachingLine: "Each elbow is draft you pay for; add height when you add turns.",
  },
  {
    id: "tee-cap-support",
    officialName: "Tee, Cap and Tee Support",
    stackOrder: 55,
    variant: "through-wall",
    job: "Cleanout tee for horizontal connector into a wall thimble route; cap and support per listing.",
    failureMode: "Blocked or unsupported tee — creosote buildup with no access to clean.",
    teachingLine: "The tee is how you service a horizontal run without dismantling the house.",
  },
  {
    id: "wall-thimble",
    officialName: "Wall Thimble",
    stackOrder: 25,
    variant: "through-wall",
    job: "Listed pass-through where connector pipe enters a combustible wall to meet the chimney.",
    failureMode: "Single-wall pipe through the wall — heat where heat must never be.",
    teachingLine: "Through the wall takes a thimble, not a hole and a prayer.",
  },
  {
    id: "roof-flashing",
    officialName: "Roof Flashing",
    stackOrder: 60,
    variant: "through-ceiling",
    job: "Weather-seals the chimney at the roof plane; pitch-matched flashing per Installation Key.",
    failureMode: "Wrong pitch or loose flashing — roof leaks and rust at the penetration.",
    teachingLine: "Flashing is matched to your roof pitch, not one-size generic.",
  },
  {
    id: "storm-collar",
    officialName: "Storm Collar",
    stackOrder: 70,
    variant: "through-ceiling",
    job: "Seals the joint between flashing and chimney pipe above the roof.",
    failureMode: "Missing storm collar — water follows the pipe into the attic.",
    teachingLine: "The collar is the last line against rain at the roof line.",
  },
  {
    id: "chimney-cap",
    officialName: "Chimney Cap",
    stackOrder: 80,
    variant: "through-ceiling",
    job: "Terminates the system at the top — spark arrest, rain, and draft stability.",
    failureMode: "Open top or wrong cap — downdraft, water, and animals in the flue.",
    teachingLine: "The cap finishes the system at the sky.",
  },
] as const;

/** Scroll narrative for through-the-ceiling Class A (Concept B). */
export const VENTING_SCROLL_ASSEMBLY_IDS = [
  "appliance-adapter",
  "connector-pipe",
  "ceiling-support-box",
  "chimney-pipe",
  "attic-insulation-shield",
  "roof-flashing",
  "storm-collar",
  "chimney-cap",
] as const;

export type VentingScrollStepId = (typeof VENTING_SCROLL_ASSEMBLY_IDS)[number];

export function ventingPartById(id: string): VentingPart | undefined {
  return VENTING_PARTS.find((p) => p.id === id);
}

export function ventingScrollSteps(): VentingPart[] {
  return VENTING_SCROLL_ASSEMBLY_IDS.map((id) => {
    const p = ventingPartById(id);
    if (!p) throw new Error(`Missing venting part: ${id}`);
    return p;
  });
}

/** Through-the-wall route parts (same data module; not in the ceiling scroll stack). */
export const VENTING_WALL_VARIANT_IDS = ["wall-thimble", "elbow-strap", "tee-cap-support"] as const;

/** Listed parts taught outside the ceiling scroll (firestop at each floor + wall route). */
export const VENTING_SUPPLEMENTAL_IDS = ["firestop-radiation-shield", ...VENTING_WALL_VARIANT_IDS] as const;

export function ventingSupplementalParts(): VentingPart[] {
  return VENTING_SUPPLEMENTAL_IDS.map((id) => {
    const p = ventingPartById(id);
    if (!p) throw new Error(`Missing venting part: ${id}`);
    return p;
  });
}

export function ventingAllPartsTeachingOrder(): VentingPart[] {
  return [...VENTING_PARTS].sort((a, b) => a.stackOrder - b.stackOrder);
}