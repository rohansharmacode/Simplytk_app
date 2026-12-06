import { applyKey, MIN_GAP_MS } from '../daily/answers';
import type { SequenceProblem } from './site/oa-games';
import { bankSliceForUser, fracText, sequenceAnswerMatches, type SequenceTier } from './site/sequence-bank';
import { explainSequence } from './site/sequence-explain';

/**
 * Sequences and Sequences (Hard), as on simplytk.com/sequences: find the next term, two
 * minutes on the clock, a point for each one you clear. A wrong answer costs nothing (the
 * box waits for a fix) and a skip moves on without scoring.
 *
 * The site's practice mode draws questions at random. Here a run is a ranked-style session
 * instead (bankSliceForUser with a random seed), so normal mode opens with the site's two
 * warm-ups and ramps up, hard mode spreads the families out, and the missed review after
 * the run has the questions to show.
 */
export const SEQUENCES = {
  /** The site's TIMED_GAME_SECONDS. */
  seconds: 120,
  /** The site's human-pace floor between two answers, plus its margin. */
  minGapMs: MIN_GAP_MS + 20,
  /** The review lists at most this many missed questions, as the site does. */
  reviewLimit: 12,
} as const;

export type SequenceMode = 'normal' | 'hard';

export const SEQUENCE_MODES: Record<
  SequenceMode,
  { slug: string; tier: SequenceTier; intro: string; rules: string[]; benchmark: string }
> = {
  normal: {
    slug: 'sequences',
    tier: 'all',
    intro: 'Find the next term. 500 patterns modelled on the number-logic tests in trading and finance OAs.',
    rules: [
      'Type the next term and press enter. Whole numbers, fractions (7/10) and decimals all work.',
      'Two warm-ups, then it gets harder. Skip anything slow.',
      'A wrong answer costs nothing: fix it or skip. Your score is how many you clear.',
    ],
    benchmark: 'Strong candidates clear 10+ patterns in 120 seconds.',
  },
  hard: {
    slug: 'sequences-hard',
    tier: 'hard',
    intro: 'Only the hardest pattern families. No warm-ups.',
    rules: [
      'Type the next term and press enter. Whole numbers, fractions (7/10) and decimals all work.',
      'Expect to skip more than usual.',
      'A wrong answer costs nothing: fix it or skip. Your score is how many you clear.',
    ],
    benchmark: 'Strong candidates clear 5+ hard patterns in 120 seconds.',
  },
};

export type SequenceRun = {
  problems: SequenceProblem[];
  /** The question on screen. Equal to problems.length once the list has run out. */
  index: number;
  score: number;
  /** Indexes of the skipped questions. */
  skipped: number[];
  /** What is typed on the number pad. */
  input: string;
  /** The last submit was wrong, and nothing has been typed since. */
  wrong: boolean;
  /** When the last answer or skip was taken, to drop a double tap like the site does. */
  lastAt: number | null;
};

/** A practice session's questions: the site's ranked slice for a random player seed. */
export function practiceSequences(tier: SequenceTier, random: () => number = Math.random): SequenceProblem[] {
  const seed = `practice:${Math.floor(random() * 2 ** 32)}`;
  return bankSliceForUser(seed, 0, tier).map((q) => ({ terms: q.terms, answer: q.answer, id: q.id }));
}

export function startSequenceRun(tier: SequenceTier, random: () => number = Math.random): SequenceRun {
  return {
    problems: practiceSequences(tier, random),
    index: 0,
    score: 0,
    skipped: [],
    input: '',
    wrong: false,
    lastAt: null,
  };
}

export function currentSequence(run: SequenceRun): SequenceProblem | null {
  return run.problems[run.index] ?? null;
}

/** The run has used every question it was given (far beyond anyone in two minutes). */
export function sequencesExhausted(run: SequenceRun): boolean {
  return run.index >= run.problems.length;
}

/** The question as the site writes it. */
export function sequencePrompt(problem: SequenceProblem): string {
  return `${problem.terms.join(',  ')},  ?`;
}

/** The answer as the review writes it, like "163" or "27/2048". */
export function sequenceAnswer(problem: SequenceProblem): string {
  return fracText(problem.answer);
}

/** One key on the number pad. Typing clears the "not quite" flag. */
export function pressSequenceKey(run: SequenceRun, key: string): SequenceRun {
  return { ...run, input: applyKey(run.input, key, true), wrong: false };
}

export function canSubmitSequence(run: SequenceRun): boolean {
  return run.input !== '' && run.input !== '-' && !sequencesExhausted(run);
}

function tooSoon(run: SequenceRun, now: number): boolean {
  return run.lastAt !== null && now - run.lastAt < SEQUENCES.minGapMs;
}

function advance(run: SequenceRun, now: number, scored: boolean, skipped: boolean): SequenceRun {
  return {
    ...run,
    index: run.index + 1,
    score: run.score + (scored ? 1 : 0),
    skipped: skipped ? [...run.skipped, run.index] : run.skipped,
    input: '',
    wrong: false,
    lastAt: now,
  };
}

export type SubmitOutcome = 'right' | 'wrong' | 'ignored';

/**
 * Enter on the number pad. Right scores and moves on, wrong flags the box and waits, and a
 * right answer straight after the last one is held back (the site drops it the same way).
 */
export function submitSequence(run: SequenceRun, now: number): { run: SequenceRun; outcome: SubmitOutcome } {
  const problem = currentSequence(run);
  if (!problem || !canSubmitSequence(run)) return { run, outcome: 'ignored' };
  if (!sequenceAnswerMatches(run.input, problem.answer)) return { run: { ...run, wrong: true }, outcome: 'wrong' };
  if (tooSoon(run, now)) return { run, outcome: 'ignored' };
  return { run: advance(run, now, true, false), outcome: 'right' };
}

/** Skip: the next question, no point. A second skip inside the human-pace floor is dropped. */
export function skipSequence(run: SequenceRun, now: number): SequenceRun {
  if (!currentSequence(run) || tooSoon(run, now)) return run;
  return advance(run, now, false, true);
}

export type MissedSequence = {
  index: number;
  prompt: string;
  answer: string;
  explanation: string | null;
  /** Skipped, or still on screen when the clock ran out. */
  skipped: boolean;
};

/** The site's review: every skip, then the question left on screen, at most 12. */
export function missedSequences(run: SequenceRun): MissedSequence[] {
  const entries = [...run.skipped.map((index) => ({ index, skipped: true }))];
  if (!sequencesExhausted(run)) entries.push({ index: run.index, skipped: false });
  return entries.slice(0, SEQUENCES.reviewLimit).map(({ index, skipped }) => {
    const problem = run.problems[index];
    return {
      index,
      prompt: sequencePrompt(problem),
      answer: sequenceAnswer(problem),
      explanation: explainSequence(problem),
      skipped,
    };
  });
}
