
import {
  formatValue,
  labelValue,
  PROBABILITY_BUILDERS,
  writeOption,
  writeProbability,
  type ProbabilityFamily,
  type ProbabilityProblem,
} from "../oa/probability-bank";
import {
  closestOption,
  explainProbability,
  explanationVerdict,
  normalTail,
  trapNote,
  type ProbabilityExplanation,
} from "../oa/probability-explain";
import {
  generateProbabilityHardSession,
  PROBABILITY_HARD_BUILDERS,
  toClosestOptions,
} from "../oa/probability-hard-bank";

/**
 * The explanations are worked out from a question's family and params, not
 * written alongside its answer, so each can be checked against the answer the
 * bank computed its own way: an exact route has to reproduce it, and an
 * estimate has to be near enough to pick the right option off the list the
 * hard mode would show.
 */

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = 0; i < 8; i += 1) next();
  return next;
}

const BUILDERS = { ...PROBABILITY_BUILDERS, ...PROBABILITY_HARD_BUILDERS };
const FAMILIES = Object.keys(BUILDERS) as ProbabilityFamily[];

/** Enough draws of each family to reach every variant its builder has. */
function sample(family: ProbabilityFamily, count = 120): ProbabilityProblem[] {
  return Array.from({ length: count }, (_, i) => BUILDERS[family](seeded(i * 7919 + 13)));
}

function textOf(explanation: ProbabilityExplanation): string[] {
  return [
    explanation.idea,
    ...explanation.steps,
    ...(explanation.check ? [explanation.check] : []),
    ...(explanation.trap ? [explanation.trap] : []),
  ];
}

