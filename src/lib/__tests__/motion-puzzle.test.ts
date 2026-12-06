/* eslint-disable @typescript-eslint/no-unused-vars -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  applyMove,
  ballOnlyOptimal,
  blockMoveStats,
  cellsOf,
  decodeMotionPuzzle,
  describeMove,
  DIRECTIONS,
  encodeMotionPuzzle,
  exploreMotionCluster,
  generateDeepMotionPuzzle,
  generateMotionSession,
  isMotionPuzzle,
  isSolved,
  maxSteps,
  minBlockMovesToSolve,
  MOTION_DURATION,
  MOTION_GAME_KEY,
  MOTION_MAX_SCORE,
  MOTION_MIN_MS_PER_MOVE,
  MOTION_OPTIMAL_BONUS,
  MOTION_PUZZLE_COUNT,
  MOTION_SIZE,
  MOTION_SOLVE_POINTS,
  MOTION_SPEC,
  motionBank,
  moveToken,
  parseMoveToken,
  replayMotionAnswer,
  scoreMotionAnswer,
  solveMotion,
  startPositions,
  TOKEN_SEPARATOR,
  type MotionMove,
  type MotionPuzzle,
  type Positions,
} from "../drills/motion-puzzle";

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
 * A hand built puzzle: the ball in the top left corner, a vertical block
 * between it and an exit on the right edge of the top row, and a wall below.
 *
 *   B . X . . E      B ball, X the 2 by 1 block, E the exit, # a wall
 *   . . X . . .
 *   # . . . . .
 */
function fixture(): MotionPuzzle {
  return {
    size: MOTION_SIZE,
    walls: [{ row: 2, col: 0 }],
    target: { row: 0, col: 5 },
    pieces: [
      { kind: "ball", row: 0, col: 0, height: 1, width: 1 },
      { kind: "block", row: 0, col: 2, height: 2, width: 1 },
    ],
    optimal: 2,
    solution: ["1D1", "0R5"],
  };
}

function join(tokens: string[]): string {
  return tokens.join(TOKEN_SEPARATOR);
}

/** A generous cap for the exact cross-checks, which run offline. */
const EXACT_STATES = 400_000;

/**
 * An independent solver written the slow, obvious way over the public move
 * functions, so the packed search in the module is checked against something
 * that shares none of its code.
 */
function slowOptimal(puzzle: MotionPuzzle, maxDepth = 12): number | null {
  const start = startPositions(puzzle);
  const key = (positions: Positions) => positions.map((c) => `${c.row}:${c.col}`).join("|");
  const seen = new Set<string>([key(start)]);
  let frontier: Positions[] = [start];
  for (let depth = 0; depth <= maxDepth; depth += 1) {
    if (frontier.some((positions) => isSolved(puzzle, positions))) return depth;
    const next: Positions[] = [];
    for (const positions of frontier) {
      for (let piece = 0; piece < puzzle.pieces.length; piece += 1) {
        for (const dir of DIRECTIONS) {
          const reach = maxSteps(puzzle, positions, piece, dir);
          for (let steps = 1; steps <= reach; steps += 1) {
            const moved = applyMove(puzzle, positions, { piece, dir, steps })!;
            const k = key(moved);
            if (seen.has(k)) continue;
            seen.add(k);
            next.push(moved);
          }
        }
      }
    }
    frontier = next;
    if (frontier.length === 0) return null;
  }
  return null;
}

