/**
 * The grades tracker: module marks, weighted year averages and the classification a degree
 * is on track for, the way UK universities count it. A port of simplytk.com's
 * src/lib/grades.ts: the same rules and the same stored shape, so a book edited in the app
 * reads the same on the website and back (grade_books.book, one JSON document per student).
 *
 * Pure. Keep it in step with the site's file; the tests are the site's, plus a round trip.
 */

export type Classification = 'first' | 'upper_second' | 'lower_second' | 'third' | 'below';

export const CLASSIFICATION_LABELS: Record<Classification, string> = {
  first: 'First',
  upper_second: '2:1',
  lower_second: '2:2',
  third: 'Third',
  below: 'Below a Third',
};

/** The lower bound of each band, as UK universities draw them. */
export const CLASSIFICATION_FLOORS: { key: Classification; floor: number }[] = [
  { key: 'first', floor: 70 },
  { key: 'upper_second', floor: 60 },
  { key: 'lower_second', floor: 50 },
  { key: 'third', floor: 40 },
];

export function classify(average: number): Classification {
  for (const band of CLASSIFICATION_FLOORS) if (average >= band.floor) return band.key;
  return 'below';
}

export interface Assessment {
  id: string;
  name: string;
  /** Share of the module, as a percentage. */
  weight: number;
  /** The mark out of 100, or null until it is back. */
  mark: number | null;
}

export interface Module {
  id: string;
  name: string;
  /** 1-based year of the degree. */
  year: number;
  /** 1 or 2, or null for a module that runs all year. */
  semester: number | null;
  credits: number;
  assessments: Assessment[];
}

export type Target = Exclude<Classification, 'below'>;

export interface GradeBook {
  /** The share each year contributes to the final mark, as percentages, year 1 first. */
  weights: number[];
  target: Target;
  modules: Module[];
}

export interface WeightTemplate {
  key: string;
  label: string;
  weights: number[];
  note: string;
}

/** The common UK shapes. A year at 0% is counted for nothing, as a pass/fail placement year is. */
export const WEIGHT_TEMPLATES: WeightTemplate[] = [
  {
    key: '10-30-60',
    label: '10 / 30 / 60',
    weights: [10, 30, 60],
    note: 'Three years, first year counts a little.',
  },
  {
    key: '0-50-50',
    label: 'First year does not count',
    weights: [0, 50, 50],
    note: 'Three years, final two count equally.',
  },
  {
    key: '0-40-60',
    label: '0 / 40 / 60',
    weights: [0, 40, 60],
    note: 'Three years, final year weighted more.',
  },
  {
    key: 'placement',
    label: 'With a placement year',
    weights: [0, 40, 0, 60],
    note: 'Four years, the placement year pass/fail.',
  },
  {
    key: 'integrated',
    label: 'Integrated master’s',
    weights: [0, 20, 40, 40],
    note: 'Four years, the final two weighted most.',
  },
];

export const DEFAULT_CREDITS = 15;

/** The most years a degree can have, as the website allows. */
export const MAX_YEARS = 6;

/** How long the website lets a module's and an assessment's name be. */
export const MODULE_NAME_MAX = 80;
export const ASSESSMENT_NAME_MAX = 60;

