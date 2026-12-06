import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

export type RunResult = {
  /** The number shown as the result, and kept as a best when above 0. */
  value: number;
  /** The line under the result. */
  detail: string;
  /** Shown under the result card: a per-colour readout, a review of missed items. */
  extra?: ReactNode;
};

export type Run = {
  /** End the run and show its result. */
  finish: (result: RunResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** The caption over the result, like "Points". */
  resultLabel: string;
  /** How a score reads, like "$27.30" for cents. Plain digits when left out. */
  format?: (value: number) => string;
  /** Shown under the rules before the first run: a worked example. */
  example?: ReactNode;
  /** The game, shown while a run is playing and remounted for every run. It lays itself out. */
  children: (run: Run) => ReactNode;
};

const VARIANT = 'best';

/**
 * The frame for Motion, Balloons and Situational Strengths: games that keep their own clock
 * (or none), end themselves, and show more than one number at the end. Like LevelShell, the
 * result shows against your best, and runs are practice runs kept on the device.
 */
export function RunShell({ slug, intro, rules, resultLabel, format = String, example, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  // Back mid-run asks first; the run's score would be thrown away.
  useLeaveGuard(phase === 'playing');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(RunResult & { newBest: boolean }) | null>(null);
  const best = getBestScore(slug, VARIANT);

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: RunResult) => {
      const newBest = outcome.value > 0 && recordScore(slug, VARIANT, outcome.value);
      setResult({ ...outcome, newBest });
      hapticFinished();
      setPhase('done');
    },
    [slug],
  );

  if (phase === 'playing') {
    return (
      <View key={run} style={[styles.flex, { backgroundColor: palette.background }]}>
        {children({ finish })}
      </View>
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
          <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${format(result.value)}`}>
            {format(result.value)}
          </Text>
          <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.detail}</Text>
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest ? 'New personal best' : best !== null ? `Your best: ${format(best)}` : 'No score this time'}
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
          {example ? <View style={styles.example}>{example}</View> : null}
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${format(best)}` : 'No score yet'}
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
        <Text style={[styles.startLabel, { color: palette.onTint }]}>{phase === 'done' ? 'Play again' : 'Start'}</Text>
      </Pressable>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>

      {phase === 'done' && result?.extra ? result.extra : null}
    </ScrollView>
  );
}

/**
 * The bar over a running game: a small label on the left (progress, points) and the clock or
 * total on the right, with an optional track for the time left.
 */
export function RunStatus({
  label,
  value,
  valueLabel,
  fraction,
}: {
  label: string;
  value: string;
  valueLabel: string;
  /** Time left as a share of the run, 0 to 1. Leave out for a game with no clock. */
  fraction?: number;
}) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  return (
    <View style={{ paddingTop: headerInset }}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        <Text style={[styles.statusLabel, { color: palette.textSecondary }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.status, { color: palette.text }]} accessibilityLabel={valueLabel}>
          {value}
        </Text>
      </View>
      {fraction !== undefined ? (
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View
            style={[
              styles.track,
              { backgroundColor: palette.tint, width: `${Math.max(0, Math.min(1, fraction)) * 100}%` },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

/** A small heading over a list under the result, like "Worth another look". */
export function RunSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{title.toUpperCase()}</Text>
      {note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{note}</Text> : null}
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
  example: {
    marginTop: Spacing.two,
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
  bigScore: {
    fontSize: 64,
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
  section: {
    gap: Spacing.three,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLabel: {
    flexShrink: 1,
    fontSize: 15,
    ...Tabular,
  },
  status: {
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  track: {
    height: 3,
  },
});
