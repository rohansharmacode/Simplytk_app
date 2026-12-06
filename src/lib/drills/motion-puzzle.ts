/* eslint-disable @typescript-eslint/array-type -- copied from the site as written. */
/**
 * Motion: slide the blocks out of the way and bring the ball to the exit.
 *
 * This is the format Aon (formerly cut-e) calls the motionChallenge, or the
 * Complex Planning Capability test, and the one Nomura sends alongside its
 * numerical and logical tests for spring weeks and internships. A grid holds
 * a ball, an exit cell, a few rectangular blocks and a scatter of fixed
 * walls. Any block, and the ball itself, can be slid horizontally or
 * vertically through empty cells. The puzzle is solved when the ball sits on
 * the exit, and the job is to get there in as few moves as possible, as many
 * times as possible, inside six minutes.
 *
 * A move is one slide of one piece, however far it travels. That is the
 * detail that makes the counter mean something: sliding a block four cells
 * costs the same as sliding it one, so a plan that clears the ball's route in
 * two long moves beats one that shuffles the same block twice.
 *
 * Every puzzle is the same kind of hard. Candidates who have sat the real
 * test report no warm-up: a board with three or four blocks that still needs
 * a dozen precise moves, from the first puzzle to the last. So there is one
 * difficulty band rather than a ramp, and the difficulty comes from the walls
 * and the ordering of the moves rather than from the number of pieces.
 *
 * Every puzzle is solved before it is served. Each one is built from a solved
 * layout by exploring every arrangement its pieces can reach and picking a
 * start at an exact distance from solved, so the optimum is known, one
 * shortest solution is kept for the review, and nothing unsolvable or outside
 * the band is ever issued. A puzzle that cannot be solved is the worst thing
 * a drill can ship, because the player blames themselves, and a puzzle whose
 * "optimal" is a guess would hand out the bonus at random.
 *
 * Pure, and rand is injectable, so the server and the page draw the same
 * session from the same seed and the tests can reproduce any run.
 * See docs/motion-challenge.md for where the format came from and which parts
 * are reported rather than published.
 */

import { MOTION_BANK } from "./motion-bank";

/**
 * The game key, in one place. It changes whenever the bank is rebuilt to a
 * different difficulty (twice so far: motion, motion_v2, motion_v3), so the
 * board only ever holds comparable runs; see docs/motion-challenge.md. The
 * page-side catalog and the overall board spell the literal out to stay
 * free of this module, and the tests hold them to it.
 */
export const MOTION_GAME_KEY = "motion_v3";

/** Rows and columns in the grid. */
export const MOTION_SIZE = 6;

/** Seconds per run. Every account of the real test agrees on six minutes. */
export const MOTION_DURATION = 360;

/**
 * Puzzles issued per run.
 *
 * Nobody gets through them: every puzzle needs ten or more moves planned, so
 * an honest run manages a dozen or so inside the clock. The run is issued
 * whole so the page never has to invent a puzzle the server has not seen, and
 * if it did run dry the run simply ends with everything it earned.
 */
export const MOTION_PUZZLE_COUNT = 40;

/** Points for bringing the ball to the exit. */
export const MOTION_SOLVE_POINTS = 2;

/** Extra point for doing it in the fewest moves the puzzle allows. */
export const MOTION_OPTIMAL_BONUS = 1;

/**
 * The most a run can be worth: every puzzle in the bank solved in the fewest
 * moves. A plausibility cap for the leaderboard rather than a target.
 */
export const MOTION_MAX_SCORE = MOTION_PUZZLE_COUNT * (MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS);

/**
 * The most move tokens one puzzle's answer can carry. A solution never needs
 * more than fourteen, and the cap bounds the replay work a submission can
 * ask of the verifier rather than anything a player would hit: there is no
 * reset, so a tangled plan has to be unpicked by hand, but nobody makes two
 * hundred slides on one board when skipping it costs nothing. Timing is
 * policed separately, by the pace floor in scoreMotionAnswer.
 */
export const MOTION_MAX_TOKENS = 200;

/** A token plus its separator: two digits, a letter, two digits, a comma. */
const MAX_TOKEN_LENGTH = 6;

export type Direction = "U" | "D" | "L" | "R";

export const DIRECTIONS: readonly Direction[] = ["U", "D", "L", "R"];

const DELTA: Record<Direction, { row: number; col: number }> = {
  U: { row: -1, col: 0 },
  D: { row: 1, col: 0 },
  L: { row: 0, col: -1 },
  R: { row: 0, col: 1 },
};

export interface Cell {
  row: number;
  col: number;
}

export interface MotionPiece {
  /** The ball is piece 0 and the only one that has to reach the exit. */
  kind: "ball" | "block";
  /** Top left cell. */
  row: number;
  col: number;
  height: number;
  width: number;
}

export interface MotionMove {
  /** Index into the puzzle's pieces. */
  piece: number;
  dir: Direction;
  /** Cells travelled, at least one. */
  steps: number;
}

export interface MotionPuzzle {
  size: number;
  /** Cells nothing can enter. Drawn as grey walls. */
  walls: Cell[];
  /** Where the ball has to end up. */
  target: Cell;
  /** Index 0 is always the ball. */
  pieces: MotionPiece[];
  /** Fewest moves that put the ball on the exit. */
  optimal: number;
  /** One shortest solution as move tokens, shown in the review after the run. */
  solution: string[];
}

/** A piece's top left cell during play; the size never changes. */
export type Positions = Cell[];

/** Separator between the tokens of one puzzle's answer. */
export const TOKEN_SEPARATOR = ",";

