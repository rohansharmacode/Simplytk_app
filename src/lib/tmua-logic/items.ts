/**
 * TMUA Logic and Proof: original practice for the logic content of Paper 2
 * of the Test of Mathematics for University Admission.
 *
 * Paper 2 is where the TMUA tests "the logic of arguments" and proof, and the
 * official specification lists exactly what that means: if, only if, if and
 * only if, the converse and the contrapositive, necessary and sufficient,
 * "for all" and "there exists", negating any of them, counterexamples, and
 * spotting the error in a purported proof (Arg1 to Arg4, Prf1, Err1 and Err2
 * in the 2026/27 specification). Nothing else on the site trains it. The
 * conventions here follow UAT-UK's "Notes on Logic and Proof" (June 2025):
 * "or" is inclusive, "if A then B" is false only when A is true and B is
 * false, "A only if B" means "if A then B", and "not necessary and not
 * sufficient" is written that way rather than "neither". The website's
 * docs/tmua-logic.md has the sources and the choices.
 *
 * Seven kinds of item, in the shapes the past papers use:
 *
 * - counterexample: which value of n disproves "for every n, if P then Q"?
 * - conditions: is P necessary, sufficient, both or neither for Q?
 * - converse: which of a statement, its converse and its contrapositive are
 *   true?
 * - only_if: which of "P if Q", "P only if Q" and "P if and only if Q" are
 *   true?
 * - negation: which sentence is the negation of a quantified statement?
 * - equivalence: which rewordings of "if A then B" mean the same thing?
 * - proof: where, if anywhere, does an argument first go wrong?
 *
 * The first four are about real statements about integers, and their answers
 * are computed by checking every integer in a window (see `truthOf` for why
 * that window settles each statement). The negation and equivalence answers
 * are about the form of a statement, not whether it is true, so they are
 * computed by checking the candidate against every way the conditions could
 * hold (`sameMeaning`). Only the proof items are written by hand, and each
 * carries the reasoning for its answer.
 *
 * Pure, and rand is injectable, so the server and the page build the same run
 * from the same seed and the tests can reproduce any item.
 *
 * Ported from simplytk.com's src/lib/tmua-logic.ts without changes to the
 * logic or the copy, so the app and the website ask the same questions. Keep
 * the two in step: change the website's first, then copy it here.
 */

/** Seconds per run. The TMUA allows 3 minutes 45 a question; these items are shorter. */
export const TMUA_LOGIC_DURATION = 1200;

/** Items per run. */
export const TMUA_LOGIC_ITEM_COUNT = 16;

/** One point per correct answer and nothing deducted, as in the TMUA itself. */
export const TMUA_LOGIC_MAX_SCORE = TMUA_LOGIC_ITEM_COUNT;

export type TmuaLogicTopic =
  | "counterexample"
  | "conditions"
  | "converse"
  | "only_if"
  | "negation"
  | "equivalence"
  | "proof";

export const TMUA_LOGIC_TOPICS: readonly TmuaLogicTopic[] = [
  "counterexample",
  "conditions",
  "converse",
  "only_if",
  "negation",
  "equivalence",
  "proof",
];

export const TMUA_LOGIC_TOPIC_LABELS: Readonly<Record<TmuaLogicTopic, string>> = {
  counterexample: "Counterexamples",
  conditions: "Necessary and sufficient",
  converse: "Converse and contrapositive",
  only_if: "If, only if, if and only if",
  negation: "Negation",
  equivalence: "Equivalent statements",
  proof: "Errors in proofs",
};

/** What the server stores, the page shows and the verifier reads. */
export interface TmuaLogicItem {
  topic: TmuaLogicTopic;
  /** 1 to 3, easiest first. */
  tier: number;
  /** Lines above the question: definitions and the statement under discussion. */
  context: string[];
  /** Labelled lines the question refers to: "I ...", or the lines of a proof. */
  statements: string[];
  question: string;
  options: string[];
  answer: string;
  /** Why the answer is right, shown after the run. */
  explanation: string;
}

/** The eight choices TMUA uses for "which of I, II and III". */
export const SUBSET_OPTIONS: readonly string[] = [
  "None of them",
  "I only",
  "II only",
  "III only",
  "I and II only",
  "I and III only",
  "II and III only",
  "I, II and III",
];

/** The option for a pattern of three truth values, I then II then III. */
export function subsetOption(i: boolean, ii: boolean, iii: boolean): string {
  const index =
    !i && !ii && !iii
      ? 0
      : i && !ii && !iii
        ? 1
        : !i && ii && !iii
          ? 2
          : !i && !ii && iii
            ? 3
            : i && ii && !iii
              ? 4
              : i && !ii && iii
                ? 5
                : !i && ii && iii
                  ? 6
                  : 7;
  return SUBSET_OPTIONS[index];
}

/** The four verdicts on a pair of conditions, in the order TMUA has used since 2022. */
export const CONDITION_OPTIONS: readonly string[] = [
  "P is necessary and sufficient for Q",
  "P is necessary but not sufficient for Q",
  "P is sufficient but not necessary for Q",
  "P is not necessary and not sufficient for Q",
];

export function conditionOption(necessary: boolean, sufficient: boolean): string {
  if (necessary && sufficient) return CONDITION_OPTIONS[0];
  if (necessary) return CONDITION_OPTIONS[1];
  if (sufficient) return CONDITION_OPTIONS[2];
  return CONDITION_OPTIONS[3];
}

/* -------------------------------------------------------------------------
 * Conditions on an integer n, and the curated pairs the items are built on.
 * ---------------------------------------------------------------------- */

export type TmuaDomain = "positive" | "integer";

export const DOMAIN_NOUN: Readonly<Record<TmuaDomain, string>> = {
  positive: "positive integer",
  integer: "integer",
};

/** "a positive integer", "an integer". */
export function withArticle(domain: TmuaDomain): string {
  const noun = DOMAIN_NOUN[domain];
  return `${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}`;
}

export interface Condition {
  id: string;
  /** "n is a multiple of 4": written with n, which is swapped for a value. */
  text: string;
  /** "n is not a multiple of 4". */
  negation: string;
  test: (n: number) => boolean;
}

