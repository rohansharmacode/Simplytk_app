import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { QuestIslands } from '@/components/kingdoms/quest-islands';
import { KingdomUnlock } from '@/components/kingdoms/kingdom-unlock';
import { LoadState } from '@/components/load-state';
import { Bar } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Card, Screen, Title } from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { unlockFor, type Unlock } from '@/lib/dashboard/kingdom-worlds';
import { formatPoints, progressFrom } from '@/lib/dashboard/progress';
import { questHeadline } from '@/lib/dashboard/quest-islands';
import { parseSeenPoints } from '@/lib/dashboard/quest-road';
import { getProgress } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/**
 * The quest road from simplytk.com/progress: eight made-up universities, climbed with quest
 * points from ranked drills, Daily Challenges, 1v1s, the community and clan prizes. As the
 * site's quest panel: your points, your university and the points to the next, then the
 * islands in their sky, swiped through and opening on yours, and the site's unlock moment plays for a university reached since the road was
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
          <View>
            <Text style={[styles.points, Tabular, { color: palette.text }]}>{formatPoints(summary.quest.points)}</Text>
            <Text style={[styles.place, { color: summary.quest.kingdom.colour }]}>{summary.quest.kingdom.name}</Text>
          </View>
          <View style={styles.progress}>
            <Bar
              value={summary.quest.next ? summary.quest.progress : 1}
              color={summary.quest.kingdom.colour}
              label={summary.quest.next ? `Progress to ${summary.quest.next.kingdom.name}` : 'Quest complete'}
            />
            <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{questHeadline(summary.quest.points)}</Text>
          </View>
          <QuestIslands points={summary.quest.points} />
        </Card>
      ) : null}

      <KingdomUnlock unlock={moment ?? null} onClose={() => setMoment(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.four },
  points: { ...Type.display },
  place: { ...Type.headline, marginTop: Spacing.one },
  progress: { gap: Spacing.two },
  note: { ...Type.subhead },
});
