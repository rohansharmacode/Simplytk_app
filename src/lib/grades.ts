/**
 * The grades tracker: module marks, weighted year averages and the
 * classification a degree is on track for, the way UK universities count
 * it. Every application form asks for a predicted classification and most
 * students work it out on the back of an envelope the night before. This is
 * the envelope, kept.
 *
 * Copied from simplytk.com (src/lib/grades.ts), with the page's own helpers at the end.
 *
 * Pure, with the book stored as one JSON document per student
 * (grade_books.book), so the page and the tests share one set of rules.
 */

export type Classification = "first" | "upper_second" | "lower_second" | "third" | "below";

export const CLASSIFICATION_LABELS: Record<Classification, string> = {
  first: "First",
  upper_second: "2:1",
  lower_second: "2:2",
  third: "Third",
  below: "Below a Third",
};

/** The lower bound of each band, as UK universities draw them. */
export const CLASSIFICATION_FLOORS: { key: Classification; floor: number }[] = [
  { key: "first", floor: 70 },
  { key: "upper_second", floor: 60 },
  { key: "lower_second", floor: 50 },
  { key: "third", floor: 40 },
];

export function classify(average: number): Classification {
  for (const band of CLASSIFICATION_FLOORS) if (average >= band.floor) return band.key;
  return "below";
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

export interface GradeBook {
  /** The share each year contributes to the final mark, as percentages, year 1 first. */
  weights: number[];
  target: Exclude<Classification, "below">;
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
    key: "10-30-60",
    label: "10 / 30 / 60",
    weights: [10, 30, 60],
    note: "Three years, first year counts a little.",
  },
  {
    key: "0-50-50",
    label: "First year does not count",
    weights: [0, 50, 50],
    note: "Three years, final two count equally.",
  },
  {
    key: "0-40-60",
    label: "0 / 40 / 60",
    weights: [0, 40, 60],
    note: "Three years, final year weighted more.",
  },
  {
    key: "placement",
    label: "With a placement year",
    weights: [0, 40, 0, 60],
    note: "Four years, the placement year pass/fail.",
  },
  {
    key: "integrated",
    label: "Integrated master's",
    weights: [0, 20, 40, 40],
    note: "Four years, the final two weighted most.",
  },
];

export const DEFAULT_CREDITS = 15;

