import { isStale, loadShared, readCached, resetWidgetCache, subscribeCached } from '../home-widgets/cache';
import {
  academicsSummary,
  alertsSummary,
  applicationsSummary,
  bestSummary,
  countSummary,
  courseSummary,
  cvRaterSummary,
  deadlinesSummary,
  drillsSummary,
  dueIn,
  duelsSummary,
  gameLabel,
  habitsSummary,
  leagueSummary,
  learnSummary,
  liftSummary,
  oaSummary,
  outreachQueueSummary,
  practiceSummary,
  psBuilderSummary,
  questSummary,
  rewardsSummary,
  starredDeadlineSummary,
  statsSummary,
  studyCoachSummary,
  whenLine,
  writtenAnswersSummary,
} from '../home-widgets/summaries';

const NOW = new Date(2026, 11, 6, 15, 0, 0);
const daysAgo = (n: number) => new Date(2026, 11, 6 - n, 10, 0, 0).toISOString();

describe('whenLine', () => {
  it('says how long ago in words, then a date', () => {
    expect(whenLine(daysAgo(0), NOW)).toBe('today');
    expect(whenLine(daysAgo(1), NOW)).toBe('yesterday');
    expect(whenLine(daysAgo(4), NOW)).toBe('4 days ago');
    expect(whenLine(daysAgo(7), NOW)).toBe('1 week ago');
    expect(whenLine(daysAgo(20), NOW)).toBe('2 weeks ago');
    expect(whenLine(new Date(2026, 8, 3).toISOString(), NOW)).toBe('3 Sept');
    expect(whenLine(new Date(2025, 8, 3).toISOString(), NOW)).toBe('3 Sept 2025');
    expect(whenLine(null, NOW)).toBeNull();
    expect(whenLine('not a date', NOW)).toBeNull();
  });
});

describe('CV Rater', () => {
  it('shows the last score, when, the change and the best', () => {
    const summary = cvRaterSummary(
      [
        { score: 70, created_at: daysAgo(30), target_role: null },
        { score: 64, created_at: daysAgo(9), target_role: null },
        { score: 72, created_at: daysAgo(2), target_role: 'IB analyst' },
      ],
      NOW,
    );
    expect(summary.figure).toBe('72');
    expect(summary.unit).toBe(' / 100');
    expect(summary.note).toBe('Rated 2 days ago · +8');
    expect(summary.more).toEqual(['For IB analyst', 'Best 72 across 3 ratings']);
    expect(summary.label).toBe('last score 72 out of 100, Rated 2 days ago · +8');
  });

  it('says so before the first rating', () => {
    const summary = cvRaterSummary([], NOW);
    expect(summary.figure).toBeNull();
    expect(summary.headline).toBe('Not rated yet');
  });

  it('greens a score of 80 or more', () => {
    expect(cvRaterSummary([{ score: 83, created_at: daysAgo(0), target_role: null }], NOW).tone).toBe('good');
  });
});

describe('drills', () => {
  it('names the last drill, when, its best and this week’s runs', () => {
    const summary = drillsSummary(
      { sessions: 14, latestAt: daysAgo(1), latestGame: 'mental_maths' },
      3,
      [{ game: 'mental_maths', label: 'Mental Maths', best: 41, points: 80 }],
      NOW,
    );
    expect(summary.headline).toBe('Mental Maths');
    expect(summary.note).toBe('Yesterday · 3 runs this week');
    expect(summary.more).toEqual(['Your best: 41', '14 runs in all']);
  });

  it('works out a name without the board, and says when nothing was played', () => {
    expect(gameLabel('fast_fractions')).toBe('Fast Fractions');
    expect(gameLabel('mystery_game')).toBe('Mystery game');
    expect(drillsSummary({ sessions: 0, latestAt: null, latestGame: null }, 0, null, NOW).headline).toBe('No drills yet');
    expect(drillsSummary({ sessions: 2, latestAt: daysAgo(10), latestGame: 'arrows' }, 0, null, NOW).note).toBe('1 week ago · None this week');
  });

  it('ranks the OA board’s best games by points', () => {
    const summary = oaSummary({
      rank: 12,
      total: 1450,
      gamesPlayed: 4,
      breakdown: [
        { game: 'arrows', label: 'Arrows', best: 30, points: 40 },
        { game: 'fermi', label: 'Fermi', best: null, points: 0 },
        { game: 'mental_maths', label: 'Mental Maths', best: 41, points: 90 },
        { game: 'chimp_test', label: 'Chimp Test', best: 9, points: 60 },
        { game: 'reaction_time', label: 'Reaction Time', best: 240, points: 20 },
      ],
    });
    expect(summary.figure).toBe('#12');
    expect(summary.note).toBe('1,450 points · 4 games');
    expect(summary.more).toEqual(['Mental Maths: best 41', 'Chimp Test: best 9', 'Arrows: best 30']);
    expect(oaSummary(null).headline).toBe('No ranked runs yet');
  });

  it('shows a drill’s own best, closed-book first', () => {
    expect(bestSummary(null, null).headline).toBe('Not tried yet');
    expect(bestSummary(14, 16)).toMatchObject({ figure: '14', note: 'Closed-book best', more: ['Open-book best 16'] });
    expect(bestSummary(null, 16)).toMatchObject({ figure: '16', note: 'Open-book best', more: [] });
  });

  it('counts 1v1s in play and runs still to play', () => {
    const base = { label: 'Mental Maths', createdAt: daysAgo(1), result: null, yourScore: null } as const;
    const summary = duelsSummary([
      { ...base, status: 'live', yourRole: 'challenger' },
      { ...base, status: 'open', yourRole: 'challenger' },
      { ...base, status: 'settled', yourRole: 'opponent', result: 'opponent', createdAt: daysAgo(3), label: 'Arrows' },
      { ...base, status: 'settled', yourRole: 'opponent', result: 'challenger', createdAt: daysAgo(5) },
      { ...base, status: 'live', yourRole: 'spectator' },
    ]);
    expect(summary.figure).toBe('2');
    expect(summary.note).toBe('1 run to play');
    expect(summary.more).toEqual(['Won 1 of 2', 'Last: won at Arrows']);
    expect(duelsSummary([]).headline).toBe('No 1v1s yet');
  });
});

