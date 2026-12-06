import { expect } from '@/test-utils/vitest-expect';

import { formatClock } from "../../assessments/format-clock";

import {
  checkNumericalProblem,
  COLUMN_KEYS,
  FAMILY_TIERS,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPounds,
  generateNumericalProblem,
  generateNumericalSession,
  MIN_LABEL_LEAD,
  NUMERICAL_DURATION,
  NUMERICAL_FAMILIES,
  NUMERICAL_ITEM_COUNT,
  NUMERICAL_MAX_SCORE,
  NUMERICAL_OPTION_COUNT,
  NUMERICAL_PLAN,
  parseOptionValue,
  poundsStep,
  solveNumerical,
  type NumericalProblem,
  type NumericalTable,
} from "../../assessments/numerical-reasoning";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A hand built table in thousands: three regions, integers throughout. */
const TABLE: NumericalTable = {
  title: "Revenue and costs by region",
  rowLabel: "Region",
  columns: [
    { key: "prior", label: "Revenue 2024", unit: "£000s" },
    { key: "current", label: "Revenue 2025", unit: "£000s" },
    { key: "cost", label: "Costs 2025", unit: "£000s" },
    { key: "count", label: "Headcount", unit: "" },
  ],
  rows: [
    { label: "North", values: { prior: 1000, current: 1230, cost: 800, count: 37 } },
    { label: "South", values: { prior: 2000, current: 1800, cost: 1500, count: 50 } },
    { label: "East", values: { prior: 1500, current: 2090, cost: 1200, count: 40 } },
  ],
};

