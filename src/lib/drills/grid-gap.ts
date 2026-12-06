/* eslint-disable @typescript-eslint/array-type -- copied from the site as written. */
/**
 * Grid Gap: find the shape that belongs in the square with the question mark.
 *
 * A four by four or five by five grid. Some squares hold a shape, the rest
 * are blank, and one holds a question mark. No shape repeats in any row or
 * any column, and that one rule is enough to work out what the question mark
 * hides. You pick the shape from the row of options under the grid.
 *
 * This is the format of Aon's gapChallenge (the gamified name for cut-e's
 * scales lst, deductive-logical thinking), which a Rolls-Royce applicant in
 * the 2026/27 cycle reported as the timed puzzle in that firm's online
 * assessment. Aon's own practice document (Practice Tasks, Deductive
 * Reasoning (gapChallenge)) is the source for every rule above: the grid sizes, the single question mark,
 * the no repeats rule, the shapes on offer underneath, the fact that the
 * system lets you fill in the blank squares as working but marks only the
 * question mark, and that the test is timed with no set number of questions
 * and gets harder as you go. The five shapes (circle, star, cross, triangle,
 * square) are the five in that document.
 *
 * Difficulty is how far you have to reason before the gap gives way, which is
 * also how Aon's own solutions escalate across their five examples:
 *
 *   line    the gap's own row or own column already holds every other shape,
 *           so what is missing is the answer (Aon's examples 1 and 3);
 *   cross   neither line settles it alone but the two together do: the shapes
 *           missing from the row, less the shapes already in the column,
 *           leave one;
 *   hidden  the row and column leave two or more candidates, but one of them
 *           has nowhere else to go in that line because every other blank in
 *           it is blocked by its own crossing line (example 2);
 *   chain   nothing at the gap settles it until some other blank has been
 *           filled in first, and the depth is how many rounds of filling it
 *           takes (examples 4 and 5).
 *
 * The ladder runs from a four by four line puzzle up to a five by five chain
 * two or three rounds deep, and it is adaptive: a right answer moves you up,
 * a wrong one moves you down, and the rung sets how hard the next puzzle is
 * rather than what it is worth. The run is marked the way Aon's timed tests
 * are reported to be: correct answers inside the clock, less the wrong ones.
 *
 * Every puzzle is checked by the solver before it is issued, so the gap is
 * always determined by the rule alone and the shape it hides is the only one
 * that can sit there. Pure, with rand injectable, so a seed reproduces a bank
 * (see generateProblem in mental-maths.ts for the same trick).
 */

/** The five shapes, in the order the option row shows them. */
export const GRID_GAP_SHAPES: ReadonlyArray<{ key: string; name: string; colour: string }> = [
  { key: "circle", name: "circle", colour: "#7c2d92" },
  { key: "star", name: "star", colour: "#1797c6" },
  { key: "cross", name: "cross", colour: "#f26b1d" },
  { key: "triangle", name: "triangle", colour: "#8cc63f" },
  { key: "square", name: "square", colour: "#d9006c" },
];

export const GRID_GAP_SHAPE_KEYS: readonly string[] = GRID_GAP_SHAPES.map((shape) => shape.key);

export function shapeName(key: string): string {
  return GRID_GAP_SHAPES.find((shape) => shape.key === key)?.name ?? key;
}

/** The sizes Aon's document names: four by four or five by five. */
export type GridSize = 4 | 5;

/** How the gap gives way, easiest first. */
export type GapTier = "line" | "cross" | "hidden" | "chain";

/** A cell holding a shape key, or null for a blank. */
export type GridCell = string | null;

export interface GridGapPuzzle {
  /** 1-based difficulty level this puzzle was generated for. */
  level: number;
  size: GridSize;
  /** The shapes this grid uses, in option order. Four of the five for a four by four. */
  shapes: string[];
  /** What is shown: shape keys for the given squares, null for the blanks and the gap. */
  cells: GridCell[][];
  /** Where the question mark is. */
  gap: { row: number; col: number };
  /** The one shape that can sit in the gap. */
  answer: string;
  /** How the gap gives way, and after how many rounds of filling other blanks. */
  tier: GapTier;
  depth: number;
}

