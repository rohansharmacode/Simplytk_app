
import {
  bestQuote,
  createGame,
  fairValue,
  quoteExpectedValue,
  scoreGame,
  settlementValue,
  submitQuote,
  valueDistribution,
  MM_PRESETS,
  type MarketMakerSettings,
} from '../drills/make-market';

const SETTINGS: MarketMakerSettings = {
  dice: 4,
  revealedAtStart: 2,
  rounds: 2,
  seconds: 30,
  pInformed: 0.5,
  informedEdge: 0.5,
  noiseDecay: 0.32,
};

/** Deterministic dice so expectations can be checked exactly. */
const fixedRoll = (faces: number[]) => {
  let i = 0;
  return () => faces[i++];
};

describe('fair value', () => {
  it('is the visible sum plus 3.5 per hidden die', () => {
    const state = createGame(SETTINGS, fixedRoll([4, 6, 1, 2]));
    // 4 and 6 visible, two hidden.
    expect(fairValue(state)).toBeCloseTo(10 + 7, 10);
  });

  it('distribution sums to one and is centred on fair value', () => {
    const state = createGame(SETTINGS, fixedRoll([3, 3, 5, 5]));
    const dist = valueDistribution(state);
    const total = [...dist.values()].reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 10);
    let mean = 0;
    for (const [value, p] of dist) mean += value * p;
    expect(mean).toBeCloseTo(fairValue(state), 10);
  });

  it('collapses to the settlement value once everything is revealed', () => {
    const state = createGame({ ...SETTINGS, revealedAtStart: 4 }, fixedRoll([1, 2, 3, 4]));
    expect(fairValue(state)).toBe(10);
    expect(settlementValue(state)).toBe(10);
  });
});

describe('quote expected value', () => {
  it('a wider quote earns less than the best quote', () => {
    const state = createGame(SETTINGS, fixedRoll([3, 4, 2, 5]));
    const best = bestQuote(state);
    const fair = fairValue(state);
    expect(quoteExpectedValue(state, fair - 12, fair + 12)).toBeLessThan(best.ev);
  });

  it('a quote far from fair earns almost nothing', () => {
    const state = createGame(SETTINGS, fixedRoll([3, 4, 2, 5]));
    const fair = fairValue(state);
    // Uninformed flow has decayed away and informed flow, which needs edge,
    // cannot reach these prices either.
    expect(Math.abs(quoteExpectedValue(state, fair - 40, fair + 40))).toBeLessThan(0.01);
  });

  it('a mis-centred quote is worse than a centred one of the same width', () => {
    const state = createGame(SETTINGS, fixedRoll([3, 4, 2, 5]));
    const fair = fairValue(state);
    const centred = quoteExpectedValue(state, fair - 2, fair + 2);
    const skewed = quoteExpectedValue(state, fair - 4, fair);
    expect(skewed).toBeLessThan(centred);
  });

  it('the best quote is centred on fair value', () => {
    const state = createGame(SETTINGS, fixedRoll([3, 4, 2, 5]));
    const best = bestQuote(state);
    const mid = (best.bid + best.ask) / 2;
    expect(Math.abs(mid - fairValue(state))).toBeLessThanOrEqual(0.5);
  });

  it('more hidden dice means a wider optimal quote', () => {
    const little = createGame(
      { ...SETTINGS, dice: 5, revealedAtStart: 4 },
      fixedRoll([3, 3, 3, 3, 3]),
    );
    const lots = createGame(
      { ...SETTINGS, dice: 5, revealedAtStart: 1 },
      fixedRoll([3, 3, 3, 3, 3]),
    );
    const narrow = bestQuote(little);
    const wide = bestQuote(lots);
    expect(wide.ask - wide.bid).toBeGreaterThan(narrow.ask - narrow.bid);
  });
});

