import {
  accuracy,
  dueCopy,
  LEVEL_LABELS,
  MAX_LEVEL,
  type LessonOutcome,
  type LessonProgress,
  type NodeState,
} from './engine';
import { londonDay } from './record';

/** The finish screen's line, as on the site. */
export function finishHeadline(outcome: LessonOutcome): string {
  const acc = accuracy(outcome);
  if (outcome.total > 0 && outcome.firstTimeRight === outcome.total) return 'Perfect lesson.';
  if (acc >= 0.8) return 'Lesson complete.';
  if (acc >= 0.5) return 'Done, with a few to revisit.';
  return 'Done. This one needs another pass.';
}

/** The small line under a node on the path. */
export function nodeCaption(state: NodeState, exerciseCount: number, row: LessonProgress | null, now: Date): string {
  if (state === 'locked') return '';
  if (state === 'next' || state === 'started') return `${exerciseCount} exercises`;
  if (!row) return '';
  return `${LEVEL_LABELS[Math.min(row.level, MAX_LEVEL)]} · ${dueCopy(row, now)}`;
}

/** What tapping a node does, for a screen reader. */
export function nodeLabel(title: string, state: NodeState): string {
  if (state === 'locked') return `${title}, locked`;
  return `${title}: ${state === 'next' ? 'start' : state === 'due' ? 'review' : 'practise again'}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The last seven London days, oldest first, marked when a session was finished on them. */
export function weekStrip(activeDays: string[], now: Date = new Date()) {
  const active = new Set(activeDays);
  const days: { key: string; label: string; active: boolean; today: boolean }[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = londonDay(new Date(now.getTime() - offset * DAY_MS));
    days.push({
      key,
      label: LETTERS[new Date(`${key}T00:00:00Z`).getUTCDay()],
      active: active.has(key),
      today: offset === 0,
    });
  }
  return days;
}

/** When a finished lesson comes back, shown on an empty review. */
export const REVIEW_GAPS = [
  { value: '1', label: 'day' },
  { value: '3', label: 'days' },
  { value: '7', label: 'days' },
  { value: '+', label: 'then longer' },
] as const;
