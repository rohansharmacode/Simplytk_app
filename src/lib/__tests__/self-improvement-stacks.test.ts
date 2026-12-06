
import {
  assertValidNote,
  barSpan,
  cleanBlock,
  cleanLine,
  daysBetween,
  daysOn,
  durationLabel,
  isItemStatus,
  isOn,
  isStackKind,
  isValidItemName,
  isValidRating,
  isValidStackName,
  itemsByStatus,
  JUDGE_AFTER_OPTIONS,
  judgeAfterLabel,
  MAX_NOTE_BODY,
  MAX_STACK_NAME,
  normaliseJudgeAfter,
  OVERLAP_DAYS,
  ratingLabel,
  reviewsFor,
  STACK_KIND_INFO,
  STACK_KINDS,
  startedTogether,
  statusEventLabel,
  summariseItem,
  TIMELINE_DAYS,
  timelineFor,
  trendOf,
  type StackItem,
  type StackNote,
  type StackReview,
} from "../self-improvement/stacks";

const item = (over: Partial<StackItem> = {}): StackItem => ({
  id: "i1",
  stackId: "s1",
  name: "Creatine",
  detail: "5g, mornings",
  expectation: "Heavier top sets by week four",
  startedOn: "2026-08-01",
  stoppedOn: null,
  status: "trying",
  judgeAfterDays: 28,
  sortOrder: 0,
  createdAt: "2026-08-01T08:00:00Z",
  updatedAt: "2026-08-01T08:00:00Z",
  ...over,
});

const review = (over: Partial<StackReview> = {}): StackReview => ({
  itemId: "i1",
  day: "2026-08-08",
  rating: 3,
  note: "",
  createdAt: "2026-08-08T20:00:00Z",
  ...over,
});

const note = (over: Partial<StackNote> = {}): StackNote => ({
  id: "n1",
  stackId: "s1",
  itemId: null,
  day: "2026-08-02",
  kind: "note",
  body: "Started the stack properly this week.",
  createdAt: "2026-08-02T20:00:00Z",
  ...over,
});

describe("names and fields", () => {
  it("collapses whitespace in one line fields without touching the words", () => {
    expect(cleanLine("  Vitamin   D\n3000iu ")).toBe("Vitamin D 3000iu");
    expect(isValidStackName("   ")).toBe(false);
    expect(isValidStackName("Skincare")).toBe(true);
    expect(isValidStackName("x".repeat(MAX_STACK_NAME + 1))).toBe(false);
    expect(isValidItemName("Tretinoin 0.025%")).toBe(true);
  });

  it("keeps the line breaks inside a note and trims only the end", () => {
    expect(cleanBlock("one\n\ntwo\n  ")).toBe("one\n\ntwo");
  });

  it("rejects an empty or oversized note with a message meant for the screen", () => {
    expect(() => assertValidNote("   ")).toThrow("Write something first.");
    expect(() => assertValidNote("x".repeat(MAX_NOTE_BODY + 1))).toThrow("too long");
    expect(assertValidNote("Felt sharper by Thursday.\n")).toBe("Felt sharper by Thursday.");
  });

  it("knows its own enums", () => {
    expect(isStackKind("skincare")).toBe(true);
    expect(isStackKind("medication")).toBe(false);
    expect(isItemStatus("dropped")).toBe(true);
    expect(isItemStatus("deleted")).toBe(false);
    expect(isValidRating(5)).toBe(true);
    expect(isValidRating(0)).toBe(false);
    expect(isValidRating(3.5)).toBe(false);
    expect(ratingLabel(null)).toBe("Not rated");
    expect(ratingLabel(5)).toBe("Clearly helping");
  });

  it("gives every kind a default trial length that is on the menu", () => {
    for (const kind of STACK_KINDS) {
      expect(JUDGE_AFTER_OPTIONS).toContain(STACK_KIND_INFO[kind].judgeAfterDays);
    }
  });

  it("defaults supplements and skincare to eight weeks", () => {
    // Most people give up on a supplement at three to four weeks, before
    // vitamin D or omega-3 can have done anything, and the AAD says six to
    // eight weeks before judging an acne product.
    expect(STACK_KIND_INFO.supplements.judgeAfterDays).toBe(56);
    expect(STACK_KIND_INFO.skincare.judgeAfterDays).toBe(56);
  });

  it("clamps a trial length into the range the table accepts", () => {
    expect(normaliseJudgeAfter(3, 28)).toBe(7);
    expect(normaliseJudgeAfter(400, 28)).toBe(182);
    expect(normaliseJudgeAfter(Number.NaN, 28)).toBe(28);
    expect(judgeAfterLabel(7)).toBe("A week");
    expect(judgeAfterLabel(56)).toBe("8 weeks");
    expect(judgeAfterLabel(10)).toBe("10 days");
  });
});

