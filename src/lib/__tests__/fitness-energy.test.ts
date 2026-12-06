
import {
  calculateGoals,
  calculateMacros,
  calculateTdee,
  calorieAdjustment,
  estimateBmr,
  katchMcArdle,
  metKcalPerMinute,
  mifflinStJeor,
} from "../fitness/energy";
import { CALORIE_FLOOR, MAX_DEFICIT_KCAL, MAX_GAIN_RATE_PCT } from "../fitness/safeguarding";

const MALE_20 = { sex: "male", age: 20, weightKg: 80, heightCm: 180 } as const;

describe("resting metabolic rate", () => {
  it("matches the published Mifflin-St Jeor equation", () => {
    // 10(80) + 6.25(180) - 5(20) + 5
    expect(mifflinStJeor(MALE_20)).toBe(1830);
    expect(mifflinStJeor({ ...MALE_20, sex: "female" })).toBe(1664);
  });

  it("matches the published Katch-McArdle equation", () => {
    expect(katchMcArdle(64)).toBe(370 + 21.6 * 64);
  });

  it("only switches to Katch-McArdle for a real body fat figure", () => {
    expect(estimateBmr({ ...MALE_20, bodyFatPct: 20 }).equation).toBe("katch-mcardle");
    expect(estimateBmr(MALE_20).equation).toBe("mifflin-st-jeor");
    // Fed a guess this equation is worse than Mifflin, so nonsense must not
    // select it.
    expect(estimateBmr({ ...MALE_20, bodyFatPct: 95 }).equation).toBe("mifflin-st-jeor");
    expect(estimateBmr({ ...MALE_20, bodyFatPct: 0 }).equation).toBe("mifflin-st-jeor");
  });
});

describe("activity", () => {
  it("costs a minute of training at MET x 3.5 x kg / 200", () => {
    expect(metKcalPerMinute(5, 80)).toBe(7);
  });

  it("puts a typical student in the middle of the classic multiplier range", () => {
    const result = calculateTdee({
      ...MALE_20,
      activity: { stepBand: "low", sessions: [{ type: "lifting", perWeek: 4, minutes: 60 }] },
    });
    expect(result.bmr).toBe(1830);
    expect(result.effectiveMultiplier).toBeGreaterThan(1.2);
    expect(result.effectiveMultiplier).toBeLessThan(1.6);
    expect(result.maintenance).toBe(result.baselineKcal + result.trainingKcal);
  });

  it("reaches the top of the classic range only for a genuinely heavy load", () => {
    const result = calculateTdee({
      ...MALE_20,
      activity: {
        stepBand: "high",
        sessions: [{ type: "cardio-hard", perWeek: 6, minutes: 75 }],
      },
    });
    expect(result.effectiveMultiplier).toBeGreaterThan(1.8);
  });

  it("reports a plus or minus 10% band rather than a single figure", () => {
    const result = calculateTdee({
      ...MALE_20,
      activity: { stepBand: "low", sessions: [] },
    });
    expect(result.range.low).toBe(Math.round(result.maintenance * 0.9));
    expect(result.range.high).toBe(Math.round(result.maintenance * 1.1));
  });

  it("ignores sessions with no time or frequency behind them", () => {
    const none = calculateTdee({ ...MALE_20, activity: { stepBand: "low", sessions: [] } });
    const empty = calculateTdee({
      ...MALE_20,
      activity: {
        stepBand: "low",
        sessions: [
          { type: "lifting", perWeek: 0, minutes: 60 },
          { type: "lifting", perWeek: 3, minutes: 0 },
        ],
      },
    });
    expect(empty.maintenance).toBe(none.maintenance);
  });
});

