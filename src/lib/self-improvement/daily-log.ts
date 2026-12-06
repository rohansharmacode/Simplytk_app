/**
 * The habit tracker and the diary as the app keeps them on the device. The rules are the
 * website's (src/lib/self-improvement/daily-log.functions.ts on simplytk.com): the same caps,
 * windows, validation and messages, the same linked-habit ticking, so the two read alike.
 *
 * Linked habits: the app can tick a habit from the diary (kept here) and from applications
 * marked as applied (read from the website's `applications` table, which the signed-in
 * student can read). OA prep sessions are counted by the website's server only, so the app
 * offers that one as a habit you tick yourself.
 */

import { assertLoggableDay, BACKFILL_DAYS, DIARY_EDIT_DAYS, isRealDay, recentDays } from './day';
import { assertValidBody, isValidMood, previewOf, type DiaryEntry, type DiarySummary } from './diary';
import {
  cleanHabitName,
  DEFAULT_WEIGHT,
  isHabitCategory,
  isLinkedSource,
  isValidHabitName,
  maskFromDays,
  MAX_HABITS,
  normaliseLinkedCount,
  normaliseTarget,
  normaliseWeight,
  plannedDaysPerWeek,
  type DayStatus,
  type Habit,
  type HabitCategory,
  type HabitWithDays,
  type LinkedSource,
} from './habits';

/** The linked sources the app can count by itself. */
export const APP_LINKED_SOURCES: LinkedSource[] = ['applications', 'diary'];

/** Days back a linked habit is ticked from its source, as on the website. */
export const LINKED_SYNC_DAYS = 7;

/** Diary days listed, as on the website. */
export const MAX_DIARY_ENTRIES = 200;

export interface Checkin {
  habitId: string;
  day: string;
  status: 'done' | 'skipped';
}

export interface DailyLog {
  habits: Habit[];
  checkins: Checkin[];
  diary: DiaryEntry[];
}

export const EMPTY_DAILY_LOG: DailyLog = { habits: [], checkins: [], diary: [] };

export interface HabitInput {
  name: string;
  targetPerWeek: number;
  category?: string;
  weight?: number;
  /** Weekdays, 0 Sunday to 6 Saturday. Empty means a weekly count. */
  scheduleDays?: number[];
  linkedSource?: string | null;
  linkedCount?: number;
}

// ---------------------------------------------------------------------------
// Reading what was stored
// ---------------------------------------------------------------------------

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function parseHabit(value: unknown): Habit | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || !isValidHabitName(str(row.name))) return null;
  const linkedSource = isLinkedSource(row.linkedSource) ? row.linkedSource : null;
  const scheduleMask = maskFromDays(
    Array.from({ length: 7 }, (_, day) => day).filter((day) => (Number(row.scheduleMask) & (1 << day)) !== 0),
  );
  return {
    id: row.id,
    name: cleanHabitName(str(row.name)),
    targetPerWeek: scheduleMask > 0 ? plannedDaysPerWeek(scheduleMask) : normaliseTarget(Number(row.targetPerWeek)),
    category: (isHabitCategory(row.category) ? row.category : 'other') as HabitCategory,
    weight: normaliseWeight(Number(row.weight ?? DEFAULT_WEIGHT)),
    scheduleMask,
    linkedSource,
    linkedCount: normaliseLinkedCount(Number(row.linkedCount ?? 1), linkedSource),
    sortOrder: Number.isFinite(Number(row.sortOrder)) ? Number(row.sortOrder) : 0,
    archivedAt: typeof row.archivedAt === 'string' ? row.archivedAt : null,
    createdAt: str(row.createdAt, new Date(0).toISOString()),
  };
}

function parseCheckin(value: unknown): Checkin | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.habitId !== 'string' || typeof row.day !== 'string' || !isRealDay(row.day)) return null;
  if (row.status !== 'done' && row.status !== 'skipped') return null;
  return { habitId: row.habitId, day: row.day, status: row.status };
}