const C = {
  even: { id: "even", text: "n is even", negation: "n is odd", test: (n) => n % 2 === 0 },
  odd: { id: "odd", text: "n is odd", negation: "n is even", test: (n) => Math.abs(n % 2) === 1 },
  m3: multiple(3),
  m4: multiple(4),
  m5: multiple(5),
  m6: multiple(6),
  m9: multiple(9),
  m10: multiple(10),
  m12: multiple(12),
  prime: { id: "prime", text: "n is prime", negation: "n is not prime", test: isPrime },
  notPrime: {
    id: "notPrime",
    text: "n is not prime",
    negation: "n is prime",
    test: (n) => !isPrime(n),
  },
  oddPrime: {
    id: "oddPrime",
    text: "n is a prime greater than 2",
    negation: "n is not a prime greater than 2",
    test: (n) => n > 2 && isPrime(n),
  },
  square: {
    id: "square",
    text: "n is a perfect square",
    negation: "n is not a perfect square",
    test: isSquare,
  },
  notSquare: {
    id: "notSquare",
    text: "n is not a perfect square",
    negation: "n is a perfect square",
    test: (n) => !isSquare(n),
  },
  sqEven: { id: "sqEven", text: "n² is even", negation: "n² is odd", test: (n) => n % 2 === 0 },
  sqM4: {
    id: "sqM4",
    text: "n² is a multiple of 4",
    negation: "n² is not a multiple of 4",
    test: (n) => (n * n) % 4 === 0,
  },
  sqM8: {
    id: "sqM8",
    text: "n² is a multiple of 8",
    negation: "n² is not a multiple of 8",
    test: (n) => (n * n) % 8 === 0,
  },
  sqM9: {
    id: "sqM9",
    text: "n² is a multiple of 9",
    negation: "n² is not a multiple of 9",
    test: (n) => (n * n) % 9 === 0,
  },
  nextEven: {
    id: "nextEven",
    text: "n + 1 is even",
    negation: "n + 1 is odd",
    test: (n) => (n + 1) % 2 === 0,
  },
  rem1mod4: {
    id: "rem1mod4",
    text: "n leaves remainder 1 when divided by 4",
    negation: "n does not leave remainder 1 when divided by 4",
    test: (n) => ((n % 4) + 4) % 4 === 1,
  },
  gt2: { id: "gt2", text: "n > 2", negation: "n ≤ 2", test: (n) => n > 2 },
  gt3: { id: "gt3", text: "n > 3", negation: "n ≤ 3", test: (n) => n > 3 },
  gt10: { id: "gt10", text: "n > 10", negation: "n ≤ 10", test: (n) => n > 10 },
  sqGt4: { id: "sqGt4", text: "n² > 4", negation: "n² ≤ 4", test: (n) => n * n > 4 },
  sqGt9: { id: "sqGt9", text: "n² > 9", negation: "n² ≤ 9", test: (n) => n * n > 9 },
  cubeGt8: { id: "cubeGt8", text: "n³ > 8", negation: "n³ ≤ 8", test: (n) => n * n * n > 8 },
  negative: { id: "negative", text: "n < 0", negation: "n ≥ 0", test: (n) => n < 0 },
  sqGtN: { id: "sqGtN", text: "n² > n", negation: "n² ≤ n", test: (n) => n * n > n },
} satisfies Record<string, Condition>;

function multiple(k: number): Condition {
  return {
    id: `m${k}`,
    text: `n is a multiple of ${k}`,
    negation: `n is not a multiple of ${k}`,
    test: (n) => n % k === 0,
  };
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
  return true;
}

function isSquare(n: number): boolean {
  if (n < 0) return false;
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
}

/**
 * A pair of conditions on n, with the reason for each direction that holds.
 * `ab` is the reason "if a then b" is true, null when it is false; the
 * counterexample for a false direction is found by search, never written.
 * The tests check every claim here against the integers.
 */
export interface ConditionPair {
  domain: TmuaDomain;
  a: Condition;
  b: Condition;
  ab: string | null;
  ba: string | null;
}

export const CONDITION_PAIRS: readonly ConditionPair[] = [
  {
    domain: "positive",
    a: C.m4,
    b: C.even,
    ab: "a multiple of 4 is 4k = 2(2k), which is even",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m6,
    b: C.m3,
    ab: "a multiple of 6 is 6k = 3(2k), a multiple of 3",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m12,
    b: C.m4,
    ab: "a multiple of 12 is 12k = 4(3k), a multiple of 4",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m6,
    b: C.even,
    ab: "a multiple of 6 is 6k = 2(3k), which is even",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m9,
    b: C.m3,
    ab: "a multiple of 9 is 9k = 3(3k), a multiple of 3",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m10,
    b: C.m5,
    ab: "a multiple of 10 is 10k = 5(2k), a multiple of 5",
    ba: null,
  },
  {
    domain: "positive",
    a: C.m10,
    b: C.even,
    ab: "a multiple of 10 is 10k = 2(5k), which is even",
    ba: null,
  },
  {
    domain: "positive",
    a: C.sqEven,
    b: C.even,
    ab: "if n were odd, n² would be odd too, so n² even forces n even",
    ba: "if n = 2k then n² = 4k², which is even",
  },
  {
    domain: "positive",
    a: C.sqM4,
    b: C.even,
    ab: "if n were odd, n² would be odd, so a multiple of 4 forces n even",
    ba: "if n = 2k then n² = 4k², a multiple of 4",
  },
  {
    domain: "positive",
    a: C.sqM9,
    b: C.m3,
    ab: "3 is prime, so if 3 divides n × n it divides n",
    ba: "if n = 3k then n² = 9k², a multiple of 9",
  },
  {
    domain: "positive",
    a: C.sqM8,
    b: C.m4,
    ab: "if 8 divides n² then n is even, say n = 2k; then 8 divides 4k², so k² and hence k is even, and n = 2k is a multiple of 4",
    ba: "if n = 4k then n² = 16k², a multiple of 8",
  },
  {
    domain: "positive",
    a: C.nextEven,
    b: C.odd,
    ab: "if n + 1 is even then n is one less than an even number, so n is odd",
    ba: "if n is odd then n + 1 is even",
  },
  {
    domain: "positive",
    a: C.rem1mod4,
    b: C.odd,
    ab: "n = 4k + 1 = 2(2k) + 1, which is odd",
    ba: null,
  },
  {
    domain: "positive",
    a: C.oddPrime,
    b: C.odd,
    ab: "an even number greater than 2 has 2 as a factor and so is not prime",
    ba: null,
  },
  {
    domain: "positive",
    a: C.square,
    b: C.notPrime,
    ab: "a perfect square is 1, which is not prime, or k² with k ≥ 2, which has k as a factor",
    ba: null,
  },
  {
    domain: "positive",
    a: C.prime,
    b: C.notSquare,
    ab: "a perfect square is 1, which is not prime, or k² with k ≥ 2, which has k as a factor, so no prime is a square",
    ba: null,
  },
  {
    domain: "positive",
    a: C.gt3,
    b: C.sqGt9,
    ab: "for positive n, n > 3 gives n² > 3² = 9",
    ba: "for positive n, n ≤ 3 gives n² ≤ 9, so n² > 9 forces n > 3",
  },
  {
    domain: "positive",
    a: C.gt10,
    b: C.gt3,
    ab: "anything greater than 10 is greater than 3",
    ba: null,
  },
  { domain: "positive", a: C.m4, b: C.m6, ab: null, ba: null },
  { domain: "positive", a: C.prime, b: C.odd, ab: null, ba: null },
  { domain: "positive", a: C.square, b: C.even, ab: null, ba: null },
  { domain: "positive", a: C.m3, b: C.even, ab: null, ba: null },
  { domain: "positive", a: C.gt3, b: C.even, ab: null, ba: null },
  { domain: "positive", a: C.prime, b: C.gt2, ab: null, ba: null },
  {
    domain: "integer",
    a: C.gt2,
    b: C.sqGt4,
    ab: "if n > 2 then n ≥ 3, so n² ≥ 9 > 4",
    ba: null,
  },
  {
    domain: "integer",
    a: C.cubeGt8,
    b: C.gt2,
    ab: "if n ≤ 2 then n³ ≤ 8, since cubing keeps the order of any two integers, so n³ > 8 forces n > 2",
    ba: "if n > 2 then n³ > 2³ = 8",
  },
  {
    domain: "integer",
    a: C.negative,
    b: C.sqGtN,
    ab: "if n < 0 then n² is positive and n is negative, so n² > n",
    ba: null,
  },
  {
    domain: "integer",
    a: C.sqEven,
    b: C.even,
    ab: "an odd integer squared is odd, so n² even forces n even",
    ba: "if n = 2k then n² = 4k², which is even",
  },
  { domain: "integer", a: C.sqGt4, b: C.negative, ab: null, ba: null },
  { domain: "integer", a: C.gt2, b: C.even, ab: null, ba: null },
];

