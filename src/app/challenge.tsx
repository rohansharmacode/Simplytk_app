import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { SafeAreaView } from 'react-native-safe-area-context';

import { LOAD_ERROR_TEXT } from '@/components/load-state';
import { Rep } from '@/components/mascot/rep';
import { CountUpText, SettleIn } from '@/components/motion';
import { NumberPad, type PadKey } from '@/components/number-pad';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Loading } from '@/components/ui';
import { Moment, MonoFont, Press, Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import {
  answerText,
  applyKey,
  createRecorder,
  formatDuration,
  inputModeFor,
  isCorrect,
  promptFor,
  SKIP,
} from '@/lib/daily/answers';
import { refreshDaily } from '@/lib/daily/store';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { dailyDoneCue, RepSize } from '@/lib/mascot';
import {
  getDaily,
  SiteApiError,
  SiteApiMissing,
  submitDaily,
  type AnswerEvent,
  type DailyProblem,
  type DailyResult,
} from '@/lib/site-api';

/**
 * How long the right/wrong flash shows before the next question. Short on purpose: the clock
 * runs through it, so a longer look at the right answer would cost the student time. The full
 * answers are in the review under the result.
 */
const FEEDBACK_MS = 280;

const ease = Easing.out(Easing.cubic);
const step = (to: number, duration: number) => withTiming(to, { duration, easing: ease, reduceMotion: ReduceMotion.System });

type Phase =
  | { kind: 'loading' }
  | { kind: 'unavailable'; reason: string; web: boolean; retry: boolean }
  | { kind: 'playing'; sessionId: string; problems: DailyProblem[]; number: number }
  | { kind: 'submitting'; problems: DailyProblem[] }
  | {
      kind: 'unsaved';
      reason: string;
      sessionId: string;
      problems: DailyProblem[];
      number: number;
      events: AnswerEvent[];
    }
  | { kind: 'done'; result: DailyResult; problems: DailyProblem[]; number: number };

/**
 * Today's daily challenge, full screen: the same questions as simplytk.com/daily, a clock
 * counting up, and the score posted to the same leaderboard. The site marks the run.
 */
export default function ChallengeScreen() {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  // Back mid-run, while the score is sending, or with answers not yet saved, asks first.
  useLeaveGuard(
    phase.kind === 'playing' || phase.kind === 'submitting' || phase.kind === 'unsaved',
    undefined,
    phase.kind === 'unsaved'
      ? { title: 'Leave the challenge?', message: 'Your answers so far are not saved.' }
      : { title: 'Leave the challenge?', message: 'This run will not count.' },
  );

  // Try again bumps this, which asks for today's challenge once more.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    getDaily()
      .then((state) => {
        if (!live) return;
        if (state.result) {
          setPhase({ kind: 'done', result: state.result, problems: state.problems ?? [], number: state.number });
        } else if (state.sessionId && state.problems?.length) {
          setPhase({ kind: 'playing', sessionId: state.sessionId, problems: state.problems, number: state.number });
        } else {
          setPhase({
            kind: 'unavailable',
            reason: 'Today’s challenge is not ready yet. Try again in a minute.',
            web: false,
            retry: true,
          });
        }
      })
      .catch((error) => {
        if (!live) return;
        const missing = error instanceof SiteApiMissing;
        setPhase({
          kind: 'unavailable',
          web: missing,
          retry: !missing,
          // The raw error ("Network request failed") means nothing to a student.
          reason: missing
            ? 'The app can’t load the daily challenge right now. Try again in a minute, or warm up with a drill.'
            : LOAD_ERROR_TEXT,
        });
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  async function finish(sessionId: string, problems: DailyProblem[], number: number, events: AnswerEvent[]) {
    setPhase({ kind: 'submitting', problems });
    try {
      const result = await submitDaily(sessionId, events);
      hapticFinished();
      setPhase({ kind: 'done', result, problems, number });
      void refreshDaily();
    } catch (error) {
      // The site answered but refused: the run may be saved already (a retry after a lost
      // reply), so today's state says. Its own words beat "check your connection".
      if (error instanceof SiteApiError) {
        const state = await getDaily().catch(() => null);
        if (state?.result) {
          setPhase({ kind: 'done', result: state.result, problems: state.problems ?? problems, number: state.number });
          void refreshDaily();
          return;
        }
      }
      // Keep the answers, so a dropped connection at the end doesn't cost the run.
      setPhase({
        kind: 'unsaved',
        reason:
          error instanceof SiteApiError
            ? `Your run could not be saved: ${error.message}`
            : 'Your run could not be saved. Check your connection and try again.',
        sessionId,
        problems,
        number,
        events,
      });
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      {/* One column on an iPad, so the keypad and choices keep a phone's reach. */}
      <View style={styles.column}>
        {phase.kind === 'playing' ? (
          <Run
            problems={phase.problems}
            number={phase.number}
            onFinish={(events) => void finish(phase.sessionId, phase.problems, phase.number, events)}
          />
        ) : (
          <View style={styles.page}>
            <CloseButton onPress={() => router.back()} />
            {phase.kind === 'loading' || phase.kind === 'submitting' ? <Loading /> : null}
            {phase.kind === 'unavailable' ? (
              <View style={styles.message}>
                <Text style={[styles.messageText, { color: palette.text }]}>{phase.reason}</Text>
                {phase.retry ? (
                  <Button
                    label="Try again"
                    onPress={() => {
                      setPhase({ kind: 'loading' });
                      setAttempt((n) => n + 1);
                    }}
                  />
                ) : null}
                {phase.web ? (
                  <Button
                    label="Practise a drill"
                    onPress={() => {
                      router.back();
                      router.push('/drills');
                    }}
                  />
                ) : null}
              </View>
            ) : null}
            {phase.kind === 'unsaved' ? (
              <View style={styles.message}>
                <Text style={[styles.messageText, { color: palette.text }]}>{phase.reason}</Text>
                <Button
                  label="Try again"
                  onPress={() => void finish(phase.sessionId, phase.problems, phase.number, phase.events)}
                />
              </View>
            ) : null}
            {phase.kind === 'done' ? <Finished result={phase.result} problems={phase.problems} number={phase.number} /> : null}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const palette = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      onPress={onPress}
      scaleTo={1}
      opacityTo={Press.dim}
      style={styles.close}>
      <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.textSecondary} size={20} />
    </PressableScale>
  );
}

function Run({
  problems,
  number,
  onFinish,
}: {
  problems: DailyProblem[];
  number: number;
  onFinish: (events: AnswerEvent[]) => void;
}) {
  const palette = usePalette();
  const [startedAt] = useState(() => Date.now());
  const recorder = useRef(createRecorder(startedAt)).current;
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [flash, setFlash] = useState<'c' | 'w' | null>(null);
  // The option tapped, so a wrong pick shows red next to the right one in green.
  const [picked, setPicked] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  // The progress fill eases to each new question; a wrong number nudges its box side to side.
  const progress = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    progress.set(step(index / problems.length, Moment.progressMs));
  }, [index, problems.length, progress]);
  const progressStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  // Set from an answer until the next question shows, so a double tap on Skip (which shows no
  // flash) can't record twice, and cleared on leaving so a pending answer can't submit the run.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );

  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - startedAt), 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  const problem = problems[index];
  const mode = inputModeFor(problem);
  const prompt = promptFor(problem);

  function answer(given: string) {
    if (flash || pending.current) return;
    recorder.record(given);
    const right = given !== SKIP && isCorrect(problem, given);
    if (given !== SKIP) {
      if (right) hapticCorrect();
      else {
        hapticWrong();
        if (mode.kind === 'number') {
          const d = Moment.shake;
          shake.set(withSequence(step(d, 50), step(-d, 50), step(d * 0.6, 50), step(0, 60)));
        }
      }
    }
    setFlash(given === SKIP ? null : right ? 'c' : 'w');
    setPicked(given === SKIP ? null : given);
    pending.current = setTimeout(
      () => {
        pending.current = null;
        setFlash(null);
        setPicked(null);
        setValue('');
        if (index + 1 >= problems.length) onFinish(recorder.events);
        else setIndex(index + 1);
      },
      given === SKIP ? 0 : FEEDBACK_MS,
    );
  }

  const flashColor = flash === 'c' ? palette.success : flash === 'w' ? palette.danger : palette.border;
  const flashFill = flash === 'c' ? palette.successSoft : flash === 'w' ? palette.dangerSoft : palette.surface;

  return (
    <View style={styles.run}>
      <View style={styles.bar}>
        {/* Back asks first, through the screen's leave guard. */}
        <CloseButton onPress={() => router.back()} />
        <Text style={[styles.counter, Tabular, { color: palette.textSecondary }]}>
          {index + 1}/{problems.length}
        </Text>
        <Text style={[styles.clock, { color: palette.text }]}>{formatDuration(elapsed)}</Text>
      </View>
      <View style={[styles.progress, { backgroundColor: palette.raised }]}>
        <Animated.View style={[styles.progressFill, { backgroundColor: palette.tint }, progressStyle]} />
      </View>

      {mode.kind === 'number' ? (
        <View style={styles.question}>
          <Kicker>{`Daily #${number} · ${prompt.kicker}`}</Kicker>
          <Text style={[styles.prompt, { color: palette.text }]}>{prompt.text}</Text>
        </View>
      ) : null}

      {mode.kind === 'number' ? (
        <View style={styles.answerArea}>
          <Animated.View style={[styles.answerBox, { backgroundColor: flashFill, borderColor: flashColor }, shakeStyle]}>
            {flash ? <Mark right={flash === 'c'} /> : null}
            <Text
              accessibilityLabel="Your answer"
              style={[
                styles.answerText,
                Tabular,
                { color: flash === 'w' ? palette.danger : value ? palette.text : palette.faint },
              ]}>
              {value || ' '}
            </Text>
          </Animated.View>
          <NumberPad
            fraction={mode.fraction}
            canSubmit={value !== '' && value !== '-' && !flash}
            onKey={(key: PadKey) => setValue((v) => applyKey(v, key, mode.fraction))}
            onEnter={() => answer(value)}
          />
          <SkipButton onPress={() => answer(SKIP)} />
        </View>
      ) : (
        // A long prompt (the deduction questions run to 200 characters) scrolls with its options
        // instead of pushing up over Close, the counter and the progress bar.
        <ScrollView style={styles.flex} contentContainerStyle={styles.choice}>
          <View style={[styles.question, styles.questionChoice]}>
            <Kicker>{`Daily #${number} · ${prompt.kicker}`}</Kicker>
            <Text style={[styles.prompt, styles.promptLong, { color: palette.text }]}>{prompt.text}</Text>
          </View>
          {mode.options.map((option) => {
            // Once answered, as on simplytk.com: the right option green, a wrong pick red, the
            // rest stepped back.
            const tone = !flash ? null : option === answerText(problem) ? 'right' : option === picked ? 'wrong' : 'other';
            return (
              <PressableScale
                key={option}
                accessibilityRole="button"
                accessibilityState={tone === 'right' || tone === 'wrong' ? { selected: true } : undefined}
                onPress={() => answer(option)}
                scaleTo={Press.cardScale}
                style={[
                  styles.option,
                  tone === 'right'
                    ? { backgroundColor: palette.successSoft, borderColor: palette.success }
                    : tone === 'wrong'
                      ? { backgroundColor: palette.dangerSoft, borderColor: palette.danger }
                      : { backgroundColor: palette.surface, borderColor: palette.border },
                  tone === 'other' && styles.optionDimmed,
                ]}>
                <Text
                  style={[
                    styles.optionText,
                    { color: tone === 'right' ? palette.success : tone === 'wrong' ? palette.danger : palette.text },
                  ]}>
                  {option}
                </Text>
                {tone === 'right' || tone === 'wrong' ? <Mark right={tone === 'right'} /> : null}
              </PressableScale>
            );
          })}
          <SkipButton onPress={() => answer(SKIP)} />
        </ScrollView>
      )}
    </View>
  );
}

/** A tick or a cross beside an answer, in its colour, while the answer shows. */
function Mark({ right }: { right: boolean }) {
  const palette = usePalette();
  return (
    <SymbolView
      name={
        right
          ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
          : { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }
      }
      tintColor={right ? palette.success : palette.danger}
      size={22}
      accessibilityLabel={right ? 'Right' : 'Wrong'}
    />
  );
}

function SkipButton({ onPress }: { onPress: () => void }) {
  const palette = usePalette();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} scaleTo={1} opacityTo={Press.dim} style={styles.skip} hitSlop={8}>
      <Text style={[styles.skipText, { color: palette.textSecondary }]}>Skip</Text>
    </PressableScale>
  );
}

