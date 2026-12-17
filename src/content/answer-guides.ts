// SL-86 (SEO/AEO F7): answer-block guides at /guides/[slug]. Open to read (no email gate), built for extraction:
// question headings, the direct answer in the first sentence, specifics after, store attribution, Article + FAQPage JSON-LD.
// Every content pillar publishes into this list. validateAnswerGuide() (lib/answer-guide.ts) enforces the shape at
// check time and again when the site reads the list, so a malformed guide is skipped rather than shipped.
//
// Copy rules: facts about OUR shop, prices, timing or models only where the owners confirmed them.
// A guide is live when `publishedAt` is on or before today; leave it out (or set a future date) to hold a draft.

import { PILLAR_1_GUIDES } from "./answer-guides-pillar-1.ts";

export type AnswerSection = {
  /** A real question, ends with "?". Rendered as the H2. */
  question: string;
  /** Direct answer. The first sentence must stand alone as the answer. */
  answer: string;
  /** Specifics after the answer: paragraphs (split on blank lines) and optional bullets. */
  details?: string;
  bullets?: string[];
};

export type AnswerGuide = {
  slug: string;
  /** Pillar label shown above the title, e.g. "Hot tubs". */
  kicker: string;
  /** The page's question, H1 and Article headline. Ends with "?". */
  title: string;
  /** Direct answer to the title question: first sentence answers it outright. Shown under the H1 and used as the description. */
  answer: string;
  sections: AnswerSection[];
  /** Short Q&A pairs; emitted as FAQPage JSON-LD and shown on the page. Plain text, matching what is visible. */
  faqs?: { q: string; a: string }[];
  /** ISO date (YYYY-MM-DD). */
  publishedAt: string;
  updatedAt?: string;
  readMinutes?: number;
  seo?: { title?: string; description?: string };
};

// Pillar 1 (venting) guides, SL-114. Held by a future publishedAt until the TODO-confirm list is cleared.
export const ANSWER_GUIDES: AnswerGuide[] = [...PILLAR_1_GUIDES];
