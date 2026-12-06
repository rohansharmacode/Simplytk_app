/**
 * Copied from simplytk.com (src/lib/learn.ts) so the app marks, schedules and scores a
 * lesson exactly as the site does. Keep the two in step.
 *
 * The technicals learning path: a Duolingo-shaped course for IB, asset
 * management, FICC and quant technicals.
 *
 * Pure module. The content lives in src/lib/learn-bank/*, the engagement
 * plumbing in learn.functions.ts, the pages under /learn. Everything here
 * (the exercise types, the marking, the lesson queue, the XP, the review
 * schedule) runs the same in the browser and on the server, and is tested
 * without a database.
 *
 * The parameters follow docs/technicals-learning-research.md: short lessons
 * of mixed exercise types, a mistake re-queued to the end of the same lesson,
 * no hearts, mastery by level with an expanding review schedule.
 */

export type LearnTrackId = "ib" | "am" | "ficc" | "quant";

export const LEARN_TRACK_IDS: LearnTrackId[] = ["ib", "am", "ficc", "quant"];

/* ---------- exercises ---------- */

/** Pick one answer from up to four. */
export interface ChoiceExercise {
  kind: "choice";
  id: string;
  prompt: string;
  /** Two to four; the correct one is `answer`. Shuffled on display. */
  options: string[];
  answer: number;
  explanation: string;
  /** Optional formula or figure shown with the prompt. */
  aside?: string;
}

/** A statement to judge. */
export interface TrueFalseExercise {
  kind: "truefalse";
  id: string;
  prompt: string;
  answer: boolean;
  explanation: string;
  aside?: string;
}

/** A sentence with one gap and a small word bank to fill it from. */
export interface FillExercise {
  kind: "fill";
  id: string;
  /** Contains exactly one "___" where the answer goes. */
  prompt: string;
  /** Two to four tiles; the right one is `answer`. */
  options: string[];
  answer: number;
  explanation: string;
  aside?: string;
}

/** A number to type, marked within a tolerance. */
export interface NumericExercise {
  kind: "numeric";
  id: string;
  prompt: string;
  answer: number;
  /** Absolute tolerance; defaults to a hair above zero for exact answers. */
  tolerance?: number;
  /** Shown after the input, e.g. "%" or "x". */
  unit?: string;
  explanation: string;
  aside?: string;
}

/** Steps to put in order by tapping them in sequence. */
export interface OrderExercise {
  kind: "order";
  id: string;
  prompt: string;
  /** In the correct order; shuffled on display. */
  steps: string[];
  explanation: string;
  aside?: string;
}

/** Pairs to match, left to right. */
export interface MatchExercise {
  kind: "match";
  id: string;
  prompt: string;
  /** Three to five pairs; both columns are shuffled on display. */
  pairs: Array<[string, string]>;
  explanation: string;
}

/** Items to sort into one of two buckets. */
export interface ClassifyExercise {
  kind: "classify";
  id: string;
  prompt: string;
  buckets: [string, string];
  /** Each item with the index of its bucket. */
  items: Array<{ text: string; bucket: 0 | 1 }>;
  explanation: string;
}

export type Exercise =
  | ChoiceExercise
  | TrueFalseExercise
  | FillExercise
  | NumericExercise
  | OrderExercise
  | MatchExercise
  | ClassifyExercise;

export type ExerciseKind = Exercise["kind"];

export const EXERCISE_KIND_LABELS: Record<ExerciseKind, string> = {
  choice: "Pick the answer",
  truefalse: "True or false",
  fill: "Fill the gap",
  numeric: "Work it out",
  order: "Put in order",
  match: "Match the pairs",
  classify: "Sort them",
};

/* ---------- answers ---------- */

/**
 * What the student submitted, in the shape the exercise kind needs. The
 * client marks these for instant feedback; the server marks them again
 * from the same bank before awarding anything.
 */
export type ExerciseAnswer =
  | { kind: "choice"; option: number }
  | { kind: "truefalse"; value: boolean }
  | { kind: "fill"; option: number }
  | { kind: "numeric"; value: number | null }
  | { kind: "order"; order: number[] }
  | { kind: "match"; pairs: Array<[number, number]> }
  | { kind: "classify"; buckets: number[] };

