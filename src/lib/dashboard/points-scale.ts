/**
 * The one place points get their size. Everything the database stores (league
 * results, the week's activity, quest awards) stays in the small raw units it
 * was written in; the site multiplies by POINT_SCALE only when it shows a
 * number. Stored history never needs rewriting, and changing the feel of the
 * numbers is a one line change here.
 *
 * Dependency-free so league copy, the quest and the panel can all import it
 * without an import cycle.
 */

/** Shown points per stored point: a ranked run stored as 10 shows as 100. */
export const POINT_SCALE = 10;

/** A stored (raw) point count as the site shows it. */
export function scalePoints(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.round(raw * POINT_SCALE);
}

/** A shown point count with thousands separators: 12450 reads "12,450". */
export function formatPoints(points: number): string {
  const value = Number.isFinite(points) ? Math.round(points) : 0;
  return value.toLocaleString("en-GB");
}

/** A stored point count, scaled and formatted: 25 reads "250". */
export function displayPoints(raw: number): string {
  return formatPoints(scalePoints(raw));
}
