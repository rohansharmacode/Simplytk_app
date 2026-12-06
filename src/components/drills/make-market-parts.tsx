import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';

/**
 * The pieces the markets drills share (Make a Market, Dice and Card Markets, Fermi, Pot Odds).
 * They run in rounds with settings to pick, so they don't fit DrillShell or LevelShell, but they
 * keep the same look: intro and rules, choices as pills, a Start button, a result card with the
 * best kept on the phone, and a status bar over the board while playing.
 */

/**
 * Whole seconds left until `deadline`, ticking four times a second, and `onExpire` once when it
 * passes. A null deadline stops the clock. `total` caps the first reading, before the first tick.
 */
export function useCountdown(deadline: number | null, total: number, onExpire: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) {
        clearInterval(timer);
        expire();
      }
    };
    const timer = setInterval(tick, 250);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [deadline]);

  if (deadline === null) return total;
  return Math.max(0, Math.min(total, Math.ceil((deadline - now) / 1000)));
}

/** The screen before a run and after one: the result (or the intro), the choices, Start. */
export function PracticeScreen({
  result,
  intro,
  rules,
  children,
  bestNote,
  startLabel,
  onStart,
}: {
  /** The last run's result, shown in place of the intro. */
  result?: ReactNode;
  intro: string;
  rules: string[];
  /** The setup's choices. */
  children?: ReactNode;
  bestNote: string;
  startLabel: string;
  onStart: () => void;
}) {
  const palette = usePalette();
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {result ?? (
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

      {children ? <View style={styles.section}>{children}</View> : null}

      <Text style={[styles.note, { color: palette.textSecondary }]}>{bestNote}</Text>

      <PrimaryButton label={startLabel} onPress={onStart} />

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>
    </ScrollView>
  );
}

/** A row of choices as pills, under a small caption. */
export function OptionChips<T extends string | number>({
  caption,
  options,
  value,
  onChange,
  note,
}: {
  caption: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** A line under the pills, like what the chosen setup is. */
  note?: string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.options}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{caption.toUpperCase()}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={caption}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.chip,
                { borderColor: selected ? palette.tint : palette.border },
                selected && { backgroundColor: palette.tint },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.chipLabel, { color: selected ? palette.onTint : palette.text }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{note}</Text> : null}
    </View>
  );
}

/** A number with minus and plus buttons, for the custom setup. */
export function Stepper({
  label,
  value,
  min,
  max,
  onStep,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onStep: (delta: number) => void;
}) {
  const palette = usePalette();
  const button = (delta: number, symbol: string, name: string) => {
    const disabled = delta < 0 ? value <= min : value >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${label.toLowerCase()}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onStep(delta)}
        style={({ pressed }) => [
          styles.stepButton,
          { backgroundColor: palette.raised, opacity: disabled ? 0.4 : 1 },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.stepSymbol, { color: palette.text }]}>{symbol}</Text>
      </Pressable>
    );
  };
  return (
    <View style={[styles.stepper, { borderColor: palette.border }]}>
      <View style={styles.flex}>
        <Text style={[styles.body, { color: palette.text }]}>{label}</Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {min} to {max}
        </Text>
      </View>
      {button(-1, '−', 'Fewer')}
      <Text style={[styles.stepValue, { color: palette.text }]} accessibilityLabel={`${label} ${value}`}>
        {value}
      </Text>
      {button(1, '+', 'More')}
    </View>
  );
}

/** The blue pill every run starts with. */
export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.start,
        { backgroundColor: palette.tint, opacity: disabled ? 0.4 : 1 },
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.startLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

/** A trade button: the side on top, its price under it. Filled for a trade, soft for a pass. */
export function SideButton({
  label,
  price,
  onPress,
  soft,
}: {
  label: string;
  price?: string;
  onPress: () => void;
  soft?: boolean;
}) {
  const palette = usePalette();
  const color = soft ? palette.tint : palette.onTint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={price ? `${label} at ${price}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.side,
        { backgroundColor: soft ? palette.tintSoft : palette.tint },
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.sideLabel, { color }]}>{label}</Text>
      {price ? <Text style={[styles.sidePrice, { color }]}>{price}</Text> : null}
    </Pressable>
  );
}

/** The card a finished run shows: caption, the big number, detail lines, and the best. */
export function ResultCard({
  caption,
  value,
  suffix,
  lines = [],
  bestLine,
  newBest,
  children,
}: {
  caption: string;
  value: string;
  /** Small text after the number, like "/1000". */
  suffix?: string;
  lines?: string[];
  bestLine: string;
  newBest: boolean;
  children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.card, styles.result, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{caption.toUpperCase()}</Text>
      <View style={styles.scoreRow}>
        <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${value}`}>
          {value}
        </Text>
        {suffix ? <Text style={[styles.suffix, { color: palette.textSecondary }]}>{suffix}</Text> : null}
      </View>
      {lines.map((line) => (
        <Text key={line} style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
          {line}
        </Text>
      ))}
      <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>{bestLine}</Text>
      {children}
    </View>
  );
}