/**
 * The integers each domain is checked over.
 *
 * Every condition above is a remainder condition with period at most 12, a
 * comparison of n, n² or n³ with a constant no larger than 10, the comparison
 * n² > n (false only at 0 and 1), or primality or squareness. For all but the
 * last two the truth value repeats or settles long before 2000. For primes
 * and squares the only directions that fail do so on small numbers (2 is an
 * even prime, 9 an odd non-prime, 6 a non-square non-prime), and the
 * directions that hold are proved by the reasons in CONDITION_PAIRS, which
 * the tests check against a window ten times larger.
 */
export const DOMAIN_WINDOW: Readonly<Record<TmuaDomain, readonly [number, number]>> = {
  positive: [1, 2000],
  integer: [-2000, 2000],
};

/** Whether "for every n in the domain, if a then b" holds, by checking the window. */
export function truthOf(
  domain: TmuaDomain,
  a: Condition,
  b: Condition,
  window: readonly [number, number] = DOMAIN_WINDOW[domain],
): boolean {
  for (let n = window[0]; n <= window[1]; n += 1) {
    if (a.test(n) && !b.test(n)) return false;
  }
  return true;
}

/** The value a condition text takes at n: "9 is a multiple of 4", "(-3)² > 4". */
export function at(text: string, n: number): string {
  const value = n < 0 ? `(${n})` : String(n);
  // A bare negative at the start of a sentence reads fine without brackets;
  // only powers and sums need them, which is everywhere n is not alone.
  return text.replace(/\bn\b/g, (_, offset: number) => {
    const next = text.charAt(offset + 1);
    return n < 0 &&
      (next === " " || next === "") &&
      !/[²³+]/.test(text.slice(offset + 1, offset + 3))
      ? String(n)
      : value;
  });
}

/** One sentence saying whether a condition holds at n. */
function claimAt(condition: Condition, n: number): string {
  return condition.test(n) ? at(condition.text, n) : at(condition.negation, n);
}

/** Small values to offer and search for counterexamples, shown as "n = 9". */
const OFFER_RANGE: Readonly<Record<TmuaDomain, readonly [number, number]>> = {
  positive: [1, 40],
  integer: [-12, 12],
};

function smallestCounterexample(pair: {
  domain: TmuaDomain;
  a: Condition;
  b: Condition;
}): number | null {
  const [lo, hi] = OFFER_RANGE[pair.domain];
  const order: number[] = [];
  for (let n = lo; n <= hi; n += 1) order.push(n);
  // Smallest in size first, positive before negative, for the explanation.
  order.sort((x, y) => Math.abs(x) - Math.abs(y) || y - x);
  return order.find((n) => pair.a.test(n) && !pair.b.test(n)) ?? null;
}

/** A pair turned round or not, so "if a then b" is the direction the item asks about. */
interface Oriented {
  domain: TmuaDomain;
  a: Condition;
  b: Condition;
  ab: string | null;
  ba: string | null;
}

function orient(pair: ConditionPair, flip: boolean): Oriented {
  return flip
    ? { domain: pair.domain, a: pair.b, b: pair.a, ab: pair.ba, ba: pair.ab }
    : { ...pair };
}

/** Why "if a then b" is true, or the value that shows it is false. */
function directionReason(o: Oriented, holds: boolean, reason: string | null): string {
  if (holds) return `it is true, because ${reason}`;
  const n = smallestCounterexample(o);
  return n == null
    ? "it is false"
    : `it is false: n = ${n} is a counterexample, since ${claimAt(o.a, n)} but ${claimAt(o.b, n)}`;
}

/* -------------------------------------------------------------------------
 * Randomness.
 * ---------------------------------------------------------------------- */

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.min(maxExclusive - 1, Math.floor(rand() * maxExclusive));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[randInt(rand, items.length)];
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function forEvery(domain: TmuaDomain): string {
  return `For every ${DOMAIN_NOUN[domain]} n`;
}

function thereIs(domain: TmuaDomain): string {
  return `There is ${withArticle(domain)} n such that`;
}

/* -------------------------------------------------------------------------
 * Counterexamples.
 * ---------------------------------------------------------------------- */

/**
 * "For every n, if P then Q" is false; which value shows it? One option is a
 * counterexample (P true, Q false). One is the classic wrong answer, a value
 * where Q is false but so is P, which says nothing about the statement.
 */
