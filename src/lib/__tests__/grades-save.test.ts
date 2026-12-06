import { emptyBook } from "../grades";
import { clearStrandedBook, createSaveQueue, strandBook, strandedBook } from "../grades-save";

type Call = { value: string; resolve: () => void; reject: () => void };

/** A save whose every call waits until the test settles it. */
function controlledSave() {
  const calls: Call[] = [];
  const save = (value: string) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ value, resolve, reject: () => reject(new Error("offline")) });
    });
  return { calls, save };
}

/** Lets queued promise callbacks run. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createSaveQueue", () => {
  it("sends the newest book on flush, and nothing when nothing is pending", async () => {
    const { calls, save } = controlledSave();
    const results: boolean[] = [];
    const queue = createSaveQueue(save, (ok) => results.push(ok));
    queue.flush();
    await tick();
    expect(calls).toHaveLength(0);

    queue.set("A");
    queue.set("B");
    queue.flush();
    await tick();
    expect(calls.map((c) => c.value)).toEqual(["B"]);
    calls[0].resolve();
    await queue.idle();
    expect(results).toEqual([true]);
    expect(queue.unsaved()).toBeNull();
  });

  it("runs saves one at a time, in order", async () => {
    const { calls, save } = controlledSave();
    const queue = createSaveQueue(save);
    queue.set("A");
    queue.flush();
    queue.set("B");
    queue.flush();
    await tick();
    expect(calls.map((c) => c.value)).toEqual(["A"]);
    calls[0].resolve();
    await tick();
    expect(calls.map((c) => c.value)).toEqual(["A", "B"]);
  });

  it("drops a failed older save once a newer book is queued behind it", async () => {
    const { calls, save } = controlledSave();
    const results: boolean[] = [];
    const queue = createSaveQueue(save, (ok) => results.push(ok));
    queue.set("A");
    queue.flush();
    queue.set("B");
    queue.flush();
    await tick();
    calls[0].reject();
    await tick();
    calls[1].resolve();
    await queue.idle();
    expect(queue.unsaved()).toBeNull();
    // Leaving the screen sends nothing more, so B is what stays stored.
    queue.flush();
    await queue.idle();
    expect(calls.map((c) => c.value)).toEqual(["A", "B"]);
    expect(results).toEqual([true]);
  });

  it("keeps the newer pending book when an older save fails", async () => {
    const { calls, save } = controlledSave();
    const results: boolean[] = [];
    const queue = createSaveQueue(save, (ok) => results.push(ok));
    queue.set("A");
    queue.flush();
    queue.set("B");
    await tick();
    calls[0].reject();
    await queue.idle();
    expect(queue.unsaved()).toBe("B");
    expect(results).toEqual([]);
  });

  it("keeps the newest book for a retry when its own save fails", async () => {
    const { calls, save } = controlledSave();
    const results: boolean[] = [];
    const queue = createSaveQueue(save, (ok) => results.push(ok));
    queue.set("A");
    queue.flush();
    queue.set("B");
    queue.flush();
    await tick();
    calls[0].reject();
    await tick();
    calls[1].reject();
    await queue.idle();
    expect(queue.unsaved()).toBe("B");
    expect(results).toEqual([false]);

    queue.flush();
    await tick();
    calls[2].resolve();
    await queue.idle();
    expect(calls.map((c) => c.value)).toEqual(["A", "B", "B"]);
    expect(queue.unsaved()).toBeNull();
    expect(results).toEqual([false, true]);
  });

  it("drops a failed retry when a newer edit arrived during it", async () => {
    const { calls, save } = controlledSave();
    const queue = createSaveQueue(save);
    queue.set("A");
    queue.flush();
    await tick();
    calls[0].reject();
    await queue.idle();
    queue.flush();
    queue.set("C");
    await tick();
    calls[1].reject();
    await queue.idle();
    expect(queue.unsaved()).toBe("C");
  });

  it("treats a save that throws at once as a failure", async () => {
    const results: boolean[] = [];
    const queue = createSaveQueue<string>(() => {
      throw new Error("Sign in to save your grades.");
    }, (ok) => results.push(ok));
    queue.set("A");
    queue.flush();
    await queue.idle();
    expect(queue.unsaved()).toBe("A");
    expect(results).toEqual([false]);
  });
});

describe("stranded books", () => {
  it("hands a stranded book to the same owner only, until it is cleared", () => {
    const book = { ...emptyBook(), target: "first" as const };
    strandBook("user-1", book);
    expect(strandedBook(null)).toBeNull();
    expect(strandedBook("user-2")).toBeNull();
    expect(strandedBook("user-1")).toBe(book);
    expect(strandedBook("user-1")).toBe(book);
    clearStrandedBook(book);
    expect(strandedBook("user-1")).toBeNull();
  });

  it("keeps only the newest stranded book, and clearing an older one leaves it", () => {
    const older = emptyBook();
    const newer = { ...emptyBook(), target: "first" as const };
    strandBook("device", older);
    strandBook("device", newer);
    expect(strandedBook("device")).toBe(newer);
    clearStrandedBook(older);
    expect(strandedBook("device")).toBe(newer);
    clearStrandedBook(newer);
    expect(strandedBook("device")).toBeNull();
  });
});
