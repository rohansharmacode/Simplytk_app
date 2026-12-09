import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { StatTiles } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Button, Card, Empty, Kicker, Loading, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { formatLag } from '@/lib/dashboard/detection';
import { fetchDetectionStats } from '@/lib/dashboard/queries';
import { hideSplash } from '@/lib/splash';

/** The website refreshes these every five minutes. */
const REFRESH_MS = 5 * 60 * 1000;

/**
 * simplytk.com/stats: how fast new UK openings are picked up, how many are live, and the
 * public corrections log, from the website's own tables.
 */
export default function DetectionScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, refreshing, refresh, reload } = useLoad(() => fetchDetectionStats());

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      const timer = setInterval(() => void reload(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [reload]),
  );

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Stats" title="Detection" subtitle="How fast new UK openings are picked up." />

      {error && !data ? (
        <Empty title="Couldn’t load the numbers" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <StatTiles
            items={[
              { label: 'Median lag', value: formatLag(data.medianLagMinutes), sub: 'Posting to detection, 30 days' },
              { label: 'Fastest pickup', value: formatLag(data.fastestLagMinutes), tone: 'good' },
              { label: 'Live now', value: String(data.openCount), sub: 'Open across the tracker' },
              { label: 'This week', value: String(data.detectedLast7Days), sub: 'New in the last 7 days' },
              { label: 'Employers polled', value: String(data.companiesTracked), sub: 'Careers systems read directly' },
            ]}
          />

          {data.corrections ? (
            <>
              <Kicker>Corrections log</Kicker>
              <Text style={[styles.body, { color: palette.textSecondary }]}>Every “report an error” on a listing, and what we did.</Text>
              <StatTiles
                items={[
                  { label: 'Reports, 90 days', value: String(data.corrections.received) },
                  { label: 'Corrected', value: String(data.corrections.resolved), tone: 'good' },
                  { label: 'No change needed', value: String(data.corrections.dismissed) },
                  {
                    label: 'Median time to check',
                    value: data.corrections.medianHoursToCheck === null ? 'n/a' : `${data.corrections.medianHoursToCheck}h`,
                    sub: `${data.corrections.open} open`,
                  },
                ]}
              />
            </>
          ) : null}

          <Card style={styles.card}>
            <Kicker>How these numbers are measured</Kicker>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              Detection lag is the time between the posting timestamp in an employer’s own careers system and our first
              sighting. Only openings from the last 30 days with a source timestamp, detected within 24 hours, are counted
              {data.sampleSize > 0 ? ` (currently ${data.sampleSize} openings)` : ''}.
            </Text>
            <Button variant="secondary" label="Live detection feed" onPress={() => router.push('/live')} />
            <Button variant="secondary" label="Season report" onPress={() => router.push('/season')} />
          </Card>
        </>
      )}
    </Screen>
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
});
