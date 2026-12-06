// Copied from the website (simplytk-mentor-hub src/lib/numerical-reasoning.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * Numerical reasoning: read a business table, answer one question about it,
 * five options, twelve times in eighteen minutes.
 *
 * This is the shape of the multiple-choice numerical tests the big graduate
 * recruiters buy in: SHL's numerical tests (PwC, KPMG and Standard
 * Chartered, and as reported at Barclays, Deutsche Bank and Jefferies),
 * Cappfinity's numerical module inside its immersive assessments (reported
 * at HSBC and Lloyds) and Korn Ferry's Talent Q Elements numerical (reported
 * at Citi and Macquarie). All three show a table or chart and ask one thing
 * about it: which row is largest, what share of the total, what the change
 * was, what a figure works out to per head, what next year looks like at a
 * given growth rate, what a sterling figure is in dollars. The arithmetic is
 * never hard. What the clock punishes is reading the wrong row, ignoring the
 * unit in the column header, and dividing by the wrong base.
 *
 * Every item here is a generated dataset plus one question, and every wrong
 * option is the number a specific mistake produces: the wrong row, the wrong
 * column, the inverted ratio, the percentage of the wrong base, a slipped
 * decimal. That is what makes a guess cost something. A wrong option that is
 * merely random can be ruled out by estimating; a wrong option that is the
 * answer to a nearby question cannot.
 *
 * The hard part of generating this format is not the arithmetic, it is making
 * sure an item has exactly one defensible answer. Two options that round to
 * neighbouring values, or a "which row is largest" where two rows tie within
 * a rounding error, is an item the player cannot get right on merit.
 * `checkNumericalProblem` recomputes the answer from the table and refuses
 * any item whose distractors sit inside the rounding tolerance, and the
 * generator throws such items away rather than serve them.
 *
 * Pure, and rand is injectable, so the server and the page generate the same
 * session from the same seed and the tests can reproduce any item. See
 * docs/numerical-reasoning.md for where the format came from and which parts
 * are reported rather than published.
 */

/**
 * Seconds per run: twelve questions in eighteen minutes, ninety seconds each.
 *
 * The three providers pace differently. SHL Verify Interactive is reported at
 * 10 questions in 18 minutes (108 seconds each) and classic Verify at 18 in
 * 25 (83 seconds); Cappfinity's module is 12 chart or table questions with a
 * per-question timer; Talent Q Elements gives 75 to 90 seconds an item. Ninety
 * seconds sits in the middle of all of them, and twelve items is Cappfinity's
 * count and Talent Q's.
 */
export const NUMERICAL_DURATION = 1080;

/** Questions per run, ordered easiest family first. */
export const NUMERICAL_ITEM_COUNT = 12;

/** One point per correct answer, nothing deducted, so the cap is the count. */
export const NUMERICAL_MAX_SCORE = NUMERICAL_ITEM_COUNT;

/** Options per question. Fixed by the format. */
export const NUMERICAL_OPTION_COUNT = 5;

/**
 * The question families, in the order the run ramps through them.
 *
 * Tier 1 reads the table and does one operation. Tier 2 needs a base or a
 * denominator chosen correctly. Tier 3 needs two steps, or a figure that is
 * not in the table (an exchange rate, a weighting), before the arithmetic.
 */
export const NUMERICAL_FAMILIES = [
  "readCompare",
  "percentOfTotal",
  "differenceSum",
  "percentChange",
  "ratio",
  "projection",
  "weightedAverage",
  "conversion",
  "twoStep",
] as const;
export type NumericalFamily = (typeof NUMERICAL_FAMILIES)[number];

export const FAMILY_TIERS: Record<NumericalFamily, 1 | 2 | 3> = {
  readCompare: 1,
  percentOfTotal: 1,
  differenceSum: 1,
  percentChange: 2,
  ratio: 2,
  projection: 2,
  weightedAverage: 3,
  conversion: 3,
  twoStep: 3,
};

/** What each family is called in the review, once the run is over. */
export const FAMILY_NAMES: Record<NumericalFamily, string> = {
  readCompare: "Read and compare",
  percentOfTotal: "Percentage of total",
  differenceSum: "Difference and sum",
  percentChange: "Percentage change",
  ratio: "Ratio",
  projection: "Projection",
  weightedAverage: "Weighted average",
  conversion: "Currency conversion",
  twoStep: "Two steps",
};

/**
 * Which tier each question in a run is drawn from: four easy, four middling,
 * four hard. Each tier holds three families and serves four questions, so
 * every family appears at least once in every run and one per tier twice.
 */