/* -------------------------------------------------------------------------
 * Geometry.
 * ---------------------------------------------------------------------- */

function key(cell: Cell): number {
  return cell.row * MOTION_SIZE + cell.col;
}

/** Every cell a piece covers when its top left is at `at`. */
export function cellsOf(piece: MotionPiece, at: Cell): Cell[] {
  const out: Cell[] = [];
  for (let r = 0; r < piece.height; r += 1) {
    for (let c = 0; c < piece.width; c += 1) {
      out.push({ row: at.row + r, col: at.col + c });
    }
  }
  return out;
}

export function startPositions(puzzle: MotionPuzzle): Positions {
  return puzzle.pieces.map((piece) => ({ row: piece.row, col: piece.col }));
}

/**
 * Which piece, if any, occupies each cell. Walls are marked -1 and empty cells
 * are undefined. Rebuilt per query rather than kept in sync, because the
 * board is 36 cells and the bookkeeping is where sliding puzzles grow bugs.
 */
function occupancy(puzzle: MotionPuzzle, positions: Positions): Map<number, number> {
  const grid = new Map<number, number>();
  for (const wall of puzzle.walls) grid.set(key(wall), -1);
  puzzle.pieces.forEach((piece, index) => {
    for (const cell of cellsOf(piece, positions[index])) grid.set(key(cell), index);
  });
  return grid;
}

function inBounds(size: number, cell: Cell): boolean {
  return cell.row >= 0 && cell.col >= 0 && cell.row < size && cell.col < size;
}

/**
 * How far a piece can slide in a direction before it meets the edge, a wall
 * or another piece. Zero when it cannot move that way at all.
 */
export function maxSteps(
  puzzle: MotionPuzzle,
  positions: Positions,
  pieceIndex: number,
  dir: Direction,
): number {
  const piece = puzzle.pieces[pieceIndex];
  if (!piece) return 0;
  const grid = occupancy(puzzle, positions);
  const delta = DELTA[dir];
  let steps = 0;
  for (;;) {
    const at = {
      row: positions[pieceIndex].row + delta.row * (steps + 1),
      col: positions[pieceIndex].col + delta.col * (steps + 1),
    };
    const clear = cellsOf(piece, at).every((cell) => {
      if (!inBounds(puzzle.size, cell)) return false;
      const holder = grid.get(key(cell));
      return holder === undefined || holder === pieceIndex;
    });
    if (!clear) return steps;
    steps += 1;
  }
}

/**
 * The positions after a move, or null when the move is not legal from here:
 * an unknown piece, no steps, or a path that is blocked before it ends.
 */
export function applyMove(
  puzzle: MotionPuzzle,
  positions: Positions,
  move: MotionMove,
): Positions | null {
  if (!Number.isInteger(move.piece) || move.piece < 0 || move.piece >= puzzle.pieces.length) {
    return null;
  }
  if (!Number.isInteger(move.steps) || move.steps < 1) return null;
  if (move.steps > maxSteps(puzzle, positions, move.piece, move.dir)) return null;
  const delta = DELTA[move.dir];
  return positions.map((cell, index) =>
    index === move.piece
      ? { row: cell.row + delta.row * move.steps, col: cell.col + delta.col * move.steps }
      : cell,
  );
}

export function isSolved(puzzle: MotionPuzzle, positions: Positions): boolean {
  const ball = positions[0];
  return !!ball && ball.row === puzzle.target.row && ball.col === puzzle.target.col;
}

/* -------------------------------------------------------------------------
 * Move tokens: how a run is recorded, submitted and replayed.
 * ---------------------------------------------------------------------- */

/** "2R3": piece 2 slid right by 3. */
export function moveToken(move: MotionMove): string {
  return `${move.piece}${move.dir}${move.steps}`;
}

export function parseMoveToken(token: string): MotionMove | null {
  const match = /^(\d{1,2})([UDLR])(\d{1,2})$/.exec(token);
  if (!match) return null;
  return { piece: Number(match[1]), dir: match[2] as Direction, steps: Number(match[3]) };
}

export interface Replay {
  /** Whether every token was legal from the position it was played in. */
  legal: boolean;
  /** Whether the ball was on the exit when the tokens ran out. */
  solved: boolean;
  /** Moves played, which is what the optimal bonus is judged on. */
  moves: number;
  /** Where the pieces ended up. */
  positions: Positions;
}

/**
 * Replays one puzzle's answer from its starting layout.
 *
 * Stops at the first token that is not a legal move, and reports the run as
 * illegal rather than scoring what came before it: a submission that needs
 * an impossible move to reach the exit did not reach it.
 *
 * There is no reset token. Candidates who have sat the real test report no
 * reset button, so every slide counts and a plan that goes wrong has to be
 * unpicked by hand, at the cost of the bonus.
 */
export function replayMotionAnswer(puzzle: MotionPuzzle, answer: string): Replay {
  let positions = startPositions(puzzle);
  let moves = 0;
  // Bounded before it is split: a log too long to be a run is refused as a
  // string, so a submission cannot make the verifier build a huge array.
  if (answer.length > MOTION_MAX_TOKENS * MAX_TOKEN_LENGTH) {
    return { legal: false, solved: false, moves, positions };
  }
  const tokens = answer === "" ? [] : answer.split(TOKEN_SEPARATOR);
  if (tokens.length > MOTION_MAX_TOKENS) {
    return { legal: false, solved: false, moves, positions };
  }
  for (const token of tokens) {
    const move = parseMoveToken(token);
    const next = move && applyMove(puzzle, positions, move);
    if (!next) return { legal: false, solved: false, moves, positions };
    positions = next;
    moves += 1;
  }
  return { legal: true, solved: isSolved(puzzle, positions), moves, positions };
}

