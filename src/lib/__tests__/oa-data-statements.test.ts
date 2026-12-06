
import {
  assessClaim,
  claimKey,
  clearlyApart,
  costRatio,
  DATA_ANSWERS,
  DATA_STATEMENTS_COUNT,
  DATA_STATEMENTS_DURATION,
  DATA_STATEMENTS_MAX_SCORE,
  DATA_TABS,
  factIsAbsent,
  factKey,
  formatValue,
  generateCompanyData,
  generateDataStatementsSession,
  isDataAnswer,
  isDataStatementsProblem,
  isDataStatementsSession,
  sessionData,
  netMargin,
  plannedHeadcount,
  presentFacts,
  revenuePerEmployee,
  thousands,
  type CellRef,
  type Claim,
  type CompanyData,
  type DataStatementsProblem,
  type DataTable,
} from "../oa/data-statements";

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

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 17);

/* -------------------------------------------------------------------------
 * An independent evaluator, written the slow and obvious way over the raw
 * tables, so the module's verdicts are checked against something that shares
 * none of its code.
 * ---------------------------------------------------------------------- */

function table(data: CompanyData, ref: { tab: CellRef["tab"]; table: number }): DataTable {
  return data.tabs[ref.tab][ref.table];
}

function value(data: CompanyData, ref: CellRef): number {
  return table(data, ref).cells[ref.row][ref.col];
}

function totalOf(t: DataTable, col: number): number {
  return t.cells[t.rows.length - 1][col];
}

function compare(actual: number, comparator: "more" | "less", threshold: number): boolean {
  return comparator === "more" ? actual > threshold : actual < threshold;
}

/** The truth of a true-or-false claim, recomputed from the tables. */
function slowTruth(data: CompanyData, claim: Claim): boolean {
  switch (claim.kind) {
    case "compare": {
      const a = value(data, claim.a);
      const b = value(data, claim.b);
      return claim.relation === "higher" ? a > b : a < b;
    }
    case "change": {
      const t = table(data, claim);
      const from = t.cells[claim.row][claim.from];
      const to = t.cells[claim.row][claim.to];
      const change = claim.unit === "percent" ? ((to - from) / from) * 100 : to - from;
      if ((change > 0 ? "rose" : "fell") !== claim.direction) return false;
      return compare(Math.abs(change), claim.comparator, claim.threshold);
    }
    case "share": {
      const t = table(data, claim.cell);
      const share = (value(data, claim.cell) / totalOf(t, claim.cell.col)) * 100;
      return compare(share, claim.comparator, claim.threshold);
    }
    case "rank": {
      const t = table(data, claim);
      const rows = t.rows
        .map((label, row) => ({ label, row, v: t.cells[row][claim.col] }))
        .filter(
          ({ label, row }) => label !== "Others" && !(t.hasTotal && row === t.rows.length - 1),
        )
        .sort((x, y) => y.v - x.v);
      const at =
        claim.position === "largest"
          ? rows[0]
          : claim.position === "second"
            ? rows[1]
            : rows[rows.length - 1];
      return at.row === claim.row;
    }
    case "threshold":
      return compare(value(data, claim.cell), claim.comparator, claim.threshold);
    case "exact":
      return value(data, claim.cell) === claim.value;
    case "revenuePerEmployee": {
      const income = data.tabs.income[0];
      const staff = data.tabs.employees[0];
      const perHead = (totalOf(income, claim.col) * 1000) / totalOf(staff, claim.col);
      return compare(perHead, claim.comparator, claim.threshold);
    }
    case "costRatio": {
      const ratio =
        (totalOf(data.tabs.costs[0], claim.col) / totalOf(data.tabs.income[0], claim.col)) * 100;
      return compare(ratio, claim.comparator, claim.threshold);
    }
    case "netMargin": {
      const margin =
        (data.tabs.roe[0].cells[0][claim.col] / totalOf(data.tabs.income[0], claim.col)) * 100;
      return compare(margin, claim.comparator, claim.threshold);
    }
    case "plannedHeadcount": {
      const staff = data.tabs.employees[0];
      const planned = totalOf(staff, 2) + data.tabs.outlook[0].cells[1][0];
      return compare(planned, claim.comparator, claim.threshold);
    }
    case "cannotSay":
      throw new Error("not a true-or-false claim");
  }
}

/**
 * The gap between the figure a claim turns on and the threshold it quotes,
 * as the pair (gap, percentLike), recomputed here so the margin rule in the
 * module is checked rather than trusted.
 */
