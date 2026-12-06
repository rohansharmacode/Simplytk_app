import {
  LOGIC_COPY,
  LOGIC_EXAMPLE,
  logicSummary,
} from '../drills/logical-statements';
import {
  advanceQuiz,
  bestVariant,
  currentItem,
  expireQuiz,
  formatClock,
  isRunOver,
  pickQuizAnswer,
  probabilityCopy,
  probabilityScore,
  questionsExpired,
  secondsLeft,
  skipQuiz,
  startQuizRun,
} from '../drills/probability';
import { closestOption, explainProbability, explanationVerdict } from '../drills/probability-explain';
import { countDepartures, departureText, examGapText } from '../drills/site/exam-conditions';
import {
  generateLogicSession,
  LOGIC_DURATION,
  LOGIC_ITEM_COUNT,
  LOGIC_OPTIONS,
  isLogicItem,
} from '../drills/site/logic-statements';
import {
  generateProbabilitySession,
  labelValue,
  PROBABILITY_OPTIONS,
  PROBABILITY_PROBLEM_COUNT,
  writeOption,
  type ProbabilityProblem,
} from '../drills/site/probability-bank';
import { generateProbabilityHardSession, PROBABILITY_HARD_QUESTIONS } from '../drills/site/probability-hard-bank';
import { PROBABILITY_HARD, PROBABILITY_STANDARD } from '../drills/site/probability-modes';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Item = { id: number; answer: string };
const items: Item[] = [
  { id: 1, answer: 'a' },
  { id: 2, answer: 'b' },
  { id: 3, answer: 'c' },
];
const answerOf = (item: Item) => item.answer;

describe('quiz run', () => {
  it('counts a right pick and holds the question until it advances', () => {
    let run = startQuizRun(items);
    run = pickQuizAnswer(run, 'a', answerOf);
    expect(run).toMatchObject({ index: 0, picked: 'a', correct: 1, wrong: 0 });
    expect(run.missed).toHaveLength(0);
    // A second tap during the reveal changes nothing.
    expect(pickQuizAnswer(run, 'x', answerOf)).toBe(run);
    run = advanceQuiz(run);
    expect(run).toMatchObject({ index: 1, picked: null });
    expect(currentItem(run)?.id).toBe(2);
  });

  it('keeps a wrong pick for the review', () => {
    const run = pickQuizAnswer(startQuizRun(items), 'z', answerOf);
    expect(run).toMatchObject({ correct: 0, wrong: 1 });
    expect(run.missed).toEqual([{ item: items[0], picked: 'z', expired: false }]);
  });

  it('skips, but not while a pick is showing', () => {
    let run = skipQuiz(startQuizRun(items));
    expect(run).toMatchObject({ index: 1, skipped: 1 });
    expect(run.missed[0]).toEqual({ item: items[0], picked: null, expired: false });
    const picked = pickQuizAnswer(run, 'b', answerOf);
    expect(skipQuiz(picked)).toBe(picked);
    run = advanceQuiz(picked);
    run = skipQuiz(run);
    expect(isRunOver(run)).toBe(true);
    expect(skipQuiz(run)).toBe(run);
    expect(advanceQuiz(run)).toBe(run);
  });

  it('times out as many questions as the clocks that passed, and no more than are left', () => {
    let run = expireQuiz(startQuizRun(items), 2);
    expect(run).toMatchObject({ index: 2, skipped: 2 });
    expect(run.missed.every((entry) => entry.expired && entry.picked === null)).toBe(true);
    run = expireQuiz(run, 5);
    expect(run).toMatchObject({ index: 3, skipped: 3 });
    expect(isRunOver(run)).toBe(true);
  });

  it('counts the clocks a late tick covers', () => {
    expect(questionsExpired(1000, 1000, 90_000)).toBe(1);
    expect(questionsExpired(1000, 1000 + 89_999, 90_000)).toBe(1);
    expect(questionsExpired(1000, 1000 + 90_000, 90_000)).toBe(2);
    expect(questionsExpired(1000, 1000 + 7 * 90_000 + 5, 90_000)).toBe(8);
    expect(questionsExpired(5000, 1000, 90_000)).toBe(1);
  });

  it('floors the probability score once, at the end, like the site and its server', () => {
    // wrong, wrong, right, right: 0, not the 2 that clamping as you go would give.
    expect(probabilityScore({ correct: 2, wrong: 2 })).toBe(0);
    expect(probabilityScore({ correct: 1, wrong: 4 })).toBe(0);
    expect(probabilityScore({ correct: 9, wrong: 3 })).toBe(6);
  });

  it('writes clocks and seconds left', () => {
    expect(formatClock(360)).toBe('6:00');
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(9.2)).toBe('0:10');
    expect(formatClock(-3)).toBe('0:00');
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 10_000)).toBe(0);
    expect(secondsLeft(10_000, 12_000)).toBe(0);
  });

  it('keeps exam bests apart', () => {
    expect(bestVariant(true)).toBe('exam');
    expect(bestVariant(false)).toBe('best');
  });
});

