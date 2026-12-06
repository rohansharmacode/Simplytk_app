/**
 * Arctic Shores-Style Tasks: twelve short behaviour tasks in the format of
 * the Arctic Shores assessment.
 *
 * Arctic Shores is a UK provider of behaviour-based assessments. Its
 * assessment is a run of short interactive tasks scored on how a candidate
 * behaves rather than on points, and the result is matched to a profile the
 * employer set for the role. Maven Securities names it for some programmes
 * and Arctic Shores' case studies name the BBC, Capita, Kantar and FDM Group;
 * the banks and Big Four firms older guides list have no current source, and
 * KPMG and PwC now send SHL. The pool is
 * reported as fourteen tasks (Balloon, Arrows, Sequence, Expressions, Order,
 * Token Search, Power Generator, Security Door, Balance, Team Sales, Tickets,
 * Patterns, Analysis, Prediction); an employer picks eight to twelve and a
 * sitting runs twenty five to forty five minutes. The only official rehearsal
 * is one practice task inside the invitation.
 *
 * Nothing about the marking is published. Every number here, every clock,
 * every point, is our choice, and the page says so. A total exists so the
 * battery has a leaderboard; the readout at the end of a run, one line per
 * task in the trait language the provider uses, is where the useful
 * information lives.
 *
 * Twelve of the fourteen are built. Expressions is left out because it needs
 * photographs of real faces we will not fake, and Analysis because it is a
 * table-and-chart multiple choice test the Numerical Reasoning drill already
 * covers.
 *
 * Harder than the real thing, on purpose. The group asked for practice that
 * makes the real thing feel easy, so each task's parameters are tighter than
 * what is reported: shorter windows, more items, faster pacing, reminders that
 * vanish sooner, hidden rules with memory in them. Each section below names
 * the reported real parameters and ours.
 *
 * This module is the deterministic half: task generators and scorers, all
 * taking an injectable `rand`, so a seed hands the tests a reproducible run.
 * Each task's frame loop lives with its component in arctic-drill.tsx.
 *
 * Not session verified. Like `pymetrics_style`, `battery` and `neuro`, the
 * score is a plain total submitted under the plausibility cap
 * ARCTIC_BATTERY_CEILING, because most of these tasks are timing and
 * behaviour that only exists in the browser that ran them.
 */

import {
  generateInductiveItem,
  INDUCTIVE_RULES,
  RULE_TIERS,
  type InductiveItem,
  type InductiveRule,
} from './inductive-reasoning';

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

