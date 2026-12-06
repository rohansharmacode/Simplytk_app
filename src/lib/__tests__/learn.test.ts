import {
  advanceQueue,
  answerReady,
  correctAnswerText,
  displayOrder,
  dueCopy,
  dueLessons,
  fillParts,
  finishHeadline,
  formatDuration,
  hashSeed,
  isLearnTrack,
  isRetry,
  levelLabel,
  logForSite,
  markExercise,
  nodeCaption,
  nodeStates,
  outcomeFromLog,
  parseNumericInput,
  queueFinished,
  queuePosition,
  queueProgress,
  seededRandom,
  startQueue,
  trackStats,
  unitDone,
  xpFor,
  type Exercise,
  type LessonProgress,
  type TrackSummary,
} from '@/lib/learn';

const choice: Exercise = { kind: 'choice', id: 'c', prompt: 'Pick', options: ['a', 'b', 'c'], answer: 1, explanation: '' };
const numeric: Exercise = { kind: 'numeric', id: 'n', prompt: 'How much?', answer: 12.5, tolerance: 0.1, unit: '%', explanation: '' };
const exact: Exercise = { kind: 'numeric', id: 'e', prompt: 'Exactly', answer: -3, explanation: '' };
const order: Exercise = { kind: 'order', id: 'o', prompt: 'Order', steps: ['one', 'two', 'three'], explanation: '' };
const match: Exercise = {
  kind: 'match',
  id: 'm',
  prompt: 'Match',
  pairs: [
    ['EV', 'Enterprise value'],
    ['EPS', 'Earnings per share'],
    ['P/E', 'Price to earnings'],
  ],
  explanation: '',
};
const classify: Exercise = {
  kind: 'classify',
  id: 'k',
  prompt: 'Sort',
  buckets: ['Asset', 'Liability'],
  items: [
    { text: 'Cash', bucket: 0 },
    { text: 'Debt', bucket: 1 },
  ],
  explanation: '',
};

describe('marking', () => {
  it('marks each kind the way the site does', () => {
    expect(markExercise(choice, { kind: 'choice', option: 1 })).toBe(true);
    expect(markExercise(choice, { kind: 'choice', option: 0 })).toBe(false);
    expect(markExercise(choice, { kind: 'truefalse', value: true })).toBe(false);
    expect(markExercise(choice, null)).toBe(false);
    expect(markExercise(numeric, { kind: 'numeric', value: 12.58 })).toBe(true);
    expect(markExercise(numeric, { kind: 'numeric', value: 12.7 })).toBe(false);
    expect(markExercise(exact, { kind: 'numeric', value: -3 })).toBe(true);
    expect(markExercise(exact, { kind: 'numeric', value: -3.01 })).toBe(false);
    expect(markExercise(exact, { kind: 'numeric', value: null })).toBe(false);
    expect(markExercise(order, { kind: 'order', order: [0, 1, 2] })).toBe(true);
    expect(markExercise(order, { kind: 'order', order: [1, 0, 2] })).toBe(false);
    expect(markExercise(classify, { kind: 'classify', buckets: [0, 1] })).toBe(true);
    expect(markExercise(classify, { kind: 'classify', buckets: [1, 1] })).toBe(false);
  });

  it('counts a wrong pair in a match as a miss even once every pair is found', () => {
    expect(markExercise(match, { kind: 'match', pairs: [[0, 0], [1, 1], [2, 2]] })).toBe(true);
    expect(markExercise(match, { kind: 'match', pairs: [[0, 1], [0, 0], [1, 1], [2, 2]] })).toBe(false);
  });

  it('knows when an answer is ready to check', () => {
    expect(answerReady(numeric, { kind: 'numeric', value: null })).toBe(false);
    expect(answerReady(numeric, { kind: 'numeric', value: 3 })).toBe(true);
    expect(answerReady(order, { kind: 'order', order: [0, 1] })).toBe(false);
    expect(answerReady(match, { kind: 'match', pairs: [[0, 1], [0, 0], [1, 1]] })).toBe(false);
    expect(answerReady(match, { kind: 'match', pairs: [[0, 1], [0, 0], [1, 1], [2, 2]] })).toBe(true);
    expect(answerReady(classify, { kind: 'classify', buckets: [0, -1] })).toBe(false);
    expect(answerReady(choice, null)).toBe(false);
    expect(answerReady(choice, { kind: 'fill', option: 1 })).toBe(false);
  });

  it('writes out the right answer', () => {
    expect(correctAnswerText(choice)).toBe('b');
    expect(correctAnswerText(numeric)).toBe('12.5 %');
    expect(correctAnswerText(order)).toBe('1. one\n2. two\n3. three');
    expect(correctAnswerText(classify)).toBe('Asset: Cash\nLiability: Debt');
  });

  it('reads typed numbers', () => {
    expect(parseNumericInput(' 1,200 ')).toBe(1200);
    expect(parseNumericInput('40%')).toBe(40);
    expect(parseNumericInput('$5')).toBe(5);
    expect(parseNumericInput('-')).toBeNull();
    expect(parseNumericInput('abc')).toBeNull();
  });

  it('splits a fill prompt around its gap', () => {
    expect(fillParts('EV is equity ___ net debt.')).toEqual({ before: 'EV is equity ', after: ' net debt.' });
    expect(fillParts('No gap')).toEqual({ before: 'No gap', after: '' });
  });
});