describe('deadlines and applications', () => {
  const item = (company: string, label: string, days: number, done = false) => ({ company, label, days, done });

  it('lists the next three dates, soonest first', () => {
    const summary = deadlinesSummary(
      [item('Jane Street', 'Interview', 5), item('Goldman Sachs', 'Deadline', 1), item('Old', 'Test', -2), item('BCG', 'Online test', 9), item('Done', 'Test', 0, true)],
      4,
    );
    expect(summary.headline).toBe('Goldman Sachs');
    expect(summary.note).toBe('Deadline · Tomorrow');
    expect(summary.tone).toBe('urgent');
    expect(summary.more).toEqual(['Jane Street: Interview, in 5 days', 'BCG: Online test, in 9 days', '2 dates this week']);
    expect(dueIn(0)).toBe('Today');
  });

  it('tells nothing tracked from nothing due', () => {
    expect(deadlinesSummary([], 0).headline).toBe('Nothing tracked');
    expect(deadlinesSummary([item('A', 'Test', -1)], 2).headline).toBe('Nothing due');
  });

  it('shows the starred opening closing first and the two after it', () => {
    const opening = (id: string, name: string, deadline: string | null) => ({ id, title: 'Spring Week', deadline, companies: { name } });
    const summary = starredDeadlineSummary(
      [
        opening('1', 'Goldman Sachs', new Date(2026, 11, 6, 23).toISOString()),
        opening('2', 'Rolling', null),
        opening('3', 'Jane Street', new Date(2026, 11, 10, 23).toISOString()),
        opening('4', 'BCG', new Date(2027, 0, 20, 23).toISOString()),
        opening('5', 'Bain', new Date(2027, 0, 25, 23).toISOString()),
      ],
      NOW,
    );
    expect(summary).toMatchObject({ headline: 'Goldman Sachs', note: 'Closes today', tone: 'urgent' });
    expect(summary.more).toEqual(['Jane Street: 4 days left', 'BCG: closes 20 Jan']);
    expect(starredDeadlineSummary([], NOW).headline).toBe('No deadlines starred');
  });

  it('counts applications by stage, two stages to a line', () => {
    const summary = applicationsSummary([
      { status: 'not_started' },
      { status: 'applied' },
      { status: 'applied' },
      { status: 'online_test', stage_completed_at: '2026-11-01' },
      { status: 'interview' },
      { status: 'offer' },
      { status: 'rejected' },
      { status: 'applied', kind: 'event' },
    ]);
    expect(summary.figure).toBe('7');
    // An offer has moved past interview, so it is not counted there.
    expect(summary.note).toBe('6 applied · 1 at interview');
    expect(summary.more).toEqual(['1 not started · 2 applied', '1 at online test · 1 at interview', '1 offer · 1 rejected']);
    expect(applicationsSummary([]).headline).toBe('Nothing tracked');
  });
});

