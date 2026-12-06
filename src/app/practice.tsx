import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bar } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Button, Card, Group, Hero, IconTile, Kicker, onHero, Row, Screen, Title, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular, type Tone } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { PRACTICE_TOPIC_LABELS, type PracticeQuestion, type PracticeTopic } from '@/lib/practice/bank';
import {
  buildQuiz,
  quizResult,
  rankWeakTopics,
  readinessLabel,
  TOPIC_COUNTS,
  TOPICS,
  type PracticeAnswer,
  type QuizMode,
  type ReadinessTone,
} from '@/lib/practice/quiz';
import { getPracticeStats, recordPracticeAnswers } from '@/lib/practice/stats';
import { hideSplash } from '@/lib/splash';

const TOPIC_VISUALS: Record<PracticeTopic, { icon: Icon; tone: Tone }> = {
  accounting: { icon: { ios: 'book.fill', android: 'menu_book' }, tone: 'blue' },
  valuation: { icon: { ios: 'chart.line.uptrend.xyaxis', android: 'show_chart' }, tone: 'blue' },
  ma_lbo: { icon: { ios: 'arrow.triangle.merge', android: 'merge' }, tone: 'green' },
  markets: { icon: { ios: 'chart.bar.fill', android: 'trending_up' }, tone: 'amber' },
  brainteasers: { icon: { ios: 'brain.head.profile', android: 'psychology' }, tone: 'red' },
  commercial: { icon: { ios: 'newspaper.fill', android: 'newspaper' }, tone: 'blue' },
};

function isTopic(value: unknown): value is PracticeTopic {
  return typeof value === 'string' && (TOPICS as string[]).includes(value);
}

/**
 * simplytk.com/practice: finance technicals and brainteasers, each with an explanation.
 * A diagnostic across every topic, a quiz on the weakest topics, or eight from one topic,
 * with readiness by topic. `?topic=` opens a topic straight away, as the interview course's
 * links do.
 */
