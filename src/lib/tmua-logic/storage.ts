import Storage from 'expo-sqlite/kv-store';

import { normaliseExtraTime, type ExtraTimePercent } from './run';

/**
 * The extra-time choice, kept on this phone like the website keeps it in the browser: set
 * once, and every later run uses the same clock.
 */
const EXTRA_TIME_KEY = 'settings:extra-time';

export function getExtraTime(): ExtraTimePercent {
  try {
    return normaliseExtraTime(Storage.getItemSync(EXTRA_TIME_KEY));
  } catch {
    return 0;
  }
}

export function setExtraTime(percent: ExtraTimePercent): void {
  try {
    Storage.setItemSync(EXTRA_TIME_KEY, String(percent));
  } catch {
    // The choice still holds for this visit.
  }
}
