/**
 * The rounds of one application: the trail from the form you sent to the
 * offer. An application used to carry one status and one due date, which
 * fits a firm with one test and one interview and nothing else. Most firms
 * send more: an online assessment, a HireVue, a telephone call, an
 * assessment centre, sometimes a final partner interview. Each of those is a
 * round here, with its own status, its own date and, for a test, the
 * provider who set it.
 *
 * The application's `status` column stays the roll-up of the trail (the
 * furthest stage reached) so every funnel, crowd count, digest and Journey
 * rule that reads it carries on unchanged. `rollUp` is the one place that
 * folds rounds back into that status, and it is pure so the tests can pin it.
 *
 * Pure, no imports beyond a type.
 */

import type { ApplicationStatus } from "./application-stage";

/**
 * A typed application, or the loose record the tracker reads straight from
 * the table (which TypeScript otherwise refuses to match against a type of
 * optional fields).
 */
export type LooseApplication =
  | { status?: string | null; stage_completed_at?: string | null; updated_at?: string | null }
  | Record<string, unknown>;

function field(row: LooseApplication, key: string): string | null {
  const value = (row as Record<string, unknown>)[key];
  return typeof value === "string" && value ? value : null;
}

export type RoundKind =
  | "submission"
  | "online_assessment"
  | "video_interview"
  | "phone_interview"
  | "technical_interview"
  | "assessment_centre"
  | "final_interview"
  | "other";

export type RoundStatus = "upcoming" | "scheduled" | "submitted" | "passed" | "failed";

export const ROUND_KINDS: readonly RoundKind[] = [
  "submission",
  "online_assessment",
  "video_interview",
  "phone_interview",
  "technical_interview",
  "assessment_centre",
  "final_interview",
  "other",
];

export const ROUND_KIND_LABELS: Record<RoundKind, string> = {
  submission: "Initial submission",
  online_assessment: "Online assessment",
  video_interview: "Video interview",
  phone_interview: "Telephone interview",
  technical_interview: "Technical interview",
  assessment_centre: "Assessment centre",
  final_interview: "Final interview",
  other: "Other round",
};

export const ROUND_STATUSES: readonly RoundStatus[] = [
  "upcoming",
  "scheduled",
  "submitted",
  "passed",
  "failed",
];

export const ROUND_STATUS_LABELS: Record<RoundStatus, string> = {
  upcoming: "Not done yet",
  scheduled: "Scheduled",
  submitted: "Submitted",
  passed: "Passed",
  failed: "Failed",
};

/** The firms' test and interview providers, for the pass rate per provider. */
export const ROUND_PROVIDERS = [
  "SHL",
  "Cappfinity",
  "Arctic Shores",
  "pymetrics",
  "HireVue",
  "Aon",
  "Korn Ferry",
  "Watson Glaser",
  "Sova",
  "HackerRank",
  "Codility",
  "Firm's own",
] as const;

/** The rounds in which the application is still live. */
export const OPEN_ROUND_STATUSES: readonly RoundStatus[] = ["upcoming", "scheduled"];

/** The rounds that are done: sat and waiting, or decided. */
export const DONE_ROUND_STATUSES: readonly RoundStatus[] = ["submitted", "passed", "failed"];

