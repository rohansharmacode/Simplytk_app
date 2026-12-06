import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DrillScroll,
  Lobby,
  OptionButton,
  ResultCard,
  ReviewCard,
  ReviewHeading,
  ReviewText,
  TextButton,
  kitStyles,
  useCountdown,
} from '@/components/drills/oa-kit';
import { PaperShell } from '@/components/drills/paper-shell';
import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';
import { formatClock } from '@/lib/oa/format-clock';
import { paperStates } from '@/lib/oa/paper-run';
import { explainSequence } from '@/lib/oa/sequence-explain';
import {
  buildSequenceTest,
  guessValue,
  scoreSequenceTest,
  SEQUENCE_TEST,
  type SequenceTestQuestion,
  type SequenceTestResult,
} from '@/lib/oa/sequence-test';

const SLUG = 'sequences-test';
const VARIANT = SEQUENCE_TEST.key;
const TIER_LABELS: Record<1 | 2 | 3, string> = { 1: 'Easy', 2: 'Standard', 3: 'Hard' };

type Sitting = { questions: SequenceTestQuestion[]; picks: (number | null)[]; secondsUsed: number };

/**
 * The sequences paper (simplytk.com/sequences-test): 26 multiple choice sequences on one
 * 25 minute clock, free movement between questions, +1 right, -1 wrong, 0 blank.
 */
export function SequencesTestDrill() {
  const [run, setRun] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [done, setDone] = useState<(Sitting & { result: SequenceTestResult; newBest: boolean }) | null>(null);
  const { questions, seconds, options, scoring } = SEQUENCE_TEST;
  const best = getBestScore(SLUG, VARIANT);

  if (sitting) {
    return (
      <Paper
        key={run}
        onFinish={(paper) => {
          const result = scoreSequenceTest(paper.questions, paper.picks, SEQUENCE_TEST);
          const newBest = recordScore(SLUG, VARIANT, result.net);
          hapticFinished();
          setDone({ ...paper, result, newBest });
          setSitting(false);
        }}
      />
    );
  }

  const start = () => {
    setRun((n) => n + 1);
    setSitting(true);
  };

  return (
    <DrillScroll>
      {done ? <PaperResult done={done} /> : null}
      <Lobby
        heading={done ? 'Sit another' : `${questions} questions, ${formatClock(seconds)} on the clock`}
        intro={`${questions} multiple choice sequences on one ${seconds / 60} minute clock, laid out and marked the way candidates describe the real test.`}
        rules={[
          `${options} options each. +${scoring.correct} for a right answer, ${scoring.wrong} for a wrong one, ${scoring.blank} for a blank.`,
          'Go back, skip and change answers until you submit.',
          `With ${options} options a blind guess is worth ${guessValue(0).toFixed(2)} a question. Guess only once you are down to two.`,
          `The paper opens with ${SEQUENCE_TEST.ramp.easy} easy questions and ends with ${SEQUENCE_TEST.ramp.hard} from the hard tier.`,
        ]}
        best={best !== null ? `Your best: ${best}` : 'No score yet'}
        startLabel={done ? 'New paper' : 'Start'}
        onStart={start}
        footnote="Nothing here is ranked on the site either. Your best is saved on this phone. A practice format written by simplytk, not affiliated with Optiver, Flow Traders or any assessment provider."
      />
    </DrillScroll>
  );
}