export function parseDiary(value: unknown): DiaryEntry | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.day !== 'string' || !isRealDay(row.day)) return null;
  if (typeof row.body !== 'string' || row.body.trim() === '') return null;
  const mood = row.mood === null || row.mood === undefined ? null : Number(row.mood);
  return {
    id: row.id,
    day: row.day,
    body: row.body,
    mood: mood !== null && isValidMood(mood) ? mood : null,
    updatedAt: str(row.updatedAt, new Date(0).toISOString()),
  };
}

function list<T>(value: unknown, parse: (row: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(parse).filter((row): row is T => row !== null) : [];
}

export function parseDailyLog(raw: unknown): DailyLog {
  if (!raw || typeof raw !== 'object') return EMPTY_DAILY_LOG;
  const value = raw as Record<string, unknown>;
  return {
    habits: list(value.habits, parseHabit),
    checkins: list(value.checkins, parseCheckin),
    diary: list(value.diary, parseDiary),
  };
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

/** Validate and clamp every habit field, as the website's habitFields does. */
export function habitFields(input: HabitInput) {
  const name = cleanHabitName(String(input.name ?? ''));
  if (!isValidHabitName(name)) throw new Error('Give the habit a name, up to 60 characters.');
  const scheduleMask = maskFromDays(Array.isArray(input.scheduleDays) ? input.scheduleDays : []);
  const targetPerWeek = scheduleMask > 0 ? plannedDaysPerWeek(scheduleMask) : normaliseTarget(Number(input.targetPerWeek));
  const linkedSource = isLinkedSource(input.linkedSource) ? input.linkedSource : null;
  return {
    name,
    targetPerWeek,
    category: (isHabitCategory(input.category) ? input.category : 'other') as HabitCategory,
    weight: normaliseWeight(Number(input.weight ?? DEFAULT_WEIGHT)),
    scheduleMask,
    linkedSource,
    linkedCount: normaliseLinkedCount(Number(input.linkedCount ?? 1), linkedSource),
  };
}

/** Habits still on the list, in the order they were added. */
export function liveHabits(log: DailyLog): Habit[] {
  return log.habits
    .filter((habit) => habit.archivedAt === null)
    .sort((a, b) => a.sortOrder - b.sortOrder || (a.createdAt < b.createdAt ? -1 : 1));
}

export function createHabit(log: DailyLog, input: HabitInput, id: string, now: Date): DailyLog {
  const fields = habitFields(input);
  const count = liveHabits(log).length;
  if (count >= MAX_HABITS) {
    throw new Error(
      `You are tracking ${MAX_HABITS} habits, which is the limit. Archive one you have finished with first.`,
    );
  }
  const habit: Habit = { id, ...fields, sortOrder: count, archivedAt: null, createdAt: now.toISOString() };
  return { ...log, habits: [...log.habits, habit] };
}

export function updateHabit(log: DailyLog, id: string, input: HabitInput): DailyLog {
  const fields = habitFields(input);
  if (!liveHabits(log).some((habit) => habit.id === id)) throw new Error('That habit is not on your list.');
  return { ...log, habits: log.habits.map((habit) => (habit.id === id ? { ...habit, ...fields } : habit)) };
}

/** Takes a habit off the list and keeps its history, as the website does. */
export function archiveHabit(log: DailyLog, id: string, now: Date): DailyLog {
  return {
    ...log,
    habits: log.habits.map((habit) => (habit.id === id ? { ...habit, archivedAt: now.toISOString() } : habit)),
  };
}

/**
 * Set a day to done, skipped or nothing. Only days in the fortnight's backfill window can
 * change, with the website's messages. `utcToday` is today's UTC day.
 */
export function setCheckin(log: DailyLog, habitId: string, day: string, status: DayStatus, utcToday: string): DailyLog {
  assertLoggableDay(day, { utcToday, backDays: BACKFILL_DAYS });
  if (!liveHabits(log).some((habit) => habit.id === habitId)) throw new Error('That habit is not on your list.');
  const rest = log.checkins.filter((checkin) => !(checkin.habitId === habitId && checkin.day === day));
  return { ...log, checkins: status === 'none' ? rest : [...rest, { habitId, day, status }] };
}

/** How many of a linked thing happened on each day, by source. */
export type LinkedCounts = Partial<Record<LinkedSource, Map<string, number>>>;

/** Diary entries per day, for the diary-linked habits. */
export function diaryCounts(log: DailyLog): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of log.diary) counts.set(entry.day, 1);
  return counts;
}

