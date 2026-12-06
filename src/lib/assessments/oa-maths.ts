// From the website (simplytk-mentor-hub src/lib/oa-maths.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * Firm-style mental arithmetic tests.
 *
 * The existing Zetamac-style drill (mental-maths.ts) is integers only, always
 * divides exactly and never penalises a wrong answer. Real trading assessments
 * add decimals, fractions, percentages and missing operands, and they mark
 * wrong answers negatively, which makes knowing when to skip part of the
 * skill. This module generates to those formats.
 *
 * Calibration follows candidate reports of the real tests rather than what is
 * comfortable at the pace. The first version of this module kept every
 * multiplier to a single digit, a teen or a multiple of five on the theory
 * that six seconds a question ruled anything harder out. Students who then sat
 * the real thing came back saying it was much easier than the test, and the
 * accounts of the real papers agree with them: two digit by two digit
 * products, three digit sums, decimal times decimal, fraction to decimal
 * conversions, awkward percentages and answers that go negative, all at the
 * same six seconds. The reported pass line of around 55 out of 80 is not a
 * sign the questions are easy; it is a sign candidates skip the ones that
 * are not, which is exactly the skill negative marking measures.
 *
 * Two mechanical choices:
 *
 *  - Subtraction and division are generated as the inverses of addition and
 *    multiplication, so answers stay clean without rejection sampling.
 *  - Each kind keeps a share of quicker questions alongside the hard ones,
 *    because the real papers do too and the skip decision only exists when
 *    the run is uneven.
 *
 * All arithmetic is exact: values are rationals, never binary floats, so a
 * question can never present 0.30000000000000004.
 */

export interface Rational {
  n: number;
  d: number;
}

export type QuestionKind =
  | "int_add"
  | "int_sub"
  | "int_mul"
  | "int_div"
  | "decimal"
  | "fraction"
  | "percent"
  | "missing";

export const KIND_LABELS: Record<QuestionKind, string> = {
  int_add: "Addition",
  int_sub: "Subtraction",
  int_mul: "Multiplication",
  int_div: "Division",
  decimal: "Decimals",
  fraction: "Fractions",
  percent: "Percentages",
  missing: "Missing operand",
};

