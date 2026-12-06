/**
 * ESAT and TMUA practice questions: the shapes every bank file, the screens and
 * the tests share. Ported from simplytk.com (src/lib/admissions/types.ts); the
 * website's docs/admissions-practice.md has what the section is, the rules it
 * keeps and how to add questions. Keep the two copies in step.
 *
 * Every question is original and written for simplytk. None is taken from,
 * or presented as, a UAT-UK question.
 */

export type AdmissionsTestId = "esat" | "tmua";

export type AdmissionsModuleId =
  | "esat_maths1"
  | "esat_maths2"
  | "esat_physics"
  | "esat_chemistry"
  | "esat_biology"
  | "tmua_paper1"
  | "tmua_paper2";

export type AdmissionsDifficulty = 1 | 2 | 3 | 4 | 5;

export interface AdmissionsQuestion {
  /** Stable and unique across every bank: progress on the device is keyed by it. */
  id: string;
  /** One of the module's `topics`, spelled exactly. */
  topic: string;
  /** 1 is a warm-up; 5 is harder than most of what the test sets. */
  difficulty: AdmissionsDifficulty;
  /** Plain text. A blank line starts a new paragraph. */
  stem: string;
  /** Four to eight choices, all different. */
  options: string[];
  /** Index into `options`. */
  answer: number;
  /** The worked solution, one step per entry. */
  solution: string[];
}

export interface AdmissionsModule {
  id: AdmissionsModuleId;
  test: AdmissionsTestId;
  /** "Mathematics 1", "Paper 2". */
  name: string;
  /** "ESAT Mathematics 1", "TMUA Paper 2". */
  fullName: string;
  /** Prefix of every question id in the module's bank. */
  idPrefix: string;
  /** Questions and minutes in the test itself, as UAT-UK publishes them. */
  paperQuestions: number;
  paperMinutes: number;
  /** The content areas questions are tagged with, in specification order. */
  topics: readonly string[];
}

const AS_PURE_TOPICS = [
  "Algebra and functions",
  "Sequences and series",
  "Coordinate geometry",
  "Trigonometry",
  "Exponentials and logarithms",
  "Differentiation",
  "Integration",
  "Graphs of functions",
] as const;

export const ADMISSIONS_MODULES: readonly AdmissionsModule[] = [
  {
    id: "esat_maths1",
    test: "esat",
    name: "Mathematics 1",
    fullName: "ESAT Mathematics 1",
    idPrefix: "EM1",
    paperQuestions: 27,
    paperMinutes: 40,
    topics: ["Number", "Ratio and proportion", "Algebra", "Geometry", "Statistics", "Probability"],
  },
  {
    id: "esat_maths2",
    test: "esat",
    name: "Mathematics 2",
    fullName: "ESAT Mathematics 2",
    idPrefix: "EM2",
    paperQuestions: 27,
    paperMinutes: 40,
    topics: AS_PURE_TOPICS,
  },
  {
    id: "esat_physics",
    test: "esat",
    name: "Physics",
    fullName: "ESAT Physics",
    idPrefix: "EPH",
    paperQuestions: 27,
    paperMinutes: 40,
    topics: [
      "Electricity",
      "Magnetism",
      "Mechanics",
      "Thermal physics",
      "Matter",
      "Waves",
      "Radioactivity",
    ],
  },
  {
    id: "esat_chemistry",
    test: "esat",
    name: "Chemistry",
    fullName: "ESAT Chemistry",
    idPrefix: "ECH",
    paperQuestions: 27,
    paperMinutes: 40,
    topics: [
      "Atomic structure and the periodic table",
      "Bonding and structure",
      "Quantitative chemistry",
      "Redox and electrolysis",
      "Acids, bases and salts",
      "Rates and equilibrium",
      "Energetics",
      "Organic chemistry",
      "Analysis and separation",
    ],
  },
  {
    id: "esat_biology",
    test: "esat",
    name: "Biology",
    fullName: "ESAT Biology",
    idPrefix: "EBI",
    paperQuestions: 27,
    paperMinutes: 40,
    topics: [
      "Cells",
      "Movement across membranes",
      "Cell division",
      "Inheritance",
      "DNA and gene technologies",
      "Variation and evolution",
      "Enzymes",
      "Animal physiology",
      "Plant physiology",
      "Ecosystems",
    ],
  },
  {
    id: "tmua_paper1",
    test: "tmua",
    name: "Paper 1",
    fullName: "TMUA Paper 1",
    idPrefix: "TP1",
    paperQuestions: 20,
    paperMinutes: 75,
    topics: AS_PURE_TOPICS,
  },
  {
    id: "tmua_paper2",
    test: "tmua",
    name: "Paper 2",
    fullName: "TMUA Paper 2",
    idPrefix: "TP2",
    paperQuestions: 20,
    paperMinutes: 75,
    topics: [
      "Logic of arguments",
      "Proof and counterexample",
      "Errors in arguments",
      "Reasoning with algebra",
      "Reasoning with functions and graphs",
      "Reasoning with sequences and number",
    ],
  },
];

export const ADMISSIONS_TEST_NAMES: Readonly<Record<AdmissionsTestId, string>> = {
  esat: "ESAT",
  tmua: "TMUA",
};

export function admissionsModule(id: AdmissionsModuleId): AdmissionsModule {
  const found = ADMISSIONS_MODULES.find((module) => module.id === id);
  if (!found) throw new Error(`Unknown admissions module: ${id}`);
  return found;
}

export function isAdmissionsModuleId(value: unknown): value is AdmissionsModuleId {
  return typeof value === "string" && ADMISSIONS_MODULES.some((module) => module.id === value);
}

export function modulesForTest(test: AdmissionsTestId): AdmissionsModule[] {
  return ADMISSIONS_MODULES.filter((module) => module.test === test);
}
