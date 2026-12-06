import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

import { loadShared, readCached, subscribeCached, type CacheEntry } from '@/lib/home-widgets/cache';

/**
 * One source for a live Home card, shared with every other card that reads it
 * (src/lib/home-widgets/cache.ts). Loads when the card first shows, again when Home comes
 * back into view with an answer more than a minute old (`focusKey`), and at once on a pull to
 * refresh (`refreshKey`). Keyed by account, so another student on the phone never sees the
 * last one's numbers.
 */
export function useWidgetData<T>(
  name: string,
  load: () => Promise<T>,
  { userId, refreshKey, focusKey }: { userId: string | null; refreshKey: number; focusKey: number },
): CacheEntry<T> {
  const key = `${userId ?? 'guest'}:${name}`;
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
    void loadShared(key, () => latest.current(), { force });
  }, [key, refreshKey, focusKey]);

  return entry;
}
