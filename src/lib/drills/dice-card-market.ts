/**
 * Dice Markets and Card Markets, as on simplytk.com/dice-markets and /card-markets: a dealer
 * quotes a bid and an ask on the total of some dice or cards, some hidden. Buy when the expected
 * total beats the ask, sell when it is under the bid, pass on a fair quote. Ten rounds from a
 * balance of 1000.
 *
 * Round generation and settlement are the site's market-games.ts (vendored in
 * src/lib/drills/site). The constants and the per-game wording below are from the site's
 * market-game.tsx and the two routes.
 */
import {
  bestSide,
  clampCustomSettings,
  CUSTOM_LIMITS,
  generateCardRound,
  generateDiceRound,
  MARKET_PRESETS,
  redrawHiddenAsset,
  settleRound,
  type MarketDifficulty,
  type MarketRound,
  type MarketSettings,
  type TradeSide,
} from './site/market-games';

export const MARKET_GAME_START_BALANCE = 1000;
export const UNIT_CHOICES = [1, 5, 10] as const;
export const DEFAULT_UNITS = 5;
/** With market events on, a trade has this chance of a hidden asset being redrawn. */
export const EVENT_CHANCE = 0.35;

export const MARKET_DIFFICULTIES: readonly MarketDifficulty[] = ['easy', 'medium', 'hard', 'custom'];

export const MARKET_DIFFICULTY_LABELS: Record<MarketDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  custom: 'Custom',
};

export const MARKET_DIFFICULTY_BLURBS: Record<Exclude<MarketDifficulty, 'custom'>, string> = {
  easy: '1-2 hidden, obvious mispricings, 20s a round.',
  medium: '2-3 hidden, 15s a round. The ranked setup on the site.',
  hard: '6 assets, 3-4 hidden, near-fair quotes, 8s, market events.',
};

export const SIDE_LABELS: Record<TradeSide, string> = { buy: 'Buy', sell: 'Sell', pass: 'Pass' };

export type MarketGameKind = 'dice' | 'cards';

export interface MarketGameConfig {
  /** The drill's slug, which keys its bests. */
  slug: 'dice-markets' | 'card-markets';
  intro: string;
  instructions: string;
  /** "dice" or "cards". */
  assetNoun: string;
  /** "die" or "card". */
  assetOne: string;
  generate: (settings: MarketSettings) => MarketRound;
  renderFace: (value: number) => string;
  /** A fresh asset, for market events. */
  drawValue: (random?: () => number) => number;
}

const CARD_LABELS: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };

export const MARKET_GAMES: Record<MarketGameKind, MarketGameConfig> = {
  dice: {
    slug: 'dice-markets',
    intro: 'A dealer quotes on the sum of five dice, some hidden. Trade the mispriced quotes, pass on the fair ones.',
    instructions:
      'Each hidden die averages 3.5. Buy when the expected total beats the ask, sell when it is under the bid. Size up on a big edge.',
    assetNoun: 'dice',
    assetOne: 'die',
    generate: generateDiceRound,
    renderFace: (value) => String(value),
    drawValue: (random = Math.random) => 1 + Math.floor(random() * 6),
  },
  cards: {
    slug: 'card-markets',
    intro: 'A dealer quotes on the sum of five cards, some face down. Trade the mispriced quotes, pass on the fair ones.',
    instructions:
      'A=1 to K=13, so each hidden card averages 7. Buy when the expected total beats the ask, sell when it is under the bid. Size up on a big edge.',
    assetNoun: 'cards',
    assetOne: 'card',
    generate: generateCardRound,
    renderFace: (value) => CARD_LABELS[value] ?? String(value),
    drawValue: (random = Math.random) => 1 + Math.floor(random() * 13),
  },
};

/** The settings a difficulty plays with: a preset, or the custom ones clamped to their limits. */
export function settingsFor(difficulty: MarketDifficulty, custom: MarketSettings): MarketSettings {
  return difficulty === 'custom' ? clampCustomSettings(custom) : MARKET_PRESETS[difficulty];
}

/** Where a run's best is kept. Custom setups keep none: they can be anything. */
export function marketBestVariant(difficulty: MarketDifficulty): string | null {
  return difficulty === 'custom' ? null : difficulty;
}

export type CustomField = 'count' | 'hidden' | 'rounds' | 'seconds';

/** The custom steppers' limits, for the current custom settings. */
export function customRange(field: CustomField, settings: MarketSettings): { min: number; max: number } {
  if (field === 'hidden') return { min: 1, max: settings.count - 1 };
  return CUSTOM_LIMITS[field];
}

/** The value a custom stepper shows. Hidden shows one number, as the site's field does. */
export function customValue(field: CustomField, settings: MarketSettings): number {
  return field === 'hidden' ? settings.hiddenMax : settings[field];
}

/**
 * One tap on a custom stepper. Setting the hidden count sets both ends of the range, as on the
 * site; fewer assets pull the hidden count down with them.
 */
export function stepCustom(settings: MarketSettings, field: CustomField, delta: number): MarketSettings {
  const current = clampCustomSettings(settings);
  if (field === 'hidden') {
    const n = current.hiddenMax + delta;
    return clampCustomSettings({ ...current, hiddenMin: n, hiddenMax: n });
  }
  return clampCustomSettings({ ...current, [field]: current[field] + delta });
}

export interface Decision {
  /** The round as it settled: a market event may have redrawn a hidden asset. */
  settled: MarketRound;
  pnl: number;
  /** Whether the side taken was the expected-value side for the quote as dealt. */
  good: boolean;
  /** The market event's line, if one happened. */
  eventNote: string | null;
}

/**
 * Settles a decision as the site does: with market events on, a trade has a 35% chance of one
 * hidden asset being redrawn before the reveal. The quote and its EV stay as dealt, so the
 * decision is judged on the round as it was.
 */
export function decideRound(
  round: MarketRound,
  side: TradeSide,
  units: number,
  settings: MarketSettings,
  config: Pick<MarketGameConfig, 'assetOne' | 'drawValue'>,
  random: () => number = Math.random,
): Decision {
  let settled = round;
  let eventNote: string | null = null;
  if (settings.events && side !== 'pass' && random() < EVENT_CHANCE) {
    const moved = redrawHiddenAsset(round, config.drawValue(random));
    if (moved) {
      settled = moved;
      eventNote = `Market event: one hidden ${config.assetOne} was redrawn after you traded.`;
    }
  }
  return { settled, pnl: settleRound(settled, side, units), good: side === bestSide(round), eventNote };
}

/** Balances settle on a half-point grid, so show the .5 only when there is one. */
export function formatChips(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatSigned(value: number): string {
  return value > 0 ? `+${formatChips(value)}` : formatChips(value);
}

/** The score a run keeps as a best: the final balance, rounded as the site saves it. */
export function savedBalance(balance: number): number {
  return Math.max(0, Math.round(balance));
}
