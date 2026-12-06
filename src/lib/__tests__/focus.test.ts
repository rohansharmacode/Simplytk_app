import {
  adoptAnonymous,
  applySync,
  calendarGrid,
  clampGoal,
  clampLength,
  cleanLabel,
  dayStreak,
  DEFAULT_GOAL_MINUTES,
  DEFAULT_LABEL,
  elapsedMs,
  emptyBucket,
  FOCUS_ANONYMOUS,
  focusBucketKey,
  focusTotals,
  formatClock,
  formatMinutes,
  freshestSessions,
  goalPercent,
  isComplete,
  LABEL_SUGGESTIONS,
  MAX_LABEL_LENGTH,
  MAX_SESSION_MINUTES,
  MAX_SYNC_SESSIONS,
  mergeSessions,
  minutesByDay,
  minutesByLabel,
  parseSessions,
  parseStoredGoal,
  parseStoredIds,
  parseStoredSessions,
  parseStoredTimer,
  pauseTimer,
  planSync,
  reconcileSessions,
  remainingMs,
  resumeTimer,
  sanitiseSession,
  sessionFromTimer,
  shadeLevel,
  startMatchesDay,
  startTimer,
  weekStart,
  type FocusBucket,
  type FocusSession,
} from '../focus/focus-timer';
import {
  formatDay,
  formatTime,
  labelSuggestions,
  outcomeText,
  parseSetup,
  recentLabels,
  sessionWhen,
  snapLength,
  stepGoal,
  stepLength,
  weekdayLetters,
  weekdayName,
} from '../focus/display';

const MIN = 60_000;
const T0 = Date.parse('2026-12-03T10:00:00Z');

function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function session(n: number, day: string, minutes = 25, label = 'Economics'): FocusSession {
  return { id: uuid(n), label, minutes, day, startedAt: `${day}T09:00:00.000Z` };
}

function timer(lengthMinutes = 25) {
  return startTimer({ id: uuid(1), label: 'Economics', lengthMinutes, now: T0 });
}

