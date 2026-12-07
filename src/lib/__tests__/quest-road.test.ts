import { KINGDOMS } from '../dashboard/kingdoms';
import { parseSeenPoints, questRoad, unlockedSince } from '../dashboard/quest-road';

describe('the quest road', () => {
  it('lists all eight universities with the current one marked', () => {
    const road = questRoad(10_000);
    expect(road).toHaveLength(8);
    expect(road.map((stop) => stop.state)).toEqual(['reached', 'reached', 'current', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
    expect(road[2].kingdom.name).toBe('Oxbrimp');
    expect(road[3]).toMatchObject({ toGo: 6_000 });
    expect(road[7]).toMatchObject({ toGo: 115_000 });
    expect(road[0].toGo).toBe(0);
  });

  it('starts at Oxbridge and ends at Derbypool', () => {
    expect(questRoad(0)[0].state).toBe('current');
    expect(questRoad(Number.NaN)[0].state).toBe('current');
    expect(questRoad(199_999).at(-1)?.state).toBe('current');
  });

  it('names what was reached since last time, and nothing on a first visit', () => {
    expect(unlockedSince(null, 20_000)).toEqual([]);
    expect(unlockedSince(1_000, 9_000).map((k) => k.name)).toEqual(['Koxbridge', 'Oxbrimp']);
    expect(unlockedSince(9_000, 9_100)).toEqual([]);
  });

  it('reads the stored points', () => {
    expect(parseSeenPoints(120)).toBe(120);
    expect(parseSeenPoints(null)).toBeNull();
    expect(parseSeenPoints('120')).toBeNull();
    expect(parseSeenPoints(-1)).toBeNull();
  });

  it('is the site’s road, word for word', () => {
    expect(KINGDOMS.map((k) => [k.name, k.min])).toEqual([
      ['Oxbridge', 0],
      ['Koxbridge', 2_500],
      ['Oxbrimp', 7_500],
      ['Woxbridge', 16_000],
      ['Mimperial', 30_000],
      ['Stanbridge', 50_000],
      ['Harvford', 80_000],
      ['Derbypool', 125_000],
    ]);
  });
});
