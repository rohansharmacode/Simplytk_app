/**
 * The short cognitive games that make up the two battery drills.
 *
 * These are the deterministic halves: the puzzle generators and their
 * checkers. The motor games (pumping a balloon, clicking inside a window)
 * carry their tuning constants here too, but their logic is a frame loop and
 * lives with the component.
 *
 * Two rules run through the file.
 *
 * Solvability is constructed, never hoped for. Number Box builds its target by
 * actually combining the four numbers, so a reachable target is guaranteed
 * before the player ever sees it, and the tests then re-derive reachability
 * with an independent solver. A puzzle with no answer is the worst thing a
 * drill can ship, because the player blames themselves.
 *
 * Feedback is exact. Pattern Guess reports how many attributes match, and that
 * count is what makes the game deducible rather than a lottery: a wrong count
 * turns a logic puzzle into guesswork. It is computed one way and checked
 * another in the tests.
 *
 * Pure, and rand is injectable, so a seed hands everyone the same run (see
 * generateProblem in mental-maths.ts for the same trick).
 */

function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* -------------------------------------------------------------------------
 * Number Box: reach the target using all four numbers and the four operations.
 * ---------------------------------------------------------------------- */

/** Numbers per puzzle. Four is what the format uses. */
export const NUMBER_BOX_SIZE = 4;

export interface NumberBoxPuzzle {
  /** The four numbers, in display order. */
  numbers: number[];
  /** The number to reach. Always reachable using all four. */
  target: number;
}

/** Exact rational, so division never introduces a rounding artefact. */
interface Rational {
  n: number;
  d: number;
}

function rational(n: number, d = 1): Rational {
  if (d === 0) return { n: 0, d: 0 };
  const sign = d < 0 ? -1 : 1;
  const g = gcd(Math.abs(n), Math.abs(d)) || 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Every value reachable by combining two rationals. Division by zero is
 * dropped rather than returning Infinity, which would otherwise propagate
 * through the search and make a puzzle look solvable when it is not.
 */
function combine(a: Rational, b: Rational): Rational[] {
  const out: Rational[] = [
    rational(a.n * b.d + b.n * a.d, a.d * b.d),
    rational(a.n * b.d - b.n * a.d, a.d * b.d),
    rational(b.n * a.d - a.n * b.d, a.d * b.d),
    rational(a.n * b.n, a.d * b.d),
  ];
  if (b.n !== 0) out.push(rational(a.n * b.d, a.d * b.n));
  if (a.n !== 0) out.push(rational(b.n * a.d, b.d * a.n));
  return out;
}

/**
 * Whether the target is reachable using every number exactly once.
 *
 * Repeatedly replaces a pair with one of its combinations until a single value
 * is left. That covers every parenthesisation and every operator order, which
 * a left-to-right evaluation would not.
 */
export function numberBoxSolvable(numbers: readonly number[], target: number): boolean {
  const search = (values: Rational[]): boolean => {
    if (values.length === 1) return values[0].d !== 0 && values[0].n === target * values[0].d;
    for (let i = 0; i < values.length; i += 1) {
      for (let j = i + 1; j < values.length; j += 1) {
        const rest = values.filter((_, index) => index !== i && index !== j);
        for (const combined of combine(values[i], values[j])) {
          if (combined.d === 0) continue;
          if (search([...rest, combined])) return true;
        }
      }
    }
    return false;
  };
  return search(numbers.map((value) => rational(value)));
}

/**
 * A puzzle built forwards: combine the four numbers with real operations and
 * use whatever comes out as the target. Building it this way means the target
 * cannot be unreachable, which generate-then-check could never promise inside
 * a bounded number of attempts.
 *
 * Targets that are trivial (one of the numbers, or under 10) are rejected and
 * redrawn, since those tend to have a one-step answer that teaches nothing.
 */
export function generateNumberBox(
  rand: () => number = Math.random,
  difficulty: 'easy' | 'hard' = 'easy',
): NumberBoxPuzzle {
  const maxValue = difficulty === 'easy' ? 9 : 13;
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const numbers = Array.from({ length: NUMBER_BOX_SIZE }, () => randInt(rand, 1, maxValue));
    let values = numbers.map((value) => rational(value));
    // Fold the four down to one, taking a random legal combination each time.
    while (values.length > 1) {
      const i = randInt(rand, 0, values.length - 1);
      let j = randInt(rand, 0, values.length - 1);
      while (j === i) j = randInt(rand, 0, values.length - 1);
      const options = combine(values[i], values[j]).filter(
        (value) => value.d !== 0 && Number.isInteger(value.n / value.d),
      );
      if (options.length === 0) break;
      const chosen = pick(options, rand);
      values = [...values.filter((_, index) => index !== i && index !== j), chosen];
    }
    if (values.length !== 1 || values[0].d === 0) continue;
    const target = values[0].n / values[0].d;
    if (!Number.isInteger(target)) continue;
    const floor = difficulty === 'easy' ? 10 : 20;
    if (target < floor || target > 400) continue;
    if (numbers.includes(target)) continue;
    return { numbers: shuffled(numbers, rand), target };
  }
  // A draw this unlucky is not reachable in practice; the fixed pair keeps a
  // run alive rather than looping forever.
  return { numbers: [2, 3, 4, 5], target: 26 };
}

