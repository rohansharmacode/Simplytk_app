/**
 * Make a Market, as on simplytk.com/make-market: quote a two-sided market on the total of some
 * dice and let a mix of informed and uninformed flow trade against you. The game itself (the
 * posterior, the counterparty, the scoring) is the site's make-market.ts, vendored in
 * src/lib/drills/site. This file holds what the screen adds on top: the setups' wording,
 * reading the typed quote, the round's message and the scorecard's notes.
 */
import {
  fairValue,
  MM_PRESETS,
  submitQuote,
  type CounterpartyAction,
  type MarketMakerScore,
  type MarketMakerState,
  type RoundResult,
} from './site/make-market';

export type MmDifficulty = keyof typeof MM_PRESETS;

export const MM_DIFFICULTIES: readonly MmDifficulty[] = ['easy', 'medium', 'hard'];

export const MM_LABELS: Record<MmDifficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export const MM_BLURBS: Record<MmDifficulty, string> = {
  easy: '4 dice, 2 shown, 2 quotes. 45s each. Gentler flow.',
  medium: '5 dice, 1 shown, 3 quotes. 35s each. The ranked setup on the site.',
  hard: '6 dice, 1 shown, 4 quotes. 25s each. Mostly informed flow.',
};

/** A whole number as it is, anything else to `dp` places. */
export function fmt(value: number, dp = 1): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(dp);
}

export function signed(value: number, dp = 1): string {
  return value > 0 ? `+${fmt(value, dp)}` : fmt(value, dp);
}

/** A typed price: spaces dropped, and a comma read as a decimal point (some keypads type one). */
export function parsePrice(text: string): number {
  const cleaned = text.replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d*\.?\d*$/.test(cleaned) || !/\d/.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}

export type QuoteCheck = { ok: true; bid: number; ask: number } | { ok: false; error: string };

/** The site's checks on a quote: both prices, and the ask above the bid. */
export function checkQuote(bidText: string, askText: string): QuoteCheck {
  const bid = parsePrice(bidText);
  const ask = parsePrice(askText);
  if (Number.isNaN(bid) || Number.isNaN(ask)) return { ok: false, error: 'Enter both a bid and an ask.' };
  if (ask <= bid) return { ok: false, error: 'Your ask has to be above your bid.' };
  return { ok: true, bid, ask };
}

/**
 * Running out of time forfeits the round: the site books a market 12 either side of fair (which
 * almost nobody trades on) and scores the round as a forfeit.
 */
export function timeOutRound(state: MarketMakerState, random: () => number = Math.random): MarketMakerState {
  const fair = fairValue(state);
  return submitQuote(state, fair - 12, fair + 12, random, true);
}

/** The headline after a quote. */
export function roundMessage(last: RoundResult): string {
  if (last.timedOut) return 'Out of time. Round forfeited.';
  if (last.action === 'buy') return `They lifted your offer at ${fmt(last.ask)}, you are short.`;
  if (last.action === 'sell') return `They hit your bid at ${fmt(last.bid)}, you are long.`;
  return 'No trade.';
}

/** What the fill says about the hidden dice. */
export function fairHint(action: CounterpartyAction): string {
  if (action === 'buy') return 'They bought: the total is probably higher. Raise your market.';
  if (action === 'sell') return 'They sold: the total is probably lower. Lower your market.';
  return 'A die was revealed.';
}

/** A quote within 0.05 of the best available counts as a good one. */
export function isGoodQuote(last: RoundResult): boolean {
  return last.quoteEv >= last.bestEv - 0.05;
}

/** The scorecard's coaching notes, worded as on the site. */
export function scorecardNotes(score: MarketMakerScore): string[] {
  const widthRatio = score.bestAverageWidth > 0 ? score.averageWidth / score.bestAverageWidth : 1;
  const notes: string[] = [];
  if (Math.abs(score.centringBias) >= 0.75) {
    notes.push(
      score.centringBias < 0
        ? `Your mids averaged ${fmt(Math.abs(score.centringBias), 1)} below fair value. You are quoting systematically low, work out the fair first, then build the market around it.`
        : `Your mids averaged ${fmt(score.centringBias, 1)} above fair value. You are quoting systematically high.`,
    );
  }
  if (widthRatio < 0.7) {
    notes.push(
      'Your markets were tighter than optimal. Tight looks confident, but the informed flow only trades when you are wrong, so a tight market mostly buys you adverse selection.',
    );
  } else if (widthRatio > 1.4) {
    notes.push(
      'Your markets were wider than optimal. Wide protects you from being picked off, but the uninformed flow walks away and you earn nothing.',
    );
  }
  if (score.skewOpportunities > 0 && score.skewFollowed < score.skewOpportunities) {
    const missed = score.skewOpportunities - score.skewFollowed;
    notes.push(
      `You were traded against ${score.skewOpportunities} time${score.skewOpportunities === 1 ? '' : 's'} where the fair value moved, and you failed to move your market with it ${missed} time${missed === 1 ? '' : 's'}. When someone lifts your offer, that is information: raise your market.`,
    );
  }
  if (notes.length === 0) {
    notes.push(
      'Well centred, sensibly wide, and you moved your market after being traded against. That is what the round is looking for.',
    );
  }
  return notes;
}

/** The quote number the header shows: the one being made, or the last one made. */
export function quoteNumber(state: MarketMakerState, quoting: boolean): number {
  return Math.min(state.history.length + (quoting ? 1 : 0), state.settings.rounds);
}
