// SL-117: claim rules for the Pillar 4 wellness copy, shared by scripts/check-sl-117-wellness-articles.ts.
// Pure functions so the check can run positive and negative fixtures against them.

// Verbs and phrases that make a disease-treatment claim. Allowed only inside an explicit denial (see isDenied).
export const TREATMENT = [
  /\b(cures?|cured|curing)\b/i, /\b(treats?|treated|treating|treatment)\b/i, /\bprevents?\b/i, /\bheals?\b/i,
  /\breduces? (the )?risk\b/i, /\bclinically proven\b/i, /\bFDA[- ]approved\b/i,
];
// Named conditions never appear, even in a denial.
export const CONDITIONS =
  /\b(cancer|diabetes|alzheimer\w*|dementia|arthritis|fibromyalgia|depression|hypertension|high blood pressure|stroke|heart disease|cardiovascular|mortality|detox\w*|insomnia|migraines?)\b/i;
// Explicit denials by the author. Bare "no"/"not" do not count: "treats X and requires no medication" is still a claim.
const DENIAL = /\b(won't|will not|don't|do not|doesn't|does not|can't|cannot|never)\b/i;
// A wellness benefit or physiological effect named in prose. Allowed only with a visible grade or inside a denial.
export const BENEFIT =
  /\b(relax\w*|sleep\w*|skin (?:look|appearance|tone|texture|health|feel)\w*|recover\w*|mood|pain|stress|circulation|immun\w*|weight|calorie\w*|longevity|benefit\w*|improv\w*|boost\w*|inflammation|muscle\w*|sore\w*|heart rate|sweat\w*)\b/i;
const GRADE_LABEL = /\b(graded|grade|Evidence: (Stronger|Moderate|Limited|Early))\b/;

export const sentences = (t: string) => t.split(/(?<=[.!?])\s+/);

/**
 * True when the match sits inside a denial: the denial comes first and close by, with no clause break or "and"/"but" before the
 * first treatment verb; later verbs count only when they are in the same plain list ("treats, cures or prevents").
 */
export function isDenied(sentence: string, re: RegExp): boolean {
  const d = DENIAL.exec(sentence);
  const m = re.exec(sentence);
  if (!d || !m || d.index > m.index) return false;
  const verbs = [...TREATMENT, re].map((r) => r.exec(sentence)).filter((x): x is RegExpExecArray => !!x && x.index > d.index);
  const first = Math.min(...verbs.map((x) => x.index));
  const gap = sentence.slice(d.index, first);
  if (gap.length > 60 || /[,;]|\b(and|but)\b/i.test(gap)) return false;
  const list = sentence.slice(first, m.index + m[0].length);
  return !/[;.]/.test(list) && list.split(/[\s,]+/).every((w) => !w || /^(or|and)$/i.test(w) || TREATMENT.some((r) => r.test(w)) || re.test(w));
}

/** Problems with one sentence of any wellness copy. */
export function treatmentProblems(sentence: string): string[] {
  const out: string[] = [];
  if (CONDITIONS.test(sentence)) out.push(`named condition: "${sentence}"`);
  for (const re of TREATMENT) if (re.test(sentence) && !isDenied(sentence, re)) out.push(`treatment claim: "${sentence}"`);
  return out;
}

/** Problems with a sentence OUTSIDE the graded evidence rows: a benefit there must carry a grade or be denied. */
export function ungradedProblems(sentence: string): string[] {
  const m = BENEFIT.exec(sentence);
  if (!m || GRADE_LABEL.test(sentence) || isDenied(sentence, BENEFIT)) return [];
  return [`ungraded wellness claim ("${m[0]}") outside an evidence row: "${sentence}"`];
}
