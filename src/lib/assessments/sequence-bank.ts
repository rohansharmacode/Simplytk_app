// From the website (simplytk-mentor-hub src/lib/sequence-bank.ts), kept in step with it so the app
// and the site draw and mark the same way.
import { dayKeyIn, UTC } from "./time-zone";

// 500-question bank for the Sequences OA drill, modelled on the pattern
// archetypes in real trading/finance "Number Logic" tests: mixed notation,
// interleaved tracks, multiplier ladders, operation cycles, fraction chains,
// prime skips, second-order recurrences and more. Questions are generated
// deterministically from fixed seeds, so the bank is identical everywhere,
// and every question passes three independent checks before it is admitted
// (see verifyBankQuestion): the family's own structural verifier re-derives
// the rule from the emitted terms, an ambiguity battery rejects questions
// where another common rule fits the shown terms but predicts a different
// answer, and a sanity pass bounds magnitudes and deduplicates. The vitest
// suite re-runs all checks in CI.
//
// No supabase imports: this module is shared by the client (practice mode)
// and the server (ranked sessions) and is unit-testable.

export interface SequenceBankQuestion {
  /** Stable id: index in the bank. */
  id: number;
  /** Display strings for the shown terms, e.g. "9", "17/3", "2^12", "√16". */
  terms: string[];
  /** Exact answer. */
  answer: Frac;
  /** Canonical display of the answer, e.g. "163" or "27/2048". */
  answerText: string;
  /** Pattern family, for tests and difficulty balancing. */
  family: string;
  /** 1 = warm-up, 2 = standard, 3 = hard. */
  difficulty: 1 | 2 | 3;
}

// ---------------------------------------------------------------------------
// Exact rational arithmetic (small magnitudes, number-based with gcd).
// ---------------------------------------------------------------------------

