import type { Tone } from '@/constants/theme';
import type {
  AiInterviewerSetup,
  AnswerPart,
  AnswerReview,
  Interview,
  InterviewMark,
  InterviewReport,
  QuestionKind,
  Readiness,
} from '@/lib/ai-interviewer-api';
import type { AiQuota } from '@/lib/site-api';

/**
 * The AI Interviewer's rules, as the site runs them in its turn-by-turn interview
 * (custom-classic-interview.tsx and custom-live.ts): when an answer is long enough to mark,
 * each answer's clock, what comes after a mark, and how the report reads.
 */

/** The site marks nothing shorter than this; a shorter answer skips the question. */
export const MIN_TRANSCRIPT_CHARS = 12;

export function canMark(answer: string): boolean {
  return answer.trim().length >= MIN_TRANSCRIPT_CHARS;
}

/** A follow-up's clock: 60% of its question's, between one and two minutes. */
export function followUpSeconds(questionSeconds: number): number {
  return Math.max(60, Math.min(120, Math.round(questionSeconds * 0.6)));
}

/** The clock for a question or its follow-up. */
export function clockSeconds(questionSeconds: number, part: AnswerPart): number {
  return part === 'follow_up' ? followUpSeconds(questionSeconds) : questionSeconds;
}

/** Seconds sent with an answer: the time taken, at least one, at most a minute over its clock. */
export function answerSeconds(elapsedMs: number, clock: number): number {
  const taken = Math.round(Math.max(0, elapsedMs) / 1000);
  return Math.max(1, Math.min(clock + 60, taken));
}

/** Seconds left on a clock that started at `startedAt`, never below zero. */
export function secondsLeft(clock: number, startedAt: number, now: number): number {
  return Math.max(0, clock - Math.floor(Math.max(0, now - startedAt) / 1000));
}

/** No run left today: the site hides its start button then. */
export function quotaExhausted(quota: AiQuota): boolean {
  return !quota.pass && quota.credits <= 0 && quota.freeLeft <= 0 && quota.quickLeft <= 0;
}

/** A band out of 5 as a colour: green from 4, amber from 3, as on the site. */
export function bandTone(band: number): 'green' | 'amber' | 'red' {
  if (band >= 4) return 'green';
  if (band >= 3) return 'amber';
  return 'red';
}

export function readinessTone(readiness: Readiness): Tone {
  switch (readiness) {
    case 'ready':
      return 'green';
    case 'nearly':
      return 'blue';
    case 'work_needed':
      return 'amber';
    default:
      return 'red';
  }
}

/** A band as the site writes it: one decimal place. */
export function formatBand(band: number): string {
  return (Math.round(band * 10) / 10).toFixed(1);
}

/** The label for a kind of question, or the kind itself if the site adds one the app doesn't know. */
export function kindLabel(kinds: Partial<Record<QuestionKind, string>>, kind: string): string {
  return kinds[kind as QuestionKind] ?? kind.charAt(0).toUpperCase() + kind.slice(1).replace(/_/g, ' ');
}

/** A readiness's label and line, falling back to the key if the site adds one. */
export function readinessText(setup: Pick<AiInterviewerSetup, 'readiness'>, readiness: Readiness) {
  return setup.readiness[readiness] ?? { label: readiness.replace(/_/g, ' '), line: '' };
}

/** "Question 2 of 4 · Follow-up", over the question on screen. */
export function stepLabel(index: number, total: number, part: AnswerPart, kind: string): string {
  return `Question ${index + 1} of ${total} · ${part === 'follow_up' ? 'Follow-up' : kind}`;
}

/** "3 of 4 questions answered", when some were not. */
export function coverageLine(report: Pick<InterviewReport, 'answered' | 'asked'>): string | null {
  if (report.answered >= report.asked) return null;
  return `${report.answered} of ${report.asked} questions answered. The bands cover the answered ones.`;
}

/** What was said and marked, question by question, for the report until the server's review loads. */
export type InterviewLogEntry = {
  index: number;
  prompt: string;
  transcript: string;
  mark: InterviewMark;
  followUp?: { question: string; transcript: string; mark: InterviewMark };
};

/** The log with a new mark: a new entry for an answer, or the follow-up on its question's entry. */
export function recordMark(
  log: InterviewLogEntry[],
  entry: { index: number; part: AnswerPart; prompt: string; transcript: string; mark: InterviewMark },
): InterviewLogEntry[] {
  const { index, part, prompt, transcript, mark } = entry;
  if (part === 'follow_up') {
    return log.map((item) => (item.index === index ? { ...item, followUp: { question: prompt, transcript, mark } } : item));
  }
  return [...log.filter((item) => item.index !== index), { index, prompt, transcript, mark }];
}

export type NextStep =
  | { kind: 'follow_up'; question: string; seconds: number }
  | { kind: 'question'; index: number }
  | { kind: 'end' };

/**
 * What the interviewer does after an answer: asks the follow-up its mark carries (only
 * after a main answer), else the next question, else ends. `mark` is null for a skipped one.
 */
export function stepAfter(
  interview: Pick<Interview, 'questions'>,
  index: number,
  part: AnswerPart,
  mark: InterviewMark | null,
): NextStep {
  const question = interview.questions[index];
  if (question && part === 'answer' && mark?.followUp) {
    return { kind: 'follow_up', question: mark.followUp, seconds: followUpSeconds(question.seconds) };
  }
  return index + 1 < interview.questions.length ? { kind: 'question', index: index + 1 } : { kind: 'end' };
}

/** One question in the report. The server's review is the record; the log fills in while it loads. */
export type QuestionSummary = {
  band: number | null;
  transcript: string;
  feedback: string[];
  followUp: string | null;
  followUpTranscript: string | null;
  followUpFeedback: string[];
  lookFor: string[];
  modelAnswer: string;
};

export function questionSummary(
  index: number,
  report: Pick<InterviewReport, 'bands'>,
  entry: InterviewLogEntry | undefined,
  review: AnswerReview | undefined,
): QuestionSummary {
  const band = report.bands[String(index)];
  return {
    band: typeof band === 'number' ? band : null,
    transcript: review?.transcript || entry?.transcript || '',
    feedback: review?.feedback.length ? review.feedback : (entry?.mark.feedback ?? []),
    followUp: review?.followUp ?? entry?.followUp?.question ?? null,
    followUpTranscript: review?.followUpTranscript ?? entry?.followUp?.transcript ?? null,
    followUpFeedback: review?.followUpFeedback.length ? review.followUpFeedback : (entry?.followUp?.mark.feedback ?? []),
    lookFor: review?.lookFor ?? [],
    modelAnswer: review?.modelAnswer ?? '',
  };
}

/** "6 Dec", for the list of past interviews. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** A rated CV as a chip: its target role, else its file name. */
export function cvLabel(cv: { fileName: string; targetRole: string }): string {
  return cv.targetRole.trim() || cv.fileName.trim() || 'CV';
}

/** A search param handed over from another screen, as one string no longer than `max`. */
export function handedText(value: string | string[] | undefined, max: number): string {
  const text = Array.isArray(value) ? value[0] : value;
  return typeof text === 'string' ? text.slice(0, max) : '';
}
