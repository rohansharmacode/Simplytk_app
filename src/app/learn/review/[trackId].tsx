import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { LessonFinish, LessonPlayer, PlayerFrame, Saving, useLearnFinish } from '@/components/tools/learn-player';
import { Button, Kicker } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { isLearnTrack, REVIEW_GAPS, type Exercise, type LearnTrackId } from '@/lib/learn';
import { completeReview, getLearnReview } from '@/lib/learn-api';
import { hideSplash } from '@/lib/splash';

const NO_EXERCISES: Exercise[] = [];

/** A spaced review of one track's due lessons, full screen, as on simplytk.com/learn/review. */
export default function LearnReviewScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ trackId: string }>();
  const trackId: LearnTrackId = isLearnTrack(params.trackId) ? params.trackId : 'ib';
  const { data, error, missing, refresh } = useLoad(() => getLearnReview(trackId), trackId);
  const exercises = data?.exercises ?? NO_EXERCISES;
  const { finished, saving, finish, retry } = useLearnFinish(exercises, true, (seconds, log) =>
    completeReview(trackId, seconds, log),
  );

  useFocusEffect(hideSplash);

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/learn', params: { track: trackId } });
  }, [trackId]);

  const options = <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />;

  if (finished) {
    return (
      <>
        {options}
        <LessonFinish
          title="Review"
          review
          xp={finished.xp}
          outcome={finished.outcome}
          missed={finished.missed}
          saveError={finished.saveError}
          saving={saving}
          onRetrySave={retry}
          nextLessonId={null}
          trackId={trackId}
        />
      </>
    );
  }

  if (data && exercises.length > 0 && !saving) {
    return (
      <>
        {options}
        <LessonPlayer title="Review" teach={null} exercises={exercises} onFinish={finish} onQuit={leave} />
      </>
    );
  }

  return (
    <>
      {options}
      <PlayerFrame onClose={leave}>
        {saving ? <Saving /> : null}
        {!saving && !data ? (
          <LoadState
            loaded={false}
            error={error}
            missing={missing}
            retry={refresh}
            web={{ path: `/learn/review/${trackId}`, title: 'Review' }}
          />
        ) : null}
        {!saving && data ? (
          <View style={styles.empty}>
            <Kicker>Learn technicals</Kicker>
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
              Review
            </Text>
            <View style={styles.row}>
              <SymbolView
                name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
                tintColor={palette.success}
                size={20}
              />
              <Text style={[styles.lead, { color: palette.text }]}>Nothing due on this track</Text>
            </View>
            <View
              accessible
              accessibilityLabel="Lessons come back after a day, three days, a week, then longer"
              style={styles.gaps}>
              {REVIEW_GAPS.map((gap) => (
                <View key={gap.value} style={styles.gap}>
                  <Text style={[styles.gapValue, Tabular, { color: palette.text }]}>{gap.value}</Text>
                  <Text style={[styles.gapLabel, { color: palette.textSecondary }]}>{gap.label}</Text>
                </View>
              ))}
            </View>
            <Button label="Back to the path" onPress={leave} />
          </View>
        ) : null}
      </PlayerFrame>
    </>
  );
}

const styles = StyleSheet.create({
  empty: {
    gap: Spacing.four,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginTop: -Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lead: {
    fontSize: 16,
    fontWeight: '500',
  },
  gaps: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.five,
  },
  gap: {
    gap: 2,
  },
  gapValue: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  gapLabel: {
    fontSize: 12,
  },
});
