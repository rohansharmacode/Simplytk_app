import { PROBABILITY_STANDARD, type ProbabilityMode } from './site/probability-modes';

/**
 * The run logic the native Probability, Probability (Hard) and Logical Statements drills
 * share, kept pure so it can be tested: one question at a time, no going back, a pick or a
 * skip moves on, and every miss is kept for the review at the end. It follows the site's
 * components (probability-drill.tsx, logic-statements-drill.tsx) step for step.
 */

/** A question the player did not get, kept so the run can be reviewed once it is over. */
export type MissedItem<T> = {
  item: T;
  /** The option picked, or null for a skip or a timeout. */
  picked: string | null;
  /** The question's own clock ran out before anything was picked (Probability (Hard)). */
  expired: boolean;
};

export type QuizRun<T> = {
  items: readonly T[];
  /** The question on screen, 0-based. Equal to the item count once the run is over. */
  index: number;
  /** The option picked on the question on screen, while its answer shows. */
  picked: string | null;
  correct: number;
  wrong: number;
  skipped: number;
  missed: MissedItem<T>[];
};

export function startQuizRun<T>(items: readonly T[]): QuizRun<T> {
  return { items, index: 0, picked: null, correct: 0, wrong: 0, skipped: 0, missed: [] };
}

export function currentItem<T>(run: QuizRun<T>): T | undefined {
  return run.items[run.index];
}

/** Every question has been answered, skipped or timed out. */
export function isRunOver<T>(run: QuizRun<T>): boolean {
  return run.index >= run.items.length;
}

/**
 * Marks a pick on the question on screen. The question stays on screen (so a drill can
 * show the right option for a moment) until `advanceQuiz`. A second pick is ignored.
 */
export function pickQuizAnswer<T>(run: QuizRun<T>, option: string, answerOf: (item: T) => string): QuizRun<T> {
  const item = currentItem(run);
  if (item === undefined || run.picked !== null) return run;
  const right = option === answerOf(item);
  return {
    ...run,
    picked: option,
    correct: run.correct + (right ? 1 : 0),
    wrong: run.wrong + (right ? 0 : 1),
    missed: right ? run.missed : [...run.missed, { item, picked: option, expired: false }],
  };
}

/** Moves on to the next question. */
export function advanceQuiz<T>(run: QuizRun<T>): QuizRun<T> {
  if (isRunOver(run)) return run;
  return { ...run, index: run.index + 1, picked: null };
}

/** Skips the question on screen. Not while a pick is showing. */
export function skipQuiz<T>(run: QuizRun<T>): QuizRun<T> {
  const item = currentItem(run);
  if (item === undefined || run.picked !== null) return run;
  return {
    ...run,
    index: run.index + 1,
    skipped: run.skipped + 1,
    missed: [...run.missed, { item, picked: null, expired: false }],
  };
}

/**
 * The question on screen ran out of time, and `count - 1` more after it while the app was
 * away: each is skipped for the player and marked as timed out, as the site does.
 */
export function expireQuiz<T>(run: QuizRun<T>, count: number): QuizRun<T> {
  let next = { ...run, picked: null, missed: [...run.missed] };
  for (let n = 0; n < count; n += 1) {
    const item = currentItem(next);
    if (item === undefined) break;
    next.missed.push({ item, picked: null, expired: true });
    next = { ...next, index: next.index + 1, skipped: next.skipped + 1 };
  }
  return next;
}

/**
 * How many question clocks have run out by `now`, for a clock that ended at `deadline`.
 * The phone suspends timers in the background, so a late tick may cover several questions.
 */
export function questionsExpired(deadline: number, now: number, clockMs: number): number {
  return 1 + Math.floor(Math.max(0, now - deadline) / clockMs);
}

/** Right less wrong, floored at zero once at the end, as the site scores it. */
export function probabilityScore(run: Pick<QuizRun<unknown>, 'correct' | 'wrong'>): number {
  return Math.max(0, run.correct - run.wrong);
}

/** Whole seconds left before `deadline`, never below zero. */
export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** "6:00", "1:30", "0:09". */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** How long a pick's colours show before the next probability question (site: 550 ms). */
export const PROBABILITY_REVEAL_MS = 550;

/**
 * Bests are kept apart for runs under exam conditions, so the result can show the gap
 * between the closed-book and open-book bests, as the site does with its own records.
 */
export function bestVariant(exam: boolean): 'exam' | 'best' {
  return exam ? 'exam' : 'best';
}

/** The setup copy for each mode, from the site's route and lobby. */
export function probabilityCopy(mode: ProbabilityMode = PROBABILITY_STANDARD): {
  intro: string;
  rules: string[];
} {
  if (mode.clock.kind === 'question') {
    const { questions, seconds } = mode.clock;
    return {
      intro: `The hard round's format: ${questions} questions, ${seconds} seconds each, pick the closest of five round values. No feedback until the end, then the fast route to every question you missed.`,
      rules: [
        `${questions} questions, each on its own ${seconds} second clock. No going back. Right +1, wrong -1, skip 0.`,
        'When a clock runs out, that question is skipped for you.',
        'Coin pairings, grid escapes, martingales, stopping rolls, gambler’s ruin, runs, coupon collecting and Bayes.',
        'The options are round and far apart, so estimate and pick the closest: 0.31 is 0.3.',
        'Up to 45 minutes; most finish in fifteen to twenty.',
      ],
    };
  }
  return {
    intro: 'Timed five-option probability, where a wrong answer costs a point.',
    rules: [
      `${mode.clock.seconds / 60} minutes of probability. No going back. Right +1, wrong -1, skip 0.`,
      'Guessing at random loses marks on average, so skip a question you can’t narrow down.',
      'Cards and dice, Bayes, birthdays, gambler’s ruin, runs, rerolls, coupons and hats. Wrong options are common mistakes.',
      'The fast route to every miss is shown at the end.',
    ],
  };
}
