// Class A venting parts — single source for SL-78 (/venting) and Phase 2 (shared with other pages).
// Names, stack order, job and failure text follow DuraVent's Installation Key (DuraTech / Class A).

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
    officialName: "Stove / appliance adapter",
    stackOrder: 1,
    job: "Marries the stove's flue collar to the pipe.",
    failureMode: "Smoke spillage at the joint.",
    teachingLine: "Every system starts where the appliance meets the pipe — a listed adapter, not a improvised slip fit.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "connector-pipe",
    officialName: "DVL / DuraBlack connector pipe",
    stackOrder: 2,
    job: 'The "stovepipe" — double-wall connector pipe with reduced clearances.',
    failureMode: "Single-wall here overheats nearby wood framing.",
    teachingLine: "Connector pipe is for the room around the stove — not for passing through walls or ceilings.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "ceiling-support-box",
    officialName: "Ceiling support box",
    stackOrder: 3,
    job: "Carries the chimney's weight; firestops the ceiling.",
    failureMode: "Load on the stove; open heat path between floors.",
    teachingLine: "Class A starts here: the ceiling support box carries weight and closes the floor/ceiling opening.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "chimney-pipe",
    officialName: "Chimney pipe (Class A, insulated)",
    stackOrder: 4,
    job: "The listed chimney: hot inside for draft, safer outside.",
    failureMode: "Creosote, weak draft, heat transfer to structure.",
    teachingLine: "This is the listed chimney run — insulated Class A, engineered as UL 103 HT, not single-wall stovepipe.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "attic-insulation-shield",
    officialName: "Attic insulation shield",
    stackOrder: 5,
    job: "Keeps attic insulation off the hot pipe.",
    failureMode: "Insulation against a 1,000°F-rated pipe.",
    teachingLine: "Attics pack insulation tight — the shield keeps combustible bury off the pipe.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "firestop-radiation-shield",
    officialName: "Firestop radiation shield",
    stackOrder: 6,
    job: "Required at floor/ceiling passes without a support box.",
    failureMode: "Unprotected combustible penetration.",
    teachingLine: "When the route uses a support box at the ceiling, you do not double up — when you don't, this shield is required.",
    scrollAssembly: false,
    wallVariant: false,
  },
  {
    id: "elbow-strap",
    officialName: "Elbow + elbow strap",
    stackOrder: 7,
    job: "Offsets around joists and rafters.",
    failureMode: "Every offset costs draft — needs added height.",
    teachingLine: "Each elbow is draft you pay for in height — plan offsets before you cut the roof hole.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "tee-cap-support",
    officialName: "Tee + tee cap / tee support",
    stackOrder: 8,
    job: "Through-the-wall turns; cap gives cleanout access.",
    failureMode: "No cleanout = no real maintenance.",
    teachingLine: "A through-the-wall tee needs a cap and support so you can sweep and inspect the horizontal run.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "wall-thimble",
    officialName: "Wall thimble",
    stackOrder: 9,
    job: "Listed safe passage through a combustible wall.",
    failureMode: "Pipe heat radiated straight into the wall.",
    teachingLine: "Class A through a wall uses a listed thimble — never bare pipe through framing.",
    scrollAssembly: false,
    wallVariant: true,
  },
  {
    id: "flashing",
    officialName: "Flashing (matched to roof pitch)",
    stackOrder: 10,
    job: "Seals the roof penetration.",
    failureMode: "Wrong pitch = a leak with a chimney attached.",
    teachingLine: "Roof pitch sets the flashing part number — match it to the shingles, not guess at the counter.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "storm-collar",
    officialName: "Storm collar",
    stackOrder: 11,
    job: "Sheds water off the top of the flashing.",
    failureMode: "Water down the pipe, rust from the top.",
    teachingLine: "The storm collar closes the gap between pipe and flashing before the first rain.",
    scrollAssembly: true,
    wallVariant: false,
  },
  {
    id: "chimney-cap",
    officialName: "Chimney cap",
    stackOrder: 12,
    job: "Keeps rain, birds and debris out; spark control.",
    failureMode: "Water in the flue, nests, downdrafts.",
    teachingLine: "The cap is the roof for your flue — listed, sized to the pipe, not a hardware-store basket.",
    scrollAssembly: true,
    wallVariant: false,
  },
];

export const VENTING_PARTS_BY_ORDER = [...VENTING_PARTS].sort((a, b) => a.stackOrder - b.stackOrder);

export const SCROLL_ASSEMBLY_PARTS = VENTING_PARTS_BY_ORDER.filter((p) => p.scrollAssembly);

export const WALL_VARIANT_PARTS = VENTING_PARTS_BY_ORDER.filter((p) => p.wallVariant);

export const VENTING_PART_OFFICIAL_NAMES = VENTING_PARTS_BY_ORDER.map((p) => p.officialName);