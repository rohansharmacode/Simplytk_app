// Copied from the website (simplytk-mentor-hub src/lib/probability-hard-bank.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * Probability (Hard): the format of Optiver's Beat the Odds, as candidates
 * report it, with nothing from the easy or medium tiers.
 *
 * The real round is thirty multiple choice questions, each on its own ninety
 * second clock, no going back, +1 for a correct answer, 1 off for a wrong one
 * and nothing for a skip. The options are few, round and far apart, and the
 * instruction is to pick the value closest to the true answer, which is a
 * different skill from spotting an exact value in a list: 24.5 has to be
 * read as 25, and a rough figure reached in half a minute is worth more than
 * an exact one reached in two. toClosestOptions below rewrites a problem
 * into that style, on a grid chosen by probability-grid.ts.
 *
 * The families here are the ones candidates sitting the 2025 and 2026 rounds
 * describe and the ramped drill (probability-bank.ts) did not cover: pairing
 * heads with tails, a particle escaping a grid, two tokens meeting on a
 * polygon, the martingale bankroll, sums rolled until a stopping face, the
 * overshoot of a running total, two random numbers' difference, going broke
 * inside a fixed number of rolls and the expected value of a power of a dice
 * total. Every answer is computed from the parameters, every family is
 * re-derived a second way in the tests, and the distractors are the numbers
 * specific mistakes produce, as in the ramped drill.
 */

import {
  buildProbabilityOptions,
  combinations,
  formatValue,
  labelValue,
  pct,
  pick,
  PROBABILITY_EXPERT_TIER,
  PROBABILITY_HARD_TIER,
  randInt,
  round,
  type Builder,
  type ProbabilityFamily,
  type ProbabilityHardFamily,
  type ProbabilityProblem,
  type ProbabilityUnit,
} from "./probability-bank";
import { chooseGrid, gridLabel } from "./probability-grid";

/** Questions in a run, which is the length candidates most often report. */
export const PROBABILITY_HARD_QUESTIONS = 30;

/** Each question's own clock, in seconds. The question is skipped when it runs out. */
export const PROBABILITY_HARD_SECONDS_PER_QUESTION = 90;

/** The longest a run can take, which is the window the server checks answers against. */
export const PROBABILITY_HARD_DURATION =
  PROBABILITY_HARD_QUESTIONS * PROBABILITY_HARD_SECONDS_PER_QUESTION;

/* ------------------------------------------------------------------------ */
/* Closest-option formatting                                                 */
/* ------------------------------------------------------------------------ */

/**
 * A value written to two significant figures: 24.5 becomes 25, 9.52% becomes
 * 9.5%. Only the fallback below writes options this way now.
 */
export function closestLabel(value: number, unit: ProbabilityUnit): string {
  const rounded = value === 0 ? 0 : Number(value.toPrecision(2));
  return unit === "percent" ? `${rounded}%` : String(rounded);
}

/**
 * Rewrites a problem so that its options are round values far enough apart
 * for an estimate to choose between them, and the right one is the option
 * closest to the exact answer rather than the exact answer itself.
 *
 * The grid comes from chooseGrid, which is given the values the ramped
 * builder's distractors stand for so that the usual mistakes still lead to
 * an option. The exact value stays in `answer` and is written into the
 * working, so the review shows what the question actually came to.
 */
export function toClosestOptions(
  problem: ProbabilityProblem,
  rand: () => number = Math.random,
): ProbabilityProblem {
  const { unit } = problem;
  const exact = problem.answer;
  const mistakes = problem.options
    .filter((option) => option !== problem.answerLabel)
    .map(labelValue);
  const grid = chooseGrid(exact, mistakes, unit, rand);
  const { options, answerLabel } = grid
    ? {
        options: grid.options.map((value) => gridLabel(value, unit)),
        answerLabel: gridLabel(grid.right, unit),
      }
    : twoFigureOptions(exact, mistakes, unit, rand);

  const exactLabel = formatValue(exact, unit);
  const working =
    exactLabel === answerLabel
      ? problem.working
      : `Exactly ${exactLabel}, so the closest option is ${answerLabel}. ${problem.working}`;
  return { ...problem, options, answerLabel, working };
}

/**
 * The fallback for an answer no grid can hold (a probability of exactly 0 or
 * 1): the answer to two significant figures among the builder's own
 * distractors, each kept only if it sits strictly further from the exact
 * answer than the right label does, so there is still never a tie.
 */
