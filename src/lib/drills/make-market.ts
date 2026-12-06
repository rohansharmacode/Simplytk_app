/**
 * Make-a-market game: the player quotes a two-sided market and a counterparty
 * trades against them, which is the exercise trading firms actually run in
 * interviews (Optiver, IMC, SIG, Jane Street).
 *
 * The counterparty is a mix of informed and uninformed flow, which is what
 * makes market making a real decision:
 *
 *  - informed flow knows the settlement value and only trades when the quote
 *    is clearly wrong, so every fill from it loses money (adverse selection);
 *  - uninformed flow trades either way but walks if the quote is too far from
 *    public fair value, so a wide quote earns nothing.
 *
 * Quote too tight and the informed traders pick you off; quote too wide and
 * the uninformed flow leaves. The optimal width therefore grows with how much
 * is still hidden, which is the lesson the game is built to teach.
 *
 * Everything is exact: the posterior over the hidden dice is enumerated, so
 * fair value, the expected P&L of any quote and the best available quote can
 * all be computed rather than estimated. That lets the game score decisions
 * instead of outcomes.
 */

export type CounterpartyAction = 'buy' | 'sell' | 'pass';

export interface MarketMakerSettings {
  /** Total dice in the settlement sum. */
  dice: number;
  /** Dice visible before the first quote. */
  revealedAtStart: number;
  /** Quote rounds per game; one die is revealed after each. */
  rounds: number;
  seconds: number;
  /** Share of flow that knows the settlement value. */
  pInformed: number;
  /** Informed flow only trades when it has at least this much edge. */
  informedEdge: number;
  /**
   * How quickly uninformed flow dries up as the quote moves away from fair:
   * the chance it trades decays by exp(-decay x distance). Higher means
   * fussier counterparties and a tighter optimal market.
   */
  noiseDecay: number;
}

export const MM_PRESETS: Record<'easy' | 'medium' | 'hard', MarketMakerSettings> = {
  easy: {
    dice: 4,
    revealedAtStart: 2,
    rounds: 2,
    seconds: 45,
    pInformed: 0.3,
    informedEdge: 1,
    noiseDecay: 0.25,
  },
  medium: {
    dice: 5,
    revealedAtStart: 1,
    rounds: 3,
    seconds: 35,
    pInformed: 0.45,
    informedEdge: 0.5,
    noiseDecay: 0.32,
  },
  hard: {
    dice: 6,
    revealedAtStart: 1,
    rounds: 4,
    seconds: 25,
    pInformed: 0.6,
    informedEdge: 0.5,
    noiseDecay: 0.4,
  },
};

/** One possible assignment of the still-hidden dice, with its probability. */
interface Belief {
  hidden: number[];
  p: number;
}

export interface MarketMakerState {
  settings: MarketMakerSettings;
  /** True face of every die. */
  values: number[];
  /** Indices currently hidden, in the order they will be revealed. */
  hiddenIndices: number[];
  revealed: boolean[];
  /** Posterior over the hidden faces, updated by reveals and by order flow. */
  beliefs: Belief[];
  position: number;
  /** Cash from fills; final P&L is cash + position * settlement. */
  cash: number;
  round: number;
  history: RoundResult[];
}