function Finished({ result, problems, number }: { result: DailyResult; problems: DailyProblem[]; number: number }) {
  const palette = usePalette();
  const cheer = dailyDoneCue(result.score, result.total);
  return (
    <ScrollView contentContainerStyle={styles.finished}>
      {/* Rep cheers beside the score, the line under it says how the set went. */}
      <View style={styles.finishedHead}>
        <View style={styles.finishedScore}>
          <Kicker>{`Daily #${number} · done`}</Kicker>
          <View style={styles.scoreRow}>
            <CountUpText
              value={result.score}
              style={[styles.score, Tabular, { color: palette.text }]}
              accessibilityLabel={`${result.score} out of ${result.total}`}
            />
            {/* The score's label already says "out of"; the reader skips the visible "/total". */}
            <Text
              style={[styles.score, Tabular, { color: palette.text }]}
              accessibilityElementsHidden
              importantForAccessibility="no">
              /{result.total}
            </Text>
          </View>
        </View>
        <Rep pose={cheer.pose} size={RepSize.result} />
      </View>
      <Text style={[styles.messageText, Tabular, { color: palette.textSecondary }]}>
        in {formatDuration(result.durationMs)}. Your score is on today’s leaderboard.
      </Text>
      <Text style={[styles.cheer, { color: palette.text }]}>{cheer.line}</Text>
      <View style={styles.strip} accessibilityLabel={`${result.score} right out of ${result.total}`}>
        {/* The marks land one after another as the score counts, 20 ms apart. */}
        {result.detail.map((mark, i) => (
          <SettleIn
            key={i}
            delay={i * 20}
            style={[
              styles.cell,
              { backgroundColor: mark === 'c' ? palette.success : mark === 'w' ? palette.danger : palette.raised },
            ]}
          />
        ))}
      </View>
      <View style={styles.finishedActions}>
        <Button label="See the leaderboard" onPress={() => router.replace('/ranks')} />
        <Button variant="secondary" label="Done" onPress={() => router.back()} />
      </View>
      {problems.length ? (
        <View style={styles.review}>
          {problems.map((problem, i) => {
            const prompt = promptFor(problem);
            const mark = result.detail[i];
            return (
              <Card key={i} style={styles.reviewCard}>
                <Text style={[styles.reviewKicker, { color: mark === 'c' ? palette.success : mark === 'w' ? palette.danger : palette.faint }]}>
                  {`${i + 1}. ${mark === 'c' ? 'Right' : mark === 'w' ? 'Wrong' : 'Skipped'}`}
                </Text>
                <Text style={[styles.reviewPrompt, { color: palette.text }]}>{prompt.text}</Text>
                <Text style={[styles.reviewAnswer, { color: palette.textSecondary }]}>Answer: {answerText(problem)}</Text>
              </Card>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: Spacing.four,
  },
  close: {
    padding: Spacing.two,
    alignSelf: 'flex-start',
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.five,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 23,
  },
  run: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 15,
    fontWeight: '500',
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 20,
    fontWeight: '600',
    minWidth: 56,
    textAlign: 'right',
  },
  progress: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    width: '100%',
    transformOrigin: 'left',
  },
  question: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  prompt: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '600',
    letterSpacing: -0.8,
  },
  questionChoice: {
    marginBottom: Spacing.two,
  },
  promptLong: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  answerArea: {
    gap: Spacing.three,
  },
  answerBox: {
    minHeight: 64,
    borderRadius: Radius.button,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  answerText: {
    flex: 1,
    fontSize: 32,
    fontWeight: '600',
    textAlign: 'right',
  },
  skip: {
    alignSelf: 'center',
    padding: Spacing.two,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
  choice: {
    flexGrow: 1,
    gap: Spacing.two,
    paddingBottom: Spacing.four,
  },
  // A tappable answer is the site's outline button: its 10 pt corner and border-colour edge,
  // turning green or red with a soft fill once answered.
  option: {
    minHeight: 54,
    borderRadius: Radius.button,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  optionDimmed: {
    opacity: 0.5,
  },
  optionText: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
  },
  finished: {
    paddingVertical: Spacing.four,
    gap: Spacing.three,
  },
  finishedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  finishedScore: {
    flex: 1,
    gap: Spacing.one,
  },
  cheer: {
    ...Type.callout,
    fontWeight: '500',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  score: {
    fontSize: 64,
    lineHeight: 70,
    fontWeight: '600',
    letterSpacing: -2.5,
  },
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cell: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  finishedActions: {
    gap: Spacing.three,
    marginTop: Spacing.three,
  },
  review: {
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  reviewCard: {
    gap: Spacing.one,
    paddingVertical: 14,
  },
  reviewKicker: {
    fontSize: 13,
    fontWeight: '600',
  },
  reviewPrompt: {
    fontSize: 15,
    lineHeight: 21,
  },
  reviewAnswer: {
    fontSize: 14,
  },
});