export function counterexampleItem(rand: () => number, tier = 1): TmuaLogicItem | null {
  const candidates: Oriented[] = [];
  for (const pair of CONDITION_PAIRS) {
    for (const flip of [false, true]) {
      const o = orient(pair, flip);
      if (!truthOf(o.domain, o.a, o.b)) candidates.push(o);
    }
  }
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const o = pick(candidates, rand);
    const [lo, hi] = OFFER_RANGE[o.domain];
    const kinds = {
      cex: [] as number[],
      bothFalse: [] as number[],
      bothTrue: [] as number[],
      onlyQ: [] as number[],
    };
    for (let n = lo; n <= hi; n += 1) {
      const p = o.a.test(n);
      const q = o.b.test(n);
      if (p && !q) kinds.cex.push(n);
      else if (!p && !q) kinds.bothFalse.push(n);
      else if (p && q) kinds.bothTrue.push(n);
      else kinds.onlyQ.push(n);
    }
    if (kinds.cex.length === 0 || kinds.bothFalse.length === 0) continue;
    const others = [...kinds.bothTrue, ...kinds.onlyQ];
    if (others.length < 3) continue;
    const answer = pick(kinds.cex, rand);
    const trap = pick(kinds.bothFalse, rand);
    const rest = shuffle(others, rand).slice(0, 3);
    const values = [answer, trap, ...rest];
    if (new Set(values).size !== values.length) continue;
    const ordered = [...values].sort((x, y) => x - y);
    const options = ordered.map((n) => `n = ${n}`);
    const why = ordered
      .filter((n) => n !== answer)
      .map((n) => {
        const p = o.a.test(n);
        return p
          ? `for n = ${n}, ${at(o.b.text, n)}`
          : `for n = ${n}, ${at(o.a.negation, n)}, so the statement says nothing about it`;
      });
    return {
      topic: "counterexample",
      tier,
      context: [`${forEvery(o.domain)}, if ${o.a.text}, then ${o.b.text}.`],
      statements: [],
      question: "Which value of n is a counterexample to this statement?",
      options,
      answer: `n = ${answer}`,
      explanation: `A counterexample to "if P then Q" is a value where P is true and Q is false. n = ${answer} is one: ${at(o.a.text, answer)} but ${at(o.b.negation, answer)}. The others are not: ${why.join("; ")}.`,
    };
  }
  return null;
}

/* -------------------------------------------------------------------------
 * Necessary and sufficient.
 * ---------------------------------------------------------------------- */

/** P is sufficient for Q when "if P then Q"; necessary when "if Q then P". */
export function conditionsItem(
  rand: () => number,
  target: string | null = null,
  tier = 1,
): TmuaLogicItem {
  const all: Oriented[] = CONDITION_PAIRS.flatMap((pair) => [
    orient(pair, false),
    orient(pair, true),
  ]);
  const withAnswer = all.map((o) => {
    const sufficient = truthOf(o.domain, o.a, o.b);
    const necessary = truthOf(o.domain, o.b, o.a);
    return { o, sufficient, necessary, answer: conditionOption(necessary, sufficient) };
  });
  const pool = target ? withAnswer.filter((w) => w.answer === target) : withAnswer;
  const chosen = pick(pool.length > 0 ? pool : withAnswer, rand);
  const { o, sufficient, necessary } = chosen;
  return {
    topic: "conditions",
    tier,
    context: [
      `Let n be ${withArticle(o.domain)}, and consider the conditions`,
      `P: ${o.a.text}`,
      `Q: ${o.b.text}`,
    ],
    statements: [],
    question: "Which one of the following is true?",
    options: [...CONDITION_OPTIONS],
    answer: chosen.answer,
    explanation: `P is sufficient for Q when "if P then Q" holds for every n: ${directionReason(o, sufficient, o.ab)}. P is necessary for Q when "if Q then P" holds: ${directionReason(
      { ...o, a: o.b, b: o.a, ab: o.ba, ba: o.ab },
      necessary,
      o.ba,
    )}.`,
  };
}

/* -------------------------------------------------------------------------
 * Converse and contrapositive; if, only if, if and only if.
 * ---------------------------------------------------------------------- */

const TRUTH_PATTERNS: readonly (readonly [boolean, boolean])[] = [
  [true, true],
  [true, false],
  [false, true],
  [false, false],
];

function pairWithTruths(
  rand: () => number,
  wantAb: boolean | null,
  wantBa: boolean | null,
): Oriented {
  const all = CONDITION_PAIRS.flatMap((pair) => [orient(pair, false), orient(pair, true)]);
  const fits = all.filter((o) => {
    if (wantAb != null && truthOf(o.domain, o.a, o.b) !== wantAb) return false;
    if (wantBa != null && truthOf(o.domain, o.b, o.a) !== wantBa) return false;
    return true;
  });
  return pick(fits.length > 0 ? fits : all, rand);
}

/** I the statement, II its converse, III its contrapositive: which are true? */
export function converseItem(rand: () => number, tier = 2): TmuaLogicItem {
  const [wantAb, wantBa] = pick(TRUTH_PATTERNS, rand);
  const o = pairWithTruths(rand, wantAb, wantBa);
  const ab = truthOf(o.domain, o.a, o.b);
  const ba = truthOf(o.domain, o.b, o.a);
  const reverse: Oriented = { ...o, a: o.b, b: o.a, ab: o.ba, ba: o.ab };
  return {
    topic: "converse",
    tier,
    context: [
      `Consider the statement: ${forEvery(o.domain).toLowerCase()}, if ${o.a.text}, then ${o.b.text}.`,
    ],
    statements: [
      "I The statement above.",
      "II The converse of the statement above.",
      "III The contrapositive of the statement above.",
    ],
    question: "Which of these are true?",
    options: [...SUBSET_OPTIONS],
    answer: subsetOption(ab, ba, ab),
    explanation: `The converse swaps the two parts: if ${o.b.text}, then ${o.a.text}. The contrapositive swaps and negates them: if ${o.b.negation}, then ${o.a.negation}, and it is always true exactly when the statement is. The statement: ${directionReason(o, ab, o.ab)}. The converse: ${directionReason(reverse, ba, o.ba)}.`,
  };
}

/** I "a if b", II "a only if b", III "a if and only if b": which are true? */
export function onlyIfItem(rand: () => number, tier = 2): TmuaLogicItem {
  const [wantAb, wantBa] = pick(TRUTH_PATTERNS, rand);
  const o = pairWithTruths(rand, wantAb, wantBa);
  const ab = truthOf(o.domain, o.a, o.b);
  const ba = truthOf(o.domain, o.b, o.a);
  const reverse: Oriented = { ...o, a: o.b, b: o.a, ab: o.ba, ba: o.ab };
  const lead = forEvery(o.domain);
  return {
    topic: "only_if",
    tier,
    context: [],
    statements: [
      `I ${lead}, ${o.a.text} if ${o.b.text}.`,
      `II ${lead}, ${o.a.text} only if ${o.b.text}.`,
      `III ${lead}, ${o.a.text} if and only if ${o.b.text}.`,
    ],
    question: "Which of these are true?",
    options: [...SUBSET_OPTIONS],
    answer: subsetOption(ba, ab, ab && ba),
    explanation: `"A if B" means "if B then A", "A only if B" means "if A then B", and "A if and only if B" needs both. So I says: if ${o.b.text}, then ${o.a.text}, and ${directionReason(reverse, ba, o.ba)}. II says: if ${o.a.text}, then ${o.b.text}, and ${directionReason(o, ab, o.ab)}. III is true only if both are.`,
  };
}

/* -------------------------------------------------------------------------
 * Meaning, for negation and equivalence: checked over every way the
 * conditions could hold, so the answer is about form and never about facts.
 * ---------------------------------------------------------------------- */

export type Prop =
  | { op: "a" }
  | { op: "b" }
  | { op: "not"; x: Prop }
  | { op: "and" | "or" | "implies" | "iff"; x: Prop; y: Prop };

