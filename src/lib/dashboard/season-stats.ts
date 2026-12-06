/**
 * A student's own season, counted: applications, interviews, offers,
 * rejections, the ones the firm never answered, the round they fall at,
 * the test providers they pass, and a badge ladder. The counts come from the
 * statuses and rounds already on the tracker; nothing has to be filled in
 * for them. Set against the simplytk average from `season_averages`, so a
 * student knows whether nine rejections is a bad season or an ordinary one.
 *
 * Pure: the page feeds it the tracker's rows and a clock.
 */

import {
  isGhosted,
  isInterviewRound,
  roundLabel,
  sortRounds,
  type ApplicationRound,
} from "./application-rounds";

/** The loose tracker row the page hands in. */
export interface StatsSource {
  id?: string;
  kind?: string | null;
  status?: string | null;
  stage_completed_at?: string | null;
  applied_on?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  application_rounds?: ApplicationRound[] | null;
  jobs?: { programme_type?: string | null } | null;
}

/**
 * The season an application belongs to: the UK cycle opens in the summer
 * for the following year, so anything from July counts to the season that
 * starts in September. "2026/27" is the key for September 2026 to August
 * 2027. Same rule as cycleStart in outcome-funnel.ts.
 */
export function seasonKeyFor(date: Date): string {
  const year = date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
  return `${year}/${String(year + 1).slice(2)}`;
}

/** The first instant of a season, for the server average over the same span. */
export function seasonStart(key: string): Date {
  const year = Number(key.slice(0, 4));
  return new Date(Date.UTC(year, 6, 1));
}

/** The day an application was sent, or failing that the day it was tracked. */
export function applicationDay(row: StatsSource): string | null {
  const day = row.applied_on ?? row.created_at ?? null;
  return day ? day.slice(0, 10) : null;
}

/** A sent application: anything past not started. */
export function isSent(row: StatsSource): boolean {
  return Boolean(row.status) && row.status !== "not_started";
}

/** The rows that count for a season: sent, internships only, dated inside it. */
export function rowsForSeason(rows: readonly StatsSource[], key: string): StatsSource[] {
  return rows.filter((row) => {
    if (row.kind === "event" || !isSent(row)) return false;
    const day = applicationDay(row);
    if (!day) return false;
    return seasonKeyFor(new Date(`${day}T12:00:00Z`)) === key;
  });
}

/** Every season with a sent application, newest first, always including this one. */
export function seasonsAvailable(rows: readonly StatsSource[], now: Date = new Date()): string[] {
  const keys = new Set<string>([seasonKeyFor(now)]);
  for (const row of rows) {
    if (row.kind === "event" || !isSent(row)) continue;
    const day = applicationDay(row);
    if (day) keys.add(seasonKeyFor(new Date(`${day}T12:00:00Z`)));
  }
  return [...keys].sort((a, b) => b.localeCompare(a));
}

function rounds(row: StatsSource): ApplicationRound[] {
  return Array.isArray(row.application_rounds) ? sortRounds(row.application_rounds) : [];
}

/** Reached an interview: the status says so, or a round of that kind exists. */
export function reachedInterview(row: StatsSource): boolean {
  if (row.status === "interview" || row.status === "offer") return true;
  return rounds(row).some((round) => isInterviewRound(round.kind));
}

/** Reached a test: the status says so, or an online assessment round exists. */
export function reachedTest(row: StatsSource): boolean {
  if (row.status === "online_test" || reachedInterview(row)) return true;
  return rounds(row).some((round) => round.kind === "online_assessment");
}

export type OutcomeBucket = "offer" | "in_progress" | "no_reply" | "ghosted" | "rejected";

export const OUTCOME_LABELS: Record<OutcomeBucket, string> = {
  offer: "Offers",
  in_progress: "In progress",
  no_reply: "Applied, no reply yet",
  ghosted: "Ghosted",
  rejected: "Rejected",
};

export const OUTCOME_ORDER: OutcomeBucket[] = [
  "offer",
  "in_progress",
  "no_reply",
  "ghosted",
  "rejected",
];

