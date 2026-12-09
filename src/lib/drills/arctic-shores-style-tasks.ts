/**
 * Arctic Shores-Style Tasks on the phone: the battery's twelve task briefs and the pure
 * pieces the native screens lean on (readouts, clamping, timings, geometry).
 *
 * The tasks themselves (generators, scorers, every clock and count) are the website's,
 * vendored in ./site/arctic-tasks.ts and used as they are. This file only adapts the
 * site's component copy for touch: no keys to press, the same rules and the same points.
 */
import {
  ARCTIC_BATTERY_CEILING,
  ARCTIC_CEILINGS,
  ARCTIC_TASK_KEYS,
  ARCTIC_TYPICAL_SECONDS,
  ARROWS_COUNT,
  ARROWS_INTERVAL_MS,
  ARROWS_REVERSAL_AFTER,
  ARROWS_SECONDS,
  BALANCE_MAX_PER_SHAPE,
  BALANCE_ROUNDS,
  BALANCE_SECONDS,
  BALLOON_COUNT,
  BALLOON_PENCE_PER_POINT,
  BALLOON_PENCE_PER_PUMP,
  BALLOON_SECONDS,
  describeGeneratorRule,
  DOOR_MOVING_FROM,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  GENERATOR_COUNT,
  GENERATOR_POINTS,
  GENERATOR_SECONDS,
  GENERATOR_TARGET,
  ORDER_POINTS,
  ORDER_ROUNDS,
  ORDER_SECONDS,
  PATTERNS_COUNT,
  PATTERNS_POINTS,
  PATTERNS_SECONDS,
  PREDICTION_SWAPS,
  PREDICTION_TRIALS,
  SALES_PAYOFFS,
  SALES_ROUNDS,
  SALES_STRATEGY_NAMES,
  SEQUENCE_MAX,
  SEQUENCE_MISSES,
  SEQUENCE_START,
  TICKETS_COUNT,
  TICKETS_MS,
  TICKETS_REMINDER_UNTIL,
  TOKEN_POINTS_PER_ROUND,
  TOKEN_ROUND_SECONDS,
  TOKEN_ROUND_SIZES,
  type ArcticTaskKey,
  type ArrowTrial,
  type BalloonColour,
  type Generator,
  type SalesPrice,
  type SalesStrategy,
  type TicketTrial,
} from './site/arctic-tasks';

export const ARCTIC = {
  slug: 'arctic-shores-style-tasks',
  /** The best-scores variant: the battery has one length. */
  variant: 'battery',
  ceiling: ARCTIC_BATTERY_CEILING,
  /** How long the reversal notice stays up, in arrows (the site's ARROWS_NOTICE_FOR). */
  arrowsNoticeFor: 5,
  /** The pause before a Sequence playback, and the dark gap between two lights. */
  sequenceLeadMs: 500,
  sequenceGapMs: 150,
  /** How long an opened Token Search box shows what it held. */
  tokenRevealMs: 350,
} as const;

export type ArcticTaskSpec = {
  key: ArcticTaskKey;
  name: string;
  /** The rules, shown before the task starts. */
  brief: string;
  /** The trait the provider's language would file this under. */
  trait: string;
  /** What the task is believed to read. */
  measures: string;
  /** The site's honest advice, shown on the phone as a tip under the brief. */
  advice: string;
  /** The bound no run can pass, clamped when the task reports. */
  ceiling: number;
};

