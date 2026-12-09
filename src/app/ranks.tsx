import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { SettleIn } from '@/components/motion';
import { TierCrest, TierLadder } from '@/components/tier-crest';
import { UniBadge } from '@/components/uni-badge';
import { Button, Card, Empty, Loading, Screen, Segmented, Title } from '@/components/ui';
import { Medals, Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { formatDuration } from '@/lib/daily/answers';
import { ordinal, pinnedRow, playerBoard, TIER_LABELS, timeLeft, universityBoard, zoneLabel } from '@/lib/leaderboard';
import {
  getLeaderboards,
  getLeague,
  SiteApiMissing,
  type Board,
  type BoardEntry,
  type DailyPeriod,
  type League,
  type LeagueZone,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

type Which = 'daily' | 'universities' | 'league';

function boardParam(value: string | undefined): Which | null {
  return value === 'daily' || value === 'universities' || value === 'league' ? value : null;
}

type Loaded =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'board'; board: Board }
  | { kind: 'league'; league: League };

// Fetching lives outside the screen: the React Compiler skips a component whose try block
// holds a conditional expression.
async function fetchBoard(which: Which, period: DailyPeriod): Promise<Loaded> {
  if (which === 'league') return { kind: 'league', league: await getLeague() };
  const boards = await getLeaderboards(period);
  const board = which === 'daily' ? playerBoard(boards.board) : universityBoard(boards.universities);
  return { kind: 'board', board };
}

function failedBoard(error: unknown): Loaded {
  return error instanceof SiteApiMissing
    ? { kind: 'missing' }
    : { kind: 'error', message: error instanceof Error ? error.message : String(error) };
}

const BOARDS: [Which, string][] = [
  ['daily', 'Daily'],
  ['universities', 'Universities'],
  ['league', 'League'],
];

const DAILY_PERIODS: [DailyPeriod, string][] = [
  ['today', 'Today'],
  ['month', 'This month'],
  ['all', 'All time'],
];

/**
 * The daily challenge's player and university boards, and the weekly league.
 * Your own row is pinned to the bottom so you never scroll to find yourself.
 */
export default function RanksScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ board?: string }>();
  const [which, setWhichState] = useState<Which>(() => boardParam(params.board) ?? 'daily');
  const [period, setPeriodState] = useState<DailyPeriod>('today');
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' });
  const [refreshing, setRefreshing] = useState(false);

  // A link to /ranks?board=league switches boards even when the tab is already open.
  const [seenParam, setSeenParam] = useState(params.board);
  if (params.board !== seenParam) {
    setSeenParam(params.board);
    const board = boardParam(params.board);
    if (board && board !== which) {
      setWhichState(board);
      setLoaded({ kind: 'loading' });
    }
  }

  function setWhich(next: Which) {
    if (next === which) return;
    setWhichState(next);
    setLoaded({ kind: 'loading' });
  }
  function setPeriod(next: DailyPeriod) {
    if (next === period) return;
    setPeriodState(next);
    setLoaded({ kind: 'loading' });
  }

  // Only the newest request may write, so a slow League answer can't replace the Daily board.
  const request = useRef(0);
  const load = useCallback(async () => {
    const id = ++request.current;
    const next = await fetchBoard(which, period).catch(failedBoard);
    if (id === request.current) setLoaded(next);
  }, [which, period]);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const pinned =
    loaded.kind === 'board' ? pinnedRow(loaded.board) : null;
  const leagueYou = loaded.kind === 'league' ? loaded.league.members.find((m) => m.isYou) : null;

  const footer =
    pinned || leagueYou ? (
      <View style={[styles.pinned, { backgroundColor: palette.surface, borderTopColor: palette.hair }]}>
        {pinned ? (
          <Row entry={pinned} which={which} showTime={period === 'today'} pinned />
        ) : leagueYou && loaded.kind === 'league' ? (
          <Row
            entry={{ rank: leagueYou.rank, username: leagueYou.username, isYou: true, university: null, score: leagueYou.points }}
            which="league"
            zone={leagueYou.zone}
            pinned
          />
        ) : null}
      </View>
    ) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} footer={footer}>
      <Title eyebrow="Leaderboards" title="Ranks" />

      <Segmented options={BOARDS} value={which} onChange={setWhich} />

      {which !== 'league' ? <Segmented options={DAILY_PERIODS} value={period} onChange={setPeriod} /> : null}

      {loaded.kind === 'loading' ? <Loading /> : null}
      {loaded.kind === 'error' ? <Text style={{ color: palette.danger }}>{loaded.message}</Text> : null}
      {loaded.kind === 'missing' ? (
        <Empty
          title="The boards aren’t here yet"
          body="The app can’t load them right now. Try again in a moment."
          action={<Button label="Try again" onPress={() => void refresh()} />}
        />
      ) : null}

      {loaded.kind === 'board' ? (
        loaded.board.entries.length === 0 ? (
          <Empty title="No scores yet" body="Be the first on the board." />
        ) : (
          <View style={[styles.table, { backgroundColor: palette.surface }]}>
            {loaded.board.entries.map((entry, index) => (
              <View key={`${entry.rank}-${index}`} style={index > 0 && [styles.rule, { borderTopColor: palette.border }]}>
                <Row entry={entry} which={which} showTime={period === 'today'} />
              </View>
            ))}
            <Text style={[styles.players, Tabular, { color: palette.faint }]}>
              {loaded.board.players}{' '}
              {which === 'universities'
                ? loaded.board.players === 1
                  ? 'university'
                  : 'universities'
                : loaded.board.players === 1
                  ? 'player'
                  : 'players'}
            </Text>
          </View>
        )
      ) : null}

      {loaded.kind === 'league' ? <LeagueTable league={loaded.league} /> : null}

      <Button variant="secondary" label="Challenge a friend 1v1" onPress={() => router.push('/duels')} />
    </Screen>
  );
}

