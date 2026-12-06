// From the website (simplytk-mentor-hub src/lib/sig-maths.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * Exact arithmetic for the SIG-style papers (src/lib/sig-style.ts).
 *
 * Every answer on those papers is computed exactly and only rounded at the
 * end, the way the instructions under each question ask ("to the nearest
 * cent", "to the nearest whole percent", "a fraction in simplest form"). A
 * float would put an answer like 0.125 on the wrong side of a rounding rule,
 * so the generators work in fractions of safe integers and throw when a
 * value would leave the safe range; a generator that throws draws again.
 *
 * Pure and dependency free: shared by the client (the drill), the server
 * (ranked sessions) and the tests.
 */

/** A fraction in lowest terms with a positive denominator. */
export interface Q {
  n: number;
  d: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

function safe(value: number): number {
  if (!Number.isSafeInteger(value)) throw new RangeError("sig-maths: value out of safe range");
  return value;
}

/** The fraction n/d in lowest terms. */
export function q(n: number, d = 1): Q {
  if (d === 0) throw new RangeError("sig-maths: zero denominator");
  safe(n);
  safe(d);
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g + 0, d: (sign * d) / g };
}

export const ZERO: Q = { n: 0, d: 1 };
export const ONE: Q = { n: 1, d: 1 };

export function add(a: Q, b: Q): Q {
  const g = gcd(a.d, b.d);
  return q(safe(a.n * (b.d / g) + b.n * (a.d / g)), safe((a.d / g) * b.d));
}

export function sub(a: Q, b: Q): Q {
  return add(a, { n: -b.n, d: b.d });
}

export function mul(a: Q, b: Q): Q {
  const g1 = gcd(a.n, b.d) || 1;
  const g2 = gcd(b.n, a.d) || 1;
  return q(safe((a.n / g1) * (b.n / g2)), safe((a.d / g2) * (b.d / g1)));
}

export function div(a: Q, b: Q): Q {
  if (b.n === 0) throw new RangeError("sig-maths: division by zero");
  return mul(a, { n: b.d * Math.sign(b.n), d: Math.abs(b.n) });
}

export function neg(a: Q): Q {
  return { n: -a.n + 0, d: a.d };
}

/** Sum of a list of fractions. */
export function sum(values: readonly Q[]): Q {
  return values.reduce(add, ZERO);
}

/** Negative, zero or positive as a is below, equal to or above b. */
export function cmp(a: Q, b: Q): number {
  return Math.sign(sub(a, b).n);
}

export function eq(a: Q, b: Q): boolean {
  return a.n === b.n && a.d === b.d;
}

/** The fraction as a number, for display and sanity checks only. */
export function toNumber(a: Q): number {
  return a.n / a.d;
}

/** "21/101", or "7" when the denominator is one. */
export function fracText(a: Q): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

/** n choose k, exact. */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= m; i += 1) {
    result = safe((result * (n - m + i)) / i);
  }
  return result;
}

export function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i += 1) result = safe(result * i);
  return result;
}

/** a raised to a whole power, exact. */
export function pow(a: Q, k: number): Q {
  let result = ONE;
  for (let i = 0; i < k; i += 1) result = mul(result, a);
  return result;
}

/**
 * The value rounded half up to `places` decimal places ("Numbers 0-4 round
 * down and 5-9 round up"), as the digits a candidate types: "5.36", "75",
 * "-0.28". Ties on negative values round away from zero, which the papers
 * never meet because the generators refuse near ties.
 */
export function roundHalfUp(a: Q, places: number): string {
  const scale = 10 ** places;
  const magnitude = { n: Math.abs(a.n), d: a.d };
  // floor(|a| * scale + 1/2), exact: (2 * n * scale + d) div (2 * d). The
  // remainder is taken first so the division is exact on any safe integer,
  // where a float quotient could round up onto the next unit.
  const top = safe(2 * magnitude.n * scale + magnitude.d);
  const bottom = safe(2 * magnitude.d);
  const units = (top - (top % bottom)) / bottom;
  const negative = a.n < 0 && units > 0;
  const whole = Math.floor(units / scale);
  const fraction = units % scale;
  const text = places === 0 ? String(whole) : `${whole}.${String(fraction).padStart(places, "0")}`;
  return negative ? `-${text}` : text;
}

/**
 * Whether the value sits within `margin` (a fraction of the last unit) of a
 * rounding boundary. A candidate who rounds an intermediate step can land on
 * the other side of such a value, so the generators draw again rather than
 * mark them on a technicality.
 */
export function nearRoundingTie(a: Q, places: number, margin = 0.02): boolean {
  const scaled = (Math.abs(a.n) * 10 ** places) / a.d;
  const fractional = scaled - Math.floor(scaled);
  return Math.abs(fractional - 0.5) < margin;
}

/**
 * Solves A x = b exactly by Gaussian elimination. Returns null when the
 * system has no unique solution.
 */
export function solveLinear(matrix: Q[][], rhs: Q[]): Q[] | null {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = -1;
    for (let row = col; row < n; row += 1) {
      if (a[row][col].n !== 0) {
        pivot = row;
        break;
      }
    }
    if (pivot < 0) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const lead = a[col][col];
    for (let k = col; k <= n; k += 1) a[col][k] = div(a[col][k], lead);
    for (let row = 0; row < n; row += 1) {
      if (row === col || a[row][col].n === 0) continue;
      const factor = a[row][col];
      for (let k = col; k <= n; k += 1) a[row][k] = sub(a[row][k], mul(factor, a[col][k]));
    }
  }
  return a.map((row) => row[n]);
}

/** A random integer in [lo, hi], inclusive. */
export function randInt(rand: () => number, lo: number, hi: number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** One element of a list, uniformly. */
export function pickOne<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

/** A shuffled copy. */
export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Runs a generator until it returns a value, drawing again when it returns
 * null or throws a range error. Generators refuse draws with ugly or
 * ambiguous answers this way; the cap turns a generator that can never
 * succeed into a loud failure in the tests rather than a hang.
 */
export function retry<T>(make: () => T | null, attempts = 500): T {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const value = make();
      if (value != null) return value;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  throw new Error("sig-maths: generator found no acceptable draw");
}
