import Storage from 'expo-sqlite/kv-store';

import { parseRecentRuns, withRecentRun } from './situational-strengths';

/**
 * The scenario ids of the last few Situational Strengths runs on this phone, most recent
 * first, so the next run draws the scenarios met longest ago (the site keeps a signed-out
 * player's runs in the browser the same way; see site/bank-rotation.ts).
 */
const KEY = 'recent-items:situational_strengths';

export function readRecentSituationalRuns(): string[][] {
  try {
    return parseRecentRuns(Storage.getItemSync(KEY));
  } catch {
    return [];
  }
}

export function rememberSituationalRun(items: unknown): void {
  try {
    Storage.setItemSync(KEY, JSON.stringify(withRecentRun(items, readRecentSituationalRuns())));
  } catch {
    // Storage that can't be written: the next run is a fresh draw.
  }
}