/** Round up to the next multiple of `step`, for ceilings that should read as round numbers. */
function roundUpTo(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

/* -------------------------------------------------------------------------
 * Balloon: the balloon analogue risk task with hidden burst points.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): 45 balloons, each pump adds money, bank any time, a burst
 * loses the balloon's money, and the burst point differs by colour without
 * being told. Ours: 30 balloons in three colours against one clock for the
 * whole task, so pumping slowly is not free either.
 */
export const BALLOON_COUNT = 30;
export const BALLOON_SECONDS = 120;
export const BALLOON_PENCE_PER_PUMP = 5;
/** Pence banked per point. */
export const BALLOON_PENCE_PER_POINT = 10;

export const BALLOON_COLOURS = ['red', 'blue', 'green'] as const;
export type BalloonColour = (typeof BALLOON_COLOURS)[number];

/**
 * The burst pump of a balloon is drawn uniformly from 1 to N, and N belongs to
 * the colour. Which colour has which N is assigned per run and never shown,
 * so the first few balloons of each colour are the only way to find out.
 */
export const BALLOON_BURST_RANGES: readonly number[] = [8, 16, 32];

export interface BalloonTrial {
  colour: BalloonColour;
  /** The colour's N, carried on the trial so a scorer need not look it up. */
  maxPumps: number;
  /** The pump that bursts it, 1 to maxPumps. */
  burstAt: number;
}

export interface BalloonSession {
  /** Which N each colour was given this run. Hidden from the player. */
  ranges: Record<BalloonColour, number>;
  balloons: BalloonTrial[];
}

/**
 * Ten balloons of each colour, shuffled, with the colour to range assignment
 * drawn first. Balanced rather than random so the expected-value ceiling
 * below holds for every run and not just on average.
 */
export function generateBalloons(rand: () => number = Math.random): BalloonSession {
  const ranges = {} as Record<BalloonColour, number>;
  shuffled(BALLOON_BURST_RANGES, rand).forEach((range, index) => {
    ranges[BALLOON_COLOURS[index]] = range;
  });
  const colours: BalloonColour[] = [];
  for (let i = 0; i < BALLOON_COUNT; i += 1) {
    colours.push(BALLOON_COLOURS[i % BALLOON_COLOURS.length]);
  }
  const balloons = shuffled(colours, rand).map((colour) => ({
    colour,
    maxPumps: ranges[colour],
    burstAt: randInt(rand, 1, ranges[colour]),
  }));
  return { ranges, balloons };
}

/**
 * What pumping exactly `pumps` times and then banking is worth in expectation
 * on a balloon whose burst pump is uniform on 1 to N: it survives when the
 * burst pump is later than the last pump, a chance of (N - pumps) / N.
 */
export function balloonExpectedPence(maxPumps: number, pumps: number): number {
  if (pumps < 0 || pumps >= maxPumps) return 0;
  return (pumps * BALLOON_PENCE_PER_PUMP * (maxPumps - pumps)) / maxPumps;
}

/** The pump count with the best expected value for a range, which is N over 2. */
export function balloonOptimalPumps(maxPumps: number): number {
  let best = 0;
  for (let pumps = 0; pumps < maxPumps; pumps += 1) {
    if (balloonExpectedPence(maxPumps, pumps) > balloonExpectedPence(maxPumps, best)) best = pumps;
  }
  return best;
}

/**
 * What the expected-value-optimal strategy banks on average over a run,
 * knowing every colour's range: ten balloons of each colour at the best pump
 * count for that colour.
 */
export const BALLOON_OPTIMAL_MEAN_PENCE = BALLOON_BURST_RANGES.reduce(
  (total, range) =>
    total +
    (BALLOON_COUNT / BALLOON_COLOURS.length) *
      balloonExpectedPence(range, balloonOptimalPumps(range)),
  0,
);

/**
 * The most Balloon can pay: the optimal strategy's mean, in points, rounded
 * up to a round number. A lucky run can bank more than the expectation and is
 * clamped here, so luck is never worth more than the strategy.
 */
export const BALLOON_CEILING = roundUpTo(BALLOON_OPTIMAL_MEAN_PENCE / BALLOON_PENCE_PER_POINT, 10);

export function scoreBalloon(pence: number): number {
  return clamp(Math.floor(pence / BALLOON_PENCE_PER_POINT), 0, BALLOON_CEILING);
}

/* -------------------------------------------------------------------------
 * Arrows: a flanker task with a reversal rule.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): two minutes, about 85 arrows, name the direction of the
 * centre arrow ignoring the flankers. Ours: 90 seconds, an arrow every 900ms
 * whether answered or not, and after arrow 15 a red arrow means answer the
 * opposite direction.
 */
export const ARROWS_SECONDS = 90;
export const ARROWS_INTERVAL_MS = 900;
export const ARROWS_COUNT = Math.floor((ARROWS_SECONDS * 1000) / ARROWS_INTERVAL_MS);
/** Arrows before the reversal rule is announced. Red arrows appear only after this. */
export const ARROWS_REVERSAL_AFTER = 15;
/** Share of the arrows after the notice that are red. */
export const ARROWS_RED_SHARE = 0.4;

export type Side = 'left' | 'right';

export function oppositeSide(side: Side): Side {
  return side === 'left' ? 'right' : 'left';
}

export interface ArrowTrial {
  /** Which way the centre arrow points. */
  centre: Side;
  /** Whether the flankers point the same way. */
  congruent: boolean;
  /** Red arrows want the opposite direction. Never before the notice. */
  red: boolean;
  /** The direction to answer. */
  answer: Side;
}

/**
 * Half congruent and half incongruent, shuffled, with a fixed share of the
 * arrows after the notice drawn red. Fixed shares rather than a coin per
 * arrow, so two runs face the same mix and their scores compare.
 */
export function generateArrows(rand: () => number = Math.random): ArrowTrial[] {
  const congruency = shuffled(
    Array.from({ length: ARROWS_COUNT }, (_, index) => index < ARROWS_COUNT / 2),
    rand,
  );
  const afterNotice = ARROWS_COUNT - ARROWS_REVERSAL_AFTER;
  const redCount = Math.round(afterNotice * ARROWS_RED_SHARE);
  const reds = shuffled(
    Array.from({ length: afterNotice }, (_, index) => index < redCount),
    rand,
  );
  return congruency.map((congruent, index) => {
    const centre: Side = rand() < 0.5 ? 'left' : 'right';
    const red = index >= ARROWS_REVERSAL_AFTER && reds[index - ARROWS_REVERSAL_AFTER];
    return { centre, congruent, red, answer: red ? oppositeSide(centre) : centre };
  });
}

/** Correct less wrong, floored at zero. A missed arrow is a wrong one. */
export function scoreCorrectMinusWrong(correct: number, wrong: number, ceiling: number): number {
  return clamp(Math.floor(correct) - Math.floor(wrong), 0, ceiling);
}

/* -------------------------------------------------------------------------
 * Sequence: a lit grid, replayed.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): a 4 by 3 grid lights up in sequence, you repeat it,
 * starting at length 4 and rising past 10. Ours: the same grid, starting at
 * 4, one longer per success, playback speeding up as it goes, three misses
 * and it ends.
 */
export const SEQUENCE_COLS = 4;
export const SEQUENCE_ROWS = 3;
export const SEQUENCE_CELLS = SEQUENCE_COLS * SEQUENCE_ROWS;
export const SEQUENCE_START = 4;
/** The longest sequence served, and the most Sequence can pay. */
export const SEQUENCE_MAX = 14;
export const SEQUENCE_MISSES = 3;
/** Milliseconds a light stays on at the start, and by length SEQUENCE_FAST_AT. */
export const SEQUENCE_SLOW_MS = 450;
export const SEQUENCE_FAST_MS = 250;
export const SEQUENCE_FAST_AT = 10;
/** Every attempt gets a fresh sequence, so there are at most this many. */
export const SEQUENCE_ATTEMPTS = SEQUENCE_MAX - SEQUENCE_START + 1 + SEQUENCE_MISSES;

/** How long each light shows at a given length: linear from slow to fast, then fast. */
export function sequencePlaybackMs(length: number): number {
  const span = SEQUENCE_FAST_AT - SEQUENCE_START;
  const progress = clamp((length - SEQUENCE_START) / span, 0, 1);
  return Math.round(SEQUENCE_SLOW_MS - (SEQUENCE_SLOW_MS - SEQUENCE_FAST_MS) * progress);
}

/**
 * One full-length sequence per attempt. A sequence never lights the same
 * cell twice running, because two flashes of one cell read as one.
 */
export function generateSequences(rand: () => number = Math.random): number[][] {
  return Array.from({ length: SEQUENCE_ATTEMPTS }, () => {
    const cells: number[] = [];
    for (let i = 0; i < SEQUENCE_MAX; i += 1) {
      let cell = randInt(rand, 0, SEQUENCE_CELLS - 1);
      while (i > 0 && cell === cells[i - 1]) cell = randInt(rand, 0, SEQUENCE_CELLS - 1);
      cells.push(cell);
    }
    return cells;
  });
}

export function scoreSequence(longest: number): number {
  return clamp(Math.floor(longest), 0, SEQUENCE_MAX);
}

/* -------------------------------------------------------------------------
 * Tickets: task switching with fading reminders.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): about 80 tickets at 1.5 seconds; a ticket at the top asks
 * about its number (is it even?), at the bottom about its shape (is it a
 * circle?); reminders fade as you go. Ours: 90 tickets at 1200ms, the
 * position switching on 65% of tickets, reminders gone after ticket 12.
 */
export const TICKETS_COUNT = 90;
export const TICKETS_MS = 1200;
export const TICKETS_SWITCH_RATE = 0.65;
/** Reminders of the two questions show on this many tickets, then vanish. */
export const TICKETS_REMINDER_UNTIL = 12;

export const TICKET_SHAPES = ['circle', 'square', 'triangle'] as const;
export type TicketShape = (typeof TICKET_SHAPES)[number];
export type TicketPosition = 'top' | 'bottom';

export interface TicketTrial {
  position: TicketPosition;
  shape: TicketShape;
  number: number;
  /** Top: is the number even. Bottom: is the shape a circle. */
  answer: boolean;
}

export function ticketAnswer(trial: Pick<TicketTrial, 'position' | 'shape' | 'number'>): boolean {
  return trial.position === 'top' ? trial.number % 2 === 0 : trial.shape === 'circle';
}

/**
 * Exactly the stated share of switches, placed at random, so every run
 * switches the same number of times. Shapes and numbers are drawn freely.
 */
export function generateTickets(rand: () => number = Math.random): TicketTrial[] {
  const switchCount = Math.round((TICKETS_COUNT - 1) * TICKETS_SWITCH_RATE);
  const switches = shuffled(
    Array.from({ length: TICKETS_COUNT - 1 }, (_, index) => index < switchCount),
    rand,
  );
  let position: TicketPosition = rand() < 0.5 ? 'top' : 'bottom';
  return Array.from({ length: TICKETS_COUNT }, (_, index) => {
    if (index > 0 && switches[index - 1]) position = position === 'top' ? 'bottom' : 'top';
    const shape = pick(TICKET_SHAPES, rand);
    const number = randInt(rand, 1, 9);
    return { position, shape, number, answer: ticketAnswer({ position, shape, number }) };
  });
}

/* -------------------------------------------------------------------------
 * Security Door: stop the dial on the target.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): a dial rotates and you stop it on the highlighted number,
 * 20 rounds. Ours: 24 rounds on a 12-position dial, the rotation speeding up
 * from one revolution per 2000ms to one per 800ms, and from round 13 the
 * target moves one position every revolution.
 */
export const DOOR_ROUNDS = 24;
export const DOOR_POSITIONS = 12;
export const DOOR_PERIOD_START_MS = 2000;
export const DOOR_PERIOD_END_MS = 800;
/** The first round (1-indexed) whose target moves. */
export const DOOR_MOVING_FROM = 13;
export const DOOR_EXACT_POINTS = 3;
export const DOOR_NEAR_POINTS = 1;
/** Revolutions a round waits for a stop before counting as a miss and moving on. */
export const DOOR_MAX_REVOLUTIONS = 6;

export interface DoorRound {
  /** Where the target starts, 0 to DOOR_POSITIONS - 1. */
  target: number;
  /** Milliseconds per revolution this round. */
  periodMs: number;
  /** Whether the target steps one position forward each revolution. */
  moving: boolean;
}

/** Milliseconds per revolution for a round, falling linearly across the task. */
export function doorPeriodMs(index: number): number {
  const progress = index / (DOOR_ROUNDS - 1);
  return Math.round(DOOR_PERIOD_START_MS - (DOOR_PERIOD_START_MS - DOOR_PERIOD_END_MS) * progress);
}

export function generateDoorRounds(rand: () => number = Math.random): DoorRound[] {
  return Array.from({ length: DOOR_ROUNDS }, (_, index) => ({
    target: randInt(rand, 0, DOOR_POSITIONS - 1),
    periodMs: doorPeriodMs(index),
    moving: index + 1 >= DOOR_MOVING_FROM,
  }));
}

/** Where the pointer is `elapsedMs` into a round: whole positions, wrapping. */
export function doorPointerAt(round: DoorRound, elapsedMs: number): number {
  const revolutions = Math.max(0, elapsedMs) / round.periodMs;
  return Math.floor((revolutions % 1) * DOOR_POSITIONS) % DOOR_POSITIONS;
}

/** Where the target is `elapsedMs` into a round: one step forward per revolution when moving. */
export function doorTargetAt(round: DoorRound, elapsedMs: number): number {
  if (!round.moving) return round.target;
  const revolutions = Math.floor(Math.max(0, elapsedMs) / round.periodMs);
  return (round.target + revolutions) % DOOR_POSITIONS;
}

/** Shortest distance round the dial between two positions. */
export function doorDistance(a: number, b: number): number {
  const raw = Math.abs(a - b) % DOOR_POSITIONS;
  return Math.min(raw, DOOR_POSITIONS - raw);
}

/** Three for exact, one for one position off, nothing otherwise. */
export function scoreDoorStop(pointer: number, target: number): number {
  const distance = doorDistance(pointer, target);
  if (distance === 0) return DOOR_EXACT_POINTS;
  if (distance === 1) return DOOR_NEAR_POINTS;
  return 0;
}

/* -------------------------------------------------------------------------
 * Token Search: spatial working memory.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): boxes on screen, one token hidden at a time, find it; the
 * next token is never in a box that already held one, and opening a box that
 * already held a token is an error. Ours: rounds of 4, 6, 8, 10, 12 and 12
 * boxes, positions shuffled every round, 45 seconds a round, and nothing on
 * screen marks a box that has already paid out.
 */
export const TOKEN_ROUND_SIZES: readonly number[] = [4, 6, 8, 10, 12, 12];
export const TOKEN_ROUNDS = TOKEN_ROUND_SIZES.length;
export const TOKEN_ROUND_SECONDS = 45;
export const TOKEN_POINTS_PER_ROUND = 10;
export const TOKEN_ERROR_PENALTY = 1;
/** Boxes are placed on a grid this many cells a side. */
export const TOKEN_GRID = 4;

export interface TokenRound {
  boxes: number;
  /** Grid cell of each box, so positions differ between rounds. */
  cells: number[];
  /** The box each token hides in, in order: a permutation of the boxes. */
  order: number[];
}

export function generateTokenRounds(rand: () => number = Math.random): TokenRound[] {
  const allCells = Array.from({ length: TOKEN_GRID * TOKEN_GRID }, (_, index) => index);
  return TOKEN_ROUND_SIZES.map((boxes) => ({
    boxes,
    cells: shuffled(allCells, rand).slice(0, boxes),
    order: shuffled(
      Array.from({ length: boxes }, (_, index) => index),
      rand,
    ),
  }));
}

/** Ten per completed round less one per error, floored at zero. */
export function scoreTokenSearch(roundsCompleted: number, errors: number): number {
  return clamp(
    roundsCompleted * TOKEN_POINTS_PER_ROUND - errors * TOKEN_ERROR_PENALTY,
    0,
    TOKEN_ROUNDS * TOKEN_POINTS_PER_ROUND,
  );
}

/* -------------------------------------------------------------------------
 * Power Generator: hidden button rules with memory.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): several generators, each with buttons that add or drain
 * power under a hidden pattern; deduce the pattern and hit the target. Ours:
 * four generators of three buttons, 40 seconds each, a target of 300 from
 * zero, and rules that depend on what you pressed before.
 */
export const GENERATOR_COUNT = 4;
export const GENERATOR_SECONDS = 40;
export const GENERATOR_TARGET = 300;
export const GENERATOR_BUTTONS = 3;
export const GENERATOR_POINTS = 15;
/** Every served generator can reach its target within this many presses. */
export const GENERATOR_MAX_PRESSES = 40;

export const GENERATOR_RULE_KINDS = [
  'flat',
  'drain',
  'repeatPenalty',
  'alternate',
  'doubleThird',
  'parity',
] as const;
export type GeneratorRuleKind = (typeof GENERATOR_RULE_KINDS)[number];

/** Rules that depend on the press history, as opposed to paying the same every time. */
export const GENERATOR_MEMORY_KINDS: readonly GeneratorRuleKind[] = [
  'repeatPenalty',
  'alternate',
  'doubleThird',
  'parity',
];

export interface GeneratorRule {
  kind: GeneratorRuleKind;
  /** The rule's main amount; what it means depends on the kind. */
  amount: number;
}

export interface Generator {
  rules: GeneratorRule[];
}

/**
 * What one press of a button adds, given how many times that button has been
 * pressed before and whether it was the last button pressed.
 *
 * flat: +amount every time. drain: -amount every time. repeatPenalty: +amount
 * unless this button was pressed last time too, then -30. alternate: +amount
 * then -5, alternating. doubleThird: +amount, doubled on every third press.
 * parity: -10 on odd presses, +amount on even ones.
 */
export function generatorPressDelta(
  rule: GeneratorRule,
  pressesBefore: number,
  pressedLastTime: boolean,
): number {
  const press = pressesBefore + 1;
  switch (rule.kind) {
    case 'flat':
      return rule.amount;
    case 'drain':
      return -rule.amount;
    case 'repeatPenalty':
      return pressedLastTime ? -30 : rule.amount;
    case 'alternate':
      return press % 2 === 1 ? rule.amount : -5;
    case 'doubleThird':
      return press % 3 === 0 ? rule.amount * 2 : rule.amount;
    case 'parity':
      return press % 2 === 1 ? -10 : rule.amount;
  }
}

/** The plain-words rule, shown only in the review after the run. */
export function describeGeneratorRule(rule: GeneratorRule): string {
  switch (rule.kind) {
    case 'flat':
      return `adds ${rule.amount} every press`;
    case 'drain':
      return `drains ${rule.amount} every press`;
    case 'repeatPenalty':
      return `adds ${rule.amount}, but drains 30 when pressed twice in a row`;
    case 'alternate':
      return `alternates between adding ${rule.amount} and draining 5`;
    case 'doubleThird':
      return `adds ${rule.amount}, doubled on every third press`;
    case 'parity':
      return `drains 10 on odd presses and adds ${rule.amount} on even ones`;
  }
}

const GENERATOR_AMOUNTS: Record<GeneratorRuleKind, readonly number[]> = {
  flat: [10, 15, 20],
  drain: [10, 15, 20],
  repeatPenalty: [20, 25, 30],
  alternate: [15, 20, 25],
  doubleThird: [10, 15],
  parity: [25, 30, 35],
};

/**
 * The most power any sequence of up to `presses` presses can reach.
 *
 * Every rule in the family depends on at most the last button and each
 * button's press count modulo six (parity and thirds), so the state space is
 * small enough to search exactly rather than estimate. Power is floored at
 * zero after every press, the way the generator shows it.
 */
export function generatorMaxWatts(generator: Generator, presses: number): number {
  const buttons = generator.rules.length;
  const MOD = 6;
  const key = (last: number, counts: number[]) => `${last}|${counts.join(',')}`;
  let frontier = new Map<string, { last: number; counts: number[]; watts: number }>();
  const startCounts = Array<number>(buttons).fill(0);
  frontier.set(key(-1, startCounts), { last: -1, counts: startCounts, watts: 0 });
  let best = 0;
  for (let step = 0; step < presses; step += 1) {
    const next = new Map<string, { last: number; counts: number[]; watts: number }>();
    for (const state of frontier.values()) {
      for (let button = 0; button < buttons; button += 1) {
        const delta = generatorPressDelta(
          generator.rules[button],
          state.counts[button],
          state.last === button,
        );
        const watts = Math.max(0, state.watts + delta);
        const counts = [...state.counts];
        counts[button] = (counts[button] + 1) % MOD;
        const stateKey = key(button, counts);
        const seen = next.get(stateKey);
        if (!seen || seen.watts < watts) next.set(stateKey, { last: button, counts, watts });
        if (watts > best) best = watts;
      }
    }
    frontier = next;
    if (best >= GENERATOR_TARGET) return best;
  }
  return best;
}

/** How many random generators to draw before falling back. */
const MAX_GENERATOR_ATTEMPTS = 200;

const FALLBACK_GENERATOR: Generator = {
  rules: [
    { kind: 'repeatPenalty', amount: 25 },
    { kind: 'parity', amount: 30 },
    { kind: 'drain', amount: 15 },
  ],
};

/**
 * One generator: three distinct rule kinds, at least two of them with memory,
 * and the target reachable within the press budget. The fallback is a fixed
 * generator that meets the same test, so a run never serves an impossible one.
 */
export function generateGenerator(rand: () => number = Math.random): Generator {
  for (let attempt = 0; attempt < MAX_GENERATOR_ATTEMPTS; attempt += 1) {
    const kinds = shuffled(GENERATOR_RULE_KINDS, rand).slice(0, GENERATOR_BUTTONS);
    if (kinds.filter((kind) => GENERATOR_MEMORY_KINDS.includes(kind)).length < 2) continue;
    const generator = {
      rules: kinds.map((kind) => ({ kind, amount: pick(GENERATOR_AMOUNTS[kind], rand) })),
    };
    if (generatorMaxWatts(generator, GENERATOR_MAX_PRESSES) < GENERATOR_TARGET) continue;
    return generator;
  }
  return FALLBACK_GENERATOR;
}

export function generateGenerators(rand: () => number = Math.random): Generator[] {
  return Array.from({ length: GENERATOR_COUNT }, () => generateGenerator(rand));
}

/** Fifteen for hitting the target, a share of it otherwise. */
export function scoreGenerator(watts: number): number {
  return Math.round(clamp(watts / GENERATOR_TARGET, 0, 1) * GENERATOR_POINTS);
}

/* -------------------------------------------------------------------------
 * Order: build the next figure in a series.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): a sequence of figures whose attributes each follow a
 * rule; build the next one by picking each attribute from a menu; 17 rounds,
 * 60 seconds each. Ours: 12 rounds, 45 seconds each, four attributes, four
 * figures shown, and every item proven to have one determined next figure.
 */
export const ORDER_ROUNDS = 12;
export const ORDER_SECONDS = 45;
export const ORDER_SHOWN = 4;
export const ORDER_POINTS = 5;

export const ORDER_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon'] as const;
export const ORDER_COLOURS = ['blue', 'amber', 'emerald', 'rose', 'purple'] as const;
export const ORDER_SIZES = ['small', 'medium', 'large'] as const;
/** Quarter turns clockwise. */
export const ORDER_ROTATIONS = [0, 90, 180, 270] as const;

export type OrderShape = (typeof ORDER_SHAPES)[number];
export type OrderColour = (typeof ORDER_COLOURS)[number];
export type OrderSize = (typeof ORDER_SIZES)[number];
export type OrderRotation = (typeof ORDER_ROTATIONS)[number];

export interface OrderFigure {
  shape: OrderShape;
  colour: OrderColour;
  size: OrderSize;
  rotation: OrderRotation;
}

export const ORDER_ATTRIBUTES = ['shape', 'colour', 'size', 'rotation'] as const;
export type OrderAttribute = (typeof ORDER_ATTRIBUTES)[number];

/** The menu order of each attribute, which is also the order a cycle walks. */
export const ORDER_OPTIONS: Record<OrderAttribute, readonly (string | number)[]> = {
  shape: ORDER_SHAPES,
  colour: ORDER_COLOURS,
  size: ORDER_SIZES,
  rotation: ORDER_ROTATIONS,
};

export const ORDER_RULE_KINDS = ['hold', 'cycle', 'alternate', 'step'] as const;
export type OrderRuleKind = (typeof ORDER_RULE_KINDS)[number];

/**
 * A rule for one attribute, as an index walk over its menu: hold stays put,
 * cycle advances one, step advances by two or more, alternate swaps between
 * two values. Every rule is "start at `start`, then add `stride` mod n" except
 * alternate, which is "start, other, start, other".
 */
export interface OrderRule {
  kind: OrderRuleKind;
  start: number;
  /** For cycle and step: the index stride. For alternate: the other index. */
  stride: number;
}

export function orderValueIndex(rule: OrderRule, position: number, optionCount: number): number {
  if (rule.kind === 'alternate') return position % 2 === 0 ? rule.start : rule.stride;
  if (rule.kind === 'hold') return rule.start;
  return (rule.start + rule.stride * position) % optionCount;
}

/**
 * Every value a solver could defend as the fifth for one attribute, given the
 * four shown, over the whole rule family: every stride from zero (hold) to
 * n - 1 (cycle and step), and every alternation. An item is only served when
 * this returns exactly one value for every attribute.
 */
export function orderPredictedIndices(shown: readonly number[], optionCount: number): number[] {
  const found = new Set<number>();
  for (let stride = 0; stride < optionCount; stride += 1) {
    const fits = shown.every(
      (value, position) => value === (shown[0] + stride * position) % optionCount,
    );
    if (fits) found.add((shown[0] + stride * shown.length) % optionCount);
  }
  if (shown.length >= 2 && shown[0] !== shown[1]) {
    const fits = shown.every(
      (value, position) => value === (position % 2 === 0 ? shown[0] : shown[1]),
    );
    if (fits) found.add(shown.length % 2 === 0 ? shown[0] : shown[1]);
  }
  return [...found];
}

function figureIndex(figure: OrderFigure, attribute: OrderAttribute): number {
  return ORDER_OPTIONS[attribute].indexOf(figure[attribute]);
}

function figureFromIndices(indices: Record<OrderAttribute, number>): OrderFigure {
  return {
    shape: ORDER_SHAPES[indices.shape],
    colour: ORDER_COLOURS[indices.colour],
    size: ORDER_SIZES[indices.size],
    rotation: ORDER_ROTATIONS[indices.rotation],
  };
}

/**
 * The fifth figure the four shown determine, or null when any attribute has
 * more than one defensible continuation. Mirrors determinedPanel in
 * figure-series.ts: the answer served is the one the strip implies, never
 * merely the one the generator drew.
 */
export function determinedOrderFigure(shown: readonly OrderFigure[]): OrderFigure | null {
  if (shown.length < ORDER_SHOWN) return null;
  const indices = {} as Record<OrderAttribute, number>;
  for (const attribute of ORDER_ATTRIBUTES) {
    const predicted = orderPredictedIndices(
      shown.map((figure) => figureIndex(figure, attribute)),
      ORDER_OPTIONS[attribute].length,
    );
    if (predicted.length !== 1) return null;
    indices[attribute] = predicted[0];
  }
  return figureFromIndices(indices);
}

export function sameOrderFigure(a: OrderFigure, b: OrderFigure): boolean {
  return ORDER_ATTRIBUTES.every((attribute) => a[attribute] === b[attribute]);
}

export interface OrderRound {
  shown: OrderFigure[];
  answer: OrderFigure;
  /** The rules in words, for the review. */
  ruleText: string;
}

function drawOrderRule(kind: OrderRuleKind, optionCount: number, rand: () => number): OrderRule {
  const start = randInt(rand, 0, optionCount - 1);
  switch (kind) {
    case 'hold':
      return { kind, start, stride: 0 };
    case 'cycle':
      return { kind, start, stride: 1 };
    case 'step':
      return { kind, start, stride: randInt(rand, 2, optionCount - 1) };
    case 'alternate': {
      let other = randInt(rand, 0, optionCount - 1);
      while (other === start) other = randInt(rand, 0, optionCount - 1);
      return { kind, start, stride: other };
    }
  }
}

function describeOrderRule(attribute: OrderAttribute, rule: OrderRule): string {
  const options = ORDER_OPTIONS[attribute];
  const name = (index: number) =>
    attribute === 'rotation' ? `${options[index]} degrees` : String(options[index]);
  switch (rule.kind) {
    case 'hold':
      return `${attribute} stays ${name(rule.start)}`;
    case 'cycle':
      return `${attribute} moves one step along the menu each time`;
    case 'step':
      return `${attribute} moves ${rule.stride} steps along the menu each time, wrapping round`;
    case 'alternate':
      return `${attribute} alternates between ${name(rule.start)} and ${name(rule.stride)}`;
  }
}

const MAX_ORDER_ATTEMPTS = 200;

/** Rounds where fewer attributes change are served first; at least two always change. */
const ORDER_PLAN: readonly number[] = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4];

