// SL-87: SEO/AEO Phase 1, Pillar 1 flagship articles. DRAFT ONLY.
//
// Both posts carry status "draft", so isVisible() (src/lib/journal-state.ts) keeps them off /journal, the RSS
// feed, the sitemap and the article route. Nothing here publishes. To publish, a person reads the
// TODO-confirm list in the PR, then either flips these to "published" with a publishAt, or creates a Sanity
// post with the same slug (Sanity replaces the code default). No social copy is attached on purpose: the
// posting automation only reads Sanity, and these drafts have not been through the shop's review.
//
// Answer-first on purpose (AEO): each article opens with a one-paragraph direct answer, every section is the
// question a reader or an answer engine would ask (both articles also have a comparison table and an FAQ), and part names are the official DuraVent names from
// src/content/venting-parts.ts, used verbatim. Shop claims are limited to what /venting already says.
// Imports are types only, so plain-node checks can load this file.

import type { JournalPost, PortableBlock, PortableSpan, PortableTable } from "./journal.ts";

let seq = 0;
const key = () => `v${(seq++).toString(36)}`;
const span = (text: string): PortableSpan => ({ _type: "span", _key: key(), text });
const block = (text: string, extra: Partial<PortableBlock> = {}): PortableBlock => ({ _type: "block", _key: key(), style: "normal", children: [span(text)], ...extra });
const p = (text: string) => block(text);
const h2 = (text: string) => block(text, { style: "h2" });
const h3 = (text: string) => block(text, { style: "h3" });
const table = (t: PortableTable): PortableBlock => ({ _type: "block", _key: key(), style: "normal", children: [], table: t });
const ul = (items: string[]) => items.map((t) => block(t, { listItem: "bullet", level: 1 }));

const PHONE = "(509) 667-8833";

export const PILLAR_1_STOVEPIPE_SLUG = "stovepipe-vs-chimney-pipe";
export const PILLAR_1_FAILS_SLUG = "four-ways-venting-fails";

