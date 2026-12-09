/**
 * Everything that is due, in one list: application deadlines on openings
 * not yet sent, every round still to happen (a test, a HireVue, an
 * assessment centre), the reminders the student set, and, for rows that
 * pre-date rounds, the old OA or interview due date. Sorted most urgent
 * first and grouped into overdue, today, this week and later, so the page
 * reads top to bottom as "do this next".
 *
 * Pure: the page and the tests feed it the tracker's rows and a clock.
 */

import { hasStageToSit } from "./application-stage";
import { CRITICAL_DAYS, SOON_DAYS } from "./closing";
import {
  daysFromToday,
  isInterviewRound,
  isTestRound,
  roundDay,
  roundLabel,
  type ApplicationRound,
  type RoundStatus,
} from "./application-rounds";

export type DeadlineKind = "deadline" | "test" | "interview" | "reminder" | "other";

export interface DeadlineItem {
  key: string;
  kind: DeadlineKind;
  /** "Deadline", "Online assessment", "HireVue", "Reminder to apply". */
  label: string;
  company: string;
  role: string;
  /** YYYY-MM-DD. */
  day: string;
  /** "14:30" where the round has a slot, in the viewer's own clock. */
  time: string | null;
  /** Whole days from today; negative once past. */
  days: number;
  /** The round's status, where the item is a round. */
  status: RoundStatus | null;
  /** A round already sat or decided: hidden unless asked for. */
  done: boolean;
  applicationId: string;
  roundId: string | null;
  url: string | null;
}

export type DeadlineBucket = "overdue" | "today" | "week" | "later";

export const BUCKET_LABELS: Record<DeadlineBucket, string> = {
  overdue: "Overdue",
  today: "Today",
  week: "This week",
  later: "Later",
};

export const BUCKET_ORDER: DeadlineBucket[] = ["overdue", "today", "week", "later"];

/**
 * Inside two days is red, inside a week is amber, the rest is quiet: the
 * same thresholds the openings board colours its deadlines with (see
 * src/lib/closing.ts), so a row reads the same here as it did there.
 */
export type UrgencyTone = "red" | "amber" | "quiet" | "past";

export function urgency(days: number): UrgencyTone {
  if (days < 0) return "past";
  if (days <= CRITICAL_DAYS) return "red";
  if (days <= SOON_DAYS) return "amber";
  return "quiet";
}

export function bucketFor(days: number): DeadlineBucket {
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 7) return "week";
  return "later";
}

/** The loose tracker row the page hands in. */
export interface DeadlineSource {
  /** ApplicationRow is a loose record, so the id arrives as unknown. */
  id?: string;
  status?: string | null;
  stage_completed_at?: string | null;
  applied_on?: string | null;
  remind_on?: string | null;
  reminder_sent_at?: string | null;
  manual_company?: string | null;
  manual_title?: string | null;
  manual_url?: string | null;
  jobs?: {
    title?: string | null;
    deadline?: string | null;
    apply_url?: string | null;
    status?: string | null;
    companies?: { name?: string | null } | null;
  } | null;
  application_rounds?: ApplicationRound[] | null;
}

function localTime(iso: string, now: Date): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  // The feed is read in the browser, so the viewer's own clock is right;
  // on the server (tests) there is no viewer and UTC is as good as any.
  void now;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function kindOfRound(round: ApplicationRound): DeadlineKind {
  if (isTestRound(round.kind)) return "test";
  if (isInterviewRound(round.kind)) return "interview";
  return "other";
}

/**
 * Build the list. `includeDone` brings back rounds already submitted,
 * passed or failed, which otherwise drop out the moment they are done.
 */
