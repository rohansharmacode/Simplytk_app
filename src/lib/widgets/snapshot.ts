import { ordinal, TIER_LABELS, zoneLabel } from '@/lib/leaderboard';
import type { League, Streak } from '@/lib/site-api';
import { daysLeft, formatDate, upcomingStarred } from '@/lib/tracker/openings';

/**
 * What the iPhone home screen widgets show (src/widgets). A widget runs in its own runtime
 * and can't format anything itself, so every line is worked out here and handed over as
 * plain props. Each widget opens its screen through the app's own scheme.
 */

const SCHEME = 'simplytk://';

export type DeadlineWidgetProps = {
  state: 'deadline' | 'empty' | 'signedOut';
  firm: string;
  role: string;
  /** "3 days left", "Closes tomorrow", "Closes today". */
  countdown: string;
  /** "12 Dec". */
  date: string;
  urgent: boolean;
  /** "2 more starred" when other starred openings close later. */
  more: string;
  url: string;
};

export type StreakWidgetProps = {
  state: 'streak' | 'signedOut';
  streak: number;
  /** "1 day" or "12 days". */
  streakLabel: string;
  done: boolean;
  /** "Done today" or "Play today's challenge". */
  status: string;
  best: string;
  url: string;
};

export type LeagueWidgetProps = {
  state: 'league' | 'signedOut';
  /** "Silver league". */
  league: string;
  /** "4th". */
  rank: string;
  /** "of 30". */
  of: string;
  points: string;
  /** "Promotion zone", "Safe", "Relegation zone". */
  zone: string;
  url: string;
};

/** An opening as the deadline widget needs it: the shape `fetchStarred` returns. */
export type StarredOpening = {
  id: string;
  title: string;
  deadline: string | null;
  status: string | null;
  companies: { name: string } | null;
};

export const SIGNED_OUT_DEADLINE: DeadlineWidgetProps = {
  state: 'signedOut',
  firm: '',
  role: '',
  countdown: '',
  date: '',
  urgent: false,
  more: '',
  url: `${SCHEME}tracker`,
};

export const SIGNED_OUT_STREAK: StreakWidgetProps = {
  state: 'signedOut',
  streak: 0,
  streakLabel: '',
  done: false,
  status: '',
  best: '',
  url: `${SCHEME}daily`,
};

export const SIGNED_OUT_LEAGUE: LeagueWidgetProps = {
  state: 'signedOut',
  league: '',
  rank: '',
  of: '',
  points: '',
  zone: '',
  url: `${SCHEME}ranks?board=league`,
};

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function countdownFor(days: number): string {
  if (days <= 0) return 'Closes today';
  if (days === 1) return 'Closes tomorrow';
  return `${days} days left`;
}

/**
 * The soonest deadline among the student's starred openings that are still open. Rolling
 * openings have no date to count down to, so they are left out.
 */
export function deadlineProps(starred: StarredOpening[], now: Date): DeadlineWidgetProps {
  const dated = upcomingStarred(starred, now).filter((o): o is StarredOpening & { deadline: string } => !!o.deadline);
  const next = dated[0];
  if (!next) return { ...SIGNED_OUT_DEADLINE, state: 'empty' };
  const days = daysLeft(next.deadline, now);
  return {
    state: 'deadline',
    firm: next.companies?.name ?? 'Starred opening',
    role: next.title,
    countdown: countdownFor(days),
    date: formatDate(next.deadline),
    urgent: days <= 1,
    more: dated.length > 1 ? `${dated.length - 1} more starred` : '',
    url: `${SCHEME}opening/${next.id.toLowerCase()}`,
  };
}

const HOUR_MS = 60 * 60 * 1000;

function londonDay(date: Date): string {
  return date.toLocaleDateString('en-GB', { timeZone: 'Europe/London' });
}

/**
 * The deadline widget for today and each of the next `days` days, so its countdown moves on
 * at midnight (London time, as `daysLeft` counts) without the app being opened. London's day
 * always turns on a whole UTC hour, so stepping through the hours finds each midnight.
 */
export function deadlineTimeline(
  starred: StarredOpening[],
  now: Date,
  days = 7,
): { date: Date; props: DeadlineWidgetProps }[] {
  const entries = [{ date: now, props: deadlineProps(starred, now) }];
  let day = londonDay(now);
  let t = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS + HOUR_MS;
  while (entries.length <= days) {
    const at = new Date(t);
    const atDay = londonDay(at);
    if (atDay !== day) {
      day = atDay;
      entries.push({ date: at, props: deadlineProps(starred, at) });
    }
    t += HOUR_MS;
  }
  return entries;
}

export function streakProps(streak: Pick<Streak, 'current' | 'best' | 'playedToday'>, playedToday = streak.playedToday): StreakWidgetProps {
  return {
    state: 'streak',
    streak: streak.current,
    streakLabel: streak.current === 1 ? 'day' : 'days',
    done: playedToday,
    status: playedToday ? 'Done today' : "Play today's challenge",
    best: `Best ${plural(streak.best, 'day')}`,
    url: `${SCHEME}daily`,
  };
}

/**
 * The streak widget now and from the phone's next midnight, when today's challenge is new
 * again. A streak that was kept today carries over; one that wasn't is shown as it would
 * end, unless a freeze covers the missed day.
 */
export function streakTimeline(
  streak: Pick<Streak, 'current' | 'best' | 'playedToday' | 'freezesLeft'>,
  now: Date,
): { date: Date; props: StreakWidgetProps }[] {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const kept = streak.playedToday || streak.freezesLeft > 0;
  return [
    { date: now, props: streakProps(streak) },
    { date: midnight, props: streakProps({ ...streak, current: kept ? streak.current : 0 }, false) },
  ];
}

export function leagueProps(league: Pick<League, 'tier' | 'members' | 'you'>): LeagueWidgetProps {
  return {
    state: 'league',
    league: `${TIER_LABELS[league.tier]} league`,
    rank: ordinal(league.you.rank),
    of: `of ${league.members.length}`,
    points: plural(league.you.points, 'pt'),
    zone: zoneLabel(league.you.zone, league.tier),
    url: `${SCHEME}ranks?board=league`,
  };
}