function twoFigureOptions(
  exact: number,
  mistakes: readonly number[],
  unit: ProbabilityUnit,
  rand: () => number,
): { options: string[]; answerLabel: string } {
  const answerGap = Math.abs(exact - labelValue(closestLabel(exact, unit)));
  return buildProbabilityOptions(exact, mistakes, unit, rand, {
    label: closestLabel,
    accept: (labelled) => Math.abs(exact - labelled) > answerGap + 1e-9,
  });
}

/* ------------------------------------------------------------------------ */
/* Families                                                                  */
/* ------------------------------------------------------------------------ */

/** Expected coins left after pairing every head with a tail: E|H - T| for n fair coins. */
export function expectedUnpaired(coins: number): number {
  let total = 0;
  for (let heads = 0; heads <= coins; heads += 1) {
    total += (combinations(coins, heads) / 2 ** coins) * Math.abs(2 * heads - coins);
  }
  return total;
}

/**
 * Toss n coins, remove every head-tail pair, count what is left. The answer
 * is E|H - T|, about sqrt(2n/pi), and the trap is to expect zero because the
 * two counts are equal on average.
 */
const pairRemoval: Builder = (rand) => {
  const coins = pick([16, 20, 24, 36, 50, 64, 100], rand);
  const answer = expectedUnpaired(coins);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [coins / 2, Math.sqrt(coins), coins / 4, Math.sqrt(coins) / 2, 2],
    "value",
    rand,
  );
  return {
    family: "pair_removal",
    prompt: `${coins} fair coins are tossed. Every head is then paired with a tail and both coins in each pair are removed, until no pairs are left. What is the expected number of coins remaining?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `What remains is |heads - tails|. Its expectation is about sqrt(2 x ${coins} / pi) = ${round(Math.sqrt((2 * coins) / Math.PI), 2)}; the exact binomial sum gives ${round(answer, 2)}.`,
    params: { coins },
  };
};

/** k!/(k - r)!, the number of ordered picks of r from k. */
function permutations(k: number, r: number): number {
  let out = 1;
  for (let i = 0; i < r; i += 1) out *= k - i;
  return out;
}

/** How many whole numbers with exactly `digits` digits have no repeated digit. */
export function distinctDigitCount(digits: number): number {
  // Nine choices for the leading digit (not zero), then nine, eight, ... for the rest.
  return 9 * permutations(9, digits - 1);
}

/** A random number has all its digits different: positional counting. */
const distinctDigits: Builder = (rand) => {
  const digits = randInt(rand, 3, 5);
  const fixedLength = rand() < 0.5 ? 1 : 0;
  const top = 10 ** digits;
  let favourable = 0;
  let total: number;
  if (fixedLength) {
    favourable = distinctDigitCount(digits);
    total = 9 * 10 ** (digits - 1);
  } else {
    // 1 to 10^k inclusive: every shorter length counts too, and 10^k itself
    // repeats its zeros.
    for (let d = 1; d <= digits; d += 1) favourable += distinctDigitCount(d);
    total = top;
  }
  const answer = pct(favourable / total);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Letting the leading digit be zero.
      pct(permutations(10, digits) / top),
      // Treating each digit as independently "new" with chance 9/10.
      pct(0.9 ** (digits - 1)),
      pct(permutations(9, digits) / top),
      100 - answer,
    ],
    "percent",
    rand,
  );
  return {
    family: "distinct_digits",
    prompt: fixedLength
      ? `A ${digits}-digit whole number is picked uniformly at random (so anything from ${10 ** (digits - 1)} to ${top - 1}). What is the probability that all of its digits are different?`
      : `A whole number is picked uniformly at random from 1 to ${top.toLocaleString("en-GB")} inclusive. What is the probability that all of its digits are different?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: fixedLength
      ? `9 choices for the first digit (not zero), then 9, 8, ... for the rest: ${favourable} of the ${total} numbers.`
      : `Count each length separately: 9 one-digit, 81 two-digit, 648 three-digit and so on, ${favourable} in all out of ${total}.`,
    params: { digits, fixedLength },
  };
};

export interface StopRule {
  faces: number[];
  text: string;
}

