/**
 * The bookkeeping behind a multi-game sitting (Battery, Neuro, Pymetrics-Style Games,
 * Arctic Shores-Style Tasks): clamping what each game reports, the total, and the
 * breakdown bars on the result screen. The shell itself is
 * src/components/batteries/battery-runner.tsx.
 */

export type GameResult = {
  key: string;
  points: number;
  /** One line on what the run showed, for the games that report one. */
  readout?: string;
};

/**
 * Points as the shell records them: rounded, never below zero and never above the game's
 * ceiling. The site clamps here rather than trusting each game, so a total can never pass
 * the sum of the ceilings its leaderboard cap is built from.
 */
export function clampPoints(points: number, ceiling: number): number {
  if (!Number.isFinite(points)) return 0;
  return Math.max(0, Math.min(Math.round(points), ceiling));
}

export function totalPoints(results: readonly GameResult[]): number {
  return results.reduce((sum, result) => sum + result.points, 0);
}

/** What a strong run scores across the games: the sum of their bar denominators. */
export function strongRun(games: readonly { maxPoints: number }[]): number {
  return games.reduce((sum, game) => sum + game.maxPoints, 0);
}

export type Bar = {
  key: string;
  /** Bar length, 0 to 1 of the track. */
  fill: number;
  /** Where the strong-run mark sits on the track, or null when every bar fits under it. */
  mark: number | null;
};

/**
 * The breakdown bars, as on the site: each game's points over its strong-run figure, drawn
 * against whichever is larger, 100% or the best share in the run. Clamping every share at
 * 100% would pin each strong game at a full bar and hide the weak one, which is what the
 * breakdown exists to show.
 */
export function breakdownBars(
  results: readonly GameResult[],
  games: readonly { key: string; maxPoints: number }[],
): Bar[] {
  const shares = results.map((result) => {
    const spec = games.find((game) => game.key === result.key);
    return spec && spec.maxPoints > 0 ? Math.round((result.points / spec.maxPoints) * 100) : 0;
  });
  const peak = Math.max(100, ...shares);
  return results.map((result, index) => ({
    key: result.key,
    fill: Math.max(0, shares[index]) / peak,
    mark: peak > 100 ? 100 / peak : null,
  }));
}

/** "~3 min" for the setup list, never "~0 min". */
export function minutesLabel(seconds: number): string {
  return `~${Math.max(1, Math.round(seconds / 60))} min`;
}

/** "1:05" for a game clock. */
export function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}