export interface Frac {
  n: number;
  d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function frac(n: number, d = 1): Frac {
  if (d === 0 || !Number.isFinite(n) || !Number.isFinite(d)) throw new Error("bad fraction");
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const fAdd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fSub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const fMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const fDiv = (a: Frac, b: Frac): Frac => {
  if (b.n === 0) throw new Error("divide by zero");
  return frac(a.n * b.d, a.d * b.n);
};
export const fEq = (a: Frac, b: Frac): boolean => a.n === b.n && a.d === b.d;
export const fVal = (a: Frac): number => a.n / a.d;
export const fIsInt = (a: Frac): boolean => a.d === 1;

export function fracText(a: Frac): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

// ---------------------------------------------------------------------------
// Deterministic PRNG (mulberry32) so the bank is identical on every build.
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;

const ri = (rng: Rng, min: number, max: number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

const pick = <T>(rng: Rng, items: readonly T[]): T => items[ri(rng, 0, items.length - 1)];

// ---------------------------------------------------------------------------
// Families. Each generator returns terms as Fracs (plus optional custom
// display), the answer, and a structural verifier that re-derives the rule
// from the emitted values, an implementation independent of the generator.
// ---------------------------------------------------------------------------

interface Candidate {
  values: Frac[]; // shown terms as exact values
  displays?: string[]; // custom display (defaults to fracText of each value)
  answer: Frac;
  difficulty: 1 | 2 | 3;
  /** Re-derive the rule from values+answer and confirm it holds. */
  verify: () => boolean;
}

type Family = { name: string; make: (rng: Rng) => Candidate };

const intTerms = (nums: number[]): Frac[] => nums.map((n) => frac(n));

/** 1. Arithmetic sequence dressed in mixed notation (fractions, squares, roots). */
const arithmeticMixedNotation: Family = {
  name: "arithmetic_mixed_notation",
  make(rng) {
    const start = ri(rng, 1, 12);
    const step = ri(rng, 1, 4);
    const nums = Array.from({ length: 7 }, (_, i) => start + step * i);
    const displays = nums.slice(0, 6).map((value) => {
      const style = ri(rng, 0, 3);
      if (style === 1) {
        const m = ri(rng, 2, 6);
        return `${value * m}/${m}`;
      }
      const root = Math.sqrt(value);
      if (style === 2 && Number.isInteger(root) && root > 1) return `${root}^2`;
      if (style === 3 && value > 1 && value <= 12) return `√${value * value}`;
      return String(value);
    });
    return {
      values: intTerms(nums.slice(0, 6)),
      displays,
      answer: frac(nums[6]),
      difficulty: 1,
      verify: () => {
        const all = [...nums];
        return all.every((v, i) => i === 0 || v - all[i - 1] === all[1] - all[0]);
      },
    };
  },
};

/** 2. Two interleaved arithmetic tracks with different steps. */
const interleavedArithmetic: Family = {
  name: "interleaved_arithmetic",
  make(rng) {
    const a0 = ri(rng, 2, 30);
    const b0 = ri(rng, 2, 30);
    const da = ri(rng, 2, 9);
    const db = ri(rng, -6, 6) || 3;
    const A = [a0, a0 + da, a0 + 2 * da, a0 + 3 * da];
    const B = [b0, b0 + db, b0 + 2 * db];
    const shown = [A[0], B[0], A[1], B[1], A[2], B[2]];
    return {
      values: intTerms(shown),
      answer: frac(A[3]),
      difficulty: 2,
      verify: () => {
        const evens = [shown[0], shown[2], shown[4], A[3]];
        const odds = [shown[1], shown[3], shown[5]];
        const de = evens[1] - evens[0];
        const doo = odds[1] - odds[0];
        return (
          evens.every((v, i) => i === 0 || v - evens[i - 1] === de) &&
          odds.every((v, i) => i === 0 || v - odds[i - 1] === doo)
        );
      },
    };
  },
};

/** 3. Powers with arithmetic bases and counter-arithmetic exponents (2^12, 3^11, 5^9 style uses irregular gaps; here both tracks are arithmetic). */
const powerCounter: Family = {
  name: "power_counter",
  make(rng) {
    const b0 = ri(rng, 2, 5);
    const db = ri(rng, 1, 3);
    const e0 = ri(rng, 5, 9);
    const de = ri(rng, 1, 2);
    const count = 5;
    const bases = Array.from({ length: count }, (_, i) => b0 + db * i);
    const exps = Array.from({ length: count }, (_, i) => e0 - de * i);
    if (exps[count - 1] < 1) exps[count - 1] = 1;
    const displays = bases.slice(0, 4).map((b, i) => `${b}^${exps[i]}`);
    const answer = frac(bases[4] ** exps[4]);
    if (fVal(answer) > 10_000_000) throw new Error("too big");
    return {
      values: bases.slice(0, 4).map((b, i) => frac(b ** exps[i])),
      displays,
      answer,
      difficulty: 2,
      verify: () => {
        // Re-derive base/exponent tracks from the display strings.
        const parsed = displays.map((s) => s.split("^").map(Number));
        const db2 = parsed[1][0] - parsed[0][0];
        const de2 = parsed[1][1] - parsed[0][1];
        const okTracks = parsed.every(
          ([b, e], i) => b === parsed[0][0] + db2 * i && e === parsed[0][1] + de2 * i,
        );
        const nb = parsed[3][0] + db2;
        const ne = Math.max(1, parsed[3][1] + de2);
        return okTracks && fEq(frac(nb ** ne), answer);
      },
    };
  },
};

/** 4. Multiplier ladder: ×k, ×(k−1), ×(k−2)… (1/10, 3/5, 3, 12, 36, 72 style). */
const multiplierLadder: Family = {
  name: "multiplier_ladder",
  make(rng) {
    const k = ri(rng, 5, 9);
    const start = pick(rng, [frac(1, ri(rng, 2, 10)), frac(ri(rng, 1, 4))]);
    const values: Frac[] = [start];
    for (let i = 0; i < 6; i += 1) {
      values.push(fMul(values[i], frac(k - i)));
    }
    const answer = values[6];
    if (Math.abs(fVal(answer)) > 1_000_000) throw new Error("too big");
    return {
      values: values.slice(0, 6),
      answer,
      difficulty: 2,
      verify: () => {
        const all = [...values.slice(0, 6), answer];
        for (let i = 1; i < all.length; i += 1) {
          const ratio = fDiv(all[i], all[i - 1]);
          if (!fEq(ratio, frac(k - (i - 1)))) return false;
        }
        return true;
      },
    };
  },
};

/** 5. Alternating ×m then +a (3, 12, 14, 56, 58, 232 style). */
const mulAddCycle: Family = {
  name: "mul_add_cycle",
  make(rng) {
    const m = ri(rng, 2, 4);
    const a = ri(rng, 1, 6);
    const start = ri(rng, 2, 7);
    const values: Frac[] = [frac(start)];
    for (let i = 0; i < 6; i += 1) {
      const prev = values[i];
      values.push(i % 2 === 0 ? fMul(prev, frac(m)) : fAdd(prev, frac(a)));
    }
    if (fVal(values[6]) > 1_000_000) throw new Error("too big");
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: 2,
      verify: () => {
        // Re-derive m and a from the first pair of steps, then check the rest.
        const all = values;
        const m2 = fDiv(all[1], all[0]);
        const a2 = fSub(all[2], all[1]);
        for (let i = 0; i < 6; i += 1) {
          const expected = i % 2 === 0 ? fMul(all[i], m2) : fAdd(all[i], a2);
          if (!fEq(expected, all[i + 1])) return false;
        }
        return fIsInt(m2) && fIsInt(a2);
      },
    };
  },
};

/** 6. Paired divisor tracks (96, 16, 80, 20, 60, 30 style): A arithmetic, B = A ÷ shrinking even divisor. */
const pairedDivisorTracks: Family = {
  name: "paired_divisor_tracks",
  make(rng) {
    const b0 = ri(rng, 6, 24);
    const db = ri(rng, 2, 7);
    const B = [b0, b0 + db, b0 + 2 * db, b0 + 3 * db];
    const K = pick(rng, [
      [8, 6, 4, 2],
      [10, 8, 6, 4],
      [12, 9, 6, 3],
    ]);
    const A = B.map((b, i) => b * K[i]);
    const shown = [A[0], B[0], A[1], B[1], A[2], B[2]];
    return {
      values: intTerms(shown),
      answer: frac(A[3]),
      difficulty: 3,
      verify: () => {
        // B track arithmetic; divisor track drops by 2 each pair; answer = B3 * 2.
        const b = [shown[1], shown[3], shown[5]];
        const dstep = b[1] - b[0];
        const bNext = b[2] + dstep;
        const divisors = [shown[0] / shown[1], shown[2] / shown[3], shown[4] / shown[5]];
        const dk = divisors[1] - divisors[0];
        const nextDivisor = divisors[2] + dk;
        if (nextDivisor < 1 || divisors[2] - divisors[1] !== dk) return false;
        return b[2] - b[1] === dstep && fEq(frac(bNext * nextDivisor), frac(A[3]));
      },
    };
  },
};

/** 7. Differences are consecutive squares (−5, −4, 0, 9, 25, 50 style). */
const addSquares: Family = {
  name: "add_squares",
  make(rng) {
    const start = ri(rng, -15, 25);
    const offset = ri(rng, 1, 2);
    const values = [start];
    for (let i = 1; i < 7; i += 1) {
      const d = i + offset - 1;
      values.push(values[i - 1] + d * d);
    }
    return {
      values: intTerms(values.slice(0, 6)),
      answer: frac(values[6]),
      difficulty: 2,
      verify: () => {
        // Re-derive the offset from the first difference.
        const first = values[1] - values[0];
        const k = Math.round(Math.sqrt(first));
        if (k * k !== first) return false;
        return values.every((v, i) => {
          if (i === 0) return true;
          const d = i + k - 1;
          return v - values[i - 1] === d * d;
        });
      },
    };
  },
};

/** 8. Fibonacci-like sums, sometimes with fractional starts. */
const fibonacciLike: Family = {
  name: "fibonacci_like",
  make(rng) {
    const useFrac = rng() < 0.35;
    const a: Frac = useFrac ? frac(ri(rng, 1, 9), pick(rng, [2, 3])) : frac(ri(rng, 1, 9));
    const b: Frac = frac(ri(rng, 1, 9));
    const values = [a, b];
    for (let i = 2; i < 7; i += 1) values.push(fAdd(values[i - 1], values[i - 2]));
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: useFrac ? 3 : 1,
      verify: () => values.every((v, i) => i < 2 || fEq(v, fAdd(values[i - 1], values[i - 2]))),
    };
  },
};

/** 9. Repeating three-op cycle: −a, +b, ×c (15, 14, 16, 48, 12, 11, 13 style uses −1,+2,×3). */
const opCycleThree: Family = {
  name: "op_cycle_three",
  make(rng) {
    const a = ri(rng, 1, 4);
    const b = ri(rng, a + 1, a + 5);
    const c = ri(rng, 2, 3);
    const start = ri(rng, 8, 24);
    const values: Frac[] = [frac(start)];
    for (let i = 0; i < 6; i += 1) {
      const prev = values[i];
      const phase = i % 3;
      values.push(
        phase === 0 ? fSub(prev, frac(a)) : phase === 1 ? fAdd(prev, frac(b)) : fMul(prev, frac(c)),
      );
    }
    if (fVal(values[6]) > 500_000) throw new Error("too big");
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: 3,
      verify: () => {
        const a2 = fSub(values[0], values[1]);
        const b2 = fSub(values[2], values[1]);
        const c2 = fDiv(values[3], values[2]);
        for (let i = 0; i < 6; i += 1) {
          const prev = values[i];
          const phase = i % 3;
          const expected =
            phase === 0 ? fSub(prev, a2) : phase === 1 ? fAdd(prev, b2) : fMul(prev, c2);
          if (!fEq(expected, values[i + 1])) return false;
        }
        return true;
      },
    };
  },
};

