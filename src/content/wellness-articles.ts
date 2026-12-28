// SL-117: Pillar 4 wellness articles (draft). Evidence-graded, no disease-treatment claims.
// OWNER REVIEW GATE: `ownerApproved` stays false until the owner signs off on the copy; see src/lib/wellness-gate.ts.
// Copy rules: say what studies observed and how strong the evidence is; never say a product treats, cures, prevents or
// reduces a disease or condition. scripts/check-sl-117-wellness-articles.ts enforces the banned terms.

export type EvidenceGrade = "Stronger" | "Moderate" | "Limited" | "Early";

export type WellnessArticle = {
  slug: "infrared-vs-red-light" | "research";
  path: string;
  ownerApproved: boolean;
  title: string;
  description: string;
  kicker: string;
  lead: string;
  datePublished: string;
  dateModified: string;
  sections: { heading: string; paragraphs: string[]; evidence?: { claim: string; grade: EvidenceGrade; note: string }[] }[];
  faqs: { q: string; a: string }[];
  cta: { title: string; body: string };
};

export const EVIDENCE_KEY: Record<EvidenceGrade, string> = {
  Stronger: "Many well-designed studies, or large reviews, measured the same thing and agree.",
  Moderate: "Several studies point the same way, but they are observational, small or short. They show patterns, not cause and effect.",
  Limited: "Few studies, small groups, self-reported results, or mixed findings. Worth knowing, not worth betting on.",
  Early: "Mostly lab work or very small pilots. Interesting, not established.",
};

export const WELLNESS_DISCLAIMER =
  "This page is general information about wellness products, not medical advice. It does not say any sauna or light device treats, cures or prevents any condition. If you have a health condition, are pregnant, or take medication, talk with your clinician before using heat or light devices.";

export const DRAFT_NOTICE = "DRAFT for owner review. Not public. Do not link or share until the owner approves the copy.";

const CTA = {
  title: "See Solara and Cal Aura in person.",
  body: "Cal Spas Solara saunas and the Cal Aura red-light DuoTherapy line are on the showroom floor in Wenatchee. Sit in one, ask what we know and what we don't, and decide with real information.",
};

