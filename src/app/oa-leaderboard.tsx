import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LoadState, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { StatTiles } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { UniBadge } from '@/components/uni-badge';
import { Button, Card, Empty, Group, Kicker, Row, Screen, Segmented, Title } from '@/components/ui';
import { Medals, Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import {
  breakdownRows,
  CLAN_PERIODS,
  clanRows,
  gamesLine,
  isOaView,
  maxTotal,
  OA_PERIODS,
  OA_VIEWS,
  playerRows,
  pointsLabel,
  type ClanPeriod,
} from '@/lib/oa-leaderboard';
import { getOaLeaderboard, type BoardPeriod, type OaBoardView, type OaPlayersBoard } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/**
 * simplytk.com/oa-leaderboard: every ranked OA game's best score as up to 1,000 points against
 * the field, summed. Players, universities and clans, with your own row pinned and your points
 * game by game.
 */
export default function OaLeaderboardScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<OaBoardView>(() => (isOaView(params.view) ? params.view : 'players'));
  const [period, setPeriod] = useState<BoardPeriod>('month');
  const [clanPeriod, setClanPeriod] = useState<ClanPeriod>('week');
  const board = useLoad(() => getOaLeaderboard(view, period), view === 'clans' ? view : `${view}:${period}`);
  useFocusEffect(hideSplash);

  // A switch keeps the last answer until the new one comes, so only an answer for the view
  // and period on screen is drawn.
  const data = board.data && board.data.view === view && (view === 'clans' || ('period' in board.data && board.data.period === period))
    ? board.data
    : undefined;
  const players = data?.view === 'players' ? data : null;
  const you = players?.you ?? null;

  const footer = you ? (
    <View style={[styles.pinned, { backgroundColor: palette.surface, borderTopColor: palette.hair }]}>
      <BoardRow rank={you.rank} name="You" sub={gamesLine(you.gamesPlayed, players?.games.length ?? 0)} score={pointsLabel(you.total)} isYou pinned />
    </View>
  ) : null;

  return (
    <Screen refreshing={board.refreshing} onRefresh={board.refresh} footer={footer}>
      <Title eyebrow="OA prep" title="Overall leaderboard" subtitle="Every ranked game, up to 1,000 points each, added up." />

      <Segmented options={OA_VIEWS} value={view} onChange={setView} />
      {view === 'clans' ? (
        <Segmented options={CLAN_PERIODS} value={clanPeriod} onChange={setClanPeriod} />
      ) : (
        <Segmented options={OA_PERIODS} value={period} onChange={setPeriod} />
      )}

      {data ? null : (
        <LoadState
          loaded={false}
          error={board.error}
          missing={board.missing}
          retry={() => void board.reload()}
          web={{ path: '/oa-leaderboard', title: 'Overall leaderboard' }}
        />
      )}
      {data && board.error ? <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text> : null}

      {players ? <PlayersView board={players} /> : null}

      {data?.view === 'unis' ? (
        data.unis.length === 0 ? (
          <Empty title="No universities yet" body="Play a ranked game and your university joins the table." />
        ) : (
          <>
            <Table>
              {data.unis.map((uni) => (
                <BoardRow
                  key={`${uni.rank}-${uni.university}`}
                  rank={uni.rank}
                  name={uni.university}
                  badge={uni.university}
                  sub={uni.members === 1 ? '1 player' : `${uni.members} players`}
                  score={pointsLabel(uni.points)}
                  isYou={uni.isYours}
                  yours
                />
              ))}
            </Table>
            <Text style={[styles.note, { color: palette.faint }]}>
              {data.yourUniversity ? `Yours: ${data.yourUniversity}.` : 'Add your university in Account settings to count for it.'}
            </Text>
          </>
        )
      ) : null}

      {data?.view === 'clans' ? (
        <>
          {clanRows(data, clanPeriod).length === 0 ? (
            <Empty title="No clans on the table yet" body="Clans score from their members’ ranked games." />
          ) : (
            <Table>
              {clanRows(data, clanPeriod).map((clan) => (
                <BoardRow
                  key={`${clan.rank}-${clan.name}`}
                  rank={clan.rank}
                  name={clan.name}
                  sub={clan.contributors === 1 ? '1 player scored' : `${clan.contributors} players scored`}
                  score={pointsLabel(clan.points)}
                  isYou={clan.isYours}
                  yours
                />
              ))}
            </Table>
          )}
          <Button variant="secondary" label={data.clan ? `Your clan: ${data.clan.name}` : 'Start or join a clan'} onPress={() => router.push('/clans')} />
        </>
      ) : null}
    </Screen>
  );
}

