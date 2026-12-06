/**
 * The focus timer's rules, ported from simplytk.com (src/lib/focus-timer.ts) with no
 * React, storage or network in them.
 *
 * A session is a stretch of timed work: what it was on, how many minutes were actually
 * spent (paused time left out) and the local calendar day it started on. The website keeps
 * sessions in the browser and copies them to the account; the app has no route to the
 * account's focus sessions yet, so it keeps them on the phone in exactly the website's shape
 * (the signed-out bucket, see focusBucketKey). The sync rules below (reconcileSessions,
 * planSync, applySync, adoptAnonymous) are the website's own, kept so that a later
 * /api/app route can move what is on the phone to the account with the same guarantees.
 * Comments that say "browser" or "tab" describe the website; on the app read "this phone".
 */

import { isRealDay, recentDays, shiftDay } from '@/lib/focus/day';

/** The website's study subjects (src/lib/study-coach.ts STUDY_SUBJECTS). */
export const STUDY_SUBJECTS = [
  'Economics',
  'Mathematics',
  'Further Mathematics',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Psychology',
  'Business',
  'Politics',
  'History',
  'Geography',
  'English Literature',
] as const;

export interface FocusSession {
  /** A uuid made in the browser, so the same session is one row everywhere. */
  id: string;
  label: string;
  /** Whole minutes of focus, paused time excluded. */
  minutes: number;
  /** The local calendar day the session started on, YYYY-MM-DD. */
  day: string;
  /** When it started, as an ISO timestamp. Orders sessions within a day. */
  startedAt: string;
}

export const MAX_LABEL_LENGTH = 60;
export const DEFAULT_LABEL = 'Focus';
/** The shortest and longest session that is logged. */
export const MIN_SESSION_MINUTES = 1;
export const MAX_SESSION_MINUTES = 180;
/** The lengths offered as buttons, and the bounds of a custom one. */
export const LENGTH_PRESETS = [10, 25, 45] as const;
export const DEFAULT_LENGTH_MINUTES = 25;
export const MIN_LENGTH_MINUTES = 5;
export const MAX_LENGTH_MINUTES = 180;

export const DEFAULT_GOAL_MINUTES = 60;
export const MIN_GOAL_MINUTES = 10;
export const MAX_GOAL_MINUTES = 600;

/** How far back the account keeps and returns sessions. */
export const HISTORY_DAYS = 400;
/** The most sessions one sync call may send. */
export const MAX_SYNC_SESSIONS = 300;
/** The most sessions the browser keeps. Oldest go first. */
export const MAX_STORED_SESSIONS = 5000;

