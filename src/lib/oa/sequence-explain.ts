// Copied from the website (simplytk-mentor-hub src/lib/sequence-explain.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

import {
  fAdd,
  fDiv,
  fEq,
  fIsInt,
  fMul,
  fSub,
  fVal,
  frac,
  fracText,
  parseAnswerInput,
  SEQUENCE_BANK,
  type Frac,
} from "./sequence-bank";

/**
 * Worked solutions for the Sequences drills.
 *
 * The bank stores each question's shown terms and answer but not its rule,
 * so the rule is re-derived here from the values, the same way a candidate
 * would: constant gaps, constant ratios, growing gaps, two interleaved
 * tracks, each term from the two before it, an operation that alternates.
 * When none of those fits, the pattern family the bank recorded gives a
 * hint instead, so no miss is ever shown bare.
 */

/** Parses a displayed term: "17/3", "2^12", "√16", "-4", "2.5". */
export function parseTerm(term: string): Frac | null {
  const text = term.trim();
  const root = /^√(\d+)$/.exec(text);
  if (root) {
    const n = Number(root[1]);
    const r = Math.round(Math.sqrt(n));
    return r * r === n ? frac(r) : null;
  }
  const parsed = parseAnswerInput(text);
  return parsed ? parsed.value : null;
}

const show = (value: Frac): string => fracText(value);

function signed(value: Frac): string {
  return fVal(value) < 0 ? `subtracts ${show(fMul(value, frac(-1)))}` : `adds ${show(value)}`;
}

function allEqual(values: Frac[]): boolean {
  return values.length > 0 && values.every((v) => fEq(v, values[0]));
}

function diffs(values: Frac[]): Frac[] {
  const out: Frac[] = [];
  for (let i = 1; i < values.length; i += 1) out.push(fSub(values[i], values[i - 1]));
  return out;
}

function ratios(values: Frac[]): Frac[] | null {
  const out: Frac[] = [];
  for (let i = 1; i < values.length; i += 1) {
    if (values[i - 1].n === 0) return null;
    out.push(fDiv(values[i], values[i - 1]));
  }
  return out;
}

function describeTrack(values: Frac[]): string | null {
  if (values.length < 2) return null;
  const d = diffs(values);
  if (allEqual(d)) return d[0].n === 0 ? "stays the same" : signed(d[0]).replace(/^(\w+)/, "$1");
  const r = ratios(values);
  if (r && allEqual(r) && !fEq(r[0], frac(1))) return `multiplies by ${show(r[0])}`;
  return null;
}

