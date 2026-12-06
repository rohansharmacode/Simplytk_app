/**
 * Editing a tracked application the way simplytk.com's tracker does
 * (src/lib/user-tracker.ts, src/components/tracked-applications.tsx,
 * application-rounds.tsx and apply-reminder.tsx there): the columns each edit writes,
 * the rules for the date fields and the reminder, and the wording. Pure, so the tests can
 * pin it; the writes themselves are in queries.ts and ../dashboard/queries.ts.
 */
import { isStage, localDay, stageOf, stageToStatus, type ApplicationStage } from '@/lib/applications/stages';
import {
  formatDay,
  type ApplicationRound,
  type RoundKind,
  type RoundStatus,
} from '@/lib/dashboard/application-rounds';

// ---- Rounds --------------------------------------------------------------------------------

/** One round's fields, as the site's RoundInput. */
export type RoundInput = {
  kind: RoundKind;
  label?: string | null;
  status?: RoundStatus;
  dueOn?: string | null;
  scheduledAt?: string | null;
  provider?: string | null;
  notes?: string | null;
};

/** Statuses that stamp completed_at: the round is sat, or decided. */
const STAMPED: readonly RoundStatus[] = ['submitted', 'passed', 'failed'];

/** When a round at this status was done: now for a sat or decided round, else null. */
export function completedAtFor(status: RoundStatus, now: Date): string | null {
  return STAMPED.includes(status) ? now.toISOString() : null;
}

/** The columns for the fields given, trimmed and emptied to null as the site's roundRow does. */
export function roundRow(input: Partial<RoundInput>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (input.kind !== undefined) row.kind = input.kind;
  if (input.label !== undefined) row.label = input.label?.trim() || null;
  if (input.status !== undefined) row.status = input.status;
  if (input.dueOn !== undefined) row.due_on = input.dueOn || null;
  if (input.scheduledAt !== undefined) row.scheduled_at = input.scheduledAt || null;
  if (input.provider !== undefined) row.provider = input.provider?.trim() || null;
  if (input.notes !== undefined) row.notes = input.notes?.trim() || null;
  return row;
}

/** A change to a round: its columns, and completed_at whenever the status is set. */
export function roundPatchRow(input: Partial<RoundInput>, now: Date): Record<string, unknown> {
  const patch = roundRow(input);
  if (input.status !== undefined) patch.completed_at = completedAtFor(input.status, now);
  return patch;
}

/** A new round at the end of the trail. */
export function newRoundRow(
  input: RoundInput,
  where: { applicationId: string; userId: string; lastPosition: number | null },
  now: Date,
): Record<string, unknown> {
  return {
    ...roundRow(input),
    application_id: where.applicationId,
    user_id: where.userId,
    position: where.lastPosition === null ? 0 : where.lastPosition + 1,
    completed_at: completedAtFor(input.status ?? 'upcoming', now),
  };
}

/** The round types offered first when adding one: the common trail, in order (as the site). */
export const ADD_ROUND_ORDER: readonly RoundKind[] = [
  'online_assessment',
  'video_interview',
  'phone_interview',
  'technical_interview',
  'assessment_centre',
  'final_interview',
  'submission',
  'other',
];

/** Short names for the round statuses, for a row of text tabs. */
export const ROUND_STATUS_SHORT: Record<RoundStatus, string> = {
  upcoming: 'Not done',
  scheduled: 'Scheduled',
  submitted: 'Submitted',
  passed: 'Passed',
  failed: 'Failed',
};

/** The site's add-a-round form: a dated and timed round is scheduled, anything else upcoming. */
export function addRoundInput(kind: RoundKind, day: string, time: string): RoundInput {
  const dueOn = day.trim();
  const at = time.trim();
  return {
    kind,
    dueOn: dueOn || null,
    scheduledAt: joinLocal(dueOn, at),
    status: dueOn && at ? 'scheduled' : 'upcoming',
  };
}

/** What a round's editor holds. */
export type RoundDraft = {
  kind: RoundKind;
  status: RoundStatus;
  day: string;
  time: string;
  provider: string | null;
  label: string;
};

type EditableRound = Pick<ApplicationRound, 'kind' | 'status' | 'due_on' | 'scheduled_at' | 'provider' | 'label'>;

/** The editor's starting values for a round. */
export function draftOf(round: EditableRound): RoundDraft {
  const scheduled = splitLocal(round.scheduled_at);
  return {
    kind: round.kind,
    status: round.status,
    day: round.due_on?.slice(0, 10) ?? scheduled.day,
    time: scheduled.time,
    provider: round.provider ?? null,
    label: round.label ?? '',
  };
}

/**
 * Only what changed, as the site saves each control on its own: the status is sent only when
 * it moved (sending it again would re-stamp completed_at), and the date goes as a day plus
 * the instant from the day and time together. Null when nothing changed.
 */
