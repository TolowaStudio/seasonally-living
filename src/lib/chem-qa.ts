// SL-71: retrieval for the /spa-care Q&A widget. Pure and deterministic: it only ever returns text from the
// knowledge base (src/content/chemical-kb.ts), so every answer is grounded and cited. Nothing is generated,
// and below the confidence floor it returns no answer so the widget sends the visitor to the counter.
import { CHEMICAL_KB, type ChemicalKbEntry } from "../content/chemical-kb.ts";

export const MAX_QUESTION = 300;
const MIN_SCORE = 3;
const MAX_ANSWERS = 2;

export type ChemAnswer = { id: string; title: string; answer: string; points: string[]; source: string };
export type ChemResult =
  | { status: "answer"; answers: ChemAnswer[] }
  | { status: "fallback"; reason: "no_match" | "empty" | "needs_counter" };

const STOP = new Set(["a", "an", "and", "the", "is", "are", "do", "does", "did", "i", "my", "me", "to", "of", "for", "in", "on", "it", "what", "how", "should", "can", "use", "with", "about", "at", "or"]);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+ ]+/g, " ").replace(/\s+/g, " ").trim();
const words = (s: string) => norm(s).split(" ").filter((w) => w && !STOP.has(w));

// Questions about a dose, a medical issue or a purchase can't be answered safely from general content.
const COUNTER_ONLY = /\b(how much|how many|dose|dosage|dosing|ounces?|oz|grams?|kg|kilograms?|pounds?|lbs?|teaspoons?|tablespoons?|cups?|scoops?|price|prices|cost|costs|in stock|stock|carry|carries|sell|sells|available|rash|burn\w*|itch\w*|skin|eyes?|breath\w*|cough\w*|sick|pregnan\w*|baby|infant|medical|allerg\w*|irritat\w*)\b/i;
// Mixing questions always surface the safety entry first.
const MIXING = /\b(mix|mixes|mixing|mixed|together)\b/i;

function score(q: string, qWords: string[], e: ChemicalKbEntry): number {
  let s = 0;
  const padded = ` ${q} `;
  for (const k of e.keywords) {
    const nk = norm(k);
    if (!nk) continue;
    if (padded.includes(` ${nk} `)) s += nk.includes(" ") ? 4 : 3;
  }
  const titleWords = new Set(words(e.title));
  for (const w of qWords) if (titleWords.has(w)) s += 1;
  return s;
}

export function askChemicalKb(question: unknown, kb: ChemicalKbEntry[] = CHEMICAL_KB): ChemResult {
  const text = typeof question === "string" ? question.slice(0, MAX_QUESTION) : "";
  const q = norm(text);
  const qWords = words(text);
  if (!q || !qWords.length) return { status: "fallback", reason: "empty" };
  if (COUNTER_ONLY.test(text)) return { status: "fallback", reason: "needs_counter" };

  const mixing = MIXING.test(text);
  const ranked = kb
    .map((e) => ({ e, s: score(q, qWords, e) + (mixing && e.id === "mixing-safety" ? 100 : 0) }))
    .filter((r) => r.s >= MIN_SCORE)
    .sort((a, b) => b.s - a.s);
  if (!ranked.length) return { status: "fallback", reason: "no_match" };

  const top = ranked[0].s;
  const answers = ranked
    .filter((r) => r.s >= top - 2 || (mixing && r.e.id === "mixing-safety"))
    .slice(0, MAX_ANSWERS)
    .map(({ e }) => ({ id: e.id, title: e.title, answer: e.answer, points: e.points ?? [], source: e.source }));
  return { status: "answer", answers };
}

// What the widget says for each fallback reason. Every miss shows the call/visit-the-counter fallback.
export function fallbackCopy(reason: "no_match" | "empty" | "needs_counter"): { message: string; showCounter: true } {
  const message =
    reason === "needs_counter"
      ? "Doses, prices, stock and skin or health questions depend on your exact product and water, so we don't guess here."
      : reason === "empty"
        ? "We couldn't find a question to look up in that. Try asking about a product or a water problem."
        : "We don't have a solid answer for that in our water-care notes.";
  return { message, showCounter: true };
}
