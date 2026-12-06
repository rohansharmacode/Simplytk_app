/**
 * Operators: the diagrammatic reasoning format, where a panel tells you what
 * each operator does and you supply the missing piece of the flow.
 *
 * A row of shapes goes in, one or more operators run on it in order, and a row
 * comes out. Exactly one of the three is hidden: the output (run the chain),
 * an operator (work out which one fits), or the input (run the chain
 * backwards). That third position is the one that separates people, and it is
 * the reason this is a different drill from Switch: Switch asks you to name a
 * rearrangement you can read straight off two rows, this asks you to apply
 * rules you were handed thirty seconds ago.
 *
 * The letters naming the operators are reshuffled on every question. Nothing
 * here should reward memorising that a particular letter reverses a row: the
 * skill is reading the panel and holding four rules in your head while you use
 * them, so the letters are arbitrary by design.
 *
 * Uniqueness is checked rather than assumed. Two different operators can
 * coincide on a particular row (reversing and swapping the ends do the same
 * thing when the middle two shapes match), and a puzzle with two defensible
 * answers teaches nothing, so every generated puzzle is verified to have
 * exactly one option that works and resampled when it does not.
 *
 * Pure, and rand is injectable, so the same seed hands everyone the same
 * puzzles (see generateProblem in mental-maths.ts for the same trick).
 */

/** Shapes per row. Four, as in the published examples of this format. */
export const OPERATOR_ROW_SIZE = 4;

export type ShapeKind = 'circle' | 'square' | 'triangle';
export type ShapeFill = 'solid' | 'hollow';

export interface Cell {
  kind: ShapeKind;
  fill: ShapeFill;
}

export type Row = Cell[];

export type OperatorId =
  | 'reverse'
  | 'swap_ends'
  | 'rotate'
  | 'fill_all'
  | 'fill_first'
  | 'morph'
  | 'cycle';

export interface OperatorDef {
  id: OperatorId;
  /** What the panel says this operator does. */
  description: string;
  apply: (row: Row) => Row;
}

const KINDS: readonly ShapeKind[] = ['circle', 'square', 'triangle'];
const FILLS: readonly ShapeFill[] = ['solid', 'hollow'];

function cloneRow(row: Row): Row {
  return row.map((cell) => ({ ...cell }));
}

function flip(fill: ShapeFill): ShapeFill {
  return fill === 'solid' ? 'hollow' : 'solid';
}

/**
 * The operator set. Every one is order preserving in length and total content
 * in the sense that the row stays four cells, which keeps the rows comparable
 * and the options the same shape as the answer.
 */
export const OPERATORS: readonly OperatorDef[] = [
  {
    id: 'reverse',
    description: 'Reverses the order of the shapes',
    apply: (row) => cloneRow(row).reverse(),
  },
  {
    id: 'swap_ends',
    description: 'Swaps the first and last shapes',
    apply: (row) => {
      const out = cloneRow(row);
      [out[0], out[out.length - 1]] = [out[out.length - 1], out[0]];
      return out;
    },
  },
  {
    id: 'rotate',
    description: 'Moves every shape one place right, the last wrapping to the front',
    apply: (row) => {
      const out = cloneRow(row);
      const last = out.pop()!;
      out.unshift(last);
      return out;
    },
  },
  {
    id: 'fill_all',
    description: 'Switches every shape between solid and hollow',
    apply: (row) => row.map((cell) => ({ ...cell, fill: flip(cell.fill) })),
  },
  {
    id: 'fill_first',
    description: 'Switches only the first shape between solid and hollow',
    apply: (row) =>
      row.map((cell, i) => (i === 0 ? { ...cell, fill: flip(cell.fill) } : { ...cell })),
  },
  {
    id: 'morph',
    description: 'Turns every circle into a square and every square into a circle',
    apply: (row) =>
      row.map((cell) => ({
        ...cell,
        kind: cell.kind === 'circle' ? 'square' : cell.kind === 'square' ? 'circle' : cell.kind,
      })),
  },
  {
    id: 'cycle',
    description: 'Advances every shape: circle to square, square to triangle, triangle to circle',
    apply: (row) =>
      row.map((cell) => ({
        ...cell,
        kind: KINDS[(KINDS.indexOf(cell.kind) + 1) % KINDS.length],
      })),
  },
];

