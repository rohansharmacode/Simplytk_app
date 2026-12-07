import { KINGDOMS } from '../dashboard/kingdoms';
import {
  crestTier,
  lockedTone,
  mixHex,
  STARS,
  unlockCopy,
  unlockFor,
  withArticle,
  worldLabel,
  worldSky,
  worldStatus,
} from '../dashboard/kingdom-worlds';

describe('kingdom worlds', () => {
  it('gives every university its own sky, grander up the road', () => {
    const counts = KINGDOMS.map((kingdom) => worldSky(kingdom.id, 'dark').glows.length);
    expect(counts[0]).toBeLessThan(counts[7]);
    const skies = new Set(KINGDOMS.map((kingdom) => JSON.stringify(worldSky(kingdom.id, 'dark'))));
    expect(skies.size).toBe(8);
  });

  it('reads the site strengths: 1.8 times, at most 70%, and 40% by day', () => {
    const night = worldSky('derbypool', 'dark').glows;
    const day = worldSky('derbypool', 'light').glows;
    // The first of Derbypool's own glows (after the four night nebula lights): strength 32 gives 58%.
    expect(night[4]).toMatchObject({ colour: '#e2b23c', cx: 0.5, cy: -0.14, rx: 0.95, ry: 0.6, opacity: 0.58 });
    expect(day[3].opacity).toBeCloseTo(0.232);
    for (const glow of night) expect(glow.opacity).toBeLessThanOrEqual(0.7);
  });

  it('has stars only at night', () => {
    expect(worldSky('oxbridge', 'dark').stars).toBe(true);
    expect(worldSky('oxbridge', 'light').stars).toBe(false);
    expect(STARS.length).toBeGreaterThan(10);
    for (const star of STARS) {
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThanOrEqual(1);
      expect(star.y).toBeLessThanOrEqual(1);
    }
  });

  it('turns a locked world to cool grey and dims it', () => {
    const open = worldSky('stanbridge', 'dark');
    const locked = worldSky('stanbridge', 'dark', true);
    expect(locked.glows[0].opacity).toBeLessThan(open.glows[0].opacity);
    for (const glow of locked.glows) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(glow.colour.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(40);
    }
  });

  it('greys a colour as the site filter does', () => {
    expect(lockedTone('#000000')).toBe('#0d0f17');
    expect(lockedTone('#ffffff')).toBe('#bfc2c9');
    expect(lockedTone('#fff')).toBe('#bfc2c9');
  });

  it('mixes colours', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#d0762f', '#3a0c00', 0)).toBe('#d0762f');
  });

  it('ranks crests by place on the road', () => {
    expect(crestTier('oxbridge')).toBe(0);
    expect(crestTier('derbypool')).toBe(7);
  });

  it('words each world', () => {
    const [oxbridge, koxbridge, oxbrimp] = KINGDOMS;
    expect(worldStatus(oxbridge, 'reached', 4_000)).toBe('Reached at 0 points');
    expect(worldStatus(koxbridge, 'current', 4_000)).toBe('You are here');
    expect(worldStatus(oxbrimp, 'ahead', 4_000)).toBe('3,500 points to go');
    expect(worldStatus(oxbrimp, 'ahead', Number.NaN)).toBe('7,500 points to go');
    expect(worldLabel(oxbrimp, 2, 'ahead', 4_000)).toBe('Oxbrimp, world 3 of 8, locked. 3,500 points to go, gives the title Scholar.');
    expect(worldLabel(koxbridge, 1, 'current', 4_000)).toContain('your university, title Undergrad');
  });

  it('picks the article', () => {
    expect(withArticle('Undergrad')).toBe('an Undergrad');
    expect(withArticle('Fresher')).toBe('a Fresher');
  });

  it('celebrates the highest university reached, never on a first visit', () => {
    expect(unlockFor(null, 20_000)).toBeNull();
    expect(unlockFor(9_000, 9_100)).toBeNull();
    expect(unlockFor(1_000, 9_000)).toMatchObject({ kingdom: { name: 'Oxbrimp' }, skipped: 1 });
    expect(unlockFor(1_000, 3_000)).toMatchObject({ kingdom: { name: 'Koxbridge' }, skipped: 0 });
  });

  it('words the unlock moment as the site does', () => {
    const copy = unlockCopy({ kingdom: KINGDOMS[1], skipped: 0 });
    expect(copy).toEqual({
      eyebrow: 'You got in',
      title: 'Koxbridge',
      body: 'You are now an Undergrad. Columns from the Strand, a spire from the fens and a very long commute.',
      reachedAt: 'Reached at 2,500 quest points',
    });
    expect(unlockCopy({ kingdom: KINGDOMS[3], skipped: 2 }).body).toMatch(/You passed 2 other universities on the way\.$/);
    expect(unlockCopy({ kingdom: KINGDOMS[3], skipped: 1 }).body).toMatch(/You passed 1 other university on the way\.$/);
  });
});
