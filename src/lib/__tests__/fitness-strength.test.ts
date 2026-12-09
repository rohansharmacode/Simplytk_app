
import {
  brzycki,
  epley,
  estimateFromRpe,
  estimateOneRepMax,
  loadingTable,
  repMaxTable,
  rpePercentage,
} from "../fitness/one-rep-max";
import {
  DEFAULT_PLATES,
  loadBarbell,
  totalFromPlates,
  warmupSets,
  type PlatePair,
} from "../fitness/plates";

describe("one-rep max formulas", () => {
  it("matches the published forms", () => {
    expect(epley(100, 5)).toBe(100 * (1 + 5 / 30));
    expect(brzycki(100, 5)).toBe((100 * 36) / 32);
  });

  it("returns a tested single as itself, with no band", () => {
    const result = estimateOneRepMax(140, 1);
    expect(result).not.toBeNull();
    expect(result?.estimate).toBe(140);
    expect(result?.low).toBe(140);
    expect(result?.high).toBe(140);
  });

  it("lands between the most extreme formulas rather than outside them", () => {
    const result = estimateOneRepMax(100, 5);
    const values = result?.formulas.map((f) => f.value) ?? [];
    expect(result?.estimate).toBeLessThanOrEqual(Math.max(...values));
    expect(result?.estimate).toBeGreaterThanOrEqual(Math.min(...values));
  });

  it("widens the band as reps climb", () => {
    const low = estimateOneRepMax(100, 3);
    const high = estimateOneRepMax(100, 11);
    expect(low?.confidence).toBe("high");
    expect(high?.confidence).toBe("low");
    expect((high?.high ?? 0) - (high?.low ?? 0)).toBeGreaterThan(
      (low?.high ?? 0) - (low?.low ?? 0),
    );
  });

  it("refuses past twelve reps instead of reporting a fantasy max", () => {
    // Brzycki heads for infinity as reps approach 37, which is how competing
    // calculators end up claiming a 300 kg max off a set of 25.
    expect(estimateOneRepMax(100, 13)).toBeNull();
    expect(estimateOneRepMax(100, 30)).toBeNull();
  });

  it("rejects malformed input", () => {
    expect(estimateOneRepMax(100, 0)).toBeNull();
    expect(estimateOneRepMax(0, 5)).toBeNull();
    expect(estimateOneRepMax(-100, 5)).toBeNull();
    expect(estimateOneRepMax(100, 2.5)).toBeNull();
    expect(estimateOneRepMax(Number.NaN, 5)).toBeNull();
  });
});

describe("the RPE chart", () => {
  it("stays consistent along reps to failure", () => {
    // RPE 9 for 1 rep and RPE 10 for 2 both describe one rep left in the tank,
    // so they have to resolve to the same percentage.
    expect(rpePercentage(1, 9)).toBe(rpePercentage(2, 10));
    expect(rpePercentage(5, 8)).toBe(rpePercentage(6, 9));
    expect(rpePercentage(3, 7)).toBe(rpePercentage(6, 10));
  });

  it("matches known values from the published chart", () => {
    expect(rpePercentage(1, 10)).toBe(100);
    expect(rpePercentage(5, 8)).toBe(81.1);
    expect(rpePercentage(3, 9)).toBe(89.2);
    expect(rpePercentage(12, 6)).toBe(57.4);
  });

  it("rejects ratings off the scale", () => {
    expect(rpePercentage(5, 5)).toBeNull();
    expect(rpePercentage(5, 8.25)).toBeNull();
    expect(rpePercentage(0, 8)).toBeNull();
    expect(rpePercentage(30, 6)).toBeNull();
  });

  it("inverts the chart into an estimate", () => {
    const result = estimateFromRpe(100, 5, 8);
    expect(result?.percentage).toBe(81.1);
    expect(result?.repsInReserve).toBe(2);
    expect(result?.estimate).toBeCloseTo(100 / 0.811, 1);
  });

  it("reads an easier set as a bigger max, which rep-only formulas cannot", () => {
    const hard = estimateFromRpe(100, 5, 10);
    const easy = estimateFromRpe(100, 5, 8);
    expect(easy?.estimate).toBeGreaterThan(hard?.estimate ?? 0);
  });
});

describe("training tables", () => {
  it("derives the rep-max table from the same chart as everything else", () => {
    const rows = repMaxTable(200, 2.5);
    expect(rows).toHaveLength(12);
    expect(rows[0].percentage).toBe(100);
    expect(rows[4].percentage).toBe(rpePercentage(5, 10));
  });

  it("rounds every row to a weight a bar can actually be loaded to", () => {
    for (const row of repMaxTable(187.5, 2.5)) {
      expect(row.weight % 2.5).toBe(0);
    }
  });

  it("descends monotonically through the loading table", () => {
    const rows = loadingTable(180, 2.5);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].percentage).toBeLessThan(rows[i - 1].percentage);
      expect(rows[i].weight).toBeLessThanOrEqual(rows[i - 1].weight);
    }
  });
});