/** 10. Interleaved arithmetic and geometric tracks (4, 3, 7, 9, 10, 27 style). */
const interleaveArithGeo: Family = {
  name: "interleave_arith_geo",
  make(rng) {
    const a0 = ri(rng, 2, 9);
    const da = ri(rng, 2, 5);
    const g0 = ri(rng, 2, 5);
    const r = ri(rng, 2, 3);
    const A = [a0, a0 + da, a0 + 2 * da, a0 + 3 * da];
    const G = [g0, g0 * r, g0 * r * r];
    const shown = [A[0], G[0], A[1], G[1], A[2], G[2]];
    return {
      values: intTerms(shown),
      answer: frac(A[3]),
      difficulty: 2,
      verify: () => {
        const evens = [shown[0], shown[2], shown[4], A[3]];
        const odds = [shown[1], shown[3], shown[5]];
        const de = evens[1] - evens[0];
        return (
          evens.every((v, i) => i === 0 || v - evens[i - 1] === de) &&
          odds.every((v, i) => i === 0 || v / odds[i - 1] === odds[1] / odds[0])
        );
      },
    };
  },
};

/** 11. Second-order recurrence with a fractional seed (1, 7/2, 8, 19/2, 47, 227/2 style: x(n+1)=2x(n)+x(n-1) from a half-integer). Denominators never grow past the seed's. */
const fractionalRecurrence: Family = {
  name: "fractional_recurrence",
  make(rng) {
    const a = ri(rng, 1, 2);
    const b = ri(rng, 1, 2);
    if (a === 1 && b === 1) throw new Error("plain fibonacci, covered elsewhere");
    const den = pick(rng, [2, 3]);
    const x0 = frac(ri(rng, 1, 5));
    const x1 = frac(ri(rng, 1, 5) * den + 1, den); // guaranteed non-integer
    const values: Frac[] = [x0, x1];
    for (let i = 2; i < 7; i += 1) {
      values.push(fAdd(fMul(frac(a), values[i - 1]), fMul(frac(b), values[i - 2])));
    }
    if (Math.abs(fVal(values[6])) > 500_000) throw new Error("too big");
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: 3,
      verify: () => {
        // Solve x2 = a·x1 + b·x0 and x3 = a·x2 + b·x1 for a, b in exact
        // arithmetic, then confirm the recurrence across every later term.
        const [v0, v1, v2, v3] = values;
        const det = fSub(fMul(v1, v1), fMul(v2, v0));
        if (det.n === 0) return false;
        const a2 = fDiv(fSub(fMul(v2, v1), fMul(v3, v0)), det);
        const b2 = fDiv(fSub(fMul(v1, v3), fMul(v2, v2)), det);
        return values.every(
          (v, i) => i < 2 || fEq(v, fAdd(fMul(a2, values[i - 1]), fMul(b2, values[i - 2]))),
        );
      },
    };
  },
};

/** 12. Second-order recurrence T(n) = a·T(n−1) + b·T(n−2) (2, 1, 7, 10, 31, 61 style). */
const secondOrderRecurrence: Family = {
  name: "second_order_recurrence",
  make(rng) {
    const a = ri(rng, 1, 3);
    const b = ri(rng, 1, 3);
    if (a === 1 && b === 1) throw new Error("plain fibonacci, covered elsewhere");
    const t0 = ri(rng, 1, 4);
    const t1 = ri(rng, 1, 5);
    const values = [t0, t1];
    for (let i = 2; i < 7; i += 1) values.push(a * values[i - 1] + b * values[i - 2]);
    if (values[6] > 2_000_000) throw new Error("too big");
    return {
      values: intTerms(values.slice(0, 6)),
      answer: frac(values[6]),
      difficulty: 3,
      verify: () => {
        // Solve for a,b from two equations, then confirm across the rest.
        const [x0, x1, x2, x3] = values;
        const det = x1 * x1 - x2 * x0;
        if (det === 0) return false;
        const a2 = (x2 * x1 - x3 * x0) / det;
        const b2 = (x1 * x3 - x2 * x2) / det;
        return values.every(
          (v, i) => i < 2 || Math.abs(a2 * values[i - 1] + b2 * values[i - 2] - v) < 1e-9,
        );
      },
    };
  },
};

