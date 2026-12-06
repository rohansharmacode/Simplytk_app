/**
 * What Home's live cards have loaded, shared between them. Several cards read the same answer
 * (the journey snapshot feeds Drills, Cover Letter, Quest and others), so each source is
 * fetched once however many cards show it, and a card added later, or Home coming back into
 * view, shows the last answer at once instead of a dash. A source is fetched again when Home
 * comes into view and its answer is older than `maxAgeMs`, or at once on a pull to refresh.
 *
 * Plain module state with a subscribe, so it has no React in it and the tests can drive it.
 */

export type CacheEntry<T = unknown> = {
  value: T | undefined;
  /** When `value` arrived (ms), 0 before the first answer. */
  at: number;
  error: unknown;
  pending: Promise<void> | null;
};

/** How long an answer counts as fresh when Home comes back into view. */
export const WIDGET_MAX_AGE_MS = 60_000;

const entries = new Map<string, CacheEntry>();
const listeners = new Map<string, Set<() => void>>();

const EMPTY: CacheEntry = { value: undefined, at: 0, error: null, pending: null };

export function readCached<T>(key: string): CacheEntry<T> {
  return (entries.get(key) ?? EMPTY) as CacheEntry<T>;
}

function write(key: string, patch: Partial<CacheEntry>) {
  entries.set(key, { ...readCached(key), ...patch });
  listeners.get(key)?.forEach((listener) => listener());
}

export function subscribeCached(key: string, listener: () => void): () => void {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

/** Whether a source needs fetching: never loaded, failed, older than `maxAgeMs`, or forced. */
export function isStale(entry: Pick<CacheEntry, 'at' | 'error'>, now: number, maxAgeMs: number, force = false): boolean {
  return force || entry.at === 0 || entry.error != null || now - entry.at > maxAgeMs;
}

/**
 * Fetches `key` with `load` unless a fresh answer is there or a fetch is already running (a
 * second card asking at the same moment shares it). A failure keeps the last answer and sets
 * `error`. Never rejects.
 */
export function loadShared<T>(
  key: string,
  load: () => Promise<T>,
  { force = false, maxAgeMs = WIDGET_MAX_AGE_MS, now = Date.now() }: { force?: boolean; maxAgeMs?: number; now?: number } = {},
): Promise<void> {
  const entry = readCached<T>(key);
  if (entry.pending) return entry.pending;
  if (!isStale(entry, now, maxAgeMs, force)) return Promise.resolve();
  // `load` may throw before it returns a promise, or return a plain value in a test.
  const pending = Promise.resolve()
    .then(load)
    .then(
      (value) => write(key, { value, at: Date.now(), error: null, pending: null }),
      (error: unknown) => write(key, { error: error ?? new Error('Failed'), pending: null }),
    );
  write(key, { pending });
  return pending;
}

/** Forget everything, for tests and when the account changes. */
export function resetWidgetCache() {
  entries.clear();
}
