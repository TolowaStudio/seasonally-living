// Draft privacy policy text (TOL-3359). Client-facing wording: Jeramey approves it before this goes live.
// Every statement describes what the code does today. If a tag, form or vendor changes, change this file too.

export const PRIVACY_UPDATED = "December 28, 2026";

export type PrivacySection = { title: string; body: string[] };

export const PRIVACY_INTRO =
  "Seasonally Living by Chim Chimney is a family-owned shop in Wenatchee, Washington. This page says what we collect when you use this website, why, and how to opt out. We keep it short because we collect little.";

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    title: "What you give us",
    body: [
      "When you send us a message, ask about a pre-owned spa, sell or trade in a tub, send private feedback, or sign up for our monthly note or a guide, we receive what you type: your name, email, phone number if you give one, the product you are interested in, and your message.",
      "We use it to answer you. Visit and inquiry details go to our staff by email. We do not sell your details and we do not share them with other businesses for their own marketing.",
    ],
  },
  {
    title: "The monthly note and guides",
    body: [
      "The note is optional and needs your yes: we email a confirmation link first, and nothing else is sent until you click it. Every email has an unsubscribe link that works at once.",
    ],
  },
  {
    title: "Cookies and similar tools",
    body: [
      "Choosing Accept or No thanks on the cookie banner is saved in your browser, not on our servers. You can change your mind at any time with Cookie settings in the footer.",
      "One small cookie, sl_attr, remembers which page or ad first brought you here, for 90 days. It holds the source and campaign names from the link you came in on and nothing else about you. It lets us tell which of our efforts bring people in.",
      "Analytics and advertising tools run only if we have switched them on. PostHog analytics is on by default, from your first page and before you choose anything: it records page visits, clicks, site errors and a session replay (with form inputs masked). Press No thanks to turn it off.",
      "Google Analytics and Google Ads, when on, load right away with cookies off and use cookies only if you press Accept, though Google still receives limited cookieless signals about your visit. Meta (Facebook) ad measurement does not load unless you press Accept. Pressing No thanks stops PostHog, does not load the Meta pixel, and keeps Google cookies off.",
      "If you press Accept, Google and Meta may receive information about your visit, such as pages viewed and whether you booked or signed up, to measure our ads. If you submit a form after accepting, Meta may also receive a scrambled (hashed) version of your email or phone number to match the ad you saw.",
    ],
  },
  {
    title: "Who handles the data for us",
    body: [
      "Our website host (Google Cloud), email services (Brevo and Kit), content system (Sanity) and image host (Cloudinary) process data on our behalf to run the site. PostHog, Google and Meta act as described under Cookies and similar tools: PostHog runs unless you press No thanks.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can ask us what we have about you, ask us to correct it, or ask us to delete it. Email or call us and we will do it.",
      "You can also turn cookies off in your browser. The site still works without them.",
    ],
  },
  {
    title: "Children",
    body: ["This site is meant for adults. We do not knowingly collect information from children."],
  },
  {
    title: "Changes",
    body: ["If this page changes in a way that matters, we will update the date at the top."],
  },
];
