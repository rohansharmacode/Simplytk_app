import Storage from 'expo-sqlite/kv-store';

import { getSession } from '@/lib/session';

import type { LearnTrackId } from './engine';
import { EMPTY_LEARN, parseLearnData, type LearnData } from './record';

/**
 * Learn progress on this phone, one record per signed-in account so a second student on the
 * same phone starts fresh. See record.ts for why it is not on the account yet.
 */

const key = () => `learn:v1:${getSession()?.user.id ?? 'guest'}`;

export function readLearn(): LearnData {
  try {
    return parseLearnData(Storage.getItemSync(key()));
  } catch {
    return EMPTY_LEARN;
  }
}

export function writeLearn(data: LearnData) {
  try {
    Storage.setItemSync(key(), JSON.stringify(data));
  } catch {
    // Storage full or unavailable: this run still shows its result.
  }
}

const TRACK_KEY = 'learn:track';

/** The track the student last looked at, as the site remembers it. */
export function rememberedTrack(): LearnTrackId | null {
  try {
    const value = Storage.getItemSync(TRACK_KEY);
    return value === 'ib' || value === 'am' || value === 'ficc' || value === 'quant' ? value : null;
  } catch {
    return null;
  }
}

export function rememberTrack(id: LearnTrackId) {
  try {
    Storage.setItemSync(TRACK_KEY, id);
  } catch {
    // Not remembered; nothing else depends on it.
  }
}
