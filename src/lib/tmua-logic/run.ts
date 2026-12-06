import {
  TMUA_LOGIC_DURATION,
  TMUA_LOGIC_TOPICS,
  type TmuaLogicItem,
  type TmuaLogicTopic,
} from './items';

/**
 * One run of the TMUA Logic and Proof drill as plain state, so the screen only draws it.
 * The website's drill (src/components/tmua-logic-drill.tsx) keeps the same rules: a pick
 * shows the right answer for a moment and then moves on, Skip moves on at once, every item
 * missed or skipped is kept for the review, and the run ends when the clock runs out or the
 * last item is answered. One point per right answer, nothing off for a wrong one.
 */

/** How long the verdict stays highlighted before the next item, as on the website. */
export const REVEAL_MS = 650;

/** One item the player did not get, kept so it can be shown with its explanation. */
export type ReviewItem = {
  item: TmuaLogicItem;
  /** The option picked, or null when the item was skipped. */
  picked: string | null;
};

export type RunState = {
  items: TmuaLogicItem[];
  /** The item on screen. Equal to items.length once every item is done. */
  index: number;
  /** The option picked for the item on screen, while its verdict shows. */
  picked: string | null;
  correct: number;
  wrong: number;
  skipped: number;
  review: ReviewItem[];
};

export function startRun(items: TmuaLogicItem[]): RunState {
  return { items, index: 0, picked: null, correct: 0, wrong: 0, skipped: 0, review: [] };
}

export function currentItem(state: RunState): TmuaLogicItem | null {
  return state.items[state.index] ?? null;
}

/** Every item answered or skipped, with no verdict still showing. */
export function isRunComplete(state: RunState): boolean {
  return state.picked === null && state.index >= state.items.length;
}

/** Picks an option for the item on screen. Ignored while a verdict shows or for a non-option. */
export function pickAnswer(state: RunState, label: string): RunState {
  const item = currentItem(state);
  if (!item || state.picked !== null || !item.options.includes(label)) return state;
  if (label === item.answer) return { ...state, picked: label, correct: state.correct + 1 };
  return {
    ...state,
    picked: label,
    wrong: state.wrong + 1,
    review: [...state.review, { item, picked: label }],
  };
}

/** Skips the item on screen: counted, kept for the review, and the next one shows at once. */
export function skipItem(state: RunState): RunState {
  const item = currentItem(state);
  if (!item || state.picked !== null) return state;
  return {
    ...state,
    index: state.index + 1,
    skipped: state.skipped + 1,
    review: [...state.review, { item, picked: null }],
  };
}

/** Moves on once a verdict has shown. */
export function advance(state: RunState): RunState {
  if (state.picked === null) return state;
  return { ...state, picked: null, index: state.index + 1 };
}

/**
 * The topic a link asked the run to be weighted toward (simplytk.com/tmua-logic?focus=...),
 * or null for an ordinary run. Anything the drill cannot focus on is ignored, so a stale
 * link still starts an ordinary run.
 */
export function focusFromParam(value: unknown): TmuaLogicTopic | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || raw.length > 40) return null;
  return (TMUA_LOGIC_TOPICS as readonly string[]).includes(raw) ? (raw as TmuaLogicTopic) : null;
}

/** Reads ?exam=1 (or true), as the website does. */
export function examFromParam(value: unknown): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === true || raw === '1' || raw === 'true';
}

/* -------------------------------------------------------------------------
 * Extra time, as on the website (src/lib/extra-time.ts there).
 * ---------------------------------------------------------------------- */

/** The percentages on offer; 0 is the standard clock. */
export const EXTRA_TIME_OPTIONS = [0, 25, 50] as const;

export type ExtraTimePercent = (typeof EXTRA_TIME_OPTIONS)[number];

export function normaliseExtraTime(raw: unknown): ExtraTimePercent {
  const n = typeof raw === 'string' ? Number(raw) : raw;
  return typeof n === 'number' && (EXTRA_TIME_OPTIONS as readonly number[]).includes(n)
    ? (n as ExtraTimePercent)
    : 0;
}

