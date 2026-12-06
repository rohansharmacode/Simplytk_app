/**
 * Motion, as on simplytk.com/motion: slide the blocks and bring the ball to the exit in the
 * fewest moves. Six minutes, 2 points a solve and 1 more in the fewest moves, no reset, and
 * a skip is final. The rules, the bank and the scoring are the site's own
 * (src/lib/drills/site/motion-puzzle.ts); this file holds what the phone needs on top: where
 * a selected piece can be sent, how a drag snaps to whole cells, and the words on screen.
 */
import {
  applyMove,
  DIRECTIONS,
  maxSteps,
  MOTION_OPTIMAL_BONUS,
  MOTION_SOLVE_POINTS,
  parseMoveToken,
  startPositions,
  type Direction,
  type MotionMove,
  type MotionPiece,
  type MotionPuzzle,
  type Positions,
} from './site/motion-puzzle';

/**
 * The example on the ready screen, the site's own: the ball in the top left, one block
 * between it and the exit, one wall. Block down, then ball right.
 */
export const MOTION_EXAMPLE: MotionPuzzle = {
  size: 6,
  walls: [{ row: 2, col: 0 }],
  target: { row: 0, col: 5 },
  pieces: [
    { kind: 'ball', row: 0, col: 0, height: 1, width: 1 },
    { kind: 'block', row: 0, col: 2, height: 2, width: 1 },
  ],
  optimal: 2,
  solution: ['1D1', '0R5'],
};

/** How long a solved board stays on screen before the next puzzle, as on the site. */
export const MOTION_REVEAL_MS = 700;

/**
 * Pieces are game content, coloured as on the site (Tailwind rose, amber, sky and violet),
 * so a shape reads the same on the phone and on the web: the ball, then blocks by size.
 */
export const MOTION_PIECE_COLOURS = {
  ball: '#F43F5E',
  small: '#FBBF24',
  medium: '#0EA5E9',
  large: '#8B5CF6',
} as const;

export function pieceColour(piece: MotionPiece): string {
  if (piece.kind === 'ball') return MOTION_PIECE_COLOURS.ball;
  const cells = piece.height * piece.width;
  if (cells >= 4) return MOTION_PIECE_COLOURS.large;
  if (cells === 3) return MOTION_PIECE_COLOURS.medium;
  return MOTION_PIECE_COLOURS.small;
}

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

/**
 * Where a selected piece can be sent, keyed by the cell you tap to send it there: the cell
 * its leading edge lands on, as on the site. A tap and a drag make exactly the same move.
 */
export function corridorsFor(puzzle: MotionPuzzle, positions: Positions, piece: number): Map<string, MotionMove> {
  const out = new Map<string, MotionMove>();
  const shape = puzzle.pieces[piece];
  const at = positions[piece];
  if (!shape || !at) return out;
  for (const dir of DIRECTIONS) {
    const reach = maxSteps(puzzle, positions, piece, dir);
    for (let steps = 1; steps <= reach; steps += 1) {
      const move: MotionMove = { piece, dir, steps };
      if (dir === 'U' || dir === 'D') {
        const row = dir === 'U' ? at.row - steps : at.row + shape.height - 1 + steps;
        for (let c = 0; c < shape.width; c += 1) out.set(cellKey(row, at.col + c), move);
      } else {
        const col = dir === 'L' ? at.col - steps : at.col + shape.width - 1 + steps;
        for (let r = 0; r < shape.height; r += 1) out.set(cellKey(at.row + r, col), move);
      }
    }
  }
  return out;
}

/** How far a piece can slide each way from where it is now. */
export type Reach = Record<Direction, number>;

export function reachOf(puzzle: MotionPuzzle, positions: Positions, piece: number): Reach {
  return {
    U: maxSteps(puzzle, positions, piece, 'U'),
    D: maxSteps(puzzle, positions, piece, 'D'),
    L: maxSteps(puzzle, positions, piece, 'L'),
    R: maxSteps(puzzle, positions, piece, 'R'),
  };
}

