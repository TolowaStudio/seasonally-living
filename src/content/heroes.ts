// Cinematic hero art for each main section (TS-5055).
//
// Set in code on purpose: Sanity page documents carry older hero images (some of them stock shot far from
// central Washington), and this art must win over them until a Studio field takes it over.
// Most frames were generated with scripts/generate-heroes.mjs (prompts in that file) and are hosted on Cloudinary
// as seasonally-living/hero/<slug>. The /saunas frames use official Cal Saunas manufacturer photos (same pipeline,
// no AI). They show the kind of home and evening we want to invite people into; alt text never presents generated
// art as a real customer's home or a real install.

export type HeroArt = {
  /** 16:9 frame for wide screens. */
  image: string;
  /** 9:16 frame for phones. */
  phone: string;
  alt: string;
  /** object-position for each frame, when the subject is off centre. */
  position?: string;
  phonePosition?: string;
  /**
   * Living hero loop (SL-134): base path of a silent loop in public/hero/video/, written by scripts/hero-videos.sh.
   * It plays over the still (which stays the LCP element and the no-JS fallback); see src/components/HeroVideo.tsx.
   */
  video?: string;
};

const H = "seasonally-living/hero/";
const V = "/hero/video/"; // living loops (SL-134), written by scripts/hero-videos.sh
const art = (slug: string, alt: string, position?: string, phonePosition?: string, video?: string): HeroArt => ({
  image: H + slug,
  phone: H + slug + "-phone",
  alt,
  position,
  phonePosition,
  ...(video ? { video: V + video } : {}),
});

export const HERO_ART: Record<string, HeroArt> = {
  "/": art("home", "A mountain-modern home above the Columbia River at dusk, a fire glowing inside and a hot tub steaming on the deck, orchards on the slope below", undefined, undefined, "hot-tub-steam"),
  "/fireplaces": art("fireplaces", "A wood stove burning in a great room, with a winter view over orchards and the Columbia River valley at blue hour", undefined, undefined, "fireplace"),
  "/saunas": art(
    "saunas",
    "A Cal Saunas Solara outdoor infrared sauna on a stone patio in a garden",
    "center 45%",
    "center 40%",
  ),
  "/fireplaces/gas": art("fireplaces-gas-electric", "A linear gas fireplace in a modern living room, the Wenatchee Valley at dusk through the windows"),
  "/fireplaces/electric": art("fireplaces-gas-electric", "An electric fireplace glowing in a mantel, evening light through the windows over the Wenatchee Valley"),
  "/service": art("service", "A stone chimney with a steel cap and a thin wisp of wood smoke over a snowy roof at dusk", undefined, undefined, "chimney-smoke"),
  "/venting": art("service", "Evening light over a snowy roofline and a clean chimney stack — atmosphere only, not a parts diagram", undefined, undefined, "chimney-smoke"),
  "/hearth-supplies": art("hearth-supplies", "A fire in a cast-iron stove beside a stack of split wood and a pair of leather gloves"),
  "/hot-tubs": art("hot-tubs-calspas", "A new hot tub with a marbled silver shell and a lit waterfall, steaming on a snowy cedar deck above orchards and the Columbia River at winter twilight", undefined, undefined, "hot-tub-steam"),
  "/swim-spas": art("swim-spas", "A swim spa set into a stone terrace above a lake and golden hills on a summer evening"),
  "/pre-owned": art("pre-owned", "A hot tub on a backyard patio under an apple tree, the valley hills glowing gold behind"),
  "/pre-owned/inspection-checklist": art("pre-owned", "A hot tub on a backyard patio under an apple tree, the valley hills glowing gold behind"),
  "/pre-owned/sell": art("pre-owned", "A hot tub on a backyard patio under an apple tree, the valley hills glowing gold behind"),
  "/pools": art("pools", "A pool glowing at blue hour beside a modern home, the valley and sagebrush hills behind", undefined, undefined, "pool-ripple"),
  "/spa-care": art("spa-care", "Clear hot tub water rippling in warm evening light, steam rising"),
  "/builders": art("builders", "A newly finished contemporary home in the hills at dusk, a fireplace glowing through the glass and a hot tub on the lower terrace"),
  "/about": art("about", "The Wenatchee Valley at golden hour in spring: orchards in bloom, balsamroot on the hillside and the Columbia River below the Cascades"),
  "/visit": art("visit", "An orchard road in autumn colour leading toward the Wenatchee hills in evening light"),
};

/** Area pages (Chelan, Leavenworth, ...) share the valley frame. */
export const AREA_ART: HeroArt = HERO_ART["/about"];

/** Paths whose first screen is a full-bleed photograph, so the header starts transparent over it. */
export const opensOnPhoto = (path: string) =>
  path in HERO_ART || (path.startsWith("/fireplaces/") && path.split("/").length === 3) || /^\/areas\/[^/]+$/.test(path);

/**
 * Homepage hero copy: feeling first, then the trade (Jake, 2026-12-02). The proof line from TS-4999 (forty years,
 * hearth and venting, Cal Spas) moves into the lead, so the positioning holds. Lives in code beside the art until
 * the Studio's home document gets a cinematic hero field.
 */
export const HOME_HERO = {
  kicker: "Wenatchee Valley · Since",
  title: { before: "Evenings worth ", emphasis: "coming home to." },
  lead:
    "Fire in the stove, warm water on the deck, the hills going violet. For more than forty years we've helped valley homes get there: stoves and venting done right, and Cal Spas hot tubs, installed by our own crew.",
} as const;

/** The three ways in, under the homepage hero: fire, water, and pre-owned. */
export const HOME_DOORS = [
  { href: "/fireplaces", kicker: "Fire", title: "Stoves, inserts & venting", body: "Wood, gas and electric, fitted to your room and vented by our own crew.", art: HERO_ART["/fireplaces"] },
  { href: "/hot-tubs", kicker: "Water", title: "Cal Spas hot tubs", body: "Sit in a running tub at the showroom before you decide.", art: HERO_ART["/hot-tubs"] },
  { href: "/pre-owned", kicker: "Pre-owned", title: "A great tub, for less", body: "Trade-ins inspected and repaired in our own shop. Call for pricing on what's on the floor.", art: HERO_ART["/pre-owned"] },
] as const;
