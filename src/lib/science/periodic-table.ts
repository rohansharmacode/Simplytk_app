/**
 * The 118 elements, and the pure logic the periodic table screen runs on:
 * search, movement around the grid, and the symbol quiz. Ported from
 * simplytk.com (src/lib/periodic-table.ts); keep the two in step.
 *
 * Masses are the abridged standard atomic weights published by IUPAC, to
 * five significant figures where the value is known that well. An element
 * with no stable isotope and no characteristic natural abundance has no
 * standard atomic weight, so the table carries the mass number of its
 * longest-lived known isotope instead and marks it (`massNumberOnly`); those
 * are the figures printed in square brackets on a wall chart. Thorium,
 * protactinium and uranium are radioactive but do have a standard weight.
 */

export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth-metal'
  | 'transition-metal'
  | 'post-transition-metal'
  | 'metalloid'
  | 'reactive-non-metal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export type ElementState = 'solid' | 'liquid' | 'gas' | 'unknown';

export interface ChemicalElement {
  /** Atomic (proton) number, 1 to 118. */
  number: number;
  symbol: string;
  /** The IUPAC name, which is also the British spelling. */
  name: string;
  /** Other accepted spellings, lower case (aluminum, cesium, sulphur). */
  alternativeNames: string[];
  /** Relative atomic mass as printed, keeping significant trailing zeros. */
  mass: string;
  /** True when `mass` is the mass number of the longest-lived isotope. */
  massNumberOnly: boolean;
  /** Group 1 to 18, or null for the lanthanides and actinides. */
  group: number | null;
  period: number;
  category: ElementCategory;
  /** State at room temperature and pressure. */
  state: ElementState;
  /** Row in the drawn table: 1 to 7, then 9 and 10 for the detached rows. */
  gridRow: number;
  /** Column in the drawn table, 1 to 18. */
  gridColumn: number;
}

export const CATEGORY_ORDER: ElementCategory[] = [
  'alkali-metal',
  'alkaline-earth-metal',
  'transition-metal',
  'post-transition-metal',
  'metalloid',
  'reactive-non-metal',
  'halogen',
  'noble-gas',
  'lanthanide',
  'actinide',
];

export const CATEGORY_LABELS: Record<ElementCategory, string> = {
  'alkali-metal': 'Alkali metal',
  'alkaline-earth-metal': 'Alkaline earth metal',
  'transition-metal': 'Transition metal',
  'post-transition-metal': 'Post-transition metal',
  metalloid: 'Metalloid',
  'reactive-non-metal': 'Reactive non-metal',
  halogen: 'Halogen',
  'noble-gas': 'Noble gas',
  lanthanide: 'Lanthanide',
  actinide: 'Actinide',
};

export const STATE_LABELS: Record<ElementState, string> = {
  solid: 'Solid',
  liquid: 'Liquid',
  gas: 'Gas',
  unknown: 'Not known',
};

/** The drawn table's rows for the two detached series. */
export const LANTHANIDE_ROW = 9;
export const ACTINIDE_ROW = 10;
/** The column the detached rows start in, under group 3. */
const F_BLOCK_FIRST_COLUMN = 3;

type Cat = ElementCategory;
const AM: Cat = 'alkali-metal';
const AE: Cat = 'alkaline-earth-metal';
const TM: Cat = 'transition-metal';
const PT: Cat = 'post-transition-metal';
const ML: Cat = 'metalloid';
const NM: Cat = 'reactive-non-metal';
const HA: Cat = 'halogen';
const NG: Cat = 'noble-gas';
const LA: Cat = 'lanthanide';
const AC: Cat = 'actinide';

/**
 * One row per element, in atomic number order: symbol, name, mass, group
 * (0 for the f-block), category, and the state when it is not a solid. A
 * mass written in square brackets is a mass number, not a standard weight.
 */
type Row = [string, string, string, number, Cat, ElementState?];

