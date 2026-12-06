
import { type ProbabilityUnit } from "../oa/probability-bank";
import { chooseGrid, gridLabel, type OptionGrid } from "../oa/probability-grid";

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = 0; i < 8; i += 1) next();
  return next;
}

/** The option an exact value would be read as: the nearest one. */
function nearest(grid: OptionGrid, value: number): number {
  return grid.options.reduce((best, option) =>
    Math.abs(option - value) < Math.abs(best - value) ? option : best,
  );
}

function room(value: number, unit: ProbabilityUnit): number {
  return unit === "percent" ? Math.min(value, 100 - value) : value;
}

/** Recomputed here rather than read off the grid, so the grid's own figure is checked too. */
function slack(grid: OptionGrid, truth: number, unit: ProbabilityUnit): number {
  let out = Infinity;
  for (const option of grid.options) {
    if (option === grid.right) continue;
    const boundary = (option + grid.right) / 2;
    out = Math.min(out, ((boundary - truth) * Math.sign(option - grid.right)) / room(truth, unit));
  }
  return out;
}

/** Answers across the whole range a question can produce, none of them special. */
const PERCENTS = Array.from({ length: 400 }, (_, i) => 0.02 + ((i * 99.96) / 399) ** 1);
const SMALL_PERCENTS = [0.012, 0.045, 0.13, 0.45, 0.77, 1.28, 1.5, 2.37, 99.2, 99.55, 99.87, 99.95];
const VALUES = Array.from({ length: 400 }, (_, i) => 0.3 * 1.04 ** i);

