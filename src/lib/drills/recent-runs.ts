import Storage from 'expo-sqlite/kv-store';

import { RECENT_SESSIONS_READ } from './bank-rotation';

/**
 * The item ids of a drill's recent runs on this phone, most recent first, so a drill with a
 * hand-written bank can draw the items met longest ago (see bank-rotation.ts). The site
 * keeps a signed-out player's runs in the browser the same way.
 */
const key = (game: string) => `recent-items:${game}`;

export function readRecentRuns(game: string): string[][] {
  try {
    const raw = Storage.getItemSync(key(game));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((run): run is unknown[] => Array.isArray(run))
      .map((run) => run.filter((id): id is string => typeof id === 'string'))
      .slice(0, RECENT_SESSIONS_READ);
  } catch {
    return [];
  }
}

export function rememberRun(game: string, ids: readonly string[]): void {
  if (ids.length === 0) return;
  try {
    const runs = [[...ids], ...readRecentRuns(game)].slice(0, RECENT_SESSIONS_READ);
    Storage.setItemSync(key(game), JSON.stringify(runs));
  } catch {
    // Storage unavailable: the next run is a fresh draw.
  }
}
