import { createBookSaves, createSaveQueue, loadBook } from "../grades-save";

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

describe("book saves across screens", () => {
  /** Saves that wait for the test, recording each owner's call. */
  function controlledOwnerSave() {
    const calls: (Call & { owner: string })[] = [];
    const save = (owner: string, value: string) =>
      new Promise<void>((resolve, reject) => {
        calls.push({ owner, value, resolve, reject: () => reject(new Error("offline")) });
      });
    return { calls, save };
  }

  it("shares one queue per owner, so a second screen's save waits behind the first", async () => {
    const { calls, save } = controlledOwnerSave();
    const saves = createBookSaves(save);
    expect(saves.queue("user-1")).toBe(saves.queue("user-1"));
    expect(saves.queue("user-1")).not.toBe(saves.queue("user-2"));
    saves.queue("user-1").set("A");
    saves.queue("user-1").flush();
    saves.queue("user-1").set("B");
    saves.queue("user-1").flush();
    await tick();
    expect(calls.map((c) => c.value)).toEqual(["A"]);
    calls[0].resolve();
    await tick();
    expect(calls.map((c) => `${c.owner}:${c.value}`)).toEqual(["user-1:A", "user-1:B"]);
    expect(saves.started()).toBe(2);
  });

  it("tells listeners whose newest book saved or failed, until they stop listening", async () => {
    const { calls, save } = controlledOwnerSave();
    const saves = createBookSaves(save);
    const heard: string[] = [];
    const stop = saves.listen((owner, ok) => heard.push(`${owner}:${ok}`));
    saves.queue("device").set("A");
    saves.queue("device").flush();
    await tick();
    calls[0].reject();
    await saves.idle();
    stop();
    saves.queue("device").flush();
    await tick();
    calls[1].resolve();
    await saves.idle();
    expect(heard).toEqual(["device:false"]);
  });

  it("loads only after a save under way has landed", async () => {
    const { calls, save } = controlledOwnerSave();
    const saves = createBookSaves(save);
    let stored = "old";
    saves.queue("user-1").set("new");
    saves.queue("user-1").flush();
    const fetches: string[] = [];
    const loading = loadBook(
      saves,
      async () => {
        fetches.push(stored);
        return stored;
      },
      () => "user-1",
    );
    await tick();
    expect(fetches).toEqual([]);
    stored = "new";
    calls[0].resolve();
    await expect(loading).resolves.toEqual({ value: "new", owner: "user-1", unsaved: false });
    expect(fetches).toEqual(["new"]);
  });

  it("prefers the owner's book that failed to save over the stored one", async () => {
    const { calls, save } = controlledOwnerSave();
    const saves = createBookSaves(save);
    saves.queue("user-1").set("edited");
    saves.queue("user-1").flush();
    const loading = loadBook(saves, async () => "stored", () => "user-1");
    await tick();
    calls[0].reject();
    await expect(loading).resolves.toEqual({ value: "edited", owner: "user-1", unsaved: true });
  });

  it("never hands one owner's unsaved book to another, or to nobody", async () => {
    const saves = createBookSaves<string>(() => Promise.reject(new Error("offline")));
    saves.queue("user-1").set("theirs");
    saves.queue("user-1").flush();
    await saves.idle();
    await expect(loadBook(saves, async () => "stored", () => "user-2")).resolves.toEqual({
      value: "stored",
      owner: "user-2",
      unsaved: false,
    });
    await expect(loadBook(saves, async () => "stored", () => null)).resolves.toEqual({
      value: "stored",
      owner: null,
      unsaved: false,
    });
  });

  it("fetches again when a save ran during the fetch", async () => {
    const saves = createBookSaves<string>(async () => {});
    let stored = "old";
    let fetches = 0;
    const result = await loadBook(
      saves,
      async () => {
        fetches += 1;
        if (fetches === 1) {
          // Another screen saves while this fetch is out.
          saves.queue("user-1").set("new");
          saves.queue("user-1").flush();
          await saves.idle();
          stored = "new";
          return "old";
        }
        return stored;
      },
      () => "user-1",
    );
    expect(result).toEqual({ value: "new", owner: "user-1", unsaved: false });
    expect(fetches).toBe(2);
  });
});
