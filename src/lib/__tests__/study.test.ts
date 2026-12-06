import {
  barHeights,
  barLabel,
  boardName,
  chaseLine,
  dayInitial,
  dequeue,
  emptyStats,
  enqueue,
  formatStopwatch,
  formatStudyTime,
  MAX_QUEUE,
  MAX_STUDY_MINUTES,
  parseStudyBoard,
  parseStudyState,
  parseStudyStats,
  pauseStudy,
  reachedCap,
  resumeStudy,
  sessionFromStudy,
  spokenStudyTime,
  startStudy,
  streakLine,
  studiedMs,
  uploadBody,
  uploadVerdict,
  withPending,
  type QueuedSession,
  type StudyBoardEntry,
  type StudyStats,
} from '@/lib/study';

const ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const MIN = 60_000;
const T0 = Date.parse('2026-12-06T12:00:00Z');

function queued(n: number, day: string, minutes = 30): QueuedSession {
  return { id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`, startedAt: `${day}T12:00:00.000Z`, minutes, subject: '' };
}

describe('the stopwatch', () => {
  it('counts wall time less pauses, from timestamps alone', () => {
    let timer = startStudy({ id: ID, subject: '  Maths ', now: T0 });
    expect(timer.subject).toBe('Maths');
    expect(studiedMs(timer, T0 + 10 * MIN)).toBe(10 * MIN);
    timer = pauseStudy(timer, T0 + 10 * MIN);
    // Time passes while paused (the app in the background): nothing is added.
    expect(studiedMs(timer, T0 + 40 * MIN)).toBe(10 * MIN);
    timer = resumeStudy(timer, T0 + 40 * MIN);
    expect(studiedMs(timer, T0 + 45 * MIN)).toBe(15 * MIN);
    expect(pauseStudy(pauseStudy(timer, T0 + 50 * MIN), T0 + 60 * MIN).pausedAt).toBe(T0 + 50 * MIN);
    expect(resumeStudy(timer, T0)).toBe(timer);
  });

  it('never runs past the longest session the site takes', () => {
    const timer = startStudy({ id: ID, subject: '', now: T0 });
    expect(reachedCap(timer, T0 + 299 * MIN)).toBe(false);
    expect(reachedCap(timer, T0 + 400 * MIN)).toBe(true);
    expect(sessionFromStudy(timer, T0 + 400 * MIN)?.minutes).toBe(MAX_STUDY_MINUTES);
  });

  it('logs whole minutes and nothing under one', () => {
    const timer = startStudy({ id: ID, subject: '', now: T0 });
    expect(sessionFromStudy(timer, T0 + 59_000)).toBeNull();
    expect(sessionFromStudy(timer, T0 + 25 * MIN + 50_000)).toEqual({
      id: ID,
      startedAt: '2026-12-06T12:00:00.000Z',
      minutes: 25,
      subject: '',
    });
  });

  it('formats the clock and the totals', () => {
    expect(formatStopwatch(0)).toBe('0:00');
    expect(formatStopwatch(12 * MIN + 5_999)).toBe('12:05');
    expect(formatStopwatch(62 * MIN + 9_000)).toBe('1:02:09');
    expect(formatStudyTime(0)).toBe('0m');
    expect(formatStudyTime(45)).toBe('45m');
    expect(formatStudyTime(60)).toBe('1h');
    expect(formatStudyTime(80)).toBe('1h 20m');
    expect(spokenStudyTime(1)).toBe('1 minute');
    expect(spokenStudyTime(61)).toBe('1 hour 1 minute');
    expect(spokenStudyTime(120)).toBe('2 hours');
  });
});

describe('what the phone keeps', () => {
  it('reads back a stored state and drops what does not read', () => {
    const state = parseStudyState({
      timer: { id: ID.toUpperCase(), subject: 'Physics', startedAt: T0, pausedAt: null, pausedMs: 0 },
      subject: 'Physics',
      queue: [queued(1, '2026-12-05'), { id: 'nope', startedAt: 'x', minutes: 5 }, { ...queued(2, '2026-12-05'), minutes: 301 }],
      stats: null,
    });
    expect(state.timer?.id).toBe(ID);
    expect(state.queue.map((item) => item.id)).toEqual([queued(1, '2026-12-05').id]);
    expect(parseStudyState('garbage')).toEqual({ timer: null, subject: '', queue: [], stats: null });
    expect(parseStudyState({ timer: { id: ID, startedAt: T0, pausedAt: T0 - 1, pausedMs: 0 } }).timer).toBeNull();
  });
});

describe('the upload queue', () => {
  it('holds each session once, oldest dropped past the cap', () => {
    let queue: QueuedSession[] = [];
    queue = enqueue(queue, queued(1, '2026-12-05'));
    queue = enqueue(queue, queued(1, '2026-12-05'));
    expect(queue).toHaveLength(1);
    for (let n = 2; n <= MAX_QUEUE + 5; n += 1) queue = enqueue(queue, queued(n, '2026-12-05'));
    expect(queue).toHaveLength(MAX_QUEUE);
    expect(queue[0].id).toBe(queued(6, '2026-12-05').id);
    expect(dequeue(queue, [queue[0].id])).toHaveLength(MAX_QUEUE - 1);
  });

  it('drops a session the site refuses and keeps one to retry', () => {
    expect(uploadVerdict(200)).toBe('sent');
    expect(uploadVerdict(400, 'A study session is between 1 and 300 minutes.')).toBe('refused');
    expect(uploadVerdict(400, 'You are going too fast. Wait a minute and try again.')).toBe('retry');
    expect(uploadVerdict(401)).toBe('retry');
    expect(uploadVerdict(500)).toBe('retry');
    expect(uploadVerdict(null)).toBe('retry');
  });

  it('sends the phone id, and the subject and zone only when there are some', () => {
    expect(uploadBody(queued(1, '2026-12-05'))).toEqual({
      id: queued(1, '2026-12-05').id,
      startedAt: '2026-12-05T12:00:00.000Z',
      minutes: 30,
    });
    expect(uploadBody({ ...queued(1, '2026-12-05'), subject: 'Maths' }, 'Europe/London')).toMatchObject({
      subject: 'Maths',
      tz: 'Europe/London',
    });
  });
});

describe('the stats card', () => {
  const site: StudyStats = {
    ...emptyStats('2026-12-06'),
    todayMinutes: 0,
    weekMinutes: 100,
    totalMinutes: 1000,
    streak: 3,
    days: emptyStats('2026-12-06').days.map((row) => (row.day === '2026-12-05' ? { ...row, minutes: 40 } : row)),
  };

  it('reads the site answer', () => {
    expect(parseStudyStats({ ...site, sharing: true })?.sharing).toBe(true);
    expect(parseStudyStats({ days: 'x' })).toBeNull();
  });

  it('adds sessions still waiting to upload', () => {
    // 2026-12-06 is a Sunday; the week began on Monday 30 November.
    const shown = withPending(site, [queued(1, '2026-12-06', 25), queued(2, '2026-11-28', 10)], '2026-12-06');
    expect(shown.todayMinutes).toBe(25);
    expect(shown.weekMinutes).toBe(125);
    expect(shown.totalMinutes).toBe(1035);
    expect(shown.streak).toBe(4);
    expect(shown.days).toHaveLength(14);
    expect(shown.days[13]).toEqual({ day: '2026-12-06', minutes: 25 });
  });

  it('moves a copy from yesterday on to today', () => {
    const yesterday: StudyStats = { ...site, today: '2026-12-05', todayMinutes: 40, streak: 4, weekMinutes: 100 };
    const shown = withPending(yesterday, [], '2026-12-06');
    expect(shown.todayMinutes).toBe(0);
    expect(shown.streak).toBe(4);
    expect(shown.weekMinutes).toBe(100);
    // A Monday starts a new week.
    expect(withPending({ ...yesterday, today: '2026-12-06' }, [], '2026-12-07').weekMinutes).toBe(0);
    // A copy from long ago keeps no streak.
    expect(withPending({ ...yesterday, today: '2026-11-01', days: emptyStats('2026-11-01').days }, [], '2026-12-06').streak).toBe(0);
    // Unless the bars show yesterday had study: that day at least.
    expect(withPending({ ...yesterday, today: '2026-11-01' }, [], '2026-12-06').streak).toBe(1);
  });

  it('starts from nothing offline', () => {
    const shown = withPending(null, [queued(1, '2026-12-06', 15)], '2026-12-06');
    expect(shown.streak).toBe(1);
    expect(shown.totalMinutes).toBe(15);
  });

  it('draws the bars and their words', () => {
    expect(
      barHeights([
        { day: 'a', minutes: 0 },
        { day: 'b', minutes: 100 },
        { day: 'c', minutes: 1 },
      ]),
    ).toEqual([0, 1, 0.06]);
    expect(barHeights([{ day: 'a', minutes: 0 }])).toEqual([0]);
    expect(dayInitial('2026-12-07')).toBe('M');
    expect(barLabel({ day: '2026-11-30', minutes: 45 }, '2026-12-06')).toBe('Monday 30 November, 45 minutes');
    expect(barLabel({ day: '2026-12-06', minutes: 0 }, '2026-12-06')).toBe('Today, nothing logged');
    expect(streakLine({ ...site, streak: 0 })).toBe('Study today to start a streak');
    expect(streakLine({ ...site, streak: 3, todayMinutes: 0 })).toBe('Study today to keep it');
    expect(streakLine({ ...site, streak: 3, todayMinutes: 5 })).toBe('Safe for today');
  });
});

describe('the friends board', () => {
  const entry = (userId: string, minutes: number, isMe = false, username: string | null = userId): StudyBoardEntry => ({
    userId,
    username,
    minutes,
    rank: 0,
    isMe,
  });

  it('reads the site answer', () => {
    const board = parseStudyBoard({ period: 'all', sharing: true, entries: [entry('a', 5), { nope: 1 }] });
    expect(board.period).toBe('all');
    expect(board.entries).toHaveLength(1);
    expect(parseStudyBoard(null)).toEqual({ period: 'week', since: null, sharing: false, entries: [] });
  });

  it('names the rows', () => {
    expect(boardName(entry('me', 0, true, null))).toBe('You');
    expect(boardName(entry('x', 0, false, null))).toBe('A friend');
    expect(boardName(entry('ann', 0))).toBe('ann');
  });

  it('says who to catch, or that you lead', () => {
    expect(chaseLine([entry('me', 10, true)], 'week')).toBeNull();
    expect(chaseLine([entry('ann', 200), entry('bob', 40), entry('me', 10, true)], 'week')).toBe('31m more to pass bob');
    expect(chaseLine([entry('me', 50, true), entry('bob', 40)], 'all')).toBe('You lead your friends of all time');
    expect(chaseLine([entry('me', 50, true), entry('bob', 50)], 'week')).toBe('Level at the top this week');
  });
});
