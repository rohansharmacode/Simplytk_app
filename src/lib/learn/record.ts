import {
  applyCompletion,
  dueLessons,
  markExercise,
  outcomeFromLog,
  REVIEW_LESSONS_PER_SESSION,
  xpFor,
  type Exercise,
  type ExerciseAnswer,
  type LearnTrackId,
  type Lesson,
  type LessonOutcome,
  type LessonProgress,
} from './engine';

/**
 * What the site's server does when a lesson or review finishes (src/lib/learn.functions.ts),
 * done on the phone, so the path works signed out and offline. Same marking, levels, review
 * dates and XP as the site. A signed-in finish is also posted to POST /api/app/learn, where
 * the site marks the log again and saves it to the account (`siteLearnLog` below).
 */

export type LearnSession = { xp: number; at: string; track: LearnTrackId; review: boolean };

export type LearnData = { progress: LessonProgress[]; sessions: LearnSession[] };

export type LearnState = {
  progress: LessonProgress[];
  xpTotal: number;
  xpWeek: number;
  /** London day keys with a finished session in the last seven days. */
  activeDays: string[];
  sessionsToday: number;
  lessonsDone: number;
};

export const EMPTY_LEARN: LearnData = { progress: [], sessions: [] };

/** Plenty of years of daily sessions, so the stored log stays small. */
const MAX_SESSIONS = 5000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The London calendar day an instant falls on, as "YYYY-MM-DD", the key the site uses. */
export function londonDay(at: Date): string {
  const [d, m, y] = at
    .toLocaleDateString('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
    .split('/');
  return `${y}-${m}-${d}`;
}

export function learnState(data: LearnData, now: Date = new Date()): LearnState {
  const weekAgo = now.getTime() - 7 * DAY_MS;
  const today = londonDay(now);
  const active = new Set<string>();
  let xpTotal = 0;
  let xpWeek = 0;
  let sessionsToday = 0;
  for (const session of data.sessions) {
    const at = new Date(session.at);
    xpTotal += session.xp;
    if (at.getTime() >= weekAgo) {
      const day = londonDay(at);
      active.add(day);
      xpWeek += session.xp;
      if (day === today) sessionsToday += 1;
    }
  }
  return {
    progress: data.progress,
    xpTotal,
    xpWeek,
    activeDays: [...active].sort(),
    sessionsToday,
    lessonsDone: data.progress.filter((row) => row.level > 0).length,
  };
}

/** Reads stored data, dropping anything that isn't the shape we wrote. */
export function parseLearnData(raw: string | null): LearnData {
  if (!raw) return EMPTY_LEARN;
  try {
    const parsed = JSON.parse(raw) as Partial<LearnData>;
    const progress = Array.isArray(parsed.progress)
      ? parsed.progress.filter(
          (row): row is LessonProgress =>
            !!row && typeof row.lessonId === 'string' && typeof row.level === 'number' && typeof row.reviewDueAt === 'string',
        )
      : [];
    const sessions = Array.isArray(parsed.sessions)
      ? parsed.sessions.filter((row): row is LearnSession => !!row && typeof row.xp === 'number' && typeof row.at === 'string')
      : [];
    return { progress: progress.map((row) => ({ ...row, missedIds: Array.isArray(row.missedIds) ? row.missedIds : [] })), sessions };
  } catch {
    return EMPTY_LEARN;
  }
}

type LogEntry = { exerciseId: string; answer: ExerciseAnswer | null };

export type Completed = { data: LearnData; xp: number; outcome: LessonOutcome };

function withSession(data: LearnData, session: LearnSession, rows: LessonProgress[]): LearnData {
  const byId = new Map(data.progress.map((row) => [row.lessonId, row]));
  for (const row of rows) byId.set(row.lessonId, row);
  return { progress: [...byId.values()], sessions: [...data.sessions, session].slice(-MAX_SESSIONS) };
}

/** A finished lesson: every exercise answered right at least once, as the site requires. */
export function completeLesson(
  data: LearnData,
  lesson: Lesson,
  track: LearnTrackId,
  log: LogEntry[],
  seconds: number,
  now: Date = new Date(),
): Completed {
  const byId = new Map(lesson.exercises.map((exercise) => [exercise.id, exercise]));
  const marked = log.map((entry) => {
    const exercise = byId.get(entry.exerciseId);
    if (!exercise) throw new Error('That answer is not from this lesson.');
    return { exerciseId: exercise.id, answer: entry.answer, correct: markExercise(exercise, entry.answer) };
  });
  const right = new Set(marked.filter((entry) => entry.correct).map((entry) => entry.exerciseId));
  if (right.size < lesson.exercises.length) throw new Error('Finish the lesson first.');
  const outcome = outcomeFromLog(marked, lesson.exercises.length, cleanSeconds(seconds));
  const xp = xpFor(outcome, false);
  const missedIds = [...new Set(marked.filter((entry) => !entry.correct).map((entry) => entry.exerciseId))];
  const previous = data.progress.find((row) => row.lessonId === lesson.id) ?? null;
  const updated = applyCompletion(previous, lesson.id, outcome, missedIds, now);
  return { data: withSession(data, { xp, at: now.toISOString(), track, review: false }, [updated]), xp, outcome };
}

/**
 * A finished review. As on the site, only the first few due lessons of the track count,
 * and each lesson touched passes or fails on its own exercises.
 */
export function completeReview(
  data: LearnData,
  track: LearnTrackId,
  lessonOfExercise: Map<string, string>,
  exercises: Map<string, Exercise>,
  trackOfLesson: (lessonId: string) => LearnTrackId | null,
  log: LogEntry[],
  seconds: number,
  now: Date = new Date(),
): Completed {
  const due = dueLessons(
    data.progress.filter((row) => trackOfLesson(row.lessonId) === track),
    now,
  );
  const allowed = new Set(due.slice(0, REVIEW_LESSONS_PER_SESSION).map((row) => row.lessonId));
  if (allowed.size === 0) throw new Error('Nothing is due for review on this track.');
  const marked = log.map((entry) => {
    const exercise = exercises.get(entry.exerciseId);
    const lessonId = exercise ? lessonOfExercise.get(exercise.id) : undefined;
    if (!exercise || !lessonId || !allowed.has(lessonId)) throw new Error('That exercise is not due for review.');
    return { exerciseId: exercise.id, answer: entry.answer, correct: markExercise(exercise, entry.answer) };
  });
  const distinct = new Set(marked.map((entry) => entry.exerciseId));
  const right = new Set(marked.filter((entry) => entry.correct).map((entry) => entry.exerciseId));
  if (right.size < distinct.size) throw new Error('Finish the review first.');
  const outcome = outcomeFromLog(marked, distinct.size, cleanSeconds(seconds));
  const xp = xpFor(outcome, true);

  const missedOnce = new Set(marked.filter((entry) => !entry.correct).map((entry) => entry.exerciseId));
  const perLesson = new Map<string, { total: number; right: number; missed: string[] }>();
  for (const exerciseId of distinct) {
    const lessonId = lessonOfExercise.get(exerciseId);
    if (!lessonId) continue;
    const bucket = perLesson.get(lessonId) ?? { total: 0, right: 0, missed: [] };
    perLesson.set(lessonId, bucket);
    bucket.total += 1;
    if (missedOnce.has(exerciseId)) bucket.missed.push(exerciseId);
    else bucket.right += 1;
  }
  const rows: LessonProgress[] = [];
  for (const [lessonId, bucket] of perLesson) {
    const previous = data.progress.find((row) => row.lessonId === lessonId);
    if (!previous) continue;
    const lessonOutcome: LessonOutcome = { total: bucket.total, firstTimeRight: bucket.right, attempts: bucket.total, seconds: 0 };
    const carried = previous.missedIds.filter((id) => !distinct.has(id));
    rows.push(applyCompletion(previous, lessonId, lessonOutcome, [...bucket.missed, ...carried], now));
  }
  return { data: withSession(data, { xp, at: now.toISOString(), track, review: true }, rows), xp, outcome };
}

function cleanSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.max(0, Math.min(3 * 60 * 60, Math.round(seconds)));
}