export const INSIGHT_DAYS = 28;

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** Subjects first, then the careers work that is not a subject. */
export const LABEL_SUGGESTIONS: readonly string[] = [
  ...STUDY_SUBJECTS,
  'Applications',
  'OA prep',
  'Interview prep',
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

/** One line, trimmed, no control characters, held to the label length. */
export function cleanLabel(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_LABEL;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Cut by character, not by UTF-16 unit, so an emoji at the limit is kept
  // or dropped whole rather than split into something the database rejects.
  const cut = [...cleaned].slice(0, MAX_LABEL_LENGTH).join('').trim();
  return cut.length > 0 ? cut : DEFAULT_LABEL;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

/** A timer length in minutes, held to what the timer offers. */
export function clampLength(value: unknown): number {
  return clampInt(value, MIN_LENGTH_MINUTES, MAX_LENGTH_MINUTES, DEFAULT_LENGTH_MINUTES);
}

/** A daily goal in minutes, held to its bounds. Anything unreadable is the default. */
export function clampGoal(value: unknown): number {
  return clampInt(value, MIN_GOAL_MINUTES, MAX_GOAL_MINUTES, DEFAULT_GOAL_MINUTES);
}

/**
 * One session out of something untrusted (a localStorage entry, a request
 * body, a database row), or null when it cannot be one.
 *
 * Fixable things are fixed: a long label is cut and minutes over the cap are
 * held to it. Things that would make the record a guess are refused: no id,
 * no real day, no start time, or less than a minute.
 */
export function sanitiseSession(value: unknown): FocusSession | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (!isUuid(raw.id)) return null;
  if (typeof raw.minutes !== 'number' || !Number.isFinite(raw.minutes)) return null;
  const minutes = Math.round(raw.minutes);
  if (minutes < MIN_SESSION_MINUTES) return null;
  if (typeof raw.day !== 'string' || !isRealDay(raw.day)) return null;
  if (typeof raw.startedAt !== 'string') return null;
  const started = Date.parse(raw.startedAt);
  if (!Number.isFinite(started)) return null;
  return {
    id: raw.id.toLowerCase(),
    label: cleanLabel(raw.label),
    minutes: Math.min(MAX_SESSION_MINUTES, minutes),
    day: raw.day,
    startedAt: new Date(started).toISOString(),
  };
}

/** Newest first; the id settles a tie so the order never flickers. */
export function sortSessions(sessions: FocusSession[]): FocusSession[] {
  return [...sessions].sort(
    (a, b) => b.startedAt.localeCompare(a.startedAt) || a.id.localeCompare(b.id),
  );
}

/**
 * A list of sessions out of something untrusted: every entry that is one,
 * each id once, newest first. Anything that is not a list is no sessions.
 */
export function parseSessions(value: unknown): FocusSession[] {
  if (!Array.isArray(value)) return [];
  const seen = new Map<string, FocusSession>();
  for (const entry of value) {
    const session = sanitiseSession(entry);
    if (session && !seen.has(session.id)) seen.set(session.id, session);
  }
  return sortSessions([...seen.values()]).slice(0, MAX_STORED_SESSIONS);
}

/** The same, from the JSON text localStorage holds. */
export function parseStoredSessions(text: string | null | undefined): FocusSession[] {
  if (!text) return [];
  try {
    return parseSessions(JSON.parse(text));
  } catch {
    return [];
  }
}

/** A list of uuids out of stored JSON text. */
export function parseStoredIds(text: string | null | undefined): string[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter(isUuid).map((id) => id.toLowerCase()))];
  } catch {
    return [];
  }
}

export interface StoredGoal {
  minutes: number;
  /** When the goal was last set on purpose, epoch ms. 0 means never. */
  updatedAt: number;
}

export function parseStoredGoal(text: string | null | undefined): StoredGoal {
  const fallback: StoredGoal = { minutes: DEFAULT_GOAL_MINUTES, updatedAt: 0 };
  if (!text) return fallback;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null) return fallback;
    const raw = value as Record<string, unknown>;
    if (typeof raw.minutes !== 'number' || !Number.isFinite(raw.minutes)) return fallback;
    const updatedAt =
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
        ? raw.updatedAt
        : 0;
    return { minutes: clampGoal(raw.minutes), updatedAt };
  } catch {
    return fallback;
  }
}

/**
 * The union of two lists, each id once. Where both have a session the second
 * list's copy is kept, so pass the account's list second: it has been through
 * the server's checks.
 */
export function mergeSessions(local: FocusSession[], server: FocusSession[]): FocusSession[] {
  const byId = new Map<string, FocusSession>();
  for (const session of local) byId.set(session.id, session);
  for (const session of server) byId.set(session.id, session);
  return sortSessions([...byId.values()]);
}

/** The oldest day the account accepts and returns, given a today. */
export function historyStart(today: string): string {
  return shiftDay(today, -HISTORY_DAYS);
}

export interface ReconcileInput {
  local: FocusSession[];
  server: FocusSession[];
  /**
   * Ids this browser knew were on the account when it asked for the server's
   * list. Taken before the request, never after: see reconcileSessions.
   */
  syncedIds: Iterable<string>;
  /** Ids marked as on the account since then (another tab's save landing). */
  syncedSince?: Iterable<string>;
  /** Ids deleted here that the account has not yet been told about. */
  pendingDeletes: Iterable<string>;
  /** The oldest day the server's list covers. */
  since: string;
  /** False when the server's list was cut short, so absence proves nothing. */
  complete: boolean;
}

