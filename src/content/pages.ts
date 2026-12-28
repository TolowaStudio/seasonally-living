import type { AboutContent, FireplacesContent, HomeContent, LineContent, ServiceContent, SimpleContent, PageContent } from "./types";
import { VENTING } from "./venting-page.ts";
import { FOUNDED } from "./settings.ts";

// Default copy for every page. It seeds Sanity (scripts/seed-sanity.ts) and is the fallback
// if Sanity is unreachable. Edit live copy in the Studio, not here.
const B = "seasonally-living/brand/";
export const IMG = {
  // Cal Spas (official dealer; manufacturer imagery approved)
  csUnderglow: B + "calspas/hot-tub-underglow-night",
  csMountain: B + "calspas/hot-tub-mountain-patio",
  csEscape: B + "calspas/escape-patio",
  csPlatinum: B + "calspas/platinum-patio",
  csPlatinumCourtyard: B + "calspas/platinum-courtyard",
  csSwimPro: B + "calspas/swim-pro-garden",
  csSwimProX: B + "calspas/swim-pro-x-garden",
  csSwimX: B + "calspas/swim-x-2026",
  csSwimCommander: B + "calspas/swim-commander-f1655",
  csSaunaSolaraOutdoorHero: B + "calspas/sauna-solara-outdoor-hero",
  csSaunaSolaraOutdoor: B + "calspas/sauna-solara-outdoor",
  csSaunaSolara3: B + "calspas/sauna-solara-3",
  csSaunaCalAura: B + "calspas/sauna-cal-aura",
  /** Showroom building exterior (upload pending); page fallback is csMountain until this asset is live. */
  showroomExterior: B + "showroom/exterior",
  // Licensed stock
  flames: B + "stock/flames",
  stoveMinimal: B + "stock/stove-minimal",
  stoveLiving: B + "stock/stove-living",
  gasLinear: B + "stock/gas-linear",
  electricMantel: B + "stock/electric-mantel",
  mantelBrick: B + "stock/mantel-brick",
  masonryFire: B + "stock/masonry-fire",
  chimneySmoke: B + "stock/chimney-smoke",
  chimneyBrick: B + "stock/chimney-brick",
  hotTubSnowPeople: B + "stock/hot-tub-snow-people",
  hotTubSnow: B + "stock/hot-tub-snow",
  water: B + "stock/water",
  poolBlueHour: B + "stock/pool-blue-hour",
  poolNight: B + "stock/pool-night",
  // Family photo (Susan McNeill, used with permission)
  mcneillFamily: B + "people/mcneill-family",
  // North Central Washington, photographed by Susan McNeill (used with permission)
  localLupine: B + "local/lupine-mountains",
  localBalsamroot: B + "local/balsamroot-hillside",
  localGreenValley: B + "local/green-valley",
  localRiver: B + "local/river-mountains",
  localFallReflection: B + "local/fall-reflection",
  localSnowPeaks: B + "local/snowy-peaks-valley",
  localValley: B + "local/valley-overview",
} as const;

/** Flip to true when IMG.showroomExterior is uploaded to Cloudinary (SL-64). */
export const SHOWROOM_EXTERIOR_LIVE = false;

