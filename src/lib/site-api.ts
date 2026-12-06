import type { DrillScoreSaved, DrillSession, DrillSessionRequest } from '@/lib/drills/ranked';
import type { FeedbackBody } from '@/lib/feedback';
import { getSession } from '@/lib/session';
import { API_ORIGIN } from '@/lib/site';
import { supabase } from '@/lib/supabase';

/**
 * The website's app endpoints (docs/app-api.md, and docs/native-app-api.md in the site's repo). They wrap the same server code the site's
 * own pages use, so a daily run, a streak or a league place is the same in both places.
 * Every call carries the student's Supabase access token.
 */

/** The endpoint isn't on the live site yet: screens fall back to the web page. */
export class SiteApiMissing extends Error {
  constructor(path: string) {
    super(`${path} is not on simplytk.com yet`);
    this.name = 'SiteApiMissing';
  }
}

/**
 * A success that isn't the site's JSON: a Wi-Fi login page, a bot check or a proxy's page
 * stood in for the reply. Thrown rather than read as no data, so the screen offers Try again
 * instead of waiting for data that never comes.
 */
export class SiteApiUnreadable extends Error {
  constructor(path: string) {
    super(`${path} answered with a page, not data`);
    this.name = 'SiteApiUnreadable';
  }
}

/**
 * A current access token. Coming back to the app after an hour, screens ask for data before
 * the auto-refresh has run, so an expired token is refreshed first rather than sent.
 */
export async function accessToken(): Promise<string | undefined> {
  const cached = getSession();
  if (!cached) return undefined;
  const expiresAt = (cached.expires_at ?? 0) * 1000;
  if (expiresAt - Date.now() > 60_000) return cached.access_token;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? cached.access_token;
  } catch {
    return cached.access_token;
  }
}

/** The site refused a request. `message` is the site's own words when it sent some. */
export class SiteApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'SiteApiError';
  }
}