export const STOP_RULES: StopRule[] = [
  { faces: [6], text: "a 6" },
  { faces: [1], text: "a 1" },
  { faces: [5, 6], text: "a 5 or a 6" },
  { faces: [1, 2], text: "a 1 or a 2" },
  { faces: [4, 5, 6], text: "a 4 or higher" },
  { faces: [2, 4, 6], text: "an even number" },
];

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Expected sum of die rolls up to and including (or excluding) the first roll
 * in a stopping set. Wald's identity: expected rolls times the mean face, and
 * for the version without the stopping roll, one fewer roll at the mean of
 * the faces that do not stop.
 */
export function expectedStopSum(stopFaces: number[], includeStop: boolean): number {
  const rolls = 6 / stopFaces.length;
  if (includeStop) return rolls * 3.5;
  const others = [1, 2, 3, 4, 5, 6].filter((face) => !stopFaces.includes(face));
  return (rolls - 1) * mean(others);
}

/** Roll until a stopping face, add up the rolls. */
const stopSum: Builder = (rand) => {
  const ruleIndex = randInt(rand, 0, STOP_RULES.length - 1);
  const rule = STOP_RULES[ruleIndex];
  const includeStop = rand() < 0.5 ? 1 : 0;
  const answer = expectedStopSum(rule.faces, includeStop === 1);
  const rolls = 6 / rule.faces.length;
  const others = [1, 2, 3, 4, 5, 6].filter((face) => !rule.faces.includes(face));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    includeStop
      ? [
          (rolls - 1) * 3.5,
          rolls * mean(others),
          (rolls - 1) * mean(others) + mean(rule.faces),
          3.5 * 6,
        ]
      : [
          (rolls - 1) * 3.5,
          rolls * 3.5,
          rolls * mean(others),
          (rolls - 1) * mean(others) + mean(rule.faces),
        ],
    "value",
    rand,
  );
  return {
    family: "stop_sum",
    prompt: `A fair die is rolled repeatedly until it shows ${rule.text}. What is the expected total of ${includeStop ? "all the rolls, including the last one" : "the rolls before the last one"}?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: includeStop
      ? `On average ${rolls} rolls, each worth 3.5, so ${rolls} x 3.5 by Wald's identity.`
      : `On average ${rolls} rolls, so ${rolls - 1} before the stop, each uniform over the faces that do not stop (mean ${round(mean(others), 2)}).`,
    params: { ruleIndex, includeStop },
  };
};

/**
 * Roll until two consecutive rolls match. The first roll cannot match, and
 * every later roll matches the one before with probability 1/k, so k + 1 rolls
 * on average, and the sum is that many times the mean face.
 */