export const PILLAR_1_DRAFTS: JournalPost[] = [
  {
    _id: "post-default-stovepipe-vs-chimney-pipe",
    title: "Stovepipe vs. Chimney Pipe: The Difference That Keeps Houses Safe",
    slug: PILLAR_1_STOVEPIPE_SLUG,
    tags: ["venting", "hearth"],
    season: "year-round",
    heroImage: "seasonally-living/brand/stock/chimney-brick",
    heroAlt: "A brick chimney against a clear sky",
    excerpt:
      "Stovepipe is connector pipe: the single piece that runs from the stove to the chimney inside the room. Chimney pipe is insulated, listed Class A pipe that carries the exhaust through the house and out the roof. They are not interchangeable.",
    body: [
      p("Stovepipe, usually called connector pipe in the trade, is the pipe that runs from the top or back of a wood stove to the chimney, inside the room. Chimney pipe is the insulated, listed Class A pipe that carries exhaust through the ceiling or wall, the attic and the roof. Connector pipe stays in the living space. Chimney pipe is the part built to go through the house. Swapping one for the other is one of the most common venting mistakes."),
      h2("What is stovepipe?"),
      p("Stovepipe is the everyday name for connector pipe. The two kinds we stock are DVL double-wall connector pipe and DuraBlack single-wall connector pipe, and both appear in the DuraVent line as DVL / DuraBlack Connector Pipe. Its job is short: take hot exhaust from the stove's flue collar and hand it to the chimney."),
      p("Connector pipe is listed for open living space only. It is not listed to pass through a wall, a ceiling, a floor or an attic, or to run hidden inside a framed space."),
      h2("What is chimney pipe?"),
      p("Chimney pipe is the DuraTech Chimney Pipe in our system: insulated, double-wall Class A pipe listed to UL 103 HT. That listing covers a chimney system built and tested as a set, not a loose length of pipe. The insulation is what lets it pass through framed ceilings, walls and attic space at the clearances in its listing, and it is built to handle a chimney fire."),
      h2("Stovepipe vs. chimney pipe at a glance"),
      table({
        caption: "Connector pipe (stovepipe) compared with Class A chimney pipe",
        header: ["", "Stovepipe (connector pipe)", "Chimney pipe (Class A)"],
        rows: [
          ["DuraVent name", "DVL / DuraBlack Connector Pipe", "DuraTech Chimney Pipe"],
          ["Construction", "DVL is double-wall; DuraBlack is single-wall", "Insulated double-wall Class A pipe"],
          ["Where it goes", "In the room, from the stove up to the Ceiling Support Box, or across to the chimney section that projects into the room on a wall route", "Through the ceiling or wall, the attic and the roof; on a wall route the Wall Thimble carries it through the wall"],
          ["Through a wall, ceiling or attic?", "No. Listed for living space only", "Yes, at the clearances in its listing"],
          ["Listing", "Connector pipe, for open living space", "UL 103 HT chimney system, tested as a set"],
          ["Job", "Take exhaust from the stove's flue collar to the chimney", "Carry exhaust safely through the house and out above the roof"],
        ],
      }),
      h2("How do they connect?"),
      p("The handoff happens at the ceiling. Connector pipe rises from the stove to a Ceiling Support Box, which carries the weight of the chimney and makes the transition. Above that, DuraTech Chimney Pipe runs through the framing and the attic. An Attic Insulation Shield keeps insulation off the hot pipe, Roof Flashing and a Storm Collar seal the roof, and a Chimney Cap finishes the top."),
      p("Going out through a wall works the same way in principle: a listed Wall Thimble is the pass-through for insulated chimney pipe, and that chimney section projects into the room past the wall. Connector pipe stops in the room and joins the projecting chimney section. It never enters the wall and does not go through the thimble."),
      h2("How do I tell what I have?"),
      p("Do not go by color or finish. Both kinds of pipe come in more than one finish, so how it looks does not tell you which one it is. Go by the marking and the paperwork instead."),
      ...ul([
        "Read the label or stamp on the pipe. Connector pipe is marked as DVL or DuraBlack; chimney pipe carries its system name, DuraTech, and its UL 103 HT listing.",
        "Check the manual or listing documents that came with the stove and the chimney. They name the parts the system was installed with.",
        "If any pipe goes straight into a ceiling or a wall and you cannot read a marking, treat it as a problem until someone qualified has looked. Take a photo and call us.",
      ]),
      h2("Frequently asked questions"),
      h3("Can I use stovepipe through a wall or ceiling?"),
      p("No. Connector pipe is not made for concealed spaces. Run through a ceiling, a wall or an attic, it puts exhaust heat against framing that the pipe was never tested to sit beside. Chimney pipe is the part that is."),
      h3("Can I mix brands?"),
      p("No. A chimney system is listed and tested as a matched set of parts from one manufacturer. Mixing brands breaks the listing, even when the diameters happen to match."),
      h3("What size do I need?"),
      p("The appliance decides. The stove's manual and listing state the flue size, and the chimney is never smaller than the stove's outlet. Give us the make and model and we size it from that."),
      h3("Is \"stovepipe\" the wrong word?"),
      p("In everyday talk it is fine. In the trade the pipe in the room is connector pipe, and the word matters because it tells you what the pipe is listed to do and where it must stop."),
      p(`Bring the appliance make and model and a photo of the space to the Venting Counter, or call the shop at ${PHONE}. We will walk the run with you, part by part.`),
    ],
    // TODO-confirm (shop / DuraVent catalog), before this goes live:
    // - "both appear in the DuraVent line as DVL / DuraBlack Connector Pipe" and "the two kinds we stock" (stock claim).
    // - UL 103 HT, "built to handle a chimney fire" (DuraTech listing text).
    // - Identification by markings, never by color: DuraVent sells black-painted DuraTech chimney pipe and stainless DuraBlack connector pipe (review round 3). Confirm which marks each product carries (DVL, DuraBlack, DuraTech, UL 103 HT label).
    // - Wall route: chimney pipe projects into the room past the interior wall and connector pipe joins it (DuraTech catalog p. 15, per review). Confirm the right adapter name with DuraVent before naming one in copy.
    // - "chimney is never smaller than the stove's outlet" (general rule; confirm against the stove manuals we carry).
    // - Wall route wording matches the Wall Thimble row in src/content/venting-parts.ts (chimney pipe through the thimble, connector pipe in the room).
    status: "draft",
  },
  {
    _id: "post-default-four-ways-venting-fails",
    title: "Four Ways Venting Fails in Real Houses",
    slug: PILLAR_1_FAILS_SLUG,
    tags: ["venting", "hearth"],
    season: "year-round",
    heroImage: "seasonally-living/brand/stock/chimney-brick",
    heroAlt: "A brick chimney against a clear sky",
    excerpt:
      "Most venting problems come down to four mistakes: connector pipe where chimney pipe belongs, a flue that is too small, no Attic Insulation Shield, and elbows added without extra height. Here is what each looks like and the fix.",
    body: [
      p("Four mistakes cause most of the venting trouble we see: single-wall or connector pipe run through a ceiling or wall, a flue too small for the stove, no Attic Insulation Shield, and elbows added without extra height. Each one shows up as heat where it shouldn't be, smoke where it shouldn't be, or creosote where nobody can reach it. Each has a plain fix, and the fix is almost always a listed part used the way its listing says."),
      h2("The four failures at a glance"),
      table({
        caption: "The four venting failures, what each looks like and what right looks like",
        header: ["", "What it looks like", "What right looks like"],
        rows: [
          ["1. Connector pipe through a ceiling or wall", "Stovepipe or connector pipe disappearing into a ceiling, a wall or a framed chase", "Connector pipe ends at a Ceiling Support Box; DuraTech Chimney Pipe carries the run through the structure"],
          ["2. An undersized flue", "Smoke out the stove door, a stove that is hard to start, soot at the joints", "Flue sized from the stove's manual, the matching Appliance Adapter, and the same diameter up to the cap"],
          ["3. No Attic Insulation Shield", "Insulation packed right up against the chimney pipe in the attic", "An Attic Insulation Shield around the pipe, at the clearance the listing gives"],
          ["4. Elbows without added height", "Several turns around a joist or a wall with no height gained", "Turns kept to what the route needs, at least one Elbow Strap supporting each offset, and height added with each turn"],
        ],
      }),
      h2("1. Connector pipe through a ceiling or wall"),
      p("What it looks like: stovepipe or connector pipe disappearing into a ceiling, a wall or a framed chase."),
      p("Why it fails: DVL and DuraBlack connector pipe are listed for open living space only. Concealed, they put exhaust heat against framing that nothing was tested to protect."),
      p("What right looks like: connector pipe ends at a Ceiling Support Box, and DuraTech Chimney Pipe carries the run through the structure. On a wall route, a listed Wall Thimble is the pass-through, and it carries chimney pipe, not connector pipe."),
      h2("2. An undersized flue"),
      p("What it looks like: smoke rolling out the stove door when you open it, a stove that is hard to start, soot at the joints."),
      p("Why it fails: a flue smaller than the appliance calls for cannot carry the exhaust. Smoke spills into the room and creosote forms where the gases slow and cool."),
      p("What right looks like: the stove's manual sets the flue size. Size from the appliance make and model, use the Appliance Adapter that matches the appliance outlet, keep the same flue diameter all the way to the cap, and mind the height. The NFPA 211 3-2-10 rule puts the top of the chimney at least 3 feet above the highest point where it passes through the roof and at least 2 feet higher than any part of the building within a horizontal distance of 10 feet."),
      h2("3. No Attic Insulation Shield"),
      p("What it looks like: blown or batt insulation packed right up against the chimney pipe in the attic."),
      p("Why it fails: insulation touching hot pipe is a fire risk, and it chills the chimney, which weakens the draft."),
      p("What right looks like: an Attic Insulation Shield around the pipe so the insulation stays on the house, at the clearance the listing gives."),
      h2("4. Elbows without added height"),
      p("What it looks like: a run that takes several turns to get around a joist or a wall and has not gained any height to pay for them."),
      p("Why it fails: every turn slows the exhaust. Too many turns with too little rise gives a sluggish draft and smoke spilling at the stove."),
      p("What right looks like: keep turns to what the route needs, use the listed Elbow and Elbow Strap hardware with at least one Elbow Strap supporting each offset as the Installation Key says, and add height when you add a turn. On a through-the-wall run, the Tee, Cap and Tee Support is how the horizontal section gets cleaned."),
      h2("Can I check my own venting?"),
      ...ul([
        "Look at where pipe meets a ceiling or wall. Connector pipe going straight into the framing is mistake 1. If you are not sure which pipe it is, read its marking; color will not tell you.",
        "Open the stove door slowly. Smoke coming into the room points toward mistakes 2 or 4.",
        "Look in the attic with a flashlight. Insulation touching the pipe is mistake 3.",
        "Check the manual. Flue size, clearances and approved parts are all in it.",
      ]),
      p("A sweep or inspector can confirm what you find. Do not light a stove you are unsure about."),
      h2("Frequently asked questions"),
      h3("Can I mix brands to save money?"),
      p("No. A chimney system is listed and tested as a matched set of parts from one manufacturer. Mixing brands breaks the listing."),
      h3("What size flue does my stove need?"),
      p("The stove's manual and listing say. Size from the appliance make and model, and do not step the flue down anywhere along the run."),
      h3("Is it safe to keep using the stove until it is fixed?"),
      p("If you suspect any of the four, do not light it until someone qualified has looked. Smoke in the room and heat in the framing are both reasons to stop."),
      p(`Send us a photo and the stove's make and model, or call the shop at ${PHONE}. The Venting Counter is built for exactly this.`),
    ],
    // TODO-confirm (shop / DuraVent Installation Key), before this goes live:
    // - The table repeats the numbered sections below in short form; same claims, same part names.
    // - 3-2-10: "highest point where it passes through the roof" and "horizontal distance of 10 feet" are the qualifiers in NFPA 211 / IRC R1003.9 and DuraVent's DuraTech guidance (p. 7 figure); confirm against the current editions.
    // - Symptoms listed per failure are reader-friendly shorthand of the failure modes in src/content/venting-parts.ts and /venting; confirm wording with Cam or Susan.
    // - "Venting Counter is built for exactly this" (positioning line; matches /venting).
    // - 3-2-10 wording ("any part of the building", not "anything") follows DuraVent DuraTech guidance p. 7; confirm against the current manual and NFPA 211. The 3-2-10 rule is attributed to NFPA 211 and repeated from the journal post "Why we design venting before we sell a stove" (TODO-confirm there too).
    // - FAQ answers (flue never stepped down along the run; stop using the stove if you suspect a fault): general guidance, confirm against the stove manuals and DuraVent Installation Key.
    // - Tee, Cap and Tee Support is the exterior cleanout on the horizontal Class A run (venting-parts.ts); confirm that wording for the typical wall route.
    // - Elbow Strap per offset: DuraVent DuraTech 5-8" catalog (p. 6) specifies at least one Elbow Strap per offset (not a strap on every individual elbow); confirm against the current DuraTech manual before go-live.
    status: "draft",
  },
];
