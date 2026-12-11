import type { VentingContent } from "./types";
import { FOUNDED } from "./settings.ts";

const chimneyBrick = "seasonally-living/brand/stock/chimney-brick";

/** Shelf brands at the Venting Counter — order is fixed (SL-78). */
export const VENTING_COUNTER_BRANDS = [
  { name: "DuraVent", lead: true },
  { name: "Selkirk", lead: false },
  { name: "AmeriVent", lead: false },
  { name: "Excel", lead: false },
  { name: "HeatFab", lead: false, specialOrder: true },
] as const;

export const VENTING: VentingContent = {
  _type: "ventingPage",
  pageId: "/venting",
  seo: {
    title: "Class A Chimney Venting: It's Not Stovepipe",
    description:
      "How a listed Class A chimney system works — from the stove / appliance adapter through the chimney cap — and what goes wrong when venting is guessed. Wenatchee's Venting Counter since Chim Chimney.",
  },
  interest: "venting",
  hero: {
    kicker: "Fire · Venting & chimney",
    title: { before: "It's not ", emphasis: "stovepipe." },
    lead:
      "Stovepipe is one connector run. A chimney is a listed, engineered system — UL 103 HT Class A — sized to the appliance and built from the stove to the sky. We help you see the difference before you buy the wrong pipe.",
    image: chimneyBrick,
    alt: "A straight Class A chimney against a clear sky, with a listed cap and flashing",
    position: "center 45%",
    cta: "Get help with venting",
  },
  tagline: {
    before: "Comfort, ",
    emphasis: "Safety",
    after: ", and Leisure — with Safety first in every venting plan.",
  },
  hook: {
    kicker: "The hook",
    title: "Stovepipe is one part. A chimney is the system.",
    body:
      'People say "stovepipe" for everything above the fire. In the trade, connector pipe — DVL / DuraBlack — is only the short double-wall run in the room. Once you pierce a ceiling or roof, you are in listed Class A chimney pipe: one vertical story, engineered as a set, inspected as a system.',
  },
  system: {
    kicker: "What a system is",
    title: "One vertical story: stove to sky.",
    body:
      "A complete venting system is the path flue gases take from the appliance collar to open air. Every listed brand publishes which parts mate together, in which order, with which clearances. Your stove decides the diameter; the route through the house decides the elbows, support box or thimble, attic shield, flashing and cap.",
  },
  connectorExplainer: {
    kicker: "Connector vs Class A",
    title: "What may pass through a wall or ceiling — and what may not.",
    body:
      "Connector pipe is for the burn space around the stove. Class A chimney pipe is for everything that crosses structure or weather.",
    connectorNote:
      "DVL / DuraBlack connector pipe may not pass through a combustible wall or ceiling. It stays in the room with reduced clearances to framing.",
    classANote:
      "Chimney pipe (Class A, insulated) may pass through walls and ceilings only with the listed parts for that system — ceiling support box or firestop radiation shield, attic insulation shield, wall thimble, flashing matched to roof pitch, storm collar and chimney cap.",
  },
  failures: {
    kicker: "What wrong looks like",
    title: "Four ways venting fails in real houses.",
    items: [
      {
        title: "Undersized flue",
        body: "Smoke rollout at the door and creosote that builds faster than you can sweep — the appliance needs the diameter the label calls for.",
      },
      {
        title: "Single-wall through a ceiling",
        body: "Heat where heat must never be: bare single-wall through a floor or ceiling cooks framing and violates clearances.",
      },
      {
        title: "No attic insulation shield",
        body: "Blown insulation pressed against a hot pipe — even a 1,000°F-rated chimney needs air space the shield maintains.",
      },
      {
        title: "Elbows without added height",
        body: "Every offset steals draft. Too many elbows and not enough stack above the roof line equals a fire that struggles and smokes.",
      },
    ],
  },
  brands: {
    kicker: "The Venting Counter",
    title: "Brands on the shelf — in the order we stock them.",
    lead: `We've carried venting since Chim Chimney opened in ${FOUNDED}. Bring your appliance label; we build the bill of materials from the listed system, not mix-and-match guesses.`,
    items: [
      { name: "DuraVent", note: "Our lead line for Class A design — DuraTech and connector parts on the shelf." },
      { name: "Selkirk", note: "Listed systems and fittings for stoves and inserts we install." },
      { name: "AmeriVent", note: "Common diameters and caps for retrofit jobs." },
      { name: "Excel", note: "On the shelf for standard through-the-roof runs." },
      { name: "HeatFab", note: "By special order — ask at the counter for lead time." },
    ],
  },
  faq: {
    kicker: "Quick answers",
    title: "Two questions we hear every week.",
    items: [
      {
        title: "Can I mix brands?",
        body: "No. A system is listed and tested as a set — adapter, pipe, supports, flashing and cap from one manufacturer's listed instructions for that appliance diameter.",
      },
      {
        title: "What diameter do I need?",
        body: "The appliance decides. The stove or insert listing names the flue size; we match the Class A chimney and connector to that collar — not the other way around.",
      },
    ],
  },
  closing: {
    title: "We'll design the venting with you.",
    body: "Bring the make, model and a photo of the space — or call with what you have on the roof now. Parts on the shelf, install by our crew when you want it.",
    cta: "Get help with venting",
    phoneDisplay: "(509) 667-8833",
  },
};