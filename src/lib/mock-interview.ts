import { countWords } from '@/lib/ai-tools';
import type { AnswerFeedback, BankQuestion, DeliveryAnalysis, MockRound, PrepQuestion, SavedMockInterview } from '@/lib/site-api';

/**
 * HireVue Prep, the recorded-interview rehearsal, as simplytk.com/mock-interview runs it
 * (the site's src/lib/mock-interview.ts): a question, a short countdown to think, then a hard
 * cap to answer. The site records on camera; the app takes the answer typed or dictated with
 * the keyboard's mic against the same clock. The content is marked by Firm Prep's rubric and
 * nothing here writes an answer for the student.
 */

export type MockTiming = {
  /** Seconds to think once the question appears. */
  prepSeconds: number;
  /** Hard cap on the answer. */
  answerSeconds: number;
  /** Cap on the follow-up answer, which is shorter in the real thing. */
  followUpSeconds: number;
};

export const STANDARD_TIMING: MockTiming = { prepSeconds: 30, answerSeconds: 120, followUpSeconds: 90 };
/** Extended time, as a firm's adjustments would give: half as long again. */
export const EXTENDED_TIMING: MockTiming = { prepSeconds: 45, answerSeconds: 180, followUpSeconds: 135 };

export function timingFor(extended: boolean): MockTiming {
  return extended ? EXTENDED_TIMING : STANDARD_TIMING;
}

/** Which prompt is being answered: the question itself or its follow-up. */
export type MockPart = 'question' | 'follow_up';

export function capFor(timing: MockTiming, part: MockPart): number {
  return part === 'question' ? timing.answerSeconds : timing.followUpSeconds;
}

export const MOCK_QUESTIONS_PER_SET = 3;
/** More than this is a longer sitting than any real recorded round; a saved set caps at ten. */
export const MAX_OWN_QUESTIONS = 6;
export const MAX_OWN_QUESTION_LENGTH = 500;
/** What the questions box takes, as the site's box allows. */
export const MAX_OWN_TEXT_LENGTH = MAX_OWN_QUESTIONS * 600;

/**
 * The questions a student typed, one per line. Numbering, bullets and repeats are dropped,
 * each is capped, and anything past the limit is ignored. A line that is not a question
 * still counts: the tools send "Tell us about a time..." prompts without a question mark.
 */
export function parseOwnQuestions(text: string): string[] {
  const seen = new Set<string>();
  const questions: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const question = raw
      .replace(/^\s*(?:[-*•]|\(?\d{1,2}[.):]|Q\s*\d{1,2}[.):]?)\s*/i, '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, MAX_OWN_QUESTION_LENGTH);
    if (question.length < 8) continue;
    const key = question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push(question);
    if (questions.length >= MAX_OWN_QUESTIONS) break;
  }
  return questions;
}

/** A student's own questions as a set to run, in their order. */
export function ownQuestionSet(questions: string[]): PrepQuestion[] {
  return questions.map((question) => ({
    question,
    whatTheyTest: 'Your own question, answered under the real clock.',
    tip: '',
  }));
}

/** With no firm named: a few from the sector's bank, fit and behavioural mixed. */
export function pickBankQuestions(
  bank: BankQuestion[],
  count = MOCK_QUESTIONS_PER_SET,
  random: () => number = Math.random,
): PrepQuestion[] {
  const pool = [...bank];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).map(({ question, whatTheyTest, tip }) => ({ question, whatTheyTest, tip }));
}

/** Where the set comes from, in a few words, as the setup screen says it. */
export function sourceLine(ownCount: number, company: string): string {
  if (ownCount > 0) return 'Your questions, in order';
  const firm = company.trim();
  return firm.length >= 2 ? `Written for ${firm}` : 'From the sector bank';
}

/** The rubric needs something to mark; the real tools accept silence, the site does not score it. */
export const MIN_ANSWER_WORDS = 25;

const FILLERS = [
  'um',
  'uh',
  'er',
  'erm',
  'like',
  'you know',
  'sort of',
  'kind of',
  'basically',
  'literally',
  'actually',
  'obviously',
  'i mean',
  'so yeah',
];

/**
 * Below this pace an answer reads as typed: composing on a phone keyboard runs well under it,
 * while speech dictated with the keyboard's mic runs over it.
 */
export const TYPED_PACE = 90;

/**
 * Pace, length and filler words from the answer and how long it took: what a rubric cannot
 * see and a recruiter watching the video does. The same rules and wording as the site for a
 * spoken answer. The app cannot see whether the keyboard's mic was used, so an answer slower
 * than TYPED_PACE is read as typed: it gets no pace note and no note about how it sounds.
 */