/**
 * One round: a rule per attribute with `changing` of them not held, five
 * figures walked out from the rules, and the fifth checked against what the
 * first four determine. An item whose drawn fifth figure disagrees with the
 * determined one is thrown away rather than served, as in figure-series.ts.
 */
export function generateOrderRound(
  changing: number,
  rand: () => number = Math.random,
): OrderRound | null {
  for (let attempt = 0; attempt < MAX_ORDER_ATTEMPTS; attempt += 1) {
    const moving = new Set(shuffled(ORDER_ATTRIBUTES, rand).slice(0, changing));
    const rules = {} as Record<OrderAttribute, OrderRule>;
    for (const attribute of ORDER_ATTRIBUTES) {
      const optionCount = ORDER_OPTIONS[attribute].length;
      const kind: OrderRuleKind = moving.has(attribute)
        ? pick(
            ORDER_RULE_KINDS.filter((candidate) => candidate !== 'hold'),
            rand,
          )
        : 'hold';
      rules[attribute] = drawOrderRule(kind, optionCount, rand);
    }
    const series = Array.from({ length: ORDER_SHOWN + 1 }, (_, position) => {
      const indices = {} as Record<OrderAttribute, number>;
      for (const attribute of ORDER_ATTRIBUTES) {
        indices[attribute] = orderValueIndex(
          rules[attribute],
          position,
          ORDER_OPTIONS[attribute].length,
        );
      }
      return figureFromIndices(indices);
    });
    const shown = series.slice(0, ORDER_SHOWN);
    const answer = determinedOrderFigure(shown);
    if (!answer || !sameOrderFigure(answer, series[ORDER_SHOWN])) continue;
    // A fifth figure identical to the fourth is a round nobody has to think
    // about, whatever the rules say.
    if (sameOrderFigure(answer, shown[ORDER_SHOWN - 1])) continue;
    return {
      shown,
      answer,
      ruleText: ORDER_ATTRIBUTES.map((attribute) =>
        describeOrderRule(attribute, rules[attribute]),
      ).join('; '),
    };
  }
  return null;
}