export function emptyBook(): GradeBook {
  return { weights: [10, 30, 60], target: "upper_second", modules: [] };
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function newModule(year: number, semester: number | null = null): Module {
  return {
    id: uid(),
    name: "",
    year,
    semester,
    credits: DEFAULT_CREDITS,
    assessments: [newAssessment("Exam", 100)],
  };
}

export function newAssessment(name = "", weight = 0): Assessment {
  return { id: uid(), name, weight, mark: null };
}

/** The weights must add to 100, give or take rounding; the message says what is off. */
export function weightsProblem(weights: number[]): string | null {
  if (weights.length === 0) return "Add at least one year.";
  if (weights.some((w) => !Number.isFinite(w) || w < 0 || w > 100)) {
    return "Each year's weight is a percentage from 0 to 100.";
  }
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (Math.abs(total - 100) > 0.5) return `The years add up to ${Math.round(total)}%, not 100%.`;
  return null;
}

/**
 * A module's average over the assessments with a mark back, weighted by
 * their share of the module and renormalised to what is in, so a module
 * with its coursework back and its exam to come shows the coursework mark.
 * Null until anything is in.
 */
export function moduleAverage(module: Pick<Module, "assessments">): number | null {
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
export function moduleProgress(module: Pick<Module, "assessments">): number {
  const total = module.assessments.reduce((sum, a) => sum + Math.max(0, a.weight), 0);
  if (total === 0) return 0;
  const done = module.assessments
    .filter((a) => a.mark !== null)
    .reduce((sum, a) => sum + Math.max(0, a.weight), 0);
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
 * The degree so far. Years without marks are left out and the remaining
 * weight renormalised, so after year 1 the number is the year 1 average.
 * "Needed" is the average over every year still to count that would land
 * exactly on the target's floor; over 100 means the target is out of
 * reach on the current marks.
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
  if (summary.average === null) return "Add a mark and the classification shows here.";
  const target = CLASSIFICATION_LABELS[book.target];
  const current = CLASSIFICATION_LABELS[summary.classification ?? "below"];
  if (summary.secured) return `${summary.average.toFixed(1)}%: a ${current}, and it is in the bag.`;
  if (summary.neededForTarget === null) return `${summary.average.toFixed(1)}%: a ${current}.`;
  const needed = summary.neededForTarget;
  if (needed <= 0)
    return `${summary.average.toFixed(1)}%: the ${target} is secure whatever comes next.`;
  if (needed > 100) {
    return `${summary.average.toFixed(1)}%: the ${target} is out of reach on these marks; on track for a ${current}.`;
  }
  const verb = needed <= summary.average ? "On track for" : "Short of";
  return `${verb} a ${target}: ${summary.average.toFixed(1)}% so far, ${Math.ceil(needed)}% needed across the rest.`;
}

/** Read a stored book back, dropping anything that does not fit. */
export function parseBook(value: unknown): GradeBook {
  const fallback = emptyBook();
  if (!value || typeof value !== "object") return fallback;
  const raw = value as Record<string, unknown>;
  const weights = Array.isArray(raw.weights)
    ? raw.weights.map((w) => (typeof w === "number" && Number.isFinite(w) ? w : 0)).slice(0, 6)
    : fallback.weights;
  const target =
    typeof raw.target === "string" && raw.target in CLASSIFICATION_LABELS && raw.target !== "below"
      ? (raw.target as GradeBook["target"])
      : fallback.target;
  const modules: Module[] = Array.isArray(raw.modules)
    ? raw.modules
        .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === "object")
        .map((m) => ({
          id: typeof m.id === "string" ? m.id : uid(),
          name: typeof m.name === "string" ? m.name.slice(0, 80) : "",
          year: typeof m.year === "number" && m.year >= 1 ? Math.floor(m.year) : 1,
          semester: m.semester === 1 || m.semester === 2 ? m.semester : null,
          credits: typeof m.credits === "number" && m.credits > 0 ? m.credits : DEFAULT_CREDITS,
          assessments: Array.isArray(m.assessments)
            ? m.assessments
                .filter((a): a is Record<string, unknown> => Boolean(a) && typeof a === "object")
                .map((a) => ({
                  id: typeof a.id === "string" ? a.id : uid(),
                  name: typeof a.name === "string" ? a.name.slice(0, 60) : "",
                  weight: typeof a.weight === "number" && Number.isFinite(a.weight) ? a.weight : 0,
                  mark:
                    typeof a.mark === "number" && Number.isFinite(a.mark)
                      ? Math.max(0, Math.min(100, a.mark))
                      : null,
                }))
            : [],
        }))
    : [];
  return { weights: weights.length > 0 ? weights : fallback.weights, target, modules };
}

// ---- The page's own helpers (simplytk.com/grades) ---------------------------------------

/** The second figure on the result card: what the target needs, or where it stands. */
export function targetStatus(book: GradeBook, summary: OverallSummary): { value: string; label: string } {
  const target = CLASSIFICATION_LABELS[book.target];
  if (summary.secured) return { value: "Secured", label: target };
  const needed = summary.neededForTarget;
  if (needed === null) return { value: "Final", label: "No years left" };
  if (needed <= 0) return { value: "Secure", label: target };
  if (needed > 100) return { value: "Out of reach", label: target };
  return { value: `${Math.ceil(needed)}%`, label: `Needed for a ${target}` };
}

/** A typed mark: empty is no mark yet, anything else is held to 0 to 100. */
export function clampMark(raw: string): number | null {
  if (raw.trim() === "") return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

/** The band's range as the page shows it: "70+", "60 to 69". */
export function bandRange(index: number): string {
  const band = CLASSIFICATION_FLOORS[index];
  return index === 0 ? `${band.floor}+` : `${band.floor} to ${CLASSIFICATION_FLOORS[index - 1].floor - 1}`;
}

/** The weighting preset a book's weights match, or "custom". */
export function presetFor(weights: readonly number[]): string {
  return WEIGHT_TEMPLATES.find((t) => t.weights.join(",") === weights.join(","))?.key ?? "custom";
}

/** Dropping the last year drops its modules too. */
export function removeLastYear(book: GradeBook): GradeBook {
  if (book.weights.length <= 1) return book;
  return { ...book, weights: book.weights.slice(0, -1), modules: book.modules.filter((m) => m.year < book.weights.length) };
}

/** "Weights total 90%" when a module's assessments do not add to 100. */
export function assessmentWeightProblem(module: Pick<Module, "assessments">): string | null {
  const total = module.assessments.reduce((sum, a) => sum + Math.max(0, a.weight), 0);
  if (module.assessments.length === 0 || Math.abs(total - 100) <= 0.5) return null;
  return `Weights total ${Math.round(total)}%`;
}
