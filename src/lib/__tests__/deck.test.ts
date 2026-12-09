import { DECK_SIZE, dragIntent, dragProgress, dragRotation, flyOutDuration, rankDeck, swipeOutcome } from '../deck/deck';

const now = Date.parse('2026-11-03T12:00:00Z');
const daysFromNow = (days: number) => new Date(now + days * 86_400_000).toISOString();

function job(id: string, deadlineDays: number | null, seenDaysAgo: number, status = 'open') {
  return {
    id,
    deadline: deadlineDays == null ? null : daysFromNow(deadlineDays),
    first_seen_at: daysFromNow(-seenDaysAgo),
    status,
  };
}

describe('rankDeck (same as the website)', () => {
  it('deals closing-soon first, then the newest', () => {
    const deck = rankDeck([job('rolling-new', null, 1), job('month-out', 25, 1), job('this-week', 5, 6), job('fortnight', 12, 1)], {
      now,
    });
    expect(deck.map((row) => row.id)).toEqual(['this-week', 'fortnight', 'month-out', 'rolling-new']);
  });

  it('leaves out what was already decided, closed or past', () => {
    const deck = rankDeck([job('seen', 5, 1), job('closed', 5, 1, 'closed'), job('past', -1, 1), job('fresh', 5, 1)], {
      now,
      exclude: new Set(['seen']),
    });
    expect(deck.map((row) => row.id)).toEqual(['fresh']);
  });

  it('caps the stack so it can be finished', () => {
    const many = Array.from({ length: 40 }, (_, i) => job(`j${i}`, 10, i % 10));
    expect(rankDeck(many, { now })).toHaveLength(DECK_SIZE);
  });

  it('breaks ties on the nearer deadline, then the newer posting', () => {
    const deck = rankDeck([job('later', 6, 1), job('sooner', 3, 1), job('newer', 3, 0)], { now });
    expect(deck.map((row) => row.id)).toEqual(['newer', 'sooner', 'later']);
  });
});

describe('swipeOutcome', () => {
  const size = { width: 320, height: 480, dy: 0, vy: 0 };

  it('needs a third of the card before it files anything sideways', () => {
    expect(swipeOutcome({ ...size, dx: 60, vx: 0 })).toBeNull();
    expect(swipeOutcome({ ...size, dx: 120, vx: 0 })).toBe('saved');
    expect(swipeOutcome({ ...size, dx: -120, vx: 0 })).toBe('skipped');
  });

  it('accepts a quick flick away from the start, not back towards it', () => {
    expect(swipeOutcome({ ...size, dx: 40, vx: 0.9 })).toBe('saved');
    expect(swipeOutcome({ ...size, dx: 40, vx: -0.9 })).toBeNull();
    expect(swipeOutcome({ ...size, dx: 10, vx: 1.5 })).toBeNull();
  });

  it('opens the apply link on a clear swipe up', () => {
    expect(swipeOutcome({ ...size, dx: 10, vx: 0, dy: -130, vy: 0 })).toBe('apply');
    expect(swipeOutcome({ ...size, dx: 5, vx: 0, dy: -40, vy: -1 })).toBe('apply');
    expect(swipeOutcome({ ...size, dx: 5, vx: 0, dy: -40, vy: 0 })).toBeNull();
    // Mostly sideways wins over a little lift.
    expect(swipeOutcome({ ...size, dx: 130, vx: 0, dy: -60, vy: 0 })).toBe('saved');
  });
});

describe('dragRotation', () => {
  it('tilts with the drag and stops well short of a spin', () => {
    expect(dragRotation(160, 320)).toBe(12);
    expect(dragRotation(-600, 320)).toBe(-14);
    expect(dragRotation(100, 0)).toBe(0);
  });
});

describe('flyOutDuration', () => {
  it('leaves at the release speed: three times distance over speed', () => {
    // 300 pt at 5 pt/ms: 3 * 300 / 5 = 180 ms.
    expect(flyOutDuration(300, 5)).toBe(180);
    expect(flyOutDuration(-300, 5)).toBe(180);
  });

  it('never goes faster than 120 ms or slower than a 220 ms tap', () => {
    expect(flyOutDuration(300, 50)).toBe(120);
    expect(flyOutDuration(600, 1)).toBe(220);
  });

  it('takes the slowest when the release is still or moving the other way', () => {
    expect(flyOutDuration(300, 0)).toBe(220);
    expect(flyOutDuration(300, -2)).toBe(220);
    expect(flyOutDuration(300, Number.NaN)).toBe(220);
  });
});

describe('drag feedback', () => {
  const size = { width: 340, height: 460 };

  it('reaches 1 at the distance a release files at, and no further', () => {
    expect(dragProgress({ dx: 0, dy: 0, ...size })).toBe(0);
    expect(dragProgress({ dx: 340 * 0.35 * 0.5, dy: 0, ...size })).toBeCloseTo(0.5);
    expect(dragProgress({ dx: -340 * 0.35, dy: 0, ...size })).toBe(1);
    expect(dragProgress({ dx: 0, dy: -460 * 0.25, ...size })).toBe(1);
    expect(dragProgress({ dx: 900, dy: 0, ...size })).toBe(1);
  });

  it('ignores a downward drag', () => {
    expect(dragProgress({ dx: 0, dy: 200, ...size })).toBe(0);
  });

  it('arms the outcome a still release would file, and nothing short of it', () => {
    expect(dragIntent({ dx: 100, dy: 0, ...size })).toBeNull();
    expect(dragIntent({ dx: 120, dy: 0, ...size })).toBe('saved');
    expect(dragIntent({ dx: -120, dy: 0, ...size })).toBe('skipped');
    expect(dragIntent({ dx: 10, dy: -120, ...size })).toBe('apply');
  });

  it('agrees with dragProgress on where the threshold is', () => {
    for (const dx of [-200, -119, -118, 0, 118, 119, 200]) {
      expect(dragIntent({ dx, dy: 0, ...size }) !== null).toBe(dragProgress({ dx, dy: 0, ...size }) >= 1);
    }
  });
});
