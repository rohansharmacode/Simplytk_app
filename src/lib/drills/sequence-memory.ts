/**
 * Sequence Memory, as on simplytk.com/sequence-memory: squares on a 3 by 3 grid light up
 * in order, then you repeat the order. Each level adds one step, and one wrong square ends
 * the game. The score is the last level completed.
 */
export const SEQUENCE_MEMORY = {
  grid: 9,
  flashMs: 500,
  gapMs: 180,
} as const;

type Random = () => number;

/** The sequence with one more random square on the end. */
export function extendSequence(sequence: readonly number[], random: Random = Math.random) {
  return [...sequence, Math.floor(random() * SEQUENCE_MEMORY.grid)];
}

export type SequenceTap =
  | { kind: 'progress'; progress: number }
  | { kind: 'level' }
  | { kind: 'miss'; expected: number };

/** Marks a tap on `tile` when `progress` squares of `sequence` are already repeated. */
export function tapSequence(sequence: readonly number[], progress: number, tile: number): SequenceTap {
  const expected = sequence[progress];
  if (tile !== expected) return { kind: 'miss', expected };
  return progress + 1 >= sequence.length ? { kind: 'level' } : { kind: 'progress', progress: progress + 1 };
}

/** The score when the game ends at `level`: the level before it was completed. */
export function sequenceLevelReached(level: number) {
  return Math.max(0, level - 1);
}