export function emptyBook(): GradeBook {
  return { weights: [10, 30, 60], target: 'upper_second', modules: [] };
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function newModule(year: number, semester: number | null = null): Module {
  return {
    id: uid(),
    name: '',
    year,
    semester,
    credits: DEFAULT_CREDITS,
    assessments: [newAssessment('Exam', 100)],
  };
}

export function newAssessment(name = '', weight = 0): Assessment {
  return { id: uid(), name, weight, mark: null };
}

/** The weights must add to 100, give or take rounding; the message says what is off. */
export function weightsProblem(weights: number[]): string | null {
  if (weights.length === 0) return 'Add at least one year.';
  if (weights.some((w) => !Number.isFinite(w) || w < 0 || w > 100)) {
    return 'Each year’s weight is a percentage from 0 to 100.';
  }
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (Math.abs(total - 100) > 0.5) return `The years add up to ${Math.round(total)}%, not 100%.`;
  return null;
}

/**
 * A module's average over the assessments with a mark back, weighted by their share of the
 * module and renormalised to what is in, so a module with its coursework back and its exam
 * to come shows the coursework mark. Null until anything is in.
 */
export function moduleAverage(module: Pick<Module, 'assessments'>): number | null {
  let weight = 0;
  let total = 0;
  for (const assessment of module.assessments) {
    if (assessment.mark === null || !Number.isFinite(assessment.mark)) continue;
    const share = Math.max(0, assessment.weight);
    weight += share;
    total += share * assessment.mark;
  }
  if (weight === 0) return null;
  return total / weight;
}

/** How much of the module is in: the weights of the assessments with a mark. */
export function moduleProgress(module: Pick<Module, 'assessments'>): number {
  const total = module.assessments.reduce((sum, a) => sum + Math.max(0, a.weight), 0);
  if (total === 0) return 0;
  const done = module.assessments.filter((a) => a.mark !== null).reduce((sum, a) => sum + Math.max(0, a.weight), 0);
  return Math.min(100, Math.round((done / total) * 100));
}

/** The credit-weighted mean of the modules in a year with a mark in; null with none. */
export function yearAverage(modules: readonly Module[], year: number): number | null {
  let credits = 0;
  let total = 0;
  for (const module of modules) {
    if (module.year !== year) continue;
    const average = moduleAverage(module);
    if (average === null) continue;
    const share = Math.max(0, module.credits) || DEFAULT_CREDITS;
    credits += share;
    total += share * average;
  }
  if (credits === 0) return null;
  return total / credits;
}

export interface YearSummary {
  year: number;
  weight: number;
  average: number | null;
  modules: number;
  /** Modules with at least one mark in. */
  marked: number;
}

export function yearSummaries(book: GradeBook): YearSummary[] {
  return book.weights.map((weight, index) => {
    const year = index + 1;
    const inYear = book.modules.filter((module) => module.year === year);
    return {
      year,
      weight,
      average: yearAverage(book.modules, year),
      modules: inYear.length,
      marked: inYear.filter((module) => moduleAverage(module) !== null).length,
    };
  });
}

export interface OverallSummary {
  /** The weighted average over the years with marks, or null with none. */
  average: number | null;
  classification: Classification | null;
  /** Share of the degree's weight that has marks in it. */
  weightDone: number;
  /** The average needed across the rest to reach the target's floor; null when nothing is left or it is already secure. */
  neededForTarget: number | null;
  /** True once the target's floor is reached with no weight left. */
  secured: boolean;
}

/**
 * The degree so far. Years without marks are left out and the remaining weight
 * renormalised, so after year 1 the number is the year 1 average. "Needed" is the average
 * over every year still to count that would land exactly on the target's floor; over 100
 * means the target is out of reach on the current marks.
 */
export function overallSummary(book: GradeBook): OverallSummary {
  const years = yearSummaries(book);
  let weightDone = 0;
  let total = 0;
  for (const year of years) {
    if (year.average === null || year.weight <= 0) continue;
    weightDone += year.weight;
    total += year.weight * year.average;
  }
  const totalWeight = book.weights.reduce((sum, w) => sum + Math.max(0, w), 0) || 100;
  const average = weightDone === 0 ? null : total / weightDone;
  const remaining = totalWeight - weightDone;
  const floor = CLASSIFICATION_FLOORS.find((band) => band.key === book.target)?.floor ?? 60;
  let neededForTarget: number | null = null;
  if (average !== null && remaining > 0.5) {
    neededForTarget = (floor * totalWeight - total) / remaining;
  }
  const secured = remaining <= 0.5 && average !== null && average >= floor;
  return {
    average,
    classification: average === null ? null : classify(average),
    weightDone: Math.round((weightDone / totalWeight) * 100),
    neededForTarget,
    secured,
  };
}

/** "On track for a 2:1", "68.4% so far, 71% needed across the rest for a First". */
export function onTrackLine(book: GradeBook): string {
  const summary = overallSummary(book);
  if (summary.average === null) return 'Add a mark and the classification shows here.';
  const target = CLASSIFICATION_LABELS[book.target];
  const current = CLASSIFICATION_LABELS[summary.classification ?? 'below'];
  if (summary.secured) return `${summary.average.toFixed(1)}%: a ${current}, and it is in the bag.`;
  if (summary.neededForTarget === null) return `${summary.average.toFixed(1)}%: a ${current}.`;
  const needed = summary.neededForTarget;
  if (needed <= 0) return `${summary.average.toFixed(1)}%: the ${target} is secure whatever comes next.`;
  if (needed > 100) {
    return `${summary.average.toFixed(1)}%: the ${target} is out of reach on these marks; on track for a ${current}.`;
  }
  const verb = needed <= summary.average ? 'On track for' : 'Short of';
  return `${verb} a ${target}: ${summary.average.toFixed(1)}% so far, ${Math.ceil(needed)}% needed across the rest.`;
}

/** Read a stored book back, dropping anything that does not fit. */
export function parseBook(value: unknown): GradeBook {
  const fallback = emptyBook();
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Record<string, unknown>;
  const weights = Array.isArray(raw.weights)
    ? raw.weights.map((w) => (typeof w === 'number' && Number.isFinite(w) ? w : 0)).slice(0, MAX_YEARS)
    : fallback.weights;
  const target =
    typeof raw.target === 'string' && raw.target in CLASSIFICATION_LABELS && raw.target !== 'below'
      ? (raw.target as Target)
      : fallback.target;
  const modules: Module[] = Array.isArray(raw.modules)
    ? raw.modules
        .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
        .map((m) => ({
          id: typeof m.id === 'string' ? m.id : uid(),
          name: typeof m.name === 'string' ? m.name.slice(0, MODULE_NAME_MAX) : '',
          year: typeof m.year === 'number' && m.year >= 1 ? Math.floor(m.year) : 1,
          semester: m.semester === 1 || m.semester === 2 ? m.semester : null,
          credits: typeof m.credits === 'number' && m.credits > 0 ? m.credits : DEFAULT_CREDITS,
          assessments: Array.isArray(m.assessments)
            ? m.assessments
                .filter((a): a is Record<string, unknown> => Boolean(a) && typeof a === 'object')
                .map((a) => ({
                  id: typeof a.id === 'string' ? a.id : uid(),
                  name: typeof a.name === 'string' ? a.name.slice(0, ASSESSMENT_NAME_MAX) : '',
                  weight: typeof a.weight === 'number' && Number.isFinite(a.weight) ? a.weight : 0,
                  mark: typeof a.mark === 'number' && Number.isFinite(a.mark) ? Math.max(0, Math.min(100, a.mark)) : null,
                }))
            : [],
        }))
    : [];
  return { weights: weights.length > 0 ? weights : fallback.weights, target, modules };
}

/* What the website's page works out for its controls, kept here so it is tested too. */

/** The result card's second figure: what the target needs, or where it stands. */
export function targetStatus(book: GradeBook, summary: OverallSummary): { value: string; label: string } {
  const target = CLASSIFICATION_LABELS[book.target];
  if (summary.secured) return { value: 'Secured', label: target };
  const needed = summary.neededForTarget;
  if (needed === null) return { value: 'Final', label: 'No years left' };
  if (needed <= 0) return { value: 'Secure', label: target };
  if (needed > 100) return { value: 'Out of reach', label: target };
  return { value: `${Math.ceil(needed)}%`, label: `Needed for a ${target}` };
}

/** The template the weights match, or "custom". */
export function presetKey(weights: readonly number[]): string {
  return WEIGHT_TEMPLATES.find((t) => t.weights.join(',') === weights.join(','))?.key ?? 'custom';
}

/** Each band's range as the page prints it: "70+", "60 to 69". */
export function bandRanges(): { key: Classification; label: string; range: string }[] {
  return CLASSIFICATION_FLOORS.map((band, index) => ({
    key: band.key,
    label: CLASSIFICATION_LABELS[band.key],
    range: index === 0 ? `${band.floor}+` : `${band.floor} to ${CLASSIFICATION_FLOORS[index - 1].floor - 1}`,
  }));
}

/** A one-decimal figure, as the page shows averages; null stays null. */
export function percent(value: number | null, digits = 1): string | null {
  return value === null ? null : value.toFixed(digits);
}

/** What was typed, with a comma as the decimal point too; NaN when it is not a number. */
function readNumber(raw: string): number {
  const text = raw.trim().replace(',', '.');
  if (text === '' || text === '.') return NaN;
  return Number(text);
}

/** A typed mark: empty for none, clamped to 0 to 100, as the page's mark fields do. */
export function clampMark(raw: string): number | null {
  const value = readNumber(raw);
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

/** A typed weight or credit count: empty or nonsense reads as 0, as the page's fields do. */
export function readAmount(raw: string): number {
  const value = readNumber(raw);
  return Number.isFinite(value) ? value : 0;
}

/** Keep only what a number field can hold: digits and one decimal point. */
export function numericText(raw: string, decimals = true): string {
  const kept = raw.replace(decimals ? /[^0-9.,]/g : /[^0-9]/g, '');
  if (!decimals) return kept;
  const at = kept.search(/[.,]/);
  return at === -1 ? kept : kept.slice(0, at + 1) + kept.slice(at + 1).replace(/[.,]/g, '');
}

/* The edits the page makes, as pure functions of the book. */

export function updateModule(book: GradeBook, next: Module): GradeBook {
  return { ...book, modules: book.modules.map((m) => (m.id === next.id ? next : m)) };
}

export function removeModule(book: GradeBook, id: string): GradeBook {
  return { ...book, modules: book.modules.filter((m) => m.id !== id) };
}

export function addYear(book: GradeBook): GradeBook {
  if (book.weights.length >= MAX_YEARS) return book;
  return { ...book, weights: [...book.weights, 0] };
}

/** Drop the last year and the modules in it, as the page's minus button does. */
export function removeLastYear(book: GradeBook): GradeBook {
  if (book.weights.length <= 1) return book;
  return {
    ...book,
    weights: book.weights.slice(0, -1),
    modules: book.modules.filter((m) => m.year < book.weights.length),
  };
}

export function setWeight(book: GradeBook, index: number, weight: number): GradeBook {
  const weights = [...book.weights];
  weights[index] = weight;
  return { ...book, weights };
}

export function applyTemplate(book: GradeBook, key: string): GradeBook {
  const template = WEIGHT_TEMPLATES.find((t) => t.key === key);
  return template ? { ...book, weights: [...template.weights] } : book;
}

export function setAssessment(module: Module, id: string, patch: Partial<Assessment>): Module {
  return { ...module, assessments: module.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)) };
}

