import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { StatTiles } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Button, Card, Empty, Kicker, Loading, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { labelFor, PROGRAMME_TYPE_LABELS, SECTOR_LABELS } from '@/lib/dashboard/labels';
import { fetchSeasonReport } from '@/lib/dashboard/queries';
import {
  canShowSeason,
  offersLine,
  pct,
  SEASON_MIN_APPLICATIONS,
  shownBuckets,
  timingLine,
  type SeasonBucket,
} from '@/lib/dashboard/season-report';
import { hideSplash } from '@/lib/splash';

/**
 * simplytk.com/season: the season so far, counted from the applications and debriefs
 * students track this cycle. Applications per offer, how many reach a test or an interview,
 * whether applying early paid off, rates by sector and programme, and the tests firms send.
 */
export default function SeasonScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, refreshing, refresh } = useLoad(() => fetchSeasonReport());

  useFocusEffect(hideSplash);

  const report = data ?? null;
  const timing = report ? timingLine(report) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Season report" title="The season so far" subtitle="Counted from the applications and debriefs students track this cycle." />

      {error && data === undefined ? (
        <Empty title="Couldn’t load the report" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
      ) : data === undefined ? (
        <Loading />
      ) : !canShowSeason(report) ? (
        <Empty
          title={`Opens at ${SEASON_MIN_APPLICATIONS} tracked applications`}
          body="Track yours and it counts towards the report."
          action={<Button variant="secondary" label="Track yours" onPress={() => router.push('/applications')} />}
        />
      ) : (
        <>
          <StatTiles
            items={[
              {
                label: 'Applications per offer',
                value: report.offers > 0 ? String(Math.round(report.applications / report.offers)) : 'n/a',
              },
              { label: 'Reached a test', value: `${pct(report.tests, report.applications)}%`, sub: `${report.tests} of ${report.applications}` },
              {
                label: 'Reached interview',
                value: `${pct(report.interviews, report.applications)}%`,
                sub: `${report.interviews} of ${report.applications}`,
              },
              {
                label: 'Days to a response',
                value: report.medianDays === null ? 'n/a' : String(Math.round(report.medianDays)),
                sub: `Median, from ${report.debriefs} debriefs`,
              },
            ]}
          />
          <Text style={[styles.note, { color: palette.textSecondary }]}>{offersLine(report)}</Text>

          {timing ? (
            <Card style={styles.card}>
              <Kicker color={palette.tint}>Did applying early pay off?</Kicker>
              <Text style={[styles.body, { color: palette.text }]}>{timing}</Text>
            </Card>
          ) : null}

          <BucketCard heading="By sector" rows={report.bySector} labels={SECTOR_LABELS} />
          <BucketCard heading="By programme" rows={report.byProgramme} labels={PROGRAMME_TYPE_LABELS} />

          {report.testsByFirm.length > 0 ? (
            <Card style={styles.card}>
              <Kicker>Tests students report, by firm</Kicker>
              {report.testsByFirm.map((row) => (
                <View key={`${row.company}-${row.testType}`} style={styles.line}>
                  <Text style={[styles.lineLabel, { color: palette.text }]} numberOfLines={1}>
                    {row.company}
                  </Text>
                  <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                    {row.testType.replace(/_/g, ' ')} · {row.reports} reports
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}

      <Card style={styles.card}>
        <Kicker>How this is counted</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Every figure comes from applications tracked on simplytk since 1 September and the debriefs filled in when one
          moves. A sector or programme appears at ten tracked applications; the early-versus-later comparison at twenty a
          side. Self-reported, so treat it as a floor on how hard the season is.
        </Text>
        <Button variant="secondary" label="Detection stats" onPress={() => router.push('/detection')} />
      </Card>
    </Screen>
  );
}

function BucketCard({ heading, rows, labels }: { heading: string; rows: SeasonBucket[]; labels: Record<string, string> }) {
  const palette = usePalette();
  const shown = shownBuckets(rows);
  if (shown.length === 0) return null;
  return (
    <Card style={styles.card}>
      <Kicker>{heading}</Kicker>
      {shown.map((row) => (
        <View key={row.key} style={styles.bucket}>
          <Text style={[styles.lineLabel, { color: palette.text }]}>{labelFor(labels, row.key)}</Text>
          <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
            {`${row.applications} applications · ${pct(row.interviews, row.applications)}% interview (${row.interviews}) · ${pct(row.offers, row.applications)}% offer (${row.offers})`}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  bucket: {
    gap: 2,
  },
  lineLabel: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});
