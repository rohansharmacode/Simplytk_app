// From the website (simplytk-mentor-hub src/lib/sig-figures.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * The two puzzles on the SIG-style quant paper that come with a figure: a
 * balanced hanging mobile ("compute the weight of the green triangle") and a
 * skyscraper grid ("what is the number of floors in A and B"). Each is
 * generated, then solved by a method that does not know how it was built,
 * and kept only when the asked value is forced.
 *
 * Pure: the drill draws the figures from the same data the server marks.
 */

import type { SigMobileNode, SigSkyscraperFigure } from "./sig-items";
import { cmp, div, mul, pickOne, q, randInt, shuffle, sub, ZERO, type Q } from "./sig-maths";

/* -------------------------------------------------------------------------
 * Mobiles.
 *
 * Every bar hangs from its midpoint and every arm is the same length, so a
 * bar balances when the two sides weigh the same. Shapes of one kind weigh
 * the same wherever they hang. The balance equations only fix the weights in
 * proportion; the total fixes the scale, so every answer needs it.
 * ---------------------------------------------------------------------- */

export interface MobileShape {
  key: string;
  /** How the question names it: "green triangle". */
  name: string;
  colour: string;
}

/** Eight shapes, each a different outline and a different colour, so neither is needed alone. */
export const MOBILE_SHAPES: readonly MobileShape[] = [
  { key: "triangle", name: "green triangle", colour: "#5fb878" },
  { key: "square", name: "blue square", colour: "#5b8def" },
  { key: "pentagon", name: "pink pentagon", colour: "#f2a3b8" },
  { key: "hexagon", name: "orange hexagon", colour: "#f0a35e" },
  { key: "octagon", name: "grey octagon", colour: "#a7a9b4" },
  { key: "circle", name: "red circle", colour: "#e5534b" },
  { key: "star", name: "yellow star", colour: "#f4d03f" },
  { key: "diamond", name: "purple diamond", colour: "#9b7be0" },
];

export function mobileShape(key: string): MobileShape | undefined {
  return MOBILE_SHAPES.find((shape) => shape.key === key);
}

/** Weight of a node under the given weights. */
export function nodeWeight(node: SigMobileNode, weights: Record<string, number>): number {
  const own = node.shapes.reduce((total, key) => total + (weights[key] ?? 0), 0);
  return own + (node.bar ? nodeWeight(node.bar[0], weights) + nodeWeight(node.bar[1], weights) : 0);
}

/** Whether every bar balances under the given weights. */
export function mobileBalanced(node: SigMobileNode, weights: Record<string, number>): boolean {
  if (!node.bar) return true;
  const [left, right] = node.bar;
  return (
    nodeWeight(left, weights) === nodeWeight(right, weights) &&
    mobileBalanced(left, weights) &&
    mobileBalanced(right, weights)
  );
}

/** How many of each shape a node holds, as a coefficient row. */
function shapeCounts(node: SigMobileNode, keys: readonly string[]): number[] {
  const counts = keys.map((key) => node.shapes.filter((shape) => shape === key).length);
  if (node.bar) {
    const left = shapeCounts(node.bar[0], keys);
    const right = shapeCounts(node.bar[1], keys);
    return counts.map((count, i) => count + left[i] + right[i]);
  }
  return counts;
}

/** Every shape kind on the mobile, in the order MOBILE_SHAPES lists them. */
export function mobileKinds(root: SigMobileNode): string[] {
  const seen = new Set<string>();
  const walk = (node: SigMobileNode) => {
    for (const shape of node.shapes) seen.add(shape);
    if (node.bar) {
      walk(node.bar[0]);
      walk(node.bar[1]);
    }
  };
  walk(root);
  return MOBILE_SHAPES.map((shape) => shape.key).filter((key) => seen.has(key));
}

/** Number of bars, for the difficulty checks. */
export function mobileBars(node: SigMobileNode): number {
  return node.bar ? 1 + mobileBars(node.bar[0]) + mobileBars(node.bar[1]) : 0;
}

/**
 * Solves a mobile from its picture and its total alone: one equation per bar
 * (left minus right is zero) and one for the total. Returns the weight of
 * `asked` when the equations force it, else null.
 */