function LeagueTable({ league }: { league: League }) {
  const palette = usePalette();
  return (
    <View style={{ gap: Spacing.three }}>
      <Card style={styles.leagueCard}>
        <View style={styles.leagueTop}>
          <SettleIn delay={0}>
            <TierCrest tier={league.tier} size={52} />
          </SettleIn>
          <View style={styles.name}>
            <Text style={[styles.leagueTitle, { color: palette.text }]}>{TIER_LABELS[league.tier]} league</Text>
            <Text style={[styles.leagueHead, Tabular, { color: palette.textSecondary }]}>
              {ordinal(league.you.rank)} of {league.members.length} · {timeLeft(league.endsAt, new Date())}
            </Text>
          </View>
        </View>
        <TierLadder tier={league.tier} track={palette.raised} />
        <Text style={[styles.leagueNote, { color: palette.faint }]}>Top places promote, bottom places drop.</Text>
      </Card>
      <View style={[styles.table, { backgroundColor: palette.surface }]}>
        {league.members.map((member, index) => (
          <View key={`${member.rank}-${index}`} style={index > 0 && [styles.rule, { borderTopColor: palette.border }]}>
            <Row
              entry={{ rank: member.rank, username: member.username, isYou: member.isYou, university: member.university, score: member.points }}
              which="league"
              zone={member.zone}
              tier={league.tier}
            />
          </View>
        ))}
      </View>
      <Text style={[styles.players, { color: palette.faint }]}>
        Points for ranked drill runs, the daily challenge and 1v1s. Resets Monday at midnight, London time.
      </Text>
    </View>
  );
}

function Row({
  entry,
  which,
  zone,
  tier,
  showTime,
  pinned,
}: {
  entry: BoardEntry;
  which: Which;
  zone?: LeagueZone;
  tier?: League['tier'];
  /** Show each run's time: the today board, where the score is one run's. */
  showTime?: boolean;
  pinned?: boolean;
}) {
  const palette = usePalette();
  const zoneColor = zone === 'promote' ? palette.success : zone === 'demote' ? palette.danger : palette.textSecondary;
  const score =
    entry.score == null
      ? '–'
      : which === 'daily'
        ? `${entry.score}${showTime && entry.durationMs != null ? ` · ${formatDuration(entry.durationMs)}` : ''}`
        : `${entry.score} pts`;
  const name = pinned && which !== 'universities' ? 'You' : (entry.username ?? 'Anonymous');
  const sub = entry.detail ?? entry.university;
  return (
    <View
      accessibilityLabel={`${pinned ? 'You: ' : ''}rank ${entry.rank}, ${entry.username ?? 'Anonymous'}, ${score}`}
      style={[styles.row, entry.isYou && !pinned && { backgroundColor: palette.tintSoft }]}>
      <View style={styles.rankCell}>
        {entry.rank <= 3 && !pinned ? (
          <View style={[styles.medal, { backgroundColor: Medals.fills[entry.rank - 1] }]}>
            <Text style={[styles.medalText, Tabular, { color: Medals.ink }]}>{entry.rank}</Text>
          </View>
        ) : (
          <Text style={[styles.rank, Tabular, { color: entry.isYou ? palette.tint : palette.textSecondary }]}>
            {entry.rank}
          </Text>
        )}
      </View>
      {which === 'universities' && entry.username ? <UniBadge university={entry.username} size={28} /> : null}
      <View style={styles.name}>
        <Text style={[styles.username, { color: palette.text }]} numberOfLines={1}>
          {name}
          {entry.isYou && !pinned ? (which === 'universities' ? ' (yours)' : ' (you)') : ''}
        </Text>
        {zone && (pinned || zone !== 'stay') ? (
          <Text style={[styles.sub, { color: zoneColor }]}>{zoneLabel(zone, tier ?? 'bronze')}</Text>
        ) : !entry.detail && entry.university ? (
          <View style={styles.uniLine}>
            <UniBadge university={entry.university} size={16} />
            <Text style={[styles.sub, styles.uniName, { color: palette.faint }]} numberOfLines={1}>
              {entry.university}
            </Text>
          </View>
        ) : sub ? (
          <Text style={[styles.sub, { color: palette.faint }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.score, Tabular, { color: entry.score == null ? palette.faint : palette.tint }]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // The site's flat card: no outline, no shadow, hairlines between rows.
  table: {
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
  },
  rankCell: {
    width: 30,
    alignItems: 'center',
  },
  rank: {
    ...Type.subhead,
    fontWeight: '600',
  },
  medal: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalText: {
    ...Type.footnote,
    fontWeight: '600',
  },
  name: {
    flex: 1,
    paddingVertical: Spacing.two,
  },
  username: {
    ...Type.subhead,
    fontWeight: '500',
  },
  sub: {
    ...Type.caption,
    marginTop: 1,
  },
  uniLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    marginTop: 2,
  },
  uniName: {
    flexShrink: 1,
    marginTop: 0,
  },
  score: {
    ...Type.subhead,
    fontWeight: '600',
  },
  players: {
    ...Type.caption,
    padding: Spacing.three,
    textAlign: 'center',
  },
  leagueCard: {
    gap: Spacing.three,
  },
  leagueTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  leagueTitle: {
    ...Type.title3,
  },
  leagueHead: {
    ...Type.footnote,
    marginTop: 2,
  },
  leagueNote: {
    ...Type.caption,
  },
  rule: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pinned: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
