import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * The pieces the question-by-question drills (Probability, Probability (Hard), Logical
 * Statements) share. They hold the same look as DrillShell and LevelShell: a status bar with
 * the clock over a thin track, a result card with a 64 pt tabular number.
 */

/** The bar over a run: where you are on the left, the clock on the right, the time left under it. */
export function QuizStatus({
  label,
  clock,
  fraction,
  urgent = false,
}: {
  label: string;
  clock: string;
  /** Share of the clock left, 0 to 1. */
  fraction: number;
  /** Turns the clock red, for the last seconds of a question. */
  urgent?: boolean;
}) {
  const palette = usePalette();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // iOS draws the navigation bar over the screen (header-options.ts); Android's sits above it.
  const top = Platform.OS === 'ios' ? headerHeight : 0;
  return (
    <View style={{ paddingTop: top, backgroundColor: palette.surface }}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        <Text style={[styles.statusLabel, { color: palette.textSecondary }]} accessibilityLabel={`Question ${label}`}>
          {label}
        </Text>
        <Text
          style={[styles.statusClock, { color: urgent ? palette.danger : palette.text }]}
          accessibilityLabel={`Time left ${clock}`}>
          {clock}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View
          style={[
            styles.track,
            {
              backgroundColor: urgent ? palette.danger : palette.tint,
              width: `${Math.max(0, Math.min(1, fraction)) * 100}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

/** The intro and rules on a setup screen. */
export function SetupIntro({ intro, rules }: { intro: string; rules: string[] }) {
  const palette = usePalette();
  return (
    <View style={styles.intro}>
      <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
      {rules.map((rule) => (
        <View key={rule} style={styles.rule}>
          <Text style={[styles.body, { color: palette.tint }]}>•</Text>
          <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
        </View>
      ))}
    </View>
  );
}

export function StartButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.start,
        { backgroundColor: palette.tint },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.startLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

export function PracticeNote() {
  const palette = usePalette();
  return (
    <Text style={[styles.note, { color: palette.textSecondary }]}>
      Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
      simplytk.com for now.
    </Text>
  );
}

/** A small line on a setup screen, like the best so far. */
export function Note({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.note, { color: palette.textSecondary }]}>{children}</Text>;
}

/** The card at the end of a run: caption, the big number, a detail line and the best. */
export function ResultCard({
  caption,
  value,
  outOf,
  detail,
  best,
  newBest,
  children,
}: {
  caption: string;
  value: number;
  outOf?: number;
  detail: string;
  /** The stored best for this kind of run, after this one. */
  best: number | null;
  newBest: boolean;
  children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{caption.toUpperCase()}</Text>
      <View style={styles.scoreRow}>
        <Text
          style={[styles.bigScore, { color: palette.text }]}
          accessibilityLabel={`Final score ${value}${outOf !== undefined ? ` out of ${outOf}` : ''}`}>
          {value}
        </Text>
        {outOf !== undefined ? (
          <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{outOf}</Text>
        ) : null}
      </View>
      <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{detail}</Text>
      <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
        {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
      </Text>
      {children}
    </View>
  );
}

export type OptionTone = 'idle' | 'success' | 'danger' | 'tint';

/** One answer button. Colours show the answer once a pick is made. */
export function OptionButton({
  label,
  tone,
  disabled,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  tone: OptionTone;
  disabled: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const colors = {
    idle: { bg: palette.muted, fg: palette.text },
    success: { bg: palette.successSoft, fg: palette.success },
    danger: { bg: palette.dangerSoft, fg: palette.danger },
    tint: { bg: palette.tintSoft, fg: palette.tint },
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: pressed ? palette.tintSoft : colors.bg },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.optionLabel, { color: colors.fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Skip on the left, the run's tally on the right. */
export function SkipRow({ onSkip, disabled, tally }: { onSkip: () => void; disabled: boolean; tally: string }) {
  const palette = usePalette();
  return (
    <View style={styles.skipRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onSkip}
        hitSlop={8}
        style={({ pressed }) => [styles.skip, (disabled || pressed) && { opacity: 0.5 }]}>
        <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
      </Pressable>
      <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{tally}</Text>
    </View>
  );
}

/** A heading over a section of a result screen, like "Missed". */
export function SectionTitle({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: palette.text }]}>
      {children}
    </Text>
  );
}

export const partStyles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  board: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  options: {
    gap: Spacing.two,
  },
  section: {
    gap: Spacing.two,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLabel: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '500',
    ...Tabular,
  },
  statusClock: {
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  track: {
    height: 3,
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
  option: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
  },
  optionLabel: {
    fontSize: 17,
    fontWeight: '500',
    ...Tabular,
  },
  skipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  skip: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
});