/** Letters used to name operators in the panel, reassigned every question. */
export const OPERATOR_LETTERS: readonly string[] = ['A', 'B', 'C', 'D', 'E'];

/** Which part of the flow the player has to supply. */
export type OperatorAsk = 'output' | 'operator' | 'input';

export interface OperatorLegendEntry {
  letter: string;
  description: string;
}

export interface OperatorPuzzle {
  /** 1-based difficulty level this puzzle was generated for. */
  level: number;
  /** The panel, in display order. */
  legend: OperatorLegendEntry[];
  /** Encoded input row, or null when the input is what is missing. */
  input: string | null;
  /** Operator letters in the order they run; null marks the missing one. */
  stages: (string | null)[];
  /** Encoded output row, or null when the output is what is missing. */
  output: string | null;
  ask: OperatorAsk;
  /** Encoded rows, or operator letters, depending on `ask`. */
  options: string[];
  /** The one option that works. */
  answer: string;
}

export interface OperatorLevel {
  /** Operators in the chain. */
  stages: number;
  ask: OperatorAsk;
  /** Which stage is hidden, when the ask is an operator. 0-based. */
  hiddenStage?: number;
  options: number;
}

/**
 * The ladder. Nine levels, and the score is how far up it you get, so every
 * step has to be an honest increase: another operator in the chain, another
 * option to check, or a harder position for the question mark. Applying a
 * chain forwards is the easy direction, naming a stage is harder, and
 * recovering the input is hardest, so the asks arrive in that order.
 */
export const OPERATOR_LEVELS: readonly OperatorLevel[] = [
  { stages: 1, ask: 'output', options: 3 },
  { stages: 1, ask: 'output', options: 4 },
  { stages: 1, ask: 'operator', hiddenStage: 0, options: 4 },
  { stages: 2, ask: 'output', options: 4 },
  { stages: 2, ask: 'operator', hiddenStage: 1, options: 4 },
  { stages: 2, ask: 'operator', hiddenStage: 0, options: 5 },
  { stages: 2, ask: 'input', options: 4 },
  { stages: 3, ask: 'operator', hiddenStage: 1, options: 5 },
  { stages: 3, ask: 'input', options: 5 },
];

export const MAX_OPERATOR_LEVEL = OPERATOR_LEVELS.length;
export const OPERATOR_START_LEVEL = 1;

/** How long a ranked run lasts. Matches Switch, the other ladder drill. */
export const OPERATOR_DURATION = 360;

/**
 * Puzzles issued per level, sized so nobody sees the same one twice. Shaped
 * like the Switch banks and for the same reason: the two ends of the ladder
 * absorb answer after answer while the middle bounces, so a flat count would
 * run the bottom level dry long before the run ended.
 */
export const OPERATOR_BANK_SIZES: readonly number[] = [140, 64, 48, 36, 32, 26, 26, 24, 56];

/**
 * Glyphs rather than images, so a row is one span per cell and screen readers
 * get a real name instead of a decorative character. Solid and hollow are
 * distinct shapes rather than two colours, which keeps the drill readable for
 * anyone who cannot separate the two by colour.
 */
const GLYPHS: Record<ShapeKind, Record<ShapeFill, string>> = {
  circle: { solid: '●', hollow: '○' },
  square: { solid: '■', hollow: '□' },
  triangle: { solid: '▲', hollow: '△' },
};

export function cellGlyph(cell: Cell): string {
  return GLYPHS[cell.kind][cell.fill];
}

export function cellName(cell: Cell): string {
  return `${cell.fill} ${cell.kind}`;
}

export function encodeRow(row: Row): string {
  return row.map((cell) => `${cell.kind[0]}${cell.fill === "solid" ? "s" : "h"}`).join('-');
}

