import type { Tone } from '@/constants/theme';
import { parseNumber } from '@/lib/daily/answers';
import type {
  MarketQuoteResult,
  QuantItemMark,
  QuantModelAnswer,
  QuantQuestion,
  QuantReadiness,
  QuantRound,
  QuantRoundKind,
  QuantSession,
  QuantStyle,
} from '@/lib/quant-interview-api';
import type { AiQuota } from '@/lib/site-api';

/**
 * The quant interviewer, played natively: the wording, the order of the rounds and the
 * small sums the screen needs. The site builds the plan and marks every answer
 * (src/lib/quant-interview.ts and quant-interview.functions.ts on simplytk.com); the words
 * here are the site's own.
 */

export const QUANT_ROUND_KINDS: QuantRoundKind[] = ['mental_maths', 'probability', 'market_making', 'estimation', 'behavioural'];

export const QUANT_ROUND_LABELS: Record<QuantRoundKind, string> = {
  mental_maths: 'Mental maths',
  probability: 'Probability and EV',
  market_making: 'Market making',
  estimation: 'Estimation and betting',
  behavioural: 'Behavioural',
};

/** What each round tests, in one line. */
export const QUANT_ROUND_TESTS: Record<QuantRoundKind, string> = {
  mental_maths: 'Speed and accuracy under a clock, the way the opening tests measure it.',
  probability:
    'Whether you reach the right number and, above all, whether the method you say aloud is one an interviewer would trust.',
  market_making:
    'Quoting around a fair value you have to work out, widening for what you do not know, and moving your market after a fill.',
  estimation: 'Decomposing an unknown into things you do know, and giving an interval you would actually bet on.',
  behavioural: 'Honesty about risk and being wrong, specifics, and why trading rather than anything else.',
};

/** A sample of each round, as on the site's cards: a tag and a specimen. */
export const QUANT_ROUND_SPECIMENS: Record<QuantRoundKind, { tag: string; sample: string; spoken: string }> = {
  mental_maths: { tag: 'Speed under the clock', sample: '17 × 24 = 408', spoken: '17 times 24 is 408' },
  probability: { tag: 'Show your method', sample: 'P = 11/36', spoken: 'P equals 11 over 36' },
  market_making: { tag: 'Quote, widen, adjust', sample: '98 @ 102', spoken: '98 at 102' },
  estimation: { tag: 'Bet on a range', sample: '~2 × 10⁴', spoken: 'about 2 times 10 to the 4' },
  behavioural: { tag: 'Risk, mistakes, why trading', sample: 'Why trading?', spoken: 'Why trading?' },
};

/** The drill that trains each round: a simplytk.com path, native in the app where it can be. */
export const QUANT_ROUND_DRILLS: Record<QuantRoundKind, { label: string; path: string }> = {
  mental_maths: { label: 'Mental Maths drill', path: '/mental-maths' },
  probability: { label: 'Probability drill', path: '/probability' },
  market_making: { label: 'Make a Market', path: '/make-market' },
  estimation: { label: 'Fermi Estimation', path: '/fermi' },
  behavioural: { label: 'Firm Prep questions', path: '/interview-prep' },
};

export const QUANT_READINESS_LABELS: Record<QuantReadiness, string> = {
  offer_pace: 'Offer pace',
  final_round: 'Final-round pace',
  borderline: 'Borderline',
  not_yet: 'Not yet',
};

export const QUANT_READINESS_LINES: Record<QuantReadiness, string> = {
  offer_pace:
    'Every round at or near the standard candidates who get offers reach. Keep the reps up and vary the styles so nothing is rehearsed.',
  final_round: 'Strong enough to be invited back; one round short of the standard. The fix below is what separates the two.',
  borderline:
    'Some rounds at the standard, others well short. Firms cut at the weakest round, not the average, so that is where to work.',
  not_yet:
    'Below the standard in most rounds. That is normal before the drills; run the linked ones for a week and come back.',
};

