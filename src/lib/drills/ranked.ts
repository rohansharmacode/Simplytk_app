import type { FractionQuestion } from './fast-fractions';
import type { MathsQuestion, Operation } from './mental-maths';

/**
 * App drill runs on simplytk.com (docs/native-app-api.md in the site's repo, "Drills").
 * A signed-in run is posted to /api/app/drills/score and saved exactly as the drill page
 * saves it, so it counts for the boards, the league, clans, quests and open 1v1s.
 *
 * Two kinds of drill:
 * - verified ones (Mental Maths, Fast Fractions, ...) have their problems issued by the
 *   site in a session, and the site recomputes the score from the answers. The app must
 *   play those problems, not its own.
 * - the rest send the score, which the site checks against the game's range.
 *
 * The local best (src/lib/best-scores.ts) is always kept too, for a run played signed out
 * or offline.
 */

/** The site's game key for each native drill that saves its runs there. */
export const SITE_GAMES = {
  // Verified: played on the problems of a session.
  'mental-maths': 'mental_maths',
  'fast-fractions': 'fast_fractions',
  // Score only.
  arrows: 'arrows',
  'reaction-time': 'reaction_time',
  'sequence-memory': 'sequence_memory',
  'visual-memory': 'visual_memory',
  'chimp-test': 'chimp_test',
  'dice-markets': 'dice_markets',
  'card-markets': 'card_markets',
  'make-market': 'make_market',
  fermi: 'fermi',
  'case-maths': 'case_maths',
  'case-exhibits': 'case_exhibits',
  // Verified, on its own screen (src/app/tmua-logic.tsx).
  'tmua-logic': 'tmua_logic',
} as const;

export type SiteGameSlug = keyof typeof SITE_GAMES;

/** The site's clock for Fast Fractions: only a run of this length is the site's game. */
export const FAST_FRACTIONS_SITE_SECONDS = 120;

/** What POST /api/app/drills/session asks for. */
export type DrillSessionRequest = {
  game: string;
  durationSeconds?: number;
  operations?: string[];
  /** 25 or 50: a run on the longer clock, verified on it and never ranked. */
  extraTime?: number;
};

export type DrillSession = { sessionId: string; problems: unknown[] };

/** One answer event, as the site's timed drills send them: problem index, answer, ms since start. */
export type DrillAnswer = { i: number; a: string; t: number };

/** What POST /api/app/drills/score answers. */
export type DrillScoreSaved = {
  /** The board's best. */
  best: number;
  /** What the site counted for this run (recomputed from the answers on a verified drill). */
  scored: number;
  /** True when the run did not post: kept as practice, or with `overLimit` not saved at all. */
  unranked: boolean;
  improved?: boolean;
  /** Today's free runs on the drill were already played (here, on the site or another phone). */
  overLimit?: boolean;
  /** Set when the run was played with extra time: saved on its session, never on the board. */
  extraTime?: number;
  /**
   * Today's runs on the drill. Each drill gives `runsPerDay` (2) free runs a day and only the
   * first ranks; `resetsAt` is the next midnight UK time. Null when the site couldn't read it.
   */
  ranked?: {
    left: number;
    capped: boolean;
    duelPending?: boolean;
    runsPerDay?: number;
    runsLeft?: number;
    resetsAt?: string;
  } | null;
};

/** A session is good on the site for six hours; one older than this is fetched again. */
export const SESSION_MAX_AGE_MS = 60 * 60 * 1000;

/** No human reads a new problem and answers faster than this (the site's MIN_ANSWER_GAP_MS). */
export const MIN_ANSWER_GAP_MS = 200;
/** Rounding and clock slack, so a recorded event never lands on the floor itself. */
export const EVENT_GAP_MARGIN_MS = 20;

/**
 * The time to record for the next answer, or null when the one before it is too recent for
 * the site to accept another. The site stops counting at two events closer than 200 ms, for
 * the rest of the run, so a drill holds such an answer back rather than record it.
 * The same rule as the site's `answerEventTime`.
 */
export function answerEventTime(answers: readonly { t: number }[], elapsedMs: number): number | null {
  const t = Math.round(elapsedMs);
  const lastT = answers.length > 0 ? answers[answers.length - 1].t : -MIN_ANSWER_GAP_MS;
  return t < lastT + MIN_ANSWER_GAP_MS + EVENT_GAP_MARGIN_MS ? null : t;
}

/** How long to wait before an answer held back by `answerEventTime` can be recorded. */
export function answerWaitMs(answers: readonly { t: number }[], elapsedMs: number): number {
  if (answers.length === 0) return 0;
  const earliest = answers[answers.length - 1].t + MIN_ANSWER_GAP_MS + EVENT_GAP_MARGIN_MS;
  return Math.max(0, Math.ceil(earliest - elapsedMs));
}

/**
 * One run's answers for the site, against the session it plays (none for a practice run,
 * when every answer is taken and nothing is kept). `record` refuses an answer that came too
 * soon after the last; the drill then ignores that tap, as the site's pages do.
 */
export function createRunLog(session: DrillSession | null, startedAt: number) {
  const answers: DrillAnswer[] = [];
  return {
    session,
    record(index: number, value: string, now: number = Date.now()): boolean {
      if (!session) return true;
      const t = answerEventTime(answers, now - startedAt);
      if (t === null) return false;
      answers.push({ i: index, a: value, t });
      return true;
    },
    waitMs(now: number = Date.now()): number {
      return answerWaitMs(answers, now - startedAt);
    },
    answers(): DrillAnswer[] {
      return answers.slice();
    },
  };
}

