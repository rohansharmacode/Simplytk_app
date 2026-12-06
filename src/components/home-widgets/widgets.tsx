import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { openFeature } from '@/components/home-widgets/open-feature';
import { OpeningCard } from '@/components/opening-card';
import { StreakStrip } from '@/components/streak-strip';
import { CenteredText, Text } from '@/components/text';
import {
  Button,
  Card,
  Carousel,
  Empty,
  Group,
  Hero,
  HeroStats,
  IconTile,
  Kicker,
  onHero,
  Row,
  SectionHeader,
} from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { fetchApplications } from '@/lib/applications/queries';
import { funnel } from '@/lib/applications/stages';
import { formatDuration } from '@/lib/daily/answers';
import type { useDaily } from '@/lib/daily/store';
import { WIDGETS, type WidgetSize } from '@/lib/home-widgets/layout';
import { TIER_LABELS, timeLeft, zoneLabel } from '@/lib/leaderboard';
import { openOutside } from '@/lib/open';
import { daysUntil, expectedStatus } from '@/lib/openings/expected';
import { fetchExpected } from '@/lib/openings/queries';
import { deadlineLabel, TYPES } from '@/lib/tracker/openings';
import type { Opening } from '@/lib/tracker/queries';

/** How many starred openings Home lists before "See all". */
const STARRED_ON_HOME = 8;

/** What Home has loaded, shared by its cards so no card loads it again. */
export type HomeData = {
  now: Date;
  daily: ReturnType<typeof useDaily>;
  starredLoaded: boolean;
  /** Starred openings still to close, nearest deadline first. */
  upcoming: Opening[];
  closingSoon: Opening[];
  streakAtRisk: boolean;
  /** Moves on with each pull to refresh, so cards with their own load reload. */
  refreshKey: number;
  /** A hold on a card opens edit mode. */
  onEdit: () => void;
};

/** One card on Home, drawn from its id. Unknown ids draw nothing. */
export function HomeWidget({ id, size, data }: { id: string; size: WidgetSize; data: HomeData }) {
  switch (id) {
    case 'daily':
      return <DailyWidget data={data} />;
    case 'attention':
      return <AttentionWidget data={data} />;
    case 'deck':
      return size === 'large' ? <DeckRow /> : <ShortcutWidget id={id} data={data} />;
    case 'week':
      return <WeekWidget data={data} />;
    case 'league':
      return <LeagueWidget data={data} />;
    case 'next-deadline':
      return <NextDeadlineWidget data={data} />;
    case 'starred':
      return <StarredWidget data={data} />;
    case 'applications':
      return <ApplicationsWidget data={data} />;
    case 'opening-soon':
      return <OpeningSoonWidget data={data} />;
    default:
      return WIDGETS.has(id) ? <ShortcutWidget id={id} data={data} /> : null;
  }
}

/** A summary card: centred, as every summary card on Home reads. */
function WidgetCard({
  children,
  onPress,
  onLongPress,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  label: string;
}) {
  return (
    <Card style={styles.card} onPress={onPress} onLongPress={onLongPress} accessibilityLabel={label}>
      <CenteredText.Provider value>{children}</CenteredText.Provider>
    </Card>
  );
}

function Figure({ value, unit }: { value: string; unit?: string }) {
  const palette = usePalette();
  return (
    <Text style={[styles.value, Tabular, { color: palette.text }]}>
      {value}
      {unit ? <Text style={[styles.unit, { color: palette.textSecondary }]}>{unit}</Text> : null}
    </Text>
  );
}

function Note({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <Text style={[styles.note, { color: palette.textSecondary }]} numberOfLines={2}>
      {children}
    </Text>
  );
}