/** A quantified sentence about one n, or a plain sentence when quant is null. */
export interface Sentence {
  quant: "all" | "some" | null;
  body: Prop;
}

const A: Prop = { op: "a" };
const B: Prop = { op: "b" };
const not = (x: Prop): Prop => ({ op: "not", x });
const and = (x: Prop, y: Prop): Prop => ({ op: "and", x, y });
const or = (x: Prop, y: Prop): Prop => ({ op: "or", x, y });
const implies = (x: Prop, y: Prop): Prop => ({ op: "implies", x, y });
const iff = (x: Prop, y: Prop): Prop => ({ op: "iff", x, y });

function evalProp(p: Prop, a: boolean, b: boolean): boolean {
  switch (p.op) {
    case "a":
      return a;
    case "b":
      return b;
    case "not":
      return !evalProp(p.x, a, b);
    case "and":
      return evalProp(p.x, a, b) && evalProp(p.y, a, b);
    case "or":
      return evalProp(p.x, a, b) || evalProp(p.y, a, b);
    case "implies":
      return !evalProp(p.x, a, b) || evalProp(p.y, a, b);
    case "iff":
      return evalProp(p.x, a, b) === evalProp(p.y, a, b);
  }
}

/**
 * The truth of a sentence in one world: four individuals, each with its own
 * truth values for the two conditions (bits 0 and 1 of world[i]). Four is
 * enough, because a sentence with one variable and two conditions depends
 * only on which of the four combinations occur.
 */
function evalSentence(s: Sentence, world: readonly number[]): boolean {
  if (s.quant == null) return evalProp(s.body, (world[0] & 1) === 1, (world[0] & 2) === 2);
  const values = world.map((w) => evalProp(s.body, (w & 1) === 1, (w & 2) === 2));
  return s.quant === "all" ? values.every(Boolean) : values.some(Boolean);
}

const WORLDS: number[][] = (() => {
  const out: number[][] = [];
  for (let code = 0; code < 256; code += 1) {
    out.push([code & 3, (code >> 2) & 3, (code >> 4) & 3, (code >> 6) & 3]);
  }
  return out;
})();

/** Whether two sentences say the same thing in every world. */
export function sameMeaning(x: Sentence, y: Sentence): boolean {
  return WORLDS.every((world) => evalSentence(x, world) === evalSentence(y, world));
}

/** Whether y is the negation of x: opposite truth in every world. */
export function isNegationOf(y: Sentence, x: Sentence): boolean {
  return WORLDS.every((world) => evalSentence(x, world) !== evalSentence(y, world));
}

interface NegationForm {
  statement: Sentence;
  correct: Sentence;
  distractors: Sentence[];
}

/**
 * Three statement shapes and their negations. Each distractor is a mistake
 * people make: negating only one part, keeping "for every", forming the
 * inverse, or turning "and" into "and" instead of "or".
 */
const NEGATION_FORMS: readonly NegationForm[] = [
  {
    statement: { quant: "all", body: implies(A, B) },
    correct: { quant: "some", body: and(A, not(B)) },
    distractors: [
      { quant: "all", body: implies(A, not(B)) },
      { quant: "some", body: implies(A, not(B)) },
      { quant: "all", body: and(A, not(B)) },
      { quant: "some", body: and(not(A), B) },
      { quant: "all", body: implies(not(A), not(B)) },
    ],
  },
  {
    statement: { quant: "some", body: and(A, B) },
    correct: { quant: "all", body: or(not(A), not(B)) },
    distractors: [
      { quant: "some", body: and(not(A), not(B)) },
      { quant: "all", body: and(not(A), not(B)) },
      { quant: "some", body: or(not(A), not(B)) },
      { quant: "all", body: or(A, B) },
    ],
  },
  {
    statement: { quant: "all", body: or(A, B) },
    correct: { quant: "some", body: and(not(A), not(B)) },
    distractors: [
      { quant: "some", body: or(not(A), not(B)) },
      { quant: "all", body: and(not(A), not(B)) },
      { quant: "all", body: or(not(A), not(B)) },
      { quant: "some", body: and(A, B) },
    ],
  },
];

/** The words for a body built from a and b, with each condition's own negation. */
function bodyText(p: Prop, a: Condition, b: Condition): string {
  const atom = (x: Prop): string | null => {
    if (x.op === "a") return a.text;
    if (x.op === "b") return b.text;
    if (x.op === "not" && x.x.op === "a") return a.negation;
    if (x.op === "not" && x.x.op === "b") return b.negation;
    return null;
  };
  const one = atom(p);
  if (one) return one;
  if (p.op === "and" || p.op === "or") {
    const x = atom(p.x);
    const y = atom(p.y);
    if (x && y) return `${x} ${p.op} ${y}`;
  }
  if (p.op === "implies") {
    const x = atom(p.x);
    const y = atom(p.y);
    if (x && y) return `if ${x}, then ${y}`;
  }
  throw new Error("No words for that shape.");
}

function sentenceText(s: Sentence, domain: TmuaDomain, a: Condition, b: Condition): string {
  const body = bodyText(s.body, a, b);
  if (s.quant === "all") return `${forEvery(domain)}, ${body}.`;
  if (s.quant === "some") return `${thereIs(domain)} ${body}.`;
  return `${sentence(body)}.`;
}

/** Which sentence is the negation of the statement? */
export function negationItem(rand: () => number, tier = 2): TmuaLogicItem {
  const form = pick(NEGATION_FORMS, rand);
  const pair = orient(pick(CONDITION_PAIRS, rand), rand() < 0.5);
  const text = (s: Sentence) => sentenceText(s, pair.domain, pair.a, pair.b);
  const chosen = shuffle(form.distractors, rand).slice(0, 4);
  const answer = text(form.correct);
  const options = shuffle([answer, ...chosen.map(text)], rand);
  const statement = text(form.statement);
  const how =
    form.statement.quant === "all"
      ? `"For every n" fails when there is at least one n for which the rest fails`
      : `"There is an n" fails when every n fails the rest`;
  const inner =
    form.statement.body.op === "implies"
      ? `"if P then Q" fails exactly when P is true and Q is false`
      : form.statement.body.op === "and"
        ? `"P and Q" fails when P fails or Q fails (or both)`
        : `"P or Q" fails only when P and Q both fail`;
  return {
    topic: "negation",
    tier,
    context: [`Consider the statement: ${statement}`],
    statements: [],
    question: "Which one of the following is the negation of this statement?",
    options,
    answer,
    explanation: `${how}, and ${inner}. So the negation is: ${answer} The negation has to be true exactly when the statement is false, whatever n happens to be, which rules out the others.`,
  };
}

/** Everyday conditions, for rewording items where the truth of the claim must not help. */
interface Everyday {
  a: string;
  aNot: string;
  b: string;
  bNot: string;
}

