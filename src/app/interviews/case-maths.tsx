import { useFocusEffect } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bullets, SiteLink } from '@/components/interviews';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useQuestionClock } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { SITE_GAMES, UNRANKED_SETUP_LINE } from '@/lib/drills/ranked';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import {
  CASE_MATHS_KIND_LABELS,
  CASE_MATHS_KINDS,
  CASE_MATHS_QUESTIONS,
  CASE_MATHS_SECONDS,
  drawCaseMathsQuestions,
  formatCaseNumber,
  isCaseAnswerCorrect,
  parseCaseAnswer,
  scoreCaseAnswer,
  type CaseMathsQuestion,
} from '@/lib/interviews/case-maths';
import {
  CASE_MATHS_QUESTION_CHOICES,
  CASE_MATHS_SECOND_CHOICES,
  caseMathsMax,
  caseMathsVariant,
  isRankedCaseMaths,
} from '@/lib/interviews/case-drills';
import { hideSplash } from '@/lib/splash';

type Phase = 'setup' | 'answering' | 'revealed' | 'finished';
type Last = { points: number; correct: boolean; answer: number };

const SLUG = 'case-maths';

/** simplytk.com/case-maths: the arithmetic a case asks for out loud, generated endlessly. */
export default function CaseMathsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'answering' || phase === 'revealed');
  const [count, setCount] = useState<number>(CASE_MATHS_QUESTIONS);
  const [seconds, setSeconds] = useState<number>(CASE_MATHS_SECONDS);
  const [questions, setQuestions] = useState<CaseMathsQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [last, setLast] = useState<Last | null>(null);
  const [newBest, setNewBest] = useState(false);
  const clock = useQuestionClock(() => reveal(Number.NaN, 0));

  const ranked = isRankedCaseMaths(count, seconds);
  const site = useSiteScore();
  const variant = caseMathsVariant(count, seconds);
  const best = getBestScore(SLUG, variant);
  const question = questions[index];

  // One finish per run: a second tap on the last Next before the re-render must not post the score twice.
  const finishedRef = useRef(false);

  const start = () => {
    finishedRef.current = false;
    setQuestions(drawCaseMathsQuestions(count));
    setIndex(0);
    setScore(0);
    setCorrect(0);
    setAnswer('');
    setLast(null);
    setPhase('answering');
    clock.start(seconds);
  };

  function reveal(value: number, left: number) {
    if (!question || phase !== 'answering') return;
    clock.stop();
    const points = scoreCaseAnswer(question, value, left, seconds);
    const right = isCaseAnswerCorrect(question, value);
    if (right) {
      setCorrect((n) => n + 1);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setScore((s) => s + points);
    setLast({ points, correct: right, answer: value });
    setPhase('revealed');
  }

  const next = () => {
    if (index + 1 >= questions.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setNewBest(recordScore(SLUG, variant, score));
      // Saved on simplytk.com as the drill page saves it: its ranked setup only.
      if (ranked) site.submitScore(SITE_GAMES['case-maths'], Math.max(0, score));
      else site.keepLocal(UNRANKED_SETUP_LINE);
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex((i) => i + 1);
    setAnswer('');
    setPhase('answering');
    clock.start(seconds);
  };

  return (
    <Screen>
      <Title eyebrow="Case prep" title="Case Maths" />

      {phase === 'setup' ? (
        <Card style={styles.card}>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            The arithmetic a case asks for out loud. 1.2m, 450k and 12% all work. Ten points a right answer, up to
            five more for speed.
          </Text>
          <Kicker>Questions</Kicker>
          <Segmented
            bleed={false}
            options={CASE_MATHS_QUESTION_CHOICES.map((n) => [String(n), n === CASE_MATHS_QUESTIONS ? `${n} · ranked` : String(n)] as const)}
            value={String(count)}
            onChange={(value) => setCount(Number(value))}
          />
          <Kicker>Time per question</Kicker>
          <Segmented
            bleed={false}
            options={CASE_MATHS_SECOND_CHOICES.map((n) => [String(n), n === CASE_MATHS_SECONDS ? `${n}s · ranked` : `${n}s`] as const)}
            value={String(seconds)}
            onChange={(value) => setSeconds(Number(value))}
          />
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {ranked
              ? 'The standard setup, the one the website ranks.'
              : `Only ${CASE_MATHS_QUESTIONS} questions at ${CASE_MATHS_SECONDS}s is ranked on the website.`}
            {best !== null ? ` Your best at this setup: ${best}.` : ''}
          </Text>
          <Button label="Start" onPress={start} />
        </Card>
      ) : null}

      {phase === 'setup' ? (
        <Card style={styles.card}>
          <Kicker>What comes up</Kicker>
          <Bullets items={CASE_MATHS_KINDS.map((kind) => CASE_MATHS_KIND_LABELS[kind])} />
        </Card>
      ) : null}

      {(phase === 'answering' || phase === 'revealed') && question ? (
        <Card style={styles.card}>
          <View style={styles.status}>
            <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{`Question ${index + 1}/${questions.length}`}</Text>
            <Text
              accessibilityLabel={phase === 'answering' ? `${clock.left} seconds left` : undefined}
              style={[styles.small, Tabular, { color: phase === 'answering' && clock.left <= 5 ? palette.danger : palette.textSecondary }]}>
              {phase === 'answering' ? `${clock.left}s` : '·'}
            </Text>
            <Text style={[styles.small, Tabular, { color: palette.text }]}>{`Score ${score}`}</Text>
          </View>
          <Kicker>{CASE_MATHS_KIND_LABELS[question.kind]}</Kicker>
          <Text accessibilityRole="header" style={[styles.prompt, { color: palette.text }]}>
            {question.prompt}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {`In ${question.unit}${question.tolerance > 0 ? ', rounding allowed' : ''}`}
          </Text>

          {phase === 'answering' ? (
            <>
              <TextInput
                value={answer}
                onChangeText={setAnswer}
                autoFocus
                keyboardType="numbers-and-punctuation"
                autoComplete="off"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={() => answer.trim() && reveal(parseCaseAnswer(answer), clock.left)}
                accessibilityLabel="Your answer"
                placeholder="Your answer"
                placeholderTextColor={palette.faint}
                selectionColor={palette.tint}
                style={[styles.input, { color: palette.text, backgroundColor: palette.raised }]}
              />
              <Button
                label="Lock in"
                disabled={!answer.trim()}
                onPress={() => reveal(parseCaseAnswer(answer), clock.left)}
              />
            </>
          ) : null}

          {phase === 'revealed' && last ? (
            <View style={styles.reveal}>
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                {`Answer ${formatCaseNumber(question.answer)} ${question.unit}`}
                {Number.isFinite(last.answer) && !last.correct ? ` · you said ${formatCaseNumber(last.answer)}` : ''}
              </Text>
              <Text style={[styles.verdict, Tabular, { color: last.correct ? palette.success : palette.danger }]}>
                {last.correct ? `Correct · +${last.points}` : Number.isFinite(last.answer) ? 'Missed · +0' : 'Out of time · +0'}
              </Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                <Text style={[styles.body, styles.bold, { color: palette.text }]}>Say it: </Text>
                {question.method}
              </Text>
              <Button label={index + 1 >= questions.length ? 'See results' : 'Next question'} onPress={next} />
            </View>
          ) : null}
        </Card>
      ) : null}

      {phase === 'finished' ? (
        <Card style={[styles.card, styles.center]}>
          <Kicker>Final score</Kicker>
          <Text accessibilityLabel={`Final score ${score}`} style={[styles.bigScore, Tabular, { color: palette.text }]}>
            {score}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {`${correct}/${questions.length} correct. Max ${caseMathsMax(questions.length)}.`}
          </Text>
          <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
            {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
          </Text>
          <Text style={[styles.small, styles.centerText, { color: palette.faint }]}>
            {site.line ?? 'Your best is saved on this phone.'}
          </Text>
          <Button label="Play again" onPress={start} />
          <SiteLink label="Exhibit drill" to="/case-exhibits" />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22 },
  bold: { fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18 },
  status: { flexDirection: 'row', justifyContent: 'space-between' },
  prompt: { fontSize: 20, lineHeight: 27, fontWeight: '600', letterSpacing: -0.3 },
  input: { fontSize: 22, fontWeight: '600', borderRadius: Radius.small, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, minHeight: 52 },
  reveal: { gap: Spacing.three },
  verdict: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  bigScore: { fontSize: 64, fontWeight: '700', letterSpacing: -2 },
});
