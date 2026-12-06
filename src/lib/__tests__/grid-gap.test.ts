/* eslint-disable @typescript-eslint/no-unused-vars -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  clampGridGapLevel,
  generateGridGapPuzzle,
  generateGridGapSession,
  GRID_GAP_BANK_SIZES,
  GRID_GAP_DURATION,
  GRID_GAP_LEVELS,
  GRID_GAP_MAX_SCORE,
  GRID_GAP_SHAPE_KEYS,
  GRID_GAP_START_LEVEL,
  gridGapPuzzleAt,
  isGridGapPuzzle,
  isLatinSquare,
  MAX_GRID_GAP_LEVEL,
  nextGridGapLevel,
  randomLatinSquare,
  shapesForSize,
  solveGap,
  tallyGridGapScore,
  type GridCell,
  type GridGapPuzzle,
} from "../drills/grid-gap";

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

/**
 * Every shape that can sit in the gap in some completed grid, by exhaustive
 * search over all completions. The solver only ever uses sound steps, so a
 * puzzle it solves must have exactly one of these, and it must be the answer.
 */
function completionsAtGap(puzzle: GridGapPuzzle): Set<string> {
  const n = puzzle.size;
  const cells: GridCell[][] = puzzle.cells.map((row) => [...row]);
  const found = new Set<string>();
  const fits = (r: number, c: number, shape: string) => {
    for (let k = 0; k < n; k += 1) {
      if (cells[r][k] === shape || cells[k][c] === shape) return false;
    }
    return true;
  };
  const walk = (index: number): void => {
    if (index === n * n) {
      found.add(cells[puzzle.gap.row][puzzle.gap.col] as string);
      return;
    }
    const r = Math.floor(index / n);
    const c = index % n;
    if (cells[r][c] != null) {
      walk(index + 1);
      return;
    }
    for (const shape of puzzle.shapes) {
      if (!fits(r, c, shape)) continue;
      cells[r][c] = shape;
      walk(index + 1);
      cells[r][c] = null;
    }
  };
  walk(0);
  return found;
}

/** A hand-built four by four from Aon's first example shape: the gap's column holds every other shape. */
const LINE_PUZZLE: GridCell[][] = [
  ["triangle", null, "cross", null],
  [null, null, null, null],
  ["circle", "triangle", "star", "cross"],
  ["cross", null, "triangle", "circle"],
];

describe("Latin squares", () => {
  it("builds a random one over the shapes it is given", () => {
    const rand = seeded(3);
    for (let n = 0; n < 50; n += 1) {
      const shapes = shapesForSize(n % 2 === 0 ? 4 : 5);
      const square = randomLatinSquare(shapes, rand);
      expect(isLatinSquare(square)).toBe(true);
      expect(square).toHaveLength(shapes.length);
      expect(new Set(square.flat())).toEqual(new Set(shapes));
    }
  });

  it("rejects a grid with a repeat, a blank or a ragged row", () => {
    expect(
      isLatinSquare([
        ["a", "b"],
        ["b", "a"],
      ])).toBe(true);
    expect(
      isLatinSquare([
        ["a", "b"],
        ["a", "b"],
      ])).toBe(false);
    expect(
      isLatinSquare([
        ["a", null],
        ["b", "a"],
      ])).toBe(false);
    expect(isLatinSquare([["a", "b"], ["b"]])).toBe(false);
    expect(isLatinSquare([])).toBe(false);
  });

  it("draws a four by four with Aon's four shapes and adds the square on a five by five", () => {
    expect(shapesForSize(4)).toEqual(["circle", "star", "cross", "triangle"]);
    expect(shapesForSize(5)).toEqual([...GRID_GAP_SHAPE_KEYS]);
    expect(GRID_GAP_SHAPE_KEYS[4]).toBe("square");
  });
});

describe("solveGap", () => {
  it("reads a gap straight off its own line", () => {
    const solved = solveGap(LINE_PUZZLE, ["circle", "star", "cross", "triangle"], {
      row: 1,
      col: 2,
    });
    // The third column already holds cross, star and triangle, so circle.
    expect(solved).toEqual({ tier: "line", depth: 0, answer: "circle" });
  });

  it("crosses the row and column when neither settles it alone", () => {
    const cells: GridCell[][] = [
      [null, null, "cross", null],
      ["circle", null, null, null],
      [null, null, "triangle", null],
      [null, null, null, null],
    ];
    // Row misses star, cross, triangle; the column rules out cross and
    // triangle; star is left.
    const solved = solveGap(cells, ["circle", "star", "cross", "triangle"], { row: 1, col: 2 });
    expect(solved).toEqual({ tier: "cross", depth: 0, answer: "star" });
  });

  it("finds a shape with nowhere else to go in the gap's line", () => {
    // Column one misses cross and triangle at rows 0 and 2. Row 2 already
    // holds a triangle, so the triangle can only sit at the gap.
    const cells: GridCell[][] = [
      [null, "circle", null, "star"],
      ["circle", null, null, null],
      [null, null, "triangle", null],
      ["star", null, null, "cross"],
    ];
    const solved = solveGap(cells, ["circle", "star", "cross", "triangle"], { row: 0, col: 0 });
    expect(solved).toEqual({ tier: "hidden", depth: 0, answer: "triangle" });
  });

  it("returns null when the rule does not settle the gap", () => {
    const cells: GridCell[][] = [
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ];
    expect(solveGap(cells, ["circle", "star", "cross", "triangle"], { row: 0, col: 0 })).toBeNull();
  });

  it("returns null rather than an answer for a grid that breaks the rule", () => {
    const shapes = ["circle", "star", "cross", "triangle"];
    // The gap's row holds every shape but the triangle, which would name it,
    // except the column already holds a triangle too: no completion exists.
    expect(
      solveGap(
        [
          ["circle", "star", "cross", null],
          [null, null, null, "triangle"],
          [null, null, null, null],
          [null, null, null, null],
        ],
        shapes,
        { row: 0, col: 3 },
      )).toBeNull();
    // And the same row with a consistent column is an ordinary line puzzle.
    expect(
      solveGap(
        [
          ["circle", "star", "cross", null],
          [null, null, null, null],
          [null, null, null, null],
          [null, null, null, null],
        ],
        shapes,
        { row: 0, col: 3 },
      )).toEqual({ tier: "line", depth: 0, answer: "triangle" });
  });
});