/** Where one sent application stands today. */
export function outcomeOf(row: StatsSource, now: Date = new Date()): OutcomeBucket {
  if (row.status === "offer") return "offer";
  if (row.status === "rejected") return "rejected";
  if (isGhosted(row, rounds(row), now)) return "ghosted";
  if (row.status === "applied") return "no_reply";
  return "in_progress";
}

export interface SeasonTotals {
  applications: number;
  tests: number;
  interviews: number;
  offers: number;
  rejections: number;
  ghosted: number;
  outcomes: Record<OutcomeBucket, number>;
  /** Share of sent applications with any answer: a test, an interview, an outcome. */
  responseRate: number | null;
}

export function seasonTotals(rows: readonly StatsSource[], now: Date = new Date()): SeasonTotals {
  const outcomes: Record<OutcomeBucket, number> = {
    offer: 0,
    in_progress: 0,
    no_reply: 0,
    ghosted: 0,
    rejected: 0,
  };
  for (const row of rows) outcomes[outcomeOf(row, now)] += 1;
  const applications = rows.length;
  const answered = applications - outcomes.no_reply - outcomes.ghosted;
  return {
    applications,
    tests: rows.filter(reachedTest).length,
    interviews: rows.filter(reachedInterview).length,
    offers: outcomes.offer,
    rejections: outcomes.rejected,
    ghosted: outcomes.ghosted,
    outcomes,
    responseRate: applications === 0 ? null : Math.round((answered / applications) * 100),
  };
}

/** Monday of the week a day falls in, as YYYY-MM-DD. */
export function weekStartOf(day: string): string {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  const weekday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - weekday);
  return date.toISOString().slice(0, 10);
}

export interface WeekPoint {
  weekStart: string;
  applications: number;
  rejections: number;
  cumulative: number;
}

/**
 * Applications sent and rejections received, week by week, over the last
 * `weeks` weeks ending this week, with the running total of the season.
 */