export function buildDeadlines(
  rows: readonly DeadlineSource[],
  options: { now?: Date; includeDone?: boolean; horizonDays?: number } = {},
): DeadlineItem[] {
  const now = options.now ?? new Date();
  const includeDone = options.includeDone ?? false;
  const horizon = options.horizonDays ?? 365;
  const items: DeadlineItem[] = [];
  for (const row of rows) {
    const company = row.jobs?.companies?.name ?? row.manual_company ?? "Opening";
    const role = row.jobs?.title ?? row.manual_title ?? "";
    const url = row.jobs?.apply_url ?? row.manual_url ?? null;
    const status = row.status ?? "not_started";
    const rounds = row.application_rounds ?? [];
    if (typeof row.id !== "string") continue;

    if (status === "not_started" && row.jobs?.deadline && row.jobs.status !== "closed") {
      const day = row.jobs.deadline.slice(0, 10);
      const days = daysFromToday(day, now);
      items.push({
        key: `deadline-${row.id}`,
        kind: "deadline",
        label: "Application deadline",
        company,
        role,
        day,
        time: null,
        days,
        status: null,
        done: false,
        applicationId: row.id,
        roundId: null,
        url,
      });
    }

    if (status === "not_started" && row.remind_on && !row.reminder_sent_at) {
      const day = row.remind_on.slice(0, 10);
      items.push({
        key: `reminder-${row.id}`,
        kind: "reminder",
        label: "Reminder to apply",
        company,
        role,
        day,
        time: null,
        days: daysFromToday(day, now),
        status: null,
        done: false,
        applicationId: row.id,
        roundId: null,
        url,
      });
    }

    for (const round of rounds) {
      const day = roundDay(round);
      if (!day) continue;
      const done =
        round.status === "submitted" || round.status === "passed" || round.status === "failed";
      if (done && !includeDone) continue;
      items.push({
        key: `round-${round.id}`,
        kind: kindOfRound(round),
        label: roundLabel(round),
        company,
        role,
        day,
        time: round.scheduled_at ? localTime(round.scheduled_at, now) : null,
        days: daysFromToday(day, now),
        status: round.status,
        done,
        applicationId: row.id,
        roundId: round.id,
        url,
      });
    }

    // The old single due date, for a row with a stage to sit and no rounds.
    if (rounds.length === 0 && row.applied_on && hasStageToSit(row)) {
      const day = row.applied_on.slice(0, 10);
      const interview = status === "interview";
      items.push({
        key: `due-${row.id}`,
        kind: interview ? "interview" : "test",
        label: interview ? "Interview" : "Online test",
        company,
        role,
        day,
        time: null,
        days: daysFromToday(day, now),
        status: null,
        done: false,
        applicationId: row.id,
        roundId: null,
        url,
      });
    }
  }
  return items
    .filter((item) => item.days <= horizon)
    .sort(
      (a, b) =>
        a.day.localeCompare(b.day) ||
        (a.time ?? "99:99").localeCompare(b.time ?? "99:99") ||
        a.company.localeCompare(b.company),
    );
}

export type DeadlineFilter = "all" | "deadline" | "test" | "interview";

export function filterDeadlines(items: DeadlineItem[], filter: DeadlineFilter): DeadlineItem[] {
  if (filter === "all") return items;
  return items.filter((item) => item.kind === filter);
}

/** Items in their buckets, in bucket order, empty buckets left out. */
export function groupDeadlines(
  items: DeadlineItem[],
): { bucket: DeadlineBucket; items: DeadlineItem[] }[] {
  const map = new Map<DeadlineBucket, DeadlineItem[]>();
  for (const item of items) {
    const bucket = bucketFor(item.days);
    map.set(bucket, [...(map.get(bucket) ?? []), item]);
  }
  return BUCKET_ORDER.filter((bucket) => map.has(bucket)).map((bucket) => ({
    bucket,
    items: map.get(bucket) ?? [],
  }));
}

/** "Today", "Tomorrow", "3d", "2d ago": the badge on the right. */
export function badgeText(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 0) return `${-days}d ago`;
  return `${days}d`;
}

/** "3 deadlines, 2 tests and 1 interview this week." */
export function weekSummary(items: DeadlineItem[]): string {
  const week = items.filter((item) => item.days >= 0 && item.days <= 7 && !item.done);
  if (week.length === 0) return "Nothing due this week.";
  const count = (kind: DeadlineKind) => week.filter((item) => item.kind === kind).length;
  const parts = [
    [count("deadline"), "deadline", "deadlines"],
    [count("test"), "test", "tests"],
    [count("interview"), "interview", "interviews"],
    [count("reminder") + count("other"), "other item", "other items"],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  const joined =
    parts.length <= 1
      ? parts.join("")
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `${joined} this week.`;
}