export interface ReconcileResult {
  /** What the page should now show and store. */
  sessions: FocusSession[];
  /** Local sessions the account lacks and should be sent. */
  toPush: FocusSession[];
  /** Local sessions dropped because another device deleted them. */
  removedIds: string[];
  /** Every id now known to be on the account. */
  syncedIds: string[];
}

/**
 * Bring this browser's sessions and the account's together.
 *
 * A plain union is not enough, because a union cannot tell "new here, not
 * sent yet" from "sent before, deleted on another device since": both are a
 * session the browser has and the account does not. The browser therefore
 * remembers which ids it has seen on the account. One of those missing from a
 * complete list was deleted elsewhere and is dropped here; anything else
 * missing is new and is sent. A session deleted here but not yet deleted on
 * the account is left out, whatever the account still says.
 *
 * "Seen on the account" has to mean seen before the server's list was read.
 * With two tabs open, the other tab can save a session and mark it synced
 * while this tab's request is in the air; the list that comes back predates
 * the save, so judging it against the newer set would read that session as
 * deleted elsewhere. Ids marked since the request are passed separately and
 * are only ever kept.
 */
export function reconcileSessions(input: ReconcileInput): ReconcileResult {
  const deleted = new Set(input.pendingDeletes);
  const known = new Set(input.syncedIds);
  const later = new Set(input.syncedSince ?? []);
  const server = input.server.filter((session) => !deleted.has(session.id));
  const onServer = new Set(server.map((session) => session.id));

  const kept: FocusSession[] = [];
  const toPush: FocusSession[] = [];
  const removedIds: string[] = [];
  for (const session of input.local) {
    if (deleted.has(session.id) || onServer.has(session.id)) continue;
    const inWindow = session.day >= input.since;
    if (known.has(session.id)) {
      // Seen on the account before. Gone from a complete list that covers
      // its day means deleted elsewhere; otherwise it is only out of view.
      if (input.complete && inWindow) removedIds.push(session.id);
      else kept.push(session);
      continue;
    }
    kept.push(session);
    if (inWindow && !later.has(session.id)) toPush.push(session);
  }

  const stillSynced = kept
    .filter((session) => known.has(session.id) || later.has(session.id))
    .map((s) => s.id);
  return {
    sessions: mergeSessions(kept, server),
    toPush: sortSessions(toPush).slice(0, MAX_SYNC_SESSIONS),
    removedIds,
    syncedIds: [...onServer, ...stillSynced],
  };
}

/* ------------------------------------------------------------------ */
/* One browser, more than one account                                   */
/* ------------------------------------------------------------------ */

/** The owner of what is logged while nobody is signed in. */
export const FOCUS_ANONYMOUS = 'anon';

/**
 * The storage key for one owner's copy of something.
 *
 * Sessions, the synced set and the pending deletes are kept per account, with
 * one more bucket for the signed-out visitor. Kept in one shared place they
 * leak between accounts on a shared browser: one person's unsent session is
 * uploaded to the next person's account, and a delete waiting for one account
 * is spent against another. The signed-out bucket keeps the bare key.
 */
export function focusBucketKey(base: string, owner: string): string {
  return owner === FOCUS_ANONYMOUS ? base : `${base}:u:${owner.toLowerCase()}`;
}

/** Everything the browser holds for one owner. */
export interface FocusBucket {
  sessions: FocusSession[];
  /** Ids seen on this owner's account. Always empty for the signed-out bucket. */
  syncedIds: string[];
  /** Ids deleted here that this owner's account has not been told about. */
  pendingDeletes: string[];
}

export function emptyBucket(): FocusBucket {
  return { sessions: [], syncedIds: [], pendingDeletes: [] };
}

