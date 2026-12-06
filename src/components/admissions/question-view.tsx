import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Chip, Kicker, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ADMISSIONS_FOOTNOTE, optionLetter, paragraphs } from '@/lib/admissions/pages';
import { TOPIC_STATUS_LABELS, type TopicStatus } from '@/lib/admissions/practice';
import { ADMISSIONS_MODULES, type AdmissionsModuleId, type AdmissionsQuestion } from '@/lib/admissions/types';
import type { Palette } from '@/constants/theme';

/**
 * The pieces the ESAT and TMUA screens share, after the website's
 * src/components/admissions/question-view.tsx and src/components/topic-status.tsx.
 * Maths is plain Unicode in the bank, so it is set as ordinary text.
 */

/** A stem or a solution step. A blank line in the text starts a new paragraph. */
export function QuestionText({ text, size = 'body' }: { text: string; size?: 'body' | 'large' | 'small' }) {
  const palette = usePalette();
  const style = size === 'large' ? styles.stemLarge : size === 'small' ? styles.stemSmall : styles.stem;
  return (
    <View style={styles.paragraphs}>
      {paragraphs(text).map((paragraph, index) => (
        <Text key={index} selectable style={[style, { color: palette.text }]}>
          {paragraph}
        </Text>
      ))}
    </View>
  );
}

/** Five filled or empty marks, read out as "Difficulty 4 of 5". */
export function DifficultyMarks({ difficulty }: { difficulty: number }) {
  const palette = usePalette();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Difficulty ${difficulty} of 5`} style={styles.marks}>
      {[1, 2, 3, 4, 5].map((level) => (
        <View
          key={level}
          style={[styles.mark, { backgroundColor: level <= difficulty ? palette.tint : palette.raised }]}
        />
      ))}
    </View>
  );
}

/**
 * The choices for a question, as tappable rows. While `reveal` is false they can be picked;
 * once it is true the right answer and a wrong pick are marked in words and an icon as well
 * as colour.
 */
export function OptionList({
  question,
  chosen,
  onChoose,
  reveal,
}: {
  question: AdmissionsQuestion;
  chosen: number | null;
  onChoose?: (index: number) => void;
  reveal: boolean;
}) {
  const palette = usePalette();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Choose an answer" style={styles.options}>
      {question.options.map((option, index) => {
        const isAnswer = index === question.answer;
        const isChosen = chosen === index;
        const rightMark = reveal && isAnswer;
        const wrongMark = reveal && isChosen && !isAnswer;
        const rowColor = rightMark
          ? palette.successSoft
          : wrongMark
            ? palette.dangerSoft
            : !reveal && isChosen
              ? palette.tintSoft
              : palette.raised;
        const tileColor = rightMark
          ? palette.success
          : wrongMark
            ? palette.danger
            : !reveal && isChosen
              ? palette.tint
              : palette.surface;
        const tileText = rightMark || wrongMark || (!reveal && isChosen) ? palette.onTint : palette.textSecondary;
        const state = rightMark ? ', correct answer' : wrongMark ? ', your answer, wrong' : '';
        return (
          <Pressable
            key={index}
            accessibilityRole="radio"
            accessibilityState={{ checked: isChosen, disabled: reveal || !onChoose }}
            accessibilityLabel={`${optionLetter(index)}, ${option}${state}`}
            disabled={reveal || !onChoose}
            onPress={() => onChoose?.(index)}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: rowColor },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <View style={[styles.letter, { backgroundColor: tileColor }]}>
              <Text style={[styles.letterText, { color: tileText }]}>{optionLetter(index)}</Text>
            </View>
            <Text style={[styles.optionText, { color: palette.text }]}>{option}</Text>
            {rightMark ? <Verdict right label="Correct answer" /> : null}
            {wrongMark ? <Verdict right={false} label="Your answer" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** "Correct" or "Not this time", with a tick or a cross. */
export function Verdict({ right, label }: { right: boolean; label: string }) {
  const palette = usePalette();
  const color = right ? palette.success : palette.danger;
  return (
    <View style={styles.verdict}>
      <SymbolView
        name={
          right
            ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
            : { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }
        }
        tintColor={color}
        size={16}
      />
      <Text style={[styles.verdictText, { color }]}>{label}</Text>
    </View>
  );
}

/** The worked solution, as numbered steps, then the answer. */
export function WorkedSolution({ question }: { question: AdmissionsQuestion }) {
  const palette = usePalette();
  return (
    <View style={[styles.solution, { backgroundColor: palette.tintSoft }]}>
      <Kicker>Worked solution</Kicker>
      {question.solution.map((step, index) => (
        <View key={index} style={styles.step}>
          <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{`${index + 1}.`}</Text>
          <View style={styles.flex}>
            <QuestionText text={step} size="small" />
          </View>
        </View>
      ))}
      <Text selectable style={[styles.answer, { color: palette.text }]}>
        {`Answer: ${optionLetter(question.answer)}, ${question.options[question.answer]}`}
      </Text>
    </View>
  );
}

/** The seven modules as a row of chips that scrolls sideways. */
export function ModuleChips({
  value,
  onChange,
}: {
  value: AdmissionsModuleId;
  onChange: (value: AdmissionsModuleId) => void;
}) {
  return (
    <ChipRow>
      {ADMISSIONS_MODULES.map((module) => (
        <Chip
          key={module.id}
          label={module.fullName}
          selected={module.id === value}
          onPress={() => onChange(module.id)}
        />
      ))}
    </ChipRow>
  );
}

/** A row of chips that runs to the screen's edges and scrolls sideways. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipRow}
      contentContainerStyle={styles.chipRowContent}>
      {children}
    </ScrollView>
  );
}

const STATUS_ICONS: Readonly<Record<TopicStatus, Icon>> = {
  weak: { ios: 'exclamationmark.circle', android: 'error' },
  building: { ios: 'smallcircle.filled.circle', android: 'radio_button_checked' },
  new: { ios: 'circle.dashed', android: 'radio_button_unchecked' },
  secure: { ios: 'checkmark.circle.fill', android: 'check_circle' },
};

/** How a topic's status reads: secure in blue, weak in red, the rest grey. */
export function statusColor(palette: Palette, status: TopicStatus): string {
  switch (status) {
    case 'weak':
      return palette.danger;
    case 'secure':
      return palette.tint;
    case 'building':
      return palette.textSecondary;
    default:
      return palette.faint;
  }
}

/** The fill of a topic's meter and the module bar. */
export function statusFill(palette: Palette, status: TopicStatus): string {
  switch (status) {
    case 'weak':
      return palette.danger;
    case 'secure':
      return palette.tint;
    case 'building':
      return palette.faint;
    default:
      return palette.raised;
  }
}

export function TopicStatusIcon({ status, size = 16 }: { status: TopicStatus; size?: number }) {
  const palette = usePalette();
  const icon = STATUS_ICONS[status];
  return (
    <SymbolView
      accessibilityLabel={TOPIC_STATUS_LABELS[status]}
      name={{ ...icon, web: icon.android }}
      tintColor={statusColor(palette, status)}
      size={size}
    />
  );
}

/** A thin meter of the share right, coloured by status. */
export function TopicMeter({ status, share, width = 48 }: { status: TopicStatus; share: number; width?: number }) {
  const palette = usePalette();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.meter, { width, backgroundColor: palette.raised }]}>
      <View
        style={[
          styles.meterFill,
          { width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`, backgroundColor: statusFill(palette, status) },
        ]}
      />
    </View>
  );
}

