import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Button, Card, Chip, Loading, Segmented, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import type { ScoreTone } from '@/lib/ai-tools';
import { gapToBoard, gapToRankAbove } from '@/lib/cv-rater';
import type { BoardPeriod, ScoreBoardEntry, ScoreStanding, UniBoard } from '@/lib/site-api';
import { openWebPage } from '@/lib/web-pages';

/**
 * The CV rater's and the cover letter tool's leaderboards, drawn the same way so a student moving
 * between the two reads their own row the same in both: a players board and a universities board,
 * this month or all-time, the top ten, and your own place under them when you rank below.
 */

export type ScoreBoardData = {
  entries: ScoreBoardEntry[];
  /** The places around yours when you rank below the board (the CV rater only). */
  near: ScoreBoardEntry[];
  you: ScoreStanding | null;
  /** A line under the tabs, e.g. how many letters were reviewed. */
  caption: string | null;
  universities: UniBoard;
};

/** Rows shown before "Show all": enough to see the top without the board taking over. */
const SHOWN = 10;

type BoardView = 'players' | 'unis';

export function ScoreBoards({
  load,
  tone,
  detail,
  uniCaption,
  emptyBody,
  expandable,
  refreshKey = 0,
}: {
  load: (period: BoardPeriod) => Promise<ScoreBoardData>;
  tone: (score: number) => ScoreTone;
  /** A second line for a row, e.g. the letter's sector. The university is shown otherwise. */
  detail?: (entry: ScoreBoardEntry) => string | null;
  uniCaption: string;
  emptyBody: string;
  /** Lets the rest of the board open under the top ten. */
  expandable?: boolean;
  /** Changes when the screen's own data does (a new score, a pull to refresh), to load the board again. */
  refreshKey?: number;
}) {
  const palette = usePalette();
  const [period, setPeriod] = useState<BoardPeriod>('month');
  const [view, setView] = useState<BoardView>('players');
  const [all, setAll] = useState(false);
  const { data, error, missing, reload } = useLoad(() => load(period), `${period}|${refreshKey}`);

  // An older site build has no boards for the app yet: the tool works without them.
  if (missing) return null;

  const loaded = data ? (
    view === 'unis' ? (
      <UniversityRows board={data.universities} caption={uniCaption} />
    ) : data.entries.length === 0 ? (
      <View style={styles.empty}>
        <Text style={[styles.emptyTitle, { color: palette.text }]}>
          {period === 'month' ? 'No scores yet this month' : 'No scores yet'}
        </Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{emptyBody}</Text>
      </View>
    ) : (
      <PlayerRows data={data} tone={tone} detail={detail} shown={all ? data.entries.length : SHOWN} />
    )
  ) : null;

  return (
    <>
      <SectionHeader title="Leaderboard" icon={{ ios: 'trophy.fill', android: 'trophy' }} />
      <Card style={styles.card}>
        <Segmented
          bleed={false}
          options={[
            ['players', 'Players'],
            ['unis', 'Universities'],
          ]}
          value={view}
          onChange={setView}
        />
        <View style={styles.periods}>
          <Chip label="This month" selected={period === 'month'} onPress={() => setPeriod('month')} />
          <Chip label="All-time" selected={period === 'all'} onPress={() => setPeriod('all')} />
        </View>
        {view === 'players' && data?.caption ? <Note text={data.caption} /> : null}
        {loaded ?? (error ? null : <Loading />)}
        {error && !data ? (
          <>
            <Note text={error} tone="error" />
            <Button variant="secondary" label="Try again" onPress={() => void reload()} />
          </>
        ) : null}
        {expandable && view === 'players' && data && data.entries.length > SHOWN ? (
          <Button
            variant="secondary"
            label={all ? 'Show the top ten' : `Show all ${data.entries.length}`}
            onPress={() => setAll((open) => !open)}
          />
        ) : null}
      </Card>
    </>
  );
}

function PlayerRows({
  data,
  tone,
  detail,
  shown,
}: {
  data: ScoreBoardData;
  tone: (score: number) => ScoreTone;
  detail?: (entry: ScoreBoardEntry) => string | null;
  shown: number;
}) {
  const palette = usePalette();
  const rows = data.entries.slice(0, shown);
  const onBoard = rows.some((entry) => entry.isYou);
  const you = data.you;
  // Your own stretch of the board when you rank below it: the gap that matters down there is to
  // the person one place above you, not to a top hundred thirty points away.
  const near = !onBoard && data.near.length && !data.entries.some((entry) => entry.isYou) ? data.near : [];
  return (
    <>
      <View style={[styles.table, { borderColor: palette.hair }]}>
        {rows.map((entry, index) => (
          <ScoreRow
            key={`${entry.rank}-${index}`}
            entry={entry}
            tone={tone}
            gap={entry.isYou ? gapToRankAbove(rows) : null}
            sub={detailFor(entry, detail)}
            first={index === 0}
          />
        ))}
      </View>
      {near.length ? (
        <>
          <Text style={[styles.small, styles.strongSmall, { color: palette.textSecondary }]}>Your place</Text>
          <View style={[styles.table, { borderColor: palette.hair }]}>
            {near.map((entry, index) => (
              <ScoreRow
                key={`near-${entry.rank}-${index}`}
                entry={entry}
                tone={tone}
                gap={entry.isYou ? gapToRankAbove([...data.entries, ...near]) : null}
                sub={detailFor(entry, detail)}
                first={index === 0}
              />
            ))}
          </View>
        </>
      ) : you && !onBoard ? (
        <View style={[styles.table, { borderColor: palette.hair }]}>
          <ScoreRow
            entry={{ rank: you.rank, score: you.score, username: you.username, isYou: true, university: null, sector: '', linkedin: null }}
            tone={tone}
            gap={gapToBoard(rows, you.score)}
            sub={null}
            first
            pinned
          />
        </View>
      ) : null}
    </>
  );
}

