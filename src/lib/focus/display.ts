/**
 * The focus timer screen's wording and settings, ported from simplytk.com's timer card and
 * insights (src/components/focus-timer/*), kept free of React so they can be tested.
 */

import {
  clampGoal,
  clampLength,
  DEFAULT_LENGTH_MINUTES,
  formatMinutes,
  LABEL_SUGGESTIONS,
  MAX_GOAL_MINUTES,
  MAX_LABEL_LENGTH,
  MIN_GOAL_MINUTES,
  type FocusSession,
} from '@/lib/focus/focus-timer';

/** What became of the last timer, for the line under the clock. */
export type TimerOutcome =
  | { kind: 'finished'; session: FocusSession }
  | { kind: 'early'; session: FocusSession }
  | { kind: 'too-short' }
  | { kind: 'discarded' };

/** What happened to the last timer, in a few words under the clock. */
export function outcomeText(outcome: TimerOutcome | null): string {
  if (!outcome) return '';
  if (outcome.kind === 'finished' || outcome.kind === 'early') {
    return `${formatMinutes(outcome.session.minutes)} logged`;
  }
  if (outcome.kind === 'too-short') return 'Under a minute, not logged';
  return 'Discarded';
}

/* ------------------------------------------------------------------ */
/* The length                                                           */
/* ------------------------------------------------------------------ */

/** The website's dial: five minute steps, five minutes to two hours. */
export const LENGTH_STEP = 5;
export const LENGTH_MIN = 5;
export const LENGTH_MAX = 120;

/** A length held to the dial's range and steps. */
export function snapLength(minutes: number): number {
  const stepped = Math.round(minutes / LENGTH_STEP) * LENGTH_STEP;
  return Math.min(LENGTH_MAX, Math.max(LENGTH_MIN, stepped));
}

/** One step up (1) or down (-1) from `minutes`. */
export function stepLength(minutes: number, direction: 1 | -1): number {
  return snapLength(minutes + direction * LENGTH_STEP);
}

/** The last label and length chosen, offered again next time. */
export interface TimerSetup {
  label: string;
  minutes: number;
}

export function parseSetup(text: string | null | undefined): TimerSetup {
  const fallback: TimerSetup = { label: '', minutes: DEFAULT_LENGTH_MINUTES };
  if (!text) return fallback;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null) return fallback;
    const raw = value as Record<string, unknown>;
    return {
      label: typeof raw.label === 'string' ? raw.label.slice(0, MAX_LABEL_LENGTH) : '',
      minutes: snapLength(clampLength(raw.minutes)),
    };
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ */
/* The daily goal                                                       */
/* ------------------------------------------------------------------ */

/**
 * One step of the goal stepper. The website takes a typed number from 10 to 600; a stepper
 * that moved five minutes at a time would take a hundred taps to get there, so the step
 * grows with the goal: 5 minutes up to an hour, 15 up to three hours, then 30.
 */
export function stepGoal(minutes: number, direction: 1 | -1): number {
  const current = clampGoal(minutes);
  const stepAt = (value: number) => (value < 60 ? 5 : value < 180 ? 15 : 30);
  // Going down from a boundary uses the smaller step below it, so 60 goes to 55, not 45.
  const step = direction === 1 ? stepAt(current) : stepAt(current - 1);
  const moved = current + direction * step;
  // Land on the step's grid, so 62 (set on the website) goes up to 75, not 77.
  const snapped = direction === 1 ? Math.floor(moved / step) * step : Math.ceil(moved / step) * step;
  return Math.min(MAX_GOAL_MINUTES, Math.max(MIN_GOAL_MINUTES, snapped));
}

/* ------------------------------------------------------------------ */
/* Labels                                                               */
/* ------------------------------------------------------------------ */

/** The most recent distinct labels, newest first, as written most recently. */
export function recentLabels(sessions: FocusSession[], max = 6): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const session of sessions) {
    const key = session.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(session.label);
    if (labels.length === max) break;
  }
  return labels;
}

/** Recent labels first, then the subjects and careers labels, each once. */
export function labelSuggestions(recent: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of [...recent, ...LABEL_SUGGESTIONS]) {
    const key = entry.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Dates                                                                */
/* ------------------------------------------------------------------ */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** A day key as "Tue 1 Dec" (or "1 Dec"). Read as UTC, since the key is already local. */
export function formatDay(day: string, withWeekday = true): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  const dayMonth = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
  return withWeekday ? `${WEEKDAYS[date.getUTCDay()]} ${dayMonth}` : dayMonth;
}

/** "Mo" to "Su", for the head of the 28-day grid. */
export function weekdayLetters(day: string): string {
  return WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()].slice(0, 2);
}

/** The full weekday name, for screen readers. */
export function weekdayName(day: string): string {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[new Date(`${day}T00:00:00Z`).getUTCDay()];
}

/** The phone's local time of a start, as 24-hour "14:05". */
export function formatTime(startedAt: string): string {
  const date = new Date(startedAt);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "Tue 1 Dec, 14:05": when a session started. */
export function sessionWhen(session: FocusSession): string {
  const time = formatTime(session.startedAt);
  return time ? `${formatDay(session.day)}, ${time}` : formatDay(session.day);
}
