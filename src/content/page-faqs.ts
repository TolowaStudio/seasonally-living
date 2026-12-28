// SL-85: FAQ blocks for the core pages. One list per page feeds BOTH the visible <details> block and the
// FAQPage JSON-LD (src/components/FaqSection.tsx), so the schema can never say more than the page does.
// Every answer restates something the page copy (src/content/pages.ts, settings.ts) already says.
// Anything unconfirmed (warranty terms, financing, prices, model lineup beyond the pages) stays OUT.
// Tokens, filled from siteSettings at render time: {{phone}}, {{address}}, {{hours}}.
// No imports: plain-node check scripts load this file.

export type PageFaq = { q: string; a: string };

export type PageFaqBlock = { kicker: string; title: string; items: PageFaq[] };

export const FAQ_TOKENS = ["{{phone}}", "{{address}}", "{{hours}}"] as const;

export type FaqContact = { phone: string; address: string; hours: string };

/** Fills {{phone}} / {{address}} / {{hours}}. Replacer functions, so "$" in a value is never read as a pattern. */
export function fillFaqTokens(text: string, c: FaqContact): string {
  return text.replaceAll("{{phone}}", () => c.phone).replaceAll("{{address}}", () => c.address).replaceAll("{{hours}}", () => c.hours);
}

/** Core pages that carry a FAQ block (the routes that already had one: /venting, /pre-owned/sell, /areas/*, keep theirs). */
export const FAQ_PAGE_IDS = ["/", "/hot-tubs", "/swim-spas", "/saunas", "/pre-owned", "/pools", "/spa-care", "/fireplaces", "/service", "/visit"] as const;