function detailFor(entry: ScoreBoardEntry, detail?: (entry: ScoreBoardEntry) => string | null): string | null {
  return detail?.(entry) ?? entry.university;
}

function ScoreRow({
  entry,
  tone,
  gap,
  sub,
  first,
  pinned,
}: {
  entry: ScoreBoardEntry;
  tone: (score: number) => ScoreTone;
  /** Your row only: how far it is from the place above, or from the board. */
  gap: string | null;
  sub: string | null;
  first: boolean;
  pinned?: boolean;
}) {
  const palette = usePalette();
  const name = pinned ? 'You' : (entry.username ?? 'Anonymous');
  const colors = toneColors(palette, tone(entry.score));
  return (
    <View
      accessible
      accessibilityLabel={`Rank ${entry.rank}, ${entry.isYou ? 'you, ' : ''}${entry.username ?? 'Anonymous'}, ${entry.score} out of 100${
        gap ? `, ${gap}` : sub ? `, ${sub}` : ''
      }`}
      style={[
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.hair },
        entry.isYou && !pinned && { backgroundColor: palette.tintSoft },
      ]}>
      <Text style={[styles.rank, Tabular, { color: entry.isYou || entry.rank <= 3 ? palette.tint : palette.textSecondary }]}>
        {entry.rank}
      </Text>
      <View style={styles.name}>
        <Text style={[styles.username, { color: palette.text }]} numberOfLines={1}>
          {name}
          {entry.isYou && !pinned ? ' (you)' : ''}
        </Text>
        {gap || sub ? (
          <Text style={[styles.small, gap ? [styles.strongSmall, { color: palette.tint }] : { color: palette.faint }]} numberOfLines={1}>
            {gap ?? sub}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.score, Tabular, { color: colors.fg }]}>{entry.score}</Text>
    </View>
  );
}

function UniversityRows({ board, caption }: { board: UniBoard; caption: string }) {
  const palette = usePalette();
  return (
    <>
      <Note text={caption} />
      {board.entries.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>No universities yet</Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>Verify your uni email to add yours.</Text>
        </View>
      ) : (
        <View style={[styles.table, { borderColor: palette.hair }]}>
          {board.entries.slice(0, SHOWN).map((entry, index) => (
            <View
              key={`${entry.rank}-${entry.university}`}
              accessible
              accessibilityLabel={`Rank ${entry.rank}, ${entry.university}${entry.isYours ? ', yours' : ''}, ${entry.points} points`}
              style={[
                styles.row,
                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.hair },
                entry.isYours && { backgroundColor: palette.tintSoft },
              ]}>
              <Text style={[styles.rank, Tabular, { color: entry.isYours || entry.rank <= 3 ? palette.tint : palette.textSecondary }]}>
                {entry.rank}
              </Text>
              <View style={styles.name}>
                <Text style={[styles.username, { color: palette.text }]} numberOfLines={1}>
                  {entry.university}
                  {entry.isYours ? ' (yours)' : ''}
                </Text>
                <Text style={[styles.small, { color: palette.faint }]}>
                  {entry.members} {entry.members === 1 ? 'student' : 'students'}
                </Text>
              </View>
              <Text style={[styles.score, Tabular, { color: palette.tint }]}>{entry.points}</Text>
            </View>
          ))}
        </View>
      )}
      {board.yourUniversity ? null : (
        <Text
          accessibilityRole="link"
          onPress={() => openWebPage('/dashboard/settings', 'Settings')}
          style={[styles.small, styles.strongSmall, { color: palette.tint }]}>
          Verify your uni email to put your university on the board
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  periods: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.small,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    minHeight: 50,
  },
  rank: {
    width: 30,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  name: {
    flex: 1,
    paddingVertical: Spacing.two,
  },
  username: {
    fontSize: 15,
    fontWeight: '600',
  },
  score: {
    fontSize: 16,
    fontWeight: '800',
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  strongSmall: {
    fontWeight: '600',
  },
  empty: {
    gap: Spacing.one,
    paddingVertical: Spacing.three,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
});
