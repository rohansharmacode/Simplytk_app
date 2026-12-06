import {
  generateSwitchPuzzle,
  generateSwitchSession,
  MAX_SWITCH_LEVEL,
  nextSwitchLevel,
  operatorToString,
  puzzleAt,
  SWITCH_DURATION,
  SWITCH_START_LEVEL,
  tallySwitchScore,
  type Operator,
  type SwitchPuzzle,
} from './site/switch-puzzle';

/**
 * Switch, as on simplytk.com/switch: six minutes to name the four digit operator that
 * rearranged a row of symbols. Right is +1, wrong is -1 (never below 0), and a nine level
 * ladder sets the difficulty: right moves you up a level, wrong moves you down.
 */
export const SWITCH = {
  seconds: SWITCH_DURATION,
  maxLevel: MAX_SWITCH_LEVEL,
  /** How long the picked answer shows before the next puzzle, as on the site. */
  revealMs: 550,
  /** From this level on the puzzles have two operators. */
  twoStageLevel: 5,
} as const;

export type SwitchRun = {
  /** One bank of puzzles per level, the site's practice session. */
  bank: SwitchPuzzle[][];
  /** Puzzles served so far at each level. */
  used: number[];
  /** The level of the puzzle on screen. */
  level: number;
  /** Where the ladder goes after the answer just given. */
  nextLevel: number;
  puzzle: SwitchPuzzle;
  score: number;
  solved: number;
  missed: number;
  /** The operator picked for the puzzle on screen, while the result shows. */
  picked: string | null;
};

function serve(bank: SwitchPuzzle[][], level: number, used: number, random: () => number): SwitchPuzzle {
  return puzzleAt(bank, level, used) ?? generateSwitchPuzzle(level, random);
}

export function startSwitchRun(random: () => number = Math.random): SwitchRun {
  const bank = generateSwitchSession(random);
  const used = bank.map(() => 0);
  used[SWITCH_START_LEVEL - 1] = 1;
  return {
    bank,
    used,
    level: SWITCH_START_LEVEL,
    nextLevel: SWITCH_START_LEVEL,
    puzzle: serve(bank, SWITCH_START_LEVEL, 0, random),
    score: 0,
    solved: 0,
    missed: 0,
    picked: null,
  };
}

export function isSwitchAnswer(puzzle: SwitchPuzzle, option: Operator): boolean {
  return operatorToString(option) === operatorToString(puzzle.answer);
}

/** Answer the puzzle on screen. A second pick while the result shows is ignored. */
export function pickSwitch(run: SwitchRun, option: Operator): { run: SwitchRun; correct: boolean } | null {
  if (run.picked !== null) return null;
  const correct = isSwitchAnswer(run.puzzle, option);
  return {
    correct,
    run: {
      ...run,
      picked: operatorToString(option),
      score: tallySwitchScore(run.score, correct),
      solved: run.solved + (correct ? 1 : 0),
      missed: run.missed + (correct ? 0 : 1),
      nextLevel: nextSwitchLevel(run.level, correct),
    },
  };
}

/** After the reveal: the next puzzle, from the level the ladder moved to. */
export function nextSwitchPuzzle(run: SwitchRun, random: () => number = Math.random): SwitchRun {
  if (run.picked === null) return run;
  const level = run.nextLevel;
  const served = run.used[level - 1] ?? 0;
  const used = [...run.used];
  used[level - 1] = served + 1;
  return { ...run, used, level, puzzle: serve(run.bank, level, served, random), picked: null };
}

/** The line under the final score. */
export function switchSummary(run: Pick<SwitchRun, 'solved' | 'missed' | 'level'>): string {
  return `${run.solved} right, ${run.missed} wrong, ended on level ${run.level}`;
}

/** The site's extra line for a run that got to the two operator puzzles. */
export function switchNote(level: number): string | null {
  return level >= SWITCH.twoStageLevel ? 'You reached the two operator puzzles. Most runs stop there.' : null;
}

/** The question over the options. */
export function switchQuestion(puzzle: SwitchPuzzle): string {
  return puzzle.given !== null ? 'Which operator fills the gap?' : 'Which operator turns top into bottom?';
}
