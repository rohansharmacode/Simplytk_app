/**
 * Visual Memory, as on simplytk.com/visual-memory: tiles flash for 1.2 seconds, then you
 * tap every one. Three wrong tiles in a level cost one of three lives and replay the level.
 * The grid grows every two levels, up to 8 by 8. The score is the last level completed.
 */
export const VISUAL_MEMORY = {
  startLevel: 1,
  lives: 3,
  mistakesPerLevel: 3,
  showMs: 1200,
  /** The pause after a level is cleared or lost, before the next one flashes. */
  nextLevelMs: 350,
} as const;

type Random = () => number;

/** Grid side and number of target tiles for a level, Human Benchmark style. */
export function visualLevel(level: number) {
  const side = Math.min(3 + Math.floor(level / 2), 8);
  return { side, targets: Math.min(level + 2, side * side - 2) };
}

/** `count` different tiles out of `cells`. */
export function pickTargets(cells: number, count: number, random: Random = Math.random) {
  const all = Array.from({ length: cells }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return new Set(all.slice(0, count));
}

export type VisualTap =
  | { kind: 'ignored' }
  | { kind: 'found'; levelCleared: boolean }
  | { kind: 'wrong'; lifeLost: boolean };

/** Marks a tap. Tiles already found or already wrong are ignored. */
export function tapVisual(
  targets: ReadonlySet<number>,
  found: ReadonlySet<number>,
  wrong: ReadonlySet<number>,
  tile: number,
): VisualTap {
  if (found.has(tile) || wrong.has(tile)) return { kind: 'ignored' };
  if (targets.has(tile)) return { kind: 'found', levelCleared: found.size + 1 >= targets.size };
  return { kind: 'wrong', lifeLost: wrong.size + 1 >= VISUAL_MEMORY.mistakesPerLevel };
}

/** The score when the game ends at `level`. */
export function visualLevelReached(level: number) {
  return Math.max(0, level - 1);
}
