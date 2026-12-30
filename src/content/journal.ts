// Journal (blog) content shapes, tags, and the code-default posts.
// Live posts come from Sanity documents of type "post" (studio/post-schema.ts). The posts below are
// the fallback that always renders, so /journal is never empty. A Sanity post with the same slug
// replaces its code default; set that post's status to "draft" in Sanity to retire a default.
//
// TODO-confirm markers: every shop-specific claim in these defaults is listed in the PR for
// Cam & Susan to check. Marked in code with `TODO-confirm` comments, not in the published copy.

import { PILLAR_1_DRAFTS } from "./journal-venting-pillar.ts";

export type JournalStatus = "draft" | "approved" | "scheduled" | "published" | "hidden";
export type JournalSeason = "winter" | "spring" | "summer" | "fall" | "year-round";
export type GbpCta = "LEARN_MORE" | "CALL" | "BOOK" | "ORDER" | "SHOP" | "SIGN_UP";

/** Subset of Sanity portable text the journal renders (block, list, link/strong/em marks). */
export type PortableSpan = { _type: "span"; _key?: string; text: string; marks?: string[] };
export type PortableBlock = {
  _type: "block";
  _key?: string;
  style?: "normal" | "h2" | "h3" | "blockquote";
  listItem?: "bullet" | "number";
  level?: number;
  children: PortableSpan[];
  markDefs?: { _key: string; _type: "link"; href: string }[];
  /** SL-87: a side-by-side comparison table. A table block has no children; the renderer, feed and reading time read this. Code defaults only (the Sanity post type does not offer it). */
  table?: PortableTable;
};

export type PortableTable = { caption: string; header: string[]; rows: string[][] };

export type SocialVariants = {
  facebook?: string;
  instagram?: { caption?: string; hashtags?: string[] };
  gbp?: { text?: string; cta?: GbpCta };
};

export type JournalPost = {
  _id: string;
  title: string;
  slug: string;
  tags: string[];
  season?: JournalSeason;
  /** Cloudinary public ID (cloud tolowa-studio). */
  heroImage: string;
  heroAlt: string;
  excerpt: string;
  body: PortableBlock[];
  social?: SocialVariants;
  status: JournalStatus;
  /** True once any channel has a posted link (read from the separate postState document): the post stays on the site even if it was sent back to Draft, so a live Facebook link never 404s. Status "hidden" overrides this. */
  posted?: boolean;
  /** ISO date/time. Posts with a future value stay off the site and out of the queue. */
  publishAt?: string;
  updatedAt?: string;
};

/** Line / interest tags. IDs match src/lib/interests.ts where they overlap. */
export const JOURNAL_TAGS = [
  { id: "hot-tub", label: "Hot tubs" },
  { id: "swim-spa", label: "Swim spas" },
  { id: "pool", label: "Swimming pools" },
  { id: "pre-owned", label: "Pre-owned spas" },
  { id: "spa-care", label: "Pool & spa care" },
  { id: "hearth", label: "Fireplaces & stoves" },
  { id: "venting", label: "Venting" },
  { id: "local", label: "Around Wenatchee" },
] as const;

export const JOURNAL_TAG_IDS = JOURNAL_TAGS.map((t) => t.id) as readonly string[];
export const tagLabel = (id: string) => JOURNAL_TAGS.find((t) => t.id === id)?.label ?? id;

// ---- Tiny authoring helpers for the code-default posts ----
let seq = 0;
const key = () => `s${(seq++).toString(36)}`;
const span = (text: string): PortableSpan => ({ _type: "span", _key: key(), text });
const block = (text: string, extra: Partial<PortableBlock> = {}): PortableBlock => ({ _type: "block", _key: key(), style: "normal", children: [span(text)], ...extra });
const p = (text: string) => block(text);
/** A paragraph ending in one link. */
const linked = (before: string, label: string, href: string, after: string): PortableBlock => {
  const _key = key();
  return { ...block(""), children: [span(before), { ...span(label), marks: [_key] }, span(after)], markDefs: [{ _key, _type: "link", href }] };
};
const h2 = (text: string) => block(text, { style: "h2" });
const ul = (items: string[]) => items.map((t) => block(t, { listItem: "bullet", level: 1 }));

const PHONE = "(509) 667-8833";
const ECOLOGY_BURN_BANS = "https://ecology.wa.gov/air-climate/air-quality/smoke-fire/burn-bans";

