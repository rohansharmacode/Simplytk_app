import { SEQUENCE_BANK, sequencePool, type Frac } from "./sequence-bank";

// Generators for the OA prep games (Zetamac-style drills inspired by the
// trainers used to prep trading-firm online assessments).

export interface SequenceProblem {
  /** Display strings, e.g. "9", "17/3", "2^12". */
  terms: string[];
  answer: Frac;
  /** Bank question id, for telemetry. */
  id: number;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Practice-mode draw: a random question from the verified 500-question bank. */
export function generateSequence(): SequenceProblem {
  const q = SEQUENCE_BANK[Math.floor(Math.random() * SEQUENCE_BANK.length)];
  return { terms: q.terms, answer: q.answer, id: q.id };
}

/** Practice-mode draw for hard mode: a random question from the hard tier only. */
export function generateHardSequence(): SequenceProblem {
  const pool = sequencePool("hard");
  const q = pool[Math.floor(Math.random() * pool.length)];
  return { terms: q.terms, answer: q.answer, id: q.id };
}

export interface FractionProblem {
  numerator: number;
  denominator: number;
  /**
   * Decimal answer to three places, written exactly as its option is
   * ("0.540", not "0.54"), so a client that compares the tapped option with
   * the answer as text marks it right. Sessions stored before 9 Dec 2026 hold
   * the trimmed form; withFractionKey rewrites those as they are served.
   */
  answer: string;
  /** Five multiple-choice options including the answer. Older sessions may lack them. */
  options?: string[];
}

const FRACTION_DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 16, 20, 25, 40, 50];

/**
 * The answer to a fraction question, in the same three-place form as the
 * options it is offered among. It used to drop trailing zeros ("0.54") while
 * the options kept them ("0.540"), and the iOS app, which marks a tap by
 * comparing the two strings, marked the right option wrong.
 */
export function fractionKeyText(numerator: number, denominator: number): string {
  return (Math.round((numerator / denominator) * 1000) / 1000).toFixed(3);
}

/**
 * A fraction problem with its answer in the options' form. Stored sessions
 * dealt before the answer was padded still say "0.54"; serving them through
 * this keeps every client's string comparison right without touching what the
 * server marks against (that is numeric, fractionAnswerMatches).
 */
export function withFractionKey<T extends FractionProblem>(problem: T): T {
  const key = fractionKeyText(problem.numerator, problem.denominator);
  const answer = problem.options?.find((o) => fractionAnswerMatches(o, problem)) ?? key;
  return answer === problem.answer ? problem : { ...problem, answer };
}

/**
 * Five multiple-choice options for a fraction-to-decimal question, built to
 * psychometric item-writing conventions (Haladyna) and real trading-OA style:
 * distractors derive from documented error classes (adjacent numerator,
 * small last-digit slips, digit swaps), every option is padded to the same
 * three decimal places, at least two distractors sit within 0.03 of the key
 * so estimation alone cannot solve the item, values stay at least 0.005
 * apart so rounding never makes two options defensible, the key's rank in
 * the sorted list varies so "pick the middle" earns nothing, and the list
 * renders ascending.
 */