const BAND_LABELS: Record<number, string> = {
  1: 'Not there',
  2: 'Developing',
  3: 'Solid',
  4: 'Strong',
  5: 'Offer standard',
};

/** The site will not mark an answer shorter than this. */
export const MIN_TRANSCRIPT_CHARS = 12;

/** The question after the market, shown on screen. */
export const MARKET_EXPLAIN_QUESTION =
  'Talk me through your quotes: how you priced them, why that width, and what you did after the fills.';

/** What the interviewer says once the market closes. */
export const MARKET_EXPLAIN_LINE =
  'Thanks. Now talk me through your quotes: how you priced them, why that width, and what you did after the fills.';

export const NO_ANSWER_LINE = 'No answer in time. Let’s move on.';

export const QUOTE_HINT = 'Give a bid and a higher offer, like 15 at 17.';

/** The rounds shown, at most, under Your interviews, as on the site. */
export const HISTORY_SHOWN = 8;

/** Whether today's interviews are all used: no full-depth, quick or saved run left. */
export function quotaUsedUp(quota: AiQuota): boolean {
  return !quota.pass && quota.credits <= 0 && quota.freeLeft <= 0 && quota.quickLeft <= 0;
}

/** A band from 1 to 5. */
export function band(value: number): number {
  return Math.max(1, Math.min(5, Math.round(Number(value) || 1)));
}

export function bandLabel(value: number): string {
  return BAND_LABELS[band(value)] ?? '';
}

/** Green from 4, amber from 3, red below, as on the site. */
export function bandTone(value: number): Tone {
  if (value >= 4) return 'green';
  if (value >= 3) return 'amber';
  return 'red';
}

export function readinessTone(readiness: QuantReadiness): Tone {
  switch (readiness) {
    case 'offer_pace':
      return 'green';
    case 'final_round':
      return 'blue';
    case 'borderline':
      return 'amber';
    default:
      return 'red';
  }
}

