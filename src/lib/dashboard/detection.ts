/**
 * The public detection numbers on simplytk.com/stats: how fast new openings are picked up,
 * and the corrections log. Pure pieces of fetchDetectionStats in the site's src/lib/tracker.ts.
 */

export interface CorrectionsStats {
  received: number;
  resolved: number;
  dismissed: number;
  open: number;
  medianHoursToCheck: number | null;
}

export interface DetectionStats {
  medianLagMinutes: number | null;
  fastestLagMinutes: number | null;
  sampleSize: number;
  openCount: number;
  detectedLast7Days: number;
  companiesTracked: number;
  corrections: CorrectionsStats | null;
}

const LAG_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Minutes from the employer's posting to our first sighting, or null outside a day. */
export function lagMinutes(sourcePostedAt: string | null, firstSeenAt: string): number | null {
  if (!sourcePostedAt) return null;
  const lagMs = new Date(firstSeenAt).getTime() - new Date(sourcePostedAt).getTime();
  if (Number.isNaN(lagMs) || lagMs < 0 || lagMs > LAG_WINDOW_MS) return null;
  return Math.max(1, Math.round(lagMs / 60000));
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function parseCorrectionsStats(value: unknown): CorrectionsStats | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const num = (key: string) => (typeof row[key] === 'number' ? (row[key] as number) : 0);
  return {
    received: num('received'),
    resolved: num('resolved'),
    dismissed: num('dismissed'),
    open: num('open'),
    medianHoursToCheck: typeof row.median_hours_to_check === 'number' ? row.median_hours_to_check : null,
  };
}

/** "12 min", "3 hours", or "n/a". */
export function formatLag(minutes: number | null): string {
  if (minutes === null) return 'n/a';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

/** The numbers from the rows the queries return. */
export function detectionFrom(input: {
  lags: { first_seen_at: string; source_posted_at: string | null }[];
  openCount: number;
  detectedLast7Days: number;
  companiesTracked: number;
  corrections: unknown;
}): DetectionStats {
  const lags = input.lags
    .map((row) => lagMinutes(row.source_posted_at, row.first_seen_at))
    .filter((lag): lag is number => lag !== null);
  return {
    medianLagMinutes: median(lags),
    fastestLagMinutes: lags.length > 0 ? Math.min(...lags) : null,
    sampleSize: lags.length,
    openCount: input.openCount,
    detectedLast7Days: input.detectedLast7Days,
    companiesTracked: input.companiesTracked,
    corrections: parseCorrectionsStats(input.corrections),
  };
}
