import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { ExerciseView } from '@/components/tools/learn-exercises';
import { Button, Card, Kicker, Loading } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import {
  accuracy,
  advanceQueue,
  answerReady,
  correctAnswerText,
  EXERCISE_KIND_LABELS,
  finishHeadline,
  formatDuration,
  isRetry,
  logForSite,
  markExercise,
  outcomeFromLog,
  queueFinished,
  queuePosition,
  queueProgress,
  startQueue,
  type Exercise,
  type ExerciseAnswer,
  type LessonOutcome,
  type LogEntry,
  type QueueState,
  xpFor,
} from '@/lib/learn';
import type { LearnAnswer, LearnResult } from '@/lib/learn-api';

export type Finished = {
  xp: number;
  outcome: LessonOutcome;
  missed: Exercise[];
  saveError: string | null;
};

/**
 * Saves a finished lesson or review and keeps what the finish screen shows. The site marks
 * the answers again and its XP and outcome win; when the save fails the phone's own count
 * shows, with the reason and a retry that sends the same answers.
 */
export function useLearnFinish(
  exercises: Exercise[],
  review: boolean,
  save: (seconds: number, log: LearnAnswer[]) => Promise<LearnResult>,
) {
  const [finished, setFinished] = useState<Finished | null>(null);
  const [saving, setSaving] = useState(false);
  const last = useRef<{ log: LogEntry[]; seconds: number } | null>(null);
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  });

  const run = useCallback(async () => {
    const attempt = last.current;
    if (!attempt) return;
    const outcome = outcomeFromLog(attempt.log, exercises.length, attempt.seconds);
    const missedIds = new Set(attempt.log.filter((entry) => !entry.correct).map((entry) => entry.exerciseId));
    const missed = exercises.filter((exercise) => missedIds.has(exercise.id));
    setSaving(true);
    try {
      const result = await latestSave.current(attempt.seconds, logForSite(attempt.log));
      setFinished({ xp: result.xp, outcome: result.outcome, missed, saveError: null });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setFinished({
        xp: xpFor(outcome, review),
        outcome,
        missed,
        saveError: `${review ? 'This review' : 'This lesson'} was not saved. ${reason}`,
      });
    } finally {
      setSaving(false);
    }
  }, [exercises, review]);

  const finish = useCallback(
    (log: LogEntry[], seconds: number) => {
      last.current = { log, seconds };
      void run();
    },
    [run],
  );

  return { finished, saving, finish, retry: () => void run() };
}

/** A full-screen page with only a close button: loading, saving or a message. */
export function PlayerFrame({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const palette = usePalette();
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: palette.background }]}>
      <View style={styles.bar}>
        <CloseButton label="Close" onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
    </SafeAreaView>
  );
}

/** Saving a finished run. */
export function Saving() {
  const palette = usePalette();
  return (
    <View style={styles.block}>
      <Loading />
      <Text style={[styles.verdictText, styles.centred, { color: palette.textSecondary }]}>Saving your answers</Text>
    </View>
  );
}

/**
 * The full-screen lesson player from simplytk.com/learn: a teaching card, then one exercise
 * at a time with Check, a verdict above Continue, and a miss sent back to the end of the
 * lesson. The close button is the only way out and asks first. The parent decides what
 * happens with the log.
 */