/** A new assessment takes whatever share of the module is left, as on the page. */
export function addAssessment(module: Module): Module {
  const total = assessmentWeightTotal(module);
  return { ...module, assessments: [...module.assessments, newAssessment('', Math.max(0, 100 - total))] };
}

export function removeAssessment(module: Module, id: string): Module {
  return { ...module, assessments: module.assessments.filter((a) => a.id !== id) };
}

export function assessmentWeightTotal(module: Pick<Module, 'assessments'>): number {
  return module.assessments.reduce((sum, a) => sum + Math.max(0, a.weight), 0);
}

/** True when a module's assessment weights don't come to 100%. */
export function assessmentWeightsOff(module: Pick<Module, 'assessments'>): boolean {
  return module.assessments.length > 0 && Math.abs(assessmentWeightTotal(module) - 100) > 0.5;
}

export const SEMESTERS = [
  ['1', 'S1'],
  ['2', 'S2'],
  ['year', 'All year'],
] as const;

export type SemesterKey = (typeof SEMESTERS)[number][0];

export function semesterKey(semester: number | null): SemesterKey {
  return semester === 1 ? '1' : semester === 2 ? '2' : 'year';
}

export function semesterFromKey(key: SemesterKey): number | null {
  return key === 'year' ? null : Number(key);
}

/** "15 credits · S1 · 2 assessments": a module's row under its name. */
export function moduleSubtitle(module: Module): string {
  const parts = [`${module.credits} credits`];
  if (module.semester === 1 || module.semester === 2) parts.push(`S${module.semester}`);
  if (module.assessments.length > 1) {
    parts.push(`${module.assessments.length} assessments`);
    const progress = moduleProgress(module);
    if (progress > 0 && progress < 100) parts.push(`${progress}% in`);
  }
  return parts.join(' · ');
}
