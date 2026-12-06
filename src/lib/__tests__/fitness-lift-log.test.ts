
import {
  beatsPrevious,
  bestByExercise,
  entryOneRepMax,
  exerciseLabel,
  isExerciseId,
  isValidLogDate,
  progressionSeries,
  setsThisWeek,
  trainingDays,
  weeklyHistory,
  weekStartOf,
  weeksOnTarget,
  type LiftEntry,
} from "../fitness/lift-log";

const entry = (over: Partial<LiftEntry> & { id: string }): LiftEntry => ({
  exercise: "squat",
  weightKg: 100,
  reps: 5,
  rpe: null,
  performedOn: "2026-08-01",
  ...over,
});

describe("estimating a logged set", () => {
  it("prefers the RPE estimate when an RPE was recorded", () => {
    // The same set at RPE 8 implies a bigger max than at RPE 10, and a rep-only
    // formula cannot tell them apart. Logging the RPE has to change the answer
    // or there was no point recording it.
    const hard = entryOneRepMax({ weightKg: 100, reps: 5, rpe: 10 });
    const easy = entryOneRepMax({ weightKg: 100, reps: 5, rpe: 8 });
    const noRpe = entryOneRepMax({ weightKg: 100, reps: 5, rpe: null });
    expect(easy).toBeGreaterThan(hard as number);
    expect(noRpe).not.toBeNull();
    expect(easy).not.toBe(noRpe);
  });

  it("returns nothing for a set the equations cannot support", () => {
    // Past twelve reps the calculator refuses, and the log has to agree with it
    // rather than quietly inventing a number.
    expect(entryOneRepMax({ weightKg: 60, reps: 20, rpe: null })).toBeNull();
    expect(entryOneRepMax({ weightKg: 0, reps: 5, rpe: null })).toBeNull();
  });

  it("falls back to the rep formula when the RPE is off the chart", () => {
    // RPE 8 at 20 reps is outside the chart, but the set is still a real set.
    expect(entryOneRepMax({ weightKg: 100, reps: 8, rpe: 8 })).not.toBeNull();
    expect(entryOneRepMax({ weightKg: 100, reps: 20, rpe: 8 })).toBeNull();
  });
});

describe("bests per exercise", () => {
  it("reports the best estimated max and the set that produced it", () => {
    const entries = [
      entry({ id: "a", weightKg: 100, reps: 5 }),
      entry({ id: "b", weightKg: 110, reps: 3 }),
      entry({ id: "c", weightKg: 80, reps: 8 }),
    ];
    const [squat] = bestByExercise(entries);
    expect(squat.exercise).toBe("squat");
    expect(squat.bestEntry.id).toBe("b");
    expect(squat.entryCount).toBe(3);
    expect(squat.heaviestWeight).toBe(110);
  });

  it("separates exercises and ranks them by estimated max", () => {
    const bests = bestByExercise([
      entry({ id: "a", exercise: "bench", weightKg: 80, reps: 5 }),
      entry({ id: "b", exercise: "deadlift", weightKg: 180, reps: 5 }),
      entry({ id: "c", exercise: "squat", weightKg: 140, reps: 5 }),
    ]);
    expect(bests.map((b) => b.exercise)).toEqual(["deadlift", "squat", "bench"]);
  });

  it("omits an exercise whose sets are all unestimatable, rather than showing zero", () => {
    const bests = bestByExercise([
      entry({ id: "a", exercise: "squat", weightKg: 60, reps: 20 }),
      entry({ id: "b", exercise: "bench", weightKg: 80, reps: 5 }),
    ]);
    expect(bests.map((b) => b.exercise)).toEqual(["bench"]);
  });

  it("still counts heavy high-rep work toward the heaviest weight", () => {
    const [squat] = bestByExercise([
      entry({ id: "a", weightKg: 100, reps: 5 }),
      entry({ id: "b", weightKg: 130, reps: 20 }),
    ]);
    expect(squat.heaviestWeight).toBe(130);
    expect(squat.bestEntry.id).toBe("a");
  });

  it("handles an empty log", () => {
    expect(bestByExercise([])).toEqual([]);
  });
});

