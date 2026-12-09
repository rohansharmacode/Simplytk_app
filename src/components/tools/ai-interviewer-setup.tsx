import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Button, Chip, type Icon } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { RatedCv } from '@/lib/ai-interviewer-api';
import { cvLabel } from '@/lib/ai-interviewer';
import type { UploadedFile } from '@/lib/site-api';

/**
 * The AI Interviewer's setup pieces: two-up option tiles (length, difficulty), the ideas
 * for what to be interviewed on, and the CV choice.
 */

/** Two or three side by side options, each with a line under its name. One is chosen. */
export function ChoiceTiles<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: T; label: string; detail: string; icon: Icon }[];
  value: T;
  onChange: (key: T) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.tiles}>
        {options.map((option) => {
          const selected = option.key === value;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option.label}, ${option.detail}`}
              onPress={() => onChange(option.key)}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: selected ? palette.tintSoft : palette.raised,
                  borderColor: selected ? palette.tint : 'transparent',
                },
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{ ...option.icon, web: option.icon.android }}
                tintColor={selected ? palette.tint : palette.textSecondary}
                size={18}
              />
              <Text style={[styles.tileTitle, { color: palette.text }]}>{option.label}</Text>
              <Text style={[styles.tileDetail, { color: palette.textSecondary }]}>{option.detail}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Ideas for what to be interviewed on. Tapping one puts it in the box. */
export function FocusExamples({
  examples,
  value,
  onPick,
}: {
  examples: string[];
  value: string;
  onPick: (example: string) => void;
}) {
  const palette = usePalette();
  if (!examples.length) return null;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>Or start from one of these</Text>
      {examples.map((example) => {
        const selected = value === example;
        return (
          <Pressable
            key={example}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityHint="Puts this in the box above"
            onPress={() => onPick(example)}
            style={({ pressed }) => [
              styles.example,
              { backgroundColor: selected ? palette.tintSoft : palette.raised },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.exampleText, { color: palette.text }]}>{example}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The CV an interview is planned from: none, one rated before, or a file picked now. */
export type CvChoice = { kind: 'none' } | { kind: 'saved'; id: string } | { kind: 'file'; file: UploadedFile };

export function CvChoiceField({
  cvs,
  choice,
  onChange,
  onUpload,
  uploading,
  error,
}: {
  cvs: RatedCv[];
  choice: CvChoice;
  onChange: (choice: CvChoice) => void;
  onUpload: () => void;
  uploading: boolean;
  error: string | null;
}) {
  const palette = usePalette();
  const file = choice.kind === 'file' ? choice.file : null;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>Your CV (optional)</Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        With a CV the interviewer asks about what you have actually done, the way a real one would.
      </Text>
      {cvs.length && !file ? (
        <View style={styles.chips}>
          {cvs.slice(0, 4).map((cv) => (
            <Chip
              key={cv.id}
              label={cvLabel(cv)}
              selected={choice.kind === 'saved' && choice.id === cv.id}
              onPress={() => onChange({ kind: 'saved', id: cv.id })}
            />
          ))}
        </View>
      ) : null}
      <Button
        variant="secondary"
        label={file ? file.fileName : cvs.length ? 'Or upload a different CV' : 'Upload your CV'}
        icon={{ ios: 'doc.badge.plus', android: 'upload_file' }}
        busy={uploading}
        onPress={onUpload}
      />
      <Note text="PDF, Word (.docx) or text, up to 5 MB." />
      <Note text={error} tone="error" />
      {choice.kind !== 'none' ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => onChange({ kind: 'none' })}
          style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
          <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.tint} size={14} />
          <Text style={[styles.linkLabel, { color: palette.tint }]}>Leave the CV out</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  tiles: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tile: {
    flex: 1,
    borderRadius: Radius.small,
    borderWidth: 1.5,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  tileDetail: {
    fontSize: 13,
    lineHeight: 18,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  example: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  exampleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  linkLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
