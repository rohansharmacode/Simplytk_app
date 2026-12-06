// From the website (simplytk-mentor-hub src/lib/maven-style.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * Maven-Style Assessment: one sitting in the reported shape of the online
 * assessment Maven Securities sends for its trading programmes (spring week,
 * summer internship and graduate), four timed sections back to back.
 *
 * What is published. Maven's Emerging Talent page says applicants may sit
 * one or more online assessments depending on the programme and business
 * area, and names four: a numerical assessment "designed to understand your
 * mental maths ability" (it points candidates at Zetamac to practise under
 * timed conditions), a probability assessment ("allow yourself the full
 * time limit"), a HackerRank coding test for technology roles, and an Arctic
 * Shores task-based assessment. It publishes one example probability
 * question, with five options: an 8-sided die rolled until two 8s come up in
 * a row, expected number of rolls (72). It publishes no question counts, no
 * clocks, no answer format and no marking scheme.
 *
 * What is reported. Candidate accounts relayed by the prep sites (TraderMath,
 * QuantVault, Quantt, TradingInterview, Outcry Arcade, LeetQuant, 2024 to
 * 2026) agree on three timed tests for trading candidates: mental maths, 50
 * questions in 5 minutes, about six seconds each, no calculator or paper,
 * where older accounts describe click-to-advance multiple choice and 2026
 * accounts describe typed answers; sequences, 30 in 6 minutes, numbers and
 * letters; probability, 18 multiple choice in 30 minutes, expected value,
 * combinatorics, conditional probability and classic puzzles, with several
 * reports of minus one for a wrong answer and nothing for a blank. Reports
 * from August 2026 describe a newer version with typed answers, a shorter
 * probability block (about 20 questions in 10 minutes) and an added
 * estimation section: one unknown quantity, two minutes, an 80 percent
 * confidence interval, and the reasoning explained aloud to the proctoring
 * camera. Maven has not described the change, and the older format was
 * still being reported in late 2025, so this sitting runs the three tests at
 * the counts most accounts give and adds the estimation question at the end.
 *
 * What is ours. Every question is generated or drawn from simplytk's own
 * banks and copies nothing from the real test. The marking is our choice,
 * stated on the page: a point a question, nothing deducted on the typed
 * sections, minus one for a wrong pick on the probability section, and the
 * estimation question scores a point when the true value sits inside an
 * interval no wider than a factor of ten. See docs/maven-style-assessment.md
 * for the sources and the choices.
 *
 * No supabase imports: this module is shared by the client (the drill) and
 * the server (ranked sessions), and is unit-testable on its own.
 */

import { FERMI_QUESTIONS, type FermiQuestion } from "./fermi-bank";
import {
  generateQuestion,
  parseAnswer,
  pickKind,
  rationalEquals,
  type QuestionKind,
  type Rational,
} from "./oa-maths";
import {
  generateProbabilityProblem,
  pick,
  PROBABILITY_OPTIONS,
  randInt,
  type ProbabilityFamily,
} from "./probability-bank";
import {
  SEQUENCE_BANK,
  sequenceAnswerMatches,
  type Frac,
  type SequenceBankQuestion,
} from "./sequence-bank";

/** The ranked game key, as the session, the board and the readout know it. */
export const MAVEN_GAME_KEY = "maven_style";

/** Where the page lives, for the sign-in redirect and the links. */
export const MAVEN_PATH = "/maven-style-assessment";

/** The sections, in the order the sitting runs them. */
export const MAVEN_SECTIONS = ["maths", "sequences", "probability", "estimation"] as const;
export type MavenSection = (typeof MAVEN_SECTIONS)[number];

export interface MavenSectionSpec {
  section: MavenSection;
  label: string;
  /** Questions in the section. */
  count: number;
  /** The section's own clock, in seconds. */
  seconds: number;
  /** What a wrong answer costs: 0 or -1. A skip always scores nothing. */
  penalty: 0 | -1;
}

/**
 * The counts and clocks most candidate accounts give, section by section.
 * Maven publishes none of them.
 */
export const MAVEN_SPECS: Record<MavenSection, MavenSectionSpec> = {
  maths: { section: "maths", label: "Mental maths", count: 50, seconds: 300, penalty: 0 },
  sequences: { section: "sequences", label: "Sequences", count: 30, seconds: 360, penalty: 0 },
  probability: {
    section: "probability",
    label: "Probability",
    count: 18,
    seconds: 1800,
    penalty: -1,
  },
  estimation: { section: "estimation", label: "Estimation", count: 1, seconds: 120, penalty: 0 },
};

/** Items in a full sitting. */
export const MAVEN_ITEM_COUNT = MAVEN_SECTIONS.reduce(
  (total, section) => total + MAVEN_SPECS[section].count,
  0,
);

/**
 * The pause before each section: its brief on screen with a countdown, and
 * the section starts when the countdown ends or when you start it yourself.
 * The real one hands you each section's instructions and has you start it.
 */
export const MAVEN_BREAK_SECONDS = 30;

/**
 * The whole sitting as the player sees it: every section's clock added up,
 * plus the pause before each. The page runs the sections on their own
 * clocks and shows this as the most a sitting can take.
 */
export const MAVEN_SITTING_SECONDS = MAVEN_SECTIONS.reduce(
  (total, section) => total + MAVEN_SPECS[section].seconds + MAVEN_BREAK_SECONDS,
  0,
);

/**
 * Room on the server's clock for the items a section's clock cut off: the
 * drill records each as a skip at the server's minimum gap, so a section
 * that ends with forty items unreached stamps about nine seconds of events
 * the wall clock did not spend. Every item unreached across the sitting
 * fits inside this, and so does a 25 percent clock's rounding up section by
 * section.
 */
export const MAVEN_SKIP_ALLOWANCE_SECONDS = 25;

/** The clock the server holds a run to; the page never shows it. */
export const MAVEN_DURATION = MAVEN_SITTING_SECONDS + MAVEN_SKIP_ALLOWANCE_SECONDS;

/** A point a question, so the most a sitting can score is the item count. */
export const MAVEN_MAX_SCORE = MAVEN_ITEM_COUNT;

/** The confidence level the estimation question asks for, as reported. */
export const MAVEN_INTERVAL_CONFIDENCE = 80;

/**
 * The widest interval that still scores: the upper bound at most this many
 * times the lower one. An interval from one to a billion captures everything
 * and says nothing, so the width is the whole test.
 */
export const MAVEN_INTERVAL_MAX_RATIO = 10;

/** Separates the two bounds in an estimation answer. */
export const MAVEN_SEPARATOR = ",";

/** Letter sequences in the sequences section; the rest are number sequences. */
export const MAVEN_LETTER_COUNT = 10;

/* -------------------------------------------------------------------------
 * Items.
 * ---------------------------------------------------------------------- */

export interface MavenMathsItem {
  section: "maths";
  kind: QuestionKind;
  prompt: string;
  answer: Rational;
  /** Canonical answer text, e.g. "430", "1.21". */
  display: string;
}

export interface MavenSequenceItem {
  section: "sequences";
  /** Display strings for the shown terms. */
  terms: string[];
  /** Canonical answer text: a number ("163", "27/2048") or a letter ("K"). */
  answerText: string;
  /** The exact answer, for number sequences; letter sequences carry none. */
  answer: Frac | null;
  /** True for a letter sequence, answered with a single letter. */
  letters: boolean;
  /** Pattern family, for the review and the tests. */
  family: string;
  /** One line shown in the review afterwards. */
  explanation: string;
}

export interface MavenProbabilityItem {
  section: "probability";
  family: ProbabilityFamily;
  prompt: string;
  /** Five distinct options, ascending. */
  options: string[];
  /** Which of `options` is right. Compared as a string, so order can change. */
  answerLabel: string;
  /** One line of working, shown in the review. */
  working: string;
}

export interface MavenEstimationItem {
  section: "estimation";
  prompt: string;
  /** The accepted true value, order of magnitude. */
  answer: number;
  unit: string;
}

export type MavenItem =
  | MavenMathsItem
  | MavenSequenceItem
  | MavenProbabilityItem
  | MavenEstimationItem;

/* -------------------------------------------------------------------------
 * Mental maths.
 *
 * The 2026 accounts describe four digit additions and subtractions, two
 * digit multiplications, percentages and a few divisions, typed; the older
 * ones a percentage heavy paper. The mix leans on the whole number kinds and
 * percentages, keeps a few decimals, and leaves fractions out, because a
 * typed test has no option list to show a fraction in.
 * ---------------------------------------------------------------------- */

const MATHS_MIX: Partial<Record<QuestionKind, number>> = {
  int_add: 10,
  int_sub: 10,
  int_mul: 11,
  int_div: 6,
  percent: 10,
  decimal: 3,
};

function generateMathsItems(rand: () => number, count: number): MavenMathsItem[] {
  const items: MavenMathsItem[] = [];
  let last: QuestionKind | null = null;
  while (items.length < count) {
    let kind = pickKind(MATHS_MIX, rand);
    // Two of the same kind in a row when the mix allows otherwise: the real
    // papers switch kind deliberately, because the switch is the difficulty.
    let tries = 0;
    while (kind === last && tries < 4) {
      kind = pickKind(MATHS_MIX, rand);
      tries += 1;
    }
    // No answers below zero: a phone's numeric keypad has no minus sign, and
    // a typed paper has no option list to show the sign on.
    const question = generateQuestion(kind, rand, false);
    items.push({
      section: "maths",
      kind,
      prompt: question.prompt,
      answer: question.answer,
      display: question.display,
    });
    last = kind;
  }
  return items;
}

/* -------------------------------------------------------------------------
 * Letter sequences.
 *
 * Letters are read as alphabet positions, which is what every account of the
 * real section says. Six families, each with a rule a candidate can state in
 * a sentence, and each built so the shown terms and the answer all stay
 * inside A to Z: no wrapping, because a wrapped sequence has two readings.
 * ---------------------------------------------------------------------- */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const MAVEN_LETTER_FAMILIES = [
  "step",
  "reverse",
  "growing",
  "interleave",
  "fibonacci",
  "doubling",
] as const;
export type MavenLetterFamily = (typeof MAVEN_LETTER_FAMILIES)[number];

function letter(position: number): string {
  if (position < 0 || position >= ALPHABET.length) throw new Error("letter out of range");
  return ALPHABET[position];
}

function letterItem(
  family: MavenLetterFamily,
  positions: number[],
  explanation: string,
): MavenSequenceItem {
  const shown = positions.slice(0, -1);
  const answer = positions[positions.length - 1];
  return {
    section: "sequences",
    terms: shown.map(letter),
    answerText: letter(answer),
    answer: null,
    letters: true,
    family,
    explanation,
  };
}

/** One letter sequence of the given family, or of a random one. */
export function generateLetterSequence(
  rand: () => number,
  family: MavenLetterFamily = pick(MAVEN_LETTER_FAMILIES, rand),
): MavenSequenceItem {
  switch (family) {
    case "step": {
      // A constant step forwards: C, F, I, L, O, R.
      const step = randInt(rand, 1, 4);
      const shown = randInt(rand, 4, 5);
      const start = randInt(rand, 0, 25 - step * shown);
      const positions = Array.from({ length: shown + 1 }, (_, i) => start + i * step);
      return letterItem(
        family,
        positions,
        `Each letter moves ${step} ${step === 1 ? "place" : "places"} forward in the alphabet, so ${letter(positions[shown])} is next.`,
      );
    }
    case "reverse": {
      // A constant step backwards: X, U, R, O, L.
      const step = randInt(rand, 1, 4);
      const shown = randInt(rand, 4, 5);
      const start = randInt(rand, step * shown, 25);
      const positions = Array.from({ length: shown + 1 }, (_, i) => start - i * step);
      return letterItem(
        family,
        positions,
        `Each letter moves ${step} ${step === 1 ? "place" : "places"} back in the alphabet, so ${letter(positions[shown])} is next.`,
      );
    }
    case "growing": {
      // The step grows by one each time: A, B, D, G, K, P (steps 1, 2, 3, 4, 5).
      const first = randInt(rand, 1, 2);
      const shown = 5;
      // Positions: start, start+first, start+first+(first+1), ...
      const offsets = [0];
      for (let i = 0; i < shown; i += 1) offsets.push(offsets[i] + first + i);
      const start = randInt(rand, 0, 25 - offsets[shown]);
      const positions = offsets.map((offset) => start + offset);
      return letterItem(
        family,
        positions,
        `The gap grows by one each time (${Array.from({ length: shown }, (_, i) => first + i).join(", ")}), so ${letter(positions[shown])} is next.`,
      );
    }
    case "interleave": {
      // Two tracks taking turns: A, Z, C, X, E, V (one forwards, one backwards).
      // Six positions: A1 B1 A2 B2 A3 B3, answer is B3. A draw whose gaps all
      // come out equal (A, B, C, D, E) is a plain step, and one whose tracks
      // share a letter (D, F, E, E, F) has a second reading, so both are
      // drawn again.
      let stepA = 1;
      let stepB = 1;
      let forwardB = true;
      let positions: number[] = [];
      do {
        stepA = randInt(rand, 1, 3);
        stepB = randInt(rand, 1, 3);
        forwardB = rand() < 0.4;
        const startA = randInt(rand, 0, 25 - stepA * 2);
        const startB = forwardB ? randInt(rand, 0, 25 - stepB * 2) : randInt(rand, stepB * 2, 25);
        positions = [
          startA,
          startB,
          startA + stepA,
          forwardB ? startB + stepB : startB - stepB,
          startA + stepA * 2,
          forwardB ? startB + stepB * 2 : startB - stepB * 2,
        ];
      } while (
        positions.slice(1, 5).every((p, i) => p - positions[i] === positions[1] - positions[0]) ||
        new Set(positions).size < positions.length
      );
      return letterItem(
        family,
        positions,
        `Two sequences take turns: the first, third and fifth letters move ${stepA} forward, the second and fourth move ${stepB} ${forwardB ? "forward" : "back"}, so ${letter(positions[5])} is next.`,
      );
    }
    case "fibonacci": {
      // Alphabet positions 1, 2, 3, 5, 8, 13, 21: A, B, C, E, H, M, U, or the
      // same gaps from a later start (B, C, D, F, I, N, V). Shown from the
      // start or one term in, so the answer varies.
      const offset = randInt(rand, 0, 5);
      const fromSecond = rand() < 0.5;
      const positions = (fromSecond ? [1, 2, 4, 7, 12, 20] : [0, 1, 2, 4, 7, 12, 20]).map(
        (p) => p + offset,
      );
      return letterItem(
        family,
        positions,
        offset === 0
          ? `Read as alphabet positions (${positions.map((p) => p + 1).join(", ")}), each number is the sum of the two before it, so ${letter(positions[positions.length - 1])} is next.`
          : `The gaps are 1, 1, 2, 3, 5, 8: each gap is the sum of the two before it, so ${letter(positions[positions.length - 1])} is next.`,
      );
    }
    case "doubling": {
      // The gap doubles: B, C, E, I, Q (steps 1, 2, 4, 8).
      const start = randInt(rand, 0, 10);
      const positions = [start, start + 1, start + 3, start + 7, start + 15];
      return letterItem(
        family,
        positions,
        `The gap doubles each time (1, 2, 4, 8), so ${letter(positions[4])} is next.`,
      );
    }
    default:
      throw new Error(`Unknown letter family: ${family satisfies never}`);
  }
}

/* -------------------------------------------------------------------------
 * Number sequences, from the verified bank the Sequences drill uses. The
 * real section is described as basic patterns (steady steps, doubling,
 * squares, primes), so the draw favours the warm-up and standard tiers.
 * ---------------------------------------------------------------------- */

function numberItem(question: SequenceBankQuestion): MavenSequenceItem {
  return {
    section: "sequences",
    terms: question.terms,
    answerText: question.answerText,
    answer: question.answer,
    letters: false,
    family: question.family,
    explanation: `The next term is ${question.answerText}.`,
  };
}

function drawNumberSequences(rand: () => number, count: number): MavenSequenceItem[] {
  const byTier = (difficulty: 1 | 2 | 3) =>
    SEQUENCE_BANK.filter((question) => question.difficulty === difficulty);
  const wanted: Array<[pool: SequenceBankQuestion[], n: number]> = [
    [byTier(1), Math.round(count * 0.5)],
    [byTier(2), Math.round(count * 0.35)],
  ];
  wanted.push([byTier(3), count - wanted[0][1] - wanted[1][1]]);
  const chosen: SequenceBankQuestion[] = [];
  const used = new Set<number>();
  for (const [pool, n] of wanted) {
    let taken = 0;
    let guard = 0;
    while (taken < n && guard < 1000) {
      guard += 1;
      const question = pool[Math.floor(rand() * pool.length)];
      if (!question || used.has(question.id)) continue;
      used.add(question.id);
      chosen.push(question);
      taken += 1;
    }
  }
  return chosen.map(numberItem);
}

function generateSequenceItems(rand: () => number, count: number): MavenSequenceItem[] {
  // No letter sequence twice in a sitting: the families with few variants
  // would otherwise repeat, and a repeated question is a free point.
  const letters: MavenSequenceItem[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (letters.length < Math.min(MAVEN_LETTER_COUNT, count) && guard < 500) {
    guard += 1;
    const item = generateLetterSequence(rand);
    const key = item.terms.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    letters.push(item);
  }
  const numbers = drawNumberSequences(rand, count - letters.length);
  // Shuffle the two kinds together, as the real section mixes them.
  const items = [...numbers, ...letters];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/* -------------------------------------------------------------------------
 * Probability: the generated families behind the Probability drill, ramped
 * the way that drill ramps, so a sitting opens on expected value and ends on
 * the conditional families. Each problem keeps its working for the review.
 * ---------------------------------------------------------------------- */

function generateProbabilityItems(rand: () => number, count: number): MavenProbabilityItem[] {
  return Array.from({ length: count }, (_, index) => {
    const problem = generateProbabilityProblem(index, rand);
    return {
      section: "probability",
      family: problem.family,
      prompt: problem.prompt,
      options: problem.options,
      answerLabel: problem.answerLabel,
      working: problem.working,
    };
  });
}

/* -------------------------------------------------------------------------
 * Estimation: one question from the Fermi bank.
 * ---------------------------------------------------------------------- */

function estimationItem(question: FermiQuestion): MavenEstimationItem {
  return {
    section: "estimation",
    prompt: question.prompt,
    answer: question.answer,
    unit: question.unit,
  };
}

/* -------------------------------------------------------------------------
 * The sitting.
 * ---------------------------------------------------------------------- */

/** A whole sitting, in the order the sections run. */
export function generateMavenSession(rand: () => number = Math.random): MavenItem[] {
  return [
    ...generateMathsItems(rand, MAVEN_SPECS.maths.count),
    ...generateSequenceItems(rand, MAVEN_SPECS.sequences.count),
    ...generateProbabilityItems(rand, MAVEN_SPECS.probability.count),
    ...Array.from({ length: MAVEN_SPECS.estimation.count }, () =>
      estimationItem(pick(FERMI_QUESTIONS, rand)),
    ),
  ];
}

/** Whether a value is an item this module can score. */
export function isMavenItem(value: unknown): value is MavenItem {
  const item = value as Partial<MavenItem> | null;
  if (!item || typeof item !== "object") return false;
  switch (item.section) {
    case "maths": {
      const maths = item as Partial<MavenMathsItem>;
      return (
        typeof maths.prompt === "string" &&
        typeof maths.display === "string" &&
        typeof maths.answer?.n === "number" &&
        typeof maths.answer?.d === "number"
      );
    }
    case "sequences": {
      const seq = item as Partial<MavenSequenceItem>;
      return (
        Array.isArray(seq.terms) &&
        seq.terms.every((term) => typeof term === "string") &&
        typeof seq.answerText === "string" &&
        typeof seq.letters === "boolean" &&
        (seq.letters || (typeof seq.answer?.n === "number" && typeof seq.answer?.d === "number"))
      );
    }
    case "probability": {
      const prob = item as Partial<MavenProbabilityItem>;
      return (
        typeof prob.prompt === "string" &&
        Array.isArray(prob.options) &&
        prob.options.length === PROBABILITY_OPTIONS &&
        prob.options.every((option) => typeof option === "string") &&
        typeof prob.answerLabel === "string"
      );
    }
    case "estimation": {
      const est = item as Partial<MavenEstimationItem>;
      return (
        typeof est.prompt === "string" &&
        typeof est.answer === "number" &&
        Number.isFinite(est.answer) &&
        est.answer > 0 &&
        typeof est.unit === "string"
      );
    }
    default:
      return false;
  }
}

/** Whether the server issued a sitting this page can play and score. */
export function isMavenSession(value: unknown): value is MavenItem[] {
  return (
    Array.isArray(value) &&
    value.length === MAVEN_ITEM_COUNT &&
    value.every(isMavenItem) &&
    MAVEN_SECTIONS.every(
      (section) =>
        value.filter((item) => (item as MavenItem).section === section).length ===
        MAVEN_SPECS[section].count,
    )
  );
}

/** The section an item index falls in, by the fixed order. */
export function mavenSectionAt(index: number): MavenSection {
  let offset = 0;
  for (const section of MAVEN_SECTIONS) {
    offset += MAVEN_SPECS[section].count;
    if (index < offset) return section;
  }
  return MAVEN_SECTIONS[MAVEN_SECTIONS.length - 1];
}

/** The first item index of a section. */
export function mavenSectionStart(section: MavenSection): number {
  let offset = 0;
  for (const other of MAVEN_SECTIONS) {
    if (other === section) return offset;
    offset += MAVEN_SPECS[other].count;
  }
  return offset;
}

/* -------------------------------------------------------------------------
 * Answers.
 * ---------------------------------------------------------------------- */

/**
 * Parses a typed bound of an estimate. Plain numbers, with optional commas
 * and the shorthand the interval tests accept: 2.5k, 40m, 1.2bn (or 1.2b).
 * Null when it is not a positive finite number.
 */
export function parseEstimate(raw: string): number | null {
  const text = raw.trim().toLowerCase().replace(/,/g, "").replace(/\s+/g, "");
  const match = /^(\d*\.?\d+)(k|m|bn|b)?$/.exec(text);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base) || base <= 0) return null;
  const scale = { k: 1e3, m: 1e6, b: 1e9, bn: 1e9 }[match[2] ?? ""] ?? 1;
  return base * scale;
}

/** The two bounds of an estimation answer, or null when either is unusable. */
export function parseInterval(answer: string): { low: number; high: number } | null {
  const parts = answer.split(MAVEN_SEPARATOR);
  if (parts.length !== 2) return null;
  const low = parseEstimate(parts[0]);
  const high = parseEstimate(parts[1]);
  if (low == null || high == null || high < low) return null;
  return { low, high };
}

/**
 * Writes an estimation answer the way the server reads it: the two bounds
 * as plain numbers, so a thousands separator the player typed never meets
 * the separator between them.
 */
export function intervalAnswer(low: number, high: number): string {
  return `${low}${MAVEN_SEPARATOR}${high}`;
}

/** "68,000,000 to 100,000,000" for the review, or the raw answer when it is not an interval. */
export function describeInterval(answer: string): string {
  const interval = parseInterval(answer);
  if (!interval) return answer;
  return `${formatEstimate(interval.low)} to ${formatEstimate(interval.high)}`;
}

/**
 * Whether an interval scores: the true value inside it, and the upper bound
 * no more than MAVEN_INTERVAL_MAX_RATIO times the lower one.
 */
export function intervalCaptures(item: MavenEstimationItem, answer: string): boolean {
  const interval = parseInterval(answer);
  if (!interval) return false;
  const { low, high } = interval;
  return item.answer >= low && item.answer <= high && high <= low * MAVEN_INTERVAL_MAX_RATIO;
}

/** Whether an answer to a sequence item is the next term. */
export function sequenceCorrect(item: MavenSequenceItem, answer: string): boolean {
  if (item.letters) return answer.trim().toUpperCase() === item.answerText;
  return item.answer != null && sequenceAnswerMatches(answer, item.answer);
}

/**
 * What an answer is worth: one for the right answer, the section's penalty
 * for a wrong one. The caller handles skips, which never reach here.
 */
export function scoreMavenAnswer(item: MavenItem, answer: string): number {
  const penalty = MAVEN_SPECS[item.section].penalty;
  switch (item.section) {
    case "maths": {
      const parsed = parseAnswer(answer);
      return parsed && rationalEquals(parsed, item.answer) ? 1 : penalty;
    }
    case "sequences":
      return sequenceCorrect(item, answer) ? 1 : penalty;
    case "probability":
      return answer === item.answerLabel ? 1 : penalty;
    case "estimation":
      return intervalCaptures(item, answer) ? 1 : penalty;
    default:
      return 0;
  }
}

/** The answer an item wants, as text, for the review. */
export function mavenAnswerText(item: MavenItem): string {
  switch (item.section) {
    case "maths":
      return item.display;
    case "sequences":
      return item.answerText;
    case "probability":
      return item.answerLabel;
    case "estimation":
      return `about ${formatEstimate(item.answer)} ${item.unit}`;
    default:
      return "";
  }
}

/** "68,000,000" for a big estimate, "310" for a small one. */
export function formatEstimate(value: number): string {
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(value);
}

/** The terms of a sequence item as one line. */
export function sequencePromptText(item: MavenSequenceItem): string {
  return `${item.terms.join(", ")}, ?`;
}

/* -------------------------------------------------------------------------
 * Section tallies, shared by the drill and the readout.
 * ---------------------------------------------------------------------- */

export interface MavenSectionTally {
  points: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Items reached before the section's clock ran out. */
  answered: number;
  seconds: number;
}

export function emptyMavenTally(): MavenSectionTally {
  return { points: 0, correct: 0, wrong: 0, skipped: 0, answered: 0, seconds: 0 };
}

/** What a sitting scores: every section's points, the probability one floored at zero. */
export function totalMavenScore(tallies: Record<MavenSection, MavenSectionTally>): number {
  return MAVEN_SECTIONS.reduce((total, section) => total + Math.max(0, tallies[section].points), 0);
}

/**
 * A line a tally can be read as: "41 of 50, 3 wrong, 2 skipped" on the
 * typed sections, with the deduction named on the probability section.
 */
export function describeMavenTally(section: MavenSection, tally: MavenSectionTally): string {
  const spec = MAVEN_SPECS[section];
  // The probability section can go below zero and counts as zero.
  const parts = [`${Math.max(0, tally.points)} of ${spec.count}`];
  if (tally.wrong > 0) {
    parts.push(
      section === "estimation"
        ? "missed"
        : `${tally.wrong} wrong${spec.penalty < 0 ? ", deducted" : ""}`,
    );
  }
  if (tally.skipped > 0) parts.push(`${tally.skipped} skipped`);
  const unreached = spec.count - tally.answered;
  if (unreached > 0) parts.push(`${unreached} not reached`);
  return parts.join(", ");
}