/** "New personal best", "Your best: 12" or "No score this time", as the shells word it. */
export function bestLine(newBest: boolean, best: string | null): string {
  if (newBest) return 'New personal best';
  return best !== null ? `Your best: ${best}` : 'No score this time';
}

/** The bar over the board while playing: items spread across, an optional clock track under. */
export function PlayBar({ items, fraction }: { items: { label: string; value: string; color?: string }[]; fraction?: number }) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  return (
    <View style={{ paddingTop: headerInset }}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        {items.map((item, index) => (
          <View
            key={item.label}
            style={[styles.barItem, index === items.length - 1 && items.length > 1 && styles.barItemEnd]}
            accessible
            accessibilityLabel={`${item.label} ${item.value}`}>
            <Text style={[styles.barLabel, { color: palette.textSecondary }]}>{item.label.toUpperCase()}</Text>
            <Text style={[styles.status, { color: item.color ?? palette.text }]}>{item.value}</Text>
          </View>
        ))}
      </View>
      {fraction !== undefined ? (
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View
            style={[
              styles.progress,
              { backgroundColor: palette.tint, width: `${Math.max(0, Math.min(1, fraction)) * 100}%` },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

/** One line of a breakdown: label on the left, value on the right, an optional hint under. */
export function StatRow({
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
    <View style={styles.statRow}>
      <View style={styles.statLine}>
        <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{label}</Text>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
      </View>
      {hint ? <Text style={[styles.note, { color: palette.textSecondary }]}>{hint}</Text> : null}
    </View>
  );
}

/** A card holding StatRows or notes. */
export function DetailCard({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={[styles.card, styles.detail, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {children}
    </View>
  );
}

/**
 * Dice or cards in a row. A null face is hidden ("?"); `highlight` marks the ones just revealed.
 */
export function AssetTiles({ faces, highlight }: { faces: (string | null)[]; highlight?: boolean[] }) {
  const palette = usePalette();
  return (
    <View style={styles.tiles}>
      {faces.map((face, index) => {
        const lit = highlight?.[index] ?? false;
        return (
          <View
            key={index}
            accessible
            accessibilityLabel={face === null ? 'Hidden' : face}
            style={[
              styles.tile,
              {
                backgroundColor: lit ? palette.tintSoft : face === null ? palette.muted : palette.surface,
                borderColor: lit ? palette.tint : palette.border,
              },
            ]}>
            <Text
              style={[
                styles.tileText,
                { color: lit ? palette.tint : face === null ? palette.textSecondary : palette.text },
              ]}>
              {face ?? '?'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export const marketStyles = StyleSheet.create({
  play: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  stack: {
    gap: Spacing.four,
  },
  at: {
    paddingBottom: Spacing.four,
  },
  centre: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  centered: {
    textAlign: 'center',
  },
  headline: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  big: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
    ...Tabular,
  },
  mid: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    textAlign: 'center',
    ...Tabular,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
  inputs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  field: {
    flex: 1,
    gap: Spacing.one,
  },
  input: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    minHeight: 56,
    borderWidth: 1.5,
    borderRadius: Radius.small,
    ...Tabular,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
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
  rule: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  section: {
    gap: Spacing.four,
  },
  options: {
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
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSymbol: {
    fontSize: 22,
    fontWeight: '600',
  },
  stepValue: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  start: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.five,
    borderRadius: Radius.pill,
  },
  side: {
    flex: 1,
    minHeight: 64,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  sideLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  sidePrice: {
    fontSize: 14,
    fontWeight: '500',
    ...Tabular,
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
  detail: {
    padding: Spacing.four,
    gap: Spacing.three,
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
  suffix: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barItem: {
    gap: 2,
  },
  barItemEnd: {
    alignItems: 'flex-end',
  },
  barLabel: {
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
  progress: {
    height: 3,
  },
  statRow: {
    gap: 2,
  },
  statLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    columnGap: Spacing.three,
  },
  statLabel: {
    fontSize: 15,
    lineHeight: 20,
    flexShrink: 1,
  },
  statValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    ...Tabular,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  tile: {
    width: 48,
    height: 60,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
});
