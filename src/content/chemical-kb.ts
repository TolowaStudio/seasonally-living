// SL-71: structured knowledge base behind the /spa-care Q&A widget (educational, not e-commerce).
// Every answer the widget gives is built from these entries and cites them. Nothing is generated.
// Add carried-line product sheets as entries with `line` set (brand/product) so answers can name them.
// Never state a dose, mix or price here: doses depend on the product label and the spa/pool maker's manual.

export type ChemicalKbEntry = {
  id: string;
  title: string;
  /** Short plain-language answer, 1-3 sentences. */
  answer: string;
  /** Extra detail shown under the answer. */
  points?: string[];
  /** Words and phrases a visitor might use. Matched against the question. */
  keywords: string[];
  /** Brand or product line this entry is about, when it is a product sheet. Empty for general water care. */
  line?: string;
  /** Where the content comes from, shown as the citation. */
  source: string;
};

// Honest label: these entries are general water-care guidance, not yet reviewed by Seasonally Living staff
// and not taken from a specific carried product sheet. Replace with the real sheet per entry once staff supply them.
export const KB_SOURCE_GENERAL = "General water-care guidance (not yet reviewed by Seasonally Living staff; follow your product label and your spa or pool manual)";

export const CHEMICAL_KB: ChemicalKbEntry[] = [
  {
    id: "bromine",
    title: "Bromine",
    answer: "Bromine is a sanitizer popular for hot tubs and swim spas. It stays active at higher water temperatures and has a milder smell than chlorine, so many spa owners prefer it.",
    points: [
      "It usually comes as tablets in a floating dispenser or in-line feeder, or as granules with a bromide bank.",
      "It is less suited to outdoor pools in strong sun, because sunlight burns it off quickly.",
      "Use the dose on your product label and in your spa manual. Do not switch between bromine and chlorine without draining or asking us first.",
    ],
    keywords: ["bromine", "brominating", "bromide", "bromine tablets", "what is bromine", "use bromine for", "bromine for", "hot tub sanitizer"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "chlorine",
    title: "Chlorine",
    answer: "Chlorine is the most common pool sanitizer and also works in spas. It kills bacteria quickly and is easy to find and measure.",
    points: [
      "It comes as granules, tablets, or liquid. Pool tablets are often stabilized; spa-specific granules are quick-dissolving.",
      "It works fast but is used up quickly in hot water, so spas need more frequent testing.",
      "A strong chemical smell usually means used-up chlorine (chloramines), not too much. Ask us before adding more.",
    ],
    keywords: ["chlorine", "chlorinating", "dichlor", "trichlor", "chlorine tablets", "bleach", "what is chlorine", "use chlorine for"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "chlorine-vs-bromine",
    title: "Chlorine vs. bromine",
    answer: "Chlorine works fast, costs less and suits pools and spas. Bromine holds up better in hot water and smells milder, so it is a common hot tub choice.",
    points: [
      "Hot tub or swim spa that runs warm all year: bromine is a common pick.",
      "Outdoor pool in strong sun: chlorine, usually with a stabilizer, is the usual pick.",
      "Chlorine is easier to switch away from. Moving to or from bromine is best done with a drain and refill, or with a staff check at the counter.",
      "Your spa maker's manual may require one or the other. Check it first.",
    ],
    keywords: ["chlorine vs bromine", "bromine vs chlorine", "chlorine or bromine", "bromine or chlorine", "difference between chlorine and bromine", "chlorine versus bromine", "bromine versus chlorine", "switch to bromine", "switch to chlorine", "switching to bromine", "switching to chlorine", "bromine instead of chlorine", "chlorine instead of bromine"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "uv",
    title: "UV sanitizing",
    answer: "A UV system shines ultraviolet light on the water as it passes through a lamp, which breaks down bacteria and other germs. It lowers how much chemical sanitizer you need but does not replace it.",
    points: [
      "UV only treats water as it passes the lamp. A small amount of sanitizer is still needed to protect the rest of the water.",
      "The lamp wears out and needs replacing on a schedule (see your system's manual).",
      "Some spas include UV or have it as an add-on. Ask us what your spa supports.",
    ],
    keywords: ["uv", "ultraviolet", "uv light", "uv sanitizer", "uv sanitizing", "uv system", "uv lamp", "uv sterilizer", "what does uv do"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "ozone",
    title: "Ozone",
    answer: "An ozone generator adds ozone to the water, which breaks down organic matter and helps the sanitizer work. Like UV, it reduces the sanitizer you need but does not replace it.",
    points: ["Ozone is made inside the spa's plumbing and does not stay in the water, so a small amount of sanitizer is still needed.", "Ask us if your spa has an ozone unit and whether it needs service."],
    keywords: ["ozone", "ozonator", "ozone generator", "o3", "what does ozone do"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "mineral",
    title: "Mineral and salt systems",
    answer: "Mineral cartridges and salt systems cut how much chlorine or bromine you add, but they work alongside a sanitizer. They do not replace regular testing.",
    points: ["Salt systems make chlorine from salt in the water. Check that your equipment is rated for salt first.", "Mineral cartridges need replacing on a schedule set by the maker."],
    keywords: ["mineral", "minerals", "salt", "salt water", "saltwater", "salt system", "mineral cartridge", "nature2", "frog"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "shock",
    title: "Shock (oxidizer)",
    answer: "Shock is a dose of oxidizer that breaks down the buildup that makes water cloudy or smelly and restores your sanitizer's strength. Spa owners usually shock on a regular schedule and after heavy use.",
    points: ["Chlorine shock and non-chlorine (oxygen) shock are different products. Use the one that suits your sanitizer.", "Follow the label dose and keep the cover open while it works."],
    keywords: ["shock", "shocking", "oxidizer", "non-chlorine shock", "oxygen shock", "super chlorinate", "mps"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "ph-alkalinity",
    title: "pH and total alkalinity",
    answer: "pH and total alkalinity keep water comfortable and let the sanitizer work. The widely used ranges are pH 7.2 to 7.8 and total alkalinity 80 to 120 ppm.",
    points: [
      "Fix alkalinity first, then pH, because alkalinity steadies pH.",
      "'pH up' and 'pH down' (and alkalinity increaser) are the usual balancers. Add them in small doses and re-test.",
      "Sanitizer targets depend on the product and your spa's maker, so follow your manual and the label.",
    ],
    keywords: ["ph", "alkalinity", "total alkalinity", "ph up", "ph down", "ph increaser", "ph decreaser", "balance", "balancer", "balancers", "water balance", "ppm", "test strips", "testing", "how often test"],
    source: "Seasonally Living winter hot tub care guide; general water-care ranges",
  },
  {
    id: "cloudy-water",
    title: "Cloudy water",
    answer: "Cloudy water usually means low sanitizer, out-of-range pH or alkalinity, or a dirty filter. Test first, balance, shock if needed, and clean the filter.",
    points: ["A clarifier can help tiny particles clump so the filter catches them.", "If it stays cloudy after balancing and cleaning the filter, bring a water sample to the counter."],
    keywords: ["cloudy", "cloudy water", "milky", "murky", "hazy", "clarifier", "clear water", "green water", "green"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "foam",
    title: "Foamy water",
    answer: "Foam usually comes from body oils, lotions, detergents or low calcium hardness. A defoamer clears it fast, but the lasting fix is to shower before soaking and keep the filter clean.",
    points: ["If it keeps coming back, the water may be due for a drain and refill."],
    keywords: ["foam", "foamy", "bubbles", "defoamer", "suds", "frothy"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "filters",
    title: "Filters and filter cleaning",
    answer: "A clean filter is one of the biggest things you can do for clear water. Rinse cartridges regularly, deep-clean them with a filter cleaner on a schedule, and replace them when they stop coming clean.",
    points: ["For the right replacement, bring the old filter or the model number to the counter."],
    keywords: ["filter", "filters", "filter cleaner", "cartridge", "cartridges", "clean filter", "replace filter", "filter won't stay clean"],
    source: KB_SOURCE_GENERAL,
  },
  {
    id: "mixing-safety",
    title: "Safe handling and mixing",
    answer: "Never mix different chemicals together, and never add one product on top of another in a dispenser. Keep each in its own container, closed, cool and out of reach of children and pets.",
    points: ["Add chemicals to water, never water to chemicals, and follow each label's directions.", "Chlorine and bromine products should not be mixed with each other, or with acids, in storage or in use.", "If you think you've made a mix, move away from the fumes and call Poison Control (1-800-222-1222). In an emergency call 911."],
    keywords: ["mix", "mixing", "together", "safe", "safety", "store", "storage", "handling", "danger", "dangerous", "poison", "fumes"],
    source: KB_SOURCE_GENERAL,
  },
];