describe("calorie goals", () => {
  it("never offers a deficit to an under-18", () => {
    const cut = calculateGoals({ maintenance: 2500, weightKg: 70, age: 16, sex: "male" }).find(
      (g) => g.goal === "cut",
    );
    expect(cut?.blockedReason).toBeTruthy();
    expect(cut?.calories).toBe(2500);
    expect(cut?.weeklyChangeKg).toBe(0);
  });

  it("still gives an under-18 maintenance and a lean-gain target", () => {
    const goals = calculateGoals({ maintenance: 2500, weightKg: 70, age: 16, sex: "male" });
    expect(goals.find((g) => g.goal === "maintain")?.blockedReason).toBeUndefined();
    expect(goals.find((g) => g.goal === "lean-gain")?.blockedReason).toBeUndefined();
  });

  it("floors a small person on an aggressive rate instead of starving them", () => {
    const cut = calculateGoals({
      maintenance: 1600,
      weightKg: 50,
      age: 25,
      sex: "female",
      cutRatePct: 5,
    }).find((g) => g.goal === "cut");
    expect(cut?.floored).toBe(true);
    expect(cut?.calories).toBeGreaterThanOrEqual(CALORIE_FLOOR.female);
  });

  it("reports the rate the floored calories actually produce, not the one asked for", () => {
    const cut = calculateGoals({
      maintenance: 1600,
      weightKg: 50,
      age: 25,
      sex: "female",
      cutRatePct: 5,
    }).find((g) => g.goal === "cut");
    // The request was 2.5 kg a week. What the floor allows is a fraction of it.
    expect(Math.abs(cut?.weeklyChangeKg ?? 0)).toBeLessThan(0.5);
  });

  it("keeps the deficit inside the NHS safe band even at a high maintenance", () => {
    const cut = calculateGoals({
      maintenance: 4000,
      weightKg: 120,
      age: 30,
      sex: "male",
      cutRatePct: 1,
    }).find((g) => g.goal === "cut");
    expect(4000 - (cut?.calories ?? 0)).toBeLessThanOrEqual(MAX_DEFICIT_KCAL);
  });

  it("caps the gain rate however fast it is asked to go", () => {
    const gain = calculateGoals({
      maintenance: 2500,
      weightKg: 80,
      age: 20,
      sex: "male",
      gainRatePct: 3,
    }).find((g) => g.goal === "lean-gain");
    expect(gain?.weeklyChangePct).toBeLessThanOrEqual(MAX_GAIN_RATE_PCT);
  });
});

describe("macros", () => {
  it("sums back to the calorie target", () => {
    const macros = calculateMacros({ calories: 2500, weightKg: 80, goal: "cut" });
    const total = macros.proteinG * 4 + macros.fatG * 9 + macros.carbG * 4;
    expect(Math.abs(total - 2500)).toBeLessThan(12);
  });

  it("sets protein from lean mass when body fat is known", () => {
    const macros = calculateMacros({
      calories: 2500,
      weightKg: 100,
      goal: "cut",
      bodyFatPct: 30,
    });
    expect(macros.proteinBasis).toBe("lean mass");
    // 2.4 g/kg of 70 kg lean mass, not 2.4 g/kg of 100 kg bodyweight.
    expect(macros.proteinG).toBe(168);
  });

  it("keeps protein inside the ISSN band per kg of bodyweight", () => {
    for (const goal of ["cut", "maintain", "lean-gain"] as const) {
      const macros = calculateMacros({ calories: 2600, weightKg: 80, goal });
      const perKg = macros.proteinG / 80;
      expect(perKg).toBeGreaterThanOrEqual(1.4);
      expect(perKg).toBeLessThanOrEqual(2.5);
    }
  });

  it("never returns negative carbs when protein and fat fill the budget", () => {
    const macros = calculateMacros({ calories: 1400, weightKg: 110, goal: "cut" });
    expect(macros.carbG).toBeGreaterThanOrEqual(0);
  });

  it("holds a hormonal-health fat floor rather than a flat percentage", () => {
    const macros = calculateMacros({ calories: 1500, weightKg: 90, goal: "cut" });
    expect(macros.fatG).toBeGreaterThanOrEqual(Math.round(0.6 * 90));
  });
});

describe("self-correction", () => {
  it("closes the gap between the plan and the scale", () => {
    // Losing 0.2 kg a week against a 0.5 kg plan is roughly 330 kcal short.
    expect(calorieAdjustment({ observedKgPerWeek: -0.2, targetKgPerWeek: -0.5 })).toBeCloseTo(
      -330,
      -1,
    );
  });

  it("returns nothing to change when the plan is on track", () => {
    expect(calorieAdjustment({ observedKgPerWeek: -0.5, targetKgPerWeek: -0.5 })).toBe(0);
  });
});