export interface GridGapLevel {
  size: GridSize;
  /** The tiers a puzzle at this rung may need. */
  tiers: readonly GapTier[];
  /** For chain puzzles, the rounds of filling allowed before the gap gives way. */
  depths?: readonly number[];
  /** How many squares are shown, as a range, gap excluded. */
  givens: readonly [number, number];
}

/**
 * The ladder. Nine rungs, walked adaptively: right moves you up, wrong moves
 * you down. Each rung is honestly harder than the one below: a bigger grid,
 * a deeper deduction or fewer squares to lean on.
 */
export const GRID_GAP_LEVELS: readonly GridGapLevel[] = [
  { size: 4, tiers: ["line"], givens: [8, 10] },
  { size: 4, tiers: ["cross"], givens: [7, 9] },
  { size: 4, tiers: ["hidden", "chain"], depths: [1], givens: [6, 8] },
  { size: 5, tiers: ["cross"], givens: [10, 13] },
  { size: 5, tiers: ["hidden"], givens: [8, 12] },
  { size: 5, tiers: ["chain"], depths: [1], givens: [9, 12] },
  { size: 5, tiers: ["chain"], depths: [2], givens: [8, 11] },
  { size: 5, tiers: ["chain"], depths: [2], givens: [5, 7] },
  { size: 5, tiers: ["chain"], depths: [3, 4, 5, 6], givens: [5, 8] },
];

export const MAX_GRID_GAP_LEVEL = GRID_GAP_LEVELS.length;
export const GRID_GAP_START_LEVEL = 1;

/**
 * How long a ranked run lasts: six minutes, the figure on Aon's own candidate
 * preparation page for the gapChallenge, and the one every prep site repeats.
 */
export const GRID_GAP_DURATION = 360;

/**
 * Puzzles issued per level, sized so nobody sees the same one twice.
 *
 * The ends of the ladder absorb a run (a wrong answer at the bottom leaves
 * you at the bottom, a right one at the top leaves you at the top), so they
 * take far more answers than the rungs between, which bounce. Level one is a
 * four by four with one line to read, which a quick player clears in two or
 * three seconds, so it is stocked for an answer every two seconds for the
 * whole clock. A level that did run dry wraps to its first puzzle, on the
 * page and in the verifier alike, so the two can never disagree.
 */
export const GRID_GAP_BANK_SIZES: readonly number[] = [190, 80, 56, 44, 36, 32, 28, 28, 40];

/** Points for a correct answer. */
export const GRID_GAP_CORRECT_POINTS = 1;

/** Points a wrong answer costs. */
export const GRID_GAP_WRONG_PENALTY = 1;

/**
 * A plausibility cap on a submitted run, not a target: six minutes cannot
 * be turned into this many correct answers by anyone reading the grids.
 */
export const GRID_GAP_MAX_SCORE = 150;

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

/** Fisher-Yates on a copy, so the caller's array is left alone. */
function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A random Latin square over the given shapes: the cyclic square with its
 * rows, columns and symbols all shuffled. Not every Latin square can be
 * reached this way, but every one reached is a valid grid and the variety
 * is more than a six minute run can tell apart.
 */
export function randomLatinSquare(shapes: readonly string[], rand: () => number): string[][] {
  const n = shapes.length;
  const symbols = shuffled(shapes, rand);
  const rows = shuffled(
    Array.from({ length: n }, (_, i) => i),
    rand,
  );
  const cols = shuffled(
    Array.from({ length: n }, (_, i) => i),
    rand,
  );
  return rows.map((r) => cols.map((c) => symbols[(r + c) % n]));
}