describe('writing tools', () => {
  it('counts letters and says when the last was', () => {
    const words = { one: 'letter', done: 'letters written', none: ['No letters yet', 'Draft one'] as [string, string] };
    expect(countSummary(3, daysAgo(2), NOW, { ...words, week: 1 })).toMatchObject({
      figure: '3',
      unit: ' letters',
      note: 'Last 2 days ago',
      more: ['1 this week'],
    });
    expect(countSummary(1, null, NOW, words)).toMatchObject({ unit: ' letter', note: 'Letters written' });
    expect(countSummary(0, null, NOW, words).headline).toBe('No letters yet');
  });

  it('shows the statement draft’s course, edit and length', () => {
    const summary = psBuilderSummary({ course: 'Economics', answers: ['abc', '', 'de'], updatedAt: daysAgo(0) }, 4000, NOW);
    expect(summary).toMatchObject({ headline: 'Economics', note: 'Edited today', more: ['2 of 3 answers started', '5 of 4,000 characters'] });
    expect(psBuilderSummary({ course: 'Law', answers: ['', ' '], updatedAt: daysAgo(0) }, 4000, NOW).headline).toBe('No draft yet');
    expect(psBuilderSummary(null, null, NOW).headline).toBe('No draft yet');
  });

  it('shows the last essay marked and the topic to work on', () => {
    const summary = studyCoachSummary(
      {
        recent: [
          { subject: 'Biology', topic: 'Enzymes', awarded: 9, total: 12, createdAt: daysAgo(4) },
          { subject: 'History', topic: 'Tudors', awarded: 14, total: 20, createdAt: daysAgo(1) },
        ],
        weakTopics: [{ topic: 'Enzymes', subject: 'Biology', averagePercent: 48.6 }],
      },
      NOW,
    );
    expect(summary).toMatchObject({ figure: '14/20', note: 'History · yesterday', more: ['On Tudors', 'Work on Enzymes (49%)'] });
    expect(studyCoachSummary(null, NOW).headline).toBe('No essays marked yet');
  });

  it('shows the last written answer and the best', () => {
    const summary = writtenAnswersSummary(
      [
        { kind: 'score', company: 'Citi', score: 61, createdAt: daysAgo(6) },
        { kind: 'score', company: 'Barclays', score: 74, createdAt: daysAgo(1) },
        { kind: 'draft', company: '', score: null, createdAt: daysAgo(3) },
      ],
      NOW,
    );
    expect(summary).toMatchObject({ figure: '74', note: 'Barclays · yesterday', more: ['Best 74', '3 answers saved'] });
    expect(writtenAnswersSummary([{ kind: 'draft', company: '', score: null, createdAt: daysAgo(0) }], NOW)).toMatchObject({
      headline: 'Draft written',
      note: 'Draft · today',
    });
    expect(writtenAnswersSummary([], NOW).headline).toBe('No answers yet');
  });

  it('counts the outreach queue', () => {
    expect(outreachQueueSummary({ writtenTo: 5, due: 2, replies: 1 })).toMatchObject({
      figure: '2',
      unit: ' follow-ups due',
      note: '5 written to · 1 reply',
      tone: 'soon',
    });
    expect(outreachQueueSummary({ writtenTo: 0, due: 0, replies: 0 }).headline).toBe('Queue empty');
  });
});

describe('learning', () => {
  it('counts lessons and this week', () => {
    const summary = learnSummary({ lessonsDone: 6, xpTotal: 420, xpWeek: 90, sessionsToday: 1, activeDays: ['a', 'b'] }, 80);
    expect(summary).toMatchObject({ figure: '6', unit: ' / 80 lessons', note: 'Done today · 90 XP this week', tone: 'good' });
    expect(summary.more).toEqual(['2 days active this week', '420 XP in all']);
    expect(learnSummary({ lessonsDone: 0, xpTotal: 0, xpWeek: 0, sessionsToday: 0, activeDays: [] }, 80).headline).toBe('Not started');
  });

  it('counts course answers and ready ones', () => {
    expect(courseSummary({ answered: 12, ready: 3, total: 48 })).toMatchObject({
      figure: '12',
      unit: ' / 48 answered',
      note: '3 interview-ready',
      more: ['25% of the course'],
    });
    expect(courseSummary({ answered: 0, ready: 0, total: 48 }).headline).toBe('Not started');
  });

  it('shows the share right and the weakest topic', () => {
    const summary = practiceSummary(
      [
        { topic: 'accounting', attempts: 10, correct: 8 },
        { topic: 'valuation', attempts: 6, correct: 2 },
        { topic: 'markets', attempts: 0, correct: 0 },
      ],
      (topic) => topic.toUpperCase(),
    );
    expect(summary).toMatchObject({ figure: '63%', note: '16 questions answered', more: ['Weakest: VALUATION (33%)'] });
    expect(practiceSummary([], String).headline).toBe('Not tried yet');
  });

  it('counts flashcards due', () => {
    expect(academicsSummary([{ dueCount: 4, cardCount: 20 }, { dueCount: 1, cardCount: 9 }], 3)).toMatchObject({
      figure: '5',
      unit: ' cards due',
      note: '2 decks · 3 lessons done',
    });
    expect(academicsSummary([], 2)).toMatchObject({ headline: 'No decks yet', note: '2 lessons done' });
    expect(academicsSummary([], 0).headline).toBe('Not started');
  });
});

