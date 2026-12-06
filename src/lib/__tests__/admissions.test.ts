import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  ADMISSIONS_FOOTNOTE,
  answersToRecord,
  optionLetter,
  paragraphs,
  parseQuestionParams,
  parseTimedParams,
  planForTest,
  PLAN_LENGTH,
  questionParams,
  secondsLeft,
  secondsUsed,
  setSize,
  weakestTopic,
} from '../admissions/pages';
import {
  ADMISSIONS_PROGRESS_KEY,
  admissionsBank,
  admissionsSetMinutes,
  allAdmissionsBanks,
  buildAdmissionsSet,
  buildStudyPlan,
  filterQuestions,
  formatClock,
  markAdmissionsSet,
  parseAdmissionsProgress,
  recordAdmissionsAnswer,
  STARTER_CHECK_QUESTIONS,
  summariseTopics,
  topicStatus,
  type AdmissionsProgress,
} from '../admissions/practice';
import {
  forgetAdmissionsProgressCache,
  getAdmissionsProgress,
  recordAdmissionsAnswers,
  resetAdmissionsProgress,
  subscribeAdmissionsProgress,
} from '../admissions/progress';
import { ADMISSIONS_MODULES, admissionsModule, type AdmissionsQuestion } from '../admissions/types';

const mockStore = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockStore.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockStore.set(key, value),
  },
}));

const banks = allAdmissionsBanks();
const EM_DASH = /\u2014/;
const EN_DASH = /–/;

// Ported from the website's src/lib/__tests__/admissions-practice.test.ts. Its check against
// the universities facts file is left out: the app does not carry that file.
describe('the ESAT and TMUA question banks', () => {
  it('gives every question a unique id with its module prefix', () => {
    const seen = new Set<string>();
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        expect(question.id).toMatch(new RegExp(`^${module.idPrefix}-\\d{3}$`));
        expect(seen.has(question.id)).toBe(false);
        seen.add(question.id);
      }
    }
    expect(seen.size).toBeGreaterThan(200);
  });

  it('holds every question to the shape the screens rely on', () => {
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        const at = `${question.id}`;
        expect([at, module.topics.includes(question.topic)]).toEqual([at, true]);
        expect([1, 2, 3, 4, 5]).toContain(question.difficulty);
        expect(question.stem.trim().length).toBeGreaterThan(15);
        expect(question.options.length).toBeGreaterThanOrEqual(4);
        expect(question.options.length).toBeLessThanOrEqual(8);
        expect(new Set(question.options.map((option) => option.trim())).size).toBe(question.options.length);
        expect(Number.isInteger(question.answer)).toBe(true);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.solution.length).toBeGreaterThanOrEqual(2);
        for (const step of question.solution) expect(step.trim()).not.toBe('');
      }
    }
  });

  it('covers every topic, with enough questions for a paper-length set', () => {
    for (const module of ADMISSIONS_MODULES) {
      const bank = banks[module.id];
      expect(bank.length).toBeGreaterThanOrEqual(module.paperQuestions);
      for (const topic of module.topics) {
        expect([module.id, topic, bank.filter((question) => question.topic === topic).length >= 3]).toEqual([
          module.id,
          topic,
          true,
        ]);
      }
      expect(bank.filter((question) => question.difficulty === 5).length).toBeGreaterThanOrEqual(5);
    }
  });

  it('does not let the right answer sit in one place', () => {
    for (const module of ADMISSIONS_MODULES) {
      const bank = banks[module.id];
      const counts = new Map<number, number>();
      for (const question of bank) counts.set(question.answer, (counts.get(question.answer) ?? 0) + 1);
      expect(Math.max(...counts.values()) / bank.length).toBeLessThanOrEqual(0.4);
    }
  });

  it('never claims to be a real question and carries no markup or dashes', () => {
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        const text = [question.stem, ...question.options, ...question.solution].join('\n');
        expect(text).not.toMatch(/past paper|real question|UAT-UK|specimen/i);
        expect(text).not.toMatch(/\\frac|\\sqrt|\$\$|\*\*|<\/?[a-z]+>/);
        expect(text).not.toMatch(/the diagram|shown in the figure/i);
        expect(text).not.toMatch(EM_DASH);
        expect(text).not.toMatch(EN_DASH);
      }
    }
  });

  it('serves each module its own bank', () => {
    for (const module of ADMISSIONS_MODULES) {
      expect(admissionsBank(module.id).every((question) => question.id.startsWith(`${module.idPrefix}-`))).toBe(true);
    }
  });
});

