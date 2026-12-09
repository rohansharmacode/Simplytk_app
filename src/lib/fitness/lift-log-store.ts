/**
 * The training log as the app keeps it on the device. The rules are the website's own
 * (src/lib/fitness/lift-log.functions.ts on simplytk.com): the same checks on a set before it
 * is saved, with the same messages, and the same newest-first order.
 */

import { isExerciseId, isValidLogDate, type ExerciseId, type LiftEntry } from './lift-log';
import { DEFAULT_SESSION_TARGET, SESSION_TARGETS } from './lift-log';

export interface LiftLog {
  entries: LiftEntry[];
  /** Training sessions a week the consistency chart measures against. */
  target: number;
}

export const EMPTY_LIFT_LOG: LiftLog = { entries: [], target: DEFAULT_SESSION_TARGET };

/** Most sets kept, so the log can never grow without bound on a phone. */
export const MAX_LIFT_ENTRIES = 2000;

const DAY_MS = 24 * 60 * 60 * 1000;

function sanitiseEntry(value: unknown): LiftEntry | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.exercise !== 'string' || !isExerciseId(row.exercise)) return null;
  const weightKg = Number(row.weightKg);
  const reps = Number(row.reps);
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isInteger(reps) || reps < 1) return null;
  if (typeof row.performedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.performedOn)) return null;
  const rpe = row.rpe === null || row.rpe === undefined ? null : Number(row.rpe);
  return {
    id: row.id,
    exercise: row.exercise,
    weightKg,
    reps,
    rpe: rpe !== null && Number.isFinite(rpe) ? rpe : null,
    performedOn: row.performedOn,
  };
}

/** Newest day first. The sort is stable, so within a day the order given is kept (newest first). */
export function sortEntries(entries: LiftEntry[]): LiftEntry[] {
  return [...entries].sort((a, b) => (a.performedOn === b.performedOn ? 0 : a.performedOn < b.performedOn ? 1 : -1));
}

/** Whatever was stored, as a valid log. */
export function parseLiftLog(raw: unknown): LiftLog {
  if (!raw || typeof raw !== 'object') return EMPTY_LIFT_LOG;
  const value = raw as Record<string, unknown>;
  const entries = Array.isArray(value.entries)
    ? value.entries.map(sanitiseEntry).filter((entry): entry is LiftEntry => entry !== null)
    : [];
  const target = Number(value.target);
  return {
    entries,
    target: (SESSION_TARGETS as readonly number[]).includes(target) ? target : DEFAULT_SESSION_TARGET,
  };
}

export interface SetInput {
  exercise: string;
  weightKg: number;
  reps: number;
  rpe: number | null;
  performedOn: string;
}

/**
 * Check a set before it is saved. Throws a message to show as it is, word for word the
 * website's.
 */
export function validateSet(input: SetInput, today: string): Omit<LiftEntry, 'id'> {
  if (!isExerciseId(input.exercise)) throw new Error('Pick one of the listed exercises.');
  const weightKg = Number(input.weightKg);
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 1000) {
    throw new Error('Weight must be between 0 and 1000 kg.');
  }
  const reps = Number(input.reps);
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) {
    throw new Error('Reps must be a whole number between 1 and 100.');
  }
  let rpe: number | null = null;
  if (input.rpe !== null && input.rpe !== undefined) {
    const value = Number(input.rpe);
    if (!Number.isFinite(value) || value < 5 || value > 10 || (value * 2) % 1 !== 0) {
      throw new Error('RPE must be between 5 and 10, in half points.');
    }
    rpe = value;
  }
  const performedOn = String(input.performedOn ?? '');
  if (!isValidLogDate(performedOn, today)) throw new Error('Pick a real date on or before today.');
  const earliest = new Date(Date.parse(`${today}T00:00:00Z`) - 365 * DAY_MS).toISOString().slice(0, 10);
  if (performedOn < earliest) throw new Error('You can only log dates from the last year.');
  return {
    exercise: input.exercise as ExerciseId,
    weightKg: Math.round(weightKg * 100) / 100,
    reps,
    rpe,
    performedOn,
  };
}

/** The log with one more set, checked first. Throws the website's message when it is not valid. */
export function addSet(log: LiftLog, input: SetInput, today: string, id: string): LiftLog {
  const entry = { id, ...validateSet(input, today) };
  return { ...log, entries: sortEntries([entry, ...log.entries]).slice(0, MAX_LIFT_ENTRIES) };
}

export function removeSet(log: LiftLog, id: string): LiftLog {
  return { ...log, entries: log.entries.filter((entry) => entry.id !== id) };
}
