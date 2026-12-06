/**
 * Motion's board, the parts the site keeps in its component: where a selected piece can be
 * sent, the pieces' colours, and stepping through a stored solution for the review.
 */
import {
  applyMove,
  DIRECTIONS,
  maxSteps,
  parseMoveToken,
  startPositions,
  type MotionMove,
  type MotionPiece,
  type MotionPuzzle,
  type Positions,
} from './motion-puzzle';

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

/**
 * Where a selected piece can be sent, keyed by the cell you would tap to send it there. A tap
 * means "slide until your front edge reaches this cell": for the ball the destination, for a
 * longer block the cell its leading edge lands on.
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

/** The site's colours: the ball rose, blocks by size, so a shape reads the same everywhere. */
export function pieceColour(piece: MotionPiece): string {
  if (piece.kind === 'ball') return '#f43f5e';
  const cells = piece.height * piece.width;
  if (cells >= 4) return '#8b5cf6';
  if (cells === 3) return '#0ea5e9';
  return '#fbbf24';
}

/** The puzzle's stored shortest solution as moves. */
export function solutionMoves(puzzle: MotionPuzzle): MotionMove[] {
  return puzzle.solution.map(parseMoveToken).filter((move): move is MotionMove => move !== null);
}

/** The board after the first `count` moves of the solution, and how many applied. */
export function solutionStep(puzzle: MotionPuzzle, count: number): { positions: Positions; step: number } {
  const moves = solutionMoves(puzzle);
  const wanted = Math.min(Math.max(count, 0), moves.length);
  let positions = startPositions(puzzle);
  let step = 0;
  for (; step < wanted; step += 1) {
    const next = applyMove(puzzle, positions, moves[step]);
    if (!next) break;
    positions = next;
  }
  return { positions, step };
}
