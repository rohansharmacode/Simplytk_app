import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';

/**
 * The pieces Sequences and Switch share. They look like DrillShell (ready screen, a clock
 * bar while playing, a result card against your best) but each drill keeps its own state,
 * because both show more than a score: the missed review, the level ladder.
 */

export function formatClock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Seconds left in a run, counted from the wall clock so a busy frame never slows it.
 * `onEnd` runs once when the time is up. A new `run` number starts a fresh clock.
 */
export function useCountdown(active: boolean, run: number, seconds: number, onEnd: () => void) {
  // Tagged with its run, so a new run reads the full time before its first tick.
  const [tick, setTick] = useState({ run, left: seconds });
  const endsAt = useRef(0);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    if (!active) return;
    endsAt.current = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const left = (endsAt.current - Date.now()) / 1000;
      setTick({ run, left });
      if (left <= 0) {
        clearInterval(timer);
        end();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [active, run, seconds]);

  return tick.run === run ? tick.left : seconds;
}

/** The bar over a run: the clock, then the drill's own numbers, and a progress line. */
export function RunBar({
  remaining,
  seconds,
  stats,
}: {
  remaining: number;
  seconds: number;
  stats: { label: string; value: string }[];
}) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const fraction = Math.max(0, Math.min(1, remaining / seconds));
  return (
    <View style={{ paddingTop: headerInset }}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        <Text style={[styles.status, Tabular, { color: palette.text }]} accessibilityLabel={`Time left ${formatClock(remaining)}`}>
          {formatClock(remaining)}
        </Text>
        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.stat} accessible accessibilityLabel={`${stat.label} ${stat.value}`}>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{stat.label.toUpperCase()}</Text>
              <Text style={[styles.status, Tabular, { color: palette.text }]}>{stat.value}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View style={[styles.track, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]} />
      </View>
    </View>
  );
}

export type FrameResult = {
  seconds: number;
  score: number;
  /** Lines under the score: the run's detail, the site's benchmark. */
  lines: string[];
  newBest: boolean;
  best: number | null;
};

/** The ready and result screen: intro or result card, then Start and the practice note. */
export function Lobby({
  intro,
  rules,
  example,
  result,
  review,
  best,
  links,
  onStart,
}: {
  intro: string;
  rules: string[];
  /** Shown on the ready screen under the rules. */
  example?: ReactNode;
  result: FrameResult | null;
  /** Shown under the result card. */
  review?: ReactNode;
  best: number | null;
  /** Links to the drill's other versions, under the start button. */
  links?: ReactNode;
  onStart: () => void;
}) {
  const palette = usePalette();
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {result ? (
        <View style={[styles.card, styles.result, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>{formatClock(result.seconds)} RUN</Text>
          <Text style={[styles.bigScore, Tabular, { color: palette.text }]} accessibilityLabel="Final score">
            {result.score}
          </Text>
          {result.lines.map((line) => (
            <Text key={line} style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
              {line}
            </Text>
          ))}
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
          {example}
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}` : 'No score yet'}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: palette.tint },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.startLabel, { color: palette.onTint }]}>{result ? 'Play again' : 'Start'}</Text>
      </Pressable>

      {links}

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.
      </Text>

      {result ? review : null}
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
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.five,
  },
  stat: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  status: {
    fontSize: 20,
    fontWeight: '700',
  },
  track: {
    height: 3,
  },
});