describe("moves", () => {
  it("slides as far as the edge, a wall or another piece allows", () => {
    const puzzle = fixture();
    const at = startPositions(puzzle);
    // The ball is stopped by the block two cells to its right.
    expect(maxSteps(puzzle, at, 0, "R")).toBe(1);
    expect(maxSteps(puzzle, at, 0, "L")).toBe(0);
    expect(maxSteps(puzzle, at, 0, "U")).toBe(0);
    // Down: one free cell, then the wall.
    expect(maxSteps(puzzle, at, 0, "D")).toBe(1);
    // The block has four rows of room below it and three cells to its right.
    expect(maxSteps(puzzle, at, 1, "D")).toBe(4);
    expect(maxSteps(puzzle, at, 1, "R")).toBe(3);
    expect(maxSteps(puzzle, at, 1, "U")).toBe(0);
  });

  it("refuses a move that is too long, has no steps or names no piece", () => {
    const puzzle = fixture();
    const at = startPositions(puzzle);
    expect(applyMove(puzzle, at, { piece: 0, dir: "R", steps: 2 })).toBeNull();
    expect(applyMove(puzzle, at, { piece: 0, dir: "R", steps: 0 })).toBeNull();
    expect(applyMove(puzzle, at, { piece: 0, dir: "R", steps: 1.5 })).toBeNull();
    expect(applyMove(puzzle, at, { piece: 7, dir: "R", steps: 1 })).toBeNull();
    expect(applyMove(puzzle, at, { piece: -1, dir: "R", steps: 1 })).toBeNull();
  });

  it("moves only the piece named and leaves the rest where they were", () => {
    const puzzle = fixture();
    const moved = applyMove(puzzle, startPositions(puzzle), { piece: 1, dir: "D", steps: 3 })!;
    expect(moved[0]).toEqual({ row: 0, col: 0 });
    expect(moved[1]).toEqual({ row: 3, col: 2 });
    // Now the top row is clear and the ball can run to the exit.
    expect(maxSteps(puzzle, moved, 0, "R")).toBe(5);
    const solved = applyMove(puzzle, moved, { piece: 0, dir: "R", steps: 5 })!;
    expect(isSolved(puzzle, solved)).toBe(true);
  });

  it("covers the cells a block's size says it does", () => {
    expect(
      cellsOf({ kind: "block", row: 1, col: 2, height: 2, width: 3 }, { row: 1, col: 2 })).toEqual([
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ]);
  });
});

describe("move tokens", () => {
  it("round trip", () => {
    const move: MotionMove = { piece: 3, dir: "L", steps: 2 };
    expect(moveToken(move)).toBe("3L2");
    expect(parseMoveToken("3L2")).toEqual(move);
    expect(parseMoveToken("12U10")).toEqual({ piece: 12, dir: "U", steps: 10 });
  });

  it("rejects anything that is not a token", () => {
    for (const bad of ["", "R1", "0X1", "0R", "0R0x", "a", "0r1", " 0R1", "0R1,1D1", "*"]) {
      expect(parseMoveToken(bad)).toBeNull();
    }
  });

  it("describes a move in words for the review and screen readers", () => {
    const puzzle = fixture();
    expect(describeMove(puzzle, { piece: 1, dir: "D", steps: 1 })).toBe(
      "Slide the 2 by 1 block down 1 cell.",
    );
    expect(describeMove(puzzle, { piece: 0, dir: "R", steps: 5 })).toBe(
      "Slide the ball right 5 cells.",
    );
    expect(describeMove(puzzle, { piece: 9, dir: "R", steps: 5 })).toBe("");
  });
});

describe("replayMotionAnswer and scoring", () => {
  const puzzle = fixture();

  it("pays solve points plus the bonus for a shortest solution", () => {
    const replay = replayMotionAnswer(puzzle, join(["1D1", "0R5"]));
    expect(replay).toMatchObject({ legal: true, solved: true, moves: 2 });
    expect(scoreMotionAnswer(puzzle, join(["1D1", "0R5"]))).toBe(
      MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS,
    );
  });

  it("pays solve points alone for a longer solution", () => {
    const long = join(["0D1", "0U1", "1D1", "0R5"]);
    expect(replayMotionAnswer(puzzle, long)).toMatchObject({ solved: true, moves: 4 });
    expect(scoreMotionAnswer(puzzle, long)).toBe(MOTION_SOLVE_POINTS);
  });

  it("pays nothing when the ball never reached the exit", () => {
    expect(scoreMotionAnswer(puzzle, "")).toBe(0);
    expect(scoreMotionAnswer(puzzle, "1D1")).toBe(0);
    expect(replayMotionAnswer(puzzle, "")).toMatchObject({ legal: true, solved: false, moves: 0 });
  });

  it("pays nothing for a log with an illegal move in it, wherever it sits", () => {
    // The ball cannot pass through the block.
    expect(scoreMotionAnswer(puzzle, join(["0R5"]))).toBe(0);
    // Legal moves, then an impossible one, then the solve.
    expect(scoreMotionAnswer(puzzle, join(["1D1", "0U3", "0R5"]))).toBe(0);
    expect(replayMotionAnswer(puzzle, join(["1D1", "0U3", "0R5"])).legal).toBe(false);
    // Garbage tokens.
    expect(scoreMotionAnswer(puzzle, "solved")).toBe(0);
    expect(scoreMotionAnswer(puzzle, join(["1D1", "", "0R5"]))).toBe(0);
  });

  it("has no reset: every move counts and a reset marker is an illegal token", () => {
    // Wander, undo the wander by hand, then solve: solved in four, not two.
    const tangled = join(["1D3", "1U2", "0R5"]);
    expect(replayMotionAnswer(puzzle, tangled)).toMatchObject({ solved: true, moves: 3 });
    expect(scoreMotionAnswer(puzzle, tangled)).toBe(MOTION_SOLVE_POINTS);
    // The old reset token of the first two versions is no longer a move.
    expect(replayMotionAnswer(puzzle, join(["1D3", "*", "1D1", "0R5"])).legal).toBe(false);
    expect(scoreMotionAnswer(puzzle, join(["1D3", "*", "1D1", "0R5"]))).toBe(0);
  });

  it("refuses a log long enough to be an attack rather than a run", () => {
    const flood = join(Array.from({ length: 201 }, () => "1D1"));
    expect(replayMotionAnswer(puzzle, flood).legal).toBe(false);
    expect(replayMotionAnswer(puzzle, "1".repeat(5000)).legal).toBe(false);
  });
});

