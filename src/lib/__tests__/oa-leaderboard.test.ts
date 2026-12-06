import { breakdownRows, clanRows, gamesLine, isOaView, maxTotal, playerRows, pointsLabel } from '../oa-leaderboard';
import type { OaBoardEntry } from '../site-api';

const entry = (rank: number, isYou = false): OaBoardEntry => ({
  rank,
  username: `p${rank}`,
  isYou,
  total: 5000 - rank,
  gamesPlayed: 3,
  university: null,
});

describe('the overall OA leaderboard', () => {
  it('words points and games', () => {
    expect(pointsLabel(12345.4)).toBe('12,345 pts');
    expect(gamesLine(1, 1)).toBe('1 of 1 game');
    expect(gamesLine(3, 12)).toBe('3 of 12 games');
    expect(maxTotal([{ key: 'a', label: 'A', path: '/a' }, { key: 'b', label: 'B', path: '/b' }], 1000)).toBe(2000);
  });

  it('knows its views', () => {
    expect(isOaView('unis')).toBe(true);
    expect(isOaView('league')).toBe(false);
  });

  it('lists the stretch around you after the top, without repeats', () => {
    const rows = playerRows({ entries: [entry(1), entry(2)], near: [entry(2), entry(140), entry(141, true)] });
    expect(rows.top.map((e) => e.rank)).toEqual([1, 2]);
    expect(rows.near.map((e) => e.rank)).toEqual([140, 141]);
    expect(playerRows({ entries: undefined as never, near: undefined as never })).toEqual({ top: [], near: [] });
  });

  it('orders your games: played by points, then the rest', () => {
    const rows = breakdownRows({
      breakdown: [
        { game: 'a', label: 'Arrows', path: '/arrows', best: null, points: 0, players: 10 },
        { game: 'b', label: 'Mental Maths', path: '/mental-maths', best: 42, points: 700, players: 1 },
        { game: 'c', label: 'Fractions', path: '/fractions', best: 30, points: 900, players: 1200 },
      ],
    });
    expect(rows.map((r) => r.key)).toEqual(['c', 'b', 'a']);
    expect(rows[0].detail).toBe('Best 30 · 1,200 players');
    expect(rows[1].detail).toBe('Best 42 · 1 player');
    expect(rows[2]).toMatchObject({ played: false, points: 0, detail: 'Not played yet' });
    expect(breakdownRows(null)).toEqual([]);
  });

  it('picks the clan table for the period', () => {
    const week = [{ rank: 1, name: 'A', points: 10, contributors: 2, prizePlace: 1, isYours: false }];
    const all = [{ rank: 1, name: 'B', points: 90, contributors: 5, prizePlace: null, isYours: true }];
    expect(clanRows({ standings: week, allTime: all }, 'week')).toBe(week);
    expect(clanRows({ standings: week, allTime: all }, 'all')).toBe(all);
    expect(clanRows({ standings: undefined as never, allTime: all }, 'week')).toEqual([]);
  });
});