/** 3 as "3.0", 3.46 as "3.5". */
export function formatBand(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

/** The round to work on first: the lowest band, the heavier weight breaking a tie. */
export function weakestRound(
  weights: QuantStyle['weights'] | undefined,
  bands: Partial<Record<QuantRoundKind, number>>,
): QuantRoundKind | null {
  let out: QuantRoundKind | null = null;
  for (const kind of QUANT_ROUND_KINDS) {
    const value = bands[kind];
    if (value === undefined) continue;
    const best = out === null ? undefined : bands[out];
    if (out === null || best === undefined || value < best) out = kind;
    else if (value === best && (weights?.[kind] ?? 0) > (weights?.[out] ?? 0)) out = kind;
  }
  return out;
}

/** The rounds a report has a band for, in the interview's order. */
export function reportRounds(bands: Partial<Record<QuantRoundKind, number>>): QuantRoundKind[] {
  return QUANT_ROUND_KINDS.filter((kind) => bands[kind] !== undefined);
}

/** "Full round, about 25 minutes" as a name and a detail. */
export function splitLengthLabel(label: string): { name: string; detail: string } {
  const at = label.indexOf(', ');
  if (at < 0) return { name: label, detail: '' };
  const detail = label.slice(at + 2);
  return { name: label.slice(0, at), detail: detail.charAt(0).toUpperCase() + detail.slice(1) };
}

// ---- The interview's order -----------------------------------------------------------------

/** The spoken questions of a round; the sprint and the market have none. */
export function questionsOf(round: QuantRound | null | undefined): QuantQuestion[] {
  if (!round || round.kind === 'mental_maths' || round.kind === 'market_making') return [];
  return round.items;
}

export type QuantStep =
  | { kind: 'item'; roundIndex: number; itemIndex: number }
  | { kind: 'round'; roundIndex: number }
  | { kind: 'finish' };

/** After a round: the next round's introduction, or the report. */
export function stepAfterRound(session: QuantSession, roundIndex: number): QuantStep {
  return session.rounds[roundIndex + 1] ? { kind: 'round', roundIndex: roundIndex + 1 } : { kind: 'finish' };
}

/** After a question (and its follow-up): the round's next question, or what follows the round. */
export function stepAfterItem(session: QuantSession, roundIndex: number, itemIndex: number): QuantStep {
  const items = questionsOf(session.rounds[roundIndex]);
  if (items[itemIndex + 1]) return { kind: 'item', roundIndex, itemIndex: itemIndex + 1 };
  return stepAfterRound(session, roundIndex);
}

/** The question on screen: the item, its follow-up, or the explanation after the market. */
export function questionText(
  round: QuantRound | null | undefined,
  itemIndex: number,
  part: 'answer' | 'follow_up',
  followUp: string | null,
): string {
  if (!round || round.kind === 'mental_maths') return '';
  if (round.kind === 'market_making') return MARKET_EXPLAIN_QUESTION;
  if (part === 'follow_up') return followUp ?? '';
  return round.items[itemIndex]?.prompt ?? '';
}

/** The clock on a follow-up: the round's own, or a minute. */
export function followUpClock(round: QuantRound): number {
  return round.kind === 'probability' ? round.followUpSeconds : 60;
}

/** The most seconds an answer may claim, as the site caps them. */
export function answerCap(round: QuantRound, itemIndex: number, part: 'answer' | 'follow_up'): number {
  if (round.kind === 'mental_maths') return round.seconds;
  if (round.kind === 'market_making') return round.market.explainSeconds;
  if (part === 'follow_up') return round.kind === 'probability' ? round.followUpSeconds : 90;
  return round.items[itemIndex]?.seconds ?? 120;
}

/** Whole seconds from `startedAt` to `now`, from 1 to `cap`. */
export function secondsUsed(startedAt: number, now: number, cap: number): number {
  return Math.max(1, Math.min(cap, Math.round((now - startedAt) / 1000)));
}

export function canMark(text: string): boolean {
  return text.trim().length >= MIN_TRANSCRIPT_CHARS;
}

// ---- What the interviewer says -------------------------------------------------------------

/** The dice as a sentence the interviewer can say. */
export function describeFaces(faces: (number | null)[]): string {
  const shown = faces.filter((f): f is number => f !== null);
  const hidden = faces.length - shown.length;
  const shownText =
    shown.length === 0 ? 'none of the dice showing' : `${shown.length === 1 ? 'one die showing a' : 'dice showing'} ${shown.join(', ')}`;
  return `${shownText}, ${hidden} still hidden`;
}

export function marketOpeningLine(faces: (number | null)[]): string {
  return `We have ${describeFaces(faces)}. Make me a market.`;
}

export function nextMarketLine(revealed: number | null): string {
  return `${revealed === null ? '' : `The next die is a ${revealed}. `}Make me a new market.`;
}

export function mathsResultLine(correct: number, attempted: number): string {
  return `Time. ${correct} right out of ${attempted}. Let’s move on.`;
}

/** The contract's settlement once every die is showing, else null. */
export function settlement(faces: (number | null)[]): number | null {
  if (!faces.length || faces.some((f) => f === null)) return null;
  return faces.reduce<number>((sum, f) => sum + (f ?? 0), 0);
}

// ---- The number boxes ----------------------------------------------------------------------

/** A number typed on the keypad: "12", "-3", "2.5", "12." or "3/4". */
export function boxNumber(raw: string): number | null {
  const parsed = parseNumber(raw.trim().replace(/\.$/, ''));
  if (!parsed) return null;
  const value = parsed.value.n / parsed.value.d;
  return Number.isFinite(value) ? value : null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The final answer a probability box sends, in the question's unit. A percentage box takes
 * a fraction from 0 to 1 as a probability, so 1/6 is sent as 16.67.
 */
export function finalAnswer(raw: string, unit: 'percent' | 'value'): number | null {
  const value = boxNumber(raw);
  if (value === null) return null;
  if (unit === 'percent' && raw.includes('/') && value >= 0 && value <= 1) return round2(value * 100);
  return value;
}

/** A line under the box when the app reads what was typed differently from how it looks. */
export function finalAnswerNote(raw: string, unit: 'percent' | 'value'): string | null {
  if (!raw.trim()) return null;
  const value = finalAnswer(raw, unit);
  if (value === null) return 'That isn’t a number yet.';
  if (raw.includes('/')) return `Sent as ${round2(value)}${unit === 'percent' ? '%' : ''}.`;
  return null;
}

/** The interval two boxes give, each null when empty. */
export function typedInterval(low: string, high: string): { low: number | null; high: number | null } {
  return { low: boxNumber(low), high: boxNumber(high) };
}

/** What's wrong with a typed range, if anything. The site reads the range from the answer when the boxes don't make one. */
export function intervalNote(low: string, high: string): string | null {
  const range = typedInterval(low, high);
  if (!low.trim() && !high.trim()) return null;
  if ((low.trim() && range.low === null) || (high.trim() && range.high === null)) return 'That isn’t a number yet.';
  if (range.low !== null && range.high !== null && range.high <= range.low) return 'The high end should be above the low end.';
  return null;
}

/**
 * A two-sided quote from the bid and offer boxes, as the site takes it: each to the nearest
 * half, the bid at least 0, the offer at most 200 and above the bid.
 */
export function quoteFrom(bid: string, ask: string): { bid: number; ask: number } | { error: string } {
  const b = boxNumber(bid);
  const a = boxNumber(ask);
  if (b === null || a === null) return { error: QUOTE_HINT };
  const bidHalf = Math.round(b * 2) / 2;
  const askHalf = Math.round(a * 2) / 2;
  if (askHalf <= bidHalf || bidHalf < 0 || askHalf > 200) return { error: QUOTE_HINT };
  return { bid: bidHalf, ask: askHalf };
}

/** A maths sprint answer as the site takes it: a number, or null for a skip. */
export function mathsAnswer(raw: string): number | null {
  return boxNumber(raw);
}

// ---- The interview so far ------------------------------------------------------------------

export type QuantLogEntry = {
  kind: QuantRoundKind;
  prompt: string;
  transcript: string;
  mark: QuantItemMark;
  followUp?: { question: string; transcript: string; mark: QuantItemMark };
};

export type QuantMarketLog = {
  quotes: { bid: number | null; ask: number | null; line: string; revealed: number | null }[];
  result: MarketQuoteResult | null;
};

export const EMPTY_MARKET: QuantMarketLog = { quotes: [], result: null };

/** The log with a marked answer added, or a follow-up's mark put on the answer before it. */
export function addToLog(
  log: QuantLogEntry[],
  part: 'answer' | 'follow_up',
  entry: { kind: QuantRoundKind; prompt: string; transcript: string; mark: QuantItemMark },
): QuantLogEntry[] {
  if (part === 'follow_up') {
    const last = log[log.length - 1];
    if (!last) return log;
    return [...log.slice(0, -1), { ...last, followUp: { question: entry.prompt, transcript: entry.transcript, mark: entry.mark } }];
  }
  return [...log, entry];
}

/** The market with a quote added. */
export function addQuote(
  market: QuantMarketLog,
  quote: { bid: number; ask: number; timedOut: boolean },
  result: MarketQuoteResult,
): QuantMarketLog {
  return {
    quotes: [
      ...market.quotes,
      {
        bid: quote.timedOut ? null : quote.bid,
        ask: quote.timedOut ? null : quote.ask,
        line: result.line,
        revealed: result.revealed,
      },
    ],
    result,
  };
}

/** Whether anything has been marked, so ending early can still give a report. */
export function anythingMarked(log: QuantLogEntry[], mathsMarked: boolean, market: QuantMarketLog): boolean {
  return log.length > 0 || mathsMarked || !!market.result?.over;
}

/** The model answer for a question, once the interview is finished. */
export function modelAnswerFor(answers: QuantModelAnswer[] | null | undefined, prompt: string): string | null {
  return answers?.find((a) => a.prompt === prompt)?.answer ?? null;
}
