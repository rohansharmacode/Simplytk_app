import { ScrollView, StyleSheet, View } from 'react-native';

import { ExamBanner, ExamResult, ExamToggle } from '@/components/drills/probability-exam';
import {
  Note,
  OptionButton,
  PracticeNote,
  QuizStatus,
  ResultCard,
  SectionTitle,
  SetupIntro,
  SkipRow,
  StartButton,
  partStyles,
  type OptionTone,
} from '@/components/drills/probability-parts';
import { useQuizRun } from '@/components/drills/probability-run';
import { Text } from '@/components/text';
import { Card } from '@/components/ui';
import { Readable, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore } from '@/lib/best-scores';
import { LOGIC_COPY, LOGIC_EXAMPLE, LOGIC_REVEAL_MS, logicSummary } from '@/lib/drills/logical-statements';
import { currentItem, formatClock } from '@/lib/drills/probability';
import {
  generateLogicSession,
  LOGIC_DURATION,
  LOGIC_ITEM_COUNT,
  type LogicItem,
} from '@/lib/drills/site/logic-statements';

const SLUG = 'logical-statements';
const CLOCK = { kind: 'run', seconds: LOGIC_DURATION } as const;
const generate = () => generateLogicSession();
const answerOf = (item: LogicItem) => item.answer;
const score = (run: { correct: number }) => run.correct;

/**
 * Logical Statements: sixteen items in ten minutes, easiest first. A few statements about a
 * small group, then one more to judge as always, sometimes or never true. A pick lights the
 * right verdict for a moment and moves on; the reasons wait for the end. One point per right
 * answer, nothing deducted.
 */
export function LogicalStatementsDrill() {
  const palette = usePalette();
  const quiz = useQuizRun<LogicItem>({
    slug: SLUG,
    clock: CLOCK,
    generate,
    answerOf,
    revealMs: LOGIC_REVEAL_MS,
    score,
  });
  const { run, phase, result } = quiz;
  const item = currentItem(run);

  // The moment between the last answer and the result screen.
  if (phase === 'playing' && !item) return <View style={[styles.flex, { backgroundColor: palette.background }]} />;

  if (phase === 'playing' && item) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <QuizStatus
          label={`${run.index + 1} / ${LOGIC_ITEM_COUNT}`}
          clock={formatClock(quiz.left)}
          fraction={quiz.fraction}
        />
        {quiz.examRun ? <ExamBanner departures={quiz.departures} /> : null}
        <ScrollView contentContainerStyle={[partStyles.board, Readable]} contentInsetAdjustmentBehavior="automatic">
          <Statements item={item} />
          <View style={partStyles.options} accessibilityLabel="Your verdict">
            {item.options.map((label) => (
              <OptionButton
                key={`${run.index}:${label}`}
                label={label}
                tone={verdictTone(label, item, run.picked)}
                disabled={run.picked !== null}
                onPress={() => quiz.pick(label)}
                accessibilityLabel={
                  run.picked !== null && label === item.answer ? `${label}, the right answer` : label
                }
              />
            ))}
          </View>
          <SkipRow
            onSkip={quiz.skip}
            disabled={run.picked !== null}
            tally={`${run.correct} right · ${run.wrong} wrong · ${run.skipped} skipped`}
          />
        </ScrollView>
      </View>
    );
  }

  const openBest = getBestScore(SLUG, 'best');
  const examBest = getBestScore(SLUG, 'exam');

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[partStyles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <ResultCard
          caption={result.exam ? 'Result, exam conditions' : 'Result'}
          value={result.score}
          outOf={LOGIC_ITEM_COUNT}
          detail={logicSummary(run.wrong, run.skipped)}
          best={result.best}
          newBest={result.newBest}>
          {result.exam ? <ExamResult slug={SLUG} departures={quiz.departures} /> : null}
        </ResultCard>
      ) : (
        <>
          <SetupIntro intro={LOGIC_COPY.intro} rules={LOGIC_COPY.rules} />
          <Card>
            <Text style={[styles.kicker, { color: palette.textSecondary }]}>HOW ONE IS SOLVED</Text>
            <Statements item={LOGIC_EXAMPLE} small />
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>{LOGIC_EXAMPLE.answer}. </Text>
              {LOGIC_EXAMPLE.explanation}
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              “Some” means at least one and says nothing about the rest.
            </Text>
          </Card>
        </>
      )}

      <View style={partStyles.section}>
        <Card>
          <ExamToggle value={quiz.examOn} onChange={quiz.setExamOn} />
        </Card>
        <Note>
          {openBest !== null ? `Your best: ${openBest}/${LOGIC_ITEM_COUNT}` : 'No score yet'}
          {examBest !== null ? `. Exam conditions best: ${examBest}/${LOGIC_ITEM_COUNT}` : ''}
        </Note>
      </View>

      <StartButton label={phase === 'done' ? 'Play again' : 'Start'} onPress={quiz.start} />
      <PracticeNote />

      {phase === 'done' && run.missed.length > 0 ? (
        <View style={styles.missed}>
          <SectionTitle>What you missed</SectionTitle>
          {run.missed.map((entry, index) => (
            <View key={index} style={styles.missedItem}>
              <Statements item={entry.item} small />
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                <Text style={[styles.strong, { color: palette.text }]}>{entry.item.answer}. </Text>
                {entry.picked === null ? 'You skipped this one.' : `You picked ${entry.picked}.`}
              </Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>{entry.item.explanation}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

/** The site lights the right verdict in blue and a wrong pick in red. */
function verdictTone(label: string, item: LogicItem, picked: string | null): OptionTone {
  if (picked === null) return 'idle';
  if (label === item.answer) return 'tint';
  if (label === picked) return 'danger';
  return 'idle';
}

/** The premises as a numbered list, then the statement to judge. */
function Statements({ item, small = false }: { item: LogicItem; small?: boolean }) {
  const palette = usePalette();
  const text = small ? styles.body : styles.premise;
  return (
    <View style={small ? styles.statementsSmall : styles.statements}>
      <View style={styles.premises} accessibilityLabel="Statements">
        {item.premises.map((premise, index) => (
          <View key={index} style={styles.premiseRow}>
            <Text style={[text, Tabular, styles.premiseNumber, { color: palette.textSecondary }]}>{index + 1}.</Text>
            <Text style={[text, styles.flex, { color: palette.text }]}>{premise}</Text>
          </View>
        ))}
      </View>
      <Text
        style={[small ? styles.body : styles.question, styles.strong, { color: palette.text }]}
        accessibilityRole={small ? undefined : 'header'}>
        {item.question}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  statements: {
    gap: Spacing.four,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
  },
  statementsSmall: {
    gap: Spacing.two,
  },
  premises: {
    gap: Spacing.two,
  },
  premiseRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  premiseNumber: {
    minWidth: 18,
  },
  premise: {
    fontSize: 17,
    lineHeight: 24,
  },
  question: {
    fontSize: 19,
    lineHeight: 26,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  kicker: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  missed: {
    gap: Spacing.five,
  },
  missedItem: {
    gap: Spacing.two,
  },
});
