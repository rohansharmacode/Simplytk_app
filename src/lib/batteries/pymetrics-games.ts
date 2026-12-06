/**
 * Pymetrics-Style Games: the nine short tasks behind the pymetrics battery.
 *
 * pymetrics (now part of Harver) sells a battery of twelve browser games that
 * takes twenty to twenty five minutes. Blackstone sends it before its video
 * interview, prep guides still describe it at JP Morgan before the HireVue
 * (most recent London spring week accounts mention only the HireVue), and
 * BCG uses it in some offices outside London
 * (Standard Chartered did until it moved to SHL for the 2027 cycle). The
 * games are lifted from the cognitive psychology literature rather than
 * invented: the Tower of London, the Iowa gambling
 * task, the effort expenditure for rewards task, a go/no-go, the trust game.
 * The result is a trait profile kept for twelve months and shared with every
 * other employer that uses the platform, and there is no pass mark. That is
 * what makes practice worth doing and also what bounds it: nobody gets better
 * at a trait, but everybody gets better at not spending the first twenty
 * seconds of each game working out what the buttons do.
 *
 * This module is the deterministic half: the puzzle generators, the deck
 * schedules, the trial lists and the scoring. Each game's frame loop lives
 * with its component. Everything here takes an injectable `rand`, so a seed
 * hands the tests a reproducible battery, exactly as battery-games.ts does.
 *
 * Points are ours. The real battery reports traits, not a total, and the page
 * says so. A total exists here so the battery has a leaderboard, and the
 * readouts at the end of a run are where the trait-shaped information lives.
 *
 * Three of the twelve games are already on the site (Balloons on its own
 * page, Digits in Memory Digits, Arrows in the Arrow Game), so this battery
 * is the nine that remain: Towers, Cards, Keypresses, Easy or Hard, Lengths,
 * Magnitudes, Stop, Money Exchange and Faces. Faces runs on stock
 * photographs of posed expressions (see faces-bank.ts), which is why it
 * came last: the other eight needed no assets.
 *
 * Not session verified. Like `battery` and `neuro`, the score is a plain
 * total submitted under the plausibility cap PYMETRICS_BATTERY_CEILING below,
 * because half of these games are motor timing that only exists in the
 * browser that ran them.
 */

import { scoreResponses } from './battery-games';
import {
  FACE_EMOTIONS,
  FACE_NEIGHBOURS,
  FACE_PHOTOS,
  FACE_STORIES,
  type FaceEmotion,
  type FacePhoto,
} from './faces-bank';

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

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* -------------------------------------------------------------------------
 * Towers: the Tower of London.
 * ---------------------------------------------------------------------- */

/**
 * Peg capacities, tallest first. The classic Shallice apparatus holds three,
 * two and one ball; pymetrics' version is reported with more discs, so this
 * uses five discs on pegs of five, three and two. Any disc may sit on any
 * disc: unlike the Tower of Hanoi there is no size rule, and the capacity of
 * each peg is the whole constraint.
 */
export const TOWER_PEG_CAPACITIES: readonly number[] = [5, 3, 2];
export const TOWER_DISCS = 5;

/** Disc colours by disc id, for the page and for screen readers. */
export const TOWER_COLOURS: readonly string[] = ['red', 'blue', 'green', 'yellow', 'purple'];

/** Pegs, each listed bottom to top, holding disc ids. */
export type TowerState = number[][];

export interface TowerMove {
  from: number;
  to: number;
}

export interface TowersPuzzle {
  start: TowerState;
  target: TowerState;
  /** Fewest moves from start to target. */
  optimal: number;
  /** One shortest sequence, for the review. */
  solution: TowerMove[];
}

/** Seconds allowed per puzzle before it is marked unsolved and the run moves on. */
export const TOWERS_SECONDS = 120;
/**
 * The optimum every served puzzle falls inside. Under four is a glance, over
 * eight is not something anyone plans in full before the first move, which
 * is the thing the game is meant to measure.
 */
export const TOWERS_MIN_OPTIMAL = 4;
export const TOWERS_MAX_OPTIMAL = 8;

/** Solved in the optimum, within two extra moves, or at all. */
export const TOWERS_OPTIMAL_POINTS = 3;
export const TOWERS_NEAR_POINTS = 2;
export const TOWERS_SOLVED_POINTS = 1;
export const TOWERS_NEAR_SLACK = 2;

export function towerKey(state: TowerState): string {
  return state.map((peg) => peg.join('')).join('|');
}

export function towerStatesEqual(a: TowerState, b: TowerState): boolean {
  return towerKey(a) === towerKey(b);
}

/**
 * The state after moving the top disc of one peg onto another, or null when
 * that is not a legal move: same peg, empty source, or a full destination.
 */
export function applyTowerMove(state: TowerState, move: TowerMove): TowerState | null {
  const { from, to } = move;
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  if (from === to || from < 0 || to < 0 || from >= state.length || to >= state.length) return null;
  if (state[from].length === 0) return null;
  if (state[to].length >= TOWER_PEG_CAPACITIES[to]) return null;
  const next = state.map((peg) => [...peg]);
  const disc = next[from].pop() as number;
  next[to].push(disc);
  return next;
}