export const DEFAULT_POSTS: JournalPost[] = [
  {
    _id: "post-default-hot-tub-through-a-wenatchee-freeze",
    title: "Getting your hot tub through a Wenatchee freeze",
    slug: "hot-tub-through-a-wenatchee-freeze",
    tags: ["hot-tub", "spa-care", "local"],
    season: "winter",
    heroImage: "seasonally-living/brand/calspas/hot-tub-underglow-night",
    heroAlt: "A Cal Spas hot tub glowing at night",
    excerpt: "A hot tub is built for winter. When a hard freeze comes, the trouble almost always starts the same way: the tub stops. Here is how to keep it running.",
    body: [
      p("A hot tub is built for winter. A cold snap is when it earns its keep, as long as it keeps running. When a freeze does damage, it almost always started with the tub stopping: the power went out, the water stopped moving, or the cover was off."),
      h2("Keep it running"),
      p("Leave the tub on and at its normal temperature through the cold. Most modern hot tubs have freeze protection, which turns the pump and heater on by itself when the water temperature drops close to freezing. That only works if the tub has power and water is free to flow."),
      p("Resist the urge to turn the heat way down to save money in January. A tub held at its usual temperature is the safest tub in a freeze."),
      h2("Cover on, latched and clear"),
      ...ul([
        "Keep the cover on and the straps latched, so heat stays in and wind can't get under it.",
        "Brush heavy snow off with a soft broom. Don't chip at ice with a shovel; you'll tear the cover.",
        "A cover that has soaked up water is heavy and has lost its insulation. If yours feels like a wet mattress, it's time to look at a new one.",
      ]),
      h2("Check these before the cold hits"),
      ...ul([
        "Power: press the test button on the GFCI, then reset it. A tub that has quietly tripped is a tub that is not protecting itself.",
        "Water level: keep it above the skimmer so the pump never runs dry.",
        "Filter: a clogged filter chokes the flow. Rinse it or swap it for a clean one before the weather turns.",
        "The cabinet: keep snow from piling against the side panels, and don't block the equipment access.",
      ]),
      h2("If the power goes out"),
      p("A full tub with a good cover holds its heat for a long time. It will not hold it forever in a deep freeze. If the power is out and the temperature is going to stay well below freezing, don't wait to see what happens. Your owner's manual explains how to drain the tub and clear the lines for a long outage, and it is worth reading before you ever need it."),
      h2("If something has already frozen"),
      p("Don't force anything, and don't switch the tub back on to see if it works. A pump running against a frozen line can be damaged. Turn the breaker off and get help before you run it again."),
      p(`Questions about your own tub? Call the shop at ${PHONE} or stop by the showroom in Wenatchee.`),
    ],
    social: {
      facebook:
        "Cold snap coming? Your hot tub can handle it, as long as it keeps running.\n\nThree things to do before the freeze: test the GFCI, keep the water above the skimmer, and make sure the cover is latched and clear of heavy snow. Leave the tub on at its normal temperature; it has freeze protection that only works when it has power and moving water.\n\nThe whole checklist is on our journal.",
      instagram: {
        caption:
          "Cold snap coming? A hot tub is built for winter. It just needs to keep running.\n\nBefore the freeze: test the GFCI, keep the water above the skimmer, latch the cover, brush off heavy snow. Don't turn the heat way down.\n\nFull checklist on the journal (link in bio).",
        hashtags: ["#wenatchee", "#wenatcheewa", "#hottub", "#hottubtips", "#winterready", "#seasonallyliving"],
      },
      gbp: {
        text: "Cold snap coming? Keep your hot tub running. Leave it at its normal temperature, test the GFCI, keep the water above the skimmer and keep the cover latched and clear of heavy snow. If the power could be out for a long freeze, check your owner's manual on draining before anything freezes. Our full freeze checklist is on the journal.",
        cta: "LEARN_MORE",
      },
    },
    status: "published",
    publishAt: "2026-11-12T08:00:00-08:00",
  },
  {
    _id: "post-default-burn-ban-stages-explained",
    title: "Burn-ban stages explained: which fires you can still use",
    slug: "burn-ban-stages-explained",
    tags: ["hearth", "local"],
    season: "fall",
    heroImage: "seasonally-living/brands/stuv/hero",
    heroAlt: "A Stûv wood stove",
    excerpt: "When the air stalls in the valley, a burn ban can shut down your fireplace overnight. Here is what the two stages mean, and which fires keep going.",
    body: [
      p("Some winter days the air in the valley just sits. When it does, the Washington Department of Ecology or a local clean air agency can call a burn ban to keep smoke from building up. If you heat with wood, or you're thinking about a stove, it helps to know what the stages mean before the first one is called."),
      h2("Stage 1"),
      p("A Stage 1 ban stops the use of uncertified wood stoves and fireplaces, except when a wood stove is your only source of heat. It also stops outdoor, agricultural and forest burning."),
      h2("Stage 2"),
      p("A Stage 2 ban is stricter: no inside or outside burning, certified stoves and inserts included. Ecology says burn bans do not apply to homes with no other source of heat. If you think that's you, check the rules for your area and don't guess."),
      h2("What keeps going either way"),
      p("Burn bans are about wood smoke and outdoor burning. A gas or electric fireplace gives you heat and a fire to sit by on the days wood is off the table, which is why many people add one."),
      h2("Before you light anything"),
      ...ul([
        "Check the current burn-ban status for your county before you light. Ecology calls air quality burn bans in counties with no local clean air agency, and it lists Chelan and Douglas among them. Bans can change from day to day.",
        "If you burn wood, burn it dry. Wet wood makes more smoke, whatever stove it goes in.",
        "Know whether your stove or insert is certified. The label on the back or the manual will say; if you can't find it, bring us a photo and we'll help you read it.",
      ]),
      linked("Source for the stage rules: ", "Washington Department of Ecology, burn bans", ECOLOGY_BURN_BANS, "."),
      p("Not sure which fire fits how you live? Our fireplaces page walks through every kind we carry, and the showroom has them burning."),
    ],
    // Stage wording and who calls bans checked against ECOLOGY_BURN_BANS on 2026-12-30 (SL-148).
    social: {
      facebook:
        "Burn ban called and wondering what you can still use?\n\nStage 1: no uncertified wood stoves or fireplaces, unless a wood stove is your only heat.\nStage 2: no inside or outside burning, certified stoves too. Homes with no other heat source are exempt.\n\nAlways check today's status with the Washington Department of Ecology before you light. More on our journal.",
      instagram: {
        caption:
          "Burn ban days, explained.\n\nStage 1: no uncertified wood stoves or fireplaces, unless a wood stove is your only heat.\nStage 2: no inside or outside burning. Homes with no other heat source are exempt.\n\nCheck today's status with Washington Ecology before you light. Full guide on the journal (link in bio).",
        hashtags: ["#wenatchee", "#burnban", "#woodstove", "#fireplace", "#gasfireplace", "#seasonallyliving"],
      },
      gbp: {
        text: "Burn ban called? Stage 1 stops uncertified wood stoves and fireplaces, unless a wood stove is your only heat. Stage 2 stops all inside and outside burning; homes with no other heat source are exempt. Check today's status with the Washington Department of Ecology before you light. Our guide explains the stages.",
        cta: "LEARN_MORE",
      },
    },
    status: "published",
    publishAt: "2026-11-12T08:00:00-08:00",
  },
  {
    _id: "post-default-what-certified-pre-owned-should-mean",
    title: "What “certified pre-owned” should mean for a hot tub",
    slug: "what-certified-pre-owned-should-mean",
    tags: ["pre-owned", "hot-tub"],
    season: "year-round",
    heroImage: "seasonally-living/brand/calspas/escape-patio",
    heroAlt: "A hot tub on a patio",
    excerpt: "A used hot tub can be a very good buy, or an expensive lesson. The difference is what was checked before it was sold. Here is what to ask any seller.",
    body: [
      p("A pre-owned hot tub can be a very good buy. It can also be an expensive lesson. The difference is almost always what was checked before it was sold to you. “Certified” and “inspected” are only words until someone tells you what was actually done."),
      h2("Ask for it in plain words"),
      ...ul([
        "What was inspected, tested or replaced? You should get a plain answer, not “it runs great.”",
        "Was it filled and run? A tub that has been heated and circulated for a few days shows you problems a quick look won't.",
        "Does it hold water? Ask whether the shell, plumbing and fittings were checked for leaks.",
        "What does the equipment look like: pumps, heater, control panel, jets and lights?",
        "How is the cover? A worn cover is a cost you should know about up front.",
        "What is the warranty, if any, and is it in writing?",
      ]),
      h2("Know what it needs at your house"),
      p("Before you fall for a tub, check what it needs. Many full-size hot tubs run on 240 volts and need their own dedicated circuit, and a pad or deck that can carry the weight of a full tub. Ask for the electrical requirement and the dimensions. Check them against the spot you have in mind."),
      p(`Questions about a pre-owned spa or your yard? Call the shop at ${PHONE}.`),
    ],
    social: {
      facebook:
        "Thinking about a pre-owned hot tub? Good idea. Just ask the seller:\n\n- What was inspected, tested or replaced?\n- Was it filled and run for a few days?\n- Was it checked for leaks?\n- What shape is the cover in?\n- Is there a warranty, in writing?\n\nMore questions worth asking are on our journal.",
      instagram: {
        caption:
          "Pre-owned hot tub shopping? Ask these:\n\n1. What was inspected, tested or replaced?\n2. Was it filled and run?\n3. Checked for leaks?\n4. How's the cover?\n5. Warranty in writing?\n\nMore on the journal (link in bio).",
        hashtags: ["#wenatchee", "#preowned", "#hottub", "#usedhottub", "#spa", "#seasonallyliving"],
      },
      gbp: {
        text: "Buying a pre-owned hot tub? Ask what was inspected, tested or replaced, whether it was filled and run, whether it was checked for leaks, how the cover looks, and what the warranty is in writing. Our journal explains why each one matters.",
        cta: "LEARN_MORE",
      },
    },
    status: "published",
    publishAt: "2026-11-12T08:00:00-08:00",
  },
  {
    _id: "post-default-why-we-design-venting-first",
    title: "Why venting comes first when you choose a stove",
    slug: "why-we-design-venting-first",
    tags: ["venting", "hearth"],
    season: "fall",
    heroImage: "seasonally-living/brands/kuma/hero",
    heroAlt: "A Kuma wood stove",
    excerpt: "The stove is the part you'll look at. The venting is the part that decides whether it works. It pays to start there.",
    body: [
      p("The stove is the part you'll look at every evening. The venting is the part that decides whether the stove works at all, whether it's safe, and whether it burns clean. So it pays to look at the venting first."),
      h2("Venting decides which stove fits"),
      p("Every stove has a manufacturer's requirements for the chimney or vent it can use: the size, the type of pipe, how far it has to stay from walls and ceilings, and where it can come out. Your house decides what's possible. A low ceiling, a long run, or a wall that's too close can rule out a stove you love, and it's far better to learn that in the showroom than after delivery day."),
      h2("A rule of thumb worth knowing"),
      p("For a chimney going through a roof, the common rule is the 3-2-10 rule: the top of the chimney should be at least 3 feet above the point where it passes through the roof, and at least 2 feet higher than anything within 10 feet of it. It exists for a reason: height gives a stove its draw, and clearing the roof line keeps wind from pushing smoke back down."),
      h2("What to check first"),
      ...ul([
        "Is there existing venting, and what shape is it in?",
        "If not, what is the cleanest route up and out?",
        "What clearances does the stove you want need, and does the room give them?",
      ]),
      h2("Then the stove"),
      p("Once you know what your house can take, choosing a stove is the fun part. We carry Stûv, Kuma, Morsø and Napoleon."),
      p(`A photo of the room and the spot you're picturing is a good start. Questions? Call the shop at ${PHONE}.`),
    ],
    social: {
      facebook:
        "Why look at the venting before you pick a stove?\n\nBecause the venting decides which stove fits your house, whether it's safe and whether it burns clean. A low ceiling, a long run or a wall that's too close can rule out a stove you love, and it's better to learn that before delivery day.\n\nMore on our journal.",
      instagram: {
        caption:
          "The stove is what you'll look at. The venting decides if it works.\n\nSo start there: ceiling height, the route up and out, clearances to walls. Then choose the stove.\n\nMore on the journal (link in bio).",
        hashtags: ["#wenatchee", "#woodstove", "#venting", "#chimney", "#fireplace", "#seasonallyliving"],
      },
      gbp: {
        text: "Thinking about a wood stove? Start with the venting. It decides which stove fits your house, whether it is safe and whether it burns clean. Check the route and the clearances before you choose.",
        cta: "LEARN_MORE",
      },
    },
    status: "published",
    publishAt: "2026-11-12T08:00:00-08:00",
  },
  // SL-87: Pillar 1 flagship articles. Drafts: hidden until a person flips them (src/content/journal-venting-pillar.ts).
  ...PILLAR_1_DRAFTS,
];
