/**
 * A second, independent route to every answer in the SIG-style quant bank
 * (src/lib/sig-quant-bank.ts). For each family and many seeds the test reads
 * the question the way a candidate does: the paragraphs and list items as
 * text, stacked fractions as a/b, and the figure. It parses the numbers and
 * names out of that text and solves the question again by brute force,
 * enumeration, exact simulation or a formula of its own, in exact rational
 * arithmetic, then marks the result against the bank with sigAnswerCorrect.
 *
 * It never calls the bank's helpers and never reads the working, so a slip in
 * a generator, or wording that says something other than what the generator
 * computed, shows up as a disagreement. Text that matches no known template
 * fails loudly, the logic puzzles must have exactly one answer, and every
 * phrasing a family can draw must turn up among the seeds.
 */


import { expect } from '@/test-utils/vitest-expect';
import { MOBILE_SHAPES } from "../../assessments/sig-figures";
import {
  sigAnswerCorrect,
  type SigFigure,
  type SigFormat,
  type SigItem,
  type SigMobileNode,
  type SigSkyscraperFigure,
  type SigTableFigure,
} from "../../assessments/sig-items";
import { CAT_PUZZLES, SIG_QUANT_GENERATORS } from "../../assessments/sig-quant-bank";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* -------------------------------------------------------------------------
 * Exact fractions of big integers, in lowest terms with a positive denominator.
 * ---------------------------------------------------------------------- */

interface Frac {
  n: bigint;
  d: bigint;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y > 0n) [x, y] = [y, x % y];
  return x;
}

function frac(n: bigint | number, d: bigint | number = 1): Frac {
  let top = BigInt(n);
  let bottom = BigInt(d);
  if (bottom === 0n) throw new Error("division by zero");
  if (bottom < 0n) {
    top = -top;
    bottom = -bottom;
  }
  const g = gcdBig(top, bottom);
  return { n: top / g, d: bottom / g };
}

const ZERO = frac(0);
const ONE = frac(1);
const fAdd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const fSub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
const fDiv = (a: Frac, b: Frac): Frac => frac(a.n * b.d, a.d * b.n);
const fSum = (values: readonly Frac[]): Frac => values.reduce(fAdd, ZERO);
const fEq = (a: Frac, b: Frac): boolean => a.n === b.n && a.d === b.d;

/** A fraction answer as the two boxes would hold it, always numerator/denominator. */
const fractionAnswer = (value: Frac): string => `${value.n}/${value.d}`;

/** "2/5" or "3" as a fraction. */
function parseFrac(token: string): Frac {
  const match = /^(-?\d+)(?:\/(\d+))?$/.exec(token);
  if (!match) throw new Error(`"${token}" is not a fraction`);
  return frac(BigInt(match[1]), BigInt(match[2] ?? "1"));
}

/** "2.5" or "3" as an exact fraction. */
function parseDecimalFrac(token: string): Frac {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(token);
  if (!match) throw new Error(`"${token}" is not a decimal`);
  const digits = match[2] ?? "";
  return frac(BigInt(match[1] + digits), 10n ** BigInt(digits.length));
}

/** A non-negative value rounded half up to `places` decimal places, as typed. */
function roundHalfUpText(value: Frac, places: number): string {
  if (value.n < 0n) throw new Error(`no agreed half-up rounding for ${value.n}/${value.d}`);
  const scale = 10n ** BigInt(places);
  const units = (2n * value.n * scale + value.d) / (2n * value.d);
  const whole = (units / scale).toString();
  return places === 0 ? whole : `${whole}.${(units % scale).toString().padStart(places, "0")}`;
}

function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  let result = 1n;
  for (let i = 1; i <= k; i += 1) result = (result * BigInt(n - k + i)) / BigInt(i);
  return result;
}

function popcount(mask: number): number {
  let count = 0;
  for (let m = mask; m > 0; m &= m - 1) count += 1;
  return count;
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]];
  return items.flatMap((item, i) =>
    permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]),
  );
}

/* -------------------------------------------------------------------------
 * Reading the question as shown.
 * ---------------------------------------------------------------------- */

/** What a candidate sees: one line per paragraph or list item, the figure and the options. */
interface Shown {
  lines: string[];
  figure: SigFigure | undefined;
  options: string[] | undefined;
}

function shown(item: SigItem): Shown {
  return {
    lines: item.body
      .flatMap((block) => (typeof block === "string" ? [block] : block.list))
      .map((line) => line.replace(/\{\{|\}\}/g, "")),
    figure: item.figure,
    options: item.options,
  };
}

/** Records a phrasing or question kind, so the test can insist every one is reached. */
type Note = (variant: string) => void;

function read(family: string, line: string | undefined, pattern: RegExp): RegExpExecArray {
  const match = line === undefined ? null : pattern.exec(line);
  if (!match) throw new Error(`${family}: no known template matches the line "${line}"`);
  return match;
}

function lineCount(family: string, view: Shown, count: number): string[] {
  if (view.lines.length !== count) {
    throw new Error(`${family}: expected ${count} lines of question, found ${view.lines.length}`);
  }
  return view.lines;
}

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

/** "seven", "Two" or "12" as a number. */
function wordNumber(word: string): number {
  if (/^\d+$/.test(word)) return Number(word);
  const value = NUMBER_WORDS.indexOf(word.toLowerCase());
  if (value < 0) throw new Error(`"${word}" is not a number`);
  return value;
}

/** "twice", "three times", "two and a half times" or "1.5 times" as an exact factor. */
function multipleOf(text: string): Frac {
  if (text === "twice") return frac(2);
  const match = /^(.+) times$/.exec(text);
  if (!match) throw new Error(`"${text}" is not a multiple`);
  const half = /^(\w+) and a half$/.exec(match[1]);
  if (half) return fAdd(frac(wordNumber(half[1])), frac(1, 2));
  if (/^\d+\.\d+$/.test(match[1])) return parseDecimalFrac(match[1]);
  return frac(wordNumber(match[1]));
}

const FRACTION = String.raw`(\d+(?:/\d+)?)`;

/* -------------------------------------------------------------------------
 * The derivations, one per family. Each returns the answer as typed.
 * ---------------------------------------------------------------------- */

/** 1. Legs: try every number of cows and beetles that the head count allows. */
function deriveLegs(view: Shown, note: Note): string {
  const [first, second] = lineCount("legs", view, 2);
  const m = read(
    "legs",
    first,
    /^A barn is home to spiders, beetles, cows and chickens, and nothing else; a spider has (\w+) legs and a beetle (\w+)\. Between them they have (\d+) heads and (\d+) legs\. There are (twice|\w+ times) as many chickens as cows, and (\d+) more spiders? than beetles\.$/,
  );
  const spiderLegs = wordNumber(m[1]);
  const beetleLegs = wordNumber(m[2]);
  const heads = Number(m[3]);
  const legs = Number(m[4]);
  const multiple = multipleOf(m[5]);
  if (multiple.d !== 1n) throw new Error(`legs: "${m[5]}" is not a whole multiple`);
  const ratio = Number(multiple.n);
  const more = Number(m[6]);
  const asked = read(
    "legs",
    second,
    /^How many (spiders|beetles|cows|chickens) are in the barn\?$/,
  )[1];
  note(`chickens ${ratio} times cows`);
  note(`asks for ${asked}`);
  const herds: Record<string, number>[] = [];
  for (let cows = 0; cows <= heads; cows += 1) {
    for (let beetles = 0; beetles <= heads; beetles += 1) {
      const herd = { spiders: beetles + more, beetles, cows, chickens: ratio * cows };
      if (herd.spiders + herd.beetles + herd.cows + herd.chickens !== heads) continue;
      const legCount =
        spiderLegs * herd.spiders + beetleLegs * herd.beetles + 4 * herd.cows + 2 * herd.chickens;
      if (legCount === legs) herds.push(herd);
    }
  }
  if (herds.length !== 1) throw new Error(`legs: ${herds.length} herds fit the counts, not one`);
  return String(herds[0][asked]);
}