export function LessonPlayer({
  title,
  teach,
  exercises,
  onFinish,
  onQuit,
}: {
  title: string;
  /** Shown before the first exercise; null for a review. */
  teach: { text: string; keyPoints: string[] } | null;
  exercises: Exercise[];
  onFinish: (log: LogEntry[], seconds: number) => void;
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
  const scroll = useRef<ScrollViewInstance>(null);

  const current = queue.pending[0] ? byId.get(queue.pending[0]) : undefined;
  const progress = queueProgress(queue);
  const { position, total } = queuePosition(queue);

  useEffect(() => {
    if (stage === 'play' && queueFinished(queue) && !finished.current) {
      finished.current = true;
      hapticFinished();
      onFinish(queue.log, Math.round((Date.now() - startedAt) / 1000));
    }
  }, [queue, stage, onFinish, startedAt]);

  const check = () => {
    if (!current || checked || !answerReady(current, answer)) return;
    const correct = markExercise(current, answer);
    if (correct) hapticCorrect();
    else hapticWrong();
    setChecked({ correct });
    AccessibilityInfo.announceForAccessibility(correct ? 'Correct' : `Incorrect. Answer: ${correctAnswerText(current)}`);
    // The verdict sits in the footer; keep the end of a long exercise in view above it.
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };

  const next = () => {
    if (!current || !checked) return;
    setQueue(advanceQueue(queue, current.id, answer, checked.correct));
    setAnswer(null);
    setChecked(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const quit = useCallback(() => {
    Alert.alert('Quit this lesson?', `Progress is only saved when you finish. You are ${Math.round(progress * 100)}% through.`, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: onQuit },
    ]);
  }, [progress, onQuit]);

  // Android's back button asks first too, as the close button does.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      quit();
      return true;
    });
    return () => subscription.remove();
  }, [quit]);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.bar}>
          <CloseButton label="Quit lesson" onPress={quit} />
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Lesson progress"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            style={[styles.track, { backgroundColor: palette.raised }]}>
            <View style={[styles.trackFill, { backgroundColor: palette.tint, width: `${progress * 100}%` }]} />
          </View>
          <Text style={[styles.counter, Tabular, { color: palette.textSecondary }]}>
            {stage === 'teach' ? `${exercises.length} items` : `${position} / ${total}`}
          </Text>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          {stage === 'teach' && teach ? (
            <View style={styles.block}>
              <Kicker>Learn</Kicker>
              <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                {title}
              </Text>
              <Text style={[styles.teach, { color: palette.textSecondary }]}>{teach.text}</Text>
              <View style={styles.points}>
                {teach.keyPoints.map((point) => (
                  <View key={point} style={styles.point}>
                    <View style={[styles.dot, { backgroundColor: palette.tint }]} />
                    <Text style={[styles.pointText, { color: palette.text }]}>{point}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {stage === 'play' && current ? (
            <View key={`${current.id}:${queue.log.length}`} style={styles.block}>
              <View style={styles.kickerRow}>
                <Kicker>{EXERCISE_KIND_LABELS[current.kind]}</Kicker>
                {isRetry(queue) ? <Text style={[styles.retry, { color: palette.warning }]}>Second go</Text> : null}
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
          {stage === 'play' && current && !checked ? (
            <Button label="Check" disabled={!answerReady(current, answer)} onPress={check} />
          ) : null}
          {stage === 'play' && current && checked ? (
            <>
              <Verdict exercise={current} correct={checked.correct} />
              <Button label="Continue" onPress={next} />
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Verdict({ exercise, correct }: { exercise: Exercise; correct: boolean }) {
  const palette = usePalette();
  const color = correct ? palette.success : palette.danger;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.verdict, { backgroundColor: correct ? palette.successSoft : palette.dangerSoft }]}>
      <ScrollView style={styles.verdictScroll} contentContainerStyle={styles.verdictBody} nestedScrollEnabled>
        <View style={styles.verdictHead}>
          <SymbolView
            name={correct ? { ios: 'checkmark', android: 'check', web: 'check' } : { ios: 'xmark', android: 'close', web: 'close' }}
            tintColor={color}
            size={15}
            weight="bold"
          />
          <Text style={[styles.verdictTitle, { color }]}>{correct ? 'Correct' : 'Incorrect'}</Text>
        </View>
        {!correct ? (
          <Text style={[styles.verdictAnswer, { color: palette.text }]}>
            <Text style={{ color: palette.textSecondary }}>Answer: </Text>
            {correctAnswerText(exercise)}
          </Text>
        ) : null}
        {exercise.explanation ? (
          <Text style={[styles.verdictText, { color: palette.textSecondary }]}>{exercise.explanation}</Text>
        ) : null}
        {!correct ? <Text style={[styles.verdictNote, { color: palette.textSecondary }]}>It comes back at the end.</Text> : null}
      </ScrollView>
    </View>
  );
}

function CloseButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={12} onPress={onPress} style={styles.close}>
      <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.textSecondary} size={20} />
    </Pressable>
  );
}

/**
 * The end of a lesson or review: XP, first-time accuracy and time, then each miss with its
 * answer and explanation, because the correction is the part worth reading twice.
 */
export function LessonFinish({
  title,
  review,
  xp,
  outcome,
  missed,
  saveError,
  saving,
  onRetrySave,
  nextLessonId,
  trackId,
}: {
  title: string;
  review: boolean;
  xp: number;
  outcome: LessonOutcome;
  missed: Exercise[];
  saveError: string | null;
  saving: boolean;
  onRetrySave: () => void;
  nextLessonId: string | null;
  trackId: string;
}) {
  const palette = usePalette();
  const pct = Math.round(accuracy(outcome) * 100);
  const backToPath = () => router.dismissTo({ pathname: '/learn', params: { track: trackId } });
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.finish}>
        <View style={styles.block}>
          <Kicker>{review ? 'Review' : title}</Kicker>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
            {finishHeadline(outcome)}
          </Text>
          {saveError ? <Text style={[styles.error, { color: palette.danger }]}>{saveError}</Text> : null}
        </View>

        <Card style={styles.stats}>
          <StatRow label="XP" value={`+${xp}`} color={palette.tint} />
          <StatRow label="First time right" value={`${pct}% (${outcome.firstTimeRight}/${outcome.total})`} />
          <StatRow label="Time" value={formatDuration(outcome.seconds)} />
        </Card>

        {saveError ? <Button variant="secondary" label="Try saving again" busy={saving} onPress={onRetrySave} /> : null}

        {missed.length ? (
          <View style={styles.missed}>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Worth a second look
            </Text>
            {missed.map((exercise) => (
              <Card key={exercise.id} style={styles.missedCard}>
                <Text style={[styles.missedPrompt, { color: palette.text }]}>{exercise.prompt.replace('___', '____')}</Text>
                <Text style={[styles.missedAnswer, { color: palette.success }]}>{correctAnswerText(exercise)}</Text>
                {exercise.explanation ? (
                  <Text style={[styles.verdictText, { color: palette.textSecondary }]}>{exercise.explanation}</Text>
                ) : null}
              </Card>
            ))}
          </View>
        ) : null}

        <View style={styles.actions}>
          {nextLessonId && !saveError ? (
            <Button
              label="Next lesson"
              onPress={() => router.replace({ pathname: '/learn/lesson/[lessonId]', params: { lessonId: nextLessonId } })}
            />
          ) : null}
          <Button variant={nextLessonId && !saveError ? 'secondary' : 'primary'} label="Back to the path" onPress={backToPath} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  const palette = usePalette();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.statRow}>
      <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text style={[styles.statValue, Tabular, { color: color ?? palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  close: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
  },
  counter: {
    minWidth: 56,
    textAlign: 'right',
    fontSize: 13,
  },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  block: {
    gap: Spacing.three,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  teach: {
    fontSize: 16,
    lineHeight: 24,
  },
  points: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  point: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 9,
  },
  pointText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 23,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  retry: {
    fontSize: 13,
    fontWeight: '600',
  },
  prompt: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  aside: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  asideText: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  exercise: {
    marginTop: Spacing.four,
  },
  footer: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  verdict: {
    borderRadius: Radius.small,
    overflow: 'hidden',
  },
  verdictScroll: {
    maxHeight: 220,
  },
  verdictBody: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.one,
  },
  verdictHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  verdictTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  verdictAnswer: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  verdictText: {
    fontSize: 14,
    lineHeight: 20,
  },
  verdictNote: {
    fontSize: 12,
    marginTop: 2,
  },
  finish: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    gap: Spacing.five,
  },
  centred: {
    textAlign: 'center',
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
  stats: {
    gap: Spacing.two,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.four,
  },
  statLabel: {
    fontSize: 15,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  missed: {
    gap: Spacing.three,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  missedCard: {
    gap: Spacing.two,
  },
  missedPrompt: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  missedAnswer: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  actions: {
    marginTop: 'auto',
    gap: Spacing.three,
  },
});
