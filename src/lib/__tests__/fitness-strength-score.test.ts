
import {
  calculateScores,
  compareLifters,
  dots,
  ipfGl,
  MAX_BODYWEIGHT,
  MIN_BODYWEIGHT,
  scoreCurve,
  totalForScore,
  wilks,
  type ScoreSystem,
} from "../fitness/strength-score";
import type { BiologicalSex } from "../fitness/safeguarding";

const SEXES: BiologicalSex[] = ["male", "female"];
const SYSTEMS: ScoreSystem[] = ["dots", "ipfGl", "wilks"];

describe("IPF GL", () => {
  it("reproduces the published worked example exactly", () => {
    // 82.5 kg bodyweight, 550 kg total, men classic, documented as 76.37.
    // This pins the coefficients and the formula shape to a known-good value.
    expect(ipfGl(550, 82.5, "male", "classic")).toBeCloseTo(76.37, 2);
  });

  it("scores equipped lifting lower than classic for the same total", () => {
    // Equipment adds kilos, so the equipped curve has to be harsher.
    const classic = ipfGl(600, 100, "male", "classic");
    const equipped = ipfGl(600, 100, "male", "equipped");
    expect(equipped).toBeLessThan(classic);
  });
});

describe("the formulas as a set", () => {
  it("puts a plausible lifter in a plausible place on each scale", () => {
    // 600 kg total at 100 kg: a strong amateur. DOTS and Wilks share a ~500
    // scale, IPF GL a ~100 one, so wildly different magnitudes would mean a
    // coefficient had been transcribed wrong.
    expect(dots(600, 100, "male")).toBeGreaterThan(300);
    expect(dots(600, 100, "male")).toBeLessThan(450);
    expect(wilks(600, 100, "male")).toBeGreaterThan(300);
    expect(wilks(600, 100, "male")).toBeLessThan(450);
    expect(ipfGl(600, 100, "male", "classic")).toBeGreaterThan(50);
    expect(ipfGl(600, 100, "male", "classic")).toBeLessThan(110);
  });

  it("scales linearly with the total, which is what makes the inverse exact", () => {
    for (const sex of SEXES) {
      expect(dots(1000, 90, sex)).toBeCloseTo(2 * dots(500, 90, sex), 6);
      expect(wilks(1000, 90, sex)).toBeCloseTo(2 * wilks(500, 90, sex), 6);
      expect(ipfGl(1000, 90, sex, "classic")).toBeCloseTo(2 * ipfGl(500, 90, sex, "classic"), 6);
    }
  });

  it("never rises as bodyweight rises, anywhere in the usable range", () => {
    // The failure this guards against is real: the women's polynomials turn
    // over past about 155 kg and men's Wilks past about 203 kg. Left unclamped
    // the calculator would reward a lifter for weighing more, which is the
    // opposite of the adjustment's purpose.
    for (const sex of SEXES) {
      for (const system of SYSTEMS) {
        let previous = Number.POSITIVE_INFINITY;
        for (let bw = MIN_BODYWEIGHT; bw <= MAX_BODYWEIGHT[sex]; bw += 1) {
          const scores = calculateScores({
            total: 500,
            bodyweightKg: bw,
            sex,
            equipment: "classic",
          });
          const value = scores?.[system] ?? 0;
          expect(value).toBeLessThanOrEqual(previous);
          previous = value;
        }
      }
    }
  });

  it("stays positive and finite across the usable range", () => {
    for (const sex of SEXES) {
      for (let bw = MIN_BODYWEIGHT; bw <= MAX_BODYWEIGHT[sex]; bw += 5) {
        const scores = calculateScores({ total: 500, bodyweightKg: bw, sex, equipment: "classic" });
        for (const system of SYSTEMS) {
          expect(Number.isFinite(scores?.[system])).toBe(true);
          expect(scores?.[system]).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("bodyweight clamping", () => {
  it("clamps outside the fitted range and says that it did", () => {
    const light = calculateScores({
      total: 400,
      bodyweightKg: 30,
      sex: "female",
      equipment: "classic",
    });
    expect(light?.bodyweightClamped).toBe(true);
    expect(light?.bodyweightUsed).toBe(MIN_BODYWEIGHT);

    const heavy = calculateScores({
      total: 400,
      bodyweightKg: 250,
      sex: "male",
      equipment: "classic",
    });
    expect(heavy?.bodyweightClamped).toBe(true);
    expect(heavy?.bodyweightUsed).toBe(MAX_BODYWEIGHT.male);
  });

  it("leaves an ordinary bodyweight alone", () => {
    const normal = calculateScores({
      total: 500,
      bodyweightKg: 83,
      sex: "male",
      equipment: "classic",
    });
    expect(normal?.bodyweightClamped).toBe(false);
    expect(normal?.bodyweightUsed).toBe(83);
  });

  it("holds a lower ceiling for women than for men", () => {
    expect(MAX_BODYWEIGHT.female).toBeLessThan(MAX_BODYWEIGHT.male);
  });

  it("rejects nonsense rather than returning a score for it", () => {
    const bad = { sex: "male", equipment: "classic" } as const;
    expect(calculateScores({ total: 0, bodyweightKg: 80, ...bad })).toBeNull();
    expect(calculateScores({ total: -100, bodyweightKg: 80, ...bad })).toBeNull();
    expect(calculateScores({ total: 500, bodyweightKg: 0, ...bad })).toBeNull();
    expect(calculateScores({ total: Number.NaN, bodyweightKg: 80, ...bad })).toBeNull();
  });
});

describe("comparing lifters", () => {
  it("can rank a lighter lifter above a heavier one who out-totalled them", () => {
    // The entire reason these formulas exist: 480 at 62 kg beats 560 at 105 kg.
    const rows = compareLifters(
      [
        { name: "Ash", total: 480, bodyweightKg: 62, sex: "male" },
        { name: "Sam", total: 560, bodyweightKg: 105, sex: "male" },
      ],
      "dots",
      "classic",
    );
    expect(rows[0].lifter.name).toBe("Ash");
    expect(rows[0].rank).toBe(1);
    expect(rows[0].behindPct).toBe(0);
    expect(rows[1].behindPct).toBeGreaterThan(0);
  });

  it("ranks in descending score order with no gaps", () => {
    const rows = compareLifters(
      [
        { name: "A", total: 400, bodyweightKg: 70, sex: "male" },
        { name: "B", total: 600, bodyweightKg: 90, sex: "male" },
        { name: "C", total: 500, bodyweightKg: 80, sex: "female" },
      ],
      "ipfGl",
      "classic",
    );
    expect(rows.map((r) => r.rank)).toEqual([1, 2, 3]);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].score).toBeLessThanOrEqual(rows[i - 1].score);
    }
  });

  it("drops entries that cannot be scored instead of ranking them at zero", () => {
    const rows = compareLifters(
      [
        { name: "Real", total: 500, bodyweightKg: 80, sex: "male" },
        { name: "Blank", total: 0, bodyweightKg: 80, sex: "male" },
        { name: "Weightless", total: 500, bodyweightKg: 0, sex: "male" },
      ],
      "dots",
      "classic",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].lifter.name).toBe("Real");
  });

  it("handles an empty field without dividing by zero", () => {
    expect(compareLifters([], "dots", "classic")).toEqual([]);
  });
});

describe("working backwards from a target", () => {
  it("round-trips: the total it gives back produces the score asked for", () => {
    for (const system of SYSTEMS) {
      for (const sex of SEXES) {
        const target = system === "ipfGl" ? 80 : 380;
        const needed = totalForScore(target, 83, sex, "classic", system);
        expect(needed).not.toBeNull();
        const back = calculateScores({
          total: needed as number,
          bodyweightKg: 83,
          sex,
          equipment: "classic",
        });
        // Within a rounding step of the 0.1 kg the total is reported to.
        expect(back?.[system]).toBeCloseTo(target, 0);
      }
    }
  });

  it("asks for a bigger total from a heavier lifter", () => {
    const light = totalForScore(400, 70, "male", "classic", "dots") as number;
    const heavy = totalForScore(400, 110, "male", "classic", "dots") as number;
    expect(heavy).toBeGreaterThan(light);
  });

  it("rejects impossible targets", () => {
    expect(totalForScore(0, 80, "male", "classic", "dots")).toBeNull();
    expect(totalForScore(-5, 80, "male", "classic", "dots")).toBeNull();
    expect(totalForScore(400, 0, "male", "classic", "dots")).toBeNull();
  });
});

describe("the score curve", () => {
  it("falls across bodyweight, which is the diminishing return being drawn", () => {
    const curve = scoreCurve(500, "male", "classic", "dots");
    expect(curve.length).toBeGreaterThan(5);
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i].score).toBeLessThan(curve[i - 1].score);
      expect(curve[i].bodyweightKg).toBeGreaterThan(curve[i - 1].bodyweightKg);
    }
  });
});
