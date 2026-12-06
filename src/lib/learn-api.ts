import type {
  Exercise,
  ExerciseAnswer,
  LearnTrackId,
  LessonOutcome,
  LessonProgress,
  TrackSummary,
} from '@/lib/learn';
import { call } from '@/lib/site-api';

/**
 * Learn Technicals on simplytk.com, through GET and POST /api/app/learn (the site's
 * src/routes/api/app/learn.ts, wrapping /learn and its lesson and review pages).
 */

export type LearnState = {
  progress: LessonProgress[];
  xpTotal: number;
  xpWeek: number;
  /** London days with a finished session in the last seven. */
  activeDays: string[];
  sessionsToday: number;
  lessonsDone: number;
};

/** One of the last seven London days, oldest first; `label` is its weekday's letter. */
export type LearnDay = { day: string; label: string; active: boolean; today: boolean };

export type LearnHome = { tracks: TrackSummary[]; state: LearnState; week: LearnDay[] };

export type LearnLesson = {
  lesson: { id: string; title: string; teach: string; keyPoints: string[]; exercises: Exercise[] };
  trackId: LearnTrackId;
  nextLessonId: string | null;
};

/** Today's review draw for a track; `exercises` is empty when nothing is due. */
export type LearnReview = { trackId: LearnTrackId; lessonIds: string[]; exercises: Exercise[] };

export type LearnResult = { xp: number; outcome: LessonOutcome; progress: LessonProgress[]; xpTotal: number };

export type LearnAnswer = { exerciseId: string; answer: ExerciseAnswer | null };

export const getLearn = () => call<LearnHome>('GET', '/api/app/learn');

export const getLearnLesson = (lessonId: string) =>
  call<LearnLesson>('GET', `/api/app/learn?lesson=${encodeURIComponent(lessonId)}`);

export const getLearnReview = (trackId: LearnTrackId) =>
  call<LearnReview>('GET', `/api/app/learn?review=${encodeURIComponent(trackId)}`);

export const completeLesson = (lessonId: string, seconds: number, log: LearnAnswer[]) =>
  call<LearnResult>('POST', '/api/app/learn', { lessonId, seconds, log });

export const completeReview = (track: LearnTrackId, seconds: number, log: LearnAnswer[]) =>
  call<LearnResult>('POST', '/api/app/learn', { track, seconds, log });