function slowMargin(
  data: CompanyData,
  claim: Claim,
): { gap: number; percent: boolean; base: number } {
  switch (claim.kind) {
    case "compare": {
      const a = value(data, claim.a);
      const b = value(data, claim.b);
      const unit = table(data, claim.a).rowUnits[claim.a.row];
      return {
        gap: Math.abs(a - b),
        percent: unit === "%" || unit === "years",
        base: Math.max(a, b),
      };
    }
    case "change": {
      const t = table(data, claim);
      const from = t.cells[claim.row][claim.from];
      const to = t.cells[claim.row][claim.to];
      const change = claim.unit === "percent" ? ((to - from) / from) * 100 : to - from;
      return { gap: Math.abs(Math.abs(change) - claim.threshold), percent: true, base: 0 };
    }
    case "share": {
      const t = table(data, claim.cell);
      const share = (value(data, claim.cell) / totalOf(t, claim.cell.col)) * 100;
      return { gap: Math.abs(share - claim.threshold), percent: true, base: 0 };
    }
    case "rank": {
      const t = table(data, claim);
      const mine = t.cells[claim.row][claim.col];
      const unit = t.rowUnits[claim.row];
      let gap = Infinity;
      let base = 0;
      t.rows.forEach((label, row) => {
        if (row === claim.row || label === "Others" || (t.hasTotal && row === t.rows.length - 1))
          return;
        const other = t.cells[row][claim.col];
        const percent = unit === "%" || unit === "years";
        const relative = percent
          ? Math.abs(other - mine)
          : Math.abs(other - mine) / Math.max(other, mine);
        if (relative < gap) {
          gap = relative;
          base = 1;
        }
      });
      return { gap, percent: unit === "%" || unit === "years", base };
    }
    case "threshold": {
      const v = value(data, claim.cell);
      const unit = table(data, claim.cell).rowUnits[claim.cell.row];
      return {
        gap: Math.abs(v - claim.threshold),
        percent: unit === "%" || unit === "years",
        base: Math.max(Math.abs(v), Math.abs(claim.threshold)),
      };
    }
    case "exact":
      return { gap: Infinity, percent: false, base: 1 };
    case "revenuePerEmployee": {
      const perHead =
        (totalOf(data.tabs.income[0], claim.col) * 1000) /
        totalOf(data.tabs.employees[0], claim.col);
      return {
        gap: Math.abs(perHead - claim.threshold),
        percent: false,
        base: Math.max(perHead, claim.threshold),
      };
    }
    case "costRatio": {
      const ratio =
        (totalOf(data.tabs.costs[0], claim.col) / totalOf(data.tabs.income[0], claim.col)) * 100;
      return { gap: Math.abs(ratio - claim.threshold), percent: true, base: 0 };
    }
    case "netMargin": {
      const margin =
        (data.tabs.roe[0].cells[0][claim.col] / totalOf(data.tabs.income[0], claim.col)) * 100;
      return { gap: Math.abs(margin - claim.threshold), percent: true, base: 0 };
    }
    case "plannedHeadcount": {
      const planned = totalOf(data.tabs.employees[0], 2) + data.tabs.outlook[0].cells[1][0];
      return {
        gap: Math.abs(planned - claim.threshold),
        percent: false,
        base: Math.max(planned, claim.threshold),
      };
    }
    case "cannotSay":
      throw new Error("not a true-or-false claim");
  }
}

/** Whether a claim clears the margin rule: 1.5 points for percentages, 3% otherwise. */
function slowClear(data: CompanyData, claim: Claim): boolean {
  const { gap, percent, base } = slowMargin(data, claim);
  if (claim.kind === "rank") return percent ? gap >= 1.5 : gap >= 0.03;
  return percent ? gap >= 1.5 : gap >= 0.03 * base;
}

/* -------------------------------------------------------------------------
 * The company.
 * ---------------------------------------------------------------------- */

/** The tabs a generated session carries, which the generator never omits. */
function tabsOf(problems: DataStatementsProblem[]): CompanyData {
  const data = sessionData(problems);
  if (!data) throw new Error("session without tabs");
  return data;
}