export async function call<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const token = await accessToken();
  const response = await fetch(`${API_ORIGIN}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // A path the site doesn't serve renders its HTML 404 page rather than JSON.
  const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
  if (response.status === 404 && !isJson) throw new SiteApiMissing(path);
  // A route that is live for GET but not yet for this method.
  if (response.status === 405 && !isJson) throw new SiteApiMissing(path);
  // Asked for JSON, the site's page router answers a path it doesn't serve with a 406.
  if (response.status === 406) throw new SiteApiMissing(path);
  // Only a read needs a body: an action that answered 2xx has already happened, and a retry would repeat it.
  const read = method === 'GET';
  if (read && response.ok && response.status !== 204 && !isJson) throw new SiteApiUnreadable(path);
  const unreadable = Symbol('unreadable');
  const parsed: unknown = isJson ? await response.json().catch(() => unreadable) : null;
  if (read && response.ok && parsed === unreadable) throw new SiteApiUnreadable(path);
  const payload = (parsed === unreadable ? null : parsed) as { error?: unknown } | null;
  if (!response.ok) {
    const message = payload && typeof payload.error === 'string' ? payload.error : `Request failed (${response.status})`;
    throw new SiteApiError(message, response.status);
  }
  return payload as T;
}

/**
 * The phone's IANA zone. The site counts the daily challenge's day, the streak and the
 * board periods in it (UTC without it), so a student abroad rolls over at their midnight.
 */
export function phoneTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/** `path` with `params` and the phone's zone as a query string. */
export function withZone(path: string, params: Record<string, string> = {}): string {
  const tz = phoneTimeZone();
  const query = Object.entries(tz ? { ...params, tz } : params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return query ? `${path}?${query}` : path;
}

// ---- Daily challenge ---------------------------------------------------------------------

export type Frac = { n: number; d: number };

export type DailyProblem =
  | { kind: 'sequence'; terms: string[]; answer: Frac; id: number }
  | { kind: 'mental_maths'; text: string; answer: number }
  | { kind: 'fast_fractions'; numerator: number; denominator: number; answer: string; options?: string[] }
  | {
      kind: 'sprint';
      id: string;
      type: string;
      prompt: string;
      options: string[];
      answer: number;
      explanation: string;
    };

export type DailyResult = {
  score: number;
  total: number;
  durationMs: number;
  detail: ('c' | 'w' | 's')[];
};

export type DailyState = {
  day: string;
  number: number;
  total: number;
  result: DailyResult | null;
  sessionId: string | null;
  problems: DailyProblem[] | null;
};

export type AnswerEvent = { i: number; a: string; t: number };

export type StreakDay = { day: string; played: boolean; frozen?: boolean };

export type Streak = {
  current: number;
  best: number;
  playedToday: boolean;
  atRisk: boolean;
  week: StreakDay[];
  freezesLeft: number;
};

export const getDaily = () => call<DailyState>('GET', withZone('/api/app/daily'));

export const submitDaily = (sessionId: string, answers: AnswerEvent[]) =>
  call<DailyResult>('POST', '/api/app/daily', { sessionId, answers, tz: phoneTimeZone() });

export const getStreak = () => call<Streak>('GET', withZone('/api/app/streak'));

// ---- Leaderboards ------------------------------------------------------------------------

/** A row as the app draws it, for players and universities alike. */
export type BoardEntry = {
  rank: number;
  username: string | null;
  isYou: boolean;
  university: string | null;
  /** Players: questions right (points on month and all-time). Universities: points. Null when unknown. */
  score: number | null;
  /** Players' daily runs only: time taken. */
  durationMs?: number;
  /** A second line instead of the university, such as a university's member count. */
  detail?: string;
};

export type Board = {
  entries: BoardEntry[];
  players: number;
  /** The student's own row, also when it is below the entries shown. */
  you: BoardEntry | null;
};

export type DailyPeriod = 'today' | 'month' | 'all';

/** The site's daily board, as GET /api/app/leaderboard returns it. Top 100. */
export type SiteDailyBoard = {
  day: string;
  number: number;
  entries: {
    rank: number;
    username: string | null;
    score: number;
    durationMs: number;
    isYou: boolean;
    university: string | null;
    linkedin: string | null;
    days?: number;
  }[];
  players: number;
  yourRank: number | null;
  /** Share of the period's players you beat or tied, 0 to 100. */
  percentile: number | null;
};

export type SiteUniversityBoard = {
  entries: { rank: number; university: string; points: number; members: number; isYours: boolean }[];
  yourUniversity: string | null;
};

export type Leaderboards = { period: DailyPeriod; board: SiteDailyBoard; universities: SiteUniversityBoard };

export const getLeaderboards = (period: DailyPeriod) =>
  call<Leaderboards>('GET', withZone('/api/app/leaderboard', { period }));

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
export type LeagueZone = 'promote' | 'stay' | 'demote';

export type LeagueMember = {
  rank: number;
  points: number;
  zone: LeagueZone;
  username: string | null;
  isYou: boolean;
  university: string | null;
};

export type League = {
  weekStart: string;
  endsAt: string;
  tier: LeagueTier;
  cohort: number;
  members: LeagueMember[];
  you: { rank: number; points: number; zone: LeagueZone };
  lastWeek: { tier: LeagueTier; rank: number; points: number; outcome: string; members: number } | null;
};

export const getLeague = () => call<League>('GET', '/api/app/league');

// ---- Push --------------------------------------------------------------------------------

export const savePushToken = (token: string, platform: 'ios' | 'android') =>
  call<{ ok: true; provider: string }>('POST', '/api/app/push-token', { token, platform });

export const deletePushToken = (token: string) => call<{ ok: true }>('DELETE', '/api/app/push-token', { token });

// ---- Launch week -------------------------------------------------------------------------

/**
 * The launch offer: the first 100 accounts to claim from the app get a free week of the pass
 * (src/lib/launch-pass.ts). `expiresAt` is when this account's week ends, or null.
 */
export type LaunchPass = { eligible: boolean; claimed: boolean; remaining: number; expiresAt: string | null };

export const getLaunchPass = () => call<LaunchPass>('GET', '/api/app/launch-pass');
/** Takes a seat when one is left. Safe to repeat: it never takes a second. */
export const claimLaunchPass = () => call<LaunchPass>('POST', '/api/app/launch-pass');

// ---- Online assessment prep ------------------------------------------------------------------

export type GameLink = { label: string; to: string };

export type OaFirm = {
  firm: string;
  provider: string;
  sends: string;
  games: GameLink[];
  /** What students reported this cycle, or null. */
  reported: { reports: number; line: string } | null;
};

export type OaProvider = { provider: string; alsoCalled: string; firms: string; games: GameLink[] };

export type OaAssessment = {
  name: string;
  provider: string;
  format: string;
  timing: string;
  caveat: string;
  practise: string;
  to?: string;
  toLabel?: string;
};

export type OaPrepGuide = {
  since: string;
  firms: OaFirm[];
  providers: OaProvider[];
  assessments: OaAssessment[];
  plan: { when: string; title: string; body: string }[];
  faqs: { q: string; a: string }[];
};

export const getOaPrep = () => call<OaPrepGuide>('GET', '/api/app/oa-prep');

// ---- 1v1 challenges ------------------------------------------------------------------------

export type DuelGame = { key: string; label: string; path: string; lowerIsBetter: boolean };

export type DuelStatus = 'open' | 'live' | 'settled' | 'void' | 'cancelled';

export type DuelSide = {
  username: string | null;
  isYou: boolean;
  score: number | null;
  scoreText: string | null;
  playedAt: string | null;
};

export type Duel = {
  code: string;
  game: string;
  label: string;
  path: string;
  lowerIsBetter: boolean;
  createdAt: string;
  acceptedAt: string | null;
  cancelledAt: string | null;
  expiresAt: string;
  status: DuelStatus;
  result: 'challenger' | 'opponent' | 'draw' | null;
  walkover: boolean;
  challenger: DuelSide;
  opponent: DuelSide | null;
  yourRole: 'challenger' | 'opponent' | 'spectator';
  link: string;
};

export const getDuels = () => call<{ games: DuelGame[]; duels: Duel[] }>('GET', '/api/app/duels');
export const createDuel = (game: string) => call<{ code: string }>('POST', '/api/app/duels', { game });
export const getDuel = (code: string) => call<Duel>('GET', `/api/app/duels/${encodeURIComponent(code)}`);
export const actOnDuel = (code: string, action: 'accept' | 'cancel') =>
  call<Duel>('POST', `/api/app/duels/${encodeURIComponent(code)}`, { action });

// ---- Interview course ----------------------------------------------------------------------

export type CourseDrill = { label: string; to: string; practiceTopic?: string };

export type CourseModuleSummary = {
  id: string;
  title: string;
  objectives: string[];
  drills: CourseDrill[];
  questionCount: number;
  /** The module's question ids, to count progress from the progress rows. */
  questionIds?: string[];
};

export type CourseTrack = { id: string; label: string; description: string; modules: CourseModuleSummary[] };

export type CourseModule = {
  id: string;
  title: string;
  objectives: string[];
  explainer: string;
  drills: CourseDrill[];
  questions: { id: string; difficulty: 'easy' | 'medium' | 'hard'; prompt: string }[];
};

export type TutorResult = { band: number; feedback: string; socraticQuestion: string | null; hint: string };

export const getCourse = () =>
  call<{ tracks: CourseTrack[]; progress: { questionId: string; band: number }[] }>('GET', '/api/app/course');
export const getCourseModule = (id: string) => call<CourseModule>('GET', `/api/app/course?module=${encodeURIComponent(id)}`);
export const askTutor = (questionId: string, answer: string) =>
  call<TutorResult>('POST', '/api/app/course/tutor', { questionId, answer });
export const revealSolution = (questionId: string, gaveUp: boolean) =>
  call<{ solution: string }>('POST', '/api/app/course/solution', { questionId, gaveUp });

// ---- AI tools -------------------------------------------------------------------------------

export type Option = { key: string; label: string };

/** A tool's allowance today: full-depth runs, then quick ones on a faster model. */
export type AiQuota = { pass: boolean; freePerDay: number; freeLeft: number; credits: number; quickPerDay: number; quickLeft: number };

/** "quick" when a run went to the faster model after the day's full-depth ones. */
export type AiTier = 'premium' | 'full' | 'quick';

// Firm prep and the mock interview.
export type BankQuestion = { category: 'fit' | 'behavioural'; question: string; whatTheyTest: string; tip: string };
export type PrepQuestion = { question: string; whatTheyTest: string; tip: string };
export type AnswerFeedback = { score: number; verdict: string; feedback: string[]; improvedAnswer: string };
export type FollowUp = { question: string; why: string };

export const getInterviewPrep = () =>
  call<{
    programmes: Option[];
    sectors: Option[];
    /** The bank's categories, in order. Older site builds leave it out. */
    categories?: Option[];
    bank: Record<string, BankQuestion[]>;
  }>('GET', '/api/app/interview-prep');
export const prepQuestions = (company: string, programme: string, sector: string) =>
  call<PrepQuestion[]>('POST', '/api/app/interview-prep', { action: 'questions', company, programme, sector });
export const scoreAnswer = (company: string, question: string, answer: string) =>
  call<AnswerFeedback>('POST', '/api/app/interview-prep', { action: 'score', company, question, answer });
export const followUp = (company: string, question: string, answer: string) =>
  call<FollowUp>('POST', '/api/app/interview-prep', { action: 'follow-up', company, question, answer });

/** Pace, length and fillers of one spoken answer, worked out on the phone (src/lib/mock-interview.ts). */
export type DeliveryAnalysis = {
  words: number;
  seconds: number;
  wordsPerMinute: number;
  fillers: { count: number; perMinute: number; top: { word: string; count: number }[] };
  notes: string[];
};
export type MockRound = {
  question: string;
  whatTheyTest: string;
  transcript: string;
  seconds: number;
  score: number | null;
  verdict: string | null;
  feedback: string[];
  /** Shown on the day; the site stores null. */
  delivery: DeliveryAnalysis | null;
  followUp: { question: string; transcript: string; score: number | null; verdict: string | null } | null;
};
export type SavedMockInterview = {
  id: string;
  company: string | null;
  sector: string | null;
  programme: string | null;
  /** Run on extended time. Older site builds leave it out. */
  extended?: boolean;
  averageScore: number | null;
  rounds: MockRound[];
  createdAt: string;
};
export const getMockInterviews = () => call<{ pass: boolean; sessions: SavedMockInterview[] }>('GET', '/api/app/mock-interviews');
export const saveMockInterview = (interview: {
  company: string;
  sector: string;
  programme: string;
  extended: boolean;
  rounds: MockRound[];
}) => call<{ saved: boolean }>('POST', '/api/app/mock-interviews', interview);

// The CV rater.
/** A past rating as the progress card compares it: the headline and each category's mark. */
export type CvHistoryPoint = {
  id: string;
  score: number;
  targetRole: string;
  fileName: string;
  createdAt: string;
  againstAdvert: boolean;
  /** The rubric it was scored on. Two points on different versions are not comparable. */
  rubricVersion?: number;
  categories?: { name: string; score: number }[];
};
export type CvCategory = {
  name: string;
  score: number;
  comment: string;
  /** Ours, not the model's: why a held top mark is not 10 out of 10. */
  note?: string;
};
export type CvJobMatch = { met: string[]; missing: string[] };
export type CvRating = {
  ratingId: string | null;
  score: number;
  categories: CvCategory[];
  strengths: string[];
  improvements: string[];
  bulletRewrites: { original: string; improved: string; why: string }[];
  atsChecks: { name: string; passed: boolean; detail: string }[];
  jobMatch: CvJobMatch | null;
  /** False when scored against a pasted advert: shown, never on the leaderboard. */
  ranked: boolean;
  previousBest: number | null;
  percentile: number;
  rank: number;
  totalRated?: number;
  /** Students rated on the current scale, which the rank and percentile compare against. */
  totalStudents: number;
  tier?: AiTier;
  /** A saved rating made on an older, easier scale and not re-scored: no rank, nothing to share. */
  earlierScale?: boolean;
  /** A saved rating's score on the older scale, when it has since been re-scored. */
  rescoredFrom?: number | null;
};
/** A rating reopened from the locker: the same feedback, with what it was rated for. */
export type SavedCvRating = CvRating & {
  id: string;
  fileName: string;
  targetRole: string;
  sector: string;
  targetCompany: string | null;
  createdAt: string;
  hasFile: boolean;
};
export type CvLockerEntry = {
  id: string;
  fileName: string;
  score: number;
  targetRole: string;
  createdAt: string;
  /** False when the upload failed: the feedback is there but there is no file. */
  hasFile: boolean;
  earlierScale: boolean;
};
export type UploadedFile = { fileName: string; fileBase64: string };
export type CvRater = {
  quota: AiQuota;
  history: CvHistoryPoint[];
  sectors: Option[];
  username: string | null;
  /** Newest first. Older site builds leave these out. */
  locker?: CvLockerEntry[];
  rubricVersion?: number;
};

export type BoardPeriod = 'month' | 'all';
/** A row of the CV rater's and the cover letter tool's players boards. */
export type ScoreBoardEntry = {
  rank: number;
  score: number;
  sector: string;
  username: string | null;
  isYou: boolean;
  university: string | null;
  linkedin: string | null;
};
export type ScoreStanding = { rank: number; score: number; username: string | null };
export type UniBoardEntry = { rank: number; university: string; points: number; members: number; isYours: boolean };
export type UniBoard = { entries: UniBoardEntry[]; yourUniversity: string | null };
export type CvBoards = {
  period: BoardPeriod;
  board: {
    entries: ScoreBoardEntry[];
    /** The places around yours when you rank below the board. Empty when you are on it. */
    near: ScoreBoardEntry[];
    yourBest: number | null;
    totalRated: number;
    totalStudents: number;
    you: ScoreStanding | null;
  };
  universities: UniBoard;
};

export type FeedbackVerdict = 'too_high' | 'about_right' | 'too_low';
export type CriterionFlag = 'too_high' | 'too_low';
export type CvRatingFeedback = {
  verdict: FeedbackVerdict;
  criteria: Record<string, CriterionFlag>;
  comment: string;
  status: 'open' | 'agreed' | 'labelled' | 'dismissed';
};
export type CvFeedbackState = {
  feedback: CvRatingFeedback | null;
  criteria: Option[];
  verdicts: { key: FeedbackVerdict; label: string }[];
};

const CV_RATER = '/api/app/cv-rater';

export const getCvRater = () => call<CvRater>('GET', CV_RATER);
export const rateCv = (
  input: UploadedFile & { targetRole: string; sector: string; targetCompany: string; jobDescription: string; username: string },
) => call<CvRating>('POST', CV_RATER, input);
export const getCvBoards = (period: BoardPeriod) => call<CvBoards>('GET', `${CV_RATER}?board=${period}`);
export const getSavedCvRating = (id: string) => call<SavedCvRating>('GET', `${CV_RATER}?review=${encodeURIComponent(id)}`);
export const getCvRatingFeedback = (ratingId: string) =>
  call<CvFeedbackState>('GET', `${CV_RATER}?feedback=${encodeURIComponent(ratingId)}`);
export const sendCvRatingFeedback = (input: {
  ratingId: string;
  verdict: FeedbackVerdict;
  criteria: Record<string, CriterionFlag>;
  comment: string;
}) => call<CvRatingFeedback>('POST', CV_RATER, { action: 'feedback', ...input });
/** A link to the stored file, good for ten minutes. */
export const getCvFileUrl = (id: string) => call<{ url: string }>('POST', CV_RATER, { action: 'download', id });
/** Deletes the file, its feedback and its score for good. */
export const deleteCvRating = (id: string) => call<{ ok: true }>('POST', CV_RATER, { action: 'delete', id });

// The cover letter tool.
export type LetterTarget = { company: string; role: string; sector: string; level: string; jobDescription: string };
export type SavedCv = { id: string; fileName: string; targetRole: string; score: number; createdAt: string };
export type LetterDraft = { letter: string; wordCount: number; openings: string[]; usedFromCv: string[]; gaps: string[]; tier?: AiTier };
export type LetterReview = {
  score: number;
  verdict: string;
  wordCount: number;
  /** The keys it was scored as; older site builds leave them out. */
  sector?: string;
  level?: string;
  categories: { key: string; name: string; score: number; comment: string }[];
  checks: { name: string; passed: boolean; detail: string }[];
  cliches: { phrase: string; kind: 'cliche' | 'ai'; fix: string }[];
  /** Objective faults that cost points, each with why it applied. */
  deductions?: { key: string; points: number; detail: string }[];
  flags: string[];
  genericLines: string[];
  rewrites: { original: string; improved: string; why: string }[];
  nextActions: string[];
  percentile: number;
  rank: number;
  totalReviewed: number;
  tier?: AiTier;
};
/** The form the site keeps for the caller between visits, on any device. */
export type LetterWorkingDraft = LetterTarget & { notes: string; letter: string; updatedAt: string };
export type LetterLockerEntry = {
  id: string;
  kind: 'draft' | 'review';
  company: string;
  role: string;
  sector: string;
  score: number | null;
  createdAt: string;
};
export type SavedLetter = LetterLockerEntry & { letter: string; review: LetterReview | null };
/** The word band a strong letter sits in for one sector. */
export type LengthBand = { hardMin: number; min: number; ideal: number; max: number; hardMax: number };
/** A stock phrase, its pattern sent as a regular expression's source and flags. */
export type ClicheRule = { pattern: string; flags: string; phrase: string; kind: 'cliche' | 'ai'; fix: string };
export type CoverLetterTool = {
  quota: { drafts: AiQuota; reviews: AiQuota };
  sectors: Option[];
  levels: Option[];
  cvs: SavedCv[];
  username: string | null;
  /** Older site builds leave these out. */
  draft?: LetterWorkingDraft | null;
  locker?: LetterLockerEntry[];
  lengthBands?: Record<string, LengthBand>;
  cliches?: ClicheRule[];
};
export type LetterBoards = {
  period: BoardPeriod;
  board: { entries: ScoreBoardEntry[]; yourBest: number | null; totalReviewed: number; you: ScoreStanding | null };
  universities: UniBoard;
};

const COVER_LETTER = '/api/app/cover-letter';

export const getCoverLetter = () => call<CoverLetterTool>('GET', COVER_LETTER);
export const draftLetter = (input: LetterTarget & { notes: string } & ({ cvRatingId: string } | UploadedFile)) =>
  call<LetterDraft>('POST', COVER_LETTER, { action: 'draft', ...input });
export const reviewLetter = (input: LetterTarget & { letter: string; username: string }) =>
  call<LetterReview>('POST', COVER_LETTER, { action: 'review', ...input });
export const saveLetterDraft = (input: LetterTarget & { notes: string; letter: string }) =>
  call<{ ok: true }>('POST', COVER_LETTER, { action: 'save', ...input });
export const getSavedLetter = (id: string) => call<SavedLetter>('GET', `${COVER_LETTER}?entry=${encodeURIComponent(id)}`);
export const getLetterBoards = (period: BoardPeriod) => call<LetterBoards>('GET', `${COVER_LETTER}?board=${period}`);

// The personal statement builder.
export type PsDraft = { course: string; universities: string; answers: string[]; updatedAt: string };
export type PsReview = {
  overallScore: number;
  tutorSummary: string;
  questionFeedback: { question: number; score: number; verdict: string; strengths: string[]; improvements: string[]; cliches: string[] }[];
  cohesion: { score: number; verdict: string; notes: string[] } | null;
  repetition: string[];
  courseFit: string[];
  nextActions: string[];
  tier?: AiTier;
};
export type PsIdea = { experience: string; question: number; angle: string };
type PsInput = { course: string; universities: string; answers: string[] };

export const getPsBuilder = () =>
  call<{ questions: string[]; totalLimit: number; minPerAnswer: number; quota: AiQuota; draft: PsDraft | null }>(
    'GET',
    '/api/app/ps-builder',
  );
export const reviewStatement = (input: PsInput) => call<PsReview>('POST', '/api/app/ps-builder', { action: 'review', ...input });
export const brainstormStatement = (course: string, experiences: string) =>
  call<PsIdea[]>('POST', '/api/app/ps-builder', { action: 'brainstorm', course, experiences });
export const saveStatement = (input: PsInput) => call<{ ok: true }>('POST', '/api/app/ps-builder', { action: 'save', ...input });

// The Study Coach.
export type StudyContext = { level: string; subject: string; board: string };
export type ChatTurn = { role: 'user' | 'tutor'; content: string };
export type EssayMark = {
  awardedMarks: number;
  totalMarks: number;
  band: string;
  topic: string;
  aoScores: { name: string; score: number; outOf: number; comment: string }[];
  strengths: string[];
  improvements: string[];
  examinerSummary: string;
};
export type StudyProgress = {
  recent: { subject: string; topic: string; awarded: number; total: number; createdAt: string }[];
  weakTopics: { topic: string; subject: string; attempts: number; averagePercent: number }[];
};

export const getStudyCoach = () =>
  call<{ levels: Option[]; subjects: string[]; boards: string[]; progress: StudyProgress }>('GET', '/api/app/study-coach');
export const askStudyCoach = (context: StudyContext, messages: ChatTurn[]) =>
  call<{ reply: string }>('POST', '/api/app/study-coach', { action: 'chat', ...context, messages });
export const markStudyEssay = (context: StudyContext & { question: string; totalMarks: number; essay: string }) =>
  call<EssayMark>('POST', '/api/app/study-coach', { action: 'mark', ...context });

// ---- Community -----------------------------------------------------------------------------

export type CommunityAuthor = { userId: string; username: string; points: number; staff: boolean };
export type CommunityStatus = 'visible' | 'held' | 'removed';
export type CommunityPost = {
  id: string;
  category: string;
  title: string;
  body: string;
  image: { url: string; width: number | null; height: number | null } | null;
  author: CommunityAuthor;
  createdAt: string;
  votes: number;
  voted: boolean;
  comments: number;
  status: CommunityStatus;
  reports: number;
};
export type CommunityComment = {
  id: string;
  postId: string;
  parentId: string | null;
  body: string;
  author: CommunityAuthor;
  createdAt: string;
  votes: number;
  voted: boolean;
  status: CommunityStatus;
};
export type CommunityViewer = { userId: string; staff: boolean };
export type CommunityFeed = {
  available: boolean;
  posts: CommunityPost[];
  hasMore: boolean;
  viewer: CommunityViewer | null;
  me: CommunityMember | null;
};
export type CommunityMember = {
  userId: string;
  username: string;
  staff: boolean;
  points: number;
  joinedAt: string | null;
  posts: number;
  comments: number;
  likesReceived: number;
};
export type CommunityThread = {
  available: boolean;
  post: CommunityPost | null;
  comments: CommunityComment[];
  viewer: CommunityViewer | null;
};
export type CommunityTarget = 'post' | 'comment';

export const getCommunity = (category: string | null, sort: 'new' | 'top', offset = 0) =>
  call<CommunityFeed>(
    'GET',
    `/api/app/community?${[category ? `category=${encodeURIComponent(category)}` : '', `sort=${sort}`, `offset=${offset}`]
      .filter(Boolean)
      .join('&')}`,
  );
export const createPost = (post: { category: string; title: string; body: string }) =>
  call<{ id: string; held: boolean }>('POST', '/api/app/community', post);
export const getPost = (id: string) => call<CommunityThread>('GET', `/api/app/community/${encodeURIComponent(id)}`);
export const createComment = (postId: string, body: string, parentId: string | null) =>
  call<{ id: string; held: boolean }>('POST', `/api/app/community/${encodeURIComponent(postId)}`, {
    body,
    ...(parentId ? { parentId } : {}),
  });
export const vote = (target: CommunityTarget, id: string) =>
  call<{ voted: boolean }>('POST', '/api/app/community/vote', { target, id });
export const report = (target: CommunityTarget, id: string, reason: string) =>
  call<{ ok: true }>('POST', '/api/app/community/report', { target, id, reason });
export const removeOwn = (target: CommunityTarget, id: string) =>
  call<{ status: 'removed' }>('POST', '/api/app/community/remove', { target, id });

// ---- Clans ---------------------------------------------------------------------------------

export type ClanMember = { username: string | null; university: string | null; points: number; isYou: boolean };
export type ClanStanding = {
  rank: number;
  name: string;
  points: number;
  contributors: number;
  prizePlace: number | null;
  isYours: boolean;
};
export type Clans = {
  available: boolean;
  weekStart: string;
  endsAt: string;
  signedIn: boolean;
  clan: {
    id: string;
    name: string;
    inviteCode: string;
    members: ClanMember[];
    rank: number | null;
    points: number;
    prizePlace: number | null;
  } | null;
  standings: ClanStanding[];
  allTime: ClanStanding[];
  clansScoring: number;
  lastWeek: {
    weekStart: string;
    winners: { place: number; name: string; points: number; isYours: boolean }[];
    yourAward: { place: number; points: number; clanName: string } | null;
  } | null;
};

export const getClans = () => call<Clans>('GET', '/api/app/clans');
export const createClan = (name: string) => call<{ ok: true }>('POST', '/api/app/clans', { name });
export const previewClan = (code: string) =>
  call<{ name: string; members: number; full: boolean }>('GET', `/api/app/clans/join?code=${encodeURIComponent(code)}`);
export const joinClan = (code: string) => call<{ ok: true; name: string }>('POST', '/api/app/clans/join', { code });
export const leaveClan = () => call<{ ok: true }>('POST', '/api/app/clans/leave', {});

// ---- Friends -------------------------------------------------------------------------------

export type FriendCounts = { applied: number; inProgress: number; offers: number; rejected: number; rejectedPct: number | null };
export type FriendSummary = { userId: string; username: string; pinned: boolean; since: string | null; counts: FriendCounts };
export type FriendRequest = { userId: string; username: string; createdAt: string };
export type Friends = {
  me: { username: string | null; counts: FriendCounts };
  friends: FriendSummary[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
};

export const getFriends = () => call<Friends>('GET', '/api/app/friends');
export const searchUsers = (q: string) =>
  call<{ results: { userId: string; username: string }[] }>('GET', `/api/app/friends/search?q=${encodeURIComponent(q)}`);
export const addFriend = (username: string) =>
  call<{ status: 'pending' | 'accepted' }>('POST', '/api/app/friends', { username });
export const respondFriend = (userId: string, accept: boolean) =>
  call<{ ok: true }>('POST', '/api/app/friends/respond', { userId, accept });
export const removeFriend = (userId: string) => call<{ ok: true }>('POST', '/api/app/friends/remove', { userId });
export const pinFriend = (userId: string, pinned: boolean) =>
  call<{ ok: true }>('POST', '/api/app/friends/pin', { userId, pinned });

// ---- Blocking ------------------------------------------------------------------------------

/** Someone the student blocked, newest first. `username` is null when they have none. */
export type BlockedMember = { userId: string; username: string | null; createdAt: string };

export const getBlocks = () => call<{ blocks: BlockedMember[] }>('GET', '/api/app/blocks');
/** Hides both ways and ends any friendship. Blocking twice is the same as once; they are not told. */
export const blockMember = (userId: string) => call<{ ok: true; blocked: true }>('POST', '/api/app/blocks', { userId });
/** The POST form of unblocking, as a DELETE with a body can be dropped on the way. */
export const unblockMember = (userId: string) =>
  call<{ ok: true; blocked: false }>('POST', '/api/app/blocks/remove', { userId });

// ---- Profiles and the account ----------------------------------------------------------------

export type PublicProfile = {
  username: string;
  headline: string | null;
  university: string | null;
  joined: string | null;
  games: {
    rank: number;
    total: number;
    gamesPlayed: number;
    players: number;
    best: { key: string; label: string; path: string; points: number; players: number }[];
  } | null;
  cv: { label: string; range: string } | null;
  streak: { current: number; activeDays: number } | null;
  links: { platform: string; label: string; url: string; verified: boolean }[];
};
export type ProfileSettings = {
  username: string | null;
  isPublic: boolean;
  adultConfirmed: boolean;
  headline: string | null;
  showGames: boolean;
  showCv: boolean;
  showStreak: boolean;
  links: { platform: string; url: string; verified: boolean }[];
  linkedProviders: string[];
};
export type ProfileVisibility = Pick<ProfileSettings, 'isPublic' | 'showGames' | 'showCv' | 'showStreak'>;
export type Account = {
  username: string | null;
  university: string | null;
  universityVerified: boolean;
  usernameChangedAt: string | null;
  linkedinName: string | null;
  linkedinConnectedAt: string | null;
  linkedinUrl: string | null;
  linkedinPublic: boolean;
};

export const getPublicProfile = (username: string) =>
  call<PublicProfile>('GET', `/api/app/profiles/${encodeURIComponent(username)}`);
export const getProfileSettings = () => call<ProfileSettings>('GET', '/api/app/profile');
export const saveProfileVisibility = (visibility: ProfileVisibility) =>
  call<ProfileSettings>('POST', '/api/app/profile', visibility);
export const confirmAge = (date: { year: number; month: number; day: number }) =>
  call<{ adultConfirmed: true }>('POST', '/api/app/profile/age', date);
export const saveHeadline = (headline: string) =>
  call<{ headline: string | null }>('POST', '/api/app/profile/headline', { headline });
export const saveProfileLink = (platform: string, url: string) =>
  call<{ platform: string; url: string }>('POST', '/api/app/profile/links', { platform, url });
export const deleteProfileLink = (platform: string) =>
  call<{ platform: string }>('DELETE', `/api/app/profile/links?platform=${encodeURIComponent(platform)}`);
export const getAccount = () => call<Account>('GET', '/api/app/account');
export const saveUsername = (username: string) => call<Account>('POST', '/api/app/account', { username });
export const deleteAccount = () => call<{ ok: true }>('POST', '/api/app/account/delete', { confirm: 'DELETE' });

// ---- Progress and rewards (the journey snapshot) ----------------------------------------------

/**
 * What simplytk.com/progress and /rewards read, in one call: `journey` is the site's
 * JourneySnapshot, `awards` the quest awards counted by action (null before the table
 * exists), `focus` the student's stated focus (null until they answer).
 */
export type ProgressView = {
  journey: import('@/lib/dashboard/snapshot').JourneySnapshot;
  awards: import('@/lib/dashboard/kingdoms').AwardCounts | null;
  focus: unknown;
};
export const getProgress = () => call<ProgressView>('GET', '/api/app/progress');

/** Sets the weekly target on the student's focus: a whole number 1 to 20, or null to clear it. */
export const saveWeeklyTarget = (weeklyTarget: number | null) =>
  call<{ saved: boolean }>('POST', '/api/app/progress/target', { weeklyTarget });

// ---- Drills ------------------------------------------------------------------------------------

/** A server-issued run of a verified drill: the app plays these problems (src/lib/drills/ranked.ts). */
export const startDrillSession = (request: DrillSessionRequest) =>
  call<DrillSession>('POST', '/api/app/drills/session', request);

/** A verified drill's run: the site recomputes the score from the answers. */
export const submitDrillAnswers = (game: string, sessionId: string, answers: unknown[]) =>
  call<DrillScoreSaved>('POST', '/api/app/drills/score', { game, sessionId, answers });

/** A drill without server-checkable answers: the score, held to the game's range. */
export const submitDrillScore = (game: string, score: number) =>
  call<DrillScoreSaved>('POST', '/api/app/drills/score', { game, score });

// ---- Learn technicals --------------------------------------------------------------------------

export type LearnLogEntry = { exerciseId: string; answer: unknown };
export type LearnSaved = { xp: number; xpTotal: number };

/** A finished lesson or review; the site marks the log again before saving it. */
export const completeLearnOnSite = (
  body: ({ lessonId: string } | { track: string }) & { seconds: number; log: LearnLogEntry[] },
) => call<LearnSaved>('POST', '/api/app/learn', body);

// ---- Overall OA leaderboard (preview routes) -------------------------------------------------

export type OaBoardView = 'players' | 'unis' | 'clans';
export type OaGame = { key: string; label: string; path: string };
export type OaBoardEntry = {
  rank: number;
  username: string | null;
  isYou: boolean;
  total: number;
  gamesPlayed: number;
  university: string | null;
  linkedin?: string | null;
};
export type OaGamePoints = { game: string; label: string; path: string; best: number | null; points: number; players: number };
export type OaYou = { rank: number; username: string | null; total: number; gamesPlayed: number; breakdown: OaGamePoints[] };
export type OaPlayersBoard = {
  view: 'players';
  period: BoardPeriod;
  games: OaGame[];
  maxPointsPerGame: number;
  entries: OaBoardEntry[];
  near: OaBoardEntry[];
  totalPlayers: number;
  you: OaYou | null;
};
export type OaUnisBoard = {
  view: 'unis';
  period: BoardPeriod;
  games: OaGame[];
  maxPointsPerGame: number;
  unis: UniBoardEntry[];
  yourUniversity: string | null;
};
export type OaClansBoard = { view: 'clans' } & Clans;
export type OaBoard = OaPlayersBoard | OaUnisBoard | OaClansBoard;

/** simplytk.com/oa-leaderboard, one view per call. `period` is ignored by the clans view. */
export const getOaLeaderboard = (view: OaBoardView, period: BoardPeriod) =>
  call<OaBoard>('GET', `/api/app/oa-leaderboard?view=${view}${view === 'clans' ? '' : `&period=${period}`}`);

// ---- Habit tracker and diary (preview routes) --------------------------------------------------

/** The habit fields the site's form sends, every one each time. */
export type SiteHabitInput = {
  name: string;
  targetPerWeek: number;
  category?: string;
  weight?: number;
  scheduleDays?: number[];
  linkedSource?: string | null;
  linkedCount?: number;
};

/** The student's live habits with their days. `today` is the phone's calendar day. */
export const getHabits = (today: string, tzOffsetMinutes: number) =>
  call<{ habits: unknown[] }>(
    'GET',
    `/api/app/habits?today=${encodeURIComponent(today)}&tzOffsetMinutes=${encodeURIComponent(String(tzOffsetMinutes))}`,
  );
export const addSiteHabit = (input: SiteHabitInput) => call<{ habit: { id: string } }>('POST', '/api/app/habits', input);
export const updateSiteHabit = (id: string, input: SiteHabitInput) =>
  call<{ habit: { id: string } }>('POST', '/api/app/habits/update', { id, ...input });
export const archiveSiteHabit = (id: string) => call<{ ok: true }>('POST', '/api/app/habits/archive', { id });
export const checkinSiteHabit = (habitId: string, day: string, status: 'done' | 'skipped' | 'none') =>
  call<{ day: string; status: string }>('POST', '/api/app/habits/checkin', { habitId, day, status });

export type SiteDiaryEntry = { id: string; day: string; body: string; mood: number | null; updatedAt: string };
export type SiteDiarySummary = { id: string; day: string; preview: string; mood: number | null; updatedAt: string };

export const getDiary = () => call<{ entries: SiteDiarySummary[] }>('GET', '/api/app/diary');
export const getDiaryDay = (day: string) =>
  call<{ entry: SiteDiaryEntry | null }>('GET', `/api/app/diary?day=${encodeURIComponent(day)}`);
export const saveSiteDiary = (day: string, body: string, mood: number | null) =>
  call<{ entry: SiteDiaryEntry }>('POST', '/api/app/diary', { day, body, mood });
/** The POST form of deleting a day, as a DELETE with a body can be dropped on the way. */
export const removeSiteDiary = (day: string) => call<{ ok: true }>('POST', '/api/app/diary/remove', { day });

// ---- Submit an opening (preview route) ---------------------------------------------------------

export type ContributionExtract = {
  company: string | null;
  title: string | null;
  programme_type: string | null;
  sector: string | null;
  deadline: string | null;
  eligibility: string | null;
  role_type: string | null;
  confidence: number | string | null;
};

/** An opening the tracker is missing. `email` falls back to the account's on the site. */
export const submitContribution = (input: { url: string; notes?: string; email?: string }) =>
  call<{ ok: true; extracted: ContributionExtract | null }>('POST', '/api/app/contributions', input);

// ---- Feedback ----------------------------------------------------------------------------

/** A bug report or feedback for the team (src/lib/feedback.ts builds the body). */
export const sendFeedback = (input: FeedbackBody) =>
  call<{ ok: true; id: string; screenshotSaved: boolean }>('POST', '/api/app/feedback', input);

// ---- Study time (preview routes) ---------------------------------------------------------------

/**
 * Study time on simplytk.com, in the same log as the website's focus timer (/focus). Pure
 * parsing and the queue's rules are in src/lib/study.ts.
 */
export const getStudyStats = () => call<unknown>('GET', withZone('/api/app/study'));

/** One session; `id` is the phone's, so an upload sent twice is one row on the site. */
export const logStudySession = (body: { id: string; startedAt: string; minutes: number; subject?: string; tz?: string }) =>
  call<{ session: { id: string; minutes: number; day: string; subject: string } }>('POST', '/api/app/study/sessions', body);

export const getStudyBoard = (period: 'week' | 'all') =>
  call<unknown>('GET', withZone('/api/app/study/leaderboard', { period }));

/** Show (or stop showing) the student's study time to friends who share theirs. */
export const setStudySharing = (share: boolean) => call<{ sharing: boolean }>('POST', '/api/app/study/sharing', { share });