const repeatStop: Builder = (rand) => {
  const faces = pick([6, 6, 8, 10, 12, 20], rand);
  const askSum = rand() < 0.6 ? 1 : 0;
  const rolls = faces + 1;
  const answer = askSum ? (rolls * (faces + 1)) / 2 : rolls;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    askSum
      ? [(faces * (faces + 1)) / 2, (faces + 1) / 2, ((faces + 2) * (faces + 1)) / 2, faces * faces]
      : [faces, faces - 1, faces / 2 + 1, 2 * faces, faces * faces],
    "value",
    rand,
  );
  return {
    family: "repeat_stop",
    prompt: `A fair ${faces}-sided die is rolled repeatedly until a roll shows the same number as the roll immediately before it. What is the expected ${askSum ? "total of all the rolls" : "number of rolls"}?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: askSum
      ? `${rolls} rolls on average (the first, then a 1 in ${faces} match each time), each worth ${(faces + 1) / 2}: ${rolls} x ${(faces + 1) / 2}.`
      : `The first roll, then each roll matches the one before with probability 1/${faces}: 1 + ${faces}.`,
    params: { faces, askSum },
  };
};

/** Probability that n fair coin tosses contain a run of at least `run` equal faces. */
export function runProbability(tosses: number, run: number): number {
  if (tosses < run) return 0;
  // State: current run length 1..run-1, after the first toss.
  let states = new Array<number>(run).fill(0);
  states[1] = 1;
  let done = 0;
  for (let toss = 2; toss <= tosses; toss += 1) {
    const next = new Array<number>(run).fill(0);
    for (let length = 1; length < run; length += 1) {
      const mass = states[length];
      if (mass === 0) continue;
      // Same face: the run grows. Different face: a new run of one.
      if (length + 1 >= run) done += mass / 2;
      else next[length + 1] += mass / 2;
      next[1] += mass / 2;
    }
    states = next;
  }
  return done;
}

/** A run of three or four of the same face somewhere in a handful of tosses. */
const threeInRow: Builder = (rand) => {
  const tosses = randInt(rand, 6, 12);
  const run = tosses >= 9 && rand() < 0.4 ? 4 : 3;
  const answer = pct(runProbability(tosses, run));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // The union bound, counting every window as if independent.
      pct((tosses - run + 1) / 2 ** (run - 1)),
      pct(1 / 2 ** (run - 1)),
      pct(1 - (1 - 1 / 2 ** run) ** (tosses - run + 1)),
      100 - answer,
    ],
    "percent",
    rand,
  );
  return {
    family: "three_in_row",
    prompt: `A fair coin is tossed ${tosses} times. What is the probability that at some point ${run} consecutive tosses show the same face?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Track the length of the current run toss by toss: each toss either extends it (1/2) or starts a new run of one. The chance of ever reaching ${run} is ${round(answer, 1)}%.`,
    params: { tosses, run },
  };
};

export interface CardType {
  count: number;
  none: string;
  some: string;
}

export const CARD_TYPES: CardType[] = [
  { count: 4, none: "none of them is an ace", some: "at least one of them is an ace" },
  {
    count: 12,
    none: "none of them is a face card (jack, queen or king)",
    some: "at least one of them is a face card (jack, queen or king)",
  },
  { count: 13, none: "none of them is a spade", some: "at least one of them is a spade" },
];

/** Probability that a hand of `size` from 52 avoids all `count` cards of a type. */
export function handAvoids(size: number, count: number): number {
  let p = 1;
  for (let i = 0; i < size; i += 1) p *= (52 - count - i) / (52 - i);
  return p;
}

/** A dealt hand with none (or at least one) of a type: the hypergeometric product. */
const handFree: Builder = (rand) => {
  const size = pick([5, 7, 10, 13], rand);
  const typeIndex = randInt(rand, 0, CARD_TYPES.length - 1);
  const type = CARD_TYPES[typeIndex];
  const some = rand() < 0.4 ? 1 : 0;
  const none = handAvoids(size, type.count);
  const answer = pct(some ? 1 - none : none);
  const withReplacement = (1 - type.count / 52) ** size;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      pct(some ? 1 - withReplacement : withReplacement),
      // Adding the per-card chances up, which goes negative for big hands and is dropped.
      pct(some ? (size * type.count) / 52 : 1 - (size * type.count) / 52),
      100 - answer,
      pct(type.count / 52),
    ],
    "percent",
    rand,
  );
  return {
    family: "hand_free",
    prompt: `${size} cards are dealt from a shuffled 52-card deck. What is the probability that ${some ? type.some : type.none}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Avoiding all ${type.count} is (${52 - type.count}/52)(${51 - type.count}/51)... over ${size} cards, which is ${round(pct(none), 1)}%${some ? ", so at least one is the complement" : ""}.`,
    params: { size, typeIndex, some },
  };
};

/** Two independent picks of m from n share nothing: C(n - m, m) / C(n, m). */
const sharedPick: Builder = (rand) => {
  const n = pick([8, 10, 12, 15, 20], rand);
  const m = randInt(rand, 2, Math.min(4, Math.floor(n / 2)));
  const some = rand() < 0.5 ? 1 : 0;
  const none = combinations(n - m, m) / combinations(n, m);
  const answer = pct(some ? 1 - none : none);
  const independent = (1 - m / n) ** m;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      pct(some ? 1 - independent : independent),
      pct(some ? (m * m) / n : 1 - (m * m) / n),
      100 - answer,
      pct(m / n),
    ],
    "percent",
    rand,
  );
  return {
    family: "shared_pick",
    prompt: `You and a friend each pick ${m} different numbers from 1 to ${n}, independently and at random. What is the probability that ${some ? "you have at least one number in common" : "you have no number in common"}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Fix your pick. Of the C(${n}, ${m}) = ${combinations(n, m)} picks your friend can make, C(${n - m}, ${m}) = ${combinations(n - m, m)} avoid yours entirely${some ? "; at least one in common is the complement" : ""}.`,
    params: { n, m, some },
  };
};

/**
 * Expected steps for a four-direction walk from a central square of an
 * n by n grid to first stand on an edge square. Solved by relaxation on the
 * interior squares; the tests solve the same system by elimination.
 */
const gridEscapeCache = new Map<number, number>();

export function gridEscapeTime(size: number): number {
  const cached = gridEscapeCache.get(size);
  if (cached != null) return cached;
  const time = solveGridEscape(size);
  gridEscapeCache.set(size, time);
  return time;
}

function solveGridEscape(size: number): number {
  const inner = size - 2;
  if (inner <= 0) return 0;
  const cells = new Array<number>(inner * inner).fill(0);
  const at = (r: number, c: number) =>
    r < 0 || c < 0 || r >= inner || c >= inner ? 0 : cells[r * inner + c];
  for (let sweep = 0; sweep < 100_000; sweep += 1) {
    let delta = 0;
    for (let r = 0; r < inner; r += 1) {
      for (let c = 0; c < inner; c += 1) {
        const value = 1 + (at(r - 1, c) + at(r + 1, c) + at(r, c - 1) + at(r, c + 1)) / 4;
        delta = Math.max(delta, Math.abs(value - cells[r * inner + c]));
        cells[r * inner + c] = value;
      }
    }
    if (delta < 1e-12) break;
  }
  const start = Math.floor((inner - 1) / 2);
  return cells[start * inner + start];
}

/** A particle wandering off a grid: not the one-dimensional k squared. */
const gridEscape: Builder = (rand) => {
  const size = pick([5, 6, 7, 8, 9, 10, 11], rand);
  const answer = gridEscapeTime(size);
  const half = Math.floor((size - 1) / 2);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [half * half, half, 2 * half * half, (size - 2) * (size - 2), size],
    "value",
    rand,
  );
  const even = size % 2 === 0;
  return {
    family: "grid_escape",
    prompt: `A particle starts on ${even ? "one of the four centre squares" : "the centre square"} of ${size === 8 || size === 11 ? "an" : "a"} ${size} by ${size} grid. Each second it moves to one of the four neighbouring squares, each with probability 1/4. What is the expected number of seconds until it first stands on a square on the edge of the grid?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `First-step analysis on the ${size - 2} by ${size - 2} interior: each square's time is 1 plus the average of its neighbours', with the edge at 0. It is below the one-dimensional ${half} x ${half} = ${half * half} because either coordinate can reach the edge.`,
    params: { size },
  };
};

