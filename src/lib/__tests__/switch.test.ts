
import {
  allOperators,
  applyOperator,
  clampLevel,
  composeOperators,
  generateSwitchPuzzle,
  generateSwitchSession,
  invertOperator,
  isOperator,
  MAX_SWITCH_LEVEL,
  nextSwitchLevel,
  operatorBetween,
  operatorToString,
  puzzleAt,
  SWITCH_BANK_SIZES,
  SWITCH_DURATION,
  SWITCH_LEVELS,
  SWITCH_START_LEVEL,
  tallySwitchScore,
  type Operator,
  type SwitchPuzzle,
} from '../drills/switch';

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OPERATORS = allOperators();
const ROW = ['w', 'x', 'y', 'z'];

/** Every operator that could have produced this puzzle's output, given what the player sees. */
function solutionsFor(puzzle: SwitchPuzzle): Operator[] {
  return OPERATORS.filter((candidate) => {
    let out: string[];
    if (puzzle.missing === 'only') out = applyOperator(puzzle.input, candidate);
    else if (puzzle.missing === 'second') {
      out = applyOperator(applyOperator(puzzle.input, puzzle.given!), candidate);
    } else {
      out = applyOperator(applyOperator(puzzle.input, candidate), puzzle.given!);
    }
    return out.join('') === puzzle.output.join('');
  });
}

describe('operators', () => {
  it('has 24 of them and they are all permutations', () => {
    expect(OPERATORS).toHaveLength(24);
    expect(OPERATORS.every(isOperator)).toBe(true);
    expect(new Set(OPERATORS.map(operatorToString)).size).toBe(24);
  });

  it('rejects anything that is not a permutation of 1 to 4', () => {
    expect(isOperator([1, 2, 3])).toBe(false);
    expect(isOperator([1, 2, 3, 5])).toBe(false);
    expect(isOperator([1, 1, 3, 4])).toBe(false);
    expect(isOperator([1, 2, 3, 4.5])).toBe(false);
    expect(isOperator('1234')).toBe(false);
    expect(isOperator(null)).toBe(false);
  });

  it('reads each digit as the position the symbol came from', () => {
    // The bottom row opens with what was second on top, so the operator opens with 2.
    expect(applyOperator(['a', 'b', 'c', 'd'], [2, 4, 1, 3])).toEqual(['b', 'd', 'a', 'c']);
  });

  it('recovers the operator from an input and output pair, both ways round', () => {
    for (const operator of OPERATORS) {
      const output = applyOperator(ROW, operator);
      expect(operatorBetween(ROW, output)).toEqual(operator);
      // And the recovered operator reproduces the output it was read off.
      expect(applyOperator(ROW, operatorBetween(ROW, output)!)).toEqual(output);
    }
  });

  it('refuses to read an operator off an ambiguous pair', () => {
    // A repeated symbol means two operators produce the same row, so there is
    // no single right answer to deduce. This is why rows never repeat one.
    expect(operatorBetween(['a', 'a', 'b', 'c'], ['a', 'a', 'b', 'c'])).toBeNull();
    expect(operatorBetween(ROW, ['w', 'x', 'y', 'q'])).toBeNull();
    expect(operatorBetween(ROW, ['w', 'x', 'y'])).toBeNull();
  });

  it('composes so that one step equals the two applied in sequence', () => {
    for (const first of OPERATORS) {
      for (const second of OPERATORS) {
        const sequential = applyOperator(applyOperator(ROW, first), second);
        expect(applyOperator(ROW, composeOperators(first, second))).toEqual(sequential);
      }
    }
  });

  it('composes associatively', () => {
    for (const a of OPERATORS) {
      for (const b of OPERATORS) {
        for (const c of OPERATORS) {
          expect(composeOperators(composeOperators(a, b), c)).toEqual(
            composeOperators(a, composeOperators(b, c)),
          );
        }
      }
    }
  });

  it('inverts, so a chain can be solved backwards', () => {
    for (const operator of OPERATORS) {
      const inverse = invertOperator(operator);
      expect(applyOperator(applyOperator(ROW, operator), inverse)).toEqual(ROW);
      expect(composeOperators(operator, inverse)).toEqual([1, 2, 3, 4]);
    }
  });
});

