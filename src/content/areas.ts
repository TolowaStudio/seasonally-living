import type { Hero } from "./types";
import { IMG } from "./pages";
import { FOUNDED } from "./settings";

// Service-area pages (/areas/[town]). Written to be useful to someone in that town: what is different about
// living or building there, which of our lines it points to, and what to ask. Not templated doorway pages;
// each town's copy, FAQs and emphasis are its own. Facts are limited to public geography and what the shop
// already says elsewhere on the site. Delivery and service radius is TODO-confirm with Cam (see PR).

export type AreaFaq = { q: string; a: string };
export type AreaSection = {
  heading: string;
  body: string[];
  /** Contextual link into a pillar page (hot tubs, fireplaces, pools). */
  link: { href: string; label: string };
};
/** The three pillar hubs every area page must link into (SL-118; checked by scripts/check-sl-118-areas.ts). */
export const PILLAR_HREFS = ["/hot-tubs", "/fireplaces", "/pools"] as const;
export type AreaContent = {
  _type?: "serviceAreaPage";
  slug: string;
  /** Short name used in links: "Leavenworth" */
  name: string;
  /** Names in page copy and titles: "Chelan & Manson" */
  label: string;
  /** Title for <title>, before the site template adds "| Seasonally Living, Wenatchee". */
  title: string;
  description: string;
  hero: Pick<Hero, "kicker" | "image" | "alt" | "position"> & { title: { before: string; emphasis: string }; lead: string };
  /** Relationship to the showroom, one honest sentence */
  distance: string;
  paragraphs: string[];
  /** What this town tends to ask us about, linked to the lines */
  lines: { href: string; title: string; body: string }[];
  faqs: AreaFaq[];
  /** SL-118: town-specific deep sections. Code-only (not in the Sanity query), so Studio edits never wipe them. */
  sections: AreaSection[];
  interest: string;
  /** Names that count as this area in settings.serviceArea */
  serves: string[];
};