const POLYGONS: Record<number, string> = {
  4: "square",
  6: "hexagon",
  8: "octagon",
  10: "decagon",
  12: "dodecagon",
};

/**
 * Two tokens on a regular polygon with 2m vertices, 2j edges apart, each
 * moving one edge a second. Their separation changes by 2 with probability
 * 1/4 either way and stays put with probability 1/2, which is a lazy walk on
 * a cycle of m points, so the hitting time is twice the plain j(m - j).
 */
export function polygonMeetTime(vertices: number, apart: number): number {
  const m = vertices / 2;
  const j = apart / 2;
  return 2 * j * (m - j);
}

/** Two tokens meeting on a polygon, where both moving doubles the time. */
const polygonMeet: Builder = (rand) => {
  const vertices = pick([4, 6, 8, 8, 10, 12], rand);
  const j = randInt(rand, 1, Math.floor(vertices / 4));
  const apart = 2 * j;
  const answer = polygonMeetTime(vertices, apart);
  const m = vertices / 2;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [j * (m - j), apart * (vertices - apart), vertices, m * m, apart],
    "value",
    rand,
  );
  const opposite = apart * 2 === vertices;
  return {
    family: "polygon_meet",
    prompt: `Two tokens sit on ${opposite ? "opposite vertices" : `vertices ${apart} edges apart`} of a regular ${POLYGONS[vertices]}. Every second, each token independently moves to an adjacent vertex, clockwise or anticlockwise with equal probability. What is the expected number of seconds until they are on the same vertex?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `Their separation moves by 2 with probability 1/4 each way and stays with probability 1/2: a lazy walk on ${m} points. Hitting 0 from ${j} takes 2 x ${j} x ${m - j}.`,
    params: { vertices, apart },
  };
};

/**
 * The martingale: stake 1, double after each loss, stop at the first win or
 * when the next stake cannot be covered. A bankroll of 2^k - 1 covers exactly
 * k bets, so you finish 1 up unless all k lose.
 */
export function martingaleWin(bets: number, p: number): number {
  return 1 - (1 - p) ** bets;
}

export function martingaleBets(bets: number, p: number): number {
  // Sum of q^(i - 1) for i = 1..k: the chance the i-th bet is reached.
  let total = 0;
  for (let i = 0; i < bets; i += 1) total += (1 - p) ** i;
  return total;
}

const martingale: Builder = (rand) => {
  const bets = randInt(rand, 3, 7);
  const bankroll = 2 ** bets - 1;
  const p = pick([0.5, 0.5, 0.45, 0.4], rand);
  const askBets = rand() < 0.35 ? 1 : 0;
  const coin =
    p === 0.5 ? "a fair coin" : `a coin that lands in your favour ${round(pct(p), 0)}% of the time`;
  if (askBets) {
    const answer = martingaleBets(bets, p);
    const { options, answerLabel } = buildProbabilityOptions(
      answer,
      [bets, bets / 2, 1 / p, 1, bets * (1 - p)],
      "value",
      rand,
    );
    return {
      family: "martingale",
      prompt: `You have £${bankroll} and bet on ${coin}. You stake £1; after every loss you double the stake, and you stop the moment you win a bet or cannot afford the next stake. What is the expected number of bets you place?`,
      answer,
      unit: "value",
      options,
      answerLabel,
      working: `£${bankroll} covers exactly ${bets} bets. The i-th bet happens with probability ${round(1 - p, 2)}^(i - 1), so add those up for i = 1 to ${bets}.`,
      params: { bets, p, askBets },
    };
  }
  const answer = pct(martingaleWin(bets, p));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      pct(p),
      pct(martingaleWin(bets - 1, p)),
      pct(martingaleWin(bets + 1, p)),
      50,
      pct(1 - (1 - p) ** bets * 2),
    ],
    "percent",
    rand,
  );
  return {
    family: "martingale",
    prompt: `You have £${bankroll} and bet on ${coin}. You stake £1; after every loss you double the stake, and you stop the moment you win a bet or cannot afford the next stake. What is the probability you finish £1 up?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `£${bankroll} = 1 + 2 + ... + ${2 ** (bets - 1)} covers exactly ${bets} bets, so you lose only if all ${bets} lose: 1 - ${round(1 - p, 2)}^${bets}.`,
    params: { bets, p, askBets },
  };
};

