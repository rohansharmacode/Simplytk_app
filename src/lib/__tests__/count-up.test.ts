import { canCountUp, COUNT_UP_MS, countUpAt } from '../count-up';

describe('countUpAt', () => {
  it('starts at 0 and lands exactly on the target', () => {
    expect(countUpAt(42, 0)).toBe(0);
    expect(countUpAt(42, COUNT_UP_MS)).toBe(42);
    expect(countUpAt(42, COUNT_UP_MS * 3)).toBe(42);
  });

  it('only ever shows whole numbers, rising, and never past the target', () => {
    let last = -1;
    for (let ms = 0; ms <= COUNT_UP_MS; ms += 16) {
      const shown = countUpAt(37, ms);
      expect(Number.isInteger(shown)).toBe(true);
      expect(shown).toBeGreaterThanOrEqual(last);
      expect(shown).toBeLessThanOrEqual(37);
      last = shown;
    }
  });

  it('eases out: past half way at a third of the time', () => {
    expect(countUpAt(100, COUNT_UP_MS / 3)).toBeGreaterThan(50);
  });

  it('shows the target at once with no time to count in', () => {
    expect(countUpAt(9, 0, 0)).toBe(9);
  });
});

describe('canCountUp', () => {
  it('counts whole numbers above 0 only', () => {
    expect(canCountUp(12)).toBe(true);
    expect(canCountUp(0)).toBe(false);
    expect(canCountUp(-3)).toBe(false);
    expect(canCountUp(2.5)).toBe(false);
    expect(canCountUp('1:04')).toBe(false);
  });
});