describe("how long something has been on", () => {
  it("counts the start day as day one", () => {
    expect(daysBetween("2026-08-01", "2026-08-08")).toBe(7);
    expect(daysOn(item(), "2026-08-01")).toBe(1);
    expect(daysOn(item(), "2026-08-28")).toBe(28);
  });

  it("stops counting at the day it was stopped", () => {
    const dropped = item({ stoppedOn: "2026-08-10", status: "dropped" });
    expect(daysOn(dropped, "2026-09-30")).toBe(10);
  });

  it("reads zero rather than negative for something starting tomorrow", () => {
    expect(daysOn(item({ startedOn: "2026-08-02" }), "2026-08-01")).toBe(0);
  });

  it("labels durations the way a person would say them", () => {
    expect(durationLabel(1)).toBe("1 day");
    expect(durationLabel(13)).toBe("13 days");
    expect(durationLabel(14)).toBe("2 weeks");
    expect(durationLabel(89)).toBe("12 weeks");
    expect(durationLabel(90)).toBe("3 months");
  });
});

describe("the verdict", () => {
  it("is not asked for before the trial length has passed", () => {
    const summary = summariseItem(item(), [], "2026-08-20");
    expect(summary.dueVerdict).toBe(false);
    expect(summary.daysUntilDue).toBe(8);
  });

  it("is asked for once the trial length has passed and the item is still trying", () => {
    const summary = summariseItem(item(), [], "2026-08-28");
    expect(summary.dueVerdict).toBe(true);
    expect(summary.daysUntilDue).toBe(0);
  });

  it("is not asked for again once a verdict exists", () => {
    expect(summariseItem(item({ status: "keeping" }), [], "2026-09-30").dueVerdict).toBe(false);
    expect(summariseItem(item({ status: "dropped" }), [], "2026-09-30").dueVerdict).toBe(false);
  });

  it("carries the latest rating and how long since it was given", () => {
    const reviews = [
      review({ day: "2026-08-05", rating: 2 }),
      review({ day: "2026-08-12", rating: 4 }),
    ];
    const summary = summariseItem(item(), reviews, "2026-08-15");
    expect(summary.reviewCount).toBe(2);
    expect(summary.lastRating).toBe(4);
    expect(summary.lastReviewDay).toBe("2026-08-12");
    expect(summary.daysSinceReview).toBe(3);
    expect(summary.recentRatings).toEqual([2, 4]);
  });

  it("counts days since the start when nothing has been reviewed", () => {
    expect(summariseItem(item(), [], "2026-08-05").daysSinceReview).toBe(4);
  });

  it("sorts reviews oldest first whatever order they arrived in", () => {
    const reviews = [
      review({ day: "2026-08-12" }),
      review({ day: "2026-08-05" }),
      review({ itemId: "other", day: "2026-08-01" }),
    ];
    expect(reviewsFor(reviews, "i1").map((entry) => entry.day)).toEqual([
      "2026-08-05",
      "2026-08-12",
    ]);
  });
});

describe("trend", () => {
  it("says nothing on fewer than four ratings", () => {
    // Three ratings of "hard to say" and one "some benefit" is not a trend,
    // and a tool that calls it one teaches people to over-read noise.
    expect(trendOf([3, 3, 4])).toBeNull();
  });

  it("needs a move of half a point to call a direction", () => {
    expect(trendOf([3, 3, 3, 3])).toBe("flat");
    expect(trendOf([2, 2, 2, 3, 3, 3])).toBe("up");
    expect(trendOf([4, 4, 4, 3, 3, 3])).toBe("down");
    expect(trendOf([3, 3, 3, 3, 3, 4])).toBe("flat");
  });

  it("compares the last three against whatever came before when there are fewer than six", () => {
    expect(trendOf([2, 4, 4, 4])).toBe("up");
  });
});