export interface ApplicationRound {
  id: string;
  application_id: string;
  kind: RoundKind;
  /** A name of the student's own; the kind's label otherwise. */
  label: string | null;
  status: RoundStatus;
  /** YYYY-MM-DD: the day it is due or happens. */
  due_on: string | null;
  /** The exact time, when it is a call or a centre with a slot. */
  scheduled_at: string | null;
  provider: string | null;
  position: number;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export function isRoundKind(value: unknown): value is RoundKind {
  return typeof value === "string" && (ROUND_KINDS as readonly string[]).includes(value);
}

export function isRoundStatus(value: unknown): value is RoundStatus {
  return typeof value === "string" && (ROUND_STATUSES as readonly string[]).includes(value);
}

/** What the trail shows for a round: its own name, else its kind. */
export function roundLabel(round: Pick<ApplicationRound, "kind" | "label">): string {
  const custom = round.label?.trim();
  return custom || ROUND_KIND_LABELS[round.kind] || ROUND_KIND_LABELS.other;
}

/** A test, as opposed to a conversation. Tests carry a provider. */
export function isTestRound(kind: RoundKind): boolean {
  return kind === "online_assessment";
}

/** A round where somebody talks to you: the ones the interview prep is for. */
export function isInterviewRound(kind: RoundKind): boolean {
  return (
    kind === "video_interview" ||
    kind === "phone_interview" ||
    kind === "technical_interview" ||
    kind === "assessment_centre" ||
    kind === "final_interview"
  );
}

/** The tracker stage a round of this kind puts the application at. */
export function stageForKind(kind: RoundKind): ApplicationStatus {
  if (kind === "submission") return "applied";
  if (kind === "online_assessment") return "online_test";
  if (isInterviewRound(kind)) return "interview";
  // A round of the student's own naming says nothing about the stage. It
  // still counts as in progress.
  return "applied";
}

const STAGE_RANK: Record<ApplicationStatus, number> = {
  not_started: 0,
  applied: 1,
  online_test: 2,
  interview: 3,
  offer: 4,
  rejected: 4,
};

/** Rounds in trail order: by position, then by creation, so a tie is stable. */
export function sortRounds<T extends Pick<ApplicationRound, "position" | "created_at">>(
  rounds: readonly T[],
): T[] {
  return [...rounds].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
}

export interface RollUp {
  status: ApplicationStatus;
  /** True when the furthest round is sat and the student is waiting to hear. */
  completed: boolean;
}

/**
 * Fold the rounds back into the application's status.
 *
 * An outcome already set on the application (an offer, a rejection) is the
 * student's word and is kept, except that a round marked failed is a
 * rejection whatever the dropdown said. Otherwise the status is the furthest
 * stage any round reaches: a HireVue invite puts the application at
 * interview even before it is sat, because the firm has said so. With no
 * rounds at all the status is left as it is.
 */
export function rollUp(
  current: LooseApplication,
  rounds: readonly Pick<ApplicationRound, "kind" | "status">[],
): RollUp | null {
  const status = (field(current, "status") ?? "not_started") as ApplicationStatus;
  if (rounds.some((round) => round.status === "failed")) {
    return { status: "rejected", completed: false };
  }
  if (status === "offer" || status === "rejected") return null;
  if (rounds.length === 0) return null;
  let furthest: ApplicationStatus = status === "not_started" ? "applied" : status;
  let furthestRank = STAGE_RANK[furthest] ?? 1;
  for (const round of rounds) {
    const stage = stageForKind(round.kind);
    if (STAGE_RANK[stage] > furthestRank) {
      furthest = stage;
      furthestRank = STAGE_RANK[stage];
    }
  }
  // Waiting to hear when every round at the furthest stage is sat.
  const atFurthest = rounds.filter((round) => stageForKind(round.kind) === furthest);
  const completed =
    (furthest === "online_test" || furthest === "interview") &&
    atFurthest.length > 0 &&
    atFurthest.every((round) => round.status === "submitted" || round.status === "passed");
  return { status: furthest, completed };
}

/** Passed rounds over all rounds, as a whole percentage; null with no rounds. */
export function progressPercent(
  rounds: readonly Pick<ApplicationRound, "status">[],
): number | null {
  if (rounds.length === 0) return null;
  const passed = rounds.filter((round) => round.status === "passed").length;
  return Math.round((passed / rounds.length) * 100);
}

/** The day a round happens, as YYYY-MM-DD, from either of its two date fields. */
export function roundDay(round: Pick<ApplicationRound, "due_on" | "scheduled_at">): string | null {
  if (round.due_on) return round.due_on.slice(0, 10);
  if (round.scheduled_at) return round.scheduled_at.slice(0, 10);
  return null;
}

/** The next round still to happen, soonest first; undated rounds come last. */
export function nextOpenRound<
  T extends Pick<ApplicationRound, "status" | "due_on" | "scheduled_at">,
>(rounds: readonly T[]): T | null {
  const open = rounds.filter((round) => OPEN_ROUND_STATUSES.includes(round.status));
  if (open.length === 0) return null;
  const dated = open.filter((round) => roundDay(round) !== null);
  if (dated.length === 0) return open[0];
  return dated.sort((a, b) => String(roundDay(a)).localeCompare(String(roundDay(b))))[0];
}

/**
 * The day the application next needs something: its next open round, or,
 * not yet sent, the opening's deadline. Null when nothing is dated.
 */
export function nextDueDay(
  application: LooseApplication,
  rounds: readonly Pick<ApplicationRound, "status" | "due_on" | "scheduled_at">[],
): string | null {
  const next = nextOpenRound(rounds);
  const fromRound = next ? roundDay(next) : null;
  if (fromRound) return fromRound;
  const status = field(application, "status") ?? "not_started";
  const jobs = (application as Record<string, unknown>).jobs;
  const deadline =
    jobs && typeof jobs === "object" ? (jobs as Record<string, unknown>).deadline : null;
  if (status === "not_started" && typeof deadline === "string" && deadline) {
    return deadline.slice(0, 10);
  }
  return null;
}

/** Four weeks without a word from the firm. */
export const GHOSTED_AFTER_DAYS = 28;

/**
 * An application the firm has gone quiet on: sent, nothing decided, nothing
 * scheduled ahead, and not touched for four weeks. Rejected is the firm's
 * answer; ghosted is their silence, and counting it keeps the statistics
 * honest about how many applications never get one.
 */
export function isGhosted(
  application: LooseApplication,
  rounds: readonly Pick<ApplicationRound, "status" | "due_on" | "scheduled_at">[],
  now: Date = new Date(),
): boolean {
  const status = field(application, "status") ?? "not_started";
  if (!["applied", "online_test", "interview"].includes(status)) return false;
  const updatedAt = field(application, "updated_at");
  if (!updatedAt) return false;
  const idleMs = now.getTime() - new Date(updatedAt).getTime();
  if (idleMs < GHOSTED_AFTER_DAYS * 24 * 60 * 60 * 1000) return false;
  const today = now.toISOString().slice(0, 10);
  const ahead = rounds.some((round) => {
    if (!OPEN_ROUND_STATUSES.includes(round.status)) return false;
    const day = roundDay(round);
    return day !== null && day >= today;
  });
  return !ahead;
}

export type TrailTone = "muted" | "live" | "done" | "good" | "bad";

export interface TrailChip {
  key: string;
  label: string;
  tone: TrailTone;
  /** Shown under the label where there is a date: "18 Oct", "Done 9 Oct". */
  detail: string | null;
}

/** "9 Oct", from YYYY-MM-DD or an ISO instant. */
export function formatDay(day: string): string {
  const [year, month, date] = day.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/**
 * The trail as chips: sent, each round, and the outcome. With no rounds it
 * still tells the story the status alone tells (applied, at the test, at an
 * interview), so a row that pre-dates rounds reads the same as a new one.
 */
export function buildTrail(
  application: LooseApplication,
  rounds: readonly Pick<
    ApplicationRound,
    "id" | "kind" | "label" | "status" | "due_on" | "scheduled_at" | "completed_at"
  >[],
): TrailChip[] {
  const status = (field(application, "status") ?? "not_started") as ApplicationStatus;
  const chips: TrailChip[] = [];
  const sent = status !== "not_started";
  chips.push({
    key: "sent",
    label: sent ? "Applied" : "Not applied",
    tone: sent ? "done" : "muted",
    detail: null,
  });
  if (rounds.length === 0) {
    // No rounds recorded: the status alone says where it is.
    const done = Boolean(field(application, "stage_completed_at"));
    if (status === "online_test") {
      chips.push({
        key: "stage",
        label: "Online test",
        tone: done ? "done" : "live",
        detail: null,
      });
    }
    if (status === "interview") {
      chips.push({ key: "stage", label: "Interview", tone: done ? "done" : "live", detail: null });
    }
  }
  for (const round of rounds) {
    const day = roundDay(round);
    let tone: TrailTone = "muted";
    let detail: string | null = day ? formatDay(day) : null;
    if (round.status === "scheduled") tone = "live";
    if (round.status === "upcoming" && day) tone = "live";
    if (round.status === "submitted") {
      tone = "done";
      detail = round.completed_at ? `Done ${formatDay(round.completed_at)}` : "Submitted";
    }
    if (round.status === "passed") {
      tone = "good";
      detail = round.completed_at ? `Passed ${formatDay(round.completed_at)}` : "Passed";
    }
    if (round.status === "failed") {
      tone = "bad";
      detail = "Failed";
    }
    chips.push({ key: round.id, label: roundLabel(round), tone, detail });
  }
  if (status === "offer") chips.push({ key: "offer", label: "Offer", tone: "good", detail: null });
  if (status === "rejected") {
    chips.push({ key: "rejected", label: "Rejected", tone: "bad", detail: null });
  }
  return chips;
}

/** Whole days from today to a day, negative when it has passed. */
export function daysFromToday(day: string, now: Date = new Date()): number {
  const [year, month, date] = day.slice(0, 10).split("-").map(Number);
  const target = Date.UTC(year, month - 1, date);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

/** "Today", "Tomorrow", "3 days left", "2 days ago". */
export function daysLeftLabel(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days < 0) return `${-days} days ago`;
  return `${days} days left`;
}
