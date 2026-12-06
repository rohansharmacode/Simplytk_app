import Storage from 'expo-sqlite/kv-store';
import { useCallback, useSyncExternalStore } from 'react';

import { useSession } from '@/lib/session';

/**
 * Logs the app keeps on the device: the training log, habits, the diary, stacks and focus
 * sessions. On simplytk.com these live in tables no client may read (RLS on, every
 * privilege revoked, reached only through the site's server functions), and the site has no
 * /api/app route for them yet, so the app cannot share the website's copy. Each log is kept
 * per account, so a second student signing in on the same phone starts with their own.
 *
 * Every screen reading the same log sees the same value: a diary entry written on the diary
 * screen ticks a linked habit on the habit tracker straight away.
 */

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, unknown>();

function storageKey(name: string, owner: string) {
  return `log:${name}:${owner}`;
}

function read<T>(key: string, parse: (raw: unknown) => T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let raw: unknown = null;
  try {
    const text = Storage.getItemSync(key);
    raw = text ? JSON.parse(text) : null;
  } catch {
    raw = null;
  }
  const value = parse(raw);
  cache.set(key, value);
  return value;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  try {
    Storage.setItemSync(key, JSON.stringify(value));
  } catch {
    // Kept in memory for this run; the screen carries on.
  }
  listeners.get(key)?.forEach((listener) => listener());
}

/** Forget the in-memory copies, for tests. */
export function resetDeviceLogsForTests() {
  cache.clear();
}

/**
 * A log kept on this device for the signed-in student. `parse` turns whatever is stored
 * (or null) into a valid value, so a damaged or old copy never crashes a screen.
 */
export function useDeviceLog<T>(name: string, parse: (raw: unknown) => T): [T, (update: (current: T) => T) => void] {
  const session = useSession();
  const key = storageKey(name, session?.user.id ?? 'signed-out');

  const subscribe = useCallback(
    (listener: Listener) => {
      let set = listeners.get(key);
      if (!set) listeners.set(key, (set = new Set()));
      set.add(listener);
      return () => {
        set.delete(listener);
      };
    },
    [key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, parse),
    () => read(key, parse),
  );
  const update = useCallback((change: (current: T) => T) => write(key, change(read(key, parse))), [key, parse]);
  return [value, update];
}