describe("solveMotion", () => {
  it("finds the shortest solution to the hand built puzzle", () => {
    const solution = solveMotion(fixture());
    expect(solution?.optimal).toBe(2);
    expect(solution?.moves.map(moveToken)).toEqual(["1D1", "0R5"]);
  });

  it("returns zero moves when the ball starts on the exit", () => {
    const puzzle = fixture();
    puzzle.pieces[0] = { ...puzzle.pieces[0], row: 0, col: 5 };
    expect(solveMotion(puzzle)).toEqual({ optimal: 0, moves: [] });
  });

  it("returns null when the ball is walled in", () => {
    const puzzle = fixture();
    puzzle.walls = [
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ];
    expect(solveMotion(puzzle)).toBeNull();
  });

  it("agrees with an independent search over the public move functions", () => {
    // The shallowest bank puzzles: the slow solver is exponential in depth.
    const shallow = motionBank()
      .filter((puzzle) => puzzle.optimal <= MOTION_SPEC.minOptimal + 1)
      .slice(0, 8);
    expect(shallow.length).toBeGreaterThan(0);
    for (const puzzle of shallow) {
      const label = encodeMotionPuzzle(puzzle);
      expect(slowOptimal(puzzle, puzzle.optimal)).toBe(puzzle.optimal);
      expect(solveMotion(puzzle, Infinity, EXACT_STATES)?.optimal).toBe(puzzle.optimal);
    }
  }, 60_000);

  it("labels every arrangement in a cluster with its exact distance from solved", () => {
    const puzzle = fixture();
    const cluster = exploreMotionCluster(puzzle, 10_000)!;
    expect(cluster).not.toBeNull();
    // The start is two moves from solved, and the cluster holds the solved
    // arrangements themselves at distance zero.
    const start = puzzle.pieces.map((piece) => piece.row * puzzle.size + piece.col);
    const startKey = start.reduce((acc, cell) => acc * 64 + cell, 0);
    expect(cluster.distance.get(startKey)).toBe(2);
    expect(cluster.deepest).toBeGreaterThanOrEqual(2);
    let solvedCount = 0;
    for (const [key, state] of cluster.states) {
      const distance = cluster.distance.get(key);
      expect(distance).toBeDefined();
      if (state[0] === puzzle.target.row * puzzle.size + puzzle.target.col) {
        expect(distance).toBe(0);
        solvedCount += 1;
      } else {
        expect(distance).toBeGreaterThan(0);
        // Every unsolved arrangement's distance agrees with the solver.
        const moved = {
          ...puzzle,
          pieces: puzzle.pieces.map((piece, index) => ({
            ...piece,
            row: Math.floor(state[index] / puzzle.size),
            col: state[index] % puzzle.size,
          })),
        };
        expect(solveMotion(moved)!.optimal).toBe(distance);
      }
    }
    expect(solvedCount).toBeGreaterThan(0);
    // A cap smaller than the cluster gives nothing rather than a guess.
    expect(exploreMotionCluster(puzzle, 2)).toBeNull();
  });

  it("counts the fewest block moves over every shortest solution", () => {
    // The fixture's only two move solution moves the block once.
    expect(minBlockMovesToSolve(fixture(), 2)).toBe(1);
    // Not solvable inside one move.
    expect(minBlockMovesToSolve(fixture(), 1)).toBeNull();
    // Already solved.
    const solved = {
      ...fixture(),
      pieces: [{ ...fixture().pieces[0], col: 5 }, fixture().pieces[1]],
    };
    expect(minBlockMovesToSolve(solved, 2)).toBe(0);
  });
});

