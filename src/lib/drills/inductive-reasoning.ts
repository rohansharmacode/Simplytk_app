/**
 * The phone's side of Inductive Reasoning, and the bits the three shape drills share
 * (Operators, Inductive Reasoning, Figure Series): the clock, the pace guard and the result
 * lines. The game itself is the site's, vendored in site/inductive-reasoning.ts.
 */

import { describeTile, type InductiveItem } from './site/inductive-reasoning';

/** How long a pick stays on screen, lit right or wrong, before the next item: as on the site. */
export const INDUCTIVE_REVEAL_MS = 650;

/**
 * The shortest gap between two answers. The site refuses an answer closer than this to the
 * one before it, which also stops a double tap from answering the next item unseen.
 */
export const MIN_PICK_GAP_MS = 250;

/** Whether an answer at `now` is far enough from the last one, at `lastAt` (null for none). */
export function acceptsPick(lastAt: number | null, now: number): boolean {
  return lastAt === null || now - lastAt >= MIN_PICK_GAP_MS;
}

/** A run clock as m:ss, rounding up so it reads 0:00 only when time is up. */
export function formatRunClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The line under a run's score, as on the site's result card. */
export function runDetail(wrong: number, skipped: number): string {
  return `${wrong} wrong, ${skipped} skipped`;
}

/** The running tally under the board. */
export function runTally(right: number, wrong: number, skipped: number): string {
  return `${right} right, ${wrong} wrong, ${skipped} skipped`;
}

/** The review line under a missed item: what the player picked, or that they skipped it. */
export function inductiveMissLine(item: InductiveItem, picked: string | null): string {
  const tile = picked === null ? undefined : item.tiles.find((t) => t.id === picked);
  return tile ? `You picked ${describeTile(tile)}.` : 'You skipped this one.';
}

/** An item the player missed or skipped, kept for the review after the run. */
export type Miss<I> = { item: I; picked: string | null };

/** Where a run of items stands. */
export type RunTally<I> = {
  /** Items answered or skipped: the index of the next one. */
  answered: number;
  correct: number;
  wrong: number;
  skipped: number;
  missed: Miss<I>[];
};

export function emptyTally<I>(): RunTally<I> {
  return { answered: 0, correct: 0, wrong: 0, skipped: 0, missed: [] };
}

/**
 * Counts one item: `picked` is the option or tile chosen, or null for a skip. One point for
 * a right answer, nothing taken off for a wrong one or a skip, both of which go to the review.
 */
export function tallyAnswer<I>(tally: RunTally<I>, item: I, picked: string | null, right: boolean): RunTally<I> {
  const answered = tally.answered + 1;
  if (picked === null) {
    return { ...tally, answered, skipped: tally.skipped + 1, missed: [...tally.missed, { item, picked }] };
  }
  if (right) return { ...tally, answered, correct: tally.correct + 1 };
  return { ...tally, answered, wrong: tally.wrong + 1, missed: [...tally.missed, { item, picked }] };
}
