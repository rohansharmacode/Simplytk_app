// Copied from the website (simplytk-mentor-hub src/lib/data-statements.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * Data Statements: six tabs of data about one company, and a run of
 * statements each judged true, false or cannot say.
 *
 * This is the format of Aon's scales numerical (formerly cut-e), the numerical
 * reasoning test Nomura, UBS, Morgan Stanley and BNP Paribas send for spring
 * weeks and internships, and the numerical half of what Nomura sends alongside
 * Motion. Aon's own practice material describes it: the data sits across six
 * tabs (Income, Costs, Market share, Employees, Return on equity, Outlook),
 * each holding a table or chart about one fictional company; a statement
 * appears below; the candidate finds the tab that holds the evidence and
 * answers true, false or cannot say. "Cannot say" is right when the tabs do
 * not hold the information, however plausible the claim. The clock is most
 * consistently reported at 37 statements in 12 minutes, about twenty seconds
 * each. Prep sites also report that submitting with the wrong tab open loses
 * the point; no marking scheme is published.
 *
 * What the drill has to get right is not the arithmetic, it is ambiguity. A
 * true or false statement is only fair if a single computation settles it and
 * the figure does not sit on top of the threshold the statement quotes; a
 * cannot say statement is only fair if nothing in the six tabs, read together,
 * pins it down. So every statement is built from a structured claim that the
 * module evaluates against the data, a margin rule throws away anything that
 * lands within rounding of its threshold, and every cannot say claim names the
 * fact it pretends to be about so a checker can scan the tabs and confirm the
 * fact is not there.
 *
 * Pure, and rand is injectable, so the server and the page generate the same
 * session from the same seed and the tests can reproduce any statement. See
 * docs/data-statements.md for where the format came from and which parts are
 * reported rather than published.
 */

/** Seconds per run: 37 statements in 12 minutes, the most reported clock. */
export const DATA_STATEMENTS_DURATION = 720;

/** Statements per run. The most consistently reported count. */
export const DATA_STATEMENTS_COUNT = 37;

/**
 * The most a run can be worth: one point per statement, nothing deducted.
 * The real marking is unpublished, so this is our choice and the page says so.
 */
export const DATA_STATEMENTS_MAX_SCORE = DATA_STATEMENTS_COUNT;

export type DataAnswer = "true" | "false" | "cannot_say";

export const DATA_ANSWERS: readonly DataAnswer[] = ["true", "false", "cannot_say"];

export const DATA_ANSWER_LABELS: Record<DataAnswer, string> = {
  true: "True",
  false: "False",
  cannot_say: "Cannot say",
};

export function isDataAnswer(value: unknown): value is DataAnswer {
  return typeof value === "string" && (DATA_ANSWERS as readonly string[]).includes(value);
}

export type DataTabKey = "income" | "costs" | "market" | "employees" | "roe" | "outlook";

/** The six tabs, in the order the real test shows them. */
export const DATA_TABS: readonly DataTabKey[] = [
  "income",
  "costs",
  "market",
  "employees",
  "roe",
  "outlook",
];

export const DATA_TAB_NAMES: Record<DataTabKey, string> = {
  income: "Income",
  costs: "Costs",
  market: "Market share",
  employees: "Employees",
  roe: "Return on equity",
  outlook: "Outlook",
};

export function isDataTabKey(value: unknown): value is DataTabKey {
  return typeof value === "string" && (DATA_TABS as readonly string[]).includes(value);
}

/**
 * How a row's figures are written. "delta" is a signed head count, used for
 * the planned change on the Outlook tab. "count" is a bare number.
 */
export type DataUnit = "£m" | "%" | "people" | "years" | "count" | "delta";

export interface DataTable {
  /** Shown above the table, with the unit where every row shares one. */
  title: string;
  rows: string[];
  cols: string[];
  /** cells[row][col]. */
  cells: number[][];
  /** One unit per row, because the Return on equity tab mixes money and %. */
  rowUnits: DataUnit[];
  /** Whether the last row is the total of the rows above it. */
  hasTotal: boolean;
}

export interface CompanyData {
  company: string;
  /** "UK packaged snacks": the market the share tab measures. */
  market: string;
  /** Three consecutive years, the columns of most tables. */
  years: number[];
  /** The year the Outlook tab forecasts. */
  outlookYear: number;
  /** The three rivals named on the Market share tab, in row order. */
  competitors: string[];
  /** A rival the tabs never mention, for statements that pretend they do. */
  absentCompetitor: string;
  /** Which second table the Employees tab carries. */
  employeeExtra: "averageAge" | "over50";
  tabs: Record<DataTabKey, DataTable[]>;
}

export interface CellRef {
  tab: DataTabKey;
  table: number;
  row: number;
  col: number;
}

export type Comparator = "more" | "less";

/**
 * What a statement asserts, in a form the module can evaluate. The statement
 * text is written from the claim, never the other way round, so the words on
 * screen and the answer the server holds can never drift apart.
 */
export type Claim =
  /** One cell against another. */
  | { kind: "compare"; a: CellRef; b: CellRef; relation: "higher" | "lower" }
  /**
   * Movement along a row between two columns, as a percentage of the earlier
   * figure or, for rows already in %, in percentage points.
   */
  | {
      kind: "change";
      tab: DataTabKey;
      table: number;
      row: number;
      from: number;
      to: number;
      direction: "rose" | "fell";
      comparator: Comparator;
      threshold: number;
      unit: "percent" | "points";
    }
  /** A cell as a percentage of its column's total row. */
  | { kind: "share"; cell: CellRef; comparator: Comparator; threshold: number }
  /** Whether a row holds a position when its column is sorted. */
  | {
      kind: "rank";
      tab: DataTabKey;
      table: number;
      col: number;
      row: number;
      position: "largest" | "second" | "smallest";
    }
  /** A single cell against a figure. */
  | { kind: "threshold"; cell: CellRef; comparator: Comparator; threshold: number }
  /** A single cell equal to a figure, for the Outlook tab's plans. */
  | { kind: "exact"; cell: CellRef; value: number }
  /** Income total over Employees total, in thousands of pounds. */
  | { kind: "revenuePerEmployee"; col: number; comparator: Comparator; threshold: number }
  /** Costs total as a percentage of Income total. */
  | { kind: "costRatio"; col: number; comparator: Comparator; threshold: number }
  /** Net income as a percentage of Income total. */
  | { kind: "netMargin"; col: number; comparator: Comparator; threshold: number }
  /** Employees total in the last year plus the Outlook tab's planned change. */
  | { kind: "plannedHeadcount"; comparator: Comparator; threshold: number }
  /**
   * A fact the tabs do not hold. `fact` is a key in the same namespace as
   * `presentFacts`, so the checker can prove the tabs are silent on it.
   */
  | { kind: "cannotSay"; fact: string };

export interface DataStatementsProblem {
  statement: string;
  /**
   * Where the evidence lives, or for a cannot say statement the tab it
   * pretends to be about. Recorded against the tab the player had open for
   * the readout; it never affects the score.
   */
  tab: DataTabKey;
  /** What the server checks the submitted answer against. */
  answer: DataAnswer;
  /** Shown in the review, with the figures that settle the statement. */
  explanation: string;
  /** The structured claim the statement was written from. */
  claim: Claim;
  /**
   * The six tabs, carried on the first problem of a session only, so a stored
   * session holds one copy of the tables rather than thirty seven. The page
   * reads it through `sessionData`, and the verifier reads only `answer`.
   */
  data?: CompanyData;
}

/* -------------------------------------------------------------------------
 * Random helpers.
 * ---------------------------------------------------------------------- */

function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/* -------------------------------------------------------------------------
 * Formatting.
 * ---------------------------------------------------------------------- */

