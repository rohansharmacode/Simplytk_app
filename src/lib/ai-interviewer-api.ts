import { call, type AiQuota, type AiTier, type UploadedFile } from '@/lib/site-api';

/**
 * The AI Interviewer's endpoint (GET and POST /api/app/ai-interviewer on simplytk.com),
 * wrapping the site's /ai-interviewer: a mock interview on whatever the student asks for,
 * planned from what they type (and the job advert and their CV, if they add them), asked a
 * question at a time, followed up and marked against what a strong answer contains.
 */

export type InterviewLength = 'short' | 'full';
export type InterviewDifficulty = 'standard' | 'tough';
export type QuestionKind = 'technical' | 'problem' | 'behavioural' | 'motivation' | 'cv' | 'commercial' | 'case';
export type Readiness = 'ready' | 'nearly' | 'work_needed' | 'not_yet';

/** Bands run from 1 to 5. `bands` is keyed by question index, with each follow-up folded in. */
export type InterviewReport = {
  overall: number;
  bands: Record<string, number>;
  topics: { topic: string; band: number }[];
  strengths: string[];
  fixFirst: string;
  readiness: Readiness;
  answered: number;
  asked: number;
};

export type SavedInterview = { id: string; title: string; report: InterviewReport; createdAt: string };

/** A CV the student has had rated, to plan from without uploading it again. */
export type RatedCv = { id: string; fileName: string; targetRole: string; createdAt: string };

export type AiInterviewerSetup = {
  quota: AiQuota;
  pass: boolean;
  /** Past reports. The site keeps them for pass holders only, so this is often empty. */
  sessions: SavedInterview[];
  cvs: RatedCv[];
  lengths: { key: InterviewLength; label: string; detail: string; questions: number }[];
  difficulties: { key: InterviewDifficulty; label: string; detail: string }[];
  /** Ideas for what to be interviewed on. */
  examples: string[];
  kinds: Record<QuestionKind, string>;
  readiness: Record<Readiness, { label: string; line: string }>;
  limits: { focusMin: number; focusMax: number; jobMax: number };
};

/** A question as the app holds it: no rubric and no model answer until the end. */
export type InterviewQuestion = { index: number; topic: string; kind: QuestionKind; prompt: string; seconds: number };

export type Interview = {
  id: string;
  /** A short name, like "Goldman Sachs IBD, first round". */
  title: string;
  length: InterviewLength;
  difficulty: InterviewDifficulty;
  tier: AiTier;
  /** Who is interviewing, in a line. */
  interviewer: string;
  opening: string;
  questions: InterviewQuestion[];
};

export type AnswerPart = 'answer' | 'follow_up';

export type InterviewMark = {
  band: number;
  feedback: string[];
  /** What the interviewer says next, in their voice. */
  interviewerReply: string;
  /** The probing question the interviewer asks next, if any. Never set on a follow-up's mark. */
  followUp: string | null;
};

/** One question once the interview is finished, with what a strong answer covers. */
export type AnswerReview = {
  index: number;
  topic: string;
  prompt: string;
  lookFor: string[];
  modelAnswer: string;
  transcript: string;
  band: number | null;
  feedback: string[];
  followUp: string | null;
  followUpTranscript: string | null;
  followUpFeedback: string[];
};

/** The CV to plan from: one rated before, a file picked now, or none. */
export type InterviewCv = { cvRatingId: string } | UploadedFile | null;

export type InterviewSetup = {
  focus: string;
  jobDescription: string;
  length: InterviewLength;
  difficulty: InterviewDifficulty;
  cv: InterviewCv;
};

const PATH = '/api/app/ai-interviewer';

export const getAiInterviewer = () => call<AiInterviewerSetup>('GET', PATH);

/** Plans the interview. Counts as the day's run; a plan that fails or is refused hands it back. */
export const startInterview = ({ cv, ...setup }: InterviewSetup) =>
  call<Interview>('POST', PATH, { action: 'start', ...setup, ...(cv ?? {}) });

export const markAnswer = (input: {
  sessionId: string;
  questionIndex: number;
  part: AnswerPart;
  transcript: string;
  seconds: number;
}) => call<InterviewMark>('POST', PATH, { action: 'answer', ...input });

export const finishInterview = (sessionId: string) => call<InterviewReport>('POST', PATH, { action: 'finish', sessionId });

export const getAnswerReviews = (sessionId: string) =>
  call<{ answers: AnswerReview[] }>('POST', PATH, { action: 'answers', sessionId }).then((result) => result.answers);
