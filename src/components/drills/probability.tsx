import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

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
import { Radius, Readable, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore } from '@/lib/best-scores';
import {
  currentItem,
  formatClock,
  probabilityCopy,
  probabilityScore,
  PROBABILITY_REVEAL_MS,
  type MissedItem,
} from '@/lib/drills/probability';
import { explainProbability, explanationVerdict, trapNote } from '@/lib/drills/probability-explain';
import { writeOption, type ProbabilityNotation, type ProbabilityProblem } from '@/lib/drills/site/probability-bank';
import { PROBABILITY_STANDARD, type ProbabilityMode } from '@/lib/drills/site/probability-modes';

/** Misses shown before "Show all", as the site's ShowMore holds back a very long list. */
const MISSED_SHOWN = 15;

/**
 * Probability, in either of the site's modes (lib/probability-modes): the ramped six minute
 * run with the right option shown after each pick, or the hard mode's thirty questions on
 * their own ninety second clocks with nothing shown until the end. Right +1, wrong -1,
 * skip 0, floored at zero once at the end. Every miss comes back with its fast route.
 */
export function ProbabilityDrill({ mode = PROBABILITY_STANDARD }: { mode?: ProbabilityMode }) {
  const palette = usePalette();
  const slug = mode.game === 'probability_hard' ? 'probability-hard' : 'probability';
  const outOf = mode.clock.kind === 'question' ? mode.clock.questions : undefined;
  const perQuestion = mode.clock.kind === 'question';
  const copy = probabilityCopy(mode);
  const quiz = useQuizRun<ProbabilityProblem>({
    slug,
    clock: mode.clock,
    generate: mode.generate,
    answerOf: (problem) => problem.answerLabel,
    revealMs: mode.feedback ? PROBABILITY_REVEAL_MS : null,
    score: probabilityScore,
  });
  const { run, phase, result } = quiz;
  const problem = currentItem(run);

  // The moment between the last answer and the result screen.
  if (phase === 'playing' && !problem) return <View style={[styles.flex, { backgroundColor: palette.background }]} />;

  if (phase === 'playing' && problem) {
    const number = run.index + 1;
    const label = outOf
      ? `${number}/${outOf}`
      : `${number} · ${run.correct} right, ${run.wrong} wrong`;
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <QuizStatus
          label={label}
          clock={formatClock(quiz.left)}
          fraction={quiz.fraction}
          urgent={perQuestion && quiz.left <= 10}
        />
        {quiz.examRun ? <ExamBanner departures={quiz.departures} /> : null}
        <ScrollView contentContainerStyle={[partStyles.board, Readable]} contentInsetAdjustmentBehavior="automatic">
          <View style={styles.prompt}>
            <Text style={[styles.question, { color: palette.text }]} accessibilityRole="header">
              {problem.prompt}
            </Text>
            {mode.closest ? (
              <Text style={[styles.small, { color: palette.textSecondary }]}>
                Pick the closest. The exact answer may not be listed.
              </Text>
            ) : null}
          </View>
          <View style={partStyles.options}>
            {problem.options.map((option) => (
              <OptionButton
                key={`${run.index}:${option}`}
                label={writeOption(option, mode.notation)}
                tone={optionTone(option, problem, run.picked, mode.feedback)}
                disabled={run.picked !== null}
                onPress={() => quiz.pick(option)}
              />
            ))}
          </View>
          <SkipRow onSkip={quiz.skip} disabled={run.picked !== null} tally={`${run.skipped} skipped`} />
        </ScrollView>
      </View>
    );
  }

  const openBest = getBestScore(slug, 'best');
  const examBest = getBestScore(slug, 'exam');

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[partStyles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <ResultCard
          caption={result.exam ? 'Score, exam conditions' : 'Score'}
          value={result.score}
          outOf={outOf}
          detail={`${run.correct} correct, ${run.wrong} wrong, ${run.skipped} skipped`}
          best={result.best}
          newBest={result.newBest}>
          {run.wrong > 0 && run.correct > 0 && run.wrong > run.correct ? (
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              More wrong than right. Skip when unsure.
            </Text>
          ) : null}
          {result.exam ? <ExamResult slug={slug} departures={quiz.departures} /> : null}
        </ResultCard>
      ) : (
        <SetupIntro intro={copy.intro} rules={copy.rules} />
      )}

      <View style={partStyles.section}>
        {mode.exam ? (
          <Card>
            <ExamToggle value={quiz.examOn} onChange={quiz.setExamOn} />
          </Card>
        ) : null}
        <Note>
          {openBest !== null ? `Your best: ${openBest}` : 'No score yet'}
          {examBest !== null ? `. Exam conditions best: ${examBest}` : ''}
        </Note>
      </View>

      <StartButton label={phase === 'done' ? 'Play again' : 'Start'} onPress={quiz.start} />
      <PracticeNote />

      {phase === 'done' && run.missed.length > 0 ? (
        <MissedList missed={run.missed} notation={mode.notation} />
      ) : null}
    </ScrollView>
  );
}

