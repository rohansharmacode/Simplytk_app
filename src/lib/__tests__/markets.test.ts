import {
  customRange,
  customValue,
  decideRound,
  formatChips,
  formatSigned,
  MARKET_GAMES,
  marketBestVariant,
  savedBalance,
  settingsFor,
  stepCustom,
} from '../drills/dice-card-market';
import { fermiSummary, fermiVariant, formatNumber, inWords, parseBound } from '../drills/fermi';
import {
  checkQuote,
  fairHint,
  fmt,
  isGoodQuote,
  parsePrice,
  quoteNumber,
  roundMessage,
  scorecardNotes,
  signed,
  timeOutRound,
} from '../drills/make-market';
import {
  addMiss,
  AWKWARD_FROM,
  bandFor,
  cleanPercent,
  generateOddsProblem,
  MAX_MISSES,
  outsEquity,
  potOddsProblem,
  shouldAdvance,
} from '../drills/pot-odds';
import { FERMI_QUESTIONS } from '../drills/site/fermi-bank';
import { drawFermiQuestions, scoreFermiAnswer } from '../drills/site/fermi-game';
import {
  createGame,
  fairValue,
  MM_PRESETS,
  scoreGame,
  submitQuote,
  type MarketMakerScore,
} from '../drills/site/make-market';
import {
  bestSide,
  CUSTOM_LIMITS,
  generateCardRound,
  generateDiceRound,
  MARKET_PRESETS,
  settleRound,
  type MarketRound,
} from '../drills/site/market-games';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('make a market', () => {
  const dice = [3, 5, 2, 6, 4];
  const game = () => {
    const faces = [...dice];
    return createGame(MM_PRESETS.medium, () => faces.shift() ?? 1);
  };

  it('reads typed prices, a comma as a decimal point', () => {
    expect(parsePrice('17.5')).toBe(17.5);
    expect(parsePrice(' 17,5 ')).toBe(17.5);
    expect(parsePrice('')).toBeNaN();
    expect(parsePrice('.')).toBeNaN();
    expect(parsePrice('1.2.3')).toBeNaN();
  });

  it('checks a quote as the site does', () => {
    expect(checkQuote('', '18')).toEqual({ ok: false, error: 'Enter both a bid and an ask.' });
    expect(checkQuote('18', '18')).toEqual({ ok: false, error: 'Your ask has to be above your bid.' });
    expect(checkQuote('19', '18')).toEqual({ ok: false, error: 'Your ask has to be above your bid.' });
    expect(checkQuote('16.5', '18')).toEqual({ ok: true, bid: 16.5, ask: 18 });
  });

  it('starts with one die shown and fair value at the shown die plus 3.5 a hidden one', () => {
    const state = game();
    expect(state.revealed).toEqual([true, false, false, false, false]);
    expect(fairValue(state)).toBeCloseTo(3 + 4 * 3.5, 10);
  });

  it('plays three quotes, revealing a die after each, and scores 0 to 1000', () => {
    let state = game();
    const random = seeded(1);
    for (let round = 1; round <= 3; round++) {
      expect(quoteNumber(state, true)).toBe(round);
      const fair = fairValue(state);
      state = submitQuote(state, Math.floor(fair) - 1, Math.ceil(fair) + 1, random);
      expect(quoteNumber(state, false)).toBe(round);
      expect(state.revealed.filter(Boolean)).toHaveLength(1 + round);
    }
    const score = scoreGame(state);
    expect(score.score).toBeGreaterThanOrEqual(0);
    expect(score.score).toBeLessThanOrEqual(1000);
    expect(roundMessage(state.history[2])).toMatch(/^(They lifted|They hit|No trade)/);
  });

  it('quoting the best market every round scores 1000', () => {
    const random = seeded(2);
    let best = game();
    for (let round = 0; round < 3; round++) {
      // A throwaway quote reports the best one available from this state.
      const probe = submitQuote(best, 0, 1, random).history.at(-1)!;
      best = submitQuote(best, probe.bestBid, probe.bestAst, random);
      expect(isGoodQuote(best.history.at(-1)!)).toBe(true);
    }
    expect(scoreGame(best).score).toBe(1000);
  });

  it('a timed-out round is forfeited and scores as a forfeit', () => {
    const state = timeOutRound(game(), seeded(3));
    const last = state.history[0];
    expect(last.timedOut).toBe(true);
    expect(last.ask - last.bid).toBeCloseTo(24, 10);
    expect(roundMessage(last)).toBe('Out of time. Round forfeited.');
    const timedOut = timeOutRound(timeOutRound(state, seeded(4)), seeded(5));
    expect(scoreGame(timedOut).score).toBe(0);
  });

  it('words a fill and the fair value hint', () => {
    const base = { round: 1, bid: 16.5, ask: 18, fair: 17, quoteEv: 0.2, bestEv: 0.24, bestBid: 16, bestAst: 18, fairAfter: 18, positionAfter: -1 };
    expect(roundMessage({ ...base, action: 'buy' })).toBe('They lifted your offer at 18, you are short.');
    expect(roundMessage({ ...base, action: 'sell' })).toBe('They hit your bid at 16.5, you are long.');
    expect(roundMessage({ ...base, action: 'pass' })).toBe('No trade.');
    expect(fairHint('buy')).toMatch(/Raise your market/);
    expect(fairHint('sell')).toMatch(/Lower your market/);
    expect(isGoodQuote({ ...base, action: 'pass' })).toBe(true);
    expect(isGoodQuote({ ...base, quoteEv: 0.1, action: 'pass' })).toBe(false);
  });

  it('writes the scorecard notes', () => {
    const score: MarketMakerScore = {
      realisedPnl: 0,
      expectedPnl: 0,
      bestPnl: 0,
      edgeLost: 0,
      score: 1000,
      centringBias: 0,
      centringError: 0,
      averageWidth: 3,
      bestAverageWidth: 3,
      skewOpportunities: 0,
      skewFollowed: 0,
    };
    expect(scorecardNotes(score)).toEqual([expect.stringMatching(/^Well centred/)]);
    const notes = scorecardNotes({ ...score, centringBias: -1.2, averageWidth: 1, skewOpportunities: 2, skewFollowed: 1 });
    expect(notes).toHaveLength(3);
    expect(notes[0]).toMatch(/1\.2 below fair value/);
    expect(notes[1]).toMatch(/tighter than optimal/);
    expect(notes[2]).toMatch(/2 times where the fair value moved.*1 time\./);
    expect(scorecardNotes({ ...score, averageWidth: 6 })[0]).toMatch(/wider than optimal/);
  });

  it('formats prices as the site does', () => {
    expect(fmt(17)).toBe('17');
    expect(fmt(17.25, 2)).toBe('17.25');
    expect(signed(0.5)).toBe('+0.5');
    expect(signed(-2, 0)).toBe('-2');
    expect(signed(0)).toBe('0');
  });

  it('is fast enough on the hard setup to run on a phone', () => {
    const started = Date.now();
    let state = createGame(MM_PRESETS.hard, () => 4);
    for (let i = 0; i < MM_PRESETS.hard.rounds; i++) state = submitQuote(state, 20, 24, seeded(i));
    scoreGame(state);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

describe('dice and card markets', () => {
  const round: MarketRound = { faces: [3, null, 4, null, 6], values: [3, 2, 4, 5, 6], actualSum: 20, evSum: 20, bid: 18, ask: 19 };

  it('deals dice and cards with the right number hidden and quotes on the half-point grid', () => {
    for (let i = 0; i < 300; i++) {
      for (const [generate, max, hiddenEv] of [
        [generateDiceRound, 6, 3.5],
        [generateCardRound, 13, 7],
      ] as const) {
        const settings = MARKET_PRESETS.medium;
        const r = generate(settings);
        const hidden = r.faces.filter((f) => f === null).length;
        expect(r.values).toHaveLength(settings.count);
        expect(hidden).toBeGreaterThanOrEqual(settings.hiddenMin);
        expect(hidden).toBeLessThanOrEqual(settings.hiddenMax);
        expect(r.values.every((v) => v >= 1 && v <= max)).toBe(true);
        expect(r.actualSum).toBe(r.values.reduce((a, b) => a + b, 0));
        const visible = r.faces.reduce<number>((a, f) => a + (f ?? 0), 0);
        expect(r.evSum).toBe(visible + hidden * hiddenEv);
        expect(r.ask).toBeGreaterThan(r.bid);
        expect((r.bid * 2) % 1).toBe(0);
      }
    }
  });

  it('settles buy, sell and pass with units', () => {
    expect(settleRound(round, 'buy', 5)).toBe(5);
    expect(settleRound(round, 'sell', 10)).toBe(-20);
    expect(settleRound(round, 'pass', 10)).toBe(0);
  });

  it('judges the decision on the EV side', () => {
    const result = decideRound(round, 'buy', 5, MARKET_PRESETS.medium, MARKET_GAMES.dice);
    expect(result).toEqual({ settled: round, pnl: 5, good: true, eventNote: null });
    expect(bestSide(round)).toBe('buy');
    expect(decideRound(round, 'pass', 5, MARKET_PRESETS.medium, MARKET_GAMES.dice).good).toBe(false);
  });

  it('with market events on, a trade may redraw a hidden asset but the decision is judged as dealt', () => {
    const hard = MARKET_PRESETS.hard;
    const event = decideRound(round, 'buy', 1, hard, MARKET_GAMES.cards, () => 0);
    expect(event.eventNote).toBe('Market event: one hidden card was redrawn after you traded.');
    expect(event.good).toBe(true);
    expect(event.pnl).toBe(event.settled.actualSum - round.ask);
    expect(event.settled.faces).toEqual(round.faces);
    expect(decideRound(round, 'buy', 1, hard, MARKET_GAMES.dice, () => 0.99).eventNote).toBeNull();
    expect(decideRound(round, 'pass', 1, hard, MARKET_GAMES.dice, () => 0).eventNote).toBeNull();
    expect(decideRound(round, 'sell', 1, hard, MARKET_GAMES.dice, () => 0).eventNote).toBe(
      'Market event: one hidden die was redrawn after you traded.',
    );
  });

  it('shows card faces as letters', () => {
    expect([1, 7, 11, 12, 13].map(MARKET_GAMES.cards.renderFace)).toEqual(['A', '7', 'J', 'Q', 'K']);
    expect(MARKET_GAMES.dice.renderFace(6)).toBe('6');
    const random = seeded(9);
    for (let i = 0; i < 200; i++) {
      const die = MARKET_GAMES.dice.drawValue(random);
      const card = MARKET_GAMES.cards.drawValue(random);
      expect(die >= 1 && die <= 6).toBe(true);
      expect(card >= 1 && card <= 13).toBe(true);
    }
  });

  it('steps the custom setup inside its limits', () => {
    let custom = MARKET_PRESETS.medium;
    expect(customValue('hidden', custom)).toBe(3);
    custom = stepCustom(custom, 'hidden', 1);
    expect([custom.hiddenMin, custom.hiddenMax]).toEqual([4, 4]);
    custom = stepCustom(custom, 'hidden', 1);
    expect(custom.hiddenMax).toBe(4);
    expect(customRange('hidden', custom)).toEqual({ min: 1, max: 4 });
    custom = stepCustom(custom, 'count', -1);
    expect(custom.count).toBe(4);
    expect(custom.hiddenMax).toBe(3);
    for (let i = 0; i < 30; i++) custom = stepCustom(custom, 'seconds', -1);
    expect(custom.seconds).toBe(CUSTOM_LIMITS.seconds.min);
    for (let i = 0; i < 30; i++) custom = stepCustom(custom, 'rounds', 1);
    expect(custom.rounds).toBe(CUSTOM_LIMITS.rounds.max);
    expect(settingsFor('easy', custom)).toBe(MARKET_PRESETS.easy);
    expect(settingsFor('custom', custom)).toEqual(custom);
  });

  it('keeps bests per preset, none for custom', () => {
    expect(marketBestVariant('medium')).toBe('medium');
    expect(marketBestVariant('custom')).toBeNull();
    expect(savedBalance(1012.5)).toBe(1013);
    expect(savedBalance(-40)).toBe(0);
    expect(formatChips(1012.5)).toBe('1012.5');
    expect(formatSigned(12)).toBe('+12');
    expect(formatSigned(-3.5)).toBe('-3.5');
  });
});

describe('fermi', () => {
  it('draws distinct questions from the bank', () => {
    expect(FERMI_QUESTIONS.length).toBeGreaterThan(400);
    const drawn = drawFermiQuestions(12);
    expect(drawn).toHaveLength(12);
    expect(new Set(drawn.map((q) => q.prompt)).size).toBe(12);
    expect(FERMI_QUESTIONS.every((q) => q.answer > 0 && q.prompt && q.unit)).toBe(true);
  });

  it('scores an interval on a log scale, and a miss or a bad interval as 0', () => {
    const q = { prompt: 'x', answer: 1000, unit: 'u' };
    expect(scoreFermiAnswer(q, 1000, 1000)).toEqual({ captured: true, points: 100 });
    expect(scoreFermiAnswer(q, 100, 1000)).toEqual({ captured: true, points: 75 });
    expect(scoreFermiAnswer(q, 1, 1e9)).toEqual({ captured: true, points: 5 });
    expect(scoreFermiAnswer(q, 2000, 3000)).toEqual({ captured: false, points: 0 });
    expect(scoreFermiAnswer(q, Number.NaN, Number.NaN)).toEqual({ captured: false, points: 0 });
    expect(scoreFermiAnswer(q, parseBound(''), parseBound('2000'))).toEqual({ captured: false, points: 0 });
  });

  it('reads bounds with thousands commas', () => {
    expect(parseBound('2,500,000')).toBe(2_500_000);
    expect(parseBound('0.5')).toBe(0.5);
    expect(parseBound('')).toBeNaN();
    expect(parseBound('abc')).toBeNaN();
  });

  it('shows big numbers grouped and in words', () => {
    expect(formatNumber(2_500_000_000_000)).toBe('2,500,000,000,000');
    expect(formatNumber(12.5)).toBe('12.5');
    expect(formatNumber(Number.NaN)).toBe('');
    expect(inWords(2_500_000_000_000)).toBe('2.5 trillion');
    expect(inWords(68_000_000)).toBe('68 million');
    expect(inWords(165_000)).toBe('165 thousand');
    expect(inWords(999_999)).toBe('1 million');
    expect(inWords(999)).toBe('');
  });

  it('keys bests by setup and words the summary', () => {
    expect(fermiVariant(8, 45)).toBe('8q-45s');
    expect(fermiSummary(7, 8)).toBe('Captured 7/8. Calibrated intervals catch about 9 in 10.');
  });
});

describe('pot odds', () => {
  it('advances only when no other accepted answer could still be typed', () => {
    const band = bandFor(33.33);
    expect(band).toEqual({ low: 32, high: 34 });
    expect(shouldAdvance('3', band)).toBe(false);
    expect(shouldAdvance('33', band)).toBe(true);
    expect(shouldAdvance('31', band)).toBe(false);
    expect(shouldAdvance('', band)).toBe(false);
    // A one-digit answer with nothing else in the band starting with it fires at once.
    expect(shouldAdvance('4', bandFor(4.3, 2))).toBe(true);
    expect(shouldAdvance('1', { low: 1, high: 12 })).toBe(false);
  });

  it('every generated question can be answered by typing its rounded answer', () => {
    const random = seeded(11);
    for (let i = 0; i < 2000; i++) {
      const problem = generateOddsProblem(random, i % 2 === 0);
      const typed = String(Math.round(problem.exact));
      // Typing digit by digit reaches an advance by the last digit at the latest.
      let advanced = false;
      for (let n = 1; n <= typed.length; n++) {
        if (shouldAdvance(typed.slice(0, n), problem.band)) {
          advanced = true;
          break;
        }
      }
      expect(advanced).toBe(true);
      expect(problem.text.length).toBeGreaterThan(0);
      expect(problem.method).toMatch(/%\.$/);
    }
  });

  it('works out outs equity exactly', () => {
    expect(outsEquity(9, 1)).toBeCloseTo((9 / 46) * 100, 10);
    expect(outsEquity(9, 2)).toBeCloseTo(35, 0);
  });

  it('turns the pots awkward after twelve questions', () => {
    const roundPot = (done: number) => {
      const random = seeded(5);
      for (let i = 0; i < 400; i++) {
        const problem = potOddsProblem(done, random);
        const pot = /Pot is (\d+)|into (\d+)/.exec(problem.text);
        if (pot && Number(pot[1] ?? pot[2]) % 10 !== 0) return false;
      }
      return true;
    };
    expect(roundPot(AWKWARD_FROM - 1)).toBe(true);
    expect(roundPot(AWKWARD_FROM)).toBe(false);
  });

  it('keeps digits only, and at most eight skips for the review', () => {
    expect(cleanPercent('3 3%')).toBe('33');
    const problem = generateOddsProblem(seeded(1));
    let misses: ReturnType<typeof addMiss> = [];
    for (let i = 0; i < 12; i++) misses = addMiss(misses, problem);
    expect(misses).toHaveLength(MAX_MISSES);
    expect(misses[0]).toEqual({ text: problem.text, method: problem.method });
  });
});