/** 1234567 to "1,234,567". Hand rolled so the server and the page agree. */
export function thousands(value: number): string {
  const sign = value < 0 ? "-" : "";
  const [whole, fraction] = Math.abs(value).toString().split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${grouped}${fraction ? `.${fraction}` : ""}`;
}

export function formatValue(value: number, unit: DataUnit): string {
  switch (unit) {
    case "£m":
      return `£${thousands(value)}m`;
    case "%":
      return `${value}%`;
    case "people":
      return thousands(value);
    case "delta":
      return `${value > 0 ? "+" : ""}${thousands(value)}`;
    case "years":
    case "count":
      return `${value}`;
  }
}

/* -------------------------------------------------------------------------
 * The company.
 * ---------------------------------------------------------------------- */

interface Profile {
  company: string;
  market: string;
  divisions: string[];
  /** Five lines; the last is always tax and interest, so costs are all costs. */
  costLines: string[];
}

/**
 * Fictional companies. Every number is generated, so a profile is only the
 * words: a name, the market its share is measured in, four divisions and
 * five cost lines that read as that kind of business.
 */
const PROFILES: readonly Profile[] = [
  {
    company: "Halden Foods",
    market: "UK packaged snacks",
    divisions: ["Grocery", "Convenience", "Food service", "Export"],
    costLines: ["Ingredients", "Staff", "Distribution", "Marketing", "Tax and interest"],
  },
  {
    company: "Merrow Logistics",
    market: "European parcel delivery",
    divisions: ["Parcels", "Freight", "Warehousing", "Consulting"],
    costLines: ["Staff", "Vehicles and fuel", "Premises", "IT", "Tax and interest"],
  },
  {
    company: "Ashby Telecom",
    market: "UK broadband",
    divisions: ["Consumer", "Business", "Wholesale", "Media"],
    costLines: ["Network", "Staff", "Marketing", "Customer service", "Tax and interest"],
  },
  {
    company: "Calder Insurance",
    market: "UK motor insurance",
    divisions: ["Motor", "Home", "Travel", "Pet"],
    costLines: ["Claims", "Staff", "Marketing", "IT", "Tax and interest"],
  },
  {
    company: "Penrose Retail",
    market: "UK homeware",
    divisions: ["Stores", "Online", "Franchise", "Wholesale"],
    costLines: ["Cost of goods", "Staff", "Rent", "Marketing", "Tax and interest"],
  },
  {
    company: "Tamar Energy",
    market: "UK domestic energy supply",
    divisions: ["Electricity", "Gas", "Solar", "Services"],
    costLines: ["Wholesale energy", "Staff", "Network charges", "Marketing", "Tax and interest"],
  },
];

const COMPETITOR_NAMES: readonly string[] = [
  "Brightwater",
  "Kesteven",
  "Oakridge",
  "Linwood",
  "Sable",
  "Varne",
  "Corrin",
  "Ellery",
  "Norcott",
  "Pelham",
];

const REGIONS: readonly string[] = ["UK", "Europe", "North America", "Asia Pacific", "Middle East"];

/** The table each tab's cell references point at. */
const HEADCOUNT_TABLE = 0;
const EXTRA_TABLE = 1;
const ROE_ROW = { netIncome: 0, equity: 1, roe: 2 };
const OUTLOOK_ROW = { growth: 0, headcount: 1, offices: 2 };

/** A row of three years that drifts by a bounded percentage each year. */
function drift(
  rand: () => number,
  base: number,
  minPct: number,
  maxPct: number,
  floor: number,
  step = 1,
): number[] {
  const out = [base];
  for (let year = 1; year < 3; year += 1) {
    const factor = 1 + randInt(rand, minPct, maxPct) / 100;
    const raw = Math.round((out[year - 1] * factor) / step) * step;
    out.push(Math.max(floor, raw));
  }
  return out;
}

function sumColumns(rows: number[][]): number[] {
  return rows[0].map((_, col) => rows.reduce((acc, row) => acc + row[col], 0));
}

/**
 * One fictional company across six tabs, internally consistent: totals are
 * the sum of their rows, market shares sum to 100, net income is revenue less
 * every cost line, and return on equity is net income over equity to one
 * decimal place. A candidate who cross-checks tabs finds them agreeing, which
 * is what makes the two-tab statements fair.
 */
export function generateCompanyData(rand: () => number): CompanyData {
  const profile = pick(PROFILES, rand);
  const firstYear = randInt(rand, 2018, 2023);
  const years = [firstYear, firstYear + 1, firstYear + 2];
  const yearLabels = years.map(String);
  const outlookYear = firstYear + 3;

  // Income: four divisions, each drifting between a fifth down and a third up.
  const revenue = profile.divisions.map(() => drift(rand, randInt(rand, 40, 320), -20, 30, 10));
  const revenueTotal = sumColumns(revenue);

  // Costs: a share of revenue each year, split across the lines by stable
  // weights with a little noise, tax and interest small and last. The last
  // line absorbs the rounding so the total is exact.
  const weights = profile.costLines.map((_, i) =>
    i === profile.costLines.length - 1 ? 0.15 : 0.3 + rand(),
  );
  const costs: number[][] = profile.costLines.map(() => []);
  for (let col = 0; col < 3; col += 1) {
    const total = Math.round((revenueTotal[col] * randInt(rand, 72, 92)) / 100);
    const noisy = weights.map((w) => w * (0.9 + 0.2 * rand()));
    const sum = noisy.reduce((a, b) => a + b, 0);
    let placed = 0;
    for (let line = 0; line < costs.length - 1; line += 1) {
      const amount = Math.max(1, Math.round((total * noisy[line]) / sum));
      costs[line].push(amount);
      placed += amount;
    }
    costs[costs.length - 1].push(Math.max(1, total - placed));
  }
  const costTotal = sumColumns(costs);

  // Return on equity: net income is what is left after every cost line.
  // Equity starts wherever it lands the first year's ratio between six and
  // twenty four per cent and then drifts, as a balance sheet does, and the
  // ratio is recomputed from the rounded figures so the tab agrees with itself.
  const netIncome = revenueTotal.map((r, col) => r - costTotal[col]);
  const equity = drift(
    rand,
    Math.max(1, Math.round((netIncome[0] * 100) / randInt(rand, 6, 24))),
    -8,
    15,
    1,
  );
  const roe = netIncome.map((n, col) => round1((n / equity[col]) * 100));

  // Market share: the company, three rivals and everyone else, two years,
  // every named row at least five points so a rival never vanishes.
  const rivals = shuffle(COMPETITOR_NAMES, rand);
  const competitors = rivals.slice(0, 3);
  const absentCompetitor = rivals[3];
  let shares: number[][] = [];
  for (;;) {
    const first = [randInt(rand, 18, 40), ...competitors.map(() => randInt(rand, 8, 25))];
    const othersFirst = 100 - first.reduce((a, b) => a + b, 0);
    if (othersFirst < 5) continue;
    const second = first.map((s) => s + randInt(rand, -4, 4));
    const othersSecond = 100 - second.reduce((a, b) => a + b, 0);
    if (second.some((s) => s < 5) || othersSecond < 5) continue;
    shares = first.map((s, i) => [s, second[i]]);
    shares.push([othersFirst, othersSecond]);
    break;
  }

  // Employees: four of the five regions, head counts in tens.
  const regionPick = new Set(shuffle(REGIONS, rand).slice(0, 4));
  const regions = REGIONS.filter((r) => regionPick.has(r));
  const headcount = regions.map(() => drift(rand, randInt(rand, 15, 260) * 10, -15, 20, 50, 10));
  const headTotal = sumColumns(headcount);
  const employeeExtra: CompanyData["employeeExtra"] = rand() < 0.5 ? "averageAge" : "over50";
  const extraValues =
    employeeExtra === "averageAge"
      ? (() => {
          const base = 33 + rand() * 14;
          return years.map(() => round1(base + (rand() - 0.5) * 2));
        })()
      : (() => {
          const base = randInt(rand, 12, 38);
          return years.map(() => Math.min(60, Math.max(5, base + randInt(rand, -3, 3))));
        })();

  // Outlook: one forecast column. A planned cut never removes more than a
  // quarter of the staff, so the planned total stays a real number.
  const growth = randInt(rand, -6, 15);
  const deepestCut = Math.floor((headTotal[2] * 0.25) / 10) * 10;
  const headcountChange = Math.max(-deepestCut, randInt(rand, -30, 50) * 10);
  const newOffices = randInt(rand, 0, 6);

  const tabs: Record<DataTabKey, DataTable[]> = {
    income: [
      {
        title: "Revenue by division (£m)",
        rows: [...profile.divisions, "Total"],
        cols: yearLabels,
        cells: [...revenue, revenueTotal],
        rowUnits: [...profile.divisions, "Total"].map(() => "£m" as const),
        hasTotal: true,
      },
    ],
    costs: [
      {
        title: "Costs by category, including tax and interest (£m)",
        rows: [...profile.costLines, "Total"],
        cols: yearLabels,
        cells: [...costs, costTotal],
        rowUnits: [...profile.costLines, "Total"].map(() => "£m" as const),
        hasTotal: true,
      },
    ],
    market: [
      {
        title: `Share of the ${profile.market} market by revenue (%)`,
        rows: [profile.company, ...competitors, "Others"],
        cols: [yearLabels[1], yearLabels[2]],
        cells: shares,
        rowUnits: shares.map(() => "%" as const),
        hasTotal: false,
      },
    ],
    employees: [
      {
        title: "Headcount by region at year end",
        rows: [...regions, "Total"],
        cols: yearLabels,
        cells: [...headcount, headTotal],
        rowUnits: [...regions, "Total"].map(() => "people" as const),
        hasTotal: true,
      },
      employeeExtra === "averageAge"
        ? {
            title: "Average age of staff (years)",
            rows: ["All staff"],
            cols: yearLabels,
            cells: [extraValues],
            rowUnits: ["years"],
            hasTotal: false,
          }
        : {
            title: "Staff aged over 50 (% of all staff)",
            rows: ["All staff"],
            cols: yearLabels,
            cells: [extraValues],
            rowUnits: ["%"],
            hasTotal: false,
          },
    ],
    roe: [
      {
        title: "Return on equity",
        rows: ["Net income (£m)", "Shareholders' equity (£m)", "Return on equity (%)"],
        cols: yearLabels,
        cells: [netIncome, equity, roe],
        rowUnits: ["£m", "£m", "%"],
        hasTotal: false,
      },
    ],
    outlook: [
      {
        title: `Forecast for ${outlookYear}`,
        rows: [
          "Revenue growth forecast (%)",
          "Planned change in headcount (people)",
          "New offices planned",
        ],
        cols: [String(outlookYear)],
        cells: [[growth], [headcountChange], [newOffices]],
        rowUnits: ["%", "delta", "count"],
        hasTotal: false,
      },
    ],
  };

  return {
    company: profile.company,
    market: profile.market,
    years,
    outlookYear,
    competitors,
    absentCompetitor,
    employeeExtra,
    tabs,
  };
}

/* -------------------------------------------------------------------------
 * Reading cells.
 * ---------------------------------------------------------------------- */

function tableAt(data: CompanyData, tab: DataTabKey, table: number): DataTable | undefined {
  return data.tabs[tab]?.[table];
}

function cellValue(data: CompanyData, ref: CellRef): number | undefined {
  return tableAt(data, ref.tab, ref.table)?.cells[ref.row]?.[ref.col];
}

function cellUnit(data: CompanyData, ref: CellRef): DataUnit {
  return tableAt(data, ref.tab, ref.table)?.rowUnits[ref.row] ?? "count";
}

function colLabel(data: CompanyData, ref: CellRef): string {
  return tableAt(data, ref.tab, ref.table)?.cols[ref.col] ?? "";
}

function rowLabel(data: CompanyData, ref: CellRef): string {
  return tableAt(data, ref.tab, ref.table)?.rows[ref.row] ?? "";
}

function isTotalRow(data: CompanyData, ref: CellRef): boolean {
  const table = tableAt(data, ref.tab, ref.table);
  return !!table && table.hasTotal && ref.row === table.rows.length - 1;
}

/** Index of the total row of a table with one, else -1. */
function totalRow(table: DataTable): number {
  return table.hasTotal ? table.rows.length - 1 : -1;
}

interface Subject {
  /** "Revenue from Retail", "Kesteven's market share". */
  text: string;
  /** Starts with a name, so it keeps its capital mid-sentence. */
  proper: boolean;
  /** "Staff costs were", not "was". */
  plural: boolean;
}

/** The verb a subject takes. */
function was(subject: Subject): string {
  return subject.plural ? "were" : "was";
}

/** A region as it reads in a sentence: "the UK", "Europe". */
function regionPhrase(region: string): string {
  return region === "UK" ? "the UK" : region;
}

/** A region at the start of a sentence: "The UK", "Europe". */
function regionSubject(region: string): string {
  const phrase = regionPhrase(region);
  return phrase[0].toUpperCase() + phrase.slice(1);
}

/** What a cell measures, without its year. */
function subjectOf(data: CompanyData, ref: CellRef): Subject {
  const row = rowLabel(data, ref);
  const total = isTotalRow(data, ref);
  switch (ref.tab) {
    case "income":
      return {
        text: total ? "Total revenue" : `Revenue from ${row}`,
        proper: false,
        plural: false,
      };
    case "costs":
      return { text: total ? "Total costs" : `${row} costs`, proper: false, plural: true };
    case "market":
      return row === "Others"
        ? { text: "The share held by other firms", proper: false, plural: false }
        : { text: `${row}'s market share`, proper: true, plural: false };
    case "employees":
      if (ref.table === EXTRA_TABLE) {
        return {
          text:
            data.employeeExtra === "averageAge"
              ? "The average age of staff"
              : "The share of staff aged over 50",
          proper: false,
          plural: false,
        };
      }
      return {
        text: total ? "Total headcount" : `Headcount in ${regionPhrase(row)}`,
        proper: false,
        plural: false,
      };
    case "roe":
      return {
        text: ["Net income", "Shareholders' equity", "Return on equity"][ref.row] ?? row,
        proper: false,
        plural: false,
      };
    case "outlook":
      return {
        text:
          [
            "The forecast revenue growth",
            "The planned change in headcount",
            "The number of new offices planned",
          ][ref.row] ?? row,
        proper: false,
        plural: false,
      };
  }
}

