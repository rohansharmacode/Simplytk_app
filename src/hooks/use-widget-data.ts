import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

import { loadShared, readCached, resetWidgetCache, subscribeCached, type CacheEntry } from '@/lib/home-widgets/cache';
import { onAccountChange } from '@/lib/session';

// The last student's answers go when they sign out or someone else signs in.
onAccountChange(resetWidgetCache);

/** What a card that needs an account reads while signed out: nothing loaded, nothing to show. */
const SIGNED_OUT: CacheEntry<never> = { value: undefined, at: 0, error: new Error('Signed out'), pending: null };

/**
 * One source for a live Home card, shared with every other card that reads it
 * (src/lib/home-widgets/cache.ts). Loads when the card first shows, again when Home comes
 * back into view with an answer more than a minute old (`focusKey`), and at once on a pull to
 * refresh (`refreshKey`). Keyed by account, so another student on the phone never sees the
 * last one's numbers. A source that reads the student's own data (`needsAccount`, the
 * default) is not asked at all while signed out, and reads as unavailable.
 */
export function useWidgetData<T>(
  name: string,
  load: () => Promise<T>,
  { userId, refreshKey, focusKey }: { userId: string | null; refreshKey: number; focusKey: number },
  { needsAccount = true }: { needsAccount?: boolean } = {},
): CacheEntry<T> {
  const key = `${userId ?? 'guest'}:${name}`;
  const skip = needsAccount && !userId;
  const subscribe = useCallback((listener: () => void) => subscribeCached(key, listener), [key]);
  const read = useCallback(() => readCached<T>(key), [key]);
  const entry = useSyncExternalStore(subscribe, read, read);

  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });

  const lastRefresh = useRef(refreshKey);
  useEffect(() => {
    const force = lastRefresh.current !== refreshKey;
    lastRefresh.current = refreshKey;
    if (skip) return;
    void loadShared(key, () => latest.current(), { force });
  }, [key, refreshKey, focusKey, skip]);

  return skip ? SIGNED_OUT : entry;
}
