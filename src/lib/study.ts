/**
 * Study time: the stopwatch, the offline upload queue, the stats card and the friends board.
 * Pure, so it is tested on its own (src/lib/__tests__/study.test.ts); the Study screen
 * (src/app/study.tsx) does the storing and the calls.
 *
 * Sessions go to simplytk.com's study log (POST /api/app/study/sessions), the same log as
 * the website's focus timer at /focus, so a session shows in both places.
 *
 * The stopwatch keeps time from timestamps, never by counting ticks: it stores when it
 * started and how long it has been paused, so it is right after the app was in the
 * background, the phone slept or the app was closed.
 */

import { localDayKey, recentDays, shiftDay } from '@/lib/self-improvement/day';
import { cleanLabel, isUuid, weekStart } from '@/lib/self-improvement/focus-timer';

export const MIN_STUDY_MINUTES = 1;
/** The longest session the site takes. The stopwatch stops itself here. */
export const MAX_STUDY_MINUTES = 300;
/** Sessions kept waiting for the site at most; the oldest go first past this. */
export const MAX_QUEUE = 200;
/** Uploads tried in one go; the site allows 20 a minute. */
export const UPLOAD_BATCH = 10;
/** Days of bars on the stats card. */
export const BAR_DAYS = 14;
/** A subject is optional: a session without one is filed under this, as on the website. */
export const NO_SUBJECT = 'Focus';

const MINUTE_MS = 60_000;
const CAP_MS = MAX_STUDY_MINUTES * MINUTE_MS;

// ---- The stopwatch ---------------------------------------------------------------------------

export interface StudyTimer {
  /** The id the logged session carries, fixed at the start so a retried upload is one row. */
  id: string;
  subject: string;
  /** Epoch ms. */
  startedAt: number;
  /** When the current pause began, or null while it runs. */
  pausedAt: number | null;
  /** Every pause that has already ended, added up. */
  pausedMs: number;
}

export function startStudy(input: { id: string; subject: string; now: number }): StudyTimer {
  return {
    id: input.id,
    subject: subjectOf(input.subject),
    startedAt: input.now,
    pausedAt: null,
    pausedMs: 0,
  };
}

/** A typed subject, cleaned the website's way; blank is "no subject". */
export function subjectOf(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') return '';
  return cleanLabel(value);
}

/** Time studied so far: the wall clock since the start, less every pause, capped at 300 minutes. */
export function studiedMs(timer: StudyTimer, now: number): number {
  const until = timer.pausedAt ?? now;
  return Math.min(CAP_MS, Math.max(0, until - timer.startedAt - timer.pausedMs));
}

export function isStudyPaused(timer: StudyTimer): boolean {
  return timer.pausedAt !== null;
}

/** True once a running stopwatch has reached the longest session the site takes. */
export function reachedCap(timer: StudyTimer, now: number): boolean {
  return studiedMs(timer, now) >= CAP_MS;
}

export function pauseStudy(timer: StudyTimer, now: number): StudyTimer {
  if (timer.pausedAt !== null) return timer;
  // Never before the start or the end of the last pause, whatever the clock says.
  return {
    ...timer,
    pausedAt: Math.max(now, timer.startedAt + timer.pausedMs),
  };
}

export function resumeStudy(timer: StudyTimer, now: number): StudyTimer {
  if (timer.pausedAt === null) return timer;
  return {
    ...timer,
    pausedAt: null,
    pausedMs: timer.pausedMs + Math.max(0, now - timer.pausedAt),
  };
}

/** A session waiting to go to the site. */
export interface QueuedSession {
  id: string;
  /** ISO time the stopwatch started. */
  startedAt: string;
  minutes: number;
  /** '' for none. */
  subject: string;
}

/**
 * The session a stopwatch has earned when stopped at `now`, or null under a minute. Whole
 * minutes, rounded down.
 */
export function sessionFromStudy(timer: StudyTimer, now: number): QueuedSession | null {
  const minutes = Math.floor(studiedMs(timer, now) / MINUTE_MS);
  if (minutes < MIN_STUDY_MINUTES) return null;
  return {
    id: timer.id,
    startedAt: new Date(timer.startedAt).toISOString(),
    minutes,
    subject: timer.subject,
  };
}

