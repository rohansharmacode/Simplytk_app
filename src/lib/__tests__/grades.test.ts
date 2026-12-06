import {
  classify,
  moduleAverage,
  moduleProgress,
  onTrackLine,
  overallSummary,
  parseBook,
  weightsProblem,
  WEIGHT_TEMPLATES,
  yearAverage,
  yearSummaries,
  type GradeBook,
  type Module,
} from "../grades";

function module(year: number, marks: [number, number | null][], credits = 15): Module {
  return {
    id: `${year}-${marks.map(([w]) => w).join("-")}-${credits}`,
    name: "Module",
    year,
    semester: 1,
    credits,
    assessments: marks.map(([weight, mark], index) => ({
      id: String(index),
      name: `A${index}`,
      weight,
      mark,
    })),
  };
}

describe("grades", () => {
  it("classifies on the UK bands", () => {
    expect(classify(72)).toBe("first");
    expect(classify(70)).toBe("first");
    expect(classify(69.9)).toBe("upper_second");
    expect(classify(60)).toBe("upper_second");
    expect(classify(55)).toBe("lower_second");
    expect(classify(45)).toBe("third");
    expect(classify(39)).toBe("below");
  });

  it("checks the year weights add up", () => {
    for (const template of WEIGHT_TEMPLATES) expect(weightsProblem(template.weights)).toBeNull();
    expect(weightsProblem([10, 30, 50])).toBe("The years add up to 90%, not 100%.");
    expect(weightsProblem([])).toBe("Add at least one year.");
    expect(weightsProblem([120, -20])).toBe("Each year's weight is a percentage from 0 to 100.");
  });

  it("averages a module over the marks that are in", () => {
    expect(
      moduleAverage(
        module(1, [
          [30, 80],
          [70, null],
        ]),
      )).toBe(80);
    expect(
      moduleAverage(
        module(1, [
          [30, 80],
          [70, 60],
        ]),
      )).toBe(66);
    expect(moduleAverage(module(1, [[100, null]]))).toBeNull();
    expect(
      moduleProgress(
        module(1, [
          [30, 80],
          [70, null],
        ]),
      )).toBe(30);
  });

  it("weights a year by credits and the degree by year", () => {
    const modules = [
      module(2, [[100, 72]], 15),
      module(2, [[100, 64]], 15),
      module(2, [[100, 68]], 30),
      module(3, [[100, null]]),
    ];
    expect(yearAverage(modules, 2)).toBe(68);
    expect(yearAverage(modules, 3)).toBeNull();
    const book: GradeBook = { weights: [10, 30, 60], target: "upper_second", modules };
    const summary = overallSummary(book);
    expect(summary.average).toBe(68);
    expect(summary.classification).toBe("upper_second");
    expect(summary.weightDone).toBe(30);
    // 60 x 100 = 6000 needed; 30 x 68 = 2040 in; 3960 / 70 remaining.
    expect(summary.neededForTarget).toBeCloseTo(3960 / 70, 5);
    expect(yearSummaries(book).map((y) => [y.year, y.marked])).toEqual([
      [1, 0],
      [2, 3],
      [3, 0],
    ]);
  });

  it("says where the degree stands", () => {
    const empty: GradeBook = { weights: [10, 30, 60], target: "upper_second", modules: [] };
    expect(onTrackLine(empty)).toBe("Add a mark and the classification shows here.");
    const onTrack: GradeBook = {
      weights: [10, 30, 60],
      target: "upper_second",
      modules: [module(1, [[100, 68]]), module(2, [[100, 69]])],
    };
    expect(onTrackLine(onTrack)).toMatch(
      /^On track for a 2:1: 68\.8% so far, 55% needed across the rest\.$/,
    );
    const short: GradeBook = { ...onTrack, target: "first" };
    expect(onTrackLine(short)).toMatch(
      /^Short of a First: 68\.8% so far, 71% needed across the rest\.$/,
    );
    const done: GradeBook = {
      weights: [0, 50, 50],
      target: "upper_second",
      modules: [module(2, [[100, 65]]), module(3, [[100, 63]])],
    };
    expect(onTrackLine(done)).toBe("64.0%: a 2:1, and it is in the bag.");
    const hopeless: GradeBook = {
      weights: [0, 50, 50],
      target: "first",
      modules: [module(2, [[100, 30]])],
    };
    expect(onTrackLine(hopeless)).toContain("out of reach");
  });

  it("parses a stored book defensively", () => {
    const book = parseBook({
      weights: [0, 50, "x"],
      target: "first",
      modules: [
        {
          name: "Econometrics",
          year: 2,
          semester: 1,
          credits: 15,
          assessments: [{ name: "Exam", weight: 70, mark: 164 }, { bad: true }],
        },
        null,
      ],
    });
    expect(book.weights).toEqual([0, 50, 0]);
    expect(book.target).toBe("first");
    expect(book.modules).toHaveLength(1);
    expect(book.modules[0].assessments[0].mark).toBe(100);
    expect(book.modules[0].assessments[1].weight).toBe(0);
    expect(parseBook(null).weights).toEqual([10, 30, 60]);
  });
});
