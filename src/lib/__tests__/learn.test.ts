import { LEARN_TRACK_IDS, nodeStates, type Exercise, type ExerciseAnswer } from '../learn/engine';
import { findLesson, isTrackId, nextLessonId, trackBank, trackOfLesson, trackSummary } from '../learn';
import {
  completeLesson,
  completeReview,
  EMPTY_LEARN,
  learnFailedLine,
  learnSavedLine,
  learnState,
  londonDay,
  parseLearnData,
  siteLearnLog,
} from '../learn/record';
import { finishHeadline, nodeCaption, nodeLabel, weekStrip } from '../learn/wording';

function rightAnswer(exercise: Exercise): ExerciseAnswer {
  switch (exercise.kind) {
    case 'choice':
      return { kind: 'choice', option: exercise.answer };
    case 'fill':
      return { kind: 'fill', option: exercise.answer };
    case 'truefalse':
      return { kind: 'truefalse', value: exercise.answer };
    case 'numeric':
      return { kind: 'numeric', value: exercise.answer };
    case 'order':
      return { kind: 'order', order: exercise.steps.map((_, i) => i) };
    case 'match':
      return { kind: 'match', pairs: exercise.pairs.map((_, i) => [i, i] as [number, number]) };
    case 'classify':
      return { kind: 'classify', buckets: exercise.items.map((item) => item.bucket) };
  }
}

const FIRST = trackSummary('ib').units[0].lessons[0].id;
const NOW = new Date('2026-11-10T12:00:00Z');

describe('the learning bank', () => {
  it('knows its tracks and where each lesson lives', () => {
    expect(LEARN_TRACK_IDS.every(isTrackId)).toBe(true);
    expect(isTrackId('nope')).toBe(false);
    expect(trackOfLesson(FIRST)).toBe('ib');
    expect(trackOfLesson('not-a-lesson')).toBeNull();
  });

  it('loads every track and matches the summaries', () => {
    for (const id of LEARN_TRACK_IDS) {
      const bank = trackBank(id);
      const summaryIds = trackSummary(id).units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
      expect([...bank.lessons.keys()]).toEqual(summaryIds);
      expect(bank.exercises.size).toBeGreaterThan(0);
    }
  });

  it('finds a lesson and the one after it', () => {
    expect(findLesson(FIRST)?.id).toBe(FIRST);
    expect(nextLessonId(FIRST)).toBe(trackSummary('ib').units[0].lessons[1].id);
    const all = trackSummary('ib').units.flatMap((unit) => unit.lessons);
    expect(nextLessonId(all[all.length - 1].id)).toBeNull();
  });
});