export function solveMobileFor(root: SigMobileNode, total: number, asked: string): Q | null {
  const keys = mobileKinds(root);
  const target = keys.indexOf(asked);
  if (target < 0) return null;
  const rows: Q[][] = [];
  const walk = (node: SigMobileNode) => {
    if (!node.bar) return;
    const left = shapeCounts(node.bar[0], keys);
    const right = shapeCounts(node.bar[1], keys);
    rows.push([...left.map((count, i) => q(count - right[i])), ZERO]);
    walk(node.bar[0]);
    walk(node.bar[1]);
  };
  walk(root);
  rows.push([...shapeCounts(root, keys).map((count) => q(count)), q(total)]);
  // Reduced row echelon form; the asked weight is forced when its column
  // holds a pivot and that pivot's row is zero in every free column.
  const width = keys.length;
  let pivotRow = 0;
  const pivotOf: number[] = new Array(width).fill(-1);
  for (let col = 0; col < width && pivotRow < rows.length; col += 1) {
    let found = -1;
    for (let r = pivotRow; r < rows.length; r += 1) {
      if (rows[r][col].n !== 0) {
        found = r;
        break;
      }
    }
    if (found < 0) continue;
    [rows[pivotRow], rows[found]] = [rows[found], rows[pivotRow]];
    const lead = rows[pivotRow][col];
    rows[pivotRow] = rows[pivotRow].map((value) => div(value, lead));
    for (let r = 0; r < rows.length; r += 1) {
      if (r === pivotRow || rows[r][col].n === 0) continue;
      const factor = rows[r][col];
      rows[r] = rows[r].map((value, k) => sub(value, mul(factor, rows[pivotRow][k])));
    }
    pivotOf[col] = pivotRow;
    pivotRow += 1;
  }
  // An inconsistent row (all zero, non-zero total) means no solution at all.
  for (const row of rows) {
    if (row.slice(0, width).every((value) => value.n === 0) && row[width].n !== 0) return null;
  }
  const r = pivotOf[target];
  if (r < 0) return null;
  for (let col = 0; col < width; col += 1) {
    if (col !== target && pivotOf[col] < 0 && rows[r][col].n !== 0) return null;
  }
  return rows[r][width];
}

interface MobileDraft {
  root: SigMobileNode;
  weights: Record<string, number>;
  total: number;
}

/**
 * Builds a node of exactly `target` pounds from shapes of the given weights:
 * a column of one or two shapes, a bare bar with two halves, or a shape with
 * a bar under it. Deeper levels lean towards columns.
 */
function buildNode(
  target: number,
  depth: number,
  maxDepth: number,
  weights: Record<string, number>,
  rand: () => number,
): SigMobileNode | null {
  const keys = Object.keys(weights);
  const columns = (): SigMobileNode | null => {
    const options: string[][] = [];
    for (const a of keys) {
      if (weights[a] === target) options.push([a]);
      for (const b of keys) {
        if (weights[a] + weights[b] === target) options.push([a, b]);
      }
    }
    return options.length ? { shapes: pickOne(options, rand) } : null;
  };
  const bare = (): SigMobileNode | null => {
    if (target % 2 !== 0 || depth >= maxDepth) return null;
    const left = buildNode(target / 2, depth + 1, maxDepth, weights, rand);
    const right = left ? buildNode(target / 2, depth + 1, maxDepth, weights, rand) : null;
    return left && right ? { shapes: [], bar: [left, right] } : null;
  };
  const hung = (): SigMobileNode | null => {
    if (depth >= maxDepth) return null;
    for (const key of shuffle(keys, rand)) {
      const rest = target - weights[key];
      if (rest <= 0 || rest % 2 !== 0) continue;
      const left = buildNode(rest / 2, depth + 1, maxDepth, weights, rand);
      const right = left ? buildNode(rest / 2, depth + 1, maxDepth, weights, rand) : null;
      if (left && right) return { shapes: [key], bar: [left, right] };
    }
    return null;
  };
  const order =
    depth === 0
      ? [bare, hung]
      : depth < 2
        ? shuffle([bare, hung, hung, columns], rand)
        : shuffle([columns, columns, bare, hung], rand);
  for (const make of order) {
    const node = make();
    if (node) return node;
  }
  return null;
}

/**
 * A mobile of six or seven kinds of shape and at least five bars, the asked
 * weight forced by the picture and the total, with at most one bar whose two
 * sides are drawn alike (which balances by symmetry and tells nothing).
 */