/**
 * The least time a move can honestly take, in ms. A tap-tap move (select a
 * piece, tap where it goes) is about a quarter of a second for a fast
 * player and an arrow key press, which slides a piece as far as it goes,
 * perhaps a tenth when mashed, and the page holds a solved board for 700ms
 * before the next puzzle, so an honest solve's gap from the previous event
 * sits well above this floor times its move count. A script replaying the
 * solution off the issued payload does not, unless it paces itself like a
 * person, which is the point: the timing tells elsewhere are soft, this
 * one is per solve.
 */
export const MOTION_MIN_MS_PER_MOVE = 100;

/**
 * What one puzzle is worth: nothing unless the ball reached the exit by legal
 * moves, the solve points when it did, and the bonus on top when it took no
 * more moves than the puzzle needs. Every move played counts, so the bonus
 * asks for the whole plan to be right before the first drag, which is what
 * the real test measures.
 *
 * `gapMs`, when the server knows it, is the time since the previous answer
 * event: a solve that arrived faster than its moves could have been made
 * scores nothing. The page scores without it, so the number on screen can
 * only be higher than the one the board keeps, never lower.
 */
export function scoreMotionAnswer(puzzle: MotionPuzzle, answer: string, gapMs?: number): number {
  const replay = replayMotionAnswer(puzzle, answer);
  if (!replay.legal || !replay.solved) return 0;
  if (gapMs !== undefined) {
    const tokens = answer === "" ? 0 : answer.split(TOKEN_SEPARATOR).length;
    if (gapMs < tokens * MOTION_MIN_MS_PER_MOVE) return 0;
  }
  return MOTION_SOLVE_POINTS + (replay.moves <= puzzle.optimal ? MOTION_OPTIMAL_BONUS : 0);
}

/* -------------------------------------------------------------------------
 * Solving.
 * ---------------------------------------------------------------------- */

/**
 * Arrangements the search will visit before giving up on a layout.
 *
 * A six by six grid with seven pieces has far more arrangements than this,
 * but a puzzle whose shortest solution needs that many to find is not one
 * anyone solves in the time the clock gives, so a layout that hits the cap is
 * rejected rather than served. The bank is checked offline with a far higher
 * cap; this is the default for anything that runs live.
 */
const MAX_SEARCH_STATES = 20_000;

export interface Solution {
  optimal: number;
  moves: MotionMove[];
}

/**
 * The search works on a flat copy of the board rather than on the Cell
 * objects the rest of the module uses, because it visits tens of thousands of
 * arrangements per puzzle and forty puzzles per session. An arrangement is
 * the top left cell index of every piece. Up to eight pieces that packs six
 * bits each into one number, which stays a safe integer and makes the visited
 * set a Set of numbers; the deep puzzles carry more pieces than that, and
 * those key on a short string instead.
 */
const CELL_BITS = 6;
const PACKED_MAX_PIECES = Math.floor(53 / CELL_BITS);

type StateKey = number | string;

function stateKey(cells: readonly number[]): StateKey {
  if (cells.length <= PACKED_MAX_PIECES) {
    let out = 0;
    for (const cell of cells) out = out * (1 << CELL_BITS) + cell;
    return out;
  }
  let out = "";
  for (const cell of cells) out += String.fromCharCode(33 + cell);
  return out;
}

/** The parts of a puzzle the search reads, laid out once. */
interface Board {
  size: number;
  pieces: readonly MotionPiece[];
  targetIndex: number;
  wallGrid: Uint8Array;
  /** Scratch: walls plus every piece, rebuilt per arrangement. */
  grid: Uint8Array;
}

function boardOf(puzzle: MotionPuzzle): Board {
  const size = puzzle.size;
  const wallGrid = new Uint8Array(size * size);
  for (const wall of puzzle.walls) wallGrid[wall.row * size + wall.col] = 1;
  return {
    size,
    pieces: puzzle.pieces,
    targetIndex: puzzle.target.row * size + puzzle.target.col,
    wallGrid,
    grid: new Uint8Array(size * size),
  };
}

/**
 * Every legal move from an arrangement, in a fixed order: each piece, each
 * direction, each distance from one cell up to where it hits something.
 * `visit` returns true to stop early. The move set is exactly the page's, any
 * piece any legal distance, which is what makes the optimum honest.
 */
function forEachMove(
  board: Board,
  state: readonly number[],
  visit: (next: number[], move: MotionMove) => boolean | void,
): void {
  const { size, pieces, grid } = board;
  const count = pieces.length;
  grid.set(board.wallGrid);
  for (let index = 0; index < count; index += 1) {
    const piece = pieces[index];
    const top = Math.floor(state[index] / size);
    const left = state[index] % size;
    for (let r = 0; r < piece.height; r += 1) {
      for (let c = 0; c < piece.width; c += 1) grid[(top + r) * size + left + c] = 2;
    }
  }
  for (let index = 0; index < count; index += 1) {
    const piece = pieces[index];
    const top = Math.floor(state[index] / size);
    const left = state[index] % size;
    for (const dir of DIRECTIONS) {
      const delta = DELTA[dir];
      // Slide one cell at a time, checking only the cells the piece newly
      // enters: the row or column just beyond its leading edge.
      for (let steps = 1; ; steps += 1) {
        let clear = true;
        if (delta.row !== 0) {
          const row = delta.row < 0 ? top - steps : top + piece.height - 1 + steps;
          if (row < 0 || row >= size) break;
          for (let c = 0; c < piece.width && clear; c += 1) {
            if (grid[row * size + left + c] !== 0) clear = false;
          }
        } else {
          const col = delta.col < 0 ? left - steps : left + piece.width - 1 + steps;
          if (col < 0 || col >= size) break;
          for (let r = 0; r < piece.height && clear; r += 1) {
            if (grid[(top + r) * size + col] !== 0) clear = false;
          }
        }
        if (!clear) break;
        const next = state.slice();
        next[index] = (top + delta.row * steps) * size + left + delta.col * steps;
        if (visit(next, { piece: index, dir, steps })) return;
      }
    }
  }
}