/**
 * Move what was logged while signed out into the account that has just
 * signed in. It happens once: the signed-out bucket is left empty, so the
 * next account to sign in on this browser does not get the same sessions.
 * Only sessions move. The signed-out bucket was never synced with anything,
 * so it has no synced set or pending deletes worth carrying.
 */
export function adoptAnonymous(
  account: FocusBucket,
  anonymous: FocusBucket,
): { account: FocusBucket; anonymous: FocusBucket } {
  const deleted = new Set(account.pendingDeletes);
  const incoming = anonymous.sessions.filter((session) => !deleted.has(session.id));
  return {
    // The account's own copy wins where both have an id.
    account: { ...account, sessions: mergeSessions(incoming, account.sessions) },
    anonymous: emptyBucket(),
  };
}

/** What one sync will send, fixed before the request goes out. */
export interface SyncPlan {
  /** Sessions the account has never been seen to hold, newest first. */
  unsent: FocusSession[];
  /** Deletes to send. At most one call's worth; the rest wait for the next sync. */
  deletedIds: string[];
  /** The synced set as it was when the plan was made. */
  knownIds: string[];
}

export function planSync(bucket: FocusBucket): SyncPlan {
  const known = new Set(bucket.syncedIds);
  const deleted = new Set(bucket.pendingDeletes);
  return {
    unsent: sortSessions(
      bucket.sessions.filter((session) => !known.has(session.id) && !deleted.has(session.id)),
    ),
    deletedIds: bucket.pendingDeletes.slice(0, MAX_SYNC_SESSIONS),
    knownIds: [...known],
  };
}

/**
 * The bucket after a sync has come back.
 *
 * `bucket` is the owner's bucket as it is now, which may have moved on since
 * the plan was made (a session finished, a delete, another tab). The plan's
 * snapshot of the synced set is what the server's list is judged against;
 * anything marked synced or deleted since is carried through untouched.
 */
export function applySync(
  bucket: FocusBucket,
  plan: SyncPlan,
  server: { sessions: FocusSession[]; since: string; complete: boolean },
): FocusBucket & { removedIds: string[] } {
  const sent = new Set(plan.deletedIds);
  const pendingDeletes = bucket.pendingDeletes.filter((id) => !sent.has(id));
  const snapshot = new Set(plan.knownIds);
  const reconciled = reconcileSessions({
    local: bucket.sessions,
    server: server.sessions,
    syncedIds: plan.knownIds,
    syncedSince: bucket.syncedIds.filter((id) => !snapshot.has(id)),
    pendingDeletes,
    since: server.since,
    complete: server.complete,
  });
  return {
    sessions: reconciled.sessions,
    syncedIds: reconciled.syncedIds,
    pendingDeletes,
    removedIds: reconciled.removedIds,
  };
}

/**
 * Which copy of the sessions to build on: what storage holds, or what this
 * tab holds in memory.
 *
 * Storage is normally the fresher of the two, because another tab may have
 * written to it. But when this tab's last write did not take (storage full
 * or blocked), storage is missing whatever that write carried, and building
 * on it would silently lose a session the page has just shown as logged. The
 * in-memory list is then the one to trust, and it is not merged with the
 * stored one: a merge would bring back anything deleted since.
 */
export function freshestSessions(input: {
  stored: FocusSession[];
  memory: FocusSession[];
  writeFailed: boolean;
}): FocusSession[] {
  return input.writeFailed ? input.memory : input.stored;
}

/* ------------------------------------------------------------------ */
/* The running timer                                                    */
/* ------------------------------------------------------------------ */

/**
 * A timer in progress, as stored. Nothing here counts down: the time left is
 * worked out from these timestamps whenever it is asked for, so a tab that
 * was throttled in the background or a phone that slept is still right the
 * moment it looks again.
 */
export interface RunningTimer {
  /** The id the finished session will carry, fixed at the start. */
  id: string;
  label: string;
  /** The planned length. */
  lengthMs: number;
  /** When it started, epoch ms. */
  startedAt: number;
  /** When the current pause began, or null while it is running. */
  pausedAt: number | null;
  /** The total of every pause that has already ended. */
  pausedMs: number;
}