export const HOME: HomeContent = {
  _type: "homePageV2",
  pageId: "/",
  seo: {
    title: "Seasonally Living | Cal Spas Hot Tubs, Swim Spas & Stûv Fireplaces in Wenatchee",
    description:
      "Wenatchee's home resort showroom: Cal Spas hot tubs and swim spas, pre-owned spas, pools built by our crew, Stûv stoves and venting.",
  },
  hero: {
    kicker: "Hero",
    credential: "Official Cal Spas dealer · Wenatchee showroom, next to Home Depot",
    title: { before: "Your home resort, ", emphasis: "all four", after: " seasons." },
    lead: "Soak, swim and fire. Cal Spas hot tubs and swim spas, swimming pools installed by our own crew, and Stûv stoves with the venting done right, all from one North Central Washington showroom.",
    image: IMG.csMountain,
    alt: "A Cal Spas hot tub on a stone patio with mountains behind",
    position: "center 40%",
    caption: "Cal Spas · Freestanding on patio",
    cta: "Visit the showroom",
    secondaryCta: "See Cal Spas hot tubs",
    secondaryHref: "/hot-tubs",
    // TS-4999: the proof line ships by default. Set "line" to "lifestyle" in the Studio to use title + lead above.
    line: "proof",
    proofTitle: { before: "Forty years installing and servicing ", emphasis: "what we sell", after: " in this valley." },
    proofLead: `Stoves, inserts and the venting behind them, and Cal Spas hot tubs. Chosen with you in our Wenatchee showroom, installed by our own crew. Family-owned since ${FOUNDED}.`,
  },
  hearth: {
    kicker: "Fire · Hearth & venting",
    title: "Stoves and inserts, with the venting done right.",
    body: "Wood stoves and inserts from Kuma, Morsø and Stûv, and gas and electric from Napoleon. A stove only burns as well as its venting, so we size it, install it and inspect it ourselves.",
    cta: "See fireplaces & stoves",
    ctaHref: "/fireplaces",
    secondaryCta: "Venting service",
    secondaryHref: "/service",
  },
  hotTubs: {
    kicker: "Water · Cal Spas hot tubs & therapy spas",
    title: "Sit in one before you buy it.",
    body: "We're an official Cal Spas dealer, with hot tubs and therapy spas on the showroom floor. Our crew delivers, places and starts up every tub we sell; we do not run new electrical wiring, and spa electrical hook-up or disconnect is an add-on only when the right circuit is already in place.",
    bullets: ["Try one in the showroom", "Delivered and placed by our crew", "Water care and supplies at the counter"],
    image: IMG.csMountain,
    alt: "A Cal Spas hot tub on a stone patio with mountains behind",
    cta: "See Cal Spas hot tubs",
    preOwnedTitle: "Pre-owned spas, inspected in our shop.",
    preOwnedBody: "Trade-ins inspected and repaired in our own shop. Browse what's on the floor, or sell us the tub you're done with.",
    preOwnedCta: "See pre-owned spas",
  },
  more: {
    kicker: "More from the shop",
    title: "Pools, swim spas and what keeps them running.",
    items: [
      { href: "/pools", kicker: "Swim", title: "Swimming pools", body: "Installed by our own crew, with the surround that finishes it. Plan in winter, swim in summer.", image: IMG.poolBlueHour },
      { href: "/swim-spas", kicker: "Swim", title: "Swim spas", body: "Cal Spas Swim Pro and Swim Pro X: swim, train and soak all year in the backyard.", image: IMG.csSwimX },
      { href: "/spa-care", kicker: "Care", title: "Pool & spa chemicals", body: "Water care, filters and supplies at the showroom counter. Call ahead and we'll have it ready.", image: IMG.water },
      { href: "/hearth-supplies", kicker: "Fire", title: "Hearth & venting supplies", body: "Venting parts, mantels, screens and stove care on the shelf.", image: IMG.mantelBrick },
      { href: "/builders", kicker: "Trade", title: "Builders & remodelers", body: "Fire and water for the houses you build, supplied and installed by one local crew.", image: IMG.gasLinear },
    ],
  },
  stuv: {
    kicker: "This winter's fire",
    title: "Stûv: the fire, designed.",
    body: "Stûv builds wood stoves, inserts and fireplaces in Belgium and adapts them for North America. Clean lines, a fire you can actually watch, and serious heat. We help you pick the model, then design and install the venting so it burns the way it should.",
    models: [
      { name: "s[16]", body: "Compact stoves, cube to tall" },
      { name: "s[30C]", body: "The rotating three-door classic" },
      { name: "s[21]", body: "Single and double-sided fireplaces" },
    ],
    image: IMG.stoveMinimal,
    alt: "A modern wood stove burning in a bright living room",
    cta: "Explore Stûv",
    secondaryCta: "How we vent it",
  },
  venting: {
    kicker: "Venting",
    title: "A stove is only as good as its venting.",
    body: `The region's Venting Counter: come up and design with us. We started as Chim Chimney in ${FOUNDED}, and venting is still the heart of the trade—Comfort, Safety, and Leisure, with safety first. We stock DuraVent, Selkirk, AmeriVent and Excel (HeatFab by special order), design and install venting for every stove and insert we sell, and inspect what you already have.`,
    cta: "Ask about venting",
    cards: [
      { icon: "shield", title: "Sized and installed to code", body: "Venting and clearances matched to the appliance." },
      { icon: "clock", title: "Before the first cold night", body: "Fall venting inspections so your stove is ready for burn season." },
    ],
  },
  lines: {
    kicker: "The home resort",
    title: "Soak, swim and fire.",
    lead: "Ten ways to live for the season. Everything we sell, we deliver, install and service ourselves.",
    items: [
      { href: "/hot-tubs", kicker: "Soak", title: "Cal Spas hot tubs & therapy spas", body: "Try one in the showroom. Delivery, setup and orientation with every tub.", image: IMG.csEscape },
      { href: "/swim-spas", kicker: "Swim", title: "Swim spas", body: "Cal Spas Swim Pro and Swim Pro X. Dry consults now, wet tests in spring.", image: IMG.csSwimX },
      { href: "/pre-owned", kicker: "Soak", title: "Pre-owned spas", body: "Inspected, repaired trade-ins. Browse what's on the floor and ask about any spa.", image: IMG.csPlatinumCourtyard },
      { href: "/pools", kicker: "Swim", title: "Swimming pools", body: "Installed by our own crew, with the surround that finishes it. Spring 2027 installs are planned this winter.", image: IMG.poolBlueHour },
      { href: "/spa-care", kicker: "Care", title: "Pool & spa chemicals", body: "Water care, filters and supplies at the showroom counter. Call ahead and we'll have it ready.", image: IMG.water },
      { href: "/saunas", kicker: "Wellness", title: "Saunas & red light", body: "Cal Spas Solara outdoor and Solara-3 indoor infrared saunas, plus Cal Aura red-light DuoTherapy.", image: IMG.csSaunaSolaraOutdoorHero },
      { href: "/fireplaces", kicker: "Fire", title: "Wood stoves & fireplaces", body: "Stûv, Kuma and Morsø stoves and inserts, installed and vented by our crew.", image: IMG.stoveLiving },
      { href: "/fireplaces/gas", kicker: "Fire", title: "Gas fireplaces & inserts", body: "Turn an old fireplace into clean, instant heat. No ash, and warm on burn-ban days.", image: IMG.gasLinear },
      { href: "/fireplaces/electric", kicker: "Fire", title: "Electric fireplaces", body: "Inserts and built-in units with a realistic flame. No venting, no ash, warm on burn-ban days.", image: IMG.electricMantel },
      { href: "/service", kicker: "Fire", title: "Venting", body: `Venting design and install, and venting inspections, since ${FOUNDED}.`, image: IMG.flames },
      { href: "/hearth-supplies", kicker: "Fire", title: "Hearth & venting supplies", body: "Venting parts, mantels, screens and stove care on the shelf.", image: IMG.mantelBrick },
    ],
  },
  seasons: {
    kicker: "Live for the season",
    title: "Something worth doing every month of the year.",
    credit: "Photos of the valley by Susan McNeill.",
    items: [
      { name: "Winter", lead: "The winter soak, stoves and inserts", note: "Hot tubs under snow, burn-ban-ready heat, venting checks.", image: IMG.localSnowPeaks, alt: "Snow-capped peaks above green hills and the valley" },
      { name: "Spring", lead: "Swim spas, pool openings and pool installs", note: "Wet tests open. Pool installs break ground.", image: IMG.localLupine, alt: "Purple lupine and yellow balsamroot in bloom below a mountain" },
      { name: "Summer", lead: "Pool season and pre-owned value", note: "Chemicals at the counter, deliveries and pre-owned trade-ins.", image: IMG.localRiver, alt: "A clear mountain river running between evergreen trees" },
      { name: "Fall", lead: "Burn prep and venting", note: "Venting inspections and stove installs before the first cold night.", image: IMG.localFallReflection, alt: "Golden fall trees reflected in still water" },
    ],
  },
  showroom: {
    kicker: "Visit the showroom",
    title: "Try the water. Feel the heat.",
    body: "Tubs filled, stoves burning, no pressure. Bring a photo of the backyard or the room and we'll give you a straight answer on what fits.",
    image: IMG.csMountain,
    alt: "A Cal Spas hot tub on a stone patio with mountains behind",
    cta: "Visit the showroom",
  },
};

