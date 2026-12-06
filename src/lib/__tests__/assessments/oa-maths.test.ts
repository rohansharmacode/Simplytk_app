
import { expect } from '@/test-utils/vitest-expect';
import {
  buildOptions,
  buildTest,
  diagnoseError,
  formatRational,
  generateQuestion,
  guessExpectedValue,
  OA_TEST_MODES,
  parseAnswer,
  rational,
  rationalEquals,
  scoreTest,
  toNumber,
  type OaAnswerRecord,
  type QuestionKind,
} from "../../assessments/oa-maths";

const KINDS: QuestionKind[] = [
  "int_add",
  "int_sub",
  "int_mul",
  "int_div",
  "decimal",
  "fraction",
  "percent",
  "missing",
];

describe("parseAnswer", () => {
  it("reads integers, decimals and fractions", () => {
    expect(rationalEquals(parseAnswer("430")!, rational(430))).toBe(true);
    expect(rationalEquals(parseAnswer(" 1.21 ")!, rational(121, 100))).toBe(true);
    expect(rationalEquals(parseAnswer("3/4")!, rational(3, 4))).toBe(true);
    expect(rationalEquals(parseAnswer("6/8")!, rational(3, 4))).toBe(true);
  });

  it("rejects anything it cannot grade", () => {
    for (const bad of ["", "   ", "abc", "3/0", "1/2/3", "1e5", "--5"]) {
      expect(parseAnswer(bad)).toBeNull();
    }
  });

  it("rejects input too long to represent exactly", () => {
    expect(parseAnswer(`0.${"1".repeat(400)}`)).toBeNull();
  });
});

describe("question generation", () => {
  it("every answer round-trips through the grader", () => {
    for (const kind of KINDS) {
      for (let i = 0; i < 400; i++) {
        const q = generateQuestion(kind);
        const parsed = parseAnswer(q.display);
        expect(parsed).not.toBeNull();
        expect(rationalEquals(parsed!, q.answer)).toBe(true);
      }
    }
  });

  it("never shows a floating point artefact", () => {
    for (const kind of KINDS) {
      for (let i = 0; i < 400; i++) {
        const q = generateQuestion(kind);
        expect(q.display).not.toMatch(/\d\.\d{5,}/);
        expect(Number.isFinite(toNumber(q.answer))).toBe(true);
      }
    }
  });

  it("divides to a whole number or a short decimal, never a recurring one", () => {
    let inexact = 0;
    for (let i = 0; i < 400; i++) {
      const q = generateQuestion("int_div");
      if (q.answer.d !== 1) inexact += 1;
      // The dividend is always whole and the quotient has at most three places.
      const [dividend] = q.prompt.split(" ÷ ").map(Number);
      expect(Number.isInteger(dividend)).toBe(true);
      expect(q.display).not.toContain("/");
      expect(q.display).not.toMatch(/\.\d{4,}/);
    }
    expect(inexact).toBeGreaterThan(40);
  });

  it("asks two digit by two digit products, which the real papers do", () => {
    // The first calibration kept every multiplier to a digit, a teen or a
    // multiple of five, and students who sat the real test came back saying
    // it was much harder. The share of genuinely hard products is the guard.
    let neitherFriendly = 0;
    let bothTwoDigit = 0;
    for (let i = 0; i < 1000; i++) {
      const [a, b] = generateQuestion("int_mul").prompt.split(" × ").map(Number);
      const friendly = (x: number) => x <= 9 || (x >= 11 && x <= 19) || x % 5 === 0;
      if (!friendly(a) && !friendly(b)) neitherFriendly += 1;
      if (a >= 12 && b >= 12) bothTwoDigit += 1;
    }
    expect(neitherFriendly).toBeGreaterThan(100);
    expect(bothTwoDigit).toBeGreaterThan(400);
  });

  it("lets subtraction go negative and offers the sign slip as an option", () => {
    let negative = 0;
    for (let i = 0; i < 600 && negative < 20; i++) {
      const q = generateQuestion("int_sub");
      if (q.answer.n >= 0) continue;
      negative += 1;
      expect(q.display.startsWith("-")).toBe(true);
      const withOptions = buildOptions(q);
      expect(withOptions.options).toContain(String(-q.answer.n));
      expect(withOptions.options![withOptions.correctIndex!]).toBe(q.display);
    }
    expect(negative).toBe(20);
  });

  it("covers conversions both ways and fractions of whole numbers", () => {
    const seen = { toDecimal: 0, toFraction: 0, ofNumber: 0, divide: 0 };
    for (let i = 0; i < 600; i++) {
      const q = generateQuestion("fraction");
      if (/as a decimal$/.test(q.prompt)) {
        seen.toDecimal += 1;
        expect(q.display).not.toContain("/");
      } else if (/as a fraction$/.test(q.prompt)) {
        seen.toFraction += 1;
        expect(q.display).toContain("/");
      } else if (/ of /.test(q.prompt)) {
        seen.ofNumber += 1;
        expect(q.answer.d).toBe(1);
      } else if (q.prompt.includes("÷")) {
        seen.divide += 1;
      }
    }
    for (const count of Object.values(seen)) expect(count).toBeGreaterThan(10);
  });

  it("asks percentages with an awkward rate, a missing rate and a signed change", () => {
    const seen = { awkward: 0, whatPercent: 0, change: 0, compound: 0 };
    for (let i = 0; i < 600; i++) {
      const q = generateQuestion("percent");
      if (/^% change/.test(q.prompt)) {
        seen.change += 1;
        expect(q.answer.d).toBe(1);
      } else if (/what %/.test(q.prompt)) {
        seen.whatPercent += 1;
      } else if (/then/.test(q.prompt)) {
        seen.compound += 1;
      } else {
        seen.awkward += 1;
        const rate = Number(q.prompt.split("%")[0]);
        expect(rate).toBeGreaterThan(0);
        // At most two decimal places, so the answer can be read as money.
        expect(q.display).not.toMatch(/\.\d{3,}/);
      }
    }
    for (const count of Object.values(seen)) expect(count).toBeGreaterThan(10);
  });

  it("puts the unknown against decimal, fraction and two digit factors", () => {
    const seen = { twoDigit: 0, decimal: 0, dividend: 0, fraction: 0 };
    for (let i = 0; i < 600; i++) {
      const q = generateQuestion("missing");
      if (/^\? × \d+ = /.test(q.prompt)) seen.twoDigit += 1;
      else if (/^\d*\.\d+ × \?/.test(q.prompt)) seen.decimal += 1;
      else if (/^\? ÷/.test(q.prompt)) seen.dividend += 1;
      else if (/^\d+\/\d+ × \?/.test(q.prompt)) seen.fraction += 1;
    }
    for (const count of Object.values(seen)) expect(count).toBeGreaterThan(10);
  });
});