export function startTimer(input: {
  id: string;
  label: string;
  lengthMinutes: number;
  now: number;
}): RunningTimer {
  return {
    id: input.id,
    label: cleanLabel(input.label),
    lengthMs: clampLength(input.lengthMinutes) * MINUTE_MS,
    startedAt: input.now,
    pausedAt: null,
    pausedMs: 0,
  };
}

/** Focused time so far: wall clock since the start, less every pause. */
export function elapsedMs(timer: RunningTimer, now: number): number {
  const until = timer.pausedAt ?? now;
  const elapsed = until - timer.startedAt - timer.pausedMs;
  return Math.min(timer.lengthMs, Math.max(0, elapsed));
}

export function remainingMs(timer: RunningTimer, now: number): number {
  return timer.lengthMs - elapsedMs(timer, now);
}

export function isPaused(timer: RunningTimer): boolean {
  return timer.pausedAt !== null;
}

/** True once a timer that is not paused has run its length. */
export function isComplete(timer: RunningTimer, now: number): boolean {
  return !isPaused(timer) && remainingMs(timer, now) <= 0;
}

export function pauseTimer(timer: RunningTimer, now: number): RunningTimer {
  if (isPaused(timer) || isComplete(timer, now)) return timer;
  // Never before the start or the end of the last pause, whatever the clock says.
  return { ...timer, pausedAt: Math.max(now, timer.startedAt + timer.pausedMs) };
}

export function resumeTimer(timer: RunningTimer, now: number): RunningTimer {
  if (timer.pausedAt === null) return timer;
  return {
    ...timer,
    pausedAt: null,
    pausedMs: timer.pausedMs + Math.max(0, now - timer.pausedAt),
  };
}

/**
 * The session a timer has earned at `now`, or null when it is under a minute.
 * Whole minutes, rounded down: 24 minutes 50 seconds is 24 minutes done.
 */
export function sessionFromTimer(
  timer: RunningTimer,
  now: number,
  day: string,
): FocusSession | null {
  const minutes = Math.floor(elapsedMs(timer, now) / MINUTE_MS);
  if (minutes < MIN_SESSION_MINUTES) return null;
  return sanitiseSession({
    id: timer.id,
    label: timer.label,
    minutes,
    day,
    startedAt: new Date(timer.startedAt).toISOString(),
  });
}

/** A stored running timer, or null when what is stored cannot be one. */
export function parseStoredTimer(text: string | null | undefined): RunningTimer | null {
  if (!text) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!isUuid(raw.id)) return null;
  if (!finite(raw.lengthMs) || !finite(raw.startedAt) || !finite(raw.pausedMs)) return null;
  if (raw.lengthMs < MIN_LENGTH_MINUTES * MINUTE_MS) return null;
  if (raw.lengthMs > MAX_LENGTH_MINUTES * MINUTE_MS) return null;
  if (raw.startedAt <= 0 || raw.pausedMs < 0) return null;
  if (raw.pausedAt !== null && !finite(raw.pausedAt)) return null;
  if (raw.pausedAt !== null && raw.pausedAt < raw.startedAt) return null;
  return {
    id: raw.id.toLowerCase(),
    label: cleanLabel(raw.label),
    lengthMs: raw.lengthMs,
    startedAt: raw.startedAt,
    pausedAt: raw.pausedAt,
    pausedMs: raw.pausedMs,
  };
}

/** 25:00, or 1:30:00 past the hour. Rounds up, so it reads 0:00 only at the end. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** 45 min, 1 h, 1 h 20 min. */
export function formatMinutes(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  if (whole < 60) return `${whole} min`;
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/* ------------------------------------------------------------------ */
/* Insights                                                             */
/* ------------------------------------------------------------------ */

/** Minutes per day, for every day that has any. */
export function minutesByDay(sessions: FocusSession[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const session of sessions) {
    totals.set(session.day, (totals.get(session.day) ?? 0) + session.minutes);
  }
  return totals;
}

/** The Monday of the week `day` falls in. Weeks here start on Monday. */
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return shiftDay(day, -((weekday + 6) % 7));
}

