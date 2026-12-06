import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { RunSection, RunShell, RunStatus, type Run } from '@/components/drills/motion-shell';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  BALLOON_FILLS,
  BALLOON_MAX_SCALE,
  BALLOONS_BURST_HOLD_MS,
  balloonScale,
  balloonsDetail,
  burstMessage,
  capitalise,
  collectMessage,
  colourLine,
  pumpsLabel,
} from '@/lib/drills/balloons';
import {
  BALLOONS_CENTS_PER_PUMP,
  BALLOONS_COUNT,
  burstBalloon,
  collectBalloon,
  formatCents,
  generateBalloons,
  summariseBalloons,
  totalCents,
  type BalloonsColour,
  type BalloonsOutcome,
} from '@/lib/drills/site/balloons';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

const GROW = { duration: 150, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

export function BalloonsDrill() {
  return (
    <RunShell
      slug="balloons"
      intro={`One balloon at a time. Each pump adds ${formatCents(BALLOONS_CENTS_PER_PUMP)}. Collect to bank it; a burst loses it.`}
      rules={[
        `${BALLOONS_COUNT} balloons, about four minutes. No clock.`,
        'Each colour bursts at a different point, and nothing on screen says where.',
        'The real test reads your risk profile, not the total.',
      ]}
      resultLabel="Banked"
      format={formatCents}>
      {(run) => <BalloonsRun run={run} />}
    </RunShell>
  );
}

function BalloonsRun({ run }: { run: Run }) {
  const palette = usePalette();
  const [balloons] = useState(() => generateBalloons());
  const [index, setIndex] = useState(0);
  const [pumps, setPumps] = useState(0);
  const [outcomes, setOutcomes] = useState<BalloonsOutcome[]>([]);
  const [bursting, setBursting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Taps can land faster than renders, so the handlers count from here.
  const game = useRef({ index: 0, pumps: 0, outcomes: [] as BalloonsOutcome[], bursting: false, over: false });
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (hold.current) clearTimeout(hold.current);
    },
    [],
  );

  const settle = (outcome: BalloonsOutcome) => {
    const g = game.current;
    g.outcomes = [...g.outcomes, outcome];
    g.pumps = 0;
    setOutcomes(g.outcomes);
    setPumps(0);
    if (g.outcomes.length >= balloons.length) {
      g.over = true;
      run.finish({
        value: totalCents(g.outcomes),
        detail: balloonsDetail(g.outcomes),
        extra: <Readout outcomes={g.outcomes} />,
      });
      return;
    }
    g.index = g.outcomes.length;
    setIndex(g.index);
  };

  const pump = () => {
    const g = game.current;
    const trial = balloons[g.index];
    if (!trial || g.bursting || g.over) return;
    const next = g.pumps + 1;
    if (next >= trial.burstAt) {
      g.bursting = true;
      setBursting(true);
      setMessage(burstMessage(trial, g.pumps));
      hapticWrong();
      hold.current = setTimeout(() => {
        hold.current = null;
        g.bursting = false;
        setBursting(false);
        settle(burstBalloon(trial));
      }, BALLOONS_BURST_HOLD_MS);
      return;
    }
    g.pumps = next;
    setPumps(next);
    setMessage(null);
  };

  const collect = () => {
    const g = game.current;
    const trial = balloons[g.index];
    if (!trial || g.bursting || g.over || g.pumps === 0) return;
    const outcome = collectBalloon(trial, g.pumps);
    hapticCorrect();
    setMessage(collectMessage(outcome));
    settle(outcome);
  };

  const trial = balloons[index];
  if (!trial) return null;
  const last = outcomes[outcomes.length - 1];

  return (
    <View style={styles.flex}>
      <RunStatus
        label={`${index + 1} / ${balloons.length} · last ${formatCents(last ? last.cents : 0)}`}
        value={formatCents(totalCents(outcomes))}
        valueLabel="Banked"
      />
      <View style={styles.play}>
        <View style={styles.stage}>
          {bursting ? <Pop colour={trial.colour} /> : <Balloon key={index} colour={trial.colour} pumps={pumps} />}
        </View>
        <View style={styles.amount} accessibilityLiveRegion="polite">
          <Text style={[styles.current, { color: palette.text }]}>{formatCents(pumps * BALLOONS_CENTS_PER_PUMP)}</Text>
          <Text style={[styles.label, { color: palette.textSecondary }]}>{pumpsLabel(pumps)}</Text>
        </View>
        <View style={styles.buttons}>
          <BigButton label="Pump" primary disabled={bursting} onPress={pump} />
          <BigButton label="Collect" disabled={bursting || pumps === 0} onPress={collect} />
        </View>
        <Text
          style={[styles.message, { color: palette.textSecondary }]}
          accessibilityLiveRegion="polite">
          {message ?? ' '}
        </Text>
      </View>
    </View>
  );
}

