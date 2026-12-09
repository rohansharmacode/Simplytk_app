import Storage from 'expo-sqlite/kv-store';

import { parseRecentRuns, withRecentRun } from './capp-style-assessment';

/**
 * The item ids of the last few Capp-Style runs on this phone, most recent first, so the next
 * run draws the scenarios met longest ago (the site keeps a signed-out player's runs in the
 * browser the same way; see site/bank-rotation.ts).
 */
const KEY = 'recent-items:capp_style';

export function readRecentCappRuns(): string[][] {
  try {
    return parseRecentRuns(Storage.getItemSync(KEY));
  } catch {
    return [];
  }
}

export function rememberCappRun(items: unknown): void {
  try {
    Storage.setItemSync(KEY, JSON.stringify(withRecentRun(items, readRecentCappRuns())));
  } catch {
    // Storage that can't be written: the next run is a fresh draw.
  }
}