export function generateOrderRounds(rand: () => number = Math.random): OrderRound[] {
  const rounds: OrderRound[] = [];
  for (const changing of ORDER_PLAN) {
    const round = generateOrderRound(changing, rand) ?? generateOrderRound(2, rand);
    if (round) rounds.push(round);
  }
  return rounds;
}

/** How a figure reads to a screen reader and in the review. */
export function describeOrderFigure(figure: OrderFigure): string {
  return `${figure.size} ${figure.colour} ${figure.shape}, turned ${figure.rotation} degrees`;
}

/* -------------------------------------------------------------------------
 * Balance: hidden weights, one pan to fill.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): two or three balanced scales of shapes with hidden
 * weights; fill the empty pan so the last scale balances; 10 rounds, 60
 * seconds each. Ours: 10 rounds, 45 seconds each, three shapes with hidden
 * weights 1 to 9, and an answer proven unique from what the scales show.
 */
export const BALANCE_ROUNDS = 10;
export const BALANCE_SECONDS = 45;
export const BALANCE_POINTS = 6;
export const BALANCE_SHAPES = ['circle', 'square', 'triangle'] as const;
export type BalanceShape = (typeof BALANCE_SHAPES)[number];
export const BALANCE_MIN_WEIGHT = 1;
export const BALANCE_MAX_WEIGHT = 9;
/** Most of one shape on any pan, given or answered. */
export const BALANCE_MAX_PER_SHAPE = 4;

