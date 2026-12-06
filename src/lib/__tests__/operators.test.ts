
import {
  applyChain,
  clampOperatorLevel,
  decodeRow,
  encodeRow,
  generateOperatorPuzzle,
  generateOperatorSession,
  MAX_OPERATOR_LEVEL,
  nextOperatorLevel,
  OPERATOR_BANK_SIZES,
  OPERATOR_LEVELS,
  OPERATOR_ROW_SIZE,
  OPERATOR_START_LEVEL,
  operatorPuzzleAt,
  OPERATORS,
  randomRow,
  type OperatorPuzzle,
} from '../drills/operators';

/**
 * The guarantee this drill rests on is that every puzzle has exactly one
 * defensible answer. The generator checks that as it builds; these tests check
 * it again from the outside, by re-running the panel over every option.
 */

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = 0; i < 8; i += 1) next();
  return next;
}

function everyLevel(perLevel = 40): OperatorPuzzle[] {
  const out: OperatorPuzzle[] = [];
  for (let level = 1; level <= MAX_OPERATOR_LEVEL; level += 1) {
    for (let i = 0; i < perLevel; i += 1) {
      out.push(generateOperatorPuzzle(level, seeded(level * 10_007 + i * 31)));
    }
  }
  return out;
}

/** Resolve a puzzle's panel letters back to the operator definitions. */
function operatorsByLetter(puzzle: OperatorPuzzle) {
  const map = new Map<string, (typeof OPERATORS)[number]>();
  for (const entry of puzzle.legend) {
    const operator = OPERATORS.find((candidate) => candidate.description === entry.description);
    if (operator) map.set(entry.letter, operator);
  }
  return map;
}

describe('row encoding', () => {
  it('round trips', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const row = randomRow(seeded(seed));
      expect(decodeRow(encodeRow(row))).toEqual(row);
    }
  });

  it('encodes each cell as a kind letter and a fill letter', () => {
    expect(
      encodeRow([
        { kind: 'circle', fill: 'solid' },
        { kind: 'square', fill: 'hollow' },
        { kind: 'triangle', fill: 'solid' },
        { kind: 'circle', fill: 'hollow' },
      ]),
    ).toBe('cs-sh-ts-ch');
  });
});

describe('operators', () => {
  it('keeps the row length', () => {
    for (const operator of OPERATORS) {
      for (let seed = 0; seed < 40; seed += 1) {
        expect(operator.apply(randomRow(seeded(seed)))).toHaveLength(OPERATOR_ROW_SIZE);
      }
    }
  });

  it('does not mutate the row it is given', () => {
    for (const operator of OPERATORS) {
      const row = randomRow(seeded(5));
      const before = encodeRow(row);
      operator.apply(row);
      expect(encodeRow(row)).toBe(before);
    }
  });

  it('is injective, so a chain can be reasoned about backwards', () => {
    // Every operator must map distinct rows to distinct rows, or an input
    // question could have two right answers however carefully it is built.
    for (const operator of OPERATORS) {
      const seen = new Map<string, string>();
      for (let seed = 0; seed < 400; seed += 1) {
        const row = randomRow(seeded(seed));
        const from = encodeRow(row);
        const to = encodeRow(operator.apply(row));
        const previous = seen.get(to);
        if (previous !== undefined) expect(previous).toBe(from);
        seen.set(to, from);
      }
    }
  });
});

