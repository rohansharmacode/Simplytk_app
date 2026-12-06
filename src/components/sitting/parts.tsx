import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type KeyboardTypeOptions } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * The pieces the timed sittings' boards are built from (src/components/sitting/*): options
 * to tap, answer boxes, tables, a row of actions and the review list. One look across the
 * Wonderlic-style, Capp-style, EY-style, SIG-style and Maven-style sittings.
 */

/** A paragraph of question text. */
export function Prose({ children, muted, size = 'body' }: { children: ReactNode; muted?: boolean; size?: 'body' | 'lead' | 'small' }) {
  const palette = usePalette();
  return (
    <Text
      style={[
        size === 'lead' ? styles.lead : size === 'small' ? styles.small : styles.body,
        { color: muted ? palette.textSecondary : palette.text },
      ]}>
      {children}
    </Text>
  );
}

/** A tappable answer: an option, a ranked response, a row to rank. 44 pt or taller. */
export function Choice({
  label,
  badge,
  selected,
  onPress,
  accessibilityLabel,
  disabled,
}: {
  label: ReactNode;
  /** A small square before the label: an option's letter, or a rank. */
  badge?: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? (typeof label === 'string' ? label : undefined)}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: selected ? palette.tintSoft : palette.surface,
          borderColor: selected ? palette.tint : palette.hair,
        },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      {badge !== undefined ? (
        <View style={[styles.badge, { backgroundColor: selected ? palette.tint : palette.raised }]}>
          <Text style={[styles.badgeText, Tabular, { color: selected ? palette.onTint : palette.textSecondary }]}>{badge}</Text>
        </View>
      ) : null}
      <View style={styles.flex}>
        {typeof label === 'string' ? <Text style={[styles.body, Tabular, { color: palette.text }]}>{label}</Text> : label}
      </View>
    </Pressable>
  );
}

/** One typed answer box, with a unit before or after it. */
export function AnswerBox({
  value,
  onChangeText,
  label,
  prefix,
  suffix,
  keyboardType = 'decimal-pad',
  width = 160,
  autoFocus,
  autoCapitalize = 'none',
  onSubmit,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  /** Read out by screen readers. */
  label: string;
  prefix?: string;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  width?: number | '100%';
  autoFocus?: boolean;
  autoCapitalize?: 'none' | 'characters';
  onSubmit?: () => void;
  placeholder?: string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.boxRow}>
      {prefix ? <Text style={[styles.unit, { color: palette.text }]}>{prefix}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete="off"
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        submitBehavior={onSubmit ? 'submit' : 'blurAndSubmit'}
        maxLength={24}
        placeholder={placeholder}
        placeholderTextColor={palette.faint}
        selectionColor={palette.tint}
        style={[styles.box, Tabular, { width, color: palette.text, backgroundColor: palette.surface, borderColor: palette.hair }]}
      />
      {suffix ? <Text style={[styles.unit, { color: palette.text }]}>{suffix}</Text> : null}
    </View>
  );
}