/** How many of each shape, in BALANCE_SHAPES order. */
export type PanCounts = [number, number, number];

export interface BalanceScale {
  left: PanCounts;
  right: PanCounts;
}

export interface BalanceRound {
  /** Hidden weights, in BALANCE_SHAPES order. */
  weights: PanCounts;
  /** The balanced scales shown. */
  scales: BalanceScale[];
  /** The pan to balance against. */
  given: PanCounts;
  /** The only non-empty filling of the other pan, other than a copy of the given one. */
  answer: PanCounts;
}

export function panWeight(counts: PanCounts, weights: PanCounts): number {
  return counts[0] * weights[0] + counts[1] * weights[1] + counts[2] * weights[2];
}

export function samePan(a: PanCounts, b: PanCounts): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/** Every filling of a pan, 0 to the maximum of each shape. */
function allPans(): PanCounts[] {
  const pans: PanCounts[] = [];
  for (let a = 0; a <= BALANCE_MAX_PER_SHAPE; a += 1) {
    for (let b = 0; b <= BALANCE_MAX_PER_SHAPE; b += 1) {
      for (let c = 0; c <= BALANCE_MAX_PER_SHAPE; c += 1) pans.push([a, b, c]);
    }
  }
  return pans;
}

const ALL_PANS = allPans();
const EMPTY_PAN: PanCounts = [0, 0, 0];

