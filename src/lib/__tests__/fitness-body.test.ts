
import { projectTimeline, summariseTimeline } from "../fitness/body-change";
import { calculateFfmi, describeFfmi, navyBodyFat } from "../fitness/body-composition";
import {
  ageGate,
  applyCalorieFloor,
  CALORIE_FLOOR,
  clampWeeklyRatePct,
  MAX_GAIN_RATE_PCT,
  MAX_LOSS_RATE_PCT,
  mayCut,
} from "../fitness/safeguarding";

describe("US Navy body fat", () => {
  it("produces a plausible figure for a typical male", () => {
    const result = navyBodyFat({ sex: "male", heightCm: 180, waistCm: 84, neckCm: 38 });
    expect(result?.bodyFatPct).toBeGreaterThan(10);
    expect(result?.bodyFatPct).toBeLessThan(20);
  });

  it("carries the plus or minus band the method actually has", () => {
    const result = navyBodyFat({ sex: "male", heightCm: 180, waistCm: 84, neckCm: 38 });
    expect((result?.high ?? 0) - (result?.bodyFatPct ?? 0)).toBeCloseTo(3.5, 5);
  });

  it("needs a hip measurement for the female form", () => {
    expect(navyBodyFat({ sex: "female", heightCm: 165, waistCm: 70, neckCm: 32 })).toBeNull();
    const result = navyBodyFat({
      sex: "female",
      heightCm: 165,
      waistCm: 70,
      neckCm: 32,
      hipCm: 95,
    });
    expect(result?.bodyFatPct).toBeGreaterThan(15);
    expect(result?.bodyFatPct).toBeLessThan(35);
  });

  it("returns null on impossible measurements rather than NaN or a negative", () => {
    expect(navyBodyFat({ sex: "male", heightCm: 180, waistCm: 35, neckCm: 38 })).toBeNull();
    expect(navyBodyFat({ sex: "male", heightCm: 180, waistCm: 38, neckCm: 38 })).toBeNull();
    expect(navyBodyFat({ sex: "male", heightCm: 0, waistCm: 84, neckCm: 38 })).toBeNull();
  });
});

describe("fat-free mass index", () => {
  it("matches a hand calculation", () => {
    const result = calculateFfmi({ weightKg: 80, heightCm: 180, bodyFatPct: 15 });
    expect(result?.leanMassKg).toBe(68);
    expect(result?.ffmi).toBe(21);
    // Already at the 1.8 m reference, so normalising changes nothing.
    expect(result?.normalisedFfmi).toBe(21);
  });

  it("normalises tall lifters down and short lifters up", () => {
    const tall = calculateFfmi({ weightKg: 90, heightCm: 195, bodyFatPct: 15 });
    const short = calculateFfmi({ weightKg: 60, heightCm: 165, bodyFatPct: 15 });
    expect(tall?.normalisedFfmi).toBeLessThan(tall?.ffmi ?? 0);
    expect(short?.normalisedFfmi).toBeGreaterThan(short?.ffmi ?? 0);
  });

  it("rejects nonsense input", () => {
    expect(calculateFfmi({ weightKg: 0, heightCm: 180, bodyFatPct: 15 })).toBeNull();
    expect(calculateFfmi({ weightKg: 80, heightCm: 180, bodyFatPct: 80 })).toBeNull();
    expect(calculateFfmi({ weightKg: 80, heightCm: 0, bodyFatPct: 15 })).toBeNull();
  });

  it("flags the drug-free ceiling from Kouri et al. rather than ranking people", () => {
    expect(describeFfmi(26, "male").label).toBe("Above the drug-free range");
    expect(describeFfmi(17, "male").label).toBe("Early days");
    expect(describeFfmi(15, "female").label).toBe("Trained");
  });

  it("never phrases a body composition as a target to hit", () => {
    for (const sex of ["male", "female"] as const) {
      for (const value of [12, 14, 17, 19, 21, 24, 27]) {
        const context = describeFfmi(value, sex);
        expect(`${context.label} ${context.detail}`).not.toMatch(/should aim|target of|ideal/i);
      }
    }
  });
});

describe("safeguarding", () => {
  it("gates ages at every boundary", () => {
    expect(ageGate(12)).toBe("out-of-range");
    expect(ageGate(13)).toBe("under-18");
    expect(ageGate(17)).toBe("under-18");
    expect(ageGate(18)).toBe("adult");
    expect(ageGate(101)).toBe("out-of-range");
    expect(ageGate(Number.NaN)).toBe("out-of-range");
    expect(mayCut(17)).toBe(false);
    expect(mayCut(18)).toBe(true);
  });

  it("reports when a floor bound rather than clamping silently", () => {
    const floored = applyCalorieFloor(900, 2000, "female");
    expect(floored.floored).toBe(true);
    expect(floored.calories).toBeGreaterThanOrEqual(CALORIE_FLOOR.female);

    const untouched = applyCalorieFloor(1800, 2300, "female");
    expect(untouched.floored).toBe(false);
    expect(untouched.calories).toBe(1800);
  });

  it("clamps rates in one direction and ignores the sign", () => {
    expect(clampWeeklyRatePct(9, "lose")).toBe(MAX_LOSS_RATE_PCT);
    expect(clampWeeklyRatePct(9, "gain")).toBe(MAX_GAIN_RATE_PCT);
    expect(clampWeeklyRatePct(-3, "lose")).toBe(MAX_LOSS_RATE_PCT);
    expect(clampWeeklyRatePct(0.3, "lose")).toBe(0.3);
  });
});