/**
 * The fewest moves that solve the puzzle from its starting layout, with one
 * sequence that does it, or null when the ball cannot reach the exit or the
 * search ran past its cap.
 *
 * Plain breadth first search over arrangements, where a move is any piece
 * sliding any legal distance in any direction. That move set is exactly what
 * the page lets a player do, which is what makes "optimal" honest: the count
 * is over the same moves the player has, not over some idealised version.
 *
 * `maxDepth` stops the search once every arrangement that many moves away has
 * been seen, because the layouts that cost the most to search are exactly the
 * ones with no short solution. `maxStates` bounds the work; the tests raise
 * it to cross-check the bank exactly.
 */
export function solveMotion(
  puzzle: MotionPuzzle,
  maxDepth = Infinity,
  maxStates = MAX_SEARCH_STATES,
): Solution | null {
  const pieces = puzzle.pieces;
  if (pieces.length === 0) return null;
  const board = boardOf(puzzle);
  const start = pieces.map((piece) => piece.row * puzzle.size + piece.col);
  if (start[0] === board.targetIndex) return { optimal: 0, moves: [] };

  const startKey = stateKey(start);
  // Parent pointers, so the winning arrangement can be walked back to the
  // start and the moves read off it.
  const parents = new Map<StateKey, { parent: StateKey; move: MotionMove } | null>();
  parents.set(startKey, null);
  const queue: Array<{ state: number[]; depth: number }> = [{ state: start, depth: 0 }];
  let head = 0;

  while (head < queue.length) {
    const { state, depth } = queue[head];
    head += 1;
    // Every arrangement this deep has been seen and none of them was solved;
    // a solution, if one exists, is longer than the caller will accept.
    if (depth >= maxDepth) return null;
    const key = stateKey(state);
    let found: Solution | null = null;
    forEachMove(board, state, (next, move) => {
      const nextKey = stateKey(next);
      if (parents.has(nextKey)) return false;
      parents.set(nextKey, { parent: key, move });
      if (next[0] === board.targetIndex) {
        const moves: MotionMove[] = [move];
        let cursor = parents.get(key);
        while (cursor) {
          moves.push(cursor.move);
          cursor = parents.get(cursor.parent);
        }
        moves.reverse();
        found = { optimal: moves.length, moves };
        return true;
      }
      queue.push({ state: next, depth: depth + 1 });
      return false;
    });
    if (found) return found;
    if (parents.size > maxStates) return null;
  }
  return null;
}

/* -------------------------------------------------------------------------
 * The state graph, for the deep puzzles.
 * ---------------------------------------------------------------------- */

/**
 * Every arrangement reachable from a puzzle's layout, with each one's exact
 * distance from the nearest solved arrangement.
 *
 * Sliding moves are reversible, so the arrangements reachable from any one
 * layout form a connected cluster and the shortest solution from any of them
 * is its distance from the closest arrangement with the ball on the exit.
 * One breadth first search collects the cluster; a second, run from every
 * solved arrangement at once, labels each arrangement with that distance.
 * That is how hard Rush Hour boards are found, and it is what lets the bank
 * ask for "a layout of these pieces that needs twelve moves" and get an exact
 * answer rather than a random start that happens to be deep.
 */
export interface MotionCluster {
  board: Board;
  states: Map<StateKey, number[]>;
  distance: Map<StateKey, number>;
  /** The furthest any arrangement in the cluster is from being solved. */
  deepest: number;
}

export function exploreMotionCluster(
  puzzle: MotionPuzzle,
  maxStates: number,
): MotionCluster | null {
  if (puzzle.pieces.length === 0) return null;
  const board = boardOf(puzzle);
  const start = puzzle.pieces.map((piece) => piece.row * puzzle.size + piece.col);
  const states = new Map<StateKey, number[]>([[stateKey(start), start]]);
  const queue: number[][] = [start];
  const solved: number[][] = [];
  for (let head = 0; head < queue.length; head += 1) {
    const state = queue[head];
    if (state[0] === board.targetIndex) solved.push(state);
    forEachMove(board, state, (next) => {
      const key = stateKey(next);
      if (states.has(key)) return false;
      states.set(key, next);
      queue.push(next);
      return false;
    });
    if (states.size > maxStates) return null;
  }
  if (solved.length === 0) return null;

  const distance = new Map<StateKey, number>();
  const frontier: number[][] = [];
  for (const state of solved) {
    distance.set(stateKey(state), 0);
    frontier.push(state);
  }
  let deepest = 0;
  for (let head = 0; head < frontier.length; head += 1) {
    const state = frontier[head];
    const next = (distance.get(stateKey(state)) ?? 0) + 1;
    forEachMove(board, state, (candidate) => {
      const key = stateKey(candidate);
      if (distance.has(key)) return false;
      distance.set(key, next);
      if (next > deepest) deepest = next;
      frontier.push(candidate);
      return false;
    });
  }
  return { board, states, distance, deepest };
}