describe('generated puzzles', () => {
  it('have exactly one valid operator, at every level', () => {
    for (let seed = 1; seed <= 120; seed += 1) {
      const rand = seeded(seed);
      for (let level = 1; level <= MAX_SWITCH_LEVEL; level += 1) {
        const puzzle = generateSwitchPuzzle(level, rand);
        const solutions = solutionsFor(puzzle);
        expect(solutions.map(operatorToString)).toEqual([operatorToString(puzzle.answer)]);
      }
    }
  });

  it('never repeat a symbol in a row, which is what keeps the answer unique', () => {
    const rand = seeded(9);
    for (let level = 1; level <= MAX_SWITCH_LEVEL; level += 1) {
      for (let n = 0; n < 40; n += 1) {
        const puzzle = generateSwitchPuzzle(level, rand);
        expect(new Set(puzzle.input).size).toBe(4);
        expect(new Set(puzzle.output).size).toBe(4);
        expect([...puzzle.output].sort()).toEqual([...puzzle.input].sort());
      }
    }
  });

  it('offer the answer plus distinct distractors, and never a free identity', () => {
    const rand = seeded(23);
    for (let level = 1; level <= MAX_SWITCH_LEVEL; level += 1) {
      const spec = SWITCH_LEVELS[level - 1];
      for (let n = 0; n < 25; n += 1) {
        const puzzle = generateSwitchPuzzle(level, rand);
        const options = puzzle.options.map(operatorToString);
        expect(options).toHaveLength(spec.options);
        expect(new Set(options).size).toBe(spec.options);
        expect(options).toContain(operatorToString(puzzle.answer));
        expect(puzzle.options.every(isOperator)).toBe(true);
        expect(operatorToString(puzzle.answer)).not.toBe('1234');
        // Distractors are real alternatives: none of them also solves it.
        expect(solutionsFor(puzzle)).toHaveLength(1);
      }
    }
  });

  it('gives two stage puzzles a given operator and one stage puzzles none', () => {
    const rand = seeded(101);
    for (let level = 1; level <= MAX_SWITCH_LEVEL; level += 1) {
      const spec = SWITCH_LEVELS[level - 1];
      const puzzle = generateSwitchPuzzle(level, rand);
      expect(puzzle.missing).toBe(spec.missing);
      expect(puzzle.level).toBe(level);
      if (spec.stages === 1) {
        expect(puzzle.given).toBeNull();
      } else {
        expect(isOperator(puzzle.given)).toBe(true);
        expect(operatorToString(puzzle.given!)).not.toBe('1234');
      }
    }
  });

  it('is reproducible from a seed, so a daily challenge can hand out the same puzzles', () => {
    const a = generateSwitchPuzzle(6, seeded(77));
    const b = generateSwitchPuzzle(6, seeded(77));
    expect(a).toEqual(b);
    expect(generateSwitchPuzzle(6, seeded(78))).not.toEqual(a);
  });

  it('clamps a level outside the ladder rather than throwing', () => {
    expect(generateSwitchPuzzle(0, seeded(3)).level).toBe(SWITCH_START_LEVEL);
    expect(generateSwitchPuzzle(999, seeded(3)).level).toBe(MAX_SWITCH_LEVEL);
    expect(clampLevel(Number.NaN)).toBe(SWITCH_START_LEVEL);
  });
});

describe('the difficulty ladder', () => {
  it('cannot run off either end', () => {
    expect(nextSwitchLevel(SWITCH_START_LEVEL, false)).toBe(SWITCH_START_LEVEL);
    expect(nextSwitchLevel(MAX_SWITCH_LEVEL, true)).toBe(MAX_SWITCH_LEVEL);
    expect(nextSwitchLevel(-5, false)).toBe(SWITCH_START_LEVEL);
    expect(nextSwitchLevel(999, true)).toBe(MAX_SWITCH_LEVEL);
    expect(nextSwitchLevel(Number.NaN, true)).toBe(SWITCH_START_LEVEL + 1);
  });

  it('steps one level per answer, so it can never get stuck', () => {
    for (let level = SWITCH_START_LEVEL; level <= MAX_SWITCH_LEVEL; level += 1) {
      const up = nextSwitchLevel(level, true);
      const down = nextSwitchLevel(level, false);
      if (level < MAX_SWITCH_LEVEL) expect(up).toBe(level + 1);
      if (level > SWITCH_START_LEVEL) expect(down).toBe(level - 1);
      expect(Math.abs(up - level)).toBeLessThanOrEqual(1);
      expect(Math.abs(down - level)).toBeLessThanOrEqual(1);
    }
  });

  it('climbs the whole ladder on a perfect run and returns to the bottom on a bad one', () => {
    let level = SWITCH_START_LEVEL;
    for (let n = 0; n < MAX_SWITCH_LEVEL * 2; n += 1) level = nextSwitchLevel(level, true);
    expect(level).toBe(MAX_SWITCH_LEVEL);
    for (let n = 0; n < MAX_SWITCH_LEVEL * 2; n += 1) level = nextSwitchLevel(level, false);
    expect(level).toBe(SWITCH_START_LEVEL);
  });
});