describe('remaining time from timestamps', () => {
  it('is the length at the start and falls with the clock', () => {
    const t = timer(25);
    expect(remainingMs(t, T0)).toBe(25 * MIN);
    expect(remainingMs(t, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(elapsedMs(t, T0 + 10 * MIN)).toBe(10 * MIN);
  });

  it('is right after a long gap with no ticks in between', () => {
    // A phone that slept for two hours: nothing counted, the answer is still right.
    const t = timer(25);
    expect(remainingMs(t, T0 + 120 * MIN)).toBe(0);
    expect(elapsedMs(t, T0 + 120 * MIN)).toBe(25 * MIN);
    expect(isComplete(t, T0 + 120 * MIN)).toBe(true);
  });

  it('never goes negative or past the length when the clock moves oddly', () => {
    const t = timer(25);
    expect(elapsedMs(t, T0 - 5 * MIN)).toBe(0);
    expect(remainingMs(t, T0 - 5 * MIN)).toBe(25 * MIN);
  });

  it('stops while paused and leaves the pause out afterwards', () => {
    let t = timer(25);
    t = pauseTimer(t, T0 + 5 * MIN);
    // Twenty minutes pass while paused: still five done.
    expect(elapsedMs(t, T0 + 25 * MIN)).toBe(5 * MIN);
    expect(isComplete(t, T0 + 500 * MIN)).toBe(false);
    t = resumeTimer(t, T0 + 25 * MIN);
    expect(elapsedMs(t, T0 + 25 * MIN)).toBe(5 * MIN);
    expect(remainingMs(t, T0 + 30 * MIN)).toBe(15 * MIN);
    // Done 45 minutes after the start: 25 of focus and 20 of pause.
    expect(isComplete(t, T0 + 45 * MIN - 1)).toBe(false);
    expect(isComplete(t, T0 + 45 * MIN)).toBe(true);
  });

  it('adds up several pauses', () => {
    let t = timer(10);
    t = resumeTimer(pauseTimer(t, T0 + 2 * MIN), T0 + 3 * MIN);
    t = resumeTimer(pauseTimer(t, T0 + 5 * MIN), T0 + 9 * MIN);
    expect(t.pausedMs).toBe(5 * MIN);
    expect(elapsedMs(t, T0 + 10 * MIN)).toBe(5 * MIN);
  });

  it('ignores a second pause and a resume when not paused', () => {
    const paused = pauseTimer(timer(), T0 + MIN);
    expect(pauseTimer(paused, T0 + 2 * MIN)).toBe(paused);
    const running = timer();
    expect(resumeTimer(running, T0 + MIN)).toBe(running);
  });

  it('does not pause a timer that has already run out', () => {
    const t = timer(10);
    expect(pauseTimer(t, T0 + 11 * MIN)).toBe(t);
  });

  it('holds the length to the bounds', () => {
    expect(startTimer({ id: uuid(1), label: 'x', lengthMinutes: 1, now: T0 }).lengthMs).toBe(
      5 * MIN,
    );
    expect(startTimer({ id: uuid(1), label: 'x', lengthMinutes: 999, now: T0 }).lengthMs).toBe(
      180 * MIN,
    );
    expect(clampLength('45')).toBe(45);
    expect(clampLength(Number.NaN)).toBe(25);
  });
});

describe('the session a timer earns', () => {
  it('logs the full length when it runs out', () => {
    const logged = sessionFromTimer(timer(25), T0 + 60 * MIN, '2026-12-03');
    expect(logged).toEqual({
      id: uuid(1),
      label: 'Economics',
      minutes: 25,
      day: '2026-12-03',
      startedAt: new Date(T0).toISOString(),
    });
  });

  it('logs whole minutes done when finished early, pauses excluded', () => {
    let t = timer(45);
    t = resumeTimer(pauseTimer(t, T0 + 10 * MIN), T0 + 30 * MIN);
    // 10 before the pause, 2 minutes 50 seconds after it.
    const logged = sessionFromTimer(t, T0 + 32 * MIN + 50_000, '2026-12-03');
    expect(logged?.minutes).toBe(12);
  });

  it('logs exactly one minute and drops anything under it', () => {
    expect(sessionFromTimer(timer(), T0 + MIN, '2026-12-03')?.minutes).toBe(1);
    expect(sessionFromTimer(timer(), T0 + MIN - 1, '2026-12-03')).toBeNull();
    expect(sessionFromTimer(timer(), T0, '2026-12-03')).toBeNull();
  });

  it('counts a finish while paused up to the pause', () => {
    const t = pauseTimer(timer(25), T0 + 7 * MIN + 30_000);
    expect(sessionFromTimer(t, T0 + 90 * MIN, '2026-12-03')?.minutes).toBe(7);
  });
});

describe('the stored running timer', () => {
  it('round trips', () => {
    const t = pauseTimer(timer(45), T0 + 3 * MIN);
    expect(parseStoredTimer(JSON.stringify(t))).toEqual(t);
  });

  it('rejects anything that is not a timer', () => {
    const good = timer();
    const bad: unknown[] = [
      null,
      'nonsense',
      [],
      { ...good, id: 'not-a-uuid' },
      { ...good, lengthMs: '1500000' },
      { ...good, lengthMs: 1000 },
      { ...good, lengthMs: 999 * MIN },
      { ...good, startedAt: null },
      { ...good, startedAt: -5 },
      { ...good, pausedMs: -1 },
      { ...good, pausedAt: 'yesterday' },
      { ...good, pausedAt: good.startedAt - 1 },
    ];
    for (const value of bad) expect(parseStoredTimer(JSON.stringify(value))).toBeNull();
    expect(parseStoredTimer('{not json')).toBeNull();
    expect(parseStoredTimer(null)).toBeNull();
    expect(parseStoredTimer('')).toBeNull();
  });

  it('cleans the label it carries', () => {
    const stored = { ...timer(), label: "  lots\n of   space  " };
    expect(parseStoredTimer(JSON.stringify(stored))?.label).toBe('lots of space');
  });
});

describe('sanitising stored sessions', () => {
  it('keeps a good session as it is', () => {
    const good = session(1, '2026-12-01');
    expect(sanitiseSession(good)).toEqual(good);
  });

  it('rejects malformed entries', () => {
    const good = session(1, '2026-12-01');
    const bad: unknown[] = [
      null,
      undefined,
      42,
      'session',
      [],
      {},
      { ...good, id: '1' },
      { ...good, id: 7 },
      { ...good, minutes: '25' },
      { ...good, minutes: 0 },
      { ...good, minutes: -10 },
      { ...good, minutes: 0.2 },
      { ...good, minutes: Number.NaN },
      { ...good, minutes: Number.POSITIVE_INFINITY },
      { ...good, day: '2026-02-31' },
      { ...good, day: '01/12/2026' },
      { ...good, day: 20261201 },
      { ...good, startedAt: 'whenever' },
      { ...good, startedAt: 1700000000000 },
    ];
    for (const value of bad) expect(sanitiseSession(value)).toBeNull();
  });

  it('fixes what can be fixed', () => {
    const fixed = sanitiseSession({
      ...session(1, '2026-12-01'),
      id: uuid(1).toUpperCase(),
      label: `  ${"a".repeat(200)}  `,
      minutes: 9999,
      startedAt: '2026-12-01T09:00:00+01:00',
      extra: 'ignored',
    });
    expect(fixed).toEqual({
      id: uuid(1),
      label: 'a'.repeat(MAX_LABEL_LENGTH),
      minutes: MAX_SESSION_MINUTES,
      day: '2026-12-01',
      startedAt: '2026-12-01T08:00:00.000Z',
    });
  });

  it('gives a missing or empty label the default', () => {
    expect(sanitiseSession({ ...session(1, '2026-12-01'), label: '   ' })?.label).toBe(
      DEFAULT_LABEL,
    );
    expect(sanitiseSession({ ...session(1, '2026-12-01'), label: undefined })?.label).toBe(
      DEFAULT_LABEL,
    );
  });

  it('does not split an emoji at the label limit', () => {
    const label = cleanLabel(`${"a".repeat(MAX_LABEL_LENGTH - 1)}\u{1F4DA}\u{1F4DA}`);
    expect([...label]).toHaveLength(MAX_LABEL_LENGTH);
    expect(label.endsWith("\u{1F4DA}")).toBe(true);
  });

  it('parses a list, dropping bad entries and repeats, newest first', () => {
    const older = session(1, '2026-11-30');
    const newer = session(2, '2026-12-02');
    const parsed = parseSessions([
      older,
      { junk: true },
      newer,
      { ...older, minutes: 99 },
      null,
      'x',
    ]);
    expect(parsed).toEqual([newer, older]);
  });

  it('reads nothing from text that is not a list of sessions', () => {
    expect(parseStoredSessions(null)).toEqual([]);
    expect(parseStoredSessions('')).toEqual([]);
    expect(parseStoredSessions('{broken')).toEqual([]);
    expect(parseStoredSessions('{"sessions":[]}')).toEqual([]);
    expect(parseStoredSessions('"a string"')).toEqual([]);
    expect(parseStoredSessions(JSON.stringify([session(1, '2026-12-01')]))).toHaveLength(1);
  });

  it('reads only uuids from a stored id list', () => {
    expect(
      parseStoredIds(JSON.stringify([uuid(1), 'x', 4, uuid(1).toUpperCase(), uuid(2)])),
    ).toEqual([uuid(1), uuid(2)]);
    expect(parseStoredIds('nope')).toEqual([]);
    expect(parseStoredIds('{"a":1}')).toEqual([]);
  });
});

describe('the daily goal', () => {
  it('defaults to an hour and holds to its bounds', () => {
    expect(DEFAULT_GOAL_MINUTES).toBe(60);
    expect(clampGoal(5)).toBe(10);
    expect(clampGoal(5000)).toBe(600);
    expect(clampGoal(90.4)).toBe(90);
    expect(clampGoal('abc')).toBe(60);
    expect(clampGoal(undefined)).toBe(60);
  });

  it('reads a stored goal and falls back on anything malformed', () => {
    expect(parseStoredGoal(JSON.stringify({ minutes: 120, updatedAt: 5 }))).toEqual({
      minutes: 120,
      updatedAt: 5,
    });
    expect(parseStoredGoal(JSON.stringify({ minutes: 9000, updatedAt: 'x' }))).toEqual({
      minutes: 600,
      updatedAt: 0,
    });
    const fallback = { minutes: 60, updatedAt: 0 };
    expect(parseStoredGoal(null)).toEqual(fallback);
    expect(parseStoredGoal('{')).toEqual(fallback);
    expect(parseStoredGoal('[]')).toEqual(fallback);
    expect(parseStoredGoal(JSON.stringify({ minutes: '120' }))).toEqual(fallback);
  });

  it('gives progress as a share of the goal, capped', () => {
    expect(goalPercent(0, 60)).toBe(0);
    expect(goalPercent(15, 60)).toBe(25);
    expect(goalPercent(200, 60)).toBe(100);
    expect(goalPercent(10, 0)).toBe(0);
  });
});

describe('merging local and server sessions', () => {
  it('is the union with each id once', () => {
    const a = session(1, '2026-12-01');
    const b = session(2, '2026-12-02');
    const c = session(3, '2026-12-03');
    expect(mergeSessions([a, b], [b, c])).toEqual([c, b, a]);
    expect(mergeSessions([], [])).toEqual([]);
    expect(mergeSessions([a], [])).toEqual([a]);
  });

  it("keeps the server's copy where both have one", () => {
    const local = session(1, '2026-12-01', 25, 'economics');
    const server = { ...local, label: 'Economics', minutes: 24 };
    expect(mergeSessions([local], [server])).toEqual([server]);
  });

  it('does not double count after a merge', () => {
    const a = session(1, '2026-12-01', 30);
    const merged = mergeSessions([a, session(2, '2026-12-01', 20)], [a]);
    expect(minutesByDay(merged).get('2026-12-01')).toBe(50);
  });
});

describe('reconciling with the account', () => {
  const base = { since: '2025-10-29', complete: true, syncedIds: [], pendingDeletes: [] };

  it('sends what the account lacks and takes what it has', () => {
    const mine = session(1, '2026-12-01');
    const theirs = session(2, '2026-12-02');
    const result = reconcileSessions({ ...base, local: [mine], server: [theirs] });
    expect(result.sessions).toEqual([theirs, mine]);
    expect(result.toPush).toEqual([mine]);
    expect(result.removedIds).toEqual([]);
    expect(result.syncedIds).toEqual([theirs.id]);
  });

  it('drops a session another device deleted', () => {
    const gone = session(1, '2026-12-01');
    const kept = session(2, '2026-12-02');
    const result = reconcileSessions({
      ...base,
      local: [gone, kept],
      server: [kept],
      syncedIds: [gone.id, kept.id],
    });
    expect(result.sessions).toEqual([kept]);
    expect(result.removedIds).toEqual([gone.id]);
    expect(result.toPush).toEqual([]);
  });

  it("does not drop anything when the account's list was cut short", () => {
    const maybe = session(1, '2026-12-01');
    const result = reconcileSessions({
      ...base,
      complete: false,
      local: [maybe],
      server: [],
      syncedIds: [maybe.id],
    });
    expect(result.sessions).toEqual([maybe]);
    expect(result.removedIds).toEqual([]);
    expect(result.syncedIds).toEqual([maybe.id]);
  });

  it("keeps a synced session older than the account's window, without resending it", () => {
    const old = session(1, '2024-01-01');
    const result = reconcileSessions({ ...base, local: [old], server: [], syncedIds: [old.id] });
    expect(result.sessions).toEqual([old]);
    expect(result.removedIds).toEqual([]);
    expect(result.toPush).toEqual([]);
  });

  it('keeps an unsynced session older than the window in the browser only', () => {
    const old = session(1, '2024-01-01');
    const result = reconcileSessions({ ...base, local: [old], server: [] });
    expect(result.sessions).toEqual([old]);
    expect(result.toPush).toEqual([]);
  });

  it('leaves out a session deleted here that the account still has', () => {
    const deleted = session(1, '2026-12-01');
    const result = reconcileSessions({
      ...base,
      local: [],
      server: [deleted],
      syncedIds: [deleted.id],
      pendingDeletes: [deleted.id],
    });
    expect(result.sessions).toEqual([]);
    expect(result.syncedIds).toEqual([]);
  });

  it('sends at most one batch', () => {
    const local = Array.from({ length: MAX_SYNC_SESSIONS + 50 }, (_, i) =>
      session(i + 1, '2026-12-01'),
    );
    const result = reconcileSessions({ ...base, local, server: [] });
    expect(result.toPush).toHaveLength(MAX_SYNC_SESSIONS);
    expect(result.sessions).toHaveLength(MAX_SYNC_SESSIONS + 50);
  });
});

describe('totals', () => {
  // 2026-12-03 is a Thursday, so the week began on Monday 30 November.
  const today = '2026-12-03';
  const sessions = [
    session(1, '2026-12-03', 25, 'Economics'),
    session(2, '2026-12-03', 10, 'economics'),
    session(3, '2026-12-01', 45, 'OA prep'),
    session(4, '2026-11-30', 20, 'Mathematics'),
    session(5, '2026-11-29', 30, 'Mathematics'),
    session(6, '2026-11-06', 15, 'History'),
    session(7, '2026-11-05', 60, 'Old'),
    session(8, '2026-12-04', 99, 'Tomorrow'),
  ];

  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-03')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(weekStart('2026-12-06')).toBe('2026-11-30');
  });

  it('adds up today, this week and the last 28 days', () => {
    expect(focusTotals(sessions, today)).toEqual({
      today: 35,
      week: 100,
      // Everything from 6 November on, and nothing dated after today.
      recent: 145,
      recentSessions: 6,
      activeDays: 5,
    });
    expect(focusTotals([], today)).toEqual({
      today: 0,
      week: 0,
      recent: 0,
      recentSessions: 0,
      activeDays: 0,
    });
  });

  it('totals by day', () => {
    const byDay = minutesByDay(sessions);
    expect(byDay.get('2026-12-03')).toBe(35);
    expect(byDay.get('2026-12-02')).toBeUndefined();
  });

  it('totals by label over 28 days, most first, ignoring case', () => {
    expect(minutesByLabel(sessions, today)).toEqual([
      { label: 'Mathematics', minutes: 50, sessions: 2 },
      { label: 'OA prep', minutes: 45, sessions: 1 },
      { label: 'Economics', minutes: 35, sessions: 2 },
      { label: 'History', minutes: 15, sessions: 1 },
    ]);
  });
});