/** One shortest solution from an arrangement in a cluster, by walking downhill. */
export function clusterSolution(cluster: MotionCluster, state: number[]): MotionMove[] {
  const moves: MotionMove[] = [];
  let current = state;
  let remaining = cluster.distance.get(stateKey(current)) ?? 0;
  while (remaining > 0) {
    let step: { next: number[]; move: MotionMove } | null = null;
    forEachMove(cluster.board, current, (next, move) => {
      if (cluster.distance.get(stateKey(next)) !== remaining - 1) return false;
      step = { next, move };
      return true;
    });
    if (!step) break;
    const chosen: { next: number[]; move: MotionMove } = step;
    moves.push(chosen.move);
    current = chosen.next;
    remaining -= 1;
  }
  return moves;
}

/** The puzzle with its pieces moved to an arrangement, keeping walls and exit. */
function puzzleAt(puzzle: MotionPuzzle, state: readonly number[]): MotionPuzzle {
  return {
    ...puzzle,
    pieces: puzzle.pieces.map((piece, index) => ({
      ...piece,
      row: Math.floor(state[index] / puzzle.size),
      col: state[index] % puzzle.size,
    })),
  };
}

/**
 * The fewest block moves any shortest solution needs, or null when the puzzle
 * is not solvable in `maxDepth` moves inside the state cap.
 *
 * The band promises its block work over every shortest solution, not just
 * the one the generator happened to walk: a twelve move puzzle with one six
 * block-move solution and another with three is a three block-move puzzle
 * to the player who finds the second. Layered breadth first search from the
 * start, carrying for each arrangement the fewest block moves among the
 * shortest paths that reach it; the answer is the minimum over the solved
 * arrangements in the first layer that holds one.
 */
export function minBlockMovesToSolve(
  puzzle: MotionPuzzle,
  maxDepth: number,
  maxStates = MAX_SEARCH_STATES,
): number | null {
  if (puzzle.pieces.length === 0) return null;
  const board = boardOf(puzzle);
  const start = puzzle.pieces.map((piece) => piece.row * puzzle.size + piece.col);
  if (start[0] === board.targetIndex) return 0;
  type Entry = { state: number[]; blockMoves: number };
  let layer = new Map<StateKey, Entry>([[stateKey(start), { state: start, blockMoves: 0 }]]);
  const seen = new Set<StateKey>([stateKey(start)]);
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const next = new Map<StateKey, Entry>();
    let solved: number | null = null;
    for (const entry of layer.values()) {
      forEachMove(board, entry.state, (candidate, move) => {
        const key = stateKey(candidate);
        // Anything seen in an earlier layer is off every shortest path.
        if (seen.has(key)) return false;
        const blockMoves = entry.blockMoves + (move.piece === 0 ? 0 : 1);
        if (candidate[0] === board.targetIndex) {
          if (solved === null || blockMoves < solved) solved = blockMoves;
          return false;
        }
        const existing = next.get(key);
        if (!existing) next.set(key, { state: candidate, blockMoves });
        else if (blockMoves < existing.blockMoves) existing.blockMoves = blockMoves;
        return false;
      });
    }
    if (solved !== null) return solved;
    if (next.size === 0) return null;
    for (const key of next.keys()) seen.add(key);
    if (seen.size > maxStates) return null;
    layer = next;
  }
  return null;
}

/** How much of a solution is block work: moves that are not the ball's. */
export function blockMoveStats(moves: readonly MotionMove[]): {
  blockMoves: number;
  distinct: number;
} {
  const blocks = moves.filter((move) => move.piece !== 0);
  return { blockMoves: blocks.length, distinct: new Set(blocks.map((move) => move.piece)).size };
}

/* -------------------------------------------------------------------------
 * Generating.
 * ---------------------------------------------------------------------- */

/**
 * The one difficulty band every puzzle sits in.
 *
 * The real test is not progressive. Candidates who have sat it describe the
 * same kind of board from the first puzzle to the last: a handful of blocks,
 * some walls, and a dozen moves that all have to be right. The first
 * versions of this drill ramped from two move warm-ups to ten block boards,
 * and the people who had sat the real thing said the warm-ups were nothing
 * like it and the deep tiers were the wrong kind of hard. So every puzzle
 * now comes from one band: three to six blocks, six to twelve walls, and a
 * shortest solution of ten to fourteen moves centred on twelve.
 *
 * The real controls are the depth of the shortest solution and how much of
 * it is block work, not the piece count: a board with three blocks where the
 * ball can roll to the exit is not a puzzle, and a twelve move solution that
 * is ten ball slides and two nudges is a maze rather than a plan. The block
 * move minimum is what keeps the band about ordering the moves, which is
 * the thing the test measures. Walls are what make a sparse board deep: a
 * corridor with one block in it has to be cleared in the right order, and
 * a wrong first move costs the bonus with no reset to take it back.
 */
export interface MotionSpec {
  /** How many blocks to lay down, inclusive range. */
  minBlocks: number;
  maxBlocks: number;
  /** How many fixed walls, inclusive range. */
  minWalls: number;
  maxWalls: number;
  /** The shortest solution has to fall inside this range, inclusive. */
  minOptimal: number;
  maxOptimal: number;
  /** Every shortest solution has to move blocks at least this many times. */
  minBlockMoves: number;
  /** And the solution shown has to touch at least this many different blocks. */
  minDistinctBlocks: number;
}

