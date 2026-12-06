import { ARROWS, arrowTrial, arrowsSummary } from '../drills/arrows';
import { CHIMP_TEST, chimpScore, placeNumbers, tapChimp } from '../drills/chimp-test';
import { flashTimeline } from '../drills/flash';
import { MEMORY_DIGITS, cleanDigits, digitSpanReached, generateDigits, markDigits } from '../drills/memory-digits';
import { REACTION_TIME, averageTime, reactionSummary, reactionWait } from '../drills/reaction-time';
import { SEQUENCE_MEMORY, extendSequence, sequenceLevelReached, tapSequence } from '../drills/sequence-memory';
import { VISUAL_MEMORY, pickTargets, tapVisual, visualLevel, visualLevelReached } from '../drills/visual-memory';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('flash timeline', () => {
  it('starts with a gap, shows each item, blanks between them, then ends after a gap', () => {
    const { steps, done } = flashTimeline(2, 500, 180);
    expect(steps).toEqual([
      { at: 180, index: 0 },
      { at: 680, index: null },
      { at: 860, index: 1 },
      { at: 1360, index: null },
    ]);
    expect(done).toBe(1540);
  });

  it('ends after one gap when there is nothing to show', () => {
    expect(flashTimeline(0, 500, 200)).toEqual({ steps: [], done: 200 });
  });
});

describe('reaction time', () => {
  it('turns green between 1.5 and 5 seconds', () => {
    expect(reactionWait(() => 0)).toBe(REACTION_TIME.minWaitMs);
    expect(reactionWait(() => 0.999999)).toBeLessThan(REACTION_TIME.maxWaitMs);
    expect(reactionWait(() => 0.5)).toBe(3250);
  });

  it('averages five rounds to the millisecond, with the site wording', () => {
    const times = [250, 260, 270, 281, 290];
    expect(REACTION_TIME.rounds).toBe(5);
    expect(averageTime(times)).toBe(270);
    expect(reactionSummary(times)).toBe('250 · 260 · 270 · 281 · 290 ms. Median is about 270.');
  });
});

describe('sequence memory', () => {
  it('adds one square on the 3 by 3 grid each level', () => {
    const random = seeded(3);
    let sequence: number[] = [];
    for (let level = 1; level <= 50; level++) {
      const next = extendSequence(sequence, random);
      expect(next.slice(0, -1)).toEqual(sequence);
      expect(next.at(-1)).toBeGreaterThanOrEqual(0);
      expect(next.at(-1)).toBeLessThan(SEQUENCE_MEMORY.grid);
      sequence = next;
    }
  });

  it('marks taps in order and names the square that was due on a miss', () => {
    expect(tapSequence([4, 2, 7], 0, 4)).toEqual({ kind: 'progress', progress: 1 });
    expect(tapSequence([4, 2, 7], 2, 7)).toEqual({ kind: 'level' });
    expect(tapSequence([4, 2, 7], 1, 7)).toEqual({ kind: 'miss', expected: 2 });
  });

  it('scores the last level completed', () => {
    expect(sequenceLevelReached(1)).toBe(0);
    expect(sequenceLevelReached(9)).toBe(8);
  });
});

describe('memory digits', () => {
  it('flashes digits from 0 to 9, starting at three', () => {
    expect(MEMORY_DIGITS.startSpan).toBe(3);
    const digits = generateDigits(500, seeded(5));
    expect(digits).toMatch(/^\d{500}$/);
    expect(new Set(digits).size).toBe(10);
  });

  it('keeps typed input to digits and the sequence length', () => {
    expect(cleanDigits('1 2a34', 3)).toBe('123');
  });

  it('submits when complete', () => {
    expect(markDigits('12', '123')).toBeNull();
    expect(markDigits('123', '123')).toBe(true);
    expect(markDigits('124', '123')).toBe(false);
  });

  it('scores the longest span typed back right', () => {
    expect(digitSpanReached(3)).toBe(0);
    expect(digitSpanReached(4)).toBe(3);
    expect(digitSpanReached(8)).toBe(7);
  });
});

