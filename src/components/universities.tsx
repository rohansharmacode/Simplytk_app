import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { TOPIC_STATUS_LABELS, type TopicStatus } from '@/lib/admissions/practice';
import type { AdmissionsQuestion } from '@/lib/admissions/types';
import { openOutside } from '@/lib/open';

/**
 * The pieces the Universities section's screens share: the ESAT and TMUA question views
 * (simplytk.com's components/admissions/question-view.tsx), topic status marks, and plain
 * article blocks for the guides.
 */

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

/** A stem or a solution step. A blank line in the text starts a new paragraph. */
export function QuestionText({ text, size = 16 }: { text: string; size?: number }) {
  const palette = usePalette();
  return (
    <View style={styles.paragraphs}>
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <Text key={index} style={{ fontSize: size, lineHeight: Math.round(size * 1.5), color: palette.text }}>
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
        <View key={level} style={[styles.mark, { backgroundColor: level <= difficulty ? palette.tint : palette.raised }]} />
      ))}
    </View>
  );
}

/**
 * The choices for a question. While `reveal` is false they are buttons; once it is true
 * the right answer and a wrong pick are marked in words as well as colour.
 */
export function OptionList({
  question,
  chosen,
  onChoose,
  reveal,
}: {
  question: AdmissionsQuestion;
  chosen: number | null;
  onChoose: (index: number) => void;
  reveal: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.options} accessibilityLabel="Choose an answer">
      {question.options.map((option, index) => {
        const isAnswer = index === question.answer;
        const isChosen = chosen === index;
        const right = reveal && isAnswer;
        const wrong = reveal && isChosen && !isAnswer;
        const fill = right ? palette.successSoft : wrong ? palette.dangerSoft : isChosen && !reveal ? palette.tintSoft : palette.surface;
        const tile = right ? palette.success : wrong ? palette.danger : isChosen && !reveal ? palette.tint : palette.raised;
        const tileText = right || wrong || (isChosen && !reveal) ? palette.onTint : palette.textSecondary;
        const note = right ? 'Correct answer' : wrong ? 'Your answer' : null;
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={`${OPTION_LETTERS[index]}, ${option}${note ? `, ${note}` : ''}`}
            accessibilityState={{ selected: isChosen, disabled: reveal }}
            disabled={reveal}
            onPress={() => onChoose(index)}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: fill, borderColor: palette.hair },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <View style={[styles.optionTile, { backgroundColor: tile }]}>
              <Text style={[styles.optionLetter, { color: tileText }]}>{OPTION_LETTERS[index]}</Text>
            </View>
            <Text style={[styles.optionText, { color: palette.text }]}>{option}</Text>
            {note ? <Text style={[styles.optionNote, { color: right ? palette.success : palette.danger }]}>{note}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The worked solution, as numbered steps. */
export function WorkedSolution({ question }: { question: AdmissionsQuestion }) {
  const palette = usePalette();
  return (
    <View style={[styles.solution, { backgroundColor: palette.tintSoft }]}>
      <Kicker>Worked solution</Kicker>
      {question.solution.map((step, index) => (
        <View key={index} style={styles.step}>
          <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
          <View style={styles.stepText}>
            <QuestionText text={step} size={14} />
          </View>
        </View>
      ))}
      <Text style={[styles.answer, { color: palette.text }]}>
        {`Answer: ${OPTION_LETTERS[question.answer]}, ${question.options[question.answer]}`}
      </Text>
    </View>
  );
}

const STATUS_ICON: Record<TopicStatus, Icon> = {
  weak: { ios: 'exclamationmark.circle', android: 'error' },
  building: { ios: 'circle.dotted.circle', android: 'radio_button_checked' },
  new: { ios: 'circle.dashed', android: 'radio_button_unchecked' },
  secure: { ios: 'checkmark.circle.fill', android: 'check_circle' },
};

export function useStatusColor() {
  const palette = usePalette();
  return (status: TopicStatus) =>
    status === 'weak' ? palette.danger : status === 'secure' ? palette.success : status === 'building' ? palette.textSecondary : palette.faint;
}

/** A topic's status as an icon, read out by name. */
export function TopicStatusIcon({ status }: { status: TopicStatus }) {
  const color = useStatusColor()(status);
  const icon = STATUS_ICON[status];
  return (
    <View accessible accessibilityLabel={TOPIC_STATUS_LABELS[status]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={18} />
    </View>
  );
}

/** A thin meter of the share right, coloured by status. */
export function TopicMeter({ status, share, width = 48 }: { status: TopicStatus; share: number; width?: number }) {
  const palette = usePalette();
  const color = useStatusColor()(status);
  return (
    <View style={[styles.meter, { width, backgroundColor: palette.raised }]}>
      <View style={[styles.meterFill, { width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

/** A horizontal bar for a share, e.g. marks in a topic. */
export function ShareBar({ share, color }: { share: number; color?: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.bar, { backgroundColor: palette.raised }]}>
      <View style={[styles.barFill, { width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`, backgroundColor: color ?? palette.tint }]} />
    </View>
  );
}

/** A heading and its paragraphs, for the guides. */
export function Article({ kicker, title, children }: { kicker?: string; title: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.article}>
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <Text accessibilityRole="header" style={[styles.articleTitle, { color: palette.text }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Body({ children, secondary }: { children: ReactNode; secondary?: boolean }) {
  const palette = usePalette();
  return <Text style={[styles.body, { color: secondary ? palette.textSecondary : palette.text }]}>{children}</Text>;
}

/** A list with a tick, a cross or a dot before each line. */
export function Bullets({ items, mark = 'dot' }: { items: readonly string[]; mark?: 'dot' | 'check' | 'cross' }) {
  const palette = usePalette();
  const icon: Icon | null =
    mark === 'check' ? { ios: 'checkmark', android: 'check' } : mark === 'cross' ? { ios: 'xmark', android: 'close' } : null;
  const color = mark === 'check' ? palette.success : mark === 'cross' ? palette.danger : palette.faint;
  return (
    <View style={styles.bullets}>
      {items.map((item) => (
        <View key={item} style={styles.bullet}>
          {icon ? (
            <View style={styles.bulletIcon}>
              <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={14} weight="bold" />
            </View>
          ) : (
            <View style={[styles.dot, { backgroundColor: color }]} />
          )}
          <Text style={[styles.bulletText, { color: palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** A link to an official page, opened in the in-app browser sheet. */
export function OfficialLink({ label, url }: { label: string; url: string }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => void openOutside(url, 'browser')}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.5 }]}>
      <Text style={[styles.linkText, { color: palette.tint }]}>{label}</Text>
      <SymbolView name={{ ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }} tintColor={palette.tint} size={12} />
    </Pressable>
  );
}

/** A tool to open: its name in blue with a chevron, and a line on what it does. */
export function ToolCard({ label, note, onPress }: { label: string; note: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Card onPress={onPress} accessibilityLabel={label} style={styles.tool}>
      <View style={styles.toolHead}>
        <Text style={[styles.toolLabel, { color: palette.tint }]}>{label}</Text>
        <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.faint} size={13} />
      </View>
      <Text style={[styles.toolNote, { color: palette.textSecondary }]}>{note}</Text>
    </Card>
  );
}

/** Small print under a screen: the non-affiliation line and the like. */
export function SmallPrint({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.smallPrint, { color: palette.faint }]}>{children}</Text>;
}

/** A note card: a kicker and a paragraph. */
export function NoteCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <Kicker>{title}</Kicker>
      <Body secondary>{children}</Body>
    </Card>
  );
}

/** A big number with a caption, in a row of two or three. */
export function Figure({ value, label }: { value: string; label: string }) {
  const palette = usePalette();
  return (
    <View style={styles.figure}>
      <Text style={[styles.figureValue, Tabular, { color: palette.text }]}>{value}</Text>
      <Text style={[styles.figureLabel, { color: palette.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  paragraphs: {
    gap: Spacing.two,
  },
  marks: {
    flexDirection: 'row',
    gap: 3,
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
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  optionTile: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetter: {
    fontSize: 13,
    fontWeight: '700',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  optionNote: {
    fontSize: 12,
    fontWeight: '600',
  },
  solution: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stepNumber: {
    width: 18,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
  },
  answer: {
    fontSize: 14,
    fontWeight: '600',
  },
  meter: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 2,
  },
  bar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  article: {
    gap: Spacing.three,
  },
  articleTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  bullets: {
    gap: Spacing.two,
  },
  bullet: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  bulletIcon: {
    paddingTop: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 9,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    alignSelf: 'flex-start',
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
  },
  tool: {
    gap: Spacing.one,
    paddingVertical: Spacing.three,
  },
  toolHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  toolLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  toolNote: {
    fontSize: 14,
    lineHeight: 20,
  },
  smallPrint: {
    fontSize: 12,
    lineHeight: 17,
  },
  figure: {
    flex: 1,
    gap: 2,
  },
  figureValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  figureLabel: {
    fontSize: 13,
  },
});