describe("the progression line", () => {
  it("keeps one point per day, oldest first, using that day's best set", () => {
    const series = progressionSeries(
      [
        entry({ id: "a", performedOn: "2026-08-01", weightKg: 100, reps: 5 }),
        entry({ id: "b", performedOn: "2026-08-01", weightKg: 80, reps: 5 }),
        entry({ id: "c", performedOn: "2026-08-08", weightKg: 105, reps: 5 }),
      ],
      "squat",
    );
    expect(series.map((p) => p.day)).toEqual(["2026-08-01", "2026-08-08"]);
    // The back-off set must not drag the first day's point down.
    expect(series[0].oneRepMax).toBeGreaterThan(110);
  });

  it("marks only the days that beat everything before them", () => {
    const series = progressionSeries(
      [
        entry({ id: "a", performedOn: "2026-08-01", weightKg: 100, reps: 5 }),
        entry({ id: "b", performedOn: "2026-08-08", weightKg: 95, reps: 5 }),
        entry({ id: "c", performedOn: "2026-08-15", weightKg: 105, reps: 5 }),
      ],
      "squat",
    );
    expect(series.map((p) => p.isRecord)).toEqual([true, false, true]);
  });

  it("ignores other exercises and unestimatable sets", () => {
    const series = progressionSeries(
      [
        entry({ id: "a", exercise: "bench", performedOn: "2026-08-01" }),
        entry({ id: "b", exercise: "squat", performedOn: "2026-08-02", reps: 30 }),
        entry({ id: "c", exercise: "squat", performedOn: "2026-08-03" }),
      ],
      "squat",
    );
    expect(series.map((p) => p.day)).toEqual(["2026-08-03"]);
  });
});

describe("records", () => {
  it("spots a set that beats everything logged for that exercise", () => {
    const existing = [entry({ id: "a", weightKg: 100, reps: 5 })];
    expect(beatsPrevious({ exercise: "squat", weightKg: 110, reps: 5, rpe: null }, existing)).toBe(
      true,
    );
    expect(beatsPrevious({ exercise: "squat", weightKg: 90, reps: 5, rpe: null }, existing)).toBe(
      false,
    );
  });

  it("compares only against the same exercise", () => {
    const existing = [entry({ id: "a", exercise: "deadlift", weightKg: 200, reps: 5 })];
    expect(beatsPrevious({ exercise: "squat", weightKg: 60, reps: 5, rpe: null }, existing)).toBe(
      true,
    );
  });

  it("treats an unestimatable set as never a record", () => {
    expect(beatsPrevious({ exercise: "squat", weightKg: 300, reps: 40, rpe: null }, [])).toBe(
      false,
    );
  });
});

describe("activity summaries", () => {
  it("lists distinct training days newest first", () => {
    expect(
      trainingDays([
        entry({ id: "a", performedOn: "2026-08-01" }),
        entry({ id: "b", performedOn: "2026-08-05" }),
        entry({ id: "c", performedOn: "2026-08-01" }),
      ]),
    ).toEqual(["2026-08-05", "2026-08-01"]);
  });

  it("counts sets in the last seven days inclusive of today", () => {
    const entries = [
      entry({ id: "a", performedOn: "2026-08-08" }),
      entry({ id: "b", performedOn: "2026-08-02" }),
      // Eight days back, outside the window.
      entry({ id: "c", performedOn: "2026-08-01" }),
    ];
    expect(setsThisWeek(entries, "2026-08-08")).toBe(2);
  });

  it("does not count sets dated after today", () => {
    expect(setsThisWeek([entry({ id: "a", performedOn: "2026-09-01" })], "2026-08-08")).toBe(0);
  });
});

