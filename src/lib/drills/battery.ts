/**
 * The Battery and Neuro drills, as on simplytk.com/battery and simplytk.com/neuro: short
 * unrelated games back to back, each scoring its own points, with a breakdown at the end.
 *
 * The puzzle generators and their tuning live in the site's own battery-games.ts (vendored
 * in ./site). This file holds what the site keeps inside its component: the two batteries'
 * specs, Number Box's checking (built here from keypad taps rather than typed text), the
 * Activate bands and the end-of-run breakdown.
 */
import {
  ACTIVATE_POINTS_PER_ROUND,
  CONNECT_TRIALS,
  NBACK_TRIALS,
  NEURO_CEILINGS,
  SUSTAINED_TRIALS,
  TRADING_CEILINGS,
  WITHHOLD_DIGIT,
  evaluateExpression,
  type NumberBoxPuzzle,
} from './site/battery-games';

export type BatteryGameKey =
  | 'number_box'
  | 'code_compare'
  | 'pattern_guess'
  | 'balloon'
  | 'indicator'
  | 'collect'
  | 'activate'
  | 'connect'
  | 'synchronise';

export type BatteryGameSpec = {
  key: BatteryGameKey;
  name: string;
  /** Whether the game ends on its clock or after a fixed number of rounds. Only timed games show a countdown. */
  bounded: 'time' | 'rounds';
  /** One line on the ready screen. */
  brief: string;
  /** What the game measures, in the breakdown. */
  measures: string;
  seconds: number;
  /** What a strong run scores: the breakdown bar's mark, not a maximum. */
  maxPoints: number;
  /** The most the game can add to a total; points are clamped to it. */
  ceiling: number;
};

export const TRADING_BATTERY: BatteryGameSpec[] = [
  {
    key: 'number_box',
    bounded: 'time',
    name: 'Number Box',
    brief: 'Make the target from all four numbers, using + - x / and brackets.',
    measures: 'Arithmetic under a clock, and searching a space rather than following a method',
    seconds: 150,
    maxPoints: 50,
    ceiling: TRADING_CEILINGS.number_box,
  },
  {
    key: 'code_compare',
    bounded: 'time',
    name: 'Code Compare',
    brief: 'Pick the option identical to the code shown.',
    measures: 'Perceptual speed and accuracy, the thing that decays first when you rush',
    seconds: 60,
    maxPoints: 45,
    ceiling: TRADING_CEILINGS.code_compare,
  },
  {
    key: 'pattern_guess',
    bounded: 'time',
    name: 'Pattern Guess',
    brief: 'Deduce a hidden figure from how many of its properties you matched.',
    measures: 'Deduction from partial feedback, and planning a sequence of questions',
    seconds: 150,
    maxPoints: 30,
    ceiling: TRADING_CEILINGS.pattern_guess,
  },
  {
    key: 'balloon',
    bounded: 'rounds',
    name: 'Balloon',
    brief: 'Pump for value, bank before it bursts.',
    measures: 'Risk taken against expected value, which is the one a trading firm reads closest',
    seconds: 120,
    maxPoints: 60,
    ceiling: TRADING_CEILINGS.balloon,
  },
  {
    key: 'indicator',
    bounded: 'rounds',
    name: 'Indicator',
    brief: 'Tap while the dial is green, and not before.',
    measures: 'Timing and impulse control, with a window that keeps shrinking',
    seconds: 90,
    maxPoints: 36,
    ceiling: TRADING_CEILINGS.indicator,
  },
];

export const NEURO_BATTERY: BatteryGameSpec[] = [
  {
    key: 'collect',
    bounded: 'rounds',
    name: 'Collect',
    brief: 'Respond when the letter matches the one two back.',
    measures: 'Working memory that has to be updated on every item, not just held',
    seconds: 130,
    maxPoints: 18,
    ceiling: NEURO_CEILINGS.collect,
  },
  {
    key: 'activate',
    bounded: 'rounds',
    name: 'Activate',
    brief: 'Judge when the marker reaches the line, after it disappears.',
    measures: 'Anticipation and timing, extrapolating rather than reacting',
    seconds: 60,
    maxPoints: 36,
    ceiling: NEURO_CEILINGS.activate,
  },
  {
    key: 'connect',
    bounded: 'rounds',
    name: 'Connect',
    brief: 'Respond on the letters the current rule wants. The rule keeps changing.',
    measures: 'Control and mental flexibility: inhibiting the old rule after a switch',
    seconds: 120,
    maxPoints: 28,
    ceiling: NEURO_CEILINGS.connect,
  },
  {
    key: 'synchronise',
    bounded: 'rounds',
    name: 'Synchronise',
    brief: `Respond to every digit except ${WITHHOLD_DIGIT}.`,
    measures: 'Sustained attention, and whether it holds steady once responding is automatic',
    seconds: 110,
    maxPoints: 80,
    ceiling: NEURO_CEILINGS.synchronise,
  },
];

/** What a strong run across the battery scores: a reference for the copy, not a maximum. */
export function batteryMaxPoints(games: readonly BatteryGameSpec[]): number {
  return games.reduce((total, game) => total + game.maxPoints, 0);
}

/** A game's points as the battery counts them: clamped to its ceiling, never below 0. */
export function clampGamePoints(game: BatteryGameSpec, points: number): number {
  return Math.max(0, Math.min(Math.round(points), game.ceiling));
}

export type BatteryResult = { key: BatteryGameKey; points: number };

export type BreakdownRow = BatteryResult & {
  name: string;
  maxPoints: number;
  measures: string;
  /** The bar's filled share of the track, 0 to 1. */
  fill: number;
};