describe("generated puzzles", () => {
  it("have exactly one shape that can sit in the gap, at every level", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const rand = seeded(seed);
      for (let level = 1; level <= MAX_GRID_GAP_LEVEL; level += 1) {
        const puzzle = generateGridGapPuzzle(level, rand);
        expect(completionsAtGap(puzzle)).toEqual(new Set([puzzle.answer]));
      }
    }
  });

  it("show the gap as a blank and keep every given consistent with the rule", () => {
    const rand = seeded(5);
    for (let level = 1; level <= MAX_GRID_GAP_LEVEL; level += 1) {
      for (let n = 0; n < 15; n += 1) {
        const puzzle = generateGridGapPuzzle(level, rand);
        expect(puzzle.cells[puzzle.gap.row][puzzle.gap.col]).toBeNull();
        expect(puzzle.cells).toHaveLength(puzzle.size);
        for (const row of puzzle.cells) expect(row).toHaveLength(puzzle.size);
        // Shown shapes are from this grid's set, and never repeat in a line.
        for (let i = 0; i < puzzle.size; i += 1) {
          const rowShapes = puzzle.cells[i].filter((c): c is string => c != null);
          const colShapes = puzzle.cells.map((r) => r[i]).filter((c): c is string => c != null);
          expect(new Set(rowShapes).size).toBe(rowShapes.length);
          expect(new Set(colShapes).size).toBe(colShapes.length);
          for (const shape of [...rowShapes, ...colShapes]) {
            expect(puzzle.shapes).toContain(shape);
          }
        }
        expect(puzzle.shapes).toContain(puzzle.answer);
        expect(isGridGapPuzzle(puzzle)).toBe(true);
      }
    }
  });

  it("match the rung they were generated for", () => {
    const rand = seeded(23);
    for (let level = 1; level <= MAX_GRID_GAP_LEVEL; level += 1) {
      const spec = GRID_GAP_LEVELS[level - 1];
      for (let n = 0; n < 12; n += 1) {
        const puzzle = generateGridGapPuzzle(level, rand);
        expect(puzzle.level).toBe(level);
        expect(puzzle.size).toBe(spec.size);
        expect(puzzle.shapes).toHaveLength(spec.size);
        expect(spec.tiers).toContain(puzzle.tier);
        if (puzzle.tier === "chain") expect(spec.depths ?? []).toContain(puzzle.depth);
        else expect(puzzle.depth).toBe(0);
        // The solver agrees with the labels the puzzle carries.
        expect(solveGap(puzzle.cells, puzzle.shapes, puzzle.gap)).toEqual({
          tier: puzzle.tier,
          depth: puzzle.depth,
          answer: puzzle.answer,
        });
      }
    }
  });

  it("gets harder up the ladder: bigger grids, deeper deductions, fewer squares", () => {
    const rank = { line: 0, cross: 1, hidden: 2, chain: 3 };
    let previous = -1;
    for (const spec of GRID_GAP_LEVELS) {
      const easiest = Math.min(
        ...spec.tiers.map(
          (tier) => rank[tier] + (tier === "chain" ? Math.min(...(spec.depths ?? [1])) : 0),
        ),
      );
      // The grid never shrinks, and on the same size each rung is at least as
      // deep as the one below. Moving up a size resets the depth: a five by
      // five cross puzzle is more to read than a four by four hidden one.
      const order = spec.size * 100 + easiest;
      expect(order).toBeGreaterThanOrEqual(previous);
      previous = order;
    }
    for (const spec of GRID_GAP_LEVELS) {
      // Depths belong to chain rungs only, and a chain is at least one round deep.
      if (spec.tiers.includes("chain")) expect(Math.min(...(spec.depths ?? []))).toBeGreaterThan(0);
      else expect(spec.depths).toBeUndefined();
    }
    expect(GRID_GAP_LEVELS[0].size).toBe(4);
    expect(GRID_GAP_LEVELS[MAX_GRID_GAP_LEVEL - 1].size).toBe(5);
    expect(GRID_GAP_LEVELS.map((spec) => spec.size)).toEqual(
      [...GRID_GAP_LEVELS.map((spec) => spec.size)].sort(),
    );
  });

  it("is reproducible from a seed, so a daily challenge can hand out the same puzzles", () => {
    const a = generateGridGapPuzzle(6, seeded(77));
    const b = generateGridGapPuzzle(6, seeded(77));
    expect(a).toEqual(b);
    expect(generateGridGapPuzzle(6, seeded(78))).not.toEqual(a);
  });

  it("clamps a level outside the ladder rather than throwing", () => {
    expect(generateGridGapPuzzle(0, seeded(3)).level).toBe(GRID_GAP_START_LEVEL);
    expect(generateGridGapPuzzle(999, seeded(3)).level).toBe(MAX_GRID_GAP_LEVEL);
    expect(clampGridGapLevel(Number.NaN)).toBe(GRID_GAP_START_LEVEL);
  });

  it("rejects anything that is not an issued puzzle", () => {
    expect(isGridGapPuzzle(null)).toBe(false);
    expect(isGridGapPuzzle("circle")).toBe(false);
    expect(isGridGapPuzzle({ answer: "circle", shapes: ["star"], cells: [], gap: {} })).toBe(false);
  });
});