/** Every legal move from a state. At most six on three pegs. */
export function towerMoves(state: TowerState): TowerMove[] {
  const out: TowerMove[] = [];
  for (let from = 0; from < state.length; from += 1) {
    for (let to = 0; to < state.length; to += 1) {
      if (applyTowerMove(state, { from, to })) out.push({ from, to });
    }
  }
  return out;
}

/**
 * The fewest moves from one arrangement to another, with one sequence that
 * does it, by breadth first search over arrangements. Five distinct discs on
 * three capped pegs is a few thousand arrangements, so the whole space is
 * searched every time and "optimal" is exact rather than estimated, which is
 * what the three point tier is judged against.
 *
 * `maxDepth` stops the search once every arrangement that many moves away
 * has been seen, returning null. The generator passes the optimum it wants,
 * because a pair further apart than that is rejected anyway and the pairs
 * that cost the most to search are exactly the far ones.
 */
export function solveTowers(
  start: TowerState,
  target: TowerState,
  maxDepth = Infinity,
): { optimal: number; moves: TowerMove[] } | null {
  const targetKey = towerKey(target);
  const startKey = towerKey(start);
  if (startKey === targetKey) return { optimal: 0, moves: [] };
  const parents = new Map<string, { parent: string; move: TowerMove } | null>();
  parents.set(startKey, null);
  const queue: Array<{ state: TowerState; depth: number }> = [{ state: start, depth: 0 }];
  let head = 0;
  while (head < queue.length) {
    const { state, depth } = queue[head];
    head += 1;
    if (depth >= maxDepth) return null;
    const stateKey = towerKey(state);
    for (const move of towerMoves(state)) {
      const next = applyTowerMove(state, move) as TowerState;
      const nextKey = towerKey(next);
      if (parents.has(nextKey)) continue;
      parents.set(nextKey, { parent: stateKey, move });
      if (nextKey === targetKey) {
        const moves: TowerMove[] = [];
        let cursor = parents.get(nextKey);
        while (cursor) {
          moves.push(cursor.move);
          cursor = parents.get(cursor.parent);
        }
        moves.reverse();
        return { optimal: moves.length, moves };
      }
      queue.push({ state: next, depth: depth + 1 });
    }
  }
  return null;
}

/** A random legal arrangement of all five discs. */
export function randomTowerState(rand: () => number = Math.random): TowerState {
  const state: TowerState = TOWER_PEG_CAPACITIES.map(() => []);
  for (const disc of shuffled(
    Array.from({ length: TOWER_DISCS }, (_, index) => index),
    rand,
  )) {
    const open = state
      .map((peg, index) => index)
      .filter((index) => state[index].length < TOWER_PEG_CAPACITIES[index]);
    state[pick(open, rand)].push(disc);
  }
  return state;
}

/** Whether a value is an arrangement this module can play. */
export function isTowerState(value: unknown): value is TowerState {
  if (!Array.isArray(value) || value.length !== TOWER_PEG_CAPACITIES.length) return false;
  const seen = new Set<number>();
  for (let index = 0; index < value.length; index += 1) {
    const peg = value[index];
    if (!Array.isArray(peg) || peg.length > TOWER_PEG_CAPACITIES[index]) return false;
    for (const disc of peg) {
      if (!Number.isInteger(disc) || disc < 0 || disc >= TOWER_DISCS || seen.has(disc))
        return false;
      seen.add(disc);
    }
  }
  return seen.size === TOWER_DISCS;
}

/**
 * The optimum of each puzzle in the session, easiest first.
 *
 * A random pair of arrangements is usually nine to twelve moves apart, and
 * inside the served range the draw still leans towards eight. Left to chance
 * a run would open on its hardest puzzle, so each slot asks for an exact
 * optimum and the ramp is the same for everyone: two warm ups, two in the
 * middle, two that need the whole plan before the first move.
 */
export const TOWERS_PLAN: readonly number[] = [4, 5, 6, 6, 7, 8];
export const TOWERS_PUZZLES = TOWERS_PLAN.length;

/** How many random pairs to draw before falling back. */
const MAX_TOWER_ATTEMPTS = 2000;

/**
 * A puzzle whose optimum is exactly `wanted`, or anywhere inside the served
 * range when no optimum is asked for. Start and target are drawn at random
 * and the search decides whether the pair is worth serving. The rarest ask,
 * four moves, is about one pair in thirty, so the loop is short. The
 * fallback is a fixed pair solved at module load, so it too carries an exact
 * optimum.
 */
export function generateTowersPuzzle(
  rand: () => number = Math.random,
  wanted: number | null = null,
): TowersPuzzle {
  for (let attempt = 0; attempt < MAX_TOWER_ATTEMPTS; attempt += 1) {
    const start = randomTowerState(rand);
    const target = randomTowerState(rand);
    const solution = solveTowers(start, target, wanted ?? TOWERS_MAX_OPTIMAL);
    if (!solution) continue;
    if (solution.optimal < TOWERS_MIN_OPTIMAL || solution.optimal > TOWERS_MAX_OPTIMAL) continue;
    if (wanted !== null && solution.optimal !== wanted) continue;
    return { start, target, optimal: solution.optimal, solution: solution.moves };
  }
  return FALLBACK_TOWERS;
}

