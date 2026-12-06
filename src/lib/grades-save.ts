import type { GradeBook } from '@/lib/grades';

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
 * A book whose save failed after the student left the screen, kept for the next time the
 * screen opens. `owner` is the signed-in account's id, or `device` for a book kept on the
 * phone, so one account's book is never saved into another's.
 */
let stranded: { owner: string; book: GradeBook } | null = null;

export function strandBook(owner: string, book: GradeBook): void {
  stranded = { owner, book };
}

/**
 * The book stranded for `owner`, if any. Another owner's book stays hidden. It stays stored
 * until `clearStrandedBook`, so a load whose answer is thrown away can't lose it.
 */
export function strandedBook(owner: string | null): GradeBook | null {
  return stranded && owner && stranded.owner === owner ? stranded.book : null;
}

/** Forgets `book` once the screen has taken it back. A book stranded since then stays. */
export function clearStrandedBook(book: GradeBook): void {
  if (stranded?.book === book) stranded = null;
}