function PlayersView({ board }: { board: OaPlayersBoard }) {
  const palette = usePalette();
  const { top, near } = playerRows(board);
  const breakdown = breakdownRows(board.you);
  return (
    <>
      <StatTiles
        columns={3}
        items={[
          { label: 'Games', value: String(board.games.length) },
          { label: 'Points each', value: board.maxPointsPerGame.toLocaleString('en-GB') },
          { label: 'Max total', value: maxTotal(board.games, board.maxPointsPerGame).toLocaleString('en-GB') },
        ]}
      />

      {board.you ? (
        <Card style={styles.card}>
          <Kicker color={palette.tint}>Your points</Kicker>
          <View style={styles.youLine}>
            <Text style={[styles.big, Tabular, { color: palette.text }]}>{Math.round(board.you.total).toLocaleString('en-GB')}</Text>
            <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
              #{board.you.rank} of {board.totalPlayers.toLocaleString('en-GB')} · {gamesLine(board.you.gamesPlayed, board.games.length)}
            </Text>
          </View>
        </Card>
      ) : null}
      {breakdown.length ? (
        <Group inset={Spacing.four}>
          {breakdown.map((row) => (
            <Row
              key={row.key}
              title={row.label}
              subtitle={row.detail}
              pill={{ label: row.played ? pointsLabel(row.points) : 'Play' }}
              chevron
              onPress={() => openSitePath(row.path, row.label)}
            />
          ))}
        </Group>
      ) : null}

      {top.length === 0 ? (
        <Empty title="No scores yet" body="Play a ranked game to be first on the board." />
      ) : (
        <Table>
          {top.map((entry, index) => (
            <BoardRow
              key={`${entry.rank}-${index}`}
              rank={entry.rank}
              name={entry.username ?? 'Anonymous'}
              sub={entry.university ?? gamesLine(entry.gamesPlayed, board.games.length)}
              subUniversity={entry.university}
              score={pointsLabel(entry.total)}
              isYou={entry.isYou}
            />
          ))}
        </Table>
      )}
      {/* Below the top 100: the stretch around the student, as on the site. */}
      {near.length ? (
        <Table>
          {near.map((entry, index) => (
            <BoardRow
              key={`${entry.rank}-${index}`}
              rank={entry.rank}
              name={entry.username ?? 'Anonymous'}
              sub={entry.university ?? gamesLine(entry.gamesPlayed, board.games.length)}
              subUniversity={entry.university}
              score={pointsLabel(entry.total)}
              isYou={entry.isYou}
            />
          ))}
        </Table>
      ) : null}
      <Text style={[styles.note, Tabular, { color: palette.faint }]}>
        {board.totalPlayers.toLocaleString('en-GB')} {board.totalPlayers === 1 ? 'player' : 'players'}. Your best in the period
        counts; an unplayed game counts zero; ties share points.
      </Text>
    </>
  );
}

/** The site's flat card with hairlines between its rows. */
function Table({ children }: { children: React.ReactNode[] }) {
  const palette = usePalette();
  return (
    <View style={[styles.table, { backgroundColor: palette.surface }]}>
      {children.map((child, index) => (
        <View key={index} style={index > 0 && [styles.rule, { borderTopColor: palette.border }]}>
          {child}
        </View>
      ))}
    </View>
  );
}

function BoardRow({
  rank,
  name,
  sub,
  score,
  isYou,
  pinned,
  yours,
  badge,
  subUniversity,
}: {
  rank: number;
  name: string;
  sub?: string | null;
  /** A university row: its logo before the name. */
  badge?: string;
  /** A player's university, written as `sub`: its logo before that line. */
  subUniversity?: string | null;
  score: string;
  isYou: boolean;
  pinned?: boolean;
  /** A university or clan row, which is "yours" rather than "you". */
  yours?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`${pinned ? 'You: ' : ''}rank ${rank}, ${name}, ${score}`}
      style={[styles.row, isYou && !pinned && { backgroundColor: palette.tintSoft }]}>
      <View style={styles.rankCell}>
        {rank <= 3 && !pinned ? (
          <View style={[styles.medal, { backgroundColor: Medals.fills[rank - 1] }]}>
            <Text style={[styles.medalText, Tabular, { color: Medals.ink }]}>{rank}</Text>
          </View>
        ) : (
          <Text style={[styles.rank, Tabular, { color: isYou ? palette.tint : palette.textSecondary }]}>{rank}</Text>
        )}
      </View>
      {badge ? <UniBadge university={badge} size={28} /> : null}
      <View style={styles.name}>
        <Text style={[styles.username, { color: palette.text }]} numberOfLines={1}>
          {name}
          {isYou && !pinned ? (yours ? ' (yours)' : ' (you)') : ''}
        </Text>
        {sub && subUniversity ? (
          <View style={styles.uniLine}>
            <UniBadge university={subUniversity} size={16} />
            <Text style={[styles.sub, styles.uniName, { color: palette.faint }]} numberOfLines={1}>
              {sub}
            </Text>
          </View>
        ) : sub ? (
          <Text style={[styles.sub, { color: palette.faint }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.score, Tabular, { color: palette.tint }]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  youLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three, flexWrap: 'wrap' },
  big: { ...Type.title1 },
  note: { ...Type.footnote },
  table: { borderRadius: Radius.card, overflow: 'hidden' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four, minHeight: 52 },
  rankCell: { width: 30, alignItems: 'center' },
  rank: { ...Type.subhead, fontWeight: '600' },
  medal: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  medalText: { ...Type.footnote, fontWeight: '600' },
  name: { flex: 1, paddingVertical: Spacing.two },
  username: { ...Type.subhead, fontWeight: '500' },
  sub: { ...Type.caption, marginTop: 1 },
  uniLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2, marginTop: 2 },
  uniName: { flexShrink: 1, marginTop: 0 },
  score: { ...Type.subhead, fontWeight: '600' },
  pinned: { borderTopWidth: StyleSheet.hairlineWidth },
});