/** 0:00, 12:05, 1:02:09. Rounds down, so a second shows only once it has passed. */
export function formatStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

/** 0m, 45m, 1h, 1h 20m: short, for tiles and board rows. */
export function formatStudyTime(minutes: number): string {
  const whole = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  if (whole < 60) return `${whole}m`;
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** The same, spelled out for a screen reader: "1 hour 20 minutes". */
export function spokenStudyTime(minutes: number): string {
  const whole = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  const h = hours === 1 ? '1 hour' : `${hours} hours`;
  const m = rest === 1 ? '1 minute' : `${rest} minutes`;
  if (hours === 0) return m;
  return rest === 0 ? h : `${h} ${m}`;
}

// ---- What the phone keeps ----------------------------------------------------------------------

/**
 * The Study screen's state on the phone, per account: the running stopwatch, the subject
 * box, sessions still to upload, and the site's last stats so the card shows offline too.
 */
export interface StudyState {
  timer: StudyTimer | null;
  subject: string;
  queue: QueuedSession[];
  stats: StudyStats | null;
}

export const EMPTY_STUDY: StudyState = {
  timer: null,
  subject: '',
  queue: [],
  stats: null,
};

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

function parseTimer(raw: unknown): StudyTimer | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const row = raw as Record<string, unknown>;
  if (!isUuid(row.id) || !finite(row.startedAt) || !finite(row.pausedMs)) return null;
  if (row.startedAt <= 0 || row.pausedMs < 0) return null;
  if (row.pausedAt !== null && (!finite(row.pausedAt) || row.pausedAt < row.startedAt)) return null;
  return {
    id: row.id.toLowerCase(),
    subject: subjectOf(row.subject),
    startedAt: row.startedAt,
    pausedAt: row.pausedAt as number | null,
    pausedMs: row.pausedMs,
  };
}

function parseQueued(raw: unknown): QueuedSession | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const row = raw as Record<string, unknown>;
  if (!isUuid(row.id) || typeof row.startedAt !== 'string' || !Number.isFinite(Date.parse(row.startedAt))) return null;
  if (!finite(row.minutes) || !Number.isInteger(row.minutes)) return null;
  if (row.minutes < MIN_STUDY_MINUTES || row.minutes > MAX_STUDY_MINUTES) return null;
  return {
    id: row.id.toLowerCase(),
    startedAt: row.startedAt,
    minutes: row.minutes,
    subject: subjectOf(row.subject),
  };
}

/** Whatever is stored (or nothing) as a valid state: a damaged copy never crashes the screen. */
export function parseStudyState(raw: unknown): StudyState {
  if (typeof raw !== 'object' || raw === null) return EMPTY_STUDY;
  const row = raw as Record<string, unknown>;
  const queue = Array.isArray(row.queue) ? row.queue.map(parseQueued).filter((item): item is QueuedSession => item !== null) : [];
  return {
    timer: parseTimer(row.timer),
    subject: typeof row.subject === 'string' ? row.subject.slice(0, 60) : '',
    queue: queue.slice(-MAX_QUEUE),
    stats: parseStudyStats(row.stats),
  };
}

// ---- The upload queue --------------------------------------------------------------------------

/** Add a session to the queue: once per id, the oldest dropped past the cap. */
export function enqueue(queue: QueuedSession[], session: QueuedSession): QueuedSession[] {
  return [...queue.filter((item) => item.id !== session.id), session].slice(-MAX_QUEUE);
}

/** Take sessions out of the queue once the site has them. */
export function dequeue(queue: QueuedSession[], ids: readonly string[]): QueuedSession[] {
  const done = new Set(ids);
  return queue.filter((item) => !done.has(item.id));
}

/** What the site's answer to one upload means for the queue. */
export type UploadVerdict = 'sent' | 'refused' | 'retry';

/**
 * `refused`: the site turned this session down for good (too long, too far back), so it is
 * dropped. `retry`: try again later, as for no signal, the site down, a stale sign-in or the
 * pace limit. `status` is the HTTP status, or null when the request never got an answer.
 */
export function uploadVerdict(status: number | null, message = ''): UploadVerdict {
  if (status !== null && status >= 200 && status < 300) return 'sent';
  if (status === 400 && !/too fast|too many|limit|try again|wait a minute/i.test(message)) return 'refused';
  return 'retry';
}