describe('order flow updates beliefs', () => {
  it('being lifted raises fair value, being hit lowers it', () => {
    const base = createGame(SETTINGS, fixedRoll([3, 4, 6, 6]));
    const fair = fairValue(base);
    // Both branches reveal the same die, so any difference in the resulting
    // fair value comes purely from what the counterparty's action implies.
    const findDraw = (want: string) => {
      for (let d = 0; d < 1; d += 0.01) {
        if (submitQuote(base, fair - 1, fair + 1, () => d).history[0].action === want) return d;
      }
      throw new Error(`no draw produced ${want}`);
    };
    const lifted = submitQuote(base, fair - 1, fair + 1, () => findDraw('buy'));
    const hit = submitQuote(base, fair - 1, fair + 1, () => findDraw('sell'));

    expect(lifted.history[0].action).toBe('buy');
    expect(hit.history[0].action).toBe('sell');
    expect(lifted.history[0].fairAfter).toBeGreaterThan(hit.history[0].fairAfter);
  });

  it('a fill moves the position and the cash the right way', () => {
    const base = createGame(SETTINGS, fixedRoll([3, 4, 6, 6]));
    const fair = fairValue(base);
    const lifted = submitQuote(base, fair - 1, fair + 1, () => 0);
    expect(lifted.position).toBe(-1); // they bought, so we are short
    expect(lifted.cash).toBeCloseTo(fair + 1, 10);
  });
});

describe('scoring', () => {
  it('quoting optimally every round scores 1000', () => {
    let state = createGame(MM_PRESETS.medium, fixedRoll([2, 5, 3, 6, 4]));
    for (let i = 0; i < MM_PRESETS.medium.rounds; i++) {
      const best = bestQuote(state);
      state = submitQuote(state, best.bid, best.ask, () => 0.5);
    }
    const score = scoreGame(state);
    expect(score.edgeLost).toBeCloseTo(0, 6);
    expect(score.score).toBe(1000);
  });

  it('scores decisions, not dice: identical information scores identically', () => {
    // Two games whose visible die matches but whose hidden dice differ. The
    // player knows exactly the same thing in both, so the quote's expected
    // value, and therefore the score, must be the same even though the
    // settlement values differ. This is what stops the leaderboard ranking
    // luck, and it is why replaying cannot farm a better score.
    const lucky = createGame(MM_PRESETS.medium, fixedRoll([2, 6, 6, 6, 6]));
    const unlucky = createGame(MM_PRESETS.medium, fixedRoll([2, 1, 1, 1, 1]));
    expect(settlementValue(lucky)).not.toBe(settlementValue(unlucky));

    const fair = fairValue(lucky);
    expect(fairValue(unlucky)).toBeCloseTo(fair, 10);
    expect(quoteExpectedValue(lucky, fair - 2, fair + 2)).toBeCloseTo(
      quoteExpectedValue(unlucky, fair - 2, fair + 2),
      10,
    );
    expect(bestQuote(lucky).ev).toBeCloseTo(bestQuote(unlucky).ev, 10);
  });

  it('a systematically low quote is reported as a negative centring bias', () => {
    let state = createGame(MM_PRESETS.medium, fixedRoll([2, 5, 3, 6, 4]));
    for (let i = 0; i < MM_PRESETS.medium.rounds; i++) {
      const fair = fairValue(state);
      state = submitQuote(state, fair - 4, fair - 1, () => 0.5);
    }
    const score = scoreGame(state);
    expect(score.centringBias).toBeLessThan(0);
    expect(score.score).toBeLessThan(1000);
  });

  it('realised P&L settles the carried position at the true value', () => {
    let state = createGame(MM_PRESETS.medium, fixedRoll([2, 5, 3, 6, 4]));
    const fair0 = fairValue(state);
    state = submitQuote(state, fair0 - 1, fair0 + 1, () => 0);
    const score = scoreGame(state);
    // Short one lot at the ask, marked at settlement.
    expect(score.realisedPnl).toBeCloseTo(state.cash + state.position * settlementValue(state), 10);
  });
});