describe("multiple choice options", () => {
  it("offers four distinct options including the answer", () => {
    for (const kind of KINDS) {
      for (let i = 0; i < 300; i++) {
        const q = buildOptions(generateQuestion(kind));
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options![q.correctIndex!]).toBe(q.display);
      }
    }
  });

  it("writes every option the same way as the answer", () => {
    // A fraction sitting among decimals could be eliminated without doing the
    // arithmetic, which would defeat the point of the distractors.
    for (const kind of KINDS) {
      for (let i = 0; i < 300; i++) {
        const q = buildOptions(generateQuestion(kind));
        const asFraction = q.display.includes("/");
        for (const option of q.options!) {
          expect(option.includes("/")).toBe(asFraction);
        }
      }
    }
  });

  it("offers the transposed digits of the answer as an option", () => {
    // 391 read as 319 survives every sanity check a candidate has time for.
    // The transposition is always among the candidates; whether it is drawn
    // depends on the shuffle, so check it over a few draws.
    let seen = false;
    for (let i = 0; i < 40 && !seen; i++) {
      const q = buildOptions({
        kind: "int_mul",
        prompt: "17 × 23",
        answer: rational(391),
        display: "391",
      });
      expect(q.options).toContain("391");
      expect(q.options).toHaveLength(4);
      seen = q.options!.includes("319");
    }
    expect(seen).toBe(true);
  });

  it("keeps whole number options on whole number answers", () => {
    for (const kind of ["int_add", "int_sub", "int_mul", "int_div", "missing"] as const) {
      for (let i = 0; i < 200; i++) {
        const q = buildOptions(generateQuestion(kind));
        if (q.answer.d !== 1) continue;
        for (const option of q.options!) expect(option).not.toContain(".");
      }
    }
  });

  it("draws the question's own slips ahead of the generic ones", () => {
    // Four supplied distractors, three slots: every slot is one of them.
    const supplied = [rational(221), rational(408), rational(374), rational(414)];
    for (let i = 0; i < 20; i++) {
      const q = buildOptions({
        kind: "int_mul",
        prompt: "17 × 23",
        answer: rational(391),
        display: "391",
        distractors: supplied,
      });
      for (const option of q.options!) {
        if (option === "391") continue;
        expect(supplied.some((d) => rationalEquals(d, rational(Number(option))))).toBe(true);
      }
    }
  });

  it("drops the cross terms of a two digit product as an option", () => {
    // 17 × 23 done as 10 × 20 plus 7 × 3 gives 221.
    let seen = false;
    for (let i = 0; i < 400 && !seen; i++) {
      const q = generateQuestion("int_mul");
      const [a, b] = q.prompt.split(" × ").map(Number);
      if (a < 12 || b < 12 || !q.distractors) continue;
      const cross = Math.floor(a / 10) * 10 * (Math.floor(b / 10) * 10) + (a % 10) * (b % 10);
      seen = q.distractors.some((d) => rationalEquals(d, rational(cross)));
    }
    expect(seen).toBe(true);
  });

  it("offers the added-instead-of-compounded value on percentage chains", () => {
    let checked = 0;
    for (let i = 0; i < 2000 && checked < 20; i++) {
      const q = generateQuestion("percent");
      const match = /^(\d+) (increased|decreased) by (\d+)%/.exec(q.prompt);
      if (!match || !q.distractors) continue;
      checked += 1;
      const base = Number(match[1]);
      const pct = Number(match[3]);
      const up = match[2] === "increased";
      const added = (base * (up ? 100 + 2 * pct : 100 - 2 * pct)) / 100;
      expect(toNumber(q.distractors[0])).toBeCloseTo(added, 10);
      // The right answer compounds, so the slip must not equal it.
      expect(rationalEquals(q.distractors[0], q.answer)).toBe(false);
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("test assembly", () => {
  it("builds the right number of questions for every mode", () => {
    for (const mode of OA_TEST_MODES) {
      expect(buildTest(mode)).toHaveLength(mode.questions);
    }
  });

  it("never asks a typed mode for an answer below zero", () => {
    // The typed format has no skip and a phone's decimal keypad has no minus
    // key, so a negative answer there could only ever cost the mark.
    for (const mode of OA_TEST_MODES.filter((m) => !m.choice)) {
      for (let run = 0; run < 20; run++) {
        for (const q of buildTest(mode)) expect(q.answer.n).toBeGreaterThan(0);
      }
    }
    // The multiple choice sprint still asks them.
    const sprint = OA_TEST_MODES.find((m) => m.key === "sprint_80_8")!;
    let negative = 0;
    for (let run = 0; run < 10; run++) {
      negative += buildTest(sprint).filter((q) => q.answer.n < 0).length;
    }
    expect(negative).toBeGreaterThan(0);
  });

  it("never repeats a question type back to back", () => {
    for (const mode of OA_TEST_MODES) {
      const questions = buildTest(mode);
      for (let i = 1; i < questions.length; i++) {
        expect(questions[i].kind).not.toBe(questions[i - 1].kind);
      }
    }
  });
});

describe("scoring", () => {
  const mode = OA_TEST_MODES.find((m) => m.key === "sprint_80_8")!;
  const record = (over: Partial<OaAnswerRecord>): OaAnswerRecord => ({
    kind: "int_add",
    correct: false,
    skipped: false,
    ms: 3000,
    prompt: "1 + 1",
    expected: "2",
    ...over,
  });

  it("marks wrong answers negatively and skips at zero", () => {
    const result = scoreTest(mode, [
      record({ correct: true }),
      record({ correct: true }),
      record({ correct: false }),
      record({ skipped: true }),
    ]);
    expect(result.net).toBe(1); // +1 +1 -1, skip scores nothing
    expect(result.correct).toBe(2);
    expect(result.wrong).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.accuracy).toBeCloseTo(2 / 3, 10);
  });

  it("reports what the wrong answers cost", () => {
    const result = scoreTest(mode, [record({ correct: false }), record({ correct: false })]);
    expect(result.guessingCost).toBe(2);
    expect(result.net + result.guessingCost).toBe(0);
  });

  it("ranks question types worst first", () => {
    const result = scoreTest(mode, [
      record({ kind: "fraction", correct: false }),
      record({ kind: "fraction", correct: false }),
      record({ kind: "int_add", correct: true }),
    ]);
    expect(result.byKind[0].kind).toBe("fraction");
    expect(result.byKind[0].accuracy).toBe(0);
  });

  it("prices a blind guess as worse than skipping when wrong answers are penalised", () => {
    expect(guessExpectedValue(mode)).toBeCloseTo(-0.5, 10);
    const unpenalised = { ...mode, scoring: { correct: 1, wrong: 0, skipped: 0 } };
    expect(guessExpectedValue(unpenalised)).toBe(0.25);
  });
});

describe("error diagnosis", () => {
  it("names the mistake the wrong answer implies", () => {
    expect(diagnoseError(rational(430), rational(4300))).toMatch(/wrong size/);
    expect(diagnoseError(rational(430), rational(440))).toMatch(/power of ten/);
    expect(diagnoseError(rational(430), rational(431))).toMatch(/Out by one/);
  });

  it("spots a dropped carry on decimal answers too", () => {
    expect(diagnoseError(rational(121, 100), rational(1121, 100))).toMatch(/power of ten/);
  });

  it("says nothing when the answer was right", () => {
    expect(diagnoseError(rational(430), rational(430))).toBeNull();
  });
});

describe("formatRational", () => {
  it("writes terminating decimals as decimals and the rest as fractions", () => {
    expect(formatRational(rational(121, 100), false)).toBe("1.21");
    expect(formatRational(rational(1, 3), false)).toBe("1/3");
    expect(formatRational(rational(3, 4), true)).toBe("3/4");
    expect(formatRational(rational(8, 4), true)).toBe("2");
  });
});