/** The body the site takes for a queued session. */
export function uploadBody(session: QueuedSession, timeZone?: string) {
  return {
    id: session.id,
    startedAt: session.startedAt,
    minutes: session.minutes,
    ...(session.subject ? { subject: session.subject } : {}),
    ...(timeZone ? { tz: timeZone } : {}),
  };
}

// ---- Stats -------------------------------------------------------------------------------------

export interface DayMinutes {
  day: string;
  minutes: number;
}

/** GET /api/app/study. */
export interface StudyStats {
  today: string;
  todayMinutes: number;
  weekMinutes: number;
  totalMinutes: number;
  /** The last 14 days, oldest first. */
  days: DayMinutes[];
  streak: number;
  sharing: boolean;
}

const minutesOf = (value: unknown) => (finite(value) && value > 0 ? Math.round(value) : 0);

/** The site's stats, or null when the answer cannot be read as them. */
export function parseStudyStats(raw: unknown): StudyStats | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.today !== 'string' || !Array.isArray(row.days)) return null;
  const days = row.days
    .map((item) => {
      const value = (item ?? {}) as Record<string, unknown>;
      return typeof value.day === 'string' ? { day: value.day, minutes: minutesOf(value.minutes) } : null;
    })
    .filter((item): item is DayMinutes => item !== null);
  return {
    today: row.today,
    todayMinutes: minutesOf(row.todayMinutes),
    weekMinutes: minutesOf(row.weekMinutes),
    totalMinutes: minutesOf(row.totalMinutes),
    days,
    streak: minutesOf(row.streak),
    sharing: row.sharing === true,
  };
}

/** Stats for a student with nothing logged yet, so the card has a shape on first open. */
export function emptyStats(today: string): StudyStats {
  return {
    today,
    todayMinutes: 0,
    weekMinutes: 0,
    totalMinutes: 0,
    days: recentDays(today, BAR_DAYS).map((day) => ({ day, minutes: 0 })),
    streak: 0,
    sharing: false,
  };
}

/**
 * The site's stats with the sessions still waiting to upload added in, so a session studied
 * offline counts on the card straight away. Bars, today and the week follow the phone's
 * calendar `today`; a cached copy from an earlier day is moved on to it.
 */
export function withPending(stats: StudyStats | null, queue: QueuedSession[], today: string): StudyStats {
  const base = stats ?? emptyStats(today);
  const byDay = new Map<string, number>();
  for (const row of base.days) byDay.set(row.day, row.minutes);
  // A copy from before today: its "today" is just a day now.
  if (base.today !== today && !byDay.has(base.today)) byDay.set(base.today, base.todayMinutes);

  let pendingTotal = 0;
  for (const session of queue) {
    const day = localDayKey(new Date(session.startedAt));
    byDay.set(day, (byDay.get(day) ?? 0) + session.minutes);
    pendingTotal += session.minutes;
  }

  const monday = weekStart(today);
  const cachedWeek = base.today === today || weekStart(base.today) === monday ? base.weekMinutes : 0;
  let pendingWeek = 0;
  for (const session of queue) {
    const day = localDayKey(new Date(session.startedAt));
    if (day >= monday && day <= today) pendingWeek += session.minutes;
  }

  // The streak through yesterday, from the site's count. The site counts through today when
  // today has study, and through yesterday while today is empty.
  const yesterday = shiftDay(today, -1);
  let throughYesterday = 0;
  if (base.today === today) {
    throughYesterday = base.todayMinutes > 0 ? base.streak - 1 : base.streak;
  } else if (base.today === yesterday) {
    // The copy's "today" is yesterday: its streak ran through it only if it had study.
    throughYesterday = base.todayMinutes > 0 ? base.streak : (byDay.get(yesterday) ?? 0) > 0 ? base.streak + 1 : 0;
  }
  if (throughYesterday <= 0 && (byDay.get(yesterday) ?? 0) > 0) throughYesterday = 1;
  const todayMinutes = byDay.get(today) ?? 0;
  const streak = Math.max(0, throughYesterday) + (todayMinutes > 0 ? 1 : 0);

  return {
    today,
    todayMinutes,
    weekMinutes: cachedWeek + pendingWeek,
    totalMinutes: base.totalMinutes + pendingTotal,
    days: recentDays(today, BAR_DAYS).map((day) => ({
      day,
      minutes: byDay.get(day) ?? 0,
    })),
    streak,
    sharing: base.sharing,
  };
}

