/**
 * The grades tracker's saves. Each save sends the whole book, so only the newest book is
 * worth sending: saves run one at a time, in order, and a failed save is kept for a retry
 * only while no newer book has been set behind it. A slow or failed older save can never put
 * back marks the student has since changed.
 */
export type SaveQueue<T> = {
  /** Records the newest book. It is sent on the next `flush`. */
  set(value: T): void;
  /** Sends the newest unsent book, after any save already under way. */
  flush(): void;
  /** Settles once every save sent so far has finished. */
  idle(): Promise<void>;
  /** The newest book that is not saved and not on its way, if any. */
  unsaved(): T | null;
};

/**
 * `onResult` hears only about the newest book: whether it saved or failed. The outcome of a
 * save that a newer book has already replaced says nothing about what is stored in the end.
 */
export function createSaveQueue<T>(save: (value: T) => Promise<void>, onResult: (ok: boolean) => void = () => {}): SaveQueue<T> {
  let latest = 0;
  let pending: { value: T; seq: number } | null = null;
  let chain: Promise<void> = Promise.resolve();

  return {
    set(value) {
      latest += 1;
      pending = { value, seq: latest };
    },
    flush() {
      const entry = pending;
      pending = null;
      if (!entry) return;
      chain = chain
        .then(() => save(entry.value))
        .then(
          () => {
            if (entry.seq === latest) onResult(true);
          },
          () => {
            // A newer book is pending or queued: it carries every change, so this one is dropped.
            if (entry.seq !== latest) return;
            pending = entry;
            onResult(false);
          },
        );
    },
    idle: () => chain,
    unsaved: () => pending?.value ?? null,
  };
}

/**
 * The grades tracker's queues, one per owner: the signed-in account's id, or `device` for a
 * book kept on the phone. They outlive the screen, so a screen opened while the last one is
 * still saving waits behind that save rather than racing it, and one account's book is never
 * saved into another's.
 */
export type BookSaves<T> = {
  /** `owner`'s queue, shared by every screen that edits that owner's book. */
  queue(owner: string): SaveQueue<T>;
  /** Settles once every save sent so far, for any owner, has finished. */
  idle(): Promise<void>;
  /** How many saves have started, for any owner: a change means something was saved. */
  started(): number;
  /** Hears whether an owner's newest book saved. Returns a function that stops it. */
  listen(listener: (owner: string, ok: boolean) => void): () => void;
};

export function createBookSaves<T>(save: (owner: string, value: T) => Promise<void>): BookSaves<T> {
  const queues = new Map<string, SaveQueue<T>>();
  const listeners = new Set<(owner: string, ok: boolean) => void>();
  let started = 0;
  return {
    queue(owner) {
      let queue = queues.get(owner);
      if (!queue) {
        queue = createSaveQueue(
          (value) => {
            started += 1;
            return save(owner, value);
          },
          (ok) => listeners.forEach((listener) => listener(owner, ok)),
        );
        queues.set(owner, queue);
      }
      return queue;
    },
    idle: () => Promise.all([...queues.values()].map((queue) => queue.idle())).then(() => undefined),
    started: () => started,
    listen(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * The book a screen opens on. It fetches only once the saves already under way have landed,
 * so a screen closed mid-save and opened again at once can't show the marks from before
 * that save, and it fetches again (a few times at most) when a save ran during the fetch.
 * A book that failed to save is newer than the stored one, so it wins.
 */
export async function loadBook<T>(
  saves: BookSaves<T>,
  fetch: () => Promise<T>,
  ownerOf: (stored: T) => string | null,
): Promise<{ value: T; owner: string | null; unsaved: boolean }> {
  for (let attempt = 1; ; attempt += 1) {
    await saves.idle();
    const before = saves.started();
    const stored = await fetch();
    const owner = ownerOf(stored);
    if (owner) {
      const queue = saves.queue(owner);
      await queue.idle();
      const left = queue.unsaved();
      if (left) return { value: left, owner, unsaved: true };
    }
    if (saves.started() === before || attempt >= 3) return { value: stored, owner, unsaved: false };
  }
}
