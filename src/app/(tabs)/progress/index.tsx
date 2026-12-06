import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BadgeWall, CvScoreCard, QuestCard, ReadinessCard, WeeklyTargetCard } from '@/components/progress-panels';
import { RepNote } from '@/components/mascot/rep';
import { StreakStrip } from '@/components/streak-strip';
import { TierCrest } from '@/components/tier-crest';
import { Text } from '@/components/text';
import { Card, Group, Hero, HeroStats, Kicker, Row, Screen, SectionHeader, Title, useLargeText } from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { fetchApplications } from '@/lib/applications/queries';
import { funnel } from '@/lib/applications/stages';
import { refreshDaily, useDaily } from '@/lib/daily/store';
import { progressFrom } from '@/lib/dashboard/progress';
import { streakCue } from '@/lib/mascot';
import { fetchCvScores } from '@/lib/dashboard/queries';
import { sentThisWeek, weeklyTargetOf } from '@/lib/dashboard/weekly-target';
import { TIER_LABELS, timeLeft, zoneLabel } from '@/lib/leaderboard';
import { hideSplash } from '@/lib/splash';
import { useStars } from '@/lib/stars';
import { getProgress } from '@/lib/site-api';
import { daysLeft, upcomingStarred } from '@/lib/tracker/openings';

function percent(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–';
}

/**
 * The Progress tab, as on the website ("Where you are"): the daily streak, the league, the leaderboards and
 * the student's applications. The daily challenge and the boards open from here.
 */