export interface RoundResult {
  round: number;
  bid: number;
  ask: number;
  /** Correct fair value when the quote was made. */
  fair: number;
  /** Expected P&L of the quote the player made. */
  quoteEv: number;
  /** Expected P&L of the best quote available. */
  bestEv: number;
  bestBid: number;
  bestAst: number;
  action: CounterpartyAction;
  /** Fair value after the reveal and the order-flow update. */
  fairAfter: number;
  positionAfter: number;
  /** The player never posted a market; scored as forfeiting the round. */
  timedOut?: boolean;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** Every assignment of `count` dice, each equally likely. */
function enumerateHidden(count: number): Belief[] {
  let beliefs: Belief[] = [{ hidden: [], p: 1 }];
  for (let i = 0; i < count; i++) {
    const next: Belief[] = [];
    for (const belief of beliefs) {
      for (let face = 1; face <= 6; face++) {
        next.push({ hidden: [...belief.hidden, face], p: belief.p / 6 });
      }
    }
    beliefs = next;
  }
  return beliefs;
}

export function createGame(
  settings: MarketMakerSettings,
  roll: () => number = () => randomInt(1, 6),
): MarketMakerState {
  const values = Array.from({ length: settings.dice }, roll);
  const revealed = values.map((_, i) => i < settings.revealedAtStart);
  const hiddenIndices = revealed
    .map((isRevealed, index) => (isRevealed ? -1 : index))
    .filter((index) => index >= 0);
  return {
    settings,
    values,
    hiddenIndices,
    revealed,
    beliefs: enumerateHidden(hiddenIndices.length),
    position: 0,
    cash: 0,
    round: 1,
    history: [],
  };
}

/** Sum of the dice the player can see. */
export function visibleSum(state: MarketMakerState): number {
  return state.values.reduce((sum, value, i) => sum + (state.revealed[i] ? value : 0), 0);
}

/** Settlement value once everything is revealed. */
export function settlementValue(state: MarketMakerState): number {
  return state.values.reduce((sum, value) => sum + value, 0);
}

/** Distribution over the settlement value given everything known so far. */
export function valueDistribution(state: MarketMakerState): Map<number, number> {
  const base = visibleSum(state);
  const dist = new Map<number, number>();
  for (const belief of state.beliefs) {
    const total = base + belief.hidden.reduce((sum, face) => sum + face, 0);
    dist.set(total, (dist.get(total) ?? 0) + belief.p);
  }
  return dist;
}

/** E[settlement | everything known], i.e. the correct mid to quote around. */
export function fairValue(state: MarketMakerState): number {
  let fair = 0;
  for (const [value, p] of valueDistribution(state)) fair += value * p;
  return fair;
}

/**
 * Probability the counterparty buys at `ask` / sells at `bid` when the true
 * settlement is `value`. Informed flow trades only with edge; uninformed flow
 * picks a side at random but walks away from a price too far from fair.
 */
function actionProbabilities(
  value: number,
  bid: number,
  ask: number,
  fair: number,
  settings: MarketMakerSettings,
): { buy: number; sell: number } {
  const { pInformed, informedEdge, noiseDecay } = settings;
  const informedBuys = value > ask + informedEdge ? 1 : 0;
  const informedSells = value < bid - informedEdge ? 1 : 0;
  // Uninformed flow still trades away from fair, just less often the further
  // the quote is, so widening trades volume for margin instead of switching
  // the flow off at a cliff edge.
  const noiseBuys = 0.5 * Math.exp(-noiseDecay * Math.max(0, ask - fair));
  const noiseSells = 0.5 * Math.exp(-noiseDecay * Math.max(0, fair - bid));
  return {
    buy: pInformed * informedBuys + (1 - pInformed) * noiseBuys,
    sell: pInformed * informedSells + (1 - pInformed) * noiseSells,
  };
}

/**
 * Expected P&L of quoting `bid` at `ask`, marking any fill to the settlement
 * value. The counterparty buying means the player is short at the ask.
 */
export function quoteExpectedValue(state: MarketMakerState, bid: number, ask: number): number {
  const outcomes = [...valueDistribution(state)];
  const fair = outcomes.reduce((sum, [value, p]) => sum + value * p, 0);
  return evFromOutcomes(outcomes, fair, bid, ask, state.settings);
}

/** Shared inner loop so a grid search does not rebuild the posterior each time. */
function evFromOutcomes(
  outcomes: [number, number][],
  fair: number,
  bid: number,
  ask: number,
  settings: MarketMakerSettings,
): number {
  let ev = 0;
  for (const [value, p] of outcomes) {
    const { buy, sell } = actionProbabilities(value, bid, ask, fair, settings);
    ev += p * (buy * (ask - value) + sell * (value - bid));
  }
  return ev;
}

/** The highest-EV quote available, searched on the half-point grid. */
export function bestQuote(state: MarketMakerState): { bid: number; ask: number; ev: number } {
  const outcomes = [...valueDistribution(state)];
  const fair = outcomes.reduce((sum, [value, p]) => sum + value * p, 0);
  const centre = Math.round(fair * 2) / 2;
  let best = { bid: centre - 0.5, ask: centre + 0.5, ev: -Infinity };
  for (let halfBelow = 0; halfBelow <= 24; halfBelow++) {
    for (let halfAbove = 0; halfAbove <= 24; halfAbove++) {
      const bid = centre - halfBelow / 2;
      const ask = centre + halfAbove / 2;
      if (ask <= bid) continue;
      const ev = evFromOutcomes(outcomes, fair, bid, ask, state.settings);
      if (ev > best.ev) best = { bid, ask, ev };
    }
  }
  return best;
}

/** Draws the counterparty's action for the true settlement value. */
export function drawAction(
  state: MarketMakerState,
  bid: number,
  ask: number,
  random: () => number = Math.random,
): CounterpartyAction {
  const { buy, sell } = actionProbabilities(
    settlementValue(state),
    bid,
    ask,
    fairValue(state),
    state.settings,
  );
  const draw = random();
  if (draw < buy) return 'buy';
  if (draw < buy + sell) return 'sell';
  return 'pass';
}

/**
 * Bayesian update from the counterparty's action. Because informed flow only
 * trades when it has edge, being lifted is evidence the value is high and
 * being hit is evidence it is low, so a player who does not move their market
 * after a fill is quoting the wrong price on the next round.
 */
function updateBeliefsFromAction(
  state: MarketMakerState,
  bid: number,
  ask: number,
  action: CounterpartyAction,
): Belief[] {
  const fair = fairValue(state);
  const base = visibleSum(state);
  const updated = state.beliefs.map((belief) => {
    const value = base + belief.hidden.reduce((sum, face) => sum + face, 0);
    const { buy, sell } = actionProbabilities(value, bid, ask, fair, state.settings);
    const likelihood = action === 'buy' ? buy : action === 'sell' ? sell : 1 - buy - sell;
    return { hidden: belief.hidden, p: belief.p * Math.max(0, likelihood) };
  });
  const total = updated.reduce((sum, belief) => sum + belief.p, 0);
  // A zero-probability observation cannot happen with a correct model, but
  // never let a rounding artefact wipe the posterior out.
  if (total <= 0) return state.beliefs;
  return updated.map((belief) => ({ hidden: belief.hidden, p: belief.p / total }));
}

/** Reveals the next hidden die and conditions the posterior on its face. */
function revealNext(
  state: MarketMakerState,
  beliefs: Belief[],
): {
  revealed: boolean[];
  hiddenIndices: number[];
  beliefs: Belief[];
} {
  if (state.hiddenIndices.length === 0) {
    return { revealed: state.revealed, hiddenIndices: state.hiddenIndices, beliefs };
  }
  const [index, ...rest] = state.hiddenIndices;
  const face = state.values[index];
  const revealed = state.revealed.map((was, i) => (i === index ? true : was));
  const kept = beliefs.filter((belief) => belief.hidden[0] === face);
  const total = kept.reduce((sum, belief) => sum + belief.p, 0);
  const next =
    total > 0
      ? kept.map((belief) => ({ hidden: belief.hidden.slice(1), p: belief.p / total }))
      : enumerateHidden(rest.length);
  return { revealed, hiddenIndices: rest, beliefs: next };
}

/**
 * Plays one quote round: scores the quote against the best available one,
 * draws the counterparty's action, books the fill, then updates beliefs from
 * both the order flow and the newly revealed die.
 */
export function submitQuote(
  state: MarketMakerState,
  bid: number,
  ask: number,
  random: () => number = Math.random,
  timedOut = false,
): MarketMakerState {
  return applyQuote(state, bid, ask, drawAction(state, bid, ask, random), timedOut);
}

/**
 * Books one quote round with the counterparty's action already decided.
 * submitQuote draws the action and calls this; a server that recorded the
 * action calls it directly to rebuild the same game (see replayQuotes).
 */
export function applyQuote(
  state: MarketMakerState,
  bid: number,
  ask: number,
  action: CounterpartyAction,
  timedOut = false,
): MarketMakerState {
  const fair = fairValue(state);
  const best = bestQuote(state);
  const quoteEv = quoteExpectedValue(state, bid, ask);

  let position = state.position;
  let cash = state.cash;
  if (action === 'buy') {
    // They lifted the offer: the player is short at the ask.
    position -= 1;
    cash += ask;
  } else if (action === 'sell') {
    position += 1;
    cash -= bid;
  }

  const afterFlow = updateBeliefsFromAction(state, bid, ask, action);
  const revealedState = revealNext(state, afterFlow);
  const next: MarketMakerState = {
    ...state,
    ...revealedState,
    position,
    cash,
    round: state.round + 1,
    history: [...state.history],
  };

  next.history.push({
    round: state.round,
    bid,
    ask,
    fair,
    quoteEv,
    bestEv: best.ev,
    bestBid: best.bid,
    bestAst: best.ask,
    action,
    fairAfter: fairValue(next),
    positionAfter: position,
    timedOut,
  });
  return next;
}

/** One quote as a server records it, enough to rebuild the game from the dice. */
export interface RecordedQuote {
  bid: number;
  ask: number;
  action: CounterpartyAction;
  timedOut?: boolean;
}

/**
 * Rebuilds a game from its dice and the quotes made so far. The posterior
 * is large and the fills were random, so a server keeps the faces and the
 * quotes rather than the state, and replays them on each request: the same
 * dice and the same actions give exactly the same state every time.
 */
export function replayQuotes(
  settings: MarketMakerSettings,
  values: number[],
  quotes: RecordedQuote[],
): MarketMakerState {
  const faces = [...values];
  let state = createGame(settings, () => faces.shift() ?? 1);
  for (const quote of quotes) {
    state = applyQuote(state, quote.bid, quote.ask, quote.action, quote.timedOut ?? false);
  }
  return state;
}

export interface MarketMakerScore {
  /** Realised P&L once the position settles: luck plus skill. */
  realisedPnl: number;
  /** Expected P&L of the quotes made: skill only, no dice luck. */
  expectedPnl: number;
  /** Expected P&L of the best quotes available. */
  bestPnl: number;
  /** Expected P&L given up by quoting sub-optimally; 0 is perfect. */
  edgeLost: number;
  /** 0-1000 leaderboard score, 1000 = quoted optimally every round. */
  score: number;
  /** Average signed distance from fair: negative means quoting too low. */
  centringBias: number;
  /** Average |mid - fair|. */
  centringError: number;
  /** Average quoted width. */
  averageWidth: number;
  /** Average width of the best quotes. */
  bestAverageWidth: number;
  /** Fills where the market should have been moved, and whether it was. */
  skewOpportunities: number;
  skewFollowed: number;
}

/**
 * Expected edge given up per round that costs the full 1000 points. Calibrated
 * by simulation so the scale separates the play it should: quoting the optimal
 * market scores 1000, a sensible market around the right fair value lands in
 * the 900s, a market that is much too tight or badly off-centre lands in the
 * 500-750 range, and ignoring the hidden dice altogether scores near zero.
 */
export const EDGE_LOST_FOR_ZERO = 1.5;

export function scoreGame(state: MarketMakerState): MarketMakerScore {
  const settlement = settlementValue(state);
  const realisedPnl = state.cash + state.position * settlement;
  const rounds = state.history.length;

  let expectedPnl = 0;
  let bestPnl = 0;
  let biasTotal = 0;
  let errorTotal = 0;
  let widthTotal = 0;
  let bestWidthTotal = 0;
  let skewOpportunities = 0;
  let skewFollowed = 0;

  state.history.forEach((entry, index) => {
    // Running out of time forfeits the round outright. Otherwise the widest
    // possible market, which trades with nobody and so loses nothing, would
    // score better than an honest but slightly mispriced quote, and never
    // playing would beat playing badly.
    expectedPnl += entry.timedOut ? entry.bestEv - EDGE_LOST_FOR_ZERO : entry.quoteEv;
    bestPnl += entry.bestEv;
    const mid = (entry.bid + entry.ask) / 2;
    biasTotal += mid - entry.fair;
    errorTotal += Math.abs(mid - entry.fair);
    widthTotal += entry.ask - entry.bid;
    bestWidthTotal += entry.bestAst - entry.bestBid;

    // Did the player move their market in the direction of the fill? Only
    // counted when the correct fair value actually moved that way, and only
    // when there was a following round to move in.
    const next = state.history[index + 1];
    if (!next || entry.action === 'pass') return;
    const shouldMoveUp = entry.action === 'buy';
    const fairMoved = entry.fairAfter - entry.fair;
    if (shouldMoveUp ? fairMoved <= 0 : fairMoved >= 0) return;
    skewOpportunities += 1;
    const nextMid = (next.bid + next.ask) / 2;
    const moved = nextMid - mid;
    if (shouldMoveUp ? moved > 0 : moved < 0) skewFollowed += 1;
  });

  const edgeLost = Math.max(0, bestPnl - expectedPnl);
  const perRoundLoss = rounds > 0 ? edgeLost / rounds : 0;
  const score = Math.max(0, Math.round(1000 * (1 - perRoundLoss / EDGE_LOST_FOR_ZERO)));

  return {
    realisedPnl,
    expectedPnl,
    bestPnl,
    edgeLost,
    score,
    centringBias: rounds > 0 ? biasTotal / rounds : 0,
    centringError: rounds > 0 ? errorTotal / rounds : 0,
    averageWidth: rounds > 0 ? widthTotal / rounds : 0,
    bestAverageWidth: rounds > 0 ? bestWidthTotal / rounds : 0,
    skewOpportunities,
    skewFollowed,
  };
}

// ---------------------------------------------------------------------------
// The words around the game, as simplytk.com/make-market shows them.

export type MarketMakerDifficulty = keyof typeof MM_PRESETS;

export const MM_DIFFICULTY_BLURBS: Record<MarketMakerDifficulty, string> = {
  easy: '4 dice, 2 shown, 2 quotes. 45s each. Gentler flow.',
  medium: '5 dice, 1 shown, 3 quotes. 35s each. The ranked setup.',
  hard: '6 dice, 1 shown, 4 quotes. 25s each. Mostly informed flow.',
};

/** A number with one decimal place only when it has one. */
export function fmt(value: number, dp = 1): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(dp);
}