const SEATINGS_OF_SIX = permutations([0, 1, 2, 3, 4, 5]);

/**
 * 2. Seating: try all 720 seatings (seat index to person) under both readings
 * of "left" (the next seat one way round, or the other); each must leave
 * exactly one person, the same one, on the asked person's left.
 */
function deriveSeating(view: Shown, note: Note): string {
  const lines = view.lines;
  read(
    "seating",
    lines[0],
    /^Six friends are seating themselves around a round table for dinner, but some of them refuse to sit together\.$/,
  );
  const names = view.options ?? [];
  if (names.length !== 6 || new Set(names).size !== 6) {
    throw new Error(`seating: the options are not six different names: ${names.join(", ")}`);
  }
  const person = (name: string): number => {
    const at = names.indexOf(name);
    if (at < 0) throw new Error(`seating: ${name} is not among the options`);
    return at;
  };
  const apart: [number, number][] = [];
  for (const line of lines.slice(1, -1)) {
    const m = read("seating", line, /^(\w+) won't sit next to (\w+(?: or \w+)*)\.$/);
    const others = m[2].split(" or ");
    note(others.length === 1 ? "avoids one person" : "avoids two people");
    for (const other of others) apart.push([person(m[1]), person(other)]);
  }
  if (apart.length === 0) throw new Error("seating: no clues");
  const ask = read(
    "seating",
    lines[lines.length - 1],
    /^If (\w+) is sitting directly to the left of (\w+), who is sitting directly to the left of (\w+)\?$/,
  );
  const [given, of, asked] = [person(ask[1]), person(ask[2]), person(ask[3])];
  const answers = [1, 5].map((step) => {
    const found = new Set<string>();
    for (const order of SEATINGS_OF_SIX) {
      const seat: number[] = [];
      order.forEach((who, at) => {
        seat[who] = at;
      });
      const nextTo = (a: number, b: number) => [1, 5].includes((seat[a] - seat[b] + 6) % 6);
      if (apart.some(([a, b]) => nextTo(a, b))) continue;
      const leftOf = (who: number) => order[(seat[who] + step) % 6];
      if (leftOf(of) !== given) continue;
      found.add(names[leftOf(asked)]);
    }
    return [...found];
  });
  for (const found of answers) {
    if (found.length !== 1) {
      throw new Error(
        `seating: ${found.length} people can sit there (${found.join(", ")}), not one`,
      );
    }
  }
  if (answers[0][0] !== answers[1][0]) {
    throw new Error("seating: the two readings of left disagree");
  }
  return answers[0][0];
}

interface AgeBand {
  label: string;
  lo: number;
  hi: number;
}

interface SurveyTable {
  categories: string[];
  bands: AgeBand[];
  counts: number[][];
}

/** Reads the survey table, working each smudged entry out from a total and checking every total. */
function readSurveyTable(figure: SigFigure | undefined): SurveyTable {
  if (!figure || figure.kind !== "table") throw new Error("survey: no table");
  const table: SigTableFigure = figure;
  const columns = table.columns;
  if (columns[columns.length - 1] !== "Total") throw new Error("survey: no total column");
  const bands = columns.slice(0, -1).map((label) => {
    const m = read("survey", label, /^(\d+)-(\d+)$/);
    return { label, lo: Number(m[1]), hi: Number(m[2]) };
  });
  const totalRow = table.rows[table.rows.length - 1];
  if (totalRow.label !== "Total") throw new Error("survey: no total row");
  const body = table.rows.slice(0, -1);
  const width = bands.length;
  const known = (value: number | null | undefined, where: string): number => {
    if (typeof value !== "number") throw new Error(`survey: the ${where} is not given`);
    return value;
  };
  const rowTotals = body.map((row) => known(row.cells[width], `${row.label} total`));
  const colTotals = bands.map((band, c) => known(totalRow.cells[c], `${band.label} total`));
  const grand = known(totalRow.cells[width], "grand total");
  const cells = body.map((row) => row.cells.slice(0, width));
  const blanks: [number, number][] = [];
  cells.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value == null) blanks.push([r, c]);
    }),
  );
  if (blanks.length !== 2) throw new Error(`survey: ${blanks.length} smudged entries, not two`);
  const counts = cells.map((row) => row.map((value) => value ?? 0));
  for (const [r, c] of blanks) {
    const inRow = blanks.filter(([rr]) => rr === r).length;
    const inColumn = blanks.filter(([, cc]) => cc === c).length;
    if (inRow === 1) counts[r][c] = rowTotals[r] - counts[r].reduce((a, b) => a + b, 0);
    else if (inColumn === 1) {
      counts[r][c] = colTotals[c] - counts.reduce((a, row) => a + row[c], 0);
    } else throw new Error("survey: a smudged entry cannot be recovered from one total");
    if (counts[r][c] < 0) throw new Error("survey: a smudged entry comes out negative");
  }
  counts.forEach((row, r) => {
    if (row.reduce((a, b) => a + b, 0) !== rowTotals[r]) {
      throw new Error("survey: a row total is off");
    }
  });
  bands.forEach((_, c) => {
    if (counts.reduce((a, row) => a + row[c], 0) !== colTotals[c]) {
      throw new Error("survey: a column total is off");
    }
  });
  if (rowTotals.reduce((a, b) => a + b, 0) !== grand) {
    throw new Error("survey: the grand total is off");
  }
  return { categories: body.map((row) => row.label), bands, counts };
}

/** The age bands an age phrase covers; a band only partly inside is an ambiguity, so it throws. */
function surveyBands(phrase: string, bands: AgeBand[], note: Note): Set<string> {
  const under = /^under (\d+)$/.exec(phrase);
  const older = /^(\d+) or older$/.exec(phrase);
  const between = /^between (\d+) and (\d+)$/.exec(phrase);
  let range: [number, number];
  if (under) range = [0, Number(under[1]) - 1];
  else if (older) range = [Number(older[1]), Infinity];
  else if (between) range = [Number(between[1]), Number(between[2])];
  else throw new Error(`survey: no reading for the ages "${phrase}"`);
  note(`ages ${phrase}`);
  const covered = new Set<string>();
  for (const band of bands) {
    if (band.lo >= range[0] && band.hi <= range[1]) covered.add(band.label);
    else if (band.hi >= range[0] && band.lo <= range[1]) {
      throw new Error(`survey: the band ${band.label} is only partly "${phrase}"`);
    }
  }
  if (covered.size === 0) throw new Error(`survey: no band is "${phrase}"`);
  return covered;
}

/** The answer rows an activity phrase picks out: "walks", "does not take the bus", "likes tea best". */
function surveyCategories(phrase: string, categories: string[], note: Note): Set<string> {
  const negated = /^does not (.+)$/.exec(phrase);
  if (negated) {
    note("a negated answer");
    const base = surveyCategories(negated[1], categories, () => {});
    return new Set(categories.filter((label) => !base.has(label)));
  }
  // Third person to the base form: "takes the bus" to "take the bus".
  const plain = phrase.replace(/^(\w+?)s\b/, "$1");
  const travel: Record<string, string> = {
    walk: "Walk",
    cycle: "Cycle",
    "take the bus": "Bus",
    drive: "Drive",
  };
  let picked: string[] | null = null;
  if (Object.hasOwn(travel, plain)) picked = [travel[plain]];
  const drink = /^like (.+) best$/.exec(plain);
  if (drink && drink[1] === "another drink") {
    note("another drink");
    picked = ["Other"];
  } else if (drink && drink[1] === "one of the three named drinks") {
    note("one of the three named drinks");
    picked = categories.filter((label) => label !== "Other");
    if (picked.length !== 3) throw new Error("survey: the table does not name three drinks");
  } else if (drink) {
    picked = categories.filter((label) => label.toLowerCase() === drink[1]);
  }
  if (!picked || picked.length === 0 || picked.some((label) => !categories.includes(label))) {
    throw new Error(`survey: no reading for the answer "${phrase}"`);
  }
  return new Set(picked);
}