describe("explainProbability", () => {
  it("has a route for every family the two drills serve", () => {
    expect(FAMILIES.length).toBe(37);
    for (const family of FAMILIES) {
      for (const problem of sample(family, 40)) {
        const explanation = explainProbability(problem);
        expect(explanation).not.toBeNull();
        if (!explanation) continue;
        expect(explanation.idea.length).toBeGreaterThan(20);
        expect(explanation.steps.length).toBeGreaterThan(0);
        expect(explanation.steps.length).toBeLessThanOrEqual(5);
      }
    }
  });

  it("reproduces the bank's answer wherever it claims to be exact", () => {
    for (const family of FAMILIES) {
      for (const problem of sample(family)) {
        const explanation = explainProbability(problem);
        if (!explanation?.exact) continue;
        const tolerance = Math.max(1e-6, Math.abs(problem.answer) * 1e-9);
        expect(Math.abs(explanation.estimate - problem.answer)).toBeLessThan(
          tolerance,
        );
      }
    }
  });

  it("stays within a tenth of the answer wherever it estimates", () => {
    let estimated = 0;
    for (const family of FAMILIES) {
      for (const problem of sample(family)) {
        const explanation = explainProbability(problem);
        if (!explanation || explanation.exact) continue;
        estimated += 1;
        const room =
          problem.unit === "percent"
            ? Math.min(problem.answer, 100 - problem.answer)
            : problem.answer;
        expect(
          Math.abs(explanation.estimate - problem.answer) / room).toBeLessThan(0.1);
      }
    }
    // The widest miss is the birthday question for a big room, 0.88 against
    // 0.89, measured against the 0.11 that is left. Birthdays, coupons, dice totals, hats, pairing, digits, hands, grids,
    // overshoot and differences: the families with no quick exact route.
    expect(estimated).toBeGreaterThan(500);
  });

  it("lands on the right option of every question the hard mode would set", () => {
    let questions = 0;
    for (let seed = 1; seed <= 150; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        const explanation = explainProbability(problem, "decimal");
        expect(explanation).not.toBeNull();
        if (!explanation) continue;
        questions += 1;
        expect(
          closestOption(problem.options, explanation.estimate)).toBe(problem.answerLabel);
      }
    }
    expect(questions).toBe(4500);
  });

  it("lands on the right option of every family in the closest-value format", () => {
    for (const family of FAMILIES) {
      sample(family, 60).forEach((raw, i) => {
        const problem = toClosestOptions(raw, seeded(i + 500));
        const explanation = explainProbability(problem);
        if (!explanation) throw new Error(`no route for ${family}`);
        expect(closestOption(problem.options, explanation.estimate)).toBe(
          problem.answerLabel,
        );
      });
    }
  });

  it("writes clean sentences: no stray values, no em dashes, nothing unfinished", () => {
    for (const family of FAMILIES) {
      for (const problem of sample(family, 60)) {
        for (const notation of ["percent", "decimal"] as const) {
          const explanation = explainProbability(problem, notation);
          if (!explanation) throw new Error(`no route for ${family}`);
          for (const line of textOf(explanation)) {
            expect(line).not.toMatch(/NaN|undefined|Infinity|null|\[object/);
            expect(line).not.toMatch(/\u2014|\u2013/);
            expect(line).not.toMatch(/ {2}/);
            expect(line.trim()).toBe(line);
            expect(line).toMatch(/[.:]$/);
            // A long float is a sign a value skipped its formatter.
            expect(line).not.toMatch(/\d\.\d{9,}|\de[-+]\d/);
          }
        }
      }
    }
  });

  it("writes probabilities as decimals in the hard mode's notation", () => {
    for (const family of FAMILIES) {
      // Bayes quotes the test's figures as the question gives them, in percent.
      if (family === "bayes") continue;
      for (const problem of sample(family, 60)) {
        const explanation = explainProbability(problem, "decimal");
        if (!explanation) throw new Error(`no route for ${family}`);
        for (const line of textOf(explanation))
          expect(line).not.toContain("%");
      }
    }
  });

  it("gives the same route for the same question", () => {
    for (const family of FAMILIES) {
      const [problem] = sample(family, 1);
      expect(explainProbability(problem)).toEqual(explainProbability(problem));
    }
  });

  it("needs only the family and the params, so a stored run can be explained", () => {
    for (const family of FAMILIES) {
      const [problem] = sample(family, 1);
      const stored = JSON.parse(JSON.stringify({ family, params: problem.params }));
      expect(explainProbability(stored)).toEqual(explainProbability(problem));
    }
  });

  it("has nothing to say about a question it does not recognise", () => {
    expect(
      explainProbability({ family: "not_a_family" as ProbabilityFamily, params: {} })).toBeNull();
    // A stopping rule past the end of the list, as a newer bank might issue.
    expect(
      explainProbability({ family: "stop_sum", params: { ruleIndex: 99, includeStop: 1 } })).toBeNull();
    expect(explainProbability({ family: "coupon", params: {} })).toBeNull();
    expect(
      explainProbability({
        family: "coupon",
        params: undefined as unknown as Record<string, number>,
      })).toBeNull();
  });
});

describe("explanationVerdict", () => {
  it("names the closest option when the route lands on it, in the notation on screen", () => {
    const [raw] = sample("three_in_row", 1);
    const problem = toClosestOptions(raw, seeded(3));
    const explanation = explainProbability(problem, "decimal");
    if (!explanation) throw new Error("no route");
    const verdict = explanationVerdict(problem, explanation, "decimal");
    expect(verdict).toContain(writeOption(problem.answerLabel, "decimal"));
    expect(verdict).not.toContain("%");
    expect(explanationVerdict(problem, explanation, "percent")).toContain(problem.answerLabel);
  });

  it("says so plainly when the exact answer is the option", () => {
    const problem = sample("cycle_return", 1)[0];
    const explanation = explainProbability(problem);
    if (!explanation) throw new Error("no route");
    expect(explanationVerdict(problem, explanation)).toBe(
      `That is the exact answer, ${formatValue(problem.answer, "value")}.`,
    );
  });

  it("never names an option the route does not reach", () => {
    // The ramped drill's options are exact values and can sit closer together
    // than an estimate can separate. The verdict then reports both figures.
    let named = 0;
    let unnamed = 0;
    for (const family of FAMILIES) {
      for (const problem of sample(family, 60)) {
        const explanation = explainProbability(problem);
        if (!explanation) throw new Error(`no route for ${family}`);
        const verdict = explanationVerdict(problem, explanation);
        const lands = closestOption(problem.options, explanation.estimate) === problem.answerLabel;
        if (verdict.includes("closest option")) {
          named += 1;
          expect(lands).toBe(true);
          expect(verdict.endsWith(`the closest option is ${problem.answerLabel}.`)).toBe(true);
        } else {
          unnamed += 1;
          expect(verdict.replace(/,/g, "")).toContain(
            formatValue(problem.answer, problem.unit).replace("%", ""),
          );
        }
      }
    }
    expect(named).toBeGreaterThan(0);
    expect(unnamed).toBeGreaterThan(0);
  });
});