describe("weekly consistency", () => {
  it("starts weeks on Monday whatever day is asked about", () => {
    // 2026-08-08 is a Saturday, 2026-08-03 the Monday before it.
    expect(weekStartOf("2026-08-08")).toBe("2026-08-03");
    expect(weekStartOf("2026-08-03")).toBe("2026-08-03");
    // Sunday belongs to the week that started six days earlier, not the next.
    expect(weekStartOf("2026-08-09")).toBe("2026-08-03");
    expect(weekStartOf("2026-08-10")).toBe("2026-08-10");
  });

  it("counts distinct training days per week, not sets", () => {
    const history = weeklyHistory(
      [
        entry({ id: "a", performedOn: "2026-08-03" }),
        entry({ id: "b", performedOn: "2026-08-03" }),
        entry({ id: "c", performedOn: "2026-08-05" }),
      ],
      "2026-08-08",
      3,
      2,
    );
    const current = history[history.length - 1];
    expect(current.weekStart).toBe("2026-08-03");
    expect(current.sessions).toBe(2);
  });

  it("includes weeks with no training rather than hiding them", () => {
    const history = weeklyHistory(
      [entry({ id: "a", performedOn: "2026-08-03" })],
      "2026-08-08",
      3,
      4,
    );
    expect(history).toHaveLength(4);
    expect(history.filter((w) => w.sessions === 0)).toHaveLength(3);
  });

  it("counts consecutive weeks that hit the target", () => {
    const entries = [
      // Three weeks running with three sessions each.
      ...["2026-07-20", "2026-07-22", "2026-07-24"].map((d, i) =>
        entry({ id: `a${i}`, performedOn: d }),
      ),
      ...["2026-07-27", "2026-07-29", "2026-07-31"].map((d, i) =>
        entry({ id: `b${i}`, performedOn: d }),
      ),
      ...["2026-08-03", "2026-08-05", "2026-08-07"].map((d, i) =>
        entry({ id: `c${i}`, performedOn: d }),
      ),
    ];
    const history = weeklyHistory(entries, "2026-08-08", 3, 6);
    expect(weeksOnTarget(history)).toBe(3);
  });

  it("does not break the run for a week still in progress", () => {
    // Last week hit the target; this week has one session so far and is not
    // over, so the run should still read as 1 rather than 0.
    const entries = [
      ...["2026-07-27", "2026-07-29", "2026-07-31"].map((d, i) =>
        entry({ id: `b${i}`, performedOn: d }),
      ),
      entry({ id: "c", performedOn: "2026-08-04" }),
    ];
    const history = weeklyHistory(entries, "2026-08-08", 3, 4);
    expect(history[history.length - 1].inProgress).toBe(true);
    expect(weeksOnTarget(history)).toBe(1);
  });

  it("counts the current week once it has already hit the target", () => {
    const entries = ["2026-08-03", "2026-08-05", "2026-08-07"].map((d, i) =>
      entry({ id: `c${i}`, performedOn: d }),
    );
    const history = weeklyHistory(entries, "2026-08-08", 3, 4);
    expect(weeksOnTarget(history)).toBe(1);
  });

  it("breaks the run on a completed week that missed", () => {
    const entries = [
      ...["2026-07-20", "2026-07-22", "2026-07-24"].map((d, i) =>
        entry({ id: `a${i}`, performedOn: d }),
      ),
      // Nothing at all the week of 2026-07-27, which is over.
      ...["2026-08-03", "2026-08-05", "2026-08-07"].map((d, i) =>
        entry({ id: `c${i}`, performedOn: d }),
      ),
    ];
    const history = weeklyHistory(entries, "2026-08-08", 3, 6);
    expect(weeksOnTarget(history)).toBe(1);
  });

  it("returns zero for an empty log", () => {
    expect(weeksOnTarget(weeklyHistory([], "2026-08-08", 3, 4))).toBe(0);
  });
});

describe("input guards", () => {
  it("recognises only the known exercises", () => {
    expect(isExerciseId("squat")).toBe(true);
    expect(isExerciseId("hip_thrust")).toBe(true);
    expect(isExerciseId("curls")).toBe(false);
    expect(isExerciseId("")).toBe(false);
    // The check constraint in the migration lists exactly these, so a value
    // this accepts but the database rejects would be a runtime error.
    expect(isExerciseId("squat; drop table")).toBe(false);
  });

  it("labels every known exercise", () => {
    expect(exerciseLabel("squat")).toBe("Back squat");
    expect(exerciseLabel("unknown")).toBe("unknown");
  });

  it("accepts real past dates and rejects everything else", () => {
    expect(isValidLogDate("2026-08-01", "2026-08-08")).toBe(true);
    expect(isValidLogDate("2026-08-08", "2026-08-08")).toBe(true);
    expect(isValidLogDate("2026-08-09", "2026-08-08")).toBe(false);
    expect(isValidLogDate("not-a-date", "2026-08-08")).toBe(false);
    expect(isValidLogDate("2026-8-1", "2026-08-08")).toBe(false);
    // Rolls over into March in engines that accept it, so it must be rejected.
    expect(isValidLogDate("2026-02-31", "2026-08-08")).toBe(false);
  });
});