/** True when no shape repeats in any row or column and every square is filled. */
export function isLatinSquare(grid: readonly (readonly GridCell[])[]): boolean {
  const n = grid.length;
  if (n === 0 || grid.some((row) => row.length !== n)) return false;
  for (let i = 0; i < n; i += 1) {
    const rowSeen = new Set<string>();
    const colSeen = new Set<string>();
    for (let j = 0; j < n; j += 1) {
      const a = grid[i][j];
      const b = grid[j][i];
      if (a == null || b == null) return false;
      if (rowSeen.has(a) || colSeen.has(b)) return false;
      rowSeen.add(a);
      colSeen.add(b);
    }
  }
  return true;
}

/** Shapes that could sit at (row, col) given what is already in its row and column. */
function candidatesAt(
  cells: readonly (readonly GridCell[])[],
  shapes: readonly string[],
  row: number,
  col: number,
): string[] {
  const n = cells.length;
  const blocked = new Set<string>();
  for (let k = 0; k < n; k += 1) {
    const a = cells[row][k];
    const b = cells[k][col];
    if (a != null) blocked.add(a);
    if (b != null) blocked.add(b);
  }
  return shapes.filter((shape) => !blocked.has(shape));
}

/**
 * The candidates of every square at once, null where a shape already sits.
 * Computed once per board state: the solver asks "where else could this
 * shape go" for every candidate of every blank, and recomputing the
 * candidates of each neighbour on every ask made a session take a quarter of
 * a second to issue.
 */
type CandidateMap = (readonly string[] | null)[][];

function candidateMap(
  cells: readonly (readonly GridCell[])[],
  shapes: readonly string[],
): CandidateMap {
  return cells.map((row, r) =>
    row.map((cell, c) => (cell != null ? null : candidatesAt(cells, shapes, r, c))),
  );
}

/** The shapes missing from one row (or column when `byColumn`). */
function missingIn(
  cells: readonly (readonly GridCell[])[],
  shapes: readonly string[],
  index: number,
  byColumn: boolean,
): string[] {
  const n = cells.length;
  const seen = new Set<string>();
  for (let k = 0; k < n; k += 1) {
    const value = byColumn ? cells[k][index] : cells[index][k];
    if (value != null) seen.add(value);
  }
  return shapes.filter((shape) => !seen.has(shape));
}

/**
 * Whether `shape` has nowhere else to go in the square's row or column: every
 * other blank in that line is blocked for it by its own crossing line. That
 * is the "hidden single" of sudoku, and Aon's second example turns on it.
 */
function hiddenAt(map: CandidateMap, row: number, col: number, shape: string): boolean {
  const n = map.length;
  let rowElsewhere = false;
  let colElsewhere = false;
  for (let k = 0; k < n; k += 1) {
    if (k !== col && map[row][k]?.includes(shape)) rowElsewhere = true;
    if (k !== row && map[k][col]?.includes(shape)) colElsewhere = true;
  }
  return !rowElsewhere || !colElsewhere;
}

/**
 * How the gap gives way from what is on the board right now, or null when
 * it does not yet, or when the board breaks the rule and nothing can sit
 * there. The easiest technique that works is the one reported.
 */
function gapTierNow(
  cells: readonly (readonly GridCell[])[],
  shapes: readonly string[],
  map: CandidateMap,
  row: number,
  col: number,
): { tier: Exclude<GapTier, "chain">; answer: string } | null {
  const candidates = map[row][col] ?? [];
  if (candidates.length === 0) return null;
  const rowMissing = missingIn(cells, shapes, row, false);
  const colMissing = missingIn(cells, shapes, col, true);
  // A line that holds every other shape names the answer, provided the
  // crossing line does not already hold it too: then the board is
  // inconsistent, not solved.
  if (rowMissing.length === 1 && candidates.includes(rowMissing[0])) {
    return { tier: "line", answer: rowMissing[0] };
  }
  if (colMissing.length === 1 && candidates.includes(colMissing[0])) {
    return { tier: "line", answer: colMissing[0] };
  }
  if (rowMissing.length === 1 || colMissing.length === 1) return null;
  if (candidates.length === 1) return { tier: "cross", answer: candidates[0] };
  for (const shape of candidates) {
    if (hiddenAt(map, row, col, shape)) return { tier: "hidden", answer: shape };
  }
  return null;
}

