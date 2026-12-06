import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { getSession } from '@/lib/session';

import { EMPTY_LIBRARY, parseLibrary, type Library } from './library';

/**
 * The phone's flashcard library, one per signed-in account, shared by every screen that
 * shows a deck. `update` runs one of library.ts's pure changes, saves the result and tells
 * the screens; it throws the change's own message when it is refused.
 */

const key = () => `flashcards:v1:${getSession()?.user.id ?? 'guest'}`;

let cache: { key: string; library: Library } | null = null;
const listeners = new Set<() => void>();

export function getLibrary(): Library {
  const current = key();
  if (cache?.key === current) return cache.library;
  let library = EMPTY_LIBRARY;
  try {
    library = parseLibrary(Storage.getItemSync(current));
  } catch {
    // Unreadable: start empty rather than fail the screen.
  }
  cache = { key: current, library };
  return library;
}

export function updateLibrary<T extends Library | { library: Library }>(change: (library: Library) => T): T {
  const result = change(getLibrary());
  const next = 'library' in result ? result.library : (result as Library);
  const current = key();
  cache = { key: current, library: next };
  try {
    Storage.setItemSync(current, JSON.stringify(next));
  } catch {
    // Kept for this session even if the phone could not save it.
  }
  listeners.forEach((listener) => listener());
  return result;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLibrary(): Library {
  return useSyncExternalStore(subscribe, getLibrary, getLibrary);
}

/** For tests: forget the cached library so the next read comes from storage. */
export function resetLibraryCache() {
  cache = null;
}
