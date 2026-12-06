/**
 * Memory Digits, as on simplytk.com/memory-digits: digits flash one at a time, then you
 * type them back. It starts at three and adds one a round; one mistake ends it. The score
 * is the longest span typed back right.
 */
export const MEMORY_DIGITS = {
  startSpan: 3,
  digitOnMs: 550,
  // A blank between digits, so a repeated digit (3 3 3) visibly flashes.
  gapMs: 200,
} as const;

type Random = () => number;

export function generateDigits(length: number, random: Random = Math.random) {
  let out = '';
  for (let i = 0; i < length; i++) out += String(Math.floor(random() * 10));
  return out;
}

/** What's typed, kept to digits and no longer than the sequence. */
export function cleanDigits(value: string, length: number) {
  return value.replace(/[^0-9]/g, '').slice(0, length);
}

/** Null while there's more to type, else whether it matches. Submits when complete. */
export function markDigits(input: string, digits: string): boolean | null {
  if (input.length !== digits.length) return null;
  return input === digits;
}

/** The score when a sequence of `length` is typed wrong: the span before it, if any. */
export function digitSpanReached(length: number) {
  return length - 1 >= MEMORY_DIGITS.startSpan ? length - 1 : 0;
}
