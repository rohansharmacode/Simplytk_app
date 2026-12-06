
import { paperStates, tallyPaper } from "../oa/paper-run";

type Answer = "true" | "false" | "cannot_say";
type Tab = "income" | "costs";

const problems: { answer: Answer; tab: Tab; id: number }[] = [
  { id: 0, answer: "true", tab: "income" },
  { id: 1, answer: "false", tab: "costs" },
  { id: 2, answer: "cannot_say", tab: "income" },
  { id: 3, answer: "true", tab: "costs" },
];

describe("paper runs", () => {
  it("marks the answer left on each statement and lists what was missed", () => {
    const tally = tallyPaper<(typeof problems)[number], Answer, Tab>(
      problems,
      ["true", "true", null, "true"],
      ["income", "income", "income", "costs"],
    );
    expect(tally.correct).toBe(2);
    expect(tally.wrong).toBe(1);
    expect(tally.blank).toBe(1);
    // The right tab was open for the first and last answers; the blank has none.
    expect(tally.onTab).toBe(2);
    expect(tally.review.map((item) => item.problem.id)).toEqual([1, 2]);
    expect(tally.review[0]).toMatchObject({ picked: "true", openTab: "income" });
    expect(tally.review[1]).toMatchObject({ picked: null, openTab: null });
  });

  it("treats a paper with nothing answered as all blank", () => {
    const tally = tallyPaper<(typeof problems)[number], Answer, Tab>(problems, [], []);
    expect(tally).toMatchObject({ correct: 0, wrong: 0, blank: 4, onTab: 0 });
    expect(tally.review).toHaveLength(4);
  });

  it("shows a statement as skipped only once it has been left unanswered", () => {
    expect(paperStates(["true", null, null, null], [true, true, true, false], 2)).toEqual([
      "answered",
      "skipped",
      "unseen",
      "unseen",
    ]);
  });
});