const ROWS: Row[] = [
  ['H', 'Hydrogen', '1.008', 1, NM, 'gas'],
  ['He', 'Helium', '4.0026', 18, NG, 'gas'],
  ['Li', 'Lithium', '6.94', 1, AM],
  ['Be', 'Beryllium', '9.0122', 2, AE],
  ['B', 'Boron', '10.81', 13, ML],
  ['C', 'Carbon', '12.011', 14, NM],
  ['N', 'Nitrogen', '14.007', 15, NM, 'gas'],
  ['O', 'Oxygen', '15.999', 16, NM, 'gas'],
  ['F', 'Fluorine', '18.998', 17, HA, 'gas'],
  ['Ne', 'Neon', '20.180', 18, NG, 'gas'],
  ['Na', 'Sodium', '22.990', 1, AM],
  ['Mg', 'Magnesium', '24.305', 2, AE],
  ['Al', 'Aluminium', '26.982', 13, PT],
  ['Si', 'Silicon', '28.085', 14, ML],
  ['P', 'Phosphorus', '30.974', 15, NM],
  ['S', 'Sulfur', '32.06', 16, NM],
  ['Cl', 'Chlorine', '35.45', 17, HA, 'gas'],
  ['Ar', 'Argon', '39.95', 18, NG, 'gas'],
  ['K', 'Potassium', '39.098', 1, AM],
  ['Ca', 'Calcium', '40.078', 2, AE],
  ['Sc', 'Scandium', '44.956', 3, TM],
  ['Ti', 'Titanium', '47.867', 4, TM],
  ['V', 'Vanadium', '50.942', 5, TM],
  ['Cr', 'Chromium', '51.996', 6, TM],
  ['Mn', 'Manganese', '54.938', 7, TM],
  ['Fe', 'Iron', '55.845', 8, TM],
  ['Co', 'Cobalt', '58.933', 9, TM],
  ['Ni', 'Nickel', '58.693', 10, TM],
  ['Cu', 'Copper', '63.546', 11, TM],
  ['Zn', 'Zinc', '65.38', 12, TM],
  ['Ga', 'Gallium', '69.723', 13, PT],
  ['Ge', 'Germanium', '72.630', 14, ML],
  ['As', 'Arsenic', '74.922', 15, ML],
  ['Se', 'Selenium', '78.971', 16, NM],
  ['Br', 'Bromine', '79.904', 17, HA, 'liquid'],
  ['Kr', 'Krypton', '83.798', 18, NG, 'gas'],
  ['Rb', 'Rubidium', '85.468', 1, AM],
  ['Sr', 'Strontium', '87.62', 2, AE],
  ['Y', 'Yttrium', '88.906', 3, TM],
  ['Zr', 'Zirconium', '91.224', 4, TM],
  ['Nb', 'Niobium', '92.906', 5, TM],
  ['Mo', 'Molybdenum', '95.95', 6, TM],
  ['Tc', 'Technetium', '[97]', 7, TM],
  ['Ru', 'Ruthenium', '101.07', 8, TM],
  ['Rh', 'Rhodium', '102.91', 9, TM],
  ['Pd', 'Palladium', '106.42', 10, TM],
  ['Ag', 'Silver', '107.87', 11, TM],
  ['Cd', 'Cadmium', '112.41', 12, TM],
  ['In', 'Indium', '114.82', 13, PT],
  ['Sn', 'Tin', '118.71', 14, PT],
  ['Sb', 'Antimony', '121.76', 15, ML],
  ['Te', 'Tellurium', '127.60', 16, ML],
  ['I', 'Iodine', '126.90', 17, HA],
  ['Xe', 'Xenon', '131.29', 18, NG, 'gas'],
  ['Cs', 'Caesium', '132.91', 1, AM],
  ['Ba', 'Barium', '137.33', 2, AE],
  ['La', 'Lanthanum', '138.91', 0, LA],
  ['Ce', 'Cerium', '140.12', 0, LA],
  ['Pr', 'Praseodymium', '140.91', 0, LA],
  ['Nd', 'Neodymium', '144.24', 0, LA],
  ['Pm', 'Promethium', '[145]', 0, LA],
  ['Sm', 'Samarium', '150.36', 0, LA],
  ['Eu', 'Europium', '151.96', 0, LA],
  ['Gd', 'Gadolinium', '157.25', 0, LA],
  ['Tb', 'Terbium', '158.93', 0, LA],
  ['Dy', 'Dysprosium', '162.50', 0, LA],
  ['Ho', 'Holmium', '164.93', 0, LA],
  ['Er', 'Erbium', '167.26', 0, LA],
  ['Tm', 'Thulium', '168.93', 0, LA],
  ['Yb', 'Ytterbium', '173.05', 0, LA],
  ['Lu', 'Lutetium', '174.97', 0, LA],
  ['Hf', 'Hafnium', '178.49', 4, TM],
  ['Ta', 'Tantalum', '180.95', 5, TM],
  ['W', 'Tungsten', '183.84', 6, TM],
  ['Re', 'Rhenium', '186.21', 7, TM],
  ['Os', 'Osmium', '190.23', 8, TM],
  ['Ir', 'Iridium', '192.22', 9, TM],
  ['Pt', 'Platinum', '195.08', 10, TM],
  ['Au', 'Gold', '196.97', 11, TM],
  ['Hg', 'Mercury', '200.59', 12, TM, 'liquid'],
  ['Tl', 'Thallium', '204.38', 13, PT],
  ['Pb', 'Lead', '207.2', 14, PT],
  ['Bi', 'Bismuth', '208.98', 15, PT],
  ['Po', 'Polonium', '[209]', 16, PT],
  ['At', 'Astatine', '[210]', 17, HA],
  ['Rn', 'Radon', '[222]', 18, NG, 'gas'],
  ['Fr', 'Francium', '[223]', 1, AM],
  ['Ra', 'Radium', '[226]', 2, AE],
  ['Ac', 'Actinium', '[227]', 0, AC],
  ['Th', 'Thorium', '232.04', 0, AC],
  ['Pa', 'Protactinium', '231.04', 0, AC],
  ['U', 'Uranium', '238.03', 0, AC],
  ['Np', 'Neptunium', '[237]', 0, AC],
  ['Pu', 'Plutonium', '[244]', 0, AC],
  ['Am', 'Americium', '[243]', 0, AC],
  ['Cm', 'Curium', '[247]', 0, AC],
  ['Bk', 'Berkelium', '[247]', 0, AC],
  ['Cf', 'Californium', '[251]', 0, AC],
  ['Es', 'Einsteinium', '[252]', 0, AC],
  ['Fm', 'Fermium', '[257]', 0, AC],
  ['Md', 'Mendelevium', '[258]', 0, AC],
  ['No', 'Nobelium', '[259]', 0, AC],
  ['Lr', 'Lawrencium', '[262]', 0, AC],
  ['Rf', 'Rutherfordium', '[267]', 4, TM, 'unknown'],
  ['Db', 'Dubnium', '[268]', 5, TM, 'unknown'],
  ['Sg', 'Seaborgium', '[269]', 6, TM, 'unknown'],
  ['Bh', 'Bohrium', '[270]', 7, TM, 'unknown'],
  ['Hs', 'Hassium', '[269]', 8, TM, 'unknown'],
  ['Mt', 'Meitnerium', '[277]', 9, TM, 'unknown'],
  ['Ds', 'Darmstadtium', '[281]', 10, TM, 'unknown'],
  ['Rg', 'Roentgenium', '[282]', 11, TM, 'unknown'],
  ['Cn', 'Copernicium', '[285]', 12, TM, 'unknown'],
  ['Nh', 'Nihonium', '[286]', 13, PT, 'unknown'],
  ['Fl', 'Flerovium', '[289]', 14, PT, 'unknown'],
  ['Mc', 'Moscovium', '[290]', 15, PT, 'unknown'],
  ['Lv', 'Livermorium', '[293]', 16, PT, 'unknown'],
  ['Ts', 'Tennessine', '[294]', 17, HA, 'unknown'],
  ['Og', 'Oganesson', '[294]', 18, NG, 'unknown'],
];