function DailyWidget({ data }: { data: HomeData }) {
  const { daily, streak, league, missing } = data.daily;
  return (
    <Hero blue>
      <View style={styles.heroHead}>
        <Kicker color={onHero.secondary}>Today’s challenge</Kicker>
        {daily ? <Text style={[styles.heroNumber, Tabular]}>#{daily.number}</Text> : null}
      </View>
      {missing ? (
        <>
          <Text style={styles.heroTitle}>Warm up with a drill</Text>
          <Text style={styles.heroBody}>The app can’t load today’s set right now. Pull to refresh in a moment.</Text>
          <Button variant="onHero" label="Practise a drill" onPress={() => router.push('/drills')} />
        </>
      ) : daily?.result ? (
        <>
          <Text style={[styles.heroScore, Tabular]}>
            {daily.result.score}/{daily.result.total}
            <Text style={styles.heroBody}>{`  in ${formatDuration(daily.result.durationMs)}`}</Text>
          </Text>
          <Text style={styles.heroBody}>Done for today. A new set lands at midnight.</Text>
        </>
      ) : (
        <>
          <Text style={styles.heroTitle}>Daily Challenge</Text>
          <Text style={styles.heroBody}>
            {daily
              ? `${daily.total} quick questions, the same for everyone. Your time is the tiebreaker.`
              : 'Today’s questions are waiting.'}
          </Text>
          <Button variant="onHero" label="Start challenge" onPress={() => router.push('/challenge')} />
        </>
      )}
      <HeroStats
        stats={[
          { value: streak ? String(streak.current) : '–', label: 'Day streak' },
          { value: streak ? String(streak.best) : '–', label: 'Best' },
          { value: league ? `#${league.you.rank}` : '–', label: league ? TIER_LABELS[league.tier] : 'League' },
          { value: data.starredLoaded ? String(data.upcoming.length) : '–', label: 'Starred' },
        ]}
      />
    </Hero>
  );
}

function AttentionWidget({ data }: { data: HomeData }) {
  const { streak } = data.daily;
  const attention = data.closingSoon.length + (data.streakAtRisk ? 1 : 0);
  if (attention === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="Needs attention" icon={{ ios: 'bell.fill', android: 'notifications' }} tone="amber" count={attention} />
      <Group>
        {[
          data.streakAtRisk && streak ? (
            <Row
              key="streak"
              icon={{ ios: 'flame.fill', android: 'local_fire_department' }}
              tone="amber"
              title={`Keep your ${streak.current}-day streak`}
              subtitle="Play today’s challenge before midnight"
              pill={{ label: 'Play' }}
              onPress={() => router.push('/challenge')}
            />
          ) : null,
          ...data.closingSoon.slice(0, 3).map((opening) => {
            const label = deadlineLabel(opening.deadline, data.now);
            return (
              <Row
                key={opening.id}
                icon={{ ios: 'clock.fill', android: 'schedule' }}
                tone={label.tone === 'urgent' ? 'red' : 'amber'}
                title={`Apply to ${opening.companies?.name ?? 'this opening'}`}
                subtitle={`${label.text} · ${opening.title}`}
                pill={{ label: 'Apply', tone: 'blue', onPress: () => void openOutside(opening.apply_url, 'browser') }}
                onPress={() => router.push({ pathname: '/opening/[id]', params: { id: opening.id } })}
              />
            );
          }),
        ]}
      </Group>
    </View>
  );
}

function DeckRow() {
  return (
    <Group>
      {[
        <Row
          key="deck"
          icon={{ ios: 'rectangle.stack.fill', android: 'swipe' }}
          tone="blue"
          title="New openings"
          subtitle="Swipe this fortnight’s openings: save, skip or apply"
          chevron
          onPress={() => router.push('/deck')}
        />,
      ]}
    </Group>
  );
}

function WeekWidget({ data }: { data: HomeData }) {
  const palette = usePalette();
  const { streak } = data.daily;
  const played = streak ? streak.week.filter((d) => d.played).length : null;
  return (
    <WidgetCard
      onPress={() => router.push('/daily')}
      onLongPress={data.onEdit}
      label={played === null ? 'Streak' : `Streak, ${played} of 7 days this week`}>
      <Kicker color={palette.tint}>This week</Kicker>
      <Figure value={played === null ? '–' : String(played)} unit=" / 7 days" />
      {streak ? <StreakStrip streak={streak} height={30} /> : null}
    </WidgetCard>
  );
}

function LeagueWidget({ data }: { data: HomeData }) {
  const palette = usePalette();
  const { league } = data.daily;
  return (
    <WidgetCard
      onPress={() => router.push('/ranks?board=league')}
      onLongPress={data.onEdit}
      label={
        league
          ? `League, ${league.you.rank} of ${league.members.length}, ${zoneLabel(league.you.zone, league.tier)}, ${timeLeft(league.endsAt, data.now)}`
          : 'League'
      }>
      <Kicker color={palette.tint}>League</Kicker>
      <Figure value={league ? `#${league.you.rank}` : '–'} unit={league ? ` of ${league.members.length}` : undefined} />
      <Note>{league ? `${zoneLabel(league.you.zone, league.tier)} · ${timeLeft(league.endsAt, data.now)}` : 'Weekly league'}</Note>
    </WidgetCard>
  );
}

function NextDeadlineWidget({ data }: { data: HomeData }) {
  const palette = usePalette();
  const next = data.upcoming.find((opening) => opening.deadline);
  const label = next ? deadlineLabel(next.deadline, data.now) : null;
  const color = label?.tone === 'urgent' ? palette.danger : label?.tone === 'soon' ? palette.warning : palette.text;
  const firm = next?.companies?.name ?? next?.title ?? '';
  return (
    <WidgetCard
      onPress={() =>
        next ? router.push({ pathname: '/opening/[id]', params: { id: next.id } }) : router.navigate('/tracker')
      }
      onLongPress={data.onEdit}
      label={next && label ? `Next deadline, ${firm}, ${label.text}` : 'Next deadline, none starred'}>
      <Kicker color={palette.tint}>Next deadline</Kicker>
      {next && label ? (
        <>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
            {firm}
          </Text>
          <Text style={[styles.deadline, Tabular, { color }]}>{label.text}</Text>
        </>
      ) : (
        <Note>{data.starredLoaded ? 'Star an opening to see its deadline here' : 'Loading your stars'}</Note>
      )}
    </WidgetCard>
  );
}

function StarredWidget({ data }: { data: HomeData }) {
  // Starred openings swipe sideways, a little of the next card showing, as in Music; in half
  // of a wide window's grid the card is sized to its own column.
  const [sectionWidth, setSectionWidth] = useState(Infinity);
  const cardWidth = Math.min(useWindowDimensions().width * 0.82, 420, sectionWidth * 0.9);
  const { upcoming } = data;
  return (
    <View style={styles.section} onLayout={(event) => setSectionWidth(event.nativeEvent.layout.width)}>
      <SectionHeader
        title="Starred"
        icon={{ ios: 'star.fill', android: 'star' }}
        count={data.starredLoaded ? upcoming.length : undefined}
        action={upcoming.length > STARRED_ON_HOME ? { label: 'See all', onPress: () => router.navigate('/tracker') } : undefined}
      />
      {!data.starredLoaded ? null : upcoming.length === 0 ? (
        <Empty
          title="Star the openings you want"
          body="They show here, nearest deadline first, and you get a notification before each one closes."
          action={<Button variant="secondary" label="Browse the tracker" onPress={() => router.navigate('/tracker')} />}
        />
      ) : (
        <Carousel itemWidth={cardWidth}>
          {upcoming.slice(0, STARRED_ON_HOME).map((opening) => (
            <View key={opening.id} style={{ width: cardWidth }}>
              <OpeningCard opening={opening} now={data.now} />
            </View>
          ))}
        </Carousel>
      )}
    </View>
  );
}

function ApplicationsWidget({ data }: { data: HomeData }) {
  const palette = usePalette();
  // The same load as My applications, only made while the card is on Home.
  const { data: rows } = useLoad(fetchApplications, String(data.refreshKey));
  const counts = useMemo(() => (rows ? funnel(rows) : null), [rows]);
  return (
    <WidgetCard
      onPress={() => router.navigate('/applications')}
      onLongPress={data.onEdit}
      label={
        counts
          ? `My applications, ${counts.tracked} tracked, ${counts.applied} applied, ${counts.interviews} at interview`
          : 'My applications'
      }>
      <Kicker color={palette.tint}>My applications</Kicker>
      <Figure value={counts ? String(counts.tracked) : '–'} unit=" tracked" />
      <Note>{counts ? `${counts.applied} applied · ${counts.interviews} at interview` : 'Every application by stage'}</Note>
    </WidgetCard>
  );
}

const UNI_PROGRAMMES = [...TYPES];

function OpeningSoonWidget({ data }: { data: HomeData }) {
  const palette = usePalette();
  // The same load as Opening soon (university programmes), only made while the card is on Home.
  const { data: rows, loadedAt } = useLoad(() => fetchExpected(UNI_PROGRAMMES), String(data.refreshKey));
  const soon = useMemo(
    () =>
      (rows ?? []).filter((row) => {
        const days = daysUntil(row, loadedAt);
        return expectedStatus(row, loadedAt) === 'due' || (days >= 0 && days <= 7);
      }),
    [rows, loadedAt],
  );
  return (
    <WidgetCard
      onPress={() => router.navigate('/opening-soon')}
      onLongPress={data.onEdit}
      label={rows ? `Opening soon, ${soon.length} expected this week` : 'Opening soon'}>
      <Kicker color={palette.tint}>Opening soon</Kicker>
      <Figure value={rows ? String(soon.length) : '–'} unit=" this week" />
      <Note>{soon[0] ? `Next: ${soon[0].company_name}` : 'When each programme should open'}</Note>
    </WidgetCard>
  );
}

/** A feature without numbers of its own: its icon, name and one line. */
function ShortcutWidget({ id, data }: { id: string; data: HomeData }) {
  const palette = usePalette();
  const widget = WIDGETS.get(id);
  if (!widget) return null;
  const go = () => (widget.feature ? openFeature(widget.feature) : id === 'deck' ? router.push('/deck') : undefined);
  return (
    <WidgetCard onPress={go} onLongPress={data.onEdit} label={`${widget.title}, ${widget.line}`}>
      <IconTile icon={widget.icon} />
      <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
        {widget.title}
      </Text>
      <Note>{widget.line}</Note>
    </WidgetCard>
  );
}

const styles = StyleSheet.create({
  // Grows to its row's height beside a taller neighbour; flexGrow (not flex) so a full-width
  // card in the scroll view keeps its own height.
  card: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  // The page's own gap, as when the header and its list sat on the page.
  section: {
    gap: Spacing.five,
  },
  heroHead: {
    alignItems: 'center',
    gap: 2,
  },
  heroNumber: {
    ...Type.footnote,
    fontWeight: '600',
    color: onHero.secondary,
  },
  heroTitle: {
    ...Type.title1,
    color: onHero.text,
    marginBottom: -Spacing.two,
  },
  heroBody: {
    ...Type.subhead,
    color: onHero.secondary,
  },
  heroScore: {
    ...Type.display,
    color: onHero.text,
  },
  value: {
    ...Type.title1,
  },
  unit: {
    ...Type.subhead,
    fontWeight: '500',
  },
  note: {
    ...Type.footnote,
  },
  title: {
    ...Type.headline,
  },
  deadline: {
    ...Type.subhead,
    fontWeight: '600',
  },
});
