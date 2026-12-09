/**
 * The Chimp Test, as on simplytk.com/chimp-test: numbers from 1 appear on a 40 square
 * board. Tapping 1 hides the rest, which you tap in order from memory. It starts at four
 * numbers and adds one a round; a mistake replays the round, and three end the game.
 * The score is the most numbers cleared in a round, saved from four up.
 */
export const CHIMP_TEST = {
  startCount: 4,
  strikes: 3,
  /** The site's board is 8 wide by 5 high; a phone shows it 5 wide by 8 high. */
  columns: 5,
  rows: 8,
} as const;

export type ChimpCell = { number: number; position: number };

type Random = () => number;

/** Numbers 1 to `count` on random squares of the board. */
export function placeNumbers(count: number, random: Random = Math.random): ChimpCell[] {
  const positions = Array.from({ length: CHIMP_TEST.columns * CHIMP_TEST.rows }, (_, i) => i);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return Array.from({ length: count }, (_, i) => ({ number: i + 1, position: positions[i] }));
}

export type ChimpTap =
  | { kind: 'next'; nextNumber: number }
  | { kind: 'round' }
  | { kind: 'strike'; out: boolean };

/** Marks a tap on `number` when `nextNumber` is due, with `strikes` mistakes so far. */
export function tapChimp(number: number, nextNumber: number, count: number, strikes: number): ChimpTap {
  if (number !== nextNumber) return { kind: 'strike', out: strikes + 1 >= CHIMP_TEST.strikes };
  return number === count ? { kind: 'round' } : { kind: 'next', nextNumber: number + 1 };
}

/** The score when the game ends on a round of `count`, or null below the saved minimum. */
export function chimpScore(count: number) {
  const cleared = Math.max(0, count - 1);
  return { cleared, saved: cleared >= CHIMP_TEST.startCount ? cleared : null };
}
