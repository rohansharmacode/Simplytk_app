import type { TimelineEvent } from './imperial';

/**
 * Today as an ISO day ("2026-12-06") on the phone's own clock, which is the clock the
 * student reads a deadline against. The website does the same in the browser.
 */
export function isoDay(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from one ISO day to another, negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const utc = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** Whether `today` falls inside an event's dates, its first and last day included. */
export function isOnNow(event: Pick<TimelineEvent, 'date' | 'endDate'>, today: string): boolean {
  return event.date <= today && (event.endDate ?? event.date) >= today;
}

/**
 * How far off an event is, for the next date on the hub: "Today", "Tomorrow", "In 12 days",
 * or "On now" for a test window that has started. Null once it has passed.
 */
export function countdownLabel(event: Pick<TimelineEvent, 'date' | 'endDate'>, today: string): string | null {
  if ((event.endDate ?? event.date) < today) return null;
  if (event.endDate && isOnNow(event, today)) return 'On now';
  const days = daysBetween(today, event.date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}
