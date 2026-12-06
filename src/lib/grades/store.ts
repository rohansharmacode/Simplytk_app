import type { GradeBook } from '@/lib/grades/book';

/**
 * The grade book both grades screens edit. Edits show at once and are saved a moment after
 * the last one, as on the website (900 ms), so typing a mark is one write, not five. A
 * save waits for the one before it, and the newest book always wins.
 *
 * Reloading never throws away an edit that isn't saved yet: once everything is saved, a
 * reload brings in what was changed on the website meanwhile.
 *
 * The store takes its reads and writes as arguments so the tests can run it without a
 * network; `live.ts` wires it to Lovable Cloud.
 */

/** `pending`: an edit is waiting for the save timer. */
export type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'failed';

export type GradeBookState = {
  userId: string | null;
  book: GradeBook | null;
  loading: boolean;
  /** Why the last load failed; the book shown, if any, is the one from before. */
  error: string | null;
  save: SaveState;
  /** Why the last save failed. */
  saveError: string | null;
};

export const SAVE_DELAY_MS = 900;

const INITIAL: GradeBookState = {
  userId: null,
  book: null,
  loading: false,
  error: null,
  save: 'idle',
  saveError: null,
};

export function createGradeBookStore({
  fetch,
  save,
  delay = SAVE_DELAY_MS,
}: {
  fetch: () => Promise<GradeBook>;
  save: (userId: string, book: GradeBook) => Promise<void>;
  delay?: number;
}) {
  let state = INITIAL;
  const listeners = new Set<() => void>();
  /** Bumped on every edit; `saved` is the last one that reached the server. */
  let revision = 0;
  let saved = 0;
  /** Bumped when the student changes, so answers for the last one are dropped. */
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;
  let loading: Promise<void> | null = null;

  function set(patch: Partial<GradeBookState>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  const unsaved = () => revision !== saved;

  /** Follow the signed-in student; a new one starts from nothing. */
  function setUser(userId: string | null) {
    if (userId === state.userId) return;
    clearTimer();
    generation += 1;
    revision = 0;
    saved = 0;
    inFlight = null;
    loading = null;
    state = { ...INITIAL, userId };
    listeners.forEach((listener) => listener());
  }

  /** Read the book from the server, unless an edit here is still to be saved. */
  function load(): Promise<void> {
    const userId = state.userId;
    if (!userId) return Promise.resolve();
    if (loading) return loading;
    const gen = generation;
    const rev = revision;
    set({ loading: true });
    loading = fetch().then(
      (book) => {
        if (gen !== generation) return;
        loading = null;
        if (rev !== revision || unsaved()) {
          set({ loading: false });
          return;
        }
        set({ book, loading: false, error: null });
      },
      (failure: unknown) => {
        if (gen !== generation) return;
        loading = null;
        set({ loading: false, error: failure instanceof Error ? failure.message : String(failure) });
      },
    );
    return loading;
  }

  /** Load once, for a screen opened straight from a link. */
  function ensureLoaded(): Promise<void> {
    if (state.book || state.error) return loading ?? Promise.resolve();
    return load();
  }

  /** Change the book; the save follows after a pause. */
  function update(change: (book: GradeBook) => GradeBook) {
    if (!state.book) return;
    const next = change(state.book);
    if (next === state.book) return;
    revision += 1;
    set({ book: next, save: inFlight ? 'saving' : 'pending' });
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
  }

  /** Save now whatever isn't saved: on leaving a screen, going to the background or a retry. */
  async function flush(): Promise<void> {
    clearTimer();
    const gen = generation;
    while (inFlight) {
      await inFlight;
      if (gen !== generation) return;
    }
    const userId = state.userId;
    const book = state.book;
    if (!userId || !book || !unsaved()) return;
    const rev = revision;
    set({ save: 'saving' });
    inFlight = save(userId, book).then(
      () => {
        if (gen !== generation) return;
        saved = Math.max(saved, rev);
        set({ save: unsaved() ? (timer ? 'pending' : 'saving') : 'saved', saveError: null });
      },
      (failure: unknown) => {
        if (gen !== generation) return;
        set({ save: 'failed', saveError: failure instanceof Error ? failure.message : String(failure) });
      },
    );
    const mine = inFlight;
    await mine;
    if (inFlight === mine) inFlight = null;
    // An edit made during the save, whose timer has already fired, goes now.
    if (gen === generation && unsaved() && !timer && state.save !== 'failed') await flush();
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setUser,
    load,
    ensureLoaded,
    update,
    flush,
    /** True while an edit hasn't reached the server. */
    hasUnsaved: unsaved,
  };
}

export type GradeBookStore = ReturnType<typeof createGradeBookStore>;