/** Every weight vector, all at once, so consistency checks are a filter. */
function allWeights(): PanCounts[] {
  const out: PanCounts[] = [];
  for (let a = BALANCE_MIN_WEIGHT; a <= BALANCE_MAX_WEIGHT; a += 1) {
    for (let b = BALANCE_MIN_WEIGHT; b <= BALANCE_MAX_WEIGHT; b += 1) {
      for (let c = BALANCE_MIN_WEIGHT; c <= BALANCE_MAX_WEIGHT; c += 1) out.push([a, b, c]);
    }
  }
  return out;
}

const ALL_WEIGHTS = allWeights();

/** Every weight vector the shown scales allow. */
export function consistentWeights(scales: readonly BalanceScale[]): PanCounts[] {
  return ALL_WEIGHTS.filter((weights) =>
    scales.every((scale) => panWeight(scale.left, weights) === panWeight(scale.right, weights)),
  );
}

/**
 * Every filling a solver could defend from the scales alone: a non-empty pan,
 * not a copy of the given one, that balances the given pan under at least one
 * weight vector the scales allow. A round is served only when this is exactly
 * one pan, and that pan balances under the real weights.
 */
export function defensibleBalanceAnswers(
  scales: readonly BalanceScale[],
  given: PanCounts,
): PanCounts[] {
  const allowed = consistentWeights(scales);
  return ALL_PANS.filter(
    (pan) =>
      !samePan(pan, EMPTY_PAN) &&
      !samePan(pan, given) &&
      allowed.some((weights) => panWeight(pan, weights) === panWeight(given, weights)),
  );
}

function drawPan(rand: () => number, maxTotal: number): PanCounts {
  for (;;) {
    const pan: PanCounts = [
      randInt(rand, 0, BALANCE_MAX_PER_SHAPE),
      randInt(rand, 0, BALANCE_MAX_PER_SHAPE),
      randInt(rand, 0, BALANCE_MAX_PER_SHAPE),
    ];
    const total = pan[0] + pan[1] + pan[2];
    if (total > 0 && total <= maxTotal) return pan;
  }
}

/** Whether two pans share no shape, so a scale reads as an equation rather than a cancellation. */
function disjointPans(a: PanCounts, b: PanCounts): boolean {
  return BALANCE_SHAPES.every((_, index) => a[index] === 0 || b[index] === 0);
}

/** Whether two scales show the same balance, either way round. */
export function sameScale(a: BalanceScale, b: BalanceScale): boolean {
  return (
    (samePan(a.left, b.left) && samePan(a.right, b.right)) ||
    (samePan(a.left, b.right) && samePan(a.right, b.left))
  );
}

/**
 * A balanced scale under these weights, or null. The two pans share no
 * shape: "2 circles and 1 square = 2 circles and 4 triangles" is really
 * "1 square = 4 triangles", and the cancelled shapes would only be noise.
 */
function drawScale(weights: PanCounts, rand: () => number): BalanceScale | null {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const left = drawPan(rand, 5);
    const target = panWeight(left, weights);
    const rights = ALL_PANS.filter(
      (pan) =>
        !samePan(pan, EMPTY_PAN) && disjointPans(pan, left) && panWeight(pan, weights) === target,
    );
    if (rights.length === 0) continue;
    return { left, right: pick(rights, rand) };
  }
  return null;
}

const MAX_BALANCE_ATTEMPTS = 400;

/**
 * One round: distinct hidden weights, two or three balanced scales built from
 * them, and a given pan whose balancing filling is unique under the real
 * weights and defensible under no other filling the scales allow. Brute force
 * over every pan and every weight vector, as the spec asks, and null when the
 * budget runs out.
 */
export function generateBalanceRound(rand: () => number = Math.random): BalanceRound | null {
  for (let attempt = 0; attempt < MAX_BALANCE_ATTEMPTS; attempt += 1) {
    const weights = shuffled(
      Array.from({ length: BALANCE_MAX_WEIGHT - BALANCE_MIN_WEIGHT + 1 }, (_, i) => i + 1),
      rand,
    ).slice(0, 3) as PanCounts;
    const scaleCount = randInt(rand, 2, 3);
    const scales: BalanceScale[] = [];
    for (let i = 0; i < scaleCount; i += 1) {
      const scale = drawScale(weights, rand);
      if (scale && !scales.some((shown) => sameScale(shown, scale))) scales.push(scale);
    }
    if (scales.length < 2) continue;
    const given = drawPan(rand, 4);
    const target = panWeight(given, weights);
    const real = ALL_PANS.filter(
      (pan) =>
        !samePan(pan, EMPTY_PAN) && !samePan(pan, given) && panWeight(pan, weights) === target,
    );
    if (real.length !== 1) continue;
    const defensible = defensibleBalanceAnswers(scales, given);
    if (defensible.length !== 1 || !samePan(defensible[0], real[0])) continue;
    return { weights, scales, given, answer: real[0] };
  }
  return null;
}

export function generateBalanceRounds(rand: () => number = Math.random): BalanceRound[] {
  const rounds: BalanceRound[] = [];
  for (let i = 0; i < BALANCE_ROUNDS; i += 1) {
    const round = generateBalanceRound(rand);
    if (round) rounds.push(round);
  }
  return rounds;
}

/** "2 circles and 1 triangle", or "nothing". */
export function describePan(pan: PanCounts): string {
  const parts = BALANCE_SHAPES.map((shape, index) =>
    pan[index] === 0 ? null : `${pan[index]} ${shape}${pan[index] === 1 ? '' : 's'}`,
  ).filter((part): part is string => part !== null);
  return parts.length === 0 ? 'nothing' : parts.join(' and ');
}

