// Copied from the website (simplytk-mentor-hub src/lib/sequence-test.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * Sequences in the layout candidates report for the real number-logic tests:
 * multiple choice with five options, every question on one long clock, free
 * movement between questions, a point for a right answer and a point off for
 * a wrong one. The ranked Sequences drill is a typed two-minute sprint, which
 * trains the patterns but not the paper: choosing among five numbers, deciding
 * what to leave blank and spending 25 minutes rather than two.
 *
 * Pure, so the page is a thin shell and the tests can check every question
 * has five different options with exactly one right. Nothing here is saved or
 * ranked, which is why it needs no server session. docs/oa-interface-research.md
 * has the sources for the format.
 */

import {
  fAdd,
  fDiv,
  fEq,
  fIsInt,
  fMul,
  frac,
  fracText,
  fSub,
  fVal,
  SEQUENCE_BANK,
  type Frac,
  type SequenceBankQuestion,
} from "./sequence-bank";
import { parseTerm } from "./sequence-explain";

export interface SequenceTestFormat {
  key: string;
  label: string;
  questions: number;
  seconds: number;
  options: number;
  scoring: { correct: number; wrong: number; blank: number };
  /** How many questions come from each tier of the bank, in the order they are asked. */
  ramp: { easy: number; standard: number; hard: number };
}

/**
 * 26 questions in 25 minutes: the count and clock most accounts give for
 * Optiver's NumberLogic and for the Flow Traders sequences section. Nearly
 * half the paper is the hard tier, where the ranked sprint rarely gets past
 * the standard one in its two minutes.
 */
export const SEQUENCE_TEST: SequenceTestFormat = {
  key: "logic_26_25",
  label: "26 in 25",
  questions: 26,
  seconds: 1500,
  options: 5,
  scoring: { correct: 1, wrong: -1, blank: 0 },
  ramp: { easy: 4, standard: 10, hard: 12 },
};

/** The real tests are reported to show five to seven terms; the bank's four-term family sits out. */
const MIN_TERMS = 5;

