import { useCallback, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

type Result = { seconds: number; score: number; best: number | null; newBest: boolean; summary?: string };

export type DrillRun = {
  /** Count one point towards this run's score. */
  addPoint: () => void;
  /** Take a point off, for drills where a wrong answer costs one. A run never ends below 0. */
  losePoint: () => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  durations: readonly number[];
  defaultDuration: number;
  /** A line under the final score, from the run's right and wrong answers. */
  summary?: (right: number, wrong: number) => string;
  /** The game board, shown while a run is playing. Remounted for every run. */
  children: (run: DrillRun) => ReactNode;
};

function formatClock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The frame every native drill shares: pick a time, play against the clock, see the score
 * against your best. Runs are practice runs kept on the device (see src/lib/best-scores.ts).
 */
export function DrillShell({ slug, intro, rules, durations, defaultDuration, summary, children }: Props) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const [phase, setPhase] = useState<Phase>('ready');
  // Back mid-run asks first; the run's score would be thrown away.
  useLeaveGuard(phase === 'playing');
  const [duration, setDuration] = useState(defaultDuration);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState(0);
  const score = right - wrong;
  const [remaining, setRemaining] = useState(defaultDuration);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [endsAt, setEndsAt] = useState(0);
  const variant = `${duration}s`;
  // Read on every render, so it follows the selected time and a new best shows at once.
  const best = getBestScore(slug, variant);

  const start = () => {
    setRight(0);
    setWrong(0);
    setRemaining(duration);
    setEndsAt(Date.now() + duration * 1000);
    setRun((n) => n + 1);
    setPhase('playing');
  };

  // The clock is read every 200 ms, so a tap can land after time is up but before the run
  // ends on screen. It doesn't count.
  const addPoint = useCallback(() => {
    if (Date.now() < endsAt) setRight((n) => n + 1);
  }, [endsAt]);
  const losePoint = useCallback(() => {
    if (Date.now() < endsAt) setWrong((n) => n + 1);
  }, [endsAt]);

  // An effect event, so the timer sees the latest score without restarting on every point.
  const finish = useEffectEvent(() => {
    const final = Math.max(0, score);
    const newBest = recordScore(slug, variant, final);
    setResult({
      seconds: duration,
      score: final,
      best: getBestScore(slug, variant),
      newBest,
      summary: summary?.(right, wrong),
    });
    hapticFinished();
    setPhase('done');
  });

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const left = (endsAt - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        finish();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [phase, endsAt]);

  if (phase === 'playing') {
    const fraction = Math.max(0, Math.min(1, remaining / duration));
    return (
      <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
        <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          <Text style={[styles.status, { color: palette.text }]} accessibilityLabel={`Time left ${formatClock(remaining)}`}>
            {formatClock(remaining)}
          </Text>
          <Text style={[styles.status, { color: palette.text }]} accessibilityLabel={`Score ${score}`}>
            {score}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View
            style={[styles.progress, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]}
          />
        </View>
        <View key={run} style={styles.flex}>
          {children({ addPoint, losePoint })}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <View style={[styles.card, styles.result, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>
            {formatClock(result.seconds)} RUN
          </Text>
          <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${result.score}`}>
            {result.score}
          </Text>
          {result.summary ? (
            <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{result.summary}</Text>
          ) : null}
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest
              ? 'New personal best'
              : result.best !== null
                ? `Your best: ${result.best}`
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
        </View>
      )}

      <View style={styles.section}>
        {durations.length > 1 ? (
          <>
            <Text style={[styles.caption, { color: palette.textSecondary }]}>TIME</Text>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {durations.map((seconds) => {
                const selected = seconds === duration;
                return (
                  <Pressable
                    key={seconds}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setDuration(seconds)}
                    style={[
                      styles.chip,
                      { borderColor: selected ? palette.tint : palette.border },
                      selected && { backgroundColor: palette.tint },
                    ]}>
                    <Text style={[styles.chipLabel, { color: selected ? palette.onTint : palette.text }]}>
                      {seconds < 60 ? `${seconds}s` : `${seconds / 60} min`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {best !== null ? `Your best at this length: ${best}` : 'No score at this length yet'}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={start}
        style={({ pressed }) => [styles.start, { backgroundColor: palette.tint, opacity: pressed ? 0.8 : 1 }]}>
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 15,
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
  card: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  result: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  status: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 3,
  },
  progress: {
    height: 3,
  },
});
