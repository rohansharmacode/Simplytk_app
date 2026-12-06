import { SymbolView } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import type { Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { numericText } from '@/lib/grades/book';
import type { SaveState } from '@/lib/grades/store';

/**
 * The grades tracker's form pieces: rows of an inset grouped list (`Group`) with a label on
 * the left and a field on the right, number fields that keep what is being typed, and the
 * quiet saved line.
 */

/** One row of a form group: a label, then whatever edits it. */
export function FormRow({ label, children }: { label: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.rowEnd}>{children}</View>
    </View>
  );
}

const format = (value: number | null) => (value === null || !Number.isFinite(value) ? '' : String(value));

/**
 * A number field. It holds the text as typed ("67." on the way to "67.5") and reports the
 * number it reads as; when the number changes from outside, the text follows.
 */
export function NumberInput({
  value,
  onChange,
  read,
  label,
  placeholder,
  decimals = true,
  suffix,
  invalid,
  bold,
  width = 64,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Turns the typed text into the stored number. */
  read: (text: string) => number | null;
  /** For screen readers. */
  label: string;
  placeholder?: string;
  decimals?: boolean;
  suffix?: string;
  invalid?: boolean;
  bold?: boolean;
  width?: number;
}) {
  const palette = usePalette();
  const [text, setText] = useState(format(value));
  const [shown, setShown] = useState(value);
  // A new value from outside (a preset, a reload) replaces the text unless it already says it.
  if (!Object.is(shown, value)) {
    setShown(value);
    if (!Object.is(read(text), value)) setText(format(value));
  }
  return (
    <View style={styles.numberWrap}>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={invalid ? 'Doesn’t add up yet' : undefined}
        value={text}
        placeholder={placeholder}
        placeholderTextColor={palette.faint}
        keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
        returnKeyType="done"
        selectTextOnFocus
        maxLength={6}
        onChangeText={(raw) => {
          const next = numericText(raw, decimals);
          setText(next);
          const number = read(next);
          setShown(number);
          onChange(number);
        }}
        // A mark typed over 100 shows as the 100 it was saved as.
        onBlur={() => setText(format(value))}
        style={[
          styles.number,
          Tabular,
          { width, color: invalid ? palette.danger : palette.text, backgroundColor: palette.raised },
          bold && styles.bold,
        ]}
      />
      {suffix ? <Text style={[styles.suffix, { color: palette.textSecondary }]}>{suffix}</Text> : null}
    </View>
  );
}

/** A text field that fills the rest of its row. */
export function NameInput({
  value,
  onChange,
  label,
  placeholder,
  maxLength,
  autoFocus,
  alignRight,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  maxLength: number;
  autoFocus?: boolean;
  /** As a value at the end of a form row. */
  alignRight?: boolean;
}) {
  const palette = usePalette();
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={palette.faint}
      maxLength={maxLength}
      autoFocus={autoFocus}
      autoCapitalize="words"
      returnKeyType="done"
      style={[styles.name, alignRight && styles.right, { color: palette.text }]}
    />
  );
}

/** A tinted text row that adds something: "Add module". */
export function ActionRow({
  label,
  icon,
  onPress,
  destructive,
  disabled,
}: {
  label: string;
  icon: Icon;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const palette = usePalette();
  const color = destructive ? palette.danger : palette.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: palette.muted }, disabled && { opacity: 0.4 }]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={18} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** "Saving…", "Saved", or a failed save with a retry. Nothing before the first edit. */
export function SaveStatus({ state, error, onRetry }: { state: SaveState; error: string | null; onRetry: () => void }) {
  const palette = usePalette();
  if (state === 'idle') return null;
  if (state === 'failed') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Couldn’t save your grades. Try again"
        accessibilityHint={error ?? undefined}
        accessibilityLiveRegion="polite"
        onPress={onRetry}
        hitSlop={8}
        style={({ pressed }) => [styles.status, pressed && { opacity: 0.6 }]}>
        <SymbolView
          name={{ ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' }}
          tintColor={palette.danger}
          size={14}
        />
        <Text style={[styles.statusText, { color: palette.danger }]}>Couldn’t save. Tap to try again.</Text>
      </Pressable>
    );
  }
  const saved = state === 'saved';
  return (
    <View accessibilityLiveRegion="polite" style={styles.status}>
      {saved ? (
        <SymbolView name={{ ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' }} tintColor={palette.faint} size={14} />
      ) : null}
      <Text style={[styles.statusText, { color: palette.faint }]}>{saved ? 'Saved to your account' : 'Saving…'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 52,
  },
  label: {
    flex: 1,
    fontSize: 16,
  },
  rowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  numberWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  number: {
    minHeight: 36,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    fontSize: 16,
    textAlign: 'right',
  },
  bold: {
    fontWeight: '600',
  },
  suffix: {
    fontSize: 15,
    width: 14,
  },
  name: {
    flex: 1,
    minHeight: 36,
    fontSize: 16,
    paddingVertical: Spacing.one,
  },
  right: {
    textAlign: 'right',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: -Spacing.three,
  },
  statusText: {
    fontSize: 13,
  },
});