export function weeklySeries(
  rows: readonly StatsSource[],
  now: Date = new Date(),
  weeks = 12,
): WeekPoint[] {
  const thisWeek = weekStartOf(now.toISOString().slice(0, 10));
  const starts: string[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const date = new Date(`${thisWeek}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - i * 7);
    starts.push(date.toISOString().slice(0, 10));
  }
  const sent = new Map<string, number>();
  const rejected = new Map<string, number>();
  let before = 0;
  for (const row of rows) {
    const day = applicationDay(row);
    if (day) {
      const week = weekStartOf(day);
      if (week < starts[0]) before += 1;
      else sent.set(week, (sent.get(week) ?? 0) + 1);
    }
    if (row.status === "rejected" && row.updated_at) {
      const week = weekStartOf(row.updated_at.slice(0, 10));
      if (week >= starts[0]) rejected.set(week, (rejected.get(week) ?? 0) + 1);
    }
  }
  let cumulative = before;
  return starts.map((weekStart) => {
    const applications = sent.get(weekStart) ?? 0;
    cumulative += applications;
    return { weekStart, applications, rejections: rejected.get(weekStart) ?? 0, cumulative };
  });
}

/** "This week: 3 applications, 1 rejection. 2 more than last week." */
export function weekLine(series: WeekPoint[]): string {
  const current = series[series.length - 1];
  const previous = series[series.length - 2];
  if (!current) return "";
  const apps = `${current.applications} application${current.applications === 1 ? "" : "s"}`;
  const rej = `${current.rejections} rejection${current.rejections === 1 ? "" : "s"}`;
  let delta = "";
  if (previous) {
    const diff = current.applications - previous.applications;
    delta =
      diff === 0
        ? " Same as last week."
        : diff > 0
          ? ` ${diff} more than last week.`
          : ` ${-diff} fewer than last week.`;
  }
  return `This week: ${apps}, ${rej}.${delta}`;
}

export interface RejectionRound {
  key: string;
  label: string;
  count: number;
  /** Failed test rounds by provider, where known. */
  providers: { provider: string; count: number }[];
  /** Where to go to get better at it. */
  prepTo: string;
}

const ROUND_PREP: Record<string, string> = {
  form: "/cv-rater",
  online_assessment: "/oa-prep",
  video_interview: "/mock-interview",
  phone_interview: "/interview-course",
  technical_interview: "/interview-prep",
  assessment_centre: "/interview-course",
  final_interview: "/interview-prep",
  interview: "/interview-course",
  other: "/interview-course",
};

/**
 * The round each rejection came at: the failed round where one is marked,
 * else the furthest stage the status reached. Most common first.
 */
export function rejectionsByRound(rows: readonly StatsSource[]): RejectionRound[] {
  const buckets = new Map<string, RejectionRound>();
  const bump = (key: string, label: string, provider: string | null) => {
    const bucket = buckets.get(key) ?? {
      key,
      label,
      count: 0,
      providers: [],
      prepTo: ROUND_PREP[key] ?? ROUND_PREP.other,
    };
    bucket.count += 1;
    if (provider) {
      const entry = bucket.providers.find((item) => item.provider === provider);
      if (entry) entry.count += 1;
      else bucket.providers.push({ provider, count: 1 });
    }
    buckets.set(key, bucket);
  };
  for (const row of rows) {
    if (row.status !== "rejected") continue;
    const failed = rounds(row).find((round) => round.status === "failed");
    if (failed) {
      bump(
        failed.kind,
        failed.kind === "other"
          ? roundLabel(failed)
          : roundLabel({ kind: failed.kind, label: null }),
        failed.provider,
      );
      continue;
    }
    // No failed round marked: the furthest round or stage it reached.
    const trail = rounds(row);
    const last = trail.length > 0 ? trail[trail.length - 1] : null;
    if (last) {
      bump(last.kind, roundLabel({ kind: last.kind, label: null }), last.provider);
      continue;
    }
    // Nothing recorded beyond the status, which rejected overwrote: as far
    // as the tracker knows, it fell at the form.
    bump("form", "Application form", null);
  }
  for (const bucket of buckets.values()) bucket.providers.sort((a, b) => b.count - a.count);
  return [...buckets.values()].sort((a, b) => b.count - a.count);
}

export interface ProviderRate {
  provider: string;
  passed: number;
  total: number;
  pct: number;
  /** The applications behind the number, for the click-through. */
  applicationIds: string[];
}

/** Pass rate per test provider, over every decided online assessment round. */
export function providerPassRates(rows: readonly StatsSource[]): ProviderRate[] {
  const map = new Map<string, ProviderRate>();
  for (const row of rows) {
    for (const round of rounds(row)) {
      if (round.kind !== "online_assessment" || !round.provider) continue;
      if (round.status !== "passed" && round.status !== "failed") continue;
      const entry = map.get(round.provider) ?? {
        provider: round.provider,
        passed: 0,
        total: 0,
        pct: 0,
        applicationIds: [],
      };
      entry.total += 1;
      if (round.status === "passed") entry.passed += 1;
      if (row.id) entry.applicationIds.push(row.id);
      map.set(round.provider, entry);
    }
  }
  return [...map.values()]
    .map((entry) => ({ ...entry, pct: Math.round((entry.passed / entry.total) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.total - a.total);
}

/** 1, 10, 25, 50, 100, then every 50. */
export function badgeThresholds(upTo: number): number[] {
  const fixed = [1, 10, 25, 50, 100];
  const list = fixed.filter((n) => n <= Math.max(upTo, 1));
  let next = 150;
  while (next <= upTo) {
    list.push(next);
    next += 50;
  }
  return list;
}

export interface BadgeLadder {
  earned: number[];
  next: number;
  toGo: number;
}

export function badgeLadder(applications: number): BadgeLadder {
  const earned = badgeThresholds(applications);
  const fixed = [1, 10, 25, 50, 100];
  const next = fixed.find((n) => n > applications) ?? Math.floor(applications / 50) * 50 + 50;
  return { earned, next, toGo: next - applications };
}

export interface SeasonInsight {
  title: string;
  body: string;
  to: string;
  linkLabel: string;
}

/**
 * The one thing the numbers point at. Rejections at a round that has a
 * drill or a course behind it beat everything else; silence from firms is
 * the fallback, because the fix for that is more applications, sooner.
 */
export function seasonInsight(
  totals: SeasonTotals,
  byRound: RejectionRound[],
): SeasonInsight | null {
  if (totals.applications === 0) return null;
  const top = byRound[0];
  if (top && top.count >= 2) {
    const label = top.label.toLowerCase();
    const where =
      top.key === "form"
        ? { to: "/cv-rater", link: "Rate your CV against the firm" }
        : top.key === "online_assessment"
          ? { to: "/oa-prep", link: "Find your firm's test and drill it" }
          : { to: top.prepTo, link: "Open the interview prep" };
    const providers = top.providers.slice(0, 2).map((item) => item.provider);
    return {
      title: `Most common rejection: ${top.label}`,
      body: `${top.count} of your ${totals.rejections} rejections came at the ${label}${
        providers.length > 0 ? ` (${providers.join(" and ")})` : ""
      }. That is the round to work on before the next invite.`,
      to: where.to,
      linkLabel: where.link,
    };
  }
  if (totals.ghosted >= 3 && totals.ghosted >= totals.applications * 0.3) {
    return {
      title: "A lot of silence",
      body: `${totals.ghosted} applications have had no word in four weeks. Firms that review as they go close early, so the next ones go in the week they open.`,
      to: "/dashboard/alerts",
      linkLabel: "Turn on alerts for the moment a portal opens",
    };
  }
  if (totals.interviews === 0 && totals.applications >= 5) {
    return {
      title: "No interviews yet",
      body: `${totals.applications} sent and none past the first screen. The CV is the thing to fix first.`,
      to: "/cv-rater",
      linkLabel: "Rate your CV",
    };
  }
  return null;
}

export interface SeasonAverages {
  students: number;
  applications: number;
  interviews: number;
  offers: number;
  rejections: number;
}

/** Fewer students than this and the average is noise, so it is not shown. */
export const AVERAGE_MIN_STUDENTS = 10;

export function parseSeasonAverages(value: unknown): SeasonAverages | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const num = (key: string) => {
    const raw = row[key];
    const n = typeof raw === "number" ? raw : Number(raw ?? 0);
    return Number.isFinite(n) ? n : 0;
  };
  const students = Math.round(num("students"));
  if (students < AVERAGE_MIN_STUDENTS) return null;
  return {
    students,
    applications: Math.round(num("applications")),
    interviews: Math.round(num("interviews")),
    offers: Math.round(num("offers") * 10) / 10,
    rejections: Math.round(num("rejections")),
  };
}

/* ------------------------------------------------------- CV performance -- */

export interface CvPerformance {
  versionId: string;
  name: string;
  sent: number;
  pastScreening: number;
  interview: number;
  offer: number;
  /** Share of applications sent with it that reached an interview. */
  interviewRate: number;
  /** The version with the best interview rate, among those with two or more sends. */
  getsFurthest: boolean;
}

/**
 * How far applications sent with each CV version get: past the first
 * screen (a test or further), to an interview, to an offer. Versions with
 * nothing attached are left out; "gets furthest" needs at least two sends
 * so one lucky application does not crown a version.
 */
export function cvPerformance(
  rows: readonly (StatsSource & { cv_version_id?: string | null })[],
  versions: readonly { id: string; name: string }[],
): CvPerformance[] {
  const names = new Map(versions.map((version) => [version.id, version.name]));
  const map = new Map<string, CvPerformance>();
  for (const row of rows) {
    const id = row.cv_version_id;
    if (!id || !names.has(id)) continue;
    const entry = map.get(id) ?? {
      versionId: id,
      name: names.get(id) ?? "CV",
      sent: 0,
      pastScreening: 0,
      interview: 0,
      offer: 0,
      interviewRate: 0,
      getsFurthest: false,
    };
    entry.sent += 1;
    if (reachedTest(row)) entry.pastScreening += 1;
    if (reachedInterview(row)) entry.interview += 1;
    if (row.status === "offer") entry.offer += 1;
    map.set(id, entry);
  }
  const list = [...map.values()].map((entry) => ({
    ...entry,
    interviewRate: Math.round((entry.interview / entry.sent) * 100),
  }));
  const best = list
    .filter((entry) => entry.sent >= 2)
    .sort((a, b) => b.interviewRate - a.interviewRate || b.offer - a.offer)[0];
  for (const entry of list)
    entry.getsFurthest = Boolean(best) && entry.versionId === best.versionId && entry.interview > 0;
  return list.sort((a, b) => b.interviewRate - a.interviewRate || b.sent - a.sent);
}
