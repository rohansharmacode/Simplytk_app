/**
 * The habit tracker and the diary on simplytk.com (/api/app/habits and /api/app/diary), and
 * the one-off upload of what the phone kept before those routes existed. Pure: the screens'
 * hook (src/hooks/use-daily-log-sync.ts) does the calls.
 *
 * The rules:
 * - Signed in and the route live: the site's copy is the one shown and changed.
 * - Signed out, the route missing, or the site out of reach: the phone's copy, as before.
 * - The first time the site answers with no habits (or no diary entries) while the phone
 *   has some, the phone's are uploaded once. The phone's copy is never deleted.
 */

import type { SiteHabitInput } from '../site-api';
import { parseHabit, liveHabits, type Checkin, type DailyLog } from './daily-log';
import { assertLoggableDay, BACKFILL_DAYS, DIARY_EDIT_DAYS, isRealDay } from './day';
import type { DiaryEntry } from './diary';
import { daysFromMask, type DayStatus, type Habit, type HabitWithDays } from './habits';

// ---------------------------------------------------------------------------
// Reading the site's answer
// ---------------------------------------------------------------------------

function days(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((day): day is string => typeof day === 'string' && isRealDay(day)) : [];
}

/** The site's habits as the tracker draws them; a row that doesn't read is left out. */
export function parseSiteHabits(raw: unknown): HabitWithDays[] {
  if (!Array.isArray(raw)) return [];
  const habits: HabitWithDays[] = [];
  for (const row of raw) {
    const habit = parseHabit(row);
    if (!habit || habit.archivedAt !== null) continue;
    const value = row as Record<string, unknown>;
    const linkedToday = Number(value.linkedToday);
    habits.push({
      ...habit,
      days: days(value.days),
      skipped: days(value.skipped),
      linkedToday: habit.linkedSource ? (Number.isFinite(linkedToday) ? linkedToday : 0) : null,
    });
  }
  return habits.sort((a, b) => a.sortOrder - b.sortOrder || (a.createdAt < b.createdAt ? -1 : 1));
}

/** What a tap on a day cell shows straight away, before the site answers. */
export function withCheckin(list: HabitWithDays[], habitId: string, day: string, status: DayStatus): HabitWithDays[] {
  return list.map((habit) => {
    if (habit.id !== habitId) return habit;
    const done = habit.days.filter((d) => d !== day);
    const skipped = habit.skipped.filter((d) => d !== day);
    if (status === 'done') done.push(day);
    if (status === 'skipped') skipped.push(day);
    return { ...habit, days: done, skipped };
  });
}

/** A phone habit as the site's form sends it. */
export function siteHabitInput(habit: Habit): SiteHabitInput {
  return {
    name: habit.name,
    targetPerWeek: habit.targetPerWeek,
    category: habit.category,
    weight: habit.weight,
    scheduleDays: daysFromMask(habit.scheduleMask),
    linkedSource: habit.linkedSource,
    linkedCount: habit.linkedCount,
  };
}

// ---------------------------------------------------------------------------
// The one-off upload
// ---------------------------------------------------------------------------

/**
 * How far the upload of the phone's log has got, kept on the phone per account.
 * `pending`: not decided. `uploading`: the site had none, so the phone's are going up (a
 * run cut short carries on next time, whatever the site has by then). `done`: never again.
 */
export type UploadPhase = 'pending' | 'uploading' | 'done';

export interface UploadState {
  habits: UploadPhase;
  /** Phone habit id to the site's id, for each habit already added. */
  created: Record<string, string>;
  /** Phone habit ids whose days have gone up too. */
  ticked: string[];
  diary: UploadPhase;
  /** Diary days already written to the site. */
  diaryDays: string[];
}

export const EMPTY_UPLOAD: UploadState = { habits: 'pending', created: {}, ticked: [], diary: 'pending', diaryDays: [] };

function phase(value: unknown): UploadPhase {
  return value === 'uploading' || value === 'done' ? value : 'pending';
}

export function parseUploadState(raw: unknown): UploadState {
  if (!raw || typeof raw !== 'object') return EMPTY_UPLOAD;
  const value = raw as Record<string, unknown>;
  const created: Record<string, string> = {};
  if (value.created && typeof value.created === 'object') {
    for (const [key, id] of Object.entries(value.created as Record<string, unknown>)) {
      if (typeof id === 'string') created[key] = id;
    }
  }
  const strings = (list: unknown) => (Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []);
  return {
    habits: phase(value.habits),
    created,
    ticked: strings(value.ticked),
    diary: phase(value.diary),
    diaryDays: strings(value.diaryDays),
  };
}

/**
 * What to do with the phone's habits once the site has answered: `upload` (start or carry
 * on), `done` (the site already has the student's habits, so nothing goes up) or `wait`
 * (neither side has any yet; ask again next time).
 */
export function habitUploadStep(state: UploadState, siteCount: number, log: DailyLog): 'upload' | 'done' | 'wait' {
  if (state.habits === 'done') return 'done';
  if (state.habits === 'uploading') return 'upload';
  if (siteCount > 0) return 'done';
  return liveHabits(log).length > 0 ? 'upload' : 'wait';
}

/** The same for the diary. */
export function diaryUploadStep(state: UploadState, siteCount: number, log: DailyLog): 'upload' | 'done' | 'wait' {
  if (state.diary === 'done') return 'done';
  if (state.diary === 'uploading') return 'upload';
  if (siteCount > 0) return 'done';
  return log.diary.length > 0 ? 'upload' : 'wait';
}

function inWindow(day: string, utcToday: string, backDays: number): boolean {
  try {
    assertLoggableDay(day, { utcToday, backDays });
    return true;
  } catch {
    return false;
  }
}

/**
 * Live phone habits not on the site yet, in list order. A habit the site refused is in
 * `created` with an empty id, so it is not sent again.
 */
export function habitsToCreate(log: DailyLog, state: UploadState): Habit[] {
  return liveHabits(log).filter((habit) => !(habit.id in state.created));
}

/**
 * A habit's ticks and skips the site still takes: the fortnight it lets anyone change. A
 * linked habit's days are left out, as the site ticks those from their source itself.
 */
export function checkinsToUpload(log: DailyLog, habit: Habit, utcToday: string): Checkin[] {
  if (habit.linkedSource) return [];
  return log.checkins
    .filter((checkin) => checkin.habitId === habit.id && inWindow(checkin.day, utcToday, BACKFILL_DAYS))
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

/** Diary entries still to write to the site: the year back it accepts, oldest first. */
export function diaryToUpload(log: DailyLog, state: UploadState, utcToday: string): DiaryEntry[] {
  const sent = new Set(state.diaryDays);
  return log.diary
    .filter((entry) => !sent.has(entry.day) && inWindow(entry.day, utcToday, DIARY_EDIT_DAYS))
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}