describe('building and marking a set', () => {
  const module = admissionsModule('esat_maths1');
  const bank = banks.esat_maths1;

  it('builds the same set from the same seed, and a different one from another', () => {
    const ids = (seed: number) => buildAdmissionsSet(module, bank, 'paper', seed).map((question) => question.id);
    expect(ids(7)).toEqual(ids(7));
    expect(ids(7)).not.toEqual(ids(8));
  });

  it('sizes each kind of set and never repeats a question', () => {
    const check = buildAdmissionsSet(module, bank, 'check', 1);
    const paper = buildAdmissionsSet(module, bank, 'paper', 1);
    const hardest = buildAdmissionsSet(module, bank, 'hardest', 1);
    expect(check).toHaveLength(STARTER_CHECK_QUESTIONS);
    expect(paper).toHaveLength(module.paperQuestions);
    expect(hardest.every((question) => question.difficulty === 5)).toBe(true);
    for (const set of [check, paper, hardest]) {
      expect(new Set(set.map((question) => question.id)).size).toBe(set.length);
    }
    expect(setSize(module, 'check', bank)).toBe(check.length);
    expect(setSize(module, 'paper', bank)).toBe(paper.length);
    expect(setSize(module, 'hardest', bank)).toBe(hardest.length);
  });

  it('touches every topic in a starter check', () => {
    for (const entry of ADMISSIONS_MODULES) {
      const set = buildAdmissionsSet(entry, banks[entry.id], 'check', 3);
      const topics = new Set(set.map((question) => question.topic));
      expect(topics.size).toBe(Math.min(entry.topics.length, STARTER_CHECK_QUESTIONS));
    }
  });

  it("times a set at the paper's pace", () => {
    expect(admissionsSetMinutes(module, 27)).toBe(40);
    expect(admissionsSetMinutes(module, 10)).toBe(15);
    expect(admissionsSetMinutes(admissionsModule('tmua_paper1'), 20)).toBe(75);
    expect(admissionsSetMinutes(admissionsModule('tmua_paper1'), 10)).toBe(38);
    expect(admissionsSetMinutes(module, 1)).toBe(5);
  });

  it('marks right, wrong and blank, by topic, and records only what was answered', () => {
    const set = buildAdmissionsSet(module, bank, 'check', 5);
    const answers = set.map((question, index) =>
      index === 0 ? null : index === 1 ? (question.answer + 1) % question.options.length : question.answer,
    );
    const mark = markAdmissionsSet(module, set, answers);
    expect(mark.total).toBe(10);
    expect(mark.answered).toBe(9);
    expect(mark.correct).toBe(8);
    expect(mark.byTopic.reduce((sum, topic) => sum + topic.total, 0)).toBe(10);
    expect(mark.byTopic.reduce((sum, topic) => sum + topic.correct, 0)).toBe(8);

    const recorded = answersToRecord(set, answers);
    expect(recorded).toHaveLength(9);
    expect(recorded.filter((answer) => !answer.correct)).toEqual([{ questionId: set[1].id, correct: false }]);
  });

  it('names the topic that lost the largest share of its marks', () => {
    expect(
      weakestTopic({
        correct: 3,
        answered: 5,
        total: 6,
        byTopic: [
          { topic: 'Number', correct: 2, total: 3 },
          { topic: 'Algebra', correct: 0, total: 2 },
          { topic: 'Geometry', correct: 1, total: 1 },
        ],
      })?.topic,
    ).toBe('Algebra');
    expect(weakestTopic({ correct: 1, answered: 1, total: 1, byTopic: [{ topic: 'Number', correct: 1, total: 1 }] })).toBeUndefined();
  });

  it('formats the clock', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(75 * 60)).toBe('1:15:00');
    expect(formatClock(-4)).toBe('0:00');
  });

  it('reads the clock from timestamps, so time in the background still counts', () => {
    const start = 1_000_000;
    const ends = start + 15 * 60_000;
    expect(secondsLeft(ends, start)).toBe(900);
    expect(secondsLeft(ends, start + 1)).toBe(900);
    expect(secondsLeft(ends, start + 1000)).toBe(899);
    // Ten minutes in the background: the clock has moved on by ten minutes.
    expect(secondsLeft(ends, start + 10 * 60_000)).toBe(300);
    expect(secondsLeft(ends, ends + 5000)).toBe(0);
    expect(secondsUsed(start, start + 61_400, 15)).toBe(61);
    expect(secondsUsed(start, ends + 60_000, 15)).toBe(900);
    expect(secondsUsed(start, start - 5, 15)).toBe(0);
  });
});