/** Each bar's height as a share of the tallest day, 0 to 1. A day with any study shows at least a sliver. */
export function barHeights(days: DayMinutes[]): number[] {
  const most = Math.max(0, ...days.map((row) => row.minutes));
  if (most === 0) return days.map(() => 0);
  return days.map((row) => (row.minutes > 0 ? Math.max(0.06, row.minutes / most) : 0));
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The weekday's initial under a bar. */
export function dayInitial(day: string): string {
  return WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()] ?? '';
}

/** "Monday 30 November, 45 minutes", for a bar's screen reader label. */
export function barLabel(row: DayMinutes, today: string): string {
  const date = new Date(`${row.day}T00:00:00Z`);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const name = row.day === today ? 'Today' : `${WEEKDAY_NAMES[date.getUTCDay()]} ${date.getUTCDate()} ${months[date.getUTCMonth()]}`;
  return `${name}, ${row.minutes > 0 ? spokenStudyTime(row.minutes) : 'nothing logged'}`;
}

/** The line under the streak: what keeps it going. */
export function streakLine(stats: StudyStats): string {
  if (stats.streak === 0) return 'Study today to start a streak';
  if (stats.todayMinutes > 0) return stats.streak === 1 ? 'Day one. Come back tomorrow' : 'Safe for today';
  return 'Study today to keep it';
}

// ---- The friends board -------------------------------------------------------------------------

export type StudyPeriod = 'week' | 'all';

export interface StudyBoardEntry {
  userId: string;
  username: string | null;
  minutes: number;
  rank: number;
  isMe: boolean;
}

/** GET /api/app/study/leaderboard. */
export interface StudyBoard {
  period: StudyPeriod;
  since: string | null;
  sharing: boolean;
  entries: StudyBoardEntry[];
}

/** The site's board, rows that cannot be read left out. */
export function parseStudyBoard(raw: unknown): StudyBoard {
  const row = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const entries = Array.isArray(row.entries)
    ? row.entries
        .map((item) => {
          const value = (item ?? {}) as Record<string, unknown>;
          if (typeof value.userId !== 'string') return null;
          return {
            userId: value.userId,
            username: typeof value.username === 'string' ? value.username : null,
            minutes: minutesOf(value.minutes),
            rank: finite(value.rank) && value.rank > 0 ? Math.round(value.rank) : 0,
            isMe: value.isMe === true,
          };
        })
        .filter((item): item is StudyBoardEntry => item !== null)
    : [];
  return {
    period: row.period === 'all' ? 'all' : 'week',
    since: typeof row.since === 'string' ? row.since : null,
    sharing: row.sharing === true,
    entries,
  };
}

/** The name on a board row; the row adds "(you)" to the student's own. */
export function boardName(entry: StudyBoardEntry): string {
  return entry.username ?? (entry.isMe ? 'You' : 'A friend');
}

/**
 * The line over the board that makes it a race: who to catch and by how much, or that the
 * student leads. Null when nobody else is on it.
 */
export function chaseLine(entries: StudyBoardEntry[], period: StudyPeriod): string | null {
  const me = entries.find((entry) => entry.isMe);
  if (!me || entries.length < 2) return null;
  const when = period === 'week' ? 'this week' : 'of all time';
  const ahead = entries.filter((entry) => !entry.isMe && entry.minutes > me.minutes);
  if (ahead.length === 0) {
    const tied = entries.some((entry) => !entry.isMe && entry.minutes === me.minutes);
    return tied ? `Level at the top ${when}` : `You lead your friends ${when}`;
  }
  // The nearest one above: the fewest minutes among those ahead.
  const target = ahead.reduce((best, entry) => (entry.minutes < best.minutes ? entry : best));
  const gap = target.minutes - me.minutes + 1;
  return `${formatStudyTime(gap)} more to pass ${target.username ?? 'a friend'}`;
}