const line = (c: Omit<LineContent, "_type">): LineContent => ({ _type: "linePage", ...c });

export const LINES: LineContent[] = [
  line({
    pageId: "/hot-tubs",
    seo: { title: "Cal Spas Hot Tubs", description: "Try a Cal Spas hot tub in our Wenatchee showroom. Official Cal Spas dealer: delivery, setup, orientation and service from Seasonally Living." },
    interest: "hot-tub",
    hero: { kicker: "Hot tubs & therapy spas · Official Cal Spas dealer", title: { before: "The winter soak, ", emphasis: "every night." }, lead: "January in the valley is made for this. Sit in a running Cal Spas hot tub or therapy spa at the showroom before you decide, then let us deliver, set up and show you how to care for it.", image: IMG.csPlatinum, alt: "A Cal Spas Platinum hot tub on a garden patio", cta: "Come try a hot tub" },
    points: { kicker: "Why buy here", title: "The tub is half of it. The rest is us.", lead: "A hot tub is a ten-year decision. Buy it from people who'll still pick up the phone in year eight.", items: [
      { title: "Try before you buy", body: "Models filled and running in the showroom. Bring a swimsuit if you like." },
      { title: "Delivered and set up", body: "Our crew handles pads and access planning, delivery, placement and start-up. Spa electrical hook-up or disconnect is an add-on only when the right circuit is already in place—we do not run new electrical wiring." },
      { title: "Orientation for every buyer", body: "We walk you through water care, filters and settings so it stays easy." },
    ] },
    models: { kicker: "Cal Spas", title: "A tub for every backyard.", lead: "Cal Spas builds hot tubs and swim spas around one idea: turn your backyard into a home resort. We'll help you match seats, jets and size to how you'll actually use it.", items: [
      { tag: "Couples", name: "Compact tubs", body: "Two to four seats, easy to place on a deck or patio, quick to heat." },
      { tag: "Family", name: "Full-size tubs", body: "Five to seven seats with a lounger, for the whole family on a cold night." },
      { tag: "Therapy", name: "Hydrotherapy tubs", body: "Targeted jet seats for backs, shoulders and feet after a day on the mountain." },
    ] },
    feature: { kicker: "Pre-owned", title: "Pre-owned, inspected and ready.", body: "Trade-ins come back through our shop, get inspected and repaired, and go up in the pre-owned gallery. Browse what's on the floor now.", bullets: ["Inspected and repaired by our techs", "Cleaned and sanitized", "Delivered like a new tub"], image: IMG.csEscape, alt: "A Cal Spas Escape hot tub on a patio" },
    magnet: { title: "Get the winter hot tub care guide.", body: "Freeze protection, water care in the cold, and when to call us. Pick pre-owned too and you'll see arrivals first." },
    closing: { title: "Come sit in one.", body: "The fastest way to choose a tub is to try a few. Walk in Tuesday to Saturday, 10 to 4, no appointment needed.", cta: "Come try a hot tub" },
    quickLinks: [
      { label: "Therapy spas", href: "/hot-tubs#therapy" },
      { label: "See pre-owned spas", href: "/pre-owned" },
      { label: "Pool & spa care", href: "/spa-care" },
      { label: "Compare swim spas", href: "/swim-spas" },
    ],
  }),
  line({
    pageId: "/saunas",
    seo: {
      title: "Saunas & Red Light Therapy",
      description:
        "Cal Spas Solara outdoor and Solara-3 indoor infrared saunas and Cal Aura red-light therapy at Seasonally Living in Wenatchee. Stop in or call.",
    },
    interest: "sauna",
    hero: {
      kicker: "Wellness · Saunas & red light",
      title: { before: "Recovery you can ", emphasis: "repeat daily." },
      lead: "Infrared sauna heat for calm, sore-muscle recovery and better sleep rhythms — plus Cal Aura red light for the minutes after. We'll match Solara outdoor on the patio, Solara-3 indoors, or both to how you actually unwind.",
      image: IMG.csSaunaSolaraOutdoorHero,
      alt: "A Canadian Hemlock outdoor sauna in a garden beside greenery",
      cta: "Ask about saunas",
    },
    points: {
      kicker: "Why sauna here",
      title: "Wellness that fits real routines.",
      lead: "A short sauna session and a few minutes of red light can bookend the day — after training, before bed, or between work and family time. We size placement, power and delivery so it stays easy.",
      items: [
        { title: "See it in person", body: "Walk the Solara line on the floor, feel bench height and glass doors, and talk through patio or room layout." },
        { title: "Sized to your space", body: "Outdoor pitched-roof hemlock for the backyard, or a three-person indoor cabin with a dedicated 15A circuit." },
        { title: "Light therapy add-on", body: "Cal Aura DuoTherapy panels mount inside either sauna for collagen-friendly red and near-infrared after your heat session." },
      ],
    },
    models: {
      kicker: "Cal Spas · Cal Saunas",
      title: "The Solara line + Cal Aura.",
      lead: "Official Cal Spas / Cal Saunas infrared models we quote from the showroom — outdoor, indoor, and the red-light panel both saunas support.",
      items: [
        {
          tag: "Outdoor",
          name: "Solara-Outdoor",
          body: "3-person outdoor infrared sauna with pitched roof, weather-resistant Canadian Hemlock, glass door and double-wall insulation.",
          image: IMG.csSaunaSolaraOutdoor,
          alt: "Cal Spas Solara outdoor infrared sauna",
          bullets: [
            "9 ceramic heaters, 120V",
            "59\" × 41\" × 98\", 610 lbs",
            "LED light therapy and Bluetooth sound",
            "2-year heater / 1-year wood warranty",
          ],
        },
        {
          tag: "Indoor",
          name: "Solara-3",
          body: "3-person indoor infrared sauna in Canadian Hemlock with glass door, double-wall insulation and near/mid/far carbon infrared.",
          image: IMG.csSaunaSolara3,
          alt: "Cal Spas Solara-3 indoor infrared sauna",
          bullets: [
            "9 carbon heaters; low EMF 5–10 mG at ~2 in from heaters",
            "59\" × 43\" × 75\", 480 lbs; 120V, 15A dedicated circuit",
            "Reading light, LED strip & therapy, Bluetooth sound",
            "2-year heater / 1-year wood warranty",
          ],
        },
        {
          tag: "Red light",
          name: "Cal Aura Red Light DuoTherapy",
          body: "The red-light add-in featured on Cal Saunas Solara models: high-density LEDs for skin, recovery and sleep support inside your sauna session.",
          image: IMG.csSaunaCalAura,
          alt: "Cal Aura red light DuoTherapy panel",
          bullets: [
            "660nm red + 850nm near-infrared; 240 LEDs, 350W",
            "100–240V input with auto shut-off timer",
            "Panel 38.9\" × 8.2\" × 2.5\"",
            "Benefits: collagen support, post-exercise recovery, melatonin/sleep",
          ],
        },
      ],
    },
    feature: {
      kicker: "With your soak",
      title: "Stack the home resort.",
      body: "Many customers plan sauna heat beside a Cal Spas hot tub — heat, soak and red light in one backyard rhythm. We coordinate delivery, electrical and placement so everything lands ready to use.",
      bullets: ["Outdoor Solara beside the tub", "Indoor Solara-3 in a bath or gym room", "Cal Aura in the same wellness corner"],
      image: IMG.hotTubSnowPeople,
      alt: "Two people in a steaming hot tub above a snowy forest",
    },
    magnet: { title: "Get the sauna and red light guide.", body: "Sizing, electrical, maintenance and what pairs well with a hot tub. One email when you want it." },
    closing: {
      title: "Plan your ritual.",
      body: "Bring a photo of the room or patio. We'll walk Solara outdoor, Solara-3 indoor and Cal Aura options on the floor.",
      cta: "Ask about saunas",
    },
    quickLinks: [
      { label: "Cal Spas hot tubs", href: "/hot-tubs" },
      { label: "Therapy spas", href: "/hot-tubs#therapy" },
      { label: "Fireplaces & stoves", href: "/fireplaces" },
    ],
  }),
  line({
    pageId: "/swim-spas",
    seo: { title: "Swim Spas: Cal Spas Swim Pro & Swim Pro X", description: "Cal Spas Swim Pro and Swim Pro X swim spas in Wenatchee: year-round swimming, exercise and hydrotherapy. Dry consults now, wet tests in spring." },
    interest: "swim-spa",
    hero: { kicker: "Swim spas · Cal Spas Swim Pro", title: { before: "Swim all year. ", emphasis: "In the backyard." }, lead: "A swim spa gives you a current to swim against, a place to train and a place to soak, at a fraction of a pool's cost and footprint.", image: IMG.csSwimCommander, alt: "A Cal Spas Commander swim spa on a backyard patio", cta: "Ask about swim spas" },
    points: { kicker: "Is it right for you?", title: "Pool fitness, hot tub warmth.", lead: "We'll help you size it, place it and plan the install before spring.", items: [
      { title: "Train in any weather", body: "Adjustable current for swimming, water walking and low-impact workouts." },
      { title: "Therapy built in", body: "Jets and warm water for recovery after Mission Ridge or a long day." },
      { title: "Fits where a pool won't", body: "A fraction of the space, the permit work and the upkeep of an in-ground pool." },
    ] },
    models: { kicker: "Two models", title: "Swim Pro or Swim Pro X?", items: [
      { tag: "Everyday fitness", name: "Swim Pro", body: "For families, light swimmers and anyone who wants a low-impact way to stay active, with a smooth, steady current and seats for a soak.", bullets: ["Multi-speed swim jet system", "Hydrotherapy seating", "LED lighting and touch controls", "Energy-efficient insulation"] },
      { tag: "Performance", name: "Swim Pro X", body: "For serious swimmers: more power, more control and a deeper channel for full-body movement.", bullets: ["Elite Pro swim jets with higher resistance", "Deeper swim channel", "Upgraded controls and monitoring", "Reinforced shell and frame"] },
    ] },
    feature: { kicker: "How we sell swim spas", title: "Dry consult now. Wet test in spring.", body: "Over the winter we do dry consults: sizing, placement, delivery and what your site needs for power. Our crew delivers and places the spa; we do not run new electrical wiring—hook-up or disconnect is an add-on only when the right circuit is already in place. Wet tests run April through September, and the waitlist opens in February.", bullets: ["Site and access check", "Base and electrical planning with your electrician", "Spring wet-test waitlist"], image: IMG.csSwimCommander, alt: "A Cal Spas Commander swim spa on a backyard patio" },
    magnet: { title: "Swim spa vs. pool: the honest comparison.", body: "Cost, space, upkeep and what each is actually good for. No sales pitch." },
    closing: { title: "Plan it this winter, swim this spring.", body: "Tell us about your yard now and you'll be first on the wet-test list.", cta: "Ask about swim spas" },
  }),
  line({
    pageId: "/pre-owned",
    seo: { title: "Pre-owned Hot Tubs", description: "Pre-owned hot tubs in Wenatchee, inspected and repaired by the Seasonally Living shop. Get on the list to see arrivals first." },
    interest: "pre-owned",
    hero: { kicker: "Pre-owned spas", title: { before: "A great tub, ", emphasis: "for less." }, lead: "Every trade-in comes back through our own shop. It's inspected, repaired and cleaned before it goes on the floor. Browse what's on the floor, or call for pricing while we photograph each tub.", image: IMG.hotTubSnow, alt: "A hot tub in a snowy forest", cta: "Ask about a spa" },
    points: { kicker: "How it works", title: "From trade-in to your backyard.", lead: "Pre-owned spas move fast, especially in winter. The arrival alert is the best way to see new tubs first.", items: [
      { title: "Inspected", body: "Our techs check pumps, heater, controls, jets and shell before anything is listed." },
      { title: "Repaired and cleaned", body: "Worn parts replaced, lines flushed and the tub cleaned and sanitized." },
      { title: "Delivered", body: "Our crew delivers, places and starts it up like a new tub. Electrical hook-up is an add-on only when the right circuit is already in place—we do not run new electrical wiring." },
    ] },
    feature: { kicker: "Trading up?", title: "Your old tub is worth something.", body: "If your tub is getting older, ask about trading it in toward a new Cal Spas tub or a pre-owned unit. We'll take a look and give you a straight number.", bullets: ["Trade-in toward new or pre-owned", "We haul the old one away", "Straight answers on repair vs. replace"], image: IMG.csMountain, alt: "A new Cal Spas hot tub on a stone patio" },
    magnet: { title: "See pre-owned arrivals first.", body: "Subscribers to the note hear about pre-owned tubs before they're posted anywhere else." },
    closing: { title: "Ask what's in the shop.", body: "Inventory changes week to week. Tell us what you're after and we'll tell you what's coming.", cta: "Ask about a spa" },
  }),
  line({
    pageId: "/spa-care",
    seo: { title: "Pool & Spa Chemicals and Care", description: "Pool and spa chemicals, filters, cover lifters, steps and handrails at the Seasonally Living showroom in Wenatchee, plus hot tub service." },
    interest: "hot-tub",
    hero: { kicker: "Pool & spa care", title: { before: "Clear water, ", emphasis: "all season." }, lead: "Pool and spa chemicals, filters and the accessories that make water easy to live with, plus people who can answer your questions. Call ahead and we'll have your order ready at the counter.", image: IMG.water, alt: "Sunlight on clear rippling water", cta: "Ask a water question" },
    points: { kicker: "At the counter", title: "Everything your water needs.", lead: "Stop by for supplies, or bring your questions about cloudy water, foam or a filter that won't stay clean.", items: [
      { title: "Pool chemicals", body: "Sanitizers, shock, balancers and clarifiers to keep pool water clear all summer." },
      { title: "Spa chemicals", body: "Sanitizers, balancers and clarifiers to keep hot tub and swim spa water clear and comfortable." },
      { title: "Filters & accessories", body: "Replacement filters for the tubs we sell and many we don't, plus steps, cover lifters and handrails." },
    ] },
    feature: { kicker: "Need a hand?", title: "Service from the people who installed it.", body: "Start-ups, repairs, winterizing and seasonal open and close for second homes around Chelan and Leavenworth.", bullets: ["Hot tub start-ups and repairs", "Winterizing", "Seasonal open & close"], image: IMG.hotTubSnowPeople, alt: "Two people in a steaming hot tub above a snowy forest" },
    magnet: { title: "Get the winter hot tub care guide.", body: "Freeze protection, water care in the cold and when to call us." },
    closing: { title: "Questions about your water?", body: "Call or stop in. We'll help you sort it out, and we can have your chemicals ready when you arrive.", cta: "Ask a water question" },
  }),
  line({
    pageId: "/pools",
    seo: { title: "Swimming Pool Installation", description: "In-ground swimming pool installation by Seasonally Living's own crew in Wenatchee and North Central Washington. Plan this winter for spring 2027 installs." },
    interest: "pool",
    hero: { kicker: "Pools · Spring 2027 installs", title: { before: "Your pool, ", emphasis: "installed by our crew." }, lead: "We install swimming pools with our own crew, from the first consult to the first swim, along with the decking and surround that finish the space. Winter is when the planning happens, so installation can start when the ground thaws.", image: IMG.poolBlueHour, alt: "Modern home with a pool at blue hour", cta: "Join the spring install list" },
    points: { kicker: "How an install works", title: "Plan in winter. Install in spring.", lead: "Winter is when the design and permits happen, so the dig can start once the ground allows. Getting on the list now starts that conversation.", items: [
      { title: "Design consult", body: "We talk budget, site, timeline and how you'll use it, with the crew who'll install it." },
      { title: "Plan and permit", body: "Layout, equipment and permits handled over the winter." },
      { title: "Install", body: "Our crew installs the pool and its surround from spring into summer, with a clear schedule from day one." },
    ] },
    models: { kicker: "Outdoor pool projects", title: "The pool and everything around it.", lead: "A pool is the center of the yard. We plan the pieces around it at the same time, so it all works on the first warm day.", items: [
      { tag: "Pool", name: "Pool installation", body: "An in-ground pool installed by our own crew, start to finish." },
      { tag: "Surround", name: "Decking & surround", body: "The deck and surround that frame the pool and make it easy to live around." },
      { tag: "Water", name: "A spa by the pool", body: "Add a Cal Spas hot tub or swim spa to the plan and we'll set it up alongside the pool." },
    ] },
    feature: { kicker: "Who it's for", title: "Made for valley summers.", body: "Most of our pool clients own their land, want to swim within the year and want one crew from design to the first swim.", bullets: ["Own the site", "Swimming within 12 months", "Want one accountable crew"], image: IMG.poolNight, alt: "Pool lit at night" },
    magnet: { title: "Get the spring 2027 pool planning guide.", body: "Budget ranges, timelines, permits and the questions to ask before any pool install." },
    closing: { title: "Get on the spring install list.", body: "Tell us about the site and we'll set up a design consult as the season opens.", cta: "Join the spring install list" },
    quickLinks: [
      { label: "Pool & spa chemicals", href: "/spa-care" },
      { label: "Compare swim spas", href: "/swim-spas" },
    ],
  }),
  line({
    pageId: "/fireplaces/gas",
    seo: { title: "Gas Fireplaces & Inserts", description: "Gas fireplace inserts and built-in gas fireplaces in Wenatchee: instant heat, no ash, and warmth on burn-ban days. Installed and vented by Seasonally Living." },
    interest: "hearth",
    hero: { kicker: "Fire · Gas fireplaces & inserts", title: { before: "Flame at the ", emphasis: "touch of a button." }, lead: "A gas insert turns an old, drafty wood fireplace into clean, instant heat. No ash, no wood to haul, and no worry when the valley calls a burn ban.", image: IMG.gasLinear, alt: "A modern linear gas fireplace in a bright room with big windows", cta: "See fireplaces in person" },
    points: { kicker: "Why gas", title: "Warmth without the work.", lead: "The look of a real hearth, with heat that's ready the moment you want it.", items: [
      { title: "Instant heat", body: "Realistic flames and glowing embers at the touch of a button, with settings you control." },
      { title: "Clean and simple", body: "No ash, no wood to haul and stack. Zone heating where you actually spend your evenings." },
      { title: "Burn-ban friendly", body: "When air quality bans stop wood burning, gas keeps the room warm." },
    ] },
    models: { kicker: "Options", title: "Find your fit.", lead: "Most people start with an insert in the fireplace they already have; built-in units work for new walls and remodels.", items: [
      { tag: "Insert", name: "Gas inserts", body: "Turn an open wood fireplace into a clean, efficient gas fire. We fit the insert and design the venting." },
      { tag: "Built-in", name: "Gas fireplaces", body: "Linear and traditional built-in fireplaces for a new wall or a room with no existing hearth, from makers including Napoleon." },
      { tag: "Venting", name: "Direct vent & B-vent", body: "We size and install venting to the appliance and your home, with parts on the shelf at our venting counter." },
    ] },
    feature: { kicker: "Installed by our crew", title: "Venting done right.", body: `A gas fireplace needs proper venting and a clean install. Venting has been our trade since ${FOUNDED}.`, bullets: ["Venting designed for the appliance", "Inserts fitted to existing masonry", "Mantels and surrounds from our hearth shop"], image: IMG.electricMantel, alt: "A gas fireplace insert set in a white mantel" },
    magnet: { title: "Get the burn-ban-ready fireplace guide.", body: "Wood, gas or electric: what works on which days, and what it costs to run." },
    closing: { title: "See them burning.", body: "Compare gas, electric and Stûv wood side by side in the showroom.", cta: "See fireplaces in person" },
    quickLinks: [{ label: "Electric fireplaces", href: "/fireplaces/electric" }],
  }),
  line({
    pageId: "/fireplaces/electric",
    seo: { title: "Electric Fireplaces & Inserts", description: "Electric fireplace inserts and built-in electric fireplaces in Wenatchee: realistic flame, zone heat, no venting. Amantii and Napoleon lines on the showroom floor." },
    interest: "hearth",
    hero: { kicker: "Fire · Electric fireplaces", title: { before: "Heat and flame, ", emphasis: "no venting." }, lead: "An electric insert slips into an existing fireplace opening, or a built-in unit finishes a wall with no chimney run at all. Realistic flame, zone heat on demand, and no ash.", image: IMG.electricMantel, alt: "An electric fireplace insert in a white mantel with a realistic flame", cta: "See fireplaces in person" },
    points: { kicker: "Why electric", title: "Simple install, flexible heat.", lead: "Electric fireplaces work where venting is impossible, expensive or already spoken for.", items: [
      { title: "No venting", body: "Plug-in and hardwired units that do not need a flue, so condos, additions and interior walls stay simpler." },
      { title: "Instant ambiance", body: "Flame effects and ember glow at the switch, with heat you can run with or without the flame display." },
      { title: "Burn-ban friendly", body: "When wood and sometimes gas are restricted, electric still warms the room." },
    ] },
    models: { kicker: "Shop by type", title: "Inserts and standalone units.", lead: "Start with the opening you have, or plan a built-in from the wall out.", items: [
      { tag: "Inserts", name: "Electric inserts", body: "Drop-in units sized for an existing masonry or factory fireplace. Heat and flame where the old firebox was, without a new chimney." },
      { tag: "Built-in", name: "Standalone & built-in electric units", body: "Wall-mount, linear and traditional built-ins for a remodel or a room with no fireplace. We carry Napoleon electric fireplaces and Amantii linear and media-wall lines, with more models orderable." },
    ] },
    feature: { kicker: "See them on the floor", title: "Amantii and Napoleon, side by side.", body: "Linear flames, traditional logs and media-wall sizes: compare electric lines burning in the showroom before you pick a size or finish.", bullets: ["Napoleon electric fireplaces and inserts", "Amantii linear and built-in electric units", "Mantels and surrounds from our hearth shop"], image: IMG.gasLinear, alt: "A linear electric fireplace in a modern living room" },
    magnet: { title: "Get the burn-ban-ready fireplace guide.", body: "Wood, gas or electric: what works on which days, and what it costs to run." },
    closing: { title: "See them burning.", body: "Compare electric, gas and Stûv wood side by side in the showroom.", cta: "See fireplaces in person" },
    quickLinks: [{ label: "Gas fireplaces & inserts", href: "/fireplaces/gas" }],
  }),
  line({
    pageId: "/hearth-supplies",
    seo: { title: "Hearth Products & Venting Supplies", description: `Venting pipe and parts, mantels, screens, stove paint, gaskets and cleaners in Wenatchee, with venting design from the crew that has done it since ${FOUNDED}.` },
    interest: "venting",
    hero: { kicker: "Fire · Hearth & venting supplies", title: { before: "The region's ", emphasis: "Venting Counter." }, lead: "Come up and design with us. DuraVent, Selkirk, AmeriVent and Excel on the shelf—HeatFab by special order—plus mantels, screens and the maintenance essentials that keep a stove or fireplace looking and working right.", image: IMG.stoveMinimal, alt: "A modern wood stove burning in a bright room", cta: "Get help with venting" },
    points: { kicker: "On the shelves", title: "Parts, finish and know-how.", lead: "Comfort, Safety, and Leisure—with safety first in every venting plan. Homeowner or contractor: bring your question and leave with the right part.", items: [
      { title: "Venting & parts", body: "Class A systems, connector pipe, and how a chimney stacks — see our venting guide at /venting. DuraVent, Selkirk, AmeriVent and Excel on the shelf; HeatFab by special order." },
      { title: "Mantels & screens", body: "Non-combustible and handcrafted wood mantels, and decorative screens to finish the hearth." },
      { title: "Maintenance essentials", body: "High-temp stove paint, gaskets, glass cleaner and the accessories that keep a stove in shape." },
    ] },
    feature: { kicker: "System design", title: "We'll design the venting with you.", body: "Bring the appliance make and model and a photo of the space. We'll work out the venting and clearances, and install it if you want.", bullets: ["Venting sized to the appliance", "Parts in stock", "Installation by our crew"], image: IMG.stoveMinimal, alt: "A modern wood stove burning in a bright room" },
    closing: { title: "Need a part or a plan?", body: "Call ahead with the make and model and we'll have answers ready.", cta: "Get help with venting" },
  }),
  line({
    pageId: "/builders",
    seo: { title: "For Builders & Remodelers: Hearth and Spa Supply", description: "Stûv stoves, gas and electric inserts, venting and Cal Spas hot tubs for builders and remodelers around Wenatchee, supplied and installed by one local crew." },
    interest: "builder",
    hero: { kicker: "For builders & remodelers", title: { before: "You build the house. ", emphasis: "We bring the fire and the water." }, lead: "We supply and install what goes inside: Stûv stoves, fireplaces and inserts, the venting behind them, and Cal Spas hot tubs and swim spas, from Wenatchee to Chelan and Leavenworth.", image: IMG.gasLinear, alt: "A modern linear fireplace in a bright room with big windows", cta: "Talk trade with us" },
    points: { kicker: "Why builders use us", title: "Less coordination, fewer callbacks.", lead: `We've been installing stoves, fireplaces and venting in this valley since ${FOUNDED}.`, items: [
      { title: "Supply and install", body: "Stûv stoves, fireplaces and gas and electric inserts, with the venting, installed by our crew on your schedule." },
      { title: "Parts on the shelf", body: "Common venting pipe and fittings on the shelf at the counter, so most jobs don't wait on an order." },
      { title: "Spas for spec homes and rentals", body: "Cal Spas hot tubs and swim spas, delivered and set up for spec homes, rentals and second homes." },
    ] },
    feature: { kicker: "Trade program", title: "A dedicated contact for your projects.", body: "Tell us about your projects and we'll set you up with a contact, our trade terms, and a quarterly update on new products.", bullets: ["Ask about trade terms", "Install scheduling with our crew", "Showroom visits with your clients"], image: IMG.electricMantel, alt: "A fireplace insert set in a white mantel" },
    magnet: { title: "Get the quarterly builder update.", body: "New products, lead times and what's working on jobs around the valley. Four emails a year." },
    closing: { title: "Let's talk about your next project.", body: "Bring your plans by the showroom or give us a call.", cta: "Talk trade with us" },
  }),
];

