// From the website (simplytk-mentor-hub src/lib/sig-items.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * The item model the SIG-style papers share (src/lib/sig-style.ts): what one
 * question carries, the answer formats the real HackerRank papers use, and
 * how a typed answer is read and marked.
 *
 * The formats are the ones on the papers candidates have shown us: a single
 * box for a whole number; two boxes for a fraction in lowest terms; a box
 * after a dollar sign, to the nearest cent; a box before a percent sign, to
 * the nearest whole percent; two boxes either side of a colon for a time; and
 * a list of options to pick one from. The instructions under each question
 * say the same things in our own words.
 *
 * No supabase imports: shared by the drill, the server and the tests.
 */

import { fracText, q, type Q } from "./sig-maths";

export const SIG_FORMATS = [
  "integer",
  "fraction",
  "money",
  "percent",
  "decimal",
  "time",
  "choice",
] as const;
export type SigFormat = (typeof SIG_FORMATS)[number];

/** A paragraph of the question, or a numbered list (i., ii., iii.) of conditions. */
export type SigBlock = string | { list: string[] };

/**
 * A table of counts with its row and column headings, totals included as
 * given. A null cell is printed as a question mark: an entry the candidate
 * has to work out from the totals.
 */
export interface SigTableFigure {
  kind: "table";
  /** The heading over the row labels, often empty. */
  corner: string;
  columns: string[];
  rows: Array<{ label: string; cells: Array<number | null> }>;
}

/** A hanging mobile: each node is a column of shapes, then optionally a bar with two nodes under it. */
export interface SigMobileNode {
  shapes: string[];
  bar?: [SigMobileNode, SigMobileNode];
}

export interface SigMobileFigure {
  kind: "mobile";
  root: SigMobileNode;
}

/** A skyscraper grid: clues around the edge (0 for none) and letters in some cells. */
export interface SigSkyscraperFigure {
  kind: "skyscraper";
  size: number;
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
  /** Letters written in cells, row-major: "" for a blank cell. */
  labels: string[];
  /** Floors already written in, row-major: 0 for an empty cell. */
  givens: number[];
}

export type SigFigure = SigTableFigure | SigMobileFigure | SigSkyscraperFigure;

export interface SigItem {
  /** The family and draw, e.g. "legs" or "guidance-2": the review and the bank rotation read it. */
  id: string;
  /** The question family, for the tests and the review. */
  family: string;
  /**
   * The question, paragraph by paragraph. A fraction written {{3/5}} is set
   * stacked, the way the real papers typeset them.
   */
  body: SigBlock[];
  figure?: SigFigure;
  format: SigFormat;
  /** Decimal places for the decimal format (money is always two). */
  places?: number;
  /** The options, for a choice. */
  options?: string[];
  /** The answer as a candidate would type or pick it: "56", "21/101", "5.36", "75", "08:20". */
  answer: string;
  /** The working, shown in the review afterwards. */
  working: string;
}

/**
 * Longest answer the server reads; anything longer is wrong without parsing.
 * The longest option on the papers is under a hundred characters, and the
 * tests hold every option to this.
 */
export const SIG_MAX_ANSWER_LENGTH = 160;

/** What the line under the answer boxes says, by format. */
export function sigInstruction(item: Pick<SigItem, "format" | "places">): string {
  switch (item.format) {
    case "integer":
      return "Give your answer as a whole number, without units.";
    case "fraction":
      return "Give your answer as a fraction in lowest terms: the numerator in the first box and the denominator in the second.";
    case "money":
      return "Give your answer in dollars to the nearest cent, rounding half up (0 to 4 down, 5 to 9 up).";
    case "percent":
      return "Give your answer as a percentage to the nearest whole percent, rounding half up (0 to 4 down, 5 to 9 up).";
    case "decimal": {
      const places = item.places ?? 1;
      return `Give your answer to ${places === 1 ? "one decimal place" : `${places} decimal places`}, rounding half up (0 to 4 down, 5 to 9 up).`;
    }
    case "time":
      return "Give your answer as a time on the 24-hour clock: hours in the first box, minutes in the second.";
    case "choice":
      return "Pick one option.";
    default:
      return "";
  }
}

/** The question as one line of plain text, fractions written 3/5: for the review and screen readers. */
export function sigPlainText(text: string): string {
  return text.replace(/\{\{(-?\d+)\/(\d+)\}\}/g, "$1/$2");
}

/** Splits text into plain runs and stacked fractions, for the renderer. */
export function sigTextParts(
  text: string,
): Array<{ kind: "text"; text: string } | { kind: "frac"; n: string; d: string }> {
  const parts: Array<{ kind: "text"; text: string } | { kind: "frac"; n: string; d: string }> = [];
  const pattern = /\{\{(-?\d+)\/(\d+)\}\}/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > last) parts.push({ kind: "text", text: text.slice(last, at) });
    parts.push({ kind: "frac", n: match[1], d: match[2] });
    last = at + match[0].length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

/** A stacked fraction for a prompt: {{n/d}}. */
export function stacked(value: Q): string {
  return value.d === 1 ? String(value.n) : `{{${value.n}/${value.d}}}`;
}

/* -------------------------------------------------------------------------
 * Reading answers.
 * ---------------------------------------------------------------------- */

