import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { formatRunClock } from '@/lib/drills/inductive-reasoning';
import { hapticFinished } from '@/lib/haptics';

/**
 * The frame the shape drills share (Operators, Inductive Reasoning, Figure Series): a ready
 * screen with the rules and an example, a timed run of items the board drives itself, and a
 * result out of a maximum with the run's review underneath. LevelShell has no room for the
 * review of missed items, which is the point of these drills, so they have their own.
 * Runs are practice runs kept on the device (see src/lib/best-scores.ts).
 */

type Phase = 'ready' | 'playing' | 'done';

export type ItemRunResult = {
  score: number;
  /** The line under the score, like "3 wrong, 1 skipped". */
  detail: string;
  /** An extra line under the detail, when the run earned one. */
  note?: string;
  /** Shown under the result card: the items missed, with their rules. */
  review?: ReactNode;
};

export type ItemRun = {
  /** End the run and show its result. */
  finish: (result: ItemRunResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** A worked example under the rules, on the ready screen only. */
  example?: ReactNode;
  /** The caption over the result, like "Result". */
  resultLabel: string;
  /** The most a run can score, shown after the score as "/20". */
  outOf: number;
  /** The board, shown while a run is playing. Remounted for every run. */
  children: (run: ItemRun) => ReactNode;
};

const VARIANT = 'best';

export function ItemRunShell({ slug, intro, rules, example, resultLabel, outOf, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(ItemRunResult & { newBest: boolean }) | null>(null);
  const best = getBestScore(slug, VARIANT);

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: ItemRunResult) => {
      const newBest = recordScore(slug, VARIANT, outcome.score);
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
          <View style={styles.scoreRow} accessible accessibilityLabel={`Final score ${result.score} out of ${outOf}`}>
            <Text style={[styles.bigScore, { color: palette.text }]}>{result.score}</Text>
            <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{outOf}</Text>
          </View>
          <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.detail}</Text>
          {result.note ? (
            <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.note}</Text>
          ) : null}
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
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
          {example ?? null}
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}/${outOf}` : 'No score yet'}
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

      {phase === 'done' && result?.review ? result.review : null}
    </ScrollView>
  );
}

/**
 * Whole seconds left in a run of `seconds`, ticking from when the board mounts, measured against
 * the wall clock so a run in the background keeps its time honestly. Calls `onEnd` once at
 * zero, with the board's latest state. The timer is cleared when the board unmounts.
 */
export function useCountdown(seconds: number, onEnd: () => void): number {
  const [remaining, setRemaining] = useState(seconds);
  const endsAt = useRef(0);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    endsAt.current = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const left = (endsAt.current - Date.now()) / 1000;
      // Whole seconds, so the board re-renders once a second rather than on every tick.
      setRemaining(Math.max(0, Math.ceil(left)));
      if (left <= 0) {
        clearInterval(timer);
        end();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [seconds]);

  return remaining;
}

/** The bar over a running board: what to track on the left, the clock on the right, a time track. */
export function RunStatus({
  items,
  remaining,
  total,
}: {
  /** Labelled numbers, like [{ label: 'Item', value: '3 / 20' }]. */
  items: { label: string; value: string }[];
  remaining: number;
  total: number;
}) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const fraction = Math.max(0, Math.min(1, remaining / total));
  return (
    <View style={{ paddingTop: headerInset }}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        {items.map((item) => (
          <View key={item.label} accessible accessibilityLabel={`${item.label} ${item.value}`}>
            <Text style={[styles.statusLabel, { color: palette.textSecondary }]}>{item.label.toUpperCase()}</Text>
            <Text style={[styles.status, { color: palette.text }]}>{item.value}</Text>
          </View>
        ))}
        <View style={styles.statusEnd} accessible accessibilityLabel={`Time left ${formatRunClock(remaining)}`}>
          <Text style={[styles.statusLabel, { color: palette.textSecondary }]}>TIME</Text>
          <Text style={[styles.status, { color: palette.text }]}>{formatRunClock(remaining)}</Text>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View style={[styles.track, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]} />
      </View>
    </View>
  );
}

/** A heading over the review of missed items, under the result. */
export function ReviewHeading({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <Text accessibilityRole="header" style={[styles.reviewHeading, { color: palette.text }]}>
      {children}
    </Text>
  );
}

/** A quiet text button, like Skip. */
export function TextButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textButton, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
      <Text style={[styles.textButtonLabel, { color: palette.tint }]}>{label}</Text>
    </Pressable>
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
  outOf: {
    fontSize: 24,
    fontWeight: '600',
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
  statusBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.five,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusEnd: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  status: {
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  track: {
    height: 3,
  },
  reviewHeading: {
    fontSize: 17,
    fontWeight: '700',
  },
  textButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