describe('progress and the study plan', () => {
  const module = admissionsModule('esat_maths1');
  const bank = banks.esat_maths1;
  const inTopic = (topic: string): readonly AdmissionsQuestion[] => bank.filter((question) => question.topic === topic);

  it('counts attempts and keeps only the latest result', () => {
    let progress: AdmissionsProgress = {};
    progress = recordAdmissionsAnswer(progress, 'EM1-001', false, 1);
    progress = recordAdmissionsAnswer(progress, 'EM1-001', true, 2);
    expect(progress['EM1-001']).toEqual({ attempts: 2, correct: 1, lastCorrect: true, at: 2 });
  });

  it('survives whatever is in storage', () => {
    expect(parseAdmissionsProgress(null)).toEqual({});
    expect(parseAdmissionsProgress('')).toEqual({});
    expect(parseAdmissionsProgress('not json')).toEqual({});
    expect(parseAdmissionsProgress('[1,2]')).toEqual({});
    expect(parseAdmissionsProgress('null')).toEqual({});
    expect(parseAdmissionsProgress('42')).toEqual({});
    expect(
      parseAdmissionsProgress(
        JSON.stringify({
          good: { attempts: 1, correct: 1, lastCorrect: true, at: 5, extra: 'dropped' },
          bad: { attempts: 1, correct: 4, lastCorrect: true, at: 5 },
          zero: { attempts: 0, correct: 0, lastCorrect: false, at: 5 },
          negative: { attempts: 2, correct: -1, lastCorrect: false, at: 5 },
          wrongType: { attempts: '1', correct: 1, lastCorrect: true, at: 5 },
          worse: 'x',
          empty: null,
        }),
      ),
    ).toEqual({ good: { attempts: 1, correct: 1, lastCorrect: true, at: 5 } });
  });

  it('grades a topic from what was tried', () => {
    expect(topicStatus(6, 0, 0)).toBe('new');
    expect(topicStatus(6, 4, 1)).toBe('weak');
    expect(topicStatus(6, 4, 2)).toBe('building');
    expect(topicStatus(6, 2, 2)).toBe('building');
    expect(topicStatus(6, 5, 4)).toBe('secure');
    expect(topicStatus(2, 2, 2)).toBe('secure');
  });

  it('puts weak topics first and secure ones last', () => {
    let progress: AdmissionsProgress = {};
    for (const question of inTopic('Algebra').slice(0, 3)) {
      progress = recordAdmissionsAnswer(progress, question.id, false, 1);
    }
    for (const question of inTopic('Number').slice(0, 4)) {
      progress = recordAdmissionsAnswer(progress, question.id, true, 1);
    }
    const [first, second] = inTopic('Geometry');
    progress = recordAdmissionsAnswer(progress, first.id, true, 1);
    progress = recordAdmissionsAnswer(progress, second.id, false, 1);

    const plan = buildStudyPlan(summariseTopics(module, bank, progress));
    expect(plan[0]).toMatchObject({ topic: 'Algebra', status: 'weak' });
    expect(plan[1]).toMatchObject({ topic: 'Geometry', status: 'building' });
    expect(plan.at(-1)).toMatchObject({ topic: 'Number', status: 'secure' });
    expect(plan).toHaveLength(module.topics.length);
    for (const step of plan) expect(step.action).not.toBe('');
  });

  it('plans only the modules started, without secure topics, at most five steps', () => {
    expect(planForTest('esat', banks, {})).toMatchObject({ started: [], plan: [] });

    let progress: AdmissionsProgress = {};
    for (const question of banks.esat_physics.slice(0, 12)) {
      progress = recordAdmissionsAnswer(progress, question.id, false, 1);
    }
    const esat = planForTest('esat', banks, progress);
    expect(esat.modules.map((entry) => entry.module.id)).toEqual([
      'esat_maths1',
      'esat_maths2',
      'esat_physics',
      'esat_chemistry',
      'esat_biology',
    ]);
    expect(esat.started.map((entry) => entry.module.id)).toEqual(['esat_physics']);
    expect(esat.plan.length).toBeLessThanOrEqual(PLAN_LENGTH);
    expect(esat.plan.every((step) => step.moduleId === 'esat_physics' && step.status !== 'secure')).toBe(true);
    const physics = esat.started[0];
    expect(physics.tried).toBe(12);
    expect(physics.total).toBe(banks.esat_physics.length);
    expect(physics.counts.reduce((sum, entry) => sum + entry.count, 0)).toBe(physics.summaries.length);

    expect(planForTest('tmua', banks, progress).started).toEqual([]);
  });

  it('filters by topic, difficulty and what was got wrong', () => {
    const [first, second] = inTopic('Algebra');
    let progress: AdmissionsProgress = {};
    progress = recordAdmissionsAnswer(progress, first.id, false, 1);
    progress = recordAdmissionsAnswer(progress, second.id, true, 1);
    expect(filterQuestions(bank, progress, { topic: 'Algebra', show: 'wrong' }).map((q) => q.id)).toEqual([first.id]);
    expect(filterQuestions(bank, progress, { topic: 'Algebra', show: 'new' })).toHaveLength(inTopic('Algebra').length - 2);
    expect(filterQuestions(bank, progress, { difficulty: 5 }).every((q) => q.difficulty === 5)).toBe(true);
  });
});