export function analyseDelivery(transcript: string, seconds: number, cap: number): DeliveryAnalysis {
  const text = transcript.toLowerCase();
  const words = countWords(text);
  const minutes = Math.max(seconds, 1) / 60;
  const wordsPerMinute = Math.round(words / minutes);
  const counts: { word: string; count: number }[] = [];
  let total = 0;
  for (const filler of FILLERS) {
    const pattern = new RegExp(`(^|[^a-z])${filler.replace(/ /g, '\\s+')}(?=$|[^a-z])`, 'g');
    const count = (text.match(pattern) ?? []).length;
    if (count > 0) {
      counts.push({ word: filler, count });
      total += count;
    }
  }
  counts.sort((a, b) => b.count - a.count);
  const perMinute = Math.round((total / minutes) * 10) / 10;

  const typed = wordsPerMinute < TYPED_PACE;
  const notes: string[] = [];
  if (words === 0) {
    notes.push('Nothing was captured. Type or dictate your answer and try again.');
  } else {
    if (seconds < 40 && seconds < cap * 0.5) {
      notes.push(
        `You used ${Math.round(seconds)} seconds of ${cap}. Recorded interviews reward using most of the time with one developed example, not a short reply.`,
      );
    } else if (seconds >= cap - 2) {
      notes.push('You ran to the cap. The tool cuts you off mid-sentence, so land the result with 15 seconds to spare.');
    }
    if (wordsPerMinute > 185) {
      notes.push(
        `${wordsPerMinute} words a minute is fast for a recorded answer. Aim for 130 to 160: a pause reads as composure on camera.`,
      );
    } else if (!typed && wordsPerMinute < 105 && words >= MIN_ANSWER_WORDS) {
      notes.push(
        `${wordsPerMinute} words a minute is slow. Fewer gaps between sentences; the content is fine, the silence is what the viewer notices.`,
      );
    }
    if (perMinute >= 4) {
      const top = counts
        .slice(0, 3)
        .map((c) => `"${c.word}" ${c.count}`)
        .join(', ');
      notes.push(
        typed
          ? `${total} filler words (${top}). Cut them: each one dilutes the example.`
          : `${total} filler words (${top}). Replace them with a half-second pause.`,
      );
    } else if (total > 0 && perMinute >= 2) {
      notes.push(
        typed
          ? `A few fillers (${total}). Worth reading back for where they land.`
          : `A few fillers (${total}). Worth listening back for where they land.`,
      );
    }
    if (notes.length === 0) {
      notes.push(
        typed
          ? 'Length and fluency read well. Now the content is what counts.'
          : 'Pace, length and fluency all read well. Now the content is what counts.',
      );
    }
  }
  return {
    words,
    seconds: Math.round(seconds),
    wordsPerMinute,
    fillers: { count: total, perMinute, top: counts.slice(0, 3) },
    notes,
  };
}

/** A question of the set before it is answered. */
export function blankRound(question: PrepQuestion): MockRound {
  return {
    question: question.question,
    whatTheyTest: question.whatTheyTest,
    transcript: '',
    seconds: 0,
    score: null,
    verdict: null,
    feedback: [],
    delivery: null,
    followUp: null,
  };
}

/**
 * The set with one answer's mark in it: the question's own mark, delivery and feedback, or
 * the follow-up's mark and verdict, as the site keeps them.
 */
export function withMark(
  rounds: MockRound[],
  index: number,
  part: MockPart,
  answer: { prompt: string; transcript: string; seconds: number; delivery: DeliveryAnalysis },
  feedback: AnswerFeedback,
): MockRound[] {
  return rounds.map((round, i) => {
    if (i !== index) return round;
    if (part === 'question') {
      return {
        ...round,
        transcript: answer.transcript,
        seconds: answer.seconds,
        score: feedback.score,
        verdict: feedback.verdict,
        feedback: feedback.feedback,
        delivery: answer.delivery,
      };
    }
    return {
      ...round,
      followUp: { question: answer.prompt, transcript: answer.transcript, score: feedback.score, verdict: feedback.verdict },
    };
  });
}

/**
 * The set with an unmarked answer kept, so a skipped question still has its words and time
 * in the summary and the saved history. A marked answer is left as it is.
 */
export function withUnmarked(
  rounds: MockRound[],
  index: number,
  part: MockPart,
  answer: { prompt: string; transcript: string; seconds: number; delivery: DeliveryAnalysis },
): MockRound[] {
  return rounds.map((round, i) => {
    if (i !== index) return round;
    if (part === 'question') {
      if (round.score != null) return round;
      return { ...round, transcript: answer.transcript, seconds: answer.seconds, delivery: answer.delivery };
    }
    if (round.followUp?.score != null) return round;
    return { ...round, followUp: { question: answer.prompt, transcript: answer.transcript, score: null, verdict: null } };
  });
}

/** Whether the part being answered has its mark. */
export function isMarked(round: MockRound | undefined, part: MockPart): boolean {
  if (!round) return false;
  return part === 'question' ? round.score != null : round.followUp?.score != null;
}

export type MockSummary = {
  averageScore: number | null;
  strongest: MockRound | null;
  weakest: MockRound | null;
  averageWpm: number | null;
  fillersPerMinute: number | null;
};

export function summariseRounds(rounds: MockRound[]): MockSummary {
  const scored = rounds.filter((r) => r.score != null);
  const delivered = rounds.filter((r) => r.delivery && r.delivery.words > 0);
  const avg = (values: number[]) =>
    values.length === 0 ? null : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  const byScore = [...scored].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  return {
    averageScore: avg(scored.map((r) => r.score as number)),
    strongest: byScore[0] ?? null,
    weakest: byScore.length > 1 ? byScore[byScore.length - 1] : null,
    averageWpm: avg(delivered.map((r) => r.delivery!.wordsPerMinute)),
    fillersPerMinute: avg(delivered.map((r) => r.delivery!.fillers.perMinute)),
  };
}

/** Whole seconds left until `deadline` (ms since the epoch), never below zero. */
export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** Seconds an answer ran for, capped at the clock's limit. */
export function secondsUsed(startedAt: number, now: number, cap: number): number {
  return Math.max(0, Math.min(Math.round((now - startedAt) / 1000), cap));
}

/** A saved set's line under its firm: the day, and extended time when it was. */
export function historyLine(session: Pick<SavedMockInterview, 'createdAt' | 'extended' | 'rounds'>): string {
  const day = new Date(session.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const count = `${session.rounds.length} question${session.rounds.length === 1 ? '' : 's'}`;
  return [day, count, session.extended ? 'extended time' : null].filter(Boolean).join(' · ');
}