/** A quiet text button: Skip, Clear, Flag. */
export function TextAction({
  label,
  onPress,
  disabled,
  tone = 'tint',
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'tint' | 'muted';
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textAction, (disabled || pressed) && { opacity: disabled ? 0.4 : 0.6 }]}>
      <Text style={[styles.textActionLabel, { color: tone === 'tint' ? palette.tint : palette.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

/** The line of small grey status text over a board: "12 / 50", "Tap your number 2 of 5." */
export function Status({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <Text accessibilityLiveRegion="polite" style={[styles.small, Tabular, { color: palette.textSecondary }]}>
      {children}
    </Text>
  );
}

/**
 * A table of figures, scrolling sideways when it is wider than the phone. The first column
 * is the row heading; `missing` cells print as a question mark to work out.
 */
export function FigureTable({
  title,
  head,
  rows,
}: {
  title?: string;
  head: string[];
  rows: { label: string; cells: (string | null)[] }[];
}) {
  const palette = usePalette();
  const cell = (text: string | null, key: string | number, heading: boolean, first: boolean) => (
    <View key={key} style={[styles.cell, first ? styles.firstCell : null, { borderColor: palette.hair }]}>
      <Text
        style={[
          heading ? styles.cellHead : styles.cellText,
          Tabular,
          { color: text === null ? palette.tint : heading ? palette.textSecondary : palette.text, textAlign: first ? 'left' : 'right' },
        ]}>
        {text === null ? '?' : text}
      </Text>
    </View>
  );
  return (
    <View style={styles.tableWrap}>
      {title ? <Text style={[styles.tableTitle, { color: palette.text }]}>{title}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={[styles.table, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
          <View style={[styles.tableRow, { backgroundColor: palette.raised }]}>
            {head.map((text, i) => cell(text, i, true, i === 0))}
          </View>
          {rows.map((row, r) => (
            <View key={r} style={styles.tableRow}>
              {cell(row.label, 'label', true, true)}
              {row.cells.map((text, c) => cell(text, c, false, false))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/** The board's bottom row: quiet actions on the left, the main button on the right. */
export function ActionRow({ children }: { children: ReactNode }) {
  return <View style={styles.actionRow}>{children}</View>;
}

/** A titled list of reviewed questions after a sitting. */
export function ReviewList({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.review}>
      <Text accessibilityRole="header" style={[styles.reviewTitle, { color: palette.text }]}>
        {title}
      </Text>
      {note ? <Prose muted size="small">{note}</Prose> : null}
      {children}
    </View>
  );
}

/** One reviewed question: its label, what it was, and the answer with its working. */
export function ReviewCard({ kicker, status, tone, children }: { kicker: string; status?: string; tone?: 'right' | 'wrong' | 'blank'; children: ReactNode }) {
  const palette = usePalette();
  const color = tone === 'right' ? palette.success : tone === 'wrong' ? palette.danger : palette.textSecondary;
  return (
    <Card style={styles.reviewCard}>
      <View style={styles.reviewHead}>
        <Kicker>{kicker}</Kicker>
        {status ? <Text style={[styles.reviewStatus, { color }]}>{status}</Text> : null}
      </View>
      {children}
    </Card>
  );
}

/** A label and a value on one line, for a result's section tallies. */
export function TallyRow({ label, value }: { label: string; value: string }) {
  const palette = usePalette();
  return (
    <View style={styles.tally}>
      <Text style={[styles.tallyLabel, { color: palette.text }]}>{label}</Text>
      <Text style={[styles.small, Tabular, styles.tallyValue, { color: palette.textSecondary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { fontSize: 16, lineHeight: 23 },
  lead: { fontSize: 18, lineHeight: 26, fontWeight: '500' },
  small: { fontSize: 13, lineHeight: 18 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 13, fontWeight: '700' },
  boxRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  unit: { fontSize: 20, fontWeight: '600' },
  box: {
    minHeight: 50,
    borderRadius: Radius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 20,
    fontWeight: '600',
  },
  textAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.one },
  textActionLabel: { fontSize: 16, fontWeight: '600' },
  tableWrap: { gap: Spacing.two },
  tableTitle: { fontSize: 15, fontWeight: '600' },
  table: { borderWidth: 1, borderRadius: Radius.small, overflow: 'hidden' },
  tableRow: { flexDirection: 'row' },
  cell: {
    minWidth: 76,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  firstCell: { minWidth: 104 },
  cellHead: { fontSize: 13, fontWeight: '600' },
  cellText: { fontSize: 15 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    flexWrap: 'wrap',
  },
  review: { gap: Spacing.three },
  reviewTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  reviewCard: { gap: Spacing.two },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  reviewStatus: { fontSize: 13, fontWeight: '700' },
  tally: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.three, flexWrap: 'wrap' },
  tallyLabel: { fontSize: 15, fontWeight: '600' },
  tallyValue: { flexShrink: 1, textAlign: 'right' },
});