describe("barbell loading", () => {
  const kg = DEFAULT_PLATES.kg;

  it("loads a standard weight exactly", () => {
    const result = loadBarbell(100, 20, kg);
    expect(result?.exact).toBe(true);
    expect(result?.total).toBe(100);
    expect(totalFromPlates(result?.perSide ?? [], 20)).toBe(100);
  });

  it("never reports more plates than the gym owns", () => {
    for (const target of [60, 82.5, 100, 142.5, 180, 227.5, 250]) {
      const result = loadBarbell(target, 20, kg);
      for (const plate of result?.perSide ?? []) {
        const available = kg.find((p) => p.weight === plate.weight)?.pairs ?? 0;
        expect(plate.count).toBeLessThanOrEqual(available);
      }
    }
  });

  it("always reports an arrangement that adds up to the weight it claims", () => {
    for (const target of [47.5, 60, 100, 142.5, 200, 260]) {
      const result = loadBarbell(target, 20, kg);
      expect(totalFromPlates(result?.perSide ?? [], 20)).toBe(result?.total);
    }
  });

  it("finds the exact solution a greedy largest-first pass would miss", () => {
    // Two pairs of 20 and one pair of 5, no 15s. Greedy takes 20+20 then gets
    // stuck; 20+20+5 a side makes 110 exactly.
    const limited: PlatePair[] = [
      { weight: 20, pairs: 2 },
      { weight: 5, pairs: 1 },
    ];
    const result = loadBarbell(110, 20, limited);
    expect(result?.exact).toBe(true);
    expect(result?.total).toBe(110);
  });

  it("says so and gives the closest weight when a target cannot be made", () => {
    const result = loadBarbell(101, 20, [{ weight: 20, pairs: 2 }]);
    expect(result?.exact).toBe(false);
    expect(result?.total).toBe(100);
    expect(result?.gap).toBe(-1);
  });

  it("prefers fewer plates when two arrangements tie", () => {
    // 10 kg a side: one 10 rather than two 5s.
    expect(loadBarbell(40, 20, kg)?.perSide).toEqual([{ weight: 10, count: 1 }]);
  });

  it("treats the bare bar as a valid answer and anything under it as no answer", () => {
    const bar = loadBarbell(20, 20, kg);
    expect(bar?.exact).toBe(true);
    expect(bar?.perSide).toEqual([]);
    expect(loadBarbell(15, 20, kg)).toBeNull();
  });

  it("degrades gracefully with no plates at all", () => {
    const result = loadBarbell(100, 20, []);
    expect(result?.total).toBe(20);
    expect(result?.perSide).toEqual([]);
  });

  it("works in pounds too", () => {
    const result = loadBarbell(225, 45, DEFAULT_PLATES.lb);
    expect(result?.exact).toBe(true);
    expect(result?.perSide).toEqual([{ weight: 45, count: 2 }]);
  });

  it("breaks an exact tie toward the lighter bar, not the heavier one", () => {
    // 20.5 kg puts the per-side target dead between nothing and a 0.5 plate,
    // the smallest in the default set. A tie should cost the lifter nothing.
    const result = loadBarbell(20.5, 20, kg);
    expect(result?.total).toBe(20);
    expect(result?.perSide).toEqual([]);
  });

  it("does not quantise the target onto the plate grid before comparing", () => {
    // With only 1.25s the per-side target of 0.625 kg sits exactly between
    // nothing and one plate. Rounding the target to hundredths first nudges it
    // to 0.63, which breaks the tie toward the plate and hands over 2.5 kg
    // nobody asked for. The distance has to be measured against the real value.
    const result = loadBarbell(21.25, 20, [{ weight: 1.25, pairs: 2 }]);
    expect(result?.total).toBe(20);
    expect(result?.perSide).toEqual([]);
  });

  it("refuses a target no barbell could hold rather than allocating for it", () => {
    // The search table is sized from the target, so an absurd number has to be
    // turned away before it allocates hundreds of megabytes.
    expect(loadBarbell(50_000, 20, kg)).toBeNull();
    expect(loadBarbell(Number.POSITIVE_INFINITY, 20, kg)).toBeNull();
    expect(loadBarbell(Number.NaN, 20, kg)).toBeNull();
  });

  it("stays fast enough to run on every keystroke with an absurd inventory", () => {
    const stocked = kg.map((plate) => ({ ...plate, pairs: 20 }));
    const started = performance.now();
    warmupSets(287.5, 20, stocked, "kg");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("warm-up ramps", () => {
  const kg = DEFAULT_PLATES.kg;

  it("ramps upward and stops short of the working weight", () => {
    const sets = warmupSets(140, 20, kg, "kg");
    expect(sets.length).toBeGreaterThanOrEqual(4);
    expect(sets[0].isBar).toBe(true);
    let previous = 0;
    for (const set of sets) {
      expect(set.load?.total ?? 0).toBeGreaterThan(previous);
      expect(set.load?.total ?? 0).toBeLessThan(140);
      previous = set.load?.total ?? 0;
    }
  });

  it("takes reps down as the weight goes up", () => {
    const sets = warmupSets(140, 20, kg, "kg");
    for (let i = 1; i < sets.length; i += 1) {
      expect(sets[i].reps).toBeLessThanOrEqual(sets[i - 1].reps);
    }
  });

  it("has nothing to ramp to at or below the bar", () => {
    expect(warmupSets(20, 20, kg, "kg")).toEqual([]);
    expect(warmupSets(15, 20, kg, "kg")).toEqual([]);
  });
});