/** 13. Fraction chain: numerators and denominators are separate arithmetic tracks, shown unreduced. */
const fractionChainLinked: Family = {
  name: "fraction_chain_linked",
  make(rng) {
    const n0 = ri(rng, 1, 5);
    const dn = ri(rng, 1, 3);
    const d0 = ri(rng, n0 + 1, n0 + 5);
    const dd = ri(rng, dn + 1, dn + 4);
    const nums = Array.from({ length: 7 }, (_, i) => n0 + dn * i);
    const dens = Array.from({ length: 7 }, (_, i) => d0 + dd * i);
    const displays = nums.slice(0, 6).map((n, i) => `${n}/${dens[i]}`);
    return {
      values: nums.slice(0, 6).map((n, i) => frac(n, dens[i])),
      displays,
      answer: frac(nums[6], dens[6]),
      difficulty: 2,
      verify: () => {
        // Parse the display strings back and check both tracks.
        const parsed = displays.map((s) => s.split("/").map(Number));
        const dn2 = parsed[1][0] - parsed[0][0];
        const dd2 = parsed[1][1] - parsed[0][1];
        const ok = parsed.every(
          ([n, d], i) => n === parsed[0][0] + dn2 * i && d === parsed[0][1] + dd2 * i,
        );
        const nextN = parsed[5][0] + dn2;
        const nextD = parsed[5][1] + dd2;
        return ok && fEq(frac(nextN, nextD), frac(nums[6], dens[6]));
      },
    };
  },
};

/** 14. Fraction chain: numerators arithmetic, denominators geometric (2/4, 4/6 … 8/486 flavour). */
const fractionChainGeo: Family = {
  name: "fraction_chain_geo",
  make(rng) {
    const n0 = ri(rng, 2, 6);
    const dn = ri(rng, 1, 3);
    const d0 = ri(rng, 2, 4);
    const r = ri(rng, 2, 3);
    const nums = Array.from({ length: 7 }, (_, i) => n0 + dn * i);
    const dens = Array.from({ length: 7 }, (_, i) => d0 * r ** i);
    if (dens[6] > 20_000) throw new Error("too big");
    const displays = nums.slice(0, 6).map((n, i) => `${n}/${dens[i]}`);
    return {
      values: nums.slice(0, 6).map((n, i) => frac(n, dens[i])),
      displays,
      answer: frac(nums[6], dens[6]),
      difficulty: 3,
      verify: () => {
        const parsed = displays.map((s) => s.split("/").map(Number));
        const dn2 = parsed[1][0] - parsed[0][0];
        const r2 = parsed[1][1] / parsed[0][1];
        const ok = parsed.every(
          ([n, d], i) => n === parsed[0][0] + dn2 * i && d === parsed[0][1] * r2 ** i,
        );
        return ok && fEq(frac(parsed[5][0] + dn2, parsed[5][1] * r2), frac(nums[6], dens[6]));
      },
    };
  },
};

/** 15. Hidden common denominator: values are (c + i·s)/D shown fully reduced. */
const hiddenDenominator: Family = {
  name: "hidden_denominator",
  make(rng) {
    const D = pick(rng, [24, 30, 36, 40, 48, 60]);
    const s = ri(rng, 3, 9);
    const c = ri(rng, 1, D - 1);
    const numerators = Array.from({ length: 7 }, (_, i) => c + s * i);
    const values = numerators.map((n) => frac(n, D));
    // Reject when too few terms actually reduce, the disguise is the point.
    const reducedCount = values.slice(0, 6).filter((v) => v.d !== D).length;
    if (reducedCount < 2) throw new Error("not disguised");
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: 3,
      verify: () => {
        // Differences between consecutive values must be the constant s/D.
        const step = fSub(values[1], values[0]);
        return (
          fEq(step, frac(s, D)) &&
          values.every((v, i) => i === 0 || fEq(fSub(v, values[i - 1]), step))
        );
      },
    };
  },
};

const PRIMES = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
  101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193,
  197, 199, 211, 223, 227, 229, 233, 239, 241, 251, 257, 263, 269, 271, 277, 281,
];

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) if (n % i === 0) return false;
  return true;
}

/** 16. Primes taking every k-th prime (2, 5, 11, 17, 23, 31 skips every second). */
const primeSkip: Family = {
  name: "prime_skip",
  make(rng) {
    const stride = pick(rng, [2, 3, 4]);
    const startIdx = ri(rng, 0, 10);
    const idxs = Array.from({ length: 7 }, (_, i) => startIdx + stride * i);
    if (idxs[6] >= PRIMES.length) throw new Error("out of range");
    const values = idxs.map((i) => PRIMES[i]);
    return {
      values: intTerms(values.slice(0, 6)),
      answer: frac(values[6]),
      difficulty: 3,
      verify: () => {
        // Independent source: recompute primality and stride positions.
        if (!values.every(isPrime)) return false;
        for (let i = 1; i < values.length; i += 1) {
          let between = 0;
          for (let n = values[i - 1] + 1; n < values[i]; n += 1) if (isPrime(n)) between += 1;
          if (between !== stride - 1) return false;
        }
        return true;
      },
    };
  },
};

