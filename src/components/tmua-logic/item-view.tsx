import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { isConditionLine, splitStatement, type TmuaLogicItem } from '@/lib/tmua-logic';

/** The context, then any labelled lines (I, II, III or the lines of a proof), then the question. */
export function Statements({ item, small = false }: { item: TmuaLogicItem; small?: boolean }) {
  const palette = usePalette();
  const body = small ? styles.small : styles.body;
  return (
    <View style={small ? styles.blockSmall : styles.block}>
      {item.context.length > 0 ? (
        <View style={styles.lines}>
          {item.context.map((line, index) => (
            <Text
              key={index}
              style={[body, { color: palette.text }, isConditionLine(line) && styles.condition]}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
      {item.statements.length > 0 ? (
        <View style={styles.statements} accessibilityLabel="Statements">
          {item.statements.map((line, index) => {
            const { label, text } = splitStatement(line);
            return (
              <View key={index} style={styles.statement}>
                <Text style={[body, Tabular, styles.label, { color: palette.textSecondary }]}>{label}</Text>
                <Text style={[body, styles.flex, { color: palette.text }]}>{text}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
      <Text style={[body, styles.question, { color: palette.text }]}>{item.question}</Text>
    </View>
  );
}

/**
 * The options as buttons, four to eight of them. Once one is picked the right answer turns
 * green and a wrong pick red, for the moment before the next item.
 */
export function Options({
  item,
  picked,
  onPick,
}: {
  item: TmuaLogicItem;
  picked: string | null;
  onPick: (label: string) => void;
}) {
  const palette = usePalette();
  const reveal = picked !== null;
  return (
    <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Your answer">
      {item.options.map((label) => {
        const isAnswer = label === item.answer;
        const isPicked = picked === label;
        const tone =
          reveal && isAnswer
            ? { backgroundColor: palette.successSoft, borderColor: palette.success, color: palette.success }
            : isPicked
              ? { backgroundColor: palette.dangerSoft, borderColor: palette.danger, color: palette.danger }
              : { backgroundColor: palette.surface, borderColor: palette.hair, color: palette.text };
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`${label}${reveal && isAnswer ? ', the right answer' : ''}${
              isPicked && !isAnswer ? ', your answer' : ''
            }`}
            accessibilityState={{ disabled: reveal, selected: isPicked }}
            disabled={reveal}
            onPress={() => onPick(label)}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: tone.backgroundColor, borderColor: tone.borderColor },
              pressed && { backgroundColor: palette.muted, transform: [{ scale: 0.97 }] },
            ]}>
            <Text style={[styles.optionLabel, { color: tone.color }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  block: {
    gap: Spacing.three,
  },
  blockSmall: {
    gap: Spacing.two,
  },
  lines: {
    gap: Spacing.one,
  },
  body: {
    fontSize: 17,
    lineHeight: 25,
  },
  small: {
    fontSize: 15,
    lineHeight: 21,
  },
  condition: {
    paddingLeft: Spacing.four,
    fontWeight: '600',
  },
  statements: {
    gap: Spacing.two,
  },
  statement: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  label: {
    width: 32,
    fontWeight: '700',
  },
  question: {
    fontWeight: '700',
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  optionLabel: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
});