/** Past the last free cell a dragged piece moves this fraction of the finger, then stops. */
export const MOTION_RUBBER_BAND = 0.2;

/**
 * Where a dragged piece is drawn along its axis, in points from where it started: with the
 * finger inside its free run, then with resistance past either end. `back` and `forward` are
 * the free cells behind (up or left) and ahead (down or right).
 */
export function dragOffset(offset: number, cell: number, back: number, forward: number): number {
  'worklet';
  const min = -back * cell;
  const max = forward * cell;
  if (offset > max) return max + Math.min(cell / 2, (offset - max) * MOTION_RUBBER_BAND);
  if (offset < min) return min - Math.min(cell / 2, (min - offset) * MOTION_RUBBER_BAND);
  return offset;
}

/**
 * Whole cells a drag lands on: the nearest cell to where the piece is drawn, kept inside its
 * free run. Negative is up or left.
 */
export function dragSteps(offset: number, cell: number, back: number, forward: number): number {
  'worklet';
  if (cell <= 0) return 0;
  const steps = Math.round(offset / cell);
  return Math.max(-back, Math.min(forward, steps)) || 0;
}

/** The move a finished drag makes, or null when it lands where it started. */
export function dragMove(piece: number, axis: 'x' | 'y', steps: number): MotionMove | null {
  'worklet';
  if (steps === 0) return null;
  const dir: Direction = axis === 'x' ? (steps > 0 ? 'R' : 'L') : steps > 0 ? 'D' : 'U';
  return { piece, dir, steps: Math.abs(steps) };
}

/** Whether a solve's points include the fewest-moves bonus. */
export function isOptimalSolve(earned: number): boolean {
  return earned > MOTION_SOLVE_POINTS;
}

export function movesLabel(moves: number): string {
  return `${moves} ${moves === 1 ? 'move' : 'moves'}`;
}

/** The line under the final score, as on the site. */
export function motionSummary(solved: number, optimal: number, skipped: number): string {
  return `${solved} solved, ${optimal} in the fewest moves, ${skipped} skipped`;
}

/** The setup card's line on the example. */
export const MOTION_EXAMPLE_NOTE = `Block down, then ball right: two moves, the fewest, for ${
  MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS
} points.`;

/** A puzzle's stored shortest solution as moves, dropping anything unreadable. */
export function solutionMoves(puzzle: MotionPuzzle): MotionMove[] {
  return puzzle.solution.map(parseMoveToken).filter((move): move is MotionMove => move !== null);
}

/**
 * The board after the first `count` moves of a solution, and how many of them applied (a
 * move that is not legal stops the replay rather than skipping ahead).
 */
export function replaySolution(
  puzzle: MotionPuzzle,
  solution: readonly MotionMove[],
  count: number,
): { positions: Positions; applied: number } {
  const wanted = Math.min(Math.max(count, 0), solution.length);
  let positions = startPositions(puzzle);
  let applied = 0;
  for (; applied < wanted; applied += 1) {
    const next = applyMove(puzzle, positions, solution[applied]);
    if (!next) break;
    positions = next;
  }
  return { positions, applied };
}

/** The review's first line on a skipped or long-way puzzle. */
export function reviewSummary(puzzle: MotionPuzzle, usedMoves: number | null): string {
  return usedMoves === null
    ? `You skipped this one. It can be done in ${puzzle.optimal}.`
    : `You used ${usedMoves}. It can be done in ${puzzle.optimal}.`;
}

/** The review's status line while replaying a puzzle by hand. */
export function replayStatus(puzzle: MotionPuzzle, moves: number, solved: boolean): string {
  if (!solved) return `${movesLabel(moves)} so far.`;
  return moves <= puzzle.optimal
    ? `Solved in ${moves}, the fewest there is.`
    : `Solved in ${moves}. The fewest is ${puzzle.optimal}.`;
}

/** A countdown as "5:59", rounded up so it reads 0:00 only when time is out. */
export function countdownClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