describe('visual memory', () => {
  it('grows the grid every two levels up to 8 by 8, with two more targets than the level', () => {
    expect(visualLevel(1)).toEqual({ side: 3, targets: 3 });
    expect(visualLevel(2)).toEqual({ side: 4, targets: 4 });
    expect(visualLevel(9)).toEqual({ side: 7, targets: 11 });
    expect(visualLevel(10)).toEqual({ side: 8, targets: 12 });
    expect(visualLevel(70)).toEqual({ side: 8, targets: 62 });
  });

  it('picks distinct targets on the grid', () => {
    const targets = pickTargets(49, 11, seeded(7));
    expect(targets.size).toBe(11);
    for (const tile of targets) expect(tile).toBeLessThan(49);
  });

  it('clears a level on the last target and costs a life on the third wrong tile', () => {
    const targets = new Set([1, 5, 8]);
    expect(tapVisual(targets, new Set([1]), new Set(), 5)).toEqual({ kind: 'found', levelCleared: false });
    expect(tapVisual(targets, new Set([1, 5]), new Set(), 8)).toEqual({ kind: 'found', levelCleared: true });
    expect(tapVisual(targets, new Set(), new Set([0]), 2)).toEqual({ kind: 'wrong', lifeLost: false });
    expect(tapVisual(targets, new Set(), new Set([0, 2]), 3)).toEqual({ kind: 'wrong', lifeLost: true });
    expect(VISUAL_MEMORY.mistakesPerLevel).toBe(3);
  });

  it('ignores tiles already tapped', () => {
    const targets = new Set([1]);
    expect(tapVisual(targets, new Set([1]), new Set(), 1)).toEqual({ kind: 'ignored' });
    expect(tapVisual(targets, new Set(), new Set([2]), 2)).toEqual({ kind: 'ignored' });
  });

  it('scores the last level completed', () => {
    expect(visualLevelReached(1)).toBe(0);
    expect(visualLevelReached(10)).toBe(9);
  });
});

describe('chimp test', () => {
  it('places numbers 1 to n on different squares of the 40 square board', () => {
    const cells = placeNumbers(12, seeded(9));
    expect(cells.map((c) => c.number)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(new Set(cells.map((c) => c.position)).size).toBe(12);
    for (const cell of cells) expect(cell.position).toBeLessThan(CHIMP_TEST.columns * CHIMP_TEST.rows);
    expect(CHIMP_TEST.columns * CHIMP_TEST.rows).toBe(40);
  });

  it('moves on in order, clears the round on the last number and ends on the third strike', () => {
    expect(tapChimp(1, 1, 4, 0)).toEqual({ kind: 'next', nextNumber: 2 });
    expect(tapChimp(4, 4, 4, 0)).toEqual({ kind: 'round' });
    expect(tapChimp(3, 2, 4, 1)).toEqual({ kind: 'strike', out: false });
    expect(tapChimp(3, 2, 4, 2)).toEqual({ kind: 'strike', out: true });
  });

  it('saves numbers cleared from four up', () => {
    expect(chimpScore(4)).toEqual({ cleared: 3, saved: null });
    expect(chimpScore(5)).toEqual({ cleared: 4, saved: 4 });
  });
});

describe('arrows', () => {
  const random = seeded(11);
  const trials = Array.from({ length: 4000 }, () => arrowTrial(random));

  it('flanks the centre arrow with four matching arrows', () => {
    for (const trial of trials) {
      expect(trial.arrows).toHaveLength(5);
      const flankers = [0, 1, 3, 4].map((i) => trial.arrows[i]);
      expect(new Set(flankers).size).toBe(1);
    }
  });

  it('answers the centre, or the opposite on red rounds', () => {
    for (const trial of trials) {
      expect(trial.answer === trial.arrows[2]).toBe(!trial.reversed);
    }
    const red = trials.filter((t) => t.reversed).length / trials.length;
    expect(red).toBeGreaterThan(ARROWS.reversedShare - 0.03);
    expect(red).toBeLessThan(ARROWS.reversedShare + 0.03);
  });

  it('mixes congruent and incongruent flankers', () => {
    const congruent = trials.filter((t) => t.arrows[0] === t.arrows[2]).length / trials.length;
    expect(congruent).toBeGreaterThan(0.45);
    expect(congruent).toBeLessThan(0.55);
  });

  it('sums up a run in the site wording', () => {
    expect(arrowsSummary(57, 3)).toBe('60 answers, 95% correct. Strong is 60+ at 95%.');
    expect(arrowsSummary(0, 0)).toBe('0 answers, 0% correct. Strong is 60+ at 95%.');
  });
});