export function generateMobile(rand: () => number): {
  root: SigMobileNode;
  total: number;
  asked: string;
  answer: number;
  weights: Record<string, number>;
} | null {
  const kinds = shuffle(MOBILE_SHAPES, rand).slice(0, randInt(rand, 6, 7));
  const weights: Record<string, number> = {};
  const used = new Set<number>();
  for (const kind of kinds) {
    let weight = randInt(rand, 1, 12);
    while (used.has(weight)) weight = randInt(rand, 1, 12);
    used.add(weight);
    weights[kind.key] = weight;
  }
  const total = 8 * randInt(rand, 6, 16);
  const root = buildNode(total, 0, 4, weights, rand);
  if (!root) return null;
  const draft: MobileDraft = { root, weights, total };
  if (mobileBars(draft.root) < 5) return null;
  const present = mobileKinds(draft.root);
  if (present.length < 5) return null;
  if (!mobileBalanced(draft.root, weights) || nodeWeight(draft.root, weights) !== total) {
    return null;
  }
  // A bar whose two sides are drawn alike balances by symmetry and says
  // nothing; one is allowed, as long as four bars still carry an equation.
  const mirrored = mirroredBars(draft.root);
  if (mirrored > 1 || mobileBars(draft.root) - mirrored < 4) return null;
  // Ask for a shape whose weight the equations force, preferring one deep in
  // the picture over one hanging near the top.
  for (const asked of shuffle(present, rand)) {
    const solved = solveMobileFor(draft.root, total, asked);
    if (solved && solved.d === 1 && cmp(solved, q(weights[asked])) === 0) {
      return { root: draft.root, total, asked, answer: solved.n, weights };
    }
  }
  return null;
}

/** Bars whose two sides are drawn identically, so they balance by mirror image alone. */
function mirroredBars(node: SigMobileNode): number {
  if (!node.bar) return 0;
  const [left, right] = node.bar;
  const same = JSON.stringify(left) === JSON.stringify(right) ? 1 : 0;
  return same + mirroredBars(left) + mirroredBars(right);
}

/* -------------------------------------------------------------------------
 * Skyscrapers.
 *
 * An n by n grid, each row and column holding the heights 1 to n once. A
 * number outside the grid says how many buildings are visible looking in from
 * that side, a taller building hiding every shorter one behind it.
 * ---------------------------------------------------------------------- */

/** Buildings visible looking along a line from its first entry. */
export function visibleCount(line: readonly number[]): number {
  let tallest = 0;
  let seen = 0;
  for (const height of line) {
    if (height > tallest) {
      tallest = height;
      seen += 1;
    }
  }
  return seen;
}

/** A random Latin square of order n, by backtracking with shuffled values. */
export function randomLatinSquare(n: number, rand: () => number): number[] {
  const grid = new Array<number>(n * n).fill(0);
  const fill = (cell: number): boolean => {
    if (cell === n * n) return true;
    const r = Math.floor(cell / n);
    const c = cell % n;
    for (const value of shuffle(
      Array.from({ length: n }, (_, i) => i + 1),
      rand,
    )) {
      let clash = false;
      for (let k = 0; k < c && !clash; k += 1) if (grid[r * n + k] === value) clash = true;
      for (let k = 0; k < r && !clash; k += 1) if (grid[k * n + c] === value) clash = true;
      if (clash) continue;
      grid[cell] = value;
      if (fill(cell + 1)) return true;
    }
    grid[cell] = 0;
    return false;
  };
  fill(0);
  return grid;
}

/** The four clue rows of a full grid: top, bottom, left, right. */
export function skyscraperClues(grid: readonly number[], n: number) {
  const row = (r: number) => grid.slice(r * n, r * n + n);
  const col = (c: number) => Array.from({ length: n }, (_, r) => grid[r * n + c]);
  return {
    top: Array.from({ length: n }, (_, c) => visibleCount(col(c))),
    bottom: Array.from({ length: n }, (_, c) => visibleCount([...col(c)].reverse())),
    left: Array.from({ length: n }, (_, r) => visibleCount(row(r))),
    right: Array.from({ length: n }, (_, r) => visibleCount([...row(r)].reverse())),
  };
}

/**
 * Every value the asked cells take across the grids that fit the clues and
 * the givens, stopping once `limit` different answers are seen. A puzzle is
 * fair when this returns exactly one.
 */