const FALLBACK_TOWERS: TowersPuzzle = (() => {
  const start: TowerState = [[0, 1, 2, 3, 4], [], []];
  const target: TowerState = [[4, 3], [2, 1, 0], []];
  const solution = solveTowers(start, target) as { optimal: number; moves: TowerMove[] };
  return { start, target, optimal: solution.optimal, solution: solution.moves };
})();

/** The session's puzzles, one per slot of the plan, easiest first. */
export function generateTowersSession(rand: () => number = Math.random): TowersPuzzle[] {
  return TOWERS_PLAN.map((wanted) => generateTowersPuzzle(rand, wanted));
}

/**
 * What one puzzle is worth: three for the optimum, two for within two extra
 * moves, one for any solve inside the clock, nothing otherwise. A three tier
 * scale rather than solved-or-not because the trait the game is reported to
 * read is planning, and a solve that wandered is what unplanned looks like.
 */
export function scoreTowers(moves: number, optimal: number, solved: boolean): number {
  if (!solved) return 0;
  if (moves <= optimal) return TOWERS_OPTIMAL_POINTS;
  if (moves <= optimal + TOWERS_NEAR_SLACK) return TOWERS_NEAR_POINTS;
  return TOWERS_SOLVED_POINTS;
}

/** "Move the red disc from peg 1 to peg 2." */
export function describeTowerMove(state: TowerState, move: TowerMove): string {
  const peg = state[move.from];
  const disc = peg[peg.length - 1];
  const colour = TOWER_COLOURS[disc] ?? 'a';
  return `Move the ${colour} disc from peg ${move.from + 1} to peg ${move.to + 1}.`;
}

/* -------------------------------------------------------------------------
 * Cards: the Iowa gambling task.
 * ---------------------------------------------------------------------- */

export const CARDS_DRAWS = 80;
export const CARDS_START_BALANCE = 2000;
/** Losses are scheduled per block of this many cards, so every block nets the same. */
export const CARDS_BLOCK = 10;

export type CardDeckKind = 'A' | 'B' | 'C' | 'D';

export interface CardDeckSpec {
  kind: CardDeckKind;
  /** Paid on every draw. */
  win: number;
  /**
   * Losses dealt somewhere inside every block of ten cards, in random order at
   * random positions. Their sum is what fixes the expected value.
   */
  blockLosses: readonly number[];
}

/**
 * The four decks of Bechara's original task, at its original amounts.
 *
 * A and B pay 100 a card and lose 1250 per ten cards, so each nets -250 per
 * block: an expected value of -25 a draw. A spreads its losses over five
 * cards; B lands the whole 1250 on one. C and D pay 50 and lose 250 per ten,
 * netting +250 per block: +25 a draw. C spreads, D lands it once. The high
 * paying decks are the bad ones, which is the entire task: whether a player
 * follows the win size or the running balance.
 */
export const CARD_DECK_SPECS: readonly CardDeckSpec[] = [
  { kind: 'A', win: 100, blockLosses: [150, 200, 250, 300, 350] }, // -25 a draw
  { kind: 'B', win: 100, blockLosses: [1250] }, // -25 a draw
  { kind: 'C', win: 50, blockLosses: [25, 50, 50, 50, 75] }, // +25 a draw
  { kind: 'D', win: 50, blockLosses: [250] }, // +25 a draw
];

export interface DeckCard {
  win: number;
  loss: number;
}

export interface CardDeck {
  kind: CardDeckKind;
  /** Position on the table, 1 to 4, in a random order so the good decks move. */
  label: number;
  /** One card per possible draw, so a player can draw every card from one deck. */
  cards: DeckCard[];
}

/** Net per draw over a whole block. */
export function deckExpectedValue(spec: CardDeckSpec): number {
  const losses = spec.blockLosses.reduce((total, loss) => total + loss, 0);
  return (spec.win * CARDS_BLOCK - losses) / CARDS_BLOCK;
}

/** Whether a deck nets positive over time. */
export function isGoodDeck(kind: CardDeckKind): boolean {
  const spec = CARD_DECK_SPECS.find((candidate) => candidate.kind === kind);
  return !!spec && deckExpectedValue(spec) > 0;
}

/**
 * Four decks of CARDS_DRAWS cards each, losses placed at random inside every
 * block of ten, in a random order on the table. The schedule is fixed before
 * the first draw, so the expected values in the comments above hold for every
 * run and a player's balance is a function of their choices plus where in the
 * block they happened to land.
 */
export function generateCardDecks(rand: () => number = Math.random): CardDeck[] {
  const decks = CARD_DECK_SPECS.map((spec) => {
    const cards: DeckCard[] = [];
    for (let block = 0; block < CARDS_DRAWS / CARDS_BLOCK; block += 1) {
      const losses = Array<number>(CARDS_BLOCK).fill(0);
      const slots = shuffled(
        Array.from({ length: CARDS_BLOCK }, (_, index) => index),
        rand,
      );
      spec.blockLosses.forEach((loss, index) => {
        losses[slots[index]] = loss;
      });
      for (const loss of losses) cards.push({ win: spec.win, loss });
    }
    return { kind: spec.kind, cards };
  });
  return shuffled(decks, rand).map((deck, index) => ({ ...deck, label: index + 1 }));
}

