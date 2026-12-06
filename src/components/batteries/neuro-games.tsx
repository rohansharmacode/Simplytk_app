import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  ACTIVATE_POINTS_PER_ROUND,
  ACTIVATE_ROUNDS,
  CONNECT_TRIALS,
  generateConnect,
  generateNBack,
  generateSustained,
  NBACK_N,
  NBACK_TRIALS,
  scoreResponses,
  SUSTAINED_TRIALS,
  WITHHOLD_DIGIT,
} from '@/lib/batteries/battery-games';

import { Choice, kit, Label, Meta, Prompt, TapPad, useLatest, type Tone } from './kit';
import type { SubGameProps } from './battery-runner';

/** The Neuro battery's four tasks, as on simplytk.com/neuro. */

type Props = SubGameProps<unknown>;

/**
 * A stream of trials answered with one tap. The three attention tasks differ only in what
 * makes a trial a "go", so they share this: each trial shows for a fixed window, a response
 * counts once, and the run scores hits less false alarms.
 */
function TrialStream({
  onDone,
  count,
  shouldRespond,
  intervalMs,
  prompt,
  render,
  header,
}: {
  onDone: (points: number) => void;
  count: number;
  shouldRespond: readonly boolean[];
  intervalMs: number;
  prompt: string;
  render: (index: number) => ReactNode;
  header?: (index: number) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Tone>('idle');
  const responded = useRef<boolean[]>(Array.from({ length: count }, () => false));
  const indexRef = useRef(0);
  const done = useLatest(onDone);
  const wanted = useLatest(shouldRespond);

  useEffect(() => {
    indexRef.current = index;
    if (index >= count) {
      done.current(scoreResponses(wanted.current, responded.current));
      return;
    }
    const timer = setTimeout(() => {
      setFlash('idle');
      setIndex((i) => i + 1);
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [index, intervalMs, count, done, wanted]);

  const respond = () => {
    const at = indexRef.current;
    if (at >= count || responded.current[at]) return;
    responded.current[at] = true;
    setFlash(wanted.current[at] ? 'hit' : 'miss');
  };

  return (
    <View style={kit.game}>
      <Prompt>{prompt}</Prompt>
      {header && index < count ? header(index) : null}
      <TapPad onTap={respond} label="Respond" tone={flash} height={200}>
        {index < count ? render(index) : null}
      </TapPad>
      <Meta>
        {Math.min(index + 1, count)} / {count} · tap the panel to respond
      </Meta>
    </View>
  );
}

function Item({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.item, { color: palette.text }]}>{children}</Text>;
}

export function CollectGame({ onDone }: Props) {
  const [trials] = useState(() => generateNBack(NBACK_TRIALS, NBACK_N));
  return (
    <TrialStream
      onDone={onDone}
      count={trials.length}
      shouldRespond={trials.map((trial) => trial.isTarget)}
      intervalMs={2000}
      prompt="Respond when the letter is the same as the one two back. Nothing else."
      render={(i) => <Item>{trials[i].item}</Item>}
    />
  );
}

export function ConnectGame({ onDone }: Props) {
  const palette = usePalette();
  const [trials] = useState(() => generateConnect(CONNECT_TRIALS));
  return (
    <TrialStream
      onDone={onDone}
      count={trials.length}
      shouldRespond={trials.map((trial) => trial.go)}
      intervalMs={1600}
      prompt="Respond when the letter matches the rule shown. The rule changes without warning."
      header={(i) => <Label center>Rule now: respond on a {trials[i].rule}</Label>}
      render={(i) => (
        <View style={kit.center}>
          <Item>{trials[i].letter}</Item>
          <Text style={[styles.rule, { color: palette.textSecondary }]}>{trials[i].rule}s</Text>
        </View>
      )}
    />
  );
}

export function SynchroniseGame({ onDone }: Props) {
  const [trials] = useState(() => generateSustained(SUSTAINED_TRIALS));
  return (
    <TrialStream
      onDone={onDone}
      count={trials.length}
      shouldRespond={trials.map((trial) => trial.go)}
      intervalMs={1100}
      prompt={`Respond to every digit except ${WITHHOLD_DIGIT}. Responding is the habit; withholding is the test.`}
      render={(i) => <Item>{trials[i].digit}</Item>}
    />
  );
}

/** Where the line sits, as a share of the track: the marker runs in from the left to here. */
const LINE_AT = 0.88;
const MARKER = 20;

/**
 * Activate: judge when a moving marker reaches the line. It vanishes for the last third of
 * its run, so it has to be extrapolated, which makes it anticipation rather than reaction.
 * The marker moves on the UI thread; the judgement reads the clock.
 */
export function ActivateGame({ onDone }: Props) {
  const palette = usePalette();
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState('Judge when it reaches the line.');
  const [width, setWidth] = useState(0);
  const scoreRef = useRef(0);
  const startedAt = useRef(0);
  const duration = useRef(2000);
  const judged = useRef(false);
  const done = useLatest(onDone);
  const progress = useSharedValue(0);
  const visible = useSharedValue(1);

  useEffect(() => {
    if (round >= ACTIVATE_ROUNDS) {
      done.current(scoreRef.current);
      return;
    }
    duration.current = 1400 + Math.random() * 1600;
    startedAt.current = Date.now();
    judged.current = false;
    progress.set(0);
    visible.set(1);
    // Past the line it keeps going, at the same speed, to 1.3 of the run.
    progress.set(withTiming(1.3, { duration: duration.current * 1.3, easing: Easing.linear }));
    const hide = setTimeout(() => visible.set(0), duration.current * 0.66);
    const late = setTimeout(() => {
      if (judged.current) return;
      judged.current = true;
      setMessage('Too late.');
      setRound((r) => r + 1);
    }, duration.current * 1.3);
    return () => {
      clearTimeout(hide);
      clearTimeout(late);
      cancelAnimation(progress);
    };
  }, [round, progress, visible, done]);

  const marker = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateX: progress.get() * (width * LINE_AT) - MARKER / 2 }],
  }));

  const judge = () => {
    if (round >= ACTIVATE_ROUNDS || judged.current) return;
    judged.current = true;
    const error = Math.abs(Date.now() - startedAt.current - duration.current);
    // Three bands, so a near miss still scores and a wild guess does not.
    const points = error < 80 ? ACTIVATE_POINTS_PER_ROUND : error < 200 ? 2 : error < 400 ? 1 : 0;
    scoreRef.current += points;
    setScore(scoreRef.current);
    setMessage(points > 0 ? `${Math.round(error)}ms out, ${points} points.` : 'Well out.');
    setRound((r) => r + 1);
  };

  return (
    <View style={kit.game}>
      <Prompt>The marker vanishes early. Tap when it reaches the line.</Prompt>
      <View
        style={[styles.track, { backgroundColor: palette.muted }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <View style={[styles.line, { left: `${LINE_AT * 100}%`, backgroundColor: palette.tint }]} />
        <Animated.View style={[styles.marker, { backgroundColor: palette.tint }, marker]} />
      </View>
      <Choice label="Now" selected onPress={judge} pressIn height={64} />
      <Meta>
        Round {Math.min(round + 1, ACTIVATE_ROUNDS)} of {ACTIVATE_ROUNDS} · {score} points · {message}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    fontSize: 56,
    fontWeight: '700',
    ...Tabular,
  },
  rule: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  track: {
    height: 96,
    borderRadius: Radius.card,
    overflow: 'hidden',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
  },
  marker: {
    position: 'absolute',
    left: 0,
    width: MARKER,
    height: MARKER,
    borderRadius: MARKER / 2,
  },
});