describe("generateCompanyData", () => {
  it("keeps every tab internally consistent, across many seeds", () => {
    for (const seed of SEEDS) {
      const data = generateCompanyData(seeded(seed));

      for (const tab of DATA_TABS) {
        for (const t of data.tabs[tab]) {
          expect(t.cells.length).toBe(t.rows.length);
          expect(t.rowUnits.length).toBe(t.rows.length);
          for (const row of t.cells) expect(row.length).toBe(t.cols.length);
          if (!t.hasTotal) continue;
          const last = t.rows.length - 1;
          for (let col = 0; col < t.cols.length; col += 1) {
            const sum = t.cells.slice(0, last).reduce((acc, row) => acc + row[col], 0);
            expect(t.cells[last][col]).toBe(sum);
          }
        }
      }

      // Market shares sum to 100 in each year, and every row is visible.
      const market = data.tabs.market[0];
      for (let col = 0; col < market.cols.length; col += 1) {
        const sum = market.cells.reduce((acc, row) => acc + row[col], 0);
        expect(sum).toBe(100);
        for (const row of market.cells) expect(row[col]).toBeGreaterThanOrEqual(5);
      }
      expect(market.rows[0]).toBe(data.company);
      expect(market.rows.slice(1, 4)).toEqual(data.competitors);
      expect(market.rows[4]).toBe("Others");
      expect(market.rows).not.toContain(data.absentCompetitor);

      // Net income is revenue less every cost line, and the ratio follows.
      const income = data.tabs.income[0];
      const costs = data.tabs.costs[0];
      const roe = data.tabs.roe[0];
      for (let col = 0; col < 3; col += 1) {
        const revenue = income.cells[income.rows.length - 1][col];
        const spent = costs.cells[costs.rows.length - 1][col];
        expect(roe.cells[0][col]).toBe(revenue - spent);
        expect(roe.cells[0][col]).toBeGreaterThan(0);
        const ratio = Math.round((roe.cells[0][col] / roe.cells[1][col]) * 1000) / 10;
        expect(roe.cells[2][col]).toBe(ratio);
      }

      // Three consecutive years everywhere, the share tab on the last two,
      // the outlook on the year after.
      expect(data.years).toEqual([data.years[0], data.years[0] + 1, data.years[0] + 2]);
      expect(income.cols).toEqual(data.years.map(String));
      expect(market.cols).toEqual(data.years.slice(1).map(String));
      expect(data.outlookYear).toBe(data.years[2] + 1);
      expect(data.tabs.outlook[0].cols).toEqual([String(data.outlookYear)]);

      // A planned cut never removes more than a quarter of the staff.
      expect(plannedHeadcount(data)!).toBeGreaterThan(0);
    }
  });

  it("scans every cell into the present-fact set", () => {
    const data = generateCompanyData(seeded(3));
    const facts = presentFacts(data);
    for (const tab of DATA_TABS) {
      for (const t of data.tabs[tab]) {
        const topic = t.title.replace(/\s*\([^)]*\)\s*$/, "");
        for (const row of t.rows) {
          const subject = row.replace(/\s*\([^)]*\)\s*$/, "");
          for (const col of t.cols) expect(facts.has(factKey(topic, subject, col))).toBe(true);
        }
      }
    }
    expect(factIsAbsent(data, factKey("Revenue by division", "Nowhere", "2000"))).toBe(true);
    expect(
      factIsAbsent(
        data,
        factKey("Revenue by division", data.tabs.income[0].rows[0], data.tabs.income[0].cols[0]),
      )).toBe(false);
  });
});

/* -------------------------------------------------------------------------
 * The session.
 * ---------------------------------------------------------------------- */