/**
 * Running total of die rolls, stopping at the first total of at least
 * `target`. Forward renewal: the chance the running total ever equals s.
 */
export function reachProbabilities(target: number): number[] {
  const reach = new Array<number>(target + 1).fill(0);
  reach[0] = 1;
  for (let s = 1; s <= target; s += 1) {
    for (let face = 1; face <= 6; face += 1) {
      if (s - face >= 0) reach[s] += reach[s - face] / 6;
    }
  }
  return reach;
}

/** Probability the roll that takes the total to `target` or beyond shows `face`. */
export function lastRollProbability(target: number, face: number): number {
  const reach = reachProbabilities(target);
  let p = 0;
  for (let s = Math.max(0, target - face); s < target; s += 1) p += reach[s] / 6;
  return p;
}

/** Probability the running total lands exactly on `target` rather than past it. */
export function exactTotalProbability(target: number): number {
  return reachProbabilities(target)[target];
}

/** The overshoot of a running total: the last roll is size-biased, not uniform. */
const overshoot: Builder = (rand) => {
  const target = pick([20, 30, 50, 100, 200], rand);
  const askExact = rand() < 0.4 ? 1 : 0;
  if (askExact) {
    const answer = pct(exactTotalProbability(target));
    const { options, answerLabel } = buildProbabilityOptions(
      answer,
      [pct(1 / 6), pct(1 / 7), pct(1 / 3), 50, pct(2 / 21)],
      "percent",
      rand,
    );
    return {
      family: "overshoot",
      prompt: `A fair die is rolled repeatedly and the results are added up. You stop as soon as the running total reaches ${target} or more. What is the probability that the final total is exactly ${target}?`,
      answer,
      unit: "percent",
      options,
      answerLabel,
      working: `The running total lands on any given large number with probability 1/3.5 = 2/7, about 28.6%, by renewal; the exact value for ${target} is ${round(answer, 2)}%.`,
      params: { target, askExact, face: 0 },
    };
  }
  const face = randInt(rand, 1, 6);
  const answer = pct(lastRollProbability(target, face));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [pct(1 / 6), pct(face / 21), pct(face / 36), pct((7 - face) / 21), pct(1 / 36)],
    "percent",
    rand,
  );
  return {
    family: "overshoot",
    prompt: `A fair die is rolled repeatedly and the results are added up. You stop as soon as the running total reaches ${target} or more. What is the probability that the final roll was a ${face}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `A ${face} finishes the run from any of the ${face} totals just below ${target}, and the total visits each of those with chance about 2/7, so roughly ${face}/21 = ${round(pct(face / 21), 1)}%; the exact figure is ${round(answer, 2)}%.`,
    params: { target, askExact, face },
  };
};

export interface DifferenceBand {
  low: number;
  high: number;
  text: string;
}

/** Probability that |a - b| lands in [low, high] for two independent uniform picks of `digits` digits. */
export function differenceProbability(digits: number, low: number, high: number): number {
  const range = 9 * 10 ** (digits - 1);
  let pairs = 0;
  for (let d = Math.max(0, low); d <= Math.min(high, range - 1); d += 1) {
    pairs += d === 0 ? range : 2 * (range - d);
  }
  return pairs / (range * range);
}

/** The ranges of difference a question can ask about, for numbers of this many digits. */
export function differenceBands(digits: number): DifferenceBand[] {
  return digits === 3
    ? [
        { low: 0, high: 9, text: "less than 10" },
        { low: 10, high: 99, text: "between 10 and 99 inclusive" },
        { low: 100, high: 899, text: "100 or more" },
      ]
    : [
        { low: 0, high: 9, text: "less than 10" },
        { low: 10, high: 89, text: "10 or more" },
      ];
}

/** The difference of two random numbers is small far more often than uniform would say. */
const digitDifference: Builder = (rand) => {
  const digits = pick([2, 3, 3], rand);
  const bands = differenceBands(digits);
  const bandIndex = randInt(rand, 0, bands.length - 1);
  const band = bands[bandIndex];
  const range = 9 * 10 ** (digits - 1);
  const answer = pct(differenceProbability(digits, band.low, band.high));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Treating the difference as uniform over its possible values.
      pct((Math.min(band.high, range - 1) - band.low + 1) / range),
      100 - answer,
      pct((Math.min(band.high, range - 1) - band.low + 1) / (2 * range)),
      50,
    ],
    "percent",
    rand,
  );
  return {
    family: "digit_difference",
    prompt: `Two ${digits === 3 ? "three" : "two"}-digit whole numbers are picked independently and uniformly at random. What is the probability that the difference between them is ${band.text}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Of the ${range} x ${range} ordered pairs, a difference of d > 0 occurs in 2(${range} - d) of them and d = 0 in ${range}, so small differences are the most common and the density falls off linearly.`,
    params: { digits, bandIndex },
  };
};

/** Probability of hitting zero within `rolls` fair steps of plus or minus one from `start`. */
export function ruinWithin(start: number, rolls: number): number {
  let wealth = new Map<number, number>([[start, 1]]);
  let broke = 0;
  for (let roll = 0; roll < rolls; roll += 1) {
    const next = new Map<number, number>();
    for (const [amount, mass] of wealth) {
      for (const delta of [1, -1]) {
        const to = amount + delta;
        if (to === 0) broke += mass / 2;
        else next.set(to, (next.get(to) ?? 0) + mass / 2);
      }
    }
    wealth = next;
  }
  return broke;
}

/** Going broke inside a fixed number of fair bets: the path matters, not just the end. */
const bankruptIn: Builder = (rand) => {
  const start = randInt(rand, 2, 5);
  const rolls = pick(
    [6, 8, 10, 12].filter((n) => n >= start),
    rand,
  );
  const answer = pct(ruinWithin(start, rolls));
  // Only the final position, ignoring that you must stop at zero.
  let endBelow = 0;
  for (let wins = 0; wins <= rolls; wins += 1) {
    if (2 * wins - rolls <= -start) endBelow += combinations(rolls, wins) / 2 ** rolls;
  }
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [pct(endBelow), pct(1 / 2 ** start), pct(start / rolls), 50, pct(2 / 2 ** start)],
    "percent",
    rand,
  );
  return {
    family: "bankrupt_in",
    prompt: `You start with £${start}. A fair die is rolled ${rolls} times; after each roll you gain £1 if it shows an even number and lose £1 if it shows an odd number. If you ever reach £0 you must stop. What is the probability that you go broke?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Walk the wealth roll by roll, removing the mass that hits £0. Looking only at where ${rolls} unrestricted steps end gives ${round(pct(endBelow), 1)}%, which misses paths that touch zero and recover.`,
    params: { start, rolls },
  };
};

/** E[base^(sum of dice)]: independence makes it a product of one-die expectations. */
export function expectedPowerOfTotal(dice: number, base: number): number {
  let single = 0;
  for (let face = 1; face <= 6; face += 1) single += base ** face;
  single /= 6;
  return single ** dice;
}

/** The expected value of a power of a total, where the power of the expectation is the trap. */
const powerSum: Builder = (rand) => {
  const variant = randInt(rand, 0, 3);
  const [dice, base] = [
    [2, 2],
    [3, 2],
    [4, 2],
    [2, 3],
  ][variant];
  const answer = expectedPowerOfTotal(dice, base);
  let single = 0;
  for (let face = 1; face <= 6; face += 1) single += base ** face;
  single /= 6;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [base ** (3.5 * dice), dice * single, single * base ** (dice - 1), base ** (6 * dice) / 6],
    "value",
    rand,
  );
  return {
    family: "power_sum",
    prompt: `${dice} fair dice are rolled and S is their total. What is the expected value of ${base} raised to the power S?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `The dice are independent, so E[${base}^S] is the product of E[${base}^X] over the dice. For one die that is (${base} + ${base ** 2} + ... + ${base ** 6})/6 = ${single}, and ${single}^${dice} = ${answer}. Taking ${base} to the power of the expected total gives ${round(base ** (3.5 * dice), 0)} instead.`,
    params: { dice, base },
  };
};

