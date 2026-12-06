/**
 * The logic behind the ESAT and TMUA practice screens: choosing a set of
 * questions, timing it, marking it, and turning what a student has answered
 * into a topic-by-topic picture and a study plan. Ported from simplytk.com
 * (src/lib/admissions/practice.ts); keep the two in step.
 *
 * Pure, with the random source and the clock passed in, so the screens and the
 * tests build the same set from the same seed. Nothing here estimates a test
 * score: UAT-UK scales scores by a method no outside set of questions can
 * reproduce, so the screens never try to.
 */
import { QUESTIONS as ESAT_BIOLOGY } from "./bank/esat-biology";
import { QUESTIONS as ESAT_CHEMISTRY } from "./bank/esat-chemistry";
import { QUESTIONS as ESAT_MATHS1 } from "./bank/esat-maths1";
import { QUESTIONS as ESAT_MATHS2 } from "./bank/esat-maths2";
import { QUESTIONS as ESAT_PHYSICS } from "./bank/esat-physics";
import { QUESTIONS as TMUA_PAPER1 } from "./bank/tmua-paper1";
import { QUESTIONS as TMUA_PAPER2 } from "./bank/tmua-paper2";
import type {
  AdmissionsModule,
  AdmissionsModuleId,
  AdmissionsQuestion,
  AdmissionsTestId,
} from "./types";
import { ADMISSIONS_MODULES, isAdmissionsModuleId } from "./types";

/**
 * Every module's questions. The website loads each bank as its own chunk; the
 * app ships them in the bundle, so they are there offline and with no wait.
 */
const BANKS: Readonly<Record<AdmissionsModuleId, readonly AdmissionsQuestion[]>> = {
  esat_maths1: ESAT_MATHS1,
  esat_maths2: ESAT_MATHS2,
  esat_physics: ESAT_PHYSICS,
  esat_chemistry: ESAT_CHEMISTRY,
  esat_biology: ESAT_BIOLOGY,
  tmua_paper1: TMUA_PAPER1,
  tmua_paper2: TMUA_PAPER2,
};

/** One module's questions. */
export function admissionsBank(id: AdmissionsModuleId): readonly AdmissionsQuestion[] {
  return BANKS[id];
}

/** Every bank at once, for the study plan. */
export function allAdmissionsBanks(): Readonly<Record<AdmissionsModuleId, readonly AdmissionsQuestion[]>> {
  return BANKS;
}

// ---------------------------------------------------------------------------
// Sets
// ---------------------------------------------------------------------------

/**
 * - check: ten questions across the module's topics, to find where to start.
 * - paper: as many questions as the test's own paper, in the test's own time.
 * - hardest: the difficulty 5 questions, at the test's pace.
 */
export type AdmissionsSetKind = "check" | "paper" | "hardest";

export const ADMISSIONS_SET_KINDS: readonly AdmissionsSetKind[] = ["check", "paper", "hardest"];

export const ADMISSIONS_SET_LABELS: Readonly<Record<AdmissionsSetKind, string>> = {
  check: "Starter check",
  paper: "Paper-length set",
  hardest: "Hardest set",
};

export const STARTER_CHECK_QUESTIONS = 10;

export function isAdmissionsSetKind(value: unknown): value is AdmissionsSetKind {
  return typeof value === "string" && (ADMISSIONS_SET_KINDS as readonly string[]).includes(value);
}

/** A small seeded generator (mulberry32), so a set can be rebuilt from its seed. */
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

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * `count` questions spread across the topics: one from each topic in turn
 * until the set is full, so a short set still touches every part of the
 * specification and no topic can crowd the others out.
 */
export function spreadAcrossTopics(
  questions: readonly AdmissionsQuestion[],
  count: number,
  rand: () => number,
): AdmissionsQuestion[] {
  const byTopic = new Map<string, AdmissionsQuestion[]>();
  for (const question of shuffled(questions, rand)) {
    const list = byTopic.get(question.topic) ?? [];
    list.push(question);
    byTopic.set(question.topic, list);
  }
  const queues = shuffled([...byTopic.values()], rand);
  const picked: AdmissionsQuestion[] = [];
  while (picked.length < count && queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      const next = queue.pop();
      if (next) picked.push(next);
      if (picked.length === count) break;
    }
  }
  return shuffled(picked, rand);
}