describe('session banks', () => {
  it('issues one bank per level, sized for the fastest plausible run', () => {
    const bank = generateSwitchSession(seeded(5));
    expect(bank).toHaveLength(MAX_SWITCH_LEVEL);
    expect(SWITCH_BANK_SIZES).toHaveLength(MAX_SWITCH_LEVEL);
    for (const [index, puzzles] of bank.entries()) {
      expect(puzzles).toHaveLength(SWITCH_BANK_SIZES[index]);
      expect(puzzles.every((puzzle) => puzzle.level === index + 1)).toBe(true);
    }
  });

  it('stocks the levels that absorb a run, not just the ones that are hard', () => {
    // The bottom absorbs (a wrong answer at level one leaves you at level one)
    // and it is the quickest to answer, so it takes the most puzzles by far.
    expect(SWITCH_BANK_SIZES[0]).toBe(Math.max(...SWITCH_BANK_SIZES));
    // Even an answer every 2.5 seconds for the whole six minutes cannot empty it.
    expect(SWITCH_BANK_SIZES[0]).toBeGreaterThan(SWITCH_DURATION / 2.5);
    // The top absorbs too (a right answer at the top leaves you there), which
    // is why it is stocked far deeper than the level below it, despite both
    // being slow to solve.
    expect(SWITCH_BANK_SIZES[MAX_SWITCH_LEVEL - 1]).toBeGreaterThan(
      SWITCH_BANK_SIZES[MAX_SWITCH_LEVEL - 2] * 2,
    );
    // Nothing is stocked so thinly that a plateau there would run it dry.
    expect(Math.min(...SWITCH_BANK_SIZES)).toBeGreaterThanOrEqual(28);
  });

  it('wraps rather than running dry, identically for the page and the verifier', () => {
    const bank = generateSwitchSession(seeded(6));
    expect(puzzleAt(bank, 1, 0)).toEqual(bank[0][0]);
    expect(puzzleAt(bank, 1, SWITCH_BANK_SIZES[0])).toEqual(bank[0][0]);
    expect(puzzleAt(bank, MAX_SWITCH_LEVEL, 3)).toEqual(bank[MAX_SWITCH_LEVEL - 1][3]);
    expect(puzzleAt([], 1, 0)).toBeNull();
  });
});

/** Replays a run of correct/wrong answers into the answer events a player would post. */

describe('tallySwitchScore', () => {
  it('pays a point for right and charges one for wrong', () => {
    expect(tallySwitchScore(0, true)).toBe(1);
    expect(tallySwitchScore(4, true)).toBe(5);
    expect(tallySwitchScore(4, false)).toBe(3);
  });

  it('floors at zero rather than going negative', () => {
    expect(tallySwitchScore(0, false)).toBe(0);
    expect(tallySwitchScore(1, false)).toBe(0);
    expect(tallySwitchScore(-7, false)).toBe(0);
  });

  it('has no ceiling, so a long run keeps paying', () => {
    let score = 0;
    for (let n = 0; n < 200; n += 1) score = tallySwitchScore(score, true);
    expect(score).toBe(200);
    expect(score).toBeGreaterThan(MAX_SWITCH_LEVEL);
  });

  it('nets nothing over alternating right and wrong', () => {
    let score = 0;
    for (let n = 0; n < 40; n += 1) score = tallySwitchScore(score, n % 2 === 0);
    expect(score).toBe(0);
  });

  it('shrugs off a running total that is not a whole number', () => {
    expect(tallySwitchScore(Number.NaN, true)).toBe(1);
    expect(tallySwitchScore(Number.POSITIVE_INFINITY, true)).toBe(1);
    expect(tallySwitchScore(2.4, true)).toBe(3);
  });
});