function PaperResult({ done }: { done: Sitting & { result: SequenceTestResult; newBest: boolean } }) {
  const palette = usePalette();
  const { result, questions, picks } = done;
  const misses = questions.flatMap((item, i) =>
    picks[i] === item.correctIndex ? [] : [{ item, number: i + 1, pick: picks[i] ?? null }],
  );
  const lines = [
    `${result.correct} right · ${result.wrong} wrong · ${result.blank} blank · ${formatClock(done.secondsUsed)} used`,
  ];
  if (result.wrong > 0) {
    lines.push(
      `Your wrong answers cost ${result.guessingCost} ${result.guessingCost === 1 ? 'point' : 'points'}: left blank, the same paper scores ${result.net + result.guessingCost}.`,
    );
  }
  return (
    <>
      <ResultCard
        caption="Result"
        value={result.net}
        outOf={questions.length}
        lines={lines}
        newBest={done.newBest}
        best={getBestScore(SLUG, VARIANT)}
      />
      <View style={styles.section}>
        <ReviewHeading>Where the points went</ReviewHeading>
        {result.byTier.map((tier) => (
          <View key={tier.difficulty} style={styles.tierRow}>
            <Text style={[styles.tierLabel, { color: palette.textSecondary }]}>{TIER_LABELS[tier.difficulty]}</Text>
            <Text style={[styles.tierValue, Tabular, { color: palette.text }]}>
              {tier.correct}/{tier.asked} right · {tier.wrong} wrong · {tier.asked - tier.correct - tier.wrong} blank
            </Text>
          </View>
        ))}
      </View>
      {misses.length > 0 ? (
        <View style={styles.section}>
          <ReviewHeading>What you missed</ReviewHeading>
          {misses.map(({ item, number, pick }) => {
            const rule = explainSequence(item);
            return (
              <ReviewCard key={item.id}>
                <ReviewText strong>
                  {number}. {item.terms.join(', ')}, ?
                </ReviewText>
                <ReviewText>
                  {pick === null ? 'Left blank' : `You picked ${item.options[pick]}`} · answer{' '}
                  {item.options[item.correctIndex]}
                </ReviewText>
                {rule ? <ReviewText>{rule}</ReviewText> : null}
              </ReviewCard>
            );
          })}
        </View>
      ) : null}
    </>
  );
}

function Paper({ onFinish }: { onFinish: (sitting: Sitting) => void }) {
  const palette = usePalette();
  const [questions] = useState(() => buildSequenceTest(SEQUENCE_TEST));
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  const [seen, setSeen] = useState<boolean[]>(() => questions.map((_, i) => i === 0));
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [deadline] = useState(() => startedAt + SEQUENCE_TEST.seconds * 1000);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onFinish({ questions, picks, secondsUsed: Math.round((Date.now() - startedAt) / 1000) });
  };
  const secondsLeft = useCountdown(deadline, finish);

  const states = useMemo(() => paperStates(picks, seen, index), [picks, seen, index]);
  const question = questions[index];

  const goTo = (next: number) => {
    if (next < 0 || next >= questions.length) return;
    setIndex(next);
    setSeen((current) => current.map((value, i) => value || i === next));
  };

  const pick = (option: number | null) => {
    setPicks((current) => current.map((value, i) => (i === index ? option : value)));
  };

  const { scoring } = SEQUENCE_TEST;
  return (
    <PaperShell
      index={index}
      states={states}
      secondsLeft={secondsLeft}
      totalSeconds={SEQUENCE_TEST.seconds}
      onGoTo={goTo}
      confirming={confirming}
      onConfirming={setConfirming}
      onSubmit={finish}
      blankNote={`A blank scores ${scoring.blank} and a wrong answer costs ${Math.abs(scoring.wrong)}, so a question you cannot narrow down is better left. Nothing can be changed after you submit.`}>
      <Text
        style={[styles.terms, Tabular, { color: palette.text }]}
        accessibilityRole="header"
        accessibilityLabel={`Sequence: ${question.terms.join(', ')}, then what?`}>
        {question.terms.join(',  ')},  <Text style={{ color: palette.tint }}>?</Text>
      </Text>
      <View style={kitStyles.options} accessibilityRole="radiogroup" accessibilityLabel="The next term">
        {question.options.map((option, i) => (
          <OptionButton
            key={`${question.id}-${option}`}
            number={i + 1}
            label={option}
            state={picks[index] === i ? 'picked' : 'idle'}
            accessibilityLabel={`Option ${i + 1}: ${option}`}
            onPress={() => pick(i)}
          />
        ))}
      </View>
      <View style={kitStyles.footerRow}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          +{scoring.correct} right, {scoring.wrong} wrong, {scoring.blank} blank
        </Text>
        {picks[index] !== null ? <TextButton label="Clear answer" tone="tint" onPress={() => pick(null)} /> : null}
      </View>
    </PaperShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  tierLabel: {
    fontSize: 15,
  },
  tierValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  terms: {
    marginTop: Spacing.three,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  small: {
    fontSize: 13,
    flexShrink: 1,
  },
});