export const NUMERICAL_PLAN: readonly (1 | 2 | 3)[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

/**
 * Every table has the same four columns under different names: a money
 * figure for the prior year, the same figure for the current year, the
 * current year's costs, and a count (people, units, clients, orders). That
 * is enough to ask every family's question, and keeping the roles fixed is
 * what lets one solver recompute any item from its table and parameters.
 */
export type ColumnKey = "prior" | "current" | "cost" | "count";
export const COLUMN_KEYS: readonly ColumnKey[] = ["prior", "current", "cost", "count"];

/** The unit money columns are stated in. The header says so, and so do the options. */
export type MoneyUnit = "£000s" | "£m";

/** Pounds per table unit. */
const MONEY_SCALE: Record<MoneyUnit, number> = { "£000s": 1_000, "£m": 1_000_000 };

/**
 * The precision money answers are given to, in pounds: the nearest £1,000 on
 * a table in thousands, the nearest £0.1m on a table in millions. Both are
 * the last digit the table itself shows, so the answer is never more precise
 * than the data.
 */
const MONEY_STEP: Record<MoneyUnit, number> = { "£000s": 1_000, "£m": 100_000 };

export interface NumericalColumn {
  key: ColumnKey;
  label: string;
  /** "£000s", "£m", "000s" or "" for a plain count. Shown in the header. */
  unit: string;
}

export interface NumericalRow {
  label: string;
  values: Record<ColumnKey, number>;
}

export interface NumericalTable {
  title: string;
  /** What one row is: "Region", "Office", "Product line". Heads the first column. */
  rowLabel: string;
  columns: NumericalColumn[];
  rows: NumericalRow[];
}

/**
 * What the question asked, precisely enough for `solveNumerical` to recompute
 * the answer from the table without parsing the prose. Which fields are set
 * depends on the family.
 */
export interface NumericalParams {
  /** The row the question is about. */
  row?: string;
  /** The second row, for a sum or difference. */
  rowB?: string;
  /** The column the question is about; defaults to the current year. */
  column?: ColumnKey;
  /** Projection: the percentage rise (or, negative, fall). */
  percent?: number;
  /** Conversion: units of the foreign currency per pound. */
  rate?: number;
  /** Conversion: the foreign currency's symbol. */
  currency?: string;
  /** Which form of the family the question takes. */
  variant?: string;
}

export interface NumericalProblem {
  table: NumericalTable;
  question: string;
  /** Five, shuffled, formatted exactly as displayed. */
  options: string[];
  /** The correct option, exactly as it appears in `options`. */
  answer: string;
  family: NumericalFamily;
  params: NumericalParams;
  /** How to get it, in one or two sentences, shown in the review. */
  explanation: string;
}

/* -------------------------------------------------------------------------
 * Datasets.
 * ---------------------------------------------------------------------- */

interface Scenario {
  title: string;
  rowLabel: string;
  rowsPlural: string;
  rowPool: readonly string[];
  /** Whether rows keep the pool's order (quarters do) or are drawn at random. */
  ordered: boolean;
  moneyUnit: MoneyUnit;
  /** Prior-year money figure, in table units, inclusive. */
  moneyRange: readonly [number, number];
  labels: Record<ColumnKey, string>;
  countUnit: "" | "000s";
  /**
   * Money per count unit, in table units, that keeps the ratio realistic.
   * Revenue per employee lands between £35k and £300k; a laptop sells for
   * pounds, not thousands of pounds.
   */
  perCount: readonly [number, number];
  /** "per employee", "per unit sold": the noun after "per". */
  perNoun: string;
  /** The money figure in prose: "revenue", "fee income". */
  measure: string;
}

/**
 * Five settings, so a run does not look like the same table twelve times.
 * Magnitudes are chosen to read as a real firm's numbers: regional revenue in
 * the low millions, a fund's fee revenue in tens of millions, product lines
 * shifting tens of thousands of units.
 */
const SCENARIOS: readonly Scenario[] = [
  {
    title: "Revenue and costs by region",
    rowLabel: "Region",
    rowsPlural: "regions",
    rowPool: ["North", "South", "East", "West", "Central", "Midlands", "Scotland", "Wales"],
    ordered: false,
    moneyUnit: "£000s",
    moneyRange: [600, 9800],
    labels: {
      prior: "Revenue 2024",
      current: "Revenue 2025",
      cost: "Costs 2025",
      count: "Headcount",
    },
    countUnit: "",
    perCount: [35, 300],
    perNoun: "employee",
    measure: "revenue",
  },
  {
    title: "Fee income and costs by office",
    rowLabel: "Office",
    rowsPlural: "offices",
    rowPool: [
      "London",
      "Manchester",
      "Edinburgh",
      "Bristol",
      "Leeds",
      "Birmingham",
      "Glasgow",
      "Cardiff",
    ],
    ordered: false,
    moneyUnit: "£000s",
    moneyRange: [600, 9800],
    labels: {
      prior: "Fee income 2024",
      current: "Fee income 2025",
      cost: "Operating costs 2025",
      count: "Staff",
    },
    countUnit: "",
    perCount: [35, 300],
    perNoun: "member of staff",
    measure: "fee income",
  },
  {
    title: "Sales and costs by product line",
    rowLabel: "Product line",
    rowsPlural: "product lines",
    rowPool: ["Laptops", "Tablets", "Phones", "Monitors", "Printers", "Headphones", "Keyboards"],
    ordered: false,
    moneyUnit: "£000s",
    moneyRange: [600, 9800],
    labels: {
      prior: "Sales 2024",
      current: "Sales 2025",
      cost: "Cost of sales 2025",
      count: "Units sold",
    },
    countUnit: "000s",
    perCount: [5, 200],
    perNoun: "unit sold",
    measure: "sales",
  },
  {
    title: "Fee revenue and costs by fund",
    rowLabel: "Fund",
    rowsPlural: "funds",
    rowPool: [
      "Equity fund",
      "Bond fund",
      "Property fund",
      "Index fund",
      "Balanced fund",
      "Growth fund",
    ],
    ordered: false,
    moneyUnit: "£m",
    moneyRange: [12, 98],
    labels: {
      prior: "Fee revenue 2024",
      current: "Fee revenue 2025",
      cost: "Operating costs 2025",
      count: "Clients",
    },
    countUnit: "000s",
    perCount: [0.2, 2],
    perNoun: "client",
    measure: "fee revenue",
  },
  {
    title: "Quarterly revenue and costs",
    rowLabel: "Quarter",
    rowsPlural: "quarters",
    rowPool: ["Q1", "Q2", "Q3", "Q4"],
    ordered: true,
    moneyUnit: "£000s",
    moneyRange: [600, 9800],
    labels: {
      prior: "Revenue 2024",
      current: "Revenue 2025",
      cost: "Costs 2025",
      count: "Orders",
    },
    countUnit: "000s",
    perCount: [20, 400],
    perNoun: "order",
    measure: "revenue",
  },
];

function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

/** Fisher-Yates, seeded, so a shuffled item is reproducible. */
function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One table for a scenario. Every value is an integer in the column's unit,
 * because that is how these tables are printed, and because a whole-number
 * table is what makes "to the nearest £1,000" a meaningful precision rather
 * than a restatement of the data.
 */
function generateTable(scenario: Scenario, rowCount: number, rand: () => number): NumericalTable {
  const names = scenario.ordered
    ? scenario.rowPool.slice(0, rowCount)
    : shuffle(scenario.rowPool, rand).slice(0, rowCount);
  const rows: NumericalRow[] = names.map((label) => {
    const prior = randInt(rand, scenario.moneyRange[0], scenario.moneyRange[1]);
    // Year on year movement between a 22% fall and a 32% rise, so the
    // percentage changes are the size candidates meet in practice.
    const current = Math.max(1, Math.round(prior * (0.78 + rand() * 0.54)));
    // Costs between 55% and 92% of the current figure: every row is
    // profitable, with margins spread widely enough to rank.
    const cost = Math.max(1, Math.round(current * (0.55 + rand() * 0.37)));
    const per = scenario.perCount[0] + rand() * (scenario.perCount[1] - scenario.perCount[0]);
    const count = Math.max(2, Math.round(current / per));
    return { label, values: { prior, current, cost, count } };
  });
  return {
    title: scenario.title,
    rowLabel: scenario.rowLabel,
    columns: COLUMN_KEYS.map((key) => ({
      key,
      label: scenario.labels[key],
      unit: key === "count" ? scenario.countUnit : scenario.moneyUnit,
    })),
    rows,
  };
}

/**
 * A table on its own, for a drill that asks its own question of it: a random
 * scenario, or one with unordered rows when the caller needs exactly the
 * number it asked for. The Capp-Style Assessment builds its rank-the-rows
 * items from these, so they read exactly like the tables in the pick items.
 */
export function generateNumericalTable(
  rowCount: number,
  rand: () => number = Math.random,
): NumericalTable {
  const scenario = pick(
    SCENARIOS.filter((s) => !s.ordered),
    rand,
  );
  return generateTable(scenario, Math.max(2, Math.min(rowCount, scenario.rowPool.length)), rand);
}

/* -------------------------------------------------------------------------
 * Formatting. Options are strings, so the formatter is part of the contract:
 * the server compares the submitted string against `answer`.
 * ---------------------------------------------------------------------- */

/** "1234567" to "1,234,567". Integers only; the sign is kept. */
export function formatCommas(value: number): string {
  const rounded = Math.round(value);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return rounded < 0 ? `-${digits}` : digits;
}

/** A number with commas and a fixed number of decimals: "1,562.1". */
export function formatNumber(value: number, decimals = 0): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole, fraction] = fixed.split(".");
  const text = formatCommas(Number(whole)) + (fraction ? `.${fraction}` : "");
  // "-0.0" is what toFixed gives a tiny negative; nobody wants to read it.
  return value < 0 && Number(fixed) !== 0 ? `-${text}` : text;
}