/** Exact-answer tolerance: enough to forgive floating point, nothing else. */
const EXACT = 1e-9;

/**
 * True when the answer has the shape its kind promises. The server takes
 * answers straight off the wire, so the marker checks shape before it
 * touches anything; a malformed answer is simply wrong.
 */
export function isWellFormedAnswer(answer: unknown): answer is ExerciseAnswer {
  if (!answer || typeof answer !== "object") return false;
  const a = answer as Record<string, unknown>;
  const isIndex = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
  switch (a.kind) {
    case "choice":
    case "fill":
      return isIndex(a.option);
    case "truefalse":
      return typeof a.value === "boolean";
    case "numeric":
      return a.value === null || typeof a.value === "number";
    case "order":
      return Array.isArray(a.order) && a.order.every(isIndex);
    case "match":
      return (
        Array.isArray(a.pairs) &&
        a.pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every(isIndex))
      );
    case "classify":
      return Array.isArray(a.buckets) && a.buckets.every((b) => Number.isInteger(b));
    default:
      return false;
  }
}

export function markExercise(exercise: Exercise, answer: ExerciseAnswer | null): boolean {
  if (!answer || !isWellFormedAnswer(answer) || answer.kind !== exercise.kind) return false;
  switch (exercise.kind) {
    case "choice":
      return answer.kind === "choice" && answer.option === exercise.answer;
    case "truefalse":
      return answer.kind === "truefalse" && answer.value === exercise.answer;
    case "fill":
      return answer.kind === "fill" && answer.option === exercise.answer;
    case "numeric": {
      if (answer.kind !== "numeric" || answer.value === null) return false;
      if (!Number.isFinite(answer.value)) return false;
      const tolerance = exercise.tolerance ?? EXACT;
      return Math.abs(answer.value - exercise.answer) <= tolerance + EXACT;
    }
    case "order": {
      if (answer.kind !== "order") return false;
      if (answer.order.length !== exercise.steps.length) return false;
      return answer.order.every((step, index) => step === index);
    }
    case "match": {
      if (answer.kind !== "match") return false;
      if (answer.pairs.length !== exercise.pairs.length) return false;
      const seen = new Set<number>();
      for (const [left, right] of answer.pairs) {
        if (left !== right || seen.has(left)) return false;
        seen.add(left);
      }
      return seen.size === exercise.pairs.length;
    }
    case "classify": {
      if (answer.kind !== "classify") return false;
      if (answer.buckets.length !== exercise.items.length) return false;
      return answer.buckets.every((bucket, index) => bucket === exercise.items[index].bucket);
    }
  }
}

/** The answer as text, for the feedback sheet after a miss. */
export function correctAnswerText(exercise: Exercise): string {
  switch (exercise.kind) {
    case "choice":
    case "fill":
      return exercise.options[exercise.answer];
    case "truefalse":
      return exercise.answer ? "True" : "False";
    case "numeric":
      return `${formatNumber(exercise.answer)}${exercise.unit ? ` ${exercise.unit}` : ""}`;
    case "order":
      return exercise.steps.map((step, index) => `${index + 1}. ${step}`).join("\n");
    case "match":
      return exercise.pairs.map(([left, right]) => `${left}: ${right}`).join("\n");
    case "classify":
      return exercise.buckets
        .map(
          (bucket, index) =>
            `${bucket}: ${exercise.items
              .filter((item) => item.bucket === index)
              .map((item) => item.text)
              .join(", ")}`,
        )
        .join("\n");
  }
}

export function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded);
}

