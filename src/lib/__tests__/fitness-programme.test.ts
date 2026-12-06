import {
  buildProgramme,
  EXERCISE_LIBRARY,
  GYM_ACCESS,
  MAX_DAYS,
  MIN_DAYS,
  patternLabel,
  TRAINING_GOALS,
  type GymAccess,
  type TrainingLevel,
  type MovementPattern,
  type TrainingGoal,
} from "../fitness/programme";

const LEVELS: TrainingLevel[] = ["novice", "intermediate", "advanced"];
const GOALS: TrainingGoal[] = ["strength", "hypertrophy", "general"];
const ACCESS: GymAccess[] = ["full-gym", "dumbbells", "minimal"];

const base = {
  daysPerWeek: 4,
  goal: "general",
  level: "intermediate",
  access: "full-gym",
} as const;

describe("building a week", () => {
  it("produces one session per training day", () => {
    for (let days = MIN_DAYS; days <= MAX_DAYS; days += 1) {
      const programme = buildProgramme({ ...base, daysPerWeek: days });
      expect(programme?.sessions).toHaveLength(days);
      expect(programme?.sessions.map((s) => s.day)).toEqual(
        Array.from({ length: days }, (_, i) => i + 1),
      );
    }
  });

  it("refuses a number of days it has no split for", () => {
    expect(buildProgramme({ ...base, daysPerWeek: 1 })).toBeNull();
    expect(buildProgramme({ ...base, daysPerWeek: 7 })).toBeNull();
    expect(buildProgramme({ ...base, daysPerWeek: 0 })).toBeNull();
    expect(buildProgramme({ ...base, daysPerWeek: Number.NaN })).toBeNull();
  });

  it("gives novices full body work at three days and everyone else a split", () => {
    // Frequency drives a beginner's progress more than volume does.
    const novice = buildProgramme({ ...base, daysPerWeek: 3, level: "novice" });
    expect(novice?.sessions.every((s) => s.name.startsWith("Full body"))).toBe(true);

    const intermediate = buildProgramme({ ...base, daysPerWeek: 3, level: "intermediate" });
    expect(intermediate?.sessions.map((s) => s.name)).toContain("Upper");
  });

  it("numbers repeated sessions so two Upper days are distinguishable", () => {
    const programme = buildProgramme({ ...base, daysPerWeek: 4 });
    const names = programme?.sessions.map((s) => s.name) ?? [];
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(["Upper 1", "Lower 1", "Upper 2", "Lower 2"]);
  });

  it("is deterministic: the same inputs always give the same programme", () => {
    const a = buildProgramme({ ...base, daysPerWeek: 5 });
    const b = buildProgramme({ ...base, daysPerWeek: 5 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

describe("exercise selection", () => {
  it("only ever names an exercise from the library", () => {
    const known = new Set<string>();
    for (const byAccess of Object.values(EXERCISE_LIBRARY)) {
      for (const list of Object.values(byAccess)) for (const name of list) known.add(name);
    }
    for (const level of LEVELS) {
      for (const access of ACCESS) {
        for (let days = MIN_DAYS; days <= MAX_DAYS; days += 1) {
          const programme = buildProgramme({ ...base, daysPerWeek: days, level, access });
          for (const session of programme?.sessions ?? []) {
            for (const exercise of session.exercises) {
              expect(known.has(exercise.name)).toBe(true);
            }
          }
        }
      }
    }
  });

  it("respects what you actually have access to", () => {
    const minimal = buildProgramme({ ...base, daysPerWeek: 4, access: "minimal" });
    const names = (minimal?.sessions ?? []).flatMap((s) => s.exercises.map((e) => e.name));
    // Nothing requiring a barbell should appear in a bodyweight programme.
    expect(names).not.toContain("Back squat");
    expect(names).not.toContain("Deadlift");
    expect(names).not.toContain("Bench press");
  });

  it("varies the lift when a pattern comes up twice in a week", () => {
    // Two Upper days should not both open with the same press.
    const programme = buildProgramme({ ...base, daysPerWeek: 4 });
    const presses = (programme?.sessions ?? [])
      .flatMap((s) => s.exercises)
      .filter((e) => e.pattern === "horizontal-push")
      .map((e) => e.name);
    expect(presses.length).toBeGreaterThan(1);
    expect(new Set(presses).size).toBeGreaterThan(1);
  });

  it("covers every pattern in the library for every access level", () => {
    const patterns = Object.keys(EXERCISE_LIBRARY) as MovementPattern[];
    for (const pattern of patterns) {
      for (const access of ACCESS) {
        expect(EXERCISE_LIBRARY[pattern][access].length).toBeGreaterThan(0);
      }
    }
  });
});

describe("prescriptions", () => {
  it("gives strength work lower reps than hypertrophy work", () => {
    const strength = buildProgramme({ ...base, goal: "strength" });
    const hypertrophy = buildProgramme({ ...base, goal: "hypertrophy" });
    const mainOf = (p: ReturnType<typeof buildProgramme>) =>
      p?.sessions[0].exercises.find((e) => e.role === "main");
    expect(mainOf(strength)?.reps).toBe("4");
    expect(mainOf(hypertrophy)?.reps).toBe("6 to 8");
  });

  it("gives every exercise a set count, a rep target and an effort target", () => {
    for (const goal of GOALS) {
      const programme = buildProgramme({ ...base, goal });
      for (const session of programme?.sessions ?? []) {
        for (const exercise of session.exercises) {
          expect(exercise.sets).toBeGreaterThan(0);
          expect(exercise.reps.length).toBeGreaterThan(0);
          expect(exercise.intensity).toMatch(/RPE/);
        }
      }
    }
  });

  it("opens each session with its main lift", () => {
    const programme = buildProgramme({ ...base, daysPerWeek: 6 });
    for (const session of programme?.sessions ?? []) {
      expect(session.exercises[0].role).toBe("main");
    }
  });
});

describe("progression", () => {
  it("matches the model to training age", () => {
    expect(buildProgramme({ ...base, level: "novice" })?.progression.title).toMatch(
      /every session/i,
    );
    expect(buildProgramme({ ...base, level: "intermediate" })?.progression.title).toMatch(
      /double progression/i,
    );
    expect(buildProgramme({ ...base, level: "advanced" })?.progression.title).toMatch(/wave/i);
  });

  it("always says when to back off, which is the half people skip", () => {
    for (const level of LEVELS) {
      const programme = buildProgramme({ ...base, level });
      expect(programme?.progression.deload.length).toBeGreaterThan(20);
    }
  });
});

describe("weekly volume", () => {
  it("adds up the hard sets per pattern so the balance is inspectable", () => {
    const programme = buildProgramme({ ...base, daysPerWeek: 4 });
    const counted = (programme?.sessions ?? [])
      .flatMap((s) => s.exercises)
      .reduce((sum, e) => sum + e.sets, 0);
    const reported = (programme?.weeklyVolume ?? []).reduce((sum, v) => sum + v.sets, 0);
    expect(reported).toBe(counted);
  });

  it("is sorted heaviest first", () => {
    const volume = buildProgramme({ ...base, daysPerWeek: 5 })?.weeklyVolume ?? [];
    for (let i = 1; i < volume.length; i += 1) {
      expect(volume[i].sets).toBeLessThanOrEqual(volume[i - 1].sets);
    }
  });

  it("balances pushing and pulling across the week", () => {
    // A programme that presses far more than it pulls is how shoulders end up
    // sore, so this checks the templates rather than trusting them.
    for (let days = MIN_DAYS; days <= MAX_DAYS; days += 1) {
      const volume = buildProgramme({ ...base, daysPerWeek: days })?.weeklyVolume ?? [];
      const sets = (pattern: MovementPattern) =>
        volume.find((v) => v.pattern === pattern)?.sets ?? 0;
      const push = sets("horizontal-push") + sets("vertical-push");
      const pull = sets("horizontal-pull") + sets("vertical-pull");
      expect(pull).toBeGreaterThanOrEqual(push * 0.6);
    }
  });
});

describe("labels and options", () => {
  it("labels every pattern in the library", () => {
    for (const pattern of Object.keys(EXERCISE_LIBRARY) as MovementPattern[]) {
      expect(patternLabel(pattern).length).toBeGreaterThan(0);
    }
  });

  it("offers a label and a detail for every goal and access option", () => {
    for (const option of [...TRAINING_GOALS, ...GYM_ACCESS]) {
      expect(option.label.length).toBeGreaterThan(0);
      expect(option.detail.length).toBeGreaterThan(0);
    }
  });
});
