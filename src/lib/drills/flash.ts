/**
 * The flash timing shared by Sequence Memory and Memory Digits, as on simplytk.com: a gap,
 * then each item shows for `onMs` with a blank `gapMs` after it, so a repeated item (3 3 3,
 * or the same square twice) visibly flashes again.
 */
export type FlashStep = {
  /** Milliseconds from the start of the run. */
  at: number;
  /** The item to show from then on, or null for a blank. */
  index: number | null;
};

/** Every change of what's shown, then `done` when recall starts. */
export function flashTimeline(count: number, onMs: number, gapMs: number) {
  const steps: FlashStep[] = [];
  let at = gapMs;
  for (let index = 0; index < count; index++) {
    steps.push({ at, index });
    at += onMs;
    steps.push({ at, index: null });
    at += gapMs;
  }
  return { steps, done: at };
}
