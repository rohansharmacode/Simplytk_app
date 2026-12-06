// Pure helpers for the live season report: parse the aggregate, decide
// what is big enough to show, and say it with its denominator.

export interface SeasonBucket {
  key: string;
  applications: number;
  interviews: number;
  offers: number;
}

export interface SeasonTestRow {
  company: string;
  testType: string;
  reports: number;
}

export interface SeasonReport {
  applications: number;
  students: number;
  tests: number;
  interviews: number;
  offers: number;
  rejections: number;
  debriefs: number;
  medianDays: number | null;
  earlyTotal: number;
  earlyProgressed: number;
  laterTotal: number;
  laterProgressed: number;
  bySector: SeasonBucket[];
  byProgramme: SeasonBucket[];
  testsByFirm: SeasonTestRow[];
}

/** Below these the page says it is too early rather than showing a number. */
export const SEASON_MIN_APPLICATIONS = 50;
export const SEASON_MIN_STUDENTS = 15;
export const SEASON_MIN_BUCKET = 10;
export const SEASON_MIN_TIMING = 20;

const num = (row: Record<string, unknown>, key: string) =>
  typeof row[key] === "number" ? (row[key] as number) : Number(row[key] ?? 0) || 0;

export function parseSeasonReport(value: unknown): SeasonReport | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const buckets = (list: unknown, key: string): SeasonBucket[] =>
    Array.isArray(list)
      ? list.map((item) => {
          const r = item as Record<string, unknown>;
          return {
            key: String(r[key] ?? ""),
            applications: num(r, "applications"),
            interviews: num(r, "interviews"),
            offers: num(r, "offers"),
          };
        })
      : [];
  const tests = Array.isArray(row.tests_by_firm)
    ? (row.tests_by_firm as Record<string, unknown>[]).map((r) => ({
        company: String(r.company ?? ""),
        testType: String(r.test_type ?? ""),
        reports: num(r, "reports"),
      }))
    : [];
  return {
    applications: num(row, "applications"),
    students: num(row, "students"),
    tests: num(row, "tests"),
    interviews: num(row, "interviews"),
    offers: num(row, "offers"),
    rejections: num(row, "rejections"),
    debriefs: num(row, "debriefs"),
    medianDays: typeof row.median_days === "number" ? row.median_days : null,
    earlyTotal: num(row, "early_total"),
    earlyProgressed: num(row, "early_progressed"),
    laterTotal: num(row, "later_total"),
    laterProgressed: num(row, "later_progressed"),
    bySector: buckets(row.by_sector, "sector"),
    byProgramme: buckets(row.by_programme, "programme"),
    testsByFirm: tests,
  };
}

export function canShowSeason(report: SeasonReport | null): report is SeasonReport {
  return (
    !!report &&
    report.applications >= SEASON_MIN_APPLICATIONS &&
    report.students >= SEASON_MIN_STUDENTS
  );
}

export function pct(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

/** "1 offer per 38 applications", the figure Trackr's premium pitch rests on, with the counts. */
export function offersLine(report: SeasonReport): string {
  if (report.offers === 0)
    return `${report.applications} applications tracked, no offers reported yet.`;
  const per = Math.round(report.applications / report.offers);
  return `1 offer per ${per} applications (${report.offers} offers across ${report.applications} tracked applications from ${report.students} students).`;
}

export function timingLine(report: SeasonReport): string | null {
  if (report.earlyTotal < SEASON_MIN_TIMING || report.laterTotal < SEASON_MIN_TIMING) return null;
  return `Applied within 3 days of the listing going live: ${pct(report.earlyProgressed, report.earlyTotal)}% reached a test, interview or offer (${report.earlyProgressed} of ${report.earlyTotal}). Applied later: ${pct(report.laterProgressed, report.laterTotal)}% (${report.laterProgressed} of ${report.laterTotal}).`;
}

/** Buckets big enough to put a rate on. */
export function shownBuckets(buckets: SeasonBucket[]): SeasonBucket[] {
  return buckets.filter((bucket) => bucket.applications >= SEASON_MIN_BUCKET);
}

/** The start of the application cycle: 1 September (src/lib/outcome-funnel.ts on the site). */
export function cycleStart(now = new Date()): Date {
  const year = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return new Date(Date.UTC(year, 8, 1));
}