function listWithAnd(items: readonly (string | number)[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The twelve tasks, in the site's order, with its briefs adapted for a touch screen. */
export const ARCTIC_TASKS: readonly ArcticTaskSpec[] = [
  {
    key: 'balloon',
    name: 'Balloon',
    brief: `${BALLOON_COUNT} balloons in three colours against one ${BALLOON_SECONDS} second clock. Each pump adds ${BALLOON_PENCE_PER_PUMP}p; bank whenever you like; a burst loses the balloon's money. Each colour bursts somewhere different and you are not told where. A point per ${BALLOON_PENCE_PER_POINT}p banked.`,
    trait: 'Risk appetite',
    measures: 'how far you push against an unknown burst point, and whether each colour teaches you',
    advice: 'Bank at about half the pumps that colour has burst at so far. The clock punishes dithering.',
    ceiling: ARCTIC_CEILINGS.balloon,
  },
  {
    key: 'arrows',
    name: 'Arrows',
    brief: `${ARROWS_COUNT} arrows in ${ARROWS_SECONDS} seconds, one every ${ARROWS_INTERVAL_MS}ms whether you answer or not. Say which way the middle arrow points and ignore the four around it. After arrow ${ARROWS_REVERSAL_AFTER} a rule is added in one line: a red arrow means answer the opposite way. Right less wrong; a miss is a wrong.`,
    trait: 'Attention',
    measures: 'holding focus on one arrow under interference, and switching to a reversed rule',
    advice: 'Look only at the centre. When the notice appears, read it: it will not be repeated.',
    ceiling: ARCTIC_CEILINGS.arrows,
  },
  {
    key: 'sequence',
    name: 'Sequence',
    brief: `A 4 by 3 grid lights up in sequence and you tap it back in order. Starts at ${SEQUENCE_START}, one longer each time you get it right, faster as it goes, up to ${SEQUENCE_MAX}. ${SEQUENCE_MISSES} misses end it. Points are the longest sequence you replayed.`,
    trait: 'Working memory',
    measures: 'how much ordered spatial information you can hold as it speeds up',
    advice: 'Say the positions to yourself as they light. Chunk them in threes.',
    ceiling: ARCTIC_CEILINGS.sequence,
  },
  {
    key: 'tickets',
    name: 'Tickets',
    brief: `${TICKETS_COUNT} tickets, ${TICKETS_MS}ms each. A ticket at the top asks whether its number is even; a ticket at the bottom asks whether its shape is a circle. Tap Yes or No. The position switches most of the time, and the reminders vanish after ticket ${TICKETS_REMINDER_UNTIL}. Right less wrong; no answer is a wrong.`,
    trait: 'Task switching',
    measures: 'how much a change of question costs you, and whether you keep the rules once the reminders go',
    advice: 'Read the position first, then the ticket. Top means number, bottom means shape.',
    ceiling: ARCTIC_CEILINGS.tickets,
  },
  {
    key: 'door',
    name: 'Security Door',
    brief: `${DOOR_ROUNDS} rounds on a ${DOOR_POSITIONS} position dial. Tap to stop the pointer on the highlighted number. The dial speeds up every round, and from round ${DOOR_MOVING_FROM} the target moves one step every turn. Three points for exact, one for one off.`,
    trait: 'Attention',
    measures: 'sustained timing under a rising pace, and adapting when the target starts moving',
    advice: 'Tap a fraction early: the dial moves between your decision and your tap.',
    ceiling: ARCTIC_CEILINGS.door,
  },
  {
    key: 'token_search',
    name: 'Token Search',
    brief: `Rounds of ${listWithAnd(TOKEN_ROUND_SIZES)} boxes, ${TOKEN_ROUND_SECONDS} seconds each, laid out afresh every round. One token hides at a time; find it, and the next hides in a box that has not held one yet. Opening a box that already paid out is an error and nothing on screen marks them. Ten points a round completed, less one per error.`,
    trait: 'Working memory',
    measures: 'how well you keep track of where you have already been, and whether you search in a system',
    advice: 'Search in a fixed order and keep to it. The order is your memory.',
    ceiling: ARCTIC_CEILINGS.token_search,
  },
  {
    key: 'generator',
    name: 'Power Generator',
    brief: `${GENERATOR_COUNT} generators, ${GENERATOR_SECONDS} seconds each, three buttons. Each button adds or drains power under a rule you are not told, and some rules depend on what you pressed before. Reach ${GENERATOR_TARGET} watts. ${GENERATOR_POINTS} points for the target, a share of it otherwise.`,
    trait: 'Learning',
    measures: 'how quickly you work out hidden rules from feedback, including ones with memory',
    advice: 'Test each button twice running and then alternating before you commit to one.',
    ceiling: ARCTIC_CEILINGS.generator,
  },
  {
    key: 'order',
    name: 'Order',
    brief: `${ORDER_ROUNDS} rounds, ${ORDER_SECONDS} seconds each. Four figures follow rules for shape, colour, size and rotation. Build the fifth from the options and submit. The notch marks the top of each figure. ${ORDER_POINTS} points a round.`,
    trait: 'Learning',
    measures: 'inferring several rules at once from a short series and applying them together',
    advice: 'Take the attributes one at a time. Anything that has not changed will not change.',
    ceiling: ARCTIC_CEILINGS.order,
  },
  {
    key: 'balance',
    name: 'Balance',
    brief: `${BALANCE_ROUNDS} rounds, ${BALANCE_SECONDS} seconds each. Three shapes have hidden weights. Two or three balanced scales are shown; choose how many of each shape go on the empty pan so the last scale balances, up to ${BALANCE_MAX_PER_SHAPE} of each. There is one answer other than copying the given pan. Six points a round.`,
    trait: 'Planning',
    measures: 'working relations out from what is given before committing, rather than trying combinations',
    advice: 'Turn the scales into ratios first. The answer never copies the given pan.',
    ceiling: ARCTIC_CEILINGS.balance,
  },
  {
    key: 'team_sales',
    name: 'Team Sales',
    brief: `${SALES_ROUNDS} rounds of pricing against another team whose approach you are not told. Both high pays 8 each; one low and one high pays the low team 12 and the high team 2; both low pays 4 each. The score is your earnings plus half the company's revenue, all over two.`,
    trait: 'Cooperation',
    measures: 'whether you cooperate, how you respond to being undercut, and whether you read the other team',
    advice: 'Price high until they do not, and watch for a team that turns late.',
    ceiling: ARCTIC_CEILINGS.team_sales,
  },
  {
    key: 'patterns',
    name: 'Patterns',
    brief: `${PATTERNS_COUNT} grids of nine tiles, ${PATTERNS_SECONDS} seconds each. Eight tiles follow one rule and one breaks it; tap the one that breaks it. ${PATTERNS_POINTS} points a right answer.`,
    trait: 'Attention',
    measures: 'finding the one feature that splits nine tiles eight against one, quickly',
    advice: 'Scan one property at a time: shape, count, fill, colour, mark, sides.',
    ceiling: ARCTIC_CEILINGS.patterns,
  },
  {
    key: 'prediction',
    name: 'Prediction',
    brief: `${PREDICTION_TRIALS} trials, three doors. One pays far more often than the others, and which one changes without warning during the run. Pick a door each trial and use what happens. Points are hits above the one in three chance rate, doubled.`,
    trait: 'Learning',
    measures: 'learning odds from feedback and updating when the evidence turns',
    advice: 'Stay on a door that pays. Switch after a run of misses, not after one.',
    ceiling: ARCTIC_CEILINGS.prediction,
  },
];

/** The setup card's heading: "about 25 minutes". */
export const ARCTIC_TOTAL_LINE = (minutes: number) => `Twelve tasks, about ${minutes} minutes`;

/** A task's rough length on the setup card, never under a minute. */
export function typicalMinutes(key: ArcticTaskKey): number {
  return Math.round(ARCTIC_TYPICAL_SECONDS[key] / 60) || 1;
}

/** What a task adds to the total: rounded, never below 0 or above its ceiling. */
export function clampTaskPoints(points: number, ceiling: number): number {
  if (!Number.isFinite(points)) return 0;
  return Math.max(0, Math.min(Math.round(points), ceiling));
}

export type ArcticTaskResult = { key: ArcticTaskKey; points: number; readout: string };

export function batteryTotal(results: readonly ArcticTaskResult[]): number {
  return results.reduce((total, result) => total + result.points, 0);
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/** A hit rate for a readout, or "none seen" when the bucket never came up. */
export function share(right: number, total: number): string {
  return total === 0 ? 'none seen' : pct(right / total);
}

/** Right answers out of everything served in one bucket. */
export type Bucket = { right: number; total: number };

export function addToBucket(bucket: Bucket, right: boolean): Bucket {
  return { right: bucket.right + (right ? 1 : 0), total: bucket.total + 1 };
}

const EMPTY_BUCKET: Bucket = { right: 0, total: 0 };

/* ------------------------------------------------------------------ Balloon */

/** The balloons' own colours: the same on light and dark, like the site's. */
export const BALLOON_HEX: Record<BalloonColour, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#10b981',
};

/** The colour name printed on a balloon, white on every balloon colour. */
export const BALLOON_INK = '#FFFFFF';

/** The site's balloon size, 3rem growing 0.28rem a pump up to 12rem, in points. */
export function balloonDiameter(pumps: number): number {
  return Math.min(12, 3 + Math.max(0, pumps) * 0.28) * 16;
}

export const BALLOON_MAX_DIAMETER = 12 * 16;

export function balloonReadout(
  banked: number,
  bursts: number,
  ranges: Record<BalloonColour, number>,
  pumpsByColour: Record<BalloonColour, readonly number[]>,
): string {
  const means = (Object.keys(ranges) as BalloonColour[]).map((colour) => {
    const list = pumpsByColour[colour];
    const mean = list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length;
    return `${colour} ${mean.toFixed(1)} (burst anywhere up to ${ranges[colour]})`;
  });
  return `Banked ${banked}p, ${bursts} burst. Mean pumps by colour: ${means.join(', ')}.`;
}

/* ------------------------------------------------------------------- Arrows */

export type ArrowTally = { correct: number; wrong: number; congruent: Bucket; incongruent: Bucket; red: Bucket };

export const EMPTY_ARROW_TALLY: ArrowTally = {
  correct: 0,
  wrong: 0,
  congruent: EMPTY_BUCKET,
  incongruent: EMPTY_BUCKET,
  red: EMPTY_BUCKET,
};

export function tallyArrow(tally: ArrowTally, trial: ArrowTrial, right: boolean): ArrowTally {
  const bucket = trial.red ? 'red' : trial.congruent ? 'congruent' : 'incongruent';
  return {
    ...tally,
    correct: tally.correct + (right ? 1 : 0),
    wrong: tally.wrong + (right ? 0 : 1),
    [bucket]: addToBucket(tally[bucket], right),
  };
}

export function arrowsReadout(tally: ArrowTally): string {
  return `${tally.correct} right, ${tally.wrong} wrong or missed. Congruent ${share(
    tally.congruent.right,
    tally.congruent.total,
  )}, incongruent ${share(tally.incongruent.right, tally.incongruent.total)}, red ${share(
    tally.red.right,
    tally.red.total,
  )}.`;
}

/** Whether arrow `index` (0-based) still shows the one-line notice of the reversal rule. */
export function arrowsNoticeShown(index: number): boolean {
  return index >= ARROWS_REVERSAL_AFTER && index < ARROWS_REVERSAL_AFTER + ARCTIC.arrowsNoticeFor;
}

/** When a paced item (an arrow, a ticket) is due to go, read from the task's start. */
export function pacedDueAt(startedAt: number, index: number, intervalMs: number): number {
  return startedAt + (index + 1) * intervalMs;
}

/* ----------------------------------------------------------------- Sequence */

export type SequenceStep = { at: number; lit: number | null };

/**
 * When each light of a Sequence playback goes on and off, after the lead-in, and when the
 * replay opens. The same timings as the site.
 */
export function sequenceSchedule(cells: readonly number[], lightMs: number): { steps: SequenceStep[]; done: number } {
  const steps: SequenceStep[] = [];
  cells.forEach((cell, i) => {
    const at = ARCTIC.sequenceLeadMs + i * (lightMs + ARCTIC.sequenceGapMs);
    steps.push({ at, lit: cell }, { at: at + lightMs, lit: null });
  });
  return { steps, done: ARCTIC.sequenceLeadMs + cells.length * (lightMs + ARCTIC.sequenceGapMs) };
}

export function sequenceReadout(longest: number, misses: number, missLengths: readonly number[]): string {
  return `Longest replayed ${longest}. ${misses} miss${misses === 1 ? '' : 'es'}${
    missLengths.length > 0 ? ` at length ${missLengths.join(', ')}` : ''
  }.`;
}

/* ------------------------------------------------------------------ Tickets */

export type TicketTally = { correct: number; wrong: number; switched: Bucket; repeated: Bucket };

export const EMPTY_TICKET_TALLY: TicketTally = {
  correct: 0,
  wrong: 0,
  switched: EMPTY_BUCKET,
  repeated: EMPTY_BUCKET,
};

/** Whether ticket `at` changed position from the one before it. */
export function ticketSwitched(tickets: readonly TicketTrial[], at: number): boolean {
  return at > 0 && tickets[at].position !== tickets[at - 1].position;
}

export function tallyTicket(tally: TicketTally, switched: boolean, right: boolean): TicketTally {
  const bucket = switched ? 'switched' : 'repeated';
  return {
    ...tally,
    correct: tally.correct + (right ? 1 : 0),
    wrong: tally.wrong + (right ? 0 : 1),
    [bucket]: addToBucket(tally[bucket], right),
  };
}

export function ticketsReadout(tally: TicketTally): string {
  return `${tally.correct} right, ${tally.wrong} wrong or missed. ${share(
    tally.switched.right,
    tally.switched.total,
  )} right when the question switched, ${share(tally.repeated.right, tally.repeated.total)} when it stayed.`;
}

/** Whether ticket `index` (0-based) still shows the two reminders. */
export function ticketRemindersShown(index: number): boolean {
  return index < TICKETS_REMINDER_UNTIL;
}

/* ------------------------------------------------------------ Security Door */

export type DoorTally = { exact: number; near: number; miss: number; movingExact: number };

export const EMPTY_DOOR_TALLY: DoorTally = { exact: 0, near: 0, miss: 0, movingExact: 0 };

export function tallyDoor(tally: DoorTally, earned: number, moving: boolean): DoorTally {
  if (earned === 3) {
    return { ...tally, exact: tally.exact + 1, movingExact: tally.movingExact + (moving ? 1 : 0) };
  }
  if (earned === 1) return { ...tally, near: tally.near + 1 };
  return { ...tally, miss: tally.miss + 1 };
}

/** The line under the dial once a round stops. Positions are 0-based, shown 1-based. */
export function doorStopLine(earned: number, timedOut: boolean, at: number, wanted: number): string {
  if (timedOut) return 'No stop. Nothing this round.';
  if (earned === 3) return 'Exact: 3 points.';
  if (earned === 1) return 'One off: 1 point.';
  return `Stopped on ${at + 1}, target ${wanted + 1}. Nothing.`;
}

export function doorReadout(tally: DoorTally): string {
  const movingRounds = DOOR_ROUNDS - DOOR_MOVING_FROM + 1;
  return `${tally.exact} exact, ${tally.near} one off, ${tally.miss} missed. ${tally.movingExact} of the ${movingRounds} moving-target rounds exact.`;
}

/** Where position `index` of the dial sits, as an offset from its centre: 1 at the top, clockwise. */
export function dialSpot(index: number, radius: number): { x: number; y: number } {
  const angle = ((index * 360) / DOOR_POSITIONS - 90) * (Math.PI / 180);
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

/* ------------------------------------------------------------- Token Search */

export function tokenReadout(completed: number, rounds: number, errors: number): string {
  return `${completed} of ${rounds} rounds completed, ${errors} return${
    errors === 1 ? '' : 's'
  } to a box that had already paid.`;
}

export const TOKEN_MAX_POINTS = TOKEN_ROUND_SIZES.length * TOKEN_POINTS_PER_ROUND;

/* ---------------------------------------------------------- Power Generator */

export const GENERATOR_LABELS = ['A', 'B', 'C'] as const;

/** "A: +20" after a press. */
export function generatorPressLine(button: number, delta: number): string {
  return `${GENERATOR_LABELS[button]}: ${delta > 0 ? '+' : ''}${delta}`;
}

export function generatorReadout(generators: readonly Generator[], hits: number, presses: number): string {
  const rules = generators
    .map(
      (entry, i) =>
        `${i + 1}: ${entry.rules
          .map((rule, button) => `${GENERATOR_LABELS[button]} ${describeGeneratorRule(rule)}`)
          .join('; ')}`,
    )
    .join('. ');
  return `Reached ${GENERATOR_TARGET} on ${hits} of ${GENERATOR_COUNT}, about ${Math.round(
    presses / GENERATOR_COUNT,
  )} presses a generator. Rules were ${rules}.`;
}

/* ---------------------------------------- Order, Balance and Patterns rounds */

/** Order, Balance and Patterns pay a fixed share of the ceiling for each right round. */
export function roundPoints(correct: number, ceiling: number, rounds: number): number {
  return correct * (ceiling / rounds);
}

export function roundsReadout(correct: number, served: number, timedOut: number): string {
  return `${correct} of ${served} right, ${timedOut} out of time.`;
}

export const ROUND_SIZES = {
  order: ORDER_ROUNDS,
  balance: BALANCE_ROUNDS,
  patterns: PATTERNS_COUNT,
} as const;

/* --------------------------------------------------------------- Team Sales */

export function salesTotals(history: readonly { you: SalesPrice; them: SalesPrice }[]): {
  mine: number;
  theirs: number;
} {
  return history.reduce(
    (totals, entry) => {
      const [mine, theirs] = SALES_PAYOFFS[entry.you][entry.them];
      return { mine: totals.mine + mine, theirs: totals.theirs + theirs };
    },
    { mine: 0, theirs: 0 },
  );
}

export function salesReadout(
  yours: readonly SalesPrice[],
  mine: number,
  theirs: number,
  strategy: SalesStrategy,
): string {
  const highs = yours.filter((entry) => entry === 'high').length;
  return `Priced high ${highs} of ${SALES_ROUNDS} rounds. You ${mine}, the other team ${theirs}, company ${
    mine + theirs
  }. They were playing ${SALES_STRATEGY_NAMES[strategy]}.`;
}

/* --------------------------------------------------------------- Prediction */

/** Trials in each stretch between the silent swaps: 17, 18 and 15. */
export const PREDICTION_PHASE_SIZES: readonly number[] = [...PREDICTION_SWAPS, PREDICTION_TRIALS + 1].map(
  (end, i) => end - [1, ...PREDICTION_SWAPS][i],
);

export function predictionReadout(hits: number, bestPicks: readonly number[]): string {
  const phases = bestPicks.map((picks, i) => `${picks} of ${PREDICTION_PHASE_SIZES[i]}`).join(', ');
  return `${hits} hits of ${PREDICTION_TRIALS}. Picked the best door on ${phases} trials across the three stretches.`;
}

/* ----------------------------------------------------------------- Geometry */

/**
 * Plain views draw the figures (the app has no SVG). A pointy-topped hexagon of
 * circumradius r is three bands of r * sqrt(3) by r, turned 0, 60 and 120 degrees about
 * its centre; an equilateral triangle is a border triangle whose centroid sits r below
 * its apex.
 */
export function hexagonBand(r: number): { width: number; height: number } {
  return { width: r * Math.sqrt(3), height: r };
}

export function equilateralTriangle(r: number): { halfBase: number; height: number; apexAbove: number } {
  return { halfBase: (r * Math.sqrt(3)) / 2, height: 1.5 * r, apexAbove: r };
}

/** The keys in battery order, for a check that the specs above follow the site. */
export const TASK_ORDER: readonly ArcticTaskKey[] = ARCTIC_TASK_KEYS;
