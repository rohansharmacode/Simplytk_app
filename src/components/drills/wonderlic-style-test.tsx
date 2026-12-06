import { useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Switch, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { departureText, examFromSearch, examGapText, type DistractionEvent } from '@/lib/drills/site/exam-conditions';
import {
  WONDERLIC,
  answerSprint,
  appStateDeparture,
  bestCorrect,
  departureCount,
  departuresLabel,
  newSprintPaper,
  reviewLine,
  sprintBestVariant,
  sprintClock,
  sprintFinished,
  sprintOutcome,
  startSprintRun,
  type SprintOutcome,
  type SprintRun,
} from '@/lib/drills/wonderlic-style-test';
import { hapticFinished } from '@/lib/haptics';

const SLUG = 'wonderlic-style-test';

type Phase = 'setup' | 'playing' | 'finished';

/** Whole seconds since `since`, a Date.now() time. */
function secondsSince(since: number) {
  return Math.round((Date.now() - since) / 1000);
}

/** Whether the paper started at `startedAt` has run out of time. */
function timeIsUp(startedAt: number) {
  return Date.now() >= startedAt + WONDERLIC.seconds * 1000;
}

type Finished = SprintOutcome & {
  exam: boolean;
  departures: number;
  newBest: boolean;
  /** The best right answers for this kind of run (exam or ordinary), this one included. */
  best: number | null;
  gap: string | null;
};

/**
 * Fifty questions in twelve minutes, about fourteen seconds each, so almost nobody
 * finishes. Skip, but no going back: the review at the end is where the learning is.
 */
export function WonderlicStyleTestDrill() {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const insets = useSafeAreaInsets();
  // ?exam=1 starts with exam conditions on, as the site's firm preset links do.
  const params = useLocalSearchParams<{ exam?: string }>();
  const [examOn, setExamOn] = useState(() => examFromSearch(params));
  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'playing');
  const [run, setRun] = useState<SprintRun>(() => startSprintRun([]));
  const [secondsLeft, setSecondsLeft] = useState<number>(WONDERLIC.seconds);
  const [departures, setDepartures] = useState(0);
  const [result, setResult] = useState<Finished | null>(null);
  const startedAt = useRef(0);
  // Set when a run ends, so a second tap on the last question (or the clock in the same
  // moment) can't finish it twice.
  const over = useRef(false);
  // Whether the run on screen is under exam conditions (the switch can change after it ends).
  const [examRun, setExamRun] = useState(false);
  const events = useRef<DistractionEvent[]>([]);
  const scroll = useRef<ScrollViewInstance>(null);
  const variant = sprintBestVariant(examOn);
  const best = bestCorrect(getBestScore(SLUG, variant));

  const start = () => {
    setExamRun(examOn);
    events.current = [];
    over.current = false;
    startedAt.current = Date.now();
    setDepartures(0);
    setRun(startSprintRun(newSprintPaper()));
    setSecondsLeft(WONDERLIC.seconds);
    setResult(null);
    setPhase('playing');
  };

  const finish = (finalRun: SprintRun, secondsUsed: number) => {
    if (over.current) return;
    over.current = true;
    const exam = examRun;
    const outcome = sprintOutcome(finalRun, secondsUsed);
    const own = sprintBestVariant(exam);
    const newBest = outcome.correct > 0 && recordScore(SLUG, own, outcome.packed);
    const examBest = bestCorrect(getBestScore(SLUG, 'exam'));
    const openBest = bestCorrect(getBestScore(SLUG, 'open'));
    setResult({
      ...outcome,
      exam,
      departures: departureCount(events.current),
      newBest,
      best: exam ? examBest : openBest,
      gap: exam ? examGapText({ examBest, openBest, examRuns: 0, openRuns: 0 }) : null,
    });
    hapticFinished();
    setPhase('finished');
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const timeUp = useEffectEvent(() => {
    if (phase === 'playing') finish(run, WONDERLIC.seconds);
  });

  useEffect(() => {
    if (phase !== 'playing') return;
    const endsAt = startedAt.current + WONDERLIC.seconds * 1000;
    const timer = setInterval(() => {
      const left = (endsAt - Date.now()) / 1000;
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  // Exam conditions: every time the app leaves the foreground is logged.
  useEffect(() => {
    if (phase !== 'playing' || !examRun) return;
    const subscription = AppState.addEventListener('change', (next) => {
      const event = appStateDeparture(next, Date.now() - startedAt.current);
      if (!event) return;
      events.current = [...events.current, event];
      setDepartures(departureCount(events.current));
    });
    return () => subscription.remove();
  }, [phase, examRun]);

  const answer = (choice: number | null) => {
    // An answer after 12:00 but before the next clock tick does not count.
    if (phase !== 'playing' || over.current || timeIsUp(startedAt.current)) return;
    const next = answerSprint(run, choice);
    // Kept even on the last question, so the review shows that answer too.
    setRun(next);
    if (sprintFinished(next)) {
      finish(next, secondsSince(startedAt.current));
      return;
    }
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  if (phase === 'playing') {
    const item = run.items[run.index];
    const low = secondsLeft <= WONDERLIC.lowAt;
    return (
      <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
        <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          <Text style={[styles.count, { color: palette.textSecondary }]}>
            {run.index + 1}/{run.items.length}
          </Text>
          <Text
            style={[styles.clock, { color: low ? palette.danger : palette.text }]}
            accessibilityLabel={`Time left ${sprintClock(secondsLeft)}`}>
            {sprintClock(secondsLeft)}
          </Text>
        </View>
        <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={[styles.board, { paddingBottom: Spacing.six + insets.bottom }]}>
          {examRun ? (
            <View style={styles.banner} accessibilityLiveRegion="polite">
              <Text style={[styles.note, { color: departures > 0 ? palette.warning : palette.textSecondary }]}>
                Exam conditions
              </Text>
              <Text
                style={[styles.note, styles.strong, { color: departures > 0 ? palette.warning : palette.textSecondary }]}>
                {departuresLabel(departures)}
              </Text>
            </View>
          ) : null}
          {item ? (
            <>
              <Text style={[styles.question, { color: palette.text }]} accessibilityRole="header">
                {item.prompt}
              </Text>
              <View style={styles.options}>
                {item.options.map((option, choice) => (
                  <Pressable
                    key={`${run.index}-${option}`}
                    accessibilityRole="button"
                    onPress={() => answer(choice)}
                    style={({ pressed }) => [
                      styles.option,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                      pressed && { backgroundColor: palette.tintSoft, transform: [{ scale: 0.97 }] },
                    ]}>
                    <Text style={[styles.optionLabel, { color: palette.text }]}>{option}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => answer(null)}
                hitSlop={12}
                style={({ pressed }) => [styles.skip, pressed && { opacity: 0.6 }]}>
                <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>Skip</Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'finished' && result ? (
        <View style={[styles.card, styles.result, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>SCORE</Text>
          <View style={styles.scoreRow}>
            <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${result.correct}`}>
              {result.correct}
            </Text>
            <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{run.items.length}</Text>
          </View>
          <Text style={[styles.note, styles.centred, { color: palette.textSecondary }]}>
            Reached {result.answered} in {sprintClock(WONDERLIC.seconds)}. Average is about {WONDERLIC.average}.
          </Text>
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest
              ? 'New personal best'
              : result.best !== null
                ? `Your best: ${result.best}/${WONDERLIC.questions}`
                : 'No score this time'}
          </Text>
          {result.exam ? (
            <View style={styles.examResult}>
              <Text style={[styles.body, styles.strong, { color: palette.text }]}>Exam conditions</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{departureText(result.departures)}</Text>
              {result.gap ? <Text style={[styles.note, { color: palette.textSecondary }]}>{result.gap}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>
            {WONDERLIC.questions} mixed questions in {WONDERLIC.seconds / 60} minutes. Skip, but no going back.
          </Text>
          {[
            'Verbal, numerical, logical and spatial, getting harder as you go.',
            'Fourteen seconds a question is not enough to be careful: an average score is about 20.',
            'Every question is explained at the end.',
          ].map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.card, styles.toggle, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.flex}>
          <Text style={[styles.body, styles.strong, { color: palette.text }]}>Exam conditions</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            No pause, and every time you leave the app is logged.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Exam conditions"
          value={examOn}
          onValueChange={setExamOn}
          trackColor={{ true: palette.tint, false: palette.raised }}
        />
      </View>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {best !== null
          ? `Your best${examOn ? ' under exam conditions' : ''}: ${best}/${WONDERLIC.questions}`
          : examOn
            ? 'No score under exam conditions yet'
            : 'No score yet'}
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={start}
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: palette.tint },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.startLabel, { color: palette.onTint }]}>{phase === 'finished' ? 'Again' : 'Start'}</Text>
      </Pressable>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>

      {phase === 'finished' && result ? (
        <View style={[styles.card, styles.review, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
            Answers
          </Text>
          {run.items.map((item, i) => {
            const line = reviewLine(item, run.picks[i]);
            return (
              <View key={item.id} style={styles.reviewItem}>
                <Text style={[styles.reviewPrompt, { color: palette.text }]}>
                  {i + 1}. {item.prompt}
                </Text>
                <Text style={[styles.note, { color: line.right ? palette.success : palette.textSecondary }]}>
                  {line.text}
                </Text>
                <Text style={[styles.small, { color: palette.textSecondary }]}>{item.explanation}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  board: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  intro: {
    gap: Spacing.two,
  },
  rule: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  small: {
    fontSize: 12,
    lineHeight: 17,
  },
  centred: {
    textAlign: 'center',
  },
  card: {
    padding: Spacing.five,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  result: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  outOf: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  examResult: {
    alignSelf: 'stretch',
    marginTop: Spacing.three,
    gap: Spacing.one,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  start: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    borderRadius: Radius.pill,
  },
  startLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  count: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 24,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  question: {
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '500',
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  skip: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  review: {
    gap: Spacing.five,
  },
  reviewItem: {
    gap: Spacing.one,
  },
  reviewPrompt: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
});
