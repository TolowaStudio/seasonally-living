import type { VentingPageContent } from "./types";
import { VENTING_PARTS } from "./venting-parts.ts";

const CHIMNEY_HERO = "seasonally-living/brand/stock/chimney-brick";

export const VENTING: VentingPageContent = {
  _type: "ventingPage",
  pageId: "/venting",
  seo: {
    title: "It's Not Stovepipe — Class A Venting Explained",
    description:
      "Stovepipe is one part. A chimney is a listed DuraVent DuraTech Class A system from stove to sky. Learn the stack, see what goes wrong, and visit Wenatchee's Venting Counter.",
  },
  interest: "venting",
  hero: {
    kicker: "Fire · Venting",
    title: { before: "It's not ", emphasis: "stovepipe." },
    lead: "Comfort, Safety, and Leisure — with safety first. Connector pipe is a single part in the room. A chimney is a listed, engineered UL 103 HT system from the appliance to the cap. We stock DuraVent DuraTech and design the run with you at the Venting Counter.",
    image: CHIMNEY_HERO,
    alt: "A brick chimney and clean venting stack against a clear sky",
    cta: "Get help with venting",
  },
  hook: {
    title: "Stovepipe is one part. A chimney is a system.",
    lead: "Most people call everything stovepipe. In the trade, connector pipe is only the listed run in the room (DVL double-wall or DuraBlack single-wall) from the stove to the ceiling support. Above that is Class A insulated chimney — sized, supported, and listed as a set.",
    bullets: [
      "UL 103 HT listing covers the engineered chimney system, not generic pipe.",
      "DuraVent DuraTech is the teaching system on our counter — official Installation Key, part by part.",
      "We design and install venting for every stove and insert we sell, and inspect what you already have.",
    ],
  },
  system: {
    kicker: "What a system is",
    title: "One vertical story: stove to sky.",
    lead: "Whether the run goes straight up through the roof or out through a wall, the same listed parts connect in order. Mixing brands breaks the listing — the system is tested as a matched set.",
  },
  wrongLooks: {
    kicker: "What wrong looks like",
    title: "Failures we see in the field.",
    items: [
      {
        title: "Undersized flue",
        body: "Smoke rolls out the door and creosote forms where the flue cannot carry the exhaust.",
      },
      {
        title: "Single-wall through a ceiling",
        body: "Connector pipe in a framed ceiling — heat where listed Class A chimney pipe belongs.",
      },
      {
        title: "No attic insulation shield",
        body: "Blown insulation packed against hot pipe — fire risk and dead draft.",
      },
      {
        title: "Elbows without added height",
        body: "Extra turns without compensating height — sluggish draft and spillage at the appliance.",
      },
    ],
  },
  brands: {
    kicker: "The Venting Counter",
    title: "Brands on the shelf.",
    lead: "DuraVent is our lead line for Class A systems. We carry the others for service and special layouts.",
    items: [
      { name: "DuraVent", note: "Lead — DuraTech Class A on the shelf and in our installs." },
      { name: "Selkirk", note: "Class A and compatible fittings for service work." },
      { name: "AmeriVent", note: "Common diameters and retrofit parts." },
      { name: "Excel", note: "On the shelf for listed Excel system work." },
      { name: "HeatFab", note: "By special order when the job calls for it." },
    ],
  },
  connectorVsChimney: {
    kicker: "Connector vs chimney",
    title: "DVL / DuraBlack vs Class A — what may pass through a wall or ceiling.",
    body: "Connector pipe stays in the living space to the ceiling support box or wall thimble. Class A insulated chimney pipe is what travels through structure, the attic, and out the roof.",
    bullets: [
      "DVL and DuraBlack are connector pipes — not listed for concealed spaces.",
      "DuraTech Chimney Pipe is the insulated Class A section above the support box.",
      "A wall penetration uses a listed Wall Thimble; the attic needs an Attic Insulation Shield.",
    ],
  },
  faq: [
    {
      question: "Can I mix brands?",
      answer: "No. A chimney system is listed and tested as a matched set of parts from one manufacturer.",
    },
    {
      question: "What diameter do I need?",
      answer: "The appliance decides. The owner's manual and listing specify the flue size — we size from the make and model.",
    },
  ],
  closing: {
    title: "Get help with venting.",
    body: "Bring the appliance make and model and a photo of the space. We'll size the system, pull parts from the counter, and install if you want.",
    cta: "Get help with venting",
  },
  safetyTagline: "Comfort, Safety, and Leisure — safety first in every venting plan.",
};

/** Page copy must use official part names exactly — asserted in check-sl-78-venting.ts */
export function ventingOfficialNamesOnPage(): string[] {
  return VENTING_PARTS.map((p) => p.officialName);
}