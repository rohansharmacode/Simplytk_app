import { randomUUID } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';

import { FOCUS_ANONYMOUS, focusBucketKey } from '@/lib/focus/focus-timer';

/**
 * Where the focus timer keeps things on the phone, under the website's localStorage keys
 * and in its JSON shapes (src/components/focus-timer/storage.ts), so a later sync can send
 * them to the account as they are.
 *
 * Sessions and the goal go in the website's signed-out bucket: the app cannot reach the
 * account's focus sessions yet, and that bucket is what the website's sync adopts into the
 * first account to sign in (adoptAnonymous). Every read and write is guarded, so the timer
 * carries on in memory when storage fails.
 */
export const FOCUS_KEYS = {
  sessions: focusBucketKey('simplytk:focus:sessions', FOCUS_ANONYMOUS),
  goal: focusBucketKey('simplytk:focus:goal', FOCUS_ANONYMOUS),
  /** The timer in progress, so leaving the screen or closing the app picks it up. */
  running: 'simplytk:focus:running',
  /** The last label and length chosen, offered again next time. */
  setup: 'simplytk:focus:setup',
} as const;

export function readStored(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

/** False when the write did not take, so the caller can keep its own copy. */
export function writeStored(key: string, value: unknown): boolean {
  try {
    Storage.setItemSync(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearStored(key: string): void {
  try {
    Storage.removeItemSync(key);
  } catch {
    // Nothing to clear.
  }
}

/** A uuid for a new session, so the same session is one row on the account later. */
export function newSessionId(): string {
  return randomUUID();
}
