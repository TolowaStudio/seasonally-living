// Copy for /pre-owned/inspection-checklist (SL-116, GTM Pillar 5). A buyer-side guide to checking ANY used hot tub.
// Deliberately generic: it states no Seasonally Living inspection, reconditioning, warranty or testing process.
// Owners have not confirmed that process, so scripts/check-sl-116-inspection-checklist.ts fails if such claims appear.

export const CHECKLIST_TITLE = "Buying a Used Hot Tub: The Inspection Checklist";
export const CHECKLIST_DESC =
  "What to check before you buy a used hot tub: the shell, cabinet, heater, pumps, jets, cover, electrical and water. A printable-style checklist from Seasonally Living in Wenatchee.";

/** The short, quotable answer that sits directly under the page title. */
export const CHECKLIST_ANSWER =
  "Before you buy a used hot tub, run it: see it filled and heated, test every pump and jet, look at the shell, cabinet and cover for damage, check the electrical supply, and ask for the age, service history and why it is being sold. A tub that cannot be powered on for you is a risk you are pricing in.";

export type ChecklistGroup = { id: string; title: string; why: string; items: string[] };

export const CHECKLIST_GROUPS: ChecklistGroup[] = [
  {
    id: "history",
    title: "Ask first: age, history and why it's for sale",
    why: "The seller's answers tell you where to look hardest.",
    items: [
      "Make, model and approximate age. Ask for a model or serial plate photo so you can look up specs and parts.",
      "Why it is being sold, and whether it has been running or sitting.",
      "Any repairs or part replacements, and whether there are receipts or service records.",
      "How it was kept: covered, on what base, and how the water was maintained.",
      "Whether the owner's manual and the cover lifter or steps come with it.",
    ],
  },
  {
    id: "shell",
    title: "Shell and surface",
    why: "Cracks and blisters in the shell are the expensive problems to fix.",
    items: [
      "Look over the whole shell for cracks, crazing, blisters or soft spots, inside and out.",
      "Check around jets, fittings and the skimmer for hairline cracks or seepage stains.",
      "Note heavy staining or roughness that will not wipe clean; it can hide wear.",
      "Check seats, steps and the waterline for fading or chalky surface.",
    ],
  },
  {
    id: "cabinet",
    title: "Cabinet, base and frame",
    why: "A rotted or sagging base means moisture has been getting in.",
    items: [
      "Look for warped, swollen or rotted cabinet panels and rust on the frame.",
      "Open the equipment access and check for water staining, mold smell or pest damage.",
      "Make sure the tub sits level and the base under it is solid.",
      "Look under the tub, where you can, for puddles or drips.",
    ],
  },
  {
    id: "power",
    title: "Electrical and controls",
    why: "Electrical faults are a safety issue, not just a repair.",
    items: [
      "Ask how the tub is wired and whether it runs on a GFCI-protected supply. Have a licensed electrician check anything that looks improvised.",
      "Check the topside panel: every button responds, the display is readable and there are no error codes.",
      "Look for scorched or brittle wiring, loose connectors and corrosion in the equipment bay.",
      "Never open electrical compartments while the tub is energised.",
    ],
  },
  {
    id: "heat",
    title: "Heater and pumps",
    why: "Heating and circulation are what you are really buying.",
    items: [
      "Watch it fill and heat. Ask how long it takes to gain a few degrees and confirm it holds the set temperature.",
      "Run every pump on low and high. Listen for grinding, squealing or rattling.",
      "Check that the circulation pump runs and that water moves through the filter.",
      "Look at the pump and heater unions for drips, mineral crust or rust.",
    ],
  },
  {
    id: "jets",
    title: "Jets, diverters and filtration",
    why: "Weak jets usually point to a clogged line, a failing pump or worn parts.",
    items: [
      "Test each jet for flow and make sure the diverter valves switch cleanly.",
      "Check that the air controls work.",
      "Look at the filter cartridges: heavily worn or collapsed pleats need replacing.",
      "Confirm the blower, lights and any waterfall or ozone feature work if the tub has them.",
    ],
  },
  {
    id: "cover",
    title: "Cover and extras",
    why: "A waterlogged cover loses heat and costs real money to replace.",
    items: [
      "Lift the cover: it should be light, not heavy with absorbed water, and free of mildew smell.",
      "Check the hinge seam, the straps and the locks.",
      "Confirm the cover fits the tub's footprint.",
      "Ask what else is included: steps, cover lifter, chemicals, a stereo or accessories.",
    ],
  },
  {
    id: "water",
    title: "Water and the move",
    why: "Water in the tub tells you how it was cared for, and a move can add cost.",
    items: [
      "Look at the water: cloudy, slimy or strongly chemical water suggests poor care.",
      "Check the plumbing lines for a slimy film (biofilm) when the tub is drained.",
      "Plan the move: measure access, ask who disconnects the power and who carries it, and price delivery before you agree.",
      "Get the price, what is included and any promise from the seller in writing.",
    ],
  },
];

export const CHECKLIST_REDFLAGS = [
  "Cracks in the shell or water leaking from the base",
  "A seller who will not fill and run the tub for you",
  "Improvised or scorched wiring",
  "Pumps that grind, or a heater that never reaches temperature",
  "A cover that is waterlogged or falling apart",
];

export const CHECKLIST_FAQ: { q: string; a: string }[] = [
  {
    q: "What is the first thing to check on a used hot tub?",
    a: "Ask for the age and service history, then see it running. A tub that is filled, heated and jetting tells you far more than photos or a description.",
  },
  {
    q: "How old is too old for a used hot tub?",
    a: "Age alone does not decide it. Condition, how it was kept and how easy parts are to find matter more. A well-kept older tub can beat a neglected newer one, so check the shell, cabinet, heater and pumps either way.",
  },
  {
    q: "Should I buy a used hot tub that is not running?",
    a: "Only if the price reflects the risk. A tub that cannot be powered on may hide a failed heater, pump or control board, and you will not know until it is repaired. Get an honest estimate before you commit.",
  },
  {
    q: "Can I have a used hot tub inspected before I buy?",
    a: "Yes. Bring the checklist on this page, and consider asking a spa technician or a licensed electrician to look at anything you are unsure of before you pay.",
  },
];