/** 3. Survey: recover the smudged entries, then count the people who fit each condition. */
function deriveSurvey(view: Shown, note: Note): string {
  const [first, second] = lineCount("survey", view, 2);
  const intro = read(
    "survey",
    first,
    /^(\d{1,3}(?:,\d{3})*) people were asked (how they usually get to work|which hot drink they like best)\. The table shows their answers by age, but two entries have been smudged\.$/,
  );
  note(intro[2]);
  const table = readSurveyTable(view.figure);
  const people = table.counts.flat().reduce((a, b) => a + b, 0);
  if (people !== Number(intro[1].replace(/,/g, ""))) {
    throw new Error("survey: the table does not add up to the total");
  }
  const AGES = String.raw`(under \d+|\d+ or older|between \d+ and \d+)`;
  const exclude = new RegExp(
    String.raw`^You meet a respondent who is ${AGES} and (.+)\. What is the probability that they (.+)\?$`,
  ).exec(second);
  const either = new RegExp(
    String.raw`^You meet a respondent who either (.+) or (.+)\. What is the probability that they are ${AGES}\?$`,
  ).exec(second);
  let given: (row: string, band: string) => boolean;
  let wanted: (row: string, band: string) => boolean;
  if (exclude) {
    note("age and answer given, answer asked");
    const ages = surveyBands(exclude[1], table.bands, note);
    const rows = surveyCategories(exclude[2], table.categories, note);
    const target = surveyCategories(exclude[3], table.categories, note);
    given = (row, band) => ages.has(band) && rows.has(row);
    wanted = (row) => target.has(row);
  } else if (either) {
    note("two answers given, age asked");
    const rows = new Set([
      ...surveyCategories(either[1], table.categories, note),
      ...surveyCategories(either[2], table.categories, note),
    ]);
    const ages = surveyBands(either[3], table.bands, note);
    given = (row) => rows.has(row);
    wanted = (_, band) => ages.has(band);
  } else {
    throw new Error(`survey: no known template matches the line "${second}"`);
  }
  let fit = 0;
  let both = 0;
  table.categories.forEach((row, r) =>
    table.bands.forEach((band, c) => {
      if (!given(row, band.label)) return;
      fit += table.counts[r][c];
      if (wanted(row, band.label)) both += table.counts[r][c];
    }),
  );
  return fractionAnswer(frac(both, fit));
}

/**
 * 4. Mobile: work down from the top, where the whole mobile weighs the total
 * and each bar passes half of what it carries below its shapes to each side.
 * Every bottom column must then weigh what reaches it, one equation each.
 * The asked weight is forced when adding "this weight" as an extra row does
 * not raise the rank; a particular solution gives its value.
 */
function deriveMobile(view: Shown): string {
  const [first, second] = lineCount("mobile", view, 2);
  const total = Number(
    read(
      "mobile",
      first,
      /^The mobile below hangs perfectly balanced\. Every bar hangs from its midpoint, the bars and strings weigh nothing, and shapes of the same kind weigh the same\. The whole mobile weighs (\d+) grams\.$/,
    )[1],
  );
  const name = read("mobile", second, /^How many grams does one (\w+ (\w+)) weigh\?$/);
  if (!view.figure || view.figure.kind !== "mobile") throw new Error("mobile: no mobile figure");
  const root = view.figure.root;
  const kinds: string[] = [];
  const collect = (node: SigMobileNode) => {
    for (const shape of node.shapes) if (!kinds.includes(shape)) kinds.push(shape);
    if (node.bar) node.bar.forEach(collect);
  };
  collect(root);
  // The outline named in the question, drawn in the colour the name gives.
  const askedKey = name[2];
  if (MOBILE_SHAPES.find((shape) => shape.key === askedKey)?.name !== name[1]) {
    throw new Error(`mobile: no shape is drawn as a ${name[1]}`);
  }
  const asked = kinds.indexOf(askedKey);
  if (asked < 0) throw new Error(`mobile: no ${name[1]} hangs on the mobile`);
  const width = kinds.length;
  const own = (node: SigMobileNode): Frac[] =>
    kinds.map((kind) => frac(node.shapes.filter((shape) => shape === kind).length));
  // Equations as [coefficients..., constant]: coefficients . w = constant.
  const equations: Frac[][] = [];
  const descend = (node: SigMobileNode, load: Frac[], constant: Frac) => {
    const mine = own(node);
    if (!node.bar) {
      equations.push([...mine.map((value, k) => fSub(value, load[k])), constant]);
      return;
    }
    const half = (value: Frac) => fDiv(value, frac(2));
    const rest = load.map((value, k) => half(fSub(value, mine[k])));
    for (const side of node.bar) descend(side, rest, half(constant));
  };
  descend(
    root,
    kinds.map(() => ZERO),
    frac(total),
  );
  const rank = (rows: Frac[][]): number => {
    const m = rows.map((row) => [...row]);
    let found = 0;
    for (let col = 0; col < (m[0]?.length ?? 0) && found < m.length; col += 1) {
      const pivot = m.findIndex((row, i) => i >= found && row[col].n !== 0n);
      if (pivot < 0) continue;
      [m[found], m[pivot]] = [m[pivot], m[found]];
      for (let i = found + 1; i < m.length; i += 1) {
        const factor = fDiv(m[i][col], m[found][col]);
        m[i] = m[i].map((value, k) => fSub(value, fMul(factor, m[found][k])));
      }
      found += 1;
    }
    return found;
  };
  const coefficients = equations.map((row) => row.slice(0, width));
  const unit = kinds.map((_, k) => (k === asked ? ONE : ZERO));
  if (rank(equations) !== rank(coefficients)) throw new Error("mobile: the picture cannot balance");
  if (rank([...coefficients, unit]) !== rank(coefficients)) {
    throw new Error(`mobile: the picture and total do not fix the ${name[1]}`);
  }
  // A particular solution: eliminate to reduced form, free weights at zero.
  const m = equations.map((row) => [...row]);
  const pivots: number[] = [];
  for (let col = 0, r = 0; col < width && r < m.length; col += 1) {
    const pivot = m.findIndex((row, i) => i >= r && row[col].n !== 0n);
    if (pivot < 0) continue;
    [m[r], m[pivot]] = [m[pivot], m[r]];
    const lead = m[r][col];
    m[r] = m[r].map((value) => fDiv(value, lead));
    for (let i = 0; i < m.length; i += 1) {
      if (i === r || m[i][col].n === 0n) continue;
      const factor = m[i][col];
      m[i] = m[i].map((value, k) => fSub(value, fMul(factor, m[r][k])));
    }
    pivots.push(col);
    r += 1;
  }
  const weights = kinds.map(() => ZERO);
  pivots.forEach((col, r) => {
    weights[col] = m[r][width];
  });
  // That solution must balance every bar and weigh the total, read straight off the picture.
  const weigh = (node: SigMobileNode): Frac =>
    fAdd(
      fSum(node.shapes.map((shape) => weights[kinds.indexOf(shape)])),
      node.bar ? fAdd(weigh(node.bar[0]), weigh(node.bar[1])) : ZERO,
    );
  const balanced = (node: SigMobileNode): boolean =>
    !node.bar ||
    (fEq(weigh(node.bar[0]), weigh(node.bar[1])) && balanced(node.bar[0]) && balanced(node.bar[1]));
  if (!balanced(root) || !fEq(weigh(root), frac(total))) {
    throw new Error("mobile: solving went wrong");
  }
  const answer = weights[asked];
  if (answer.d !== 1n || answer.n <= 0n) {
    throw new Error(`mobile: the ${name[1]} comes out at ${answer.n}/${answer.d} grams`);
  }
  return answer.n.toString();
}

