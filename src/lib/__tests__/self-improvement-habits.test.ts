
import {
  assertLoggableDay,
  isRealDay,
  localDayKey,
  recentDays,
  shiftDay,
  utcDayKey,
} from "../self-improvement/day";
import {
  bandFor,
  bestStreak,
  cleanHabitName,
  consistency,
  consistencyWindow,
  countInWindow,
  currentStreak,
  daysFromMask,
  expectedDays,
  groupByCategory,
  isPlannedDay,
  isValidHabitName,
  maskFromDays,
  monthGrid,
  nextDayStatus,
  normaliseLinkedCount,
  normaliseTarget,
  normaliseWeight,
  plannedDaysPerWeek,
  scheduleLabel,
  summariseAll,
  summariseHabit,
  targetLabel,
  weeksOnTarget,
  weekStrip,
  weightedScore,
  type HabitWithDays,
} from "../self-improvement/habits";

const days = (...list: string[]) => new Set(list);

const habit = (over: Partial<HabitWithDays> = {}): HabitWithDays => ({
  id: "h1",
  name: "Read ten pages",
  targetPerWeek: 7,
  category: "mind",
  weight: 2,
  scheduleMask: 0,
  linkedSource: null,
  linkedCount: 1,
  sortOrder: 0,
  archivedAt: null,
  createdAt: "2026-07-01T00:00:00Z",
  days: [],
  skipped: [],
  linkedToday: null,
  ...over,
});

/** Every day in the last `count` days ending at `today`, except the offsets listed. */
const everyDay = (today: string, count: number, except: number[] = []): string[] => {
  const out: string[] = [];
  for (let offset = 0; offset < count; offset += 1) {
    if (except.includes(offset)) continue;
    out.push(shiftDay(today, -offset));
  }
  return out;
};