describe('progress on the device', () => {
  beforeEach(() => {
    mockStore.clear();
    forgetAdmissionsProgressCache();
  });

  it("reads the website's key and shape, and keeps only good records", () => {
    mockStore.set(
      ADMISSIONS_PROGRESS_KEY,
      JSON.stringify({
        'EM1-001': { attempts: 2, correct: 1, lastCorrect: true, at: 9 },
        broken: { attempts: 1 },
      }),
    );
    expect(ADMISSIONS_PROGRESS_KEY).toBe('simplytk.admissions.progress.v1');
    expect(getAdmissionsProgress()).toEqual({ 'EM1-001': { attempts: 2, correct: 1, lastCorrect: true, at: 9 } });
  });

  it('starts empty when storage holds nothing or junk', () => {
    expect(getAdmissionsProgress()).toEqual({});
    forgetAdmissionsProgressCache();
    mockStore.set(ADMISSIONS_PROGRESS_KEY, '{oops');
    expect(getAdmissionsProgress()).toEqual({});
  });

  it('records answers, saves them and tells every screen', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeAdmissionsProgress(listener);
    recordAdmissionsAnswers(
      [
        { questionId: 'EM1-001', correct: true },
        { questionId: 'EM1-002', correct: false },
      ],
      100,
    );
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getAdmissionsProgress()).toEqual({
      'EM1-001': { attempts: 1, correct: 1, lastCorrect: true, at: 100 },
      'EM1-002': { attempts: 1, correct: 0, lastCorrect: false, at: 100 },
    });
    // Saved under the same JSON shape the website keeps.
    forgetAdmissionsProgressCache();
    expect(parseAdmissionsProgress(mockStore.get(ADMISSIONS_PROGRESS_KEY) ?? null)).toEqual(getAdmissionsProgress());

    recordAdmissionsAnswers([], 200);
    expect(listener).toHaveBeenCalledTimes(1);

    resetAdmissionsProgress();
    expect(getAdmissionsProgress()).toEqual({});
    expect(mockStore.get(ADMISSIONS_PROGRESS_KEY)).toBe('{}');
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    recordAdmissionsAnswers([{ questionId: 'EM1-003', correct: true }], 300);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('screen params and text', () => {
  it('reads the bank params as the website reads its search, dropping what it does not know', () => {
    expect(parseQuestionParams({})).toEqual({ module: 'esat_maths1', topic: undefined, difficulty: undefined, show: 'all' });
    expect(parseQuestionParams({ module: 'tmua_paper2', topic: 'Logic of arguments', difficulty: '5', show: 'wrong' })).toEqual({
      module: 'tmua_paper2',
      topic: 'Logic of arguments',
      difficulty: 5,
      show: 'wrong',
    });
    // A topic from another module, a bad difficulty and an unknown filter are all ignored.
    expect(parseQuestionParams({ module: 'esat_physics', topic: 'Algebra', difficulty: '9', show: 'everything' })).toEqual({
      module: 'esat_physics',
      topic: undefined,
      difficulty: undefined,
      show: 'all',
    });
    expect(parseQuestionParams({ module: ['esat_biology', 'x'], difficulty: '2.5' })).toMatchObject({
      module: 'esat_biology',
      difficulty: undefined,
    });
  });

  it('reads the timed params', () => {
    expect(parseTimedParams({})).toEqual({ module: 'esat_maths1', set: 'check' });
    expect(parseTimedParams({ module: 'esat_chemistry', set: 'hardest' })).toEqual({ module: 'esat_chemistry', set: 'hardest' });
    expect(parseTimedParams({ module: 'nope', set: 'mock' })).toEqual({ module: 'esat_maths1', set: 'check' });
  });

  it('writes bank params with the defaults left out', () => {
    expect(questionParams({ module: 'esat_maths1' })).toEqual({ module: 'esat_maths1' });
    expect(questionParams({ module: 'esat_maths1', topic: 'Number', difficulty: 3, show: 'all' })).toEqual({
      module: 'esat_maths1',
      topic: 'Number',
      difficulty: '3',
    });
    expect(questionParams({ module: 'esat_maths1', show: 'new' })).toEqual({ module: 'esat_maths1', show: 'new' });
    expect(parseQuestionParams(questionParams({ module: 'esat_maths2', topic: 'Integration', show: 'wrong' }))).toEqual({
      module: 'esat_maths2',
      topic: 'Integration',
      difficulty: undefined,
      show: 'wrong',
    });
  });

  it('splits paragraphs on blank lines and letters options', () => {
    expect(paragraphs('One\nline\n\nTwo\n\n\n')).toEqual(['One\nline', 'Two']);
    expect(optionLetter(0)).toBe('A');
    expect(optionLetter(7)).toBe('H');
    expect(optionLetter(8)).toBe('9');
  });
});

// The website's rules for the section: the practice screens never predict a score, never
// call a set a mock paper, say they are independent, and keep the record off the server.
describe('the practice screens keep the section rules', () => {
  const root = join(__dirname, '..', '..', '..');
  const read = (path: string) => readFileSync(join(root, path), 'utf8');
  const screens = ['src/app/admissions/index.tsx', 'src/app/admissions/timed.tsx', 'src/app/admissions/plan.tsx'];
  const sources = [
    ...screens,
    'src/components/admissions/question-view.tsx',
    'src/components/admissions/timed-set.tsx',
    'src/components/admissions/practice-scroll.tsx',
    'src/hooks/use-admissions-progress.ts',
    'src/lib/admissions/pages.ts',
    'src/lib/admissions/practice.ts',
    'src/lib/admissions/progress.ts',
    'src/lib/admissions/types.ts',
  ];

  it('carries the non-affiliation line on every screen', () => {
    expect(ADMISSIONS_FOOTNOTE).toContain('simplytk is independent');
    for (const screen of screens) expect([screen, read(screen).includes('<Footnote />')]).toEqual([screen, true]);
  });

  it('offers no predicted score, grade or mock paper', () => {
    for (const path of sources) {
      const source = read(path);
      expect(source).not.toMatch(/predicted (score|grade|band)s? (of|is|:)/i);
      expect(source).not.toMatch(/mock (paper|exam)/i);
      expect(source).not.toMatch(/real-style|exam-style/i);
    }
  });

  it('keeps the record on the device, with no server call', () => {
    for (const path of sources) expect(read(path)).not.toMatch(/supabase|site-api|access_token|fetch\(/);
  });

  it('has no em or en dashes anywhere in the section', () => {
    const bankFiles = ['esat-biology', 'esat-chemistry', 'esat-maths1', 'esat-maths2', 'esat-physics', 'tmua-paper1', 'tmua-paper2'];
    for (const path of [...sources, ...bankFiles.map((name) => `src/lib/admissions/bank/${name}.ts`)]) {
      const source = read(path);
      expect([path, EM_DASH.test(source), EN_DASH.test(source)]).toEqual([path, false, false]);
    }
  });
});
