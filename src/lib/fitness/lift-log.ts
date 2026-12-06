/**
 * Training log logic: turning logged sets into progress you can see.
 *
 * The estimated one-rep max is what makes a log worth keeping. A set of five at
 * 100 kg and a set of three at 105 kg are hard to compare by eye, but as
 * estimated maxes they sit on one line, so a lifter can tell whether three
 * months of work actually moved anything.
 *
 * All of that estimation is delegated to ./one-rep-max.ts rather than
 * reimplemented, so the log and the calculator can never disagree about what a
 * set is worth. That also means the log inherits the calculator's honesty: past
 * twelve reps there is no estimate, and a set logged with an RPE gets the
 * better RPE-based figure instead of the rep-only one.
 */

import { estimateFromRpe, estimateOneRepMax } from "@/lib/fitness/one-rep-max";
import { round } from "@/lib/fitness/units";

export const EXERCISES = [
  { id: "squat", label: "Back squat" },
  { id: "bench", label: "Bench press" },
  { id: "deadlift", label: "Deadlift" },
  { id: "overhead_press", label: "Overhead press" },
  { id: "barbell_row", label: "Barbell row" },
  { id: "front_squat", label: "Front squat" },
  { id: "romanian_deadlift", label: "Romanian deadlift" },
  { id: "weighted_pullup", label: "Weighted pull-up" },
  { id: "weighted_dip", label: "Weighted dip" },
  { id: "hip_thrust", label: "Hip thrust" },
] as const;

export type ExerciseId = (typeof EXERCISES)[number]["id"];

const EXERCISE_IDS = new Set<string>(EXERCISES.map((e) => e.id));

export function isExerciseId(value: string): value is ExerciseId {
  return EXERCISE_IDS.has(value);
}

export function exerciseLabel(id: string): string {
  return EXERCISES.find((e) => e.id === id)?.label ?? id;
}

export interface LiftEntry {
  id: string;
  exercise: ExerciseId;
  weightKg: number;
  reps: number;
  /** 5 to 10 in half points, or null when not recorded. */
  rpe: number | null;
  /** ISO date, YYYY-MM-DD. */
  performedOn: string;
}

/**
 * Estimated one-rep max for a single set.
 *
 * Returns null rather than a guess when the set is outside what the equations
 * support, which is the same rule the calculator page follows.
 */
export function entryOneRepMax(entry: {
  weightKg: number;
  reps: number;
  rpe: number | null;
}): number | null {
  if (entry.rpe !== null) {
    const fromRpe = estimateFromRpe(entry.weightKg, entry.reps, entry.rpe);
    if (fromRpe) return round(fromRpe.estimate, 1);
  }
  const fromReps = estimateOneRepMax(entry.weightKg, entry.reps);
  return fromReps ? round(fromReps.estimate, 1) : null;
}

export interface ExerciseBest {
  exercise: ExerciseId;
  /** Best estimated one-rep max across every logged set. */
  bestOneRepMax: number;
  /** The set that produced it. */
  bestEntry: LiftEntry;
  /** Heaviest weight actually lifted, whatever the reps. */
  heaviestWeight: number;
  entryCount: number;
  lastLoggedOn: string;
}

/**
 * Best estimated max per exercise, plus the set behind it.
 *
 * Sets with no estimate (too many reps) still count toward the entry count and
 * the heaviest weight, they just cannot set an estimated-max record.
 */
export function bestByExercise(entries: LiftEntry[]): ExerciseBest[] {
  const byExercise = new Map<ExerciseId, LiftEntry[]>();
  for (const entry of entries) {
    const list = byExercise.get(entry.exercise);
    if (list) list.push(entry);
    else byExercise.set(entry.exercise, [entry]);
  }

  const bests: ExerciseBest[] = [];
  for (const [exercise, list] of byExercise) {
    let bestOneRepMax = 0;
    let bestEntry: LiftEntry | null = null;
    let heaviestWeight = 0;
    let lastLoggedOn = "";

    for (const entry of list) {
      const estimate = entryOneRepMax(entry);
      if (estimate !== null && estimate > bestOneRepMax) {
        bestOneRepMax = estimate;
        bestEntry = entry;
      }
      if (entry.weightKg > heaviestWeight) heaviestWeight = entry.weightKg;
      if (entry.performedOn > lastLoggedOn) lastLoggedOn = entry.performedOn;
    }

    // Nothing in this exercise produced an estimate, so there is no best to
    // report. Showing a zero would read as a record of zero rather than as an
    // absence of one.
    if (!bestEntry) continue;

    bests.push({
      exercise,
      bestOneRepMax,
      bestEntry,
      heaviestWeight,
      entryCount: list.length,
      lastLoggedOn,
    });
  }

  return bests.sort((a, b) => b.bestOneRepMax - a.bestOneRepMax);
}

export interface ProgressPoint {
  /** ISO date. */
  day: string;
  /** Best estimated max on that day. */
  oneRepMax: number;
  /** True when this day beat every day before it. */
  isRecord: boolean;
}

/**
 * The progression line for one exercise: best estimated max per day, oldest
 * first, with the days that set a record marked.
 *
 * Days are collapsed to their best set because a session's back-off sets say
 * nothing about progress and would make the line saw-tooth.
 */
