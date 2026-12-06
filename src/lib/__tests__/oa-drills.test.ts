import {
  deadlineIn,
  expiredClocks,
  fermiVariant,
  formatFermiNumber,
  netScore,
  parseBound,
  sequenceRun,
  sequenceText,
  sprintMisses,
  takeTurn,
  tooSoon,
} from '../oa/drills';

describe('OA drill rules', () => {
  it('treats answers under 200 ms apart as a double tap', () => {
    expect(tooSoon(null, 1000)).toBe(false);
    expect(tooSoon(1000, 1150)).toBe(true);
    expect(tooSoon(1000, 1200)).toBe(false);
    const last = { current: null as number | null };
    expect(takeTurn(last, 5000)).toBe(true);
    expect(last.current).toBe(5000);
    expect(takeTurn(last, 5100)).toBe(false);
    expect(last.current).toBe(5000);
    expect(takeTurn(last, 5300)).toBe(true);
    expect(deadlineIn(90_000, 10)).toBe(90_010);
  });

  it('lists skips then the problem left on screen, at most twelve', () => {
    expect(sprintMisses(['a', 'b'], 'c')).toEqual([
      { problem: 'a', skipped: true },
      { problem: 'b', skipped: true },
      { problem: 'c', skipped: false },
    ]);
    expect(sprintMisses([], null)).toEqual([]);
    expect(sprintMisses(Array.from({ length: 20 }, (_, i) => i), 99)).toHaveLength(12);
  });

  it('floors right less wrong at zero once, at the end', () => {
    expect(netScore(3, 1)).toBe(2);
    expect(netScore(1, 4)).toBe(0);
  });

  it('skips every question whose clock passed while the phone slept', () => {
    expect(expiredClocks(1000, 999, 90_000)).toBe(0);
    expect(expiredClocks(1000, 1000, 90_000)).toBe(1);
    expect(expiredClocks(1000, 1000 + 89_999, 90_000)).toBe(1);
    expect(expiredClocks(1000, 1000 + 180_000, 90_000)).toBe(3);
  });

  it('reads Fermi bounds and writes answers the site’s way', () => {
    expect(parseBound('1,000')).toBe(1000);
    expect(parseBound('2.5')).toBe(2.5);
    expect(parseBound('2e6')).toBe(2_000_000);
    expect(parseBound('0')).toBeNaN();
    expect(parseBound('')).toBeNaN();
    expect(parseBound('abc')).toBeNaN();
    expect(formatFermiNumber(68_000_000)).toBe('68,000,000');
    expect(formatFermiNumber(2.5)).toBe('2.5');
    expect(fermiVariant(8, 45)).toBe('8x45s');
  });

  it('opens a normal sprint with two warm-ups and keeps hard mode on the hard tier', () => {
    const normal = sequenceRun('all', 'player-1');
    expect(normal).toHaveLength(150);
    expect(normal.slice(0, 2).every((q) => q.difficulty === 1)).toBe(true);
    const hard = sequenceRun('hard', 'player-1');
    expect(hard.every((q) => q.difficulty === 3)).toBe(true);
    expect(sequenceRun('all', 'player-2').map((q) => q.id)).not.toEqual(normal.map((q) => q.id));
    expect(sequenceText(['1', '2', '3'])).toBe('1,  2,  3,  ?');
  });
});
