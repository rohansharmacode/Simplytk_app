import {
  assessmentWeightProblem,
  bandRange,
  clampMark,
  emptyBook,
  newAssessment,
  newModule,
  overallSummary,
  presetFor,
  removeLastYear,
  targetStatus,
  type GradeBook,
} from '@/lib/grades';
import { planFor, PLAN_LENGTH } from '@/lib/admissions/plan';
import { courseCopyFor } from '@/lib/interviews/university';
import { admissionsBank, markAdmissionsSet, summariseTopics } from '@/lib/admissions/practice';
import {
  getAdmissionsProgress,
  recordAdmissionsAnswers,
  resetAdmissionsCacheForTests,
  resetAdmissionsProgress,
} from '@/lib/admissions/progress';
import { answersToRecord, blanksLine, newSeed, resultLine, secondsLeft, setSize, weakestTopic } from '@/lib/admissions/timed';
import { admissionsModule, modulesForTest } from '@/lib/admissions/types';
import {
  apprenticeshipLevel,
  cycleYear,
  DEGREE_APPRENTICESHIP_FRAGMENTS,
  degreeApprenticeshipsCopy,
} from '@/lib/universities/apprenticeship-level';
import { checkedLine, coursesFor, interviewPracticeFor, shortFacts, STAGES, todayIso } from '@/lib/universities/guide';
import { IMPERIAL_COURSES } from '@/lib/universities/imperial';
import { parentsSections } from '@/lib/universities/parents';
import { notInAppMessage, PS_REVIEW_INCLUDED } from '@/lib/universities/ps-review';

jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
    },
  };
});

describe('the Imperial guide', () => {
  it('writes today as an ISO day on the phone’s clock', () => {
    expect(todayIso(new Date(2026, 11, 6, 23, 30))).toBe('2026-12-06');
    expect(todayIso(new Date(2027, 0, 5))).toBe('2027-01-05');
  });

  it('filters courses by test', () => {
    expect(coursesFor(IMPERIAL_COURSES, 'all')).toHaveLength(IMPERIAL_COURSES.length);
    const tmua = coursesFor(IMPERIAL_COURSES, 'tmua');
    expect(tmua.length).toBeGreaterThan(0);
    expect(tmua.every((course) => course.test === 'tmua')).toBe(true);
  });

  it('gives every course its short facts and the interview practice the site links', () => {
    for (const course of IMPERIAL_COURSES) {
      const facts = shortFacts(course);
      expect(facts.test.length).toBeGreaterThan(0);
      expect(facts.interview.length).toBeGreaterThan(0);
    }
    const byId = (id: string) => IMPERIAL_COURSES.find((course) => course.id === id)!;
    expect(interviewPracticeFor(byId('efds'))).toBe('/efds-interview');
    expect(interviewPracticeFor(byId('eee'))).toBe('/engineering-interview');
    expect(interviewPracticeFor(byId('mathematics'))).toBeNull();
  });

  it('lists only free tools in the stages', () => {
    const paths = STAGES.flatMap((stage) => stage.free.map((tool) => tool.path));
    expect(paths).not.toContain('/personal-statement-review');
    expect(paths).not.toContain('/efds-playbook');
    expect(checkedLine('10 November 2026')).toContain('on 10 November 2026');
  });
});

