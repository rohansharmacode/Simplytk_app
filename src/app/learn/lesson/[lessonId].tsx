import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LessonFinish } from '@/components/learn/lesson-finish';
import { LessonPlayer } from '@/components/learn/lesson-player';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLearnSync } from '@/hooks/use-learn-sync';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import { findLesson, nextLessonId, trackOfLesson } from '@/lib/learn';
import { outcomeFromLog, xpFor, type Exercise, type LessonOutcome, type QueueState } from '@/lib/learn/engine';
import { completeLesson } from '@/lib/learn/record';
import { readLearn, writeLearn } from '@/lib/learn/store';

type Finished = { xp: number; outcome: LessonOutcome; missed: Exercise[]; saveError: string | null };

/** One lesson of the path, full screen, as simplytk.com/learn/lesson/<id>. */
export default function LessonScreen() {
  const palette = usePalette();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const lesson = findLesson(lessonId ?? '');
  const trackId = trackOfLesson(lessonId ?? '') ?? 'ib';
  const [finished, setFinished] = useState<Finished | null>(null);
  const { line: siteLine, sync: syncToSite } = useLearnSync();

  const onFinish = useCallback(
    (log: QueueState['log'], seconds: number) => {
      if (!lesson) return;
      const missedIds = new Set(log.filter((entry) => !entry.correct).map((entry) => entry.exerciseId));
      const missed = lesson.exercises.filter((exercise) => missedIds.has(exercise.id));
      hapticFinished();
      // The account's copy, marked again by the site; the phone's copy below either way.
      syncToSite({ lessonId: lesson.id }, log, seconds);
      try {
        const result = completeLesson(readLearn(), lesson, trackId, log, seconds);
        writeLearn(result.data);
        setFinished({ xp: result.xp, outcome: result.outcome, missed, saveError: null });
      } catch (error) {
        const outcome = outcomeFromLog(log, lesson.exercises.length, seconds);
        setFinished({
          xp: xpFor(outcome),
          outcome,
          missed,
          saveError: error instanceof Error ? error.message : 'Could not save this lesson.',
        });
      }
    },
    [lesson, trackId, syncToSite],
  );

  const toPath = () => router.dismissTo({ pathname: '/learn', params: { track: trackId } });

  if (!lesson) {
    return (
      <SafeAreaView style={[styles.missing, { backgroundColor: palette.background }]}>
        <View style={styles.gap}>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
            That lesson does not exist
          </Text>
          <Button label="Back to the path" onPress={() => router.replace('/learn')} />
        </View>
      </SafeAreaView>
    );
  }

  if (finished) {
    const next = nextLessonId(lesson.id);
    return (
      <LessonFinish
        title={lesson.title}
        xp={finished.xp}
        outcome={finished.outcome}
        missed={finished.missed}
        review={false}
        saveError={finished.saveError}
        siteLine={siteLine}
        onNext={next ? () => router.replace({ pathname: '/learn/lesson/[lessonId]', params: { lessonId: next } }) : null}
        onPath={toPath}
      />
    );
  }

  return (
    <LessonPlayer
      key={lesson.id}
      title={lesson.title}
      teach={{ text: lesson.teach, keyPoints: lesson.keyPoints }}
      exercises={lesson.exercises}
      onFinish={onFinish}
      onQuit={toPath}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, padding: Spacing.four, justifyContent: 'center' },
  gap: { gap: Spacing.four },
  title: { fontSize: 24, fontWeight: '700' },
});