const EVERYDAY: readonly Everyday[] = [
  {
    a: "it is raining",
    aNot: "it is not raining",
    b: "the match is cancelled",
    bNot: "the match is not cancelled",
  },
  {
    a: "the alarm sounds",
    aNot: "the alarm does not sound",
    b: "the building is cleared",
    bNot: "the building is not cleared",
  },
  {
    a: "Sam is selected",
    aNot: "Sam is not selected",
    b: "Sam trains on Saturday",
    bNot: "Sam does not train on Saturday",
  },
  {
    a: "the shop is open",
    aNot: "the shop is not open",
    b: "the lights are on",
    bNot: "the lights are not on",
  },
  {
    a: "the light is green",
    aNot: "the light is not green",
    b: "the cars move",
    bNot: "the cars do not move",
  },
  {
    a: "the bridge is closed",
    aNot: "the bridge is not closed",
    b: "the ferry runs",
    bNot: "the ferry does not run",
  },
];

interface Rewording {
  write: (e: Everyday) => string;
  meaning: Prop;
}

/** Ways to say something about a and b, each with what it means. */
const REWORDINGS: readonly Rewording[] = [
  { write: (e) => `${sentence(e.b)} if ${e.a}.`, meaning: implies(A, B) },
  { write: (e) => `${sentence(e.a)} only if ${e.b}.`, meaning: implies(A, B) },
  { write: (e) => `If ${e.bNot}, then ${e.aNot}.`, meaning: implies(not(B), not(A)) },
  { write: (e) => `${sentence(e.aNot)} or ${e.b}.`, meaning: or(not(A), B) },
  {
    write: (e) => `"${sentence(e.a)}" is a sufficient condition for "${e.b}".`,
    meaning: implies(A, B),
  },
  {
    write: (e) => `"${sentence(e.b)}" is a necessary condition for "${e.a}".`,
    meaning: implies(A, B),
  },
  { write: (e) => `${sentence(e.b)} only if ${e.a}.`, meaning: implies(B, A) },
  { write: (e) => `${sentence(e.a)} if ${e.b}.`, meaning: implies(B, A) },
  { write: (e) => `If ${e.aNot}, then ${e.bNot}.`, meaning: implies(not(A), not(B)) },
  {
    write: (e) => `"${sentence(e.a)}" is a necessary condition for "${e.b}".`,
    meaning: implies(B, A),
  },
  { write: (e) => `${sentence(e.a)} if and only if ${e.b}.`, meaning: iff(A, B) },
  { write: (e) => `${sentence(e.a)} and ${e.b}.`, meaning: and(A, B) },
];

/** Which of three rewordings of "if A then B", taken individually, mean the same? */
export function equivalenceItem(rand: () => number, tier = 3): TmuaLogicItem {
  const e = pick(EVERYDAY, rand);
  const base: Sentence = { quant: null, body: implies(A, B) };
  const same = REWORDINGS.filter((r) => sameMeaning({ quant: null, body: r.meaning }, base));
  const differ = REWORDINGS.filter((r) => !sameMeaning({ quant: null, body: r.meaning }, base));
  // How many of the three are equivalent: spread over 0 to 3, weighted to the middle.
  const howMany = pick([0, 1, 1, 2, 2, 3], rand);
  const chosen = shuffle(
    [...shuffle(same, rand).slice(0, howMany), ...shuffle(differ, rand).slice(0, 3 - howMany)],
    rand,
  );
  const verdicts = chosen.map((r) => sameMeaning({ quant: null, body: r.meaning }, base));
  const labels = ["I", "II", "III"];
  const lines = chosen.map((r, index) => `${labels[index]} ${r.write(e)}`);
  const reasons = chosen.map((r, index) =>
    verdicts[index]
      ? `${labels[index]} means the same`
      : `${labels[index]} does not: ${differenceNote(r.meaning)}`,
  );
  return {
    topic: "equivalence",
    tier,
    context: [`Consider the statement: if ${e.a}, then ${e.b}.`],
    statements: lines,
    question: "Which of these, taken individually, are equivalent to the statement?",
    options: [...SUBSET_OPTIONS],
    answer: subsetOption(verdicts[0], verdicts[1], verdicts[2]),
    explanation: `"If A then B" is the same as "B if A", "A only if B", the contrapositive "if not B then not A", "not A or B", "A is sufficient for B" and "B is necessary for A". ${sentence(reasons.join("; "))}.`,
  };
}

function differenceNote(meaning: Prop): string {
  if (meaning.op === "implies" && meaning.x.op === "b") return "it is the converse, if B then A";
  if (meaning.op === "implies" && meaning.x.op === "not")
    return "it is if not A then not B, which means the same as the converse, not the statement";
  if (meaning.op === "iff") return "if and only if claims both directions";
  if (meaning.op === "and") return "it says both happen, which the statement never claims";
  return "it says something different";
}

/* -------------------------------------------------------------------------
 * Errors in proofs: written by hand, each with its reasoning.
 * ---------------------------------------------------------------------- */

export const CORRECT_PROOF = "The argument is completely correct";

export function lineOption(label: string): string {
  return `The first error is in line ${label}`;
}

