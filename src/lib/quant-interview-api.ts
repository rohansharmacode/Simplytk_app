import { call, type AiQuota, type AiTier, type Option } from '@/lib/site-api';

/**
 * The quant interviewer's endpoint on simplytk.com, `/api/app/quant-interview`, wrapping the
 * site's /quant-interview. The site builds the plan, keeps the answers and marks everything;
 * the app holds the questions and clocks it is handed, as the web page does. Types follow the
 * site's src/lib/quant-interview.ts.
 */

export type QuantRoundKind = 'mental_maths' | 'probability' | 'market_making' | 'estimation' | 'behavioural';

export type QuantLength = 'full' | 'short';

/** A firm style: which rounds run, and how much each counts in the overall band. */
export type QuantStyle = {
  id: string;
  label: string;
  blurb: string;
  rounds: QuantRoundKind[];
  weights: Partial<Record<QuantRoundKind, number>>;
};

/** One spoken question (probability, estimation or behavioural) as the app is given it. */
export type QuantQuestion = {
  prompt: string;
  /** A probability question with an exact answer: how that answer is written. */
  unit?: 'percent' | 'value';
  /** An estimation question: the unit of the answer. */
  answerUnit?: string;
  seconds: number;
};

export type QuantMarket = {
  dice: number;
  rounds: number;
  seconds: number;
  explainSeconds: number;
  /** Faces showing at the start; null is hidden. */
  faces: (number | null)[];
};

export type QuantRound =
  | { index: number; kind: 'mental_maths'; intro: string; seconds: number; items: { text: string }[] }
  | { index: number; kind: 'probability'; intro: string; items: QuantQuestion[]; followUpSeconds: number }
  | { index: number; kind: 'market_making'; intro: string; market: QuantMarket }
  | { index: number; kind: 'estimation'; intro: string; items: QuantQuestion[] }
  | { index: number; kind: 'behavioural'; intro: string; items: QuantQuestion[] };

export type QuantSession = {
  id: string;
  style: string;
  length: QuantLength;
  tier: AiTier;
  /** What the interviewer says before the first round. */
  opening: string;
  rounds: QuantRound[];
};

/** The mark for one spoken answer. */
export type QuantItemMark = {
  /** 1 to 5. */
  band: number;
  feedback: string[];
  /** What the interviewer says next. */
  interviewerReply: string;
  /** A probing question to answer next, when the interviewer asks one. */
  followUp: string | null;
  /** Whether a number matched the exact answer, when the question had one. */
  correct: boolean | null;
};

export type MathsMark = {
  attempted: number;
  correct: number;
  skipped: number;
  seconds: number;
  band: number;
  missed: { text: string; answer: number; given: number | null }[];
};

export type MarketQuoteResult = {
  action: 'buy' | 'sell' | 'pass';
  /** What the counterparty did, in the interviewer's words. */
  line: string;
  /** The die shown after the quote, or null when none was left. */
  revealed: number | null;
  faces: (number | null)[];
  position: number;
  cash: number;
  /** That was the last quote. */
  over: boolean;
};

export type QuantReadiness = 'offer_pace' | 'final_round' | 'borderline' | 'not_yet';

export type QuantReport = {
  bands: Partial<Record<QuantRoundKind, number>>;
  overall: number;
  readiness: QuantReadiness;
  fixFirst: string;
  stats: {
    mathsCorrect?: number;
    mathsAttempted?: number;
    mathsPerMinute?: number;
    probabilityCorrect?: number;
    probabilityAsked?: number;
    marketScore?: number;
    marketEdgeLostPerRound?: number;
    intervalContainedTruth?: boolean;
  };
};

export type SavedQuantInterview = {
  id: string;
  style: string;
  length: QuantLength;
  report: QuantReport;
  createdAt: string;
};

/** A model answer for a question that was marked, shown once the interview is finished. */
export type QuantModelAnswer = {
  roundIndex: number;
  itemIndex: number;
  prompt: string;
  answer: string;
  transcript: string;
};

export type QuantInterviewSetup = {
  quota: AiQuota;
  /** A pass keeps past reports; without one `sessions` is empty. */
  pass: boolean;
  sessions: SavedQuantInterview[];
  styles: QuantStyle[];
  /** `full` and `short`, with the site's label for each. */
  lengths: Option[];
};

export type QuantAnswerInput = {
  sessionId: string;
  roundIndex: number;
  itemIndex: number;
  part: 'answer' | 'follow_up';
  transcript: string;
  seconds: number;
  /** A typed final number, for a probability question with an exact answer. */
  typed: number | null;
  /** A typed range, for an estimation question. */
  interval: { low: number | null; high: number | null } | null;
};

const PATH = '/api/app/quant-interview';

export const getQuantInterview = () => call<QuantInterviewSetup>('GET', PATH);

export const startQuantInterview = (style: string, length: QuantLength) =>
  call<QuantSession>('POST', PATH, { action: 'start', style, length });

export const submitQuantMaths = (sessionId: string, roundIndex: number, answers: (number | null)[], seconds: number) =>
  call<MathsMark>('POST', PATH, { action: 'maths', sessionId, roundIndex, answers, seconds });

export const quoteQuantMarket = (
  sessionId: string,
  roundIndex: number,
  quote: { bid: number; ask: number; timedOut: boolean },
) => call<MarketQuoteResult>('POST', PATH, { action: 'quote', sessionId, roundIndex, ...quote });

export const submitQuantAnswer = (input: QuantAnswerInput) => call<QuantItemMark>('POST', PATH, { action: 'answer', ...input });

export const finishQuantInterview = (sessionId: string) => call<QuantReport>('POST', PATH, { action: 'finish', sessionId });

export const getQuantAnswers = (sessionId: string) =>
  call<{ answers: QuantModelAnswer[] }>('POST', PATH, { action: 'answers', sessionId }).then((r) => r.answers);
