import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ReadoutRow, RoundShell, type RoundRun } from '@/components/drills/round-shell';
import { Text } from '@/components/text';
import { Card } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  BALLOONS_CENTS_PER_PUMP,
  BALLOONS_COUNT,
  BALLOONS_OPTIMAL_MEAN_CENTS,
  burstBalloon,
  collectBalloon,
  formatCents,
  generateBalloons,
  summariseBalloons,
  totalCents,
  type BalloonsColour,
  type BalloonsOutcome,
} from '@/lib/drills/balloons';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long a burst stays on screen before the next balloon, so a held Pump can't spill over. */
const BURST_HOLD_MS = 700;

/** The balloons' own colours: content, not interface, so they stay the same in dark mode. */
const BALLOON_FILL: Record<BalloonsColour, string> = {
  orange: '#F97316',
  yellow: '#FACC15',
  blue: '#3B82F6',
};

export function BalloonsDrill() {
  return (
    <RoundShell
      slug="balloons"
      intro="The pymetrics balloon game: risk against reward, one pump at a time."
      rules={[
        `${BALLOONS_COUNT} balloons, about four minutes, no clock.`,
        `Each pump adds ${formatCents(BALLOONS_CENTS_PER_PUMP)}. Collect to bank it; a burst loses it.`,
        'Each colour bursts at a different point. Find the range on the first few, then keep a steady stop rule per colour.',
      ]}
      variant="best"
      formatBest={formatCents}>
      {(run) => <Board run={run} />}
    </RoundShell>
  );
}

function Board({ run }: { run: RoundRun }) {
  const palette = usePalette();
  const [balloons] = useState(() => generateBalloons());
  const [pumps, setPumps] = useState(0);
  const [outcomes, setOutcomes] = useState<BalloonsOutcome[]>([]);
  const [bursting, setBursting] = useState(false);
  const [message, setMessage] = useState('');
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (hold.current) clearTimeout(hold.current);
    },
    [],
  );

  const index = outcomes.length;
  const trial = balloons[Math.min(index, balloons.length - 1)];
  const banked = totalCents(outcomes);
  const last = outcomes[outcomes.length - 1];

  const settle = (outcome: BalloonsOutcome) => {
    const next = [...outcomes, outcome];
    setOutcomes(next);
    setPumps(0);
    if (next.length >= balloons.length) run.finish(resultFor(next));
  };

  const pump = () => {
    if (bursting) return;
    const next = pumps + 1;
    if (next >= trial.burstAt) {
      hapticWrong();
      setBursting(true);
      setMessage(`The ${trial.colour} balloon burst on pump ${next}. ${formatCents(pumps * BALLOONS_CENTS_PER_PUMP)} lost.`);
      hold.current = setTimeout(() => {
        hold.current = null;
        setBursting(false);
        settle(burstBalloon(trial));
      }, BURST_HOLD_MS);
      return;
    }
    setPumps(next);
    setMessage('');
  };

  const collect = () => {
    if (bursting || pumps === 0) return;
    const outcome = collectBalloon(trial, pumps);
    hapticCorrect();
    setMessage(`Collected ${formatCents(outcome.cents)} from the ${trial.colour} balloon.`);
    settle(outcome);
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusLine}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`${Math.min(index + 1, BALLOONS_COUNT)} / ${BALLOONS_COUNT} · last ${formatCents(last ? last.cents : 0)}`}
        </Text>
        <Text style={[styles.banked, { color: palette.text }]} accessibilityLabel="Banked">
          {formatCents(banked)}
        </Text>
      </View>

      <View style={styles.stage}>
        <Balloon colour={trial.colour} pumps={pumps} burst={bursting} />
      </View>

      <Text style={[styles.current, { color: palette.text }]} accessibilityLabel="In this balloon">
        {formatCents(pumps * BALLOONS_CENTS_PER_PUMP)}
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`  ${pumps} ${pumps === 1 ? 'pump' : 'pumps'}`}
        </Text>
      </Text>

      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: bursting }}
          disabled={bursting}
          onPress={pump}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: palette.tint, opacity: bursting ? 0.5 : 1 },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}>
          <Text style={[styles.actionLabel, { color: palette.onTint }]}>Pump</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: bursting || pumps === 0 }}
          disabled={bursting || pumps === 0}
          onPress={collect}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: palette.raised, opacity: bursting || pumps === 0 ? 0.5 : 1 },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}>
          <Text style={[styles.actionLabel, { color: palette.text }]}>Collect</Text>
        </Pressable>
      </View>
      <Text style={[styles.message, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
        {message}
      </Text>
    </View>
  );
}