export function skyscraperAnswers(
  figure: Pick<SigSkyscraperFigure, "size" | "top" | "bottom" | "left" | "right" | "givens">,
  asked: readonly number[],
  limit = 2,
): string[] {
  const n = figure.size;
  const grid = new Array<number>(n * n).fill(0);
  const rowUsed = Array.from({ length: n }, () => new Set<number>());
  const colUsed = Array.from({ length: n }, () => new Set<number>());
  const found = new Set<string>();
  const lineOk = (line: number[], clue: number, reverse: boolean) =>
    clue === 0 || visibleCount(reverse ? [...line].reverse() : line) === clue;
  // Partial check from the top: the visible count so far cannot pass the
  // clue, and once n is placed the count is final.
  const topPartialOk = (c: number, rows: number) => {
    const clue = figure.top[c];
    if (clue === 0) return true;
    let tallest = 0;
    let seen = 0;
    for (let r = 0; r < rows; r += 1) {
      const height = grid[r * n + c];
      if (height > tallest) {
        tallest = height;
        seen += 1;
      }
    }
    if (seen > clue) return false;
    if (tallest === n && seen !== clue) return false;
    return true;
  };
  const leftPartialOk = (r: number, cols: number) => {
    const clue = figure.left[r];
    if (clue === 0) return true;
    let tallest = 0;
    let seen = 0;
    for (let c = 0; c < cols; c += 1) {
      const height = grid[r * n + c];
      if (height > tallest) {
        tallest = height;
        seen += 1;
      }
    }
    if (seen > clue) return false;
    if (tallest === n && seen !== clue) return false;
    return true;
  };
  const place = (cell: number): boolean => {
    if (found.size >= limit) return true;
    if (cell === n * n) {
      found.add(asked.map((index) => grid[index]).join(""));
      return found.size >= limit;
    }
    const r = Math.floor(cell / n);
    const c = cell % n;
    const given = figure.givens[cell] ?? 0;
    const candidates = given ? [given] : Array.from({ length: n }, (_, i) => i + 1);
    for (const value of candidates) {
      if (rowUsed[r].has(value) || colUsed[c].has(value)) continue;
      grid[cell] = value;
      rowUsed[r].add(value);
      colUsed[c].add(value);
      let ok = leftPartialOk(r, c + 1) && topPartialOk(c, r + 1);
      if (ok && c === n - 1) {
        const line = grid.slice(r * n, r * n + n);
        ok = lineOk(line, figure.left[r], false) && lineOk(line, figure.right[r], true);
      }
      if (ok && r === n - 1) {
        const line = Array.from({ length: n }, (_, k) => grid[k * n + c]);
        ok = lineOk(line, figure.top[c], false) && lineOk(line, figure.bottom[c], true);
      }
      if (ok && place(cell + 1)) return true;
      grid[cell] = 0;
      rowUsed[r].delete(value);
      colUsed[c].delete(value);
    }
    return false;
  };
  place(0);
  return [...found];
}

/**
 * A 5 by 5 skyscraper puzzle with a few clues and at most one given floor,
 * two adjacent cells in one row labelled A and B, and only one pair of
 * values for them across every grid that fits.
 */
export function generateSkyscraper(rand: () => number): {
  figure: SigSkyscraperFigure;
  answer: string;
} | null {
  const n = 5;
  const solution = randomLatinSquare(n, rand);
  const clues = skyscraperClues(solution, n);
  const sides = ["top", "bottom", "left", "right"] as const;
  const slots = sides.flatMap((side) => Array.from({ length: n }, (_, i) => ({ side, i })));
  const chosen = shuffle(slots, rand).slice(0, randInt(rand, 8, 10));
  const figure: SigSkyscraperFigure = {
    kind: "skyscraper",
    size: n,
    top: new Array(n).fill(0),
    bottom: new Array(n).fill(0),
    left: new Array(n).fill(0),
    right: new Array(n).fill(0),
    labels: new Array(n * n).fill(""),
    givens: new Array(n * n).fill(0),
  };
  for (const { side, i } of chosen) figure[side][i] = clues[side][i];
  if (rand() < 0.5) {
    const cell = randInt(rand, 0, n * n - 1);
    figure.givens[cell] = solution[cell];
  }
  const row = randInt(rand, 1, n - 2);
  const col = randInt(rand, 0, n - 2);
  const a = row * n + col;
  const b = a + 1;
  if (figure.givens[a] || figure.givens[b]) return null;
  figure.labels[a] = "A";
  figure.labels[b] = "B";
  const answers = skyscraperAnswers(figure, [a, b]);
  if (answers.length !== 1) return null;
  return { figure, answer: answers[0] };
}