/** 5. Factories: Bayes over every ordered sequence of colours with the stated mix. */
function deriveFactories(view: Shown, note: Note): string {
  const [first, second, third] = lineCount("factories", view, 3);
  const m = read(
    "factories",
    first,
    /^A warehouse buys all its widgets from three factories: A makes (\d+)% of them, B makes (\d+)% and C makes (\d+)%\. A widget from A is red with probability (\d+)%, from B (\d+)% and from C (\d+)%; every widget that is not red is black\.$/,
  );
  const shares = [1, 2, 3].map((i) => frac(Number(m[i]), 100));
  const reds = [4, 5, 6].map((i) => frac(Number(m[i]), 100));
  if (!fEq(fSum(shares), ONE)) throw new Error("factories: the shares do not add to 100%");
  const draw = read(
    "factories",
    second,
    /^A crate arrives, packed entirely at one factory, each factory as likely as its share of output\. You take (\w+) widgets from it at random, and the crate is big enough that each draw is independent\. (\w+) (?:is|are) red and (\w+) (?:is|are) black\.$/,
  );
  const taken = wordNumber(draw[1]);
  const red = wordNumber(draw[2]);
  if (red + wordNumber(draw[3]) !== taken) throw new Error("factories: the colours do not add up");
  note(`${taken} drawn`);
  const asked = "ABC".indexOf(
    read(
      "factories",
      third,
      /^What is the probability that the crate came from factory ([ABC])\?$/,
    )[1],
  );
  const joint = shares.map((share, f) => {
    let likelihood = ZERO;
    for (let mask = 0; mask < 1 << taken; mask += 1) {
      if (popcount(mask) !== red) continue;
      let chance = ONE;
      for (let i = 0; i < taken; i += 1) {
        chance = fMul(chance, mask & (1 << i) ? reds[f] : fSub(ONE, reds[f]));
      }
      likelihood = fAdd(likelihood, chance);
    }
    return fMul(share, likelihood);
  });
  return fractionAnswer(fDiv(joint[asked], fSum(joint)));
}

/** 6. Dice: add up the payout of every equally likely roll, then round to the cent. */
function deriveDice(view: Shown, note: Note): string {
  const [rule, question] = lineCount("dice", view, 2);
  read("dice", question, /^What is your expected payoff\?$/);
  const triple =
    /^Roll three fair six-sided dice\. If all three show the same number, you win \$(\d+)\. If exactly two match, you win that matching number in dollars\. If all three are different, you pay the lowest number showing, in dollars\.$/.exec(
      rule,
    );
  const four =
    /^Roll four fair six-sided dice\. You are paid, in dollars, the largest number that shows on at least two of the dice\. If all four dice show different numbers, you pay \$(\d+) instead\.$/.exec(
      rule,
    );
  const middle =
    /^Roll three fair six-sided dice\. If all three are different, you are paid the middle number in dollars\. If exactly two match, you pay the matching number in dollars\. If all three match, you win \$(\d+)\.$/.exec(
      rule,
    );
  let dice: number;
  let pay: (faces: number[]) => number;
  if (triple) {
    note("three dice, a triple wins a prize");
    dice = 3;
    pay = ([a, b, c]) => {
      if (a === b && b === c) return Number(triple[1]);
      if (a === b || a === c) return a;
      if (b === c) return b;
      return -Math.min(a, b, c);
    };
  } else if (four) {
    note("four dice");
    dice = 4;
    pay = (faces) => {
      const repeated = faces.filter((face) => faces.indexOf(face) !== faces.lastIndexOf(face));
      return repeated.length === 0 ? -Number(four[1]) : Math.max(...repeated);
    };
  } else if (middle) {
    note("three dice, all different pays the middle");
    dice = 3;
    pay = (faces) => {
      const [low, mid, high] = [...faces].sort((x, y) => x - y);
      if (low === high) return Number(middle[1]);
      if (low === mid) return -low;
      if (mid === high) return -high;
      return mid;
    };
  } else {
    throw new Error(`dice: no known template matches the line "${rule}"`);
  }
  let total = 0;
  const rolls = 6 ** dice;
  for (let code = 0; code < rolls; code += 1) {
    const faces = Array.from({ length: dice }, (_, i) => (Math.floor(code / 6 ** i) % 6) + 1);
    total += pay(faces);
  }
  return roundHalfUpText(frac(total, rolls), 2);
}

/** 7. Bakery: follow the queue one customer at a time, tracking what is left on the counter. */
function deriveBakery(view: Shown, note: Note): string {
  const [first, second] = lineCount("bakery", view, 2);
  const m = read(
    "bakery",
    first,
    /^A café has (\w+) (muffins?) and (\w+) (croissants?) left, and (\w+) customers are queueing\. Each customer, independently, wants a muffin with probability (\d+)%, a croissant with probability (\d+)%, and otherwise only a coffee, which never runs out\.$/,
  );
  read(
    "bakery",
    second,
    /^What is the probability that every customer in the queue gets what they want\?$/,
  );
  const muffins = wordNumber(m[1]);
  const croissants = wordNumber(m[3]);
  const customers = wordNumber(m[5]);
  if ((muffins === 1) !== (m[2] === "muffin") || (croissants === 1) !== (m[4] === "croissant")) {
    throw new Error("bakery: a count and its noun disagree");
  }
  note(muffins === 1 ? "one muffin" : "several muffins");
  const muffin = frac(Number(m[6]), 100);
  const croissant = frac(Number(m[7]), 100);
  const coffee = fSub(ONE, fAdd(muffin, croissant));
  // Chance that everyone so far was served, by what is left: key "muffins,croissants".
  let states = new Map<string, Frac>([[`${muffins},${croissants}`, ONE]]);
  for (let i = 0; i < customers; i += 1) {
    const next = new Map<string, Frac>();
    const bump = (key: string, chance: Frac) => next.set(key, fAdd(next.get(key) ?? ZERO, chance));
    for (const [key, chance] of states) {
      const [mLeft, cLeft] = key.split(",").map(Number);
      bump(key, fMul(chance, coffee));
      if (mLeft > 0) bump(`${mLeft - 1},${cLeft}`, fMul(chance, muffin));
      if (cLeft > 0) bump(`${mLeft},${cLeft - 1}`, fMul(chance, croissant));
    }
    states = next;
  }
  const served = fSum([...states.values()]);
  return roundHalfUpText(fMul(served, frac(100)), 0);
}

interface CatClaim {
  speaker: number;
  listener: number;
  /** Everyone whose count the claim reads. */
  involves: number[];
  holds: (cats: readonly number[]) => boolean;
}

/** A small factor as two plain numbers, so the brute force below stays in fast arithmetic. */
function smallRatio(factor: Frac): [number, number] {
  if (factor.n > 1000n || factor.d > 1000n) throw new Error("cats: an unexpectedly large factor");
  return [Number(factor.n), Number(factor.d)];
}

