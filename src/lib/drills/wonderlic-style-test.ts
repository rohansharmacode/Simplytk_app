/**
 * The Wonderlic-Style Test, as on simplytk.com/wonderlic-style-test: 50 mixed questions in
 * 12 minutes, getting harder, scored as the number right. Skip, but no going back.
 *
 * The paper, its marking and the packed leaderboard number come from the site's own
 * cognitive-sprint.ts (vendored in ./site). This file holds the run itself, the bests kept
 * on the phone and exam conditions as a phone has them: leaving the app is logged.
 */
import {
  SPRINT_QUESTIONS,
  SPRINT_SECONDS,
  buildSprint,
  packSprintScore,
  scoreSprint,
  unpackSprintScore,
  type SprintItem,
} from './site/cognitive-sprint';
import { countDepartures, type DistractionEvent } from './site/exam-conditions';

export const WONDERLIC = {
  questions: SPRINT_QUESTIONS,
  seconds: SPRINT_SECONDS,
  /** The clock turns red for the last minute. */
  lowAt: 60,
  /** The format's average, quoted on the result. */
  average: 20,
} as const;

/** mm:ss, because a bare seconds count stops reading as time past a minute. */
export function sprintClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** A fresh practice paper, as the site deals one when there's no ranked session. */
export function newSprintPaper(random: () => number = Math.random): SprintItem[] {
  return buildSprint(Math.floor(random() * 2 ** 31));
}

export type SprintRun = {
  items: SprintItem[];
  /** What was picked per question, null where it was skipped or not reached. */
  picks: (number | null)[];
  /** The question on screen. Equal to items.length once the paper is done. */
  index: number;
};

export function startSprintRun(items: SprintItem[]): SprintRun {
  return { items, picks: items.map(() => null), index: 0 };
}

/** Records a pick (or a skip, as null) for the current question and moves on. No going back. */
export function answerSprint(run: SprintRun, choice: number | null): SprintRun {
  if (run.index >= run.items.length) return run;
  const picks = [...run.picks];
  picks[run.index] = choice;
  return { ...run, picks, index: run.index + 1 };
}

export function sprintFinished(run: SprintRun): boolean {
  return run.index >= run.items.length;
}

export type SprintOutcome = {
  correct: number;
  /** Questions answered, skips not counted. */
  answered: number;
  /** The number a best is kept as: right answers first, seconds saved breaking ties. */
  packed: number;
};

export function sprintOutcome(run: SprintRun, secondsUsed: number): SprintOutcome {
  const correct = scoreSprint(run.items, run.picks);
  return {
    correct,
    answered: run.picks.filter((pick) => pick !== null).length,
    packed: packSprintScore(correct, secondsUsed, SPRINT_SECONDS),
  };
}

/** Bests are kept apart for exam-conditions runs and ordinary ones, so the gap can show. */
export function sprintBestVariant(exam: boolean): 'exam' | 'open' {
  return exam ? 'exam' : 'open';
}

/** The number right inside a stored best, or null. */
export function bestCorrect(packed: number | null): number | null {
  return packed === null ? null : unpackSprintScore(packed, SPRINT_SECONDS).correct;
}

/** One line of the answer review: the answer, and what was picked when it was wrong. */
export function reviewLine(item: SprintItem, pick: number | null): { text: string; right: boolean } {
  const right = pick !== null && pick === item.answer;
  const answer = item.options[item.answer];
  if (pick === null) return { text: `${answer} (skipped)`, right };
  return { text: right ? answer : `${answer} (you picked ${item.options[pick]})`, right };
}

/**
 * Exam conditions on a phone: there's no full screen to leave, so leaving the app is the
 * departure. Going to the background logs as the site's hidden tab; going inactive (the
 * app switcher, Control Centre) as a blur. countDepartures folds the two into one.
 */
export function appStateDeparture(next: string, msFromStart: number): DistractionEvent | null {
  const t = Math.max(0, Math.round(msFromStart));
  if (next === 'background') return { type: 'hidden', t };
  if (next === 'inactive') return { type: 'blur', t };
  return null;
}

export function departureCount(events: DistractionEvent[]): number {
  return countDepartures(events);
}

/** The banner's count while an exam run is on. */
export function departuresLabel(departures: number): string {
  if (departures === 0) return 'Never left the app';
  return `Left the app ${departures} time${departures === 1 ? '' : 's'}`;
}