describe("the difficulty ladder", () => {
  it("cannot run off either end", () => {
    expect(nextGridGapLevel(GRID_GAP_START_LEVEL, false)).toBe(GRID_GAP_START_LEVEL);
    expect(nextGridGapLevel(MAX_GRID_GAP_LEVEL, true)).toBe(MAX_GRID_GAP_LEVEL);
    expect(nextGridGapLevel(-5, false)).toBe(GRID_GAP_START_LEVEL);
    expect(nextGridGapLevel(999, true)).toBe(MAX_GRID_GAP_LEVEL);
    expect(nextGridGapLevel(Number.NaN, true)).toBe(GRID_GAP_START_LEVEL + 1);
  });

  it("steps one level per answer", () => {
    for (let level = GRID_GAP_START_LEVEL; level <= MAX_GRID_GAP_LEVEL; level += 1) {
      if (level < MAX_GRID_GAP_LEVEL) expect(nextGridGapLevel(level, true)).toBe(level + 1);
      if (level > GRID_GAP_START_LEVEL) expect(nextGridGapLevel(level, false)).toBe(level - 1);
    }
  });
});

describe("session banks", () => {
  it("issues one bank per level, sized for the fastest plausible run", () => {
    const bank = generateGridGapSession(seeded(5));
    expect(bank).toHaveLength(MAX_GRID_GAP_LEVEL);
    expect(GRID_GAP_BANK_SIZES).toHaveLength(MAX_GRID_GAP_LEVEL);
    for (const [index, puzzles] of bank.entries()) {
      expect(puzzles).toHaveLength(GRID_GAP_BANK_SIZES[index]);
      expect(puzzles.every((puzzle) => puzzle.level === index + 1)).toBe(true);
    }
  });

  it("stocks the bottom for an answer every two seconds and nothing too thinly", () => {
    expect(GRID_GAP_BANK_SIZES[0]).toBe(Math.max(...GRID_GAP_BANK_SIZES));
    expect(GRID_GAP_BANK_SIZES[0]).toBeGreaterThan(GRID_GAP_DURATION / 2);
    expect(Math.min(...GRID_GAP_BANK_SIZES)).toBeGreaterThanOrEqual(28);
  });

  it("wraps rather than running dry, identically for the page and the verifier", () => {
    const bank = generateGridGapSession(seeded(6));
    expect(gridGapPuzzleAt(bank, 1, 0)).toEqual(bank[0][0]);
    expect(gridGapPuzzleAt(bank, 1, GRID_GAP_BANK_SIZES[0])).toEqual(bank[0][0]);
    expect(gridGapPuzzleAt(bank, MAX_GRID_GAP_LEVEL, 3)).toEqual(bank[MAX_GRID_GAP_LEVEL - 1][3]);
    expect(gridGapPuzzleAt([], 1, 0)).toBeNull();
  });
});

describe("tallyGridGapScore", () => {
  it("pays a point for right and charges one for wrong, floored at zero", () => {
    expect(tallyGridGapScore(0, true)).toBe(1);
    expect(tallyGridGapScore(4, false)).toBe(3);
    expect(tallyGridGapScore(0, false)).toBe(0);
    expect(tallyGridGapScore(Number.NaN, true)).toBe(1);
    expect(tallyGridGapScore(2.4, true)).toBe(3);
  });

  it("has no ceiling and nets nothing over alternating right and wrong", () => {
    let score = 0;
    for (let n = 0; n < 200; n += 1) score = tallyGridGapScore(score, true);
    expect(score).toBe(200);
    score = 0;
    for (let n = 0; n < 40; n += 1) score = tallyGridGapScore(score, n % 2 === 0);
    expect(score).toBe(0);
  });
});