export interface ProofExercise {
  id: string;
  intro: string;
  lines: string[];
  /** Custom options; when absent, "completely correct" and one per line. */
  options?: string[];
  answer: string;
  explanation: string;
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

/**
 * Each argument is original. Wherever the answer names a line, every line
 * before it follows from the ones above, so "first error" has one answer.
 */
export const PROOF_EXERCISES: readonly ProofExercise[] = [
  {
    id: "divide-by-zero",
    intro: "A student claims to have shown that 2 = 1.",
    lines: [
      "Let a and b be real numbers with a = b.",
      "Then a² = ab.",
      "So a² - b² = ab - b².",
      "So (a + b)(a - b) = b(a - b).",
      "So a + b = b.",
      "Since a = b, this gives 2b = b, and so 2 = 1.",
    ],
    answer: lineOption("V"),
    explanation:
      "Line V divides both sides by a - b, which is 0 because a = b. Every line before it follows from the one above.",
  },
  {
    id: "cancel-x",
    intro: "A student solves the equation x² = 3x.",
    lines: [
      "x² = 3x.",
      "x × x = 3 × x.",
      "Dividing both sides by x, x = 3.",
      "So the only solution is x = 3.",
    ],
    answer: lineOption("III"),
    explanation:
      "Line III divides by x without checking x ≠ 0, and x = 0 is also a solution. This is the error 'if ab = ac then b = c' that the TMUA specification names.",
  },
  {
    id: "extraneous-root",
    intro: "A student solves the equation √(x + 2) = x.",
    lines: [
      "Squaring both sides, x + 2 = x².",
      "So x² - x - 2 = 0.",
      "So (x - 2)(x + 1) = 0.",
      "So x = 2 or x = -1.",
      "Both of these are solutions of √(x + 2) = x.",
    ],
    answer: lineOption("V"),
    explanation:
      "Squaring can create solutions that the original equation does not have. Lines I to IV correctly show that any solution must be 2 or -1, but x = -1 gives √1 = 1, not -1, so line V is false. Only x = 2 works.",
  },
  {
    id: "inverse-sine",
    intro:
      "A student claims that if A and B are angles between 0° and 180° with sin A = sin B, then A = B.",
    lines: ["Suppose sin A = sin B.", "Then arcsin(sin A) = arcsin(sin B).", "So A = B."],
    answer: lineOption("III"),
    explanation:
      "arcsin(sin A) equals A only when A is between -90° and 90°. With A = 30° and B = 150°, sin A = sin B but A ≠ B. Line II is fine: applying the same function to equal values gives equal values.",
  },
  {
    id: "multiply-negative",
    intro: "A student claims that for every non-zero real x, if 1/x < 2 then x > 1/2.",
    lines: ["Suppose 1/x < 2.", "Multiplying both sides by x, 1 < 2x.", "So x > 1/2."],
    answer: lineOption("II"),
    explanation:
      "Multiplying an inequality by x keeps its direction only when x is positive. x = -1 satisfies 1/x < 2 but not x > 1/2, so the claim is false and line II is where it breaks.",
  },
  {
    id: "square-inequality",
    intro: "A student claims that for all real x and y, if x < y then x² < y².",
    lines: ["Suppose x < y.", "Squaring both sides, x² < y².", "So the claim is true."],
    answer: lineOption("II"),
    explanation:
      "Squaring keeps the order only when both sides are non-negative. x = -3 and y = 1 have x < y but x² = 9 > 1 = y².",
  },
  {
    id: "divide-by-k",
    intro: "A student solves kx = k for x, where k is a real constant.",
    lines: [
      "kx = k.",
      "Dividing both sides by k, x = 1.",
      "So for every value of k, the only solution is x = 1.",
    ],
    answer: lineOption("II"),
    explanation:
      "Line II needs k ≠ 0. When k = 0 the equation reads 0 = 0 and every x is a solution.",
  },
  {
    id: "examples-only",
    intro: "A student claims that n² + n + 41 is prime for every positive integer n.",
    lines: [
      "When n = 1, n² + n + 41 = 43, which is prime.",
      "When n = 2, n² + n + 41 = 47, which is prime.",
      "When n = 3, n² + n + 41 = 53, which is prime.",
      "The pattern continues, so n² + n + 41 is prime for every positive integer n.",
    ],
    answer: lineOption("IV"),
    explanation:
      "Lines I to III are correct calculations, but examples cannot prove a statement about every n. In fact n = 40 gives 1600 + 40 + 41 = 1681 = 41², which is not prime.",
  },
  {
    id: "expand-minus",
    intro: "A student tests whether (x + 3)² - (x - 3)² = 12x for every real x.",
    lines: [
      "(x + 3)² = x² + 6x + 9.",
      "(x - 3)² = x² - 6x + 9.",
      "So (x + 3)² - (x - 3)² = x² + 6x + 9 - x² - 6x + 9.",
      "So (x + 3)² - (x - 3)² = 18.",
      "So the identity is false.",
    ],
    answer: lineOption("III"),
    explanation:
      "Subtracting x² - 6x + 9 means subtracting every term: x² + 6x + 9 - x² + 6x - 9 = 12x. Line III changes only the first sign, so the identity is in fact true.",
  },
  {
    id: "converse-proved",
    intro: "A student claims to prove that for every integer n, if n² is even then n is even.",
    lines: [
      "Suppose n is even.",
      "Then n = 2k for some integer k.",
      "So n² = 4k² = 2(2k²).",
      "So n² is even.",
      "Therefore, if n² is even, then n is even.",
    ],
    options: [
      CORRECT_PROOF,
      "The argument proves the converse of the claim, not the claim",
      "The argument is correct only for positive n",
      "Line III is false",
      "Line II should say n = 2k + 1",
    ],
    answer: "The argument proves the converse of the claim, not the claim",
    explanation:
      "Lines I to IV correctly show that if n is even then n² is even. That is the converse of the claim, and a statement does not follow from its converse. The claim is true, but proving it needs the other direction, for example through its contrapositive: if n is odd then n² is odd.",
  },
  {
    id: "assumes-conclusion",
    intro: "A student claims to prove that for all positive real a and b, (a + b)/2 ≥ √(ab).",
    lines: [
      "Suppose (a + b)/2 ≥ √(ab).",
      "Then a + b ≥ 2√(ab).",
      "So (a + b)² ≥ 4ab.",
      "So a² - 2ab + b² ≥ 0.",
      "So (a - b)² ≥ 0, which is true.",
      "Therefore (a + b)/2 ≥ √(ab).",
    ],
    options: [
      CORRECT_PROOF,
      "It assumes what it sets out to prove; reaching a true statement from the claim proves nothing, though here the steps can be reversed into a proof",
      "Line III is wrong, because squaring is not allowed in an inequality",
      "Line V is false for some values of a and b",
      "It is correct only when a = b",
    ],
    answer:
      "It assumes what it sets out to prove; reaching a true statement from the claim proves nothing, though here the steps can be reversed into a proof",
    explanation:
      "Starting from the claim and arriving at something true does not show the claim is true: a false start can reach a true end. Here every step is reversible for positive a and b (both sides of line II are positive, so squaring keeps the order), so the same lines written from V back to I are a correct proof.",
  },
  {
    id: "no-largest-even",
    intro: "A student proves that there is no largest even number.",
    lines: [
      "Suppose there is a largest even number, N.",
      "Then N + 2 is even.",
      "And N + 2 > N.",
      "This contradicts N being the largest even number.",
      "So there is no largest even number.",
    ],
    answer: CORRECT_PROOF,
    explanation:
      "This is a correct proof by contradiction: assuming the opposite leads to a statement that contradicts the assumption, so the assumption is false.",
  },
  {
    id: "odd-plus-odd",
    intro: "A student proves that the sum of two odd integers is even.",
    lines: [
      "Let a = 2j + 1 and b = 2k + 1, where j and k are integers.",
      "Then a + b = 2j + 2k + 2.",
      "So a + b = 2(j + k + 1).",
      "j + k + 1 is an integer, so a + b is even.",
    ],
    answer: CORRECT_PROOF,
    explanation:
      "Every odd integer can be written as 2j + 1, and using different letters for a and b keeps the proof general. Each line follows from the one before.",
  },
  {
    id: "cases",
    intro: "A student proves that n² + n is even for every integer n.",
    lines: [
      "If n is even, n = 2k for some integer k, and n² + n = 4k² + 2k = 2(2k² + k), which is even.",
      "If n is odd, n = 2k + 1 for some integer k, and n² + n = 4k² + 4k + 1 + 2k + 1 = 2(2k² + 3k + 1), which is even.",
      "Every integer is even or odd, so n² + n is even for every integer n.",
    ],
    answer: CORRECT_PROOF,
    explanation:
      "A correct proof by cases. The two cases cover every integer, and the algebra in each is right: (2k + 1)² = 4k² + 4k + 1.",
  },
  {
    id: "contrapositive",
    intro: "A student proves that for every integer n, if n² is odd then n is odd.",
    lines: [
      "We prove the contrapositive: if n is even, then n² is even.",
      "If n is even, n = 2k for some integer k.",
      "Then n² = 4k² = 2(2k²), which is even.",
      "The contrapositive is true, so the statement is true.",
    ],
    answer: CORRECT_PROOF,
    explanation:
      "The contrapositive of 'if n² is odd then n is odd' is 'if n is not odd then n² is not odd', that is, if n is even then n² is even. A statement and its contrapositive are always both true or both false, so proving one proves the other.",
  },
  {
    id: "counterexample-disproof",
    intro: "A student disproves the claim that every prime number is odd.",
    lines: [
      "2 is a prime number.",
      "2 is even.",
      "So 2 is a prime that is not odd.",
      "So the claim is false.",
    ],
    answer: CORRECT_PROOF,
    explanation:
      "One counterexample is enough to show that a statement about every prime is false, and 2 is one.",
  },
];

/** The item for one argument, with its lines numbered I, II, III. */
export function proofItem(exercise: ProofExercise, tier = 3): TmuaLogicItem {
  const options = exercise.options ?? [
    CORRECT_PROOF,
    ...exercise.lines.map((_, index) => lineOption(ROMAN[index])),
  ];
  return {
    topic: "proof",
    tier,
    context: [exercise.intro],
    statements: exercise.lines.map((line, index) => `${ROMAN[index]} ${line}`),
    question: exercise.options
      ? "Which one of the following best describes the argument?"
      : "Which one of the following is true?",
    options,
    answer: exercise.answer,
    explanation: exercise.explanation,
  };
}

/* -------------------------------------------------------------------------
 * A run.
 * ---------------------------------------------------------------------- */

/** The topic of each slot, easiest first. */
export const TMUA_LOGIC_PLAN: readonly { topic: TmuaLogicTopic; tier: number }[] = [
  { topic: "counterexample", tier: 1 },
  { topic: "conditions", tier: 1 },
  { topic: "counterexample", tier: 1 },
  { topic: "conditions", tier: 1 },
  { topic: "counterexample", tier: 1 },
  { topic: "conditions", tier: 1 },
  { topic: "converse", tier: 2 },
  { topic: "only_if", tier: 2 },
  { topic: "negation", tier: 2 },
  { topic: "converse", tier: 2 },
  { topic: "only_if", tier: 2 },
  { topic: "negation", tier: 2 },
  { topic: "equivalence", tier: 3 },
  { topic: "proof", tier: 3 },
  { topic: "equivalence", tier: 3 },
  { topic: "proof", tier: 3 },
];

/** Builds a run, every item checked before it is issued. */
export function generateTmuaLogicSession(
  rand: () => number = Math.random,
  focus: TmuaLogicTopic | null = null,
): TmuaLogicItem[] {
  const plan = TMUA_LOGIC_PLAN.map((slot) => ({ ...slot }));
  if (focus && TMUA_LOGIC_TOPICS.includes(focus)) {
    // Focused practice: every other slot becomes the topic being worked on.
    for (let index = 0; index < plan.length; index += 2) plan[index].topic = focus;
  }
  const conditionTargets = shuffle([...CONDITION_OPTIONS, ...CONDITION_OPTIONS], rand);
  const proofs = shuffle(PROOF_EXERCISES, rand);
  // At most one completely correct argument in an ordinary run, so the
  // proof slots are mostly about finding the error.
  let correctProofs = 0;
  let proofIndex = 0;
  const nextProof = (): ProofExercise => {
    while (proofIndex < proofs.length) {
      const exercise = proofs[proofIndex];
      proofIndex += 1;
      if (exercise.answer === CORRECT_PROOF) {
        if (correctProofs >= 1 && focus !== "proof") continue;
        correctProofs += 1;
      }
      return exercise;
    }
    proofIndex = 0;
    return proofs[0];
  };
  const out: TmuaLogicItem[] = [];
  let conditionIndex = 0;
  const seen = new Set<string>();
  for (const slot of plan) {
    let item: TmuaLogicItem | null = null;
    for (let attempt = 0; attempt < 20 && !item; attempt += 1) {
      let candidate: TmuaLogicItem | null;
      switch (slot.topic) {
        case "counterexample":
          candidate = counterexampleItem(rand, slot.tier);
          break;
        case "conditions":
          candidate = conditionsItem(
            rand,
            conditionTargets[conditionIndex % conditionTargets.length],
            slot.tier,
          );
          break;
        case "converse":
          candidate = converseItem(rand, slot.tier);
          break;
        case "only_if":
          candidate = onlyIfItem(rand, slot.tier);
          break;
        case "negation":
          candidate = negationItem(rand, slot.tier);
          break;
        case "equivalence":
          candidate = equivalenceItem(rand, slot.tier);
          break;
        case "proof":
          candidate = proofItem(nextProof(), slot.tier);
          break;
      }
      // A run never repeats an item word for word.
      const key = candidate
        ? `${candidate.context.join("|")}${candidate.statements.join("|")}`
        : "";
      if (candidate && !seen.has(key)) {
        seen.add(key);
        item = candidate;
      }
    }
    if (slot.topic === "conditions") conditionIndex += 1;
    if (item) out.push(item);
  }
  return out;
}

/**
 * Whether a stored problem is an item this drill can score. Sessions are
 * written by the server, so this is a shape check rather than a proof.
 */
export function isTmuaLogicItem(value: unknown): value is TmuaLogicItem {
  const item = value as TmuaLogicItem | null;
  if (!item || typeof item !== "object") return false;
  if (!TMUA_LOGIC_TOPICS.includes(item.topic)) return false;
  const strings = (x: unknown) => Array.isArray(x) && x.every((s) => typeof s === "string");
  if (!strings(item.context) || !strings(item.statements) || !strings(item.options)) return false;
  if (typeof item.question !== "string") return false;
  return typeof item.answer === "string" && item.options.includes(item.answer);
}

/** The bits the review screen needs to say which kind of item it was. */
export function topicLabel(topic: TmuaLogicTopic): string {
  return TMUA_LOGIC_TOPIC_LABELS[topic];
}

/** Exposed for the tests. */
export const TMUA_CONDITIONS = C;
export const NEGATION_SHAPES = NEGATION_FORMS;
export const REWORDING_SHAPES = REWORDINGS;
export { A as ATOM_A, B as ATOM_B };