/** Parses what a student typed into the numeric box: "12.5", "-3", "1,200", "40%". */
export function parseNumericInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, "").replace(/%$/, "").replace(/^\$/, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/* ---------- lessons, units, tracks ---------- */

export interface Lesson {
  id: string;
  title: string;
  /** A short teaching card shown before the first exercise. */
  teach: string;
  /** Two to four bullet points that the card lists as what to remember. */
  keyPoints: string[];
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  title: string;
  /** What the unit is for, in one line under the title. */
  description: string;
  lessons: Lesson[];
}

export interface Track {
  id: LearnTrackId;
  label: string;
  /** Three or four words for the switcher. */
  shortLabel: string;
  description: string;
  units: Unit[];
}

/** The path page needs the shape, never the exercises. */
export interface LessonSummary {
  id: string;
  title: string;
  exerciseCount: number;
}

export interface UnitSummary {
  id: string;
  title: string;
  description: string;
  lessons: LessonSummary[];
}

export interface TrackSummary {
  id: LearnTrackId;
  label: string;
  shortLabel: string;
  description: string;
  units: UnitSummary[];
}

export function summariseTrack(track: Track): TrackSummary {
  return {
    id: track.id,
    label: track.label,
    shortLabel: track.shortLabel,
    description: track.description,
    units: track.units.map((unit) => ({
      id: unit.id,
      title: unit.title,
      description: unit.description,
      lessons: unit.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        exerciseCount: lesson.exercises.length,
      })),
    })),
  };
}

/* ---------- the lesson queue ---------- */

/**
 * A seeded generator so a lesson's shuffle is the same on the server as in
 * the browser, and a test can pin it. Mulberry32.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A permutation of indices for presenting options, steps or pairs in a
 * shuffled order while answers are still recorded against the original
 * indices. Returned as display order: position p shows original index
 * order[p].
 */
export function displayOrder(count: number, random: () => number): number[] {
  return shuffle(
    Array.from({ length: count }, (_, index) => index),
    random,
  );
}

/**
 * Exercises come in the author's order within a lesson: the first few
 * introduce, the later ones combine. A review session instead draws from
 * several lessons, so it is shuffled. Either way the player re-queues each
 * miss at the end, so a lesson is not over until everything has been
 * answered right once (the mistake loop Duolingo uses, and the retrieval
 * evidence behind it).
 */
export interface QueueState {
  /** Exercise ids still to be shown, in order. */
  pending: string[];
  /** Every id answered right at least once. */
  done: string[];
  /** Ids missed at least once, first miss first. */
  missed: string[];
  /** Every answer given, in order, for the server to re-mark. */
  log: Array<{ exerciseId: string; answer: ExerciseAnswer | null; correct: boolean }>;
}

export function startQueue(exerciseIds: string[]): QueueState {
  return { pending: [...exerciseIds], done: [], missed: [], log: [] };
}

/** Records an answer and moves on; a miss goes back to the end of the queue. */
export function advanceQueue(
  state: QueueState,
  exerciseId: string,
  answer: ExerciseAnswer | null,
  correct: boolean,
): QueueState {
  if (state.pending[0] !== exerciseId) return state;
  const rest = state.pending.slice(1);
  const log = [...state.log, { exerciseId, answer, correct }];
  if (correct) {
    return { ...state, pending: rest, done: [...state.done, exerciseId], log };
  }
  const missed = state.missed.includes(exerciseId) ? state.missed : [...state.missed, exerciseId];
  return { ...state, pending: [...rest, exerciseId], missed, log };
}

export function queueFinished(state: QueueState): boolean {
  return state.pending.length === 0;
}

/**
 * Progress through the bar: answered-right over the total distinct items,
 * so a miss never moves the bar backwards (it adds to the remaining work
 * instead, which the bar shows by not advancing).
 */
export function queueProgress(state: QueueState): number {
  const total = state.done.length + new Set(state.pending).size;
  if (total === 0) return 1;
  return state.done.length / total;
}

/* ---------- scoring and XP ---------- */

export interface LessonOutcome {
  /** Distinct exercises in the lesson. */
  total: number;
  /** Answered right first time. */
  firstTimeRight: number;
  /** Answers given in all, including retries. */
  attempts: number;
  /** Whole seconds spent. */
  seconds: number;
}

export function outcomeFromLog(
  log: QueueState["log"],
  total: number,
  seconds: number,
): LessonOutcome {
  const missedOnce = new Set(log.filter((entry) => !entry.correct).map((e) => e.exerciseId));
  const answered = new Set(log.map((entry) => entry.exerciseId));
  // Only exercises that appear in the log count as attempted first time.
  const firstTimeRight = [...answered].filter((id) => !missedOnce.has(id)).length;
  return { total, firstTimeRight, attempts: log.length, seconds };
}

