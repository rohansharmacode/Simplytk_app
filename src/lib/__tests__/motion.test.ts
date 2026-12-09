import {
  balloonScale,
  balloonsDetail,
  BALLOON_MAX_SCALE,
  burstMessage,
  collectMessage,
  colourLine,
  pumpsLabel,
} from '../drills/balloons';
import {
  cellKey,
  corridorsFor,
  countdownClock,
  dragMove,
  dragOffset,
  dragSteps,
  isOptimalSolve,
  MOTION_EXAMPLE,
  motionSummary,
  movesLabel,
  pieceColour,
  reachOf,
  replaySolution,
  replayStatus,
  reviewSummary,
  solutionMoves,
} from '../drills/motion';
import {
  BALLOONS_COUNT,
  BALLOONS_MAX_PUMPS,
  BALLOONS_PER_COLOUR,
  burstBalloon,
  collectBalloon,
  formatCents,
  generateBalloons,
  summariseBalloons,
  totalCents,
} from '../drills/site/balloons';
import {
  applyMove,
  generateMotionSession,
  isMotionPuzzle,
  isSolved,
  motionBank,
  MOTION_PUZZLE_COUNT,
  moveToken,
  scoreMotionAnswer,
  startPositions,
  TOKEN_SEPARATOR,
} from '../drills/site/motion-puzzle';
import {
  generateSituationalSession,
  isSituationalItem,
  scoreSituationalAnswer,
  SITUATIONAL_BANK,
  SITUATIONAL_SESSION_COUNT,
} from '../drills/site/situational-strengths';
import {
  ordinal,
  parseRecentRuns,
  rankPrompt,
  reviewLine,
  SITUATIONAL_EXAMPLE,
  situationalSummary,
  toggleRank,
  withRecentRun,
} from '../drills/situational-strengths';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('motion', () => {
  it('draws a full run of distinct, valid puzzles from the bank', () => {
    const run = generateMotionSession(seeded(1));
    expect(run).toHaveLength(MOTION_PUZZLE_COUNT);
    expect(new Set(run.map((p) => JSON.stringify(p))).size).toBe(run.length);
    for (const puzzle of run) expect(isMotionPuzzle(puzzle)).toBe(true);
  });

  it('solves every bank puzzle with its stored solution, in the fewest moves, for 3 points', () => {
    const bank = motionBank();
    expect(bank.length).toBeGreaterThanOrEqual(MOTION_PUZZLE_COUNT);
    for (const puzzle of bank) {
      const solution = solutionMoves(puzzle);
      expect(solution).toHaveLength(puzzle.optimal);
      const { positions, applied } = replaySolution(puzzle, solution, solution.length);
      expect(applied).toBe(solution.length);
      expect(isSolved(puzzle, positions)).toBe(true);
      expect(scoreMotionAnswer(puzzle, puzzle.solution.join(TOKEN_SEPARATOR))).toBe(3);
    }
  });

  it('scores 2 for a long way round and nothing for an unsolved board', () => {
    const tokens = ['0D1', '0U1', ...MOTION_EXAMPLE.solution];
    expect(scoreMotionAnswer(MOTION_EXAMPLE, tokens.join(TOKEN_SEPARATOR))).toBe(2);
    expect(scoreMotionAnswer(MOTION_EXAMPLE, '1D1')).toBe(0);
    expect(isOptimalSolve(3)).toBe(true);
    expect(isOptimalSolve(2)).toBe(false);
  });

  it('solves the example: block down, then ball right', () => {
    const start = startPositions(MOTION_EXAMPLE);
    const blockDown = applyMove(MOTION_EXAMPLE, start, { piece: 1, dir: 'D', steps: 1 });
    expect(blockDown).not.toBeNull();
    const done = applyMove(MOTION_EXAMPLE, blockDown!, { piece: 0, dir: 'R', steps: 5 });
    expect(isSolved(MOTION_EXAMPLE, done!)).toBe(true);
  });

  it('maps a selected piece to the cells its leading edge can reach', () => {
    const start = startPositions(MOTION_EXAMPLE);
    // The ball (0,0) is blocked right by the block at column 2 after one cell, and down by
    // the wall at row 2 after one cell.
    const ball = corridorsFor(MOTION_EXAMPLE, start, 0);
    expect([...ball.keys()].sort()).toEqual([cellKey(0, 1), cellKey(1, 0)].sort());
    expect(ball.get(cellKey(0, 1))).toEqual({ piece: 0, dir: 'R', steps: 1 });
    // The 2 by 1 block (rows 0 to 1, column 2): its bottom edge lands on rows 2 to 5.
    const block = corridorsFor(MOTION_EXAMPLE, start, 1);
    expect(block.get(cellKey(5, 2))).toEqual({ piece: 1, dir: 'D', steps: 4 });
    expect(block.get(cellKey(0, 5))).toEqual({ piece: 1, dir: 'R', steps: 3 });
    expect(block.get(cellKey(1, 5))).toEqual({ piece: 1, dir: 'R', steps: 3 });
    expect(block.has(cellKey(0, 2))).toBe(false);
    expect(reachOf(MOTION_EXAMPLE, start, 1)).toEqual({ U: 0, D: 4, L: 1, R: 3 });
    // Every corridor is a legal move.
    for (const move of [...ball.values(), ...block.values()]) {
      expect(applyMove(MOTION_EXAMPLE, start, move)).not.toBeNull();
    }
  });

  it('snaps a drag to whole cells inside the free run', () => {
    expect(dragSteps(0, 50, 2, 3)).toBe(0);
    expect(dragSteps(24, 50, 2, 3)).toBe(0);
    expect(dragSteps(26, 50, 2, 3)).toBe(1);
    expect(dragSteps(140, 50, 2, 3)).toBe(3);
    expect(dragSteps(400, 50, 2, 3)).toBe(3);
    expect(dragSteps(-400, 50, 2, 3)).toBe(-2);
    expect(dragSteps(-10, 50, 0, 3)).toBe(0);
    expect(Object.is(dragSteps(-10, 50, 0, 3), -0)).toBe(false);
    expect(dragSteps(30, 0, 2, 3)).toBe(0);
  });

  it('follows the finger inside the run and resists past it', () => {
    expect(dragOffset(60, 50, 2, 3)).toBe(60);
    expect(dragOffset(160, 50, 2, 3)).toBe(152);
    expect(dragOffset(1000, 50, 2, 3)).toBe(175);
    expect(dragOffset(-110, 50, 2, 3)).toBe(-102);
    expect(dragOffset(-10, 50, 0, 0)).toBe(-2);
  });

  it('turns a drag into a move token like a tap would', () => {
    expect(dragMove(2, 'x', 3)).toEqual({ piece: 2, dir: 'R', steps: 3 });
    expect(dragMove(2, 'x', -1)).toEqual({ piece: 2, dir: 'L', steps: 1 });
    expect(dragMove(0, 'y', 2)).toEqual({ piece: 0, dir: 'D', steps: 2 });
    expect(dragMove(0, 'y', -4)).toEqual({ piece: 0, dir: 'U', steps: 4 });
    expect(dragMove(0, 'y', 0)).toBeNull();
    expect(moveToken(dragMove(1, 'y', 1)!)).toBe('1D1');
  });

  it('replays a solution step by step and stops at an illegal move', () => {
    const solution = solutionMoves(MOTION_EXAMPLE);
    expect(replaySolution(MOTION_EXAMPLE, solution, 0).applied).toBe(0);
    expect(replaySolution(MOTION_EXAMPLE, solution, -3).applied).toBe(0);
    expect(replaySolution(MOTION_EXAMPLE, solution, 99).applied).toBe(2);
    const broken = [{ piece: 0, dir: 'R' as const, steps: 5 }];
    expect(replaySolution(MOTION_EXAMPLE, broken, 1).applied).toBe(0);
  });

  it('words the run as the site does', () => {
    expect(movesLabel(1)).toBe('1 move');
    expect(movesLabel(4)).toBe('4 moves');
    expect(motionSummary(5, 2, 3)).toBe('5 solved, 2 in the fewest moves, 3 skipped');
    expect(reviewSummary(MOTION_EXAMPLE, null)).toBe('You skipped this one. It can be done in 2.');
    expect(reviewSummary(MOTION_EXAMPLE, 6)).toBe('You used 6. It can be done in 2.');
    expect(replayStatus(MOTION_EXAMPLE, 2, true)).toBe('Solved in 2, the fewest there is.');
    expect(replayStatus(MOTION_EXAMPLE, 3, true)).toBe('Solved in 3. The fewest is 2.');
    expect(replayStatus(MOTION_EXAMPLE, 1, false)).toBe('1 move so far.');
    expect(countdownClock(360)).toBe('6:00');
    expect(countdownClock(59.2)).toBe('1:00');
    expect(countdownClock(-1)).toBe('0:00');
  });

  it('colours the ball and blocks by size', () => {
    const [ball, block] = MOTION_EXAMPLE.pieces;
    expect(pieceColour(ball)).not.toBe(pieceColour(block));
    expect(pieceColour({ ...block, height: 2, width: 2 })).not.toBe(pieceColour(block));
    expect(pieceColour({ ...block, height: 1, width: 3 })).not.toBe(pieceColour(block));
  });
});

