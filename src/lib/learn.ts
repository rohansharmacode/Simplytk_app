/**
 * Learn Technicals: interview technicals (IB, asset management, FICC, quant) as a path of
 * short lessons with spaced reviews, as on simplytk.com/learn.
 *
 * Pure logic, the same as the site's src/lib/learn.ts so the phone marks an answer exactly
 * as the site does: the exercise kinds, the marking, the lesson queue (a miss comes back at
 * the end), the XP, the path's lock states and the review copy. The site marks every answer
 * again before it saves anything, so nothing here decides what is stored.
 */

export type LearnTrackId = 'ib' | 'am' | 'ficc' | 'quant';

export const LEARN_TRACK_IDS: LearnTrackId[] = ['ib', 'am', 'ficc', 'quant'];

export function isLearnTrack(value: unknown): value is LearnTrackId {
  return typeof value === 'string' && (LEARN_TRACK_IDS as string[]).includes(value);
}

// ---- Exercises ---------------------------------------------------------------------------

export type ChoiceExercise = {
  kind: 'choice';
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  aside?: string;
};

export type TrueFalseExercise = {
  kind: 'truefalse';
  id: string;
  prompt: string;
  answer: boolean;
  explanation: string;
  aside?: string;
};

/** A sentence with one "___" gap and a few word tiles to fill it from. */
export type FillExercise = {
  kind: 'fill';
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  aside?: string;
};

export type NumericExercise = {
  kind: 'numeric';
  id: string;
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
  aside?: string;
};

/** Steps in the right order; shown shuffled. */
export type OrderExercise = {
  kind: 'order';
  id: string;
  prompt: string;
  steps: string[];
  explanation: string;
  aside?: string;
};

export type MatchExercise = {
  kind: 'match';
  id: string;
  prompt: string;
  pairs: [string, string][];
  explanation: string;
};

export type ClassifyExercise = {
  kind: 'classify';
  id: string;
  prompt: string;
  buckets: [string, string];
  items: { text: string; bucket: 0 | 1 }[];
  explanation: string;
};

export type Exercise =
  | ChoiceExercise
  | TrueFalseExercise
  | FillExercise
  | NumericExercise
  | OrderExercise
  | MatchExercise
  | ClassifyExercise;

export type ExerciseKind = Exercise['kind'];

export const EXERCISE_KIND_LABELS: Record<ExerciseKind, string> = {
  choice: 'Pick the answer',
  truefalse: 'True or false',
  fill: 'Fill the gap',
  numeric: 'Work it out',
  order: 'Put in order',
  match: 'Match the pairs',
  classify: 'Sort them',
};

export type ExerciseAnswer =
  | { kind: 'choice'; option: number }
  | { kind: 'truefalse'; value: boolean }
  | { kind: 'fill'; option: number }
  | { kind: 'numeric'; value: number | null }
  | { kind: 'order'; order: number[] }
  | { kind: 'match'; pairs: [number, number][] }
  | { kind: 'classify'; buckets: number[] };

/** Exact-answer tolerance: enough to forgive floating point, nothing else. */
const EXACT = 1e-9;

export function markExercise(exercise: Exercise, answer: ExerciseAnswer | null): boolean {
  if (!answer || answer.kind !== exercise.kind) return false;
  switch (exercise.kind) {
    case 'choice':
      return answer.kind === 'choice' && answer.option === exercise.answer;
    case 'truefalse':
      return answer.kind === 'truefalse' && answer.value === exercise.answer;
    case 'fill':
      return answer.kind === 'fill' && answer.option === exercise.answer;
    case 'numeric': {
      if (answer.kind !== 'numeric' || answer.value === null || !Number.isFinite(answer.value)) return false;
      return Math.abs(answer.value - exercise.answer) <= (exercise.tolerance ?? EXACT) + EXACT;
    }
    case 'order':
      return (
        answer.kind === 'order' &&
        answer.order.length === exercise.steps.length &&
        answer.order.every((step, index) => step === index)
      );
    case 'match': {
      if (answer.kind !== 'match' || answer.pairs.length !== exercise.pairs.length) return false;
      const seen = new Set<number>();
      for (const [left, right] of answer.pairs) {
        if (left !== right || seen.has(left)) return false;
        seen.add(left);
      }
      return seen.size === exercise.pairs.length;
    }
    case 'classify':
      return (
        answer.kind === 'classify' &&
        answer.buckets.length === exercise.items.length &&
        answer.buckets.every((bucket, index) => bucket === exercise.items[index].bucket)
      );
  }
}

/** True when the answer is complete enough to check. */
export function answerReady(exercise: Exercise, answer: ExerciseAnswer | null): boolean {
  if (!answer || answer.kind !== exercise.kind) return false;
  switch (answer.kind) {
    case 'numeric':
      return answer.value !== null;
    case 'order':
      return exercise.kind === 'order' && answer.order.length === exercise.steps.length;
    case 'match': {
      if (exercise.kind !== 'match') return false;
      const matched = new Set(answer.pairs.filter(([l, r]) => l === r).map(([l]) => l));
      return matched.size === exercise.pairs.length;
    }
    case 'classify':
      return answer.buckets.every((bucket) => bucket === 0 || bucket === 1);
    default:
      return true;
  }
}