/** The gain the best strategy expects: every draw from a good deck. */
export const CARDS_BEST_EXPECTED_GAIN =
  CARDS_DRAWS * Math.max(...CARD_DECK_SPECS.map((spec) => deckExpectedValue(spec)));

/** Points for matching the best expected strategy, and the most Cards can pay. */
export const CARDS_MAX_POINTS = 40;

/**
 * Points from the final balance: the gain over the starting balance as a
 * share of the best expected gain, floored at zero and capped. A lucky run
 * that dodges the big losses can beat the expectation, and the cap is what
 * stops luck being worth more than the strategy.
 */
export function scoreCards(finalBalance: number): number {
  const share = (finalBalance - CARDS_START_BALANCE) / CARDS_BEST_EXPECTED_GAIN;
  return clamp(Math.round(share * CARDS_MAX_POINTS), 0, CARDS_MAX_POINTS);
}

/* -------------------------------------------------------------------------
 * Keypresses: press as many times as you can.
 * ---------------------------------------------------------------------- */

export const KEYPRESSES_ROUNDS = 2;
export const KEYPRESSES_SECONDS = 10;
export const KEYPRESSES_REST_SECONDS = 5;
/**
 * Presses a second nobody honestly beats. Measured tapping tops out around
 * ten a second for a fraction of a second, and around seven sustained, so
 * twelve for the full ten seconds is a plausibility cap rather than a target.
 */
export const KEYPRESSES_MAX_RATE = 12;
export const KEYPRESSES_MAX_PRESSES = KEYPRESSES_ROUNDS * KEYPRESSES_SECONDS * KEYPRESSES_MAX_RATE;
/** Presses per point, so the game sits on the same scale as the others. */
export const KEYPRESSES_PER_POINT = 4;

export function scoreKeypresses(presses: number): number {
  const counted = clamp(Math.floor(presses), 0, KEYPRESSES_MAX_PRESSES);
  return Math.floor(counted / KEYPRESSES_PER_POINT);
}

/* -------------------------------------------------------------------------
 * Easy or Hard: the effort expenditure for rewards task.
 * ---------------------------------------------------------------------- */

export const EASY_HARD_ROUNDS = 8;
/** The three payout probabilities Treadway's task uses, shown before each choice. */
export const EASY_HARD_PROBABILITIES: readonly number[] = [0.12, 0.5, 0.88];
export const EASY_TASK = { presses: 5, seconds: 3, reward: 1 } as const;
export const HARD_TASK = { presses: 30, seconds: 12 } as const;
export const HARD_REWARD_MIN = 1.24;
export const HARD_REWARD_MAX = 4.3;
export const EASY_HARD_MAX_EARNINGS = EASY_HARD_ROUNDS * HARD_REWARD_MAX;
/** Points per unit of reward. */
export const EASY_HARD_POINTS_PER_UNIT = 2;

export interface EasyHardRound {
  probability: number;
  hardReward: number;
  easyReward: number;
  /**
   * Whether a completed task pays this round, drawn from the probability
   * before the round starts. Drawing it up front is the same distribution as
   * drawing it after and lets the tests check the rate.
   */
  pays: boolean;
}

export function generateEasyHardRounds(rand: () => number = Math.random): EasyHardRound[] {
  return Array.from({ length: EASY_HARD_ROUNDS }, () => {
    const probability = pick(EASY_HARD_PROBABILITIES, rand);
    const hardReward =
      Math.round((HARD_REWARD_MIN + rand() * (HARD_REWARD_MAX - HARD_REWARD_MIN)) * 100) / 100;
    return { probability, hardReward, easyReward: EASY_TASK.reward, pays: rand() < probability };
  });
}

/** What a choice is worth in expectation, assuming the task is completed. */
export function easyHardExpectedValue(round: EasyHardRound, hard: boolean): number {
  return round.probability * (hard ? round.hardReward : round.easyReward);
}

export function scoreEasyHard(earned: number): number {
  const counted = clamp(earned, 0, EASY_HARD_MAX_EARNINGS);
  return Math.round(counted * EASY_HARD_POINTS_PER_UNIT);
}

/**
 * How often the hard task was chosen at each probability, or null where that
 * probability never came up. This is the readout the task exists for: a
 * player who picks hard at 88% and easy at 12% is reading the odds, and one
 * who picks the same thing everywhere is not.
 */
export function hardChoiceRates(
  choices: ReadonlyArray<{ probability: number; hard: boolean }>,
): Array<{ probability: number; rate: number | null }> {
  return EASY_HARD_PROBABILITIES.map((probability) => {
    const at = choices.filter((choice) => choice.probability === probability);
    if (at.length === 0) return { probability, rate: null };
    return { probability, rate: at.filter((choice) => choice.hard).length / at.length };
  });
}

/* -------------------------------------------------------------------------
 * Lengths: long or short, learnt from feedback.
 * ---------------------------------------------------------------------- */