/** The log as POST /api/app/learn takes it: each answer and the exercise it was for. */
export function siteLearnLog(log: readonly { exerciseId: string; answer: ExerciseAnswer | null }[]): LogEntry[] {
  return log.map((entry) => ({ exerciseId: entry.exerciseId, answer: entry.answer }));
}

export const LEARN_SAVING_LINE = 'Saving to your simplytk.com account…';
export const LEARN_SIGNED_OUT_LINE = 'Kept on this phone. Sign in to save your lessons to your simplytk.com account.';

/** The line once the site has saved a finished lesson or review. */
export function learnSavedLine(saved: { xpTotal?: unknown }): string {
  const total = typeof saved.xpTotal === 'number' && Number.isFinite(saved.xpTotal) ? Math.round(saved.xpTotal) : null;
  return total === null ? 'Saved to your simplytk.com account.' : `Saved to your simplytk.com account: ${total} XP in all.`;
}

/** The line when the site couldn't save it: its reason, and that the phone still has it. */
export function learnFailedLine(reason: string): string {
  const text = reason.trim().replace(/\s+/g, ' ') || 'something went wrong';
  const sentence = /[.!?]$/.test(text) ? text : `${text}.`;
  return `Not saved to simplytk.com: ${sentence} It is kept on this phone.`;
}
