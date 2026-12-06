import {
  ANSWER_GAP_MS,
  DATA_STATEMENTS,
  acceptsAnswer,
  dataStatementsRun,
  emptyTally,
  formatClock,
  liveTally,
  missTabLine,
  missVerdict,
  resultDetail,
  rightTabLine,
  runOver,
  settleStatement,
  tableRows,
  type StatementProblem,
} from '../drills/data-statements';
import {
  DATA_STATEMENTS_COUNT,
  DATA_TAB_NAMES,
  DATA_TABS,
  assessClaim,
  factIsAbsent,
  isCompanyData,
  isDataStatementsSession,
} from '../drills/site/data-statements';
import {
  VERBAL_CANNOT_SAY_COUNT,
  VERBAL_STATEMENTS_COUNT,
  VERBAL_TABS,
  assessClaim as assessVerbal,
  isVerbalStatementsSession,
} from '../drills/site/verbal-statements';
import { VERBAL_STATEMENTS, verbalStatementsRun } from '../drills/verbal-statements';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Tab = 'a' | 'b';
const NAMES: Record<Tab, string> = { a: 'Income', b: 'Costs' };
const PROBLEMS: StatementProblem<Tab>[] = [
  { statement: 'One', tab: 'a', answer: 'true', explanation: 'e1' },
  { statement: 'Two', tab: 'b', answer: 'false', explanation: 'e2' },
  { statement: 'Three', tab: 'a', answer: 'cannot_say', explanation: 'e3' },
];

describe('statement run tally', () => {
  it('scores a point per right answer, nothing off for a wrong one, and notes the open tab', () => {
    let tally = emptyTally<Tab>();
    tally = settleStatement(tally, PROBLEMS, 'true', 'a');
    tally = settleStatement(tally, PROBLEMS, 'true', 'a');
    expect(tally).toMatchObject({ index: 2, correct: 1, wrong: 1, skipped: 0, onTab: 1 });
    expect(tally.review).toEqual([{ problem: PROBLEMS[1], picked: 'true', openTab: 'a' }]);
    expect(runOver(tally, PROBLEMS.length)).toBe(false);
  });

  it('counts a skip as final, keeps it for the review and leaves the tab count alone', () => {
    let tally = emptyTally<Tab>();
    tally = settleStatement(tally, PROBLEMS, null, 'a');
    expect(tally).toMatchObject({ index: 1, correct: 0, wrong: 0, skipped: 1, onTab: 0 });
    expect(tally.review[0]).toEqual({ problem: PROBLEMS[0], picked: null, openTab: 'a' });
  });

  it('ends after the last statement and ignores anything after it', () => {
    let tally = emptyTally<Tab>();
    for (const answer of ['true', 'false', 'cannot_say'] as const) {
      tally = settleStatement(tally, PROBLEMS, answer, 'a');
    }
    expect(tally).toMatchObject({ index: 3, correct: 3, wrong: 0, onTab: 2 });
    expect(runOver(tally, PROBLEMS.length)).toBe(true);
    expect(settleStatement(tally, PROBLEMS, 'true', 'a')).toBe(tally);
  });

  it('does not change the tally it is given', () => {
    const tally = emptyTally<Tab>();
    settleStatement(tally, PROBLEMS, 'false', 'b');
    expect(tally).toEqual(emptyTally());
  });

  it('refuses a second answer inside the gap, as the site does', () => {
    expect(acceptsAnswer(null, 0)).toBe(true);
    expect(acceptsAnswer(1000, 1000 + ANSWER_GAP_MS - 1)).toBe(false);
    expect(acceptsAnswer(1000, 1000 + ANSWER_GAP_MS)).toBe(true);
  });

  it('writes the clock, the tally and the review in the site words', () => {
    expect(formatClock(720)).toBe('12:00');
    expect(formatClock(59.2)).toBe('1:00');
    expect(formatClock(-3)).toBe('0:00');
    let tally = emptyTally<Tab>();
    tally = settleStatement(tally, PROBLEMS, 'true', 'a');
    tally = settleStatement(tally, PROBLEMS, 'cannot_say', 'a');
    tally = settleStatement(tally, PROBLEMS, null, 'b');
    expect(liveTally(tally)).toBe('1 right · 1 wrong · 1 skipped');
    expect(resultDetail(tally)).toBe('1 wrong, 1 skipped');
    expect(rightTabLine(tally)).toBe('Right tab open for 1 of 2 answers.');
    expect(rightTabLine(emptyTally())).toBeNull();
    const [wrong, skipped] = tally.review;
    expect(missVerdict(wrong)).toBe('You said cannot say. The answer is false.');
    expect(missTabLine(wrong, NAMES)).toBe('Tab: Costs, and you had Income open.');
    expect(missVerdict(skipped)).toBe('You skipped this one. The answer is cannot say.');
    expect(missTabLine(skipped, NAMES)).toBe('Tab: Income, and you had Costs open.');
    expect(missTabLine({ ...skipped, openTab: 'a' }, NAMES)).toBe('Tab: Income, which you had open.');
  });

  it('has no em dash in its words', () => {
    let tally = emptyTally<Tab>();
    tally = settleStatement(tally, PROBLEMS, null, 'b');
    const words = [liveTally(tally), resultDetail(tally), missVerdict(tally.review[0]), missTabLine(tally.review[0], NAMES)];
    expect(words.join(' ')).not.toMatch(/\u2014/);
  });
});