/**
 * One round of filling: every blank other than the gap that is settled by
 * what is on the board (only one shape fits it, or it is the only place in
 * its row or column a shape can go) is filled. Returns the filled board, or
 * null when the round settled nothing or a blank has nothing that fits.
 */
function fillRound(
  cells: readonly (readonly GridCell[])[],
  map: CandidateMap,
  gap: { row: number; col: number },
): GridCell[][] | null {
  const n = cells.length;
  const next = cells.map((row) => [...row]);
  let filled = false;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (cells[r][c] != null || (r === gap.row && c === gap.col)) continue;
      const candidates = map[r][c] ?? [];
      if (candidates.length === 0) return null;
      let settled: string | null = candidates.length === 1 ? candidates[0] : null;
      if (settled == null) {
        for (const shape of candidates) {
          if (hiddenAt(map, r, c, shape)) {
            settled = shape;
            break;
          }
        }
      }
      if (settled != null) {
        next[r][c] = settled;
        filled = true;
      }
    }
  }
  return filled ? next : null;
}

export interface GapSolution {
  tier: GapTier;
  /** Rounds of filling other blanks before the gap gave way; 0 for the first three tiers. */
  depth: number;
  answer: string;
}

/**
 * Solves for the gap the way a candidate would: read the gap's own lines,
 * then cross them, then look for a shape with nowhere else to go, and only
 * then start filling other blanks and come back. Returns how it gave way, or
 * null when these steps never settle it, which is a puzzle not worth
 * issuing: the rule might still determine the gap, but no one would find it
 * inside a six minute clock.
 *
 * Because every step is a sound deduction from the no repeats rule, a gap
 * this solves is uniquely determined, and the answer it returns is the only
 * shape any completed grid can hold there.
 */
export function solveGap(
  cells: readonly (readonly GridCell[])[],
  shapes: readonly string[],
  gap: { row: number; col: number },
  maxDepth = 6,
): GapSolution | null {
  let board: readonly (readonly GridCell[])[] = cells;
  for (let depth = 0; depth <= maxDepth; depth += 1) {
    const map = candidateMap(board, shapes);
    const now = gapTierNow(board, shapes, map, gap.row, gap.col);
    if (now) return { tier: depth === 0 ? now.tier : "chain", depth, answer: now.answer };
    const next = fillRound(board, map, gap);
    if (!next) return null;
    board = next;
  }
  return null;
}

function levelSpec(level: number): GridGapLevel {
  return GRID_GAP_LEVELS[clampGridGapLevel(level) - 1];
}

function fitsLevel(solution: GapSolution, spec: GridGapLevel): boolean {
  if (!spec.tiers.includes(solution.tier)) return false;
  return solution.tier !== "chain" || (spec.depths ?? []).includes(solution.depth);
}

/**
 * The squares to show for a puzzle at this level: a random choice of the
 * right number, biased toward the gap's own lines for the two easiest rungs
 * so the line and cross puzzles turn up often enough to be drawn quickly.
 */
function pickGivens(
  size: number,
  gap: { row: number; col: number },
  count: number,
  spec: GridGapLevel,
  rand: () => number,
): Array<[number, number]> {
  const others: Array<[number, number]> = [];
  const inLines: Array<[number, number]> = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (r === gap.row && c === gap.col) continue;
      if (r === gap.row || c === gap.col) inLines.push([r, c]);
      else others.push([r, c]);
    }
  }
  if (spec.tiers.length === 1 && (spec.tiers[0] === "line" || spec.tiers[0] === "cross")) {
    // Lean on the gap's lines: a line puzzle needs one of them nearly full,
    // a cross puzzle needs both well stocked.
    const fromLines = Math.min(inLines.length, size - 1 + randInt(rand, 2));
    const chosen = shuffled(inLines, rand).slice(0, fromLines);
    const rest = shuffled(others, rand).slice(0, Math.max(0, count - chosen.length));
    return [...chosen, ...rest];
  }
  return shuffled([...inLines, ...others], rand).slice(0, count);
}

