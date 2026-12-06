import { expect } from '@/test-utils/vitest-expect';

import { freshestFirst, idsInSession, RECENT_SESSIONS_READ } from "../../assessments/bank-rotation";
import { CAPP_MOST_LEAST_BANK, CAPP_RANK_BANK, generateCappSession } from "../../assessments/capp-style";

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bank = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }));

describe("freshestFirst", () => {
  it("puts never-met items first, then the ones met longest ago", () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const order = freshestFirst(bank, [["a", "b"], [], ["c", "d"]], seeded(seed)).map(
        (item) => item.id,
      );
      // e and f never met; c and d two runs ago; a and b in the last run.
      // Two runs apart is more than the jitter, so the three groups hold.
      expect(new Set(order.slice(0, 2))).toEqual(new Set(["e", "f"]));
      expect(new Set(order.slice(2, 4))).toEqual(new Set(["c", "d"]));
      expect(new Set(order.slice(4))).toEqual(new Set(["a", "b"]));
    }
  });

  it("mixes two halves of a bank rather than alternating them for ever", () => {
    const ids = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}` }));
    let mixed = false;
    for (let seed = 1; seed <= 20 && !mixed; seed += 1) {
      const rand = seeded(seed);
      const first = freshestFirst(ids, [], rand)
        .slice(0, 15)
        .map((item) => item.id);
      const second = freshestFirst(ids, [first], rand)
        .slice(0, 15)
        .map((item) => item.id);
      const third = freshestFirst(ids, [second, first], rand)
        .slice(0, 15)
        .map((item) => item.id);
      mixed = new Set(third).size === 15 && third.some((id) => !first.includes(id));
    }
    expect(mixed).toBe(true);
  });

  it("is a random order of the whole bank with no history", () => {
    const first = freshestFirst(bank, [], seeded(1)).map((item) => item.id);
    const second = freshestFirst(bank, [], seeded(2)).map((item) => item.id);
    expect([...first].sort()).toEqual(bank.map((item) => item.id));
    expect(first).not.toEqual(second);
  });
});

describe("idsInSession", () => {
  it("reads the string ids and ignores anything else", () => {
    expect(idsInSession([{ id: "x" }, { id: 4 }, null, "y", { id: "z" }])).toEqual(["x", "z"]);
    expect(idsInSession(null)).toEqual([]);
  });
});

/** Plays `runs` sessions in a row, each drawn around the ones before, and returns their ids. */
function playRuns(
  runs: number,
  draw: (rand: () => number, recent: string[][]) => { id: string }[],
): string[][] {
  const history: string[][] = [];
  for (let run = 0; run < runs; run += 1) {
    const ids = draw(seeded(100 + run), history.slice(0, RECENT_SESSIONS_READ)).map(
      (item) => item.id,
    );
    history.unshift(ids);
  }
  return history.reverse();
}

describe("Capp-Style runs", () => {
  it("shows every scenario in both banks before any comes round again", () => {
    const scenarioIds = new Set([...CAPP_RANK_BANK, ...CAPP_MOST_LEAST_BANK].map((i) => i.id));
    const situationalIds = (items: { id: string }[]) =>
      items.filter((item) => scenarioIds.has(item.id));
    const runs = playRuns(2, (rand, recent) =>
      situationalIds(generateCappSession(rand, null, undefined, recent)),
    );
    const perRun = runs[0].length;
    const seen = runs.flat();
    // Two runs of twelve from twenty scenarios: four repeats at most, and only
    // once a bank has nothing unseen left.
    expect(new Set(seen).size).toBe(Math.min(seen.length, scenarioIds.size));
    expect(perRun).toBeGreaterThan(0);
  });
});
