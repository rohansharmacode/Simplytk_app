import { KINGDOMS } from '../dashboard/kingdoms';
import { questSky } from '../dashboard/kingdom-worlds';
import {
  arcPath,
  ISLAND_FRAMES,
  islandAt,
  islandLabel,
  islandStatus,
  questHeadline,
  SPIN_FRAMES,
  SPIN_STEP,
  spinFrame,
  wrapFrame,
} from '../dashboard/quest-islands';

describe('quest islands', () => {
  it('says how far the next university is, as the site does', () => {
    expect(questHeadline(0)).toBe('2,500 points to Koxbridge');
    expect(questHeadline(2_499)).toBe('1 points to Koxbridge');
    expect(questHeadline(2_500)).toBe('5,000 points to Oxbrimp');
    expect(questHeadline(125_000)).toBe('Every university is yours');
    expect(questHeadline(Number.NaN)).toBe('2,500 points to Koxbridge');
  });

  it('shows what a reached island took and what one ahead still needs', () => {
    expect(islandStatus(KINGDOMS[0], 0)).toBe('0 points');
    expect(islandStatus(KINGDOMS[1], 0)).toBe('2,500 points to go');
    expect(islandStatus(KINGDOMS[1], 3_000)).toBe('2,500 points');
    expect(islandStatus(KINGDOMS[7], 124_999.5)).toBe('1 points to go');
  });

  it('reads each island to a screen reader', () => {
    expect(islandLabel(KINGDOMS[0], 0)).toBe('Oxbridge, your university, title Fresher');
    expect(islandLabel(KINGDOMS[0], 3_000)).toBe('Oxbridge, unlocked, title Fresher');
    expect(islandLabel(KINGDOMS[1], 0)).toBe('Koxbridge, locked, 2,500 points to go, gives the title Undergrad');
  });

  it('finds the island a scroll rests on, inside the road', () => {
    expect(islandAt(0, 200)).toBe(0);
    expect(islandAt(290, 200)).toBe(1);
    expect(islandAt(310, 200)).toBe(2);
    expect(islandAt(-50, 200)).toBe(0);
    expect(islandAt(99_999, 200)).toBe(7);
    expect(islandAt(100, 0)).toBe(0);
    expect(islandAt(Number.NaN, 200)).toBe(0);
  });

  it('has a frame for every island, with the rim inside the picture', () => {
    for (const kingdom of KINGDOMS) {
      const frame = ISLAND_FRAMES[kingdom.id];
      expect(frame.rimLeft).toBeLessThan(0.5);
      expect(frame.rimRight).toBeGreaterThan(0.5);
      expect(frame.rimY).toBeGreaterThan(0.3);
      expect(frame.rimY).toBeLessThan(0.6);
    }
  });

  it('bows each arc upwards from one rim to the next', () => {
    const d = arcPath(0, 200, 300, 10);
    const [x1, y1, cx, cy, x2, y2] = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(x1).toBeCloseTo(-50 + 0.758 * 300, 0);
    expect(y1).toBeCloseTo(10 + 0.388 * 300, 0);
    expect(x2).toBeCloseTo(150 + 0.228 * 300, 0);
    expect(cx).toBeGreaterThan(x1);
    expect(cx).toBeLessThan(x2);
    expect(cy).toBeLessThan(Math.min(y1, y2));
    expect(arcPath(7, 200, 300, 10)).toBe('');
  });

  it('lights the quest sky with your university, stars only at night', () => {
    const day = questSky('#5f93d8', 'light');
    expect(day.base[0]).toBe('#f1eefc');
    expect(day.stars).toBe(false);
    expect(day.glows.some((glow) => glow.colour === '#5f93d8')).toBe(true);
    expect(questSky('#5f93d8', 'dark').stars).toBe(true);
  });

  it('wraps a spin picture round both ways', () => {
    expect(SPIN_FRAMES).toBe(24);
    expect(wrapFrame(0)).toBe(0);
    expect(wrapFrame(23)).toBe(23);
    expect(wrapFrame(24)).toBe(0);
    expect(wrapFrame(-1)).toBe(23);
    expect(wrapFrame(-25)).toBe(23);
    expect(wrapFrame(49)).toBe(1);
    expect(wrapFrame(Number.NaN)).toBe(0);
  });

  it('turns the island a picture for every step the finger moves', () => {
    expect(spinFrame(0, 0)).toBe(0);
    expect(spinFrame(0, SPIN_STEP - 1)).toBe(0);
    expect(spinFrame(0, SPIN_STEP)).toBe(1);
    expect(spinFrame(0, -SPIN_STEP)).toBe(23);
    expect(spinFrame(0, -(SPIN_STEP - 1))).toBe(0);
    expect(spinFrame(22, SPIN_STEP * 3)).toBe(1);
    expect(spinFrame(5, SPIN_STEP * SPIN_FRAMES)).toBe(5);
    expect(spinFrame(5, Number.POSITIVE_INFINITY)).toBe(5);
  });
});