describe('balloons', () => {
  it('draws 39 balloons, 13 of each colour, bursting inside each range', () => {
    const run = generateBalloons(seeded(7));
    expect(run).toHaveLength(BALLOONS_COUNT);
    for (const colour of ['orange', 'yellow', 'blue'] as const) {
      const mine = run.filter((trial) => trial.colour === colour);
      expect(mine).toHaveLength(BALLOONS_PER_COLOUR);
      for (const trial of mine) {
        expect(trial.burstAt).toBeGreaterThanOrEqual(1);
        expect(trial.burstAt).toBeLessThanOrEqual(BALLOONS_MAX_PUMPS[colour]);
      }
    }
  });

  it('pays a collect, loses a burst, and sums the run', () => {
    const collected = collectBalloon({ colour: 'blue', burstAt: 50 }, 20);
    const burst = burstBalloon({ colour: 'orange', burstAt: 3 });
    expect(collected).toEqual({ colour: 'blue', pumps: 20, burst: false, cents: 100 });
    expect(burst).toEqual({ colour: 'orange', pumps: 3, burst: true, cents: 0 });
    expect(totalCents([collected, burst])).toBe(100);
    expect(formatCents(2730)).toBe('$27.30');
    expect(formatCents(5)).toBe('$0.05');
  });

  it('words the burst, the collect, the result and each colour', () => {
    expect(burstMessage({ colour: 'orange', burstAt: 4 }, 3)).toBe('The orange balloon burst on pump 4. $0.15 lost.');
    expect(collectMessage(collectBalloon({ colour: 'yellow', burstAt: 30 }, 10))).toBe(
      'Collected $0.50 from the yellow balloon.',
    );
    const outcomes = [collectBalloon({ colour: 'blue', burstAt: 90 }, 64), burstBalloon({ colour: 'blue', burstAt: 2 })];
    expect(balloonsDetail(outcomes)).toMatch(/^1 collected, 38 burst\. Typical \$17, best about \$\d+\.\d\d\.$/);
    const [, , blue] = summariseBalloons(outcomes);
    expect(colourLine(blue)).toBe('1 of 2 burst, 64.0 pumps on average when collected.');
    const [orange] = summariseBalloons(outcomes);
    expect(colourLine(orange)).toBe('0 of 0 burst, never collected.');
    expect(pumpsLabel(1)).toBe('1 pump');
    expect(pumpsLabel(0)).toBe('0 pumps');
  });

  it('grows the balloon and never past its largest', () => {
    expect(balloonScale(0)).toBe(1);
    expect(balloonScale(10)).toBeGreaterThan(balloonScale(5));
    expect(balloonScale(127)).toBeLessThan(BALLOON_MAX_SCALE);
    expect(balloonScale(-3)).toBe(1);
  });
});