/** 17. Quadratic: T(n) = an² + bn + c (22, 42, 66, 94, 126 style). */
const quadratic: Family = {
  name: "quadratic",
  make(rng) {
    const a = ri(rng, 1, 3);
    const b = ri(rng, 0, 8);
    const c = ri(rng, 1, 15);
    const values = Array.from({ length: 7 }, (_, i) => a * (i + 1) * (i + 1) + b * (i + 1) + c);
    return {
      values: intTerms(values.slice(0, 6)),
      answer: frac(values[6]),
      difficulty: 2,
      verify: () => {
        // Constant second differences equal to 2a.
        const d1 = values.slice(1).map((v, i) => v - values[i]);
        const d2 = d1.slice(1).map((v, i) => v - d1[i]);
        return d2.every((v) => v === 2 * a);
      },
    };
  },
};

/** 18. Product of the previous two terms (1, 2, 2, 4, 8, 32 → 256). */
const productPrevTwo: Family = {
  name: "product_prev_two",
  make(rng) {
    // t(n) = t(n-1) * t(n-2) / k. k=2 keeps terms integral when both seeds
    // are even (2ab stays even), which the seed choice below guarantees.
    const k = pick(rng, [1, 2]);
    const t0 = k === 2 ? pick(rng, [2, 4, 6]) : ri(rng, 1, 3);
    const t1 = k === 2 ? pick(rng, [2, 4, 6]) : ri(rng, 2, 4);
    const shownLen = ri(rng, 5, 6);
    const values = [t0, t1];
    for (let i = 2; i <= shownLen; i += 1) {
      const next = (values[i - 1] * values[i - 2]) / k;
      if (!Number.isInteger(next)) throw new Error("non-integer");
      values.push(next);
    }
    if (values[shownLen] > 5_000_000) throw new Error("too big");
    return {
      values: intTerms(values.slice(0, shownLen)),
      answer: frac(values[shownLen]),
      difficulty: 2,
      verify: () => {
        // Re-derive k from the first product step, then confirm throughout.
        const k2 = (values[0] * values[1]) / values[2];
        if (k2 !== 1 && k2 !== 2) return false;
        return values.every((v, i) => i < 2 || v === (values[i - 1] * values[i - 2]) / k2);
      },
    };
  },
};

/** 19. Repeating multiplier cycle of length 3, e.g. ÷3, ×6, ×2/3 (18, 6, 36, 24, 8, 64 style). */
const multiplierCycleThree: Family = {
  name: "multiplier_cycle_three",
  make(rng) {
    const m1 = frac(1, ri(rng, 2, 3));
    const m2 = frac(ri(rng, 4, 8));
    const m3 = pick(rng, [frac(2, 3), frac(3, 2)]);
    const start = frac(ri(rng, 2, 7) * 9);
    const cycle = [m1, m2, m3];
    const values: Frac[] = [start];
    for (let i = 0; i < 6; i += 1) values.push(fMul(values[i], cycle[i % 3]));
    if (Math.abs(fVal(values[6])) > 500_000 || values[6].d > 5000) throw new Error("too big");
    return {
      values: values.slice(0, 6),
      answer: values[6],
      difficulty: 3,
      verify: () => {
        const c0 = fDiv(values[1], values[0]);
        const c1 = fDiv(values[2], values[1]);
        const c2 = fDiv(values[3], values[2]);
        const cyc = [c0, c1, c2];
        for (let i = 0; i < 6; i += 1) {
          if (!fEq(fMul(values[i], cyc[i % 3]), values[i + 1])) return false;
        }
        // The cycle must genuinely vary or it's plain geometric.
        return !(fEq(c0, c1) && fEq(c1, c2));
      },
    };
  },
};

/** 20. Two tracks: A follows ×3±1 style affine rule, B alternates c and 1/c (5, 2, 14, ½, 41, 2 → 122). */
const twoTrackAffine: Family = {
  name: "two_track_affine",
  make(rng) {
    const mult = ri(rng, 2, 3);
    const add = pick(rng, [-1, 1]) * ri(rng, 1, 2);
    const a0 = ri(rng, 2, 6);
    const c = ri(rng, 2, 4);
    const A = [a0];
    for (let i = 1; i < 4; i += 1) A.push(A[i - 1] * mult + add);
    if (A[3] > 500_000) throw new Error("too big");
    const B = [frac(c), frac(1, c), frac(c)];
    const shown: Frac[] = [frac(A[0]), B[0], frac(A[1]), B[1], frac(A[2]), B[2]];
    return {
      values: shown,
      answer: frac(A[3]),
      difficulty: 3,
      verify: () => {
        // Even positions: affine fit from first two, confirmed on third + answer.
        const evens = [A[0], A[1], A[2], A[3]];
        const m2 = (evens[2] - evens[1]) / (evens[1] - evens[0]);
        const k2 = evens[1] - m2 * evens[0];
        const okA = evens.every((v, i) => i === 0 || Math.abs(m2 * evens[i - 1] + k2 - v) < 1e-9);
        const okB = fEq(B[0], B[2]) && fEq(fMul(B[0], B[1]), frac(1));
        return okA && okB && Number.isInteger(m2);
      },
    };
  },
};

const FAMILIES: Family[] = [
  arithmeticMixedNotation,
  interleavedArithmetic,
  powerCounter,
  multiplierLadder,
  mulAddCycle,
  pairedDivisorTracks,
  addSquares,
  fibonacciLike,
  opCycleThree,
  interleaveArithGeo,
  fractionalRecurrence,
  secondOrderRecurrence,
  fractionChainLinked,
  fractionChainGeo,
  hiddenDenominator,
  primeSkip,
  quadratic,
  productPrevTwo,
  multiplierCycleThree,
  twoTrackAffine,
];

export const BANK_SIZE = 500;
const PER_FAMILY = BANK_SIZE / FAMILIES.length; // 25

// ---------------------------------------------------------------------------
// Check 2 of 3: the ambiguity battery. Generic rule fitters that, given the
// shown values, either fail to fit or predict a next value. A question is
// rejected when any fitter fits ALL shown terms but predicts a different
// answer, that is exactly the "two defensible answers" failure mode.
// ---------------------------------------------------------------------------

type Fitter = (values: Frac[]) => Frac | null;

