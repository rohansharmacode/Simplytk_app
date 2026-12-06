import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { formatClock } from '@/lib/oa/format-clock';

/**
 * The pieces the website's OA drills share in the app (sequences, probability, numerical
 * reasoning, data statements, Fermi): a lobby, a run header with the clock, option buttons,
 * a result card and review cards. The frames themselves differ per drill, as on the site.
 */

/** Seconds left until `deadline` (a Date.now() time), read off the wall clock. Calls `onEnd` once. */
export function useCountdown(deadline: number | null, onEnd: () => void): number {
  const [left, setLeft] = useState(() => (deadline === null ? 0 : Math.max(0, (deadline - Date.now()) / 1000)));
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const remaining = Math.max(0, (deadline - Date.now()) / 1000);
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        end();
      }
    };
    const timer = setInterval(tick, 200);
    tick();
    return () => clearInterval(timer);
  }, [deadline]);
  return left;
}

/** Whole seconds for a clock: 119.2 shows as 120 until it has really gone. */
export function clockSeconds(left: number): number {
  return Math.max(0, Math.ceil(left));
}

export function DrillScroll({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/** The start screen: what the run is, its rules, any settings, the best so far and Start. */
export function Lobby({
  heading,
  intro,
  rules,
  settings,
  best,
  onStart,
  startLabel = 'Start',
  footnote,
  children,
}: {
  heading: string;
  intro: string;
  rules: string[];
  settings?: ReactNode;
  best?: string;
  onStart: () => void;
  startLabel?: string;
  footnote?: string;
  /** Extra content under the rules, like a worked example. */
  children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <>
      <View style={styles.intro}>
        <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
          {heading}
        </Text>
        <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
        {rules.map((rule) => (
          <View key={rule} style={styles.rule}>
            <Text style={[styles.body, { color: palette.tint }]}>•</Text>
            <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
          </View>
        ))}
      </View>
      {children}
      {settings}
      {best ? <Text style={[styles.note, { color: palette.textSecondary }]}>{best}</Text> : null}
      <StartButton label={startLabel} onPress={onStart} />
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {footnote ??
          'Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.'}
      </Text>
    </>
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

/** A labelled row of choices on a lobby, like the time picker of the other drills. */
export function ChoiceRow<T extends string | number>({
  label,
  options,
  value,
  onChange,
  format = String,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format?: (value: T) => string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{label.toUpperCase()}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={String(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label}: ${format(option)}`}
              onPress={() => onChange(option)}
              style={({ pressed }) => [
                styles.chip,
                { borderColor: selected ? palette.tint : palette.border },
                selected && { backgroundColor: palette.tint },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <Text style={[styles.chipLabel, { color: selected ? palette.onTint : palette.text }]}>
                {format(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** A switch-like setting on a lobby, as a full-width toggle row. */
export function ToggleSetting({
  label,
  note,
  on,
  onChange,
}: {
  label: string;
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      accessibilityHint={note}
      onPress={() => onChange(!on)}
      style={[styles.toggle, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
      <View style={styles.flex}>
        <Text style={[styles.toggleLabel, { color: palette.text }]}>{label}</Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>{note}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: on ? palette.tint : palette.raised }]}>
        <View style={[styles.thumb, { backgroundColor: palette.surface }, on && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

/** The bar over a run: where you are on the left, the clock on the right, a progress line under it. */
export function RunHeader({
  left,
  seconds,
  total,
  urgent = false,
  short = false,
}: {
  left: string;
  /** Seconds left, as a float. */
  seconds: number;
  /** The clock's full length, for the progress line. */
  total: number;
  urgent?: boolean;
  /** Write the clock as "45s" rather than "0:45", as the site's sprints do. */
  short?: boolean;
}) {
  const palette = usePalette();
  const whole = clockSeconds(seconds);
  const fraction = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <View>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        <Text style={[styles.statusLeft, Tabular, { color: palette.textSecondary }]}>{left}</Text>
        <Text
          style={[styles.status, Tabular, { color: urgent ? palette.danger : palette.text }]}
          accessibilityRole="timer"
          accessibilityLabel={`${formatClock(whole)} left`}>
          {short ? `${whole}s` : formatClock(whole)}
        </Text>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: palette.muted }]}>
        <View style={[styles.progress, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]} />
      </View>
    </View>
  );
}

export type OptionState = 'idle' | 'picked' | 'right' | 'wrong';

/** One multiple-choice option: 52 pt high, a number on the left, the value in the middle. */
export function OptionButton({
  label,
  number,
  state = 'idle',
  disabled,
  onPress,
  accessibilityLabel,
  align = 'center',
}: {
  label: string;
  number?: number;
  state?: OptionState;
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  align?: 'center' | 'left';
}) {
  const palette = usePalette();
  const fill =
    state === 'right'
      ? palette.successSoft
      : state === 'wrong'
        ? palette.dangerSoft
        : state === 'picked'
          ? palette.tint
          : palette.surface;
  const color =
    state === 'right' ? palette.success : state === 'wrong' ? palette.danger : state === 'picked' ? palette.onTint : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected: state === 'picked' }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: fill, borderColor: state === 'idle' ? palette.border : 'transparent' },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      {number !== undefined ? (
        <Text style={[styles.optionNumber, { color: state === 'picked' ? palette.onTint : palette.faint }]}>
          {number}
        </Text>
      ) : null}
      <Text style={[styles.optionLabel, Tabular, { color, textAlign: align }]}>{label}</Text>
    </Pressable>
  );
}

/** A quiet text button under a question, like Skip. 44 pt tall. */
export function TextButton({
  label,
  onPress,
  disabled,
  tone = 'muted',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'muted' | 'tint';
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && { opacity: 0.5 }]}>
      <Text style={[styles.textButtonLabel, { color: tone === 'tint' ? palette.tint : palette.textSecondary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The result of a run: a caption, a big number (out of a total, maybe), lines under it, the best. */
export function ResultCard({
  caption,
  value,
  outOf,
  lines,
  newBest,
  best,
}: {
  caption: string;
  value: number;
  outOf?: number;
  lines: string[];
  newBest: boolean;
  best: number | null;
}) {
  const palette = usePalette();
  return (
    <Card style={styles.result}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{caption.toUpperCase()}</Text>
      <View style={styles.scoreRow}>
        <Text
          style={[styles.bigScore, Tabular, { color: palette.text }]}
          accessibilityLabel={outOf !== undefined ? `Final score ${value} out of ${outOf}` : `Final score ${value}`}>
          {value}
        </Text>
        {outOf !== undefined ? (
          <Text style={[styles.outOf, Tabular, { color: palette.textSecondary }]}>/{outOf}</Text>
        ) : null}
      </View>
      {lines.map((line) => (
        <Text key={line} style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
          {line}
        </Text>
      ))}
      <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
        {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No best yet'}
      </Text>
    </Card>
  );
}

/** A heading over the review list. */
export function ReviewHeading({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <Text style={[styles.reviewHeading, { color: palette.text }]} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** One missed question in a review. */
export function ReviewCard({ kicker, children }: { kicker?: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <Card style={styles.reviewCard}>
      {kicker ? <Text style={[styles.caption, { color: palette.textSecondary }]}>{kicker.toUpperCase()}</Text> : null}
      {children}
    </Card>
  );
}

/** Text inside a review card: `strong` for the question, plain for the working. */
export function ReviewText({ children, strong }: { children: ReactNode; strong?: boolean }) {
  const palette = usePalette();
  return (
    <Text
      style={[
        strong ? styles.reviewStrong : styles.reviewBody,
        Tabular,
        { color: strong ? palette.text : palette.textSecondary },
      ]}>
      {children}
    </Text>
  );
}

export const kitStyles = StyleSheet.create({
  board: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  options: {
    gap: Spacing.two,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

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
  heading: {
    fontSize: 20,
    fontWeight: '700',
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
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    minHeight: 44,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  track: {
    width: 51,
    height: 31,
    borderRadius: Radius.pill,
    padding: 2,
  },
  thumb: {
    width: 27,
    height: 27,
    borderRadius: Radius.pill,
  },
  thumbOn: {
    alignSelf: 'flex-end',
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLeft: {
    fontSize: 15,
    fontWeight: '500',
    flexShrink: 1,
  },
  status: {
    fontSize: 22,
    fontWeight: '700',
  },
  progressTrack: {
    height: 3,
  },
  progress: {
    height: 3,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  optionNumber: {
    width: 14,
    fontSize: 12,
    fontWeight: '500',
  },
  optionLabel: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
  },
  textButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  result: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
  },
  outOf: {
    fontSize: 24,
    fontWeight: '500',
  },
  reviewHeading: {
    fontSize: 20,
    fontWeight: '700',
  },
  reviewCard: {
    padding: Spacing.four,
    gap: Spacing.two,
  },
  reviewStrong: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  reviewBody: {
    fontSize: 14,
    lineHeight: 20,
  },
});
