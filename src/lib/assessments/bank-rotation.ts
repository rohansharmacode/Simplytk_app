// From the website (simplytk-mentor-hub src/lib/bank-rotation.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * Freshest first: how a drill with a hand-written bank picks its items.
 *
 * The question drills that generate their items (numerical, data, verbal,
 * logical) never run out. The judgement drills cannot: their scenarios are
 * written and keyed by hand, and a uniform draw of fifteen from what was a
 * bank of thirty showed half of it again on the second run. Students noticed
 * ("a lot of the OA prep is very repetitive"); the banks were also doubled.
 *
 * Every session is stored with the items it issued, so the server reads the
 * player's last few runs of the drill and puts first the items they met
 * longest ago, or never. A signed-out player's last runs are kept in the
 * browser the same way. A player then sees the whole bank before any item
 * comes round again, and when it does, it is the one they have had the
 * longest to forget.
 *
 * Pure, with rand injectable, like the generators that call it. The app keeps
 * the recent runs on the phone with expo-sqlite's key-value store.
 */

import Storage from 'expo-sqlite/kv-store';

/** Past sessions read per draw: enough to cover the largest bank twice over. */
export const RECENT_SESSIONS_READ = 8;

/** The drills whose items come from a hand-written bank and are drawn freshest first. */
export const ROTATED_GAMES: ReadonlySet<string> = new Set([
  "situational_strengths",
  "capp_style",
  "ey_style",
  "sig_equity_research",
]);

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

/**
 * The item ids a stored session issued. Sessions are written by the server,
 * but an old row may have had its payload purged, so anything that is not a
 * list of objects with a string id reads as no ids rather than an error.
 */
export function idsInSession(problems: unknown): string[] {
  if (!Array.isArray(problems)) return [];
  return problems
    .map((item) => (item && typeof item === "object" ? (item as { id?: unknown }).id : undefined))
    .filter((id): id is string => typeof id === "string");
}

/** Where the app keeps a drill's recent runs on the phone (the site keeps them in the browser). */
function storageKey(game: string): string {
  return `simplytk:recent-items:${game}`;
}

/** The recent runs of a drill on this phone, most recent first; empty when storage is unavailable. */
export function readRecentRuns(game: string): string[][] {
  try {
    const raw = Storage.getItemSync(storageKey(game));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((run): run is unknown[] => Array.isArray(run))
      .map((run) => run.filter((id): id is string => typeof id === "string"))
      .slice(0, RECENT_SESSIONS_READ);
  } catch {
    return [];
  }
}

/** Remembers a run's items so the next run draws around them. */
export function rememberRun(game: string, problems: unknown): void {
  const ids = idsInSession(problems);
  if (ids.length === 0) return;
  try {
    const runs = [ids, ...readRecentRuns(game)].slice(0, RECENT_SESSIONS_READ);
    Storage.setItemSync(storageKey(game), JSON.stringify(runs));
  } catch {
    // Storage that can't be written: the next run is a fresh draw.
  }
}