/** Spellings a student may have been taught, keyed by atomic number. */
const ALTERNATIVE_NAMES: Record<number, string[]> = {
  13: ['aluminum'],
  16: ['sulphur'],
  55: ['cesium'],
};

/** The atomic number of the noble gas that ends each period. */
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];

function periodOf(number: number): number {
  return PERIOD_ENDS.findIndex((end) => number <= end) + 1;
}

function build(row: Row, index: number): ChemicalElement {
  const [symbol, name, rawMass, group, category, state = 'solid'] = row;
  const number = index + 1;
  const massNumberOnly = rawMass.startsWith('[');
  const period = periodOf(number);
  let gridRow = period;
  let gridColumn = group;
  if (category === 'lanthanide') {
    gridRow = LANTHANIDE_ROW;
    gridColumn = F_BLOCK_FIRST_COLUMN + (number - 57);
  } else if (category === 'actinide') {
    gridRow = ACTINIDE_ROW;
    gridColumn = F_BLOCK_FIRST_COLUMN + (number - 89);
  }
  return {
    number,
    symbol,
    name,
    alternativeNames: ALTERNATIVE_NAMES[number] ?? [],
    mass: massNumberOnly ? rawMass.slice(1, -1) : rawMass,
    massNumberOnly,
    group: group === 0 ? null : group,
    period,
    category,
    state,
    gridRow,
    gridColumn,
  };
}