/**
 * The balloon, grown with its pumps. Growth is linear at first and then eases, so a blue
 * balloon at a hundred pumps still fits: the size is a cue, never a measurement.
 */
function Balloon({ colour, pumps, burst }: { colour: BalloonsColour; pumps: number; burst: boolean }) {
  const palette = usePalette();
  if (burst) {
    return (
      <View style={styles.pop} accessible accessibilityLabel={`${colour} balloon burst`}>
        <Text style={[styles.popText, { color: palette.danger }]}>POP</Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{`${colour} balloon burst`}</Text>
      </View>
    );
  }
  const scale = 1 + 2.4 * (1 - Math.exp(-pumps / 40));
  const height = 58 * scale;
  return (
    <View style={styles.balloon} accessible accessibilityLabel={`${colour} balloon, pumped ${pumps} times`}>
      <View
        style={{
          width: height * 0.8,
          height,
          borderRadius: height,
          backgroundColor: BALLOON_FILL[colour],
        }}
      />
      <View style={[styles.knot, { borderBottomColor: BALLOON_FILL[colour] }]} />
      <View style={[styles.string, { backgroundColor: palette.faint }]} />
    </View>
  );
}

function resultFor(outcomes: BalloonsOutcome[]) {
  const banked = totalCents(outcomes);
  const collected = outcomes.filter((outcome) => !outcome.burst).length;
  return {
    label: 'Banked',
    display: formatCents(banked),
    saved: banked > 0 ? banked : null,
    details: [
      `${collected} collected · ${BALLOONS_COUNT - collected} burst · typical $17, best about ${formatCents(BALLOONS_OPTIMAL_MEAN_CENTS)}`,
    ],
    extra: <Readout outcomes={outcomes} />,
  };
}

function Readout({ outcomes }: { outcomes: BalloonsOutcome[] }) {
  const palette = usePalette();
  return (
    <Card style={styles.readout}>
      {summariseBalloons(outcomes).map((row) => (
        <View key={row.colour} style={styles.readoutRow}>
          <View style={[styles.dot, { backgroundColor: BALLOON_FILL[row.colour] }]} />
          <View style={styles.flex}>
            <ReadoutRow
              label={`${row.colour[0].toUpperCase()}${row.colour.slice(1)}`}
              value={formatCents(row.cents)}
              hint={`${row.bursts} of ${row.played} burst${
                row.adjustedPumps != null
                  ? `, ${row.adjustedPumps.toFixed(1)} pumps on average when collected`
                  : ', never collected'
              }.`}
            />
          </View>
        </View>
      ))}
      <Text style={[styles.small, { color: palette.textSecondary }]}>
        The real test reads your risk profile, not the total.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  statusLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  small: {
    fontSize: 13,
    ...Tabular,
  },
  banked: {
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  stage: {
    height: 240,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  balloon: {
    alignItems: 'center',
  },
  knot: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '180deg' }],
  },
  string: {
    width: 1.5,
    height: 36,
  },
  pop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  popText: {
    fontSize: 36,
    fontWeight: '800',
  },
  current: {
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
    ...Tabular,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    borderRadius: Radius.small,
  },
  actionLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  message: {
    minHeight: 18,
    textAlign: 'center',
    fontSize: 13,
  },
  readout: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  dot: {
    width: 12,
    height: 12,
    marginTop: 4,
    borderRadius: 6,
  },
});