describe("the day the log runs on", () => {
  it("reads the local calendar day, not the UTC one", () => {
    // The bug this exists to prevent: a British student writing at 00:30 on a
    // June night is on UTC 23:30 the day before, and filing that entry under
    // yesterday is how a diary loses somebody's trust.
    const justAfterMidnightInLondon = new Date("2026-06-15T23:30:00Z");
    expect(utcDayKey(justAfterMidnightInLondon)).toBe("2026-06-15");
    // localDayKey reads the runtime's own zone, so the assertion that holds
    // everywhere is that it agrees with the local calendar fields.
    const local = localDayKey(justAfterMidnightInLondon);
    expect(local).toBe(
      `${justAfterMidnightInLondon.getFullYear()}-${String(justAfterMidnightInLondon.getMonth() + 1).padStart(2, "0")}-${String(justAfterMidnightInLondon.getDate()).padStart(2, "0")}`,
    );
  });

  it("rejects things that are shaped like a date but are not one", () => {
    expect(isRealDay("2026-02-31")).toBe(false);
    expect(isRealDay("2026-99-99")).toBe(false);
    expect(isRealDay("15-06-2026")).toBe(false);
    expect(isRealDay("2026-06-15")).toBe(true);
  });

  it("accepts any real timezone's today and refuses the day after that", () => {
    const window = { utcToday: "2026-06-15", backDays: 14 };
    // UTC+14 is already on the 16th when UTC is on the 15th, so both pass.
    expect(assertLoggableDay("2026-06-16", window)).toBe("2026-06-16");
    expect(assertLoggableDay("2026-06-14", window)).toBe("2026-06-14");
    expect(() => assertLoggableDay("2026-06-17", window)).toThrow(/has not happened yet/);
  });

  it("refuses a day older than the backfill window", () => {
    const window = { utcToday: "2026-06-15", backDays: 14 };
    expect(assertLoggableDay("2026-06-01", window)).toBe("2026-06-01");
    expect(() => assertLoggableDay("2026-05-31", window)).toThrow(/too far back/);
  });

  it("walks days without tripping over a month end", () => {
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(recentDays("2026-03-02", 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
  });
});

describe("streaks", () => {
  it("stays alive through today when today is not done yet", () => {
    // Somebody who did it yesterday and has not done it today still has their
    // streak. Showing zero at exactly the moment the nudge is worth the most
    // is what makes people give up on a tracker.
    expect(currentStreak(days("2026-08-18", "2026-08-19", "2026-08-20"), "2026-08-21")).toBe(3);
  });

  it("counts today when today is done", () => {
    expect(currentStreak(days("2026-08-20", "2026-08-21"), "2026-08-21")).toBe(2);
  });

  it("is zero once two days have gone by", () => {
    expect(currentStreak(days("2026-08-18", "2026-08-19"), "2026-08-21")).toBe(0);
  });

  it("steps over a skipped day instead of breaking", () => {
    // Ill on the 19th, back on the 20th. That is a four day streak with a
    // sick day in it, not two streaks of two.
    const done = days("2026-08-17", "2026-08-18", "2026-08-20", "2026-08-21");
    expect(currentStreak(done, "2026-08-21", days("2026-08-19"))).toBe(4);
    expect(bestStreak(done, days("2026-08-19"))).toBe(4);
    // Without the skip the same ticks are two short runs.
    expect(currentStreak(done, "2026-08-21")).toBe(2);
    expect(bestStreak(done)).toBe(2);
  });

  it("counts planned days only on a rota", () => {
    // Mon, Wed, Fri: 2026-08-17 is a Monday. Done Mon, Wed, Fri, Mon.
    const mask = maskFromDays([1, 3, 5]);
    const done = days("2026-08-17", "2026-08-19", "2026-08-21", "2026-08-24");
    // Tuesday the 25th: yesterday's Monday was done, so the run is alive.
    expect(currentStreak(done, "2026-08-25", new Set(), mask)).toBe(4);
    expect(bestStreak(done, new Set(), mask)).toBe(4);
  });

  it("reports the longest run ever recorded", () => {
    const set = days(
      "2026-08-01",
      "2026-08-02",
      "2026-08-03",
      "2026-08-04",
      "2026-08-10",
      "2026-08-11",
    );
    expect(bestStreak(set)).toBe(4);
    expect(bestStreak(new Set())).toBe(0);
  });
});

describe("consistency, which is the number that leads", () => {
  it("does not punish a single missed day the way a streak does", () => {
    // The point of the page in one test. 29 of the last 30 days is a habit
    // that has formed, and a tracker whose headline said zero would be lying.
    const set = new Set(everyDay("2026-08-21", 30, [1]));
    expect(consistency(set, "2026-08-21", 7)).toBe(97);
    expect(currentStreak(set, "2026-08-21")).toBe(1);
  });

  it("scores a four-times-a-week habit out of four, not out of seven", () => {
    // Four every week for four weeks is a habit kept, not 57% of one.
    const set = new Set<string>();
    for (let week = 0; week < 5; week += 1) {
      for (const day of [0, 1, 2, 3]) {
        set.add(shiftDay("2026-08-21", -(week * 7 + day)));
      }
    }
    expect(consistency(set, "2026-08-21", 4)).toBe(100);
    // The same behaviour judged as a daily habit is a much worse number, which
    // is exactly the mislabelling the weekly target exists to prevent.
    expect(consistency(set, "2026-08-21", 7)).toBeLessThan(65);
  });

  it("never reads above 100 for doing extra", () => {
    const set = new Set(everyDay("2026-08-21", 30));
    expect(consistency(set, "2026-08-21", 3)).toBe(100);
  });

  it("leaves skipped days out of both sides", () => {
    // A week in bed, then every day kept. Being ill is not the same as
    // forgetting, and the number should say so.
    const today = "2026-08-21";
    const done = new Set(everyDay(today, 23));
    const skipped = new Set(everyDay(today, 30).slice(23));
    expect(consistency(done, today, 7, skipped)).toBe(100);
    expect(consistency(done, today, 7)).toBe(77);
  });

  it("scores a rota against its planned days", () => {
    // Mon, Wed, Fri kept every week for the window, nothing else.
    const mask = maskFromDays([1, 3, 5]);
    const today = "2026-08-21"; // a Friday
    const done = new Set(everyDay(today, 30).filter((day) => isPlannedDay(mask, day)));
    expect(consistency(done, today, 3, new Set(), mask)).toBe(100);
    // Judged as a plain daily habit the same ticks look like 43%.
    expect(consistency(done, today, 7)).toBeLessThan(50);
  });

  it("counts only the window asked for, inclusive at both ends", () => {
    // A seven day window ending on the 21st starts on the 15th, so the 15th is
    // in it and the 14th is not. Off by one here would quietly change every
    // consistency figure on the page.
    const set = days("2026-08-21", "2026-08-15", "2026-08-14", "2026-07-01");
    expect(countInWindow(set, "2026-08-21", 7)).toBe(2);
    expect(countInWindow(set, "2026-08-21", 30)).toBe(3);
    expect(countInWindow(set, "2026-08-21", 1)).toBe(1);
  });
});

describe("a habit younger than the window", () => {
  it("is measured since it started, not against days before it existed", () => {
    // Added on the 19th and kept every day since. Scored against 30 days this
    // read 10% on the 21st, which told somebody doing everything right that
    // they were failing.
    const young = habit({
      createdAt: "2026-08-19T09:00:00Z",
      days: ["2026-08-19", "2026-08-20", "2026-08-21"],
    });
    expect(consistencyWindow(young, "2026-08-21")).toBe(3);
    const summary = summariseHabit(young, "2026-08-21");
    expect(summary.consistency).toBe(100);
    expect(summary.consistencyDays).toBe(3);
  });

  it("does not scold the first week against days before the habit existed", () => {
    // Added today and ticked today. Scored against a full week this read
    // "1 of 7 this week, 14%, Rough week" on both the tracker and the
    // dashboard card, which is the worst possible first impression.
    const fresh = habit({ createdAt: "2026-08-21T09:00:00Z", days: ["2026-08-21"] });
    const summary = summariseHabit(fresh, "2026-08-21");
    expect(summary.weekRatio).toBe(1);
    expect(summary.onTarget).toBe(true);
    expect(summary.targetThisWeek).toBe(1);
    expect(summariseAll([fresh], "2026-08-21").week).toBe(100);
  });

  it("still owes today when a first-day habit is not yet ticked", () => {
    const fresh = habit({ createdAt: "2026-08-21T09:00:00Z" });
    const summary = summariseHabit(fresh, "2026-08-21");
    expect(summary.weekRatio).toBe(0);
    expect(summary.onTarget).toBe(false);
    expect(summary.targetThisWeek).toBe(1);
  });

  it("opens the window at a backfilled tick before the creation day", () => {
    const young = habit({ createdAt: "2026-08-19T09:00:00Z", days: ["2026-08-15"] });
    expect(consistencyWindow(young, "2026-08-21")).toBe(7);
  });

  it("settles at thirty days for an old habit", () => {
    expect(consistencyWindow(habit(), "2026-08-21")).toBe(30);
  });
});

describe("weekly targets", () => {
  it("does not drop to zero on the Monday of a good run", () => {
    // Four weeks of hitting four, and nothing yet in the week in progress.
    const set = new Set<string>();
    for (let week = 1; week <= 4; week += 1) {
      for (const day of [0, 1, 2, 3]) set.add(shiftDay("2026-08-21", -(week * 7 + day)));
    }
    expect(countInWindow(set, "2026-08-21", 7)).toBe(0);
    expect(weeksOnTarget(set, "2026-08-21", 4)).toBe(4);
  });

  it("owes less in a week with skipped days", () => {
    // Four a week, two days away: the week owes four sevenths less.
    const skipped = days("2026-08-20", "2026-08-21");
    expect(expectedDays(skipped, 0, 4, "2026-08-21", 7)).toBeCloseTo((5 * 4) / 7);
    expect(expectedDays(new Set(), 0, 4, "2026-08-21", 7)).toBe(4);
  });

  it("clamps a target to something the table accepts", () => {
    expect(normaliseTarget(0)).toBe(1);
    expect(normaliseTarget(12)).toBe(7);
    expect(normaliseTarget(Number.NaN)).toBe(7);
  });

  it("labels the target the way the page reads it", () => {
    expect(targetLabel(7)).toBe("Every day");
    expect(targetLabel(1)).toBe("Once a week");
    expect(targetLabel(4)).toBe("4 days a week");
    expect(targetLabel(3, maskFromDays([1, 3, 5]))).toBe("Mon, Wed, Fri");
  });
});

describe("rotas", () => {
  it("round trips a set of weekdays through the mask", () => {
    const mask = maskFromDays([1, 3, 5]);
    expect(daysFromMask(mask)).toEqual([1, 3, 5]);
    expect(plannedDaysPerWeek(mask)).toBe(3);
    expect(maskFromDays([9, -1, 2])).toBe(1 << 2);
  });

  it("lists days Monday first and names the common shapes", () => {
    expect(daysFromMask(maskFromDays([0, 6]))).toEqual([6, 0]);
    expect(scheduleLabel(maskFromDays([1, 2, 3, 4, 5]))).toBe("Weekdays");
    expect(scheduleLabel(maskFromDays([6, 0]))).toBe("Weekends");
    expect(scheduleLabel(127)).toBe("Every day");
    expect(scheduleLabel(maskFromDays([2, 4]))).toBe("Tue, Thu");
  });

  it("plans every day when there is no rota", () => {
    expect(isPlannedDay(0, "2026-08-21")).toBe(true);
    // 2026-08-21 is a Friday.
    expect(isPlannedDay(maskFromDays([5]), "2026-08-21")).toBe(true);
    expect(isPlannedDay(maskFromDays([1]), "2026-08-21")).toBe(false);
  });
});

describe("the week strip and the month grid", () => {
  it("is seven days ending today, oldest first, with a status on each", () => {
    const strip = weekStrip(days("2026-08-21", "2026-08-19"), "2026-08-21", days("2026-08-20"));
    expect(strip).toHaveLength(7);
    expect(strip[0].day).toBe("2026-08-15");
    expect(strip[6].isToday).toBe(true);
    expect(strip[6].status).toBe("done");
    expect(strip[5].status).toBe("skipped");
    expect(strip[4].status).toBe("done");
    expect(strip[3].status).toBe("none");
    expect(strip.every((entry) => entry.editable)).toBe(true);
  });

  it("marks a rota's off days as unplanned", () => {
    const strip = weekStrip(new Set(), "2026-08-21", new Set(), maskFromDays([1, 3, 5]));
    // Sat 15 to Fri 21: planned on Mon 17, Wed 19, Fri 21.
    expect(strip.map((entry) => entry.planned)).toEqual([
      false,
      false,
      true,
      false,
      true,
      false,
      true,
    ]);
  });

  it("lays out whole weeks Monday first and flags the future", () => {
    const grid = monthGrid(days("2026-08-21"), "2026-08-21");
    expect(grid).toHaveLength(5);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    // 2026-07-20 is the Monday four weeks before the week of the 21st.
    expect(grid[0][0].day).toBe("2026-07-20");
    const last = grid[4];
    expect(last[4].isToday).toBe(true);
    expect(last[4].status).toBe("done");
    expect(last[5].future).toBe(true);
    expect(last[5].editable).toBe(false);
    // Fourteen days of backfill: the 7th is editable, the 6th is not.
    const all = grid.flat();
    expect(all.find((entry) => entry.day === "2026-08-07")?.editable).toBe(true);
    expect(all.find((entry) => entry.day === "2026-08-06")?.editable).toBe(false);
  });

  it("cycles a tap through done, skipped and clear", () => {
    expect(nextDayStatus("none")).toBe("done");
    expect(nextDayStatus("done")).toBe("skipped");
    expect(nextDayStatus("skipped")).toBe("none");
  });
});

describe("habit names", () => {
  it("collapses whitespace without touching the words", () => {
    expect(cleanHabitName("  read   ten pages ")).toBe("read ten pages");
  });

  it("rejects an empty name and one past the column limit", () => {
    expect(isValidHabitName("   ")).toBe(false);
    expect(isValidHabitName("a".repeat(60))).toBe(true);
    expect(isValidHabitName("a".repeat(61))).toBe(false);
  });
});

describe("weights and linked counts", () => {
  it("clamp to what the table accepts", () => {
    expect(normaliseWeight(0)).toBe(1);
    expect(normaliseWeight(9)).toBe(3);
    expect(normaliseWeight(Number.NaN)).toBe(2);
    expect(normaliseLinkedCount(3, "applications")).toBe(3);
    expect(normaliseLinkedCount(99, "oa_prep")).toBe(20);
    // A diary has one entry a day, so the count is always one.
    expect(normaliseLinkedCount(5, "diary")).toBe(1);
    expect(normaliseLinkedCount(5, null)).toBe(1);
  });
});

describe("the summary the page renders", () => {
  it("puts every figure together for one habit", () => {
    const summary = summariseHabit(
      habit({ days: ["2026-08-21", "2026-08-20", "2026-08-19"], targetPerWeek: 3 }),
      "2026-08-21",
    );
    expect(summary.doneToday).toBe(true);
    expect(summary.doneThisWeek).toBe(3);
    expect(summary.targetThisWeek).toBe(3);
    expect(summary.onTarget).toBe(true);
    expect(summary.weekRatio).toBe(1);
    expect(summary.currentStreak).toBe(3);
    expect(summary.week).toHaveLength(7);
  });

  it("reports planned days kept on a rota", () => {
    // Mon, Wed, Fri; done Mon and Wed, Friday still open.
    const summary = summariseHabit(
      habit({
        scheduleMask: maskFromDays([1, 3, 5]),
        targetPerWeek: 3,
        days: ["2026-08-17", "2026-08-19"],
      }),
      "2026-08-21",
    );
    expect(summary.doneThisWeek).toBe(2);
    expect(summary.targetThisWeek).toBe(3);
    expect(summary.onTarget).toBe(false);
    expect(summary.weekRatio).toBeCloseTo(2 / 3);
  });
});

describe("the weighted week", () => {
  it("reproduces the worked example from the review", () => {
    // Gym weight 3, planned 4, done 3. Reading weight 2, planned 5, done 5.
    // Meditation weight 1, planned 7, done 2. (3 x 0.75 + 2 x 1 + 1 x 0.29) / 6.
    const score = weightedScore([
      { weight: 3, value: 3 / 4 },
      { weight: 2, value: 1 },
      { weight: 1, value: 2 / 7 },
    ]);
    expect(score).toBe(76);
    expect(bandFor(76).band).toBe("good");
  });

  it("grades into bands with honest names", () => {
    expect(bandFor(100).label).toBe("Excellent");
    expect(bandFor(90).band).toBe("excellent");
    expect(bandFor(89).band).toBe("good");
    expect(bandFor(70).band).toBe("good");
    expect(bandFor(69).band).toBe("getting_there");
    expect(bandFor(50).band).toBe("getting_there");
    expect(bandFor(49).band).toBe("rough");
    expect(bandFor(0).band).toBe("rough");
  });

  it("has nothing to say with no habits", () => {
    expect(weightedScore([])).toBeNull();
    const empty = summariseAll([], "2026-08-21");
    expect(empty.week).toBeNull();
    expect(empty.total).toBe(0);
  });

  it("counts what is still open today, leaving out skipped and off days", () => {
    const today = "2026-08-21"; // Friday
    const all = summariseAll(
      [
        habit({ id: "a", days: [today] }),
        habit({ id: "b", skipped: [today] }),
        habit({ id: "c" }),
        // Monday only: nothing to do on a Friday.
        habit({ id: "d", scheduleMask: maskFromDays([1]), targetPerWeek: 1 }),
      ],
      today,
    );
    expect(all.doneToday).toBe(1);
    expect(all.openToday).toBe(1);
    expect(all.total).toBe(4);
  });
});

describe("grouping", () => {
  it("keeps the category order and drops empty groups", () => {
    const groups = groupByCategory([
      habit({ id: "a", category: "mind" }),
      habit({ id: "b", category: "applications" }),
      habit({ id: "c", category: "mind" }),
    ]);
    expect(groups.map((group) => group.category)).toEqual(["applications", "mind"]);
    expect(groups[1].habits.map((item) => item.id)).toEqual(["a", "c"]);
  });
});