/** First-time accuracy, 0 to 1. */
export function accuracy(outcome: LessonOutcome): number {
  if (outcome.total === 0) return 0;
  return outcome.firstTimeRight / outcome.total;
}

/**
 * XP is for showing up and for getting it right the first time, with a
 * small bonus for a clean run. The numbers are small on purpose: the
 * league counts the lesson, not the XP, and a daily XP race rewards the
 * person with the most time rather than the most learning.
 */
export const XP_PER_LESSON = 10;
export const XP_PER_FIRST_TIME_RIGHT = 1;
export const XP_PERFECT_BONUS = 5;
/** A review session is worth a little less than new material. */
export const XP_REVIEW_FACTOR = 0.8;

export function xpFor(outcome: LessonOutcome, review = false): number {
  const perfect = outcome.total > 0 && outcome.firstTimeRight === outcome.total;
  const raw =
    XP_PER_LESSON +
    outcome.firstTimeRight * XP_PER_FIRST_TIME_RIGHT +
    (perfect ? XP_PERFECT_BONUS : 0);
  return Math.round(review ? raw * XP_REVIEW_FACTOR : raw);
}

/* ---------- mastery and the review schedule ---------- */

/**
 * A lesson has a level from 0 (not started) to MAX_LEVEL. Each completion
 * at or above the pass mark raises it one; a review below the pass mark
 * drops it one. The level sets the gap until the next review, so a lesson
 * you keep getting right asks for you less and less often (expanding
 * intervals, the one schedule the spacing literature agrees on).
 */
export const MAX_LEVEL = 5;
export const PASS_MARK = 0.8;
/** Days until the next review, by the level just reached. */
export const REVIEW_INTERVAL_DAYS: Record<number, number> = {
  0: 0,
  1: 1,
  2: 3,
  3: 7,
  4: 16,
  5: 35,
};

export const LEVEL_LABELS = ["New", "Learned", "Familiar", "Solid", "Strong", "Mastered"] as const;

export function nextLevel(level: number, passed: boolean): number {
  if (passed) return Math.min(MAX_LEVEL, level + 1);
  return Math.max(1, level - 1);
}

export function reviewDueAt(level: number, completedAt: Date): Date {
  const days = REVIEW_INTERVAL_DAYS[Math.max(0, Math.min(MAX_LEVEL, level))] ?? 0;
  return new Date(completedAt.getTime() + days * 24 * 60 * 60 * 1000);
}

export interface LessonProgress {
  lessonId: string;
  level: number;
  completions: number;
  /** First-time accuracy on the latest run, 0 to 1. */
  lastAccuracy: number;
  /** ISO timestamp of the latest completion. */
  lastCompletedAt: string;
  /** ISO timestamp when a review is due. */
  reviewDueAt: string;
  /** Exercise ids missed in the latest run, for the review draw. */
  missedIds: string[];
}

export function applyCompletion(
  previous: LessonProgress | null,
  lessonId: string,
  outcome: LessonOutcome,
  missedIds: string[],
  completedAt: Date,
): LessonProgress {
  const acc = accuracy(outcome);
  const level = nextLevel(previous?.level ?? 0, acc >= PASS_MARK);
  return {
    lessonId,
    level,
    completions: (previous?.completions ?? 0) + 1,
    lastAccuracy: acc,
    lastCompletedAt: completedAt.toISOString(),
    reviewDueAt: reviewDueAt(level, completedAt).toISOString(),
    missedIds,
  };
}

/* ---------- the path ---------- */

export type NodeState = "locked" | "next" | "started" | "done" | "due";

/**
 * The path unlocks one lesson at a time within a unit, and a unit once the
 * one before it has every lesson at level 1 or more. "due" marks a finished
 * lesson whose review date has passed; it is still open to play.
 */