/** Everything the band promises of one puzzle, asserted with a label. */
function expectInBand(puzzle: MotionPuzzle, label: string, maxStates: number) {
  const spec = MOTION_SPEC;
  expect(isMotionPuzzle(puzzle)).toBe(true);
  expect(puzzle.pieces.length - 1).toBeGreaterThanOrEqual(spec.minBlocks);
  expect(puzzle.pieces.length - 1).toBeLessThanOrEqual(spec.maxBlocks);
  expect(puzzle.walls.length).toBeGreaterThanOrEqual(spec.minWalls);
  expect(puzzle.walls.length).toBeLessThanOrEqual(spec.maxWalls);
  expect(puzzle.pieces[0].kind).toBe("ball");
  expect(isSolved(puzzle, startPositions(puzzle))).toBe(false);
  expect(puzzle.optimal).toBeGreaterThanOrEqual(spec.minOptimal);
  expect(puzzle.optimal).toBeLessThanOrEqual(spec.maxOptimal);
  expect(puzzle.solution).toHaveLength(puzzle.optimal);
  expect(scoreMotionAnswer(puzzle, join(puzzle.solution))).toBe(
    MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS,
  );
  const moves = puzzle.solution.map((token) => parseMoveToken(token)!);
  const stats = blockMoveStats(moves);
  expect(stats.blockMoves).toBeGreaterThanOrEqual(spec.minBlockMoves);
  expect(stats.distinct).toBeGreaterThanOrEqual(spec.minDistinctBlocks);
  // Over every shortest solution, not just the stored one.
  const fewest = minBlockMovesToSolve(puzzle, puzzle.optimal, maxStates);
  expect(fewest).not.toBeNull();
  expect(fewest!).toBeGreaterThanOrEqual(spec.minBlockMoves);
  // Steering the ball round the blocks never earns the bonus.
  const steering = ballOnlyOptimal(puzzle);
  expect(steering === null || steering > puzzle.optimal).toBe(true);
  // Nothing overlaps, nothing covers the exit, and the exit is on the edge.
  const taken = new Set<string>();
  for (const cell of [
    ...puzzle.walls,
    ...puzzle.pieces.flatMap((piece) => cellsOf(piece, piece)),
  ]) {
    const k = `${cell.row}:${cell.col}`;
    expect(taken.has(k)).toBe(false);
    taken.add(k);
    expect(cell.row).toBeGreaterThanOrEqual(0);
    expect(cell.col).toBeGreaterThanOrEqual(0);
    expect(cell.row).toBeLessThan(MOTION_SIZE);
    expect(cell.col).toBeLessThan(MOTION_SIZE);
  }
  expect(taken.has(`${puzzle.target.row}:${puzzle.target.col}`)).toBe(false);
  const { row, col } = puzzle.target;
  expect(row === 0 || col === 0 || row === MOTION_SIZE - 1 || col === MOTION_SIZE - 1).toBe(
    true,
  );
}

describe("the bank", () => {
  it("is one band: no warm-ups, no ramp, and many runs' worth of puzzles", () => {
    const bank = motionBank();
    expect(bank.length).toBeGreaterThanOrEqual(MOTION_PUZZLE_COUNT * 4);
    // Every depth in the band is represented and the middle is the mode, so
    // a run is centred on the dozen moves the real test is described with.
    const byDepth = new Map<number, number>();
    for (const puzzle of bank) byDepth.set(puzzle.optimal, (byDepth.get(puzzle.optimal) ?? 0) + 1);
    for (let depth = MOTION_SPEC.minOptimal; depth <= MOTION_SPEC.maxOptimal; depth += 1) {
      expect(byDepth.get(depth) ?? 0).toBeGreaterThan(0);
    }
    const mid = Math.round((MOTION_SPEC.minOptimal + MOTION_SPEC.maxOptimal) / 2);
    const most = Math.max(...byDepth.values());
    expect(byDepth.get(mid)).toBe(most);
    // And every block count in the band, so "some have only three blocks" holds.
    const blockCounts = new Set(bank.map((puzzle) => puzzle.pieces.length - 1));
    for (let blocks = MOTION_SPEC.minBlocks; blocks <= MOTION_SPEC.maxBlocks; blocks += 1) {
      expect(blockCounts.has(blocks)).toBe(true);
    }
  });

  it("holds distinct, well formed puzzles that keep every promise of the band", () => {
    const seen = new Set<string>();
    for (const puzzle of motionBank()) {
      const code = encodeMotionPuzzle(puzzle);
      expect(seen.has(code)).toBe(false);
      seen.add(code);
      expectInBand(puzzle, code, EXACT_STATES);
    }
  }, 300_000);

  it("records a true optimum: an exact search finds nothing shorter", () => {
    const bank = motionBank();
    for (let index = 0; index < bank.length; index += 9) {
      const puzzle = bank[index];
      const exact = solveMotion(puzzle, Infinity, EXACT_STATES);
      expect(exact?.optimal).toBe(puzzle.optimal);
    }
  }, 180_000);

  it("round-trips through the encoding", () => {
    for (const puzzle of motionBank().slice(0, 10)) {
      expect(decodeMotionPuzzle(encodeMotionPuzzle(puzzle))).toEqual(puzzle);
    }
    expect(decodeMotionPuzzle("nonsense")).toBeNull();
    expect(decodeMotionPuzzle("05||001|1|")).toBeNull();
    expect(decodeMotionPuzzle("05||0011|x|")).toBeNull();
    expect(decodeMotionPuzzle(encodeMotionPuzzle(fixture()))).toEqual(fixture());
  });

  it("is generated by the deep search, which gives up cleanly under a tiny cap", () => {
    expect(generateDeepMotionPuzzle(seeded(1), 20)).toBeNull();
    // With the real cap a handful of seeds is enough to produce a puzzle,
    // and what it produces keeps the band's promises.
    let found: MotionPuzzle | null = null;
    for (let seed = 1; seed <= 30 && !found; seed += 1) {
      found = generateDeepMotionPuzzle(seeded(seed));
    }
    expect(found).not.toBeNull();
    expectInBand(found!, encodeMotionPuzzle(found!), EXACT_STATES);
    // And it is reproducible from its seed.
    const again = (() => {
      let out: MotionPuzzle | null = null;
      for (let seed = 1; seed <= 30 && !out; seed += 1)
        out = generateDeepMotionPuzzle(seeded(seed));
      return out;
    })();
    expect(again).toEqual(found);
  }, 60_000);
});

