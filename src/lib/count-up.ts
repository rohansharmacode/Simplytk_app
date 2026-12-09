/**
 * A result's number counting up from 0, as a score lands. Ease-out cubic, so it races
 * through the low numbers and settles on the real one; whole numbers all the way.
 */

/** How long a count takes, in milliseconds: under the 300 ms every transition keeps to. */
export const COUNT_UP_MS = 280;

/** Whether a value counts up: a whole number above 0. A time, a decimal or a word just shows. */
export function canCountUp(value: number | string): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/** The number to show `elapsed` ms into the count. Reaches `target` exactly at `duration`. */
export function countUpAt(target: number, elapsed: number, duration = COUNT_UP_MS): number {
  if (!(duration > 0) || elapsed >= duration) return target;
  const t = Math.max(0, elapsed) / duration;
  const eased = 1 - (1 - t) ** 3;
  return Math.min(target, Math.floor(target * eased));
}
