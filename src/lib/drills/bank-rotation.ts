/**
 * Freshest first: how a drill with a hand-written bank picks its items. Copied from the
 * site's src/lib/bank-rotation.ts (the pure part), so the app draws the same way. The
 * recent runs it reads are kept on the phone (see recent-runs.ts).
 */

/** Past sessions read per draw: enough to cover the largest bank twice over. */
export const RECENT_SESSIONS_READ = 8;

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * How far, in runs, an item met before may jump ahead of one met longer ago.
 * Strict least-recently-met order locks a bank of twice the run length into
 * two fixed halves that alternate for ever (the same fifteen scenarios
 * always together); a little noise lets the groups mix while still keeping
 * the run just played mostly out of the next.
 */
const SEEN_JITTER_RUNS = 1.5;

/**
 * The bank reordered so the items met longest ago come first: never met,
 * then met only in the oldest of the recent runs, and so on, with the most
 * recent run's items last. Items never met in the window always come before
 * any met in it; among the met ones the order is loosened by up to
 * SEEN_JITTER_RUNS so the same items do not keep arriving together.
 *
 * `recent` is the item ids of each recent run, most recent run first.
 */
export function freshestFirst<T extends { id: string }>(
  bank: readonly T[],
  recent: readonly (readonly string[])[],
  rand: () => number,
): T[] {
  // How many runs ago each item was last met; absent means not in the window.
  const age = new Map<string, number>();
  recent.forEach((ids, runsAgo) => {
    for (const id of ids) if (!age.has(id)) age.set(id, runsAgo);
  });
  const staleness = (item: T) => {
    const runsAgo = age.get(item.id);
    if (runsAgo === undefined) return Number.POSITIVE_INFINITY;
    return runsAgo + rand() * SEEN_JITTER_RUNS;
  };
  return shuffled(bank, rand)
    .map((item, order) => ({ item, order, stale: staleness(item) }))
    .sort((a, b) => (b.stale === a.stale ? a.order - b.order : b.stale > a.stale ? 1 : -1))
    .map(({ item }) => item);
}