/** Explains one sequence from its shown terms and answer, or null when no rule fits. */
export function deriveSequenceRule(terms: Frac[], answer: Frac): string | null {
  const all = [...terms, answer];
  if (terms.length < 3) return null;

  // Constant gap.
  const d = diffs(all);
  if (allEqual(d)) {
    return `Each term ${signed(d[0])}: ${show(terms[terms.length - 1])} ${fVal(d[0]) < 0 ? "-" : "+"} ${show(fMul(d[0], frac(fVal(d[0]) < 0 ? -1 : 1)))} = ${show(answer)}.`;
  }

  // Constant ratio.
  const r = ratios(all);
  if (r && allEqual(r)) {
    return `Each term multiplies by ${show(r[0])}: ${show(terms[terms.length - 1])} × ${show(r[0])} = ${show(answer)}.`;
  }

  // Gaps that grow by a constant (quadratic, add the squares, triangular).
  const dd = diffs(d);
  if (d.length >= 3 && allEqual(dd) && dd[0].n !== 0) {
    return `The gaps are ${d.slice(0, -1).map(show).join(", ")}: each gap ${signed(dd[0])}, so the last gap is ${show(d[d.length - 1])} and ${show(terms[terms.length - 1])} + (${show(d[d.length - 1])}) = ${show(answer)}.`;
  }

  // Affine recurrence t[n] = a*t[n-1] + b.
  if (all.length >= 4) {
    const den = fSub(all[1], all[0]);
    if (den.n !== 0) {
      const a = fDiv(fSub(all[2], all[1]), den);
      const b = fSub(all[1], fMul(a, all[0]));
      const holds = all.slice(1).every((v, i) => fEq(v, fAdd(fMul(a, all[i]), b)));
      if (holds && !fEq(a, frac(1)) && !fEq(a, frac(0))) {
        return `Each term is ${show(a)} × the previous ${fVal(b) < 0 ? "minus" : "plus"} ${show(fMul(b, frac(fVal(b) < 0 ? -1 : 1)))}: ${show(a)} × ${show(terms[terms.length - 1])} ${fVal(b) < 0 ? "-" : "+"} ${show(fMul(b, frac(fVal(b) < 0 ? -1 : 1)))} = ${show(answer)}.`;
      }
    }
  }

  // Each term from the two before it: sum, product, or a*prev + b*prevprev.
  if (all.length >= 5) {
    const sum = all.slice(2).every((v, i) => fEq(v, fAdd(all[i], all[i + 1])));
    if (sum) {
      return `Each term is the sum of the two before it: ${show(all[all.length - 3])} + ${show(all[all.length - 2])} = ${show(answer)}.`;
    }
    const product = all.slice(2).every((v, i) => fEq(v, fMul(all[i], all[i + 1])));
    if (product) {
      return `Each term is the product of the two before it: ${show(all[all.length - 3])} × ${show(all[all.length - 2])} = ${show(answer)}.`;
    }
    // t[n] = a*t[n-1] + b*t[n-2], solved from the first four terms.
    const [t0, t1, t2, t3] = all;
    const det = fSub(fMul(t1, t1), fMul(t0, t2));
    if (det.n !== 0) {
      const a = fDiv(fSub(fMul(t1, t2), fMul(t0, t3)), det);
      const b = fDiv(fSub(fMul(t1, t3), fMul(t2, t2)), det);
      const holds = all
        .slice(2)
        .every((v, i) => fEq(v, fAdd(fMul(a, all[i + 1]), fMul(b, all[i]))));
      if (holds && fIsInt(a) && fIsInt(b) && Math.abs(fVal(a)) <= 5 && Math.abs(fVal(b)) <= 5) {
        return `Each term is ${show(a)} × the previous term ${fVal(b) < 0 ? "minus" : "plus"} ${show(fMul(b, frac(fVal(b) < 0 ? -1 : 1)))} × the one before that: ${show(a)} × ${show(all[all.length - 2])} ${fVal(b) < 0 ? "-" : "+"} ${show(fMul(b, frac(fVal(b) < 0 ? -1 : 1)))} × ${show(all[all.length - 3])} = ${show(answer)}.`;
      }
    }
  }

  // Two interleaved tracks.
  if (all.length >= 6) {
    const odd = all.filter((_, i) => i % 2 === 0);
    const even = all.filter((_, i) => i % 2 === 1);
    const oddRule = describeTrack(odd);
    const evenRule = describeTrack(even);
    if (oddRule && evenRule) {
      const answerTrack = (all.length - 1) % 2 === 0 ? "first" : "second";
      return `Two sequences take turns. The 1st, 3rd, 5th terms: each ${oddRule}. The 2nd, 4th, 6th terms: each ${evenRule}. The answer continues the ${answerTrack} track: ${show(answer)}.`;
    }
  }

  // Alternating operations: +a then ×b (or ×b then +a).
  if (all.length >= 5 && r) {
    const stepsA: string[] = [];
    const stepsB: string[] = [];
    const evenD = d.filter((_, i) => i % 2 === 0);
    const oddD = d.filter((_, i) => i % 2 === 1);
    const evenR = r.filter((_, i) => i % 2 === 0);
    const oddR = r.filter((_, i) => i % 2 === 1);
    if (allEqual(evenD) && allEqual(oddR) && !fEq(oddR[0], frac(1))) {
      stepsA.push(signed(evenD[0]));
      stepsB.push(`multiplies by ${show(oddR[0])}`);
    } else if (allEqual(evenR) && !fEq(evenR[0], frac(1)) && allEqual(oddD)) {
      stepsA.push(`multiplies by ${show(evenR[0])}`);
      stepsB.push(signed(oddD[0]));
    }
    if (stepsA.length > 0) {
      return `The operation alternates: ${stepsA[0]}, then ${stepsB[0]}, and repeat. The last step gives ${show(answer)}.`;
    }
  }

  return null;
}