/**
 * A clock with the extra time added, in whole seconds, rounded up so it is never shorter
 * than the percentage promises.
 */
export function withExtraTime(seconds: number, percent: ExtraTimePercent): number {
  if (percent === 0) return seconds;
  return Math.ceil(seconds * (1 + percent / 100) - 1e-9);
}

/** The run's clock for a setting: twenty minutes, or longer with extra time. */
export function runSeconds(percent: ExtraTimePercent): number {
  return withExtraTime(TMUA_LOGIC_DURATION, percent);
}

/** "20 min", or "25 min (25% extra time)". */
export function clockLabel(percent: ExtraTimePercent): string {
  const seconds = runSeconds(percent);
  const minutes = seconds % 60 === 0 ? `${seconds / 60} min` : formatClock(seconds);
  return percent === 0 ? minutes : `${minutes} (${percent}% extra time)`;
}

/** "19:58" for the run clock; never below 0:00. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The device-best key for a run. Exam runs and extra-time runs are kept apart from the
 * ordinary best, as the website keeps them apart from the ranked board: a longer clock or
 * an open book is not the same test.
 */
export function bestVariant(exam: boolean, percent: ExtraTimePercent): string {
  return `${exam ? 'exam' : 'open'}:${percent}`;
}

/* -------------------------------------------------------------------------
 * Exam conditions, as on the website (src/lib/exam-conditions.ts there). On a phone the
 * distraction is leaving the app: it going to the background, or being covered by the
 * notification centre or the app switcher.
 * ---------------------------------------------------------------------- */

export type DistractionType = 'hidden' | 'blur';

export type DistractionEvent = {
  type: DistractionType;
  /** Milliseconds from the start of the run. */
  t: number;
};

/** Most events kept per run; a stuck loop must not grow the log. */
export const MAX_DISTRACTION_EVENTS = 200;

/** Adds an event to a run's log, up to the cap. */
export function logDistraction(events: DistractionEvent[], event: DistractionEvent): DistractionEvent[] {
  if (events.length >= MAX_DISTRACTION_EVENTS) return events;
  return [...events, { type: event.type, t: Math.max(0, Math.round(event.t)) }];
}

/**
 * Going to the background and the blur that comes with it are one event to a person.
 * Events within a second of the last counted one are folded into it, so the count is the
 * number of times they left, not the number of callbacks that fired.
 */
export function countDepartures(events: DistractionEvent[]): number {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  let count = 0;
  let lastAt = -Infinity;
  for (const event of sorted) {
    if (event.t - lastAt <= 1000) continue;
    count += 1;
    lastAt = event.t;
  }
  return count;
}

export function departureText(departures: number): string {
  if (departures === 0) return 'You stayed on the test the whole way through.';
  if (departures === 1) return 'You left the test once. In a proctored sitting that is a flag.';
  return `You left the test ${departures} times. In a proctored sitting each one is a flag.`;
}

/** The short count on the exam banner while a run plays. */
export function departureBadge(departures: number): string {
  if (departures === 0) return 'Stayed in the app';
  return `Left the app ${departures === 1 ? 'once' : `${departures} times`}`;
}

/**
 * The sentence under an exam result: the open-book best against the closed-book best,
 * the gap an in-person retest will expose.
 */
export function examGapText(examBest: number | null, openBest: number | null): string | null {
  if (examBest == null) return null;
  if (openBest == null) {
    return `Closed-book best: ${examBest}. Play an ordinary run too and this line will show the gap between the two.`;
  }
  if (openBest <= 0) return null;
  const drop = openBest - examBest;
  if (drop <= 0) {
    return `Closed-book best ${examBest}, open-book best ${openBest}. No gap: your score holds up without help, which is what an in-person retest checks.`;
  }
  const pct = Math.round((drop / openBest) * 100);
  return `Closed-book best ${examBest} against an open-book best of ${openBest}: a ${pct}% gap. The closed-book number is the one to trust, because it is the one a retest reproduces.`;
}
