import { call, type AiQuota, type AiTier, type Option, type UploadedFile } from '@/lib/site-api';
import type { AnswerLimit, FoundCliche, QuestionType, WorkingState } from '@/lib/written-answers';

/**
 * Written Answers on simplytk.com, through `/api/app/written-answers` (docs/app-api.md).
 * It wraps the same server code as the site's /written-answers page, so the working state,
 * the answer bank and past runs are the same in both places.
 */

const PATH = '/api/app/written-answers';

/** One finished answer in the bank that Autofill types into forms. */
export type BankAnswer = { id: string; question: string; answer: string; updatedAt: string };

/** One past score or draft, as the Saved list shows it. */
export type RunSummary = {
  id: string;
  kind: 'draft' | 'score';
  company: string;
  question: string;
  questionType: QuestionType;
  score: number | null;
  createdAt: string;
};

/** A CV the student has rated, for a draft to be written from without uploading it again. */
export type RatedCv = { id: string; fileName: string; targetRole: string; score: number; createdAt: string };

/** The standard wording of each kind of question, at the limits forms most often set. */
export type PracticeQuestion = { question: string; type: QuestionType; limit: AnswerLimit };

/** What a named employer was reported to ask, with where and when it was reported. */
export type ReportedQuestion = {
  employer: string;
  programme: string;
  sector: string;
  question: string;
  type: QuestionType;
  limit: AnswerLimit | null;
  cycle: string;
  source: string;
};

export type WrittenAnswersHome = {
  quota: { scores: AiQuota; drafts: AiQuota };
  /** The working state the site autosaves, or null before the first one. */
  state: WorkingState | null;
  runs: RunSummary[];
  /** Null when the bank couldn't be read; the rest of the tool still works. */
  bank: { answers: BankAnswer[]; limit: number } | null;
  cvs: RatedCv[];
  sectors: Option[];
  levels: Option[];
  questions: { practice: PracticeQuestion[]; reported: ReportedQuestion[] };
  disclaimer: { title: string; lines: string[] };
};

export type WrittenAnswerCategory = { key: string; name: string; score: number; comment: string };

export type WrittenAnswerScore = {
  tier?: AiTier;
  score: number;
  verdict: string;
  question: string;
  questionType: QuestionType;
  limit: AnswerLimit;
  /** The answer's length in the limit's own unit. */
  used: number;
  wordCount: number;
  company: string;
  sector: string;
  level: string;
  categories: WrittenAnswerCategory[];
  /** Counted from the answer itself, not judged by the model. */
  checks: { name: string; passed: boolean; detail: string }[];
  cliches: FoundCliche[];
  deductions: { key: string; points: number; detail: string }[];
  flags: string[];
  missingParts: string[];
  genericLines: string[];
  rewrites: { original: string; improved: string; why: string }[];
  nextActions: string[];
};

export type WrittenAnswerDraft = {
  tier?: AiTier;
  answer: string;
  used: number;
  wordCount: number;
  usedFromCv: string[];
  gaps: string[];
};

/** A past run opened from Saved, with its feedback when it was scored. */
export type SavedRun = RunSummary & {
  role: string;
  sector: string;
  level: string;
  limit: AnswerLimit;
  answer: string;
  result: WrittenAnswerScore | null;
};

/** What both runs send about the question (targetOf in written-answers.ts). */
export type AnswerTarget = {
  company: string;
  role: string;
  sector: string;
  level: string;
  question: string;
  questionType: QuestionType;
  limitAmount: number;
  limitUnit: string;
};

export const getWrittenAnswers = () => call<WrittenAnswersHome>('GET', PATH);

export const getWrittenAnswerRun = (id: string) => call<SavedRun>('GET', `${PATH}?run=${encodeURIComponent(id)}`);

export const scoreWrittenAnswer = (input: AnswerTarget & { answer: string }) =>
  call<WrittenAnswerScore>('POST', PATH, { action: 'score', ...input });

export const draftWrittenAnswer = (input: AnswerTarget & { notes: string } & ({ cvRatingId: string } | UploadedFile)) =>
  call<WrittenAnswerDraft>('POST', PATH, { action: 'draft', ...input });

/** Saves the editor, so it follows the student to the site and back. */
export const saveWrittenAnswerState = (state: WorkingState) => call<{ ok: true }>('POST', PATH, { action: 'save', state });

/** Saves an answer to the bank, or updates the entry it came from when `id` is given. */
export const bankWrittenAnswer = (input: { id: string | null; question: string; answer: string }) =>
  call<BankAnswer>('POST', PATH, { action: 'bank', ...input, id: input.id ?? undefined });

export const deleteWrittenAnswerRun = (id: string) => call<{ ok: true }>('POST', PATH, { action: 'delete', id });