export const LENGTHS_TRIALS = 40;
/**
 * Long and short bars as a fraction of a reference the player never sees,
 * with a little jitter so the two lengths cannot be pixel counted. Roughly
 * ten percent apart on average, which is close enough to need a look and
 * far enough that a look is enough.
 */
export const LENGTHS_SHORT_SCALE = 0.95;
export const LENGTHS_LONG_SCALE = 1.05;
export const LENGTHS_JITTER = 0.02;
/** Share of correct answers that pay, and what they pay, in pence. */
export const LENGTHS_REWARD_RATE = 0.4;
export const LENGTHS_REWARDS: readonly number[] = [5, 10];
export const LENGTHS_POINTS_PER_CORRECT = 1;

export type LengthKind = 'short' | 'long';

export interface LengthsTrial {
  kind: LengthKind;
  /** Bar width as a fraction of the reference width. */
  scale: number;
  /** Pence paid for a correct answer, zero on most trials. */
  reward: number;
}

/**
 * Half long, half short, shuffled, with rewards attached to a fixed share of
 * trials before anyone answers. Balanced rather than random so the score is
 * comparable between runs and the first few guesses teach the reference.
 */
export function generateLengthsTrials(rand: () => number = Math.random): LengthsTrial[] {
  const kinds: LengthKind[] = [];
  for (let i = 0; i < LENGTHS_TRIALS; i += 1) kinds.push(i < LENGTHS_TRIALS / 2 ? 'short' : 'long');
  const rewarded = new Set(
    shuffled(
      Array.from({ length: LENGTHS_TRIALS }, (_, index) => index),
      rand,
    ).slice(0, Math.round(LENGTHS_TRIALS * LENGTHS_REWARD_RATE)),
  );
  return shuffled(kinds, rand).map((kind, index) => {
    const base = kind === 'short' ? LENGTHS_SHORT_SCALE : LENGTHS_LONG_SCALE;
    const jitter = (rand() * 2 - 1) * LENGTHS_JITTER;
    return {
      kind,
      scale: Math.round((base + jitter) * 1000) / 1000,
      reward: rewarded.has(index) ? pick(LENGTHS_REWARDS, rand) : 0,
    };
  });
}

/* -------------------------------------------------------------------------
 * Magnitudes: which has more, in dots and in fractions.
 * ---------------------------------------------------------------------- */

export const MAGNITUDES_TRIALS = 30;
/** Trials per block before the subtest switches. */
export const MAGNITUDES_BLOCK = 5;
export const DOTS_MS = 1500;
export const FRACTIONS_MS = 5000;
/** Dots are laid on a jittered grid this many cells a side. */
export const DOTS_GRID = 6;
/** Yellow shares of the two panels differ by at least this much. */
export const DOTS_MIN_GAP = 0.1;

export type Side = 'left' | 'right';

export interface DotCell {
  /** Position in grid units, jittered inside the cell. */
  x: number;
  y: number;
  yellow: boolean;
}

export interface DotPanel {
  yellow: number;
  blue: number;
  cells: DotCell[];
}

export interface DotsTrial {
  kind: 'dots';
  left: DotPanel;
  right: DotPanel;
  /** The panel with the larger share of yellow. */
  answer: Side;
}

export interface Fraction {
  n: number;
  d: number;
}

export interface FractionsTrial {
  kind: 'fractions';
  left: Fraction;
  right: Fraction;
  /** The bigger fraction. */
  answer: Side;
}

export type MagnitudesTrial = DotsTrial | FractionsTrial;

export function yellowShare(panel: { yellow: number; blue: number }): number {
  return panel.yellow / (panel.yellow + panel.blue);
}

function layoutDots(yellow: number, blue: number, rand: () => number): DotPanel {
  const slots = shuffled(
    Array.from({ length: DOTS_GRID * DOTS_GRID }, (_, index) => index),
    rand,
  ).slice(0, yellow + blue);
  const cells = slots.map((slot, index) => ({
    x: (slot % DOTS_GRID) + 0.25 + rand() * 0.5,
    y: Math.floor(slot / DOTS_GRID) + 0.25 + rand() * 0.5,
    yellow: index < yellow,
  }));
  return { yellow, blue, cells };
}

/**
 * Two panels of mixed dots whose yellow shares differ by at least the gap.
 * Totals differ between the panels so counting one colour is not enough:
 * the question is the share, not the number.
 */
export function generateDotsTrial(rand: () => number = Math.random): DotsTrial {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const totalA = randInt(rand, 14, 24);
    const totalB = randInt(rand, 14, 24);
    const yellowA = randInt(rand, 3, totalA - 3);
    const yellowB = randInt(rand, 3, totalB - 3);
    const shareA = yellowA / totalA;
    const shareB = yellowB / totalB;
    if (Math.abs(shareA - shareB) < DOTS_MIN_GAP) continue;
    const left = layoutDots(yellowA, totalA - yellowA, rand);
    const right = layoutDots(yellowB, totalB - yellowB, rand);
    return { kind: 'dots', left, right, answer: shareA > shareB ? 'left' : 'right' };
  }
  return {
    kind: 'dots',
    left: layoutDots(12, 6, rand),
    right: layoutDots(6, 12, rand),
    answer: 'left',
  };
}

