import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { GENERATOR_LABELS, generatorPressLine, generatorReadout } from '@/lib/drills/arctic-shores-style-tasks';
import {
  GENERATOR_COUNT,
  GENERATOR_SECONDS,
  GENERATOR_TARGET,
  generatorPressDelta,
  scoreGenerator,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import {
  Pad,
  TaskMessage,
  TaskPrompt,
  TaskStatus,
  kitStyles,
  useTaskEnd,
  useTimeouts,
  type ArcticTaskProps,
} from './arctic-kit';

/** Hidden button rules, some with memory: reach 300 watts before the clock runs out. */
export function GeneratorTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const generators = session.generators;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [watts, setWatts] = useState(0);
  const [last, setLast] = useState<{ button: number; delta: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const indexRef = useRef(0);
  const wattsRef = useRef(0);
  const countsRef = useRef<number[]>(Array<number>(generators[0].rules.length).fill(0));
  const lastRef = useRef(-1);
  const pointsRef = useRef(0);
  const hitsRef = useRef(0);
  const pressesRef = useRef(0);
  const lockedRef = useRef(false);

  const finishGenerator = (hit: boolean) => {
    if (lockedRef.current || isEnded()) return;
    lockedRef.current = true;
    const at = indexRef.current;
    const earned = scoreGenerator(wattsRef.current);
    pointsRef.current += earned;
    setPoints(pointsRef.current);
    if (hit) {
      hitsRef.current += 1;
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setMessage(
      hit
        ? `Target reached: ${earned} points.`
        : `Time. ${wattsRef.current} of ${GENERATOR_TARGET} watts: ${earned} points.`,
    );
    schedule(() => {
      if (at + 1 >= generators.length) {
        end(pointsRef.current, generatorReadout(generators, hitsRef.current, pressesRef.current));
        return;
      }
      wattsRef.current = 0;
      countsRef.current = Array<number>(generators[at + 1].rules.length).fill(0);
      lastRef.current = -1;
      lockedRef.current = false;
      indexRef.current = at + 1;
      setWatts(0);
      setLast(null);
      setMessage(null);
      setIndex(at + 1);
    }, 900);
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: GENERATOR_SECONDS * 1000, resetKey: index, active: !ended, stepMs: 1000 }, () => finishGenerator(false)) / 1000,
  );

  const press = (button: number) => {
    if (lockedRef.current || isEnded()) return;
    const rule = generators[indexRef.current].rules[button];
    if (!rule) return;
    const delta = generatorPressDelta(rule, countsRef.current[button], lastRef.current === button);
    countsRef.current[button] += 1;
    lastRef.current = button;
    pressesRef.current += 1;
    wattsRef.current = Math.max(0, wattsRef.current + delta);
    setWatts(wattsRef.current);
    setLast({ button, delta });
    if (wattsRef.current >= GENERATOR_TARGET) finishGenerator(true);
  };

  const generator = generators[Math.min(index, generators.length - 1)];
  const fill = Math.min(100, (watts / GENERATOR_TARGET) * 100);

  return (
    <View style={styles.container}>
      <TaskPrompt>Reach {GENERATOR_TARGET} watts. The buttons&apos; rules are hidden.</TaskPrompt>
      <View>
        <View style={styles.readout}>
          <Text style={[styles.watts, { color: palette.text }]} accessibilityLabel={`${watts} watts`}>
            {watts} W
          </Text>
          <Text style={[styles.target, { color: palette.textSecondary }]}>target {GENERATOR_TARGET} W</Text>
        </View>
        <View
          style={[styles.track, { backgroundColor: palette.muted }]}
          accessibilityRole="progressbar"
          accessibilityLabel="Power"
          accessibilityValue={{ min: 0, max: GENERATOR_TARGET, now: Math.min(watts, GENERATOR_TARGET) }}>
          <View style={[styles.fill, { width: `${fill}%`, backgroundColor: palette.tint }]} />
        </View>
      </View>
      <View style={kitStyles.row}>
        {generator.rules.map((_, button) => (
          <Pad
            key={button}
            label={`Button ${GENERATOR_LABELS[button]}`}
            onTap={() => press(button)}
            disabled={ended}
            style={[kitStyles.flex, styles.button]}>
            <Text style={[styles.letter, { color: palette.text }]}>{GENERATOR_LABELS[button]}</Text>
          </Pad>
        ))}
      </View>
      <TaskStatus seconds={secondsLeft}>
        Generator {Math.min(index + 1, GENERATOR_COUNT)} of {GENERATOR_COUNT} · {points} points
      </TaskStatus>
      <TaskMessage centred>{message ?? (last ? generatorPressLine(last.button, last.delta) : null)}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  watts: {
    fontSize: 32,
    fontWeight: '700',
    ...Tabular,
  },
  target: {
    fontSize: 15,
  },
  track: {
    height: 12,
    marginTop: Spacing.two,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: 12,
    borderRadius: Radius.pill,
  },
  button: {
    height: 88,
  },
  letter: {
    fontSize: 26,
    fontWeight: '700',
  },
});