export interface FocusTotals {
  today: number;
  /** Monday to today. */
  week: number;
  /** The 28 days ending today. */
  recent: number;
  /** Sessions in those 28 days. */
  recentSessions: number;
  /** Days in those 28 with at least one session. */
  activeDays: number;
}

export function focusTotals(sessions: FocusSession[], today: string): FocusTotals {
  const monday = weekStart(today);
  const first = shiftDay(today, -(INSIGHT_DAYS - 1));
  const totals: FocusTotals = { today: 0, week: 0, recent: 0, recentSessions: 0, activeDays: 0 };
  const days = new Set<string>();
  for (const session of sessions) {
    if (session.day > today) continue;
    if (session.day === today) totals.today += session.minutes;
    if (session.day >= monday) totals.week += session.minutes;
    if (session.day >= first) {
      totals.recent += session.minutes;
      totals.recentSessions += 1;
      days.add(session.day);
    }
  }
  totals.activeDays = days.size;
  return totals;
}

/**
 * Consecutive days with at least one session, counted back from today. A
 * today with nothing yet does not break it: the run then ends yesterday,
 * because the day is not over.
 */
export function dayStreak(sessions: FocusSession[], today: string): number {
  const days = new Set(sessions.map((session) => session.day));
  let cursor = days.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

export interface GridDay {
  day: string;
  minutes: number;
  /** 0 for nothing, then 1 to 4 by how the day compares with the goal. */
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * The shade for a day's minutes. Measured against the daily goal rather than
 * the busiest day, so one long Sunday does not wash out the rest of the
 * month: a quarter, a half, most of it, and the goal met.
 */
export function shadeLevel(minutes: number, goal: number): GridDay['level'] {
  if (minutes <= 0) return 0;
  const share = minutes / Math.max(1, goal);
  if (share >= 1) return 4;
  if (share >= 0.6) return 3;
  if (share >= 0.3) return 2;
  return 1;
}

/** The 28 days ending today, oldest first: four rows of seven. */
export function calendarGrid(sessions: FocusSession[], today: string, goal: number): GridDay[] {
  const totals = minutesByDay(sessions);
  return recentDays(today, INSIGHT_DAYS).map((day) => {
    const minutes = totals.get(day) ?? 0;
    return { day, minutes, level: shadeLevel(minutes, goal) };
  });
}

export interface LabelTotal {
  label: string;
  minutes: number;
  sessions: number;
}

/**
 * Minutes by label over the 28 days ending today, most first. "maths" and
 * "Maths" are one label, shown the way it was most recently written.
 */
export function minutesByLabel(sessions: FocusSession[], today: string): LabelTotal[] {
  const first = shiftDay(today, -(INSIGHT_DAYS - 1));
  const totals = new Map<string, LabelTotal>();
  for (const session of sortSessions(sessions)) {
    if (session.day < first || session.day > today) continue;
    const key = session.label.toLowerCase();
    const total = totals.get(key);
    if (total) {
      total.minutes += session.minutes;
      total.sessions += 1;
    } else {
      totals.set(key, { label: session.label, minutes: session.minutes, sessions: 1 });
    }
  }
  return [...totals.values()].sort(
    (a, b) => b.minutes - a.minutes || a.label.localeCompare(b.label),
  );
}

/** Share of the goal done, 0 to 100, for a progress bar. */
export function goalPercent(minutes: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((minutes / goal) * 100)));
}

/**
 * Whether a start time sits near enough to its day to be believed. A local
 * day is within 14 hours of the UTC day, so two days either way is generous.
 */
export function startMatchesDay(session: FocusSession): boolean {
  const dayStart = Date.parse(`${session.day}T00:00:00Z`);
  return Math.abs(Date.parse(session.startedAt) - dayStart) <= 2 * DAY_MS;
}