/** The questions for one sitting of a set. The same seed gives the same set. */
export function buildAdmissionsSet(
  module: AdmissionsModule,
  questions: readonly AdmissionsQuestion[],
  kind: AdmissionsSetKind,
  seed: number,
): AdmissionsQuestion[] {
  const rand = seededRandom(seed);
  if (kind === "hardest") {
    return shuffled(
      questions.filter((question) => question.difficulty === 5),
      rand,
    );
  }
  const count = kind === "check" ? STARTER_CHECK_QUESTIONS : module.paperQuestions;
  return spreadAcrossTopics(questions, Math.min(count, questions.length), rand);
}

/** Minutes for `count` questions at the pace of the test's own paper, never under five. */
export function admissionsSetMinutes(module: AdmissionsModule, count: number): number {
  return Math.max(5, Math.round((module.paperMinutes * count) / module.paperQuestions));
}

/** "12:05", or "1:02:05" past the hour. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

// ---------------------------------------------------------------------------
// Marking
// ---------------------------------------------------------------------------

export interface TopicMark {
  topic: string;
  correct: number;
  total: number;
}

export interface SetMark {
  correct: number;
  answered: number;
  total: number;
  /** In the module's topic order, topics with no question in the set left out. */
  byTopic: TopicMark[];
}

/** `answers[i]` is the option index chosen for `questions[i]`, or null if left blank. */
export function markAdmissionsSet(
  module: AdmissionsModule,
  questions: readonly AdmissionsQuestion[],
  answers: readonly (number | null)[],
): SetMark {
  const topics = new Map<string, TopicMark>();
  let correct = 0;
  let answered = 0;
  questions.forEach((question, index) => {
    const mark = topics.get(question.topic) ?? { topic: question.topic, correct: 0, total: 0 };
    mark.total += 1;
    const chosen = answers[index] ?? null;
    if (chosen != null) answered += 1;
    if (chosen === question.answer) {
      correct += 1;
      mark.correct += 1;
    }
    topics.set(question.topic, mark);
  });
  const byTopic = module.topics.flatMap((topic) => {
    const mark = topics.get(topic);
    return mark ? [mark] : [];
  });
  return { correct, answered, total: questions.length, byTopic };
}

// ---------------------------------------------------------------------------
// Progress, kept on the device
// ---------------------------------------------------------------------------

/**
 * What is remembered about one question. The audience is sixteen and
 * seventeen, so none of this leaves the device: the website keeps it in
 * localStorage, the app in expo-sqlite's kv-store under the same key and JSON
 * shape, and neither sends it to the server.
 */
export interface QuestionRecord {
  attempts: number;
  correct: number;
  lastCorrect: boolean;
  /** Milliseconds since the epoch, of the latest attempt. */
  at: number;
}

export type AdmissionsProgress = Record<string, QuestionRecord>;

export const ADMISSIONS_PROGRESS_KEY = "simplytk.admissions.progress.v1";

export function recordAdmissionsAnswer(
  progress: AdmissionsProgress,
  questionId: string,
  correct: boolean,
  now: number,
): AdmissionsProgress {
  const previous = progress[questionId];
  return {
    ...progress,
    [questionId]: {
      attempts: (previous?.attempts ?? 0) + 1,
      correct: (previous?.correct ?? 0) + (correct ? 1 : 0),
      lastCorrect: correct,
      at: now,
    },
  };
}

