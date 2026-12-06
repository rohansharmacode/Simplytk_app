import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * A labelled text box for Cold Email AI. The look of the AI tools' `Field`, with the
 * keyboard settings an address, a link or a name needs (no capitals in an email, a URL
 * keyboard for LinkedIn) and the site's length caps.
 */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  minHeight = 110,
  hint,
  input,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  minHeight?: number;
  hint?: ReactNode;
  /** Passed to the text box: keyboardType, autoCapitalize, maxLength, onEndEditing. */
  input?: Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'multiline' | 'style'>;
}) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={palette.faint}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        {...input}
        style={[
          styles.input,
          { color: palette.text, backgroundColor: palette.raised },
          multiline && { minHeight, textAlignVertical: 'top', paddingTop: Spacing.three, paddingBottom: Spacing.three },
        ]}
      />
      {typeof hint === 'string' ? <Text style={[styles.hint, { color: palette.faint }]}>{hint}</Text> : hint}
    </View>
  );
}

/** Keyboard settings for an email address. */
export const EMAIL_INPUT: TextInputProps = {
  keyboardType: 'email-address',
  autoCapitalize: 'none',
  autoCorrect: false,
  autoComplete: 'off',
  textContentType: 'none',
};

/**
 * A small text button in the tint colour, for actions that sit beside each other on a card:
 * Copy, Gmail, Sent it. It says "Copied" for a moment after a copy.
 */
export function ActionLink({
  label,
  onPress,
  accessibilityLabel,
  tone = 'tint',
  disabled,
  confirm,
}: {
  label: string;
  onPress: () => void | Promise<void>;
  accessibilityLabel?: string;
  tone?: 'tint' | 'danger' | 'quiet';
  disabled?: boolean;
  /** Shown in place of the label for two seconds after a press, e.g. "Copied". */
  confirm?: string;
}) {
  const palette = usePalette();
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => setConfirmed(false), 2000);
    return () => clearTimeout(timer);
  }, [confirmed]);
  const color = tone === 'danger' ? palette.danger : tone === 'quiet' ? palette.textSecondary : palette.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={async () => {
        try {
          await onPress();
        } catch {
          // The caller shows its own error; nothing to confirm.
          return;
        }
        if (confirm) {
          setConfirmed(true);
          AccessibilityInfo.announceForAccessibility(confirm);
        }
      }}
      style={({ pressed }) => [styles.action, (pressed || disabled) && { opacity: 0.5 }]}>
      <Text style={[styles.actionLabel, { color }]}>{confirmed && confirm ? confirm : label}</Text>
    </Pressable>
  );
}

/** A row of ActionLinks that wraps onto a second line when the text is large. */
export function ActionRow({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    minHeight: 46,
    fontSize: 16,
    lineHeight: 22,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  action: {
    paddingVertical: Spacing.one,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
  },
});
