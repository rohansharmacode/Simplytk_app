
import { bandFor, isAccepted, shouldAdvance } from '../drills/drill-answer';
import { generateOddsProblem, outsEquity } from '../drills/poker-odds';

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('shouldAdvance', () => {
  it('waits while a longer answer is still reachable', () => {
    const band = bandFor(33.33); // 32 to 34
    // '3' is not an answer yet: 32, 33 and 34 all still start with it.
    expect(shouldAdvance('3', band)).toBe(false);
    expect(shouldAdvance('33', band)).toBe(true);
    expect(shouldAdvance('32', band)).toBe(true);
  });

  it('fires immediately when nothing longer could match', () => {
    expect(shouldAdvance('5', bandFor(5))).toBe(true);
  });

  it('ignores anything that is not digits', () => {
    expect(shouldAdvance('', bandFor(5))).toBe(false);
    expect(shouldAdvance('-5', bandFor(5))).toBe(false);
  });

  it('never advances on a wrong answer', () => {
    expect(shouldAdvance('90', bandFor(33.33))).toBe(false);
  });
});

describe('outsEquity', () => {
  it('matches the published figures for the draws people know', () => {
    // Flush draw, open ender and gutshot, to one decimal place.
    expect(outsEquity(9, 2)).toBeCloseTo(35.0, 1);
    expect(outsEquity(8, 2)).toBeCloseTo(31.5, 1);
    expect(outsEquity(4, 2)).toBeCloseTo(16.5, 1);
    expect(outsEquity(9, 1)).toBeCloseTo(19.6, 1);
  });

  it('accepts the shortcut everyone is taught across the whole range asked', () => {
    // The drill only asks where the rule of two and four is honest, so a
    // player using it can never be marked wrong. This is the test that keeps
    // the generated ranges and the accepted band in step.
    for (let outs = 2; outs <= 10; outs += 1) {
      expect(isAccepted(outs * 4, bandFor(outsEquity(outs, 2), 2))).toBe(true);
    }
    for (let outs = 2; outs <= 11; outs += 1) {
      expect(isAccepted(outs * 2, bandFor(outsEquity(outs, 1), 2))).toBe(true);
    }
  });
});

describe('generated problems', () => {
  it('never asks something with an impossible answer', () => {
    for (let seed = 0; seed < 500; seed += 1) {
      const odds = generateOddsProblem(seeded(seed), seed % 2 === 0);
      expect(odds.exact).toBeGreaterThan(0);
      expect(odds.exact).toBeLessThan(100);
      expect(odds.band.low).toBeLessThanOrEqual(odds.band.high);
      expect(odds.text.length).toBeGreaterThan(0);
      expect(odds.method.length).toBeGreaterThan(0);
    }
  });

  it('gives everyone the same question from the same seed, for the daily', () => {
    expect(generateOddsProblem(seeded(42)).text).toBe(generateOddsProblem(seeded(42)).text);
  });
});