/* ------------------------------------------------------------------------ */
/* The pool                                                                  */
/* ------------------------------------------------------------------------ */

const BEAT_THE_ODDS: readonly Builder[] = [
  pairRemoval,
  distinctDigits,
  stopSum,
  repeatStop,
  threeInRow,
  handFree,
  sharedPick,
  gridEscape,
  polygonMeet,
  martingale,
  overshoot,
  digitDifference,
  bankruptIn,
  powerSum,
];

/** Every hard-only family by name, for the tests. */
export const PROBABILITY_HARD_BUILDERS: Record<ProbabilityHardFamily, Builder> = {
  pair_removal: pairRemoval,
  distinct_digits: distinctDigits,
  stop_sum: stopSum,
  repeat_stop: repeatStop,
  three_in_row: threeInRow,
  hand_free: handFree,
  shared_pick: sharedPick,
  grid_escape: gridEscape,
  polygon_meet: polygonMeet,
  martingale,
  overshoot,
  digit_difference: digitDifference,
  bankrupt_in: bankruptIn,
  power_sum: powerSum,
};

/**
 * Where a hard-mode question comes from. Half the run is the families above,
 * the rest the ramped drill's expert and hard tiers, and nothing easier: the
 * real round has no warm-up and a drill that offered one would be training
 * the wrong reflex.
 */