/* -------------------------------------------------------------------------
 * Team Sales: a repeated pricing game against a hidden strategy.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): 12 rounds; price high or low; the payoff depends on the
 * other team's choice; the company's revenue is the sum. Ours: 15 rounds
 * against one of four hidden strategies, with the history shown.
 */
export const SALES_ROUNDS = 15;

export type SalesPrice = 'high' | 'low';

/** Payoffs as [you, them] for your price then theirs. */
export const SALES_PAYOFFS: Record<SalesPrice, Record<SalesPrice, readonly [number, number]>> = {
  high: { high: [8, 8], low: [2, 12] },
  low: { high: [12, 2], low: [4, 4] },
};

export const SALES_STRATEGIES = [
  'titForTat',
  'noisyTitForTat',
  'grimTrigger',
  'cooperateThenDefect',
] as const;
export type SalesStrategy = (typeof SALES_STRATEGIES)[number];

/** Chance a noisy tit-for-tat round flips, and the round the late defector turns. */
export const SALES_NOISE_RATE = 0.1;
export const SALES_DEFECT_FROM = 8;

export const SALES_STRATEGY_NAMES: Record<SalesStrategy, string> = {
  titForTat: 'tit for tat: high first, then whatever you did last round',
  noisyTitForTat: 'tit for tat with a one in ten chance of doing the opposite',
  grimTrigger: 'high until you first go low, then low for good',
  cooperateThenDefect: `high until round ${SALES_DEFECT_FROM}, then low for good`,
};

export interface SalesSession {
  strategy: SalesStrategy;
  /** Per round, whether the noisy strategy flips. All false for the other three. */
  noise: boolean[];
}

export function generateSalesSession(rand: () => number = Math.random): SalesSession {
  const strategy = pick(SALES_STRATEGIES, rand);
  const noise = Array.from({ length: SALES_ROUNDS }, () =>
    strategy === 'noisyTitForTat' ? rand() < SALES_NOISE_RATE : false,
  );
  return { strategy, noise };
}

/**
 * The other team's price in round `round` (0-indexed), given everything you
 * priced before it. Pure, so the ceiling can be searched and a test can
 * replay a run.
 */
export function salesReply(
  session: SalesSession,
  round: number,
  yourHistory: readonly SalesPrice[],
): SalesPrice {
  const last = yourHistory[round - 1];
  switch (session.strategy) {
    case 'titForTat':
      return round === 0 ? 'high' : last;
    case 'noisyTitForTat': {
      const base: SalesPrice = round === 0 ? 'high' : last;
      return session.noise[round] ? (base === 'high' ? 'low' : 'high') : base;
    }
    case 'grimTrigger':
      return yourHistory.slice(0, round).includes('low') ? 'low' : 'high';
    case 'cooperateThenDefect':
      return round + 1 >= SALES_DEFECT_FROM ? 'low' : 'high';
  }
}

/** Your earnings plus half the company's revenue, all over two. */
export function scoreSales(yours: number, theirs: number): number {
  return Math.max(0, Math.round((yours + (yours + theirs) / 2) / 2));
}

/** Totals for a full sequence of your prices against a session. */
export function playSales(
  session: SalesSession,
  yours: readonly SalesPrice[],
): { yours: number; theirs: number; theirPrices: SalesPrice[] } {
  let mine = 0;
  let theirs = 0;
  const theirPrices: SalesPrice[] = [];
  yours.forEach((price, round) => {
    const reply = salesReply(session, round, yours);
    const [a, b] = SALES_PAYOFFS[price][reply];
    mine += a;
    theirs += b;
    theirPrices.push(reply);
  });
  return { yours: mine, theirs, theirPrices };
}

/**
 * The best score any sequence of prices reaches against a strategy, by
 * trying all of them: 2^15 sequences is nothing. Noise is searched with no
 * flips, which is the strategy's expected shape; a lucky flip can pay more
 * and is clamped at the ceiling like any other luck.
 */
export function salesBestScore(strategy: SalesStrategy): number {
  const session: SalesSession = { strategy, noise: Array<boolean>(SALES_ROUNDS).fill(false) };
  let best = 0;
  for (let mask = 0; mask < 1 << SALES_ROUNDS; mask += 1) {
    const yours: SalesPrice[] = [];
    for (let round = 0; round < SALES_ROUNDS; round += 1) {
      yours.push(mask & (1 << round) ? 'low' : 'high');
    }
    const totals = playSales(session, yours);
    best = Math.max(best, scoreSales(totals.yours, totals.theirs));
  }
  return best;
}

/** The best achievable against any strategy, rounded up. */
/**
 * The best score against any of the four strategies, which salesBestScore
 * finds by trying every price sequence. Written as a number rather than
 * computed here because the search costs about a tenth of a second and this
 * module loads on every page that registers the boards; the test recomputes
 * it from salesBestScore and fails if the strategies or payoffs move.
 */
export const SALES_CEILING = 122;

/* -------------------------------------------------------------------------
 * Patterns: odd one out, reusing the inductive reasoning engine.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): pick the odd one out among visual patterns, quickly. Ours:
 * ten items from the inductive reasoning engine at 30 seconds each, no
 * reminder of what a rule might be.
 */
export const PATTERNS_COUNT = 10;
export const PATTERNS_SECONDS = 30;
export const PATTERNS_POINTS = 5;

/** Tiers per item, easiest first: three glance rules, three derived, four combined. */
const PATTERNS_PLAN: readonly (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 3, 3, 3, 3];

/**
 * Ten items ramping through the tiers, rules drawn without repetition inside
 * a tier where possible, falling back to any rule rather than a short run.
 */
export function generatePatterns(rand: () => number = Math.random): InductiveItem[] {
  const byTier: Record<1 | 2 | 3, InductiveRule[]> = {
    1: shuffled(
      INDUCTIVE_RULES.filter((rule) => RULE_TIERS[rule] === 1),
      rand,
    ),
    2: shuffled(
      INDUCTIVE_RULES.filter((rule) => RULE_TIERS[rule] === 2),
      rand,
    ),
    3: shuffled(
      INDUCTIVE_RULES.filter((rule) => RULE_TIERS[rule] === 3),
      rand,
    ),
  };
  const cursor: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
  const items: InductiveItem[] = [];
  for (const tier of PATTERNS_PLAN) {
    const rules = byTier[tier];
    let item: InductiveItem | null = null;
    for (let step = 0; step < rules.length && !item; step += 1) {
      const rule = rules[(cursor[tier] + step) % rules.length];
      item = generateInductiveItem(rule, rand);
      if (item) cursor[tier] = (cursor[tier] + step + 1) % rules.length;
    }
    if (!item) {
      for (const rule of INDUCTIVE_RULES) {
        item = generateInductiveItem(rule, rand);
        if (item) break;
      }
    }
    if (item) items.push(item);
  }
  return items;
}