export const MOTION_SPEC: MotionSpec = {
  minBlocks: 3,
  maxBlocks: 6,
  minWalls: 6,
  maxWalls: 12,
  minOptimal: 10,
  maxOptimal: 14,
  minBlockMoves: 4,
  minDistinctBlocks: 2,
};

const BLOCK_SHAPES: ReadonlyArray<{ height: number; width: number }> = [
  { height: 1, width: 2 },
  { height: 2, width: 1 },
  { height: 1, width: 3 },
  { height: 3, width: 1 },
];

const BIG_BLOCK = { height: 2, width: 2 };

/** How often the two by two block is drawn in place of a bar. */
const BIG_BLOCK_CHANCE = 0.15;

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[randInt(rand, items.length)];
}

/** How many times to lay the pieces down before giving up on a draw. */
const MAX_LAYOUT_ATTEMPTS = 400;

/**
 * Whether a solved layout is the kind of puzzle the band promises: the
 * shortest solution inside the range, enough of it block work in every
 * shortest solution, the solution shown touching enough different blocks,
 * and not solvable in the fewest moves by steering the ball round the blocks.
 */
function fitsSpec(
  puzzle: MotionPuzzle,
  moves: readonly MotionMove[],
  spec: MotionSpec,
  maxStates: number,
): boolean {
  if (moves.length < spec.minOptimal || moves.length > spec.maxOptimal) return false;
  const stats = blockMoveStats(moves);
  // The walked solution is one shortest solution, so it bounds the minimum
  // from above: a cheap rejection before the search over all of them.
  if (stats.blockMoves < spec.minBlockMoves || stats.distinct < spec.minDistinctBlocks)
    return false;
  const fewest = minBlockMovesToSolve(puzzle, moves.length, maxStates);
  if (fewest === null || fewest < spec.minBlockMoves) return false;
  // The fewest-moves solution has to move a block, or the blocks are scenery.
  const steering = ballOnlyOptimal(puzzle);
  return steering === null || steering > moves.length;
}

/**
 * Arrangements a search may visit before the layout is given up on. Sparse
 * boards with few walls have the biggest clusters; the cap is what keeps a
 * hopeless open board from costing seconds.
 */
export const DEEP_SEARCH_STATES = 60_000;

/** Candidate arrangements checked against the band before a layout is given up on. */
const DEEP_CANDIDATES = 40;

/**
 * Which depth in the band to ask for: weighted toward the middle, so the
 * bank centres on twelve moves rather than piling up at ten, which is where
 * most arrangements of a solvable board sit.
 */
function weightedDepth(rand: () => number, depths: readonly number[], spec: MotionSpec): number {
  const mid = (spec.minOptimal + spec.maxOptimal) / 2;
  const half = (spec.maxOptimal - spec.minOptimal) / 2;
  const weights = depths.map((depth) => 1 + half - Math.abs(depth - mid));
  let roll = rand() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let index = 0; index < depths.length; index += 1) {
    roll -= weights[index];
    if (roll < 0) return depths[index];
  }
  return depths[depths.length - 1];
}

/**
 * One puzzle in the band: a dense layout whose pieces are then rearranged to
 * an exact depth.
 *
 * Random starts do not produce twelve move puzzles; they are unsolvable or
 * shallow almost every time, and a random walk away from a solved layout
 * stays a few moves from it. So the layout is drawn solved, with the ball on
 * the exit and the blocks and walls scattered round it, the whole cluster of
 * arrangements reachable from it is explored, and an arrangement whose exact
 * distance from solved sits in the band is picked as the start. The walls
 * and exit stay where they were laid; only the movable pieces move.
 *
 * A usable puzzle costs a good fraction of a second of search, which is too
 * slow for a session start, so scripts/generate-motion-bank.ts runs this
 * offline and commits the results to motion-bank.ts.
 */
export function generateDeepMotionPuzzle(
  rand: () => number,
  maxStates = DEEP_SEARCH_STATES,
  spec: MotionSpec = MOTION_SPEC,
): MotionPuzzle | null {
  const blocks = spec.minBlocks + randInt(rand, spec.maxBlocks - spec.minBlocks + 1);
  const walls = spec.minWalls + randInt(rand, spec.maxWalls - spec.minWalls + 1);
  const solvedLayout = layoutSolved(blocks, walls, rand);
  if (!solvedLayout) return null;
  const cluster = exploreMotionCluster(solvedLayout, maxStates);
  if (!cluster || cluster.deepest < spec.minOptimal) return null;
  const byDepth = new Map<number, number[][]>();
  for (const [key, state] of cluster.states) {
    const distance = cluster.distance.get(key) ?? 0;
    if (distance < spec.minOptimal || distance > spec.maxOptimal) continue;
    const bucket = byDepth.get(distance);
    if (bucket) bucket.push(state);
    else byDepth.set(distance, [state]);
  }
  const depths = [...byDepth.keys()].sort((a, b) => a - b);
  if (depths.length === 0) return null;
  const candidates = byDepth.get(weightedDepth(rand, depths, spec)) ?? [];
  // A partial shuffle, so a seed picks a different arrangement each time
  // without paying to shuffle thousands of candidates.
  const limit = Math.min(DEEP_CANDIDATES, candidates.length);
  for (let index = 0; index < limit; index += 1) {
    const swap = index + randInt(rand, candidates.length - index);
    [candidates[index], candidates[swap]] = [candidates[swap], candidates[index]];
    const puzzle = puzzleAt(solvedLayout, candidates[index]);
    // Nothing starts on the exit: a block parked there would hide it.
    if (coversExit(puzzle)) continue;
    const moves = clusterSolution(cluster, candidates[index]);
    if (!fitsSpec(puzzle, moves, spec, maxStates)) continue;
    puzzle.optimal = moves.length;
    puzzle.solution = moves.map(moveToken);
    return puzzle;
  }
  return null;
}