describe("generateDataStatementsSession", () => {
  const sessions = SEEDS.map((seed) => {
    const problems = generateDataStatementsSession(seeded(seed));
    return { seed, problems, data: tabsOf(problems) };
  });

  it("issues thirty seven well formed statements about one company", () => {
    for (const { problems, data } of sessions) {
      expect(problems).toHaveLength(DATA_STATEMENTS_COUNT);
      expect(isDataStatementsSession(problems)).toBe(true);
      expect(sessionData(problems)).toBe(data);
      // One copy of the tabs, on the first problem, so a stored session is a
      // few kilobytes rather than thirty seven copies of six tables.
      expect(problems.filter((problem) => problem.data).length).toBe(1);
      for (const problem of problems) {
        expect(isDataStatementsProblem(problem)).toBe(true);
        expect(problem.statement.length).toBeGreaterThan(10);
        expect(problem.statement.endsWith(".")).toBe(true);
        expect(problem.explanation.length).toBeGreaterThan(10);
        expect(DATA_TABS).toContain(problem.tab);
        expect(DATA_ANSWERS).toContain(problem.answer);
      }
    }
  });

  it("splits the answers roughly a third each way", () => {
    for (const { problems } of sessions) {
      const counts = { true: 0, false: 0, cannot_say: 0 };
      for (const problem of problems) counts[problem.answer] += 1;
      for (const answer of DATA_ANSWERS) {
        expect(counts[answer]).toBeGreaterThanOrEqual(8);
      }
      expect(counts.true + counts.false + counts.cannot_say).toBe(DATA_STATEMENTS_COUNT);
    }
  });

  it("does not sort the answers, and spreads the statements across the tabs", () => {
    for (const { problems } of sessions) {
      // A run of the same answer eight long would mean the shuffle is broken.
      let longest = 1;
      let run = 1;
      for (let i = 1; i < problems.length; i += 1) {
        run = problems[i].answer === problems[i - 1].answer ? run + 1 : 1;
        longest = Math.max(longest, run);
      }
      expect(longest).toBeLessThan(8);
      const tabs = new Set(problems.map((p) => p.tab));
      expect(tabs.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("has every true or false verdict agree with an independent recomputation", () => {
    for (const { problems, data } of sessions) {
      for (const problem of problems) {
        if (problem.claim.kind === "cannotSay") continue;
        const truth = slowTruth(data, problem.claim);
        expect(problem.answer).toBe(truth ? "true" : "false");
        const verdict = assessClaim(data, problem.claim);
        expect(verdict?.truth).toBe(truth);
        expect(verdict?.clear).toBe(true);
      }
    }
  });

  it("keeps every true or false figure clear of its threshold by the margin rule", () => {
    for (const { problems, data } of sessions) {
      for (const problem of problems) {
        if (problem.claim.kind === "cannotSay") continue;
        expect(slowClear(data, problem.claim)).toBe(true);
      }
    }
  });

  it("has every cannot say statement reference a fact no tab holds", () => {
    for (const { problems, data } of sessions) {
      for (const problem of problems) {
        if (problem.answer !== "cannot_say") continue;
        expect(problem.claim.kind).toBe("cannotSay");
        const fact = (problem.claim as { fact: string }).fact;
        expect(factIsAbsent(data, fact)).toBe(true);
        // And the reverse: a statement whose claim the tabs can evaluate is
        // never labelled cannot say.
        expect(assessClaim(data, problem.claim)).toBeNull();
      }
      // The trap statements name a real entity: a division, region, rival,
      // year or the company itself, so they cannot be dismissed on sight.
      const names = [
        data.company,
        data.absentCompetitor,
        ...data.competitors,
        ...data.tabs.income[0].rows,
        ...data.tabs.employees[0].rows,
        ...data.tabs.costs[0].rows,
        data.market,
        ...data.years.map(String),
        String(data.years[0] - 1),
        String(data.outlookYear),
      ];
      for (const problem of problems) {
        if (problem.answer !== "cannot_say") continue;
        expect(
          names.some((name) => problem.statement.includes(name))).toBe(true);
      }
    }
  });

  it("never repeats a statement or asks the same question twice", () => {
    for (const { problems } of sessions) {
      const texts = new Set(problems.map((p) => p.statement));
      expect(texts.size).toBe(DATA_STATEMENTS_COUNT);
      const keys = new Set(problems.map((p) => claimKey(p.claim)));
      expect(keys.size).toBe(DATA_STATEMENTS_COUNT);
    }
  });

  it("is reproducible from a seed", () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const a = generateDataStatementsSession(seeded(seed));
      const b = generateDataStatementsSession(seeded(seed));
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
    expect(JSON.stringify(generateDataStatementsSession(seeded(1)))).not.toBe(
      JSON.stringify(generateDataStatementsSession(seeded(2))),
    );
  });

  it("uses every claim family somewhere across the seeds", () => {
    const kinds = new Set<string>();
    for (const { problems } of sessions) for (const p of problems) kinds.add(p.claim.kind);
    for (const kind of [
      "compare",
      "change",
      "share",
      "rank",
      "threshold",
      "exact",
      "revenuePerEmployee",
      "costRatio",
      "netMargin",
      "plannedHeadcount",
      "cannotSay",
    ]) {
      expect(kinds).toContain(kind);
    }
  });

  it("names the tab the evidence is on, or for a derived figure the tab you end on", () => {
    for (const { problems } of sessions) {
      for (const problem of problems) {
        const claim = problem.claim;
        if (claim.kind === "compare") expect(problem.tab).toBe(claim.a.tab);
        if (claim.kind === "change" || claim.kind === "rank")
          expect(problem.tab).toBe(claim.tab);
        if (claim.kind === "share" || claim.kind === "threshold") {
          expect(problem.tab).toBe(claim.cell.tab);
        }
        if (claim.kind === "exact" || claim.kind === "plannedHeadcount") {
          expect(problem.tab).toBe("outlook");
        }
        if (claim.kind === "revenuePerEmployee") expect(problem.tab).toBe("employees");
        if (claim.kind === "costRatio") expect(problem.tab).toBe("costs");
        if (claim.kind === "netMargin") expect(problem.tab).toBe("roe");
        // Two-tab statements say so in the review.
        if (
          claim.kind === "revenuePerEmployee" ||
          claim.kind === "costRatio" ||
          claim.kind === "netMargin" ||
          claim.kind === "plannedHeadcount"
        ) {
          expect(problem.explanation.startsWith("Two tabs:")).toBe(true);
        }
      }
    }
  });
});

/* -------------------------------------------------------------------------
 * Helpers and constants.
 * ---------------------------------------------------------------------- */

describe("constants and helpers", () => {
  it("exposes the reported clock and count", () => {
    expect(DATA_STATEMENTS_DURATION).toBe(720);
    expect(DATA_STATEMENTS_COUNT).toBe(37);
    expect(DATA_STATEMENTS_MAX_SCORE).toBe(37);
  });

  it("applies the margin rule as documented", () => {
    expect(clearlyApart(10, 11.5, true)).toBe(true);
    expect(clearlyApart(10, 11.4, true)).toBe(false);
    // Three per cent of the larger figure, so 100 against 103 is just short.
    expect(clearlyApart(100, 104, false)).toBe(true);
    expect(clearlyApart(100, 103, false)).toBe(false);
  });

  it("formats figures the way the tables show them", () => {
    expect(thousands(1234567)).toBe("1,234,567");
    expect(thousands(-1200)).toBe("-1,200");
    expect(thousands(12.5)).toBe("12.5");
    expect(formatValue(142, "£m")).toBe("£142m");
    expect(formatValue(12.5, "%")).toBe("12.5%");
    expect(formatValue(3200, "people")).toBe("3,200");
    expect(formatValue(400, "delta")).toBe("+400");
    expect(formatValue(-200, "delta")).toBe("-200");
    expect(formatValue(41.3, "years")).toBe("41.3");
    expect(formatValue(3, "count")).toBe("3");
  });

  it("computes the two-tab figures from the totals", () => {
    const data = generateCompanyData(seeded(9));
    const income = data.tabs.income[0];
    const costs = data.tabs.costs[0];
    const staff = data.tabs.employees[0];
    const revenue = income.cells[income.rows.length - 1][1];
    const spent = costs.cells[costs.rows.length - 1][1];
    const heads = staff.cells[staff.rows.length - 1][1];
    expect(revenuePerEmployee(data, 1)).toBeCloseTo((revenue * 1000) / heads, 6);
    expect(costRatio(data, 1)).toBeCloseTo((spent / revenue) * 100, 6);
    expect(netMargin(data, 1)).toBeCloseTo(((revenue - spent) / revenue) * 100, 6);
    expect(plannedHeadcount(data)).toBe(
      staff.cells[staff.rows.length - 1][2] + data.tabs.outlook[0].cells[1][0],
    );
  });

  it("recognises answers and problem shapes", () => {
    expect(isDataAnswer("true")).toBe(true);
    expect(isDataAnswer("cannot_say")).toBe(true);
    expect(isDataAnswer("maybe")).toBe(false);
    expect(isDataAnswer(1)).toBe(false);
    const session = generateDataStatementsSession(seeded(4));
    const problem = session[0];
    const tabs = tabsOf(session);
    expect(isDataStatementsProblem(problem)).toBe(true);
    expect(isDataStatementsProblem(session[1])).toBe(true);
    expect(isDataStatementsSession(session)).toBe(true);
    expect(isDataStatementsProblem(null)).toBe(false);
    expect(isDataStatementsProblem({ ...problem, answer: "yes" })).toBe(false);
    const broken: DataStatementsProblem = {
      ...problem,
      data: { ...tabs, tabs: { ...tabs.tabs, roe: [] } },
    };
    expect(isDataStatementsProblem(broken)).toBe(false);
    // Sound problems with no tabs anywhere give the page nothing to draw.
    expect(isDataStatementsSession(session.map((item) => ({ ...item, data: undefined })))).toBe(
      false,
    );
    expect(isDataStatementsSession([])).toBe(false);
  });

  it("returns null for a claim the data cannot settle", () => {
    const data = generateCompanyData(seeded(5));
    expect(assessClaim(data, { kind: "cannotSay", fact: "x" })).toBeNull();
    expect(
      assessClaim(data, {
        kind: "threshold",
        cell: { tab: "income", table: 0, row: 99, col: 0 },
        comparator: "more",
        threshold: 1,
      })).toBeNull();
  });
});