/**
 * A tiny recursive descent parser for + - * / and brackets.
 *
 * Hand rolled rather than using eval or the Function constructor, both of
 * which would execute whatever a player pasted in. It is also the reason the
 * only thing that can come out of the box is a number.
 */
export function evaluateExpression(input: string): number {
  const source = input.replace(/x/gi, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  let at = 0;
  const peek = () => source[at];

  const parseExpression = (): number => {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const operator = source[at++];
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const parseTerm = (): number => {
    let value = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const operator = source[at++];
      const right = parseFactor();
      if (operator === '/' && right === 0) throw new Error('divide by zero');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  const parseFactor = (): number => {
    if (peek() === '-') {
      at += 1;
      return -parseFactor();
    }
    if (peek() === '(') {
      at += 1;
      const value = parseExpression();
      if (peek() !== ')') throw new Error('unclosed bracket');
      at += 1;
      return value;
    }
    const start = at;
    while (at < source.length && /[0-9.]/.test(source[at])) at += 1;
    if (start === at) throw new Error('expected a number');
    return Number(source.slice(start, at));
  };

  const result = parseExpression();
  if (at !== source.length) throw new Error('trailing input');
  if (!Number.isFinite(result)) throw new Error('not finite');
  return result;
}

/* -------------------------------------------------------------------------
 * Code Compare: pick the exact replica of a short code.
 * ---------------------------------------------------------------------- */

export const CODE_LENGTH = 7;
export const CODE_OPTIONS = 4;

export interface CodeComparePuzzle {
  code: string;
  /** Four candidates, exactly one identical to `code`. */
  options: string[];
  answer: string;
}

/**
 * Characters that are easy to confuse in a sans-serif face, paired so a
 * distractor can swap one for its twin. This is what makes the game a test of
 * looking rather than reading: a distractor differing by O against 0 has to be
 * caught character by character.
 */
const CONFUSABLE: ReadonlyArray<readonly [string, string]> = [
  ['0', 'O'],
  ['1', 'I'],
  ['5', 'S'],
  ['8', 'B'],
  ['2', 'Z'],
  ['6', 'G'],
  ['U', 'V'],
  ['M', 'N'],
];

const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function twinOf(character: string): string | null {
  for (const [a, b] of CONFUSABLE) {
    if (character === a) return b;
    if (character === b) return a;
  }
  return null;
}

export function generateCodeCompare(rand: () => number = Math.random): CodeComparePuzzle {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = Array.from({ length: CODE_LENGTH }, () => pick([...CODE_ALPHABET], rand)).join('');
    const options = new Set<string>([code]);
    // Prefer distractors that differ by a single confusable swap, which is the
    // hardest kind to see, then fall back to any single character change.
    const positions = shuffled(
      Array.from({ length: CODE_LENGTH }, (_, index) => index),
      rand,
    );
    for (const position of positions) {
      if (options.size >= CODE_OPTIONS) break;
      const twin = twinOf(code[position]);
      if (!twin) continue;
      options.add(code.slice(0, position) + twin + code.slice(position + 1));
    }
    for (const position of positions) {
      if (options.size >= CODE_OPTIONS) break;
      let replacement = pick([...CODE_ALPHABET], rand);
      if (replacement === code[position]) continue;
      // Transposing a neighbouring pair is the other mistake people miss.
      if (position < CODE_LENGTH - 1 && rand() < 0.4) {
        const swapped =
          code.slice(0, position) + code[position + 1] + code[position] + code.slice(position + 2);
        if (swapped !== code) {
          options.add(swapped);
          continue;
        }
      }
      options.add(code.slice(0, position) + replacement + code.slice(position + 1));
      replacement = '';
    }
    if (options.size < CODE_OPTIONS) continue;
    return { code, options: shuffled([...options], rand), answer: code };
  }
  const fallback = 'A1B2C3D';
  return {
    code: fallback,
    options: ['A1B2C3D', 'AIB2C3D', 'A1B2C3O', 'A1BC23D'],
    answer: fallback,
  };
}

/* -------------------------------------------------------------------------
 * Pattern Guess: deduce a hidden figure from how many attributes match.
 * ---------------------------------------------------------------------- */

export const PATTERN_ATTRIBUTES = ['shape', 'colour', 'fill', 'count'] as const;
export type PatternAttribute = (typeof PATTERN_ATTRIBUTES)[number];

/** Options per attribute. Three keeps the search space at 81 combinations. */
export const PATTERN_VALUES: Record<PatternAttribute, readonly string[]> = {
  shape: ['circle', 'square', 'triangle'],
  colour: ['red', 'blue', 'green'],
  fill: ['solid', 'hollow', 'striped'],
  count: ['one', 'two', 'three'],
};

export type PatternFigure = Record<PatternAttribute, string>;

export function randomFigure(rand: () => number = Math.random): PatternFigure {
  return {
    shape: pick(PATTERN_VALUES.shape, rand),
    colour: pick(PATTERN_VALUES.colour, rand),
    fill: pick(PATTERN_VALUES.fill, rand),
    count: pick(PATTERN_VALUES.count, rand),
  };
}

/** How many attributes of the guess match the hidden figure exactly. */
export function matchCount(guess: PatternFigure, hidden: PatternFigure): number {
  return PATTERN_ATTRIBUTES.filter((attribute) => guess[attribute] === hidden[attribute]).length;
}

export function figuresEqual(a: PatternFigure, b: PatternFigure): boolean {
  return matchCount(a, b) === PATTERN_ATTRIBUTES.length;
}

/**
 * Every figure still consistent with the guesses made so far.
 *
 * The drill uses this to score: a player who has narrowed the field to one
 * has solved it whether or not they have typed that answer in yet, and it is
 * also what proves the feedback is enough to deduce from rather than merely
 * suggestive.
 */
export function consistentFigures(
  history: ReadonlyArray<{ guess: PatternFigure; matches: number }>,
): PatternFigure[] {
  const out: PatternFigure[] = [];
  for (const shape of PATTERN_VALUES.shape) {
    for (const colour of PATTERN_VALUES.colour) {
      for (const fill of PATTERN_VALUES.fill) {
        for (const count of PATTERN_VALUES.count) {
          const candidate: PatternFigure = { shape, colour, fill, count };
          if (history.every((turn) => matchCount(turn.guess, candidate) === turn.matches)) {
            out.push(candidate);
          }
        }
      }
    }
  }
  return out;
}

/**
 * Guesses allowed before the round is lost.
 *
 * Ten, and the number is measured rather than chosen. Feedback here is a match
 * count alone, with no "right value, wrong slot" signal, so each guess splits
 * the 81 figures into only five buckets. Simulating 3000 hidden figures needs
 * a worst case of 9 guesses to pin one down, and playing the full minimax
 * search instead of just guessing something still possible barely helps
 * (worst 9 either way, mean 4.29 against 4.46). A budget of six would
 * therefore have failed honest play on the unlucky draws, so the round is
 * scored on how few guesses it takes rather than gated on a tight limit.
 */
export const PATTERN_MAX_GUESSES = 10;

/** Points for solving in `guesses`, so efficiency is what scores. */
export function scorePatternGuess(guesses: number, solved: boolean): number {
  if (!solved) return 0;
  return Math.max(1, PATTERN_MAX_GUESSES + 1 - guesses);
}

/* -------------------------------------------------------------------------
 * N-back: respond when the current item repeats the one n places back.
 * ---------------------------------------------------------------------- */

export interface NBackTrial {
  /** The letter shown. */
  item: string;
  /** True when it matches the item n places back. */
  isTarget: boolean;
}

const NBACK_ITEMS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'];

/**
 * A run of n-back trials with a controlled share of targets.
 *
 * The target rate is fixed rather than left to chance because the score is
 * hits against false alarms: a run that happened to contain two targets and a
 * run that contained twelve would not be comparable, and the leaderboard
 * would mostly rank luck. Roughly a third is the usual rate in the literature.
 */
export function generateNBack(
  length: number,
  n: number,
  rand: () => number = Math.random,
  targetRate = 0.3,
): NBackTrial[] {
  const items: string[] = [];
  for (let i = 0; i < length; i += 1) {
    if (i >= n && rand() < targetRate) {
      items.push(items[i - n]);
      continue;
    }
    let candidate = pick(NBACK_ITEMS, rand);
    // Avoid an accidental target, so the rate above is the real rate.
    if (i >= n) {
      let guard = 0;
      while (candidate === items[i - n] && guard < 20) {
        candidate = pick(NBACK_ITEMS, rand);
        guard += 1;
      }
    }
    items.push(candidate);
  }
  return items.map((item, index) => ({
    item,
    isTarget: index >= n && item === items[index - n],
  }));
}

/**
 * Hits minus false alarms, floored at zero.
 *
 * Counting hits alone would rank someone who pressed on every trial top, so
 * the false alarms have to come off. This is the standard way these tasks are
 * scored and it is the same shape as the Probability drill's marking. Shared
 * by all three response tasks, because the argument is the same in each.
 */
export function scoreResponses(
  shouldRespond: readonly boolean[],
  responded: readonly boolean[],
): number {
  let hits = 0;
  let falseAlarms = 0;
  shouldRespond.forEach((wanted, index) => {
    if (!responded[index]) return;
    if (wanted) hits += 1;
    else falseAlarms += 1;
  });
  return Math.max(0, hits - falseAlarms);
}

export function scoreNBack(trials: readonly NBackTrial[], responded: readonly boolean[]): number {
  return scoreResponses(
    trials.map((trial) => trial.isTarget),
    responded,
  );
}

/* -------------------------------------------------------------------------
 * Connect: respond under a rule that flips partway through.
 * ---------------------------------------------------------------------- */

export type ConnectRule = 'vowel' | 'consonant';

export interface ConnectTrial {
  letter: string;
  /** The rule in force for this trial, shown on screen as it changes. */
  rule: ConnectRule;
  /** Whether the letter satisfies the rule, so a response is wanted. */
  go: boolean;
}

const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const CONSONANTS = ['B', 'D', 'F', 'G', 'K', 'L', 'M', 'P', 'R', 'T'];

/**
 * Trials for the control task: press when the letter matches the rule, and
 * the rule flips every so often without warning.
 *
 * The cost being measured is the switch, so the flips are spaced randomly
 * rather than on a fixed cycle. A predictable flip would let someone count
 * trials and pre-empt it, which measures counting rather than flexibility.
 */
export function generateConnect(
  length: number,
  rand: () => number = Math.random,
  meanRunLength = 8,
): ConnectTrial[] {
  const trials: ConnectTrial[] = [];
  let rule: ConnectRule = rand() < 0.5 ? 'vowel' : 'consonant';
  let sinceFlip = 0;
  for (let i = 0; i < length; i += 1) {
    // A geometric-ish run length: flip with probability 1/mean, but never
    // twice in a row, so a run is always long enough to settle into.
    if (sinceFlip >= 3 && rand() < 1 / meanRunLength) {
      rule = rule === 'vowel' ? 'consonant' : 'vowel';
      sinceFlip = 0;
    }
    sinceFlip += 1;
    const isVowel = rand() < 0.4;
    const letter = isVowel ? pick(VOWELS, rand) : pick(CONSONANTS, rand);
    trials.push({ letter, rule, go: rule === 'vowel' ? isVowel : !isVowel });
  }
  return trials;
}

/* -------------------------------------------------------------------------
 * Synchronise: respond to everything except the rare one.
 * ---------------------------------------------------------------------- */

export interface SustainedTrial {
  digit: number;
  /** True for every digit except the withhold digit. */
  go: boolean;
}

/** The digit you must NOT respond to. Everything else wants a response. */
export const WITHHOLD_DIGIT = 3;

/**
 * Trials for the sustained attention task.
 *
 * Nearly every trial wants a response, which is the point: responding becomes
 * automatic, and the task measures whether you can still withhold it on the
 * rare trial that says not to. A high withhold rate would turn it into an
 * ordinary go/no-go and measure something else entirely, so it is held near
 * one in nine as the literature uses.
 */
export function generateSustained(
  length: number,
  rand: () => number = Math.random,
  withholdRate = 1 / 9,
): SustainedTrial[] {
  return Array.from({ length }, () => {
    const withhold = rand() < withholdRate;
    if (withhold) return { digit: WITHHOLD_DIGIT, go: false };
    let digit = randInt(rand, 1, 9);
    while (digit === WITHHOLD_DIGIT) digit = randInt(rand, 1, 9);
    return { digit, go: true };
  });
}

/* -------------------------------------------------------------------------
 * Tuning for the games whose logic is a frame loop.
 * ---------------------------------------------------------------------- */

/**
 * Balloon: pump for value, bank before it bursts.
 *
 * The burst point is uniform over the pump count, which is what makes the
 * expected value of one more pump computable and the game a decision rather
 * than a nerve test. With a uniform burst in 1..max, pumping on is worth it
 * while the bank is small relative to what a pump adds, and the optimum sits
 * near half the maximum. Anyone who works that out beats anyone who does not,
 * which is the entire point of putting it in a trading battery.
 */
export const BALLOON_MAX_PUMPS = 24;
export const BALLOON_PENCE_PER_PUMP = 5;
export const BALLOON_ROUNDS = 10;

/** The pump count at which this balloon bursts: uniform over 1..max. */
export function balloonBurstAt(rand: () => number = Math.random): number {
  return randInt(rand, 1, BALLOON_MAX_PUMPS);
}

/**
 * The banked value that maximises expectation, for the end-of-round coaching.
 * Stopping after k pumps banks k pumps' worth if the balloon survived, which
 * happens with probability (max - k) / max, so expected value is
 * k * pence * (max - k) / max and the maximum sits at k = max / 2.
 */
export function balloonOptimalPumps(): number {
  return Math.round(BALLOON_MAX_PUMPS / 2);
}

/** Stock Indicator: click while the needle is inside the green window. */
export const INDICATOR_ROUNDS = 12;
/** The window shrinks as the round count climbs, so it stays a real test. */
export function indicatorWindowMs(round: number): number {
  return Math.max(320, 900 - round * 50);
}

/* -------------------------------------------------------------------------
 * What each game pays, what a strong run scores, and what it can never beat.
 * ---------------------------------------------------------------------- */

/**
 * Points per scoring event, kept here rather than inline in the components so
 * the ceilings below are derived from the same numbers the games award.
 */
export const NUMBER_BOX_POINTS_PER_SOLVE = 10;
export const CODE_COMPARE_POINTS_PER_ITEM = 3;
export const INDICATOR_POINTS_PER_HIT = 3;
export const ACTIVATE_POINTS_PER_ROUND = 3;

/** Run lengths for the games that end on a count rather than a clock. */
export const ACTIVATE_ROUNDS = 12;
export const NBACK_TRIALS = 60;
export const NBACK_N = 2;
export const CONNECT_TRIALS = 70;
export const SUSTAINED_TRIALS = 90;

/**
 * How fast the three clock-bounded trading games can plausibly be played.
 *
 * Those games pay a fixed amount per success and run on a clock, so nothing
 * in their rules bounds the score: the only limit is how many attempts a
 * person can get through. These rates are set at roughly twice measured
 * strong play, so the ceilings they produce sit far above any real run and
 * the clamp never touches an honest score.
 */
const NUMBER_BOX_FASTEST_SOLVES = 30; // one every 5s of the 150s clock
const CODE_COMPARE_FASTEST_ITEMS = 50; // one every 1.2s of the 60s clock
const PATTERN_GUESS_FASTEST_ROUNDS = 22; // one every 6.8s of the 150s clock

/**
 * The most each game can contribute to a battery total.
 *
 * This is not the same thing as the maxPoints a battery spec carries, and
 * conflating the two is what made a legitimate run unsubmittable. maxPoints
 * is the denominator of the breakdown bars: what a strong run scores, so the
 * bars read as a profile. Several of those figures are literally the mean of
 * good play (Balloon's is the expected value of the optimal policy, exactly
 * 60; Synchronise's is the mean go-trial count, exactly 80), which means an
 * ordinary good run beats them about half the time.
 *
 * A ceiling is the other thing entirely: a bound no run can pass. Six of the
 * nine are exact, falling straight out of the rules (rounds times points, or
 * the number of trials that want a response, since hits less false alarms can
 * never exceed the trials wanted). The three clock-bounded trading games have
 * no such bound, so theirs come from the rates above.
 *
 * Batteries clamp each game here, and the leaderboard's plausibility cap is
 * the sum, so the cap can no longer drift away from what the games award.
 */
export const TRADING_CEILINGS = {
  number_box: NUMBER_BOX_POINTS_PER_SOLVE * NUMBER_BOX_FASTEST_SOLVES,
  code_compare: CODE_COMPARE_POINTS_PER_ITEM * CODE_COMPARE_FASTEST_ITEMS,
  pattern_guess: scorePatternGuess(1, true) * PATTERN_GUESS_FASTEST_ROUNDS,
  // Every round banked one pump short of the largest balloon there is.
  balloon: BALLOON_ROUNDS * (BALLOON_MAX_PUMPS - 1),
  indicator: INDICATOR_ROUNDS * INDICATOR_POINTS_PER_HIT,
} as const;

export const NEURO_CEILINGS = {
  // The first n trials cannot be targets, so they cannot be scored.
  collect: NBACK_TRIALS - NBACK_N,
  activate: ACTIVATE_ROUNDS * ACTIVATE_POINTS_PER_ROUND,
  connect: CONNECT_TRIALS,
  synchronise: SUSTAINED_TRIALS,
} as const;

function ceilingTotal(ceilings: Readonly<Record<string, number>>): number {
  return Object.values(ceilings).reduce((total, value) => total + value, 0);
}

/** Plausibility caps for the two battery leaderboards. */
export const TRADING_BATTERY_CEILING = ceilingTotal(TRADING_CEILINGS);
export const NEURO_BATTERY_CEILING = ceilingTotal(NEURO_CEILINGS);
