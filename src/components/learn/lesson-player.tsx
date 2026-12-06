import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseView } from '@/components/learn/exercise-views';
import { Text } from '@/components/text';
import { Button, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';
import {
  advanceQueue,
  answerReady,
  correctAnswerText,
  EXERCISE_KIND_LABELS,
  markExercise,
  queueFinished,
  queueProgress,
  startQueue,
  type Exercise,
  type ExerciseAnswer,
  type QueueState,
} from '@/lib/learn/engine';

/**
 * The full-screen lesson player, as on simplytk.com/learn: a teaching card, then one
 * exercise at a time with Check, a verdict above Continue, and every miss sent back to the
 * end of the lesson. The close button is the only way out and it asks first.
 */
export function LessonPlayer({
  title,
  teach,
  exercises,
  onFinish,
  onQuit,
}: {
  title: string;
  teach: { text: string; keyPoints: string[] } | null;
  exercises: Exercise[];
  onFinish: (log: QueueState['log'], seconds: number) => void;
  onQuit: () => void;
}) {
  const palette = usePalette();
  const byId = useMemo(() => new Map(exercises.map((exercise) => [exercise.id, exercise])), [exercises]);
  const [queue, setQueue] = useState<QueueState>(() => startQueue(exercises.map((exercise) => exercise.id)));
  const [stage, setStage] = useState<'teach' | 'play'>(teach ? 'teach' : 'play');
  const [answer, setAnswer] = useState<ExerciseAnswer | null>(null);
  const [checked, setChecked] = useState<{ correct: boolean } | null>(null);
  const [startedAt] = useState(() => Date.now());
  const finished = useRef(false);

  const current = queue.pending[0] ? byId.get(queue.pending[0]) : undefined;
  const progress = queueProgress(queue);
  const total = queue.done.length + new Set(queue.pending).size;
  const position = Math.min(queue.done.length + 1, total);
  const secondGo = !!current && queue.missed.includes(current.id) && queue.log.some((entry) => entry.exerciseId === current.id);

  useEffect(() => {
    if (stage === 'play' && queueFinished(queue) && !finished.current) {
      finished.current = true;
      onFinish(queue.log, Math.round((Date.now() - startedAt) / 1000));
    }
  }, [queue, stage, onFinish, startedAt]);

  const check = () => {
    if (!current || checked || !answerReady(current, answer)) return;
    const correct = markExercise(current, answer);
    if (correct) hapticCorrect();
    else hapticWrong();
    setChecked({ correct });
  };

  const next = () => {
    if (!current || !checked) return;
    setQueue(advanceQueue(queue, current.id, answer, checked.correct));
    setAnswer(null);
    setChecked(null);
  };

  const quit = () =>
    Alert.alert(
      'Quit this lesson?',
      `Progress is only saved when you finish. You are ${Math.round(progress * 100)}% through.`,
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Quit', style: 'destructive', onPress: onQuit },
      ],
    );

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quit lesson" hitSlop={12} onPress={quit} style={styles.close}>
            <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.textSecondary} size={18} />
          </Pressable>
          <View
            style={[styles.track, { backgroundColor: palette.raised }]}
            accessibilityRole="progressbar"
            accessibilityLabel="Lesson progress"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
            <View style={[styles.bar, { backgroundColor: palette.tint, width: `${progress * 100}%` }]} />
          </View>
          <Text style={[styles.count, Tabular, { color: palette.textSecondary }]}>
            {stage === 'teach' ? `${exercises.length} items` : `${position} / ${total}`}
          </Text>
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {stage === 'teach' && teach ? (
            <View style={styles.gap}>
              <Kicker>Learn</Kicker>
              <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                {title}
              </Text>
              <Text style={[styles.teach, { color: palette.textSecondary }]}>{teach.text}</Text>
              <View style={styles.points}>
                {teach.keyPoints.map((point) => (
                  <View key={point} style={styles.point}>
                    <Text style={[styles.teach, { color: palette.tint }]}>•</Text>
                    <Text style={[styles.teach, styles.flex, { color: palette.text }]}>{point}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {stage === 'play' && current ? (
            <View key={`${current.id}:${queue.log.length}`} style={styles.gap}>
              <View style={styles.kindRow}>
                <Kicker>{EXERCISE_KIND_LABELS[current.kind]}</Kicker>
                {secondGo ? <Kicker color={palette.warning}>Second go</Kicker> : null}
              </View>
              {current.kind !== 'fill' ? (
                <Text accessibilityRole="header" style={[styles.prompt, { color: palette.text }]}>
                  {current.prompt}
                </Text>
              ) : null}
              {'aside' in current && current.aside ? (
                <View style={[styles.aside, { backgroundColor: palette.raised }]}>
                  <Text style={[styles.asideText, { color: palette.text }]}>{current.aside}</Text>
                </View>
              ) : null}
              <View style={styles.exercise}>
                <ExerciseView
                  exercise={current}
                  answer={answer}
                  checked={checked !== null}
                  correct={checked?.correct}
                  onChange={setAnswer}
                  onSubmit={checked ? next : check}
                />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {stage === 'teach' ? <Button label="Start the exercises" onPress={() => setStage('play')} /> : null}
          {stage === 'play' && !checked ? (
            <Button label="Check" disabled={!current || !answerReady(current, answer)} onPress={check} />
          ) : null}
          {stage === 'play' && checked && current ? (
            <View style={styles.gap} accessibilityLiveRegion="polite">
              <ScrollView
                style={[styles.verdict, { backgroundColor: checked.correct ? palette.successSoft : palette.dangerSoft }]}
                contentContainerStyle={styles.verdictBody}>
                <Text style={[styles.verdictTitle, { color: checked.correct ? palette.success : palette.danger }]}>
                  {checked.correct ? 'Correct' : 'Incorrect'}
                </Text>
                {!checked.correct ? (
                  <Text style={[styles.verdictText, { color: palette.text }]}>
                    <Text style={{ color: palette.textSecondary }}>Answer: </Text>
                    {correctAnswerText(current)}
                  </Text>
                ) : null}
                {current.explanation ? (
                  <Text style={[styles.verdictText, { color: palette.textSecondary }]}>{current.explanation}</Text>
                ) : null}
                {!checked.correct ? (
                  <Text style={[styles.small, { color: palette.textSecondary }]}>It comes back at the end.</Text>
                ) : null}
              </ScrollView>
              <Button label="Continue" onPress={next} />
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -Spacing.two },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 2 },
  count: { minWidth: 56, textAlign: 'right', fontSize: 12 },
  body: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.five, flexGrow: 1, justifyContent: 'center' },
  gap: { gap: Spacing.three },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  teach: { fontSize: 16, lineHeight: 24 },
  points: { gap: Spacing.two, marginTop: Spacing.two },
  point: { flexDirection: 'row', gap: Spacing.two },
  kindRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  prompt: { fontSize: 22, lineHeight: 30, fontWeight: '600', letterSpacing: -0.3 },
  aside: { borderRadius: Radius.small, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  asideText: { fontSize: 14, lineHeight: 21, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  exercise: { marginTop: Spacing.four },
  footer: { paddingHorizontal: Spacing.four, paddingTop: Spacing.three, paddingBottom: Spacing.three },
  verdict: { borderRadius: Radius.small, maxHeight: 240 },
  verdictBody: { padding: Spacing.four, gap: Spacing.one },
  verdictTitle: { fontSize: 15, fontWeight: '700' },
  verdictText: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, marginTop: Spacing.one },
});
