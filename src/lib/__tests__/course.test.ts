import {
  bandLabel,
  bandsByQuestion,
  bandTone,
  canAsk,
  courseProgress,
  coursePathFor,
  drillChipLabel,
  moduleProgress,
  pickTrack,
  trackStats,
  withBand,
} from '@/lib/course';
import type { CourseTrack } from '@/lib/site-api';

const track = (id: string, modules: CourseTrack['modules']): CourseTrack => ({ id, label: id, description: '', modules });
const quant = track('quant', [
  {
    id: 'mental-arithmetic',
    title: 'Mental arithmetic',
    objectives: [],
    drills: [
      { label: 'Mental maths drill', to: '/mental-maths' },
      { label: 'Fast fractions', to: '/fast-fractions' },
    ],
    questionCount: 2,
    questionIds: ['a', 'b'],
  },
  {
    id: 'probability-foundations',
    title: 'Probability',
    objectives: [],
    drills: [{ label: 'Mental maths drill', to: '/mental-maths' }],
    questionCount: 1,
    questionIds: ['c'],
  },
]);
const ib = track('ib', [
  {
    id: 'accounting-linkage',
    title: 'Accounting',
    objectives: [],
    drills: [{ label: 'Accounting MCQ drill', to: '/practice', practiceTopic: 'accounting' }],
    questionCount: 1,
    questionIds: ['d'],
  },
]);

describe('course', () => {
  it('names bands and clamps odd values', () => {
    expect(bandLabel(5)).toBe('Interview-ready');
    expect(bandLabel(3)).toBe('Partial answer');
    expect(bandLabel(9)).toBe('Interview-ready');
    expect(bandLabel(-1)).toBe('No attempt');
    expect(bandTone(5)).toBe('green');
    expect(bandTone(4)).toBe('blue');
    expect(bandTone(1)).toBe('red');
  });

  it('builds drill paths with their topic', () => {
    expect(coursePathFor({ label: 'Accounting', to: '/practice', practiceTopic: 'accounting' })).toBe(
      '/practice?topic=accounting',
    );
    expect(coursePathFor({ label: 'Mental maths', to: '/drills/mental-maths' })).toBe('/drills/mental-maths');
  });

  it('keeps the latest band per question, as the site stores it', () => {
    const bands = bandsByQuestion([
      { questionId: 'a', band: 5 },
      { questionId: 'a', band: 2 },
      { questionId: 'b', band: 3 },
    ]);
    expect(bands.get('a')).toBe(2);
    const marked = withBand([{ questionId: 'a', band: 5 }, { questionId: 'b', band: 3 }], 'a', 1);
    expect(marked).toEqual([
      { questionId: 'b', band: 3 },
      { questionId: 'a', band: 1 },
    ]);
  });

  it('counts a question answered only above No attempt', () => {
    const bands = bandsByQuestion([
      { questionId: 'a', band: 5 },
      { questionId: 'b', band: 0 },
      { questionId: 'c', band: 3 },
      { questionId: 'z', band: 5 },
    ]);
    expect(moduleProgress(['a', 'b', 'c', 'x'], bands)).toEqual({ answered: 2, ready: 1, total: 4 });
  });

  it('counts course progress over the listed tracks only', () => {
    const bands = bandsByQuestion([
      { questionId: 'a', band: 5 },
      { questionId: 'd', band: 4 },
      { questionId: 'efds-1', band: 5 },
    ]);
    expect(courseProgress([quant, ib], bands)).toMatchObject({ answered: 2, ready: 1 });
    // A site build without question ids counts every row.
    const bare = track('quant', [{ ...quant.modules[0], questionIds: undefined }]);
    expect(courseProgress([bare], bands)).toMatchObject({ answered: 3, ready: 2 });
  });

  it('sizes a track and picks the one a link asks for', () => {
    expect(trackStats(quant)).toEqual({ modules: 2, questions: 3, drills: 2 });
    expect(pickTrack([ib, quant], 'ib')?.id).toBe('ib');
    expect(pickTrack([ib, quant], 'nope')?.id).toBe('quant');
    expect(pickTrack([ib], undefined)?.id).toBe('ib');
    expect(pickTrack([], 'quant')).toBeUndefined();
  });

  it('drops the word drill from a drill link', () => {
    expect(drillChipLabel('Accounting MCQ drill')).toBe('Accounting MCQ');
    expect(drillChipLabel('Full case interview')).toBe('Full case interview');
  });

  it('wants a real attempt before asking the tutor', () => {
    expect(canAsk('  yes ')).toBe(true);
    expect(canAsk(' a ')).toBe(false);
  });
});