describe('degree apprenticeships', () => {
  it('calls a role a degree apprenticeship only when its title says so', () => {
    expect(apprenticeshipLevel('Technology Degree Apprenticeship 2027')).toBe('degree');
    expect(apprenticeshipLevel('Solicitor Apprenticeship Programme')).toBe('degree');
    expect(apprenticeshipLevel('Software Engineering Apprenticeship - Level 6')).toBe('degree');
    expect(apprenticeshipLevel('2027 Finance Apprenticeship Programme (London)')).toBeNull();
    expect(apprenticeshipLevel('2027 BrightStart Higher Apprenticeship')).toBe('higher');
    expect(apprenticeshipLevel('School Leaver Programme (Autumn 2027)')).toBe('school_leaver');
  });

  it('keeps the fragments safe to put in a database filter string', () => {
    for (const fragment of DEGREE_APPRENTICESHIP_FRAGMENTS) expect(fragment).toMatch(/^[a-z0-9 ]+$/);
  });

  it('counts the cycle from July', () => {
    expect(cycleYear(new Date(Date.UTC(2026, 5, 30)))).toBe(2026);
    expect(cycleYear(new Date(Date.UTC(2026, 6, 1)))).toBe(2027);
  });

  it('describes what is live, with the firms and the deadlines close at hand', () => {
    const now = new Date(Date.UTC(2026, 11, 6));
    const soon = new Date(Date.UTC(2026, 11, 10)).toISOString();
    const later = new Date(Date.UTC(2027, 2, 1)).toISOString();
    const copy = degreeApprenticeshipsCopy(
      [
        { deadline: soon, companies: { name: 'PwC' } },
        { deadline: later, companies: { name: 'BT' } },
        { deadline: null, companies: { name: 'PwC' } },
      ],
      now,
    );
    expect(copy.title).toBe('Degree apprenticeships 2027');
    expect(copy.live).toBe(
      'Right now there are 3 live degree apprenticeships, including roles at PwC and BT, and 1 has a deadline within the next two weeks.',
    );
    expect(degreeApprenticeshipsCopy([], now).live).toMatch(/^No degree apprenticeships are open/);
  });
});

describe('timed sets', () => {
  const module = admissionsModule('esat_maths1');
  const bank = admissionsBank('esat_maths1');

  it('sizes each kind of set', () => {
    expect(setSize(module, 'check', bank)).toBe(10);
    expect(setSize(module, 'paper', bank)).toBe(27);
    expect(setSize(module, 'hardest', bank)).toBe(bank.filter((q) => q.difficulty === 5).length);
  });

  it('counts the clock down from an end time', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 12_000)).toBe(0);
    expect(newSeed(2147483648)).toBe(1);
  });

  it('words the result and finds the weakest topic', () => {
    const questions = bank.slice(0, 3);
    const answers = [questions[0].answer, null, (questions[2].answer + 1) % questions[2].options.length];
    const mark = markAdmissionsSet(module, questions, answers);
    expect(resultLine({ answers, secondsUsed: 185, timedOut: false }, 10, mark)).toBe('Finished in 3:05 of 10:00, with 1 left blank.');
    expect(resultLine({ answers, secondsUsed: 600, timedOut: true }, 10, mark)).toBe('Time ran out at 10 minutes, with 1 left blank.');
    expect(weakestTopic(mark)).toBe(questions[1].topic);
    expect(weakestTopic(markAdmissionsSet(module, [questions[0]], [questions[0].answer]))).toBeNull();
    expect(blanksLine(answers)).toBe('1 left');
    expect(blanksLine([1, 2])).toBe('All answered');
  });

  it('records answered questions only', () => {
    const questions = bank.slice(0, 2);
    expect(answersToRecord(questions, [questions[0].answer, null])).toEqual([{ questionId: questions[0].id, correct: true }]);
  });
});

describe('the practice record on the phone', () => {
  beforeEach(() => {
    resetAdmissionsProgress();
  });

  it('keeps answers in storage and reads them back', () => {
    recordAdmissionsAnswers([{ questionId: 'EM1-001', correct: false }], 1000);
    recordAdmissionsAnswers([{ questionId: 'EM1-001', correct: true }], 2000);
    resetAdmissionsCacheForTests();
    expect(getAdmissionsProgress()['EM1-001']).toEqual({ attempts: 2, correct: 1, lastCorrect: true, at: 2000 });
  });

  it('plans only the modules started, weakest first, five steps at most', () => {
    const modules = modulesForTest('esat');
    const bank = admissionsBank('esat_maths1');
    recordAdmissionsAnswers(bank.slice(0, 12).map((q) => ({ questionId: q.id, correct: false })));
    const summaries = modules.map((module) => ({
      module,
      summaries: summariseTopics(module, admissionsBank(module.id), getAdmissionsProgress()),
    }));
    const { started, plan } = planFor(summaries);
    expect(started).toBe(1);
    expect(plan.length).toBeLessThanOrEqual(PLAN_LENGTH);
    expect(plan[0].status).toBe('weak');
    expect(plan.every((step) => step.moduleId === 'esat_maths1')).toBe(true);
  });
});