export const FIREPLACES: FireplacesContent = {
  _type: "fireplacesPage",
  pageId: "/fireplaces",
  seo: { title: "Wood Stoves, Fireplaces & Inserts: Stûv, Kuma, Morsø, Napoleon", description: "Stûv, Kuma and Morsø wood stoves and Napoleon gas and electric fireplaces at our Wenatchee showroom, with venting designed and installed by our crew." },
  hero: { kicker: "Fireplaces & stoves · Stûv · Kuma · Morsø · Napoleon", title: { before: "The essential fire, ", emphasis: "done right." }, lead: "Wood stoves and inserts from Stûv, Kuma and Morsø. Gas and electric from Napoleon. We fit the right fire to your room, then design and install the venting ourselves.", image: IMG.stoveMinimal, alt: "A modern wood stove with a glass door and log store, burning in a bright living room", position: "center 72%", cta: "See fireplaces in person", secondaryCta: "Shop by kind of fire" },
  collection: {
    kicker: "Shop by kind of fire",
    title: "Every kind of fire, under one roof.",
    lead: "Wood, gas or electric: here's who makes what on our floor. Tap a maker to see the range.",
    note: "Model availability varies. Ask us what's on the showroom floor and what can be ordered.",
    families: [
      { kicker: "Freestanding", title: "Wood stoves", fuel: "wood", body: "Real heat and a fire you can watch, from Belgian and Danish design to American-built workhorses.", models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "RAIS", "Regency", "Breckwell"] },
      { kicker: "For an existing fireplace", title: "Wood inserts", fuel: "wood", body: "Turn an open, drafty fireplace into real heat. We fit the insert and the venting.", models: ["Stûv", "Kuma", "Morsø", "Pacific Energy", "Regency"] },
      { kicker: "Thermostat heat", title: "Pellet stoves", fuel: "pellet", body: "Hopper-fed pellet stoves that cycle with a thermostat, sized and vented by our crew.", models: ["Breckwell"] },
      { kicker: "Instant flame", title: "Gas fireplaces & inserts", fuel: "gas", body: "Built in or slipped into an existing fireplace, with heat on burn-ban days.", models: ["Napoleon", "Majestic", "Superior", "Regency", "Ambiance", "Mendota", "Pacific Energy"] },
      { kicker: "No venting needed", title: "Electric", fuel: "electric", body: "Built-in and plug-in electric fireplaces and inserts with a realistic flame.", models: ["Napoleon", "Amantii", "Ambiance"] },
    ],
  },
  burnBan: { kicker: "Burn-ban ready", title: "Heat you can use on the days that matter.", body: "The Wenatchee valley calls burn bans when the air stalls. Stage 1 bans stop uncertified stoves; Stage 2 stops nearly all burning. We'll walk you through which appliances are certified and what that means for your winter.", bullets: ["Clean-burning modern combustion", "Venting sized to the appliance, not guessed", "Honest advice on wood, gas and electric"], image: IMG.stoveLiving, alt: "A wood stove heating a living room" },
  steps: { kicker: "From showroom to first fire", title: "One crew, start to finish.", items: [
    { title: "Visit and pick", body: "See a Stûv burning in the showroom. We look at your room, how you'll use it and how much heat you need." },
    { title: "Site check", body: "We look at your existing venting or the route for new venting: clearances and roof." },
    { title: "Venting design", body: "We size the venting to the appliance and your home, and handle the permit." },
    { title: "Install and first fire", body: "Our crew installs the stove and venting, then lights the first fire with you." },
    { title: "Every fall", body: "A venting inspection before burn season, so it keeps burning clean." },
  ] },
  magnet: { title: "Get the burn-ban-ready fireplace guide.", body: "What to look for in a wood stove, how venting works, and how to stay warm on burn-ban days. Plus the monthly note." },
  closing: { title: "Come see a Stûv burning.", body: "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Want to see a certain model lit? Call ahead and we'll have it ready. Bring a photo of the room.", cta: "See fireplaces in person" },
};

