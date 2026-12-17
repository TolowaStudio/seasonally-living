// SL-88: Pillar 2 flagship, "Cloudy Hot Tub Water: Diagnose It in the Right Order" (/spa-care/cloudy-water).
// Plain data, no imports, so scripts/check-sl-88-cloudy-water.ts can load it under plain node.
//
// Copy rules: general water-care advice only where it is widely true (ranges are the commonly published spa
// ranges and every one points back to the owner's manual and the product label). Nothing about our prices,
// stock or turnaround. `todoConfirm` is never rendered.

export const CLOUDY_WATER_PATH = "/spa-care/cloudy-water";
export const CLOUDY_WATER_PUBLISHED = "2026-12-16";

export const CLOUDY_WATER = {
  slug: "cloudy-water",
  kicker: "Pool & spa care · Water guide",
  title: "Cloudy Hot Tub Water: Diagnose It in the Right Order",
  seo: {
    title: "Cloudy hot tub water: diagnose it in the right order",
    description: "Cloudy hot tub water? Test, check sanitizer, balance pH and alkalinity, clean the filter, then drain only if you must. Free water testing in Wenatchee.",
  },
  lead: "Most cloudy water is fixed by testing first and changing one thing at a time. Here is the order that works, and when to bring a sample to our counter.",
  /** The direct-answer block: the short answer a reader, a search snippet or an AI answer can lift whole. */
  directAnswer: {
    label: "The short answer",
    text: "Cloudy hot tub water is usually low or used-up sanitizer, out-of-range pH or alkalinity, a dirty or worn filter, or water that is simply old. Fix it in this order: test the water, correct the sanitizer, balance pH and alkalinity, clean the filter, and drain and refill only if the water is still cloudy after that. Skipping the test and adding chemicals by guesswork is the most common reason cloudy water stays cloudy.",
  },
  /** The five diagnosis steps, in the order they must appear on the page. */
  steps: [
    {
      id: "test",
      name: "Test the water",
      sees: "Cloudy, hazy or milky water, and you do not yet know why.",
      body: "Test before you add anything. Use fresh test strips or a liquid kit and read sanitizer (chlorine or bromine), pH, total alkalinity and, if your kit has it, calcium hardness. Dip the strip in elbow-deep water away from a jet, and read it in the time the label says. Write the numbers down so you can see what changes. Adding chemicals without a reading is how a small problem becomes a bigger one.",
      bullets: ["Replace strips that are old, damp or sat in a hot garage", "Test before every fix, and again a few hours after", "Our counter can test a water sample for you for free; see the end of this guide"],
    },
    {
      id: "sanitizer",
      name: "Check the sanitizer",
      sees: "Cloudy or dull water, a flat smell, or a slimy film, especially after a busy weekend or a few days without testing.",
      body: "Low sanitizer is the most common cause of cloudy water. Bathers, sweat, lotions and heat use it up faster than most people expect, and cloudy water is often the first sign that bacteria and organic matter are winning. If the reading is below the range your sanitizer's label and spa manual give, bring it up and run the jets with the cover off for the time the label says. If the reading looks fine but the water is cloudy and smells strong, much of the chlorine may be tied up with waste (combined chlorine); a shock treatment, used exactly as the label directs, clears that.",
      bullets: ["Follow the label for dose and wait time before soaking again", "Never mix different sanitizers or add chemicals while anyone is in the tub", "Do not stack products; add one, circulate, and re-test"],
    },
    {
      id: "balance",
      name: "Balance pH and alkalinity",
      sees: "Cloudy water that comes back after shocking, scale on the shell or waterline, or sanitizer that never seems to hold.",
      body: "Sanitizer only works well when the water is balanced. The widely used ranges for spa water are pH 7.2 to 7.8 and total alkalinity 80 to 120 ppm; your spa maker may give different numbers, and the manual wins. Adjust total alkalinity first, because it steadies pH, then adjust pH. High pH and high calcium hardness can make minerals fall out of solution and turn the water milky; low pH can be harsh on skin and equipment. Change one number at a time, circulate, and re-test.",
      bullets: ["Total alkalinity first, then pH", "Make small corrections and re-test rather than one big dose", "Milky water with high pH or hard fill water points to minerals, which a clarifier alone will not fix"],
    },
    {
      id: "filter",
      name: "Clean or replace the filter",
      sees: "Water that stays cloudy even though the chemistry tests fine, weak jets or flow, or a filter that looks gray and matted.",
      body: "The filter is what actually removes the fine particles that cloud water. Rinse it every few weeks and give it a deep clean with a filter cleaner on the schedule in your manual, then let it dry or swap in a clean spare. Filters wear out; a cartridge that is torn, collapsed or still cloudy after cleaning is due for replacement, commonly after a year or two of regular use. Also check that the water level is above the skimmer and the filter is seated right, so water is not bypassing it.",
      bullets: ["Keep a spare cartridge so you can swap and soak", "Never pressure-wash pleats hard; it damages them", "A clarifier can help the filter catch fine particles once chemistry and filter are right"],
    },
    {
      id: "drain",
      name: "Drain and refill, only if you need to",
      sees: "Cloudy, foamy or smelly water that did not clear after the first four steps, or water that is several months old.",
      body: "Hot tub water does not last forever. As dissolved solids build up, sanitizer has less effect and balanced numbers stop holding. Many manufacturers suggest a drain and refill roughly every three to four months with regular use, and your manual may say differently. If you have tested, sanitized, balanced and cleaned the filter and the water is still cloudy, or it keeps going cloudy again within days, start fresh. While the tub is empty, clean the shell and rinse or replace the filter, and follow your manual for turning the heater off and on.",
      bullets: ["Turn off power to the tub before draining, per your manual", "Refill, then balance and sanitize before the first soak", "If the fresh water clouds quickly, call us; it may be the equipment or the fill water"],
    },
  ],
  /** Quick lookup: what you see -> most likely cause -> the step that fixes it. */
  lookup: [
    { sees: "Hazy, dull water that smells flat or strong", cause: "Low or used-up sanitizer", step: "sanitizer" },
    { sees: "Milky water, or scale on the shell", cause: "High pH, high alkalinity or hard water", step: "balance" },
    { sees: "Cloudy even though the numbers look right", cause: "Dirty, worn or bypassed filter", step: "filter" },
    { sees: "Cloudy again within days of fixing it", cause: "Old water with too many dissolved solids", step: "drain" },
    { sees: "You are not sure which of these it is", cause: "Unknown until it is measured", step: "test" },
  ],
  faqs: [
    { q: "Why is my hot tub water cloudy?", a: "The usual causes are low or used-up sanitizer, pH or alkalinity out of range, a dirty or worn filter, or old water with too many dissolved solids. Test the water first so you know which one it is, then fix them in order: sanitizer, balance, filter, and drain and refill last." },
    { q: "How long does it take for cloudy hot tub water to clear?", a: "Water that is cloudy from low sanitizer or a dirty filter often clears within a day or so once it is fixed and the pump has been running. Water that is clouded by minerals or age can take longer, or may need a drain and refill. Keep the jets running and re-test rather than adding more chemicals." },
    { q: "Should I shock a cloudy hot tub?", a: "Often yes, if the test shows low sanitizer or the water smells strong, because shock clears waste that ties up your chlorine. Use the product exactly as its label says, keep the cover off while it works, and wait the stated time before soaking. Do not shock before you have tested; if pH is far out of range, balance it first." },
    { q: "Can I just add clarifier to fix cloudy water?", a: "Clarifier helps the filter catch very fine particles, but it does not fix low sanitizer, bad pH or a dirty filter. Use it after testing, sanitizing, balancing and cleaning the filter, not instead of them." },
    { q: "When should I drain and refill a hot tub?", a: "Many manufacturers suggest roughly every three to four months with regular use, and sooner if the water stays cloudy, foamy or smelly after you have corrected the chemistry and cleaned the filter. Your owner's manual has the schedule for your spa." },
    { q: "Is cloudy hot tub water safe to soak in?", a: "It is best not to. Cloudy water often means the sanitizer is not keeping up, so bacteria can grow. Fix the water and test it before you soak again." },
    { q: "Can I get my hot tub water tested for free in Wenatchee?", a: "Yes, water testing at the counter is free. Bring a water sample to the counter at Seasonally Living in Wenatchee and we will test it and tell you what to do, in order. Fill a clean bottle from elbow depth, not from the surface." },
  ],
  counter: {
    kicker: "At the counter",
    title: "Bring us a water sample. We test it free.",
    body: "Fill a clean bottle with a water sample from elbow depth, bring it to the showroom, and we will test it and give you the fixes in the same order as this guide, so you only buy what the water needs.",
    cta: "Ask a water question",
  },
  todoConfirm: [
    "Confirm free water testing is still offered at the counter, and any limits (sample size, hours)",
    "Shop's own recommended sanitizer targets and drain interval for the spas sold",
  ],
} as const;

export type CloudyStepId = (typeof CLOUDY_WATER.steps)[number]["id"];

/** Article JSON-LD. `url` and `image` are absolute; built here so the check can inspect it without Next. */
export function cloudyArticleJsonLd(o: { url: string; image?: string; publisherName: string; publisherId: string; modified?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: CLOUDY_WATER.title,
    description: CLOUDY_WATER.seo.description,
    mainEntityOfPage: { "@type": "WebPage", "@id": o.url },
    url: o.url,
    image: o.image ? [o.image] : undefined,
    datePublished: CLOUDY_WATER_PUBLISHED,
    dateModified: o.modified ?? CLOUDY_WATER_PUBLISHED,
    inLanguage: "en-US",
    author: { "@type": "Organization", name: o.publisherName, "@id": o.publisherId },
    publisher: { "@type": "Organization", name: o.publisherName, "@id": o.publisherId },
    articleSection: "Hot tub water care",
  };
}
