/** One finished Towers level, as the result readout needs it. */
export type TowersLevelResult = {
  solved: boolean;
  moves: number;
  minMoves: number;
  /** Seconds before the first move, or null when no move was made. */
  planning: number | null;
  points: number;
};

/**
 * The run's total and the line under it, in the site's words: "7/10 solved, 4 optimal,
 * 3.2s planning."
 */
export function towersSummary(results: readonly TowersLevelResult[]): { total: number; detail: string } {
  const total = results.reduce((sum, item) => sum + item.points, 0);
  const solved = results.filter((item) => item.solved).length;
  const optimal = results.filter((item) => item.solved && item.moves === item.minMoves).length;
  const planned = results.filter((item) => item.planning !== null);
  const planning =
    planned.length > 0 ? planned.reduce((sum, item) => sum + (item.planning ?? 0), 0) / planned.length : null;
  return {
    total,
    detail: `${solved}/${results.length} solved, ${optimal} optimal${
      planning !== null ? `, ${planning.toFixed(1)}s planning` : ''
    }.`,
  };
}