describe('shuffles', () => {
  it('matches the site’s seeded generator', () => {
    expect(hashSeed('abc')).toBe(440920331);
    const random = seededRandom(1);
    expect(random()).toBeCloseTo(0.6270739405881613, 12);
  });

  it('gives the same layout for the same exercise, and a permutation of every index', () => {
    // The site's displayOrder(4, seededRandom(hashSeed('ib-1-a:'))) gives this order.
    const first = displayOrder('ib-1-a', 4);
    expect(first).toEqual([2, 3, 1, 0]);
    expect(displayOrder('ib-1-a', 4)).toEqual(first);
    expect([...first].sort()).toEqual([0, 1, 2, 3]);
    expect(displayOrder('ib-1-a', 4, 'left')).toHaveLength(4);
  });
});

describe('the lesson queue', () => {
  it('sends a miss to the end and only finishes once everything is right', () => {
    let queue = startQueue(['a', 'b']);
    queue = advanceQueue(queue, 'a', null, false);
    expect(queue.pending).toEqual(['b', 'a']);
    expect(queueProgress(queue)).toBe(0);
    expect(queuePosition(queue)).toEqual({ position: 1, total: 2 });
    queue = advanceQueue(queue, 'b', null, true);
    expect(isRetry(queue)).toBe(true);
    expect(queueProgress(queue)).toBe(0.5);
    expect(advanceQueue(queue, 'b', null, true)).toBe(queue);
    queue = advanceQueue(queue, 'a', null, true);
    expect(queueFinished(queue)).toBe(true);
    expect(queue.log).toHaveLength(3);

    const outcome = outcomeFromLog(queue.log, 2, 75);
    expect(outcome).toEqual({ total: 2, firstTimeRight: 1, attempts: 3, seconds: 75 });
    expect(xpFor(outcome)).toBe(11);
    expect(xpFor({ ...outcome, firstTimeRight: 2 })).toBe(17);
    expect(xpFor({ ...outcome, firstTimeRight: 2 }, true)).toBe(14);
    expect(finishHeadline(outcome)).toBe('Done, with a few to revisit.');
    expect(finishHeadline({ ...outcome, firstTimeRight: 2 })).toBe('Perfect lesson.');
    expect(logForSite(queue.log)[0]).toEqual({ exerciseId: 'a', answer: null });
  });

  it('formats a duration', () => {
    expect(formatDuration(42)).toBe('42s');
    expect(formatDuration(125)).toBe('2m 05s');
  });
});

describe('the path', () => {
  const track: TrackSummary = {
    id: 'ib',
    label: 'Investment banking',
    shortLabel: 'IB',
    description: '',
    units: [
      {
        id: 'u1',
        title: 'One',
        description: '',
        lessons: [
          { id: 'l1', title: 'L1', exerciseCount: 10 },
          { id: 'l2', title: 'L2', exerciseCount: 9 },
        ],
      },
      { id: 'u2', title: 'Two', description: '', lessons: [{ id: 'l3', title: 'L3', exerciseCount: 8 }] },
    ],
  };
  const now = new Date('2026-12-06T12:00:00Z');
  const row = (lessonId: string, level: number, reviewDueAt: string): LessonProgress => ({
    lessonId,
    level,
    completions: 1,
    lastAccuracy: 1,
    lastCompletedAt: '2026-12-01T12:00:00Z',
    reviewDueAt,
    missedIds: [],
  });

  it('unlocks one lesson at a time and marks due reviews', () => {
    const progress = new Map([['l1', row('l1', 2, '2026-12-05T12:00:00Z')]]);
    const states = nodeStates(track, progress, now);
    expect(states.get('l1')).toBe('due');
    expect(states.get('l2')).toBe('next');
    expect(states.get('l3')).toBe('locked');

    const stats = trackStats(track, progress, now);
    expect(stats).toMatchObject({ done: 1, total: 3, nextLessonId: 'l2' });
    expect(stats.due.map((r) => r.lessonId)).toEqual(['l1']);
    expect(unitDone(track.units[0], progress)).toBe(1);
  });

  it('opens the next unit once the one before is done', () => {
    const progress = new Map([
      ['l1', row('l1', 1, '2026-12-07T12:00:00Z')],
      ['l2', row('l2', 1, '2026-12-09T12:00:00Z')],
    ]);
    expect(nodeStates(track, progress, now).get('l3')).toBe('next');
  });

  it('words captions and due dates', () => {
    expect(dueCopy(row('l1', 1, '2026-12-07T11:00:00Z'), now)).toBe('Review tomorrow');
    expect(dueCopy(row('l1', 1, '2026-12-09T12:00:00Z'), now)).toBe('Review in 3 days');
    expect(nodeCaption('next', track.units[0].lessons[0], undefined, now)).toBe('10 exercises');
    expect(nodeCaption('due', track.units[0].lessons[0], row('l1', 3, '2026-12-01T00:00:00Z'), now)).toBe('Solid · Review due');
    expect(nodeCaption('locked', track.units[0].lessons[0], undefined, now)).toBe('Locked');
    expect(levelLabel(9)).toBe('Mastered');
    expect(dueLessons([row('a', 1, '2026-12-04T00:00:00Z'), row('b', 1, '2026-12-02T00:00:00Z'), row('c', 0, '2026-12-01T00:00:00Z')], now).map((r) => r.lessonId)).toEqual(['b', 'a']);
  });

  it('knows the tracks', () => {
    expect(isLearnTrack('ficc')).toBe(true);
    expect(isLearnTrack('law')).toBe(false);
    expect(isLearnTrack(undefined)).toBe(false);
  });
});