describe('data statements', () => {
  it('plays the site format: 37 statements in 12 minutes, starting on Income', () => {
    expect(DATA_STATEMENTS.count).toBe(37);
    expect(DATA_STATEMENTS.duration).toBe(720);
    expect(DATA_STATEMENTS.firstTab).toBe(DATA_TABS[0]);
  });

  it('builds full, well formed runs whose answers match their claims', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { problems, source } = dataStatementsRun(seeded(seed));
      expect(problems).toHaveLength(DATA_STATEMENTS_COUNT);
      expect(isDataStatementsSession(problems)).toBe(true);
      expect(isCompanyData(source)).toBe(true);
      for (const problem of problems) {
        expect(DATA_TABS).toContain(problem.tab);
        expect(problem.statement.length).toBeGreaterThan(0);
        expect(problem.explanation.length).toBeGreaterThan(0);
        expect(`${problem.statement} ${problem.explanation}`).not.toMatch(/\u2014/);
        if (problem.claim.kind === 'cannotSay') {
          expect(problem.answer).toBe('cannot_say');
          expect(factIsAbsent(source, problem.claim.fact)).toBe(true);
        } else {
          const assessed = assessClaim(source, problem.claim);
          expect(assessed).not.toBeNull();
          expect(assessed!.clear).toBe(true);
          expect(problem.answer).toBe(assessed!.truth ? 'true' : 'false');
        }
      }
      expect(new Set(problems.map((p) => p.statement)).size).toBe(problems.length);
    }
  });

  it('draws every tab: figures with their units, the total row marked, bars only on market share', () => {
    const { source } = dataStatementsRun(seeded(7));
    for (const tab of DATA_TABS) {
      expect(DATA_TAB_NAMES[tab]).toBeTruthy();
      for (const table of source.tabs[tab]) {
        const rows = tableRows(table, tab === 'market');
        expect(rows).toHaveLength(table.rows.length);
        rows.forEach((row, r) => {
          expect(row.cells).toHaveLength(table.cols.length);
          expect(row.total).toBe(table.hasTotal && r === table.rows.length - 1);
          for (const cell of row.cells) {
            expect(cell.text.length).toBeGreaterThan(0);
            if (tab === 'market') {
              expect(cell.bar).toBeGreaterThanOrEqual(0);
              expect(cell.bar).toBeLessThanOrEqual(100);
            } else {
              expect(cell.bar).toBeNull();
            }
          }
        });
      }
    }
    const income = tableRows(source.tabs.income[0], false);
    expect(income.at(-1)!.cells[0].text).toMatch(/^£[\d,]+m$/);
  });
});

describe('verbal statements', () => {
  it('plays the site format: 49 statements in 12 minutes, about a fifth cannot say', () => {
    expect(VERBAL_STATEMENTS.count).toBe(49);
    expect(VERBAL_STATEMENTS.duration).toBe(720);
    expect(VERBAL_STATEMENTS.cannotSay).toBe(10);
    expect(VERBAL_STATEMENTS.firstTab).toBe(VERBAL_TABS[0]);
  });

  it('builds full, well formed runs whose answers match their claims', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { problems, source } = verbalStatementsRun(seeded(seed));
      expect(problems).toHaveLength(VERBAL_STATEMENTS_COUNT);
      expect(isVerbalStatementsSession(problems)).toBe(true);
      expect(problems.filter((p) => p.answer === 'cannot_say')).toHaveLength(VERBAL_CANNOT_SAY_COUNT);
      for (const tab of VERBAL_TABS) {
        expect(source.tabs[tab].length).toBeGreaterThan(0);
      }
      for (const problem of problems) {
        expect(VERBAL_TABS).toContain(problem.tab);
        expect(`${problem.statement} ${problem.explanation}`).not.toMatch(/\u2014/);
        if (problem.claim.kind !== 'cannotSay') {
          const truth = assessVerbal(source, problem.claim);
          expect(truth).not.toBeNull();
          expect(problem.answer).toBe(truth ? 'true' : 'false');
        }
      }
    }
  });
});
