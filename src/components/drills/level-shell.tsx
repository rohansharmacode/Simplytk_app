import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

export type LevelResult = {
  /** The number shown as the result. */
  value: number;
  /** The score kept as a best, or null when this run doesn't count. Defaults to `value` above 0. */
  saved?: number | null;
  /** The line under the result: the run's detail and the site's benchmark. */
  detail: string;
};

export type LevelRun = {
  /** End the run and show its result. */
  finish: (result: LevelResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** The caption over the result, like "Level reached". */
  resultLabel: string;
  /** A unit after scores, like "ms". */
  unit?: string;
  /** For times: a lower score is a better one. */
  lowerIsBetter?: boolean;
  /** The game board, shown while a run is playing. Remounted for every run. */
  children: (run: LevelRun) => ReactNode;
};

const VARIANT = 'best';

/**
 * The frame the level games share (Chimp Test, Sequence Memory, Visual Memory, Memory
 * Digits, Reaction Time): no clock, the run goes on until the game ends it, then the
 * result shows against your best. Runs are practice runs kept on the device.
 */
export function LevelShell({ slug, intro, rules, resultLabel, unit, lowerIsBetter = false, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  // Back mid-run asks first; the run's score would be thrown away.
  useLeaveGuard(phase === 'playing');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(LevelResult & { newBest: boolean }) | null>(null);
  const best = getBestScore(slug, VARIANT);
  const withUnit = (value: number) => (unit ? `${value} ${unit}` : String(value));

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: LevelResult) => {
      const saved = outcome.saved === undefined ? (outcome.value > 0 ? outcome.value : null) : outcome.saved;
      const newBest = saved !== null && recordScore(slug, VARIANT, saved, lowerIsBetter);
      setResult({ ...outcome, newBest });
      // The game already buzzed for the miss that ended it; a second, opposite buzz on top
      // read as a contradiction. Only a new best earns its own.
      if (newBest) hapticFinished();
      setPhase('done');
    },
    [slug, lowerIsBetter],
  );

  if (phase === 'playing') {
    return (
      <ScrollView
        key={run}
        style={{ backgroundColor: palette.background }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        {children({ finish })}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>{resultLabel.toUpperCase()}</Text>
          <View style={styles.scoreRow}>
            <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${result.value}`}>
              {result.value}
            </Text>
            {unit ? <Text style={[styles.unit, { color: palette.textSecondary }]}>{unit}</Text> : null}
          </View>
          <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.detail}</Text>
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest
              ? 'New personal best'
              : best !== null
                ? `Your best: ${withUnit(best)}`
                : 'No score this time'}
          </Text>
        </View>
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${withUnit(best)}` : 'No score yet'}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={start}
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: palette.tint },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.startLabel, { color: palette.onTint }]}>
          {phase === 'done' ? 'Play again' : 'Start'}
        </Text>
      </Pressable>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>
    </ScrollView>
  );
}

/** The line over a level game's board: a big number, then small labels. */
export function LevelStatus({ value, label, children }: { value: string | number; label: string; children?: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <Text style={[styles.statusValue, { color: palette.text }]} accessibilityLabel={`${label} ${value}`}>
        {value}
      </Text>
      {children}
    </View>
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
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  centered: {
    textAlign: 'center',
  },
  card: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  unit: {
    fontSize: 24,
    fontWeight: '600',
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
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingVertical: Spacing.four,
  },
  statusValue: {
    fontSize: 32,
    fontWeight: '700',
    ...Tabular,
  },
});
