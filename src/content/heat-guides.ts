// Pillar 3 heat buying guides (SL-115): /heat-guides/[slug]. Code content, no CMS.
//
// Copy rules: general advice that is widely true, and the method for working out a number, never an invented
// price. The installation-cost page is deliberately NOT here: it waits on owner-verified numbers, so no
// installed-price range, rebate or labor figure appears in any of these articles. Unit conversions (BTU per cord,
// therm, kWh) are standard published values. Anything about our shop is limited to what the rest of the site says.
// `todoConfirm` is never rendered.

export type HeatGuideSection = { heading: string; body: string; bullets?: string[] };

export type HeatGuide = {
  slug: string;
  title: string;
  /** Short title for cards and breadcrumbs. */
  short: string;
  /** Meta description and Article description. */
  description: string;
  /** ISO dates for Article schema. */
  published: string;
  modified: string;
  readMinutes: number;
  /** The answer block: a direct 30-75 word answer that sits right under the title (the FAQ answers are written separately). */
  answer: string;
  /** Three short facts shown beside the answer ("at a glance"). */
  glance: string[];
  sections: HeatGuideSection[];
  faq: { q: string; a: string }[];
  /** Other guide slugs to link at the end. */
  related: string[];
  closing: { title: string; body: string; cta: string };
  todoConfirm?: string[];
};

export const HEAT_GUIDES_PATH = "/heat-guides";
/** Pillar 3 explicitly excludes the installation-cost article until the owners verify real numbers. */
export const EXCLUDED_HEAT_TOPICS = ["installation-cost"] as const;