describe("trapNote", () => {
  const options = ["10%", "30%", "50%", "70%", "90%"];
  const problem = { options, answerLabel: "30%" };
  const route = (trapValues?: number[]): ProbabilityExplanation => ({
    idea: "An idea.",
    steps: ["A step."],
    estimate: 31,
    exact: false,
    trap: "A wrong turn.",
    trapValues,
  });

  it("says when the wrong turn is the option the player picked, in the notation on screen", () => {
    expect(trapNote(problem, route([52]), "50%", "decimal")).toBe(
      "That is the route to 0.5, the option you picked.",
    );
    expect(trapNote(problem, route([52]), "50%")).toBe(
      "That is the route to 50%, the option you picked.",
    );
    expect(trapNote(problem, route([8, 52]), "50%")).toContain("50%");
  });

  it("says nothing when the wrong turn leads somewhere the player did not go", () => {
    expect(trapNote(problem, route([52]), "70%")).toBeNull();
    expect(trapNote(problem, route([52]), null)).toBeNull();
    expect(trapNote(problem, route([52]))).toBeNull();
  });

  it("says when the options are too far apart for the wrong turn to cost the mark", () => {
    const forgiving = trapNote(problem, route([26]), "70%");
    expect(forgiving).toContain("would not have cost the mark");
    expect(trapNote(problem, route([26]), null)).toBe(forgiving);
    // One value on the right option and one off it is not forgiving.
    expect(trapNote(problem, route([26, 52]), null)).toBeNull();
  });

  it("ignores a wrong turn that comes to a number nowhere near the list", () => {
    // 150% is past the top by more than half a gap: nobody read 90% off it.
    expect(trapNote(problem, route([150]), "90%")).toBeNull();
    expect(trapNote(problem, route([99]), "90%")).toContain("90%");
    const tight = { options: ["94%", "95%", "96%", "97%", "98%"], answerLabel: "98%" };
    expect(trapNote(tight, route([50]), "94%")).toBeNull();
    // Nor can it be called harmless when one of its numbers is off the list.
    expect(trapNote(problem, route([26, 150]), null)).toBeNull();
  });

  it("has nothing to add for a wrong turn with no number", () => {
    expect(trapNote(problem, route(), "50%")).toBeNull();
    expect(trapNote(problem, route([]), "50%")).toBeNull();
    expect(trapNote(problem, { ...route([52]), trap: undefined }, "50%")).toBeNull();
    expect(trapNote(problem, route([Number.NaN]), "50%")).toBeNull();
  });

  it("never calls the right answer a wrong turn", () => {
    // A trap that came to the answer itself would be no trap, so its number
    // has to sit clear of the exact answer for every question a family sets.
    const clashes = new Set<string>();
    for (const family of FAMILIES) {
      for (const question of sample(family, 400)) {
        const explanation = explainProbability(question);
        if (!explanation) throw new Error(`no route for ${family}`);
        if (explanation.trapValues) expect(explanation.trap).toBeTruthy();
        for (const value of explanation.trapValues ?? []) {
          expect(Number.isFinite(value)).toBe(true);
          const room = Math.max(Math.abs(question.answer), 1e-9);
          if (Math.abs(value - question.answer) / room < 0.001) {
            clashes.add(`${family} ${JSON.stringify(question.params)}`);
          }
        }
      }
    }
    expect([...clashes]).toEqual([]);
  });

  it("only ever names an option that is on the list and is not the answer", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const question of generateProbabilityHardSession(seeded(seed))) {
        const explanation = explainProbability(question, "decimal");
        if (!explanation) throw new Error(`no route for ${question.family}`);
        for (const picked of [...question.options, null]) {
          const note = trapNote(question, explanation, picked, "decimal");
          if (note === null) continue;
          expect(note).not.toMatch(/NaN|undefined|%/);
          if (note.includes("you picked")) {
            expect(picked).not.toBe(question.answerLabel);
            expect(note).toContain(writeOption(picked as string, "decimal"));
          }
        }
      }
    }
  });
});