/** "Staff costs" mid-sentence is "staff costs"; "IT costs" keeps its capitals. */
function lowerFirst(text: string): string {
  if (text.length < 2) return text;
  const second = text[1];
  if (second === second.toUpperCase() && second !== second.toLowerCase()) return text;
  return text[0].toLowerCase() + text.slice(1);
}

/** The subject as it reads mid-sentence: "revenue from Retail", "Kesteven's market share". */
function lowerSubject(subject: Subject): string {
  return subject.proper ? subject.text : lowerFirst(subject.text);
}

function fmtRef(data: CompanyData, ref: CellRef): string {
  return formatValue(cellValue(data, ref) ?? 0, cellUnit(data, ref));
}

/* -------------------------------------------------------------------------
 * Ambiguity: the margin rule.
 * ---------------------------------------------------------------------- */

/**
 * Whether two figures are far enough apart that nobody could argue they are
 * the same. Figures already in percent (shares, return on equity, ages and
 * growth rates, and the percentages the module computes) must differ by at
 * least 1.5 points; money and head counts by at least 3% of the larger.
 *
 * This is the whole defence against a statement like "rose by more than 10%"
 * when the rise was 10.2%: the margin is wider than any rounding the tables
 * do, so a candidate who computes to one decimal place and one who computes
 * exactly reach the same verdict.
 */
export function clearlyApart(a: number, b: number, percentLike: boolean): boolean {
  const gap = Math.abs(a - b);
  if (percentLike) return gap >= 1.5;
  return gap >= 0.03 * Math.max(Math.abs(a), Math.abs(b));
}

function percentLike(unit: DataUnit): boolean {
  return unit === "%" || unit === "years";
}

export interface Assessment {
  /** Whether the claim holds against the data. */
  truth: boolean;
  /** Whether it holds (or fails) by the margin rule, so it is fair to serve. */
  clear: boolean;
}

/**
 * Evaluates a true-or-false claim against the data, or returns null for a
 * claim the data cannot answer (a cell that is not there, a change from zero,
 * a cannot say claim). Every generated statement goes through this before it
 * is served, and the tests recompute each verdict independently.
 */
export function assessClaim(data: CompanyData, claim: Claim): Assessment | null {
  switch (claim.kind) {
    case "compare": {
      const a = cellValue(data, claim.a);
      const b = cellValue(data, claim.b);
      if (a === undefined || b === undefined) return null;
      const unit = cellUnit(data, claim.a);
      if (unit !== cellUnit(data, claim.b)) return null;
      const truth = claim.relation === "higher" ? a > b : a < b;
      return { truth, clear: clearlyApart(a, b, percentLike(unit)) };
    }
    case "change": {
      const table = tableAt(data, claim.tab, claim.table);
      const from = table?.cells[claim.row]?.[claim.from];
      const to = table?.cells[claim.row]?.[claim.to];
      if (!table || from === undefined || to === undefined || claim.from >= claim.to) return null;
      if (claim.unit === "percent" && from === 0) return null;
      const change = claim.unit === "percent" ? ((to - from) / from) * 100 : to - from;
      const magnitude = Math.abs(change);
      const direction = change >= 0 ? "rose" : "fell";
      // The wrong direction is false however big the movement, but a movement
      // small enough to call flat is not a fair thing to be wrong about.
      if (direction !== claim.direction) return { truth: false, clear: magnitude >= 1.5 };
      const truth =
        claim.comparator === "more" ? magnitude > claim.threshold : magnitude < claim.threshold;
      return { truth, clear: clearlyApart(magnitude, claim.threshold, true) };
    }
    case "share": {
      const table = tableAt(data, claim.cell.tab, claim.cell.table);
      if (!table || !table.hasTotal) return null;
      const value = cellValue(data, claim.cell);
      const total = table.cells[totalRow(table)]?.[claim.cell.col];
      if (value === undefined || !total || isTotalRow(data, claim.cell)) return null;
      const share = (value / total) * 100;
      const truth = claim.comparator === "more" ? share > claim.threshold : share < claim.threshold;
      return { truth, clear: clearlyApart(share, claim.threshold, true) };
    }
    case "rank": {
      const table = tableAt(data, claim.tab, claim.table);
      if (!table) return null;
      const rows = rankableRows(table);
      if (!rows.includes(claim.row)) return null;
      const values = rows.map((row) => table.cells[row][claim.col]);
      const mine = table.cells[claim.row][claim.col];
      if (values.some((v) => v === undefined) || mine === undefined) return null;
      const above = values.filter((v) => v > mine).length;
      const wanted =
        claim.position === "largest" ? 0 : claim.position === "second" ? 1 : rows.length - 1;
      const truth = above === wanted;
      // The row's position is only certain when no other row sits close to it.
      const unit = table.rowUnits[claim.row];
      const clear = rows.every(
        (row) =>
          row === claim.row || clearlyApart(table.cells[row][claim.col], mine, percentLike(unit)),
      );
      return { truth, clear };
    }
    case "threshold": {
      const value = cellValue(data, claim.cell);
      if (value === undefined) return null;
      const unit = cellUnit(data, claim.cell);
      const truth = claim.comparator === "more" ? value > claim.threshold : value < claim.threshold;
      return { truth, clear: clearlyApart(value, claim.threshold, percentLike(unit)) };
    }
    case "exact": {
      const value = cellValue(data, claim.cell);
      if (value === undefined) return null;
      // Whole numbers on the Outlook tab: equal or not, nothing to round.
      return { truth: value === claim.value, clear: true };
    }
    case "revenuePerEmployee": {
      const value = revenuePerEmployee(data, claim.col);
      if (value === null) return null;
      const truth = claim.comparator === "more" ? value > claim.threshold : value < claim.threshold;
      return { truth, clear: clearlyApart(value, claim.threshold, false) };
    }
    case "costRatio":
    case "netMargin": {
      const value =
        claim.kind === "costRatio" ? costRatio(data, claim.col) : netMargin(data, claim.col);
      if (value === null) return null;
      const truth = claim.comparator === "more" ? value > claim.threshold : value < claim.threshold;
      return { truth, clear: clearlyApart(value, claim.threshold, true) };
    }
    case "plannedHeadcount": {
      const value = plannedHeadcount(data);
      if (value === null) return null;
      const truth = claim.comparator === "more" ? value > claim.threshold : value < claim.threshold;
      return { truth, clear: clearlyApart(value, claim.threshold, false) };
    }
    case "cannotSay":
      return null;
  }
}