export type RunLog = ReturnType<typeof createRunLog>;

const SITE_OPERATIONS: Record<string, Operation> = { '+': '+', '-': '−', x: '×', '/': '÷' };

/** A Mental Maths problem the site issued (`{ text: "12 x 7", answer: 84 }`), as the app draws it. */
export function mathsFromSite(problem: unknown): MathsQuestion | null {
  if (!problem || typeof problem !== 'object') return null;
  const { text, answer } = problem as { text?: unknown; answer?: unknown };
  if (typeof text !== 'string' || typeof answer !== 'number' || !Number.isFinite(answer)) return null;
  const match = /^\s*(\d+)\s*([-+x/])\s*(\d+)\s*$/.exec(text);
  if (!match) return null;
  return { left: Number(match[1]), op: SITE_OPERATIONS[match[2]], right: Number(match[3]), answer };
}

/** True when a picked decimal is the fraction to three places, as the site marks it. */
export function fractionOptionMatches(option: string, numerator: number, denominator: number): boolean {
  const value = Number(option);
  if (!Number.isFinite(value) || denominator === 0) return false;
  return Math.abs(Math.round(value * 1000) / 1000 - Math.round((numerator / denominator) * 1000) / 1000) < 1e-9;
}

/** A Fast Fractions problem the site issued, with its five options, as the app draws it. */
export function fractionFromSite(problem: unknown): FractionQuestion | null {
  if (!problem || typeof problem !== 'object') return null;
  const { numerator, denominator, options } = problem as { numerator?: unknown; denominator?: unknown; options?: unknown };
  if (typeof numerator !== 'number' || typeof denominator !== 'number' || denominator <= 0) return null;
  if (!Array.isArray(options) || options.length < 2 || !options.every((o) => typeof o === 'string')) return null;
  const answerIndex = (options as string[]).findIndex((o) => fractionOptionMatches(o, numerator, denominator));
  if (answerIndex < 0) return null;
  return { numerator, denominator, options: [...(options as string[])], answerIndex };
}

/** The answer the site marks for a pick: what was picked, or this for a skip. */
export const SKIP_ANSWER = '!skip';

/** Whether a session problem is a whole TMUA Logic item, with its answer among its options. */
export function isTmuaItem(problem: unknown): boolean {
  if (!problem || typeof problem !== 'object') return false;
  const item = problem as Record<string, unknown>;
  const strings = (value: unknown) => Array.isArray(value) && value.every((entry) => typeof entry === 'string');
  return (
    typeof item.question === 'string' &&
    typeof item.answer === 'string' &&
    typeof item.explanation === 'string' &&
    typeof item.topic === 'string' &&
    typeof item.tier === 'number' &&
    strings(item.context) &&
    strings(item.statements) &&
    strings(item.options) &&
    (item.options as string[]).includes(item.answer)
  );
}

/** Every problem of a session converted, or null when any one can't be drawn. */
export function sessionProblems<T>(problems: unknown[], convert: (problem: unknown) => T | null): T[] | null {
  if (!Array.isArray(problems) || problems.length === 0) return null;
  const out: T[] = [];
  for (const problem of problems) {
    const converted = convert(problem);
    if (!converted) return null;
    out.push(converted);
  }
  return out;
}

/** The line under a result once the site has saved the run. */
export function savedLine(saved: DrillScoreSaved, format: (score: number) => string = String): string {
  if (saved.extraTime) {
    return `Saved on simplytk.com (${format(saved.scored)}). Runs with extra time are kept apart and don’t rank.`;
  }
  if (saved.overLimit) {
    return `Not saved to simplytk.com: today’s ${saved.ranked?.runsPerDay ?? 2} free runs on this drill are used. They come back at midnight UK time. Your run is kept on this phone.`;
  }
  if (saved.unranked) {
    return `Saved on simplytk.com as practice (${format(saved.scored)}): only the first run of the day on each drill ranks.`;
  }
  return saved.improved
    ? `Counted on simplytk.com: ${format(saved.scored)}, your new best on the board.`
    : `Counted on simplytk.com: ${format(saved.scored)}. Your best on the board is ${format(saved.best)}.`;
}

export const SAVING_LINE = 'Saving to simplytk.com…';
export const SIGNED_OUT_LINE = 'Saved on this phone. Sign in to count your runs on simplytk.com.';
/** A verified drill played without the site's problems (offline, or the session didn't load). */
export const OFFLINE_RUN_LINE =
  'simplytk.com couldn’t be reached before this run, so it was played on the phone’s own questions and saved here only.';
/** A length or setup the site doesn't rank. */
export const UNRANKED_SETUP_LINE = 'This setup isn’t played on simplytk.com, so the run is saved on this phone.';

/** The line when the site couldn't save the run: its reason when it gave one, kept short. */
export function failedLine(reason: string): string {
  const text = reason.trim().replace(/\s+/g, ' ') || 'something went wrong';
  const sentence = /[.!?]$/.test(text) ? text : `${text}.`;
  return `Not saved to simplytk.com: ${sentence} Your run is kept on this phone.`;
}