describe("sessions", () => {
  it("issue a full run of distinct bank puzzles", () => {
    for (let seed = 1; seed <= 3; seed += 1) {
      const run = generateMotionSession(seeded(seed));
      expect(run).toHaveLength(MOTION_PUZZLE_COUNT);
      const codes = run.map(encodeMotionPuzzle);
      expect(new Set(codes).size).toBe(codes.length);
      const bank = new Set(motionBank().map(encodeMotionPuzzle));
      for (const code of codes) expect(bank.has(code)).toBe(true);
    }
  });

  it("vary between runs, and hand out copies rather than the bank itself", () => {
    const first = generateMotionSession(seeded(11));
    const second = generateMotionSession(seeded(12));
    expect(first.map(encodeMotionPuzzle)).not.toEqual(second.map(encodeMotionPuzzle));
    // A drawn puzzle is a copy: editing it leaves the bank untouched.
    const drawn = first[0];
    const before = encodeMotionPuzzle(drawn);
    drawn.pieces[0].row = (drawn.pieces[0].row + 1) % MOTION_SIZE;
    expect(motionBank().map(encodeMotionPuzzle)).toContain(before);
    expect(generateMotionSession(seeded(11)).map(encodeMotionPuzzle)).toContain(before);
  });

  it("are reproducible from a seed", () => {
    expect(generateMotionSession(seeded(7))).toEqual(generateMotionSession(seeded(7)));
  });

  it("cap the leaderboard at a perfect run of the whole issue", () => {
    expect(MOTION_MAX_SCORE).toBe(
      MOTION_PUZZLE_COUNT * (MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS),
    );
    expect(MOTION_DURATION).toBe(360);
  });

});

describe("isMotionPuzzle", () => {
  it("accepts a bank puzzle and rejects the shapes a verifier must not index", () => {
    const puzzle = fixture();
    expect(isMotionPuzzle(puzzle)).toBe(true);
    expect(isMotionPuzzle(null)).toBe(false);
    expect(isMotionPuzzle("puzzle")).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, pieces: [] })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, pieces: [puzzle.pieces[1]] })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, pieces: [null] })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, pieces: [1, puzzle.pieces[1]] })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, target: { row: 9, col: 0 } })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, walls: [{ row: -1, col: 0 }] })).toBe(false);
    expect(
      isMotionPuzzle({
        ...puzzle,
        pieces: [puzzle.pieces[0], { ...puzzle.pieces[1], row: 5, height: 2 }],
      })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, optimal: -1 })).toBe(false);
    expect(isMotionPuzzle({ ...puzzle, size: 40 })).toBe(false);
    // A stored puzzle from the tiered versions carried a tier; it is ignored.
    expect(isMotionPuzzle({ ...puzzle, tier: 3 })).toBe(true);
  });
});