/**
 * A money amount in the table's precision: "£1,234,000" for a table in
 * thousands, "£12.3m" for one in millions. The symbol is a parameter so a
 * converted amount can be shown in dollars or euros the same way.
 */
export function formatMoney(pounds: number, unit: MoneyUnit, symbol = "£"): string {
  if (unit === "£m") return `${symbol}${(Math.round(pounds / 100_000) / 10).toFixed(1)}m`;
  return `${symbol}${formatCommas(Math.round(pounds / 1_000) * 1_000)}`;
}

/** A per-head or per-unit amount to a stated step in pounds: "£33,200". */
export function formatPounds(pounds: number, step: number, symbol = "£"): string {
  return `${symbol}${formatCommas(Math.round(pounds / step) * step)}`;
}

/** "24.0%", or "+12.3%" and "-4.5%" when the sign is part of the answer. */
export function formatPercent(value: number, signed = false): string {
  const rounded = Math.round(value * 10) / 10;
  const text = `${Math.abs(rounded).toFixed(1)}%`;
  if (rounded < 0) return `-${text}`;
  return signed && rounded > 0 ? `+${text}` : text;
}

/**
 * The step a per-head or per-unit answer is rounded to, from its size: the
 * nearest £100 on a revenue per employee, the nearest £10 on a fee per
 * client, the nearest £1 on the price of a keyboard. Two or three significant
 * figures whatever the magnitude, and stated in the question.
 */
export function poundsStep(pounds: number): number {
  const size = Math.abs(pounds);
  if (size >= 10_000) return 100;
  if (size >= 1_000) return 10;
  return 1;
}

/** "to the nearest £1,000", "to the nearest $0.1m". */
function precisionPhrase(unit: MoneyUnit, symbol = "£"): string {
  return unit === "£m"
    ? `to the nearest ${symbol}0.1m`
    : `to the nearest ${symbol}${formatCommas(MONEY_STEP[unit])}`;
}

/**
 * The number an option shows, read back from its string. This is how the
 * checker tells whether a distractor sits inside the answer's tolerance
 * without trusting the generator that produced it: percentages read as
 * themselves, money as pounds (an "m" suffix scales by a million), and any
 * symbol, comma or plus sign is ignored.
 */