/* -------------------------------------------------------------------------
 * Prediction: three doors, shifting odds.
 * ---------------------------------------------------------------------- */

/**
 * Real (reported): predict outcomes from limited information and update as
 * evidence arrives. Ours: 50 trials, three doors paying on 70%, 20% and 10%
 * of trials, the payouts silently swapping between doors at trials 18 and
 * 36, feedback every trial.
 */
export const PREDICTION_TRIALS = 50;
export const PREDICTION_DOORS = 3;
export const PREDICTION_RATES: readonly number[] = [0.7, 0.2, 0.1];
/** Trials (1-indexed) from which a new door is the good one. */
export const PREDICTION_SWAPS: readonly number[] = [18, 36];
export const PREDICTION_POINTS_PER_HIT = 2;
/** What a random door pays: the mean of the rates. */
export const PREDICTION_CHANCE_RATE =
  PREDICTION_RATES.reduce((total, rate) => total + rate, 0) / PREDICTION_DOORS;

export interface PredictionTrial {
  /** Whether each door would pay this trial, drawn from its rate for this phase. */
  pays: boolean[];
  /** The door with the 70% rate this trial. */
  best: number;
}

export interface PredictionSession {
  /** Door index of each rate, per phase, in PREDICTION_RATES order. */
  phases: number[][];
  trials: PredictionTrial[];
}

/** Which phase (0-indexed) a 1-indexed trial belongs to. */
export function predictionPhase(trial: number): number {
  return PREDICTION_SWAPS.filter((swap) => trial >= swap).length;
}

/**
 * A permutation of rates to doors per phase, each swap moving the best door,
 * and every trial's payouts drawn up front from the phase's rates.
 */
export function generatePrediction(rand: () => number = Math.random): PredictionSession {
  const doors = Array.from({ length: PREDICTION_DOORS }, (_, index) => index);
  const phases: number[][] = [shuffled(doors, rand)];
  for (let i = 0; i < PREDICTION_SWAPS.length; i += 1) {
    let next = shuffled(doors, rand);
    while (next[0] === phases[i][0]) next = shuffled(doors, rand);
    phases.push(next);
  }
  const trials = Array.from({ length: PREDICTION_TRIALS }, (_, index) => {
    const phase = phases[predictionPhase(index + 1)];
    const pays = Array<boolean>(PREDICTION_DOORS).fill(false);
    PREDICTION_RATES.forEach((rate, rateIndex) => {
      pays[phase[rateIndex]] = rand() < rate;
    });
    return { pays, best: phase[0] };
  });
  return { phases, trials };
}

/** Hits above the chance rate, doubled, floored at zero. */
export const PREDICTION_CEILING = Math.ceil(
  PREDICTION_TRIALS *
    (Math.max(...PREDICTION_RATES) - PREDICTION_CHANCE_RATE) *
    PREDICTION_POINTS_PER_HIT,
);

export function scorePrediction(hits: number): number {
  const above = hits - PREDICTION_TRIALS * PREDICTION_CHANCE_RATE;
  return clamp(Math.round(above * PREDICTION_POINTS_PER_HIT), 0, PREDICTION_CEILING);
}

/* -------------------------------------------------------------------------
 * The battery: order, pacing and ceilings.
 * ---------------------------------------------------------------------- */

export const ARCTIC_TASK_KEYS = [
  'balloon',
  'arrows',
  'sequence',
  'tickets',
  'door',
  'token_search',
  'generator',
  'order',
  'balance',
  'team_sales',
  'patterns',
  'prediction',
] as const;

export type ArcticTaskKey = (typeof ARCTIC_TASK_KEYS)[number];

/**
 * Roughly how long a task takes at an ordinary pace, for the setup card.
 * Clocked tasks use their clock; the per-round ones assume most rounds end
 * well inside their limit. With a brief before each task the run lands near
 * the twenty five minutes the shortest real sitting takes.
 */
export const ARCTIC_TYPICAL_SECONDS: Record<ArcticTaskKey, number> = {
  balloon: BALLOON_SECONDS,
  arrows: ARROWS_SECONDS,
  sequence: 120,
  tickets: Math.round((TICKETS_COUNT * TICKETS_MS) / 1000),
  door: 120,
  token_search: 120,
  generator: 120,
  order: 150,
  balance: 150,
  team_sales: 60,
  patterns: 120,
  prediction: 75,
};

/** Seconds spent reading the brief before each task, at a glance. */
const BRIEF_SECONDS = 15;

export const ARCTIC_TOTAL_MINUTES =
  Math.round(
    (Object.values(ARCTIC_TYPICAL_SECONDS).reduce((total, value) => total + value, 0) +
      ARCTIC_TASK_KEYS.length * BRIEF_SECONDS) /
      60 /
      5,
  ) * 5;
/**
 * The most each task can contribute, clamped when it reports. Every one
 * falls out of the constants above: the optimal Balloon strategy's mean, one
 * per arrow and per ticket, the longest sequence, exact on every door round,
 * every token round clean, every generator at target, every Order and
 * Balance round right, the best Team Sales run, every pattern, and the best
 * door on every Prediction trial. The leaderboard's plausibility cap is the sum.
 */
export const ARCTIC_CEILINGS: Record<ArcticTaskKey, number> = {
  balloon: BALLOON_CEILING,
  arrows: ARROWS_COUNT,
  sequence: SEQUENCE_MAX,
  tickets: TICKETS_COUNT,
  door: DOOR_ROUNDS * DOOR_EXACT_POINTS,
  token_search: TOKEN_ROUNDS * TOKEN_POINTS_PER_ROUND,
  generator: GENERATOR_COUNT * GENERATOR_POINTS,
  order: ORDER_ROUNDS * ORDER_POINTS,
  balance: BALANCE_ROUNDS * BALANCE_POINTS,
  team_sales: SALES_CEILING,
  patterns: PATTERNS_COUNT * PATTERNS_POINTS,
  prediction: PREDICTION_CEILING,
};

export const ARCTIC_BATTERY_CEILING = Object.values(ARCTIC_CEILINGS).reduce(
  (total, value) => total + value,
  0,
);

/** Everything a run needs, generated before the first task so nothing is drawn mid-play. */
export interface ArcticSession {
  balloon: BalloonSession;
  arrows: ArrowTrial[];
  sequences: number[][];
  tickets: TicketTrial[];
  door: DoorRound[];
  tokens: TokenRound[];
  generators: Generator[];
  order: OrderRound[];
  balance: BalanceRound[];
  sales: SalesSession;
  patterns: InductiveItem[];
  prediction: PredictionSession;
}

export function generateArcticSession(rand: () => number = Math.random): ArcticSession {
  return {
    balloon: generateBalloons(rand),
    arrows: generateArrows(rand),
    sequences: generateSequences(rand),
    tickets: generateTickets(rand),
    door: generateDoorRounds(rand),
    tokens: generateTokenRounds(rand),
    generators: generateGenerators(rand),
    order: generateOrderRounds(rand),
    balance: generateBalanceRounds(rand),
    sales: generateSalesSession(rand),
    patterns: generatePatterns(rand),
    prediction: generatePrediction(rand),
  };
}
