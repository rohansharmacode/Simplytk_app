import type { BoardPeriod, ClanStanding, Clans, OaBoardEntry, OaBoardView, OaGame, OaPlayersBoard, OaYou } from '@/lib/site-api';

/**
 * The overall OA leaderboard (simplytk.com/oa-leaderboard): every ranked game's best score
 * turned into up to 1,000 points against the field and summed, decathlon style. Wording and
 * row shaping for the app's screen; the numbers are the site's (GET /api/app/oa-leaderboard).
 */

export const OA_VIEWS: [OaBoardView, string][] = [
  ['players', 'Players'],
  ['unis', 'Universities'],
  ['clans', 'Clans'],
];

export const OA_PERIODS: [BoardPeriod, string][] = [
  ['month', 'This month'],
  ['all', 'All time'],
];

export type ClanPeriod = 'week' | 'all';
export const CLAN_PERIODS: [ClanPeriod, string][] = [
  ['week', 'This week'],
  ['all', 'All time'],
];

export function isOaView(value: unknown): value is OaBoardView {
  return value === 'players' || value === 'unis' || value === 'clans';
}

/** "1,250 pts". */
export function pointsLabel(points: number): string {
  return `${Math.round(points).toLocaleString('en-GB')} pts`;
}

/** "3 of 12 games". */
export function gamesLine(played: number, games: number): string {
  return `${played} of ${games} ${games === 1 ? 'game' : 'games'}`;
}

/** The most a player can score: every game at its maximum. */
export function maxTotal(games: OaGame[], maxPointsPerGame: number): number {
  return games.length * maxPointsPerGame;
}

/**
 * The board's rows: the top 100, then, when the student ranks below them, the stretch around
 * them after a break (`near`). A row in `near` already on the board is not repeated.
 */
export function playerRows(board: Pick<OaPlayersBoard, 'entries' | 'near'>): { top: OaBoardEntry[]; near: OaBoardEntry[] } {
  const top = Array.isArray(board.entries) ? board.entries : [];
  const shown = new Set(top.map((entry) => entry.rank));
  const near = (Array.isArray(board.near) ? board.near : []).filter((entry) => !shown.has(entry.rank));
  return { top, near };
}

export type BreakdownRow = { key: string; label: string; path: string; points: number; detail: string; played: boolean };

/** The student's points per game: played games by points, highest first, then the rest. */
export function breakdownRows(you: Pick<OaYou, 'breakdown'> | null): BreakdownRow[] {
  if (!you || !Array.isArray(you.breakdown)) return [];
  return you.breakdown
    .map((row) => {
      const played = row.best != null;
      return {
        key: row.game,
        label: row.label,
        path: row.path,
        points: played ? row.points : 0,
        played,
        detail: played
          ? `Best ${row.best} · ${row.players.toLocaleString('en-GB')} ${row.players === 1 ? 'player' : 'players'}`
          : 'Not played yet',
      };
    })
    .sort((a, b) => Number(b.played) - Number(a.played) || b.points - a.points || a.label.localeCompare(b.label));
}

/** The clan table for a period: this week's standings or every week's. */
export function clanRows(clans: Pick<Clans, 'standings' | 'allTime'>, period: ClanPeriod): ClanStanding[] {
  const rows = period === 'week' ? clans.standings : clans.allTime;
  return Array.isArray(rows) ? rows : [];
}
