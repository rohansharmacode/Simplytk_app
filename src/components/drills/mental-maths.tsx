import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrillShell, type DrillRun, type DrillSite } from '@/components/drills/drill-shell';
import { Text, TextInput } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { MENTAL_MATHS, isMathsAnswer, nextMathsQuestion, type MathsQuestion } from '@/lib/drills/mental-maths';
import { mathsFromSite, sessionProblems, SITE_GAMES } from '@/lib/drills/ranked';
import { hapticCorrect } from '@/lib/haptics';

/** Every length is a site game; only 2 minutes with all four operations ranks there. */
const SITE: DrillSite = {
  game: SITE_GAMES['mental-maths'],
  session: (duration) => ({
    game: SITE_GAMES['mental-maths'],
    durationSeconds: duration,
    operations: ['add', 'subtract', 'multiply', 'divide'],
  }),
  playable: (problems) => sessionProblems(problems, mathsFromSite) !== null,
};

export function MentalMathsDrill() {
  return (
    <DrillShell
      slug="mental-maths"
      intro="The four operations, one question at a time, as fast as you can."
      rules={[
        'A right answer submits itself as you type it, and the next one appears.',
        'A wrong keystroke costs nothing. Just fix it and carry on.',
        'Your score is how many you clear. The site ranks the 2 minute run.',
      ]}
      durations={MENTAL_MATHS.durations}
      defaultDuration={MENTAL_MATHS.rankedDuration}
      site={SITE}>
      {(run) => <Board run={run} />}
    </DrillShell>
  );
}

function Board({ run }: { run: DrillRun }) {
  const palette = usePalette();
  // The site's problems, in order, when this run counts there.
  const issued = useMemo(() => (run.problems ? sessionProblems(run.problems, mathsFromSite) : null), [run.problems]);
  const [index, setIndex] = useState(0);
  const [own, setOwn] = useState(() => nextMathsQuestion(null));
  // Past the last issued problem (more than anyone answers) the run goes on with its own.
  const onIssued = issued !== null && index < issued.length;
  const question: MathsQuestion = onIssued ? issued[index] : own;
  const [input, setInput] = useState('');
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (retry.current) clearTimeout(retry.current);
  }, []);

  const onChangeText = (text: string) => {
    if (retry.current) clearTimeout(retry.current);
    retry.current = null;
    const digits = text.replace(/\D/g, '');
    if (!isMathsAnswer(digits, question)) {
      setInput(digits);
      return;
    }
    // Typed within a fifth of a second of the last answer: the site would stop counting
    // there, so the answer is taken a moment later instead.
    if (onIssued && !run.answer(index, digits)) {
      setInput(digits);
      // Nothing to wait for once time is up: the answer just doesn't count.
      const wait = run.answerWaitMs();
      if (wait > 0) retry.current = setTimeout(() => onChangeText(digits), wait + 10);
      return;
    }
    run.addPoint();
    hapticCorrect();
    setIndex((n) => n + 1);
    setOwn(nextMathsQuestion(question));
    setInput('');
  };

  return (
    <View style={styles.container}>
      <Text
        style={[styles.question, { color: palette.text }]}
        accessibilityRole="header"
        accessibilityLabel={`${question.left} ${question.op} ${question.right}`}>
        {question.left} {question.op} {question.right}
      </Text>
      <TextInput
        value={input}
        onChangeText={onChangeText}
        autoFocus
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="off"
        autoCorrect={false}
        accessibilityLabel="Answer"
        placeholder="?"
        placeholderTextColor={palette.textSecondary}
        selectionColor={palette.tint}
        style={[
          styles.input,
          { color: palette.text, backgroundColor: palette.surface, borderColor: palette.tint },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.five,
  },
  question: {
    marginTop: Spacing.five,
    fontSize: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  input: {
    width: '70%',
    maxWidth: 280,
    textAlign: 'center',
    fontSize: 40,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    paddingVertical: Spacing.three,
    borderWidth: 2,
    borderRadius: Radius.card,
  },
});
