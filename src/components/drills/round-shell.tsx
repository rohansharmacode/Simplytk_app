import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

export type RoundResult = {
  /** The caption over the result, like "Final balance". */
  label: string;
  /** The result as shown, already formatted. */
  display: string;
  /** The score kept as a best, or null when this run doesn't count. */
  saved: number | null;
  /** Lines under the result. */
  details?: string[];
  /** More under the result card: a readout, coaching notes. */
  extra?: ReactNode;
};

export type RoundRun = {
  /** End the run and show its result. */
  finish: (result: RoundResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** The setup's own best is kept under this key; null for setups that aren't saved. */
  variant: string | null;
  /** How a best is printed, like cents as dollars. */
  formatBest?: (score: number) => string;
  /** Choices before a run, like the difficulty. */
  setup?: ReactNode;
  /** The game board, shown while a run is playing. Remounted for every run. */
  children: (run: RoundRun) => ReactNode;
};

/**
 * The frame for the games played in rounds with their own result (Balloons, Dice and Card
 * Markets, Make a Market): set up, play every round, then read the result against your best.
 * Runs are practice runs kept on the device (see src/lib/best-scores.ts).
 */
export function RoundShell({ slug, intro, rules, variant, formatBest = String, setup, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(RoundResult & { newBest: boolean; variant: string | null; best: number | null }) | null>(
    null,
  );
  const best = variant ? getBestScore(slug, variant) : null;

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: RoundResult) => {
      const newBest = variant !== null && outcome.saved !== null && recordScore(slug, variant, outcome.saved);
      setResult({ ...outcome, newBest, variant, best: variant ? getBestScore(slug, variant) : null });
      hapticFinished();
      setPhase('done');
    },
    [slug, variant],
  );

  if (phase === 'playing') {
    return (
      <ScrollView
        key={run}
        style={{ backgroundColor: palette.background }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive">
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
        <>
          <Card style={styles.card}>
            <Text style={[styles.caption, { color: palette.textSecondary }]}>{result.label.toUpperCase()}</Text>
            <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel="Final score">
              {result.display}
            </Text>
            {result.details?.map((line) => (
              <Text key={line} style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
                {line}
              </Text>
            ))}
            <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
              {result.newBest
                ? 'New personal best'
                : result.variant === null
                  ? 'This setup isn’t saved'
                  : result.best !== null
                    ? `Your best: ${formatBest(result.best)}`
                    : 'No score this time'}
            </Text>
          </Card>
          {result.extra}
        </>
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
        </View>
      )}

      {setup ? <View style={styles.section}>{setup}</View> : null}

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {variant === null
          ? 'Only the preset setups keep a best.'
          : best !== null
            ? `Your best: ${formatBest(best)}`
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
        <Text style={[styles.startLabel, { color: palette.onTint }]}>{phase === 'done' ? 'Play again' : 'Start'}</Text>
      </Pressable>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>
    </ScrollView>
  );
}

/** A caption over a choice in a game's setup. */
export function SetupLabel({ children }: { children: string }) {
  const palette = usePalette();
  return <Text style={[styles.caption, { color: palette.textSecondary }]}>{children.toUpperCase()}</Text>;
}

/** A label and value on one line, as in the results' readouts. */
export function ReadoutRow({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'good' | 'bad';
}) {
  const palette = usePalette();
  const color = tone === 'good' ? palette.success : tone === 'bad' ? palette.danger : palette.text;
  return (
    <View style={styles.readout}>
      <View style={styles.readoutLine}>
        <Text style={[styles.readoutLabel, { color: palette.textSecondary }]}>{label}</Text>
        <Text style={[styles.readoutValue, { color }]}>{value}</Text>
      </View>
      {hint ? <Text style={[styles.note, { color: palette.textSecondary }]}>{hint}</Text> : null}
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
  section: {
    gap: Spacing.two,
  },
  card: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
    borderRadius: Radius.card,
  },
  bigScore: {
    fontSize: 56,
    fontWeight: '700',
    ...Tabular,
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
  readout: {
    gap: 2,
  },
  readoutLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  readoutLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  readoutValue: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
});