function optionTone(option: string, problem: ProbabilityProblem, picked: string | null, feedback: boolean): OptionTone {
  if (picked === null) return 'idle';
  if (feedback && option === problem.answerLabel) return 'success';
  if (option === picked) return feedback ? 'danger' : 'tint';
  return 'idle';
}

function MissedList({ missed, notation }: { missed: MissedItem<ProbabilityProblem>[]; notation: ProbabilityNotation }) {
  const [all, setAll] = useState(false);
  const shown = all ? missed : missed.slice(0, MISSED_SHOWN);
  return (
    <View style={styles.missed}>
      <SectionTitle>Missed</SectionTitle>
      {shown.map((entry, index) => (
        <MissedQuestion key={index} entry={entry} notation={notation} />
      ))}
      {shown.length < missed.length ? (
        <ShowAllButton label={`Show all ${missed.length}`} onPress={() => setAll(true)} />
      ) : null}
    </View>
  );
}

function ShowAllButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.showAll, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.showAllLabel, { color: palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

function MissedQuestion({ entry, notation }: { entry: MissedItem<ProbabilityProblem>; notation: ProbabilityNotation }) {
  const palette = usePalette();
  const { item: problem, picked } = entry;
  const status =
    picked === null
      ? entry.expired
        ? ' · timed out'
        : ' · skipped'
      : ` · you picked ${writeOption(picked, notation)}`;
  const explanation = explainProbability(problem, notation);
  const trap = explanation ? trapNote(problem, explanation, picked, notation) : null;
  return (
    <View style={styles.missedItem}>
      <Text style={[styles.body, { color: palette.text }]}>{problem.prompt}</Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        <Text style={[styles.strong, { color: palette.text }]}>{writeOption(problem.answerLabel, notation)}</Text>
        {status}
      </Text>
      {explanation ? (
        <View style={[styles.route, { backgroundColor: palette.muted }]}>
          <Text style={[styles.kicker, { color: palette.textSecondary }]}>
            {explanation.exact ? 'FAST ROUTE' : 'ESTIMATE'}
          </Text>
          <Text style={[styles.body, { color: palette.text }]}>{explanation.idea}</Text>
          {explanation.steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <Text style={[styles.body, styles.stepNumber, { color: palette.textSecondary }]}>{index + 1}.</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{step}</Text>
            </View>
          ))}
          <Text style={[styles.body, { color: palette.text }]}>
            {explanationVerdict(problem, explanation, notation)}
          </Text>
          {explanation.check ? (
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>Check. </Text>
              {explanation.check}
            </Text>
          ) : null}
          {explanation.trap ? (
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>Trap. </Text>
              {explanation.trap}
              {trap ? ` ${trap}` : ''}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text style={[styles.body, { color: palette.textSecondary }]}>{problem.working}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  prompt: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  question: {
    fontSize: 18,
    lineHeight: 27,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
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
  route: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.small,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stepNumber: {
    minWidth: 18,
  },
  showAll: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showAllLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