describe("cut and bulk timelines", () => {
  const CUT = {
    startWeightKg: 85,
    targetWeightKg: 78,
    maintenance: 2700,
    ratePct: 0.5,
    sex: "male",
    trainingLevel: "intermediate",
  } as const;

  it("lands on the target rather than sailing past it", () => {
    const result = projectTimeline(CUT);
    const last = result?.weeks[result.weeks.length - 1];
    expect(last?.weightKg).toBeCloseTo(78, 0);
  });

  it("lowers calories as bodyweight falls instead of freezing week one", () => {
    const result = projectTimeline({ ...CUT, startWeightKg: 100, targetWeightKg: 85 });
    const first = result?.weeks[0].calories ?? 0;
    const last = result?.weeks[(result?.weeks.length ?? 1) - 1].calories ?? 0;
    expect(last).toBeLessThan(first);
  });

  it("splits the change into fat and lean, with fat the larger share on a cut", () => {
    const result = projectTimeline(CUT);
    expect(result?.fatChangeKg).toBeLessThan(0);
    expect(result?.leanChangeKg).toBeLessThan(0);
    expect(Math.abs(result?.fatChangeKg ?? 0)).toBeGreaterThan(
      Math.abs(result?.leanChangeKg ?? 0) * 3,
    );
  });

  it("keeps the fat and lean split adding up to the total change", () => {
    const result = projectTimeline(CUT);
    const parts = (result?.fatChangeKg ?? 0) + (result?.leanChangeKg ?? 0);
    expect(Math.abs(parts - (result?.totalChangeKg ?? 0))).toBeLessThan(0.3);
  });

  it("shows that pushing the rate costs lean mass, which is the whole argument", () => {
    const slow = projectTimeline({ ...CUT, startWeightKg: 90, targetWeightKg: 80, ratePct: 0.25 });
    const fast = projectTimeline({ ...CUT, startWeightKg: 90, targetWeightKg: 80, ratePct: 1 });
    expect(Math.abs(fast?.leanChangeKg ?? 0)).toBeGreaterThan(Math.abs(slow?.leanChangeKg ?? 0));
    expect(fast?.totalWeeks ?? 0).toBeLessThan(slow?.totalWeeks ?? 0);
  });

  it("caps an unsafe rate and says that it did", () => {
    const result = projectTimeline({ ...CUT, ratePct: 4 });
    expect(result?.rateCapped).toBe(true);
    expect(result?.ratePct).toBeLessThanOrEqual(MAX_LOSS_RATE_PCT);
  });

  it("partitions a bulk better for a novice than an advanced lifter", () => {
    const shared = {
      startWeightKg: 65,
      targetWeightKg: 72,
      maintenance: 2400,
      ratePct: 0.25,
      sex: "male",
    } as const;
    const novice = projectTimeline({ ...shared, trainingLevel: "novice" });
    const advanced = projectTimeline({ ...shared, trainingLevel: "advanced" });
    expect(novice?.direction).toBe("gain");
    expect(novice?.leanChangeKg).toBeGreaterThan(advanced?.leanChangeKg ?? 0);
  });

  it("returns nothing when there is no plan to draw", () => {
    expect(projectTimeline({ ...CUT, targetWeightKg: 85 })).toBeNull();
    expect(projectTimeline({ ...CUT, startWeightKg: 0 })).toBeNull();
    expect(projectTimeline({ ...CUT, maintenance: 0 })).toBeNull();
  });

  it("terminates rather than running to the cap when the floor bites", () => {
    const result = projectTimeline({
      startWeightKg: 55,
      targetWeightKg: 45,
      maintenance: 1500,
      ratePct: 1,
      sex: "female",
      trainingLevel: "novice",
    });
    if (result) {
      expect(result.totalWeeks).toBeLessThanOrEqual(104);
      expect(result.flooredAnyWeek).toBe(true);
    }
  });

  it("says when a goal is not reachable rather than reporting a bogus finish date", () => {
    // The floor makes the deficit tiny, so two years is not enough. Reporting
    // "104 weeks to goal" here would be a lie.
    const stalled = projectTimeline({
      startWeightKg: 55,
      targetWeightKg: 45,
      maintenance: 1500,
      ratePct: 1,
      sex: "female",
      trainingLevel: "novice",
    });
    if (stalled) expect(stalled.reachedTarget).toBe(false);

    const reachable = projectTimeline(CUT);
    expect(reachable?.reachedTarget).toBe(true);
  });

  it("summarises a long plan without losing the first weeks or the last", () => {
    const result = projectTimeline({ ...CUT, startWeightKg: 100, targetWeightKg: 80 });
    const summary = summariseTimeline(result?.weeks ?? []);
    expect(summary[0].week).toBe(1);
    expect(summary[summary.length - 1].week).toBe(
      result?.weeks[(result?.weeks.length ?? 1) - 1].week,
    );
    expect(summary.length).toBeLessThan(result?.weeks.length ?? 0);
  });
});
