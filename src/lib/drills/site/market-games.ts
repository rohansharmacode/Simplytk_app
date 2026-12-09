/**
 * Original market-making / market-taking game logic for OA prep.
 * A dealer quotes a bid/ask market on the sum of a set of assets (dice or
 * cards), some hidden. The player computes the expected value of the sum and
 * trades against mispriced quotes, or passes when the quote is fair.
 */

export type TradeSide = "buy" | "sell" | "pass";

export interface MarketRound {
  /** Face values in display order; null means hidden. */
  faces: (number | null)[];
  /** All actual values, for the reveal. */
  values: number[];
  /** True total once everything is revealed. */
  actualSum: number;
  /** Expected value of the sum given the visible faces. */
  evSum: number;
  bid: number;
  ask: number;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** How obvious the dealer's mispricings are. */
export type QuoteTightness = "obvious" | "standard" | "tight";

export interface MarketSettings {
  /** Assets per round. */
  count: number;
  hiddenMin: number;
  hiddenMax: number;
  rounds: number;
  seconds: number;
  quotes: QuoteTightness;
  /** Market events: a hidden asset may be redrawn after you trade. */
  events: boolean;
}

export type MarketDifficulty = "easy" | "medium" | "hard" | "custom";

export const MARKET_PRESETS: Record<Exclude<MarketDifficulty, "custom">, MarketSettings> = {
  easy: {
    count: 5,
    hiddenMin: 1,
    hiddenMax: 2,
    rounds: 10,
    seconds: 20,
    quotes: "obvious",
    events: false,
  },
  medium: {
    count: 5,
    hiddenMin: 2,
    hiddenMax: 3,
    rounds: 10,
    seconds: 15,
    quotes: "standard",
    events: false,
  },
  hard: {
    count: 6,
    hiddenMin: 3,
    hiddenMax: 4,
    rounds: 10,
    seconds: 8,
    quotes: "tight",
    events: true,
  },
};

export const CUSTOM_LIMITS = {
  count: { min: 3, max: 8 },
  rounds: { min: 5, max: 20 },
  seconds: { min: 5, max: 60 },
} as const;

export function clampCustomSettings(settings: MarketSettings): MarketSettings {
  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.round(value) || min));
  const count = clamp(settings.count, CUSTOM_LIMITS.count.min, CUSTOM_LIMITS.count.max);
  const hiddenMin = clamp(settings.hiddenMin, 1, count - 1);
  const hiddenMax = clamp(settings.hiddenMax, hiddenMin, count - 1);
  return {
    count,
    hiddenMin,
    hiddenMax,
    rounds: clamp(settings.rounds, CUSTOM_LIMITS.rounds.min, CUSTOM_LIMITS.rounds.max),
    seconds: clamp(settings.seconds, CUSTOM_LIMITS.seconds.min, CUSTOM_LIMITS.seconds.max),
    quotes: settings.quotes,
    events: settings.events,
  };
}

/** Only the standard (medium) setup counts for the leaderboard. */
export function isRankedSettings(settings: MarketSettings): boolean {
  const m = MARKET_PRESETS.medium;
  return (
    settings.count === m.count &&
    settings.hiddenMin === m.hiddenMin &&
    settings.hiddenMax === m.hiddenMax &&
    settings.rounds === m.rounds &&
    settings.seconds === m.seconds &&
    settings.quotes === m.quotes &&
    settings.events === m.events
  );
}

function buildRound(
  values: number[],
  hiddenCount: number,
  hiddenEv: number,
  maxSkew: number,
  minSpread: number,
  maxSpread: number,
): MarketRound {
  const hidden = new Set<number>();
  while (hidden.size < hiddenCount) hidden.add(randomInt(0, values.length - 1));

  const faces = values.map((value, index) => (hidden.has(index) ? null : value));
  const actualSum = values.reduce((sum, value) => sum + value, 0);
  const visibleSum = faces.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const evSum = visibleSum + hiddenCount * hiddenEv;

  // Dealer quotes around EV with a random skew, so roughly a third of quotes
  // are cheap, a third rich and a third fair.
  const skew = randomInt(-maxSkew, maxSkew);
  const spread = randomInt(minSpread, maxSpread);
  const mid = evSum + skew;
  const bid = Math.round((mid - spread / 2) * 2) / 2;
  const ask = bid + spread;

  return { faces, values, actualSum, evSum, bid, ask };
}