export function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 10000) / 10000);
}

/** The answer as text, for the verdict after a miss and the list of misses at the end. */
export function correctAnswerText(exercise: Exercise): string {
  switch (exercise.kind) {
    case 'choice':
    case 'fill':
      return exercise.options[exercise.answer] ?? '';
    case 'truefalse':
      return exercise.answer ? 'True' : 'False';
    case 'numeric':
      return `${formatNumber(exercise.answer)}${exercise.unit ? ` ${exercise.unit}` : ''}`;
    case 'order':
      return exercise.steps.map((step, index) => `${index + 1}. ${step}`).join('\n');
    case 'match':
      return exercise.pairs.map(([left, right]) => `${left}: ${right}`).join('\n');
    case 'classify':
      return exercise.buckets
        .map(
          (bucket, index) =>
            `${bucket}: ${exercise.items
              .filter((item) => item.bucket === index)
              .map((item) => item.text)
              .join(', ')}`,
        )
        .join('\n');
  }
}

/** What a student typed in the number box: "12.5", "-3", "1,200", "40%", "$5". */
export function parseNumericInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '').replace(/%$/, '').replace(/^\$/, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** A fill prompt split around its gap. */
export function fillParts(prompt: string): { before: string; after: string } {
  const at = prompt.indexOf('___');
  if (at < 0) return { before: prompt, after: '' };
  return { before: prompt.slice(0, at), after: prompt.slice(at + 3) };
}

// ---- Shuffles ----------------------------------------------------------------------------

/** Mulberry32, so a layout is the same on the phone as on the site. */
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
 * The order to show an exercise's options, steps or pairs in: position p shows original
 * index order[p]. Seeded on the exercise id (and a salt), as on the site, so a retry shows
 * the same layout and answers always refer to the author's order.
 */
export function displayOrder(exerciseId: string, count: number, salt = ''): number[] {
  return shuffle(
    Array.from({ length: count }, (_, index) => index),
    seededRandom(hashSeed(`${exerciseId}:${salt}`)),
  );
}

// ---- The lesson queue --------------------------------------------------------------------

export type LogEntry = { exerciseId: string; answer: ExerciseAnswer | null; correct: boolean };

export type QueueState = {
  /** Exercise ids still to show, in order. */
  pending: string[];
  /** Ids answered right at least once. */
  done: string[];
  /** Ids missed at least once, first miss first. */
  missed: string[];
  /** Every answer given, in order, for the site to mark again. */
  log: LogEntry[];
};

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
  if (correct) return { ...state, pending: rest, done: [...state.done, exerciseId], log };
  const missed = state.missed.includes(exerciseId) ? state.missed : [...state.missed, exerciseId];
  return { ...state, pending: [...rest, exerciseId], missed, log };
}

export function queueFinished(state: QueueState): boolean {
  return state.pending.length === 0;
}

/** Right answers over distinct items, so a miss never moves the bar backwards. */
export function queueProgress(state: QueueState): number {
  const total = state.done.length + new Set(state.pending).size;
  return total === 0 ? 1 : state.done.length / total;
}

/** Where the player is: "3 / 10", counting a re-queued miss once. */
export function queuePosition(state: QueueState): { position: number; total: number } {
  const total = state.done.length + new Set(state.pending).size;
  return { position: Math.min(state.done.length + 1, total), total };
}

/** True when the exercise at the front has been answered wrong before: its second go. */
export function isRetry(state: QueueState): boolean {
  const current = state.pending[0];
  return !!current && state.log.some((entry) => entry.exerciseId === current);
}

// ---- Scoring ------------------------------------------------------------------------------

export type LessonOutcome = { total: number; firstTimeRight: number; attempts: number; seconds: number };

export function outcomeFromLog(log: LogEntry[], total: number, seconds: number): LessonOutcome {
  const missedOnce = new Set(log.filter((entry) => !entry.correct).map((entry) => entry.exerciseId));
  const answered = new Set(log.map((entry) => entry.exerciseId));
  const firstTimeRight = [...answered].filter((id) => !missedOnce.has(id)).length;
  return { total, firstTimeRight, attempts: log.length, seconds };
}

export function accuracy(outcome: LessonOutcome): number {
  return outcome.total === 0 ? 0 : outcome.firstTimeRight / outcome.total;
}

export const XP_PER_LESSON = 10;
export const XP_PER_FIRST_TIME_RIGHT = 1;
export const XP_PERFECT_BONUS = 5;
export const XP_REVIEW_FACTOR = 0.8;

/** The XP the site gives, shown when a save fails so the screen still has a number. */
export function xpFor(outcome: LessonOutcome, review = false): number {
  const perfect = outcome.total > 0 && outcome.firstTimeRight === outcome.total;
  const raw = XP_PER_LESSON + outcome.firstTimeRight * XP_PER_FIRST_TIME_RIGHT + (perfect ? XP_PERFECT_BONUS : 0);
  return Math.round(review ? raw * XP_REVIEW_FACTOR : raw);
}