describe('puzzle generation', () => {
  it('returns the level it was asked for, never a quietly easier one', () => {
    // The generator falls back to level one if it cannot build what was asked
    // for, so asserting against puzzle.level alone would pass while the ladder
    // silently served trivial puzzles at its top. Level six shipped broken
    // exactly this way: it wanted five operator options from a panel of four.
    for (let level = 1; level <= MAX_OPERATOR_LEVEL; level += 1) {
      for (let i = 0; i < 40; i += 1) {
        expect(generateOperatorPuzzle(level, seeded(level * 977 + i)).level).toBe(level);
      }
    }
  });

  it('builds the level it was asked for, with the right number of options', () => {
    for (const puzzle of everyLevel()) {
      const spec = OPERATOR_LEVELS[puzzle.level - 1];
      expect(puzzle.options).toHaveLength(spec.options);
      expect(new Set(puzzle.options).size).toBe(spec.options);
      expect(puzzle.options).toContain(puzzle.answer);
      expect(puzzle.stages).toHaveLength(spec.stages);
      expect(puzzle.ask).toBe(spec.ask);
    }
  });

  it('hides exactly one part of the flow', () => {
    for (const puzzle of everyLevel()) {
      const hidden = [
        puzzle.input == null,
        puzzle.output == null,
        puzzle.stages.some((stage) => stage == null),
      ].filter(Boolean);
      expect(hidden).toHaveLength(1);
    }
  });

  it('never asks for a chain that changes nothing', () => {
    for (const puzzle of everyLevel()) {
      if (puzzle.input == null || puzzle.output == null) continue;
      expect(puzzle.input).not.toBe(puzzle.output);
    }
  });

  it('puts every operator letter in the panel it uses', () => {
    for (const puzzle of everyLevel()) {
      const letters = new Set(puzzle.legend.map((entry) => entry.letter));
      for (const stage of puzzle.stages) if (stage != null) expect(letters.has(stage)).toBe(true);
      if (puzzle.ask === 'operator') {
        for (const option of puzzle.options) expect(letters.has(option)).toBe(true);
      }
    }
  });

  it('has exactly one option that works, on every output question', () => {
    for (const puzzle of everyLevel()) {
      if (puzzle.ask !== 'output') continue;
      const byLetter = operatorsByLetter(puzzle);
      const chain = puzzle.stages.map((letter) => byLetter.get(letter!)!);
      const truth = encodeRow(applyChain(decodeRow(puzzle.input!), chain));
      const working = puzzle.options.filter((option) => option === truth);
      expect(working).toHaveLength(1);
      expect(puzzle.answer).toBe(truth);
    }
  });

  it('has exactly one option that works, on every operator question', () => {
    for (const puzzle of everyLevel()) {
      if (puzzle.ask !== 'operator') continue;
      const byLetter = operatorsByLetter(puzzle);
      const hidden = puzzle.stages.findIndex((stage) => stage == null);
      const working = puzzle.options.filter((option) => {
        const chain = puzzle.stages.map((letter, i) =>
          i === hidden ? byLetter.get(option)! : byLetter.get(letter!)!,
        );
        return encodeRow(applyChain(decodeRow(puzzle.input!), chain)) === puzzle.output;
      });
      expect(working).toEqual([puzzle.answer]);
    }
  });

  it('has exactly one option that works, on every input question', () => {
    for (const puzzle of everyLevel()) {
      if (puzzle.ask !== 'input') continue;
      const byLetter = operatorsByLetter(puzzle);
      const chain = puzzle.stages.map((letter) => byLetter.get(letter!)!);
      const working = puzzle.options.filter(
        (option) => encodeRow(applyChain(decodeRow(option), chain)) === puzzle.output,
      );
      expect(working).toEqual([puzzle.answer]);
    }
  });

  it('is deterministic for a given seed', () => {
    for (let level = 1; level <= MAX_OPERATOR_LEVEL; level += 1) {
      expect(generateOperatorPuzzle(level, seeded(42))).toEqual(
        generateOperatorPuzzle(level, seeded(42)),
      );
    }
  });

  it('clamps a level off either end of the ladder', () => {
    expect(generateOperatorPuzzle(0, seeded(1)).level).toBe(OPERATOR_START_LEVEL);
    expect(generateOperatorPuzzle(99, seeded(1)).level).toBe(MAX_OPERATOR_LEVEL);
    expect(clampOperatorLevel(Number.NaN)).toBe(OPERATOR_START_LEVEL);
  });
});

describe('the ladder', () => {
  it('climbs on correct and drops on wrong, holding at both ends', () => {
    expect(nextOperatorLevel(1, true)).toBe(2);
    expect(nextOperatorLevel(1, false)).toBe(OPERATOR_START_LEVEL);
    expect(nextOperatorLevel(MAX_OPERATOR_LEVEL, true)).toBe(MAX_OPERATOR_LEVEL);
    expect(nextOperatorLevel(MAX_OPERATOR_LEVEL, false)).toBe(MAX_OPERATOR_LEVEL - 1);
  });

  it('issues a bank per level and serves them in order, wrapping at the end', () => {
    const bank = generateOperatorSession(seeded(3));
    expect(bank).toHaveLength(MAX_OPERATOR_LEVEL);
    bank.forEach((puzzles, index) => expect(puzzles).toHaveLength(OPERATOR_BANK_SIZES[index]));
    expect(operatorPuzzleAt(bank, 1, 0)).toEqual(bank[0][0]);
    expect(operatorPuzzleAt(bank, 1, OPERATOR_BANK_SIZES[0])).toEqual(bank[0][0]);
    expect(operatorPuzzleAt(bank, 2, 1)).toEqual(bank[1][1]);
  });

  it('returns null for a bank that has no puzzles at that level', () => {
    expect(operatorPuzzleAt([], 1, 0)).toBeNull();
  });
});