const fitArithmetic: Fitter = (v) => {
  const step = fSub(v[1], v[0]);
  for (let i = 2; i < v.length; i += 1) {
    if (!fEq(fSub(v[i], v[i - 1]), step)) return null;
  }
  return fAdd(v[v.length - 1], step);
};

const fitGeometric: Fitter = (v) => {
  if (v.some((x) => x.n === 0)) return null;
  const ratio = fDiv(v[1], v[0]);
  for (let i = 2; i < v.length; i += 1) {
    if (!fEq(fDiv(v[i], v[i - 1]), ratio)) return null;
  }
  return fMul(v[v.length - 1], ratio);
};

const fitQuadratic: Fitter = (v) => {
  const d1 = v.slice(1).map((x, i) => fSub(x, v[i]));
  const d2 = d1.slice(1).map((x, i) => fSub(x, d1[i]));
  for (let i = 1; i < d2.length; i += 1) if (!fEq(d2[i], d2[0])) return null;
  if (fEq(d2[0], frac(0))) return null; // that's arithmetic, already covered
  const nextD1 = fAdd(d1[d1.length - 1], d2[0]);
  return fAdd(v[v.length - 1], nextD1);
};

const fitFibonacci: Fitter = (v) => {
  for (let i = 2; i < v.length; i += 1) {
    if (!fEq(v[i], fAdd(v[i - 1], v[i - 2]))) return null;
  }
  return fAdd(v[v.length - 1], v[v.length - 2]);
};

const fitInterleavedArithmetic: Fitter = (v) => {
  if (v.length < 6) return null;
  const evens = [v[0], v[2], v[4]];
  const odds = [v[1], v[3], v[5]];
  const de = fSub(evens[1], evens[0]);
  const doo = fSub(odds[1], odds[0]);
  if (!fEq(fSub(evens[2], evens[1]), de)) return null;
  if (!fEq(fSub(odds[2], odds[1]), doo)) return null;
  return fAdd(evens[2], de); // next term continues the even track
};

const fitInterleavedGeometric: Fitter = (v) => {
  if (v.length < 6 || v.some((x) => x.n === 0)) return null;
  const evens = [v[0], v[2], v[4]];
  const odds = [v[1], v[3], v[5]];
  const re = fDiv(evens[1], evens[0]);
  const ro = fDiv(odds[1], odds[0]);
  if (!fEq(fDiv(evens[2], evens[1]), re)) return null;
  if (!fEq(fDiv(odds[2], odds[1]), ro)) return null;
  return fMul(evens[2], re);
};

const fitMultiplierCycle2: Fitter = (v) => {
  if (v.some((x) => x.n === 0)) return null;
  const c0 = fDiv(v[1], v[0]);
  const c1 = fDiv(v[2], v[1]);
  if (fEq(c0, c1)) return null; // plain geometric
  for (let i = 3; i < v.length; i += 1) {
    const expected = (i - 1) % 2 === 0 ? c0 : c1;
    if (!fEq(fDiv(v[i], v[i - 1]), expected)) return null;
  }
  const next = (v.length - 1) % 2 === 0 ? c0 : c1;
  return fMul(v[v.length - 1], next);
};

const fitAdditiveCycle2: Fitter = (v) => {
  const c0 = fSub(v[1], v[0]);
  const c1 = fSub(v[2], v[1]);
  if (fEq(c0, c1)) return null;
  for (let i = 3; i < v.length; i += 1) {
    const expected = (i - 1) % 2 === 0 ? c0 : c1;
    if (!fEq(fSub(v[i], v[i - 1]), expected)) return null;
  }
  const next = (v.length - 1) % 2 === 0 ? c0 : c1;
  return fAdd(v[v.length - 1], next);
};

const fitProductPrevTwo: Fitter = (v) => {
  for (let i = 2; i < v.length; i += 1) {
    if (!fEq(v[i], fMul(v[i - 1], v[i - 2]))) return null;
  }
  return fMul(v[v.length - 1], v[v.length - 2]);
};

const fitAffine: Fitter = (v) => {
  // x_{n+1} = m·x_n + k fitted from the first two steps.
  const denom = fSub(v[1], v[0]);
  if (denom.n === 0) return null;
  const m = fDiv(fSub(v[2], v[1]), denom);
  const k = fSub(v[1], fMul(m, v[0]));
  if (fEq(m, frac(1))) return null; // arithmetic, covered
  for (let i = 1; i < v.length; i += 1) {
    if (!fEq(v[i], fAdd(fMul(m, v[i - 1]), k))) return null;
  }
  return fAdd(fMul(m, v[v.length - 1]), k);
};

const FITTERS: Fitter[] = [
  fitArithmetic,
  fitGeometric,
  fitQuadratic,
  fitFibonacci,
  fitInterleavedArithmetic,
  fitInterleavedGeometric,
  fitMultiplierCycle2,
  fitAdditiveCycle2,
  fitProductPrevTwo,
  fitAffine,
];