/** Rows a ranking statement can name: no total, and no "Others" on the share tab. */
function rankableRows(table: DataTable): number[] {
  return table.rows
    .map((_, row) => row)
    .filter((row) => row !== totalRow(table) && table.rows[row] !== "Others");
}

/** Total revenue in £ thousands per member of staff, for a year column. */
export function revenuePerEmployee(data: CompanyData, col: number): number | null {
  const income = data.tabs.income[0];
  const staff = data.tabs.employees[HEADCOUNT_TABLE];
  const revenue = income.cells[totalRow(income)]?.[col];
  const heads = staff.cells[totalRow(staff)]?.[col];
  if (revenue === undefined || !heads) return null;
  return (revenue * 1000) / heads;
}

/** Total costs as a percentage of total revenue, for a year column. */
export function costRatio(data: CompanyData, col: number): number | null {
  const income = data.tabs.income[0];
  const costs = data.tabs.costs[0];
  const revenue = income.cells[totalRow(income)]?.[col];
  const spent = costs.cells[totalRow(costs)]?.[col];
  if (!revenue || spent === undefined) return null;
  return (spent / revenue) * 100;
}

/** Net income as a percentage of total revenue, for a year column. */
export function netMargin(data: CompanyData, col: number): number | null {
  const income = data.tabs.income[0];
  const revenue = income.cells[totalRow(income)]?.[col];
  const net = data.tabs.roe[0].cells[ROE_ROW.netIncome]?.[col];
  if (!revenue || net === undefined) return null;
  return (net / revenue) * 100;
}

/** Last year's total headcount plus the Outlook tab's planned change. */
export function plannedHeadcount(data: CompanyData): number | null {
  const staff = data.tabs.employees[HEADCOUNT_TABLE];
  const heads = staff.cells[totalRow(staff)]?.[staff.cols.length - 1];
  const change = data.tabs.outlook[0].cells[OUTLOOK_ROW.headcount]?.[0];
  if (heads === undefined || change === undefined) return null;
  return heads + change;
}

/* -------------------------------------------------------------------------
 * Ambiguity: what the tabs hold, for cannot say statements.
 * ---------------------------------------------------------------------- */

/** "Revenue by division|Retail|2022": one key per cell the tabs show. */
export function factKey(topic: string, subject: string, col: string): string {
  return `${topic}|${subject}|${col}`;
}

/**
 * Every fact the six tabs state, keyed by table title, row label and column
 * label, plus the derived figures a candidate can compute from them. This is
 * what a cannot say claim is checked against: its `fact` key must be absent,
 * which is only meaningful because the set is built by scanning the tables'
 * own field names rather than by listing what we remembered to include.
 */
export function presentFacts(data: CompanyData): Set<string> {
  const facts = new Set<string>();
  for (const tab of DATA_TABS) {
    for (const table of data.tabs[tab]) {
      const topic = plainTopic(table.title);
      for (const row of table.rows) {
        for (const col of table.cols) facts.add(factKey(topic, plainTopic(row), col));
      }
    }
  }
  // Figures the tabs imply rather than print. The market table is by
  // revenue, so any named row's revenue follows from the company's; net
  // income and equity are given, so a dividend is not, but retained profit
  // could be argued, and "profit" in a shown year is simply net income.
  const income = data.tabs.income[0];
  for (const col of income.cols) {
    facts.add(factKey("Net income", data.company, col));
    facts.add(factKey("Revenue per employee", data.company, col));
    for (const name of data.tabs.market[0].rows) facts.add(factKey("Revenue", name, col));
  }
  return facts;
}