export function roundChanges(round: EditableRound, draft: RoundDraft): Partial<RoundInput> | null {
  const before = draftOf(round);
  const changes: Partial<RoundInput> = {};
  if (draft.kind !== before.kind) changes.kind = draft.kind;
  if (draft.status !== before.status) changes.status = draft.status;
  const day = draft.day.trim();
  const time = draft.time.trim();
  if (day !== before.day || time !== before.time) {
    changes.dueOn = day || null;
    changes.scheduledAt = joinLocal(day, time);
  }
  if ((draft.provider ?? null) !== (round.provider ?? null)) changes.provider = draft.provider;
  if ((draft.label.trim() || null) !== (round.label ?? null)) changes.label = draft.label;
  return Object.keys(changes).length ? changes : null;
}

/** Why a round's date or time can't be saved, or null when they can. */
export function roundDateProblem(day: string, time: string): string | null {
  const d = day.trim();
  const t = time.trim();
  if (d && !isDay(d)) return 'Write the date as YYYY-MM-DD, for example 2027-01-15.';
  if (t && !isTime(t)) return 'Write the time as HH:MM on a 24-hour clock, for example 14:30.';
  if (t && !d) return 'Add the date the time is on.';
  return null;
}

// ---- Dates ---------------------------------------------------------------------------------

/** A real calendar day written YYYY-MM-DD. */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const at = new Date(Date.UTC(year, month - 1, day));
  return at.getUTCFullYear() === year && at.getUTCMonth() === month - 1 && at.getUTCDate() === day;
}

/** A time written HH:MM on a 24-hour clock. */
export function isTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return !!match && Number(match[1]) < 24 && Number(match[2]) < 60;
}