/** Returns the name of a conflicting alternative rule, or null when unambiguous. */
export function findAmbiguity(values: Frac[], answer: Frac): string | null {
  for (const fitter of FITTERS) {
    let predicted: Frac | null = null;
    try {
      predicted = fitter(values);
    } catch {
      predicted = null;
    }
    if (predicted && !fEq(predicted, answer)) return fitter.name || "fitter";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Check 3 of 3: sanity + dedupe, then bank assembly.
// ---------------------------------------------------------------------------

function sane(candidate: Candidate): boolean {
  const all = [...candidate.values, candidate.answer];
  if (candidate.values.length < 4) return false;
  if (!all.every((v) => Number.isFinite(v.n) && Number.isFinite(v.d) && v.d > 0)) return false;
  if (!all.every((v) => Math.abs(fVal(v)) <= 10_000_000 && v.d <= 20_000)) return false;
  const distinct = new Set(candidate.values.map(fracText));
  if (distinct.size < 3) return false; // degenerate, e.g. all-equal
  return true;
}

/** Runs all three admission checks. Exported so the test suite re-verifies the shipped bank. */
export function verifyBankQuestion(candidate: Candidate): boolean {
  if (!sane(candidate)) return false;
  if (!candidate.verify()) return false;
  if (findAmbiguity(candidate.values, candidate.answer) !== null) return false;
  return true;
}

function buildBank(): SequenceBankQuestion[] {
  const bank: SequenceBankQuestion[] = [];
  const seen = new Set<string>();
  for (let f = 0; f < FAMILIES.length; f += 1) {
    const family = FAMILIES[f];
    let admitted = 0;
    let attempt = 0;
    while (admitted < PER_FAMILY) {
      attempt += 1;
      if (attempt > 4000) throw new Error(`bank build stalled on ${family.name}`);
      const rng = mulberry32(0x51ab2f + f * 100_000 + attempt);
      let candidate: Candidate;
      try {
        candidate = family.make(rng);
      } catch {
        continue;
      }
      if (!verifyBankQuestion(candidate)) continue;
      const displays = candidate.displays ?? candidate.values.map(fracText);
      const signature = displays.join(",");
      if (seen.has(signature)) continue;
      seen.add(signature);
      bank.push({
        id: bank.length,
        terms: displays,
        answer: candidate.answer,
        answerText: fracText(candidate.answer),
        family: family.name,
        difficulty: candidate.difficulty,
      });
      admitted += 1;
    }
  }
  return bank;
}

export const SEQUENCE_BANK: SequenceBankQuestion[] = buildBank();

// ---------------------------------------------------------------------------
// Answer parsing and matching: integers, fractions "27/2048", mixed numbers
// "19 3/4", decimals "0.7" and powers "12^2". Exact rational comparison;
// decimal input additionally tolerates 3-decimal rounding of non-integer
// answers ("1666.667" for 5000/3).
// ---------------------------------------------------------------------------

export function parseAnswerInput(raw: string): { value: Frac; isDecimal: boolean } | null {
  const input = raw.trim().replace(/\s+/g, " ");
  if (input === "" || input === "-") return null;
  try {
    let match = /^(-?\d+) (\d+)\/(\d+)$/.exec(input); // mixed number
    if (match) {
      const whole = Number(match[1]);
      const part = frac(Number(match[2]), Number(match[3]));
      const sign = whole < 0 || match[1] === "-0" ? -1 : 1;
      return { value: fAdd(frac(whole), fMul(frac(sign), part)), isDecimal: false };
    }
    match = /^(-?\d+)\/(-?\d+)$/.exec(input);
    if (match) return { value: frac(Number(match[1]), Number(match[2])), isDecimal: false };
    match = /^(-?\d+)\^(\d+)$/.exec(input);
    if (match) {
      const base = Number(match[1]);
      const exp = Number(match[2]);
      if (exp > 20) return null;
      return { value: frac(base ** exp), isDecimal: false };
    }
    match = /^(-?)(\d+)\.(\d+)$/.exec(input);
    if (match) {
      const sign = match[1] === "-" ? -1 : 1;
      const scale = 10 ** match[3].length;
      if (match[3].length > 9) return null;
      return {
        value: frac(sign * (Number(match[2]) * scale + Number(match[3])), scale),
        isDecimal: true,
      };
    }
    match = /^(-?\d+)$/.exec(input);
    if (match) return { value: frac(Number(match[1])), isDecimal: false };
  } catch {
    return null;
  }
  return null;
}

export function sequenceAnswerMatches(input: string, answer: Frac): boolean {
  const parsed = parseAnswerInput(input);
  if (!parsed) return false;
  if (fEq(parsed.value, answer)) return true;
  // Decimal grace: a non-integer answer typed as a rounded decimal
  // ("1666.667" for 5000/3). Relative tolerance so tiny fractions still
  // demand precision ("0.013" is not accepted for 27/2048).
  if (parsed.isDecimal && !fIsInt(answer)) {
    const typed = fVal(parsed.value);
    const exact = fVal(answer);
    return Math.abs(typed - exact) < 5e-4 * Math.abs(exact);
  }
  return false;
}

/** Characters the answer input accepts. */
export function sanitiseSequenceInput(value: string): string {
  return value.replace(/[^0-9\-/.^ ]/g, "").slice(0, 20);
}

// ---------------------------------------------------------------------------
// Session slices: each ranked game serves a contiguous window of a per-user
// shuffled ordering of its pool, advancing by window each session, so a
// player cycles through every question in the pool before any repeat.
//
// Normal mode draws from the whole bank; hard mode from the hard tier only.
// ---------------------------------------------------------------------------

/** More problems than any human clears in 120s, even skipping aggressively. */
export const SEQUENCES_PER_SESSION = 150;

/**
 * The hard tier is under half the bank, so a hard session takes a smaller
 * window: still far more than anyone clears in 120s, and the pool lasts
 * three sessions before it comes round again rather than under two.
 */
export const HARD_SEQUENCES_PER_SESSION = 80;

/**
 * How many easy questions open a normal session before the mix starts. Two,
 * because the easy tier is only two families and the run never serves the
 * same family twice running.
 */
export const SEQUENCE_WARM_UPS = 2;

export type SequenceTier = "all" | "hard";

/** The questions a tier draws from, in bank order. */
export function sequencePool(tier: SequenceTier): SequenceBankQuestion[] {
  return tier === "hard" ? SEQUENCE_BANK.filter((q) => q.difficulty === 3) : SEQUENCE_BANK;
}

function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * Reorders a window so no two neighbours share a pattern family, where the
 * window allows it. A same-family neighbour is swapped with the next question
 * that differs from the one before it; the swapped-in question is checked
 * again when the walk reaches its new position, so a swap never leaves a
 * pair behind. When nothing later differs (a run of one family at the end)
 * the pair stays, which is the best any order can do. The walk starts at
 * `from`, so the questions before it keep their places.
 */
export function spreadFamilies<T extends { family: string }>(items: T[], from = 1): T[] {
  const out = [...items];
  for (let i = Math.max(1, from); i < out.length; i += 1) {
    if (out[i].family !== out[i - 1].family) continue;
    for (let j = i + 1; j < out.length; j += 1) {
      if (out[j].family !== out[i - 1].family) {
        [out[i], out[j]] = [out[j], out[i]];
        break;
      }
    }
  }
  return out;
}

/**
 * Orders a normal-mode window as a ramp: two easy warm-ups, then the
 * standard and hard questions merged so the hard ones grow steadily more
 * frequent through the window, with the pattern families spread out.
 *
 * This replaced a strict easy-first sort. Sorted, every session opened with
 * the same dozen questions from the two easy families, and because the easy
 * tier is under forty questions the same ones came round every few games
 * while the hard tier, nine whole families, sat past the point anyone
 * reaches in 120 seconds. Players noticed both: the same questions, and the
 * same kinds of question.
 *
 * See mergeRamp for the shape of the mix: the opening stretch is mostly
 * standard with the odd hard one, which keeps normal mode's difficulty
 * roughly where it was while every family gets seen.
 */
export function rampWindow(window: SequenceBankQuestion[]): SequenceBankQuestion[] {
  // Warm-ups from different families where the window has them, so the
  // opening pair is not two of the same disguise. A window whose easy
  // questions all come from one family still gets two warm-ups from it:
  // the run opening easy matters more than the pair differing.
  const easy = window.filter((q) => q.difficulty === 1);
  const warmUps: SequenceBankQuestion[] = [];
  for (const q of easy) {
    if (warmUps.length === SEQUENCE_WARM_UPS) break;
    if (!warmUps.some((w) => w.family === q.family)) warmUps.push(q);
  }
  for (const q of easy) {
    if (warmUps.length === SEQUENCE_WARM_UPS) break;
    if (!warmUps.includes(q)) warmUps.push(q);
  }
  const warmUpIds = new Set(warmUps.map((q) => q.id));
  const standard = window.filter((q) => q.difficulty < 3 && !warmUpIds.has(q.id));
  const hard = window.filter((q) => q.difficulty === 3);
  // Spread the mix, starting at its first question so it never repeats the
  // last warm-up's family, while the warm-ups themselves stay put.
  return spreadFamilies([...warmUps, ...mergeRamp(standard, hard)], warmUps.length);
}

/**
 * Merges the standard and hard questions so the hard share rises through the
 * run: it starts at a third of the overall hard share and climbs linearly to
 * five thirds of it, which averages out to exactly the questions there are.
 * For a typical window that is one hard question in six at the start and
 * four in five by the end. Walking the positions, a hard question is taken
 * whenever the count so far has fallen behind that target, so the shape is
 * deterministic and both lists are used up exactly.
 */
export function mergeRamp<T>(standard: T[], hard: T[]): T[] {
  const total = standard.length + hard.length;
  if (total === 0) return [];
  const share = hard.length / total;
  const startShare = share / 3;
  const slope = 2 * (share - startShare);
  const out: T[] = [];
  let expectedHard = 0;
  let s = 0;
  let h = 0;
  for (let p = 0; p < total; p += 1) {
    expectedHard += startShare + slope * (p / total);
    const wantHard = h < Math.round(expectedHard);
    if ((wantHard && h < hard.length) || s === standard.length) {
      out.push(hard[h]);
      h += 1;
    } else {
      out.push(standard[s]);
      s += 1;
    }
  }
  return out;
}

/**
 * The questions for a user's nth ranked sequences session: a window into
 * their personal shuffled order of the tier's pool. Normal mode ramps the
 * window (see rampWindow); hard mode is all hard, so it only spreads the
 * families out.
 */
export function bankSliceForUser(
  userId: string,
  priorSessions: number,
  tier: SequenceTier = "all",
): SequenceBankQuestion[] {
  const pool = sequencePool(tier);
  const perSession = tier === "hard" ? HARD_SEQUENCES_PER_SESSION : SEQUENCES_PER_SESSION;
  const rng = mulberry32(hashString(tier === "all" ? userId : `${tier}:${userId}`));
  const order = pool.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const offset = (((priorSessions * perSession) % pool.length) + pool.length) % pool.length;
  const window: SequenceBankQuestion[] = [];
  for (let i = 0; i < perSession; i += 1) {
    window.push(pool[order[(offset + i) % pool.length]]);
  }
  return tier === "hard" ? spreadFamilies(window) : rampWindow(window);
}

// ---------------------------------------------------------------------------
// Daily challenge: the same fixed set of questions for everyone on a given
// UTC day, drawn deterministically from the bank, 2 warm-ups, 4 standard,
// 2 hard.
// ---------------------------------------------------------------------------

/** Deterministic [0,1) generator from a string seed, shared by daily features. */
export function seededRng(seed: string): () => number {
  return mulberry32(hashString(seed));
}

/**
 * The challenge day for a timestamp, e.g. "2026-08-05": the player's own
 * calendar day when a zone is given (src/lib/time-zone.ts), else UTC.
 */
export function dailyDayKey(now: Date, timeZone: string = UTC): string {
  return dayKeyIn(now.getTime(), timeZone);
}

/** Day 1 was the launch day; the number increments every local midnight. */
export const DAILY_EPOCH = "2026-08-05";

export function dailyNumber(dayKey: string): number {
  const epoch = Date.UTC(
    Number(DAILY_EPOCH.slice(0, 4)),
    Number(DAILY_EPOCH.slice(5, 7)) - 1,
    Number(DAILY_EPOCH.slice(8, 10)),
  );
  const day = Date.UTC(
    Number(dayKey.slice(0, 4)),
    Number(dayKey.slice(5, 7)) - 1,
    Number(dayKey.slice(8, 10)),
  );
  return Math.max(1, Math.round((day - epoch) / 86_400_000) + 1);
}