export interface SequenceTestQuestion {
  /** Bank id, so the review can look the rule up. */
  id: number;
  terms: string[];
  answer: Frac;
  family: string;
  difficulty: 1 | 2 | 3;
  /** Five options in ascending order, exactly one of them the answer. */
  options: string[];
  correctIndex: number;
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A candidate that could not be computed (a divide by zero, an overflow) is dropped. */
function attempt(build: () => Frac): Frac | null {
  try {
    const value = build();
    return Number.isSafeInteger(value.n) && Number.isSafeInteger(value.d) ? value : null;
  } catch {
    return null;
  }
}

/**
 * What the next term would be under the rules a candidate tries first and
 * gets wrong: the last gap again, the last ratio again, the sum of the last
 * two, gaps that grow steadily, or the same readings taken two terms apart
 * (the wrong track of an interleaved pair). For any one question most of
 * these are wrong, which is the point: they are the answers a real mistake
 * lands on.
 */
export function wrongRuleCandidates(values: Frac[]): Frac[] {
  const n = values.length;
  if (n < 2) return [];
  const last = values[n - 1];
  const prev = values[n - 2];
  const gap = fSub(last, prev);
  const builders: (() => Frac)[] = [
    () => fAdd(last, gap),
    () => fMul(last, fDiv(last, prev)),
    () => fAdd(last, prev),
  ];
  if (n >= 3) {
    const prev2 = values[n - 3];
    const gap2 = fSub(prev, prev2);
    builders.push(
      () => fAdd(last, fAdd(gap, fSub(gap, gap2))),
      () => fAdd(last, fSub(last, prev2)),
      () => fMul(last, fDiv(last, prev2)),
      () => fAdd(prev, gap2),
    );
  }
  if (n >= 4) {
    const prev3 = values[n - 4];
    builders.push(
      () => fAdd(prev, fSub(prev, prev3)),
      () => fMul(prev, fDiv(prev, prev3)),
    );
  }
  return builders.map(attempt).filter((value): value is Frac => value !== null);
}

/** Swaps two neighbouring digits, the slip a rushed transcription makes. */
function transpositions(n: number): number[] {
  const digits = String(n);
  const out: number[] = [];
  for (let i = 0; i < digits.length - 1; i += 1) {
    if (digits[i] === digits[i + 1]) continue;
    const swapped = digits.slice(0, i) + digits[i + 1] + digits[i] + digits.slice(i + 2);
    if (swapped[0] !== "0") out.push(Number(swapped));
  }
  return out;
}

/**
 * Answers one slip away from the right one, the likeliest slips first.
 *
 * For a whole number that is several times the term before it, the slip is
 * the wrong multiplier: the last term times one more or one fewer, or the
 * answer doubled or halved. Otherwise it is off by one or two when the answer
 * is small and by ten or a hundred when it is larger (which keeps the last
 * digit, so checking the units alone does not settle it), or two digits
 * swapped. For a fraction it is the numerator off by a little over the same
 * denominator, or one of the two doubled. An answer of zero has no near
 * values worth showing, so its slips are the last term carried on.
 */
export function nearMisses(
  answer: Frac,
  last: Frac | null,
  rng: () => number = Math.random,
): Frac[] {
  const made = (build: (Frac | null)[]): Frac[] =>
    shuffled(
      build.filter((value): value is Frac => value !== null),
      rng,
    );

  if (!fIsInt(answer)) {
    const { n, d } = answer;
    const shifts = [1, 2, 3].flatMap((step) => [frac(n + step, d), frac(n - step, d)]);
    return made([...shifts, frac(n * 2, d), frac(n, d * 2), frac(n + d, d), frac(n - d, d)]);
  }

  const a = answer.n;
  const end = last && fIsInt(last) ? last.n : null;
  if (a === 0) {
    const carried =
      end === null || end === 0
        ? []
        : [
            frac(end),
            frac(-end),
            frac(end * 2),
            frac(end * 3),
            end % 2 === 0 ? frac(end / 2) : null,
            end % 4 === 0 ? frac(end / 4) : null,
          ];
    return [...made(carried), ...made([frac(1), frac(2)])];
  }

  const size = Math.abs(a);
  const steps = size < 30 ? [1, 2, 3] : size < 1000 ? [1, 2, 10, 20] : [10, 100];
  const additive: (Frac | null)[] = steps.flatMap((step) => [frac(a + step), frac(a - step)]);
  if (size >= 100) for (const swapped of transpositions(size)) additive.push(frac(swapped));
  if (last) additive.push(attempt(() => fAdd(answer, fSub(answer, last))));
  const scaled: (Frac | null)[] = [frac(a * 2), a % 2 === 0 ? frac(a / 2) : null];

  const growth = end === null || end === 0 ? 1 : a / end;
  if (end === null || growth < MULTIPLIED_FROM) return made([...additive, ...scaled]);
  const low = Math.floor(growth);
  const high = Math.ceil(growth);
  const multipliers = [...new Set([low - 1, low, high, high + 1])].filter((m) => m > 1);
  const multiplied = multipliers.map((m) => frac(end * m));
  return [...made([...multiplied, ...scaled, a % 3 === 0 ? frac(a / 3) : null]), ...made(additive)];
}

/** From this multiple of the term before it, an answer is read as a product, not a sum. */
const MULTIPLIED_FROM = 2.5;

/** The next value of a run that climbs by a fixed step or a fixed ratio, else null. */
function nextInLine(run: number[]): number | null {
  if (run.length < 3) return null;
  const [a, b, c] = run.slice(-3);
  if (c - b === b - a) return c + (c - b);
  if (b !== 0 && a * c === b * b && (c * c) % b === 0) return (c * c) / b;
  return null;
}

/**
 * Wrong options for a chain of fractions written out as a over b, where the
 * numerators and the denominators each follow their own rule. The slips there
 * are one part advanced and the other left behind, or one part advanced
 * twice, so the options are built from the parts as they are displayed rather
 * than from the reduced value. Empty when the terms are not all written as
 * fractions or the denominators follow no simple rule.
 */
export function chainCandidates(terms: string[], answer: Frac): Frac[] {
  const nums: number[] = [];
  const dens: number[] = [];
  for (const term of terms) {
    const match = /^(-?\d+)\/(\d+)$/.exec(term.trim());
    if (!match) return [];
    nums.push(Number(match[1]));
    dens.push(Number(match[2]));
  }
  const den = nextInLine(dens);
  if (den === null || den <= 0 || den % answer.d !== 0) return [];
  // The answer as the chain would write it, before reducing.
  const num = answer.n * (den / answer.d);
  const lastNum = nums[nums.length - 1];
  const lastDen = dens[dens.length - 1];
  const denTwice = nextInLine([...dens, den]);
  const builders: (() => Frac)[] = [
    () => frac(num, lastDen),
    () => frac(lastNum, den),
    () => frac(num + (num - lastNum), den),
    () => frac(num + 1, den),
    () => frac(num - 1, den),
  ];
  if (denTwice !== null && denTwice > 0) builders.push(() => frac(num, denTwice));
  return builders.map(attempt).filter((value): value is Frac => value !== null);
}

/**
 * Whether a wrong option could pass for the answer: the same sign, close
 * enough in size that it cannot be thrown out at a glance and, unless it was
 * built from the chain's own parts (`fitted`), the same kind of number: a
 * whole number for a whole-number answer, and for a fraction a denominator
 * that belongs with the answer's.
 */
function plausible(candidate: Frac, answer: Frac, reference: number, fitted: boolean): boolean {
  if (fEq(candidate, answer)) return false;
  const value = fVal(candidate);
  const target = fVal(answer);
  if (target > 0 && value <= 0) return false;
  if (!fitted) {
    if (fIsInt(answer) ? !fIsInt(candidate) : (answer.d * 6) % candidate.d !== 0) return false;
  }
  if (fracText(candidate).length > fracText(answer).length + 2) return false;
  if (target === 0) return Math.abs(value) <= Math.max(10, reference * 3);
  const near = Math.abs(value - target) <= 8;
  const sameScale = value >= target / 4 && value <= target * 4;
  return fIsInt(answer) && fIsInt(candidate) ? near || sameScale : sameScale;
}

/** How many wrong-rule answers a question's options lead with before the slips. */
const RULE_OPTIONS_FIRST = 2;

/**
 * The five options for a question: the answer and four wrong ones, in
 * ascending order. The answer's place in that order is drawn first and the
 * wrong options are picked to fit it, so the right one is no likelier to be
 * the middle value than the lowest or the highest; options built as the
 * answer plus and minus a little would otherwise give it away.
 */
export function buildOptions(
  question: Pick<SequenceBankQuestion, "terms" | "answer">,
  rng: () => number = Math.random,
  count: number = SEQUENCE_TEST.options,
): { options: string[]; correctIndex: number } {
  const { answer } = question;
  const parsed = question.terms.map(parseTerm);
  const values = parsed.every((value): value is Frac => value !== null) ? parsed : [];
  const last = values.length > 0 ? values[values.length - 1] : null;
  const reference = last ? Math.abs(fVal(last)) : 10;
  // The last term again is only a believable answer when the run had already
  // gone flat.
  const repeatsLast = values.length > 1 && last !== null && fEq(last, values[values.length - 2]);

  const fitted = shuffled(chainCandidates(question.terms, answer), rng);
  const rules = shuffled(wrongRuleCandidates(values), rng);
  const slips = nearMisses(answer, last, rng);
  const ordered: { value: Frac; fitted: boolean }[] = [
    ...fitted.map((value) => ({ value, fitted: true })),
    ...(fitted.length > 0 ? [] : rules.slice(0, RULE_OPTIONS_FIRST)).map((value) => ({
      value,
      fitted: false,
    })),
    ...slips.map((value) => ({ value, fitted: false })),
    ...rules.map((value) => ({ value, fitted: false })),
  ];
  const pool: Frac[] = [];
  for (const candidate of ordered) {
    if (!plausible(candidate.value, answer, reference, candidate.fitted)) continue;
    if (last !== null && !repeatsLast && fVal(answer) !== 0 && fEq(candidate.value, last)) continue;
    if (pool.some((kept) => fEq(kept, candidate.value))) continue;
    pool.push(candidate.value);
  }

  const wanted = count - 1;
  const below = pool.filter((candidate) => fVal(candidate) < fVal(answer));
  const above = pool.filter((candidate) => fVal(candidate) > fVal(answer));
  const place = Math.floor(rng() * count);
  let fromBelow = Math.min(place, below.length);
  let fromAbove = Math.min(wanted - fromBelow, above.length);
  fromBelow = Math.min(wanted - fromAbove, below.length);
  fromAbove = Math.min(wanted - fromBelow, above.length);
  const wrong = [...below.slice(0, fromBelow), ...above.slice(0, fromAbove)];

  // A question whose pool ran dry (a tiny answer with nothing plausible under
  // it) is topped up with the next values along, so there are always five.
  for (let step = 1; wrong.length < wanted && step < 1000; step += 1) {
    const filler = fIsInt(answer)
      ? frac(answer.n + step)
      : frac(answer.n + step * answer.d, answer.d);
    if (!wrong.some((kept) => fEq(kept, filler))) wrong.push(filler);
  }

  const all = [answer, ...wrong].sort((a, b) => fVal(a) - fVal(b));
  return {
    options: all.map(fracText),
    correctIndex: all.findIndex((option) => fEq(option, answer)),
  };
}

/**
 * Picks `count` questions from one tier, taking one from each pattern family
 * in turn so no family fills the tier and two of a kind never sit together.
 */
function drawTier(difficulty: 1 | 2 | 3, count: number, rng: () => number): SequenceBankQuestion[] {
  const byFamily = new Map<string, SequenceBankQuestion[]>();
  for (const question of SEQUENCE_BANK) {
    if (question.difficulty !== difficulty || question.terms.length < MIN_TERMS) continue;
    const list = byFamily.get(question.family) ?? [];
    list.push(question);
    byFamily.set(question.family, list);
  }
  const families = shuffled([...byFamily.values()], rng).map((list) => shuffled(list, rng));
  const out: SequenceBankQuestion[] = [];
  for (let round = 0; out.length < count; round += 1) {
    let added = false;
    for (const family of families) {
      if (out.length >= count) break;
      const question = family[round];
      if (!question) continue;
      out.push(question);
      added = true;
    }
    if (!added) break;
  }
  return out;
}

/** One paper: easy questions first, then the standard tier, then the hard one. */
export function buildSequenceTest(
  format: SequenceTestFormat = SEQUENCE_TEST,
  rng: () => number = Math.random,
): SequenceTestQuestion[] {
  const drawn = [
    ...drawTier(1, format.ramp.easy, rng),
    ...drawTier(2, format.ramp.standard, rng),
    ...drawTier(3, format.ramp.hard, rng),
  ];
  return drawn.map((question) => ({
    id: question.id,
    terms: question.terms,
    answer: question.answer,
    family: question.family,
    difficulty: question.difficulty,
    ...buildOptions(question, rng, format.options),
  }));
}

export interface SequenceTestTierResult {
  difficulty: 1 | 2 | 3;
  asked: number;
  correct: number;
  wrong: number;
}

export interface SequenceTestResult {
  correct: number;
  wrong: number;
  blank: number;
  /** Points: right answers less wrong ones under the format's marking. */
  net: number;
  /** What the wrong answers took off, as a positive number. */
  guessingCost: number;
  byTier: SequenceTestTierResult[];
}

/**
 * Marks a paper. `picks` holds the chosen option index for each question, or
 * null for one left blank.
 */
export function scoreSequenceTest(
  questions: SequenceTestQuestion[],
  picks: (number | null)[],
  format: SequenceTestFormat = SEQUENCE_TEST,
): SequenceTestResult {
  const tiers = new Map<number, SequenceTestTierResult>();
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  questions.forEach((question, i) => {
    const tier = tiers.get(question.difficulty) ?? {
      difficulty: question.difficulty,
      asked: 0,
      correct: 0,
      wrong: 0,
    };
    tier.asked += 1;
    const pick = picks[i] ?? null;
    if (pick === null) {
      blank += 1;
    } else if (pick === question.correctIndex) {
      correct += 1;
      tier.correct += 1;
    } else {
      wrong += 1;
      tier.wrong += 1;
    }
    tiers.set(question.difficulty, tier);
  });
  const { scoring } = format;
  return {
    correct,
    wrong,
    blank,
    net: correct * scoring.correct + wrong * scoring.wrong + blank * scoring.blank,
    guessingCost: wrong * Math.abs(scoring.wrong),
    byTier: [...tiers.values()].sort((a, b) => a.difficulty - b.difficulty),
  };
}

/**
 * What a guess is worth once `eliminated` options have been ruled out. With
 * five options and a point off for a miss, a blind guess loses 0.6 of a point
 * and a guess between two breaks even.
 */
export function guessValue(eliminated = 0, format: SequenceTestFormat = SEQUENCE_TEST): number {
  const left = Math.max(1, format.options - eliminated);
  return (format.scoring.correct + (left - 1) * format.scoring.wrong) / left;
}