/** Fractions at least this far apart, so the answer is a comparison, not a coin. */
const FRACTIONS_MIN_GAP = 0.05;

export function generateFractionsTrial(rand: () => number = Math.random): FractionsTrial {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const left = { d: randInt(rand, 2, 12), n: 0 };
    left.n = randInt(rand, 1, left.d - 1);
    const right = { d: randInt(rand, 2, 12), n: 0 };
    right.n = randInt(rand, 1, right.d - 1);
    const gap = left.n / left.d - right.n / right.d;
    if (Math.abs(gap) < FRACTIONS_MIN_GAP) continue;
    // The same denominator twice is a numerator comparison, which is not
    // the subtest; the odd one is fine, a run of them is not, so they are
    // simply rejected.
    if (left.d === right.d) continue;
    return { kind: 'fractions', left, right, answer: gap > 0 ? 'left' : 'right' };
  }
  return { kind: 'fractions', left: { n: 3, d: 4 }, right: { n: 2, d: 5 }, answer: 'left' };
}

/** Thirty trials in alternating blocks of five, dots first. */
export function generateMagnitudesTrials(rand: () => number = Math.random): MagnitudesTrial[] {
  return Array.from({ length: MAGNITUDES_TRIALS }, (_, index) =>
    Math.floor(index / MAGNITUDES_BLOCK) % 2 === 0
      ? generateDotsTrial(rand)
      : generateFractionsTrial(rand),
  );
}

/** The answer a trial wants, computed a second way for the checker. */
export function magnitudesAnswer(trial: MagnitudesTrial): Side {
  if (trial.kind === 'dots') {
    return yellowShare(trial.left) > yellowShare(trial.right) ? 'left' : 'right';
  }
  return trial.left.n / trial.left.d > trial.right.n / trial.right.d ? 'left' : 'right';
}

/* -------------------------------------------------------------------------
 * Stop: respond on red, withhold on green.
 * ---------------------------------------------------------------------- */

export const STOP_TRIALS = 60;
/**
 * Red trials per run, fixed at thirty percent rather than drawn, for the
 * reason generateNBack gives: the score is hits less false alarms, and a run
 * with twelve targets and a run with twenty four are not comparable.
 */
export const STOP_RED_COUNT = 18;
export const STOP_SHOW_MS = 700;
export const STOP_GAP_MIN_MS = 500;
export const STOP_GAP_MAX_MS = 1300;

export interface StopTrial {
  red: boolean;
  /** Blank before this circle appears, jittered so the onset cannot be timed. */
  gapMs: number;
}

export function generateStopTrials(rand: () => number = Math.random): StopTrial[] {
  const reds = Array.from({ length: STOP_TRIALS }, (_, index) => index < STOP_RED_COUNT);
  return shuffled(reds, rand).map((red) => ({
    red,
    gapMs: randInt(rand, STOP_GAP_MIN_MS, STOP_GAP_MAX_MS),
  }));
}

/** Hits less false alarms, floored at zero, the same shape as the Neuro tasks. */
export function scoreStop(trials: readonly StopTrial[], responded: readonly boolean[]): number {
  return scoreResponses(
    trials.map((trial) => trial.red),
    responded,
  );
}

/* -------------------------------------------------------------------------
 * Money Exchange: the trust game, both seats.
 * ---------------------------------------------------------------------- */

export const MONEY_ENDOWMENT = 10;
export const MONEY_MULTIPLIER = 3;
/** Exchanges per round, each with a different partner. */
export const MONEY_EXCHANGES = 3;
/**
 * What a fair partner sends back, as a share of the tripled amount: about
 * half, so both sides come out ahead. One partner per round keeps most of
 * it, because how a player sends after being kept from is the readout.
 */
export const MONEY_FAIR_SHARES: readonly number[] = [0.45, 0.5, 0.55];
export const MONEY_KEEPS_MOST_SHARE = 0.1;
/** Fixed for finishing both rounds. Trust is not scored as right or wrong. */
export const MONEY_COMPLETION_POINTS = 10;

export interface MoneySendExchange {
  /** Share of the tripled amount this partner returns. */
  returnShare: number;
  keepsMost: boolean;
}

export interface MoneyReceiveExchange {
  /** What the partner sent from their own ten, before tripling. */
  sent: number;
}

export interface MoneyExchangeSession {
  /** Round 1: you send, the partner returns. */
  send: MoneySendExchange[];
  /** Round 2: the partner sends, you return. */
  receive: MoneyReceiveExchange[];
}

export function generateMoneyExchange(rand: () => number = Math.random): MoneyExchangeSession {
  const stingy = randInt(rand, 0, MONEY_EXCHANGES - 1);
  const send = Array.from({ length: MONEY_EXCHANGES }, (_, index) =>
    index === stingy
      ? { returnShare: MONEY_KEEPS_MOST_SHARE, keepsMost: true }
      : { returnShare: pick(MONEY_FAIR_SHARES, rand), keepsMost: false },
  );
  const receive = Array.from({ length: MONEY_EXCHANGES }, () => ({
    sent: randInt(rand, 3, 8),
  }));
  return { send, receive };
}