describe("constants", () => {
  it("is twelve questions in eighteen minutes, one point each", () => {
    expect(NUMERICAL_DURATION).toBe(1080);
    expect(NUMERICAL_ITEM_COUNT).toBe(12);
    expect(NUMERICAL_MAX_SCORE).toBe(12);
    expect(NUMERICAL_OPTION_COUNT).toBe(5);
    expect(NUMERICAL_PLAN).toHaveLength(NUMERICAL_ITEM_COUNT);
  });

  it("puts three families in each tier, so every family fits a run", () => {
    for (const tier of [1, 2, 3] as const) {
      const families = NUMERICAL_FAMILIES.filter((family) => FAMILY_TIERS[family] === tier);
      expect(families).toHaveLength(3);
      expect(NUMERICAL_PLAN.filter((t) => t === tier).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("formatting", () => {
  it("writes money in the table's precision", () => {
    expect(formatMoney(1_234_567, "£000s")).toBe("£1,235,000");
    expect(formatMoney(12_340_000, "£m")).toBe("£12.3m");
    expect(formatMoney(1_234_567, "£000s", "$")).toBe("$1,235,000");
  });

  it("writes per-head amounts to the stated step", () => {
    expect(formatPounds(33_243.24, 100)).toBe("£33,200");
    expect(formatPounds(2_247, 10)).toBe("£2,250");
    expect(formatPounds(33.24, 1)).toBe("£33");
    expect(poundsStep(33_243)).toBe(100);
    expect(poundsStep(2_247)).toBe(10);
    expect(poundsStep(33)).toBe(1);
  });

  it("writes percentages to one decimal place, signed when asked", () => {
    expect(formatPercent(24.03)).toBe("24.0%");
    expect(formatPercent(12.34, true)).toBe("+12.3%");
    expect(formatPercent(-4.46, true)).toBe("-4.5%");
    expect(formatPercent(-0.01, true)).toBe("0.0%");
  });

  it("writes numbers with separators and decimals", () => {
    expect(formatNumber(1562.14, 1)).toBe("1,562.1");
    expect(formatNumber(-120)).toBe("-120");
    expect(formatNumber(-0.001, 1)).toBe("0.0");
  });

  it("reads an option's number back, whatever its symbols", () => {
    expect(parseOptionValue("£1,234,000")).toBe(1_234_000);
    expect(parseOptionValue("$12.3m")).toBe(12_300_000);
    expect(parseOptionValue("+12.3%")).toBe(12.3);
    expect(parseOptionValue("-4.5%")).toBe(-4.5);
    expect(parseOptionValue("£33")).toBe(33);
    expect(parseOptionValue("North")).toBeNull();
  });

  it("shows the clock as minutes and seconds", () => {
    expect(formatClock(1080)).toBe("18:00");
    expect(formatClock(67)).toBe("1:07");
    expect(formatClock(0)).toBe("0:00");
  });
});

describe("solveNumerical", () => {
  it("recomputes each family from the table alone", () => {
    expect(solveNumerical(TABLE, "percentOfTotal", { row: "North", column: "current" })).toEqual({
      kind: "number",
      value: (1230 / 5120) * 100,
      step: 0.1,
      text: "24.0%",
    });
    expect(
      solveNumerical(TABLE, "differenceSum", {
        row: "East",
        rowB: "North",
        column: "current",
        variant: "difference",
      })?.text,
    ).toBe("£860,000");
    expect(solveNumerical(TABLE, "percentChange", { row: "South" })?.text).toBe("-10.0%");
    expect(solveNumerical(TABLE, "ratio", { row: "North" })?.text).toBe("£33,200");
    expect(
      solveNumerical(TABLE, "projection", { row: "North", column: "cost", percent: 8 })?.text,
    ).toBe("£864,000");
    expect(solveNumerical(TABLE, "weightedAverage", {})?.text).toBe("£40,300");
    expect(
      solveNumerical(TABLE, "conversion", {
        row: "North",
        column: "current",
        rate: 1.27,
        currency: "$",
      })?.text,
    ).toBe("$1,562,000");
    expect(solveNumerical(TABLE, "twoStep", { variant: "value" })?.text).toBe("42.6%");
  });

  it("answers which-row questions with the row and its lead", () => {
    const profit = solveNumerical(TABLE, "readCompare", { variant: "profit" });
    expect(profit).toEqual({ kind: "label", text: "East", lead: (890 - 430) / 890 });
    const growth = solveNumerical(TABLE, "readCompare", { variant: "growth" });
    expect(growth?.text).toBe("East");
    expect(solveNumerical(TABLE, "twoStep", { variant: "label" })?.text).toBe("East");
  });

  it("refuses a row the table does not have, and a tie for largest", () => {
    expect(solveNumerical(TABLE, "ratio", { row: "West" })).toBeNull();
    const tied: NumericalTable = {
      ...TABLE,
      rows: TABLE.rows.map((row) => ({ ...row, values: { ...row.values, current: 1000 } })),
    };
    expect(solveNumerical(tied, "twoStep", { variant: "value" })).toBeNull();
  });
});

describe("checkNumericalProblem", () => {
  const good: NumericalProblem = {
    table: TABLE,
    question: "What percentage of the total Revenue 2025 came from North?",
    options: ["35.2%", "24.0%", "19.5%", "40.8%", "2.4%"],
    answer: "24.0%",
    family: "percentOfTotal",
    params: { row: "North", column: "current" },
    explanation: "",
  };

  it("passes an item with one defensible answer", () => {
    expect(checkNumericalProblem(good)).toBeNull();
  });

  it("refuses a distractor inside the rounding tolerance", () => {
    const near = { ...good, options: ["35.2%", "24.0%", "24.1%", "40.8%", "2.4%"] };
    expect(checkNumericalProblem(near)).toMatch(/within tolerance/);
  });

  it("refuses repeated options, a missing answer, and a wrong answer", () => {
    expect(
      checkNumericalProblem({ ...good, options: ["24.0%", "24.0%", "1.0%", "2.0%", "3.0%"] }),
    ).toMatch(/repeat/);
    expect(
      checkNumericalProblem({ ...good, options: ["1.0%", "2.0%", "3.0%", "4.0%", "5.0%"] }),
    ).toMatch(/not among/);
    expect(
      checkNumericalProblem({
        ...good,
        options: ["35.2%", "24.0%", "19.5%", "40.8%", "2.4%"],
        answer: "35.2%",
      }),
    ).toMatch(/recomputed/);
  });

  it("refuses a which-row item whose runner up is too close", () => {
    const close: NumericalTable = {
      ...TABLE,
      rows: [
        { label: "A", values: { prior: 1000, current: 1230, cost: 800, count: 37 } },
        { label: "B", values: { prior: 1000, current: 1225, cost: 800, count: 37 } },
        { label: "C", values: { prior: 1000, current: 900, cost: 800, count: 37 } },
        { label: "D", values: { prior: 1000, current: 950, cost: 800, count: 37 } },
        { label: "E", values: { prior: 1000, current: 1000, cost: 800, count: 37 } },
      ],
    };
    const problem: NumericalProblem = {
      table: close,
      question: "Which region made the largest profit?",
      options: ["A", "B", "C", "D", "E"],
      answer: "A",
      family: "readCompare",
      params: { variant: "profit" },
      explanation: "",
    };
    expect(checkNumericalProblem(problem)).toMatch(/too close/);
    expect(MIN_LABEL_LEAD).toBeGreaterThan(0);
  });
});

describe("generateNumericalProblem", () => {
  it("returns a checked item for every family, across many draws", () => {
    for (const family of NUMERICAL_FAMILIES) {
      for (let seed = 0; seed < 60; seed += 1) {
        const problem = generateNumericalProblem(family, seeded(seed * 7919 + family.length));
        expect(problem, `${family} returned null at seed ${seed}`).not.toBeNull();
        expect(problem!.family).toBe(family);
        expect(checkNumericalProblem(problem!), `${family} at seed ${seed}`).toBeNull();
      }
    }
  });

  it("serves both forms of the two-step family", () => {
    const variants = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      variants.add(generateNumericalProblem("twoStep", seeded(seed))!.params.variant ?? "");
    }
    expect([...variants].sort()).toEqual(["label", "value"]);
  });
});

describe("generateNumericalSession", () => {
  it("serves twelve well formed, unambiguous items whose families ramp, over forty seeds", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const session = generateNumericalSession(seeded(seed));
      expect(session, `seed ${seed}`).toHaveLength(NUMERICAL_ITEM_COUNT);
      let lastTier = 0;
      session.forEach((problem, index) => {
        const where = `seed ${seed}, item ${index}`;
        expect(checkNumericalProblem(problem), where).toBeNull();
        expect(problem.options, where).toHaveLength(NUMERICAL_OPTION_COUNT);
        expect(new Set(problem.options).size, where).toBe(NUMERICAL_OPTION_COUNT);
        expect(problem.options, where).toContain(problem.answer);
        expect(problem.question.length, where).toBeGreaterThan(20);
        expect(problem.explanation.length, where).toBeGreaterThan(20);
        expect(problem.table.rows.length, where).toBeGreaterThanOrEqual(3);
        expect(problem.table.rows.length, where).toBeLessThanOrEqual(5);
        expect(
          problem.table.columns.map((c) => c.key),
          where,
        ).toEqual([...COLUMN_KEYS]);
        for (const row of problem.table.rows) {
          for (const key of COLUMN_KEYS) {
            expect(Number.isInteger(row.values[key]), `${where}, ${row.label} ${key}`).toBe(true);
            expect(row.values[key], where).toBeGreaterThan(0);
          }
        }
        const tier = FAMILY_TIERS[problem.family];
        expect(tier, where).toBeGreaterThanOrEqual(lastTier);
        expect(tier, where).toBe(NUMERICAL_PLAN[index]);
        lastTier = tier;
      });
    }
  });

  it("serves every family in every run", () => {
    for (let seed = 100; seed < 106; seed += 1) {
      const families = new Set(generateNumericalSession(seeded(seed)).map((p) => p.family));
      expect([...families].sort()).toEqual([...NUMERICAL_FAMILIES].sort());
    }
  });

  it("is reproducible from a seed", () => {
    expect(generateNumericalSession(seeded(42))).toEqual(generateNumericalSession(seeded(42)));
    expect(generateNumericalSession(seeded(42))).not.toEqual(generateNumericalSession(seeded(43)));
  });

  it("never asks for a negative amount, and keeps shares inside a hundred per cent", () => {
    for (let seed = 200; seed < 220; seed += 1) {
      for (const problem of generateNumericalSession(seeded(seed))) {
        const solution = solveNumerical(problem.table, problem.family, problem.params);
        if (solution?.kind !== "number") continue;
        for (const option of problem.options) {
          const value = parseOptionValue(option);
          expect(value, `${problem.family} ${option}`).not.toBeNull();
          if (problem.family !== "percentChange") expect(value!).toBeGreaterThan(0);
          if (problem.family === "percentOfTotal" || problem.family === "twoStep") {
            expect(value!).toBeLessThan(100);
          }
        }
      }
    }
  });

  it("never serves an item whose distractors could round onto the answer", () => {
    // Belt and braces over the checker: parse every wrong option and confirm
    // it is more than one step from the recomputed value.
    for (let seed = 300; seed < 320; seed += 1) {
      for (const problem of generateNumericalSession(seeded(seed))) {
        const solution = solveNumerical(problem.table, problem.family, problem.params);
        expect(solution).not.toBeNull();
        if (solution!.kind !== "number") continue;
        for (const option of problem.options) {
          if (option === problem.answer) continue;
          const shown = parseOptionValue(option)!;
          expect(Math.abs(shown - solution!.value)).toBeGreaterThan(solution!.step);
        }
      }
    }
  });
});