export const HEAT_GUIDES: HeatGuide[] = [
  {
    slug: "what-size-wood-stove",
    title: "What size wood stove do you need?",
    short: "Wood stove sizing",
    description:
      "How to size a wood stove for your home: heat output in BTU, the square-footage trap, what changes the number, and why an oversized stove burns dirty.",
    published: "2026-12-16",
    modified: "2026-12-16",
    readMinutes: 6,
    answer:
      "Size a wood stove to the room and the house it has to heat, not to the biggest number on the box. Start with the area it must warm, adjust for insulation, ceiling height and layout, then pick a stove whose steady output covers that need without running choked down. Too big smolders and smokes; too small never catches up.",
    glance: [
      "Match output to the space and the house, not the maximum rating",
      "An oversized stove is the common mistake, and it burns dirtier",
      "Bring your floor plan and we will talk it through before you buy",
    ],
    sections: [
      {
        heading: "Why the stove's \"heats up to X square feet\" label is only a starting point",
        body:
          "Makers publish a heating area or a BTU range for each stove. Those figures assume an average, open, reasonably insulated space, and they are the best case. Your house is not average. Treat the label as a way to narrow the field, then adjust for the things below.\n\nBTU stands for British thermal unit, a measure of heat. A stove's output is given in BTU per hour. The number to look at is the steady output you can hold for hours, not the short high-burn peak.",
      },
      {
        heading: "What moves the number up or down",
        body: "The same stove can be right in one house and wrong in the next. These are the factors that matter most:",
        bullets: [
          "Insulation and windows: a tight, well-insulated house needs far less heat per square foot than an older one with single-pane glass or little attic insulation",
          "Layout: a stove in one open room with the rest of the house connected behaves very differently from one in a closed-off room at the end of a hall",
          "Ceiling height and open-to-above spaces: heat rises, and a two-story great room has more air to warm",
          "Climate: the Wenatchee valley gets real cold snaps, so size for those, not for an average November day",
          "Whether the stove is the main heat or a supplement to a furnace or heat pump",
          "Floors: the stove's room is not the whole house. A basement or a far bedroom may stay cooler",
        ],
      },
      {
        heading: "A simple way to estimate",
        body:
          "A rough rule of thumb many installers use is to work out the area the stove has to heat, then match it to a stove whose rated heating area covers that area with some room to spare for a poorly insulated home, or a stove at the smaller end for a very tight one. It is a way to start the conversation, not a calculation to build a purchase on.\n\nA real heat-loss calculation looks at the walls, windows, roof and air leakage of the actual house. If the stove is your primary heat, that is worth doing. Bring your floor plan and a rough idea of your insulation to the showroom and we will talk it through with you.",
      },
      {
        heading: "Why bigger is not safer",
        body:
          "Buyers often reason that a bigger stove is the safe choice because you can always burn it low. In practice, a stove that is too large for the space gets choked down with the air supply to keep the room from overheating. A fire starved of air smolders. That means more smoke, creosote building up in the chimney and more wood burned for less usable heat.\n\nA properly sized stove runs hot and clean most of the time, which is how modern certified stoves are meant to be used. Wood stoves sold and installed in Washington must be state-certified for exactly this reason: a clean-burning fire needs to burn hot enough.",
      },
      {
        heading: "What about too small?",
        body:
          "An undersized stove can be run hard on a cold night without trouble, but it cannot keep up through a long cold snap, and you will be tempted to burn it at its limit all winter. If the stove is meant to be main heat, size for the coldest stretch of the year rather than the average. If it is a supplement, a smaller stove that you run hot and clean is a good fit.",
      },
      {
        heading: "Sizing is more than the stove",
        body:
          "The stove is one piece of a system. Venting that is sized for the appliance, correct clearances to combustibles and a hearth protected to the manufacturer's listing all affect what you can install and where. A stove has to be vented properly to draw and burn well, so we look at the venting route at the same time as the size. Our venting page covers how a system fits together.",
      },
      {
        heading: "Before you buy",
        body: "A short list to bring with you:",
        bullets: [
          "A rough floor plan of the space and the rooms that open onto it",
          "The age of the house and what you know about its insulation and windows",
          "Whether the stove is main heat or a supplement",
          "Where you would like it, and whether there is an existing chimney or fireplace",
        ],
      },
    ],
    faq: [
      {
        q: "How many BTU do I need for my house?",
        a: "It depends on the size, insulation, layout and climate, so there is no single honest number for every home. A tight, well-insulated house needs much less heat per square foot than a drafty one. A heat-loss estimate based on your actual house is the right way to get a number, and we are glad to talk it through with you at the showroom.",
      },
      {
        q: "Is a bigger wood stove always better?",
        a: "No. An oversized stove is usually run with the air turned down to avoid overheating the room, which makes it smolder, smoke and build creosote. A stove sized to the space can burn hot and clean most of the time.",
      },
      {
        q: "Can one wood stove heat my whole house?",
        a: "Sometimes, if the house is open, well insulated and the stove sits centrally. In a house with closed-off rooms or several floors, a stove usually heats its own area best and other rooms stay cooler. Fans and open doors help, but plan on the stove warming the room it is in.",
      },
      {
        q: "Does the stove have to be certified?",
        a: "In Washington, wood stoves sold and installed must be certified by the state, and certified stoves are the ones that stay usable under a Stage 1 burn ban. Our burn-ban guide has the details.",
      },
      {
        q: "Does the size of the stove change the venting?",
        a: "Yes. The venting is sized to the appliance and the home, so the stove and the venting are chosen together.",
      },
    ],
    related: ["insert-or-freestanding-stove", "wood-gas-pellet-electric-cost-comparison"],
    closing: {
      title: "Want a second opinion on size?",
      body: "Bring your floor plan to the showroom and we will talk it through with you, with a few stoves in front of you.",
      cta: "Visit the showroom",
    },
    todoConfirm: [
      "Whether the shop offers a heat-loss check as a standard service, and any charge for it (copy only promises a conversation)",
      "Whether the owners want a specific BTU-per-square-foot rule of thumb quoted",
    ],
  },
  {
    slug: "insert-or-freestanding-stove",
    title: "Insert or freestanding stove: which one fits your fireplace?",
    short: "Insert vs. freestanding",
    description:
      "Wood insert or freestanding stove? How each one heats, what your existing fireplace allows, and the tradeoffs in heat, looks and flexibility.",
    published: "2026-12-16",
    modified: "2026-12-16",
    readMinutes: 6,
    answer:
      "If you already have a masonry or factory fireplace you want to keep using, an insert slides into the opening and uses the existing chimney. A freestanding stove sits out on the hearth, radiates heat from all sides and usually warms the room more. Which fits depends on your fireplace, your floor plan and how much heat you want.",
    glance: [
      "Insert: fits inside the opening, tidy look, uses the existing chimney",
      "Freestanding: radiates from every side, usually more room heat, needs clearances and a hearth",
      "Either way, the chimney or liner and clearances decide what is possible",
    ],
    sections: [
      {
        heading: "The short version of how each one works",
        body:
          "A fireplace insert is a closed, certified firebox built to sit inside an existing fireplace opening. A flue liner usually runs from the insert up the chimney. A fan, if fitted, helps move heat into the room.\n\nA freestanding stove stands out on the floor or hearth in front of the fireplace or elsewhere in the room. It is vented either into the existing fireplace and chimney through a connector, or through its own chimney system.",
      },
      {
        heading: "Why heat output is different",
        body:
          "An open fireplace loses most of its heat up the chimney. An insert closes that opening and burns in a sealed firebox, which is a big step up. But it sits recessed in the wall, so heat comes mainly from the front and from the fan.\n\nA freestanding stove has its surfaces exposed on several sides, so it radiates heat in every direction. In the same room, a freestanding stove generally gives off more usable heat than an insert of similar size. If heat is your priority, that matters.",
      },
      {
        heading: "Insert: when it makes sense",
        body: "An insert tends to be the better fit when:",
        bullets: [
          "You want to keep the look of your fireplace and mantel",
          "The room is small or the hearth does not extend far into the room",
          "You do not want to give up floor space or work around clearances in the room",
          "The existing chimney is sound or can be lined",
        ],
      },
      {
        heading: "Freestanding stove: when it makes sense",
        body: "A freestanding stove tends to be the better fit when:",
        bullets: [
          "You want the most heat from a single appliance",
          "You have the floor space and can meet the required clearances to walls and furniture",
          "You like the look of a stove as a feature in the room",
          "You want a place to set a kettle or cook on the top, where the model allows it",
        ],
      },
      {
        heading: "What your existing fireplace decides",
        body:
          "Before choosing a style, the fireplace has to be looked at. Things that matter:\n\nWhether it is masonry or a factory-built (zero-clearance) fireplace. A factory-built fireplace is only approved for appliances listed for it, so the choice is narrower.\n\nThe size of the opening. An insert has to fit with room to be installed and to be surrounded by an approved surround or panel.\n\nThe condition and size of the chimney. An older masonry chimney may need inspection, and often a stainless liner, before any stove is connected to it. An unlined or damaged flue is a fire hazard.\n\nThe hearth. A freestanding stove needs a hearth that meets the manufacturer's listing for the floor protection.",
      },
      {
        heading: "Safety and codes",
        body:
          "Any wood-burning appliance has to be installed to its listing, local code and, in Washington, be a state-certified model. Do not connect a stove to a chimney without having the flue inspected first. Our crew looks at the chimney and the clearances as part of the site check.",
      },
      {
        heading: "Gas or electric instead?",
        body:
          "If the real question is how to get a more convenient fire in an existing fireplace, gas and electric inserts exist too, and they are not solid-fuel devices, so a burn ban does not stop them. The cost-and-effort comparison guide goes through the differences between wood, gas, pellet and electric.",
      },
    ],
    faq: [
      {
        q: "Is an insert or a freestanding stove better?",
        a: "Neither is better in every house. An insert keeps your fireplace look and fits a small room. A freestanding stove generally radiates more heat but needs floor space and clearances. Your fireplace and floor plan decide.",
      },
      {
        q: "Can I put a wood insert in any fireplace?",
        a: "Not always. Masonry fireplaces are the most flexible. Factory-built fireplaces only accept appliances listed for them. The chimney also has to be inspected, and usually lined, before anything is connected.",
      },
      {
        q: "Will a stove use my existing chimney?",
        a: "Often, yes, once the chimney has been inspected and a liner fitted where needed. In other cases a new chimney or venting system is the right answer.",
      },
      {
        q: "Does an insert heat as well as a freestanding stove?",
        a: "In general a freestanding stove heats a room more, because it radiates from several sides. An insert is a large improvement over an open fireplace, but it is recessed in the wall.",
      },
      {
        q: "Do I need a liner?",
        a: "Usually yes for an insert, and often for a stove connected to an older chimney. The chimney inspection tells us.",
      },
    ],
    related: ["what-size-wood-stove", "wood-gas-pellet-electric-cost-comparison"],
    closing: {
      title: "Not sure what your fireplace allows?",
      body: "Bring your fireplace measurements and any questions to the showroom and we will go through what fits before you spend anything.",
      cta: "Visit the showroom",
    },
    todoConfirm: ["Whether the shop could offer photo-based pre-checks of an existing fireplace (not promised on the page until confirmed)"],
  },
  {
    slug: "wood-gas-pellet-electric-cost-comparison",
    title: "Wood, gas, pellet, electric: an honest cost-and-effort comparison",
    short: "Wood, gas, pellet, electric",
    description:
      "Wood, gas, pellet and electric heat compared on running cost and daily effort: how to work out cost per unit of heat from your own prices, and who each one suits.",
    published: "2026-12-16",
    modified: "2026-12-16",
    readMinutes: 7,
    answer:
      "Wood is usually the cheapest to burn if you have a good supply and do the work, gas is the easiest and steady, pellet sits in between and needs hauling and a power supply, and electric is the simplest to run but often the costliest per unit of heat. Compare them on cost per million BTU delivered using your own local prices.",
    glance: [
      "Compare cost per million BTU delivered, not price per unit of fuel",
      "Wood trades money for work; gas and electric trade work for money",
      "Gas and electric are not solid-fuel devices, so burn bans do not stop them",
    ],
    sections: [
      {
        heading: "Why we are not printing prices here",
        body:
          "Firewood, pellets, natural gas, propane and electricity prices all move, and they differ from one address to the next. Any dollar figure we printed would be out of date or wrong for you. Instead this guide gives you the method, so you can work out the comparison with today's prices in about ten minutes. It also leaves out installation cost on purpose, because that depends on your home and we will not guess at it.",
      },
      {
        heading: "The method: cost per million BTU delivered",
        body:
          "Every fuel has a standard heat content, and every appliance wastes some of it. The comparison is:\n\ncost per million BTU delivered = (price per unit of fuel ÷ million BTU per unit) ÷ appliance efficiency\n\nUse the heat content figures below, which are standard published values, and look up your own prices.",
        bullets: [
          "Dry firewood: roughly 20 to 24 million BTU per cord for common hardwoods; softwoods are lower",
          "Wood pellets: roughly 16 to 17 million BTU per ton",
          "Natural gas: 100,000 BTU per therm (check your bill for the unit it uses)",
          "Propane: roughly 91,500 BTU per gallon",
          "Electricity: 3,412 BTU per kilowatt-hour",
        ],
      },
      {
        heading: "Efficiency changes the answer",
        body:
          "Efficiency is the share of the fuel's heat that reaches your room. Electric resistance heat is essentially all of it delivered as heat in the room. Certified wood stoves and pellet stoves and gas appliances vary by model, and the maker's rating tells you what to plug in. A direct-vent gas fireplace is generally more efficient than a decorative open-front one. Use the efficiency listed for the model you are looking at, not a rule of thumb.",
      },
      {
        heading: "Wood: cheapest fuel, most work",
        body: "Wood can be the lowest-cost heat if you can get good firewood at a fair price or cut your own. The tradeoff is effort:",
        bullets: [
          "Buying, stacking and storing wood, and keeping it dry for at least a season",
          "Loading, tending and cleaning out ash",
          "An annual chimney inspection and sweeping",
          "Burn bans: a certified stove can burn under Stage 1; Stage 2 is stricter and has exceptions, so check your local rules",
          "Manual refueling, so no heat when you are away; a few models have thermostatic combustion controls, but you still load the wood",
        ],
      },
      {
        heading: "Pellet: tidier than wood, needs power",
        body:
          "A pellet stove burns compressed pellets fed from a hopper, and it can run on a thermostat. Pellets are bagged and stack tidily. The tradeoffs are buying and hauling bags, regular cleaning, moving parts that wear, and the fact that most pellet stoves need electricity to run, so an outage stops them unless you have a backup. Pellet stoves are certified solid-fuel appliances and follow the same burn-ban rules as wood stoves.",
      },
      {
        heading: "Gas: easiest, runs on a switch",
        body:
          "A gas fireplace, stove or insert runs from a switch, remote or thermostat. There is no wood to carry and no ash. You need a gas line (natural gas) or a propane tank, and the fuel price depends on which. Gas is not a solid fuel, so it keeps running through a burn ban. Venting still matters, and it is part of the plan.",
      },
      {
        heading: "Electric: simplest to run, check the cost per unit of heat",
        body:
          "Electric fireplaces and inserts plug in or are wired in and need no venting. They are the easiest to place. Resistance electric heat converts all the power to heat, but electricity is often the most expensive of these fuels per unit of heat once you do the math above. Many people buy an electric unit mainly for the look and as a supplement. Like gas, it is not a solid-fuel device and is not stopped by a burn ban.",
      },
      {
        heading: "Which one is right for you?",
        body: "A quick way to think about it:",
        bullets: [
          "You like the work and have a wood supply: wood",
          "You want a stove that feeds itself on a thermostat and are fine buying and hauling bags of pellets, regular cleaning, and needing power: pellet. If you want no fuel to haul at all, look at gas or electric",
          "You want push-button heat and a burn-ban-proof fire: gas",
          "You want a look and the easiest install, mostly as a supplement: electric",
          "You want both a main heat and a fallback on ban days: a certified wood stove plus a gas or electric unit",
        ],
      },
    ],
    faq: [
      {
        q: "Which is cheapest to heat with, wood, gas, pellet or electric?",
        a: "It depends on your local prices and how much of the work you do yourself. Wood is often the cheapest fuel per unit of heat, electric is often the most expensive, and gas and pellet sit between. Work out cost per million BTU delivered with your own prices to compare them honestly.",
      },
      {
        q: "How do I compare fuel costs fairly?",
        a: "Convert each fuel to cost per million BTU, then divide by the appliance's efficiency. The heat content of each fuel is a standard figure, and the maker lists the efficiency of each model.",
      },
      {
        q: "Does a burn ban stop gas and electric fireplaces?",
        a: "No. Burn bans apply to solid-fuel devices. Gas and electric appliances are not solid-fuel devices. In a Stage 1 ban certified wood and pellet stoves can still be used. Stage 2 is stricter, and whether you can burn depends on things like whether you have another adequate heat source, so check the current rules for your area before relying on a solid-fuel stove.",
      },
      {
        q: "Is a pellet stove less work than a wood stove?",
        a: "Usually somewhat. Pellets are cleaner to store and feed automatically, but you still haul bags, clean the stove regularly, and need power for it to run.",
      },
      {
        q: "Does this guide include installation costs?",
        a: "No. Installation depends on the home, the venting and the appliance, so we do not publish a number here. We can give you a real quote after a site check.",
      },
    ],
    related: ["what-size-wood-stove", "insert-or-freestanding-stove"],
    closing: {
      title: "Want to see them side by side?",
      body: "The showroom lets you compare real wood, gas and electric units, and we can run your numbers with you.",
      cta: "Visit the showroom",
    },
    todoConfirm: [
      "Whether the shop sells pellet stoves today; the pellet section is general advice and does not promise stock",
      "Local firewood, pellet, gas and electric price sources the owners would like linked",
    ],
  },
];

export const getHeatGuide = (slug: string) => HEAT_GUIDES.find((g) => g.slug === slug);
