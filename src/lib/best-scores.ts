import Storage from 'expo-sqlite/kv-store';

/**
 * Personal bests for the native drills, kept on the device. A signed-in run of a drill that
 * saves on simplytk.com also goes there (src/lib/drills/ranked.ts); this copy is what shows
 * signed out or offline, and for the drills whose runs stay on the phone.
 */
const key = (drill: string, variant: string) => `best:${drill}:${variant}`;

export function getBestScore(drill: string, variant: string): number | null {
  try {
    const stored = Storage.getItemSync(key(drill, variant));
    const value = stored === null ? NaN : Number(stored);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * Saves `score` if it beats the stored best (a lower one when `lowerIsBetter`, as for a
 * reaction time). Returns whether it did.
 */
export function recordScore(drill: string, variant: string, score: number, lowerIsBetter = false): boolean {
  const best = getBestScore(drill, variant);
  if (score <= 0 || (best !== null && (lowerIsBetter ? score >= best : score <= best))) return false;
  try {
    Storage.setItemSync(key(drill, variant), String(score));
  } catch {
    // A best that can't be saved still counts for this run.
  }
  return true;
}