/** One line per pattern family in the bank, for questions the derivation cannot name. */
export const FAMILY_HINTS: Record<string, string> = {
  arithmetic_mixed_notation:
    "An ordinary arithmetic sequence in disguise: turn every term into a plain number first (work out the powers, roots and fractions), then the constant gap shows.",
  interleaved_arithmetic:
    "Two arithmetic sequences take turns: read the 1st, 3rd, 5th terms as one list and the 2nd, 4th, 6th as another.",
  power_counter:
    "The terms are powers whose base or exponent counts along: write each as base^exponent and watch which one moves.",
  multiplier_ladder:
    "The multiplier itself grows each step: ×2, then ×3, then ×4. Divide neighbours to see the ladder.",
  mul_add_cycle:
    "Two operations repeat in turn, a multiply then an add: check neighbouring pairs for a ratio and the others for a gap.",
  paired_divisor_tracks:
    "Two tracks interleaved, one of them dividing each time: split the odd and even positions and treat each as its own sequence.",
  add_squares:
    "The gaps are square numbers (1, 4, 9, 16...): write out the differences and the pattern shows.",
  fibonacci_like: "Each term is the sum of the two before it, from whatever two it started on.",
  op_cycle_three:
    "Three operations cycle: for example +a, ×b, -c, then again. Work out each step between neighbours and look for the repeat every three.",
  interleave_arith_geo:
    "Two tracks take turns: one adds a constant, the other multiplies by one. Split the odd and even positions.",
  fractional_recurrence:
    "Each term comes from the previous one through a fraction rule, usually multiply by a fraction and add a constant: try (next - c) ÷ previous.",
  second_order_recurrence:
    "Each term is a fixed combination of the two before it, such as 2 × previous - the one before. Solve for the two coefficients from the first four terms.",
  fraction_chain_linked:
    "Numerators and denominators follow their own rules: track the tops and the bottoms as two separate sequences.",
  fraction_chain_geo:
    "A geometric sequence of fractions: each term multiplies by the same fraction. Divide neighbours.",
  hidden_denominator:
    "The terms share a hidden denominator: rewrite them over one common denominator and the numerators form a simple sequence.",
  prime_skip:
    "Built on the primes (2, 3, 5, 7, 11...), skipping or stepping through them: compare the terms with the prime list.",
  quadratic:
    "The gaps grow by a constant: write out the differences, then the differences of those.",
  product_prev_two: "Each term is the product of the two before it.",
  multiplier_cycle_three:
    "Three multipliers cycle (for example ×2, ×3, ×1/2, repeat): divide neighbours and look for the repeat every three.",
  two_track_affine:
    "Two tracks take turns and each follows its own 'multiply then add' rule: split the odd and even positions, then solve each.",
};

export interface SequenceLike {
  terms: string[];
  answer: Frac;
  /** Bank id, when the problem came from the bank. */
  id?: number;
}

/**
 * The explanation shown for a sequence after a run: a derived rule when one
 * fits, otherwise the family hint for the bank question, otherwise null.
 */
export function explainSequence(problem: SequenceLike): string | null {
  const values = problem.terms.map(parseTerm);
  if (values.every((v): v is Frac => v !== null)) {
    const derived = deriveSequenceRule(values, problem.answer);
    if (derived) return derived;
  }
  if (typeof problem.id === "number") {
    const question = SEQUENCE_BANK[problem.id];
    if (question && question.terms.join("|") === problem.terms.join("|")) {
      return FAMILY_HINTS[question.family] ?? null;
    }
  }
  return null;
}