export interface OaQuestion {
  kind: QuestionKind;
  prompt: string;
  answer: Rational;
  /** Canonical answer text, e.g. "430", "1.21", "11/8". */
  display: string;
  /** Present for multiple-choice modes; index 0..3 of the correct option. */
  options?: string[];
  correctIndex?: number;
  /**
   * Wrong answers this specific question invites, supplied by the generator
   * where only it knows the operands. Used ahead of the generic error modes.
   */
  distractors?: Rational[];
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function rational(n: number, d = 1): Rational {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function rationalEquals(a: Rational, b: Rational): boolean {
  return a.n * b.d === b.n * a.d;
}

export function toNumber(r: Rational): number {
  return r.n / r.d;
}

/** Renders a rational the way the question expects it to be answered. */
export function formatRational(r: Rational, asFraction: boolean): string {
  if (r.d === 1) return String(r.n);
  if (asFraction) return `${r.n}/${r.d}`;
  // Terminating decimal when the denominator only has factors 2 and 5.
  let d = r.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  if (d === 1) {
    const value = r.n / r.d;
    return String(Number(value.toFixed(6)));
  }
  return `${r.n}/${r.d}`;
}

/**
 * Parses a typed answer: integers, decimals, fractions and percentages.
 * Returns null when the input is not a number the grader understands.
 */
export function parseAnswer(input: string): Rational | null {
  const text = input.trim().replace(/\s+/g, "");
  if (!text) return null;
  const fraction = /^(-?\d+)\/(\d+)$/.exec(text);
  if (fraction) {
    const d = Number(fraction[2]);
    if (d === 0) return null;
    return rational(Number(fraction[1]), d);
  }
  if (!/^-?\d*\.?\d+$/.test(text)) return null;
  const [whole, decimals = ""] = text.split(".");
  const scale = 10 ** decimals.length;
  const sign = whole.startsWith("-") ? -1 : 1;
  const digits = Number(`${whole.replace("-", "") || "0"}${decimals}`);
  if (!Number.isFinite(scale) || !Number.isFinite(digits)) return null;
  return rational(sign * digits, scale);
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

/** Denominators a candidate is expected to add and multiply in their head. */
const FRACTION_DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12] as const;
/**
 * Denominators whose decimal forms the real tests assume you know cold, so a
 * conversion question is recall rather than long division. Eighths and
 * sixteenths are listed twice because they are the ones that get asked.
 */
const TERMINATING_DENOMINATORS = [4, 5, 8, 8, 16, 16, 20, 25, 40, 50] as const;
/** One factor of a decimal product is always a value with a known shape. */
const NICE_DECIMALS = [
  rational(1, 5),
  rational(1, 4),
  rational(3, 10),
  rational(2, 5),
  rational(1, 2),
  rational(3, 5),
  rational(7, 10),
  rational(3, 4),
  rational(4, 5),
  rational(9, 10),
  rational(6, 5),
  rational(3, 2),
  rational(5, 2),
  rational(1, 20),
  rational(3, 20),
  rational(1, 8),
] as const;
/**
 * Percentages in tenths of a percent, so 12.5% and 17.5% stay exact. The
 * real papers lean on the ones that are two steps rather than one: 12.5% is
 * an eighth, 17.5% is 10% plus 5% plus 2.5%, 65% is 50% plus 15%.
 */
const PERCENT_TENTHS = [
  25, 50, 75, 125, 150, 175, 300, 350, 400, 450, 600, 650, 750, 850, 900,
] as const;
/** Round percentages, for the questions where the percentage is the answer. */
const WHOLE_PERCENTAGES = [5, 10, 12.5, 15, 20, 25, 30, 35, 40, 45, 60, 65, 75, 80, 85, 90];
/** Divisors for decimal division, chosen so the inverse is a known reciprocal. */
const DECIMAL_DIVISORS = [
  rational(1, 5),
  rational(1, 4),
  rational(3, 10),
  rational(2, 5),
  rational(1, 2),
  rational(3, 5),
  rational(7, 10),
  rational(3, 4),
  rational(4, 5),
  rational(9, 10),
  rational(1, 20),
  rational(1, 50),
  rational(6, 5),
  rational(3, 2),
  rational(5, 2),
] as const;

/** Multipliers a candidate can do in a couple of seconds. */
function friendlyMultiplier(rng: () => number): number {
  const roll = rng();
  if (roll < 0.6) return randInt(2, 9, rng); // single digit
  if (roll < 0.85) return randInt(11, 19, rng); // teens
  return pick([15, 20, 25, 30, 40, 50], rng); // round-ish
}

/** Two digit by two digit product: 17 × 23 and its like, the reported staple. */
function twoDigitPair(rng: () => number): [number, number] {
  const a = randInt(12, 29, rng);
  const b = randInt(12, 49, rng);
  return rng() < 0.5 ? [a, b] : [b, a];
}

/**
 * Wrong answers a two digit product invites: dropping the cross terms (17 × 23
 * read as 10 × 20 plus 7 × 3), and being one multiplicand out either way.
 */
function productDistractors(a: number, b: number): Rational[] {
  const tensA = Math.floor(a / 10) * 10;
  const tensB = Math.floor(b / 10) * 10;
  return [
    rational(tensA * tensB + (a - tensA) * (b - tensB)),
    rational(a * (b + 1)),
    rational(a * (b - 1)),
    rational((a + 1) * b),
    rational((a - 1) * b),
  ];
}

/** Writes a rational as the prompt shows it. */
function show(r: Rational, asFraction = false): string {
  return formatRational(r, asFraction);
}

/** A proper fraction in lowest terms over one of the mental denominators. */
function properFraction(rng: () => number): Rational {
  const d = pick(FRACTION_DENOMINATORS, rng);
  let n = randInt(1, d - 1, rng);
  while (gcd(n, d) !== 1) n = randInt(1, d - 1, rng);
  return rational(n, d);
}

/**
 * The same digits with two neighbours swapped: 391 read as 319, 0.375 as
 * 0.357. A transposition is the commonest slip on a multiple choice paper
 * because it survives every sanity check the candidate has time for.
 */
function digitSwap(r: Rational, asFraction: boolean): Rational | null {
  const text = formatRational(r, asFraction);
  if (text.includes("/")) return null;
  const chars = text.split("");
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const here = chars[i];
    const before = chars[i - 1];
    if (/\d/.test(here) && /\d/.test(before) && here !== before) {
      [chars[i], chars[i - 1]] = [before, here];
      return parseAnswer(chars.join(""));
    }
  }
  return null;
}

function generateCore(
  kind: Exclude<QuestionKind, "missing">,
  rng: () => number,
  negatives: boolean,
): OaQuestion {
  switch (kind) {
    case "int_add": {
      const roll = rng();
      if (roll < 0.25) {
        // Three two digit terms: the carry has to be held across two steps.
        const a = randInt(12, 99, rng);
        const b = randInt(12, 99, rng);
        const c = randInt(12, 99, rng);
        const sum = a + b + c;
        return { kind, prompt: `${a} + ${b} + ${c}`, answer: rational(sum), display: String(sum) };
      }
      if (roll < 0.4) {
        const a = randInt(1000, 4999, rng);
        const b = randInt(100, 999, rng);
        return { kind, prompt: `${a} + ${b}`, answer: rational(a + b), display: String(a + b) };
      }
      const a = randInt(100, 999, rng);
      const b = randInt(100, 999, rng);
      return { kind, prompt: `${a} + ${b}`, answer: rational(a + b), display: String(a + b) };
    }
    case "int_sub": {
      const roll = rng();
      if (negatives && roll < 0.25) {
        // Goes below zero. The real papers do this and a sign slip is the
        // commonest way to lose the mark, so the positive value is offered.
        const a = randInt(100, 599, rng);
        const b = randInt(a + 50, 999, rng);
        const answer = a - b;
        return {
          kind,
          prompt: `${a} − ${b}`,
          answer: rational(answer),
          display: String(answer),
          distractors: [rational(-answer)],
        };
      }
      if (roll < 0.45) {
        // Three terms with mixed signs, so the order of operations matters.
        // The first term clears the second, so this never goes below zero.
        const a = randInt(100, 199, rng);
        const b = randInt(12, 99, rng);
        const c = randInt(12, 99, rng);
        const answer = a - b + c;
        return {
          kind,
          prompt: `${a} − ${b} + ${c}`,
          answer: rational(answer),
          display: String(answer),
          // Subtracting both, as if the plus were a minus.
          distractors: [rational(a - b - c)],
        };
      }
      // Inverse of a three digit addition, so the result is always positive.
      const b = randInt(100, 899, rng);
      const answer = randInt(100, 999 - b, rng);
      return {
        kind,
        prompt: `${answer + b} − ${b}`,
        answer: rational(answer),
        display: String(answer),
      };
    }
    case "int_mul": {
      const roll = rng();
      if (roll < 0.4) {
        const [a, b] = twoDigitPair(rng);
        return {
          kind,
          prompt: `${a} × ${b}`,
          answer: rational(a * b),
          display: String(a * b),
          distractors: productDistractors(a, b),
        };
      }
      if (roll < 0.6) {
        // Three digit by one digit: 234 × 7, a carry on every column.
        const a = randInt(102, 999, rng);
        const b = randInt(3, 9, rng);
        return { kind, prompt: `${a} × ${b}`, answer: rational(a * b), display: String(a * b) };
      }
      if (roll < 0.75) {
        // Squares from 11 to 25 are recall on the real papers.
        const a = randInt(11, 25, rng);
        return {
          kind,
          prompt: `${a} × ${a}`,
          answer: rational(a * a),
          display: String(a * a),
          distractors: productDistractors(a, a),
        };
      }
      const a = friendlyMultiplier(rng);
      const b = randInt(12, 99, rng);
      return { kind, prompt: `${a} × ${b}`, answer: rational(a * b), display: String(a * b) };
    }
    case "int_div": {
      const roll = rng();
      if (roll < 0.35) {
        // Two digit divisor, two digit quotient: 1224 ÷ 36.
        const [a, b] = twoDigitPair(rng);
        return {
          kind,
          prompt: `${a * b} ÷ ${a}`,
          answer: rational(b),
          display: String(b),
          distractors: [rational(b + 1), rational(b - 1), rational(b + 10), rational(b - 10)],
        };
      }
      if (roll < 0.65) {
        // Does not go exactly: 135 ÷ 12 is 11.25. The divisor is a multiple
        // of the denominator so the dividend stays a whole number.
        const d = pick([2, 4, 5, 8], rng);
        const divisor = d * randInt(Math.max(2, Math.ceil(3 / d)), Math.floor(25 / d), rng);
        let m = randInt(d * 3 + 1, d * 24, rng);
        if (m % d === 0) m += 1;
        const answer = rational(m, d);
        const dividend = (divisor / d) * m;
        return {
          kind,
          prompt: `${dividend} ÷ ${divisor}`,
          answer,
          display: show(answer),
        };
      }
      if (roll < 0.85) {
        // Three digit by one digit with a three digit quotient: 861 ÷ 7.
        const a = randInt(3, 9, rng);
        const b = randInt(23, 199, rng);
        return { kind, prompt: `${a * b} ÷ ${a}`, answer: rational(b), display: String(b) };
      }
      const a = friendlyMultiplier(rng);
      const b = randInt(12, 99, rng);
      return { kind, prompt: `${a * b} ÷ ${a}`, answer: rational(b), display: String(b) };
    }
    case "decimal": {
      const roll = rng();
      if (roll < 0.3) {
        // Decimal times decimal: 0.4 × 0.25, 1.2 × 0.35. One factor has a
        // known shape, the other is any two digits; the point is the question.
        const nice = pick(NICE_DECIMALS, rng);
        // An eighth against two decimal places runs to five, which nobody
        // could read off an option, so it only meets one place.
        const scale = nice.d === 8 ? 10 : pick([10, 100], rng);
        const other = rational(randInt(11, 99, rng), scale);
        const [a, b] = rng() < 0.5 ? [nice, other] : [other, nice];
        const answer = rational(a.n * b.n, a.d * b.d);
        return {
          kind,
          prompt: `${show(a)} × ${show(b)}`,
          answer,
          display: show(answer),
          distractors: [
            rational(answer.n * 100, answer.d),
            rational(answer.n, answer.d * 100),
            rational(answer.n * 10, answer.d),
            rational(answer.n, answer.d * 10),
          ],
        };
      }
      if (roll < 0.55) {
        // Dividing by a decimal: 56 ÷ 0.7, 0.36 ÷ 0.6, 4.5 ÷ 0.05. Built as
        // the inverse so the quotient is the clean number.
        const divisor = pick(DECIMAL_DIVISORS, rng);
        const quotient =
          rng() < 0.6 ? rational(randInt(3, 99, rng)) : rational(randInt(3, 99, rng), 10);
        const dividend = rational(quotient.n * divisor.n, quotient.d * divisor.d);
        return {
          kind,
          prompt: `${show(dividend)} ÷ ${show(divisor)}`,
          answer: quotient,
          display: show(quotient),
          // Multiplying by the divisor instead of dividing, and the point slips.
          distractors: [
            rational(dividend.n * divisor.n, dividend.d * divisor.d),
            rational(quotient.n * 10, quotient.d),
            rational(quotient.n, quotient.d * 10),
          ],
        };
      }
      if (roll < 0.8) {
        // Addition and subtraction with mismatched decimal places: 12.75 + 3.8,
        // 20 − 7.35. Lining the points up is the whole question.
        const hundredths = randInt(101, 2999, rng);
        let tenths = randInt(11, 99, rng);
        if (tenths % 10 === 0) tenths += 1;
        const a = rational(hundredths, 100);
        const b = rational(tenths, 10);
        if (rng() < 0.5) {
          const answer = rational(a.n * b.d + b.n * a.d, a.d * b.d);
          return {
            kind,
            prompt: `${show(a)} + ${show(b)}`,
            answer,
            display: show(answer),
            // Adding the digits as if they had the same number of places, so
            // 3.8 is read as 0.38. Built from the raw counts, not the reduced
            // rationals, which would give a different wrong number.
            distractors: [rational(hundredths + tenths, 100)],
          };
        }
        const whole = rational(randInt(30, 60, rng));
        const answer = rational(whole.n * a.d - a.n, a.d);
        return {
          kind,
          prompt: `${show(whole)} − ${show(a)}`,
          answer,
          display: show(answer),
        };
      }
      // Decimal times a two digit whole number: 3.7 × 12, 0.45 × 16.
      const scale = pick([10, 100], rng);
      const a = rational(randInt(11, 99, rng), scale);
      const b = randInt(11, 29, rng);
      const answer = rational(a.n * b, a.d);
      return { kind, prompt: `${show(a)} × ${b}`, answer, display: show(answer) };
    }
    case "fraction": {
      const roll = rng();
      if (roll < 0.3) {
        // Fraction to decimal: 3/8, 7/20, 9/16. Recall, not division.
        const d = pick(TERMINATING_DENOMINATORS, rng);
        let n = randInt(1, d - 1, rng);
        // Keep the fraction in lowest terms so 4/8 does not appear as 1/2.
        while (gcd(n, d) !== 1) n = randInt(1, d - 1, rng);
        const answer = rational(n, d);
        return {
          kind,
          prompt: `${n}/${d} as a decimal`,
          answer,
          display: show(answer),
          // The neighbouring conversions, which is how these get misremembered.
          // Never the whole number above, which nobody would pick.
          distractors: n + 1 < d ? [rational(n + 1, d), rational(n - 1, d)] : [rational(n - 1, d)],
        };
      }
      if (roll < 0.45) {
        // Decimal to fraction: 0.625 is 5/8, 0.35 is 7/20.
        const d = pick(TERMINATING_DENOMINATORS, rng);
        let n = randInt(1, d - 1, rng);
        while (gcd(n, d) !== 1) n = randInt(1, d - 1, rng);
        const answer = rational(n, d);
        return {
          kind,
          prompt: `${show(answer)} as a fraction`,
          answer,
          display: show(answer, true),
          distractors: [rational(n + 1, d), rational(n - 1, d), rational(n, d * 2)],
        };
      }
      if (roll < 0.6) {
        // A fraction of a whole number: 1/8 of 560, 2/3 of 45.
        const d = pick(FRACTION_DENOMINATORS, rng);
        let n = randInt(1, d - 1, rng);
        while (gcd(n, d) !== 1) n = randInt(1, d - 1, rng);
        const quotient = randInt(7, 99, rng);
        const base = quotient * d;
        const answer = rational(n * quotient);
        return {
          kind,
          prompt: `${n}/${d} of ${base}`,
          answer,
          display: show(answer),
          // Forgetting to multiply by the numerator, or being one off in it.
          distractors: [
            rational(quotient),
            rational((n + 1) * quotient),
            rational((n - 1) * quotient),
          ],
        };
      }
      // Operands in lowest terms, so 2/12 is asked as 1/6.
      const first = properFraction(rng);
      const second = properFraction(rng);
      const { n: n1, d: d1 } = first;
      const { n: n2, d: d2 } = second;
      if (roll < 0.75) {
        const answer = rational(n1 * d2 + n2 * d1, d1 * d2);
        return {
          kind,
          prompt: `${n1}/${d1} + ${n2}/${d2}`,
          answer,
          display: show(answer, true),
        };
      }
      if (roll < 0.85) {
        // Subtraction, built as the inverse of an addition so the result is
        // always positive and never zero.
        const answer = rational(n1, d1);
        const b = rational(n2, d2);
        const a = rational(answer.n * b.d + b.n * answer.d, answer.d * b.d);
        return {
          kind,
          prompt: `${show(a, true)} − ${show(b, true)}`,
          answer,
          display: show(answer, true),
        };
      }
      if (roll < 0.93) {
        const answer = rational(n1 * n2, d1 * d2);
        return {
          kind,
          prompt: `${n1}/${d1} × ${n2}/${d2}`,
          answer,
          display: show(answer, true),
        };
      }
      // Division: flip and multiply. 3/4 ÷ 3/8 is 2.
      const answer = rational(n1 * d2, d1 * n2);
      return {
        kind,
        prompt: `${n1}/${d1} ÷ ${n2}/${d2}`,
        answer,
        display: show(answer, true),
        // Multiplying without flipping.
        distractors: [rational(n1 * n2, d1 * d2)],
      };
    }
    case "percent": {
      const roll = rng();
      if (roll < 0.2) {
        // Compounding change: catches anyone who thinks two 10% rises is 20%.
        const base = pick([100, 200, 400, 500, 1000], rng);
        const pct = pick([10, 20, 50], rng);
        const up = rng() < 0.5;
        const factor = up ? 100 + pct : 100 - pct;
        const answer = rational(base * factor * factor, 10000);
        // The classic slip: adding the two moves instead of compounding them,
        // so two 10% rises read as 20% rather than 21%.
        const added = rational(base * (up ? 100 + 2 * pct : 100 - 2 * pct), 100);
        return {
          kind,
          prompt: `${base} ${up ? "increased" : "decreased"} by ${pct}%, then ${up ? "increased" : "decreased"} by ${pct}% again`,
          answer,
          display: show(answer),
          distractors: [added],
        };
      }
      if (roll < 0.45) {
        // X is what percent of Y. The base is the thing people get wrong.
        const pct = pick(WHOLE_PERCENTAGES, rng);
        const whole = pick([20, 25, 40, 50, 60, 80, 120, 150, 160, 200, 240, 250, 400], rng);
        const part = rational(whole * pct * 10, 1000);
        if (part.d !== 1) {
          // The percentage does not land on a whole part of this base; fall
          // back to a pairing that always does.
          const safePct = pick([10, 20, 25, 40, 60, 75, 80], rng);
          const safePart = (whole * safePct) / 100;
          return {
            kind,
            prompt: `${safePart} is what % of ${whole}?`,
            answer: rational(safePct),
            display: String(safePct),
            distractors: [rational(100 - safePct), rational(safePct * 2), rational(safePct, 2)],
          };
        }
        return {
          kind,
          prompt: `${part.n} is what % of ${whole}?`,
          answer: rational(pct * 10, 10),
          display: show(rational(pct * 10, 10)),
          // The complement, and the base taken as half or twice what it is.
          distractors: [
            rational((100 - pct) * 10, 10),
            rational(pct * 20, 10),
            rational(pct * 10, 20),
          ],
        };
      }
      if (roll < 0.65) {
        // Percentage change from one value to another, either direction, so
        // the answer can be negative and the base is the starting value.
        const from = pick([40, 50, 60, 80, 120, 125, 150, 160, 200, 240, 250, 400, 500], rng);
        const pct = pick(
          negatives
            ? [-40, -30, -25, -20, -15, -10, -5, 5, 10, 15, 20, 25, 30, 40, 50]
            : [5, 10, 15, 20, 25, 30, 40, 50, 60, 75],
          rng,
        );
        const to = rational(from * (100 + pct), 100);
        if (to.d !== 1) {
          const safePct = pick(negatives ? [-25, -20, -10, 10, 20, 25, 50] : [10, 20, 25, 50], rng);
          const safeTo = (from * (100 + safePct)) / 100;
          return {
            kind,
            prompt: `% change from ${from} to ${safeTo}`,
            answer: rational(safePct),
            display: String(safePct),
            distractors: [rational((safeTo - from) * 100, safeTo), rational(-safePct)],
          };
        }
        return {
          kind,
          prompt: `% change from ${from} to ${to.n}`,
          answer: rational(pct),
          display: String(pct),
          // Dividing by the new value rather than the old one, and the sign.
          distractors: [rational((to.n - from) * 100, to.n), rational(-pct)],
        };
      }
      // An awkward percentage of a number: 12.5% of 640, 17.5% of 200, 65% of
      // 140. The base is a multiple of four so the answer has at most two
      // decimal places.
      const tenths = pick(PERCENT_TENTHS, rng);
      const base = randInt(3, 40, rng) * pick([4, 8, 20, 40], rng);
      const answer = rational(base * tenths, 1000);
      return {
        kind,
        prompt: `${show(rational(tenths, 10))}% of ${base}`,
        answer,
        display: show(answer),
      };
    }
  }
}

/** A missing operand question: `? × 17 = 391`, `0.4 × ? = 0.1`, `3/4 × ? = 12`. */
function toMissingOperand(rng: () => number): OaQuestion {
  const roll = rng();
  if (roll < 0.3) {
    const [a, b] = twoDigitPair(rng);
    return {
      kind: "missing",
      prompt: `? × ${a} = ${a * b}`,
      answer: rational(b),
      display: String(b),
      distractors: [rational(b + 1), rational(b - 1), rational(b + 10), rational(b - 10)],
    };
  }
  if (roll < 0.5) {
    const answer = randInt(100, 999, rng);
    const b = randInt(100, 999, rng);
    return {
      kind: "missing",
      prompt: `${b} + ? = ${b + answer}`,
      answer: rational(answer),
      display: String(answer),
    };
  }
  if (roll < 0.7) {
    // Decimal factor: 0.4 × ? = 0.1, so the answer is 0.25.
    const a = pick(DECIMAL_DIVISORS, rng);
    const answer = pick(DECIMAL_DIVISORS, rng);
    const product = rational(a.n * answer.n, a.d * answer.d);
    return {
      kind: "missing",
      prompt: `${show(a)} × ? = ${show(product)}`,
      answer,
      display: show(answer),
      distractors: [rational(answer.n * 10, answer.d), rational(answer.n, answer.d * 10)],
    };
  }
  if (roll < 0.85) {
    // Missing dividend with a decimal quotient: ? ÷ 8 = 13.5, so 108.
    const divisor = pick([4, 6, 8, 12, 16], rng);
    const quotient = rational(randInt(21, 199, rng), 2);
    const answer = rational(quotient.n * divisor, quotient.d);
    return {
      kind: "missing",
      prompt: `? ÷ ${divisor} = ${show(quotient)}`,
      answer,
      display: show(answer),
      // Dividing instead of multiplying back.
      distractors: [rational(quotient.n, quotient.d * divisor)],
    };
  }
  // Fraction factor: 3/4 × ? = 12, so 16.
  const d = pick([2, 3, 4, 5, 6, 8], rng);
  let n = randInt(1, d - 1, rng);
  while (gcd(n, d) !== 1) n = randInt(1, d - 1, rng);
  const answer = randInt(4, 40, rng) * d;
  const product = (answer / d) * n;
  return {
    kind: "missing",
    prompt: `${n}/${d} × ? = ${product}`,
    answer: rational(answer),
    display: String(answer),
    // Multiplying by the fraction again instead of dividing by it.
    distractors: [rational(product * n, d), rational(product * d)],
  };
}

/**
 * One question of a kind. `negatives` allows answers below zero, which the
 * real papers ask; a typed mode turns it off because a phone's decimal keypad
 * has no minus key and the typed format has no skip to fall back on.
 */
export function generateQuestion(
  kind: QuestionKind,
  rng: () => number = Math.random,
  negatives = true,
): OaQuestion {
  return kind === "missing" ? toMissingOperand(rng) : generateCore(kind, rng, negatives);
}

/**
 * Distractors built from the mistakes people actually make, so a question
 * cannot be answered by eliminating implausible options. Random distractors
 * would let a candidate score without doing the arithmetic.
 */
export function buildOptions(question: OaQuestion, rng: () => number = Math.random): OaQuestion {
  const asFraction = question.display.includes("/");
  const correct = question.answer;
  const candidates: Rational[] = [];
  const add = (r: Rational | null) => {
    if (!r || r.d === 0 || !Number.isFinite(r.n) || !Number.isFinite(r.d)) return;
    // A positive answer never offers a zero or negative option; a negative
    // answer offers both signs, because the sign is the mistake being tested.
    if (r.n <= 0 && correct.n > 0) return;
    if (rationalEquals(r, correct)) return;
    // Every option must be written the same way as the answer. A "1520/7"
    // sitting among decimals can be eliminated on sight, which is exactly
    // what distractors are meant to prevent.
    if (formatRational(r, asFraction).includes("/") !== asFraction) return;
    // Nothing runs to five decimal places, on the same rule as the answers.
    if (!asFraction && /\d\.\d{5,}/.test(formatRational(r, false))) return;
    // A whole number answer keeps whole number options: 25.9 next to 259 on
    // an integer question can be eliminated on sight the same way.
    if (correct.d === 1 && r.d !== 1) return;
    if (candidates.some((c) => rationalEquals(c, r))) return;
    candidates.push(r);
  };

  // Mistakes the generator identified for this specific question come first,
  // and are drawn ahead of the generic slips below.
  for (const supplied of question.distractors ?? []) add(supplied);
  const suppliedCount = candidates.length;

  // Place-value slip.
  add(rational(correct.n * 10, correct.d));
  add(rational(correct.n, correct.d * 10));
  // Transposed digits.
  add(digitSwap(correct, asFraction));
  // Off-by-a-carry.
  add(rational(correct.n + correct.d, correct.d));
  add(rational(correct.n - correct.d, correct.d));
  add(rational(correct.n + 10 * correct.d, correct.d));
  add(rational(correct.n - 10 * correct.d, correct.d));
  if (question.kind === "fraction") {
    // Adding numerators and denominators straight across.
    const parts = /(\d+)\/(\d+)\s*[+×−÷]\s*(\d+)\/(\d+)/.exec(question.prompt);
    if (parts) {
      const [, n1, d1, n2, d2] = parts.map(Number);
      add(rational(n1 + n2, d1 + d2));
      add(rational(n1 * n2, d1 * d2));
      add(rational(n1 * d2 + n2 * d1, d1 * d2));
    }
  }

  const chosen: Rational[] = [];
  const supplied = candidates.slice(0, suppliedCount);
  const generic = candidates.slice(suppliedCount);
  for (const pool of [supplied, generic]) {
    while (chosen.length < 3 && pool.length > 0) {
      chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
  }
  // Top up if the error modes did not yield enough distinct values.
  let bump = 2;
  while (chosen.length < 3) {
    const candidate = rational(correct.n + bump * correct.d, correct.d);
    if (
      !rationalEquals(candidate, correct) &&
      !chosen.some((c) => rationalEquals(c, candidate)) &&
      (candidate.n > 0 || correct.n <= 0)
    ) {
      chosen.push(candidate);
    }
    bump += 1;
  }

  const all = [correct, ...chosen];
  // Shuffle so the answer's position carries no information.
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return {
    ...question,
    options: all.map((r) => formatRational(r, asFraction)),
    correctIndex: all.findIndex((r) => rationalEquals(r, correct)),
  };
}

export interface OaTestMode {
  key: string;
  label: string;
  /** Shown as the descriptive subtitle; never claims to be the real test. */
  blurb: string;
  questions: number;
  seconds: number;
  /** Multiple choice, or type the answer. */
  choice: boolean;
  scoring: { correct: number; wrong: number; skipped: number };
  /** Whether a skip control is offered. */
  allowSkip: boolean;
  /** Relative weights per question kind. */
  mix: Partial<Record<QuestionKind, number>>;
  /** Whether pen and paper is allowed on the real thing. */
  paperAllowed: boolean;
}

const BALANCED_MIX: Partial<Record<QuestionKind, number>> = {
  int_add: 13,
  int_sub: 12,
  int_mul: 12,
  int_div: 10,
  decimal: 20,
  fraction: 15,
  percent: 8,
  missing: 10,
};

export const OA_TEST_MODES: OaTestMode[] = [
  {
    key: "sprint_80_8",
    label: "80 in 8",
    blurb:
      "80 questions in 8 minutes, +1 for a correct answer and −1 for a wrong one, and no skip: each question needs an answer before the next appears. The format used by Optiver-style trading assessments: two digit by two digit products, decimal times decimal, fraction and decimal conversions, awkward percentages and answers that go negative, at six seconds each.",
    questions: 80,
    seconds: 480,
    choice: true,
    scoring: { correct: 1, wrong: -1, skipped: 0 },
    // Sources disagree on a skip here: two prep providers say there is none,
    // one says it costs a point and two say it is free. Training without one
    // is the reading that cannot catch a candidate out on the day
    // (docs/oa-interface-research.md).
    allowSkip: false,
    mix: BALANCED_MIX,
    paperAllowed: true,
  },
  {
    key: "typed_80_8",
    label: "80 in 8, typed",
    blurb:
      "The same eight-minute sprint at the same difficulty, but you type every answer and there are no fractions, in the style of Akuna-style assessments.",
    questions: 80,
    seconds: 480,
    choice: false,
    scoring: { correct: 1, wrong: -1, skipped: 0 },
    allowSkip: false,
    mix: {
      int_add: 18,
      int_sub: 16,
      int_mul: 18,
      int_div: 14,
      decimal: 22,
      percent: 6,
      missing: 6,
    },
    paperAllowed: true,
  },
  {
    key: "sprint_50_5",
    label: "50 in 5",
    blurb:
      "50 questions in 5 minutes, percentage-change heavy, in the style of Maven-style assessments. Pure mental arithmetic, no paper.",
    questions: 50,
    seconds: 300,
    choice: true,
    scoring: { correct: 1, wrong: -1, skipped: 0 },
    allowSkip: true,
    mix: {
      int_add: 12,
      int_sub: 10,
      int_mul: 12,
      int_div: 10,
      decimal: 18,
      fraction: 8,
      percent: 22,
      missing: 8,
    },
    paperAllowed: false,
  },
  {
    key: "sprint_60_6",
    label: "60 in 6",
    blurb:
      "60 questions in 6 minutes, in the style of Flow Traders-style assessments. Six seconds a question with no skip, heavy on two and three digit multiplication and fraction conversions.",
    questions: 60,
    seconds: 360,
    choice: true,
    // Six seconds a question is the tightest pace of any mode here, so the mix
    // leans on the two skills that have to be recall rather than working out:
    // fraction conversions and short multiplication. Nobody computes 7/16 at
    // this speed, they remember it.
    scoring: { correct: 1, wrong: -1, skipped: 0 },
    // The practice test Flow Traders links candidates to says a question
    // cannot be skipped (docs/oa-interface-research.md).
    allowSkip: false,
    mix: {
      int_add: 10,
      int_sub: 9,
      int_mul: 20,
      int_div: 11,
      decimal: 14,
      fraction: 18,
      percent: 12,
      missing: 6,
    },
    paperAllowed: true,
  },
];

/** Picks the next question kind from a mode's weighting. */
export function pickKind(
  mix: Partial<Record<QuestionKind, number>>,
  rng: () => number = Math.random,
): QuestionKind {
  const entries = Object.entries(mix) as Array<[QuestionKind, number]>;
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [kind, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return entries[entries.length - 1][0];
}

/**
 * Builds a mode's questions up front, avoiding two of the same type in a row
 * where the mix allows it, because these tests deliberately switch type to
 * break the candidate's rhythm rather than grouping easy questions together.
 */
export function buildTest(mode: OaTestMode, rng: () => number = Math.random): OaQuestion[] {
  const questions: OaQuestion[] = [];
  let lastKind: QuestionKind | null = null;
  while (questions.length < mode.questions) {
    let kind = pickKind(mode.mix, rng);
    // Never two of the same type in a row. Practising a skill interleaved with
    // others rather than in blocks is one of the largest effects in the maths
    // education literature, and it also matches how these tests are built:
    // they switch type constantly to stop you settling into a rhythm.
    for (let attempt = 0; attempt < 8 && kind === lastKind; attempt++) {
      kind = pickKind(mode.mix, rng);
    }
    lastKind = kind;
    // Answers below zero need a minus key, which a phone's decimal keypad
    // does not have, so only the multiple choice modes ask for them.
    const question = generateQuestion(kind, rng, mode.choice);
    questions.push(mode.choice ? buildOptions(question, rng) : question);
  }
  return questions;
}

/**
 * Expected value of a blind guess, which is what makes the skip decision real.
 * With four options and a one-point penalty it is −0.5 a question, so guessing
 * is strictly worse than leaving it.
 */
export function guessExpectedValue(mode: OaTestMode, optionCount = 4): number {
  if (!mode.choice) return mode.scoring.wrong;
  const p = 1 / optionCount;
  return p * mode.scoring.correct + (1 - p) * mode.scoring.wrong;
}

export interface OaAnswerRecord {
  kind: QuestionKind;
  correct: boolean;
  skipped: boolean;
  /** Milliseconds spent on the question. */
  ms: number;
  prompt: string;
  /** The right answer, for the review pass. */
  expected: string;
  /** What the player actually answered, when they answered. */
  given?: string;
}

/**
 * Method hints shown in the review after a test. Telling someone only that
 * they were wrong is close to worthless for learning; telling them how to do
 * the question is one of the largest measured effects in the feedback
 * literature, so the review is where the teaching happens rather than during
 * the timed run.
 */
export const STRATEGY_HINTS: Record<QuestionKind, string> = {
  int_add:
    "Add the hundreds, then the tens, then the units, left to right: 347 + 586 is 800, 920, 933.",
  int_sub:
    "Subtract to the nearest hundred or ten, then give back the difference: 754 − 397 is 754 − 400 + 3. When the answer goes negative, swap the numbers and put the sign on at the end.",
  int_mul:
    "Split one operand: 17 × 23 is 17 × 20 plus 17 × 3. For anything near a round number, go over and back: 19 × 24 is 20 × 24 minus 24. Squares from 11 to 25 are worth knowing cold.",
  int_div:
    "Work out what the divisor goes into: for 1224 ÷ 36, note 36 × 30 = 1080, leaving 144 = 36 × 4. When it does not go exactly, the remainder over the divisor is a fraction you know: 3 over 12 is 0.25.",
  decimal:
    "Ignore the points, do the whole-number sum, then put the point back by counting decimal places. To divide by a decimal, multiply both sides until the divisor is whole: 56 ÷ 0.7 is 560 ÷ 7.",
  fraction:
    "Know the conversions for halves through twentieths and sixteenths cold. To add, use the smallest common denominator, not the product: for 5/6 + 3/8 use 24, not 48. To divide, flip the second fraction and multiply.",
  percent:
    "Build awkward percentages from easy ones: 17.5% is 10% plus 5% plus 2.5%. Percentage change is always over the starting value. Chain changes as multipliers: two 10% rises is ×1.21, not ×1.2.",
  missing:
    "Reverse the operation: a × ? = c is c ÷ a, and a + ? = c is c − a. A fraction or decimal factor reverses the same way: 3/4 × ? = 12 is 12 ÷ 3/4, so 16.",
};

/**
 * The wrong answer usually says what went wrong. These are the common slips,
 * detected by comparing what was given with what was expected.
 */
export function diagnoseError(expected: Rational, given: Rational): string | null {
  if (rationalEquals(expected, given)) return null;
  const e = toNumber(expected);
  const g = toNumber(given);
  if (e === 0 || g === 0) return null;
  for (const factor of [10, 100, 0.1, 0.01]) {
    if (Math.abs(g - e * factor) < 1e-9) {
      return "Right digits, wrong size: the decimal point or a zero slipped.";
    }
  }
  const diff = Math.abs(g - e);
  const near = (target: number) => Math.abs(diff - target) < 1e-9;
  if (near(10) || near(100) || near(1000)) {
    return "Out by exactly a power of ten: a carry went missing.";
  }
  if (near(1)) return "Out by one, most likely a carry or a borrow.";
  if (diff / Math.abs(e) < 0.02) {
    return "Very close, you estimated where the question needed the exact value.";
  }
  return null;
}

export interface OaResult {
  net: number;
  correct: number;
  wrong: number;
  skipped: number;
  attempted: number;
  accuracy: number;
  /** Per-kind accuracy and pace, for spotting the weak area. */
  byKind: Array<{
    kind: QuestionKind;
    attempted: number;
    correct: number;
    accuracy: number;
    averageMs: number;
  }>;
  /** Net points a perfect skip policy would have saved. */
  guessingCost: number;
}

export function scoreTest(mode: OaTestMode, records: OaAnswerRecord[]): OaResult {
  const attemptedRecords = records.filter((r) => !r.skipped);
  const correct = attemptedRecords.filter((r) => r.correct).length;
  const wrong = attemptedRecords.length - correct;
  const skipped = records.filter((r) => r.skipped).length;
  const net = correct * mode.scoring.correct + wrong * mode.scoring.wrong;

  const kinds = [...new Set(records.map((r) => r.kind))];
  const byKind = kinds
    .map((kind) => {
      const forKind = records.filter((r) => r.kind === kind && !r.skipped);
      const rightForKind = forKind.filter((r) => r.correct).length;
      return {
        kind,
        attempted: forKind.length,
        correct: rightForKind,
        accuracy: forKind.length > 0 ? rightForKind / forKind.length : 0,
        averageMs:
          forKind.length > 0 ? forKind.reduce((sum, r) => sum + r.ms, 0) / forKind.length : 0,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  return {
    net,
    correct,
    wrong,
    skipped,
    attempted: attemptedRecords.length,
    accuracy: attemptedRecords.length > 0 ? correct / attemptedRecords.length : 0,
    byKind,
    // Every wrong answer cost the penalty plus the zero it would have scored.
    guessingCost: wrong * -mode.scoring.wrong,
  };
}