/**
 * The end-of-run profile. Bars are drawn against the larger of the strong-run mark and the
 * best game in this run, so a strong game doesn't pin at a full bar and hide which game was
 * the weak one. `mark` is where the strong-run line sits (0 to 1), or null when no game
 * passed it.
 */
export function batteryBreakdown(
  games: readonly BatteryGameSpec[],
  results: readonly BatteryResult[],
): { total: number; rows: BreakdownRow[]; mark: number | null } {
  const rows = results.flatMap((result) => {
    const spec = games.find((game) => game.key === result.key);
    if (!spec) return [];
    return [{ ...result, spec, share: Math.round((result.points / spec.maxPoints) * 100) }];
  });
  const peak = Math.max(100, ...rows.map((row) => row.share));
  return {
    total: results.reduce((sum, result) => sum + result.points, 0),
    rows: rows.map(({ spec, share, ...result }) => ({
      ...result,
      name: spec.name,
      maxPoints: spec.maxPoints,
      measures: spec.measures,
      fill: share / peak,
    })),
    mark: peak > 100 ? 100 / peak : null,
  };
}

/* ------------------------------------------------------------------ Number Box */

export type NumberBoxOperator = '+' | '-' | '*' | '/' | '(' | ')';

/** One keypad tap: a number tile (by its index in the puzzle) or an operator or bracket. */
export type NumberBoxToken = { kind: 'number'; tile: number } | { kind: 'op'; op: NumberBoxOperator };

const SHOWN: Record<NumberBoxOperator, string> = { '+': '+', '-': '−', '*': '×', '/': '÷', '(': '(', ')': ')' };

/** The expression as the site's parser reads it. */
export function numberBoxSource(tokens: readonly NumberBoxToken[], numbers: readonly number[]): string {
  return tokens.map((token) => (token.kind === 'number' ? String(numbers[token.tile]) : token.op)).join(' ');
}

/** The expression as the player sees it, with proper signs. */
export function numberBoxDisplay(tokens: readonly NumberBoxToken[], numbers: readonly number[]): string {
  return tokens
    .map((token) => (token.kind === 'number' ? String(numbers[token.tile]) : SHOWN[token.op]))
    .join(' ')
    .replace(/\( /g, '(')
    .replace(/ \)/g, ')');
}

/**
 * Whether a number tile can be tapped next. Two numbers side by side would read as one
 * ("3 5" is 35), so a number can't follow a number or a closing bracket, and each tile
 * is used once.
 */
export function canTapNumber(tokens: readonly NumberBoxToken[], tile: number): boolean {
  if (tokens.some((token) => token.kind === 'number' && token.tile === tile)) return false;
  const last = tokens.at(-1);
  return !last || (last.kind === 'op' && last.op !== ')');
}

export type NumberBoxCheck = { ok: true } | { ok: false; message: string };

/** The site's check: every number used exactly once, an expression it can read, and the target hit. */
export function checkNumberBox(entry: string, puzzle: NumberBoxPuzzle): NumberBoxCheck {
  const used = entry.match(/\d+/g)?.map(Number) ?? [];
  const wanted = [...puzzle.numbers].sort((a, b) => a - b);
  const got = [...used].sort((a, b) => a - b);
  if (wanted.length !== got.length || wanted.some((value, i) => value !== got[i])) {
    return { ok: false, message: 'Use each of the four numbers exactly once.' };
  }
  let value: number;
  try {
    value = evaluateExpression(entry);
  } catch {
    return { ok: false, message: 'That is not an expression this can read.' };
  }
  if (Math.abs(value - puzzle.target) > 1e-9) {
    return { ok: false, message: `That comes to ${Math.round(value * 100) / 100}.` };
  }
  return { ok: true };
}

/** As on the site: the first two puzzles are easy, then they are hard. A skip deals an easy one. */
export function numberBoxDifficulty(solvedBefore: number): 'easy' | 'hard' {
  return solvedBefore >= 1 ? 'hard' : 'easy';
}

/* -------------------------------------------------------- The motor games' tuning */

/** Balloon: the drawn size in points after `pumps` pumps. */
export function balloonSize(pumps: number): number {
  return 40 + pumps * 7;
}

/** Indicator: the random wait before the dial turns green, 0.7 to 2.5 seconds. */
export function indicatorWait(random: () => number = Math.random): number {
  return 700 + random() * 1800;
}

/** Activate: how long the marker takes to reach the line, 1.4 to 3 seconds. */
export function activateDuration(random: () => number = Math.random): number {
  return 1400 + random() * 1600;
}

/** Activate: the marker is gone for the last third of the run in. */
export const ACTIVATE_HIDE_AT = 0.66;
/** Activate: the round is lost once the marker would be this far along. */
export const ACTIVATE_TOO_LATE_AT = 1.3;

/** Activate: three bands, so a near miss still scores and a wild guess does not. */
export function activatePoints(errorMs: number): number {
  const error = Math.abs(errorMs);
  return error < 80 ? ACTIVATE_POINTS_PER_ROUND : error < 200 ? 2 : error < 400 ? 1 : 0;
}

/** How long each trial of the three response tasks shows, in ms. */
export const TRIAL_INTERVAL_MS = { collect: 2000, connect: 1600, synchronise: 1100 } as const;

/** Trial counts, for the copy. */
export const TRIAL_COUNTS = { collect: NBACK_TRIALS, connect: CONNECT_TRIALS, synchronise: SUSTAINED_TRIALS } as const;
