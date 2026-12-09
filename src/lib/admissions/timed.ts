import { formatClock, STARTER_CHECK_QUESTIONS, type AdmissionsSetKind, type SetMark } from './practice';
import type { AdmissionsModule, AdmissionsQuestion } from './types';

/**
 * The timed sets' wording and sums, as simplytk.com/admissions-timed and its
 * components/admissions/timed-set.tsx have them.
 */

export interface TimedSetResult {
  /** `answers[i]` is the option chosen for question i, or null if left blank. */
  answers: (number | null)[];
  /** Seconds between starting and finishing. */
  secondsUsed: number;
  /** True when the clock ran out rather than the student finishing. */
  timedOut: boolean;
}

export const SET_BLURBS: Readonly<Record<AdmissionsSetKind, string>> = {
  check: 'Every topic, quickly. Find where to start.',
  paper: "The real paper's length and pace.",
  hardest: "Only difficulty 5, at the test's pace.",
};

export const SET_RULES = [
  'No calculator or formula sheet. Paper and pen.',
  'One mark each, none off for a wrong answer. Leave nothing blank.',
  'Full window, no pause. Marks itself when time runs out.',
] as const;

/** How many questions a set of this kind would hold from this bank. */
export function setSize(module: AdmissionsModule, kind: AdmissionsSetKind, bank: readonly AdmissionsQuestion[]): number {
  if (kind === 'check') return Math.min(STARTER_CHECK_QUESTIONS, bank.length);
  if (kind === 'paper') return Math.min(module.paperQuestions, bank.length);
  return bank.filter((question) => question.difficulty === 5).length;
}

/** Seconds left on a clock that ends at `endsAt`, never below zero. */
export function secondsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

/** "Finished in 3:05 of 10:00, with 2 left blank." */
export function resultLine(result: TimedSetResult, minutes: number, mark: SetMark): string {
  const time = result.timedOut
    ? `Time ran out at ${minutes} minutes`
    : `Finished in ${formatClock(result.secondsUsed)} of ${minutes}:00`;
  return `${time}, with ${mark.total - mark.answered} left blank.`;
}

/** The topic that cost the largest share of its marks, or null when nothing was dropped. */
export function weakestTopic(mark: SetMark): string | null {
  const weakest = [...mark.byTopic]
    .filter((topic) => topic.correct < topic.total)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
  return weakest ? weakest.topic : null;
}

/** "3 left" or "All answered", for the navigator. */
export function blanksLine(answers: readonly (number | null)[]): string {
  const blank = answers.filter((answer) => answer == null).length;
  return blank === 0 ? 'All answered' : `${blank} left`;
}

/** What a finished set adds to the record: blanks say nothing about a topic, so they are left out. */
export function answersToRecord(questions: readonly AdmissionsQuestion[], answers: readonly (number | null)[]) {
  return questions.flatMap((question, index) => {
    const chosen = answers[index];
    return chosen == null ? [] : [{ questionId: question.id, correct: chosen === question.answer }];
  });
}

/** A fresh seed for each sitting, so "Sit another set" draws a different set. */
export function newSeed(now = Date.now()): number {
  return now % 2147483647;
}
