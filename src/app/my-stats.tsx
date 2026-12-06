import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { Bar } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Hero, HeroStats, Kicker, Loading, onHero, Pill, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { fetchCvVersions, fetchSeasonAverages, fetchTrackerRows } from '@/lib/dashboard/queries';
import {
  badgeLadder,
  cvPerformance,
  OUTCOME_LABELS,
  OUTCOME_ORDER,
  providerPassRates,
  rejectionsByRound,
  rowsForSeason,
  seasonInsight,
  seasonsAvailable,
  seasonTotals,
  weekLine,
  weeklySeries,
  type OutcomeBucket,
  type StatsSource,
  type WeekPoint,
} from '@/lib/dashboard/season-stats';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/**
 * simplytk.com/dashboard/stats: the student's season counted from their own tracker.
 * Applications, interviews, offers, rejections and silence, against the simplytk average
 * per student, then where every application stands, twelve weeks of sends, the round they
 * fall at, test pass rates by provider, CV performance and the application badges.
 */
export default function MyStatsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const tracker = useLoad(async () => {
    const [rows, versions] = await Promise.all([fetchTrackerRows(), fetchCvVersions()]);
    return { rows, versions };
  });
  const [season, setSeason] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
    }, []),
  );

  const rows = useMemo(() => (tracker.data?.rows ?? []) as (StatsSource & { cv_version_id?: string | null })[], [tracker.data]);
  const seasons = seasonsAvailable(rows);
  const current = season && seasons.includes(season) ? season : seasons[0];
  const averages = useLoad(() => (current ? fetchSeasonAverages(current) : Promise.resolve(null)), current ?? '');

  const inSeason = rowsForSeason(rows, current);
  const totals = seasonTotals(inSeason);
  const series = weeklySeries(inSeason);
  const byRound = rejectionsByRound(inSeason);
  const providers = providerPassRates(inSeason);
  const insight = seasonInsight(totals, byRound);
  const ladder = badgeLadder(totals.applications);
  const cvs = cvPerformance(inSeason, tracker.data?.versions ?? []);
  const avg = averages.data ?? null;
  const rate = (count: number) => (totals.applications > 0 ? `${Math.round((count / totals.applications) * 100)}%` : '–');

  const outcomeColor: Record<OutcomeBucket, string> = {
    offer: palette.success,
    in_progress: palette.warning,
    no_reply: palette.tint,
    ghosted: palette.faint,
    rejected: palette.danger,
  };

  return (
    <Screen refreshing={tracker.refreshing} onRefresh={tracker.refresh}>
      <Title eyebrow="My tracker" title="Stats" />

      {seasons.length > 1 ? (
        <View style={styles.chips}>
          {seasons.map((key) => (
            <Chip key={key} label={key} selected={key === current} onPress={() => setSeason(key)} />
          ))}
        </View>
      ) : null}

      {tracker.error && !tracker.data ? (
        <Empty
          title="Couldn’t load your stats"
          body={LOAD_ERROR_BODY}
          action={<Button variant="secondary" label="Try again" onPress={tracker.refresh} />}
        />
      ) : !tracker.data ? (
        <Loading />
      ) : totals.applications === 0 ? (
        <Empty
          title="Nothing sent this season yet"
          body="Mark an application applied and your season starts here."
          action={<Button variant="secondary" label="My applications" onPress={() => router.push('/applications')} />}
        />
      ) : (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>{`Season ${current}`}</Kicker>
            <HeroStats
              stats={[
                { value: String(totals.applications), label: 'Applications' },
                { value: String(totals.interviews), label: `Interviews ${rate(totals.interviews)}` },
                { value: String(totals.offers), label: `Offers ${rate(totals.offers)}` },
              ]}
            />
            <HeroStats
              stats={[
                { value: String(totals.rejections), label: 'Rejected' },
                { value: String(totals.ghosted), label: 'Ghosted' },
                { value: totals.responseRate === null ? 'n/a' : `${totals.responseRate}%`, label: 'Response rate' },
              ]}
            />
            {avg ? (
              <Text style={styles.heroNote}>
                {`simplytk average per student, over ${avg.students} students: ${avg.applications} applications, ${avg.interviews} interviews, ${avg.offers} offers.`}
              </Text>
            ) : null}
          </Hero>

          {insight ? (
            <Card style={styles.card} onPress={() => openSitePath(insight.to, insight.linkLabel)} accessibilityLabel={insight.title}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>{insight.title}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{insight.body}</Text>
              <Text style={[styles.link, { color: palette.tint }]}>{insight.linkLabel}</Text>
            </Card>
          ) : null}

          <Card style={styles.card}>
            <Kicker>Where every application stands</Kicker>
            {OUTCOME_ORDER.map((bucket) => {
              const count = totals.outcomes[bucket];
              const pct = Math.round((count / totals.applications) * 100);
              return (
                <View key={bucket} style={styles.line}>
                  <View style={styles.lineHead}>
                    <Text style={[styles.lineLabel, { color: palette.text }]}>{OUTCOME_LABELS[bucket]}</Text>
                    <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                      {count} · {pct}%
                    </Text>
                  </View>
                  <Bar value={pct / 100} color={outcomeColor[bucket]} label={OUTCOME_LABELS[bucket]} />
                </View>
              );
            })}
          </Card>

          <Card style={styles.card}>
            <Kicker>Last twelve weeks</Kicker>
            <WeeklyBars series={series} />
            <Text style={[styles.note, { color: palette.textSecondary }]}>{weekLine(series)}</Text>
          </Card>

          <Card style={styles.card}>
            <Kicker>Rejections by round</Kicker>
            {byRound.length === 0 ? (
              <Text style={[styles.note, { color: palette.textSecondary }]}>No rejections this season.</Text>
            ) : (
              byRound.map((item, index) => (
                <View key={item.key} style={styles.line}>
                  <View style={styles.lineHead}>
                    <Text style={[styles.lineLabel, { color: palette.text }]}>
                      {item.label}
                      {index === 0 && byRound.length > 1 ? (
                        <Text style={[styles.note, { color: palette.textSecondary }]}>{'  most common'}</Text>
                      ) : null}
                    </Text>
                    <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{item.count}</Text>
                    <Pill label="Work on it" onPress={() => openSitePath(item.prepTo, item.label)} />
                  </View>
                  {item.providers.length > 0 ? (
                    <Text style={[styles.note, { color: palette.textSecondary }]}>
                      {item.providers.map((entry) => `${entry.provider}: ${entry.count}`).join(' · ')}
                    </Text>
                  ) : null}
                </View>
              ))
            )}
          </Card>

          <Card style={styles.card}>
            <Kicker>Pass rate by test provider</Kicker>
            {providers.length === 0 ? (
              <Text style={[styles.note, { color: palette.textSecondary }]}>No test results yet.</Text>
            ) : (
              providers.map((entry) => {
                const good = entry.pct >= 50;
                return (
                  <View key={entry.provider} style={styles.line}>
                    <View style={styles.lineHead}>
                      <Text style={[styles.lineLabel, { color: palette.text }]}>
                        {entry.provider}
                        <Text style={[styles.note, { color: good ? palette.success : palette.danger }]}>
                          {good ? '  Doing well' : '  Needs work'}
                        </Text>
                      </Text>
                      <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                        {entry.passed}/{entry.total} · {entry.pct}%
                      </Text>
                    </View>
                    <Bar value={entry.pct / 100} color={good ? palette.success : palette.danger} label={entry.provider} />
                  </View>
                );
              })
            )}
            <Text style={[styles.link, { color: palette.tint }]} onPress={() => router.push('/oa-prep')} accessibilityRole="link">
              Drill the test your next firm sends
            </Text>
          </Card>

          <Card style={styles.card}>
            <Kicker>CV performance</Kicker>
            {cvs.length === 0 ? (
              <Text style={[styles.note, { color: palette.textSecondary }]}>No CV versions linked yet.</Text>
            ) : (
              cvs.map((cv) => (
                <View key={cv.versionId} style={styles.line}>
                  <Text style={[styles.lineLabel, { color: palette.text }]}>
                    {cv.name}
                    {cv.getsFurthest ? <Text style={[styles.note, { color: palette.success }]}>{'  Gets furthest'}</Text> : null}
                  </Text>
                  <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                    {`${cv.sent} sent · ${cv.pastScreening} past screening · ${cv.interview} interview · ${cv.offer} offer. ${cv.interviewRate}% reach interview.`}
                  </Text>
                </View>
              ))
            )}
          </Card>

          <Card style={styles.card}>
            <View style={styles.lineHead}>
              <Kicker>Application badges</Kicker>
              <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                {totals.applications}/{ladder.next}
              </Text>
            </View>
            <Bar value={totals.applications / Math.max(1, ladder.next)} label={`Applications towards the ${ladder.next} badge`} />
            <View style={styles.chips}>
              {[...ladder.earned, ladder.next].map((threshold, index, list) => {
                const earned = index < list.length - 1 || threshold <= totals.applications;
                return (
                  <Text key={threshold} style={[styles.badge, { color: earned ? palette.tint : palette.faint }]}>
                    {earned ? '✓ ' : ''}
                    {threshold} {threshold === 1 ? 'application' : 'applications'}
                  </Text>
                );
              })}
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

/** Twelve weeks of sends as bars, the latest in blue. */
function WeeklyBars({ series }: { series: WeekPoint[] }) {
  const palette = usePalette();
  const max = Math.max(1, ...series.map((point) => point.applications));
  return (
    <View style={styles.bars} accessibilityLabel="Applications per week">
      {series.map((point, index) => (
        <View key={point.weekStart} style={styles.barColumn}>
          <Text style={[styles.barValue, Tabular, { color: palette.faint }]}>{point.applications > 0 ? point.applications : ''}</Text>
          <View
            style={[
              styles.bar,
              {
                height: Math.max(3, (point.applications / max) * 88),
                backgroundColor: index === series.length - 1 ? palette.tint : point.applications ? palette.tintSoft : palette.raised,
              },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  heroNote: {
    color: onHero.secondary,
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    gap: Spacing.three,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  link: {
    fontSize: 15,
    fontWeight: '600',
  },
  line: {
    gap: 6,
  },
  lineHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  lineLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    fontSize: 13,
    fontWeight: '600',
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 110,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  barValue: {
    fontSize: 10,
  },
  bar: {
    width: '100%',
    borderRadius: 3,
  },
});