export const SERVICE: ServiceContent = {
  _type: "servicePage",
  pageId: "/service",
  seo: { title: "Fireplace, Stove & Hot Tub Service", description: "Fireplace, stove and insert service in Wenatchee: venting inspections and installs, plus hot tub start-ups, repairs and winterizing." },
  hero: { kicker: "Venting & service", title: { before: "The region's ", emphasis: "Venting Counter." }, lead: `Come up and design with us. We started as Chim Chimney in ${FOUNDED}, and venting is still the heart of the trade—Comfort, Safety, and Leisure, with safety first. We carry DuraVent, Selkirk, AmeriVent and Excel (HeatFab by special order), design and install venting for stoves and inserts, and solve venting problems others walk past.`, image: IMG.chimneyBrick, alt: "A brick chimney and clean venting stack against a clear sky", position: "center 50%", cta: "Request service", secondaryCta: "Venting parts & supplies" },
  services: { kicker: "What we do", title: "Service for every season.", items: [
    { icon: "ruler", title: "Venting design & install", body: "New venting for stoves, inserts and fireplaces, sized to the appliance and installed to code." },
    { icon: "shield", title: "Venting inspections", body: "A clear look at your existing venting before you buy, sell, add an insert or light the first fire of the season." },
    { icon: "layers", title: "Venting parts counter", body: "DuraVent, Selkirk, AmeriVent, Excel and common pipe, caps and fittings on the shelf (HeatFab by special order), with help working out the right system." },
    { icon: "sparkle", title: "Insert installs", body: "Turn an open fireplace into an efficient heater with a wood, gas or electric insert, vented properly." },
    { icon: "hands", title: "Hot tub service", body: "Start-ups, repairs, water care help and winterizing for the tubs we sell and many we don't." },
    { icon: "compass", title: "Seasonal open & close", body: "For second homes around Chelan and Leavenworth: we open in spring and close down in fall." },
  ] },
  closing: { title: "Get on the fall schedule.", body: "Venting inspections fill up fast once the first cold snap hits. Tell us what you've got and we'll find a time.", cta: "Request service" },
};

