/**
 * Verbal Statements on the phone: six tabs of prose about one company and 49 statements in
 * 12 minutes, each true, false or cannot say. The run and its tally are the ones Data
 * Statements uses (./data-statements.ts); the company and the statements come from the
 * website's own generator (./site/verbal-statements.ts).
 */
import {
  VERBAL_CANNOT_SAY_COUNT,
  VERBAL_STATEMENTS_COUNT,
  VERBAL_STATEMENTS_DURATION,
  generateVerbalStatementsSession,
  sessionBrief,
  type CompanyBrief,
  type VerbalStatementsProblem,
  type VerbalTabKey,
} from './site/verbal-statements';

export const VERBAL_STATEMENTS = {
  count: VERBAL_STATEMENTS_COUNT,
  /** About a fifth of the statements are cannot say, the share candidates report. */
  cannotSay: VERBAL_CANNOT_SAY_COUNT,
  /** Seconds: 49 statements in 12 minutes. */
  duration: VERBAL_STATEMENTS_DURATION,
  firstTab: 'structure' as VerbalTabKey,
} as const;

export type VerbalStatementsRun = { problems: VerbalStatementsProblem[]; source: CompanyBrief };

/** A whole practice run: one company, six tabs of prose, 49 statements in a shuffled order. */
export function verbalStatementsRun(random: () => number = Math.random): VerbalStatementsRun {
  const problems = generateVerbalStatementsSession(random);
  const source = sessionBrief(problems);
  if (!source) throw new Error('A Verbal Statements run came without its tabs.');
  return { problems, source };
}
