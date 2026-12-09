import {
  CASE_MATHS_KINDS,
  CASE_MATHS_MAX_SCORE,
  CASE_MATHS_POINTS,
  CASE_MATHS_QUESTIONS,
  CASE_MATHS_SECONDS,
  CASE_MATHS_SPEED_BONUS,
  drawCaseMathsQuestions,
  formatCaseNumber,
  isCaseAnswerCorrect,
  parseCaseAnswer,
  scoreCaseAnswer,
  type CaseMathsQuestion,
} from '../interviews/case-maths';

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('drawCaseMathsQuestions', () => {
  it('draws the asked number of questions, every kind once before any repeat', () => {
    const run = drawCaseMathsQuestions(CASE_MATHS_KINDS.length, seeded(7));
    expect(run).toHaveLength(CASE_MATHS_KINDS.length);
    expect(new Set(run.map((q) => q.kind)).size).toBe(CASE_MATHS_KINDS.length);
    const longer = drawCaseMathsQuestions(CASE_MATHS_KINDS.length + 3, seeded(7));
    expect(longer).toHaveLength(CASE_MATHS_KINDS.length + 3);
  });

  it('is reproducible from a seed', () => {
    const a = drawCaseMathsQuestions(CASE_MATHS_QUESTIONS, seeded(42));
    const b = drawCaseMathsQuestions(CASE_MATHS_QUESTIONS, seeded(42));
    expect(a).toEqual(b);
  });

  it('generates finite answers with a method and no em dashes, across many seeds', () => {
    for (let seed = 1; seed < 400; seed += 1) {
      for (const q of drawCaseMathsQuestions(CASE_MATHS_KINDS.length, seeded(seed))) {
        expect(Number.isFinite(q.answer)).toBe(true);
        if (q.kind !== 'percent_change') expect(q.answer).toBeGreaterThan(0);
        expect(q.tolerance).toBeGreaterThanOrEqual(0);
        expect(q.method.length).toBeGreaterThan(5);
        expect(q.prompt).not.toContain(String.fromCharCode(0x2014));
        expect(q.method).not.toContain(String.fromCharCode(0x2014));
      }
    }
  });

  it('keeps the exact kinds exact and the estimates within consultant rounding', () => {
    const seen = new Map<string, CaseMathsQuestion>();
    for (let seed = 1; seen.size < CASE_MATHS_KINDS.length; seed += 1) {
      for (const q of drawCaseMathsQuestions(CASE_MATHS_KINDS.length, seeded(seed))) {
        seen.set(q.kind, q);
      }
    }
    expect(seen.get('break_even')?.tolerance).toBe(0);
    expect(seen.get('sizing')?.tolerance).toBe(0);
    expect(seen.get('rule_of_72')?.tolerance).toBe(1);
    expect(seen.get('cagr')?.tolerance).toBe(1.5);
    expect(Number.isInteger(seen.get('break_even')?.answer)).toBe(true);
    // Every exact kind accepts its own formatted answer typed back in.
    for (let seed = 1; seed < 300; seed += 1) {
      for (const q of drawCaseMathsQuestions(CASE_MATHS_KINDS.length, seeded(seed))) {
        const typed = parseCaseAnswer(formatCaseNumber(q.answer));
        expect(isCaseAnswerCorrect(q, typed)).toBe(true);
      }
    }
    expect(Number.isInteger(seen.get('big_divide')?.answer)).toBe(true);
  });
});

describe('parseCaseAnswer', () => {
  it("reads consultants' shorthand", () => {
    expect(parseCaseAnswer('1,200,000')).toBe(1_200_000);
    expect(parseCaseAnswer('1.2m')).toBe(1_200_000);
    expect(parseCaseAnswer('£3.6M')).toBe(3_600_000);
    expect(parseCaseAnswer('450k')).toBe(450_000);
    expect(parseCaseAnswer('2bn')).toBe(2_000_000_000);
    expect(parseCaseAnswer('12%')).toBe(12);
    expect(parseCaseAnswer('HK$ 80k')).toBe(80_000);
    expect(parseCaseAnswer('S$25')).toBe(25);
    expect(parseCaseAnswer('-8.5')).toBe(-8.5);
    expect(parseCaseAnswer('2.5 years')).toBe(2.5);
    expect(parseCaseAnswer('80,000 units')).toBe(80_000);
    expect(parseCaseAnswer('12% a year')).toBe(12);
    expect(parseCaseAnswer('9 yrs')).toBe(9);
    expect(parseCaseAnswer('3 months')).toBe(3);
    expect(Number.isNaN(parseCaseAnswer('about twelve'))).toBe(true);
    expect(Number.isNaN(parseCaseAnswer(''))).toBe(true);
  });
});

describe('scoreCaseAnswer', () => {
  const q: CaseMathsQuestion = {
    kind: 'rule_of_72',
    prompt: '',
    unit: 'years',
    answer: 9,
    tolerance: 1,
    method: '',
  };

  it('accepts an answer inside the tolerance and rejects one outside it', () => {
    expect(isCaseAnswerCorrect(q, 9)).toBe(true);
    expect(isCaseAnswerCorrect(q, 10)).toBe(true);
    expect(isCaseAnswerCorrect(q, 8)).toBe(true);
    expect(isCaseAnswerCorrect(q, 10.5)).toBe(false);
    expect(isCaseAnswerCorrect(q, Number.NaN)).toBe(false);
  });

  it('adds a speed bonus in proportion to the seconds left', () => {
    expect(scoreCaseAnswer(q, 9, CASE_MATHS_SECONDS, CASE_MATHS_SECONDS)).toBe(
      CASE_MATHS_POINTS + CASE_MATHS_SPEED_BONUS,
    );
    expect(scoreCaseAnswer(q, 9, CASE_MATHS_SECONDS / 2, CASE_MATHS_SECONDS)).toBe(
      CASE_MATHS_POINTS + Math.floor(CASE_MATHS_SPEED_BONUS / 2),
    );
    expect(scoreCaseAnswer(q, 9, 0, CASE_MATHS_SECONDS)).toBe(CASE_MATHS_POINTS);
    expect(scoreCaseAnswer(q, 20, CASE_MATHS_SECONDS, CASE_MATHS_SECONDS)).toBe(0);
  });

  it('caps the run at the advertised maximum, which the score registry repeats as a literal', () => {
    expect(CASE_MATHS_MAX_SCORE).toBe(
      CASE_MATHS_QUESTIONS * (CASE_MATHS_POINTS + CASE_MATHS_SPEED_BONUS),
    );
    expect(CASE_MATHS_MAX_SCORE).toBe(150);
  });
});