export const ELEMENTS: readonly ChemicalElement[] = ROWS.map(build);

/** The mass as a wall chart prints it: brackets round a mass number. */
export function formatMass(element: ChemicalElement): string {
  return element.massNumberOnly ? `[${element.mass}]` : element.mass;
}

/**
 * The group as a student meets it. GCSE tables number the main groups 1 to
 * 7 and 0; the IUPAC numbering, 1 to 18, is the one A-Level and everything
 * after uses. Both are given where they differ.
 */
export function groupLabel(element: ChemicalElement): string {
  const { group } = element;
  if (group === null) return 'None (f-block)';
  if (group === 18) return '18 (Group 0 at GCSE)';
  if (group >= 13) return `${group} (Group ${group - 10} at GCSE)`;
  return String(group);
}

export function elementByNumber(number: number): ChemicalElement | undefined {
  return ELEMENTS[number - 1];
}

/* --------------------------------- search -------------------------------- */

/** Lower case, letters only: what two spellings of a name are compared on. */
function normaliseWord(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * Whether an element answers a search. A number matches the atomic number
 * exactly; one or two letters match the start of the symbol or the name;
 * anything longer matches anywhere in the name or an alternative spelling.
 * An empty search matches everything.
 */
export function matchesElementQuery(element: ChemicalElement, query: string): boolean {
  const trimmed = query.trim();
  if (trimmed === '') return true;
  if (/^\d+$/.test(trimmed)) return element.number === Number(trimmed);
  const needle = normaliseWord(trimmed);
  if (needle === '') return false;
  const names = [element.name.toLowerCase(), ...element.alternativeNames];
  if (needle.length <= 2) {
    return (
      element.symbol.toLowerCase().startsWith(needle) ||
      names.some((name) => name.startsWith(needle))
    );
  }
  return names.some((name) => name.includes(needle));
}

/* ------------------------------ grid movement ----------------------------- */

export type GridDirection = 'up' | 'down' | 'left' | 'right';

/**
 * The element an arrow key moves to from another, by where they are drawn.
 * Left and right step along the row to the next filled cell. Up and down
 * step along the column, skipping the gaps (above boron is nothing until
 * the top of the table is reached, so the move stays put), and they carry
 * across the space between the main table and the two detached rows.
 * Returns the same element when there is nowhere to go.
 */
export function neighbourElement(
  element: ChemicalElement,
  direction: GridDirection,
): ChemicalElement {
  const vertical = direction === 'up' || direction === 'down';
  const step = direction === 'up' || direction === 'left' ? -1 : 1;
  const candidates = ELEMENTS.filter((other) =>
    vertical
      ? other.gridColumn === element.gridColumn && (other.gridRow - element.gridRow) * step > 0
      : other.gridRow === element.gridRow && (other.gridColumn - element.gridColumn) * step > 0,
  );
  if (candidates.length === 0) return element;
  const distance = (other: ChemicalElement) =>
    Math.abs(vertical ? other.gridRow - element.gridRow : other.gridColumn - element.gridColumn);
  return candidates.reduce((best, other) => (distance(other) < distance(best) ? other : best));
}

/* ---------------------------------- quiz ---------------------------------- */

export type QuizScope = 'first-20' | 'first-36' | 'all';
/** What is shown and what is asked for. */
export type QuizDirection = 'symbol-to-name' | 'name-to-symbol';

export const QUIZ_SCOPES: { id: QuizScope; label: string; size: number }[] = [
  { id: 'first-20', label: 'First 20', size: 20 },
  { id: 'first-36', label: 'First 36', size: 36 },
  { id: 'all', label: 'All 118', size: 118 },
];

/** The elements a scope draws its questions from, in atomic number order. */
export function quizPool(scope: QuizScope): ChemicalElement[] {
  const size = QUIZ_SCOPES.find((entry) => entry.id === scope)?.size ?? ELEMENTS.length;
  return ELEMENTS.slice(0, size);
}

/**
 * A copy of a list in a random order (Fisher-Yates). `random` is
 * Math.random's shape and is passed in so a test can fix the order.
 */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    // Math.random never returns 1, but a stand-in might.
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A round's questions: `count` different elements from the scope in a random
 * order, or the whole scope when it is smaller than `count`.
 */
export function pickQuestions(
  scope: QuizScope,
  count: number,
  random: () => number = Math.random,
): ChemicalElement[] {
  const pool = shuffled(quizPool(scope), random);
  const wanted = Number.isFinite(count) ? Math.max(1, Math.floor(count)) : pool.length;
  return pool.slice(0, wanted);
}

/** What the student is shown for a question. */
export function quizPrompt(element: ChemicalElement, direction: QuizDirection): string {
  return direction === 'symbol-to-name' ? element.symbol : element.name;
}

/** The answer a question is looking for, as it should be written. */
export function quizAnswer(element: ChemicalElement, direction: QuizDirection): string {
  return direction === 'symbol-to-name' ? element.name : element.symbol;
}

/**
 * Whether a typed answer is right. Case and stray spaces are ignored, and a
 * name is accepted in either spelling where two are in use (aluminium and
 * aluminum, caesium and cesium, sulfur and sulphur). A symbol has to be the
 * right letters; a blank answer is always wrong.
 */
export function checkAnswer(
  element: ChemicalElement,
  direction: QuizDirection,
  answer: string,
): boolean {
  const given = normaliseWord(answer);
  if (given === '') return false;
  if (direction === 'name-to-symbol') return given === element.symbol.toLowerCase();
  return given === element.name.toLowerCase() || element.alternativeNames.includes(given);
}

export interface QuizTally {
  correct: number;
  asked: number;
  /** Right answers in a row up to now. */
  streak: number;
  bestStreak: number;
  /** Atomic numbers answered wrongly, in the order they came up. */
  missed: number[];
}

export const EMPTY_TALLY: QuizTally = {
  correct: 0,
  asked: 0,
  streak: 0,
  bestStreak: 0,
  missed: [],
};

/** The tally after one more answer. */
export function recordAnswer(
  tally: QuizTally,
  element: ChemicalElement,
  correct: boolean,
): QuizTally {
  const streak = correct ? tally.streak + 1 : 0;
  return {
    correct: tally.correct + (correct ? 1 : 0),
    asked: tally.asked + 1,
    streak,
    bestStreak: Math.max(tally.bestStreak, streak),
    missed: correct ? tally.missed : [...tally.missed, element.number],
  };
}

/* ------------------------------ app additions ------------------------------ */
/*
 * What the app's screen needs beyond the site's file: the category colours as
 * palette tones, the search's effect on the selection, the facts the detail
 * sheet lists, and the quiz round the site keeps in its component.
 */

/** A palette tone; `grey` is the neutral fill. */
export type CategoryHue = 'blue' | 'green' | 'amber' | 'red' | 'grey';

/**
 * Ten categories from the app's four tones and grey: each tone once as a soft
 * fill and once as an outline. Related categories share a tone (the reactive
 * metals red and amber, the non-metals green, the metals blue and grey). The
 * colour never works alone: the legend names each one and the sheet spells
 * the category out.
 */
export const CATEGORY_SWATCHES: Record<ElementCategory, { hue: CategoryHue; outline: boolean }> = {
  'alkali-metal': { hue: 'red', outline: false },
  'alkaline-earth-metal': { hue: 'amber', outline: false },
  'transition-metal': { hue: 'blue', outline: false },
  'post-transition-metal': { hue: 'grey', outline: false },
  metalloid: { hue: 'green', outline: true },
  'reactive-non-metal': { hue: 'green', outline: false },
  halogen: { hue: 'amber', outline: true },
  'noble-gas': { hue: 'blue', outline: true },
  lanthanide: { hue: 'red', outline: true },
  actinide: { hue: 'grey', outline: true },
};

/** The elements a search and a category leave lit, in atomic number order. */
export function elementsMatching(query: string, category: ElementCategory | null): ChemicalElement[] {
  return ELEMENTS.filter(
    (element) => matchesElementQuery(element, query) && (category === null || element.category === category),
  );
}

/**
 * The element in hand after a search, as on the site: when the selected one no
 * longer matches, the first match is picked; with no match or no search it stays.
 */
export function selectionAfterSearch(query: string, category: ElementCategory | null, selected: number): number {
  if (query.trim() === '') return selected;
  const matches = elementsMatching(query, category);
  if (matches.length === 0 || matches.some((element) => element.number === selected)) return selected;
  return matches[0].number;
}

/** The status line under the search: empty with no filter on. */
export function matchSummary(filtering: boolean, count: number): string {
  if (!filtering) return '';
  return count === 0 ? 'No element matches that' : `${count} of ${ELEMENTS.length} highlighted`;
}

/** What a screen reader says for a cell, as the site's button label. */
export function elementLabel(element: ChemicalElement): string {
  const mass = element.massNumberOnly ? 'mass number of its longest-lived isotope' : 'relative atomic mass';
  return `${element.name}, symbol ${element.symbol}, atomic number ${element.number}, ${mass} ${element.mass}, ${CATEGORY_LABELS[element.category].toLowerCase()}`;
}

/** The facts the detail panel lists, label then value. */
export function elementFacts(element: ChemicalElement): [string, string][] {
  return [
    ['Atomic number', String(element.number)],
    // A bracketed figure is a different thing, so it gets its own name.
    [element.massNumberOnly ? 'Mass number' : 'Atomic mass', formatMass(element)],
    ['Group', groupLabel(element)],
    ['Period', String(element.period)],
    ['Category', CATEGORY_LABELS[element.category]],
    ['State', STATE_LABELS[element.state]],
  ];
}

export const QUIZ_DIRECTIONS: { id: QuizDirection; label: string }[] = [
  { id: 'symbol-to-name', label: 'Symbol, name it' },
  { id: 'name-to-symbol', label: 'Name, give the symbol' },
];

/** Round lengths; Infinity is the whole scope. */
export const QUIZ_LENGTHS: { id: number; label: string }[] = [
  { id: 10, label: '10 questions' },
  { id: 20, label: '20 questions' },
  { id: Infinity, label: 'The whole set' },
];

/** The label for a round length, naming the pool size for the whole set. */
export function quizLengthLabel(length: number, scope: QuizScope): string {
  if (Number.isFinite(length)) return QUIZ_LENGTHS.find((entry) => entry.id === length)?.label ?? `${length} questions`;
  return `All ${quizPool(scope).length}`;
}

export interface QuizRound {
  questions: ChemicalElement[];
  index: number;
  tally: QuizTally;
  /** Set once the current question has been answered. */
  marked: { correct: boolean; given: string } | null;
}

export function startRound(questions: ChemicalElement[]): QuizRound {
  return { questions, index: 0, tally: EMPTY_TALLY, marked: null };
}

export function roundFinished(round: QuizRound): boolean {
  return round.index >= round.questions.length;
}

export function currentQuestion(round: QuizRound): ChemicalElement | null {
  return roundFinished(round) ? null : round.questions[round.index];
}

/**
 * The round once an answer is marked. A blank answer, a finished round or a
 * question already marked leaves it as it was.
 */
export function markRound(round: QuizRound, direction: QuizDirection, answer: string): QuizRound {
  const current = currentQuestion(round);
  if (!current || round.marked || answer.trim() === '') return round;
  const correct = checkAnswer(current, direction, answer);
  return {
    ...round,
    tally: recordAnswer(round.tally, current, correct),
    marked: { correct, given: answer.trim() },
  };
}

/** On to the next question, once this one is marked. */
export function advanceRound(round: QuizRound): QuizRound {
  if (!round.marked) return round;
  return { ...round, index: round.index + 1, marked: null };
}

/** The elements answered wrongly, in the order they came up. */
export function missedElements(tally: QuizTally): ChemicalElement[] {
  return tally.missed
    .map((number) => elementByNumber(number))
    .filter((element): element is ChemicalElement => element !== undefined);
}