describe('habits and training', () => {
  it('shows today’s habits and the diary', () => {
    const summary = habitsSummary({ total: 4, doneToday: 2, openToday: 1, week: 75 }, false);
    expect(summary).toMatchObject({ figure: '2/4', note: '1 still to do', more: ['Diary not written yet today', '75% of this week kept'] });
    expect(habitsSummary({ total: 2, doneToday: 2, openToday: 0, week: null }, true)).toMatchObject({ note: 'All done today', tone: 'good' });
    expect(habitsSummary(null, true)).toMatchObject({ headline: 'No habits yet', note: 'Diary written today' });
    expect(habitsSummary({ total: 0, doneToday: 0, openToday: 0, week: null }, null).note).toBe('Pick a few to tick off each day');
  });

  it('counts training days in the last 7 days and the last top set', () => {
    const summary = liftSummary(
      [
        { exercise: 'squat', weightKg: 100, reps: 5, performedOn: '2026-11-20' },
        { exercise: 'bench', weightKg: 70, reps: 5, performedOn: '2026-12-02' },
        { exercise: 'deadlift', weightKg: 140, reps: 3, performedOn: '2026-12-05' },
        { exercise: 'squat', weightKg: 110, reps: 5, performedOn: '2026-12-05' },
      ],
      3,
      '2026-12-06',
      (id) => id,
      NOW,
    );
    expect(summary).toMatchObject({ figure: '2/3', unit: ' sessions, last 7 days', note: 'Last yesterday' });
    expect(summary.more).toEqual(['Top set: deadlift 140 kg x 3']);
    expect(summary.label).toBe('2 of 3 sessions in the last 7 days, Last yesterday');
    expect(liftSummary([], 3, '2026-12-06', String, NOW).headline).toBe('No sessions logged');
  });

  it('leaves out sessions dated after today', () => {
    const summary = liftSummary(
      [
        { exercise: 'squat', weightKg: 100, reps: 5, performedOn: '2026-12-05' },
        { exercise: 'bench', weightKg: 200, reps: 1, performedOn: '2026-12-09' },
      ],
      3,
      '2026-12-06',
      (id) => id,
      NOW,
    );
    expect(summary).toMatchObject({ figure: '1/3', note: 'Last yesterday', more: ['Top set: squat 100 kg x 5'] });
    const future = [{ exercise: 'squat', weightKg: 1, reps: 1, performedOn: '2027-01-01' }];
    expect(liftSummary(future, 3, '2026-12-06', String, NOW).headline).toBe('No sessions logged');
  });
});

describe('progress', () => {
  it('names the world on the quest road', () => {
    const summary = questSummary({
      points: 1900,
      kingdom: { name: 'Koxbridge', title: 'Undergrad' },
      next: { kingdom: { name: 'Durhamshire' }, points: 600 },
      progress: 0.4,
    });
    expect(summary).toMatchObject({ headline: 'Koxbridge', note: '40% of the way to Durhamshire' });
    expect(summary.more).toEqual(['1,900 quest points · Undergrad', '600 points to go']);
    expect(questSummary({ points: 99999, kingdom: { name: 'Derbypool', title: 'Chancellor' }, next: null, progress: 1 }).note).toBe(
      'The top of the road',
    );
  });

  it('names the reward stage', () => {
    expect(
      rewardsSummary({
        readiness: { score: 41 },
        stage: { label: 'Mid' },
        nextStage: { stage: { label: 'Cracked' }, points: 9 },
        earned: 3,
        badges: [1, 2, 3, 4, 5],
      }),
    ).toMatchObject({ headline: 'Mid', note: '9 to Cracked', more: ['Readiness 41', '3 of 5 badges'] });
  });

  it('reads alerts and season counts', () => {
    expect(alertsSummary({ alertsOn: true, pushOn: false })).toMatchObject({ headline: 'Email alerts on', note: 'Push alerts off' });
    expect(statsSummary(4, 11, 1)).toMatchObject({ figure: '4', note: '11 tracked · 1 this week' });
    expect(statsSummary(0, 0, 0).headline).toBe('Season not started');
  });

  it('gives the league place with its tier', () => {
    const summary = leagueSummary(
      {
        tier: 'silver',
        members: Array.from({ length: 30 }, () => ({}) as never),
        you: { rank: 4, points: 270, zone: 'promote' },
        endsAt: new Date(NOW.getTime() + 26 * 3_600_000).toISOString(),
      },
      NOW,
    );
    expect(summary).toMatchObject({ figure: '#4', unit: ' of 30', note: 'Silver league · Promotion zone' });
    expect(summary.more).toEqual(['270 points this week', '1d 2h left']);
  });
});