describe('probability modes', () => {
  it('match the site', () => {
    expect(PROBABILITY_STANDARD).toMatchObject({ clock: { kind: 'run', seconds: 360 }, feedback: true, notation: 'percent' });
    expect(PROBABILITY_HARD).toMatchObject({
      clock: { kind: 'question', seconds: 90, questions: 30 },
      feedback: false,
      closest: true,
      exam: true,
      notation: 'decimal',
    });
  });

  it('describe each mode in plain copy without em dashes', () => {
    for (const mode of [PROBABILITY_STANDARD, PROBABILITY_HARD]) {
      const copy = probabilityCopy(mode);
      expect(copy.rules.length).toBeGreaterThan(2);
      expect([copy.intro, ...copy.rules].join(' ')).not.toMatch(/—/);
    }
    expect(probabilityCopy(PROBABILITY_STANDARD).rules[0]).toMatch(/^6 minutes/);
    expect(probabilityCopy(PROBABILITY_HARD).rules[0]).toMatch(/^30 questions, each on its own 90 second clock/);
  });
});

function checkProblem(problem: ProbabilityProblem) {
  expect(problem.options).toHaveLength(PROBABILITY_OPTIONS);
  expect(new Set(problem.options).size).toBe(PROBABILITY_OPTIONS);
  expect(problem.options).toContain(problem.answerLabel);
  const values = problem.options.map(labelValue);
  expect([...values].sort((a, b) => a - b)).toEqual(values);
  expect(problem.prompt.length).toBeGreaterThan(10);
}

describe('probability banks', () => {
  it('build a full standard session of sound questions', () => {
    const session = generateProbabilitySession(seeded(7));
    expect(session).toHaveLength(PROBABILITY_PROBLEM_COUNT);
    session.forEach(checkProblem);
  });

  it('build a hard session of 30 sound questions with the closest option right', () => {
    for (let seed = 1; seed <= 5; seed += 1) {
      const session = generateProbabilityHardSession(seeded(seed));
      expect(session).toHaveLength(PROBABILITY_HARD_QUESTIONS);
      session.forEach((problem) => {
        checkProblem(problem);
        expect(closestOption(problem.options, problem.answer)).toBe(problem.answerLabel);
      });
      expect(new Set(session.map((p) => p.prompt)).size).toBe(session.length);
    }
  });

  it('write options in each notation', () => {
    expect(writeOption('25%', 'percent')).toBe('25%');
    expect(writeOption('25%', 'decimal')).toBe('0.25');
    expect(writeOption('12345', 'decimal')).toBe('12,345');
  });

  it('explain the questions the review shows', () => {
    const problems = [
      ...generateProbabilitySession(seeded(3), 60).map((problem) => ({ problem, notation: 'percent' as const })),
      ...generateProbabilityHardSession(seeded(4)).map((problem) => ({ problem, notation: 'decimal' as const })),
    ];
    let explained = 0;
    for (const { problem, notation } of problems) {
      const explanation = explainProbability(problem, notation);
      if (!explanation) {
        expect(problem.working.length).toBeGreaterThan(0);
        continue;
      }
      explained += 1;
      expect(explanation.steps.length).toBeGreaterThan(0);
      expect(explanationVerdict(problem, explanation, notation)).toMatch(/\.$/);
    }
    expect(explained).toBe(problems.length);
  });
});

describe('logical statements', () => {
  it('builds sixteen items with all three verdicts', () => {
    for (let seed = 1; seed <= 3; seed += 1) {
      const session = generateLogicSession(seeded(seed));
      expect(session).toHaveLength(LOGIC_ITEM_COUNT);
      for (const item of session) {
        expect(isLogicItem(item)).toBe(true);
        expect(item.options).toEqual([...LOGIC_OPTIONS]);
        expect(item.explanation.length).toBeGreaterThan(0);
      }
      expect(new Set(session.map((item) => item.answer)).size).toBe(3);
      const tiers = session.map((item) => item.tier);
      expect([...tiers].sort((a, b) => a - b)).toEqual(tiers);
    }
  });

  it('scores one per right answer with nothing deducted', () => {
    const session = generateLogicSession(seeded(9));
    let run = startQuizRun(session);
    run = advanceQuiz(pickQuizAnswer(run, session[0].answer, (item) => item.answer));
    const wrong = LOGIC_OPTIONS.find((label) => label !== session[1].answer)!;
    run = advanceQuiz(pickQuizAnswer(run, wrong, (item) => item.answer));
    run = skipQuiz(run);
    expect(run).toMatchObject({ correct: 1, wrong: 1, skipped: 1, index: 3 });
    expect(run.missed.map((entry) => entry.picked)).toEqual([wrong, null]);
  });

  it('has the site example and copy', () => {
    expect(isLogicItem(LOGIC_EXAMPLE)).toBe(true);
    expect(LOGIC_EXAMPLE.answer).toBe('Never true');
    expect(LOGIC_COPY.intro).toBe(`16 always, sometimes or never true items, in ${LOGIC_DURATION / 60} minutes.`);
    expect(logicSummary(2, 3)).toBe('2 wrong, 3 skipped');
  });
});

describe('exam conditions', () => {
  it('folds leaving the app (inactive, then background) into one departure', () => {
    expect(
      countDepartures([
        { type: 'blur', t: 1000 },
        { type: 'hidden', t: 1200 },
        { type: 'blur', t: 9000 },
      ]),
    ).toBe(2);
    expect(departureText(0)).toMatch(/stayed on the test/);
  });

  it('compares closed-book and open-book bests', () => {
    expect(examGapText({ examBest: null, openBest: 10, examRuns: 0, openRuns: 0 })).toBeNull();
    expect(examGapText({ examBest: 8, openBest: 10, examRuns: 0, openRuns: 0 })).toMatch(/20% gap/);
  });
});