export function nodeStates(
  track: TrackSummary,
  progress: Map<string, LessonProgress>,
  now: Date,
): Map<string, NodeState> {
  const states = new Map<string, NodeState>();
  let previousUnitDone = true;
  let nextAssigned = false;
  for (const unit of track.units) {
    let unitDone = true;
    for (const lesson of unit.lessons) {
      const row = progress.get(lesson.id);
      if (row && row.level > 0) {
        const due = Date.parse(row.reviewDueAt) <= now.getTime();
        states.set(lesson.id, due ? "due" : "done");
        continue;
      }
      unitDone = false;
      if (previousUnitDone && !nextAssigned) {
        states.set(lesson.id, "next");
        nextAssigned = true;
      } else {
        states.set(lesson.id, "locked");
      }
    }
    previousUnitDone = previousUnitDone && unitDone;
  }
  return states;
}

/** Lessons whose review is due, soonest-overdue first. */
export function dueLessons(progress: Iterable<LessonProgress>, now: Date): LessonProgress[] {
  return [...progress]
    .filter((row) => row.level > 0 && Date.parse(row.reviewDueAt) <= now.getTime())
    .sort((a, b) => Date.parse(a.reviewDueAt) - Date.parse(b.reviewDueAt));
}

/** A review session is this many exercises, drawn from the due lessons. */
export const REVIEW_SIZE = 10;
/**
 * At most this many lessons in one review, soonest-overdue first, so each
 * lesson is judged on several items rather than on whichever single one a
 * shuffle happened to pick. The rest stay due for the next session.
 */
export const REVIEW_LESSONS_PER_SESSION = 3;

/**
 * Draws a review: the due lessons in order, an even share of the session
 * each, misses first within a lesson (the hypercorrection effect says a
 * corrected error is the best-remembered item), then shuffled.
 */
export function buildReview(
  due: LessonProgress[],
  lessonsById: Map<string, Lesson>,
  random: () => number,
): { lessonIds: string[]; exerciseIds: string[] } {
  const picked = due
    .map((row) => ({ row, lesson: lessonsById.get(row.lessonId) }))
    .filter((entry): entry is { row: LessonProgress; lesson: Lesson } => !!entry.lesson)
    .slice(0, REVIEW_LESSONS_PER_SESSION);
  if (picked.length === 0) return { lessonIds: [], exerciseIds: [] };
  // Shares that add up to the session size: the first lessons take the
  // remainder, so every lesson drawn gets at least its floor share.
  const base = Math.floor(REVIEW_SIZE / picked.length);
  const extra = REVIEW_SIZE % picked.length;
  const exerciseIds: string[] = [];
  for (const [index, { row, lesson }] of picked.entries()) {
    const share = base + (index < extra ? 1 : 0);
    const missedSet = new Set(row.missedIds);
    const missed = lesson.exercises.filter((e) => missedSet.has(e.id)).map((e) => e.id);
    const rest = lesson.exercises.filter((e) => !missedSet.has(e.id)).map((e) => e.id);
    exerciseIds.push(...[...shuffle(missed, random), ...shuffle(rest, random)].slice(0, share));
  }
  return {
    lessonIds: picked.map((entry) => entry.row.lessonId),
    exerciseIds: shuffle(exerciseIds.slice(0, REVIEW_SIZE), random),
  };
}

/* ---------- display helpers ---------- */

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

/** "Review due" copy for a finished node. */
export function dueCopy(row: LessonProgress, now: Date): string {
  const ms = Date.parse(row.reviewDueAt) - now.getTime();
  if (ms <= 0) return "Review due";
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  return days === 1 ? "Review tomorrow" : `Review in ${days} days`;
}

/** True when the answer is complete enough to check. */
export function answerReady(exercise: Exercise, answer: ExerciseAnswer | null): boolean {
  if (!answer) return false;
  switch (exercise.kind) {
    case "numeric":
      return answer.kind === "numeric" && answer.value !== null;
    case "order":
      return answer.kind === "order" && answer.order.length === exercise.steps.length;
    case "match": {
      if (answer.kind !== "match") return false;
      const matched = new Set(answer.pairs.filter(([l, r]) => l === r).map(([l]) => l));
      return matched.size === exercise.pairs.length;
    }
    case "classify":
      return (
        answer.kind === "classify" && answer.buckets.every((bucket) => bucket === 0 || bucket === 1)
      );
    default:
      return true;
  }
}