describe("chooseGrid", () => {
  it("gives five different round values in ascending order, the right one among them", () => {
    for (const [unit, truths] of [
      ["percent", [...PERCENTS, ...SMALL_PERCENTS]],
      ["value", VALUES],
    ] as const) {
      truths.forEach((truth, i) => {
        const grid = chooseGrid(truth, [], unit, seeded(i));
        expect(grid).not.toBeNull();
        if (!grid) return;
        expect(grid.options).toHaveLength(5);
        for (let k = 1; k < 5; k += 1) expect(grid.options[k]).toBeGreaterThan(grid.options[k - 1]);
        expect(grid.options).toContain(grid.right);
        for (const option of grid.options) {
          expect(option).toBeGreaterThan(0);
          if (unit === "percent") expect(option).toBeLessThan(100);
          // No binary dust, so the label is the number a person would write.
          expect(Number(option.toPrecision(6))).toBe(option);
          expect(gridLabel(option, unit)).toMatch(/^\d+(\.\d{1,5})?%?$/);
        }
      });
    }
  });

  it("makes the right option the nearest to the exact answer, with room to spare", () => {
    for (const [unit, truths] of [
      ["percent", [...PERCENTS, ...SMALL_PERCENTS]],
      ["value", VALUES],
    ] as const) {
      let comfortable = 0;
      truths.forEach((truth, i) => {
        const grid = chooseGrid(truth, [], unit, seeded(i + 1000));
        if (!grid) throw new Error(`no grid for ${truth}`);
        expect(nearest(grid, truth)).toBe(grid.right);
        const measured = slack(grid, truth, unit);
        expect(measured).toBeCloseTo(grid.slack, 9);
        // Out by 1.5% of the answer and still right, at the very least.
        expect(measured).toBeGreaterThanOrEqual(
          0.015,
        );
        if (measured >= 0.08) comfortable += 1;
        // And the right option is not a long way from the answer it stands for.
        expect(Math.abs(grid.right - truth) / room(truth, unit)).toBeLessThanOrEqual(0.45);
      });
      // With no mistake to separate, there is no reason to leave less than 8%.
      expect(comfortable / truths.length).toBeGreaterThan(0.97);
    }
  });

  it("does not let the answer overhang the list by half a gap or more", () => {
    VALUES.forEach((truth, i) => {
      const grid = chooseGrid(truth, [], "value", seeded(i + 2000));
      if (!grid) throw new Error(`no grid for ${truth}`);
      const [first, second] = grid.options;
      const last = grid.options[4];
      const beforeLast = grid.options[3];
      expect(truth).toBeGreaterThan(first - (second - first) / 2);
      expect(truth).toBeLessThan(last + (last - beforeLast) / 2);
    });
  });

  it("puts the values the mistakes produce on the list when they can be told from the answer", () => {
    // At least one six in three rolls is 42.1%. Adding the chances gives 50%
    // and forgetting the complement gives 57.9%.
    const truth = (1 - (5 / 6) ** 3) * 100;
    for (let seed = 0; seed < 60; seed += 1) {
      const grid = chooseGrid(truth, [50, 57.87, 16.67, 83.33], "percent", seeded(seed));
      if (!grid) throw new Error("no grid");
      expect(grid.right).toBe(40);
      expect(grid.options).toContain(50);
      expect(grid.options).toContain(60);
      expect(grid.traps).toBeGreaterThanOrEqual(2);
    }
  });

  it("spreads over orders of magnitude when the mistakes do", () => {
    // E[2^S] for three dice is 9261; the power of the mean is 1448.
    for (let seed = 0; seed < 60; seed += 1) {
      const grid = chooseGrid(9261, [1448, 63, 84, 43691], "value", seeded(seed));
      if (!grid) throw new Error("no grid");
      expect(nearest(grid, 9261)).toBe(grid.right);
      expect(nearest(grid, 1448)).not.toBe(grid.right);
      expect(grid.traps).toBeGreaterThanOrEqual(2);
      expect(grid.options[4] / grid.options[0]).toBeGreaterThanOrEqual(16);
    }
  });

  it("never calls 84.5 closest to 20", () => {
    // True on a list of 2, 20, 200, and no use to anyone.
    for (let seed = 0; seed < 200; seed += 1) {
      const grid = chooseGrid(84.5, [78, 6.5, 91, 144], "value", seeded(seed));
      if (!grid) throw new Error("no grid");
      expect(grid.right).toBeGreaterThanOrEqual(60);
      expect(grid.right).toBeLessThanOrEqual(100);
    }
  });

  it("moves the right option about the list rather than parking it in the middle", () => {
    const places = [0, 0, 0, 0, 0];
    PERCENTS.forEach((truth, i) => {
      const grid = chooseGrid(truth, [], "percent", seeded(i + 3000));
      if (grid) places[grid.options.indexOf(grid.right)] += 1;
    });
    for (const count of places) expect(count).toBeGreaterThan(PERCENTS.length * 0.08);
  });

  it("is the same grid for the same seed", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      expect(chooseGrid(31.4, [25, 62.8], "percent", seeded(seed))).toEqual(
        chooseGrid(31.4, [25, 62.8], "percent", seeded(seed)),
      );
    }
  });

  it("keeps a tenfold list for questions whose mistakes are orders of magnitude out", () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const plain = chooseGrid(300, [240, 360, 150], "value", seeded(seed));
      if (!plain) throw new Error("no grid");
      expect(plain.options[4] / plain.options[0]).toBeLessThanOrEqual(100);
    }
  });

  it("has no grid for an answer that is not strictly inside the range", () => {
    expect(chooseGrid(0, [], "percent", seeded(1))).toBeNull();
    expect(chooseGrid(100, [], "percent", seeded(1))).toBeNull();
    expect(chooseGrid(0, [], "value", seeded(1))).toBeNull();
    expect(chooseGrid(-3, [], "value", seeded(1))).toBeNull();
    expect(chooseGrid(Number.NaN, [], "value", seeded(1))).toBeNull();
    expect(chooseGrid(Number.POSITIVE_INFINITY, [], "value", seeded(1))).toBeNull();
  });

  it("writes labels the way the marking expects them", () => {
    expect(gridLabel(25, "percent")).toBe("25%");
    expect(gridLabel(0.5, "percent")).toBe("0.5%");
    expect(gridLabel(99.9, "percent")).toBe("99.9%");
    expect(gridLabel(1500000, "value")).toBe("1500000");
    expect(gridLabel(4.5, "value")).toBe("4.5");
  });
});
