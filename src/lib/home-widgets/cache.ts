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
  /** When the last fetch failed (ms), so a failing source is not asked again at once. */
  failedAt?: number;
  pending: Promise<void> | null;
};

/** How long an answer counts as fresh when Home comes back into view. */
export const WIDGET_MAX_AGE_MS = 60_000;

/** How long a failed source waits before it is fetched again, unless pulled to refresh. */
export const WIDGET_RETRY_MS = 30_000;

const entries = new Map<string, CacheEntry>();
const listeners = new Map<string, Set<() => void>>();
/** Whether each running fetch was a pull to refresh, which another pull can share. */
const forcedFetches = new Map<string, boolean>();
/** A pull to refresh waiting for an older fetch to finish before it fetches anew. */
const followUps = new Map<string, Promise<void>>();
/** Bumped by resetWidgetCache, so a fetch started before it never writes after it. */
let generation = 0;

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

/**
 * Whether a source needs fetching: never loaded, failed, older than `maxAgeMs`, or forced. A
 * failure is tried again only once `WIDGET_RETRY_MS` has passed, so an offline phone does not
 * ask each time a card mounts or Home comes into view.
 */
export function isStale(entry: Pick<CacheEntry, 'at' | 'error' | 'failedAt'>, now: number, maxAgeMs: number, force = false): boolean {
  if (force) return true;
  if (entry.error != null) return entry.failedAt == null || now - entry.failedAt >= WIDGET_RETRY_MS;
  return entry.at === 0 || now - entry.at > maxAgeMs;
}

/**
 * Fetches `key` with `load` unless a fresh answer is there or a fetch is already running (a
 * second card asking at the same moment shares it). A pull to refresh shares a running fetch
 * only when that one was a pull to refresh too; otherwise it fetches again once the older one
 * settles, so it never shows an answer asked for before the pull. A failure keeps the last
 * answer and sets `error`. Never rejects.
 */
export function loadShared<T>(
  key: string,
  load: () => Promise<T>,
  { force = false, maxAgeMs = WIDGET_MAX_AGE_MS, now = Date.now() }: { force?: boolean; maxAgeMs?: number; now?: number } = {},
): Promise<void> {
  const entry = readCached<T>(key);
  if (entry.pending) {
    if (!force || forcedFetches.get(key)) return entry.pending;
    const queued = followUps.get(key);
    if (queued) return queued;
    const queuedIn = generation;
    const followUp = entry.pending.then(() => {
      followUps.delete(key);
      if (queuedIn !== generation) return undefined;
      return loadShared(key, load, { force: true, maxAgeMs });
    });
    followUps.set(key, followUp);
    return followUp;
  }
  if (!isStale(entry, now, maxAgeMs, force)) return Promise.resolve();
  const startedIn = generation;
  const settle = (patch: Partial<CacheEntry>) => {
    if (startedIn !== generation) return;
    forcedFetches.delete(key);
    write(key, { ...patch, pending: null });
  };
  // `load` may throw before it returns a promise, or return a plain value in a test.
  const pending = Promise.resolve()
    .then(load)
    .then(
      (value) => settle({ value, at: Date.now(), error: null, failedAt: undefined }),
      (error: unknown) => settle({ error: error ?? new Error('Failed'), failedAt: Date.now() }),
    );
  forcedFetches.set(key, force);
  write(key, { pending });
  return pending;
}

/** Forget everything, for tests and when the account changes (sign-out or another student). */
export function resetWidgetCache() {
  generation += 1;
  const keys = [...entries.keys()];
  entries.clear();
  forcedFetches.clear();
  followUps.clear();
  keys.forEach((key) => listeners.get(key)?.forEach((listener) => listener()));
}