/** The local YYYY-MM-DD and HH:MM of an ISO instant, for the two fields (as the site). */
export function splitLocal(iso: string | null | undefined): { day: string; time: string } {
  if (!iso) return { day: '', time: '' };
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { day: '', time: '' };
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    day: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

/** A local day and time back to an ISO instant; null without both. */
export function joinLocal(day: string, time: string): string | null {
  if (!day || !time || !isDay(day) || !isTime(time)) return null;
  const date = new Date(`${day}T${time}:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// ---- The application's own fields ----------------------------------------------------------

type DatedRow = {
  status?: string | null;
  stage_completed_at?: string | null;
  kind?: string | null;
};

/**
 * Which date the row's one date field (applied_on) stands for. On the site it is the OA or
 * interview due date while a test or interview is still to sit and there are no rounds to
 * carry the date; the app also lets a sent application set it as the day it was applied,
 * which is what the column is stamped with when a row first moves to applied. Null before
 * the application is sent.
 */
export function appliedOnRole(row: DatedRow, roundCount: number): 'due' | 'applied' | null {
  const stage = stageOf(row);
  if ((stage === 'online_test' || stage === 'interview') && roundCount === 0) return 'due';
  if (stage === 'not_started') return null;
  return 'applied';
}

export const APPLIED_ON_LABELS = { due: 'OA or interview due', applied: 'Applied on' } as const;

/** The value to save for a typed date: a day, or null to clear it. Undefined when it isn't a date. */
export function dayValue(text: string): string | null | undefined {
  const day = text.trim();
  if (!day) return null;
  return isDay(day) ? day : undefined;
}

/** The notes column: trimmed, and null when empty (the site's setApplicationNotes). */
export function notesValue(text: string): string | null {
  return text.trim() || null;
}

/** The firms' divisions, as the site's DIVISIONS (scraper/normalise.ts there). */
export const DIVISIONS = [
  'Investment Banking',
  'Markets & Trading',
  'Quantitative Research',
  'Software Engineering',
  'Hardware & Mechanical Engineering',
  'Asset & Wealth Management',
  'Risk',
  'Operations',
  'Compliance & Legal',
  'Finance',
  'Consulting',
  'Research',
  'Human Resources',
] as const;

/**
 * The site asks which desk an application is for when the listing doesn't say (or the row
 * was typed in by hand), and never for an event.
 */
export function asksForDivision(row: { kind?: string | null; jobs?: { division?: string | null } | null }): boolean {
  return row.kind !== 'event' && (!row.jobs || !row.jobs.division);
}

/** Starred rows first, the rest in the order given (the site sorts stars to the top). */
export function starredFirst<T extends { starred?: boolean | null }>(rows: readonly T[]): T[] {
  return [...rows.filter((row) => row.starred), ...rows.filter((row) => !row.starred)];
}

// ---- Adding by hand ------------------------------------------------------------------------

export type ApplicationKind = 'internship' | 'event';

export type ManualApplication = {
  kind: ApplicationKind;
  company: string;
  title: string;
  url: string;
  stage: ApplicationStage;
  /** A day to be reminded to apply (YYYY-MM-DD); only kept before applying. */
  remindOn?: string | null;
};

/** The row the site's "Add an application" inserts. */
export function manualApplicationRow(input: ManualApplication, userId: string, now: Date): Record<string, unknown> {
  const { status, completed } = stageToStatus(isStage(input.stage) ? input.stage : 'applied');
  const stamp = now.toISOString();
  const remindOn = status === 'not_started' && input.remindOn ? input.remindOn : null;
  return {
    user_id: userId,
    job_id: null,
    kind: input.kind,
    manual_company: input.company.trim(),
    manual_title: input.title.trim(),
    manual_url: input.url.trim() || null,
    status,
    // Added as applied means applied today; a stage further on leaves the day unknown.
    applied_on: status === 'applied' ? localDay(now) : null,
    updated_at: stamp,
    ...(completed ? { stage_completed_at: stamp } : {}),
    ...(remindOn ? { remind_on: remindOn } : {}),
  };
}

/** Why the add form can't be sent yet, or null when it can. */
export function manualProblem(input: Pick<ManualApplication, 'company' | 'title' | 'url'>): string | null {
  if (!input.company.trim()) return 'Add the company or organiser.';
  if (!input.title.trim()) return 'Add the role or programme.';
  const url = input.url.trim();
  if (url && !/^https?:\/\/\S+\.\S+/i.test(url)) return 'The link should start with https://';
  return null;
}

/** The add form's wording, as the site's dialog, for an internship or an event. */
export function manualCopy(kind: ApplicationKind) {
  return kind === 'event'
    ? {
        title: 'Add a startup opportunity or event',
        company: 'Organiser',
        companyPlaceholder: 'e.g. Y Combinator',
        role: 'Programme or event',
        rolePlaceholder: 'e.g. Summer 2027 Batch',
      }
    : {
        title: 'Add an internship application',
        company: 'Company',
        companyPlaceholder: 'e.g. Goldman Sachs',
        role: 'Role',
        rolePlaceholder: 'e.g. Summer Analyst 2026',
      };
}

// ---- Reminder to apply ---------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDay(at: Date): string {
  return at.toISOString().slice(0, 10);
}

/** A YYYY-MM-DD plus or minus some days. */
export function shiftDay(day: string, days: number): string {
  return utcDay(new Date(new Date(`${day}T00:00:00Z`).getTime() + days * DAY_MS));
}

/** The UTC day an opening closes, or null without a usable deadline. */
export function deadlineDay(deadline: string | null | undefined): string | null {
  if (!deadline) return null;
  const at = Date.parse(deadline);
  return Number.isNaN(at) ? null : utcDay(new Date(at));
}

export type ReminderDateProblem = 'invalid' | 'past' | 'after_deadline';

/** Why a picked reminder day can't be saved, or null when it can (the site's rules). */
export function reminderDateProblem(picked: string, today: string, deadline: string | null): ReminderDateProblem | null {
  if (!isDay(picked)) return 'invalid';
  if (picked < today) return 'past';
  const closes = deadlineDay(deadline);
  if (closes && picked > closes) return 'after_deadline';
  return null;
}

export const REMINDER_DATE_PROBLEM_COPY: Record<ReminderDateProblem, string> = {
  invalid: 'Pick a date.',
  past: 'That day has gone. Pick today or later.',
  after_deadline: 'That is after the opening closes.',
};

/** The dates worth one tap: before the deadline when there is one, else tomorrow and next week. */
export function reminderQuickPicks(today: string, deadline: string | null): { label: string; day: string }[] {
  const picks: { label: string; day: string }[] = [];
  const seen = new Set<string>();
  const closes = deadlineDay(deadline);
  const add = (label: string, day: string) => {
    if (day <= today || seen.has(day)) return;
    if (closes && day > closes) return;
    seen.add(day);
    picks.push({ label, day });
  };
  if (closes) {
    add('A week before it closes', shiftDay(closes, -7));
    add('Two days before it closes', shiftDay(closes, -2));
  }
  add('Tomorrow', shiftDay(today, 1));
  add('In a week', shiftDay(today, 7));
  return picks.slice(0, 3);
}

/** "18 Nov", or "18 Nov 2027" in another year. */
export function formatReminderDay(day: string, today: string): string {
  const short = formatDay(day);
  return day.slice(0, 4) === today.slice(0, 4) ? short : `${short} ${day.slice(0, 4)}`;
}

/** The reminder's line on the application: set, already sent, or none. */
export function reminderLine(remindOn: string | null | undefined, sentAt: string | null | undefined, today: string): string {
  if (remindOn && sentAt) return `Reminded ${formatReminderDay(remindOn, today)}`;
  if (remindOn) return `Reminder ${formatReminderDay(remindOn, today)}`;
  return 'No reminder set';
}