export default function ProgressScreen() {
  const palette = usePalette();
  const router = useRouter();
  // Four columns can't hold "Interviews" at a large text size, so the funnel stacks.
  const largeText = useLargeText();
  const { streak, league } = useDaily();
  const stars = useStars();
  const applications = useLoad(fetchApplications);
  // The readiness score, badges and quest come from the website's journey snapshot. Until the
  // site serves /api/app/progress those cards stay hidden; everything else here still shows.
  const progress = useLoad(getProgress);
  const cvScores = useLoad(fetchCvScores);
  const [refreshing, setRefreshing] = useState(false);

  // A star or stage change made on another screen shows here when the tab comes back.
  const reloadApplications = applications.reload;
  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void refreshDaily();
      void reloadApplications();
    }, [reloadApplications]),
  );

  async function refresh() {
    setRefreshing(true);
    await Promise.all([refreshDaily(), applications.reload(), progress.reload(), cvScores.reload()]);
    setRefreshing(false);
  }

  const now = new Date();
  const counts = applications.data ? funnel(applications.data) : null;
  const starred = upcomingStarred(stars.list ?? [], now);
  const closingSoon = starred.filter((o) => o.deadline && daysLeft(o.deadline, now) >= 0 && daysLeft(o.deadline, now) <= 7).length;
  const played = streak ? streak.week.filter((d) => d.played).length : null;
  // A missed streak gets Rep's kind word in the streak's card; a kept one speaks for itself here.
  const missed = streak ? streakCue(streak) : null;
  const summary = progress.data ? progressFrom(progress.data) : null;
  // The target lives on the student's focus, so it shows once they have one (as on the site).
  const weeklyTarget = progress.data ? weeklyTargetOf(progress.data.focus) : undefined;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title title="Progress" subtitle="Applications, drills, CV score and streak." />

      <Hero>
        <Kicker color={palette.tint}>Daily challenge</Kicker>
        <Text style={[styles.heroBig, { color: palette.text }, Tabular]}>
          {streak ? streak.current : '–'}
          <Text style={[styles.heroUnit, { color: palette.textSecondary }]}> day streak</Text>
        </Text>
        {/* The week sits in the streak's own card, as on the site's streak panel. */}
        {streak ? <StreakStrip streak={streak} height={30} /> : null}
        {missed?.pose === 'sad' ? <RepNote pose="sad" line={missed.line} color={palette.textSecondary} /> : null}
        <HeroStats
          stats={[
            { value: streak ? String(streak.best) : '–', label: 'Best streak' },
            { value: played == null ? '–' : `${played}/7`, label: 'This week' },
            { value: streak ? String(streak.freezesLeft) : '–', label: 'Freezes left' },
          ]}
        />
      </Hero>

      {summary ? <ReadinessCard summary={summary} onPress={() => router.push('/rewards')} /> : null}

      {weeklyTarget !== undefined ? (
        <WeeklyTargetCard target={weeklyTarget} sent={applications.data ? sentThisWeek(applications.data, now) : 0} />
      ) : null}

      <SectionHeader title="Applications" icon={{ ios: 'checklist', android: 'checklist' }} count={counts?.tracked} />
      <Card style={styles.card} onPress={() => router.push('/applications')}
        accessibilityLabel={
          counts
            ? `My applications: ${counts.tracked} tracked, ${counts.applied} applied, ${counts.interviews} interviews, ${counts.offers} offers`
            : 'My applications'
        }>
        <View style={largeText ? styles.funnelStacked : styles.funnel}>
          {(
            [
              ['Tracked', counts?.tracked],
              ['Applied', counts?.applied],
              ['Interviews', counts?.interviews],
              ['Offers', counts?.offers],
            ] as const
          ).map(([label, value]) => (
            <View key={label} style={largeText ? styles.funnelStepStacked : styles.funnelStep}>
              <Text style={[styles.funnelValue, Tabular, { color: palette.text }]}>{value ?? '–'}</Text>
              <Text style={[styles.funnelLabel, largeText && styles.funnelLabelStacked, { color: palette.textSecondary }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {counts && counts.applied > 0
            ? `${percent(counts.interviews, counts.applied)} of your applications reached an interview.`
            : 'Track what you apply to and this fills in as you go.'}
        </Text>
      </Card>

      {cvScores.data ? <CvScoreCard scores={cvScores.data} onPress={() => router.push('/cv-rater')} /> : null}

      {summary ? <QuestCard summary={summary} onPress={() => router.push('/quest')} /> : null}
      {summary ? <BadgeWall summary={summary} /> : null}

      <SectionHeader title="Keep going" icon={{ ios: 'bolt.fill', android: 'bolt' }} tone="amber" />
      <Group>
        {[
          <Row
            key="daily"
            icon={{ ios: 'flame.fill', android: 'local_fire_department' }}
            tone="amber"
            title="Daily Challenge"
            subtitle={streak?.playedToday ? 'Played today' : 'Not played yet today'}
            chevron
            onPress={() => router.push('/daily')}
          />,
          <Row
            key="league"
            icon={{ ios: 'trophy.fill', android: 'emoji_events' }}
            // In a league, its tier's crest in the tier's colour, as on Ranks.
            leading={league ? <TierCrest tier={league.tier} /> : undefined}
            tone="blue"
            title={league ? `#${league.you.rank} in the ${TIER_LABELS[league.tier]} league` : 'Weekly league'}
            subtitle={league ? `${zoneLabel(league.you.zone, league.tier)} · ${timeLeft(league.endsAt, now)}` : 'Play the daily challenge to join'}
            chevron
            onPress={() => router.push('/ranks?board=league')}
          />,
          <Row
            key="boards"
            icon={{ ios: 'list.number', android: 'leaderboard' }}
            tone="blue"
            title="Leaderboards"
            subtitle="Players and universities"
            chevron
            onPress={() => router.push('/ranks')}
          />,
          <Row
            key="oa-board"
            icon={{ ios: 'chart.bar.fill', android: 'bar_chart' }}
            tone="blue"
            title="Overall OA leaderboard"
            subtitle="Every ranked game added up"
            chevron
            onPress={() => router.push('/oa-leaderboard')}
          />,
          <Row
            key="starred"
            icon={{ ios: 'star.fill', android: 'star' }}
            tone="blue"
            title={`${starred.length} starred opening${starred.length === 1 ? '' : 's'}`}
            subtitle={closingSoon ? `${closingSoon} close this week` : 'Nothing closes this week'}
            chevron
            onPress={() => router.navigate('/tracker')}
          />,
          <Row
            key="drills"
            icon={{ ios: 'stopwatch.fill', android: 'timer' }}
            tone="blue"
            title="Online tests"
            subtitle="The tests firms set, on repeat"
            chevron
            onPress={() => router.push('/drills')}
          />,
          <Row
            key="study"
            icon={{ ios: 'timer', android: 'timer' }}
            tone="blue"
            title="Study time"
            subtitle="Time your study and race your friends"
            chevron
            onPress={() => router.push('/study')}
          />,
          <Row
            key="duels"
            icon={{ ios: 'person.2.wave.2', android: 'sports_kabaddi' }}
            tone="blue"
            title="1v1 challenge"
            subtitle="Same questions as a friend, head to head"
            chevron
            onPress={() => router.push('/duels')}
          />,
          <Row
            key="clans"
            icon={{ ios: 'shield.fill', android: 'shield' }}
            tone="blue"
            title="Clan leaderboard"
            subtitle="Teams ranked by their week of play"
            chevron
            onPress={() => router.push('/clans')}
          />,
        ]}
      </Group>

      <SectionHeader title="Your season" icon={{ ios: 'chart.bar.fill', android: 'bar_chart' }} />
      <Group>
        {[
          <Row
            key="deadlines"
            icon={{ ios: 'calendar.badge.clock', android: 'event_upcoming' }}
            tone="blue"
            title="Deadlines"
            subtitle="Every deadline, test and interview, most urgent first"
            chevron
            onPress={() => router.push('/deadlines')}
          />,
          <Row
            key="stats"
            icon={{ ios: 'chart.bar.xaxis', android: 'insights' }}
            tone="blue"
            title="My stats"
            subtitle="Interviews, offers and the round you fall at"
            chevron
            onPress={() => router.push('/my-stats')}
          />,
          <Row
            key="rewards"
            icon={{ ios: 'rosette', android: 'military_tech' }}
            tone="blue"
            title="Rewards"
            subtitle={summary ? `${summary.stage.label} · ${summary.readiness.score}/100` : 'From Cooked to Goat'}
            chevron
            onPress={() => router.push('/rewards')}
          />,
          <Row
            key="practice"
            icon={{ ios: 'text.bubble', android: 'quiz' }}
            tone="blue"
            title="Practice questions"
            subtitle="Finance technicals and brainteasers"
            chevron
            onPress={() => router.push('/practice')}
          />,
        ]}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBig: {
    ...Type.display,
  },
  heroUnit: {
    ...Type.body,
    fontWeight: '500',
  },
  card: {
    gap: Spacing.three,
  },
  funnel: {
    flexDirection: 'row',
  },
  funnelStep: {
    flex: 1,
    gap: 2,
  },
  funnelValue: {
    ...Type.title1,
  },
  funnelLabel: {
    ...Type.footnote,
  },
  funnelStacked: {
    gap: Spacing.two,
  },
  funnelStepStacked: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  funnelLabelStacked: {
    flex: 1,
  },
  note: {
    ...Type.footnote,
  },
});