/** A label without its bracketed unit: "Net income (£m)" reads as "Net income". */
function plainTopic(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

/** Whether the tabs are silent on a fact, by key. */
export function factIsAbsent(data: CompanyData, fact: string): boolean {
  return !presentFacts(data).has(fact);
}

/* -------------------------------------------------------------------------
 * Writing statements.
 * ---------------------------------------------------------------------- */

interface Written {
  statement: string;
  tab: DataTabKey;
  explanation: string;
}

function comparatorWord(comparator: Comparator): string {
  return comparator === "more" ? "more than" : "less than";
}

/** Whole pounds from thousands: 125 to "£125,000". */
function pounds(thousandsOfPounds: number): string {
  return `£${thousands(Math.round(thousandsOfPounds * 1000))}`;
}

/** The statement, its tab and its explanation, written from a settled claim. */
function writeClaim(data: CompanyData, claim: Claim): Written | null {
  switch (claim.kind) {
    case "compare": {
      const a = subjectOf(data, claim.a);
      const b = subjectOf(data, claim.b);
      const yearA = colLabel(data, claim.a);
      const yearB = colLabel(data, claim.b);
      const word = claim.relation;
      const sameRow =
        claim.a.tab === claim.b.tab &&
        claim.a.table === claim.b.table &&
        claim.a.row === claim.b.row;
      const statement = sameRow
        ? `${a.text} ${was(a)} ${word} in ${yearA} than in ${yearB}.`
        : `${a.text} ${was(a)} ${word} than ${lowerSubject(b)} in ${yearA}.`;
      const explanation = sameRow
        ? `${a.text} ${was(a)} ${fmtRef(data, claim.a)} in ${yearA} and ${fmtRef(data, claim.b)} in ${yearB}.`
        : `In ${yearA}, ${lowerSubject(a)} ${was(a)} ${fmtRef(data, claim.a)} and ${lowerSubject(b)} ${was(b)} ${fmtRef(data, claim.b)}.`;
      return { statement, tab: claim.a.tab, explanation };
    }
    case "change": {
      const ref = { tab: claim.tab, table: claim.table, row: claim.row, col: claim.from };
      const toRef = { ...ref, col: claim.to };
      const subject = subjectOf(data, ref);
      const from = cellValue(data, ref) ?? 0;
      const to = cellValue(data, toRef) ?? 0;
      const amount =
        claim.unit === "percent" ? `${claim.threshold}%` : `${claim.threshold} percentage points`;
      const statement = `${subject.text} ${claim.direction} by ${comparatorWord(claim.comparator)} ${amount} between ${colLabel(data, ref)} and ${colLabel(data, toRef)}.`;
      const actual =
        claim.unit === "percent"
          ? `${round1((Math.abs(to - from) / Math.abs(from)) * 100)}%`
          : `${round1(Math.abs(to - from))} percentage points`;
      const explanation = `${subject.text} went from ${fmtRef(data, ref)} in ${colLabel(data, ref)} to ${fmtRef(data, toRef)} in ${colLabel(data, toRef)}, a ${to >= from ? "rise" : "fall"} of ${actual}.`;
      return { statement, tab: claim.tab, explanation };
    }
    case "share": {
      const table = tableAt(data, claim.cell.tab, claim.cell.table);
      if (!table) return null;
      const total = table.cells[totalRow(table)][claim.cell.col];
      const value = cellValue(data, claim.cell) ?? 0;
      const whole = { income: "total revenue", costs: "total costs", employees: "total headcount" }[
        claim.cell.tab as "income" | "costs" | "employees"
      ];
      const name =
        claim.cell.tab === "employees"
          ? regionSubject(rowLabel(data, claim.cell))
          : rowLabel(data, claim.cell);
      const statement = `${name} accounted for ${comparatorWord(claim.comparator)} ${claim.threshold}% of ${whole} in ${colLabel(data, claim.cell)}.`;
      const explanation = `${formatValue(value, cellUnit(data, claim.cell))} out of ${formatValue(total, cellUnit(data, claim.cell))} is ${round1((value / total) * 100)}% of ${whole}.`;
      return { statement, tab: claim.cell.tab, explanation };
    }
    case "rank": {
      const table = tableAt(data, claim.tab, claim.table);
      if (!table) return null;
      const year = table.cols[claim.col];
      const name =
        claim.tab === "employees" ? regionSubject(table.rows[claim.row]) : table.rows[claim.row];
      const phrase = {
        income: {
          largest: "was the largest division by revenue",
          second: "was the second largest division by revenue",
          smallest: "was the smallest division by revenue",
        },
        costs: {
          largest: "was the largest cost category",
          second: "was the second largest cost category",
          smallest: "was the smallest cost category",
        },
        employees: {
          largest: "had the most staff of any region",
          second: "had the second most staff of any region",
          smallest: "had the fewest staff of any region",
        },
        market: {
          largest: "held the largest market share of the four firms named",
          second: "held the second largest market share of the four firms named",
          smallest: "held the smallest market share of the four firms named",
        },
      }[claim.tab as "income" | "costs" | "employees" | "market"][claim.position];
      const statement = `${name} ${phrase} in ${year}.`;
      const sorted = rankableRows(table)
        .map((row) => ({ row, value: table.cells[row][claim.col] }))
        .sort((x, y) => y.value - x.value)
        .map(({ row, value }) => `${table.rows[row]} ${formatValue(value, table.rowUnits[row])}`);
      const explanation = `In ${year}, from largest to smallest: ${sorted.join(", ")}.`;
      return { statement, tab: claim.tab, explanation };
    }
    case "threshold": {
      const subject = subjectOf(data, claim.cell);
      const unit = cellUnit(data, claim.cell);
      const year = colLabel(data, claim.cell);
      const limit = formatValue(claim.threshold, unit);
      const statement =
        claim.cell.tab === "outlook"
          ? `${data.company} forecasts revenue growth of ${comparatorWord(claim.comparator)} ${limit} for ${year}.`
          : `${subject.text} ${was(subject)} ${comparatorWord(claim.comparator)} ${limit} in ${year}.`;
      const explanation = `${subject.text} in ${year} ${was(subject)} ${fmtRef(data, claim.cell)}.`;
      return { statement, tab: claim.cell.tab, explanation };
    }
    case "exact": {
      const actual = cellValue(data, claim.cell) ?? 0;
      const year = colLabel(data, claim.cell);
      let statement: string;
      if (claim.cell.row === OUTLOOK_ROW.offices) {
        statement =
          claim.value === 0
            ? `${data.company} plans to open no new offices in ${year}.`
            : `${data.company} plans to open ${claim.value} new office${claim.value === 1 ? "" : "s"} in ${year}.`;
      } else {
        statement =
          claim.value === 0
            ? `${data.company} plans no change in headcount for ${year}.`
            : `${data.company} plans to ${claim.value > 0 ? "increase" : "reduce"} its headcount by ${thousands(Math.abs(claim.value))} in ${year}.`;
      }
      const explanation = `The Outlook tab shows ${formatValue(actual, cellUnit(data, claim.cell))} for ${lowerFirst(plainTopic(rowLabel(data, claim.cell)))} in ${year}.`;
      return { statement, tab: "outlook", explanation };
    }
    case "revenuePerEmployee": {
      const income = data.tabs.income[0];
      const staff = data.tabs.employees[HEADCOUNT_TABLE];
      const year = income.cols[claim.col];
      const value = revenuePerEmployee(data, claim.col) ?? 0;
      const statement = `Revenue per employee was ${comparatorWord(claim.comparator)} ${pounds(claim.threshold)} in ${year}.`;
      const explanation = `Two tabs: total revenue of ${formatValue(income.cells[totalRow(income)][claim.col], "£m")} (Income) over ${thousands(staff.cells[totalRow(staff)][claim.col])} staff (Employees) is about ${pounds(round1(value))} per employee.`;
      return { statement, tab: "employees", explanation };
    }
    case "costRatio": {
      const income = data.tabs.income[0];
      const costs = data.tabs.costs[0];
      const year = income.cols[claim.col];
      const value = costRatio(data, claim.col) ?? 0;
      const statement = `Total costs were ${comparatorWord(claim.comparator)} ${claim.threshold}% of total revenue in ${year}.`;
      const explanation = `Two tabs: total costs of ${formatValue(costs.cells[totalRow(costs)][claim.col], "£m")} (Costs) against total revenue of ${formatValue(income.cells[totalRow(income)][claim.col], "£m")} (Income) is ${round1(value)}%.`;
      return { statement, tab: "costs", explanation };
    }
    case "netMargin": {
      const income = data.tabs.income[0];
      const year = income.cols[claim.col];
      const value = netMargin(data, claim.col) ?? 0;
      const statement = `Net income was ${comparatorWord(claim.comparator)} ${claim.threshold}% of total revenue in ${year}.`;
      const explanation = `Two tabs: net income of ${formatValue(data.tabs.roe[0].cells[ROE_ROW.netIncome][claim.col], "£m")} (Return on equity) against total revenue of ${formatValue(income.cells[totalRow(income)][claim.col], "£m")} (Income) is ${round1(value)}%.`;
      return { statement, tab: "roe", explanation };
    }
    case "plannedHeadcount": {
      const staff = data.tabs.employees[HEADCOUNT_TABLE];
      const heads = staff.cells[totalRow(staff)][staff.cols.length - 1];
      const change = data.tabs.outlook[0].cells[OUTLOOK_ROW.headcount][0];
      const statement = `If the planned change in headcount goes ahead, ${data.company} will have ${comparatorWord(claim.comparator)} ${thousands(claim.threshold)} staff in ${data.outlookYear}.`;
      const explanation = `Two tabs: ${thousands(heads)} staff at the end of ${data.years[2]} (Employees) plus a planned change of ${formatValue(change, "delta")} (Outlook) is ${thousands(heads + change)}.`;
      return { statement, tab: "outlook", explanation };
    }
    case "cannotSay":
      return null;
  }
}

/* -------------------------------------------------------------------------
 * Drawing true or false claims.
 * ---------------------------------------------------------------------- */

type Maker = (data: CompanyData, rand: () => number, want: boolean) => Claim | null;

/** Nearest multiple of step, so thresholds read like a person chose them. */
function nearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** The step a threshold is rounded to, by what it measures and how big it is. */
function stepFor(unit: DataUnit | "£k", value: number): number {
  switch (unit) {
    case "£m":
      return value >= 200 ? 10 : 5;
    case "people":
    case "delta":
      return value >= 3000 ? 100 : 50;
    case "£k":
      return 5;
    default:
      return 1;
  }
}

/**
 * A threshold that makes a "more than" or "less than" claim come out the way
 * the caller wants, clear of the true figure by more than the margin rule
 * needs after rounding to a friendly number. Null when the figure is too
 * small to sit a friendly threshold on the wanted side of.
 */
function pickThreshold(
  value: number,
  unit: DataUnit | "£k",
  comparator: Comparator,
  want: boolean,
  rand: () => number,
): number | null {
  const percent = unit === "%" || unit === "years";
  const offset = percent ? 2 + rand() * 8 : Math.abs(value) * (0.05 + rand() * 0.15);
  const below = want === (comparator === "more");
  const raw = below ? value - offset : value + offset;
  const threshold = nearest(raw, stepFor(unit, Math.abs(value)));
  if (threshold <= 0 && unit !== "delta") return null;
  return threshold;
}

const COMPARATORS: readonly Comparator[] = ["more", "less"];

/** Which tables comparison, change and ranking statements draw from. */
const CELL_TABS: readonly DataTabKey[] = ["income", "costs", "market", "employees", "roe"];

const makeCompare: Maker = (data, rand) => {
  const tab = pick(CELL_TABS, rand);
  const table = data.tabs[tab][0];
  const relation = rand() < 0.5 ? "higher" : "lower";
  // The Return on equity tab's rows measure different things, so only its
  // years are comparable; everywhere else a column can be compared too.
  const sameRow = tab === "roe" || rand() < 0.5;
  if (sameRow) {
    const row = randInt(rand, 0, table.rows.length - 1);
    const cols = shuffle(
      table.cols.map((_, i) => i),
      rand,
    ).slice(0, 2);
    if (cols.length < 2) return null;
    return {
      kind: "compare",
      a: { tab, table: 0, row, col: cols[0] },
      b: { tab, table: 0, row, col: cols[1] },
      relation,
    };
  }
  const col = randInt(rand, 0, table.cols.length - 1);
  const rows = shuffle(
    table.rows.map((_, i) => i).filter((row) => row !== totalRow(table)),
    rand,
  ).slice(0, 2);
  if (rows.length < 2) return null;
  return {
    kind: "compare",
    a: { tab, table: 0, row: rows[0], col },
    b: { tab, table: 0, row: rows[1], col },
    relation,
  };
};

const makeChange: Maker = (data, rand, want) => {
  const tab = pick(CELL_TABS, rand);
  const table = data.tabs[tab][0];
  // Equity moves for reasons the tab does not show; net income and the ratio
  // are the rows worth asking about.
  const row =
    tab === "roe"
      ? pick([ROE_ROW.netIncome, ROE_ROW.roe], rand)
      : randInt(rand, 0, table.rows.length - 1);
  const cols = table.cols.map((_, i) => i);
  const from = randInt(rand, 0, cols.length - 2);
  const to = randInt(rand, from + 1, cols.length - 1);
  const unit: "percent" | "points" = table.rowUnits[row] === "%" ? "points" : "percent";
  const a = table.cells[row][from];
  const b = table.cells[row][to];
  if (a === 0) return null;
  const change = unit === "percent" ? ((b - a) / a) * 100 : b - a;
  if (Math.abs(change) < 1.5) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(Math.abs(change), "%", comparator, want, rand);
  if (threshold === null) return null;
  return {
    kind: "change",
    tab,
    table: 0,
    row,
    from,
    to,
    direction: change > 0 ? "rose" : "fell",
    comparator,
    threshold,
    unit,
  };
};

const makeShare: Maker = (data, rand, want) => {
  const tab = pick(["income", "costs", "employees"] as const, rand);
  const table = data.tabs[tab][0];
  const row = randInt(rand, 0, table.rows.length - 2);
  const col = randInt(rand, 0, table.cols.length - 1);
  const share = (table.cells[row][col] / table.cells[totalRow(table)][col]) * 100;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(share, "%", comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "share", cell: { tab, table: 0, row, col }, comparator, threshold };
};

const makeRank: Maker = (data, rand, want) => {
  const tab = pick(["income", "costs", "employees", "market"] as const, rand);
  const table = data.tabs[tab][0];
  const col = randInt(rand, 0, table.cols.length - 1);
  const rows = rankableRows(table);
  const position = pick(["largest", "second", "smallest"] as const, rand);
  const sorted = [...rows].sort((x, y) => table.cells[y][col] - table.cells[x][col]);
  const holder =
    position === "largest"
      ? sorted[0]
      : position === "second"
        ? sorted[1]
        : sorted[sorted.length - 1];
  const row = want
    ? holder
    : pick(
        rows.filter((r) => r !== holder),
        rand,
      );
  return { kind: "rank", tab, table: 0, col, row, position };
};

const makeThreshold: Maker = (data, rand, want) => {
  const tab = pick(["income", "costs", "employees", "employees", "roe", "outlook"] as const, rand);
  let cell: CellRef;
  if (tab === "employees") {
    const table = rand() < 0.5 ? HEADCOUNT_TABLE : EXTRA_TABLE;
    const rows = data.tabs.employees[table].rows.length;
    cell = { tab, table, row: randInt(rand, 0, rows - 1), col: randInt(rand, 0, 2) };
  } else if (tab === "roe") {
    cell = {
      tab,
      table: 0,
      row: pick([ROE_ROW.netIncome, ROE_ROW.roe], rand),
      col: randInt(rand, 0, 2),
    };
  } else if (tab === "outlook") {
    cell = { tab, table: 0, row: OUTLOOK_ROW.growth, col: 0 };
  } else {
    cell = {
      tab,
      table: 0,
      row: randInt(rand, 0, data.tabs[tab][0].rows.length - 1),
      col: randInt(rand, 0, 2),
    };
  }
  const value = cellValue(data, cell);
  if (value === undefined) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(value, cellUnit(data, cell), comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "threshold", cell, comparator, threshold };
};

const makeExact: Maker = (data, rand, want) => {
  const row = rand() < 0.5 ? OUTLOOK_ROW.offices : OUTLOOK_ROW.headcount;
  const cell: CellRef = { tab: "outlook", table: 0, row, col: 0 };
  const actual = cellValue(data, cell);
  if (actual === undefined) return null;
  if (want) return { kind: "exact", cell, value: actual };
  if (row === OUTLOOK_ROW.offices) {
    const candidates = [actual - 2, actual - 1, actual + 1, actual + 2].filter((n) => n >= 0);
    return { kind: "exact", cell, value: pick(candidates, rand) };
  }
  // A wrong head count plan: the other direction, or a different size.
  const size = Math.abs(actual);
  const candidates = [
    -actual,
    actual + 100,
    actual - 100,
    Math.sign(actual || 1) * Math.round((size * 1.5) / 10) * 10,
  ].filter((n) => n !== actual && (n === 0 || Math.abs(n) >= 50));
  return { kind: "exact", cell, value: pick(candidates, rand) };
};

const makeRevenuePerEmployee: Maker = (data, rand, want) => {
  const col = randInt(rand, 0, 2);
  const value = revenuePerEmployee(data, col);
  if (value === null) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(value, "£k", comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "revenuePerEmployee", col, comparator, threshold };
};

const makeCostRatio: Maker = (data, rand, want) => {
  const col = randInt(rand, 0, 2);
  const value = costRatio(data, col);
  if (value === null) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(value, "%", comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "costRatio", col, comparator, threshold };
};

const makeNetMargin: Maker = (data, rand, want) => {
  const col = randInt(rand, 0, 2);
  const value = netMargin(data, col);
  if (value === null) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(value, "%", comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "netMargin", col, comparator, threshold };
};

const makePlannedHeadcount: Maker = (data, rand, want) => {
  const value = plannedHeadcount(data);
  if (value === null) return null;
  const comparator = pick(COMPARATORS, rand);
  const threshold = pickThreshold(value, "people", comparator, want, rand);
  if (threshold === null) return null;
  return { kind: "plannedHeadcount", comparator, threshold };
};

/**
 * The families, weighted by how often the real test asks each: lookups and
 * comparisons most, then movements and shares, then rankings, then the
 * two-tab figures that reward reading the tab names before the statement.
 */
const MAKERS: readonly Maker[] = [
  makeCompare,
  makeCompare,
  makeThreshold,
  makeThreshold,
  makeChange,
  makeChange,
  makeShare,
  makeShare,
  makeRank,
  makeExact,
  makeRevenuePerEmployee,
  makeCostRatio,
  makeNetMargin,
  makePlannedHeadcount,
];

function refKey(ref: CellRef): string {
  return `${ref.tab}.${ref.table}.${ref.row}.${ref.col}`;
}

/**
 * What makes two claims the same question. Thresholds and comparators are
 * left out, so "rose by more than 5%" and "rose by more than 8%" about the
 * same movement cannot both appear, and a comparison reads the same whichever
 * way round it is written.
 */
export function claimKey(claim: Claim): string {
  switch (claim.kind) {
    case "compare":
      return `compare|${[refKey(claim.a), refKey(claim.b)].sort().join("|")}`;
    case "change":
      return `change|${claim.tab}.${claim.table}.${claim.row}|${claim.from}|${claim.to}`;
    case "share":
      return `share|${refKey(claim.cell)}`;
    case "rank":
      return `rank|${claim.tab}.${claim.table}|${claim.col}`;
    case "threshold":
      return `threshold|${refKey(claim.cell)}`;
    case "exact":
      return `exact|${refKey(claim.cell)}`;
    case "revenuePerEmployee":
    case "costRatio":
    case "netMargin":
      return `${claim.kind}|${claim.col}`;
    case "plannedHeadcount":
      return "plannedHeadcount";
    case "cannotSay":
      return `cannotSay|${claim.fact}`;
  }
}

/* -------------------------------------------------------------------------
 * Drawing cannot say claims.
 * ---------------------------------------------------------------------- */

interface CannotSayDraw {
  statement: string;
  tab: DataTabKey;
  fact: string;
  explanation: string;
}

type CannotSayMaker = (data: CompanyData, rand: () => number) => CannotSayDraw | null;

function divisionsOf(data: CompanyData): string[] {
  const table = data.tabs.income[0];
  return table.rows.slice(0, totalRow(table));
}

function regionsOf(data: CompanyData): string[] {
  const table = data.tabs.employees[HEADCOUNT_TABLE];
  return table.rows.slice(0, totalRow(table));
}

function costLinesOf(data: CompanyData): string[] {
  const table = data.tabs.costs[0];
  return table.rows.slice(0, totalRow(table));
}

const REVENUE_REASONS = [
  "a price increase",
  "new customers won from a rival",
  "the loss of a major contract",
  "currency movements",
  "a change in product mix",
];

const HEADCOUNT_REASONS = ["redundancies", "an acquisition", "outsourcing", "a hiring freeze"];

/**
 * Each template names a real entity from the tabs and asks about something
 * the tabs never state. The `fact` key is what `factIsAbsent` checks; the
 * guards inside a few templates handle the cases the key cannot express,
 * where the tabs bound a figure without stating it.
 */
const CANNOT_SAY_MAKERS: readonly CannotSayMaker[] = [
  // Profit in the year before the tabs begin.
  (data) => {
    const year = String(data.years[0] - 1);
    return {
      statement: `${data.company} made a profit in ${year}.`,
      tab: "roe",
      fact: factKey("Net income", data.company, year),
      explanation: `The Return on equity tab shows net income for ${data.years[0]} to ${data.years[2]} only. Nothing covers ${year}.`,
    };
  },
  // A net income forecast the Outlook tab does not make.
  (data) => ({
    statement: `${data.company} expects net income to rise in ${data.outlookYear}.`,
    tab: "outlook",
    fact: factKey("Net income", data.company, String(data.outlookYear)),
    explanation:
      "The Outlook tab forecasts revenue growth, headcount and offices. It says nothing about net income, and revenue growth does not settle it.",
  }),
  // Gender split.
  (data, rand) => {
    const region = pick(regionsOf(data), rand);
    const year = String(pick(data.years, rand));
    return {
      statement: `More than half of the staff in ${regionPhrase(region)} in ${year} were women.`,
      tab: "employees",
      fact: factKey("Gender", region, year),
      explanation:
        "The Employees tab gives headcount by region and nothing about who the staff are.",
    };
  },
  // Pay.
  (data, rand) => {
    const [a, b] = shuffle(regionsOf(data), rand);
    const year = String(pick(data.years, rand));
    return {
      statement: `Average pay in ${regionPhrase(a)} was higher than in ${regionPhrase(b)} in ${year}.`,
      tab: "employees",
      fact: factKey("Average pay", a, year),
      explanation:
        "No tab gives pay. The Costs tab has a staff line for the whole company, not by region, and headcount says nothing about what people were paid.",
    };
  },
  // A rival's headcount.
  (data, rand) => {
    const rival = pick(data.competitors, rand);
    const year = String(pick(data.years.slice(1), rand));
    return {
      statement: `${rival} employed more people than ${data.company} in ${year}.`,
      tab: "employees",
      fact: factKey("Headcount by region", rival, year),
      explanation: `${rival} appears on the Market share tab only. No tab gives any rival's headcount.`,
    };
  },
  // A rival the tabs never mention.
  (data) => ({
    statement: `${data.absentCompetitor}'s revenue rose between ${data.years[1]} and ${data.years[2]}.`,
    tab: "market",
    fact: factKey("Revenue", data.absentCompetitor, String(data.years[2])),
    explanation: `${data.absentCompetitor} is not named on any tab. The "Others" row lumps every unnamed firm together, so it says nothing about one of them.`,
  }),
  // The cause of a revenue movement.
  (data, rand) => {
    const table = data.tabs.income[0];
    const divisions = divisionsOf(data);
    const row = randInt(rand, 0, divisions.length - 1);
    const from = randInt(rand, 0, 1);
    const change = table.cells[row][from + 1] - table.cells[row][from];
    if (change === 0) return null;
    return {
      statement: `Revenue from ${divisions[row]} ${change > 0 ? "rose" : "fell"} between ${data.years[from]} and ${data.years[from + 1]} because of ${pick(REVENUE_REASONS, rand)}.`,
      tab: "income",
      fact: factKey("Cause", `Revenue from ${divisions[row]}`, String(data.years[from + 1])),
      explanation: "The Income tab shows the movement. Nothing in any tab says why it happened.",
    };
  },
  // The cause of a headcount movement.
  (data, rand) => {
    const table = data.tabs.employees[HEADCOUNT_TABLE];
    const regions = regionsOf(data);
    const row = randInt(rand, 0, regions.length - 1);
    const from = randInt(rand, 0, 1);
    const change = table.cells[row][from + 1] - table.cells[row][from];
    if (change === 0) return null;
    return {
      statement: `The ${change > 0 ? "rise" : "fall"} in headcount in ${regionPhrase(regions[row])} between ${data.years[from]} and ${data.years[from + 1]} was the result of ${pick(HEADCOUNT_REASONS, rand)}.`,
      tab: "employees",
      fact: factKey("Cause", `Headcount in ${regions[row]}`, String(data.years[from + 1])),
      explanation: "The Employees tab shows the movement. Nothing in any tab says what caused it.",
    };
  },
  // Revenue by region, when the tabs only split it by division.
  (data, rand) => {
    const region = pick(regionsOf(data), rand);
    const year = String(pick(data.years, rand));
    return {
      statement: `Most of ${data.company}'s revenue in ${year} came from ${regionPhrase(region)}.`,
      tab: "income",
      fact: factKey("Revenue by division", region, year),
      explanation:
        "Revenue is split by division on the Income tab, not by region. Headcount by region says nothing about where the money was earned.",
    };
  },
  // Dividends.
  (data, rand) => {
    const year = String(pick(data.years, rand));
    return {
      statement: `${data.company} paid a dividend in ${year}.`,
      tab: "roe",
      fact: factKey("Dividend", data.company, year),
      explanation:
        "The Return on equity tab gives net income and equity. Whether any of the profit was paid out is not stated anywhere.",
    };
  },
  // Staff under 30, when the tab gives an average age or the share over 50.
  (data, rand) => {
    const region = pick(regionsOf(data), rand);
    const col = randInt(rand, 0, 2);
    // The share over 50 bounds the share under 30 from above; the bound has
    // to leave room for a quarter or the statement would be settled as false.
    if (data.employeeExtra === "over50") {
      const over50 = data.tabs.employees[EXTRA_TABLE].cells[0][col];
      if (100 - over50 <= 25 + 1.5) return null;
    }
    const given =
      data.employeeExtra === "averageAge"
        ? "an average age for all staff"
        : "the share of all staff over 50";
    return {
      statement: `More than a quarter of the staff in ${regionPhrase(region)} in ${data.years[col]} were under 30.`,
      tab: "employees",
      fact: factKey("Staff aged under 30", region, String(data.years[col])),
      explanation: `The Employees tab gives ${given}, for the whole company. Neither fixes how many in ${regionPhrase(region)} were under 30.`,
    };
  },
  // Customers.
  (data, rand) => {
    const year = String(pick(data.years, rand));
    const count = pick(["50,000", "100,000", "250,000", "1 million"], rand);
    return {
      statement: `${data.company} had more than ${count} customers in ${year}.`,
      tab: "income",
      fact: factKey("Customers", data.company, year),
      explanation: "No tab counts customers. Revenue does not say how many people paid it.",
    };
  },
  // A cost line for one division.
  (data, rand) => {
    const line = pick(costLinesOf(data).slice(0, -1), rand);
    const division = pick(divisionsOf(data), rand);
    const from = randInt(rand, 0, 1);
    return {
      statement: `${line} costs for the ${division} division rose between ${data.years[from]} and ${data.years[from + 1]}.`,
      tab: "costs",
      fact: factKey("Costs by category", `${line} for ${division}`, String(data.years[from + 1])),
      explanation: `The Costs tab gives ${lowerFirst(line)} costs for the whole company. Nothing splits any cost line by division.`,
    };
  },
  // A rival's profit.
  (data, rand) => {
    const rival = pick(data.competitors, rand);
    const year = String(pick(data.years.slice(1), rand));
    return {
      statement: `${rival} was profitable in ${year}.`,
      tab: "market",
      fact: factKey("Net income", rival, year),
      explanation: `${rival}'s market share is on the Market share tab. No tab gives any rival's profit or costs.`,
    };
  },
  // Where the new offices will be.
  (data, rand) => {
    const offices = data.tabs.outlook[0].cells[OUTLOOK_ROW.offices][0];
    if (offices === 0) return null;
    const region = pick(regionsOf(data), rand);
    return {
      statement: `The new office${offices === 1 ? "" : "s"} planned for ${data.outlookYear} will be in ${regionPhrase(region)}.`,
      tab: "outlook",
      fact: factKey("Office location", region, String(data.outlookYear)),
      explanation: `The Outlook tab gives the number of new offices planned, ${offices}, and nothing about where.`,
    };
  },
  // The market's growth, when the tab forecasts the company's.
  (data) => ({
    statement: `The ${data.market} market is expected to grow in ${data.outlookYear}.`,
    tab: "outlook",
    fact: factKey("Forecast", `${data.market} market`, String(data.outlookYear)),
    explanation: `The Outlook tab forecasts ${data.company}'s own revenue growth. It says nothing about the market as a whole.`,
  }),
  // Costs by region.
  (data, rand) => {
    const line = pick(costLinesOf(data).slice(0, -1), rand);
    const region = pick(regionsOf(data), rand);
    const year = String(pick(data.years, rand));
    return {
      statement: `Most of ${data.company}'s ${lowerFirst(line)} costs in ${year} were incurred in ${regionPhrase(region)}.`,
      tab: "costs",
      fact: factKey("Costs by category", region, year),
      explanation: "Costs are split by category on the Costs tab, never by region.",
    };
  },
  // A rival's share in the year the share tab does not cover.
  (data, rand) => {
    const rival = pick(data.competitors, rand);
    return {
      statement: `${rival}'s market share in ${data.years[0]} was lower than in ${data.years[1]}.`,
      tab: "market",
      fact: factKey(plainTopic(data.tabs.market[0].title), rival, String(data.years[0])),
      explanation: `The Market share tab covers ${data.years[1]} and ${data.years[2]} only. ${data.years[0]} appears on other tabs, never on this one.`,
    };
  },
  // Equity in the forecast year.
  (data, rand) => {
    const equity = data.tabs.roe[0].cells[ROE_ROW.equity][2];
    const threshold = nearest(equity * (0.9 + rand() * 0.3), stepFor("£m", equity));
    return {
      statement: `Shareholders' equity will exceed ${formatValue(threshold, "£m")} in ${data.outlookYear}.`,
      tab: "outlook",
      fact: factKey("Return on equity", "Shareholders' equity", String(data.outlookYear)),
      explanation: `Equity is shown up to ${data.years[2]} on the Return on equity tab. The Outlook tab forecasts revenue, headcount and offices, not equity.`,
    };
  },
  // Headcount in one region next year, when only the total change is planned.
  (data, rand) => {
    const region = pick(regionsOf(data), rand);
    const change = data.tabs.outlook[0].cells[OUTLOOK_ROW.headcount][0];
    return {
      statement: `Headcount in ${regionPhrase(region)} will ${rand() < 0.5 ? "rise" : "fall"} in ${data.outlookYear}.`,
      tab: "outlook",
      fact: factKey("Headcount by region", region, String(data.outlookYear)),
      explanation: `The Outlook tab plans a change of ${formatValue(change, "delta")} across the whole company. It does not say where.`,
    };
  },
];

/* -------------------------------------------------------------------------
 * The session.
 * ---------------------------------------------------------------------- */

/** Draws per session before the data is thrown away and regenerated. */
const MAX_DRAWS = 4000;

/**
 * Roughly a third each of true, false and cannot say: the thirteenth goes to
 * whichever the shuffle picks, so a session's split cannot be counted on.
 */
function targetCounts(rand: () => number, focus: DataAnswer | null): Record<DataAnswer, number> {
  if (focus) {
    // Focused practice: nearly half the run is the answer type the player is
    // weak on. Cannot say statements each use a template once, so the focus
    // count stays below the template count.
    const counts: Record<DataAnswer, number> = { true: 10, false: 10, cannot_say: 10 };
    counts[focus] = DATA_STATEMENTS_COUNT - 20;
    return counts;
  }
  const [t, f, c] = shuffle([12, 12, 13], rand);
  return { true: t, false: f, cannot_say: c };
}

/**
 * Thirty seven statements about one company, or null when the draws ran out
 * before every bucket filled, which the caller treats as a reason to draw a
 * different company rather than serve a short run.
 */
function buildStatements(
  data: CompanyData,
  rand: () => number,
  focus: DataAnswer | null,
): DataStatementsProblem[] | null {
  const targets = targetCounts(rand, focus);
  const counts: Record<DataAnswer, number> = { true: 0, false: 0, cannot_say: 0 };
  const seenKeys = new Set<string>();
  const seenText = new Set<string>();
  // Each cannot say template at most once, so two "the new offices will be in
  // X" statements never sit in one run with different regions.
  const usedTemplates = new Set<number>();
  const out: DataStatementsProblem[] = [];

  const accept = (problem: DataStatementsProblem): boolean => {
    const key = claimKey(problem.claim);
    if (seenKeys.has(key) || seenText.has(problem.statement)) return false;
    if (counts[problem.answer] >= targets[problem.answer]) return false;
    seenKeys.add(key);
    seenText.add(problem.statement);
    counts[problem.answer] += 1;
    out.push(problem);
    return true;
  };

  for (let draw = 0; draw < MAX_DRAWS && out.length < DATA_STATEMENTS_COUNT; draw += 1) {
    const needCannot = counts.cannot_say < targets.cannot_say;
    const needTrue = counts.true < targets.true;
    const needFalse = counts.false < targets.false;
    // Cannot say draws are cheap and plentiful, so they take a third of the
    // draws while any are still needed and the rest go to true or false.
    if (needCannot && (rand() < 0.34 || (!needTrue && !needFalse))) {
      const template = randInt(rand, 0, CANNOT_SAY_MAKERS.length - 1);
      if (usedTemplates.has(template)) continue;
      const drawn = CANNOT_SAY_MAKERS[template](data, rand);
      if (!drawn || !factIsAbsent(data, drawn.fact)) continue;
      const accepted = accept({
        statement: drawn.statement,
        tab: drawn.tab,
        answer: "cannot_say",
        explanation: drawn.explanation,
        claim: { kind: "cannotSay", fact: drawn.fact },
      });
      if (accepted) usedTemplates.add(template);
      continue;
    }
    if (!needTrue && !needFalse) continue;
    const want = needTrue && needFalse ? rand() < 0.5 : needTrue;
    const claim = pick(MAKERS, rand)(data, rand, want);
    if (!claim) continue;
    const verdict = assessClaim(data, claim);
    if (!verdict || !verdict.clear) continue;
    const written = writeClaim(data, claim);
    if (!written) continue;
    accept({
      statement: written.statement,
      tab: written.tab,
      answer: verdict.truth ? "true" : "false",
      explanation: written.explanation,
      claim,
    });
  }

  if (out.length < DATA_STATEMENTS_COUNT) return null;
  const shuffled = shuffle(out, rand);
  // The tabs ride on the first problem only. Every problem in a session is
  // about the same company, so one copy is all the page needs, and the
  // session the server stores and returns stays a few kilobytes.
  shuffled[0] = { ...shuffled[0], data };
  return shuffled;
}

/** Companies to try before giving up, which the tests show never happens. */
const MAX_COMPANIES = 20;

/**
 * A whole run: one company, six tabs, thirty seven statements in a shuffled
 * order. The tabs are attached to the first problem and read back with
 * `sessionData`, so the session carries them once.
 */
export function generateDataStatementsSession(
  rand: () => number = Math.random,
  focus: DataAnswer | null = null,
): DataStatementsProblem[] {
  const wanted = focus && isDataAnswer(focus) ? focus : null;
  for (let attempt = 0; attempt < MAX_COMPANIES; attempt += 1) {
    const data = generateCompanyData(rand);
    const problems = buildStatements(data, rand, wanted);
    if (problems) return problems;
  }
  throw new Error("Could not build a Data Statements session.");
}

/**
 * Whether a stored problem is one this module wrote. Sessions are written by
 * the server, so this is a shape check rather than a proof, but a page that
 * rendered a malformed row would show an empty tab rather than crash.
 */
export function isDataStatementsProblem(value: unknown): value is DataStatementsProblem {
  const problem = value as DataStatementsProblem | null;
  if (!problem || typeof problem !== "object") return false;
  if (typeof problem.statement !== "string" || !isDataTabKey(problem.tab)) return false;
  if (!isDataAnswer(problem.answer) || typeof problem.explanation !== "string") return false;
  return problem.data === undefined || isCompanyData(problem.data);
}

/** Whether a value has the six tabs the page draws, each with usable tables. */
export function isCompanyData(value: unknown): value is CompanyData {
  const data = value as CompanyData | null;
  if (!data || typeof data !== "object" || typeof data.company !== "string") return false;
  if (!data.tabs || typeof data.tabs !== "object") return false;
  return DATA_TABS.every((tab) => {
    const tables = data.tabs[tab];
    return (
      Array.isArray(tables) &&
      tables.length > 0 &&
      tables.every(
        (table) =>
          !!table &&
          typeof table.title === "string" &&
          Array.isArray(table.rows) &&
          Array.isArray(table.cols) &&
          Array.isArray(table.cells) &&
          Array.isArray(table.rowUnits) &&
          table.cells.length === table.rows.length &&
          table.rowUnits.length === table.rows.length &&
          table.cells.every(
            (row) =>
              Array.isArray(row) &&
              row.length === table.cols.length &&
              row.every((cell) => typeof cell === "number" && Number.isFinite(cell)),
          ),
      )
    );
  });
}

/**
 * The tabs a session was written about: the one copy the generator attached
 * to the first problem, or null for a bank that carries none.
 */
export function sessionData(problems: readonly DataStatementsProblem[]): CompanyData | null {
  for (const problem of problems) {
    if (problem.data) return problem.data;
  }
  return null;
}

/**
 * Whether a server-issued bank is one the page can play: a non-empty list of
 * well formed problems with the tabs on at least one of them. A bank that
 * passes the per-problem check but carries no tabs would leave the page with
 * nothing to draw, so it is rejected here rather than at render.
 */
export function isDataStatementsSession(value: unknown): value is DataStatementsProblem[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  if (!value.every(isDataStatementsProblem)) return false;
  return sessionData(value) !== null;
}