export function parseOptionValue(option: string): number | null {
  const match = /-?\d[\d,]*(?:\.\d+)?/.exec(option);
  if (!match) return null;
  const value = Number(match[0].replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;
  return /m$/.test(option) ? value * 1_000_000 : value;
}

/* -------------------------------------------------------------------------
 * Solving: recomputing an item's answer from its table and parameters.
 * ---------------------------------------------------------------------- */

export type NumericalSolution =
  | {
      kind: "number";
      /** In display units: pounds, dollars, or percentage points. */
      value: number;
      /** The rounding step in the same units. */
      step: number;
      /** The value formatted as the option shows it. */
      text: string;
    }
  | {
      kind: "label";
      /** The row label that wins. */
      text: string;
      /** How far ahead the winner is of the runner up, as a share of the winner. */
      lead: number;
    };

/**
 * The least a "which row" answer may lead its runner up by, as a share of
 * the winning figure. Two profits of 1,230 and 1,225 are distinguishable in
 * principle and a coin toss under a clock; three per cent is enough that
 * the estimate a candidate should be making settles it.
 */
export const MIN_LABEL_LEAD = 0.03;

function moneyUnitOf(table: NumericalTable): MoneyUnit | null {
  const unit = table.columns.find((column) => column.key === "current")?.unit;
  return unit === "£000s" || unit === "£m" ? unit : null;
}

function countScaleOf(table: NumericalTable): number {
  return table.columns.find((column) => column.key === "count")?.unit === "000s" ? 1_000 : 1;
}

function findRow(table: NumericalTable, label: string | undefined): NumericalRow | null {
  if (label === undefined) return null;
  return table.rows.find((row) => row.label === label) ?? null;
}

function total(table: NumericalTable, key: ColumnKey): number {
  return table.rows.reduce((sum, row) => sum + row.values[key], 0);
}

function margin(row: NumericalRow): number {
  return ((row.values.current - row.values.cost) / row.values.current) * 100;
}

/** The row with the largest value in a column, or null when two tie for it. */
function largestBy(
  table: NumericalTable,
  metric: (row: NumericalRow) => number,
): NumericalRow | null {
  let best: NumericalRow | null = null;
  let tied = false;
  for (const row of table.rows) {
    if (!best || metric(row) > metric(best)) {
      best = row;
      tied = false;
    } else if (metric(row) === metric(best)) {
      tied = true;
    }
  }
  return tied ? null : best;
}

function labelSolution(
  table: NumericalTable,
  metric: (row: NumericalRow) => number,
): NumericalSolution | null {
  const scores = table.rows.map(metric).sort((a, b) => b - a);
  const best = largestBy(table, metric);
  if (!best || scores.length < 2 || scores[0] <= 0) return null;
  return { kind: "label", text: best.label, lead: (scores[0] - scores[1]) / scores[0] };
}

/** How one family's numeric answer is written, so options share a format. */
export function formatNumericalValue(
  family: NumericalFamily,
  table: NumericalTable,
  params: NumericalParams,
  value: number,
  step: number,
): string {
  const unit = moneyUnitOf(table) ?? "£000s";
  switch (family) {
    case "percentOfTotal":
    case "twoStep":
      return formatPercent(value);
    case "percentChange":
      return formatPercent(value, true);
    case "differenceSum":
    case "projection":
      return formatMoney(value, unit);
    case "conversion":
      return formatMoney(value, unit, params.currency ?? "$");
    case "ratio":
    case "weightedAverage":
      return formatPounds(value, step);
    case "readCompare":
      return String(value);
  }
}

/**
 * The answer to an item, recomputed from its table and parameters.
 *
 * This is the function the checker trusts, and it deliberately knows nothing
 * about how the item was generated: it reads the roles off the table, does
 * the arithmetic the family names, and formats the result the way the
 * options are formatted. Null when the parameters do not name a row or
 * column the table has, or when a "which row" question has a tie.
 */
export function solveNumerical(
  table: NumericalTable,
  family: NumericalFamily,
  params: NumericalParams,
): NumericalSolution | null {
  const unit = moneyUnitOf(table);
  if (!unit || table.rows.length === 0) return null;
  const money = MONEY_SCALE[unit];
  const countScale = countScaleOf(table);
  const row = findRow(table, params.row);
  const column = params.column ?? "current";
  const number = (value: number, step: number): NumericalSolution => ({
    kind: "number",
    value,
    step,
    text: formatNumericalValue(family, table, params, value, step),
  });

  switch (family) {
    case "readCompare":
      return labelSolution(table, (r) =>
        params.variant === "growth"
          ? r.values.current - r.values.prior
          : r.values.current - r.values.cost,
      );
    case "percentOfTotal": {
      if (!row) return null;
      const sum = total(table, column);
      return sum > 0 ? number((row.values[column] / sum) * 100, 0.1) : null;
    }
    case "differenceSum": {
      const rowB = findRow(table, params.rowB);
      if (!row || !rowB || column === "count") return null;
      const a = row.values[column];
      const b = rowB.values[column];
      return number((params.variant === "difference" ? a - b : a + b) * money, MONEY_STEP[unit]);
    }
    case "percentChange": {
      if (!row || row.values.prior === 0) return null;
      return number(((row.values.current - row.values.prior) / row.values.prior) * 100, 0.1);
    }
    case "ratio": {
      if (!row || row.values.count === 0) return null;
      const value = (row.values.current * money) / (row.values.count * countScale);
      return number(value, poundsStep(value));
    }
    case "projection": {
      if (!row || column === "count" || typeof params.percent !== "number") return null;
      return number(row.values[column] * (1 + params.percent / 100) * money, MONEY_STEP[unit]);
    }
    case "weightedAverage": {
      const counts = total(table, "count");
      if (counts === 0) return null;
      const value = (total(table, "current") * money) / (counts * countScale);
      return number(value, poundsStep(value));
    }
    case "conversion": {
      if (!row || column === "count" || typeof params.rate !== "number") return null;
      return number(row.values[column] * params.rate * money, MONEY_STEP[unit]);
    }
    case "twoStep": {
      if (params.variant === "label") return labelSolution(table, margin);
      const top = largestBy(table, (r) => r.values.current);
      return top ? number(margin(top), 0.1) : null;
    }
  }
}

/**
 * Why a stored problem is not safe to serve, or null when it is.
 *
 * Recomputes the answer from the table, checks it is the option marked as
 * the answer, that there are five distinct options, and that no wrong option
 * lies within one rounding step of the true value, so a candidate who does
 * the arithmetic correctly and rounds as instructed lands on exactly one
 * option. For "which row" questions it checks the runner up is far enough
 * behind to be told apart, and that the options are the table's own rows.
 *
 * Exported because it is the check the module rests on, and the tests run
 * it over every item of many sessions.
 */
export function checkNumericalProblem(problem: NumericalProblem): string | null {
  const { table, options, answer } = problem;
  if (!Array.isArray(table.rows) || table.rows.length < 3 || table.rows.length > 5) {
    return "a table needs three to five rows";
  }
  if (
    table.columns.length !== COLUMN_KEYS.length ||
    COLUMN_KEYS.some((key, index) => table.columns[index]?.key !== key)
  ) {
    return "a table needs the four role columns in order";
  }
  for (const row of table.rows) {
    for (const key of COLUMN_KEYS) {
      const value = row.values[key];
      if (!Number.isFinite(value) || value < 0) return `row ${row.label} has a bad ${key}`;
    }
  }
  if (new Set(table.rows.map((row) => row.label)).size !== table.rows.length) {
    return "row labels repeat";
  }
  if (options.length !== NUMERICAL_OPTION_COUNT) return "an item needs five options";
  if (new Set(options).size !== options.length) return "options repeat";
  if (!options.includes(answer)) return "the answer is not among the options";

  const solution = solveNumerical(table, problem.family, problem.params);
  if (!solution) return "the answer could not be recomputed";
  if (solution.text !== answer) return `recomputed ${solution.text}, stored ${answer}`;
  if (solution.kind === "label") {
    if (solution.lead < MIN_LABEL_LEAD) return "the runner up is too close to call";
    const labels = table.rows.map((row) => row.label);
    if (labels.length !== NUMERICAL_OPTION_COUNT || options.some((o) => !labels.includes(o))) {
      return "row options must be the table's five rows";
    }
    return null;
  }
  for (const option of options) {
    if (option === answer) continue;
    const shown = parseOptionValue(option);
    if (shown === null) return `option ${option} is not a number`;
    if (Math.abs(shown - solution.value) <= solution.step) {
      return `option ${option} is within tolerance of the answer`;
    }
  }
  return null;
}

/* -------------------------------------------------------------------------
 * Generating.
 * ---------------------------------------------------------------------- */

/**
 * Picks four wrong options from the candidates a family's mistakes produce.
 *
 * A candidate is kept when it is at least two rounding steps and three per
 * cent from the answer and from every candidate already kept, so the five
 * options round to five different strings and estimating to a few per cent
 * genuinely separates them. `allow` drops the nonsensical: a negative cost, a
 * share of total above a hundred per cent. Null when the mistakes did not
 * produce four usable numbers, in which case the item is redrawn.
 */
function chooseDistractors(
  value: number,
  step: number,
  candidates: readonly number[],
  allow: (candidate: number) => boolean,
): number[] | null {
  const gap = Math.max(2 * step, Math.abs(value) * 0.03);
  const kept: number[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate) || !allow(candidate)) continue;
    if (Math.abs(candidate - value) < gap) continue;
    if (kept.some((k) => Math.abs(k - candidate) < gap)) continue;
    kept.push(candidate);
    if (kept.length === NUMERICAL_OPTION_COUNT - 1) return kept;
  }
  return null;
}