describe('situational strengths', () => {
  it('draws fifteen distinct, valid scenarios with the responses shuffled', () => {
    const run = generateSituationalSession(seeded(3));
    expect(run).toHaveLength(SITUATIONAL_SESSION_COUNT);
    expect(new Set(run.map((item) => item.id)).size).toBe(SITUATIONAL_SESSION_COUNT);
    for (const item of run) {
      expect(isSituationalItem(item)).toBe(true);
      expect(scoreSituationalAnswer(item, item.key.join(','))).toBe(10);
    }
    const original = SITUATIONAL_BANK.find((item) => item.id === run[0].id)!;
    expect(run[0].key).toEqual(original.key);
  });

  it('keeps the last run out of the next when the bank allows', () => {
    const first = generateSituationalSession(seeded(4));
    const recent = withRecentRun(first, []);
    const second = generateSituationalSession(seeded(5), recent);
    const overlap = second.filter((item) => recent[0].includes(item.id));
    expect(SITUATIONAL_BANK.length).toBeGreaterThanOrEqual(SITUATIONAL_SESSION_COUNT * 2);
    expect(overlap).toHaveLength(0);
  });

  it('scores the key 10, an adjacent swap 8, a reversal 0, and junk 0', () => {
    const item = SITUATIONAL_EXAMPLE;
    expect(scoreSituationalAnswer(item, 'a,b,d,c')).toBe(10);
    expect(scoreSituationalAnswer(item, 'b,a,d,c')).toBe(8);
    expect(scoreSituationalAnswer(item, 'c,d,b,a')).toBe(0);
    expect(scoreSituationalAnswer(item, 'a,a,b,c')).toBe(0);
    expect(scoreSituationalAnswer(item, '')).toBe(0);
  });

  it('ranks by tapping in order and undoes a rank on a second tap', () => {
    let order: string[] = [];
    for (const id of ['c', 'a', 'd']) order = toggleRank(order, id);
    expect(order).toEqual(['c', 'a', 'd']);
    order = toggleRank(order, 'a');
    expect(order).toEqual(['c', 'd']);
    order = toggleRank(toggleRank(order, 'a'), 'b');
    expect(order).toEqual(['c', 'd', 'a', 'b']);
    expect(toggleRank(order, 'e')).toEqual(['c', 'd', 'a', 'b']);
  });

  it('words the prompt, the review and the result', () => {
    expect(rankPrompt(0)).toBe('Tap the most effective.');
    expect(rankPrompt(2)).toBe('Tap number 3 of 4.');
    expect(rankPrompt(4)).toBe('All ranked. Confirm, or tap to change.');
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
    ]);
    expect(reviewLine(null, 12)).toBe('Skipped after 12s.');
    expect(reviewLine(5, 40)).toBe('5 of 10, 40s.');
    expect(situationalSummary(1, 2)).toBe('1 exact match, 2 skipped');
    expect(situationalSummary(3, 0)).toBe('3 exact matches, 0 skipped');
  });

  it('reads and writes the recent runs kept on the phone', () => {
    expect(parseRecentRuns(null)).toEqual([]);
    expect(parseRecentRuns('not json')).toEqual([]);
    expect(parseRecentRuns('{"a":1}')).toEqual([]);
    expect(parseRecentRuns('[["a",1,"b"],"x",["c"]]')).toEqual([['a', 'b'], ['c']]);
    const many = Array.from({ length: 12 }, (_, i) => [`s${i}`]);
    expect(withRecentRun([{ id: 'new' }], many)).toHaveLength(8);
    expect(withRecentRun([{ id: 'new' }], many)[0]).toEqual(['new']);
    expect(withRecentRun([], [['a']])).toEqual([['a']]);
  });
});
