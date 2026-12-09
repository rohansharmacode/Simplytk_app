/**
 * Switch: deduce the operator that turns one row of symbols into another.
 *
 * Two rows of four symbols. The top row is what went in, the bottom row is
 * what came out, and an operator is the four digit code that rearranged them.
 * Each digit names the ORIGINAL position of the symbol now sitting in that
 * slot, so if the bottom row opens with the symbol that was second on top, the
 * operator starts with a 2.
 *
 * The job is to name the operator, not to work out the output. That is the
 * detail most descriptions of this format get wrong, and it is the whole
 * difference between a puzzle you read forwards and one you read backwards.
 *
 * Difficulty ramps in two ways. First the distractors close in: at the bottom
 * of the ladder a wrong option is wrong in its first digit, near the top the
 * options differ by a single swap and you have to check all four. Then a
 * second stage appears: one operator in the chain is given and the middle row
 * is hidden, so you have to run the given stage in your head before you can
 * read off the missing one. The last levels give you the SECOND stage and hide
 * the first, which has to be solved backwards.
 *
 * That ramp is adaptive and it sets the difficulty, not the score. The real
 * test asks you to solve as many as you can inside the clock and marks you on
 * items answered correctly less a penalty for the wrong ones, so this drill
 * does the same: see tallySwitchScore.
 *
 * Every row uses four distinct symbols, which is what guarantees exactly one
 * operator can produce a given output. Repeated symbols would make several
 * operators defensible, and a drill with two right answers teaches nothing.
 *
 * Pure, and rand is injectable, so the same seed hands everyone the same
 * puzzles (see generateProblem in mental-maths.ts for the same trick).
 */

/** Symbols per row. Four is what the real format uses. */
export const ROW_SIZE = 4;

/**
 * An operator: a permutation written as four 1-based positions, where the
 * digit at slot i is the original position of the symbol now in slot i.
 */
export type Operator = number[];

/** Which stage of the chain the player has to supply. */
export type MissingStage = "only" | "first" | "second";

export interface SwitchPuzzle {
  /** 1-based difficulty level this puzzle was generated for. */
  level: number;
  /** Top row, all four symbols distinct. */
  input: string[];
  /** Bottom row, after the whole chain has run. */
  output: string[];
  /** The stage the player supplies. "only" is a single stage puzzle. */
  missing: MissingStage;
  /** The stage already filled in, shown on the page. Null when missing is "only". */
  given: Operator | null;
  /** The operator that completes the chain. Exactly one exists. */
  answer: Operator;
  /** What the player picks from, answer included, in display order. */
  options: Operator[];
}

/**
 * Shapes rather than letters, so nobody can shortcut the puzzle by reading the
 * row as a word. Names are for screen readers, which otherwise get nothing.
 */
export const SWITCH_SYMBOLS: readonly { glyph: string; name: string }[] = [
  { glyph: "●", name: "circle" },
  { glyph: "▲", name: "triangle" },
  { glyph: "■", name: "square" },
  { glyph: "◆", name: "diamond" },
  { glyph: "★", name: "star" },
  { glyph: "▼", name: "down triangle" },
  { glyph: "⬢", name: "hexagon" },
  { glyph: "✚", name: "cross" },
];

export function symbolName(glyph: string): string {
  return SWITCH_SYMBOLS.find((symbol) => symbol.glyph === glyph)?.name ?? glyph;
}

export interface SwitchLevel {
  /** Stages in the chain: 1 or 2. */
  stages: 1 | 2;
  /** Which stage the player supplies. */
  missing: MissingStage;
  /** How many operators are offered. */
  options: number;
  /**
   * Distractors that differ from the answer by one swap. These are the ones
   * that punish reading only the first digit.
   */
  nearMisses: number;
}

/**
 * The ladder. Nine rungs of difficulty, walked adaptively: right moves you up,
 * wrong moves you down. It decides how hard the next puzzle is, not what the
 * run is worth. The rungs still have to be honestly ordered, because a run
 * that climbs has to be paying for the climb with real work: every step either
 * adds an option, moves a distractor closer, or adds work to the deduction.
 */
export const SWITCH_LEVELS: readonly SwitchLevel[] = [
  { stages: 1, missing: "only", options: 3, nearMisses: 0 },
  { stages: 1, missing: "only", options: 4, nearMisses: 1 },
  { stages: 1, missing: "only", options: 5, nearMisses: 2 },
  { stages: 1, missing: "only", options: 6, nearMisses: 3 },
  { stages: 2, missing: "second", options: 4, nearMisses: 1 },
  { stages: 2, missing: "second", options: 5, nearMisses: 2 },
  { stages: 2, missing: "second", options: 6, nearMisses: 3 },
  { stages: 2, missing: "first", options: 5, nearMisses: 2 },
  { stages: 2, missing: "first", options: 6, nearMisses: 4 },
];