/** One statement as a claim about the four counts. */
function readCatClaim(line: string, person: (name: string) => number): CatClaim {
  const m = read("cats", line, /^(\w+) tells (\w+): “(.+)”$/);
  const x = person(m[1]);
  const y = person(m[2]);
  if (x === y) throw new Error("cats: someone speaks to themselves");
  const everyone = [0, 1, 2, 3];
  type Reading = [number[], CatClaim["holds"]];
  const templates: [RegExp, (k: RegExpExecArray) => Reading][] = [
    [
      /^You keep more cats than anyone else here\.$/,
      () => [everyone, (c) => everyone.every((i) => i === y || c[i] < c[y])],
    ],
    [
      /^You keep fewer cats than anyone else here\.$/,
      () => [everyone, (c) => everyone.every((i) => i === y || c[i] > c[y])],
    ],
    [
      /^I keep (twice|.+ times) as many cats as you\.$/,
      (k) => {
        const [top, bottom] = smallRatio(multipleOf(k[1]));
        return [[], (c) => c[x] * bottom === top * c[y]];
      },
    ],
    [
      /^Your number of cats is exactly halfway between mine and (\w+)'s\.$/,
      (k) => {
        const z = person(k[1]);
        return [[z], (c) => 2 * c[y] === c[x] + c[z]];
      },
    ],
    [/^You keep more cats than I do\.$/, () => [[], (c) => c[y] > c[x]]],
    [
      /^You keep at least (\d+) more cats than I do\.$/,
      (k) => [[], (c) => c[y] - c[x] >= Number(k[1])],
    ],
    [
      /^The four of us keep (\d+) cats between us\.$/,
      (k) => [everyone, (c) => c[0] + c[1] + c[2] + c[3] === Number(k[1])],
    ],
    [
      /^(\w+) keeps (twice|.+ times) as many cats as you\.$/,
      (k) => {
        const z = person(k[1]);
        const [top, bottom] = smallRatio(multipleOf(k[2]));
        return [[z], (c) => c[z] * bottom === top * c[y]];
      },
    ],
    [
      /^(\w+) keeps exactly (one more cat|\d+ more cats) than you\.$/,
      (k) => {
        const z = person(k[1]);
        const gap = k[2] === "one more cat" ? 1 : Number(k[2].split(" ")[0]);
        return [[z], (c) => c[z] - c[y] === gap];
      },
    ],
    [
      /^I keep more cats than (\w+)\.$/,
      (k) => {
        const z = person(k[1]);
        return [[z], (c) => c[x] > c[z]];
      },
    ],
  ];
  for (const [pattern, reading] of templates) {
    const k = pattern.exec(m[3]);
    if (!k) continue;
    const [involves, holds] = reading(k);
    return { speaker: x, listener: y, involves: [x, y, ...involves], holds };
  }
  throw new Error(`cats: no known template matches the statement "${m[3]}"`);
}

/**
 * 8. Cats: try every four different counts in the stated range, keeping those
 * where each statement is true exactly when its speaker keeps more cats than
 * its listener. Exactly one set of counts may fit.
 */
function deriveCats(view: Shown, note: Note): string {
  const lines = view.lines;
  const intro = read(
    "cats",
    lines[0],
    /^(\w+), (\w+), (\w+) and (\w+) each keep a different number of cats, between (\d+) and (\d+)\. When one of them speaks to another, they tell the truth if they keep more cats than the person they are speaking to, and lie if they keep fewer\. Here is what they say\.$/,
  );
  const names = [intro[1], intro[2], intro[3], intro[4]];
  if (new Set(names).size !== 4) throw new Error("cats: the four names are not different");
  const [lo, hi] = [Number(intro[5]), Number(intro[6])];
  const person = (name: string): number => {
    const at = names.indexOf(name);
    if (at < 0) throw new Error(`cats: ${name} is not one of the four`);
    return at;
  };
  const claims = lines.slice(1, -1).map((line) => readCatClaim(line, person));
  const asked = person(
    read("cats", lines[lines.length - 1], /^How many cats does (\w+) keep\?$/)[1],
  );
  // Check each claim as soon as everyone it reads has a count.
  const ready: CatClaim[][] = [[], [], [], []];
  for (const claim of claims) ready[Math.max(...claim.involves)].push(claim);
  const cats = [0, 0, 0, 0];
  const taken = new Set<number>();
  const solutions: number[][] = [];
  const assign = (i: number) => {
    if (i === 4) {
      solutions.push([...cats]);
      return;
    }
    for (let value = lo; value <= hi; value += 1) {
      if (taken.has(value)) continue;
      cats[i] = value;
      const consistent = ready[i].every(
        (claim) => claim.holds(cats) === cats[claim.speaker] > cats[claim.listener],
      );
      if (!consistent) continue;
      taken.add(value);
      assign(i + 1);
      taken.delete(value);
    }
  };
  assign(0);
  if (solutions.length !== 1) {
    throw new Error(
      `cats: ${solutions.length} sets of counts fit, not one: ${solutions
        .slice(0, 4)
        .map((s) => s.join("/"))
        .join(", ")}`,
    );
  }
  note(`solution ${[...solutions[0]].sort((a, b) => a - b).join(",")}`);
  return String(solutions[0][asked]);
}

/**
 * 9. River: the campsite's distance downstream is linear in the paddling
 * speed v, so two evaluations fix the line and the stated distance fixes v.
 * The return trip upstream at v minus the current then sets the departure.
 */
