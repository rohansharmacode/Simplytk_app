
import {
  bestSide,
  clampCustomSettings,
  generateCardRound,
  generateDiceRound,
  isRankedSettings,
  MARKET_PRESETS,
  redrawHiddenAsset,
  settleRound,
  type MarketRound,
  type MarketSettings,
} from '../drills/market-games';

function checkRound(
  round: MarketRound,
  min: number,
  max: number,
  hiddenEv: number,
  settings: MarketSettings = MARKET_PRESETS.medium,
) {
  expect(round.faces).toHaveLength(settings.count);
  expect(round.values).toHaveLength(settings.count);
  let visibleSum = 0;
  let hiddenCount = 0;
  round.faces.forEach((face, index) => {
    expect(round.values[index]).toBeGreaterThanOrEqual(min);
    expect(round.values[index]).toBeLessThanOrEqual(max);
    if (face == null) hiddenCount += 1;
    else {
      expect(face).toBe(round.values[index]);
      visibleSum += face;
    }
  });
  expect(hiddenCount).toBeGreaterThanOrEqual(settings.hiddenMin);
  expect(hiddenCount).toBeLessThanOrEqual(settings.hiddenMax);
  expect(round.actualSum).toBe(round.values.reduce((sum, value) => sum + value, 0));
  expect(round.evSum).toBeCloseTo(visibleSum + hiddenCount * hiddenEv);
  expect(round.bid).toBeLessThan(round.ask);
}

describe('generateDiceRound', () => {
  it('produces consistent rounds', () => {
    for (let i = 0; i < 300; i += 1) checkRound(generateDiceRound(), 1, 6, 3.5);
  });

  it('respects difficulty settings', () => {
    for (const preset of [MARKET_PRESETS.easy, MARKET_PRESETS.hard]) {
      for (let i = 0; i < 100; i += 1) {
        checkRound(generateDiceRound(preset), 1, 6, 3.5, preset);
      }
    }
  });
});

describe('generateCardRound', () => {
  it('produces consistent rounds', () => {
    for (let i = 0; i < 300; i += 1) checkRound(generateCardRound(), 1, 13, 7);
  });
});

describe('settleRound', () => {
  const round: MarketRound = {
    faces: [2, null, null, 4, 6],
    values: [2, 3, 5, 4, 6],
    actualSum: 20,
    evSum: 19,
    bid: 17,
    ask: 18,
  };

  it('buys at the ask and sells at the bid', () => {
    expect(settleRound(round, 'buy', 5)).toBe((20 - 18) * 5);
    expect(settleRound(round, 'sell', 5)).toBe((17 - 20) * 5);
    expect(settleRound(round, 'pass', 5)).toBe(0);
  });

  it('identifies the EV-correct side', () => {
    expect(bestSide(round)).toBe('buy');
    expect(bestSide({ ...round, bid: 20, ask: 22 })).toBe('sell');
    expect(bestSide({ ...round, bid: 18, ask: 20 })).toBe('pass');
  });
});

describe('difficulty settings', () => {
  it('only the medium preset is ranked', () => {
    expect(isRankedSettings(MARKET_PRESETS.medium)).toBe(true);
    expect(isRankedSettings(MARKET_PRESETS.easy)).toBe(false);
    expect(isRankedSettings(MARKET_PRESETS.hard)).toBe(false);
    expect(isRankedSettings({ ...MARKET_PRESETS.medium, rounds: 12 })).toBe(false);
  });

  it('a custom setup matching medium is ranked', () => {
    expect(isRankedSettings(clampCustomSettings({ ...MARKET_PRESETS.medium }))).toBe(true);
  });

  it('clamps custom settings to sane bounds', () => {
    const clamped = clampCustomSettings({
      count: 99,
      hiddenMin: 50,
      hiddenMax: 50,
      rounds: 1,
      seconds: 500,
      quotes: 'tight',
      events: true,
    });
    expect(clamped.count).toBe(8);
    expect(clamped.hiddenMax).toBeLessThan(clamped.count);
    expect(clamped.hiddenMin).toBeLessThanOrEqual(clamped.hiddenMax);
    expect(clamped.rounds).toBe(5);
    expect(clamped.seconds).toBe(60);
  });
});

describe('redrawHiddenAsset', () => {
  it('replaces one hidden value and recomputes the total', () => {
    const round: MarketRound = {
      faces: [2, null, null, 4, 6],
      values: [2, 3, 5, 4, 6],
      actualSum: 20,
      evSum: 19,
      bid: 17,
      ask: 18,
    };
    const moved = redrawHiddenAsset(round, 1);
    expect(moved).not.toBeNull();
    const changed = moved!.values.filter((value, index) => value !== round.values[index]);
    expect(changed.length).toBeLessThanOrEqual(1);
    expect(moved!.actualSum).toBe(moved!.values.reduce((sum, value) => sum + value, 0));
    expect(moved!.evSum).toBe(round.evSum);
    expect(moved!.bid).toBe(round.bid);
    expect(moved!.ask).toBe(round.ask);
    moved!.faces.forEach((face, index) => {
      if (face != null) expect(moved!.values[index]).toBe(round.values[index]);
    });
  });

  it('returns null when nothing is hidden', () => {
    const round: MarketRound = {
      faces: [2, 3],
      values: [2, 3],
      actualSum: 5,
      evSum: 5,
      bid: 4,
      ask: 6,
    };
    expect(redrawHiddenAsset(round, 1)).toBeNull();
  });
});