const HARD_POOL: readonly { tier: readonly Builder[]; weight: number }[] = [
  { tier: BEAT_THE_ODDS, weight: 5 },
  { tier: PROBABILITY_EXPERT_TIER, weight: 3 },
  { tier: PROBABILITY_HARD_TIER, weight: 2 },
];

function pickTier(rand: () => number): readonly Builder[] {
  const total = HARD_POOL.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rand() * total;
  for (const entry of HARD_POOL) {
    roll -= entry.weight;
    if (roll <= 0) return entry.tier;
  }
  return HARD_POOL[HARD_POOL.length - 1].tier;
}

/**
 * One hard-mode problem, in the closest-option style. `avoid` is the family
 * the question before it came from, so the same family is not served twice
 * running, and `seen` holds the prompts already served in this run, so the
 * same question is not asked twice: the real round repeats types, but a
 * drill that asks the identical question three times in thirty is wasting
 * the sitting.
 */
export function generateProbabilityHardProblem(
  rand: () => number = Math.random,
  avoid: ProbabilityFamily | null = null,
  seen: ReadonlySet<string> = new Set(),
): ProbabilityProblem {
  let problem = pick(pickTier(rand), rand)(rand);
  for (
    let attempt = 0;
    attempt < 12 && (problem.family === avoid || seen.has(problem.prompt));
    attempt += 1
  ) {
    problem = pick(pickTier(rand), rand)(rand);
  }
  return toClosestOptions(problem, rand);
}

/** A whole run, in the order it will be served. */
export function generateProbabilityHardSession(
  rand: () => number = Math.random,
  count: number = PROBABILITY_HARD_QUESTIONS,
): ProbabilityProblem[] {
  const problems: ProbabilityProblem[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < count; i += 1) {
    const problem = generateProbabilityHardProblem(rand, problems[i - 1]?.family ?? null, seen);
    problems.push(problem);
    seen.add(problem.prompt);
  }
  return problems;
}