export default function PracticeScreen() {
  const params = useLocalSearchParams<{ topic?: string }>();
  const [mode, setMode] = useState<QuizMode | null>(isTopic(params.topic) ? params.topic : null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>(() => (isTopic(params.topic) ? buildQuiz(params.topic) : []));
  const [finished, setFinished] = useState<PracticeAnswer[] | null>(null);
  const [stats, setStats] = useState(getPracticeStats);

  useFocusEffect(hideSplash);

  function start(next: QuizMode) {
    setQuestions(buildQuiz(next, stats));
    setMode(next);
    setFinished(null);
  }

  function finish(answers: PracticeAnswer[]) {
    setStats(recordPracticeAnswers(answers));
    setFinished(answers);
    hapticFinished();
  }

  function restart() {
    setMode(null);
    setFinished(null);
  }

  return (
    <Screen>
      <Title eyebrow="Interview practice" title="Practice questions" subtitle="Finance technicals and brainteasers, each with an explanation." />
      {finished ? (
        <Results answers={finished} onRestart={restart} />
      ) : mode && questions.length > 0 ? (
        <Quiz key={`${mode}-${questions[0].id}`} questions={questions} onFinish={finish} onQuit={restart} />
      ) : (
        <Menu stats={stats} onStart={start} />
      )}
    </Screen>
  );
}

function Menu({ stats, onStart }: { stats: ReturnType<typeof getPracticeStats>; onStart: (mode: QuizMode) => void }) {
  const palette = usePalette();
  const hasStats = stats.length > 0;
  const toneColor = (tone: ReadinessTone) =>
    tone === 'good' ? palette.success : tone === 'developing' ? palette.warning : tone === 'weak' ? palette.danger : palette.faint;
  return (
    <>
      <Hero>
        <Kicker color={onHero.secondary}>Diagnostic</Kicker>
        <Text style={styles.heroBody}>{TOPICS.length * 2} questions, every topic. Start here to see where you stand.</Text>
        <Button variant="onHero" label="Start the diagnostic" onPress={() => onStart('diagnostic')} />
      </Hero>

      {hasStats ? (
        <Group>
          {[
            <Row
              key="adaptive"
              icon={{ ios: 'scope', android: 'my_location' }}
              title="Weak topics"
              subtitle={rankWeakTopics(stats)
                .slice(0, 3)
                .map((topic) => PRACTICE_TOPIC_LABELS[topic])
                .join(', ')}
              chevron
              onPress={() => onStart('adaptive')}
            />,
          ]}
        </Group>
      ) : null}

      <View style={styles.grid}>
        {TOPICS.map((topic) => {
          const stat = stats.find((row) => row.topic === topic);
          const attempts = stat?.attempts ?? 0;
          const correct = stat?.correct ?? 0;
          const readiness = readinessLabel(attempts, correct);
          const pct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
          const visual = TOPIC_VISUALS[topic];
          return (
            <Card
              key={topic}
              style={styles.tile}
              onPress={() => onStart(topic)}
              accessibilityLabel={`${PRACTICE_TOPIC_LABELS[topic]}, ${TOPIC_COUNTS[topic]} questions`}>
              <View style={styles.tileHead}>
                <IconTile icon={visual.icon} tone={visual.tone} size={40} />
                <Text style={[styles.count, Tabular, { color: palette.text }]}>{TOPIC_COUNTS[topic]}</Text>
              </View>
              <Text style={[styles.topic, { color: palette.text }]}>{PRACTICE_TOPIC_LABELS[topic]}</Text>
              {hasStats ? (
                <>
                  <Text style={[styles.note, { color: toneColor(readiness.tone) }]}>
                    {readiness.label}
                    {attempts >= 3 ? ` · ${pct}%` : ''}
                  </Text>
                  <Bar value={pct / 100} label={`${PRACTICE_TOPIC_LABELS[topic]} accuracy`} />
                </>
              ) : null}
            </Card>
          );
        })}
      </View>
      <Text style={[styles.note, { color: palette.faint }]}>Your results by topic are kept on this phone.</Text>
    </>
  );
}

function Quiz({
  questions,
  onFinish,
  onQuit,
}: {
  questions: PracticeQuestion[];
  onFinish: (answers: PracticeAnswer[]) => void;
  onQuit: () => void;
}) {
  const palette = usePalette();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<PracticeAnswer[]>([]);
  const [streak, setStreak] = useState(0);
  const question = questions[index];
  const done = picked !== null;
  const last = index + 1 >= questions.length;

  const pick = useCallback(
    (option: number) => {
      if (picked !== null) return;
      const correct = option === question.correct;
      if (correct) hapticCorrect();
      else hapticWrong();
      setPicked(option);
      setAnswers((prev) => [...prev, { question, correct }]);
      setStreak((prev) => (correct ? prev + 1 : 0));
    },
    [picked, question],
  );

  function next() {
    if (last) {
      onFinish(answers);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
  }

  return (
    <>
      <View style={styles.progressHead}>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
          Question {index + 1} of {questions.length}
        </Text>
        {streak >= 2 ? <Text style={[styles.note, { color: palette.warning }]}>{streak} in a row</Text> : null}
      </View>
      <Bar value={(index + (done ? 1 : 0)) / questions.length} label="Quiz progress" />
      <Card style={styles.card}>
        <Kicker>{PRACTICE_TOPIC_LABELS[question.topic]}</Kicker>
        <Text style={[styles.question, { color: palette.text }]}>{question.question}</Text>
        <View style={styles.options}>
          {question.options.map((option, optionIndex) => {
            const isCorrect = optionIndex === question.correct;
            const isPicked = optionIndex === picked;
            const background = done && isCorrect ? palette.successSoft : done && isPicked ? palette.dangerSoft : palette.raised;
            const color = done && isCorrect ? palette.success : done && isPicked ? palette.danger : palette.text;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ disabled: done, selected: isPicked }}
                disabled={done}
                onPress={() => pick(optionIndex)}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: background, opacity: done && !isCorrect && !isPicked ? 0.6 : 1 },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <Text style={[styles.optionText, { color }]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
        {done ? (
          <>
            <Text style={[styles.verdict, { color: picked === question.correct ? palette.success : palette.danger }]}>
              {picked === question.correct ? 'Correct' : 'Not quite'}
            </Text>
            <Text style={[styles.note, { color: palette.textSecondary }]}>{question.explanation}</Text>
            <Button label={last ? 'See my results' : 'Next question'} onPress={next} />
          </>
        ) : null}
      </Card>
      <Button variant="secondary" label="Stop and pick another topic" onPress={onQuit} />
    </>
  );
}

function Results({ answers, onRestart }: { answers: PracticeAnswer[]; onRestart: () => void }) {
  const palette = usePalette();
  const router = useRouter();
  const result = quizResult(answers);
  return (
    <Card style={styles.card}>
      <Kicker>Your result</Kicker>
      <Text style={[styles.big, Tabular, { color: palette.text }]}>
        {result.correct}
        <Text style={[styles.unit, { color: palette.textSecondary }]}>/{result.total}</Text>
        <Text style={[styles.unit, { color: palette.tint }]}>{`  ${result.pct}%`}</Text>
      </Text>
      <Bar value={result.pct / 100} label="Score" />
      <Text style={[styles.note, { color: palette.textSecondary }]}>{result.verdict}</Text>
      {result.weakTopics.length > 0 ? (
        <Text style={[styles.note, { color: palette.text }]}>
          Focus next on: {result.weakTopics.map((topic) => PRACTICE_TOPIC_LABELS[topic]).join(', ')}
        </Text>
      ) : null}
      <Button label="Practise interview answers" onPress={() => router.push('/interview-prep')} />
      <Button variant="secondary" label="Practise again" onPress={onRestart} />
    </Card>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  tile: {
    width: '47%',
    flexGrow: 1,
    gap: Spacing.two,
  },
  tileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  topic: {
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    gap: Spacing.three,
  },
  question: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 23,
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
  },
  optionText: {
    fontSize: 15,
    lineHeight: 20,
  },
  verdict: {
    fontSize: 15,
    fontWeight: '700',
  },
  big: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1.4,
  },
  unit: {
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0,
  },
});