interface Draft {
  params: NumericalParams;
  question: string;
  explanation: string;
  /** Wrong answers specific mistakes produce, in display units. Empty for row answers. */
  distractors: number[];
  allow: (candidate: number) => boolean;
}

/** The mistakes that give a positive amount: a cost or a price is never negative. */
const positiveAmount = (step: number) => (candidate: number) => candidate >= 2 * step;
/** A share or a margin lives strictly inside 0 to 100. */
const share = (candidate: number) => candidate > 0 && candidate < 100;
const anything = () => true;

/** One item from a draft, or null when it cannot be made unambiguous. */
function finish(
  table: NumericalTable,
  family: NumericalFamily,
  draft: Draft,
  rand: () => number,
): NumericalProblem | null {
  const solution = solveNumerical(table, family, draft.params);
  if (!solution) return null;
  let options: string[];
  if (solution.kind === "label") {
    if (solution.lead < MIN_LABEL_LEAD) return null;
    options = shuffle(
      table.rows.map((row) => row.label),
      rand,
    );
  } else {
    const chosen = chooseDistractors(
      solution.value,
      solution.step,
      shuffle(draft.distractors, rand),
      draft.allow,
    );
    if (!chosen) return null;
    options = shuffle(
      [
        solution.text,
        ...chosen.map((c) => formatNumericalValue(family, table, draft.params, c, solution.step)),
      ],
      rand,
    );
  }
  const problem: NumericalProblem = {
    table,
    question: draft.question,
    options,
    answer: solution.text,
    family,
    params: draft.params,
    explanation: draft.explanation,
  };
  return checkNumericalProblem(problem) === null ? problem : null;
}

type FamilyDrafter = (
  scenario: Scenario,
  table: NumericalTable,
  rand: () => number,
) => Draft | null;

/** Two different rows, drawn at random. */
function twoRows(table: NumericalTable, rand: () => number): [NumericalRow, NumericalRow] {
  const [a, b] = shuffle(table.rows, rand);
  return [a, b];
}

