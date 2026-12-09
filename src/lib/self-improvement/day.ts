/**
 * What "today" means for the daily log.
 *
 * The rest of the site counts days in UTC, which is right for a leaderboard
 * that has to be the same day for everyone at the same instant. It is wrong
 * here. A diary and a habit tracker are about the user's own day: somebody
 * writing at 00:30 on a June night in London is on UTC 23:30 the day before,
 * and filing that under yesterday makes the product feel broken in the exact
 * moment somebody trusted it with something personal.
 *
 * So the client sends its local calendar day and the server range checks it.
 * The server cannot know the caller's timezone, and asking the browser is not
 * evidence, so the check is a window rather than an equality: any real timezone
 * is somewhere between UTC-12 and UTC+14, so a genuine local day is always
 * within one day of the UTC day.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The caller's local calendar day as YYYY-MM-DD. */
export function localDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** The UTC calendar day as YYYY-MM-DD, which is what the server knows. */
export function utcDayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** The day key `offset` days from `day`. Negative goes back. */
export function shiftDay(day: string, offset: number): string {
  return utcDayKey(new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS));
}

/**
 * A real calendar day, not just something shaped like one.
 *
 * The regex alone accepts 2026-02-31 and 2026-99-99, which reach Postgres as an
 * invalid date and come back as an unhelpful save failure, so the round trip
 * through Date is the actual check.
 */
export function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && utcDayKey(parsed) === day;
}

/** The last `count` days ending at `day`, oldest first. */
export function recentDays(day: string, count: number): string[] {
  const days: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) days.push(shiftDay(day, -offset));
  return days;
}

/**
 * How far back the log accepts a write.
 *
 * Backfilling matters: people remember on Tuesday that they went for a run on
 * Sunday, and a tracker that refuses to record it teaches them the record is
 * wrong, at which point they stop looking at it. A fortnight is long enough to
 * catch up after a bad week and short enough that nobody is reconstructing a
 * fictional history from memory.
 */
export const BACKFILL_DAYS = 14;

/** A year of diary history is editable, which is plenty for fixing a typo. */
export const DIARY_EDIT_DAYS = 365;

export interface DayWindow {
  /** Server side UTC day, the only day the server can establish for itself. */
  utcToday: string;
  /** How many days before today a write is still accepted. */
  backDays: number;
}

/**
 * Validate a client supplied local day.
 *
 * Returns the day when it is acceptable and throws a message meant to be shown
 * to the user otherwise, matching how the rest of the server functions here
 * report problems.
 */
export function assertLoggableDay(day: string, window: DayWindow): string {
  if (!isRealDay(day)) throw new Error("Pick a real date.");
  // One day either side of the UTC day covers every timezone on earth, so a
  // genuine local "today" always passes and a hand-crafted future date does
  // not.
  const latest = shiftDay(window.utcToday, 1);
  if (day > latest) throw new Error("You cannot log a day that has not happened yet.");
  const earliest = shiftDay(window.utcToday, -window.backDays);
  if (day < earliest) throw new Error("That day is too far back to change.");
  return day;
}
