import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { RunHeader, TextButton } from '@/components/drills/oa-kit';
import { Button } from '@/components/ui';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { ExamQuestionState } from '@/lib/oa/paper-run';

/**
 * A paper sat the way the real tests are (the website's ExamShell): one clock for the whole
 * test, one question on screen, Previous and Next, every question numbered underneath so a
 * skipped one can be gone back to, and nothing marked until the paper is submitted.
 */
export function PaperShell({
  noun = 'Question',
  index,
  states,
  secondsLeft,
  totalSeconds,
  onGoTo,
  confirming,
  onConfirming,
  onSubmit,
  blankNote,
  children,
}: {
  noun?: string;
  index: number;
  states: ExamQuestionState[];
  secondsLeft: number;
  totalSeconds: number;
  onGoTo: (index: number) => void;
  confirming: boolean;
  onConfirming: (next: boolean) => void;
  onSubmit: () => void;
  blankNote: string;
  children: ReactNode;
}) {
  const palette = usePalette();
  const count = states.length;
  const open = states.flatMap((state, i) => (state === 'answered' ? [] : [i]));
  const answered = states[index] === 'answered';
  const lastQuestion = index === count - 1;
  const lower = noun.toLowerCase();

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunHeader
        left={confirming ? 'Before you submit' : `${noun} ${index + 1} of ${count}`}
        seconds={secondsLeft}
        total={totalSeconds}
        urgent={secondsLeft <= 60}
      />
      {confirming ? (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: palette.text }]} accessibilityRole="header">
            {open.length === 0
              ? `Every ${lower} has an answer.`
              : `${open.length} of ${count} ${open.length === 1 ? 'has' : 'have'} no answer.`}
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{blankNote}</Text>
          {open.length > 0 ? (
            <View style={styles.grid} accessibilityLabel={`${noun}s with no answer`}>
              {open.map((i) => (
                <NumberCell
                  key={i}
                  number={i + 1}
                  state="unseen"
                  current={false}
                  label={`Go to ${lower} ${i + 1}`}
                  onPress={() => {
                    onConfirming(false);
                    onGoTo(i);
                  }}
                />
              ))}
            </View>
          ) : null}
          <Button label="Submit the paper" onPress={onSubmit} />
          <TextButton label={`Back to the ${lower}s`} tone="tint" onPress={() => onConfirming(false)} />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {children}
          <View style={styles.nav}>
            <View style={styles.flex}>
              <Button label="Previous" variant="secondary" disabled={index === 0} onPress={() => onGoTo(index - 1)} />
            </View>
            <View style={styles.flex}>
              {lastQuestion ? (
                <Button label="Save and submit" onPress={() => onConfirming(true)} />
              ) : (
                <Button label={answered ? 'Next' : 'Skip'} onPress={() => onGoTo(index + 1)} />
              )}
            </View>
          </View>
          <View style={styles.legendRow}>
            <Text style={[styles.caption, { color: palette.textSecondary }]}>{noun.toUpperCase()}S</Text>
            <View style={styles.legend}>
              <Legend color={palette.tintSoft} label="Answered" />
              <Legend color={palette.warningSoft} label="Skipped" />
            </View>
          </View>
          <View style={styles.grid}>
            {states.map((state, i) => (
              <NumberCell
                key={i}
                number={i + 1}
                state={state}
                current={i === index}
                label={`${noun} ${i + 1}, ${
                  state === 'answered' ? 'answered' : state === 'skipped' ? 'skipped' : 'not seen'
                }`}
                onPress={() => onGoTo(i)}
              />
            ))}
          </View>
          {!lastQuestion ? (
            <TextButton label="Save and submit" tone="tint" onPress={() => onConfirming(true)} />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const palette = usePalette();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={[styles.small, { color: palette.textSecondary }]}>{label}</Text>
    </View>
  );
}

function NumberCell({
  number,
  state,
  current,
  label,
  onPress,
}: {
  number: number;
  state: ExamQuestionState;
  current: boolean;
  label: string;
  onPress: () => void;
}) {
  const palette = usePalette();
  const fill = state === 'answered' ? palette.tintSoft : state === 'skipped' ? palette.warningSoft : palette.raised;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: current }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cell,
        { backgroundColor: fill, borderColor: current ? palette.tint : 'transparent' },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.cellLabel, Tabular, { color: state === 'unseen' ? palette.textSecondary : palette.text }]}>
        {number}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  body: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  nav: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  small: {
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  cell: {
    width: 44,
    height: 44,
    borderRadius: Radius.small,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
