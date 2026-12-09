import type { Exercise, LearnTrackId, Lesson, Track, TrackSummary } from './engine';
import { LEARN_TRACK_IDS } from './engine';
import { LEARN_TRACK_SUMMARIES } from './summaries';

/**
 * The learning path's content, the same bank simplytk.com/learn plays. The path screen
 * needs only titles and counts (summaries.ts, small); a track's lessons and exercises load
 * the first time one of its lessons opens, so the app starts without reading every track.
 */

export function isTrackId(value: unknown): value is LearnTrackId {
  return typeof value === 'string' && (LEARN_TRACK_IDS as string[]).includes(value);
}

export function trackSummary(id: LearnTrackId): TrackSummary {
  return LEARN_TRACK_SUMMARIES.find((track) => track.id === id) ?? LEARN_TRACK_SUMMARIES[0];
}

/** Which track a lesson is on, from the summaries alone. */
const TRACK_OF_LESSON = new Map<string, LearnTrackId>();
for (const track of LEARN_TRACK_SUMMARIES) {
  for (const unit of track.units) for (const lesson of unit.lessons) TRACK_OF_LESSON.set(lesson.id, track.id);
}

export function trackOfLesson(lessonId: string): LearnTrackId | null {
  return TRACK_OF_LESSON.get(lessonId) ?? null;
}

/* eslint-disable @typescript-eslint/no-require-imports -- loaded on first use, not at launch */
function loadTrack(id: LearnTrackId): Track {
  switch (id) {
    case 'am':
      return require('./bank/am').AM_TRACK;
    case 'ficc':
      return require('./bank/ficc').FICC_TRACK;
    case 'quant':
      return require('./bank/quant').QUANT_TRACK;
    default:
      return require('./bank/ib').IB_TRACK;
  }
}
/* eslint-enable @typescript-eslint/no-require-imports */

type TrackBank = {
  track: Track;
  lessons: Map<string, Lesson>;
  exercises: Map<string, Exercise>;
  lessonOfExercise: Map<string, string>;
};

const banks = new Map<LearnTrackId, TrackBank>();

export function trackBank(id: LearnTrackId): TrackBank {
  const cached = banks.get(id);
  if (cached) return cached;
  const track = loadTrack(id);
  const bank: TrackBank = { track, lessons: new Map(), exercises: new Map(), lessonOfExercise: new Map() };
  for (const unit of track.units) {
    for (const lesson of unit.lessons) {
      bank.lessons.set(lesson.id, lesson);
      for (const exercise of lesson.exercises) {
        bank.exercises.set(exercise.id, exercise);
        bank.lessonOfExercise.set(exercise.id, lesson.id);
      }
    }
  }
  banks.set(id, bank);
  return bank;
}

export function findLesson(lessonId: string): Lesson | null {
  const trackId = trackOfLesson(lessonId);
  return trackId ? (trackBank(trackId).lessons.get(lessonId) ?? null) : null;
}

/** The lesson after this one on its track, or null at the end. */
export function nextLessonId(lessonId: string): string | null {
  const trackId = trackOfLesson(lessonId);
  if (!trackId) return null;
  const ids = trackSummary(trackId).units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
  const index = ids.indexOf(lessonId);
  return index >= 0 && index + 1 < ids.length ? ids[index + 1] : null;
}