/**
 * A layout with the ball already on the exit and the blocks and walls
 * scattered round it. The exit is kept on the edge of the grid, which is
 * where the real test's exit sits and what makes "exit" the right word.
 */
function layoutSolved(blocks: number, walls: number, rand: () => number): MotionPuzzle | null {
  for (let attempt = 0; attempt < MAX_LAYOUT_ATTEMPTS; attempt += 1) {
    const taken = new Set<number>();
    const claim = (cells: Cell[]): boolean => {
      if (!cells.every((cell) => inBounds(MOTION_SIZE, cell) && !taken.has(key(cell)))) {
        return false;
      }
      for (const cell of cells) taken.add(key(cell));
      return true;
    };
    const target = edgeCell(rand);
    const ball: MotionPiece = {
      kind: "ball",
      row: target.row,
      col: target.col,
      height: 1,
      width: 1,
    };
    claim([target]);
    const pieces: MotionPiece[] = [ball];
    let placed = true;
    for (let n = 0; n < blocks && placed; n += 1) {
      placed = false;
      for (let tries = 0; tries < 40 && !placed; tries += 1) {
        const shape = rand() < BIG_BLOCK_CHANCE ? BIG_BLOCK : pick(BLOCK_SHAPES, rand);
        const block: MotionPiece = {
          kind: "block",
          row: randInt(rand, MOTION_SIZE - shape.height + 1),
          col: randInt(rand, MOTION_SIZE - shape.width + 1),
          height: shape.height,
          width: shape.width,
        };
        if (claim(cellsOf(block, block))) {
          pieces.push(block);
          placed = true;
        }
      }
    }
    if (!placed) continue;
    const wallList: Cell[] = [];
    for (let n = 0; n < walls && placed; n += 1) {
      placed = false;
      for (let tries = 0; tries < 40 && !placed; tries += 1) {
        const wall = { row: randInt(rand, MOTION_SIZE), col: randInt(rand, MOTION_SIZE) };
        if (claim([wall])) {
          wallList.push(wall);
          placed = true;
        }
      }
    }
    if (!placed) continue;
    return { size: MOTION_SIZE, walls: wallList, target, pieces, optimal: 0, solution: [] };
  }
  return null;
}

/** Whether any block sits on the exit cell in the puzzle's starting layout. */
function coversExit(puzzle: MotionPuzzle): boolean {
  const exit = key(puzzle.target);
  return puzzle.pieces
    .slice(1)
    .some((piece) => cellsOf(piece, piece).some((cell) => key(cell) === exit));
}

/** A random cell on the edge of the grid, where the exit sits. */
function edgeCell(rand: () => number): Cell {
  const edge = randInt(rand, 4);
  const along = randInt(rand, MOTION_SIZE);
  if (edge === 0) return { row: 0, col: along };
  if (edge === 1) return { row: MOTION_SIZE - 1, col: along };
  if (edge === 2) return { row: along, col: 0 };
  return { row: along, col: MOTION_SIZE - 1 };
}

/**
 * The fewest moves the ball alone needs to reach the exit with every block
 * frozen in place, or null when it cannot get there without one moving.
 *
 * Used to throw away layouts where the ball can simply roll round the blocks:
 * a solved-by-steering puzzle is legal in the real test, but it trains none
 * of the planning the test is for, and it left early players unsure whether
 * they were meant to move the blocks at all. Every served puzzle needs at
 * least one block moved to be solved in the fewest moves; a longer route that
 * dodges them can still score, it just forfeits the bonus.
 */
export function ballOnlyOptimal(puzzle: MotionPuzzle): number | null {
  const frozen: MotionPuzzle = {
    ...puzzle,
    walls: [...puzzle.walls, ...puzzle.pieces.slice(1).flatMap((piece) => cellsOf(piece, piece))],
    pieces: [puzzle.pieces[0]],
  };
  return solveMotion(frozen)?.optimal ?? null;
}

/* -------------------------------------------------------------------------
 * The committed bank.
 * ---------------------------------------------------------------------- */

/**
 * A puzzle as one short string, for the committed bank: exit, walls, pieces,
 * optimum, solution. Every coordinate is a single digit because the grid is
 * six by six, so a six block puzzle is about ninety characters.
 */
export function encodeMotionPuzzle(puzzle: MotionPuzzle): string {
  const walls = puzzle.walls.map((wall) => `${wall.row}${wall.col}`).join("");
  const pieces = puzzle.pieces
    .map((piece) => `${piece.row}${piece.col}${piece.height}${piece.width}`)
    .join("");
  return [
    `${puzzle.target.row}${puzzle.target.col}`,
    walls,
    pieces,
    String(puzzle.optimal),
    puzzle.solution.join(TOKEN_SEPARATOR),
  ].join("|");
}

