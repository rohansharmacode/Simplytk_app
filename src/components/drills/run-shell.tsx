import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

export type RunResult = {
  /** The number shown as the result. */
  value: number;
  /** Shown after the value as "/20" when the run has a fixed number of items. */
  outOf?: number;
  /** The line under the result. */
  detail: string;
  /** The items worth another look, shown under the result. */
  review?: ReactNode;
};

export type RunControl = {
  /** End the run and show its result. */
  finish: (result: RunResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** A worked example on the start screen. */
  example?: ReactNode;
  /** The caption over the result, like "Odd tiles found". */
  resultLabel: string;
  /** The game, shown while a run is playing. Remounted for every run. */
  children: (run: RunControl) => ReactNode;
};

const VARIANT = 'best';

/**
 * The frame the assessment-style drills share (Inductive Reasoning, Figure Series, Logical
 * and Verbal Statements, Situational Strengths, Motion, Grid Gap, Digit Match): the rules
 * and an example, then the run, which keeps its own clock and items, then the result with
 * what you missed. Runs are practice runs; the best is kept on the phone.
 */
export function RunShell({ slug, intro, rules, example, resultLabel, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(RunResult & { newBest: boolean }) | null>(null);
  const best = getBestScore(slug, VARIANT);

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: RunResult) => {
      const newBest = recordScore(slug, VARIANT, outcome.value);
      setResult({ ...outcome, newBest });
      hapticFinished();
      setPhase('done');
    },
    [slug],
  );

  if (phase === 'playing') {
    return (
      <ScrollView
        key={run}
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={styles.playing}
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
            <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel="Final score">
              {result.value}
            </Text>
            {result.outOf !== undefined ? (
              <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{result.outOf}</Text>
            ) : null}
          </View>
          <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.detail}</Text>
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
          {example ? (
            <View style={[styles.example, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.caption, { color: palette.textSecondary }]}>HOW ONE IS SOLVED</Text>
              {example}
            </View>
          ) : null}
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}` : 'No score yet'}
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

      {phase === 'done' && result?.review ? <View style={styles.review}>{result.review}</View> : null}

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.
      </Text>
    </ScrollView>
  );
}

/**
 * A countdown from `seconds` that calls `onDone` once at zero. Read from the wall clock, so
 * a run backgrounded for a minute comes back a minute shorter, as the site's would.
 */
export function useCountdown(seconds: number, onDone: () => void): number {
  const endsAt = useRef(0);
  const [left, setLeft] = useState(seconds);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    endsAt.current = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        done();
      }
    }, 250);
    return () => clearInterval(timer);
    // One clock per run: the board is remounted for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return left;
}

/**
 * A run's running counts: state to render from, and a ref that event handlers and the
 * end-of-run callback read, so a count made in the same tap as the run ending is not lost.
 */
export function useTally<T>(initial: T): [T, { readonly current: T }, (change: (current: T) => T) => void] {
  const [tally, setTally] = useState(initial);
  const ref = useRef(initial);
  const update = useCallback((change: (current: T) => T) => {
    ref.current = change(ref.current);
    setTally(ref.current);
  }, []);
  return [tally, ref, update];
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The line over a run: where you are on the left, the clock on the right. */
export function RunStatus({ progress, clock }: { progress: string; clock: string }) {
  const palette = usePalette();
  return (
    <View style={styles.status}>
      <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{progress}</Text>
      <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel="Time left">
        {clock}
      </Text>
    </View>
  );
}

/** Skip on the left, the running tally on the right. */
export function SkipRow({
  onSkip,
  disabled,
  tally,
  skipLabel = 'Skip',
}: {
  onSkip: () => void;
  disabled?: boolean;
  tally: string;
  skipLabel?: string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.skipRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onSkip}
        hitSlop={8}
        style={({ pressed }) => [styles.skip, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
        <Text style={[styles.skipLabel, { color: palette.tint }]}>{skipLabel}</Text>
      </Pressable>
      <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{tally}</Text>
    </View>
  );
}

/** A heading over the review of missed items. */
export function ReviewHeading({ title, note }: { title: string; note?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.reviewHeading}>
      <Text style={[styles.reviewTitle, { color: palette.text }]}>{title}</Text>
      {note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{note}</Text> : null}
    </View>
  );
}

/** One reviewed item: a card holding the item and why. */
export function ReviewCard({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  playing: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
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
  small: {
    fontSize: 12,
    lineHeight: 16,
  },
  centered: {
    textAlign: 'center',
  },
  example: {
    marginTop: Spacing.two,
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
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
  review: {
    gap: Spacing.three,
  },
  reviewHeading: {
    gap: Spacing.one,
  },
  reviewTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  reviewCard: {
    padding: Spacing.four,
    gap: Spacing.two,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 22,
    fontWeight: '700',
  },
  skipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  skip: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
