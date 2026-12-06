import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DrillShell, type DrillRun, type DrillSite } from '@/components/drills/drill-shell';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { FAST_FRACTIONS, nextFractionQuestion, type FractionQuestion } from '@/lib/drills/fast-fractions';
import { FAST_FRACTIONS_SITE_SECONDS, fractionFromSite, sessionProblems, SITE_GAMES } from '@/lib/drills/ranked';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** The site's game is the 2 minute run; a 1 minute one stays on the phone. */
const SITE: DrillSite = {
  game: SITE_GAMES['fast-fractions'],
  session: (duration) => (duration === FAST_FRACTIONS_SITE_SECONDS ? { game: SITE_GAMES['fast-fractions'] } : null),
  playable: (problems) => sessionProblems(problems, fractionFromSite) !== null,
};

export function FastFractionsDrill() {
  return (
    <DrillShell
      slug="fast-fractions"
      intro="A fraction appears with five decimals. Pick the one it equals."
      rules={[
        'Options are told apart at three decimal places: 3/8 is 0.375, 7/16 rounds to 0.438.',
        'A wrong pick voids the question. Pick the right one to move on, but it won’t score.',
        'The 2 minute run is the one simplytk.com ranks.',
      ]}
      durations={FAST_FRACTIONS.durations}
      defaultDuration={FAST_FRACTIONS_SITE_SECONDS}
      site={SITE}>
      {(run) => <Board run={run} />}
    </DrillShell>
  );
}

function Board({ run }: { run: DrillRun }) {
  const palette = usePalette();
  // The site's problems, in order, when this run counts there.
  const issued = useMemo(() => (run.problems ? sessionProblems(run.problems, fractionFromSite) : null), [run.problems]);
  const [position, setPosition] = useState(0);
  const [own, setOwn] = useState(() => nextFractionQuestion(null));
  const onIssued = issued !== null && position < issued.length;
  const question: FractionQuestion = onIssued ? issued[position] : own;
  const [wrongPicks, setWrongPicks] = useState<number[]>([]);
  const voided = wrongPicks.length > 0;

  const pick = (index: number) => {
    const right = index === question.answerIndex;
    if (!right && wrongPicks.includes(index)) return;
    // The site counts every pick, wrong ones too. One too soon after the last is ignored,
    // as on the site, rather than recorded and the rest of the run lost.
    if (onIssued && !run.answer(position, question.options[index])) return;
    if (right) {
      if (!voided) run.addPoint();
      hapticCorrect();
      setPosition((n) => n + 1);
      setOwn(nextFractionQuestion(question));
      setWrongPicks([]);
    } else {
      hapticWrong();
      setWrongPicks([...wrongPicks, index]);
    }
  };

  return (
    <View style={styles.container}>
      <View
        style={styles.fraction}
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${question.numerator} over ${question.denominator}`}>
        <Text style={[styles.term, { color: palette.text }]}>{question.numerator}</Text>
        <View style={[styles.bar, { backgroundColor: palette.text }]} />
        <Text style={[styles.term, { color: palette.text }]}>{question.denominator}</Text>
      </View>

      <View style={styles.options}>
        {question.options.map((option, index) => {
          const wrong = wrongPicks.includes(index);
          return (
            <Pressable
              key={`${question.numerator}/${question.denominator}:${option}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: wrong }}
              disabled={wrong}
              onPress={() => pick(index)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: pressed ? palette.muted : palette.surface,
                  borderColor: wrong ? palette.danger : palette.border,
                },
              ]}>
              <Text
                style={[
                  styles.optionLabel,
                  { color: wrong ? palette.danger : palette.text },
                  wrong && styles.struck,
                ]}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.hint, { color: voided ? palette.danger : 'transparent' }]}>
        Voided: this one won’t score.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.five,
  },
  fraction: {
    alignItems: 'center',
    marginTop: Spacing.three,
    minWidth: 96,
  },
  term: {
    fontSize: 44,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  bar: {
    alignSelf: 'stretch',
    height: 3,
    borderRadius: 2,
    marginVertical: Spacing.one,
  },
  options: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  option: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderWidth: 1.5,
    borderRadius: Radius.card,
  },
  optionLabel: {
    fontSize: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  hint: {
    fontSize: 14,
  },
});