export function decodeRow(encoded: string): Row {
  return encoded.split('-').map((token) => ({
    kind: (KINDS.find((kind) => kind[0] === token[0]) ?? 'circle') as ShapeKind,
    fill: token[1] === 's' ? 'solid' : 'hollow',
  }));
}

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomRow(rand: () => number): Row {
  return Array.from({ length: OPERATOR_ROW_SIZE }, () => ({
    kind: KINDS[randInt(rand, KINDS.length)],
    fill: FILLS[randInt(rand, FILLS.length)],
  }));
}

/** Runs a chain of operators over a row, in order. */
export function applyChain(row: Row, chain: readonly OperatorDef[]): Row {
  return chain.reduce((current, operator) => operator.apply(current), cloneRow(row));
}

export function clampOperatorLevel(level: number): number {
  if (!Number.isFinite(level)) return OPERATOR_START_LEVEL;
  return Math.min(Math.max(Math.round(level), OPERATOR_START_LEVEL), MAX_OPERATOR_LEVEL);
}

/** Correct climbs, wrong drops back, and both ends hold. */
export function nextOperatorLevel(level: number, correct: boolean): number {
  const clamped = clampOperatorLevel(level);
  return correct
    ? Math.min(clamped + 1, MAX_OPERATOR_LEVEL)
    : Math.max(clamped - 1, OPERATOR_START_LEVEL);
}

/** A row one small edit away from this one: swap a pair, or flip one fill. */
function nearMissRow(row: Row, rand: () => number): Row {
  const out = cloneRow(row);
  if (rand() < 0.5) {
    const i = randInt(rand, OPERATOR_ROW_SIZE);
    let j = randInt(rand, OPERATOR_ROW_SIZE);
    while (j === i) j = randInt(rand, OPERATOR_ROW_SIZE);
    [out[i], out[j]] = [out[j], out[i]];
  } else {
    const i = randInt(rand, OPERATOR_ROW_SIZE);
    out[i] = { ...out[i], fill: flip(out[i].fill) };
  }
  return out;
}

/**
 * One puzzle at the given level.
 *
 * Everything is checked rather than trusted: for an operator question exactly
 * one letter in the panel must produce the output, and for an input question
 * exactly one candidate row must map to it. When a draw fails either check it
 * is thrown away and redrawn, which is cheap and keeps the guarantee absolute.
 */
export function generateOperatorPuzzle(
  level: number,
  rand: () => number = Math.random,
): OperatorPuzzle {
  const clamped = clampOperatorLevel(level);
  const spec = OPERATOR_LEVELS[clamped - 1];

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const puzzle = tryOperatorPuzzle(clamped, spec, rand);
    if (puzzle) return puzzle;
  }
  // Unreachable in practice: the checks below fail only on coincidences that
  // a redraw clears. Falling back to level one keeps a run alive regardless.
  return tryOperatorPuzzle(1, OPERATOR_LEVELS[0], rand) ?? emptyPuzzle(clamped);
}

function emptyPuzzle(level: number): OperatorPuzzle {
  const row = encodeRow(
    Array.from({ length: OPERATOR_ROW_SIZE }, () => ({
      kind: 'circle' as ShapeKind,
      fill: 'solid' as ShapeFill,
    })),
  );
  return {
    level,
    legend: [{ letter: 'A', description: OPERATORS[0].description }],
    input: row,
    stages: [null],
    output: row,
    ask: 'operator',
    options: ['A'],
    answer: 'A',
  };
}