export const MAX_SWITCH_LEVEL = SWITCH_LEVELS.length;
export const SWITCH_START_LEVEL = 1;

/** How long a ranked run lasts. Sources say five or six minutes; six is the common figure. */
export const SWITCH_DURATION = 360;

/**
 * Puzzles issued per level, sized so nobody sees the same one twice.
 *
 * A flat count is the wrong shape here, because the ladder does not spread a
 * run evenly. The two ends absorb: a wrong answer at level one leaves you at
 * level one, and a right answer at the top leaves you at the top, so those two
 * can take answer after answer. The middle levels bounce, and the deep ones are
 * slow to solve, so they see far fewer. These counts come from simulating the
 * fastest plausible run at every plateau, then leaving headroom on top.
 *
 * A level that did run dry would wrap to its first puzzle, on the page and in
 * the verifier alike, so the two can never disagree about what was asked. The
 * cost of wrapping is a player recognising a puzzle, which is why the counts
 * are set well past what six minutes allows rather than at the measurement.
 */
export const SWITCH_BANK_SIZES: readonly number[] = [160, 72, 56, 40, 36, 28, 28, 28, 64];

/** The identity: nothing moves. Never used as an answer, since it is a free point. */
export const IDENTITY: Operator = [1, 2, 3, 4];

export function operatorToString(operator: Operator): string {
  return operator.join("");
}

/** True when the value is a genuine permutation of 1..ROW_SIZE. */
export function isOperator(value: unknown): value is Operator {
  if (!Array.isArray(value) || value.length !== ROW_SIZE) return false;
  const seen = new Set<number>();
  for (const digit of value) {
    if (typeof digit !== "number" || !Number.isInteger(digit)) return false;
    if (digit < 1 || digit > ROW_SIZE || seen.has(digit)) return false;
    seen.add(digit);
  }
  return true;
}

export function isIdentity(operator: Operator): boolean {
  return operator.every((digit, index) => digit === index + 1);
}

/** Runs an operator over a row: the symbol in slot i comes from slot operator[i]. */
export function applyOperator<T>(row: readonly T[], operator: Operator): T[] {
  return operator.map((digit) => row[digit - 1]);
}

/**
 * The single operator taking `input` to `output`, or null when the pair does
 * not determine one (a repeated symbol, a symbol that is not in the input, or
 * mismatched lengths). Generated puzzles never hit the null case; the check is
 * here so a malformed row can never be scored as a puzzle.
 */
export function operatorBetween<T>(input: readonly T[], output: readonly T[]): Operator | null {
  if (input.length !== output.length) return null;
  if (new Set(input).size !== input.length) return null;
  const operator: Operator = [];
  for (const symbol of output) {
    const position = input.indexOf(symbol);
    if (position < 0) return null;
    operator.push(position + 1);
  }
  return operator;
}

/**
 * The single operator that does what `first` then `second` do. The slot i of
 * the result reads through second into first, because second's digits index
 * the row first already produced.
 */
export function composeOperators(first: Operator, second: Operator): Operator {
  return second.map((digit) => first[digit - 1]);
}

/**
 * The operator that undoes this one. Used to solve a chain backwards, which is
 * what the top levels ask for.
 */
export function invertOperator(operator: Operator): Operator {
  const inverse: Operator = new Array(operator.length);
  operator.forEach((digit, index) => {
    inverse[digit - 1] = index + 1;
  });
  return inverse;
}

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

/** Fisher-Yates on a copy, so the caller's array is left alone. */
function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A uniformly random operator that actually moves something. */
export function randomOperator(rand: () => number): Operator {
  let operator = shuffled(IDENTITY, rand);
  while (isIdentity(operator)) operator = shuffled(IDENTITY, rand);
  return operator;
}

/** Every operator reachable from this one by swapping two slots: six of them. */
export function oneSwapAway(operator: Operator): Operator[] {
  const out: Operator[] = [];
  for (let i = 0; i < operator.length; i += 1) {
    for (let j = i + 1; j < operator.length; j += 1) {
      const copy = [...operator];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      out.push(copy);
    }
  }
  return out;
}

/** All 24 operators, in a stable order. */
export function allOperators(): Operator[] {
  const out: Operator[] = [];
  const walk = (used: number[], left: number[]) => {
    if (left.length === 0) {
      out.push([...used]);
      return;
    }
    for (const digit of left) {
      walk(
        [...used, digit],
        left.filter((d) => d !== digit),
      );
    }
  };
  walk([], [...IDENTITY]);
  return out;
}

/**
 * The options for one puzzle: the answer, then near misses that differ by a
 * single swap, then whatever else is needed. Every distractor is a different
 * operator from the answer, and because the answer is the only operator that
 * maps this input to this output, no distractor can also be right.
 */