export const PAGE_FAQS: Record<string, PageFaqBlock> = {
  "/": {
    kicker: "Questions",
    title: "Quick answers about the showroom.",
    items: [
      { q: "Where is Seasonally Living and when are you open?", a: "We're at {{address}}, next to Home Depot. Hours: {{hours}}. No appointment needed, just walk in." },
      { q: "What do you sell?", a: "Cal Spas hot tubs and swim spas, pre-owned spas, swimming pool installation, pool and spa chemicals, Stûv, Kuma and Morsø wood stoves, Napoleon gas and electric fireplaces, inserts, and venting. Our own crew installs it." },
      { q: "Can I try a hot tub before I buy one?", a: "Yes. Cal Spas models are filled and running in the showroom, so you can sit in them. No appointment needed. Bring a swimsuit if you like." },
      { q: "Do you deliver and install?", a: "Yes. Our crew delivers, places and starts up spas, and installs stoves, inserts and venting. We don't run new electrical wiring for a spa; hook-up or disconnect is an add-on only when the right circuit is already in place." },
      { q: "Which towns do you serve?", a: "Wenatchee, East Wenatchee, Leavenworth, Chelan, Cashmere and Manson." },
      { q: "Do you service what you sell?", a: "Yes. We do venting inspections and installs, and hot tub start-ups, repairs, water care help and winterizing, for the tubs we sell and many we don't." },
    ],
  },
  "/hot-tubs": {
    kicker: "Questions",
    title: "Buying a Cal Spas hot tub in Wenatchee.",
    items: [
      { q: "Can I sit in a hot tub at the showroom before I buy?", a: "Yes. Models are filled and running at the showroom, so you can try a few. No appointment needed. Bring a swimsuit if you like, and call {{phone}} first if you want to try a certain model." },
      { q: "Are you an official Cal Spas dealer?", a: "Yes. Seasonally Living is an official Cal Spas dealer in Wenatchee." },
      { q: "How many seats do I need?", a: "Compact tubs seat two to four and are easy to place on a deck or patio. Full-size tubs seat five to seven with a lounger. Hydrotherapy tubs have targeted jet seats for backs, shoulders and feet. We'll match seats, jets and size to how you'll actually use it." },
      { q: "Do you deliver and set up the tub?", a: "Yes. Our crew handles pad and access planning, delivery, placement and start-up, then walks you through water care, filters and settings." },
      { q: "Do you do the electrical hook-up?", a: "We don't run new electrical wiring. Spa hook-up or disconnect is an add-on only when the right circuit is already in place, so plan the circuit with your electrician." },
      { q: "Do you sell pre-owned hot tubs, and will you take mine in trade?", a: "Yes to both. Trade-ins come back through our shop, get inspected and repaired, and go up in the pre-owned gallery. Ask about trading yours in toward a new Cal Spas tub or a pre-owned one." },
      { q: "Do you service hot tubs?", a: "Yes: start-ups, repairs, water care help and winterizing, for the tubs we sell and many we don't. Call {{phone}}." },
    ],
  },
  "/swim-spas": {
    kicker: "Questions",
    title: "Swim spa questions, answered.",
    items: [
      { q: "What is the difference between the Swim Pro and the Swim Pro X?", a: "The Swim Pro is for families, light swimmers and anyone who wants low-impact exercise, with a smooth, steady current and seats for a soak. The Swim Pro X is for serious swimmers: more power, more control and a deeper channel for full-body movement." },
      { q: "Can I swim in one all year?", a: "Yes. A swim spa gives you an adjustable current to swim against, plus warm water and jets for recovery, in the backyard." },
      { q: "How is a swim spa different from a pool?", a: "It takes a fraction of the space, the permit work and the upkeep of an in-ground pool, and it doubles as a hot tub. If you want a full in-ground pool instead, we install those too." },
      { q: "Can I try one before I buy?", a: "Over the winter we do dry consults: sizing, placement, delivery and what your site needs for power. Wet tests run April through September, and the waitlist opens in February." },
      { q: "Do you deliver, and who does the electrical?", a: "Our crew delivers and places the spa. We don't run new electrical wiring; hook-up or disconnect is an add-on only when the right circuit is already in place, so plan power with your electrician." },
    ],
  },
  "/saunas": {
    kicker: "Questions",
    title: "Saunas and red light, answered.",
    items: [
      { q: "Which saunas do you carry?", a: "Cal Spas Cal Saunas: the Solara outdoor infrared sauna and the Solara-3 indoor infrared sauna, both 3-person and built in Canadian Hemlock, plus Cal Aura red-light therapy panels." },
      { q: "What is red light therapy, and does it work with the sauna?", a: "Cal Aura DuoTherapy panels mount inside either sauna and add red and near-infrared light after your heat session." },
      { q: "Can I put a sauna next to a hot tub?", a: "Yes. Many customers plan sauna heat beside a Cal Spas hot tub. We coordinate delivery, electrical and placement so everything lands ready to use." },
      { q: "Do you handle delivery and power?", a: "We help size placement, power and delivery with you so the install stays easy. Stop in or call and we'll talk through your site." },
      { q: "Can I see one before I decide?", a: "Come by the showroom, {{address}}, and we'll go through the models with you. Hours: {{hours}}. No appointment needed. If there's a certain model you want to see, call {{phone}} first." },
    ],
  },
  "/pre-owned": {
    kicker: "Questions",
    title: "Buying a pre-owned hot tub.",
    items: [
      { q: "Where do your pre-owned hot tubs come from?", a: "Trade-ins. They reach the floor as customers upgrade, and each one goes through our shop first." },
      { q: "What do you check before a used tub is listed?", a: "Our techs check pumps, heater, controls, jets and shell before anything is listed. Worn parts are replaced, lines are flushed and the tub is cleaned and sanitized." },
      { q: "Do you deliver a pre-owned spa?", a: "Yes. Our crew delivers, places and starts it up like a new tub. We don't run new electrical wiring; hook-up is an add-on only when the right circuit is already in place." },
      { q: "How do I hear about new arrivals first?", a: "Get on the arrival alert list. Pre-owned spas move fast, especially in winter, and the alert is the best way to see new tubs first." },
      { q: "Can I trade in or sell my old hot tub?", a: "Yes. We look at used hot tubs, give you a straight number and haul the old tub away. You can sell it or put its value toward a new Cal Spas tub or a pre-owned spa. Start on our Sell or trade in page." },
      { q: "Who do I call with questions about a spa?", a: "Call the shop at {{phone}}. Hours: {{hours}}." },
    ],
  },
  "/pools": {
    kicker: "Questions",
    title: "Swimming pool installation questions.",
    items: [
      { q: "Do you install swimming pools?", a: "Yes. Our own crew installs in-ground swimming pools, along with the decking and surround, from the first consult to the first swim." },
      { q: "When should I start planning?", a: "Winter. Design and permits happen over the winter, so the dig can start once the ground thaws. Getting on the spring install list now starts that conversation." },
      { q: "Who is a pool install a good fit for?", a: "Most of our pool clients own their land, want to swim within the year and want one accountable crew from design to the first swim." },
      { q: "Can I add a hot tub or swim spa?", a: "Yes. Add a Cal Spas hot tub or swim spa to the plan and we'll set it up alongside the pool." },
      { q: "Do you sell pool chemicals?", a: "Yes. Pool and spa chemicals, filters, cover lifters, steps and handrails are at the showroom. See Pool & Spa Care." },
    ],
  },
  "/spa-care": {
    kicker: "Questions",
    title: "Pool and spa water care, answered.",
    items: [
      { q: "What pool and spa supplies do you carry?", a: "Pool chemicals (sanitizers, shock, balancers and clarifiers), spa chemicals for hot tubs and swim spas, replacement filters, and accessories such as steps, cover lifters and handrails." },
      { q: "Can I get replacement filters for a tub I didn't buy from you?", a: "Often, yes. We carry replacement filters for the tubs we sell and many we don't. Call {{phone}} or bring the old filter by the showroom." },
      { q: "What can I bring in if my water is cloudy or foamy?", a: "Bring your questions about cloudy water, foam or a filter that won't stay clean, and we'll help you sort it out at the counter." },
      { q: "Can you have my order ready when I arrive?", a: "Yes. Call ahead on {{phone}} and we'll have your order ready at the counter at {{address}}." },
      { q: "Do you service hot tubs, and winterize them?", a: "Yes: start-ups, repairs, winterizing, and seasonal open and close for second homes around Chelan and Leavenworth." },
      { q: "When are you open for supplies?", a: "The showroom hours are {{hours}}." },
    ],
  },
  "/fireplaces": {
    kicker: "Questions",
    title: "Stoves, fireplaces and inserts, answered.",
    items: [
      { q: "Which fireplace and stove brands do you carry?", a: "Wood stoves and inserts from Stûv, Kuma and Morsø; gas and electric fireplaces from Napoleon; plus other makers by fuel, including Pacific Energy, Regency, Breckwell, Majestic, Superior and Mendota. Model availability varies, so ask what's on the floor and what can be ordered." },
      { q: "Wood, gas or electric: which is right for me?", a: "Wood gives real heat and a fire you can watch. Gas gives instant flame and heat on burn-ban days. Electric needs no venting. Pellet stoves cycle with a thermostat. We'll fit the fuel to your room and how you use it." },
      { q: "Will I be able to use my stove on a burn-ban day?", a: "It depends on the appliance. Stage 1 burn bans stop uncertified stoves and Stage 2 stops nearly all burning. We'll walk you through which appliances are certified and what that means for your winter." },
      { q: "Do you install the venting too?", a: "Yes. We size the venting to the appliance and your home, handle the permit, and our crew installs the stove and venting, then lights the first fire with you." },
      { q: "Can I turn my open fireplace into a heater?", a: "Yes. A wood, gas or electric insert fits an existing fireplace, vented properly. We fit the insert and the venting." },
      { q: "Can I see one burning?", a: "Yes. Walk in Tuesday to Saturday, 10 to 4, at {{address}}, no appointment needed. If you want to see a certain model lit, call {{phone}} first. Bring a photo of the room." },
    ],
  },
  "/service": {
    kicker: "Questions",
    title: "Fireplace, stove and hot tub service, answered.",
    items: [
      { q: "What do you service?", a: "Venting design and installs, venting inspections, insert installs, and hot tub start-ups, repairs, water care help and winterizing." },
      { q: "Do you service hot tubs you didn't sell?", a: "Yes, for many of them. We service the tubs we sell and many we don't." },
      { q: "When should I book a venting inspection?", a: "Before you buy or sell a home, add an insert, or light the first fire of the season. Inspections fill up fast once the first cold snap hits, so get on the fall schedule early." },
      { q: "Which venting brands do you carry?", a: "DuraVent, Selkirk, AmeriVent and Excel, with common pipe, caps and fittings on the shelf. HeatFab is by special order." },
      { q: "Do you open and close second homes?", a: "Yes. For second homes around Chelan and Leavenworth, we open in spring and close down in fall." },
      { q: "How do I request service?", a: "Use Request service on this page, or call {{phone}}. Hours: {{hours}}." },
    ],
  },
  "/visit": {
    kicker: "Questions",
    title: "Before you visit.",
    items: [
      { q: "Where is the showroom?", a: "{{address}}, next to Home Depot." },
      { q: "What are your hours?", a: "The showroom hours are {{hours}}." },
      { q: "Do I need an appointment?", a: "No. Walk in any time we're open, Tuesday to Saturday, 10 to 4. If you'd like to see a certain model or have someone set time aside for you, call {{phone}} first." },
      { q: "What can I do on a visit?", a: "Sit in a running Cal Spas hot tub, see a stove burning, browse pre-owned spas, and pick up pool and spa chemicals." },
      { q: "How do I reach you?", a: "Call {{phone}}, or use the form on this page." },
    ],
  },
};