describe('saving a lesson on the device', () => {
  const lesson = findLesson(FIRST)!;
  const perfect = lesson.exercises.map((exercise) => ({ exerciseId: exercise.id, answer: rightAnswer(exercise) }));

  it('records a perfect lesson with its XP and next review', () => {
    const done = completeLesson(EMPTY_LEARN, lesson, 'ib', perfect, 90, NOW);
    expect(done.xp).toBe(10 + lesson.exercises.length + 5);
    expect(done.outcome.firstTimeRight).toBe(lesson.exercises.length);
    expect(done.data.progress).toHaveLength(1);
    expect(done.data.progress[0]).toMatchObject({ lessonId: FIRST, level: 1 });
    const state = learnState(done.data, NOW);
    expect(state).toMatchObject({ xpTotal: done.xp, xpWeek: done.xp, sessionsToday: 1, lessonsDone: 1 });
    expect(state.activeDays).toEqual(['2026-11-10']);
    // The next lesson opens.
    const states = nodeStates(trackSummary('ib'), new Map(done.data.progress.map((row) => [row.lessonId, row])), NOW);
    expect(states.get(FIRST)).toBe('done');
    expect(states.get(nextLessonId(FIRST)!)).toBe('next');
  });

  it('refuses an unfinished lesson or a foreign answer', () => {
    expect(() => completeLesson(EMPTY_LEARN, lesson, 'ib', perfect.slice(1), 10, NOW)).toThrow('Finish the lesson first.');
    expect(() => completeLesson(EMPTY_LEARN, lesson, 'ib', [{ exerciseId: 'x', answer: null }], 10, NOW)).toThrow(
      'That answer is not from this lesson.',
    );
  });

  it('counts a miss and keeps it for review', () => {
    const [first, ...rest] = perfect;
    const log = [{ exerciseId: first.exerciseId, answer: null }, ...rest, first];
    const done = completeLesson(EMPTY_LEARN, lesson, 'ib', log, 60, NOW);
    expect(done.outcome.firstTimeRight).toBe(lesson.exercises.length - 1);
    expect(done.data.progress[0].missedIds).toEqual([first.exerciseId]);
  });

  it('reviews a due lesson', () => {
    const done = completeLesson(EMPTY_LEARN, lesson, 'ib', perfect, 60, NOW);
    const bank = trackBank('ib');
    expect(() =>
      completeReview(done.data, 'ib', bank.lessonOfExercise, bank.exercises, trackOfLesson, perfect, 30, NOW),
    ).toThrow('Nothing is due for review on this track.');
    const later = new Date(NOW.getTime() + 30 * 24 * 60 * 60 * 1000);
    const reviewed = completeReview(done.data, 'ib', bank.lessonOfExercise, bank.exercises, trackOfLesson, perfect.slice(0, 2), 30, later);
    expect(reviewed.data.progress[0].level).toBe(2);
    expect(reviewed.data.sessions.at(-1)).toMatchObject({ review: true, track: 'ib' });
  });

  it('reads back only what it wrote', () => {
    expect(parseLearnData(null)).toBe(EMPTY_LEARN);
    expect(parseLearnData('not json')).toBe(EMPTY_LEARN);
    const parsed = parseLearnData(
      JSON.stringify({ progress: [{ lessonId: 'a', level: 1, reviewDueAt: 'x' }, { bad: true }], sessions: [{ xp: 3, at: 'y' }, 4] }),
    );
    expect(parsed.progress).toEqual([{ lessonId: 'a', level: 1, reviewDueAt: 'x', missedIds: [] }]);
    expect(parsed.sessions).toHaveLength(1);
  });
});

describe('learning path wording', () => {
  it('uses London days', () => {
    expect(londonDay(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
    expect(londonDay(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-01');
  });

  it('marks the last seven days', () => {
    const days = weekStrip(['2026-11-10', '2026-11-08'], NOW);
    expect(days).toHaveLength(7);
    expect(days[6]).toMatchObject({ key: '2026-11-10', today: true, active: true, label: 'T' });
    expect(days.filter((day) => day.active)).toHaveLength(2);
  });

  it('names nodes and finishes', () => {
    expect(nodeLabel('DCF', 'locked')).toBe('DCF, locked');
    expect(nodeLabel('DCF', 'next')).toBe('DCF: start');
    expect(nodeLabel('DCF', 'due')).toBe('DCF: review');
    expect(nodeCaption('next', 6, null, NOW)).toBe('6 exercises');
    expect(nodeCaption('locked', 6, null, NOW)).toBe('');
    expect(finishHeadline({ total: 5, firstTimeRight: 5, attempts: 5, seconds: 1 })).toBe('Perfect lesson.');
    expect(finishHeadline({ total: 5, firstTimeRight: 4, attempts: 6, seconds: 1 })).toBe('Lesson complete.');
    expect(finishHeadline({ total: 5, firstTimeRight: 1, attempts: 9, seconds: 1 })).toBe('Done. This one needs another pass.');
  });
});

describe('saving a lesson to the account', () => {
  it('sends each answer and its exercise, without the phone’s own marking', () => {
    const answer: ExerciseAnswer = { kind: 'truefalse', value: true };
    expect(siteLearnLog([{ exerciseId: 'e1', answer, correct: true } as never, { exerciseId: 'e2', answer: null }])).toEqual([
      { exerciseId: 'e1', answer },
      { exerciseId: 'e2', answer: null },
    ]);
  });

  it('says what the site saved, or why it did not', () => {
    expect(learnSavedLine({ xpTotal: 340 })).toBe('Saved to your simplytk.com account: 340 XP in all.');
    expect(learnSavedLine({})).toBe('Saved to your simplytk.com account.');
    expect(learnFailedLine('That exercise is not due for review.')).toBe(
      'Not saved to simplytk.com: That exercise is not due for review. It is kept on this phone.',
    );
  });
});
