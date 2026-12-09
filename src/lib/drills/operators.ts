/**
 * The phone's side of Operators: the ladder walk the site's drill runs (one bank per level,
 * served in order, a right answer up a level and a wrong one down), kept pure so it is
 * tested. The puzzles and the ladder rules are the site's, in site/operators-puzzle.ts.
 */

import {
  MAX_OPERATOR_LEVEL,
  OPERATOR_START_LEVEL,
  nextOperatorLevel,
  operatorPuzzleAt,
  type OperatorAsk,
  type OperatorPuzzle,
} from './site/operators-puzzle';

/** How long a pick stays on screen, lit right or wrong, before the next puzzle: as on the site. */
export const OPERATORS_REVEAL_MS = 650;

/** The level from which a puzzle runs a chain backwards, worth a word on the result. */
export const OPERATORS_BACKWARDS_LEVEL = 7;

export const OPERATOR_ASK_PROMPT: Record<OperatorAsk, string> = {
  output: 'What comes out of the bottom?',
  operator: 'Which operator fills the gap?',
  input: 'Which row went in at the top?',
};

export type OperatorsLadder = {
  /** The level of the puzzle on screen. */
  level: number;
  /** Puzzles already served at each level, so none repeats. */
  used: number[];
  /** The deepest level solved: the score. */
  deepest: number;
  /** Right answers. */
  solved: number;
};

/** A fresh run on `bank`: the first puzzle at the start level, counted as served. */
export function startOperatorsLadder(bank: OperatorPuzzle[][]): { ladder: OperatorsLadder; puzzle: OperatorPuzzle | null } {
  const used = bank.map(() => 0);
  used[OPERATOR_START_LEVEL - 1] = 1;
  return {
    ladder: { level: OPERATOR_START_LEVEL, used, deepest: 0, solved: 0 },
    puzzle: operatorPuzzleAt(bank, OPERATOR_START_LEVEL, 0),
  };
}

/**
 * Marks the puzzle on screen and serves the next: the deepest level and the count move on
 * a right answer, then the ladder steps up or down and the next unused puzzle there comes.
 */
export function answerOperatorsLadder(
  bank: OperatorPuzzle[][],
  ladder: OperatorsLadder,
  correct: boolean,
): { ladder: OperatorsLadder; puzzle: OperatorPuzzle | null } {
  const next = nextOperatorLevel(ladder.level, correct);
  const used = [...ladder.used];
  const served = used[next - 1] ?? 0;
  used[next - 1] = served + 1;
  return {
    ladder: {
      level: next,
      used,
      deepest: correct ? Math.max(ladder.deepest, ladder.level) : ladder.deepest,
      solved: ladder.solved + (correct ? 1 : 0),
    },
    puzzle: operatorPuzzleAt(bank, next, served),
  };
}

/** The result's extra line, for a run that reached the puzzles that run backwards. */
export function operatorsNote(deepest: number): string | undefined {
  return deepest >= OPERATORS_BACKWARDS_LEVEL ? 'You solved one backwards. Most runs never get there.' : undefined;
}

/** The line under the result. */
export function operatorsDetail(solved: number): string {
  return `${solved} correct. Deepest of ${MAX_OPERATOR_LEVEL} levels solved.`;
}