/** An exact decimal typed as text ("5.36", "-0.4", ".89", "1,200"), or null. */
export function parseDecimal(raw: string): Q | null {
  const text = raw.trim().replace(/[\s,$%]/g, "");
  const match = /^(-?)(\d{0,12})(?:\.(\d{0,8}))?$/.exec(text);
  // At least one digit, either side of the point: ".89" and "5." are read, "." is not.
  if (!match || (match[2] === "" && !match[3])) return null;
  const digits = match[3] ?? "";
  const scale = 10 ** digits.length;
  const magnitude = Number(match[2]) * scale + (digits ? Number(digits) : 0);
  if (!Number.isSafeInteger(magnitude)) return null;
  return q(match[1] ? -magnitude : magnitude, scale);
}

/** A whole number typed as text ("56", "1,200"), or null. */
export function parseWhole(raw: string): number | null {
  const text = raw.trim().replace(/[\s,]/g, "");
  if (!/^-?\d{1,12}$/.test(text)) return null;
  return Number(text);
}

/** Joins two fraction boxes into the answer string the server reads. */
export function fractionAnswer(numerator: string, denominator: string): string {
  return `${numerator.trim()}/${denominator.trim()}`;
}

/** Joins the two time boxes into the answer string the server reads. */
export function timeAnswer(hours: string, minutes: string): string {
  return `${hours.trim()}:${minutes.trim()}`;
}

/** The two parts of a fraction answer, or null when it is not one. */
export function parseFraction(raw: string): { n: number; d: number } | null {
  const parts = raw.split("/");
  if (parts.length !== 2) return null;
  const n = parseWhole(parts[0]);
  const d = parseWhole(parts[1]);
  if (n == null || d == null || d <= 0) return null;
  return { n, d };
}

/** Hours and minutes of a time answer, or null. */
export function parseTime(raw: string): { h: number; m: number } | null {
  const match = /^\s*(\d{1,2})\s*:\s*(\d{1,2})\s*$/.exec(raw);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return { h, m };
}

/** Whether an answer is right. A blank or malformed answer is wrong. */
export function sigAnswerCorrect(item: SigItem, raw: string): boolean {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > SIG_MAX_ANSWER_LENGTH) {
    return false;
  }
  switch (item.format) {
    case "integer": {
      const value = parseWhole(raw);
      const expected = parseWhole(item.answer);
      return value != null && value === expected;
    }
    case "fraction": {
      // Lowest terms, as the instruction says: 2/4 for 1/2 is marked wrong,
      // the way the real paper compares the two boxes.
      const value = parseFraction(raw);
      const expected = parseFraction(item.answer);
      return value != null && expected != null && value.n === expected.n && value.d === expected.d;
    }
    case "money":
    case "percent":
    case "decimal": {
      const value = parseDecimal(raw);
      const expected = parseDecimal(item.answer);
      return value != null && expected != null && value.n === expected.n && value.d === expected.d;
    }
    case "time": {
      const value = parseTime(raw);
      const expected = parseTime(item.answer);
      return value != null && expected != null && value.h === expected.h && value.m === expected.m;
    }
    case "choice":
      return raw === item.answer;
    default:
      return false;
  }
}

/**
 * Whether a wrong fraction is the right value not in lowest terms, so the
 * review can say so rather than leave the candidate hunting for an error.
 */
export function sigUnreducedFraction(item: SigItem, raw: string): boolean {
  if (item.format !== "fraction") return false;
  const value = parseFraction(raw);
  const expected = parseFraction(item.answer);
  if (!value || !expected) return false;
  if (value.n === expected.n && value.d === expected.d) return false;
  return value.n * expected.d === expected.n * value.d;
}

/** The answer as the review prints it: "$5.36", "75%", "21/101", "08:20". */
export function sigAnswerDisplay(
  item: Pick<SigItem, "format" | "answer">,
  answer = item.answer,
): string {
  switch (item.format) {
    case "money": {
      const negative = answer.startsWith("-");
      return `${negative ? "-" : ""}$${negative ? answer.slice(1) : answer}`;
    }
    case "percent":
      return `${answer}%`;
    default:
      return answer;
  }
}

/** Whether a value is an item the papers can show and mark. */
export function isSigItem(value: unknown): value is SigItem {
  const item = value as Partial<SigItem> | null;
  if (!item || typeof item !== "object") return false;
  if (typeof item.id !== "string" || typeof item.family !== "string") return false;
  if (!Array.isArray(item.body) || item.body.length === 0) return false;
  const blocksOk = item.body.every(
    (block) =>
      typeof block === "string" ||
      (block &&
        typeof block === "object" &&
        Array.isArray((block as { list?: unknown }).list) &&
        (block as { list: unknown[] }).list.every((line) => typeof line === "string")),
  );
  if (!blocksOk) return false;
  if (!SIG_FORMATS.includes(item.format as SigFormat)) return false;
  if (typeof item.answer !== "string" || typeof item.working !== "string") return false;
  if (item.format === "choice") {
    if (!Array.isArray(item.options) || item.options.length < 2) return false;
    if (!item.options.every((option) => typeof option === "string")) return false;
    if (!item.options.includes(item.answer)) return false;
  }
  return true;
}

/** Fraction text without stacking, for workings: "21/101". */
export function plainFrac(value: Q): string {
  return fracText(value);
}