/** The finish screen's headline, in the site's words. */
export function finishHeadline(outcome: LessonOutcome): string {
  const acc = accuracy(outcome);
  if (outcome.total > 0 && outcome.firstTimeRight === outcome.total) return 'Perfect lesson.';
  if (acc >= 0.8) return 'Lesson complete.';
  if (acc >= 0.5) return 'Done, with a few to revisit.';
  return 'Done. This one needs another pass.';
}

export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return m === 0 ? `${s}s` : `${m}m ${String(s).padStart(2, '0')}s`;
}

// ---- Progress and the path ----------------------------------------------------------------

export const MAX_LEVEL = 5;
export const LEVEL_LABELS = ['New', 'Learned', 'Familiar', 'Solid', 'Strong', 'Mastered'] as const;

export function levelLabel(level: number): string {
  return LEVEL_LABELS[Math.max(0, Math.min(MAX_LEVEL, Math.round(level)))];
}

/** When a finished lesson comes back for review, shown when nothing is due. */
export const REVIEW_GAPS = [
  { value: '1', label: 'day' },
  { value: '3', label: 'days' },
  { value: '7', label: 'days' },
  { value: '+', label: 'then longer' },
] as const;

export type LessonProgress = {
  lessonId: string;
  level: number;
  completions: number;
  lastAccuracy: number;
  lastCompletedAt: string;
  reviewDueAt: string;
  missedIds: string[];
};

export type LessonSummary = { id: string; title: string; exerciseCount: number };
export type UnitSummary = { id: string; title: string; description: string; lessons: LessonSummary[] };
export type TrackSummary = {
  id: LearnTrackId;
  label: string;
  shortLabel: string;
  description: string;
  units: UnitSummary[];
};

export type NodeState = 'locked' | 'next' | 'done' | 'due';

/**
 * The path unlocks one lesson at a time within a unit, and a unit once every lesson of the
 * one before it is done. "due" is a finished lesson whose review date has passed.
 */
export function nodeStates(track: TrackSummary, progress: Map<string, LessonProgress>, now: Date): Map<string, NodeState> {
  const states = new Map<string, NodeState>();
  let previousUnitDone = true;
  let nextAssigned = false;
  for (const unit of track.units) {
    let unitDone = true;
    for (const lesson of unit.lessons) {
      const row = progress.get(lesson.id);
      if (row && row.level > 0) {
        states.set(lesson.id, Date.parse(row.reviewDueAt) <= now.getTime() ? 'due' : 'done');
        continue;
      }
      unitDone = false;
      if (previousUnitDone && !nextAssigned) {
        states.set(lesson.id, 'next');
        nextAssigned = true;
      } else {
        states.set(lesson.id, 'locked');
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

/** "Review due", "Review tomorrow" or "Review in 5 days" for a finished lesson. */
export function dueCopy(row: LessonProgress, now: Date): string {
  const ms = Date.parse(row.reviewDueAt) - now.getTime();
  if (ms <= 0) return 'Review due';
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  return days === 1 ? 'Review tomorrow' : `Review in ${days} days`;
}

/** The line under a lesson on the path. */
export function nodeCaption(state: NodeState, lesson: LessonSummary, row: LessonProgress | undefined, now: Date): string {
  if (state === 'locked') return 'Locked';
  if (state === 'next') return `${lesson.exerciseCount} exercises`;
  if (!row) return '';
  return `${levelLabel(row.level)} · ${dueCopy(row, now)}`;
}

export type TrackStats = {
  lessonIds: string[];
  done: number;
  total: number;
  due: LessonProgress[];
  nextLessonId: string | null;
  states: Map<string, NodeState>;
};

/** What the path screen shows for one track: done of total, what is due, what is next. */
export function trackStats(track: TrackSummary, progress: Map<string, LessonProgress>, now: Date): TrackStats {
  const lessonIds = track.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
  const inTrack = new Set(lessonIds);
  const states = nodeStates(track, progress, now);
  return {
    lessonIds,
    done: lessonIds.filter((id) => (progress.get(id)?.level ?? 0) > 0).length,
    total: lessonIds.length,
    due: dueLessons(
      [...progress.values()].filter((row) => inTrack.has(row.lessonId)),
      now,
    ),
    nextLessonId: lessonIds.find((id) => states.get(id) === 'next') ?? null,
    states,
  };
}

/** A unit's lessons done, of its total. */
export function unitDone(unit: UnitSummary, progress: Map<string, LessonProgress>): number {
  return unit.lessons.filter((lesson) => (progress.get(lesson.id)?.level ?? 0) > 0).length;
}

/** The answers as the site takes them: the id and the answer, never the phone's verdict. */
export function logForSite(log: LogEntry[]): { exerciseId: string; answer: ExerciseAnswer | null }[] {
  return log.map(({ exerciseId, answer }) => ({ exerciseId, answer }));
}
