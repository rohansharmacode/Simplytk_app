import { StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export type FieldProps = {
  /** Shown above the box, and always read out by screen readers. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /**
   * `labelled` (the default) puts the label above the box and the hint under it. `bare` is
   * the box alone, its label as the placeholder: for short forms in a card (posts, comments,
   * account settings) where a heading already says what the box is for.
   */
  variant?: 'labelled' | 'bare';
  placeholder?: string;
  /** A line under the box, also read out as the box's hint. */
  hint?: string;
  multiline?: boolean;
  /** The height of a multiline box. Default 120. */
  minHeight?: number;
  maxLength?: number;
  /** Default 'sentences', which also turns autocorrect on; anything else turns it off. */
  autoCapitalize?: 'none' | 'sentences' | 'characters' | 'words';
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad' | 'numbers-and-punctuation' | 'url' | 'email-address';
  onSubmitEditing?: () => void;
  /** For screens that move the cursor here, e.g. Reply on a comment. */
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>;
};

/** The app's one text box: a labelled box on the `raised` fill, 44 pt or taller. */
export function Field({
  label,
  value,
  onChangeText,
  variant = 'labelled',
  placeholder,
  hint,
  multiline,
  minHeight = 120,
  maxLength,
  autoCapitalize = 'sentences',
  keyboardType,
  onSubmitEditing,
  ref,
}: FieldProps) {
  const palette = usePalette();
  const bare = variant === 'bare';
  const input = (
    <TextInput
      ref={ref}
      accessibilityLabel={label}
      accessibilityHint={hint}
      placeholder={bare ? (placeholder ?? label) : placeholder}
      placeholderTextColor={palette.faint}
      value={value}
      onChangeText={onChangeText}
      multiline={multiline}
      maxLength={maxLength}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCapitalize === 'sentences'}
      keyboardType={keyboardType}
      onSubmitEditing={onSubmitEditing}
      returnKeyType={multiline ? 'default' : 'done'}
      style={[
        styles.input,
        multiline && [styles.tall, { minHeight }],
        { backgroundColor: palette.raised, color: palette.text },
      ]}
    />
  );
  if (bare) return input;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      {input}
      {hint ? <Text style={[styles.hint, { color: palette.textSecondary }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    fontSize: 16,
  },
  tall: { textAlignVertical: 'top', paddingTop: Spacing.three },
  hint: { fontSize: 13, lineHeight: 18 },
});