export const ABOUT: AboutContent = {
  _type: "aboutPage",
  pageId: "/about",
  seo: { title: "Our Story: Cam & Susan McNeill", description: `Family-owned by Cam and Susan McNeill since ${FOUNDED}. Chim Chimney Fireplace and Masonry, now Seasonally Living by Chim Chimney, next to Home Depot in Wenatchee.` },
  hero: { kicker: "Our story", title: { before: "Family-owned ", emphasis: `since ${FOUNDED}.` }, lead: "For more than forty years, the McNeill family has brought warmth and water to North Central Washington homes: stoves and inserts vented right, Cal Spas hot tubs and swim spas, and pools installed by our own crew.", image: IMG.localGreenValley, alt: "Green spring hills and a small farm in a mountain valley", cta: "Come meet us" },
  showroomExterior: {
    image: IMG.showroomExterior,
    alt: "Seasonally Living showroom building on Maiden Lane in Wenatchee, next to Home Depot",
    fallbackImage: IMG.csMountain,
    fallbackAlt: "A Cal Spas hot tub on a stone patio at the Seasonally Living showroom in Wenatchee",
  },
  owners: {
    kicker: "Cam & Susan McNeill",
    title: "Forty-seven years in one valley.",
    paragraphs: [
      `Cam and Susan McNeill started Chim Chimney Fireplace and Masonry in Wenatchee in ${FOUNDED}. In 1995 they opened the showroom, so neighbors could see a fire burning and sit in a hot tub before they decided.`,
      "The name on the door is now Seasonally Living by Chim Chimney. The way they work hasn't changed: help people choose well, install it with their own crew, and be here to service it for as long as it runs.",
      "It is still a family business, and the family is still here. Come by the showroom next to Home Depot and say hello.",
    ],
    image: IMG.mcneillFamily,
    alt: "The McNeill family walking together through tall summer grass in the hills",
    caption: "Cam, Susan and the McNeill family",
  },
  timeline: { kicker: "Our short story", title: "From chimneys to the home resort.", items: [
    { year: `${FOUNDED}`, title: "Chim Chimney begins", body: "Cam and Susan McNeill start Chim Chimney Fireplace and Masonry." },
    { year: "1995", title: "The showroom opens", body: "The retail store opens so customers can see fireplaces and spas in person." },
    { year: "2024", title: "Focused on what we do best", body: "We simplified the business to focus on fire and water: stoves, venting, spas and pools." },
    { year: "Today", title: "Seasonally Living", body: "Doing business as Seasonally Living by Chim Chimney, next door to Home Depot." },
  ] },
  values: { kicker: "What we believe", title: "Comfort, Safety, and Leisure.", body: "Safety first—in venting design especially. We're a turn-key business: we help you choose, we install it, and we're still here to service it. That's how a family business lasts more than forty years in one valley.", bullets: ["Stoves, fireplaces, inserts and venting", "Cal Spas hot tubs, swim spas and pre-owned spas", "Swimming pools installed by our own crew"], image: IMG.stoveLiving, alt: "A wood stove warming a living room" },
  closing: { title: "Come meet us next door to Home Depot.", body: "Tuesday to Saturday, 10 to 4, just walk in. For a Sunday or Monday, give us a call." },
};

export const VISIT: SimpleContent = {
  _type: "simplePage",
  pageId: "/visit",
  seo: { title: "Visit the Showroom", description: "Visit Seasonally Living at 1407 Maiden Ln, Wenatchee, next to Home Depot. Walk in Tuesday to Saturday, 10 to 4. No appointment needed." },
  kicker: "Visit the showroom",
  title: "Come see us. No appointment needed.",
  lead: "Walk in Tuesday to Saturday, 10 to 4, next to Home Depot. Have a question first? Call the showroom or send us a message.",
  image: IMG.csMountain,
  alt: "A Cal Spas hot tub on a stone patio with mountains behind",
};

export const NOTE: SimpleContent = {
  _type: "simplePage",
  pageId: "/note",
  seo: { title: "The Seasonally Living Note", description: "One useful note a month from Seasonally Living in Wenatchee: hot tub and stove care, pre-owned arrivals and pool planning." },
  kicker: "The Seasonally Living note",
  title: "One useful note a month.",
  lead: "Pick what you care about and we'll tailor what we send you.",
};

export const ALL_PAGES: PageContent[] = [HOME, ...LINES, FIREPLACES, SERVICE, VENTING, ABOUT, VISIT, NOTE];