/** The puzzle an encoded bank entry describes, or null for a string that is not one. */
export function decodeMotionPuzzle(code: string): MotionPuzzle | null {
  const parts = code.split("|");
  if (parts.length !== 5) return null;
  const [targetPart, wallPart, piecePart, optimalPart, solutionPart] = parts;
  if (!/^\d{2}$/.test(targetPart) || wallPart.length % 2 !== 0 || piecePart.length % 4 !== 0) {
    return null;
  }
  if (!/^\d*$/.test(wallPart) || !/^\d+$/.test(piecePart) || !/^\d+$/.test(optimalPart))
    return null;
  const digit = (text: string, at: number) => Number(text[at]);
  const walls: Cell[] = [];
  for (let at = 0; at < wallPart.length; at += 2) {
    walls.push({ row: digit(wallPart, at), col: digit(wallPart, at + 1) });
  }
  const pieces: MotionPiece[] = [];
  for (let at = 0; at < piecePart.length; at += 4) {
    pieces.push({
      kind: pieces.length === 0 ? "ball" : "block",
      row: digit(piecePart, at),
      col: digit(piecePart, at + 1),
      height: digit(piecePart, at + 2),
      width: digit(piecePart, at + 3),
    });
  }
  const puzzle: MotionPuzzle = {
    size: MOTION_SIZE,
    walls,
    target: { row: digit(targetPart, 0), col: digit(targetPart, 1) },
    pieces,
    optimal: Number(optimalPart),
    solution: solutionPart === "" ? [] : solutionPart.split(TOKEN_SEPARATOR),
  };
  return isMotionPuzzle(puzzle) ? puzzle : null;
}

let decodedBank: MotionPuzzle[] | null = null;

/** Every bank puzzle, decoded once. */
export function motionBank(): readonly MotionPuzzle[] {
  if (decodedBank) return decodedBank;
  decodedBank = MOTION_BANK.map(decodeMotionPuzzle).filter(
    (puzzle): puzzle is MotionPuzzle => puzzle !== null,
  );
  return decodedBank;
}

/**
 * One bank puzzle that is not in `used`, marking it used, or null when the
 * bank is exhausted. Pieces are copied so a caller can never edit the cached
 * bank.
 */
function drawFromBank(rand: () => number, used: Set<number>): MotionPuzzle | null {
  const bank = motionBank();
  const free = bank.length - used.size;
  if (free <= 0) return null;
  let pickAt = randInt(rand, free);
  for (let index = 0; index < bank.length; index += 1) {
    if (used.has(index)) continue;
    if (pickAt === 0) {
      used.add(index);
      const puzzle = bank[index];
      return {
        ...puzzle,
        walls: puzzle.walls.map((wall) => ({ ...wall })),
        target: { ...puzzle.target },
        pieces: puzzle.pieces.map((piece) => ({ ...piece })),
        solution: [...puzzle.solution],
      };
    }
    pickAt -= 1;
  }
  return null;
}

/**
 * A whole run's worth of puzzles, drawn from the bank without repeats in a
 * random order. Every puzzle is in the same band, so there is no order to
 * impose; a player sees a different set each run for several runs.
 */
export function generateMotionSession(rand: () => number = Math.random): MotionPuzzle[] {
  const out: MotionPuzzle[] = [];
  const used = new Set<number>();
  for (let n = 0; n < MOTION_PUZZLE_COUNT; n += 1) {
    const puzzle = drawFromBank(rand, used);
    if (!puzzle) break;
    out.push(puzzle);
  }
  return out;
}

/**
 * Whether a stored problem is a puzzle this module can replay. Sessions are
 * written by the server, so this is a shape check rather than a proof, but a
 * verifier that indexed into a malformed row would score garbage rather than
 * zero.
 */
export function isMotionPuzzle(value: unknown): value is MotionPuzzle {
  const puzzle = value as MotionPuzzle | null;
  if (!puzzle || typeof puzzle !== "object") return false;
  if (!Number.isInteger(puzzle.size) || puzzle.size < 2 || puzzle.size > MOTION_SIZE) return false;
  const isCell = (cell: unknown) =>
    !!cell &&
    Number.isInteger((cell as Cell).row) &&
    Number.isInteger((cell as Cell).col) &&
    inBounds(puzzle.size, cell as Cell);
  if (!isCell(puzzle.target)) return false;
  if (!Array.isArray(puzzle.walls) || !puzzle.walls.every(isCell)) return false;
  if (!Array.isArray(puzzle.pieces) || puzzle.pieces.length === 0) return false;
  if (
    !puzzle.pieces.every(
      (piece) =>
        !!piece &&
        typeof piece === "object" &&
        isCell(piece) &&
        Number.isInteger(piece.height) &&
        Number.isInteger(piece.width) &&
        piece.height >= 1 &&
        piece.width >= 1 &&
        cellsOf(piece, piece).every((cell) => inBounds(puzzle.size, cell)),
    )
  ) {
    return false;
  }
  if (puzzle.pieces[0].kind !== "ball") return false;
  return Number.isInteger(puzzle.optimal) && puzzle.optimal >= 0;
}

/* -------------------------------------------------------------------------
 * Words, for screen readers and the review.
 * ---------------------------------------------------------------------- */

const DIRECTION_WORDS: Record<Direction, string> = {
  U: "up",
  D: "down",
  L: "left",
  R: "right",
};

/** "the 1 by 3 block" or "the ball". */
export function describePiece(piece: MotionPiece): string {
  if (piece.kind === "ball") return "the ball";
  return `the ${piece.height} by ${piece.width} block`;
}

/** "Slide the 1 by 3 block right 2." */
export function describeMove(puzzle: MotionPuzzle, move: MotionMove): string {
  const piece = puzzle.pieces[move.piece];
  if (!piece) return "";
  const cells = move.steps === 1 ? "1 cell" : `${move.steps} cells`;
  return `Slide ${describePiece(piece)} ${DIRECTION_WORDS[move.dir]} ${cells}.`;
}