export const WELLNESS_ARTICLES: WellnessArticle[] = [
  {
    slug: "infrared-vs-red-light",
    path: "/saunas/infrared-vs-red-light",
    ownerApproved: false,
    title: "Infrared Sauna vs. Red Light Therapy: What's the Difference?",
    description:
      "An evidence-graded plain-language comparison of infrared saunas and red light devices: how each works, what studies have looked at, and what we can and can't say. From Seasonally Living, Wenatchee.",
    kicker: "Wellness explainer",
    lead: "The two get lumped together because both use \"infrared\" in their pitch. They are different tools doing different things, and the evidence behind each is different too. Here is the plain version, with a grade on every claim.",
    datePublished: "2026-12-16",
    dateModified: "2026-12-16",
    sections: [
      {
        heading: "The short answer",
        paragraphs: [
          "An infrared sauna warms your body with radiant heat. A red light device shines low-level red and near-infrared light on the skin and doesn't aim to heat you. One is a heat session. The other is a light session. Many people use both, one after the other.",
        ],
      },
      {
        heading: "Why sellers bundle them",
        paragraphs: [
          "Mostly because of marketing and convenience, not because the evidence says they must go together. Both products are sold under the word \"infrared\", so they sit in the same shopping category and the same search results. Both are a seated or standing routine at home, so a retailer can offer one purchase, one install visit and one warranty conversation. And a light panel is an easy add-on to a sauna order, which raises the size of the sale.",
          "Some bundles are also practical. A panel designed to fit a sauna, like Cal Aura beside a Solara, saves you matching parts and wiring. That is a fit-and-finish reason, and a fair one. It is not a finding that heat and light work better together, and we don't claim it. If a seller blends the two into a single \"infrared therapy\" pitch, ask which product the claim is about, and what study they mean.",
        ],
      },
      {
        heading: "How an infrared sauna works",
        paragraphs: [
          "Infrared heaters in a sauna cabin radiate energy that warms you directly, so the cabin air can run cooler than in a traditional sauna. Our Cal Spas Solara line is built this way, in an outdoor model and the indoor Solara-3.",
          "What studies have mostly looked at is sauna bathing in general, meaning time spent in heat. Research that specifically compares infrared cabins with traditional saunas is much thinner.",
        ],
        evidence: [
          { claim: "Heat sessions raise heart rate and skin temperature, and cause sweating.", grade: "Stronger", note: "Well documented physiology, seen in many studies of sauna use." },
          { claim: "People often report feeling relaxed after a session.", grade: "Limited", note: "Self-reported in small studies and surveys; results vary person to person." },
          { claim: "Whether infrared cabins match or differ from traditional saunas in outcomes is not established.", grade: "Early", note: "Few direct comparisons in small groups; neither equivalence nor superiority has been shown." },
        ],
      },
      {
        heading: "How red light therapy works",
        paragraphs: [
          "Red light devices use LEDs at specific wavelengths, typically red around 630 to 670 nm and near-infrared around 810 to 850 nm. The light is low-level; the idea under study is how skin and other tissue respond to those wavelengths. Our Cal Aura DuoTherapy panels pair red and near-infrared light and are designed to be used with a Solara sauna.",
          "This field has many small trials, with different devices, wavelengths, doses and schedules, which makes results hard to compare.",
        ],
        evidence: [
          { claim: "Red and near-infrared light at low levels is safe for most healthy adults when used as directed, with eye protection.", grade: "Moderate", note: "Reported across many small trials; device and dose differ widely." },
          { claim: "Light exposure changes how skin looks or feels.", grade: "Limited", note: "Some small studies on skin appearance; methods and results are inconsistent." },
          { claim: "Specific wavelengths act on cells in particular ways.", grade: "Early", note: "Largely laboratory research that hasn't been settled in people." },
        ],
      },
      {
        heading: "Side by side",
        paragraphs: [
          "Infrared sauna: heat, in a cabin you sit in. Red light: light, from a panel you stand or sit in front of. Follow each manufacturer's instructions for session length. Heat sessions need hydration and a cool-down. Light sessions need eye protection and a consistent distance from the panel.",
          "Using both is a choice about routine and comfort, not a requirement. Neither replaces advice from your clinician.",
        ],
      },
      {
        heading: "What we won't say",
        paragraphs: [
          "We won't tell you either product treats, cures or prevents a disease or condition. We sell saunas and light panels for comfort and routine, and we'd rather tell you where the evidence is thin than oversell.",
        ],
      },
    ],
    faqs: [
      { q: "Is an infrared sauna the same as red light therapy?", a: "No. An infrared sauna is a heat session in a cabin. Red light therapy uses low-level LED light on the skin and is not meant to heat you. They are separate products, and some people use both." },
      { q: "Can I use red light after an infrared sauna?", a: "Many people do. Cal Aura DuoTherapy panels are designed to pair with Solara saunas. Follow the manufacturer's instructions for session length and eye protection." },
      { q: "How strong is the evidence for either?", a: "It differs by claim. The basic physiology of a heat session is graded Stronger on this page. Most other claims are graded Limited or Early, and we grade each one on this page." },
      { q: "Why do sellers bundle infrared saunas and red light panels?", a: "Mostly marketing and convenience: both are sold as \"infrared\", both are a home routine, and a panel is an easy add-on to a sauna order. Some panels are made to fit a particular sauna, which is a practical reason. Bundling is not evidence that the two must be used together." },
      { q: "Is either one a medical device or a health claim?", a: "We make no medical claims, and neither should a retailer. These are wellness products for comfort and routine. If you have a health condition, ask your clinician before starting." },
      { q: "Who should check with a clinician first?", a: "Anyone who is pregnant, takes medication, has heart or blood-pressure concerns, or has any health condition. Check before using heat or light devices." },
    ],
    cta: CTA,
  },
  {
    slug: "research",
    path: "/saunas/research",
    ownerApproved: false,
    title: "What the Research Actually Says About Sauna Bathing",
    description:
      "A plain-language, evidence-graded look at sauna bathing research: what studies observed, how strong each finding is, and where the limits are. From Seasonally Living, Wenatchee.",
    kicker: "Sauna research, graded",
    lead: "Sauna headlines run ahead of the studies. This page goes through what researchers have observed, grades how solid each finding is, and says plainly what the research can't tell you.",
    datePublished: "2026-12-16",
    dateModified: "2026-12-16",
    sections: [
      {
        heading: "How to read the grades",
        paragraphs: [
          "Most sauna research is observational. Researchers follow groups of people who already use saunas and compare them to people who don't. That can show an association, but it can't show the sauna caused the difference, because sauna users may differ in many other ways.",
        ],
      },
      {
        heading: "What studies have observed",
        paragraphs: [
          "The largest body of work comes from Finland, where sauna use is common and has been followed in population studies for decades. Most of it is about traditional dry saunas. Findings for infrared cabins specifically are far fewer.",
        ],
        evidence: [
          { claim: "A session raises heart rate and causes sweating, similar to light-to-moderate exercise.", grade: "Stronger", note: "Consistent physiology measurements across many studies." },
          { claim: "Regular sauna users in Finnish population studies differed from non-users on several health measures.", grade: "Moderate", note: "Large observational studies. Association only; lifestyle differences can't be ruled out." },
          { claim: "People report feeling relaxed after sessions.", grade: "Limited", note: "Mostly self-report in small or short studies." },
          { claim: "Whether infrared cabins match or differ from traditional saunas in outcomes is not established.", grade: "Early", note: "Few direct comparisons in small groups; neither equivalence nor superiority has been shown." },
          { claim: "Heat exposure triggers specific cellular responses.", grade: "Early", note: "Mostly lab and very small human studies." },
        ],
      },
      {
        heading: "What the research can't tell you",
        paragraphs: [
          "It can't tell you that a sauna will treat, cure or prevent anything, and we don't claim it will. It can't tell you the right session length or frequency for you. It says little about people with health conditions, who are often excluded from studies.",
        ],
      },
      {
        heading: "Safety basics",
        paragraphs: [
          "Hydrate before and after. Leave if you feel dizzy or unwell. Skip alcohol. Build up session length slowly. Pregnant people, people taking medication, and anyone with a health condition should ask a clinician first.",
        ],
      },
      {
        heading: "Where this leaves a buyer",
        paragraphs: [
          "If you like the routine, such as quiet time, warmth and a reason to unplug, a home sauna can be a good fit. That's a comfort decision, and it's the one we can help with. Our Cal Spas Solara saunas and Cal Aura light panels are on the showroom floor.",
        ],
      },
    ],
    faqs: [
      { q: "Is sauna bathing a health intervention?", a: "We make no health claims. Studies (graded Moderate on this page) have observed associations in groups of regular sauna users, but observational research can't show cause and effect." },
      { q: "Is infrared sauna research as strong as traditional sauna research?", a: "No. Most of the large studies are on traditional saunas. Direct research on infrared cabins is smaller and more limited." },
      { q: "How often do people in studies use a sauna?", a: "It varies widely between studies, and the numbers come from groups of mostly healthy adults. We don't recommend a schedule. Ask your clinician." },
      { q: "Who should avoid sauna use?", a: "Check with a clinician first if you are pregnant, take medication, or have any health condition. Stop and cool down if you feel unwell." },
      { q: "Where can I see a Solara sauna?", a: "At the Seasonally Living showroom in Wenatchee. Walk in Tuesday to Saturday, 10 to 4, no appointment needed. If there's a certain model you want to see, call first." },
    ],
    cta: CTA,
  },
];

export const getWellnessArticle = (slug: string) => WELLNESS_ARTICLES.find((a) => a.slug === slug);
