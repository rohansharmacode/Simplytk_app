import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LessonFinish } from '@/components/learn/lesson-finish';
import { LessonPlayer } from '@/components/learn/lesson-player';
import { Text } from '@/components/text';
import { Button, Kicker } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLearnSync } from '@/hooks/use-learn-sync';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import { isTrackId, trackBank, trackOfLesson } from '@/lib/learn';
import {
  buildReview,
  dueLessons,
  hashSeed,
  outcomeFromLog,
  seededRandom,
  xpFor,
  type Exercise,
  type LessonOutcome,
  type QueueState,
} from '@/lib/learn/engine';
import { completeReview } from '@/lib/learn/record';
import { readLearn, writeLearn } from '@/lib/learn/store';
import { REVIEW_GAPS } from '@/lib/learn/wording';
import { getSession } from '@/lib/session';

type Finished = { xp: number; outcome: LessonOutcome; missed: Exercise[]; saveError: string | null };

/** A spaced review of a track's due lessons, as simplytk.com/learn/review/<track>. */
export default function ReviewScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ trackId: string }>();
  const trackId = isTrackId(params.trackId) ? params.trackId : 'ib';
  const [finished, setFinished] = useState<Finished | null>(null);
  const { line: siteLine, sync: syncToSite } = useLearnSync();

  // Drawn once per visit, seeded by the day and the student as on the site.
  const review = useMemo(() => {
    const bank = trackBank(trackId);
    const due = dueLessons(
      readLearn().progress.filter((row) => trackOfLesson(row.lessonId) === trackId),
      new Date(),
    );
    const seed = hashSeed(`${getSession()?.user.id ?? ''}:${new Date().toISOString().slice(0, 10)}`);
    const drawn = buildReview(due, bank.lessons, seededRandom(seed));
    const exercises = drawn.exerciseIds
      .map((id) => bank.exercises.get(id))
      .filter((exercise): exercise is Exercise => !!exercise);
    return { exercises, bank };
  }, [trackId]);

  const onFinish = useCallback(
    (log: QueueState['log'], seconds: number) => {
      const missedIds = new Set(log.filter((entry) => !entry.correct).map((entry) => entry.exerciseId));
      const missed = review.exercises.filter((exercise) => missedIds.has(exercise.id));
      hapticFinished();
      // The account's copy, marked again by the site; the phone's copy below either way.
      syncToSite({ track: trackId }, log, seconds);
      try {
        const result = completeReview(
          readLearn(),
          trackId,
          review.bank.lessonOfExercise,
          review.bank.exercises,
          trackOfLesson,
          log,
          seconds,
        );
        writeLearn(result.data);
        setFinished({ xp: result.xp, outcome: result.outcome, missed, saveError: null });
      } catch (error) {
        const outcome = outcomeFromLog(log, review.exercises.length, seconds);
        setFinished({
          xp: xpFor(outcome, true),
          outcome,
          missed,
          saveError: error instanceof Error ? error.message : 'Could not save this review.',
        });
      }
    },
    [review, trackId, syncToSite],
  );

  const toPath = () => router.dismissTo({ pathname: '/learn', params: { track: trackId } });

  if (finished) {
    return (
      <LessonFinish
        title="Review"
        xp={finished.xp}
        outcome={finished.outcome}
        missed={finished.missed}
        review
        saveError={finished.saveError}
        siteLine={siteLine}
        onNext={null}
        onPath={toPath}
      />
    );
  }

  if (review.exercises.length > 0) {
    return <LessonPlayer title="Review" teach={null} exercises={review.exercises} onFinish={onFinish} onQuit={toPath} />;
  }

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: palette.background }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={toPath} style={styles.close}>
        <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.textSecondary} size={20} />
      </Pressable>
      <View style={styles.body}>
        <Kicker>Learn technicals</Kicker>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
          Review
        </Text>
        <View style={styles.row}>
          <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor={palette.success} size={20} />
          <Text style={[styles.nothing, { color: palette.text }]}>Nothing due on this track</Text>
        </View>
        <View style={styles.gaps} accessible accessibilityLabel="Lessons come back after a day, three days, a week, then longer">
          {REVIEW_GAPS.map((gap) => (
            <View key={gap.value}>
              <Text style={[styles.gapValue, Tabular, { color: palette.text }]}>{gap.value}</Text>
              <Text style={[styles.gapLabel, { color: palette.textSecondary }]}>{gap.label}</Text>
            </View>
          ))}
        </View>
        <Button label="Back to the path" onPress={toPath} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: Spacing.four },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, justifyContent: 'center', gap: Spacing.four },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nothing: { fontSize: 16, fontWeight: '500' },
  gaps: { flexDirection: 'row', gap: Spacing.five, alignItems: 'flex-end' },
  gapValue: { fontSize: 24, fontWeight: '700' },
  gapLabel: { fontSize: 12 },
});
