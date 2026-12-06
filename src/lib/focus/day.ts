/**
 * What "today" means for the focus timer, ported from simplytk.com
 * (src/lib/self-improvement/day.ts).
 *
 * Sessions are filed under the student's own calendar day, not the UTC day: a session at
 * 00:30 on a June night in London is on UTC 23:30 the day before, and the streak has to
 * count the day the student lived. Day keys are YYYY-MM-DD and are stepped in UTC, so a
 * key moves by exactly one calendar day whatever the clocks do.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The phone's local calendar day as YYYY-MM-DD. */
export function localDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** The UTC calendar day as YYYY-MM-DD. */
export function utcDayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** The day key `offset` days from `day`. Negative goes back. */
export function shiftDay(day: string, offset: number): string {
  return utcDayKey(new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS));
}

/**
 * A real calendar day, not just something shaped like one: the regex alone accepts
 * 2026-02-31, so the round trip through Date is the actual check.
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