describe('the day streak', () => {
  const today = '2026-12-03';

  it('is zero with no sessions', () => {
    expect(dayStreak([], today)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const sessions = [
      session(1, '2026-12-03'),
      session(2, '2026-12-02'),
      session(3, '2026-12-02'),
      session(4, '2026-12-01'),
    ];
    expect(dayStreak(sessions, today)).toBe(3);
  });

  it('is not broken by a today with nothing yet', () => {
    const sessions = [session(1, '2026-12-02'), session(2, '2026-12-01')];
    expect(dayStreak(sessions, today)).toBe(2);
  });

  it('is broken by a missed yesterday', () => {
    expect(dayStreak([session(1, '2026-12-01')], today)).toBe(0);
    expect(dayStreak([session(1, '2026-12-03'), session(2, '2026-12-01')], today)).toBe(1);
  });

  it('stops at the first gap', () => {
    const sessions = [
      session(1, '2026-12-03'),
      session(2, '2026-12-02'),
      session(3, '2026-11-30'),
      session(4, '2026-11-29'),
    ];
    expect(dayStreak(sessions, today)).toBe(2);
  });

  it('runs across a month and a year end', () => {
    const sessions = [session(1, '2027-01-01'), session(2, '2026-12-31'), session(3, '2026-12-30')];
    expect(dayStreak(sessions, '2027-01-01')).toBe(3);
  });

  it('ignores a session dated tomorrow', () => {
    expect(dayStreak([session(1, '2026-12-04')], today)).toBe(0);
  });
});

describe('the 28-day grid', () => {
  const today = '2026-12-03';

  it('is 28 days ending today, oldest first', () => {
    const grid = calendarGrid([], today, 60);
    expect(grid).toHaveLength(28);
    expect(grid[0].day).toBe('2026-11-06');
    expect(grid[27].day).toBe(today);
    expect(grid.every((cell) => cell.minutes === 0 && cell.level === 0)).toBe(true);
  });

  it("puts each day's minutes in its cell and leaves out days outside it", () => {
    const grid = calendarGrid(
      [
        session(1, '2026-12-03', 25),
        session(2, '2026-12-03', 45),
        session(3, '2026-11-06', 10),
        session(4, '2026-11-05', 180),
      ],
      today,
      60,
    );
    expect(grid[27]).toEqual({ day: today, minutes: 70, level: 4 });
    expect(grid[0]).toEqual({ day: '2026-11-06', minutes: 10, level: 1 });
    expect(grid.reduce((sum, cell) => sum + cell.minutes, 0)).toBe(80);
  });

  it('shades against the goal', () => {
    expect(shadeLevel(0, 60)).toBe(0);
    expect(shadeLevel(1, 60)).toBe(1);
    expect(shadeLevel(18, 60)).toBe(2);
    expect(shadeLevel(36, 60)).toBe(3);
    expect(shadeLevel(60, 60)).toBe(4);
    expect(shadeLevel(600, 60)).toBe(4);
  });
});

describe('formatting and the rest', () => {
  it('formats the clock, rounding up to the second', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(25 * MIN - 1)).toBe('25:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-500)).toBe('00:00');
    expect(formatClock(90 * MIN)).toBe('1:30:00');
  });

  it('formats minutes', () => {
    expect(formatMinutes(0)).toBe('0 min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(80)).toBe('1 h 20 min');
  });

  it('offers the subjects and the careers labels', () => {
    expect(LABEL_SUGGESTIONS).toContain('Economics');
    expect(LABEL_SUGGESTIONS.slice(-3)).toEqual(['Applications', 'OA prep', 'Interview prep']);
  });

  it('checks a start time against its day', () => {
    expect(startMatchesDay(session(1, '2026-12-03'))).toBe(true);
    // 00:30 on a June night in London is the day before in UTC.
    expect(
      startMatchesDay({ ...session(1, '2026-06-10'), startedAt: '2026-06-09T23:30:00.000Z' }),
    ).toBe(true);
    expect(
      startMatchesDay({ ...session(1, '2026-12-03'), startedAt: '2026-11-01T09:00:00.000Z' }),
    ).toBe(false);
  });
});

/**
 * A browser and the accounts behind it, small enough to read: one bucket per
 * owner, keyed the way the page keys storage, and one list of sessions per
 * account on the server. Each step uses the same pure functions as the page.
 */
function world() {
  const buckets = new Map<string, FocusBucket>();
  const accounts = new Map<string, FocusSession[]>();
  const key = (owner: string) => focusBucketKey('sessions', owner);
  const bucket = (owner: string) => buckets.get(key(owner)) ?? emptyBucket();
  const put = (owner: string, next: FocusBucket) => buckets.set(key(owner), next);
  const account = (user: string) => accounts.get(user) ?? [];

  return {
    bucket,
    account,
    /** A session finished, with the save to the account failing or not. */
    log(owner: string, added: FocusSession, online: boolean) {
      const now = bucket(owner);
      put(owner, { ...now, sessions: mergeSessions(now.sessions, [added]) });
      if (owner === FOCUS_ANONYMOUS || !online) return;
      accounts.set(owner, mergeSessions(account(owner), [added]));
      const saved = bucket(owner);
      put(owner, { ...saved, syncedIds: [...saved.syncedIds, added.id] });
    },
    /** A session deleted here, with the delete on the account failing. */
    deleteOffline(owner: string, id: string) {
      const now = bucket(owner);
      put(owner, {
        ...now,
        sessions: now.sessions.filter((s) => s.id !== id),
        pendingDeletes: [...now.pendingDeletes, id],
      });
    },
    /** Sign in and sync, as the page does on load. */
    signIn(user: string) {
      const adopted = adoptAnonymous(bucket(user), bucket(FOCUS_ANONYMOUS));
      put(user, adopted.account);
      put(FOCUS_ANONYMOUS, adopted.anonymous);
      const plan = planSync(bucket(user));
      const gone = new Set(plan.deletedIds);
      const stored = mergeSessions(
        account(user).filter((s) => !gone.has(s.id)),
        plan.unsent,
      );
      accounts.set(user, stored);
      const next = applySync(bucket(user), plan, {
        sessions: stored,
        since: '2025-10-29',
        complete: true,
      });
      put(user, {
        sessions: next.sessions,
        syncedIds: next.syncedIds,
        pendingDeletes: next.pendingDeletes,
      });
    },
  };
}

const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('storage buckets per account', () => {
  it('keeps the bare key for the signed-out visitor and one key per account', () => {
    expect(focusBucketKey('k', FOCUS_ANONYMOUS)).toBe('k');
    expect(focusBucketKey('k', USER_A)).toBe(`k:u:${USER_A}`);
    expect(focusBucketKey('k', USER_A.toUpperCase())).toBe(focusBucketKey('k', USER_A));
    expect(focusBucketKey('k', USER_A)).not.toBe(focusBucketKey('k', USER_B));
  });
});

describe('two accounts in one browser', () => {
  it("never uploads one account's unsent session to the next account to sign in", () => {
    const w = world();
    const synced = session(1, '2026-12-01');
    const offline = session(2, '2026-12-02');
    w.signIn(USER_A);
    w.log(USER_A, synced, true);
    // A finishes X with no connection, then signs out. B signs in.
    w.log(USER_A, offline, false);
    w.signIn(USER_B);

    expect(w.account(USER_B)).toEqual([]);
    expect(w.bucket(USER_B).sessions).toEqual([]);
    // A's bucket is untouched by B's sync: nothing dropped as "deleted elsewhere".
    expect(w.bucket(USER_A).sessions).toEqual([offline, synced]);

    // A comes back and X reaches A's account.
    w.signIn(USER_A);
    expect(w.account(USER_A)).toEqual([offline, synced]);
    expect(w.bucket(USER_A).sessions).toEqual([offline, synced]);
    expect(w.bucket(USER_A).syncedIds.sort()).toEqual([synced.id, offline.id].sort());
  });

  it('holds a pending delete for the account it belongs to', () => {
    const w = world();
    const doomed = session(1, '2026-12-01');
    const kept = session(2, '2026-12-02');
    w.signIn(USER_A);
    w.log(USER_A, doomed, true);
    w.log(USER_A, kept, true);
    // A deletes S with no connection, then B uses the browser.
    w.deleteOffline(USER_A, doomed.id);
    w.signIn(USER_B);

    expect(w.bucket(USER_A).pendingDeletes).toEqual([doomed.id]);
    expect(w.account(USER_A)).toEqual([kept, doomed]);

    // A signs back in: the delete is sent to A's account and S stays gone.
    w.signIn(USER_A);
    expect(w.account(USER_A)).toEqual([kept]);
    expect(w.bucket(USER_A).sessions).toEqual([kept]);
    expect(w.bucket(USER_A).pendingDeletes).toEqual([]);
    expect(w.bucket(USER_A).syncedIds).toEqual([kept.id]);
  });

  it('moves signed-out sessions to the first account to sign in, once', () => {
    const w = world();
    const guest = session(1, '2026-12-01');
    w.log(FOCUS_ANONYMOUS, guest, false);
    w.signIn(USER_A);
    expect(w.account(USER_A)).toEqual([guest]);
    expect(w.bucket(USER_A).sessions).toEqual([guest]);
    expect(w.bucket(FOCUS_ANONYMOUS).sessions).toEqual([]);

    w.signIn(USER_B);
    expect(w.account(USER_B)).toEqual([]);
    expect(w.bucket(USER_B).sessions).toEqual([]);
  });
});

describe('adopting the signed-out bucket', () => {
  it("merges by id, keeps the account's copy and empties the signed-out bucket", () => {
    const shared = session(1, '2026-12-01', 25, 'guest copy');
    const mine = { ...shared, label: 'account copy' };
    const extra = session(2, '2026-12-02');
    const result = adoptAnonymous(
      { sessions: [mine], syncedIds: [mine.id], pendingDeletes: [] },
      { sessions: [shared, extra], syncedIds: [uuid(9)], pendingDeletes: [uuid(8)] },
    );
    expect(result.account.sessions).toEqual([extra, mine]);
    expect(result.account.syncedIds).toEqual([mine.id]);
    expect(result.account.pendingDeletes).toEqual([]);
    expect(result.anonymous).toEqual(emptyBucket());
  });

  it('does not bring back a session the account is waiting to delete', () => {
    const deleted = session(1, '2026-12-01');
    const result = adoptAnonymous(
      { sessions: [], syncedIds: [], pendingDeletes: [deleted.id] },
      { sessions: [deleted], syncedIds: [], pendingDeletes: [] },
    );
    expect(result.account.sessions).toEqual([]);
  });
});

describe('a sync judged against the synced set from before the request', () => {
  it('keeps a session another tab saved while the request was in the air', () => {
    const old = session(1, '2026-12-01');
    const fresh = session(2, '2026-12-03');
    // Tab 2 plans its sync: only the old session is known to be on the account.
    const before: FocusBucket = { sessions: [old], syncedIds: [old.id], pendingDeletes: [] };
    const plan = planSync(before);
    // Tab 1 then finishes a session, saves it and marks it synced. The
    // server's answer to tab 2 was read before that save landed.
    const now: FocusBucket = {
      sessions: [fresh, old],
      syncedIds: [old.id, fresh.id],
      pendingDeletes: [],
    };
    const next = applySync(now, plan, { sessions: [old], since: '2025-10-29', complete: true });
    expect(next.removedIds).toEqual([]);
    expect(next.sessions).toEqual([fresh, old]);
    expect(next.syncedIds.sort()).toEqual([old.id, fresh.id].sort());
  });

  it('would have dropped it if judged against the set at reply time', () => {
    // The bug this guards against, stated with the low-level function.
    const fresh = session(2, '2026-12-03');
    const wrong = reconcileSessions({
      local: [fresh],
      server: [],
      syncedIds: [fresh.id],
      pendingDeletes: [],
      since: '2025-10-29',
      complete: true,
    });
    expect(wrong.removedIds).toEqual([fresh.id]);
    const right = reconcileSessions({
      local: [fresh],
      server: [],
      syncedIds: [],
      syncedSince: [fresh.id],
      pendingDeletes: [],
      since: '2025-10-29',
      complete: true,
    });
    expect(right.removedIds).toEqual([]);
    expect(right.sessions).toEqual([fresh]);
    expect(right.toPush).toEqual([]);
    expect(right.syncedIds).toEqual([fresh.id]);
  });

  it('still drops a session that was known before the request and is gone', () => {
    const gone = session(1, '2026-12-01');
    const bucket: FocusBucket = { sessions: [gone], syncedIds: [gone.id], pendingDeletes: [] };
    const next = applySync(bucket, planSync(bucket), {
      sessions: [],
      since: '2025-10-29',
      complete: true,
    });
    expect(next.sessions).toEqual([]);
    expect(next.removedIds).toEqual([gone.id]);
  });

  it('honours a delete made while the request was in the air', () => {
    const a = session(1, '2026-12-01');
    const before: FocusBucket = { sessions: [a], syncedIds: [a.id], pendingDeletes: [] };
    const plan = planSync(before);
    const now: FocusBucket = { sessions: [], syncedIds: [a.id], pendingDeletes: [a.id] };
    const next = applySync(now, plan, { sessions: [a], since: '2025-10-29', complete: true });
    expect(next.sessions).toEqual([]);
    // Not sent with this sync, so it waits for the next one.
    expect(next.pendingDeletes).toEqual([a.id]);
  });

  it('plans to send what is unsynced and not deleted, and the pending deletes', () => {
    const a = session(1, '2026-12-01');
    const b = session(2, '2026-12-02');
    const c = session(3, '2026-12-03');
    const plan = planSync({ sessions: [a, b, c], syncedIds: [a.id], pendingDeletes: [c.id] });
    expect(plan.unsent).toEqual([b]);
    expect(plan.deletedIds).toEqual([c.id]);
    expect(plan.knownIds).toEqual([a.id]);
  });
});

describe('a storage write that did not take', () => {
  const a = session(1, '2026-12-01');
  const b = session(2, '2026-12-02');
  const c = session(3, '2026-12-03');

  it("builds on storage when the last write worked, so another tab's write is seen", () => {
    expect(freshestSessions({ stored: [b, a], memory: [a], writeFailed: false })).toEqual([b, a]);
    expect(freshestSessions({ stored: [], memory: [a], writeFailed: false })).toEqual([]);
  });

  it('builds on memory when it did not, even though storage is not empty', () => {
    // Storage is full: X was logged into memory but storage still has the old list.
    const stored = [a];
    let memory = mergeSessions(stored, [b]);
    // The next session is added on top of the freshest copy, not the stale one.
    memory = mergeSessions(freshestSessions({ stored, memory, writeFailed: true }), [c]);
    expect(memory).toEqual([c, b, a]);
  });

  it('does not bring back a session deleted while storage was failing', () => {
    const stored = [b, a];
    const memory = [b];
    expect(freshestSessions({ stored, memory, writeFailed: true })).toEqual([b]);
  });
});

/* ------------------------------------------------------------------ */
/* The app's screen helpers (src/lib/focus/display.ts)                 */
/* ------------------------------------------------------------------ */

describe('the app: the length setting', () => {
  it('snaps to five minute steps between five minutes and two hours', () => {
    expect(snapLength(23)).toBe(25);
    expect(snapLength(0)).toBe(5);
    expect(snapLength(500)).toBe(120);
    expect(stepLength(25, 1)).toBe(30);
    expect(stepLength(5, -1)).toBe(5);
    expect(stepLength(120, 1)).toBe(120);
  });

  it('reads the stored setup and falls back on anything malformed', () => {
    expect(parseSetup(JSON.stringify({ label: 'Maths', minutes: 45 }))).toEqual({ label: 'Maths', minutes: 45 });
    expect(parseSetup(JSON.stringify({ label: 'x'.repeat(100), minutes: 33 }))).toEqual({
      label: 'x'.repeat(MAX_LABEL_LENGTH),
      minutes: 35,
    });
    expect(parseSetup(JSON.stringify({ minutes: 999 })).minutes).toBe(120);
    expect(parseSetup('{broken')).toEqual({ label: '', minutes: 25 });
    expect(parseSetup(null)).toEqual({ label: '', minutes: 25 });
  });
});

describe('the app: the goal stepper', () => {
  it('steps by 5 up to an hour, 15 up to three hours, then 30', () => {
    expect(stepGoal(30, 1)).toBe(35);
    expect(stepGoal(55, 1)).toBe(60);
    expect(stepGoal(60, 1)).toBe(75);
    expect(stepGoal(60, -1)).toBe(55);
    expect(stepGoal(180, 1)).toBe(210);
    expect(stepGoal(180, -1)).toBe(165);
  });

  it('lands on the grid from a goal typed on the website', () => {
    expect(stepGoal(62, 1)).toBe(75);
    expect(stepGoal(62, -1)).toBe(60);
    expect(stepGoal(57, 1)).toBe(60);
  });

  it('holds to the goal bounds', () => {
    expect(stepGoal(10, -1)).toBe(10);
    expect(stepGoal(600, 1)).toBe(600);
    expect(stepGoal(590, 1)).toBe(600);
  });
});

describe('the app: labels and wording', () => {
  it('lists recent labels once each, newest first, up to six', () => {
    const sessions = [
      session(1, '2026-12-03', 25, 'maths'),
      session(2, '2026-12-02', 25, 'Maths'),
      session(3, '2026-12-01', 25, 'Physics'),
    ];
    expect(recentLabels(sessions)).toEqual(['maths', 'Physics']);
    const many = Array.from({ length: 10 }, (_, i) => session(i + 1, '2026-12-01', 25, `L${i}`));
    expect(recentLabels(many)).toHaveLength(6);
  });

  it('puts recent labels before the suggestions, each once', () => {
    const out = labelSuggestions(['economics', 'Chess']);
    expect(out.slice(0, 2)).toEqual(['economics', 'Chess']);
    expect(out.filter((entry) => entry.toLowerCase() === 'economics')).toHaveLength(1);
    expect(out).toContain('Interview prep');
  });

  it('says what became of the last timer', () => {
    expect(outcomeText(null)).toBe('');
    expect(outcomeText({ kind: 'finished', session: session(1, '2026-12-01', 25) })).toBe('25 min logged');
    expect(outcomeText({ kind: 'early', session: session(1, '2026-12-01', 75) })).toBe('1 h 15 min logged');
    expect(outcomeText({ kind: 'too-short' })).toBe('Under a minute, not logged');
    expect(outcomeText({ kind: 'discarded' })).toBe('Discarded');
  });

  it('formats days without depending on the phone time zone', () => {
    expect(formatDay('2026-12-01')).toBe('Tue 1 Dec');
    expect(formatDay('2027-01-31', false)).toBe('31 Jan');
    expect(weekdayLetters('2026-11-30')).toBe('Mo');
    expect(weekdayName('2026-12-06')).toBe('Sunday');
  });

  it('formats a start as the local time of day', () => {
    const start = new Date(2026, 11, 1, 9, 5).toISOString();
    expect(formatTime(start)).toBe('09:05');
    expect(formatTime('nonsense')).toBe('');
    expect(sessionWhen({ ...session(1, '2026-12-01'), startedAt: start })).toBe('Tue 1 Dec, 09:05');
  });
});