describe('the grades tracker page', () => {
  const book = (marks: (number | null)[], weights = [10, 30, 60]): GradeBook => ({
    ...emptyBook(),
    weights,
    modules: marks.map((mark, index) => {
      const module = newModule(index + 1);
      return { ...module, assessments: [{ ...newAssessment('Exam', 100), mark }] };
    }),
  });

  it('says what the target needs', () => {
    const empty = book([]);
    expect(targetStatus(empty, overallSummary(empty))).toEqual({ value: 'Final', label: 'No years left' });
    const year1 = book([65]);
    expect(targetStatus(year1, overallSummary(year1))).toEqual({ value: '60%', label: 'Needed for a 2:1' });
    const done = book([65, 65, 65]);
    expect(targetStatus(done, overallSummary(done))).toEqual({ value: 'Secured', label: '2:1' });
    const low = book([10, 10], [10, 80, 10]);
    expect(targetStatus(low, overallSummary(low)).value).toBe('Out of reach');
  });

  it('reads typed marks and shows the bands', () => {
    expect(clampMark('')).toBeNull();
    expect(clampMark('120')).toBe(100);
    expect(clampMark('-4')).toBe(0);
    expect(clampMark('67.5')).toBe(67.5);
    expect(bandRange(0)).toBe('70+');
    expect(bandRange(1)).toBe('60 to 69');
  });

  it('knows the preset, drops a year with its modules, and checks assessment weights', () => {
    expect(presetFor([10, 30, 60])).toBe('10-30-60');
    expect(presetFor([20, 30, 50])).toBe('custom');
    const four = book([60, 60, 60, 60], [0, 20, 40, 40]);
    const three = removeLastYear(four);
    expect(three.weights).toEqual([0, 20, 40]);
    expect(three.modules.every((m) => m.year <= 3)).toBe(true);
    expect(removeLastYear({ ...emptyBook(), weights: [100] }).weights).toEqual([100]);
    expect(assessmentWeightProblem({ assessments: [newAssessment('a', 60), newAssessment('b', 30)] })).toBe('Weights total 90%');
    expect(assessmentWeightProblem({ assessments: [newAssessment('a', 100)] })).toBeNull();
  });
});

describe('selling nothing on iOS', () => {
  it('leaves the paying section out of the parents page on iOS', () => {
    expect(parentsSections(true).some((section) => section.sells)).toBe(false);
    expect(parentsSections(false).some((section) => section.sells)).toBe(true);
  });

  it('says reviews are not in the iOS app without pointing anywhere', () => {
    expect(notInAppMessage('Personal statement reviews')).toBe(
      'Personal statement reviews are not available in the iOS app. Everything free works here as it does on the web.',
    );
    expect(PS_REVIEW_INCLUDED.some((line) => /£/.test(line))).toBe(false);
  });
});

describe('courseCopyFor', () => {
  it('words EFDS, engineering and careers modules as their own pages do', () => {
    expect(courseCopyFor('efds-prices').solutionHeading).toBe('A strong line of reasoning');
    expect(courseCopyFor('eng-circuits').solutionHeading).toBe('One clear way through');
    expect(courseCopyFor('eng-circuits').web.path).toBe('/engineering-interview');
    expect(courseCopyFor('quant-mental').solutionHeading).toBe('Worked solution');
    expect(courseCopyFor('quant-mental').web.path).toBe('/interview-course');
  });
});
