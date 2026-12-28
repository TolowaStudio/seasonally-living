/**
 * SL-136: wording that made customers think a showroom visit needs an appointment, and what replaced it.
 * Sanity was seeded from the old code defaults, so a stored copy would override the new ones. The Sanity
 * reads swap any string that equals a retired one; wording written fresh in the Studio is left alone.
 * No imports: plain-node check scripts load this file.
 */
export const RETIRED_COPY: ReadonlyMap<string, string> = new Map([
  [
    "Closed (appointments welcome)",
    "Closed (call us to arrange a visit)",
  ],
  [
    "Book a showroom visit",
    "Visit the showroom",
  ],
  [
    "Book a venting consult",
    "Ask about venting",
  ],
  [
    "Book a visit",
    "Visit the showroom",
  ],
  [
    "Book a try-out",
    "Come try a hot tub",
  ],
  [
    "Book a sauna consult",
    "Ask about saunas",
  ],
  [
    "Book a swim spa consult",
    "Ask about swim spas",
  ],
  [
    "Book a fireplace consult",
    "See fireplaces in person",
  ],
  [
    "Book a stove consult",
    "See wood stoves in person",
  ],
  [
    "The fastest way to choose a tub is to try a few. Book a time and we'll have them warm.",
    "The fastest way to choose a tub is to try a few. Walk in Tuesday to Saturday, 10 to 4, no appointment needed.",
  ],
  [
    "Cal Spas Solara outdoor and Solara-3 indoor infrared saunas and Cal Aura red-light therapy at Seasonally Living in Wenatchee. Book a showroom consult.",
    "Cal Spas Solara outdoor and Solara-3 indoor infrared saunas and Cal Aura red-light therapy at Seasonally Living in Wenatchee. Stop in or call.",
  ],
  [
    "Book a dry consult and you'll be first on the wet-test list.",
    "Tell us about your yard now and you'll be first on the wet-test list.",
  ],
  [
    "Book a fireplace consult and we'll have one lit when you arrive. Bring a photo of the room.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Want to see a certain model lit? Call ahead and we'll have it ready. Bring a photo of the room.",
  ],
  [
    "The showroom is open Tuesday to Saturday, 10 to 4. Sundays and Mondays by appointment.",
    "Tuesday to Saturday, 10 to 4, just walk in. For a Sunday or Monday, give us a call.",
  ],
  [
    "Visit Seasonally Living at 1407 Maiden Ln, Wenatchee (next to Home Depot). Book a hot tub try-out, fireplace consult or service visit.",
    "Visit Seasonally Living at 1407 Maiden Ln, Wenatchee, next to Home Depot. Walk in Tuesday to Saturday, 10 to 4. No appointment needed.",
  ],
  [
    "Book a visit or consult.",
    "Come see us. No appointment needed.",
  ],
  [
    "Tell us what you're thinking about and when works. We'll confirm within one business day and have the right models running when you arrive.",
    "Walk in Tuesday to Saturday, 10 to 4, next to Home Depot. Have a question first? Call the showroom or send us a message.",
  ],
  [
    "Tell us when you can come by and we'll have a few tubs warm. We reply within one business day.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. We're next to Home Depot. Have a question first? Send it here and we'll reply within one business day.",
  ],
  [
    "Send a photo of your fireplace if you have one. We'll call or email within one business day.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Bring a photo of your fireplace if you have one. Have a question first? Send it here and we'll call or email within one business day.",
  ],
  [
    "Tell us about the room and any existing fireplace. We'll call or email within one business day.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Have a question first? Tell us about the room and any existing fireplace, and we'll call or email within one business day.",
  ],
  [
    "Cal Spas Swim Pro and Swim Pro X swim spas in Wenatchee. Book a dry consult now; wet tests open in spring.",
    "Cal Spas Swim Pro and Swim Pro X swim spas in Wenatchee. Plan yours with us now; wet tests open in spring.",
  ],
  [
    "Book a visit and we will have a few models warm when you arrive. Already own a tub? Ask us about winter service.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Already own a tub? Ask us about winter service.",
  ],
  [
    "Book a fireplace consult and bring a photo of the room. We will walk you through the options, including what keeps working on a burn-ban day.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Bring a photo of the room. We will walk you through the options, including what keeps working on a burn-ban day.",
  ],
  [
    "Book a visit and tell us what you are after. We will tell you what is in the shop and what is coming.",
    "Walk in Tuesday to Saturday, 10 to 4, no appointment needed. Tell us what you are after. We will tell you what is in the shop and what is coming.",
  ],
  [
    "1407 Maiden Ln, Wenatchee, WA 98801, next to Home Depot. We're open Tuesday to Saturday, 10am to 4pm, and appointments are welcome on Sunday and Monday.",
    "1407 Maiden Ln, Wenatchee, WA 98801, next to Home Depot. Walk in Tuesday to Saturday, 10am to 4pm, no appointment needed. For a Sunday or Monday, call us to arrange a visit.",
  ],
  [
    "Yes. We keep Cal Spas models filled and running in the showroom, so you can sit in one. Booking a try-out ahead lets us have the right models ready.",
    "Yes. We keep Cal Spas models filled and running in the showroom, so you can sit in one. No appointment needed. If you want to try a certain model, call ahead and we'll have it ready.",
  ],
]);

/** Deep copy of `v` with every retired string replaced by its current wording. */
export function withCurrentCopy<T>(v: T): T {
  if (typeof v === "string") return (RETIRED_COPY.get(v.trim()) ?? v) as T;
  if (Array.isArray(v)) return v.map(withCurrentCopy) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withCurrentCopy(x)])) as T;
  return v;
}