const DRAFTERS: Record<NumericalFamily, FamilyDrafter> = {
  readCompare: (scenario, table, rand) => {
    const variant = pick(["profit", "growth"] as const, rand);
    const L = scenario.labels;
    const noun = scenario.rowLabel.toLowerCase();
    const metric = (row: NumericalRow) =>
      variant === "growth"
        ? row.values.current - row.values.prior
        : row.values.current - row.values.cost;
    const best = largestBy(table, metric);
    if (!best) return null;
    const listed = table.rows.map((row) => `${row.label} ${formatCommas(metric(row))}`).join(", ");
    return {
      params: { variant },
      question:
        variant === "profit"
          ? `Which ${noun} made the largest profit, taking profit as ${L.current} minus ${L.cost}?`
          : `Which ${noun} had the largest increase from ${L.prior} to ${L.current}?`,
      explanation: `${variant === "profit" ? `${L.current} minus ${L.cost}` : `${L.current} minus ${L.prior}`} for each ${noun}, in ${scenario.moneyUnit}: ${listed}. ${best.label} is the largest.`,
      distractors: [],
      allow: anything,
    };
  },

  percentOfTotal: (scenario, table, rand) => {
    const column = pick(COLUMN_KEYS, rand);
    const row = pick(table.rows, rand);
    const sum = total(table, column);
    const value = row.values[column];
    const pct = (value / sum) * 100;
    const L = scenario.labels;
    return {
      params: { row: row.label, column },
      question: `What percentage of the total ${L[column]} across all ${scenario.rowsPlural} came from ${row.label}, to one decimal place?`,
      explanation: `Total ${L[column]} is ${formatCommas(sum)} and ${row.label} is ${formatCommas(value)}: ${formatCommas(value)} ÷ ${formatCommas(sum)} × 100 = ${formatPercent(pct)}.`,
      distractors: [
        // The wrong row.
        ...table.rows.filter((r) => r !== row).map((r) => (r.values[column] / sum) * 100),
        // The right row in the wrong column.
        ...COLUMN_KEYS.filter((key) => key !== column).map(
          (key) => (row.values[key] / total(table, key)) * 100,
        ),
        // The wrong base: the rest of the table rather than all of it.
        (value / (sum - value)) * 100,
        // The complement: everyone else's share.
        ((sum - value) / sum) * 100,
        // A slipped decimal.
        pct / 10,
        pct * 10,
      ],
      allow: share,
    };
  },

  differenceSum: (scenario, table, rand) => {
    const variant = pick(["sum", "difference"] as const, rand);
    const column = pick(["prior", "current", "cost"] as const, rand);
    let [a, b] = twoRows(table, rand);
    if (variant === "difference" && a.values[column] < b.values[column]) [a, b] = [b, a];
    const va = a.values[column];
    const vb = b.values[column];
    if (variant === "difference" && va === vb) return null;
    const money = MONEY_SCALE[scenario.moneyUnit];
    const L = scenario.labels;
    const result = variant === "sum" ? va + vb : va - vb;
    const others = table.rows.filter((r) => r !== a && r !== b);
    return {
      params: { row: a.label, rowB: b.label, column, variant },
      question:
        variant === "sum"
          ? `What was the combined ${L[column]} of ${a.label} and ${b.label}?`
          : `By how much did ${L[column]} for ${a.label} exceed that for ${b.label}?`,
      explanation: `${formatCommas(va)} ${variant === "sum" ? "+" : "-"} ${formatCommas(vb)} = ${formatCommas(result)} in ${scenario.moneyUnit}, which is ${formatMoney(result * money, scenario.moneyUnit)}.`,
      distractors: [
        // The other operation.
        (variant === "sum" ? va - vb : va + vb) * money,
        // The same operation in the wrong column.
        ...(["prior", "current", "cost"] as const)
          .filter((key) => key !== column)
          .map((key) =>
            variant === "sum"
              ? (a.values[key] + b.values[key]) * money
              : Math.abs(a.values[key] - b.values[key]) * money,
          ),
        // One of the rows swapped for another.
        ...others.map((r) =>
          variant === "sum"
            ? (va + r.values[column]) * money
            : Math.abs(va - r.values[column]) * money,
        ),
        ...others.map((r) =>
          variant === "sum"
            ? (vb + r.values[column]) * money
            : Math.abs(r.values[column] - vb) * money,
        ),
        // A slipped decimal.
        result * money * 10,
        (result * money) / 10,
      ],
      allow: positiveAmount(MONEY_STEP[scenario.moneyUnit]),
    };
  },

  percentChange: (scenario, table, rand) => {
    const row = pick(table.rows, rand);
    const { prior, current, cost } = row.values;
    const value = ((current - prior) / prior) * 100;
    // A change under two per cent is a rounding question, not a change question.
    if (Math.abs(value) < 2) return null;
    const L = scenario.labels;
    return {
      params: { row: row.label },
      question: `What was the percentage change in ${scenario.measure} for ${row.label} from ${L.prior} to ${L.current}, to one decimal place?`,
      explanation: `(${formatCommas(current)} - ${formatCommas(prior)}) ÷ ${formatCommas(prior)} × 100 = ${formatPercent(value, true)}.`,
      distractors: [
        // Divided by the new figure instead of the old one.
        ((current - prior) / current) * 100,
        // The sign the wrong way round.
        -value,
        // The wrong row.
        ...table.rows
          .filter((r) => r !== row)
          .map((r) => ((r.values.current - r.values.prior) / r.values.prior) * 100),
        // Forgot to take the hundred off.
        (current / prior) * 100,
        // Costs against last year's revenue.
        ((cost - prior) / prior) * 100,
        // A slipped decimal.
        value / 10,
        value * 10,
      ],
      allow: anything,
    };
  },

  ratio: (scenario, table, rand) => {
    const row = pick(table.rows, rand);
    const money = MONEY_SCALE[scenario.moneyUnit];
    const countScale = countScaleOf(table);
    const { prior, current, cost, count } = row.values;
    const value = (current * money) / (count * countScale);
    const step = poundsStep(value);
    const L = scenario.labels;
    const thousand = scenario.countUnit === "000s" ? " thousand" : "";
    return {
      params: { row: row.label },
      question: `What was ${L.current} per ${scenario.perNoun} for ${row.label}, to the nearest £${formatCommas(step)}?`,
      explanation: `${L.current} for ${row.label} is £${formatCommas(current * money)} and ${L.count} is ${formatCommas(count)}${thousand}, so ${formatCommas(current * money)} ÷ ${formatCommas(count * countScale)} = £${formatNumber(value, 2)}, which is ${formatPounds(value, step)} to the nearest £${formatCommas(step)}.`,
      distractors: [
        // The wrong row.
        ...table.rows
          .filter((r) => r !== row)
          .map((r) => (r.values.current * money) / (r.values.count * countScale)),
        // The wrong column over the right count.
        (prior * money) / (count * countScale),
        (cost * money) / (count * countScale),
        // The whole table's ratio rather than this row's.
        (total(table, "current") * money) / (total(table, "count") * countScale),
        // A slipped decimal, and a count read in the wrong unit.
        value * 10,
        value / 10,
        value * 1000,
        value / 1000,
      ],
      allow: positiveAmount(step),
    };
  },

  projection: (scenario, table, rand) => {
    const row = pick(table.rows, rand);
    const column = pick(["current", "cost"] as const, rand);
    const rises = rand() < 0.65;
    const p = randInt(rand, 4, 18);
    const percent = rises ? p : -p;
    const money = MONEY_SCALE[scenario.moneyUnit];
    const base = row.values[column];
    const factor = 1 + percent / 100;
    const value = base * factor * money;
    const L = scenario.labels;
    const other = column === "current" ? "cost" : "current";
    return {
      params: { row: row.label, column, percent },
      question: `If ${L[column]} for ${row.label} ${rises ? "rises" : "falls"} by ${p}% next year, what will it be, ${precisionPhrase(scenario.moneyUnit)}?`,
      explanation: `${formatCommas(base)} × ${factor.toFixed(2)} = ${formatNumber(base * factor, 1)} in ${scenario.moneyUnit}, which is ${formatMoney(value, scenario.moneyUnit)}.`,
      distractors: [
        // The change applied the wrong way.
        base * (1 - percent / 100) * money,
        // Only the change, not the new figure.
        (base * p * money) / 100,
        // No change at all.
        base * money,
        // The percentage added on as if it were an amount in the table's unit.
        (base + p) * money,
        // The wrong row, the wrong column.
        ...table.rows.filter((r) => r !== row).map((r) => r.values[column] * factor * money),
        row.values[other] * factor * money,
        // A slipped decimal on the rate, and on the answer.
        base * (1 + percent / 10) * money,
        value * 10,
        value / 10,
      ],
      allow: positiveAmount(MONEY_STEP[scenario.moneyUnit]),
    };
  },

  weightedAverage: (scenario, table) => {
    const money = MONEY_SCALE[scenario.moneyUnit];
    const countScale = countScaleOf(table);
    const sumCurrent = total(table, "current");
    const sumCount = total(table, "count");
    const value = (sumCurrent * money) / (sumCount * countScale);
    const step = poundsStep(value);
    const perRow = table.rows.map(
      (r) => (r.values.current * money) / (r.values.count * countScale),
    );
    const L = scenario.labels;
    const thousand = scenario.countUnit === "000s" ? " thousand" : "";
    return {
      params: {},
      question: `Across all ${scenario.rowsPlural} combined, what was ${L.current} per ${scenario.perNoun}, to the nearest £${formatCommas(step)}?`,
      explanation: `Total ${L.current} is £${formatCommas(sumCurrent * money)} and total ${L.count} is ${formatCommas(sumCount)}${thousand}, so ${formatCommas(sumCurrent * money)} ÷ ${formatCommas(sumCount * countScale)} = £${formatNumber(value, 2)}, or ${formatPounds(value, step)}. Averaging the per-${scenario.rowLabel.toLowerCase()} figures gives a different number, because the ${scenario.rowsPlural} are different sizes.`,
      distractors: [
        // The unweighted mean of the per-row figures: the classic mistake.
        perRow.reduce((sum, r) => sum + r, 0) / perRow.length,
        // Per row rather than per head.
        (sumCurrent * money) / table.rows.length,
        // The biggest and smallest single rows.
        Math.max(...perRow),
        Math.min(...perRow),
        // The wrong column.
        (total(table, "prior") * money) / (sumCount * countScale),
        (total(table, "cost") * money) / (sumCount * countScale),
        // A slipped decimal.
        value * 10,
        value / 10,
      ],
      allow: positiveAmount(step),
    };
  },

  conversion: (scenario, table, rand) => {
    const dollars = rand() < 0.6;
    const currency = dollars ? "$" : "€";
    const name = dollars ? "US dollars" : "euros";
    const rate = dollars ? randInt(rand, 118, 134) / 100 : randInt(rand, 112, 121) / 100;
    const row = pick(table.rows, rand);
    const column = pick(["prior", "current", "cost"] as const, rand);
    const money = MONEY_SCALE[scenario.moneyUnit];
    const base = row.values[column];
    const value = base * rate * money;
    const L = scenario.labels;
    return {
      params: { row: row.label, column, rate, currency },
      question: `At an exchange rate of £1 = ${currency}${rate.toFixed(2)}, what was ${L[column]} for ${row.label} in ${name}, ${precisionPhrase(scenario.moneyUnit, currency)}?`,
      explanation: `${formatCommas(base)} × ${rate.toFixed(2)} = ${formatNumber(base * rate, 1)} in ${scenario.moneyUnit.replace("£", currency)}, which is ${formatMoney(value, scenario.moneyUnit, currency)}.`,
      distractors: [
        // Not converted at all.
        base * money,
        // Divided by the rate instead of multiplied.
        (base / rate) * money,
        // The wrong row, the wrong column.
        ...table.rows.filter((r) => r !== row).map((r) => r.values[column] * rate * money),
        ...(["prior", "current", "cost"] as const)
          .filter((key) => key !== column)
          .map((key) => row.values[key] * rate * money),
        // A slipped decimal.
        value * 10,
        value / 10,
      ],
      allow: positiveAmount(MONEY_STEP[scenario.moneyUnit]),
    };
  },

  twoStep: (scenario, table) => {
    const L = scenario.labels;
    const noun = scenario.rowLabel.toLowerCase();
    const definition = `taking margin as ${L.current} minus ${L.cost}, as a percentage of ${L.current}`;
    if (table.rows.length === NUMERICAL_OPTION_COUNT) {
      const best = largestBy(table, margin);
      if (!best) return null;
      const listed = table.rows
        .map((row) => `${row.label} ${formatPercent(margin(row))}`)
        .join(", ");
      return {
        params: { variant: "label" },
        question: `Which ${noun} had the highest profit margin, ${definition}?`,
        explanation: `Margin for each ${noun}: ${listed}. ${best.label} is the highest.`,
        distractors: [],
        allow: anything,
      };
    }
    const top = largestBy(table, (r) => r.values.current);
    if (!top) return null;
    const { current, cost } = top.values;
    const profit = current - cost;
    const value = margin(top);
    const byPrior = largestBy(table, (r) => r.values.prior);
    const byCost = largestBy(table, (r) => r.values.cost);
    const byCount = largestBy(table, (r) => r.values.count);
    return {
      params: { variant: "value" },
      question: `What was the profit margin of the ${noun} with the highest ${L.current}, ${definition}, to one decimal place?`,
      explanation: `${top.label} has the highest ${L.current}, at ${formatCommas(current)}. Its profit is ${formatCommas(current)} - ${formatCommas(cost)} = ${formatCommas(profit)}, and ${formatCommas(profit)} ÷ ${formatCommas(current)} × 100 = ${formatPercent(value)}.`,
      distractors: [
        // The wrong row.
        ...table.rows.filter((r) => r !== top).map(margin),
        // Profit over costs: a markup, not a margin.
        (profit / cost) * 100,
        // Costs as a share of revenue.
        (cost / current) * 100,
        // The row that is largest in the wrong column.
        ...[byPrior, byCost, byCount].filter((r): r is NumericalRow => !!r).map(margin),
      ],
      allow: share,
    };
  },
};

