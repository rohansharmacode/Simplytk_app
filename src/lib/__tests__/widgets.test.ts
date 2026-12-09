import { hrefForIncomingUrl } from '@/lib/routes';
import {
  deadlineProps,
  deadlineTimeline,
  leagueProps,
  SIGNED_OUT_DEADLINE,
  SIGNED_OUT_LEAGUE,
  SIGNED_OUT_STREAK,
  streakProps,
  streakTimeline,
  type StarredOpening,
} from '@/lib/widgets/snapshot';

const ID_A = '11111111-2222-4333-8444-555555555555';
const ID_B = 'AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE';
const ID_C = '99999999-2222-4333-8444-555555555555';

const opening = (patch: Partial<StarredOpening>): StarredOpening => ({
  id: ID_A,
  title: 'Spring Week',
  deadline: null,
  status: 'open',
  companies: { name: 'Goldman Sachs' },
  ...patch,
});

// Noon in London, winter (UTC+0).
const NOW = new Date('2026-12-06T12:00:00Z');

describe('next deadline widget', () => {
  it('shows the soonest dated, still open starred opening', () => {
    const props = deadlineProps(
      [
        opening({ id: ID_A, deadline: '2026-12-20T23:59:00Z' }),
        opening({ id: ID_B, title: 'Summer Analyst', deadline: '2026-12-09T23:59:00Z', companies: { name: 'Jane Street' } }),
        opening({ id: ID_C, deadline: '2026-12-07T23:59:00Z', status: 'closed' }),
        opening({ deadline: null }),
        opening({ deadline: '2026-12-01T23:59:00Z' }),
      ],
      NOW,
    );
    expect(props).toEqual({
      state: 'deadline',
      firm: 'Jane Street',
      role: 'Summer Analyst',
      countdown: '3 days left',
      date: '9 Dec',
      urgent: false,
      more: '1 more starred',
      url: `simplytk://opening/${ID_B.toLowerCase()}`,
    });
  });

  it('says today and tomorrow, and marks them urgent', () => {
    const today = deadlineProps([opening({ deadline: '2026-12-06T23:00:00Z' })], NOW);
    expect(today).toMatchObject({ countdown: 'Closes today', urgent: true, more: '' });
    const tomorrow = deadlineProps([opening({ deadline: '2026-12-07T23:00:00Z' })], NOW);
    expect(tomorrow).toMatchObject({ countdown: 'Closes tomorrow', urgent: true });
  });

  it('is empty with no dated starred openings, and opens the tracker', () => {
    expect(deadlineProps([], NOW)).toMatchObject({ state: 'empty', url: 'simplytk://tracker' });
    expect(deadlineProps([opening({ deadline: null })], NOW).state).toBe('empty');
  });

  it('falls back when the firm is missing', () => {
    expect(deadlineProps([opening({ deadline: '2026-12-20T23:00:00Z', companies: null })], NOW).firm).toBe('Starred opening');
  });

  it('plans one entry now and one at each London midnight', () => {
    const entries = deadlineTimeline([opening({ deadline: '2026-12-09T23:59:00Z' })], NOW, 4);
    expect(entries.map((e) => e.date.toISOString())).toEqual([
      NOW.toISOString(),
      '2026-12-07T00:00:00.000Z',
      '2026-12-08T00:00:00.000Z',
      '2026-12-09T00:00:00.000Z',
      '2026-12-10T00:00:00.000Z',
    ]);
    expect(entries.map((e) => e.props.countdown)).toEqual([
      '3 days left',
      '2 days left',
      'Closes tomorrow',
      'Closes today',
      '',
    ]);
    expect(entries[4].props.state).toBe('empty');
  });

  it('finds London midnight in summer time too', () => {
    const summer = new Date('2026-07-01T12:00:00Z');
    const entries = deadlineTimeline([], summer, 1);
    expect(entries[1].date.toISOString()).toBe('2026-07-01T23:00:00.000Z');
  });
});

describe('streak widget', () => {
  const streak = { current: 12, best: 30, playedToday: true, freezesLeft: 0 };

  it('shows the streak and whether today is done', () => {
    expect(streakProps(streak)).toEqual({
      state: 'streak',
      streak: 12,
      streakLabel: 'days',
      done: true,
      status: 'Done today',
      best: 'Best 30 days',
      url: 'simplytk://daily',
    });
    expect(streakProps({ current: 1, best: 1, playedToday: false })).toMatchObject({
      streakLabel: 'day',
      status: "Play today's challenge",
      best: 'Best 1 day',
    });
  });

  it('turns over at the phone midnight', () => {
    const now = new Date(2026, 11, 6, 15, 30);
    const [first, next] = streakTimeline(streak, now);
    expect(first.date).toBe(now);
    expect(next.date).toEqual(new Date(2026, 11, 7));
    expect(next.props).toMatchObject({ streak: 12, done: false });
  });

  it('shows a missed day as the streak ending unless a freeze covers it', () => {
    const now = new Date(2026, 11, 6, 15, 30);
    expect(streakTimeline({ ...streak, playedToday: false }, now)[1].props.streak).toBe(0);
    expect(streakTimeline({ ...streak, playedToday: false, freezesLeft: 1 }, now)[1].props.streak).toBe(12);
  });
});

describe('league widget', () => {
  it('shows the league, rank, points and zone', () => {
    const members = Array.from({ length: 30 }, () => ({}) as never);
    expect(leagueProps({ tier: 'silver', members, you: { rank: 4, points: 120, zone: 'promote' } })).toEqual({
      state: 'league',
      league: 'Silver league',
      rank: '4th',
      of: 'of 30',
      points: '120 pts',
      zone: 'Promotion zone',
      url: 'simplytk://ranks?board=league',
    });
  });
});

describe('widget links', () => {
  it('open the right screens', () => {
    expect(hrefForIncomingUrl(deadlineProps([opening({ id: ID_B, deadline: '2026-12-20T23:00:00Z' })], NOW).url)).toBe(
      `/opening/${ID_B.toLowerCase()}`,
    );
    expect(hrefForIncomingUrl(SIGNED_OUT_DEADLINE.url)).toBe('/tracker');
    expect(hrefForIncomingUrl(SIGNED_OUT_STREAK.url)).toBe('/daily');
    expect(hrefForIncomingUrl(SIGNED_OUT_LEAGUE.url)).toBe('/ranks?board=league');
  });
});