/**
 * Tick linked habits from their sources over the last week. Only adds: a day that already
 * has a tick or a skip is left as it is, so a deliberate skip is never overwritten. Returns
 * the same log when there is nothing to add.
 */
export function syncLinkedHabits(log: DailyLog, counts: LinkedCounts, today: string): DailyLog {
  const days = recentDays(today, LINKED_SYNC_DAYS);
  const added: Checkin[] = [];
  for (const habit of liveHabits(log)) {
    if (!habit.linkedSource) continue;
    const source = counts[habit.linkedSource];
    if (!source) continue;
    const existing = new Set(log.checkins.filter((c) => c.habitId === habit.id).map((c) => c.day));
    for (const day of days) {
      if (existing.has(day)) continue;
      if ((source.get(day) ?? 0) < habit.linkedCount) continue;
      added.push({ habitId: habit.id, day, status: 'done' });
    }
  }
  return added.length ? { ...log, checkins: [...log.checkins, ...added] } : log;
}

/** Live habits with the days they were ticked or skipped, which is what the tracker draws. */
export function habitsWithDays(log: DailyLog, counts: LinkedCounts, today: string): HabitWithDays[] {
  return liveHabits(log).map((habit) => {
    const own = log.checkins.filter((checkin) => checkin.habitId === habit.id);
    const source = habit.linkedSource ? counts[habit.linkedSource] : undefined;
    return {
      ...habit,
      days: own.filter((c) => c.status === 'done').map((c) => c.day),
      skipped: own.filter((c) => c.status === 'skipped').map((c) => c.day),
      linkedToday: habit.linkedSource ? (source?.get(today) ?? 0) : null,
    };
  });
}

// ---------------------------------------------------------------------------
// Diary
// ---------------------------------------------------------------------------

export function diaryEntry(log: DailyLog, day: string): DiaryEntry | null {
  return log.diary.find((entry) => entry.day === day) ?? null;
}

/** The earlier list: one preview per day, newest first. */
export function diarySummaries(log: DailyLog): DiarySummary[] {
  return [...log.diary]
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
    .slice(0, MAX_DIARY_ENTRIES)
    .map((entry) => ({
      id: entry.id,
      day: entry.day,
      preview: previewOf(entry.body),
      mood: entry.mood,
      updatedAt: entry.updatedAt,
    }));
}

/** Write or rewrite the entry for a day: one entry a day, a year back at most. */
export function saveDiaryEntry(
  log: DailyLog,
  input: { day: string; body: string; mood: number | null },
  id: string,
  now: Date,
  utcToday: string,
): DailyLog {
  const day = assertLoggableDay(input.day, { utcToday, backDays: DIARY_EDIT_DAYS });
  const body = assertValidBody(input.body);
  const mood = input.mood === null || input.mood === undefined ? null : Number(input.mood);
  if (mood !== null && !isValidMood(mood)) throw new Error('Pick a mood from the five offered.');
  const existing = diaryEntry(log, day);
  const entry: DiaryEntry = { id: existing?.id ?? id, day, body, mood, updatedAt: now.toISOString() };
  return { ...log, diary: [...log.diary.filter((row) => row.day !== day), entry] };
}

export function deleteDiaryEntry(log: DailyLog, day: string): DailyLog {
  return { ...log, diary: log.diary.filter((entry) => entry.day !== day) };
}

/**
 * Applications marked as applied on each day, from the student's application tracker: the
 * day it was stamped as applied, or for older rows with no stamp, the local day the row was
 * last changed while applied (the website's rule).
 */
export function applicationCounts(
  rows: { applied_on: string | null; status: string | null; updated_at: string | null }[],
  localDayOf: (iso: string) => string,
): Map<string, number> {
  const counts = new Map<string, number>();
  const bump = (day: string) => counts.set(day, (counts.get(day) ?? 0) + 1);
  for (const row of rows) {
    if (typeof row.applied_on === 'string') bump(row.applied_on);
    else if (row.status === 'applied' && typeof row.updated_at === 'string' && !Number.isNaN(Date.parse(row.updated_at))) {
      bump(localDayOf(row.updated_at));
    }
  }
  return counts;
}
