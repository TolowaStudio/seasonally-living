// SL-114: Pillar 1 (venting) completion guides, on the SL-86 answer-block template (answer-guides.ts).
// Series: SL-87 flagships (journal drafts) + these four. HELD: every guide carries the same future
// publishedAt (PILLAR_1_RELEASE), so publishedAnswerGuides() keeps them off /guides, the sitemap and the
// route until a person has cleared the TODO-confirm list in the PR and moves the date to today or earlier.
//
// Safety copy rule: only figures that are in NFPA 211 or in the manufacturer's listing, stated as general
// figures with "your stove's manual and the chimney's listing decide". No invented specs: where a number
// is not sourced it is not written. Part names are the official DuraVent names from venting-parts.ts.
// Imports are types only, so plain-node checks can load this file.

import type { AnswerGuide } from "./answer-guides.ts";

export const PILLAR_1_RELEASE = "2027-01-12";

const LIST_LAW =
  "Your stove's manual, the chimney system's listing and your local building department decide the numbers for your house. These are the general figures.";

export const PILLAR_1_GUIDES: AnswerGuide[] = [
  {
    slug: "clearances-plainly-18-6-2",
    kicker: "Venting",
    title: "Clearances, Plainly: What Do the Numbers 18, 6 and 2 Mean?",
    answer:
      "They are the common distances, in inches, hot pipe must stay from anything that can burn: 18 for single-wall connector pipe, 6 for double-wall (DVL) and 2 for Class A chimney pipe. The stove's manual and the pipe's listing have the final say.",
    sections: [
      {
        question: "What is a clearance to combustibles?",
        answer: "It is the open air space you must keep between hot pipe and wood framing, drywall paper, insulation or anything else that can burn.",
        details:
          "The air is the protection. Pipe and chimney systems are tested with their surface temperatures measured at a set distance from a combustible surface, and the listing states the distance that passed. Fill that gap with insulation, storage or trim and the test no longer describes your house.",
      },
      {
        question: "Why 18 inches for single-wall connector pipe?",
        answer: "Single-wall connector pipe has no insulation, so its whole surface runs hot and it needs 18 inches from combustibles.",
        details:
          "DuraBlack is single-wall connector pipe. The 18-inch figure is the general NFPA 211 distance for an unlisted single-wall connector. This pipe is for open living space only: it is never run through a wall, ceiling, floor or attic.",
      },
      {
        question: "Why only 6 inches for double-wall connector pipe?",
        answer: "A double-wall connector such as DVL has an air space between its walls that keeps the outer surface cooler, and its listing allows 6 inches to walls.",
        details:
          "DuraVent's literature gives 6 inches to walls and a larger distance to ceilings, so read the DVL installation manual for the ceiling figure on your run. It is still connector pipe, listed for open living space only, and it ends at the Ceiling Support Box or the chimney section that projects into the room.",
      },
      {
        question: "Why is Class A chimney pipe only 2 inches?",
        answer: "Class A chimney pipe is insulated and tested as a complete system to UL 103 HT, and the DuraTech, DuraPlus and SuperPro systems are each listed at 2 inches to combustibles.",
        details:
          "That 2 inches is the open air space around the pipe. In the attic, the Attic Insulation Shield keeps insulation off the pipe so the gap stays open. This is also why connector pipe cannot take its place: 2 inches only applies to a listed chimney system.",
      },
      {
        question: "Do the clearances ever change?",
        answer: "Yes. The stove itself, its floor and wall protection, and any listed heat shield each have their own distances, so a stove manual can ask for more than the pipe does.",
        details: `${LIST_LAW} Reduced clearances are allowed only by the methods NFPA 211 or the stove's listing describes, never by guessing or by hanging sheet metal on a wall.`,
        bullets: [
          "18: single-wall connector pipe (DuraBlack), living space only",
          "6: double-wall connector pipe (DVL) to walls, living space only",
          "2: Class A chimney pipe (DuraTech, DuraPlus, SuperPro), including through framing",
        ],
      },
    ],
    faqs: [
      { q: "Can I put double-wall pipe closer than 6 inches?", a: "Not unless the listing or the stove's manual says so. 6 inches is the listed distance for DVL to walls; anything closer needs a method that is part of the listing or of NFPA 211." },
      { q: "Does the 2-inch clearance apply to attic insulation?", a: "Yes. Keep insulation at least 2 inches off Class A chimney pipe, and use an Attic Insulation Shield so it stays there." },
      { q: "Is the stove's clearance the same as the pipe's?", a: "No. The stove has its own clearances in its manual, and they are often larger than the pipe's. Both must be met." },
    ],
    publishedAt: PILLAR_1_RELEASE,
    readMinutes: 4,
    seo: { title: "Clearances, Plainly: 18/6/2 for Stove Pipe and Chimneys", description: "18 inches for single-wall connector pipe, 6 for double-wall, 2 for Class A chimney pipe: what each clearance to combustibles means and who decides yours." },
  },
  {
    slug: "the-3-2-10-rule",
    kicker: "Venting",
    title: "The 3-2-10 Rule: How Tall Does Your Chimney Really Need to Be?",
    answer:
      "The top of a chimney must be at least 3 feet above where it passes through the roof and at least 2 feet higher than any part of the building within 10 feet of it.",
    sections: [
      {
        question: "What is the 3-2-10 rule?",
        answer: "It is the NFPA 211 height test for a chimney: 3 feet above the roof, 2 feet higher than anything within 10 feet.",
        details:
          "Both tests apply and the taller result wins. The 3 is measured from the point where the chimney passes through the roof surface to the top of the Chimney Cap. The 2 and 10 are about the nearest roof, wall or other part of the building: if any part of it is within 10 feet of the chimney, the chimney top must clear it by at least 2 feet.",
      },
      {
        question: "Why does height matter?",
        answer: "Height gives the chimney its draw, and clearing the roof line keeps wind from pushing smoke back down.",
        details:
          "A chimney that ends just above the roof can sit in the turbulent air a roof makes, which weakens the draft and can send smoke and sparks back toward the building. The 3-2-10 rule is a minimum that keeps the top out of that air.",
      },
      {
        question: "How do I measure it on a sloped roof?",
        answer: "Measure straight up from where the chimney passes through the roof to the top of the cap, then check the 10-foot circle around the chimney for higher roof or walls.",
        details:
          "On a pitched roof, a higher ridge or a second story wall within 10 feet is the usual reason a chimney needs more height than 3 feet. If the roof rises toward the chimney, measure to the highest point inside the 10 feet, not to the nearest shingle.",
      },
      {
        question: "Is 3-2-10 the only height requirement?",
        answer: "No. The stove's manual and the chimney's listing can ask for more, and your local building department may add its own limits.",
        details:
          "Many stove manuals state a minimum overall chimney height for good draft, and a listed chimney has its own limit for how tall it may stand above the roof without support or bracing. Both are in the paperwork, and we size a run from the make and model of the stove.",
        bullets: [
          "3 feet above the point where it exits the roof",
          "2 feet higher than any part of the building within 10 feet",
          "More if the stove manual or the chimney listing says so",
        ],
      },
    ],
    faqs: [
      { q: "Does 3-2-10 apply to a chimney that goes up the outside of the wall?", a: "Yes. The top still has to clear the roof by 3 feet and anything within 10 feet by 2 feet, so a wall route often rises well above the eave." },
      { q: "Does the cap count in the height?", a: "The height is measured to the top of the chimney, which is the top of the Chimney Cap." },
      { q: "Can I go lower if my roof is flat?", a: "No. The same 3-foot and 2-foot-in-10-feet tests apply on a flat roof." },
    ],
    publishedAt: PILLAR_1_RELEASE,
    readMinutes: 4,
    seo: { title: "The 3-2-10 Rule: How Tall Your Chimney Needs to Be", description: "A chimney top must be 3 feet above the roof and 2 feet above anything within 10 feet. Here is how to measure it and what else can add height." },
  },
  {
    slug: "through-the-wall-or-through-the-ceiling",
    kicker: "Venting",
    title: "Through the Wall or Through the Ceiling? Which Way Should Your Chimney Go?",
    answer:
      "Through the ceiling is the straighter, simpler route when the room has framed space and roof above it. Through the wall is the route when it does not, such as a room with finished living space above it.",
    sections: [
      {
        question: "What are the two routes?",
        answer: "A ceiling route runs straight up through the ceiling, attic and roof; a wall route goes out through an exterior wall and then up the outside of the house.",
        details:
          "Both use listed Class A chimney pipe, and both end above the roof line at the height 3-2-10 requires. Connector pipe stays in the room on either route and never passes through the wall or ceiling.",
      },
      {
        question: "What goes in a through-the-ceiling system?",
        answer: "Connector pipe rises from the stove to a Ceiling Support Box, then DuraTech Chimney Pipe carries the run through the framing, attic and roof.",
        details:
          "An Attic Insulation Shield keeps insulation off the pipe, a Firestop Radiation Shield is used at floor penetrations without a Ceiling Support Box, Roof Flashing and a Storm Collar seal the roof, and a Chimney Cap finishes the top.",
      },
      {
        question: "What goes in a through-the-wall system?",
        answer: "A listed Wall Thimble is the pass-through, and the horizontal chimney section extends into the room to meet the connector pipe.",
        details:
          "Outside, a Tee, Cap and Tee Support takes the pipe from horizontal to vertical and gives a place to clean the horizontal run. The chimney then rises along the wall, supported as the installation instructions require, to the 3-2-10 height. Connector pipe stops in the room and never goes through the thimble.",
      },
      {
        question: "Which route should I choose?",
        answer: "Choose the ceiling route when you can: it is shorter, has fewer turns and drafts better. Choose the wall route when the ceiling path is blocked.",
        details:
          "A wall route adds a horizontal section and turns, and every turn costs draft, so it needs more height to make up for it. The building's layout decides what is possible, which is why we look at a photo of the room before we recommend a stove.",
        bullets: [
          "Ceiling route: a clear path up through the ceiling, attic and roof",
          "Wall route: an exterior wall and space outside for the chimney to rise",
          "Either: the stove's manual, the chimney listing and a permit where required",
        ],
      },
    ],
    faqs: [
      { q: "Can I use connector pipe through a wall?", a: "No. Connector pipe is listed for open living space only. A wall pass-through uses a listed Wall Thimble with Class A chimney pipe." },
      { q: "Do both routes need a permit?", a: "Installing a chimney typically needs a permit and inspection from your local building department; check with them before you start." },
      { q: "Is a wall route less safe?", a: "Not when it is installed to the listing. It is more demanding, with a tee and a taller outside run, so the details matter more." },
    ],
    publishedAt: PILLAR_1_RELEASE,
    readMinutes: 4,
    seo: { title: "Through the Wall or Through the Ceiling? Chimney Routes", description: "The two ways to vent a stove out of a room: straight up through the ceiling or out through the wall. Parts, trade-offs and how to choose." },
  },
  {
    slug: "duratech-duraplus-superpro-class-a-system",
    kicker: "Venting",
    title: "DuraTech, DuraPlus, SuperPro: How Do You Choose a Class A System?",
    answer:
      "All three are insulated Class A chimney systems listed to UL 103 HT with 2 inches of clearance to combustibles, so choose by what your stove's manual approves, the run's size and the building, not by a clearance difference.",
    sections: [
      {
        question: "What makes a chimney Class A?",
        answer: "Class A is an insulated, all-fuel chimney system tested as a set to UL 103 HT, built to pass through framing and handle a chimney fire.",
        details:
          "The listing covers the matched parts of one system, not loose lengths of pipe, which is why you cannot mix one manufacturer's pipe with another's parts.",
      },
      {
        question: "How are DuraTech, DuraPlus and SuperPro the same?",
        answer: "Each is a listed UL 103 HT system with a 2-inch clearance to combustibles, and all three are sold by DuraVent.",
        details:
          "SuperPro is Selkirk's line, now sold by DuraVent. The 2 inches is the general listing figure; confirm the exact line and diameter in the manual that ships with it.",
      },
      {
        question: "How do they differ?",
        answer: "DuraTech is double-wall, DuraPlus is triple-wall, and the lines differ in sizes offered and in parts catalog, so the fit to your stove and roof is what separates them.",
        details:
          "Diameters and available parts differ between lines and between catalog editions, so we match a system to the stove's flue collar and the route rather than to a brand preference. Ask us what is available for your stove; do not assume every line is in stock.",
      },
      {
        question: "How do I choose?",
        answer: "Start with the stove's manual: it names the approved chimney type and flue size, and that narrows the choice before cost does.",
        details:
          "Then match the route (ceiling or wall), the height 3-2-10 needs and the parts the system offers for your roof pitch. Keep every part in one system: a Class A chimney is listed as a matched set.",
        bullets: [
          "Stove manual: approved chimney type and flue size",
          "Route: ceiling or wall, and the parts that route needs",
          "Height: 3-2-10 and any minimum in the manual",
          "One system, one manufacturer, from adapter to cap",
        ],
      },
    ],
    faqs: [
      { q: "Is DuraPlus safer than DuraTech?", a: "Both are listed UL 103 HT with a 2-inch clearance. The safer choice is the one the stove's manual approves, installed exactly to its listing." },
      { q: "Can I mix DuraTech pipe with SuperPro parts?", a: "No. A chimney system is listed as a matched set from one manufacturer, and mixing parts breaks the listing." },
      { q: "Do I need Class A pipe for a wood stove?", a: "Where the chimney passes through a ceiling, wall or attic, a listed Class A system is the standard route. Your stove's manual states what it requires." },
    ],
    publishedAt: PILLAR_1_RELEASE,
    readMinutes: 4,
    seo: { title: "DuraTech, DuraPlus, SuperPro: Choosing a Class A System", description: "Three insulated Class A chimney systems, all UL 103 HT and 2 inches to combustibles. What separates them and how to choose for your stove." },
  },
];
