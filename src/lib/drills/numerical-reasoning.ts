/**
 * Numerical Reasoning on the phone: the run's bookkeeping and the table and chart layout.
 *
 * The questions themselves come from the website's generator, vendored in
 * `site/numerical-reasoning.ts`. This file adds what the native screen needs on top: the
 * tally a run keeps, the clock, the double tap guard, and the sums that lay a table or a bar
 * chart out on a narrow screen. The Capp-Style Assessment reuses the layout and the clock.
 */

import {
  columnHeading,
  formatCell,
  type NumericalColumn,
  type NumericalProblem,
  type NumericalTable,
} from './site/numerical-reasoning';

/**
 * The example on the ready screen, the site's own: three regions, one per head question.
 * It carries the format's main lesson, that the header says thousands and the options say
 * pounds.
 */
export const NUMERICAL_EXAMPLE: NumericalProblem = {
  table: {
    title: 'Revenue and costs by region',
    rowLabel: 'Region',
    columns: [
      { key: 'prior', label: 'Revenue 2024', unit: '£000s' },
      { key: 'current', label: 'Revenue 2025', unit: '£000s' },
      { key: 'cost', label: 'Costs 2025', unit: '£000s' },
      { key: 'count', label: 'Headcount', unit: '' },
    ],
    rows: [
      { label: 'North', values: { prior: 1000, current: 1230, cost: 800, count: 37 } },
      { label: 'South', values: { prior: 2000, current: 1800, cost: 1500, count: 50 } },
      { label: 'East', values: { prior: 1500, current: 2090, cost: 1200, count: 40 } },
    ],
  },
  question: 'What was Revenue 2025 per employee for North, to the nearest £100?',
  options: ['£33,200', '£3,300', '£27,000', '£21,600', '£40,300'],
  answer: '£33,200',
  family: 'ratio',
  params: { row: 'North' },
  explanation:
    'Revenue 2025 for North is £1,230,000 and Headcount is 37, so 1,230,000 ÷ 37 = £33,243, which is £33,200 to the nearest £100. £3,300 is what you get by forgetting the table is in thousands; £40,300 is the whole table’s figure, not North’s.',
};

/* -------------------------------------------------------------------------
 * The run.
 * ---------------------------------------------------------------------- */

/** One question missed or skipped, kept to show with its working at the end. */
export type NumericalMiss = {
  problem: NumericalProblem;
  /** The option picked, or null when it was skipped. */
  picked: string | null;
};

export type NumericalTally = {
  correct: number;
  wrong: number;
  skipped: number;
  missed: NumericalMiss[];
};

export const EMPTY_NUMERICAL_TALLY: NumericalTally = { correct: 0, wrong: 0, skipped: 0, missed: [] };

/**
 * The tally after one answer: an option's text, or null for a skip. One point for a right
 * answer and nothing taken off for a wrong one, as on the site. Nothing is shown during the
 * run; the misses are the review at the end.
 */
export function answerNumerical(
  tally: NumericalTally,
  problem: NumericalProblem,
  picked: string | null,
): NumericalTally {
  if (picked === null) {
    return { ...tally, skipped: tally.skipped + 1, missed: [...tally.missed, { problem, picked }] };
  }
  if (picked === problem.answer) return { ...tally, correct: tally.correct + 1 };
  return { ...tally, wrong: tally.wrong + 1, missed: [...tally.missed, { problem, picked }] };
}

/** "3 wrong, 2 skipped": the line under the score. */
export function numericalSummary(tally: NumericalTally): string {
  return `${tally.wrong} wrong, ${tally.skipped} skipped`;
}

/** "12:00", "0:07": a drill clock in minutes and seconds, as the site shows it. */
export function formatRunClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/**
 * The least time between two answers, in ms. A double tap on an option would otherwise
 * answer the next question too, before it was even read. The site holds its answers the
 * same distance apart.
 */
export const ANSWER_GAP_MS = 220;

/** Whether an answer at `now` is far enough from the one before (at `last`) to count. */
export function acceptsAnswer(last: number | null, now: number): boolean {
  return last === null || now - last >= ANSWER_GAP_MS;
}

/* -------------------------------------------------------------------------
 * Table layout.
 * ---------------------------------------------------------------------- */

/** Width of the row label column, which stays put while the figures scroll. */
export const TABLE_LABEL_WIDTH = 108;
/** The narrowest a figure column gets before the table scrolls sideways instead. */
export const TABLE_MIN_COLUMN_WIDTH = 92;

/**
 * Width of each figure column: an even share of what is left beside the label column, but
 * never narrower than the minimum. When the minimum wins, the columns overflow and the
 * table scrolls sideways; `overflows` says so, for the hint under it.
 */
export function tableColumnWidth(
  containerWidth: number,
  columnCount: number,
  labelWidth = TABLE_LABEL_WIDTH,
  minWidth = TABLE_MIN_COLUMN_WIDTH,
): { width: number; overflows: boolean } {
  if (columnCount <= 0) return { width: minWidth, overflows: false };
  const share = (containerWidth - labelWidth) / columnCount;
  if (!Number.isFinite(share) || share < minWidth) return { width: minWidth, overflows: true };
  return { width: Math.floor(share), overflows: false };
}

/** What a screen reader hears for one cell: the row, the full column header and the figure. */
export function cellLabel(rowLabel: string, column: NumericalColumn, value: number): string {
  return `${rowLabel}, ${columnHeading(column)}: ${formatCell(value)}`;
}

/* -------------------------------------------------------------------------
 * Chart layout.
 * ---------------------------------------------------------------------- */

export type ChartBar = {
  key: NumericalColumn['key'];
  value: number;
  /** Bar length as a share of the longest bar, 0 to 1. */
  fraction: number;
  text: string;
};

export type ChartLayout = {
  /** The two money columns the bars show: the prior year, then the current one. */
  series: NumericalColumn[];
  rows: { label: string; bars: ChartBar[] }[];
  /** The other columns, shown as a small table under the chart. */
  rest: NumericalTable;
  /** Every figure in words, for a screen reader, since the bars alone are a picture. */
  description: string;
};

/**
 * The site's chart, laid out for a phone: the two money columns as bars, the rest as a
 * small table underneath. The site draws vertical bars across a wide card; on a phone
 * five pairs of upright bars leave no room for their figures, so the native chart turns
 * them on their side, one row of the table per group, with each figure at the end of its
 * bar. The figures and the scale are the same.
 */
export function chartLayout(table: NumericalTable): ChartLayout {
  const series = table.columns.filter((column) => column.key === 'prior' || column.key === 'current');
  const others = table.columns.filter((column) => column.key !== 'prior' && column.key !== 'current');
  const max = Math.max(1, ...table.rows.flatMap((row) => series.map((column) => row.values[column.key])));
  const rows = table.rows.map((row) => ({
    label: row.label,
    bars: series.map((column) => {
      const value = row.values[column.key];
      return { key: column.key, value, fraction: Math.max(0, Math.min(1, value / max)), text: formatCell(value) };
    }),
  }));
  const rest: NumericalTable = {
    ...table,
    title: `${others.map((column) => column.label).join(' and ')} by ${table.rowLabel.toLowerCase()}`,
    columns: others,
  };
  const description = `Bar chart: ${table.title}. ${table.rows
    .map(
      (row) =>
        `${row.label}: ${series.map((column) => `${columnHeading(column)} ${formatCell(row.values[column.key])}`).join(', ')}`,
    )
    .join('. ')}.`;
  return { series, rows, rest, description };
}