export function buildFractionOptions(
  numerator: number,
  denominator: number,
  rand: () => number = Math.random,
): string[] {
  const exact = numerator / denominator;
  const fmt = (v: number) => v.toFixed(3);
  const key = Math.round(exact * 1000) / 1000;
  // fractionKeyText must write the key the same way, or the answer and its
  // option stop matching as text.

  // How many distractors go below vs above the key, weighted so 2-2 does
  // not dominate and the key's sorted rank spreads across all positions.
  const splits: Array<[below: number, above: number]> = [
    [0, 4],
    [0, 4],
    [1, 3],
    [1, 3],
    [2, 2],
    [3, 1],
    [3, 1],
    [4, 0],
    [4, 0],
  ];
  let [wantBelow, wantAbove] = splits[Math.floor(rand() * splits.length)];

  // Candidate pool: error-derived first (adjacent numerator, digit swap),
  // then last-digit-preserving offsets and near-miss slips.
  const swapped = (() => {
    const digits = fmt(key).replace("0.", "");
    if (digits.length < 2 || digits[0] === digits[1]) return null;
    return Number(`0.${digits[1]}${digits[0]}${digits.slice(2)}`);
  })();
  const pool: number[] = [
    (numerator - 1) / denominator,
    (numerator + 1) / denominator,
    ...(swapped != null ? [swapped] : []),
    key - 0.01,
    key + 0.01,
    key - 0.02,
    key + 0.02,
    key - 0.05,
    key + 0.05,
    key - 0.025,
    key + 0.025,
    key - 0.005,
    key + 0.005,
    key - 0.075,
    key + 0.075,
  ];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Error-derived candidates keep priority over plain offsets.
  const prioritised = [
    (numerator - 1) / denominator,
    (numerator + 1) / denominator,
    ...(swapped != null ? [swapped] : []),
    ...pool,
  ];

  const chosen: number[] = [];
  const used = new Set<string>([fmt(key)]);
  const fits = (v: number) =>
    v > 0.001 &&
    v < 1.2 &&
    Math.abs(v - key) >= 0.005 &&
    !used.has(fmt(v)) &&
    chosen.every((c) => Math.abs(c - v) >= 0.005);

  const take = (v: number) => {
    chosen.push(v);
    used.add(fmt(v));
    if (v < key) wantBelow -= 1;
    else wantAbove -= 1;
  };

  // Pass 1: honour the target split; pass 2: fill remaining slots anyhow.
  for (const v of prioritised) {
    if (chosen.length === 4) break;
    if (!fits(v)) continue;
    if (v < key ? wantBelow > 0 : wantAbove > 0) take(v);
  }
  for (const v of prioritised) {
    if (chosen.length === 4) break;
    if (fits(v)) take(v);
  }
  // Backstop: march outward in 0.035 steps until full.
  let pad = 1;
  while (chosen.length < 4 && pad <= 16) {
    const v = key + (pad % 2 === 1 ? 1 : -1) * Math.ceil(pad / 2) * 0.035;
    if (fits(v)) take(v);
    pad += 1;
  }

  // Guarantee at least two functional near-misses within 0.03 of the key.
  const near = () => chosen.filter((c) => Math.abs(c - key) <= 0.03).length;
  for (const delta of [0.01, -0.01, 0.02, -0.02, 0.025, -0.025]) {
    if (near() >= 2) break;
    const v = key + delta;
    const far = chosen
      .filter((c) => Math.abs(c - key) > 0.03)
      .sort((a, b) => Math.abs(b - key) - Math.abs(a - key))[0];
    if (far != null && fits(v)) {
      chosen.splice(chosen.indexOf(far), 1);
      used.delete(fmt(far));
      chosen.push(v);
      used.add(fmt(v));
    }
  }

  return [key, ...chosen].sort((a, b) => a - b).map(fmt);
}

/** Fraction-to-decimal conversion, the core skill in trading mental-math tests. rand is injectable so the daily challenge can serve the same problems to everyone. */
export function generateFraction(rand: () => number = Math.random): FractionProblem {
  const rInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
  const denominator = FRACTION_DENOMINATORS[rInt(0, FRACTION_DENOMINATORS.length - 1)];
  let numerator = rInt(1, denominator - 1);
  // Skip trivially reducible cases like 2/4 half the time to keep variety.
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  if (gcd(numerator, denominator) !== 1 && rand() < 0.5) {
    numerator = numerator + 1 > denominator - 1 ? 1 : numerator + 1;
  }
  const answer = fractionKeyText(numerator, denominator);
  return {
    numerator,
    denominator,
    answer,
    options: buildFractionOptions(numerator, denominator, rand),
  };
}

/** True when the typed decimal matches the fraction to 3 decimal places. */
export function fractionAnswerMatches(input: string, problem: FractionProblem): boolean {
  const value = Number(input);
  if (!Number.isFinite(value)) return false;
  const exact = problem.numerator / problem.denominator;
  return Math.abs(Math.round(value * 1000) / 1000 - Math.round(exact * 1000) / 1000) < 1e-9;
}

/** Digit sequence for the memory (digit-span) game. */
export function generateDigits(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) out += String(randInt(0, 9));
  return out;
}
