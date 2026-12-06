import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { KingdomCrest } from '@/components/kingdoms/kingdom-crest';
import { KingdomUnlock } from '@/components/kingdoms/kingdom-unlock';
import { WorldRoad } from '@/components/kingdoms/kingdom-world';
import { LoadState } from '@/components/load-state';
import { Bar } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { unlockFor, type Unlock } from '@/lib/dashboard/kingdom-worlds';
import { formatPoints, progressFrom } from '@/lib/dashboard/progress';
import { parseSeenPoints } from '@/lib/dashboard/quest-road';
import { getProgress } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/**
 * The quest road from simplytk.com/progress: eight made-up universities, climbed with quest
 * points from ranked drills, Daily Challenges, 1v1s, the community and clan prizes. Each is
 * its own world (sky, island and crest, as the site draws them), swiped through and opening
 * on yours, and the site's unlock moment plays for a university reached since the road was
 * last opened on this phone.
 */
export default function QuestScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getProgress);
  const [seen, setSeen] = useDeviceLog('quest-seen-points', parseSeenPoints);
  // undefined until the points arrive; then the moment to play, or null for none.
  const [moment, setMoment] = useState<Unlock | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const summary = data ? progressFrom(data) : null;
  const points = summary?.quest.points ?? null;
  // The moment is worked out once, from what the phone saw last time, before that is moved on.
  if (points != null && moment === undefined) setMoment(unlockFor(seen, points));
  useEffect(() => {
    if (points != null && seen !== points) setSeen(() => points);
  }, [points, seen, setSeen]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Quest" title="The road" subtitle="Eight universities, from Oxbridge to Derbypool. Ranked drills, Daily Challenges and 1v1s move you along." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/progress', title: 'Progress' }} />

      {summary ? (
        <Card style={styles.card}>
          <Kicker color={palette.tint}>You are here</Kicker>
          <View style={styles.line}>
            <KingdomCrest kingdom={summary.quest.kingdom} size={44} />
            <View style={styles.lineText}>
              <Text style={[styles.place, { color: palette.text }]}>{summary.quest.kingdom.name}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{summary.quest.kingdom.title}</Text>
            </View>
            <Text style={[styles.points, Tabular, { color: palette.tint }]}>{formatPoints(summary.quest.points)} pts</Text>
          </View>
          <Bar
            value={summary.quest.progress}
            label={summary.quest.next ? `Progress to ${summary.quest.next.kingdom.name}` : 'Top of the road'}
          />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {summary.quest.next
              ? `${formatPoints(summary.quest.next.points)} points to ${summary.quest.next.kingdom.name}.`
              : 'Every university is yours. Keep playing to stay there.'}
          </Text>
        </Card>
      ) : null}

      {summary ? <WorldRoad points={summary.quest.points} /> : null}

      <KingdomUnlock unlock={moment ?? null} onClose={() => setMoment(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  lineText: { flex: 1 },
  place: { ...Type.title2 },
  points: { ...Type.headline },
  note: { ...Type.footnote },
});