/** A titled note, as the website's DrillNote: a card with a small label and a paragraph. */
export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card style={styles.note}>
      <Kicker>{title}</Kicker>
      {children}
    </Card>
  );
}

/** A paragraph of a note. Pass `Link`s inside it for the links. */
export function NoteText({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.noteText, { color: palette.textSecondary }]}>{children}</Text>;
}

/** A link inside a paragraph of text. */
export function InlineLink({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Text accessibilityRole="link" onPress={onPress} style={[styles.inlineLink, { color: palette.tint }]}>
      {label}
    </Text>
  );
}

/** The non-affiliation line every practice screen carries. */
export function Footnote() {
  const palette = usePalette();
  return <Text style={[styles.footnote, { color: palette.faint }]}>{ADMISSIONS_FOOTNOTE}</Text>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  paragraphs: {
    gap: Spacing.three,
  },
  stem: {
    fontSize: 16,
    lineHeight: 24,
  },
  stemLarge: {
    fontSize: 18,
    lineHeight: 27,
  },
  stemSmall: {
    fontSize: 15,
    lineHeight: 22,
  },
  marks: {
    flexDirection: 'row',
    gap: 4,
  },
  mark: {
    width: 12,
    height: 6,
    borderRadius: 2,
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  verdict: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  verdictText: {
    fontSize: 13,
    fontWeight: '600',
  },
  solution: {
    borderRadius: Radius.small,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stepNumber: {
    minWidth: 20,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  answer: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  chipRow: {
    marginHorizontal: -Spacing.four,
    flexGrow: 0,
  },
  chipRowContent: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: 2,
  },
  meter: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
  },
  note: {
    gap: Spacing.two,
  },
  noteText: {
    fontSize: 15,
    lineHeight: 22,
  },
  inlineLink: {
    fontWeight: '600',
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
  },
});