/** The balloon, drawn at its largest and scaled down, so growing it is one transform. */
function Balloon({ colour, pumps }: { colour: BalloonsColour; pumps: number }) {
  const palette = usePalette();
  const fill = BALLOON_FILLS[colour];
  const scale = useSharedValue(balloonScale(pumps) / BALLOON_MAX_SCALE);

  useEffect(() => {
    scale.set(withTiming(balloonScale(pumps) / BALLOON_MAX_SCALE, GROW));
  }, [pumps, scale]);

  const grown = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${capitalise(colour)} balloon, pumped ${pumps} times`}
      style={[styles.balloon, grown]}>
      <View style={[styles.body, { backgroundColor: fill }]} />
      <View style={styles.shine} />
      <View style={[styles.knot, { borderBottomColor: fill }]} />
      <View style={[styles.string, { backgroundColor: palette.faint }]} />
    </Animated.View>
  );
}

function Pop({ colour }: { colour: BalloonsColour }) {
  const palette = usePalette();
  return (
    <View style={styles.pop} accessible accessibilityLabel={`Pop. The ${colour} balloon burst.`}>
      <Text style={[styles.popWord, { color: palette.danger }]}>POP</Text>
      <Text style={[styles.label, { color: palette.textSecondary }]}>{capitalise(colour)} balloon burst</Text>
    </View>
  );
}

function BigButton({
  label,
  primary,
  disabled,
  onPress,
}: {
  label: string;
  primary?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? palette.tint : palette.muted, opacity: disabled ? 0.5 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.buttonLabel, { color: primary ? palette.onTint : palette.text }]}>{label}</Text>
    </Pressable>
  );
}

/** What each colour did, under the result: the task's own read-out. */
function Readout({ outcomes }: { outcomes: readonly BalloonsOutcome[] }) {
  const palette = usePalette();
  return (
    <RunSection title="By colour" note="The real test reads your risk profile, not the total.">
      <View style={[styles.readout, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {summariseBalloons(outcomes).map((row) => (
          <View key={row.colour} style={styles.row}>
            <View style={[styles.swatch, { backgroundColor: BALLOON_FILLS[row.colour] }]} />
            <Text style={[styles.rowText, styles.flex, { color: palette.textSecondary }]}>
              <Text style={[styles.rowText, styles.strong, { color: palette.text }]}>{capitalise(row.colour)}. </Text>
              {colourLine(row)}
            </Text>
            <Text style={[styles.rowText, styles.strong, { color: palette.text }]}>{formatCents(row.cents)}</Text>
          </View>
        ))}
      </View>
    </RunSection>
  );
}

// The balloon at its largest: 68 pt tall at the start, times BALLOON_MAX_SCALE, drawn on the
// site's 120 by 200 viewBox.
const TALL = 68 * BALLOON_MAX_SCALE;
const UNIT = TALL / 200;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  play: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  stage: {
    height: TALL + Spacing.four,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  balloon: {
    width: 120 * UNIT,
    height: TALL,
    transformOrigin: 'bottom',
  },
  body: {
    position: 'absolute',
    left: 12 * UNIT,
    top: 12 * UNIT,
    width: 96 * UNIT,
    height: 120 * UNIT,
    borderRadius: 999,
  },
  shine: {
    position: 'absolute',
    left: 30 * UNIT,
    top: 28 * UNIT,
    width: 24 * UNIT,
    height: 36 * UNIT,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  knot: {
    position: 'absolute',
    left: 52 * UNIT,
    top: 131 * UNIT,
    width: 0,
    height: 0,
    borderLeftWidth: 8 * UNIT,
    borderRightWidth: 8 * UNIT,
    borderBottomWidth: 9 * UNIT,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '180deg' }],
  },
  string: {
    position: 'absolute',
    left: 59 * UNIT,
    top: 140 * UNIT,
    width: 1.5,
    height: 50 * UNIT,
  },
  pop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  popWord: {
    fontSize: 40,
    fontWeight: '800',
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  current: {
    fontSize: 32,
    fontWeight: '700',
    ...Tabular,
  },
  label: {
    fontSize: 15,
    ...Tabular,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  button: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
  buttonLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  message: {
    minHeight: 18,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  readout: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  swatch: {
    width: 12,
    height: 12,
    marginTop: 4,
    borderRadius: 6,
  },
  rowText: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    ...Tabular,
  },
  strong: {
    fontWeight: '600',
  },
});