describe("one thing at a time", () => {
  it("names pairs of live items started within a fortnight of each other", () => {
    const items = [
      item({ id: "a", name: "Retinoid", startedOn: "2026-08-01" }),
      item({ id: "b", name: "Moisturiser", startedOn: "2026-08-10" }),
      item({ id: "c", name: "SPF", startedOn: "2026-05-01" }),
    ];
    const pairs = startedTogether(items);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("ignores items that are no longer on", () => {
    const items = [
      item({ id: "a", startedOn: "2026-08-01" }),
      item({ id: "b", startedOn: "2026-08-03", status: "dropped", stoppedOn: "2026-08-20" }),
    ];
    expect(startedTogether(items)).toEqual([]);
  });

  it("treats exactly a fortnight apart as together and a day more as separate", () => {
    const base = item({ id: "a", startedOn: "2026-08-01" });
    expect(
      startedTogether([base, item({ id: "b", startedOn: `2026-08-${1 + OVERLAP_DAYS}` })]),
    ).toHaveLength(1);
    expect(
      startedTogether([base, item({ id: "b", startedOn: `2026-08-${2 + OVERLAP_DAYS}` })]),
    ).toHaveLength(0);
  });
});

describe("grouping and the log", () => {
  it("groups items by status in their own order", () => {
    const groups = itemsByStatus([
      item({ id: "b", sortOrder: 1 }),
      item({ id: "a", sortOrder: 0 }),
      item({ id: "c", status: "dropped" }),
    ]);
    expect(groups.trying.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(groups.dropped.map((entry) => entry.id)).toEqual(["c"]);
    expect(groups.keeping).toEqual([]);
  });

  it("merges reviews and notes for one stack, newest first", () => {
    const items = [item({ id: "i1", stackId: "s1" }), item({ id: "i2", stackId: "s2" })];
    const reviews = [
      review({ itemId: "i1", day: "2026-08-08" }),
      review({ itemId: "i2", day: "2026-08-09" }),
    ];
    const notes = [
      note({ id: "n1", stackId: "s1", day: "2026-08-02" }),
      note({ id: "n2", stackId: "s1", day: "2026-08-08", createdAt: "2026-08-08T21:00:00Z" }),
      note({ id: "n3", stackId: "s2", day: "2026-08-10" }),
    ];
    const timeline = timelineFor("s1", items, reviews, notes);
    expect(timeline.map((entry) => entry.key)).toEqual([
      "note-n2",
      "review-i1-2026-08-08",
      "note-n1",
    ]);
  });

  it("is bounded", () => {
    const notes = Array.from({ length: 80 }, (_, index) =>
      note({ id: `n${index}`, day: "2026-08-02" }),
    );
    expect(timelineFor("s1", [], [], notes, 50)).toHaveLength(50);
  });

  it("labels status changes in plain words", () => {
    expect(statusEventLabel("started")).toBe("Started");
    expect(statusEventLabel("dropped")).toBe("Dropped");
    expect(statusEventLabel("trying")).toBe("Back to trying");
    expect(statusEventLabel("note")).toBe("Note");
    expect(isOn("paused")).toBe(false);
    expect(isOn("keeping")).toBe(true);
  });
});

describe("the bar timeline", () => {
  const today = "2026-09-30";

  it("runs an item that is still on into the right edge", () => {
    const span = barSpan(item({ startedOn: "2026-09-01" }), today);
    expect(span).not.toBeNull();
    expect(span!.open).toBe(true);
    expect(span!.start + span!.width).toBeCloseTo(100, 5);
    // Thirty days of an 84 day window.
    expect(span!.width).toBeCloseTo((30 / TIMELINE_DAYS) * 100, 5);
  });

  it("clips a start before the window to the left edge", () => {
    const span = barSpan(item({ startedOn: "2025-01-01" }), today);
    expect(span!.start).toBe(0);
    expect(span!.width).toBeCloseTo(100, 5);
  });

  it("ends a dropped item at the day it stopped", () => {
    const span = barSpan(
      item({ startedOn: "2026-09-01", stoppedOn: "2026-09-10", status: "dropped" }),
      today,
    );
    expect(span!.open).toBe(false);
    expect(span!.width).toBeCloseTo((10 / TIMELINE_DAYS) * 100, 5);
  });

  it("is absent for something that was over before the window began", () => {
    expect(
      barSpan(item({ startedOn: "2026-01-01", stoppedOn: "2026-02-01", status: "dropped" }), today),
    ).toBeNull();
  });

  it("is absent for something that starts tomorrow", () => {
    expect(barSpan(item({ startedOn: "2026-10-01" }), today)).toBeNull();
  });
});