/** What the partner hands back from a tripled amount, in whole units. */
export function partnerReturn(sent: number, returnShare: number): number {
  return Math.round(sent * MONEY_MULTIPLIER * returnShare);
}

/* -------------------------------------------------------------------------
 * Faces: the facial affect task.
 * ---------------------------------------------------------------------- */

/**
 * Fourteen photographs is what prep sites build to; candidates have also
 * said forty and ninety, and pymetrics has published none of it. Six of the
 * fourteen come with a story, and two of those six pull against the face,
 * which is the split the patent describes: the story is there to see
 * whether a reader goes with the situation or the expression.
 */
export const FACES_TRIALS = 14;
export const FACES_STORY_TRIALS = 6;
export const FACES_PULL_TRIALS = 2;
/** Seven seconds for a photograph alone, thirty with a story, as reported. */
export const FACES_PHOTO_MS = 7000;
export const FACES_STORY_MS = 30000;
export const FACES_POINTS_PER_CORRECT = 1;

export interface FacesTrial {
  photo: FacePhoto;
  /** The situation shown with the photograph, or null for a photograph alone. */
  story: string | null;
  /** What the story implies; the face's own emotion unless the trial pulls. */
  storyEmotion: FaceEmotion | null;
  /** Answers that score: the face, plus the story where the two pull apart. */
  accepted: readonly FaceEmotion[];
  /** Milliseconds allowed. */
  ms: number;
}

/**
 * A run covers every emotion at least once, on a different photograph each
 * time, then fills the remaining slots with more photographs drawn without
 * replacement, so no face repeats inside a run. Story text is drawn without
 * replacement too.
 */
export function generateFacesTrials(
  rand: () => number = Math.random,
  photos: readonly FacePhoto[] = FACE_PHOTOS,
): FacesTrial[] {
  const byEmotion = new Map<FaceEmotion, FacePhoto[]>();
  for (const emotion of FACE_EMOTIONS) {
    byEmotion.set(
      emotion,
      shuffled(
        photos.filter((photo) => photo.emotion === emotion),
        rand,
      ),
    );
  }
  const chosen: FacePhoto[] = [];
  for (const emotion of shuffled(FACE_EMOTIONS, rand)) {
    const next = byEmotion.get(emotion)?.shift();
    if (next) chosen.push(next);
  }
  const rest = shuffled([...byEmotion.values()].flat(), rand);
  while (chosen.length < FACES_TRIALS && rest.length > 0) chosen.push(rest.shift() as FacePhoto);
  const order = shuffled(chosen, rand);

  const stories = new Map<FaceEmotion, string[]>();
  for (const emotion of FACE_EMOTIONS) stories.set(emotion, shuffled(FACE_STORIES[emotion], rand));
  const draw = (emotion: FaceEmotion): string =>
    stories.get(emotion)?.shift() ?? pick(FACE_STORIES[emotion], rand);

  const slots = shuffled(
    order.map((_, index) => index),
    rand,
  );
  const storySlots = new Set(slots.slice(0, FACES_STORY_TRIALS));
  const pullSlots = new Set(slots.slice(0, FACES_PULL_TRIALS));

  return order.map((photo, index) => {
    if (!storySlots.has(index)) {
      return {
        photo,
        story: null,
        storyEmotion: null,
        accepted: [photo.emotion],
        ms: FACES_PHOTO_MS,
      };
    }
    if (pullSlots.has(index)) {
      const partner = pick(FACE_NEIGHBOURS[photo.emotion], rand);
      return {
        photo,
        story: draw(partner),
        storyEmotion: partner,
        accepted: [photo.emotion, partner],
        ms: FACES_STORY_MS,
      };
    }
    return {
      photo,
      story: draw(photo.emotion),
      storyEmotion: photo.emotion,
      accepted: [photo.emotion],
      ms: FACES_STORY_MS,
    };
  });
}

export interface FacesAnswer {
  /** The word chosen, or null when the clock ran out. */
  chosen: FaceEmotion | null;
  ms: number;
}

export function scoreFaces(trials: readonly FacesTrial[], answers: readonly FacesAnswer[]): number {
  let points = 0;
  trials.forEach((trial, index) => {
    const chosen = answers[index]?.chosen;
    if (chosen && trial.accepted.includes(chosen)) points += FACES_POINTS_PER_CORRECT;
  });
  return points;
}

/**
 * The trait-shaped line: accuracy on photographs alone against accuracy
 * with a story, the pace on the seven second trials, and on the trials
 * where the story pulled against the face, which way the reader went.
 */