/** How many tables to draw for a family before giving up on it. */
const MAX_ITEM_ATTEMPTS = 80;

/**
 * One item for a family, or null when no table inside the attempt budget
 * produced an unambiguous one.
 *
 * Null rather than a throw, and rather than an ambiguous item: a drill that
 * occasionally shows a question with two right answers is worse than one
 * that quietly serves a different family.
 */
export function generateNumericalProblem(
  family: NumericalFamily,
  rand: () => number = Math.random,
): NumericalProblem | null {
  for (let attempt = 0; attempt < MAX_ITEM_ATTEMPTS; attempt += 1) {
    // "Which row" questions offer the rows as the options, so they need
    // exactly five rows. Read-and-compare is always one; the two-step family
    // is one about half the time.
    const wantsFive = family === "readCompare" || (family === "twoStep" && rand() < 0.5);
    const scenario = wantsFive
      ? pick(
          SCENARIOS.filter((s) => !s.ordered),
          rand,
        )
      : pick(SCENARIOS, rand);
    const rowCount = wantsFive
      ? NUMERICAL_OPTION_COUNT
      : scenario.ordered
        ? scenario.rowPool.length
        : randInt(rand, 3, 5);
    const table = generateTable(scenario, rowCount, rand);
    const draft = DRAFTERS[family](scenario, table, rand);
    if (!draft) continue;
    const problem = finish(table, family, draft, rand);
    if (problem) return problem;
  }
  return null;
}

