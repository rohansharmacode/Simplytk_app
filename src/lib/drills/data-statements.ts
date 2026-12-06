/**
 * Data Statements on the phone, and the run both statement drills share (Verbal Statements
 * uses the same tally): six tabs of source material, a run of statements each judged true,
 * false or cannot say, one point per right answer and nothing off for a wrong one. The
 * company, the tables and the statements come from the website's own generator
 * (./site/data-statements.ts), so a practice run here is the same game as one on the site.
 */
import {
  DATA_STATEMENTS_COUNT,
  DATA_STATEMENTS_DURATION,
  formatValue,
  generateDataStatementsSession,
  sessionData,
  type CompanyData,
  type DataAnswer,
  type DataStatementsProblem,
  type DataTabKey,
  type DataTable,
} from './site/data-statements';

export type StatementAnswer = DataAnswer;

/** What the run needs from a problem; both drills' problems have this shape. */
export type StatementProblem<Tab extends string> = {
  statement: string;
  tab: Tab;
  answer: StatementAnswer;
  explanation: string;
};

/** A statement answered wrongly or skipped, kept for the review after the run. */
export type StatementMiss<Tab extends string> = {
  problem: StatementProblem<Tab>;
  /** Null for a skip. */
  picked: StatementAnswer | null;
  /** The tab that was open when it was answered. */
  openTab: Tab;
};

export type StatementTally<Tab extends string> = {
  /** The statement on screen, 0-based. Equal to the problem count once the run is over. */
  index: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Answers given with the tab that held the evidence open. Skips don't count. */
  onTab: number;
  review: StatementMiss<Tab>[];
};

export function emptyTally<Tab extends string>(): StatementTally<Tab> {
  return { index: 0, correct: 0, wrong: 0, skipped: 0, onTab: 0, review: [] };
}

/**
 * Settles the statement on screen with an answer, or a skip when `picked` is null, and moves
 * to the next one. As on the site: a skip is final, a wrong answer costs nothing, and the tab
 * open at the time is recorded but never changes the score.
 */
export function settleStatement<Tab extends string>(
  tally: StatementTally<Tab>,
  problems: readonly StatementProblem<Tab>[],
  picked: StatementAnswer | null,
  openTab: Tab,
): StatementTally<Tab> {
  const problem = problems[tally.index];
  if (!problem) return tally;
  const next = { ...tally, index: tally.index + 1 };
  if (picked === null) {
    return { ...next, skipped: tally.skipped + 1, review: [...tally.review, { problem, picked, openTab }] };
  }
  const onTab = tally.onTab + (openTab === problem.tab ? 1 : 0);
  if (picked === problem.answer) return { ...next, correct: tally.correct + 1, onTab };
  return { ...next, wrong: tally.wrong + 1, onTab, review: [...tally.review, { problem, picked, openTab }] };
}

/** Whether every statement has been answered or skipped. */
export function runOver(tally: StatementTally<string>, total: number): boolean {
  return tally.index >= total;
}

/**
 * The shortest gap between two answers. The site refuses an answer that comes sooner (its
 * server would too); here it stops one double tap from answering two statements.
 */
export const ANSWER_GAP_MS = 220;

export function acceptsAnswer(lastAt: number | null, now: number): boolean {
  return lastAt === null || now - lastAt >= ANSWER_GAP_MS;
}

/** 720 to "12:00", counting a part second as a whole one, as the site's clock does. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The line under the board while playing, in the site's words. */
export function liveTally(tally: StatementTally<string>): string {
  return `${tally.correct} right · ${tally.wrong} wrong · ${tally.skipped} skipped`;
}

/** The line under the result. */
export function resultDetail(tally: StatementTally<string>): string {
  return `${tally.wrong} wrong, ${tally.skipped} skipped`;
}

/** How often the right tab was open, or null when nothing was answered. */
export function rightTabLine(tally: StatementTally<string>): string | null {
  const answered = tally.correct + tally.wrong;
  if (answered === 0) return null;
  return `Right tab open for ${tally.onTab} of ${answered} answers.`;
}

const LOWER: Record<StatementAnswer, string> = { true: 'true', false: 'false', cannot_say: 'cannot say' };

/** "You said false. The answer is cannot say." */
export function missVerdict(miss: StatementMiss<string>): string {
  const said = miss.picked === null ? 'You skipped this one.' : `You said ${LOWER[miss.picked]}.`;
  return `${said} The answer is ${LOWER[miss.problem.answer]}.`;
}

/** "Tab: Income, which you had open." or "Tab: Income, and you had Costs open." */
export function missTabLine<Tab extends string>(miss: StatementMiss<Tab>, names: Record<Tab, string>): string {
  const tab = names[miss.problem.tab];
  return miss.openTab === miss.problem.tab
    ? `Tab: ${tab}, which you had open.`
    : `Tab: ${tab}, and you had ${names[miss.openTab]} open.`;
}

/* -------------------------------------------------------------------------
 * Data Statements.
 * ---------------------------------------------------------------------- */

export const DATA_STATEMENTS = {
  count: DATA_STATEMENTS_COUNT,
  /** Seconds: 37 statements in 12 minutes. */
  duration: DATA_STATEMENTS_DURATION,
  firstTab: 'income' as DataTabKey,
} as const;

export type DataStatementsRun = { problems: DataStatementsProblem[]; source: CompanyData };

/** A whole practice run: one company, six tabs, 37 statements in a shuffled order. */
export function dataStatementsRun(random: () => number = Math.random): DataStatementsRun {
  const problems = generateDataStatementsSession(random);
  const source = sessionData(problems);
  if (!source) throw new Error('A Data Statements run came without its tabs.');
  return { problems, source };
}

export type TableCell = {
  text: string;
  /** For the market share tab, drawn as a chart on the real test: the bar's width in %. */
  bar: number | null;
};

export type TableRow = { label: string; total: boolean; cells: TableCell[] };

/** A table ready to draw: figures written with their units, the total row marked. */
export function tableRows(table: DataTable, bars: boolean): TableRow[] {
  const totalRow = table.hasTotal ? table.rows.length - 1 : -1;
  return table.rows.map((label, r) => ({
    label,
    total: r === totalRow,
    cells: (table.cells[r] ?? []).map((value) => ({
      text: formatValue(value, table.rowUnits[r] ?? 'count'),
      bar: bars ? Math.max(0, Math.min(100, value)) : null,
    })),
  }));
}