describe('the shared widget cache', () => {
  beforeEach(() => resetWidgetCache());

  it('fetches a source once for every card asking at the same time', async () => {
    const load = jest.fn(() => Promise.resolve(7));
    await Promise.all([loadShared('a', load), loadShared('a', load)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(readCached('a').value).toBe(7);
  });

  it('keeps a fresh answer, fetches a stale one, and always on a pull to refresh', async () => {
    const load = jest.fn(() => Promise.resolve(1));
    await loadShared('b', load);
    const at = readCached('b').at;
    await loadShared('b', load, { now: at + 30_000 });
    expect(load).toHaveBeenCalledTimes(1);
    await loadShared('b', load, { now: at + 61_000 });
    expect(load).toHaveBeenCalledTimes(2);
    await loadShared('b', load, { force: true });
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('keeps the last answer when a fetch fails, tries again next time, and tells its listeners', async () => {
    const listener = jest.fn();
    const stop = subscribeCached('c', listener);
    await loadShared('c', () => Promise.resolve('first'));
    await loadShared('c', () => Promise.reject(new Error('offline')), { force: true });
    expect(readCached('c')).toMatchObject({ value: 'first', error: new Error('offline') });
    expect(isStale(readCached('c'), Date.now(), 60_000)).toBe(false);
    expect(isStale(readCached('c'), Date.now() + 30_000, 60_000)).toBe(true);
    // A load that throws before it returns a promise is caught too.
    await loadShared(
      'c',
      () => {
        throw new Error('boom');
      },
      { now: Date.now() + 31_000 },
    );
    expect(readCached('c').value).toBe('first');
    expect(listener).toHaveBeenCalled();
    stop();
  });

  it('waits 30 seconds before asking a failed source again, unless pulled to refresh', async () => {
    const load = jest.fn(() => Promise.reject(new Error('offline')));
    await loadShared('d', load);
    const failedAt = readCached('d').failedAt!;
    await loadShared('d', load, { now: failedAt + 10_000 });
    expect(load).toHaveBeenCalledTimes(1);
    await loadShared('d', load, { now: failedAt + 30_000 });
    expect(load).toHaveBeenCalledTimes(2);
    await loadShared('d', load, { force: true });
    expect(load).toHaveBeenCalledTimes(3);
    expect(isStale({ at: 0, error: new Error('x'), failedAt: 1_000 }, 20_000, 60_000)).toBe(false);
    expect(isStale({ at: 0, error: new Error('x') }, 20_000, 60_000)).toBe(true);
  });

  it('fetches again after an older fetch when pulled to refresh, once for every card', async () => {
    let finishOld: (value: string) => void = () => {};
    const old = jest.fn(() => new Promise<string>((resolve) => (finishOld = resolve)));
    const fresh = jest.fn(() => Promise.resolve('fresh'));
    const first = loadShared('e', old);
    const pulls = [loadShared('e', fresh, { force: true }), loadShared('e', fresh, { force: true })];
    await Promise.resolve();
    finishOld('old');
    await Promise.all([first, ...pulls]);
    expect(fresh).toHaveBeenCalledTimes(1);
    expect(readCached('e').value).toBe('fresh');
  });

  it('shares one fetch between cards pulled to refresh together', async () => {
    const load = jest.fn(() => Promise.resolve(1));
    await Promise.all([loadShared('f', load, { force: true }), loadShared('f', load, { force: true })]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('drops an answer that arrives after the cache is reset, and tells listeners of the reset', async () => {
    let finish: (value: string) => void = () => {};
    const pending = loadShared('g', () => new Promise<string>((resolve) => (finish = resolve)));
    const listener = jest.fn();
    const stop = subscribeCached('g', listener);
    resetWidgetCache();
    expect(listener).toHaveBeenCalled();
    await Promise.resolve();
    finish('last student');
    await pending;
    expect(readCached('g').value).toBeUndefined();
    stop();
  });
});