/**
 * The shapes a grid of this size uses: circle, star, cross and triangle on a
 * four by four, with the square joining on a five by five, which is how Aon's
 * own examples are drawn. The option row under the grid always reads in this
 * order, so the fifth shape appearing is the only thing that changes.
 */
export function shapesForSize(size: GridSize): string[] {
  return GRID_GAP_SHAPE_KEYS.slice(0, size);
}

/**
 * Carves a chain puzzle out of a full grid: starting from every square shown,
 * remove squares in a random order and keep each removal only while the gap
 * still gives way. Carving stops at the rung's lower bound on givens, or when
 * no further square can go, and what comes back is the last board along the
 * way that fitted the rung, so the rung's upper bound on givens is honoured
 * too: a board that fits at eleven squares keeps being carved toward eight.
 * A board carved to the bone is one where almost nothing can be read straight
 * off, which is exactly what a deep chain is, and it reaches the two and
 * three round puzzles in a handful of solves where random boards with that
 * few squares are nearly all dead. Null when no board along the way fitted.
 */
function carveGivens(
  solution: readonly (readonly string[])[],
  shapes: readonly string[],
  gap: { row: number; col: number },
  spec: GridGapLevel,
  rand: () => number,
): GridCell[][] | null {
  const size = solution.length;
  const [minGivens, maxGivens] = spec.givens;
  const cells: GridCell[][] = solution.map((row) => [...row]);
  cells[gap.row][gap.col] = null;
  const order: Array<[number, number]> = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (r !== gap.row || c !== gap.col) order.push([r, c]);
    }
  }
  let givens = order.length;
  let fitted: GridCell[][] | null = null;
  for (const [r, c] of shuffled(order, rand)) {
    if (givens <= minGivens) break;
    const kept = cells[r][c];
    cells[r][c] = null;
    const solved = solveGap(cells, shapes, gap);
    if (!solved) {
      cells[r][c] = kept;
      continue;
    }
    givens -= 1;
    if (givens <= maxGivens && fitsLevel(solved, spec)) {
      fitted = cells.map((row) => [...row]);
    }
  }
  return fitted;
}

/** How many draws to try for the exact rung before settling for the nearest. */
const MAX_DRAWS = 400;

/**
 * One puzzle at the given level. Draws boards until one gives way at the
 * tier and depth the rung asks for, and if none does in MAX_DRAWS, issues
 * the solvable board whose difficulty sat nearest. The level is clamped, so a
 * caller that walks off the end of the ladder still gets a playable puzzle.
 */
export function generateGridGapPuzzle(
  level: number,
  rand: () => number = Math.random,
): GridGapPuzzle {
  const clamped = clampGridGapLevel(level);
  const spec = levelSpec(clamped);
  const size = spec.size;
  let nearest: { puzzle: GridGapPuzzle; distance: number } | null = null;

  for (let draw = 0; draw < MAX_DRAWS; draw += 1) {
    const shapes = shapesForSize(size);
    const solution = randomLatinSquare(shapes, rand);
    const gap = { row: randInt(rand, size), col: randInt(rand, size) };
    let cells: GridCell[][];
    if (spec.tiers.length === 1 && spec.tiers[0] === "chain") {
      const carved = carveGivens(solution, shapes, gap, spec, rand);
      if (!carved) continue;
      cells = carved;
    } else {
      const count = spec.givens[0] + randInt(rand, spec.givens[1] - spec.givens[0] + 1);
      cells = Array.from({ length: size }, () => Array(size).fill(null));
      for (const [r, c] of pickGivens(size, gap, count, spec, rand)) cells[r][c] = solution[r][c];
    }

    const solved = solveGap(cells, shapes, gap);
    if (!solved) continue;
    const puzzle: GridGapPuzzle = {
      level: clamped,
      size,
      shapes,
      cells,
      gap,
      answer: solved.answer,
      tier: solved.tier,
      depth: solved.depth,
    };
    if (fitsLevel(solved, spec)) return puzzle;
    const distance = tierDistance(solved, spec);
    if (!nearest || distance < nearest.distance) nearest = { puzzle, distance };
  }
  if (nearest) return nearest.puzzle;
  // Unreachable with the ladder as shipped (a random board at any rung's
  // givens solves far more often than one draw in four hundred), and better
  // a named failure than a silent one if a future rung makes it reachable.
  throw new Error(`Could not draw a Grid Gap puzzle for level ${clamped}.`);
}

