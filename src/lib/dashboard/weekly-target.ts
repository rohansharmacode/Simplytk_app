import { parseFocus } from './focus';

/**
 * The weekly target on simplytk.com's Progress page ("This week": applications to send this
 * week, then "2 of 3 sent"). Set with POST /api/app/progress/target. The site keeps it on
 * the student's focus, so a student with no focus yet has nowhere to keep one.
 */

/** The statuses that count as sent, as on the site's journey page. */
const SENT = new Set(['applied', 'online_test', 'interview', 'offer', 'rejected']);

function day(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** The Monday of `now`'s week, as YYYY-MM-DD in the phone's zone (the site's startOfWeek). */
export function startOfWeek(now: Date = new Date()): string {
  const monday = new Date(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return day(monday);
}

/** Applications sent this week: past "not started" and changed since Monday. */
export function sentThisWeek(
  applications: readonly { status: string | null; updated_at: string | null }[],
  now: Date = new Date(),
): number {
  const weekStart = startOfWeek(now);
  return applications.filter((row) => row.status !== null && SENT.has(row.status) && (row.updated_at ?? '') >= weekStart).length;
}

/** The weekly target held on the site's focus: undefined with no focus, null with none picked. */
export function weeklyTargetOf(focus: unknown): number | null | undefined {
  const parsed = parseFocus(focus);
  return parsed ? parsed.weeklyTarget : undefined;
}

/** The line under the bar: how far through the week's target. */
export function targetLine(sent: number, target: number): string {
  if (sent >= target) return 'Target hit for this week.';
  const left = target - sent;
  return `${left} more to send this week.`;
}