/**
 * A full run: twelve questions ramping from reading the table to two-step
 * questions with a figure from outside it, which is the order the real tests
 * are reported to use.
 *
 * Families are drawn without repetition inside a tier, so a run serves every
 * family and never the same one twice in a row. A family that cannot be
 * drawn inside its budget falls back to any family at all rather than serve
 * a short run; the tests are what keep that fallback from ever being used.
 */
export function generateNumericalSession(
  rand: () => number = Math.random,
  focus: NumericalFamily | null = null,
): NumericalProblem[] {
  const byTier = ([1, 2, 3] as const).map((tier) =>
    shuffle(
      NUMERICAL_FAMILIES.filter((family) => FAMILY_TIERS[family] === tier),
      rand,
    ),
  );
  const cursor = [0, 0, 0];
  const out: NumericalProblem[] = [];
  for (const tier of NUMERICAL_PLAN) {
    const families = byTier[tier - 1];
    let problem: NumericalProblem | null = null;
    for (let step = 0; step < families.length && !problem; step += 1) {
      const family = families[(cursor[tier - 1] + step) % families.length];
      problem = generateNumericalProblem(family, rand);
      if (problem) cursor[tier - 1] = (cursor[tier - 1] + step + 1) % families.length;
    }
    if (!problem) {
      for (const family of NUMERICAL_FAMILIES) {
        problem = generateNumericalProblem(family, rand);
        if (problem) break;
      }
    }
    if (problem) out.push(problem);
  }
  if (focus && (NUMERICAL_FAMILIES as readonly string[]).includes(focus)) {
    // Focused practice: every other question comes from the family the
    // player is weak on, and the rest keep the usual spread so the run still
    // feels like the test. Positions rather than tiers, so the focus family
    // appears throughout rather than bunched at its tier.
    for (let index = 0; index < out.length; index += 2) {
      const problem = generateNumericalProblem(focus, rand);
      if (problem) out[index] = problem;
    }
  }
  return out;
}

/** "Revenue 2025 (£000s)": a column header with its unit. */
export function columnHeading(column: NumericalColumn): string {
  return column.unit ? `${column.label} (${column.unit})` : column.label;
}

/** Table cells show integers with thousands separators, as printed tables do. */
export function formatCell(value: number): string {
  return formatCommas(value);
}