const TIER_RANK: Record<GapTier, number> = { line: 0, cross: 1, hidden: 2, chain: 3 };

/** How far a solution's difficulty sits from what a rung asks for. */
function tierDistance(solution: GapSolution, spec: GridGapLevel): number {
  const have = TIER_RANK[solution.tier] + solution.depth;
  return Math.min(
    ...spec.tiers.map((tier) =>
      tier === "chain"
        ? Math.min(
            ...(spec.depths ?? [1]).map((depth) => Math.abs(have - (TIER_RANK.chain + depth))),
          )
        : Math.abs(have - TIER_RANK[tier]),
    ),
  );
}

export function clampGridGapLevel(level: number): number {
  if (!Number.isFinite(level)) return GRID_GAP_START_LEVEL;
  return Math.min(Math.max(Math.round(level), GRID_GAP_START_LEVEL), MAX_GRID_GAP_LEVEL);
}

/**
 * The ladder step. Correct climbs, wrong drops back, and both ends hold.
 */
export function nextGridGapLevel(level: number, correct: boolean): number {
  const clamped = clampGridGapLevel(level);
  return correct
    ? Math.min(clamped + 1, MAX_GRID_GAP_LEVEL)
    : Math.max(clamped - 1, GRID_GAP_START_LEVEL);
}

/**
 * The score step: a correct answer scores, a wrong one costs, and the floor
 * is zero. The penalty is what keeps the adaptive ladder honest: without it
 * the cheap run is to miss every other puzzle on purpose and farm the four by
 * four line puzzles at the bottom. Costing a miss what a hit pays makes that
 * break even at best. See tallySwitchScore for the longer argument.
 */
export function tallyGridGapScore(running: number, correct: boolean): number {
  const base = Number.isFinite(running) ? Math.max(0, Math.round(running)) : 0;
  return Math.max(0, base + (correct ? GRID_GAP_CORRECT_POINTS : -GRID_GAP_WRONG_PENALTY));
}

/**
 * A whole run's worth of puzzles, one bank per level. Which puzzle a player
 * sees depends on the answers they give, so the session issues the lot and
 * both the page and the verifier walk the same ladder through them.
 */
export function generateGridGapSession(rand: () => number = Math.random): GridGapPuzzle[][] {
  return GRID_GAP_LEVELS.map((_, index) =>
    Array.from({ length: GRID_GAP_BANK_SIZES[index] }, () =>
      generateGridGapPuzzle(index + 1, rand),
    ),
  );
}

/** The puzzle at a level after `used` puzzles there have already been served. */
export function gridGapPuzzleAt(
  bank: GridGapPuzzle[][],
  level: number,
  used: number,
): GridGapPuzzle | null {
  const puzzles = bank[clampGridGapLevel(level) - 1];
  if (!Array.isArray(puzzles) || puzzles.length === 0) return null;
  return puzzles[used % puzzles.length] ?? null;
}

/** True when the value has the shape of an issued puzzle, for the verifier. */
export function isGridGapPuzzle(value: unknown): value is GridGapPuzzle {
  if (!value || typeof value !== "object") return false;
  const puzzle = value as Partial<GridGapPuzzle>;
  return (
    typeof puzzle.answer === "string" &&
    Array.isArray(puzzle.shapes) &&
    puzzle.shapes.includes(puzzle.answer) &&
    Array.isArray(puzzle.cells) &&
    !!puzzle.gap &&
    typeof puzzle.gap.row === "number" &&
    typeof puzzle.gap.col === "number"
  );
}