export function signed(value: number, dp = 1): string {
  return value > 0 ? `+${fmt(value, dp)}` : fmt(value, dp);
}

/** Reads a typed bid and ask, or says what is wrong with them. */
export function parseQuote(
  bid: string,
  ask: string,
): { bid: number; ask: number } | { error: string } {
  const b = Number(bid.trim().replace(',', '.'));
  const a = Number(ask.trim().replace(',', '.'));
  if (!bid.trim() || !ask.trim() || Number.isNaN(b) || Number.isNaN(a)) {
    return { error: 'Enter both a bid and an ask.' };
  }
  if (a <= b) return { error: 'Your ask has to be above your bid.' };
  return { bid: b, ask: a };
}

/** What the counterparty did, in a sentence. */
export function roundHeadline(result: RoundResult): string {
  if (result.timedOut) return 'Out of time. Round forfeited.';
  if (result.action === 'buy') return `They lifted your offer at ${fmt(result.ask)}, you are short.`;
  if (result.action === 'sell') return `They hit your bid at ${fmt(result.bid)}, you are long.`;
  return 'No trade.';
}

/** The hint under the new fair value: which way the fill should move the market. */
export function fairMoveHint(action: CounterpartyAction): string {
  if (action === 'buy') return 'They bought: the total is probably higher. Raise your market.';
  if (action === 'sell') return 'They sold: the total is probably lower. Lower your market.';
  return 'A die was revealed.';
}

/** The coaching under the score: centring, width and whether the market moved after fills. */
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
