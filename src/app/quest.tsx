import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { SettleIn } from '@/components/motion';
import { Bar } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Card, Hero, Kicker, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect } from '@/lib/haptics';
import type { Kingdom } from '@/lib/dashboard/kingdoms';
import { formatPoints, progressFrom } from '@/lib/dashboard/progress';
import { parseSeenPoints, questRoad, unlockedSince } from '@/lib/dashboard/quest-road';
import { getProgress } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/**
 * The quest road from simplytk.com/progress: eight made-up universities, climbed with quest
 * points from ranked drills, Daily Challenges, 1v1s, the community and clan prizes. A list
 * here rather than the site's map, the current one marked, and a short moment for any
 * university reached since the road was last opened on this phone.
 */
export default function QuestScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getProgress);
  const [seen, setSeen] = useDeviceLog('quest-seen-points', parseSeenPoints);
  const [moment, setMoment] = useState<Kingdom[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const summary = data ? progressFrom(data) : null;
  const points = summary?.quest.points ?? null;
  // The moment is worked out once, from what the phone saw last time, before that is moved on.
  if (points != null && moment === null) setMoment(unlockedSince(seen, points));
  useEffect(() => {
    if (points != null && seen !== points) setSeen(() => points);
  }, [points, seen, setSeen]);
  const reached = moment?.at(-1);
  useEffect(() => {
    if (reached) hapticCorrect();
  }, [reached]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Quest" title="The road" subtitle="Eight universities, from Oxbridge to Derbypool. Ranked drills, Daily Challenges and 1v1s move you along." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/progress', title: 'Progress' }} />

      {summary && reached ? (
        <SettleIn delay={0}>
          <Hero>
            <Kicker color={palette.tint}>Unlocked</Kicker>
            <Text style={[styles.unlockTitle, { color: palette.text }]}>{`Welcome to ${reached.name}`}</Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              {`You’re now a ${reached.title}. ${reached.tagline}`}
            </Text>
          </Hero>
        </SettleIn>
      ) : null}

      {summary ? (
        <Card style={styles.card}>
          <Kicker color={palette.tint}>You are here</Kicker>
          <View style={styles.line}>
            <Text style={[styles.place, { color: palette.text }]}>{summary.quest.kingdom.name}</Text>
            <Text style={[styles.points, Tabular, { color: palette.tint }]}>{formatPoints(summary.quest.points)} pts</Text>
          </View>
          <Bar
            value={summary.quest.progress}
            label={summary.quest.next ? `Progress to ${summary.quest.next.kingdom.name}` : 'Top of the road'}
          />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {summary.quest.next
              ? `${formatPoints(summary.quest.next.points)} points to ${summary.quest.next.kingdom.name}.`
              : 'Top of every league table. Keep playing to stay there.'}
          </Text>
        </Card>
      ) : null}

      {summary ? (
        <View style={[styles.road, { backgroundColor: palette.surface }]}>
          {questRoad(summary.quest.points).map((stop, index) => {
            const current = stop.state === 'current';
            const ahead = stop.state === 'ahead';
            return (
              <View
                key={stop.kingdom.id}
                accessible
                accessibilityLabel={`${stop.kingdom.name}, ${stop.kingdom.title}. ${
                  current ? 'You are here.' : ahead ? `${formatPoints(stop.toGo)} points to go.` : 'Reached.'
                }`}
                style={[
                  styles.stop,
                  index > 0 && [styles.rule, { borderTopColor: palette.border }],
                  current && { backgroundColor: palette.tintSoft },
                ]}>
                <View style={styles.markCell}>
                  {/* The university's own colour from the site's road, dimmed while it's ahead. */}
                  <View style={[styles.mark, { backgroundColor: stop.kingdom.colour, opacity: ahead ? 0.35 : 1 }]} />
                </View>
                <View style={styles.stopText}>
                  <Text style={[styles.name, { color: ahead ? palette.textSecondary : palette.text }]}>
                    {stop.kingdom.name}
                    <Text style={[styles.title, { color: palette.textSecondary }]}>{`  ${stop.kingdom.title}`}</Text>
                  </Text>
                  <Text style={[styles.tagline, { color: palette.faint }]}>{stop.kingdom.tagline}</Text>
                </View>
                <Text style={[styles.status, Tabular, { color: current ? palette.tint : ahead ? palette.textSecondary : palette.success }]}>
                  {current ? 'Here' : ahead ? `${formatPoints(stop.toGo)} to go` : 'Reached'}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three },
  place: { ...Type.title2 },
  points: { ...Type.headline },
  note: { ...Type.footnote },
  body: { ...Type.subhead },
  unlockTitle: { ...Type.title2 },
  road: { borderRadius: Radius.card, overflow: 'hidden' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  stop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  markCell: { width: 30, alignItems: 'center' },
  mark: { width: 14, height: 14, borderRadius: 7 },
  stopText: { flex: 1, gap: 2 },
  name: { ...Type.callout, fontWeight: '500' },
  title: { ...Type.footnote },
  tagline: { ...Type.caption },
  status: { ...Type.footnote, fontWeight: '600' },
});