export const AREAS: AreaContent[] = [
  {
    slug: "wenatchee",
    name: "Wenatchee",
    label: "Wenatchee",
    title: "Hot Tubs, Fireplaces & Pools in Wenatchee",
    description:
      `Seasonally Living, 1407 Maiden Ln next to Home Depot: Cal Spas hot tubs and swim spas, pools, Stûv fireplaces and venting in Wenatchee since ${FOUNDED}.`,
    hero: {
      kicker: "Serving Wenatchee",
      title: { before: "Your neighbors in ", emphasis: "Wenatchee." },
      lead: `The showroom is on Maiden Lane, next to Home Depot. Family-owned by Cam and Susan McNeill, and in this valley since ${FOUNDED}, first as Chim Chimney Fireplace & Masonry.`,
      image: IMG.localValley,
      alt: "The Wenatchee Valley seen from above on a clear day",
      position: "center 60%",
    },
    distance: "We're in Wenatchee, so there's nothing to drive for: the showroom is the shop, the service desk and the place to try a tub.",
    paragraphs: [
      "If you live in Wenatchee, you are about as close to us as anyone gets. That matters more than it sounds. A hot tub, a stove or a pool is a ten-year relationship, and the people who sold it to you should be a short drive away in year eight.",
      "Our winters are cold and dry, which is exactly why a hot tub earns its keep here and why a good wood stove is worth having. It also means burn bans get called when the air is bad, so many Wenatchee homeowners look at a gas or electric insert alongside a wood stove, to keep a fire on the days wood is off the table.",
      "Start in the showroom. We keep Cal Spas tubs filled and running, wood stoves and inserts on the floor, and a venting counter that has served builders and homeowners in the valley for decades. Bring your questions, your measurements or a photo of the spot you have in mind.",
    ],
    lines: [
      { href: "/hot-tubs", title: "Hot tubs", body: "Try a running Cal Spas tub before you decide, then let us deliver, set up and show you how it works." },
      { href: "/fireplaces", title: "Fireplaces & stoves", body: "Stûv, Kuma, Morsø and Napoleon, with the venting designed and installed by the same crew." },
      { href: "/pools", title: "Swimming pools", body: "Installed by our own crew. Plan over winter so the work can start when the ground thaws." },
      { href: "/spa-care", title: "Pool & spa care", body: "Chemicals, filters and answers for cloudy water, at the counter on Maiden Lane." },
    ],
    faqs: [
      { q: "Where is the Seasonally Living showroom in Wenatchee?", a: "1407 Maiden Ln, Wenatchee, WA 98801, next to Home Depot. We're open Tuesday to Saturday, 10am to 4pm, and appointments are welcome on Sunday and Monday." },
      { q: "Can I try a hot tub before I buy it?", a: "Yes. We keep Cal Spas models filled and running in the showroom, so you can sit in one. Booking a try-out ahead lets us have the right models ready." },
      { q: "I want a fireplace but I'm worried about burn bans. What are my options?", a: "A gas or electric insert gives you a fire on days when wood burning is restricted, and many people pair one with a wood stove. Current burn-ban status comes from the county and state, so check there before lighting wood on a restricted day." },
      { q: "Does wildfire smoke affect owning a hot tub in Wenatchee?", a: "It can make a smoky week less pleasant, but it does not rule a tub out. A tight cover and a filter kept clean help, and we'll go through the water-care routine with you when you buy." },
    ],
    sections: [
      {
        heading: "Smoke, inversions and burn bans on the valley floor",
        body: [
          "Wenatchee sits in a basin, and in winter cold air can settle over it for days. That is when burn bans tend to come, and it is why we ask every Wenatchee stove buyer the same question: what do you do on the days wood is off the table? A gas or electric insert in the main room, with a wood stove as the second heat source, is a common answer here.",
          "Summer wildfire smoke is the other local fact. It is a good reason to pick a hot tub with a tight-fitting cover and a filter you can keep ahead of, and to ask us how we would set up the water care for a smoky week.",
        ],
        link: { href: "/fireplaces", label: "See fireplaces, stoves and inserts" },
      },
      {
        heading: "City lots, patios and decks",
        body: [
          "Many Wenatchee homes sit on city-sized lots with a patio or a small deck rather than an acre. A hot tub is the natural fit: it needs a level pad or a reinforced deck, a power run and a place to step in and out, and not much else. Bring a photo and a tape measurement of the spot, and we will tell you if a tub fits, what the electrician will need, and how it gets in. If you have the room, an in-ground pool is a bigger project that we plan over the winter.",
        ],
        link: { href: "/hot-tubs", label: "See hot tubs" },
      },
      {
        heading: "Service you can walk in for",
        body: [
          "Because the showroom is in town, a chemical test, a filter swap or a question about a venting part is a quick trip rather than a phone tree. For pools, that same counter is where you pick up opening and closing supplies as the seasons turn.",
        ],
        link: { href: "/pools", label: "See swimming pools" },
      },
    ],
    interest: "hearth",
    serves: ["Wenatchee"],
  },
  {
    slug: "east-wenatchee",
    name: "East Wenatchee",
    label: "East Wenatchee",
    title: "Hot Tubs, Fireplaces & Pools for East Wenatchee",
    description:
      "Hot tubs, swim spas, pools and Stûv fireplaces for East Wenatchee homes, from Seasonally Living a few minutes across the river.",
    hero: {
      kicker: "Serving East Wenatchee",
      title: { before: "Just across the river, ", emphasis: "East Wenatchee." },
      lead: "Our showroom is a few minutes from the Douglas County side of the Columbia. We deliver, install and service for East Wenatchee homes.",
      image: IMG.localRiver,
      alt: "The Columbia River below mountains near Wenatchee",
    },
    distance: "East Wenatchee is a short drive from the showroom on the other side of the Columbia River.",
    paragraphs: [
      "East Wenatchee sits in Douglas County, across the river from our Chelan County showroom. For most things that makes no difference, but for permits it can: the office that handles a gas line, a chimney or a pool in East Wenatchee isn't the same one that handles Wenatchee. We'll tell you which one to ask before you buy, so the permit doesn't surprise you after.",
      "Many East Wenatchee homes are newer builds with open yards, which suits a swim spa or a pool, and a clean modern stove or a linear gas fireplace in a great room. Newer homes often have no chimney at all, which is where our venting design work comes in: we plan the pipe route before the appliance is chosen.",
      "Bring a photo or a measurement of the spot you're picturing, whether that's a corner of the deck, a living-room wall or a back yard. We'll tell you what fits and what it would take.",
    ],
    lines: [
      { href: "/fireplaces/gas", title: "Gas fireplaces", body: "Built-in and insert gas fireplaces with venting planned from the start." },
      { href: "/fireplaces/electric", title: "Electric fireplaces", body: "A good fit when there is no chimney run, or venting would be costly." },
      { href: "/swim-spas", title: "Swim spas", body: "Swim all year in a footprint a fraction of a pool's." },
      { href: "/pools", title: "Swimming pools", body: "In-ground pools installed by our own crew." },
      { href: "/service", title: "Venting & service", body: "Design, installation and inspections for stoves, inserts and fireplaces." },
    ],
    faqs: [
      { q: "Do you deliver hot tubs and swim spas to East Wenatchee?", a: "Yes, East Wenatchee is part of our regular service area. Delivery and setup are scheduled when you buy; call us at {{phone}} for timing." },
      { q: "Who issues permits in East Wenatchee for a stove, pool or gas line?", a: "East Wenatchee is in Douglas County, so the office can differ from Wenatchee's. We'll point you to the right one for your address before work starts." },
      { q: "My East Wenatchee house has no chimney. Can I still have a fireplace?", a: "Usually, yes. Gas and electric fireplaces and many stoves can be vented through a wall or roof. We design the venting around your room and your appliance." },
      { q: "Does the wind on the East Wenatchee plateau matter for a hot tub or stove?", a: "It can. Wind pulls heat from an uncovered tub and can affect how a vent draws, so we choose the placement and the vent termination around your lot before we choose the appliance." },
    ],
    sections: [
      {
        heading: "Open plateau, open wind",
        body: [
          "East Wenatchee homes climb onto the Douglas County plateau, where the land is open and the wind has room to run. Wind matters to the things we sell: it pulls heat off an uncovered hot tub, it can make a poorly sited stove or gas vent draw badly, and it drives dust and debris into a pool.",
          "On a windy lot we choose the placement first: where a tub sits against the house, where the vent terminates and whether a windbreak or a covered area is worth the cost. It is a conversation about your lot, not a catalog number.",
        ],
        link: { href: "/hot-tubs", label: "See hot tubs" },
      },
      {
        heading: "Newer builds with no chimney",
        body: [
          "A great room with a tall wall and no chimney is the classic East Wenatchee project. We plan the vent route through the wall or roof before the appliance is picked, then match a linear gas fireplace, a gas insert or a stove to it. The venting is the part that decides the cost, so we start there.",
        ],
        link: { href: "/fireplaces", label: "See fireplaces and stoves" },
      },
      {
        heading: "Yards that suit a pool",
        body: [
          "Larger, more open yards are the reason East Wenatchee is where we see the most pool questions. We install in-ground pools with our own crew; the first step is a site visit to see the slope, access for equipment and the utilities, ahead of a spring start. You can also compare a pool with a swim spa if the yard is smaller than you thought.",
        ],
        link: { href: "/pools", label: "See swimming pools" },
      },
      {
        heading: "Which county is this?",
        body: [
          "The permit office for East Wenatchee is a Douglas County and city matter, not a Chelan County one, and gas lines, chimneys and pools all go through it. Ask us before you buy and we will point you to the right desk for your address.",
        ],
        link: { href: "/service", label: "See venting and service" },
      },
    ],
    interest: "hearth",
    serves: ["East Wenatchee"],
  },
  {
    slug: "leavenworth",
    name: "Leavenworth",
    label: "Leavenworth",
    title: "Hot Tubs & Stoves for Leavenworth Homes and Cabins",
    description:
      "Hot tubs, swim spas and wood stoves for Leavenworth homes, cabins and second homes, from the Seasonally Living showroom in Wenatchee.",
    hero: {
      kicker: "Serving Leavenworth",
      title: { before: "For cabins, second homes and ", emphasis: "snowy Leavenworth winters." },
      lead: `About 22 miles up the valley from our showroom. Hot tubs for the deck, stoves for the cabin, and a crew that has been installing and venting stoves in this valley since ${FOUNDED}.`,
      image: IMG.localSnowPeaks,
      alt: "Snow-covered peaks above a mountain valley near Leavenworth",
    },
    distance: "Leavenworth is about 22 miles up the valley from the Wenatchee showroom.",
    paragraphs: [
      "Leavenworth is a different winter than Wenatchee. There is more snow, the nights are colder, and many of the homes are cabins and second homes that aren't lived in all week. That changes what we recommend.",
      "A hot tub on a Leavenworth deck is a winter tub: you want it easy to get to in the snow and to keep warm. If the house sits empty between trips, tell us how often you're there. A tub that's used on weekends needs a plan for keeping the water clean and the equipment protected from freezing between visits, and we'll walk you through it. We also plan around the delivery: the route, the access and where the tub will be placed on a sloped or snowy lot.",
      `For heat, a wood stove is the classic cabin fire, and it's our heritage: we started in ${FOUNDED} as a chimney and fireplace business. We design the venting so the stove draws properly and meets code in a house that might sit through a hard winter. A gas or electric insert is worth a look if you want instant heat the moment you arrive, or if wood is off limits when a burn ban is called.`,
    ],
    lines: [
      { href: "/hot-tubs", title: "Hot tubs", body: "Winter soaking for the deck, with delivery and setup planned for snow and slope." },
      { href: "/fireplaces", title: "Wood stoves & inserts", body: "The cabin fire, vented properly. Stûv, Kuma, Morsø and Napoleon." },
      { href: "/fireplaces/gas", title: "Gas inserts", body: "Instant heat when you walk in, and a fire on burn-ban days." },
      { href: "/fireplaces/electric", title: "Electric fireplaces", body: "Zone heat and flame with no venting when burn bans hit." },
      { href: "/pre-owned", title: "Pre-owned spas", body: "Inspected trade-ins, a good way into a tub for a second home." },
    ],
    faqs: [
      { q: "Do you deliver hot tubs to Leavenworth?", a: "Yes, Leavenworth is part of our service area. Because access and snow vary a lot by lot, we look at the route and the placement with you when you buy." },
      { q: "Can a hot tub work at a second home I'm not at all week?", a: "Often, yes. It takes a plan for water care and freeze protection between visits. Tell us how often you're there and we'll go through what works." },
      { q: "What stove is right for a Leavenworth cabin?", a: "That depends on the size of the space and the existing chimney or wall. We start with the room and the venting, then match the appliance, whether that's a Stûv, Kuma, Morsø or a gas or electric option." },
      { q: "How do I keep a Leavenworth hot tub from freezing when I'm away?", a: "For short gaps, keep it running at a low setting with a phone alert if the power or heater fails. For a long absence, draining the water is not enough on its own: water left in the pumps, jets and plumbing can still freeze and crack them, so a full winterization follows your spa manufacturer's own instructions for clearing the lines and residual water. Tell us how often you visit and we'll go through the right plan for your model." },
    ],
    sections: [
      {
        heading: "Winterizing a hot tub at a vacation home",
        body: [
          "The risk at a second home is not the cold on its own, it is a tub that sits for days with nobody looking at it. If the power drops or a heater fails while you are away, water can freeze in the plumbing and crack it. We talk through the options with you: keeping the tub running at a low temperature between visits with a monitor that alerts your phone, or a full winterization for the long stretches you are gone. Draining the tub is only the first step of that: water left in the pumps, jets and plumbing can freeze and crack them, so a proper winterization follows your manufacturer's written instructions for blowing out or otherwise clearing the lines and residual water, and for how to bring it back up in spring.",
          "Water care on a weekend schedule is a plan, not a guess. We will set you up with a simple routine for the day you arrive, and for how to shock and check the water before you get in.",
        ],
        link: { href: "/hot-tubs", label: "See hot tubs" },
      },
      {
        heading: "Snow on the deck and snow on the route",
        body: [
          "Snow adds weight to a deck and makes a delivery harder. A filled hot tub is heavy, and on a deck we want to be sure the structure carries it, with snow around it. Steep driveways, narrow lanes and tight corners affect whether a tub comes in by a truck, a forklift or a crane, and we would rather work that out with you in November than on the day.",
          "A cover lifter and a cleared path from the door to the tub are small things that make winter use something you actually do.",
        ],
        link: { href: "/hot-tubs", label: "Hot tub delivery and setup" },
      },
      {
        heading: "Cabin heat that is ready when you arrive",
        body: [
          "A wood stove is the classic cabin fire, but a cold house with a cold flue is slow to draw. If you arrive on a Friday night to a 30-degree room, a gas insert or a thermostat-controlled stove changes the evening. We design the venting for the house, including how it behaves when the home has been empty and the chimney is cold.",
          "Because many Leavenworth homes sit unheated, we also check the clearances and the chimney cap for animals and ice before the first fire of the season.",
        ],
        link: { href: "/fireplaces", label: "See fireplaces, stoves and inserts" },
      },
      {
        heading: "A pool is a stretch here, a swim spa is not",
        body: [
          "In-ground pools are possible but shaded, sloped and short-season lots make them a harder sell. Many Leavenworth owners who ask about a pool end up with a hot tub or a swim spa instead. If you do want an in-ground pool, we will tell you straight what your lot allows.",
        ],
        link: { href: "/pools", label: "See swimming pools" },
      },
    ],
    interest: "hot-tub",
    serves: ["Leavenworth"],
  },
  {
    slug: "chelan",
    name: "Chelan",
    label: "Chelan & Manson",
    title: "Hot Tubs, Swim Spas & Stoves in Chelan and Manson",
    description:
      "Hot tubs, swim spas, pools and Stûv wood stoves for Chelan and Manson lake homes, from Seasonally Living in Wenatchee.",
    hero: {
      kicker: "Serving Chelan & Manson",
      title: { before: "Lake-country homes, ", emphasis: "all four seasons." },
      lead: "From our showroom in Wenatchee up to Lake Chelan: hot tubs and swim spas for the deck, stoves for the cold months, pools built by our crew.",
      image: IMG.localLupine,
      alt: "Lupine wildflowers in front of mountains in North Central Washington",
    },
    distance: "Chelan is about 37 miles from the Wenatchee showroom, with Manson a little farther up the lake.",
    paragraphs: [
      "Around Lake Chelan and Manson, a lot of homes are lived in for part of the year. Summers are busy, and the same house can be quiet in January. We think about hot tubs, swim spas and stoves differently for a home like that.",
      "A swim spa is a natural fit for a lake-country property: swim against the current on a day the lake is too rough or too cold, then soak. It takes much less room than a pool, which helps on a lot that was shaped around a view. If you do want a pool, our own crew installs them, and winter is the time to plan one for spring.",
      "For the cold months, a wood stove or a gas insert can make a second home feel like a home the minute you walk in. We design the venting for the house you have and the way you use it, and we're glad to talk through burn bans before you choose a fuel.",
    ],
    lines: [
      { href: "/swim-spas", title: "Swim spas", body: "Year-round swimming and soaking without a pool's footprint." },
      { href: "/hot-tubs", title: "Hot tubs", body: "Cal Spas tubs for the deck, with delivery and setup." },
      { href: "/pools", title: "Swimming pools", body: "Installed by our own crew. Plan over winter for spring." },
      { href: "/fireplaces", title: "Wood stoves & inserts", body: "Heat for the cold months, vented to code." },
    ],
    faqs: [
      { q: "Do you serve Chelan and Manson?", a: "Yes. Chelan and Manson are in our service area. Call {{phone}} and we'll go through delivery and scheduling for your address." },
      { q: "I only use my lake house part of the year. What should I buy?", a: "We'd start with how often you're there and what you want from it. A swim spa or hot tub can work with the right water-care and winter plan, and a stove or insert can make arrival easy." },
      { q: "Can your crew build a pool near Chelan?", a: "We install swimming pools with our own crew in North Central Washington. A site visit is the way to know what your lot allows; start with a consult over the winter." },
      { q: "Can a hot tub or swim spa go on a hillside lot in Chelan or Manson?", a: "Often, yes, with the right pad: a retaining wall, a reinforced deck or piers. Delivery on a steep lot may mean a crane. We'd like to see the site before we quote it." },
    ],
    sections: [
      {
        heading: "Hillside and view-lot installs",
        body: [
          "Lake Chelan and Manson homes are often built into a slope to catch the view, and that is the first thing we look at. A hot tub or swim spa needs a level, load-bearing pad, which on a hillside can mean a retaining wall, a cut into the slope, a reinforced deck or a pad poured on piers. The cost is in the pad, not the tub, so we want to see the site before we give you a number.",
          "Access is the other question. A steep drive or a stairway down to the lot can mean a crane lift in place of a roll-in delivery. We look at the route, the overhead lines and the slope with you in advance.",
        ],
        link: { href: "/hot-tubs", label: "See hot tubs" },
      },
      {
        heading: "Pools near the water",
        body: [
          "A lot near the shoreline brings its own rules, such as setbacks and shoreline permits, and a slope brings its own engineering. Before design work starts we help you find the right office for your parcel, in the City of Chelan or in Chelan County. A site visit over the winter lets a spring pool project get on the calendar.",
          "If the lot makes an in-ground pool hard, a swim spa gives you swimming and soaking in a much smaller footprint.",
        ],
        link: { href: "/pools", label: "See swimming pools" },
      },
      {
        heading: "A lake house that sits in January",
        body: [
          "Many Chelan homes are quiet from fall to spring. We recommend the same precautions as a vacation home elsewhere: a water-care and freeze plan for a tub or swim spa, and a way to know if the power fails while you are away.",
          "For heat, a stove or insert that makes the house warm on arrival is worth more here than raw output. We design the venting around a house that might be at 35 degrees when you get there.",
        ],
        link: { href: "/fireplaces", label: "See fireplaces, stoves and inserts" },
      },
    ],
    interest: "swim-spa",
    serves: ["Chelan", "Manson"],
  },
  {
    slug: "cashmere",
    name: "Cashmere",
    label: "Cashmere",
    title: "Fireplace Inserts, Venting & Hot Tubs in Cashmere",
    description:
      "Fireplace inserts, wood stoves, venting inspections and Cal Spas hot tubs for Cashmere homes, from Seasonally Living in Wenatchee.",
    hero: {
      kicker: "Serving Cashmere",
      title: { before: "Old houses, orchard country, ", emphasis: "good fires." },
      lead: "Cashmere is about 10 miles up the valley from our showroom. If your home has an older fireplace, or you want a hot tub among the trees, we'd be glad to help.",
      image: IMG.localBalsamroot,
      alt: "Balsamroot wildflowers on a hillside in North Central Washington",
    },
    distance: "Cashmere is about 10 miles up the valley from the Wenatchee showroom.",
    paragraphs: [
      "Cashmere has a lot of older houses, and older houses often have older fireplaces. A masonry fireplace that looked fine for years can be drafty, smoky or just not worth the wood. An insert is often the answer: it turns the old opening into an efficient fire, using the chimney you already have.",
      `That's where our history helps. We started in ${FOUNDED} as Chim Chimney Fireplace & Masonry, and venting is still the heart of the business. Before we recommend an insert, we look at the venting that's already in your house. A venting inspection is also a good idea before you buy or sell, or before the first fire of the season.`,
      "Out in the orchards and on the larger lots around town, a hot tub on the patio is hard to beat in winter. Try one in the showroom and bring us a photo of your patio. We'll talk about where it fits and what the delivery will look like.",
    ],
    lines: [
      { href: "/service", title: "Venting & inspections", body: "A clear look at the venting you have before you add an insert or light the first fire." },
      { href: "/fireplaces", title: "Inserts & wood stoves", body: "Turn an old masonry fireplace into an efficient fire." },
      { href: "/hot-tubs", title: "Hot tubs", body: "A winter soak on the patio, delivered and set up." },
      { href: "/hearth-supplies", title: "Hearth & venting supplies", body: "Pipe, parts, mantels and the maintenance essentials." },
    ],
    faqs: [
      { q: "Can I put an insert in my old Cashmere fireplace?", a: "Often you can. We start by looking at the fireplace and the venting that's already there, then recommend an insert that fits the opening and the flue." },
      { q: "Do you do venting inspections in Cashmere?", a: "Yes. A venting inspection gives you a clear look at the system before you buy, sell, add an insert or light the first fire. Call {{phone}} to set one up." },
      { q: "How far is the showroom from Cashmere?", a: "About 10 miles down the valley, in Wenatchee at 1407 Maiden Ln next to Home Depot." },
      { q: "I'm on well water near Cashmere. Is that a problem for a hot tub?", a: "Not by itself, but well water can be hard or carry iron, which affects scale and water clarity. Bring a sample to the showroom or test the well, and we'll set up a fill and water-care plan around the results." },
    ],
    sections: [
      {
        heading: "If you are on well water",
        body: [
          "Many homes around Cashmere and out through the orchards are on private wells or small systems rather than city water. Well water can carry dissolved minerals such as calcium and magnesium (hardness), and sometimes iron, and they matter to a hot tub or a pool. Hard water leaves scale on the heater and the surfaces, and iron can stain and cloud the water when chlorine hits it.",
          "We will not guess at your water. Bring a sample to the counter and we will test it, and a lab test of the well tells you more. The results decide the plan: a pre-filter on the fill hose, a different start-up routine or a sequestrant to hold minerals in solution. Test your fill water before you buy so the first fill goes right.",
        ],
        link: { href: "/hot-tubs", label: "See hot tubs" },
      },
      {
        heading: "Old masonry fireplaces",
        body: [
          "Cashmere has a lot of older houses, and older chimneys. Before an insert goes in, the flue has to be checked for cracks, the liner and the damper. An older flue can be too big for a modern insert, which leads to poor draft and creosote. A liner sized for the insert fixes that, and the inspection tells us what yours needs.",
        ],
        link: { href: "/fireplaces", label: "See fireplaces, stoves and inserts" },
      },
      {
        heading: "Orchard lots and plans for a pool",
        body: [
          "Larger lots and orchard land make a pool possible, and well water makes the fill and the water chemistry part of the plan from the start. A pool is a big volume of water, so a fill from a well means thinking about flow, hardness and iron before the excavator comes.",
        ],
        link: { href: "/pools", label: "See swimming pools" },
      },
      {
        heading: "Before the first fire of the season",
        body: [
          "In an older Cashmere house, the chimney may not have been looked at in years. Before the first fire each fall, have the flue swept and the cap, crown and mortar checked, and ask for a written look at what is up there if you are buying or selling. Fall is also when appointments fill, so booking in late summer gets you a date before the cold weather arrives.",
          "If the inspection shows the old fireplace is not worth saving, the options are usually a lined insert in the same opening or a freestanding stove on a hearth pad. We will show you both against your room.",
        ],
        link: { href: "/fireplaces", label: "See inserts and stoves" },
      },
    ],
    interest: "venting",
    serves: ["Cashmere"],
  },
];

/** Code fallback lookup (pages use getArea from @/lib/sanity). */
export const getAreaDefault = (slug: string) => AREAS.find((a) => a.slug === slug);