function tryOperatorPuzzle(
  level: number,
  spec: OperatorLevel,
  rand: () => number,
): OperatorPuzzle | null {
  // The panel always carries more operators than the chain uses, so a letter
  // being on the panel is never evidence it is in the answer. On an operator
  // question it must also be at least as big as the number of options, since
  // the options are drawn from it: a panel smaller than that can never fill
  // the choices and the level would never generate at all.
  const panelSize = Math.min(
    OPERATOR_LETTERS.length,
    Math.max(4, spec.stages + 2, spec.ask === 'operator' ? spec.options : 0),
  );
  const panelOperators = shuffled(OPERATORS, rand).slice(0, panelSize);
  const legend: OperatorLegendEntry[] = panelOperators.map((operator, index) => ({
    letter: OPERATOR_LETTERS[index],
    description: operator.description,
  }));
  const letterOf = (operator: OperatorDef) =>
    OPERATOR_LETTERS[panelOperators.findIndex((candidate) => candidate.id === operator.id)];

  const chain = Array.from(
    { length: spec.stages },
    () => panelOperators[randInt(rand, panelOperators.length)],
  );
  const input = randomRow(rand);
  const output = applyChain(input, chain);

  // A chain that changes nothing is a free mark, whatever the ask.
  if (encodeRow(output) === encodeRow(input)) return null;

  const stageLetters = chain.map(letterOf);

  if (spec.ask === 'output') {
    const answer = encodeRow(output);
    const options = new Set<string>([answer]);
    // Distractors: what you get by running a different operator in the last
    // slot, then near misses. Both are things a real mistake produces.
    for (const operator of shuffled(panelOperators, rand)) {
      if (options.size >= spec.options) break;
      const wrongChain = [...chain.slice(0, -1), operator];
      options.add(encodeRow(applyChain(input, wrongChain)));
    }
    for (let guard = 0; options.size < spec.options && guard < 40; guard += 1) {
      options.add(encodeRow(nearMissRow(output, rand)));
    }
    if (options.size < spec.options) return null;
    return {
      level,
      legend,
      input: encodeRow(input),
      stages: stageLetters,
      output: null,
      ask: 'output',
      options: shuffled([...options], rand),
      answer,
    };
  }

  if (spec.ask === 'operator') {
    const hidden = spec.hiddenStage ?? 0;
    const answer = stageLetters[hidden];
    // Exactly one panel letter may complete this chain.
    const working = panelOperators.filter((candidate) => {
      const trial = [...chain];
      trial[hidden] = candidate;
      return encodeRow(applyChain(input, trial)) === encodeRow(output);
    });
    if (working.length !== 1 || letterOf(working[0]) !== answer) return null;
    const options = shuffled(
      panelOperators.map(letterOf).filter((letter) => letter !== answer),
      rand,
    )
      .slice(0, spec.options - 1)
      .concat(answer);
    if (options.length < spec.options) return null;
    const stages: (string | null)[] = [...stageLetters];
    stages[hidden] = null;
    return {
      level,
      legend,
      input: encodeRow(input),
      stages,
      output: encodeRow(output),
      ask: 'operator',
      options: shuffled(options, rand),
      answer,
    };
  }

  // ask === 'input': candidates are rows, and only the true one may land on
  // the output once the whole chain has run.
  const answer = encodeRow(input);
  const candidates = new Set<string>([answer]);
  for (let guard = 0; candidates.size < spec.options && guard < 60; guard += 1) {
    const candidate = nearMissRow(input, rand);
    const encoded = encodeRow(candidate);
    if (encodeRow(applyChain(candidate, chain)) === encodeRow(output)) continue;
    candidates.add(encoded);
  }
  if (candidates.size < spec.options) return null;
  return {
    level,
    legend,
    input: null,
    stages: stageLetters,
    output: encodeRow(output),
    ask: 'input',
    options: shuffled([...candidates], rand),
    answer,
  };
}

/** A whole run's worth of puzzles, one bank per level. */
export function generateOperatorSession(rand: () => number = Math.random): OperatorPuzzle[][] {
  return OPERATOR_LEVELS.map((_, index) =>
    Array.from({ length: OPERATOR_BANK_SIZES[index] }, () =>
      generateOperatorPuzzle(index + 1, rand),
    ),
  );
}

/** The puzzle at a level after `used` puzzles there have already been served. */
export function operatorPuzzleAt(
  bank: OperatorPuzzle[][],
  level: number,
  used: number,
): OperatorPuzzle | null {
  const puzzles = bank[clampOperatorLevel(level) - 1];
  if (!Array.isArray(puzzles) || puzzles.length === 0) return null;
  return puzzles[used % puzzles.length] ?? null;
}