function deriveRiver(view: Shown, note: Note): string {
  const [first, second, third] = lineCount("river", view, 3);
  const m = read(
    "river",
    first,
    /^Two friends paddle a canoe upstream for ([\d.]+) (hours?)\. They stop for a (\d+)-minute lunch, and while they eat, the canoe drifts downstream with the current\. They then paddle downstream for ([\d.]+) (hours?) and reach their campsite, which is downstream of where they set out\.$/,
  );
  const up = parseDecimalFrac(m[1]);
  const lunch = frac(Number(m[3]), 60);
  const down = parseDecimalFrac(m[4]);
  for (const [value, unit] of [
    [up, m[2]],
    [down, m[5]],
  ] as const) {
    if (fEq(value, ONE) !== (unit === "hour")) {
      throw new Error("river: an hour count and its noun disagree");
    }
  }
  if (fEq(up, ONE) || fEq(down, ONE)) note("a single hour");
  const n = read(
    "river",
    second,
    /^The next day they paddle back upstream to where they set out, (\d+) miles away, and arrive at (\d{2}):(\d{2})\. The river flows at (\d+) miles per hour, and the friends always paddle at the same speed through the water\.$/,
  );
  read("river", third, /^At what time did they leave the campsite\?$/);
  const distance = frac(Number(n[1]));
  const arrival = Number(n[2]) * 60 + Number(n[3]);
  const current = frac(Number(n[4]));
  // Position downstream of the start after day one, for a paddling speed v.
  const campsite = (v: Frac) =>
    fAdd(fSub(fMul(lunch, current), fMul(up, fSub(v, current))), fMul(down, fAdd(v, current)));
  const atZero = campsite(ZERO);
  const slope = fSub(campsite(ONE), atZero);
  if (slope.n === 0n) throw new Error("river: the distance does not depend on the speed");
  const speed = fDiv(fSub(distance, atZero), slope);
  if (speed.n * current.d <= current.n * speed.d) {
    throw new Error("river: they cannot make headway upstream");
  }
  const minutes = fDiv(fMul(distance, frac(60)), fSub(speed, current));
  if (minutes.d !== 1n) throw new Error("river: the trip back is not a whole number of minutes");
  const departure = arrival - Number(minutes.n);
  if (departure < 0) throw new Error("river: they would have left the day before");
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(departure / 60))}:${pad(departure % 60)}`;
}

/** 10. Cookies: list every line of flavours, keeping those within the stock and the rule. */
function deriveCookies(view: Shown, note: Note): string {
  const [line] = lineCount("cookies", view, 1);
  const m = read(
    "cookies",
    line,
    /^You baked (\d+) (\w+), (\d+) (\w+) and (\d+) (\w+) cookies, and cookies of the same flavour look identical\. In how many ways can you lay (\d+) of them in a straight line so that (.+)\?$/,
  );
  const stock = [Number(m[1]), Number(m[3]), Number(m[5])];
  const flavours = [m[2], m[4], m[6]];
  const length = Number(m[7]);
  const rule = m[8];
  let fits: (line: number[]) => boolean;
  const apart = /^no two (\w+) cookies are next to each other$/.exec(rule);
  if (apart) {
    const flavour = flavours.indexOf(apart[1]);
    if (flavour < 0) throw new Error(`cookies: there are no ${apart[1]} cookies`);
    note(`no two ${apart[1]} together`);
    fits = (row) => row.every((f, i) => i === 0 || f !== flavour || row[i - 1] !== flavour);
  } else if (rule === "no two cookies next to each other are the same flavour") {
    note("no two alike together");
    fits = (row) => row.every((f, i) => i === 0 || f !== row[i - 1]);
  } else {
    throw new Error(`cookies: no reading for the rule "${rule}"`);
  }
  let count = 0;
  for (let code = 0; code < 3 ** length; code += 1) {
    const row = Array.from({ length }, (_, i) => Math.floor(code / 3 ** i) % 3);
    const used = [0, 1, 2].map((f) => row.filter((g) => g === f).length);
    if (used.every((u, f) => u <= stock[f]) && fits(row)) count += 1;
  }
  return String(count);
}

const GREYHOUND_RANKS = ["fastest", "second fastest", "third fastest", "slowest"];

/** 11. Greyhounds: weigh every pick and pair of winners, then condition on what happened. */
function deriveGreyhounds(view: Shown, note: Note): string {
  const [first, second, third] = lineCount("greyhounds", view, 3);
  const m = read(
    "greyhounds",
    first,
    new RegExp(
      String.raw`^Four greyhounds run two races\. In each race the fastest wins with probability ${FRACTION}, the second fastest with ${FRACTION}, the third fastest with ${FRACTION} and the slowest with ${FRACTION}, independently of the other race\.$`,
    ),
  );
  const wins = [1, 2, 3, 4].map((i) => parseFrac(m[i]));
  if (!fEq(fSum(wins), ONE)) throw new Error("greyhounds: the chances do not add to one");
  const outcome = read(
    "greyhounds",
    second,
    /^Before the races you picked one of the four uniformly at random to back, and it (lost both races|won exactly one of the two races)\.$/,
  )[1];
  note(outcome);
  const wonRaces = outcome === "lost both races" ? 0 : 1;
  const rank = read(
    "greyhounds",
    third,
    /^What is the probability that you picked the (fastest|second fastest|third fastest|slowest)\?$/,
  )[1];
  note(`asks for the ${rank}`);
  const asked = GREYHOUND_RANKS.indexOf(rank);
  let event = ZERO;
  let askedAndEvent = ZERO;
  for (let pick = 0; pick < 4; pick += 1) {
    for (let race1 = 0; race1 < 4; race1 += 1) {
      for (let race2 = 0; race2 < 4; race2 += 1) {
        const won = (race1 === pick ? 1 : 0) + (race2 === pick ? 1 : 0);
        if (won !== wonRaces) continue;
        const chance = fMul(frac(1, 4), fMul(wins[race1], wins[race2]));
        event = fAdd(event, chance);
        if (pick === asked) askedAndEvent = fAdd(askedAndEvent, chance);
      }
    }
  }
  return fractionAnswer(fDiv(askedAndEvent, event));
}

/**
 * 12. Spinner: E[T] is the sum over t of P(T > t), and T > t when the
 * regions seen so far form a set S smaller than the target. By inclusion and
 * exclusion P(seen set is S after t spins) sums (-1)^|S - A| P(A)^t over the
 * subsets A of S, and the sum over t of P(A)^t is 1 / (1 - P(A)).
 */
function deriveSpinner(view: Shown, note: Note): string {
  const [first, second] = lineCount("spinner", view, 2);
  const m = read(
    "spinner",
    first,
    new RegExp(
      String.raw`^A spinner has four regions\. Each spin lands in (\w+) with probability ${FRACTION}, (\w+) with probability ${FRACTION}, (\w+) with probability ${FRACTION} and (\w+) with probability ${FRACTION}\.$`,
    ),
  );
  const colours = [m[1], m[3], m[5], m[7]];
  if (new Set(colours).size !== 4) throw new Error("spinner: the four regions are not different");
  const p = [2, 4, 6, 8].map((i) => parseFrac(m[i]));
  if (!fEq(fSum(p), ONE)) throw new Error("spinner: the chances do not add to one");
  const target = wordNumber(
    read(
      "spinner",
      second,
      /^You spin it until it has landed in (\w+) different regions\. What is the expected number of spins\?$/,
    )[1],
  );
  note(`${target} regions`);
  let expected = ZERO;
  for (let seen = 0; seen < 1 << p.length; seen += 1) {
    if (popcount(seen) >= target) continue;
    for (let part = seen; ; part = (part - 1) & seen) {
      const inside = fSum(p.filter((_, i) => part & (1 << i)));
      const term = fDiv(ONE, fSub(ONE, inside));
      const even = (popcount(seen) - popcount(part)) % 2 === 0;
      expected = even ? fAdd(expected, term) : fSub(expected, term);
      if (part === 0) break;
    }
  }
  return fractionAnswer(expected);
}

type Point = [Frac, Frac];

/** The part of a convex polygon where a x + b y >= c (one clipping pass). */
function clipPolygon(polygon: Point[], a: Frac, b: Frac, c: Frac): Point[] {
  const level = ([x, y]: Point) => fSub(fAdd(fMul(a, x), fMul(b, y)), c);
  const out: Point[] = [];
  polygon.forEach((from, i) => {
    const to = polygon[(i + 1) % polygon.length];
    const [lf, lt] = [level(from), level(to)];
    const inFrom = lf.n >= 0n;
    const inTo = lt.n >= 0n;
    if (inFrom !== inTo) {
      const t = fDiv(lf, fSub(lf, lt));
      out.push([
        fAdd(from[0], fMul(t, fSub(to[0], from[0]))),
        fAdd(from[1], fMul(t, fSub(to[1], from[1]))),
      ]);
    }
    if (inTo) out.push(to);
  });
  return out;
}

/** Shoelace area of a simple polygon. */
function polygonArea(polygon: Point[]): Frac {
  let twice = ZERO;
  polygon.forEach(([x1, y1], i) => {
    const [x2, y2] = polygon[(i + 1) % polygon.length];
    twice = fAdd(twice, fSub(fMul(x1, y2), fMul(x2, y1)));
  });
  return fDiv(twice.n < 0n ? frac(-twice.n, twice.d) : twice, frac(2));
}

/**
 * 13. Bloom: the openings (x, y) are uniform on a t1 by t2 rectangle. The
 * flowers miss each other when the peony opens after the iris is over
 * (y >= x + a) or the iris opens after the peony is over (x >= y + b); clip
 * the rectangle to each of those regions and measure them by the shoelace.
 */
function deriveBloom(view: Shown): string {
  const [first, second] = lineCount("bloom", view, 2);
  const m = read(
    "bloom",
    first,
    /^A gardener is waiting for two plants to flower\. The iris will open at a moment chosen uniformly at random in the next (\d+) days and then stay in flower for exactly (\d+) days\. Independently, the peony will open at a uniformly random moment in the next (\d+) days and stay in flower for exactly (\d+) days\.$/,
  );
  read(
    "bloom",
    second,
    /^What is the probability that both are in flower at the same time at some point\?$/,
  );
  const [t1, a, t2, b] = [1, 2, 3, 4].map((i) => frac(Number(m[i])));
  const box: Point[] = [
    [ZERO, ZERO],
    [t1, ZERO],
    [t1, t2],
    [ZERO, t2],
  ];
  const peonyLater = polygonArea(clipPolygon(box, frac(-1), ONE, a));
  const irisLater = polygonArea(clipPolygon(box, ONE, frac(-1), b));
  const missed = fDiv(fAdd(peonyLater, irisLater), fMul(t1, t2));
  return fractionAnswer(fSub(ONE, missed));
}

interface SkyGrid {
  n: number;
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
  givens: number[];
  labels: string[];
}

/** Buildings seen looking along a line from its first entry. */
function seenFromStart(line: readonly number[]): number {
  let tallest = 0;
  let count = 0;
  for (const height of line) {
    if (height > tallest) {
      tallest = height;
      count += 1;
    }
  }
  return count;
}

/** The same grid turned about its main diagonal: columns become rows, clues move with them. */
function transposeGrid(grid: SkyGrid): SkyGrid {
  const n = grid.n;
  const turn = <T>(cells: T[]) => cells.map((_, i) => cells[(i % n) * n + Math.floor(i / n)]);
  return {
    n,
    top: grid.left,
    bottom: grid.right,
    left: grid.top,
    right: grid.bottom,
    givens: turn(grid.givens),
    labels: turn(grid.labels),
  };
}

/**
 * Every grid that fits, built row by row from the orderings each row's own
 * clues and givens allow, the columns checked when the grid is full. Returns
 * how many grids fit and the floors at A then B in each.
 */
function solveSkyscraper(grid: SkyGrid): { grids: number; answers: Set<string> } {
  const n = grid.n;
  const a = grid.labels.indexOf("A");
  const b = grid.labels.indexOf("B");
  const orderings = permutations(Array.from({ length: n }, (_, i) => i + 1));
  const candidates = Array.from({ length: n }, (_, r) =>
    orderings
      .filter(
        (row) =>
          (grid.left[r] === 0 || seenFromStart(row) === grid.left[r]) &&
          (grid.right[r] === 0 || seenFromStart([...row].reverse()) === grid.right[r]) &&
          row.every((value, c) => grid.givens[r * n + c] === 0 || grid.givens[r * n + c] === value),
      )
      .map((row) => ({
        row,
        mask: row.reduce((m, value, c) => m | (1 << (c * n + value - 1)), 0),
      })),
  );
  const rows: number[][] = [];
  let grids = 0;
  const answers = new Set<string>();
  const columnsFit = () => {
    for (let c = 0; c < n; c += 1) {
      const column = rows.map((row) => row[c]);
      if (grid.top[c] && seenFromStart(column) !== grid.top[c]) return false;
      if (grid.bottom[c] && seenFromStart([...column].reverse()) !== grid.bottom[c]) return false;
    }
    return true;
  };
  const place = (r: number, used: number) => {
    if (r === n) {
      if (!columnsFit()) return;
      grids += 1;
      const flat = rows.flat();
      answers.add(`${flat[a]}${flat[b]}`);
      return;
    }
    for (const { row, mask } of candidates[r]) {
      if (used & mask) continue;
      rows[r] = row;
      place(r + 1, used | mask);
    }
  };
  place(0, 0);
  return { grids, answers };
}

/** 14. Skyscraper: list every Latin square that fits the clues; A and B must be forced. */
function deriveSkyscraper(view: Shown, note: Note): string {
  const [first, second] = lineCount("skyscraper", view, 2);
  const m = read(
    "skyscraper",
    first,
    /^Each row and each column of the grid holds (\w+) buildings of different heights, from 1 to (\d+) floors\. A number outside the grid says how many buildings can be seen looking along that row or column from that side: a taller building hides every shorter one behind it\.( One building's floors are already filled in\.)?$/,
  );
  read(
    "skyscraper",
    second,
    /^How many floors do the buildings at A and B have\? Answer as a two-digit number: the floors at A, then the floors at B\.$/,
  );
  if (!view.figure || view.figure.kind !== "skyscraper") throw new Error("skyscraper: no grid");
  const figure: SigSkyscraperFigure = view.figure;
  const n = figure.size;
  if (wordNumber(m[1]) !== n || Number(m[2]) !== n) throw new Error("skyscraper: the size is off");
  const givenCount = figure.givens.filter((value) => value > 0).length;
  if (givenCount !== (m[3] ? 1 : 0)) {
    throw new Error(`skyscraper: the text and the grid disagree on given floors (${givenCount})`);
  }
  note(m[3] ? "one floor given" : "no floor given");
  if (figure.labels.filter((label) => label === "A").length !== 1) {
    throw new Error("skyscraper: no single A");
  }
  if (figure.labels.filter((label) => label === "B").length !== 1) {
    throw new Error("skyscraper: no single B");
  }
  let grid: SkyGrid = {
    n,
    top: figure.top,
    bottom: figure.bottom,
    left: figure.left,
    right: figure.right,
    givens: figure.givens,
    labels: figure.labels,
  };
  const onRows = [...grid.left, ...grid.right].filter(Boolean).length;
  const onColumns = [...grid.top, ...grid.bottom].filter(Boolean).length;
  // Rows are filtered by their own clues, so put the side with more clues on the rows.
  if (onColumns > onRows) grid = transposeGrid(grid);
  const { grids, answers } = solveSkyscraper(grid);
  if (answers.size !== 1) {
    throw new Error(
      `skyscraper: ${grids} grids fit with ${answers.size} different A and B (${[...answers].join(", ")})`,
    );
  }
  return [...answers][0];
}

/**
 * 15. Ranks: walk over how many cards of each rank the hand holds; each such
 * spread is dealt in the product of C(copies, k) ways, and the expectation is
 * the weighted count of ranks held exactly as asked.
 */
function deriveRanks(view: Shown, note: Note): string {
  const [first, second] = lineCount("ranks", view, 2);
  const m = read(
    "ranks",
    first,
    /^A deck has (\d+) cards of each of (\d+) ranks, (\d+) cards in all\. You are dealt (\d+) cards from it without replacement\.$/,
  );
  const [copies, ranks, deck, hand] = [1, 2, 3, 4].map((i) => Number(m[i]));
  if (copies * ranks !== deck) throw new Error("ranks: the deck size is off");
  const exactly = wordNumber(
    read(
      "ranks",
      second,
      /^What is the expected number of ranks of which you hold exactly (\w+) cards\?$/,
    )[1],
  );
  note(`${copies} copies, exactly ${exactly}`);
  let hands = 0n;
  let weighted = 0n;
  const walk = (rank: number, left: number, ways: bigint, hits: number) => {
    if (rank === ranks) {
      if (left !== 0) return;
      hands += ways;
      weighted += ways * BigInt(hits);
      return;
    }
    for (let k = 0; k <= Math.min(copies, left); k += 1) {
      walk(rank + 1, left - k, ways * binomial(copies, k), hits + (k === exactly ? 1 : 0));
    }
  };
  walk(0, hand, 1n, 0);
  if (hands !== binomial(deck, hand)) throw new Error("ranks: the spreads miss some hands");
  return fractionAnswer(frac(weighted, hands));
}

/**
 * 16. Bold play: from every stake one outcome ends the game (a win to the
 * target or a loss to nothing) and the other carries on, so the play follows a
 * single path of states until it ends or repeats. Sum the chance of winning
 * along that path, closing a repeat with a geometric series.
 */
function deriveBold(view: Shown): string {
  const [first, second] = lineCount("bold", view, 2);
  const m = read(
    "bold",
    first,
    new RegExp(
      String.raw`^You have (\d+) chips and want to reach (\d+) before you run out\. On every turn you stake as many chips as you can, but never more than you need to reach (\d+)\. You win the stake with probability ${FRACTION} and lose it otherwise\.$`,
    ),
  );
  const start = Number(m[1]);
  const target = Number(m[2]);
  const asked = Number(
    read("bold", second, /^What is the probability that you reach (\d+) chips\?$/)[1],
  );
  if (Number(m[3]) !== target || asked !== target) throw new Error("bold: the targets disagree");
  const win = parseFrac(m[4]);
  const lose = fSub(ONE, win);
  const path: { success: Frac; carry: Frac }[] = [];
  const visited = new Map<number, number>();
  let chips = start;
  let repeatFrom = -1;
  for (;;) {
    const before = visited.get(chips);
    if (before !== undefined) {
      repeatFrom = before;
      break;
    }
    visited.set(chips, path.length);
    const stake = Math.min(chips, target - chips);
    const outcomes = [
      { chance: win, chips: chips + stake },
      { chance: lose, chips: chips - stake },
    ];
    const going = outcomes.filter((o) => o.chips > 0 && o.chips < target);
    if (going.length > 1) throw new Error("bold: a stake where neither outcome ends the game");
    const success = outcomes.find((o) => o.chips >= target)?.chance ?? ZERO;
    path.push({ success, carry: going[0]?.chance ?? ZERO });
    if (going.length === 0) break;
    chips = going[0].chips;
  }
  const along = (from: number, to: number) => {
    let reached = ONE;
    let won = ZERO;
    for (let i = from; i < to; i += 1) {
      won = fAdd(won, fMul(reached, path[i].success));
      reached = fMul(reached, path[i].carry);
    }
    return { reached, won };
  };
  const lead = along(0, repeatFrom < 0 ? path.length : repeatFrom);
  let chance = lead.won;
  if (repeatFrom >= 0) {
    const loop = along(repeatFrom, path.length);
    chance = fAdd(chance, fMul(lead.reached, fDiv(loop.won, fSub(ONE, loop.reached))));
  }
  return fractionAnswer(chance);
}

/** 17. Frog: list every order of right and up hops and keep the routes that obey both rules. */
function deriveFrog(view: Shown): string {
  const [first, second] = lineCount("frog", view, 2);
  const m = read(
    "frog",
    first,
    /^A frog hops from A\((\d+), (\d+)\) to B\((\d+), (\d+)\)\. Each hop is one unit to the right or one unit up, the frog never makes three hops in a row in the same direction, and it will not land on the puddle at P\((\d+), (\d+)\)\.$/,
  );
  read("frog", second, /^How many different routes can the frog take\?$/);
  const [ax, ay, bx, by, px, py] = [1, 2, 3, 4, 5, 6].map((i) => Number(m[i]));
  const rights = bx - ax;
  const hops = rights + (by - ay);
  let routes = 0;
  for (let mask = 0; mask < 1 << hops; mask += 1) {
    if (popcount(mask) !== rights) continue;
    let [x, y] = [ax, ay];
    let run = 0;
    let last = -1;
    let ok = true;
    for (let i = 0; i < hops && ok; i += 1) {
      const right = (mask >> i) & 1;
      run = right === last ? run + 1 : 1;
      last = right;
      if (right) x += 1;
      else y += 1;
      if (run >= 3 || (x === px && y === py)) ok = false;
    }
    if (ok) routes += 1;
  }
  return String(routes);
}

/* -------------------------------------------------------------------------
 * The checks.
 * ---------------------------------------------------------------------- */

interface FamilyCheck {
  format: SigFormat;
  seeds: number;
  derive: (view: Shown, note: Note) => string;
  /** Every phrasing or question kind the family can draw; the seeds must reach them all. */
  variants: string[];
}

// The cat puzzles come from a fixed pool. The pool is read only to insist
// that the seeds reach every puzzle in it, never to answer one.
const catSolutions = [
  ...new Set(
    CAT_PUZZLES.map((puzzle) => `solution ${[...puzzle.counts].sort((a, b) => a - b).join(",")}`),
  ),
];

const CHECKS: Record<string, FamilyCheck> = {
  legs: {
    format: "integer",
    seeds: 60,
    derive: deriveLegs,
    variants: [
      "chickens 2 times cows",
      "chickens 3 times cows",
      "asks for spiders",
      "asks for beetles",
      "asks for cows",
      "asks for chickens",
    ],
  },
  seating: {
    format: "choice",
    seeds: 60,
    derive: deriveSeating,
    variants: ["avoids one person", "avoids two people"],
  },
  survey: {
    format: "fraction",
    seeds: 80,
    derive: deriveSurvey,
    variants: [
      "how they usually get to work",
      "which hot drink they like best",
      "age and answer given, answer asked",
      "two answers given, age asked",
      "ages under 35",
      "ages 35 or older",
      "ages between 25 and 44",
      "ages under 45",
      "ages 25 or older",
      "a negated answer",
      "another drink",
      "one of the three named drinks",
    ],
  },
  mobile: { format: "integer", seeds: 60, derive: deriveMobile, variants: [] },
  factories: {
    format: "fraction",
    seeds: 60,
    derive: deriveFactories,
    variants: ["2 drawn", "3 drawn"],
  },
  dice: {
    format: "money",
    seeds: 60,
    derive: deriveDice,
    variants: [
      "three dice, a triple wins a prize",
      "four dice",
      "three dice, all different pays the middle",
    ],
  },
  bakery: {
    format: "percent",
    seeds: 60,
    derive: deriveBakery,
    variants: ["one muffin", "several muffins"],
  },
  cats: { format: "integer", seeds: 40, derive: deriveCats, variants: catSolutions },
  river: { format: "time", seeds: 60, derive: deriveRiver, variants: ["a single hour"] },
  cookies: {
    format: "integer",
    seeds: 60,
    derive: deriveCookies,
    variants: [
      "no two ginger together",
      "no two lemon together",
      "no two oat together",
      "no two alike together",
    ],
  },
  greyhounds: {
    format: "fraction",
    seeds: 60,
    derive: deriveGreyhounds,
    variants: [
      "lost both races",
      "won exactly one of the two races",
      "asks for the fastest",
      "asks for the second fastest",
      "asks for the third fastest",
      "asks for the slowest",
    ],
  },
  spinner: {
    format: "fraction",
    seeds: 60,
    derive: deriveSpinner,
    variants: ["2 regions", "3 regions", "4 regions"],
  },
  bloom: { format: "fraction", seeds: 60, derive: deriveBloom, variants: [] },
  skyscraper: {
    format: "integer",
    seeds: 30,
    derive: deriveSkyscraper,
    variants: ["one floor given", "no floor given"],
  },
  ranks: {
    format: "fraction",
    seeds: 60,
    derive: deriveRanks,
    variants: ["3 copies, exactly 2", "4 copies, exactly 2", "4 copies, exactly 3"],
  },
  bold: { format: "fraction", seeds: 60, derive: deriveBold, variants: [] },
  frog: { format: "integer", seeds: 60, derive: deriveFrog, variants: [] },
};

describe("SIG quant bank: every answer re-derived from the question as shown", () => {
  it("has a derivation for each of the seventeen families, in the paper's order", () => {
    expect(SIG_QUANT_GENERATORS.map(({ family }) => family)).toEqual([
      "legs",
      "seating",
      "survey",
      "mobile",
      "factories",
      "dice",
      "bakery",
      "cats",
      "river",
      "cookies",
      "greyhounds",
      "spinner",
      "bloom",
      "skyscraper",
      "ranks",
      "bold",
      "frog",
    ]);
    expect(Object.keys(CHECKS).sort()).toEqual(
      SIG_QUANT_GENERATORS.map(({ family }) => family).sort(),
    );
  });

  for (const { family, make } of SIG_QUANT_GENERATORS) {
    const check = CHECKS[family];
    it(`${family}: the bank's answer matches an independent derivation for ${check?.seeds ?? 0} seeds`, () => {
      if (!check) throw new Error(`no derivation for the ${family} family`);
      const seen = new Set<string>();
      const failures: string[] = [];
      for (let seed = 1; seed <= check.seeds; seed += 1) {
        const item = make(seeded(seed));
        const view = shown(item);
        const where = [
          `${family}, seed ${seed}, bank answer ${item.answer}:`,
          ...view.lines,
          ...(view.figure ? [`figure: ${JSON.stringify(view.figure)}`] : []),
          ...(view.options ? [`options: ${view.options.join(", ")}`] : []),
        ].join("\n");
        if (item.format !== check.format) {
          failures.push(`${where}\nformat ${item.format}, expected ${check.format}`);
          continue;
        }
        try {
          const derived = check.derive(view, (variant) => seen.add(variant));
          if (!sigAnswerCorrect(item, derived)) failures.push(`${where}\nderived ${derived}`);
        } catch (error) {
          failures.push(`${where}\n${error instanceof Error ? error.message : String(error)}`);
        }
      }
      expect(failures, failures.join("\n\n")).toEqual([]);
      expect([...seen].sort(), `${family}: phrasings reached by the seeds`).toEqual(
        [...check.variants].sort(),
      );
    });
  }
});