// Quote parameters per game: larger skew relative to the spread makes
// mispricings more obvious; a small skew keeps quotes near fair value.
const DICE_QUOTES: Record<QuoteTightness, { skew: number; minSpread: number; maxSpread: number }> =
  {
    obvious: { skew: 5, minSpread: 1, maxSpread: 2 },
    standard: { skew: 3, minSpread: 1, maxSpread: 2 },
    tight: { skew: 2, minSpread: 1, maxSpread: 2 },
  };

const CARD_QUOTES: Record<QuoteTightness, { skew: number; minSpread: number; maxSpread: number }> =
  {
    obvious: { skew: 10, minSpread: 2, maxSpread: 4 },
    standard: { skew: 6, minSpread: 2, maxSpread: 4 },
    tight: { skew: 3, minSpread: 2, maxSpread: 4 },
  };

/** Dice valued 1-6, hidden die EV = 3.5. */
export function generateDiceRound(settings: MarketSettings = MARKET_PRESETS.medium): MarketRound {
  const values = Array.from({ length: settings.count }, () => randomInt(1, 6));
  const q = DICE_QUOTES[settings.quotes];
  return buildRound(
    values,
    randomInt(settings.hiddenMin, settings.hiddenMax),
    3.5,
    q.skew,
    q.minSpread,
    q.maxSpread,
  );
}

/** Cards valued A=1 to K=13, hidden card EV = 7. */
export function generateCardRound(settings: MarketSettings = MARKET_PRESETS.medium): MarketRound {
  const values = Array.from({ length: settings.count }, () => randomInt(1, 13));
  const q = CARD_QUOTES[settings.quotes];
  return buildRound(
    values,
    randomInt(settings.hiddenMin, settings.hiddenMax),
    7,
    q.skew,
    q.minSpread,
    q.maxSpread,
  );
}

/**
 * Market event: redraw one hidden asset after the player has traded, before
 * the reveal. The quote and EV stay as they were when the decision was made;
 * only the actual values (and so the P&L) move. Returns null when there is
 * nothing hidden to redraw.
 */
export function redrawHiddenAsset(round: MarketRound, newValue: number): MarketRound | null {
  const hiddenIndexes = round.faces
    .map((face, index) => (face == null ? index : -1))
    .filter((index) => index >= 0);
  if (hiddenIndexes.length === 0) return null;
  const index = hiddenIndexes[Math.floor(Math.random() * hiddenIndexes.length)];
  const values = [...round.values];
  values[index] = newValue;
  const actualSum = values.reduce((sum, value) => sum + value, 0);
  return { ...round, values, actualSum };
}

/**
 * P&L for a decision: buy lifts the ask, sell hits the bid, pass is flat.
 *
 * Kept exact rather than rounded. Quotes sit on a half-point grid, so ~36% of
 * rounds settle on a half tick, and Math.round would send +0.5 to +1 while
 * sending -0.5 to 0: a systematic edge to the player worth about 0.18 chips
 * per round. Balances are rounded once for display and scoring instead.
 */
export function settleRound(round: MarketRound, side: TradeSide, units: number): number {
  if (side === "buy") return (round.actualSum - round.ask) * units;
  if (side === "sell") return (round.bid - round.actualSum) * units;
  return 0;
}

/** The EV-maximising side for a quote (what a perfect player would do). */
export function bestSide(round: MarketRound): TradeSide {
  if (round.evSum > round.ask) return "buy";
  if (round.evSum < round.bid) return "sell";
  return "pass";
}

// ---------------------------------------------------------------------------
// Arrow game: respond to the direction of the centre arrow in a row of five.
// Flanking arrows may point the other way, and red rows are reversed: answer
// the opposite direction.

export type ArrowDirection = "left" | "right";

export interface ArrowTrial {
  /** Directions of the five arrows; index 2 is the centre arrow. */
  arrows: ArrowDirection[];
  /** Red rows reverse the rule: answer the opposite of the centre arrow. */
  reversed: boolean;
  /** The correct response. */
  answer: ArrowDirection;
}

export function generateArrowTrial(): ArrowTrial {
  const centre: ArrowDirection = Math.random() < 0.5 ? "left" : "right";
  const flanker: ArrowDirection =
    Math.random() < 0.5 ? centre : centre === "left" ? "right" : "left";
  const arrows: ArrowDirection[] = [flanker, flanker, centre, flanker, flanker];
  const reversed = Math.random() < 0.35;
  const answer: ArrowDirection = reversed ? (centre === "left" ? "right" : "left") : centre;
  return { arrows, reversed, answer };
}