describe("closestOption", () => {
  it("reads a value as the nearest option", () => {
    expect(closestOption(["10%", "30%", "50%", "70%", "90%"], 36.8)).toBe("30%");
    expect(closestOption(["2", "4", "8", "16", "32"], 14.7)).toBe("16");
    expect(closestOption([], 3)).toBeNull();
  });
});

describe("normalTail", () => {
  it("matches the table values the working quotes", () => {
    expect(normalTail(0)).toBeCloseTo(0.5, 6);
    expect(normalTail(0.5)).toBeCloseTo(0.3085, 3);
    expect(normalTail(1)).toBeCloseTo(0.1587, 3);
    expect(normalTail(1.5)).toBeCloseTo(0.0668, 3);
    expect(normalTail(2)).toBeCloseTo(0.0228, 3);
    expect(normalTail(-1)).toBeCloseTo(0.8413, 3);
  });
});

describe("notation", () => {
  it("writes a probability as a percentage or as a decimal", () => {
    expect(writeProbability(23.53, "percent")).toBe("23.5%");
    expect(writeProbability(23.53, "decimal")).toBe("0.235");
    expect(writeProbability(50, "decimal")).toBe("0.5");
    expect(writeProbability(0.4525, "percent", 2)).toBe("0.45%");
    expect(writeProbability(0.4525, "decimal")).toBe("0.0045");
    expect(writeProbability(99.6614, "decimal")).toBe("0.9966");
    expect(writeProbability(99.995, "decimal")).toBe("0.99995");
    expect(writeProbability(100, "decimal")).toBe("1");
    expect(writeProbability(0, "decimal")).toBe("0");
  });

  it("shows an option label in the notation without changing what it stands for", () => {
    expect(writeOption("25%", "percent")).toBe("25%");
    expect(writeOption("25%", "decimal")).toBe("0.25");
    expect(writeOption("0.5%", "decimal")).toBe("0.005");
    expect(writeOption("99.9%", "decimal")).toBe("0.999");
    expect(writeOption("99.995%", "decimal")).toBe("0.99995");
    expect(writeOption("5%", "decimal")).toBe("0.05");
    expect(writeOption("12%", "decimal")).toBe("0.12");
    expect(writeOption("4.5", "decimal")).toBe("4.5");
    expect(writeOption("9000", "decimal")).toBe("9000");
    expect(writeOption("15000", "decimal")).toBe("15,000");
    expect(writeOption("1500000", "percent")).toBe("1,500,000");
  });

  it("keeps every option of a hard run distinct once written as decimals", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        const shown = problem.options.map((option) => writeOption(option, "decimal"));
        expect(new Set(shown).size).toBe(shown.length);
        if (problem.unit === "percent") {
          problem.options.forEach((option, i) => {
            expect(Number(shown[i])).toBeCloseTo(labelValue(option) / 100, 10);
          });
        }
      }
    }
  });
});