export function facesReadout(
  trials: readonly FacesTrial[],
  answers: readonly FacesAnswer[],
): string {
  const right = (trial: FacesTrial, index: number) => {
    const chosen = answers[index]?.chosen;
    return chosen != null && trial.accepted.includes(chosen);
  };
  const photoOnly = trials
    .map((trial, index) => ({ trial, index }))
    .filter((t) => t.trial.story === null);
  const withStory = trials
    .map((trial, index) => ({ trial, index }))
    .filter((t) => t.trial.story !== null);
  const pulls = withStory.filter((t) => t.trial.storyEmotion !== t.trial.photo.emotion);
  const photoRight = photoOnly.filter((t) => right(t.trial, t.index)).length;
  const storyRight = withStory.filter((t) => right(t.trial, t.index)).length;
  const answeredPhoto = photoOnly.filter((t) => answers[t.index]?.chosen != null);
  const meanSeconds =
    answeredPhoto.length === 0
      ? null
      : answeredPhoto.reduce((sum, t) => sum + answers[t.index].ms, 0) /
        answeredPhoto.length /
        1000;
  const followedStory = pulls.filter(
    (t) => answers[t.index]?.chosen === t.trial.storyEmotion,
  ).length;
  const followedFace = pulls.filter(
    (t) => answers[t.index]?.chosen === t.trial.photo.emotion,
  ).length;
  const total = scoreFaces(trials, answers);
  const parts = [
    `${total} of ${trials.length}.`,
    `Photograph alone: ${photoRight} of ${photoOnly.length}${
      meanSeconds == null ? '' : `, about ${meanSeconds.toFixed(1)}s each`
    }.`,
    `With a story: ${storyRight} of ${withStory.length}.`,
  ];
  if (pulls.length > 0) {
    parts.push(
      `Where the story pulled against the face, you went with the story ${followedStory} of ${pulls.length} times and the face ${followedFace}.`,
    );
  }
  return parts.join(' ');
}

/* -------------------------------------------------------------------------
 * The battery: order, pacing and ceilings.
 * ---------------------------------------------------------------------- */

export const PYMETRICS_GAME_KEYS = [
  'towers',
  'cards',
  'keypresses',
  'easy_hard',
  'lengths',
  'magnitudes',
  'stop',
  'money_exchange',
  'faces',
] as const;

export type PymetricsGameKey = (typeof PYMETRICS_GAME_KEYS)[number];

/**
 * Roughly how long a game takes at an ordinary pace, for the setup card.
 * Towers has a two minute clock per puzzle that nobody uses in full; the
 * rest are trial counts times a trial length. With the brief before each
 * game the battery lands near the twenty minutes the real one takes.
 */
export const PYMETRICS_TYPICAL_SECONDS: Record<PymetricsGameKey, number> = {
  towers: 300,
  cards: 180,
  keypresses: KEYPRESSES_ROUNDS * KEYPRESSES_SECONDS + KEYPRESSES_REST_SECONDS,
  easy_hard: 130,
  lengths: 100,
  magnitudes: 90,
  stop: 90,
  money_exchange: 120,
  faces: 120,
};

/** Seconds spent reading the brief before each game, at a glance. */
const BRIEF_SECONDS = 20;

export const PYMETRICS_TOTAL_MINUTES = Math.round(
  (Object.values(PYMETRICS_TYPICAL_SECONDS).reduce((total, value) => total + value, 0) +
    PYMETRICS_GAME_KEYS.length * BRIEF_SECONDS) /
    60,
);

/**
 * The most each game can contribute, clamped when it reports. Every one
 * falls out of the constants above: puzzles times the top tier, the Cards
 * cap, the plausible press count over the press-per-point rate, the top
 * hard reward on every round, one per trial, the number of red trials, and
 * the fixed completion points, and one per photograph. The leaderboard's
 * plausibility cap is the sum.
 */
export const PYMETRICS_CEILINGS: Record<PymetricsGameKey, number> = {
  towers: TOWERS_PUZZLES * TOWERS_OPTIMAL_POINTS,
  cards: CARDS_MAX_POINTS,
  keypresses: scoreKeypresses(KEYPRESSES_MAX_PRESSES),
  easy_hard: scoreEasyHard(EASY_HARD_MAX_EARNINGS),
  lengths: LENGTHS_TRIALS * LENGTHS_POINTS_PER_CORRECT,
  magnitudes: MAGNITUDES_TRIALS,
  stop: STOP_RED_COUNT,
  money_exchange: MONEY_COMPLETION_POINTS,
  faces: FACES_TRIALS * FACES_POINTS_PER_CORRECT,
};

export const PYMETRICS_BATTERY_CEILING = Object.values(PYMETRICS_CEILINGS).reduce(
  (total, value) => total + value,
  0,
);

/** Everything a run needs, generated before the first game so nothing is drawn mid-play. */
export interface PymetricsSession {
  towers: TowersPuzzle[];
  cards: CardDeck[];
  easyHard: EasyHardRound[];
  lengths: LengthsTrial[];
  magnitudes: MagnitudesTrial[];
  stop: StopTrial[];
  money: MoneyExchangeSession;
  faces: FacesTrial[];
}

export function generatePymetricsSession(rand: () => number = Math.random): PymetricsSession {
  return {
    towers: generateTowersSession(rand),
    cards: generateCardDecks(rand),
    easyHard: generateEasyHardRounds(rand),
    lengths: generateLengthsTrials(rand),
    magnitudes: generateMagnitudesTrials(rand),
    stop: generateStopTrials(rand),
    money: generateMoneyExchange(rand),
    faces: generateFacesTrials(rand),
  };
}