function buildOptions(answer: Operator, level: SwitchLevel, rand: () => number): Operator[] {
  const chosen: Operator[] = [answer];
  const taken = new Set<string>([operatorToString(answer)]);

  const add = (candidate: Operator) => {
    const key = operatorToString(candidate);
    if (taken.has(key)) return;
    taken.add(key);
    chosen.push(candidate);
  };

  for (const near of shuffled(oneSwapAway(answer), rand)) {
    if (chosen.length >= Math.min(level.nearMisses + 1, level.options)) break;
    add(near);
  }
  for (const other of shuffled(allOperators(), rand)) {
    if (chosen.length >= level.options) break;
    add(other);
  }
  return shuffled(chosen, rand);
}

/**
 * One puzzle at the given level. The level is clamped, so a caller that walks
 * off the end of the ladder still gets a playable puzzle rather than a crash.
 */
export function generateSwitchPuzzle(
  level: number,
  rand: () => number = Math.random,
): SwitchPuzzle {
  const clamped = clampLevel(level);
  const spec = SWITCH_LEVELS[clamped - 1];
  const input = shuffled(
    SWITCH_SYMBOLS.map((symbol) => symbol.glyph),
    rand,
  ).slice(0, ROW_SIZE);
  const answer = randomOperator(rand);
  const given = spec.stages === 1 ? null : randomOperator(rand);

  let output: string[];
  if (given == null) {
    output = applyOperator(input, answer);
  } else if (spec.missing === "second") {
    // Given first, so the player runs it, then reads the missing stage off the
    // middle row they just built.
    output = applyOperator(input, composeOperators(given, answer));
  } else {
    // Given second, so the missing stage has to be solved backwards.
    output = applyOperator(input, composeOperators(answer, given));
  }

  return {
    level: clamped,
    input,
    output,
    missing: spec.missing,
    given,
    answer,
    options: buildOptions(answer, spec, rand),
  };
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return SWITCH_START_LEVEL;
  return Math.min(Math.max(Math.round(level), SWITCH_START_LEVEL), MAX_SWITCH_LEVEL);
}

/**
 * The ladder step. Correct climbs, wrong drops back, and both ends hold: level
 * one cannot fall off the bottom and the last level cannot run past the top.
 */
export function nextSwitchLevel(level: number, correct: boolean): number {
  const clamped = clampLevel(level);
  return correct
    ? Math.min(clamped + 1, MAX_SWITCH_LEVEL)
    : Math.max(clamped - 1, SWITCH_START_LEVEL);
}

/** Points for a correct answer. */
export const SWITCH_CORRECT_POINTS = 1;

/** Points a wrong answer costs. */
export const SWITCH_WRONG_PENALTY = 1;

/**
 * A plausibility cap on a submitted run, not a target.
 *
 * Six minutes cannot be turned into this many correct answers by anyone
 * reading the puzzles, so a score at the cap is a sign something else is
 * going on. It exists only to bound what the leaderboard will accept.
 */
export const SWITCH_MAX_SCORE = 120;

/**
 * The score step: a correct answer scores, a wrong one costs.
 *
 * The run is worth what you answer correctly inside the clock, which is how
 * the real test is marked, so there is no ceiling to hit and no reason to
 * stop. The penalty is what keeps that honest against the adaptive ladder.
 * Without it the cheapest run would be to answer every other puzzle wrong on
 * purpose, sit on the easiest level and collect a point every few seconds,
 * which pays better than climbing to puzzles that take twenty. Costing a
 * wrong answer exactly what a right one earns makes that trade break even at
 * best, so the only way up the board is to actually solve them.
 *
 * It also means a blind guess is a bad bet rather than a free roll, which is
 * the habit the real test rewards.
 *
 * The floor is zero: a run can be scoreless but never negative, since a
 * negative entry would be meaningless on a leaderboard and dispiriting on the
 * page.
 */
export function tallySwitchScore(running: number, correct: boolean): number {
  const base = Number.isFinite(running) ? Math.max(0, Math.round(running)) : 0;
  return Math.max(0, base + (correct ? SWITCH_CORRECT_POINTS : -SWITCH_WRONG_PENALTY));
}

/**
 * A whole run's worth of puzzles, one bank per level. Which puzzle a player
 * actually sees depends on the answers they give, so the session issues the
 * lot and both the page and the verifier walk the same ladder through them.
 */
export function generateSwitchSession(rand: () => number = Math.random): SwitchPuzzle[][] {
  return SWITCH_LEVELS.map((_, index) =>
    Array.from({ length: SWITCH_BANK_SIZES[index] }, () => generateSwitchPuzzle(index + 1, rand)),
  );
}

/** The puzzle at a level after `used` puzzles there have already been served. */
export function puzzleAt(bank: SwitchPuzzle[][], level: number, used: number): SwitchPuzzle | null {
  const puzzles = bank[clampLevel(level) - 1];
  if (!Array.isArray(puzzles) || puzzles.length === 0) return null;
  return puzzles[used % puzzles.length] ?? null;
}