/** Reads whatever is in storage and keeps only the well-formed records. */
export function parseAdmissionsProgress(raw: string | null): AdmissionsProgress {
  if (!raw) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const progress: AdmissionsProgress = {};
  for (const [id, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Partial<QuestionRecord>;
    if (
      typeof record.attempts === "number" &&
      typeof record.correct === "number" &&
      typeof record.lastCorrect === "boolean" &&
      typeof record.at === "number" &&
      record.attempts >= 1 &&
      record.correct >= 0 &&
      record.correct <= record.attempts
    ) {
      progress[id] = {
        attempts: record.attempts,
        correct: record.correct,
        lastCorrect: record.lastCorrect,
        at: record.at,
      };
    }
  }
  return progress;
}

// ---------------------------------------------------------------------------
// Topics and the study plan
// ---------------------------------------------------------------------------

/**
 * - new: nothing answered yet.
 * - weak: under half of what was tried is currently right.
 * - building: half or more, but not yet secure.
 * - secure: at least four in five right, on at least three questions (or all
 *   of them, where a topic has fewer).
 */
export type TopicStatus = "new" | "weak" | "building" | "secure";

export const TOPIC_STATUS_LABELS: Readonly<Record<TopicStatus, string>> = {
  new: "Not started",
  weak: "Weak",
  building: "Building",
  secure: "Secure",
};

export interface TopicSummary {
  moduleId: AdmissionsModuleId;
  topic: string;
  /** Questions in the bank on this topic. */
  total: number;
  /** How many of them have been answered at least once. */
  tried: number;
  /** How many of those were right on the latest attempt. */
  right: number;
  status: TopicStatus;
}

export function topicStatus(total: number, tried: number, right: number): TopicStatus {
  if (tried === 0) return "new";
  const share = right / tried;
  if (share < 0.5) return "weak";
  if (share >= 0.8 && tried >= Math.min(3, total)) return "secure";
  return "building";
}

export function summariseTopics(
  module: AdmissionsModule,
  questions: readonly AdmissionsQuestion[],
  progress: AdmissionsProgress,
): TopicSummary[] {
  return module.topics.map((topic) => {
    const inTopic = questions.filter((question) => question.topic === topic);
    const records = inTopic.flatMap((question) => {
      const record = progress[question.id];
      return record ? [record] : [];
    });
    const tried = records.length;
    const right = records.filter((record) => record.lastCorrect).length;
    return {
      moduleId: module.id,
      topic,
      total: inTopic.length,
      tried,
      right,
      status: topicStatus(inTopic.length, tried, right),
    };
  });
}

export interface PlanStep {
  moduleId: AdmissionsModuleId;
  topic: string;
  status: TopicStatus;
  /** What to do about it, in one sentence. */
  action: string;
  /** Questions on the topic not yet answered correctly. */
  remaining: number;
}

const STATUS_ORDER: Readonly<Record<TopicStatus, number>> = {
  weak: 0,
  building: 1,
  new: 2,
  secure: 3,
};

function planAction(summary: TopicSummary): string {
  const wrong = summary.tried - summary.right;
  const untried = summary.total - summary.tried;
  switch (summary.status) {
    case "weak":
      return `Re-read this part of the specification, then redo the ${wrong} you got wrong with the worked solutions open.`;
    case "building":
      return wrong > 0
        ? `Redo the ${wrong} you got wrong without looking at the solution, then try ${untried > 0 ? "the ones you have not seen" : "them again against the clock"}.`
        : `Right so far. Answer ${Math.min(untried, 3)} more to be sure of it.`;
    case "new":
      return `Not tried yet. Start with the easier questions to see where you stand.`;
    case "secure":
      return untried > 0
        ? `Secure. Keep it warm with the ${untried} you have not seen.`
        : `Secure. Come back to it in a timed set.`;
  }
}

/**
 * The topics in the order to work on them: what is weak first (the fastest
 * marks to win back), then what is half-learned, then what has not been
 * touched, with secure topics last. Within a group, the topic with the most
 * left to get right comes first.
 */
export function buildStudyPlan(summaries: readonly TopicSummary[]): PlanStep[] {
  return summaries
    .filter((summary) => summary.total > 0)
    .map((summary) => ({
      moduleId: summary.moduleId,
      topic: summary.topic,
      status: summary.status,
      action: planAction(summary),
      remaining: summary.total - summary.right,
    }))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.remaining - a.remaining ||
        a.topic.localeCompare(b.topic),
    );
}

// ---------------------------------------------------------------------------
// Links between the pages
// ---------------------------------------------------------------------------

export type QuestionFilter = "all" | "new" | "wrong";

export const QUESTION_FILTERS: readonly QuestionFilter[] = ["all", "new", "wrong"];

export const QUESTION_FILTER_LABELS: Readonly<Record<QuestionFilter, string>> = {
  all: "All questions",
  new: "Not tried yet",
  wrong: "Got wrong last time",
};

export function isQuestionFilter(value: unknown): value is QuestionFilter {
  return typeof value === "string" && (QUESTION_FILTERS as readonly string[]).includes(value);
}

export function filterQuestions(
  questions: readonly AdmissionsQuestion[],
  progress: AdmissionsProgress,
  options: { topic?: string; difficulty?: number; show?: QuestionFilter },
): AdmissionsQuestion[] {
  return questions.filter((question) => {
    if (options.topic && question.topic !== options.topic) return false;
    if (options.difficulty && question.difficulty !== options.difficulty) return false;
    const record = progress[question.id];
    if (options.show === "new" && record) return false;
    if (options.show === "wrong" && (!record || record.lastCorrect)) return false;
    return true;
  });
}

/** Which test a visitor was last working on, from a module id in the address. */
export function testOfModule(value: unknown): AdmissionsTestId | undefined {
  if (!isAdmissionsModuleId(value)) return undefined;
  return ADMISSIONS_MODULES.find((module) => module.id === value)?.test;
}