export function progressionSeries(entries: LiftEntry[], exercise: ExerciseId): ProgressPoint[] {
  const bestPerDay = new Map<string, number>();
  for (const entry of entries) {
    if (entry.exercise !== exercise) continue;
    const estimate = entryOneRepMax(entry);
    if (estimate === null) continue;
    const current = bestPerDay.get(entry.performedOn);
    if (current === undefined || estimate > current) bestPerDay.set(entry.performedOn, estimate);
  }

  const days = [...bestPerDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  let high = 0;
  return days.map(([day, oneRepMax]) => {
    const isRecord = oneRepMax > high;
    if (isRecord) high = oneRepMax;
    return { day, oneRepMax, isRecord };
  });
}

/**
 * Whether a new set would beat everything logged for that exercise so far.
 *
 * Used to tell someone they have just hit a record at the moment they log it,
 * which is the only moment it means anything.
 */
export function beatsPrevious(
  candidate: { exercise: ExerciseId; weightKg: number; reps: number; rpe: number | null },
  existing: LiftEntry[],
): boolean {
  const estimate = entryOneRepMax(candidate);
  if (estimate === null) return false;
  const previousBest = existing
    .filter((entry) => entry.exercise === candidate.exercise)
    .reduce((best, entry) => Math.max(best, entryOneRepMax(entry) ?? 0), 0);
  return estimate > previousBest;
}

/** Distinct days with at least one logged set, newest first. */
export function trainingDays(entries: LiftEntry[]): string[] {
  return [...new Set(entries.map((entry) => entry.performedOn))].sort((a, b) => b.localeCompare(a));
}

/**
 * Sets logged in the last seven days, the number most people actually steer by.
 */
export function setsThisWeek(entries: LiftEntry[], today: string): number {
  const cutoff = new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  return entries.filter((entry) => entry.performedOn >= cutoff && entry.performedOn <= today)
    .length;
}

/* -------------------------------------------------------------------------- */
/* Consistency                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Consistency is measured by the week, not by a daily streak, and that is a
 * deliberate refusal rather than an omission.
 *
 * The site already has daily streak machinery and it would have been a couple
 * of lines to point it at training days. But a daily streak rewards training
 * every single day and punishes the rest days that are the point of a training
 * plan. Attaching a number someone does not want to lose to "trained today" is
 * how people end up lifting on an injury to protect a counter. The rest of this
 * section refuses to build that kind of pressure in, and this is the same call.
 *
 * Weeks on target does the job a streak was there to do, which is to reward
 * turning up regularly, while leaving rest days free.
 */

export const SESSION_TARGETS = [2, 3, 4, 5, 6] as const;
export const DEFAULT_SESSION_TARGET = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The Monday that starts the week containing `day`, as an ISO date. */
export function weekStartOf(day: string): string {
  const parsed = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(parsed)) return day;
  // getUTCDay is 0 for Sunday, so shift it into a Monday-first week.
  const offset = (new Date(parsed).getUTCDay() + 6) % 7;
  return new Date(parsed - offset * DAY_MS).toISOString().slice(0, 10);
}

export interface TrainingWeek {
  /** ISO date of the Monday that starts this week. */
  weekStart: string;
  /** Distinct days trained in that week. */
  sessions: number;
  hitTarget: boolean;
  /** True for the week still in progress, which cannot have failed yet. */
  inProgress: boolean;
}

/**
 * The last `weeks` weeks of training, oldest first, including empty ones.
 *
 * Empty weeks are included on purpose: a chart that silently omits the weeks
 * somebody did nothing tells a flattering story rather than a true one.
 */
export function weeklyHistory(
  entries: LiftEntry[],
  today: string,
  target: number,
  weeks = 8,
): TrainingWeek[] {
  const daysByWeek = new Map<string, Set<string>>();
  for (const entry of entries) {
    const week = weekStartOf(entry.performedOn);
    const days = daysByWeek.get(week);
    if (days) days.add(entry.performedOn);
    else daysByWeek.set(week, new Set([entry.performedOn]));
  }

  const currentWeek = weekStartOf(today);
  const out: TrainingWeek[] = [];
  for (let back = weeks - 1; back >= 0; back -= 1) {
    const weekStart = new Date(Date.parse(`${currentWeek}T00:00:00Z`) - back * 7 * DAY_MS)
      .toISOString()
      .slice(0, 10);
    const sessions = daysByWeek.get(weekStart)?.size ?? 0;
    out.push({
      weekStart,
      sessions,
      hitTarget: sessions >= target,
      inProgress: weekStart === currentWeek,
    });
  }
  return out;
}

/**
 * Consecutive weeks that hit the target, counting back from now.
 *
 * The week in progress only counts once it has already hit the target, and
 * never breaks the run before it is over. Same principle as the daily streak
 * elsewhere on the site: a run should not read as broken at the exact moment it
 * is still winnable.
 */
export function weeksOnTarget(history: TrainingWeek[]): number {
  let count = 0;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const week = history[i];
    if (week.hitTarget) {
      count += 1;
      continue;
    }
    // An unfinished week that has not got there yet is skipped, not counted.
    if (week.inProgress) continue;
    break;
  }
  return count;
}

/** True for a well-formed ISO date that is not in the future. */
export function isValidLogDate(value: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return false;
  // Round-trip guards against dates like 2026-02-31, which Date.parse accepts
  // in some engines by rolling over into the next month.
  if (new Date(parsed).toISOString().slice(0, 10) !== value) return false;
  return value <= today;
}
