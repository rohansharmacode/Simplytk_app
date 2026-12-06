import { bankSliceForUser, type SequenceBankQuestion, type SequenceTier } from './sequence-bank';

/**
 * The app's side of the website's OA drills: the small rules the native screens need on
 * top of the copied banks (sequence-bank.ts, probability-bank.ts and the rest), kept pure
 * so they can be tested. The numbers here are the website's.
 */

/** The sprint drills' clock (the site's TIMED_GAME_SECONDS). */
export const SPRINT_SECONDS = 120;

/** Two answers closer than this are a double tap, as the site's human-pace floor reads them. */
export const MIN_ANSWER_GAP_MS = 200;

/** How many missed problems the sprint review lists, as on the site. */
export const SPRINT_REVIEW_LIMIT = 12;

/**
 * Whether an answer at `now` comes too soon after the last one at `last`. The site drops
 * such answers so a double tap on Skip never skips two problems.
 */
export function tooSoon(last: number | null, now: number): boolean {
  return last !== null && now - last < MIN_ANSWER_GAP_MS;
}

export type SprintMiss<P> = { problem: P; skipped: boolean };

/**
 * The problems a sprint did not score: every skip, then the one on screen when the clock
 * ran out. A typed sprint records no wrong attempts (the input just waits), so a problem
 * solved late is not a miss. At most twelve, as the site shows.
 */
export function sprintMisses<P>(skipped: readonly P[], onScreen: P | null): SprintMiss<P>[] {
  const misses: SprintMiss<P>[] = skipped.map((problem) => ({ problem, skipped: true }));
  if (onScreen !== null) misses.push({ problem: onScreen, skipped: false });
  return misses.slice(0, SPRINT_REVIEW_LIMIT);
}

/** Right less wrong, floored at zero once at the end, as the site and its server score it. */
export function netScore(correct: number, wrong: number): number {
  return Math.max(0, correct - wrong);
}

/**
 * How many per-question clocks have run out by `now`, given that the current one ended at
 * `deadline`. A phone that sleeps through several questions skips each of them, as the
 * site's probability (hard) drill does, rather than handing back a fresh clock.
 */
export function expiredClocks(deadline: number, now: number, clockMs: number): number {
  if (now < deadline) return 0;
  return 1 + Math.floor((now - deadline) / clockMs);
}

/** Fermi's question counts and clocks, and the one setup the site ranks. */
export const FERMI_QUESTION_CHOICES = [5, 8, 12] as const;
export const FERMI_SECOND_CHOICES = [30, 45, 60] as const;

/** The key a Fermi best is kept under: one best per setup. */
export function fermiVariant(questions: number, seconds: number): string {
  return `${questions}x${seconds}s`;
}

/**
 * Reads a Fermi bound as typed: digits with optional commas, a decimal point and an
 * exponent ("2e6"), or NaN when it is not a positive number.
 */
export function parseBound(raw: string): number {
  const cleaned = raw.replace(/[,\s_]/g, '');
  if (!/^\d*\.?\d+(e\d{1,2})?$/i.test(cleaned) && !/^\d+\.$/.test(cleaned)) return Number.NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : Number.NaN;
}

/** A Fermi answer as the site writes it: 68,000,000. */
export function formatFermiNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  const [whole, fraction] = String(value).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction ? `${grouped}.${fraction}` : grouped;
}

/**
 * A sprint's questions, in the order the site's ranked sessions serve them: a window of
 * the tier's pool in a fresh shuffled order, opening with two warm-ups in normal mode and
 * growing harder through the run (sequence-bank.ts `bankSliceForUser`). `seed` stands in
 * for the player, so each run is a new order.
 */
export function sequenceRun(tier: SequenceTier, seed: string): SequenceBankQuestion[] {
  return bankSliceForUser(seed, 0, tier);
}

/** The terms as the site prints a sequence problem: "3,  5,  8,  ?". */
export function sequenceText(terms: readonly string[]): string {
  return `${terms.join(',  ')},  ?`;
}

/**
 * Takes the next answer slot: false (and nothing changes) when the last answer was a double
 * tap ago, otherwise notes the time and returns true.
 */
export function takeTurn(last: { current: number | null }, now: number = Date.now()): boolean {
  if (tooSoon(last.current, now)) return false;
  last.current = now;
  return true;
}

/** The wall-clock time `ms` from now, for a question's deadline. */
export function deadlineIn(ms: number, now: number = Date.now()): number {
  return now + ms;
}
